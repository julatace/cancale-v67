// ════════════════════════════════════════════════════════════════════════════
//  « COTISATIONS » (31 déc. 2026) — le dessin validé par Julien (« je veux que tu appliques ce que tu me montres »)
// ════════════════════════════════════════════════════════════════════════════
// Argent → Déclarer, UN écran à la fois pour la période choisie :
//   1 · la question (« Vinted a-t-il prélevé tes cotisations ? »), un compte après l'autre ; « Non » demande pourquoi ;
//   2 · l'anneau : ce qui reste à payer, ce que Vinted a payé, ce qu'il déclare lui-même, UN bouton ;
//   3 · « Tout est en règle », seulement quand il a NOTÉ sa déclaration ; puis la prochaine.
// Aucun calcul de règle ici : src/urssafPrecompte.js (le partage) et `suiviUrssaf` (les périodes, reçues). « ≈ » : estimé ; « — » : pas su ;
// « au moins » : une réponse manque. « Payé » ne se dit que de ce que la plateforme a pris ; déclaré n'est pas payé.
import './cotisations.css';
import React from 'react';
import { save, load, fmt, lireMontantSaisi, tauxUrssaf, lireTout, nomCompteEbay } from '../App.jsx';
import { lireProfilsComptes } from '../lectureProfils.js';
import { MarqueSite } from '../plateformes/MarqueSite.jsx';
import { Feuille } from '../natif/Feuille.jsx';
import { tr, localeCourante } from '../i18n/index.js';
import { CLE_COMPTES_PRO, caEntrepriseDuMois } from '../comptesEntreprise.js';
import { CLE_RELEVE_PRECOMPTE, CLE_RETENUES, DEBUT_PRECOMPTE, poserReleve, retirerReleve, partageMois, entreeDuMois, statsPrecompte, poserRetenue } from '../urssafPrecompte.js';

const LOGO = { Vinted: 'vinted', eBay: 'ebay' };
const eur = (c) => (c == null ? '—' : fmt(c / 100));
const rond = (c) => eur(c).replace(/[.,]00(?=\s*€)/, '');   // des ventes : « 600 € », les centimes seulement quand il y en a
const nomMois = (ym) => { const [y, m] = String(ym).split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString(localeCourante(), { month: 'long' }); };
const tauxTxt = (t) => (t == null ? '' : String(Math.round(t * 1000) / 1000).replace('.', ','));
const lireTaux = (t) => { const x = String(t == null ? '' : t).replace(/[\s\u00a0%]/g, '').replace(',', '.'); return x === '' ? null : /^\d{1,2}(\.\d{1,3})?$/.test(x) ? Number(x) : undefined; };
const tauxPose = (e) => (e && !e.reporte ? tauxTxt(e.taux) : '');   // le champ ne porte que ce qu'il a tapé pour CE mois
const cleQ = (c) => `${c.plateforme}:${c.ref}:${c.ym}`;

const Trait = ({ d, taille, trait = 2.4 }) => <svg viewBox="0 0 24 24" width={taille} height={taille} aria-hidden="true" focusable="false"><path d={d} fill="none" stroke="currentColor" strokeWidth={trait} strokeLinecap="round" strokeLinejoin="round"/></svg>;
const COCHE = 'M5 12.5l4.5 4.5L19 7.5', DROITE = 'M9 5l7 7-7 7', GAUCHE = 'M15 5l-7 7 7 7', BAS = 'M6 9l6 6 6-6';
const Logo = ({ site, grand = false }) => <span className={`cot-logo${grand ? ' is-grand' : ''}`} data-cot-logo={site}><MarqueSite site={LOGO[site]} taille={grand ? 32 : 24} forme="serree" ton="herite"/></span>;

// La tête : retour, « Cotisations », le « ? », la période.
export function TeteCotisations({ retour = null, periodes = [], choix = null, onChoix, aide = null }) {
  const [ouvert, setOuvert] = React.useState(false);
  const ici = periodes.find((p) => p.cle === choix) || null;
  return <header className="cot-tete" data-cot-tete="">
    {retour ? <button type="button" className="cot-retour" data-cot-retour="" aria-label={tr('cot.retour')} onClick={retour}><Trait d={GAUCHE} taille={24}/></button> : null}
    <h1>{tr('cot.titre')}</h1>
    {aide ? <button type="button" className="cot-aide" data-cot-aide="" aria-label={tr('cot.aide')} onClick={() => setOuvert(true)}>?</button> : null}
    <span className="cot-vide"/>
    {ici ? <span className="cot-mois"><span aria-hidden="true">{ici.nom}</span><Trait d={BAS} taille={14} trait={2.6}/>
      <select aria-label={tr('cot.periode')} data-cot-periode={ici.cle} value={ici.cle} onChange={(e) => onChoix(e.target.value)}>{periodes.map((p) => <option key={p.cle} value={p.cle}>{p.nom}{p.etat === 'en_retard' ? ` · ${tr('cot.retard')}` : ''}</option>)}</select></span> : null}
    {aide ? <Feuille ouverte={ouvert} onFermer={() => setOuvert(false)} titre={tr('cot.aide')}><div className="cot-feuille">{aide.filter(Boolean).map((t) => <p key={t}>{t}</p>)}</div></Feuille> : null}
  </header>;
}

const R = 92, TOUR = 2 * Math.PI * R;
function Anneau({ part, haut, gros, bas, attrs }) {
  const id = `cot-${React.useId().replace(/:/g, '')}`, p = Math.max(0, Math.min(1, part || 0));
  return <div className="cot-anneau" data-cot-part={p.toFixed(3)}>
    <svg viewBox="0 0 220 220" width="250" height="250" aria-hidden="true" focusable="false">
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" className="cot-g0"/><stop offset="1" className="cot-g1"/></linearGradient></defs>
      <circle cx="110" cy="110" r={R} className="cot-piste"/>
      {p > 0 ? <circle cx="110" cy="110" r={R} className="cot-arc" stroke={`url(#${id})`} strokeDasharray={`${TOUR * p} ${TOUR}`} style={{ '--cot-arc': TOUR * p }} transform="rotate(-90 110 110)"/> : null}
    </svg>
    <div className="cot-centre" {...(attrs || {})}><span>{haut}</span><b className={String(gros).length > 9 && !/ [^\d€]/.test(gros) ? 'is-long' : undefined}>{gros}</b>{bas ? <small>{bas}</small> : null}</div>
  </div>;
}
// Une rangée : le signe, deux lignes, le montant ; elle s'ouvre au toucher.
const Rangee = ({ signe, titre, sous, valeur, onClick, attrs }) => { const B = onClick ? 'button' : 'div'; return <B {...(onClick ? { type: 'button', onClick } : {})} className="cot-r" {...(attrs || {})}>{signe}<span className="cot-r-txt"><b>{titre}</b>{sous ? <small>{sous}</small> : null}</span>{valeur != null ? <strong>{valeur}</strong> : null}</B>; };

// 1 · LA QUESTION. « Non » demande pourquoi : les deux réponses n'ont pas la même suite.
function Question({ c, nom, repondre, sauter }) {
  const [non, setNon] = React.useState(false), v = c.plateforme === 'Vinted';
  React.useEffect(() => { setNon(false); }, [cleQ(c)]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <section className="cot cot-q" data-declarer-urssaf="" data-cot="question" data-cot-compte={`${c.plateforme}:${c.ref}`} data-cot-ym={c.ym} data-cot-non={non ? '1' : undefined}>
    <div className="cot-q-haut"><span className="cot-halo"><Logo site={c.plateforme} grand/></span></div>
    <div className="cot-q-texte">
      <h2>{non ? tr('cot.q2', { site: c.plateforme }) : tr('cot.q', { site: c.plateforme })}</h2>
      <p>{nom ? <b className="cot-q-nom">{nom}</b> : null}{non ? tr('cot.q2sous') : v ? tr('cot.qVoir', { mois: nomMois(c.ym) }) : tr('cot.qEbay', { mois: nomMois(c.ym) })}</p>
    </div>
    <div className="cot-bas">
      {non ? <>
        <button type="button" className="cot-b is-calme" data-cot-choix="sans" onClick={() => repondre('sans')}>{tr('upc.e.sans')}</button>
        <button type="button" className="cot-b is-calme" data-cot-choix="non" onClick={() => repondre('non')}>{tr('cot.pasConcerne')}</button>
        <button type="button" className="cot-b is-texte" data-cot-choix="retour" onClick={() => setNon(false)}>{tr('cot.retour')}</button>
      </> : <>
        <button type="button" className="cot-b is-plein" data-cot-choix="oui" onClick={() => repondre('oui')}>{tr('cot.oui')}</button>
        <button type="button" className="cot-b is-calme" data-cot-choix="non-pourquoi" onClick={() => setNon(true)}>{tr('cot.non')}</button>
        <button type="button" className="cot-b is-texte" data-cot-choix="nsp" onClick={sauter}>{tr('cot.nsp')}</button>
      </>}
    </div>
  </section>;
}

// LE DÉTAIL D'UN SITE, sur sa rangée : la réponse et le taux de chaque compte, le montant de l'URSSAF, l'année.
function TauxCompte({ c, poser }) {
  const e = c.etat, [t, setT] = React.useState(tauxPose(e)), [refus, setRefus] = React.useState(false);
  React.useEffect(() => { setT(tauxPose(e)); setRefus(false); }, [e && e.taux, e && e.depuis, c.ym]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ecrire = () => { if (t === tauxPose(e)) return; const v = lireTaux(t); if (v === undefined || !poser(v)) setRefus(true); };
  return <><label className="cot-champ"><span>{tr('upc.taux')}</span><span className="cot-champ-v"><input data-retenue-taux="" inputMode="decimal" value={t} placeholder="—" onChange={(x) => { setT(x.target.value); setRefus(false); }} onBlur={ecrire} onKeyDown={(x) => { if (x.key === 'Enter') x.currentTarget.blur(); }}/><i aria-hidden="true">%</i></span></label>
    {refus ? <p role="status" className="cot-refus" data-retenue-refus="">{tr('upc.tauxRefus')}</p> : null}</>;
}
function DetailSite({ site, comptes, yms, releve, brut, nomDe, poserTaux, redemander, S, ligne, caEbayC }) {
  const [ymF, setYmF] = React.useState(yms[yms.length - 1]), rel = releve && releve[ymF] && releve[ymF][site] ? releve[ymF][site] : null;
  const [cot, setCot] = React.useState(''), [ca, setCa] = React.useState(''), [refus, setRefus] = React.useState(false);
  const enregistrer = () => {
    const c = lireMontantSaisi(cot), a = String(ca).trim() ? lireMontantSaisi(ca) : null, n = c == null || (String(ca).trim() && a == null) ? null : poserReleve(brut, ymF, site, { ca: a, cotisations: c });
    if (!n) { setRefus(true); return; }
    save(CLE_RELEVE_PRECOMPTE, n); setCot(''); setCa(''); setRefus(false);
  };
  const ents = yms.map((ym) => { const e = entreeDuMois(ligne, ym); return e ? caEntrepriseDuMois(e, load(CLE_COMPTES_PRO, null)) : null; }).filter(Boolean), entC = ents.reduce((t, x) => t + x.caC, 0);
  return <div className="cot-feuille" data-cot-detail={site}>
    {comptes.map((c) => <section key={cleQ(c)} data-retenue-compte={`${c.plateforme}:${c.ref}`} data-retenue-ym={c.ym} data-retenue-etat={c.luC != null ? 'lu' : c.etat ? c.etat.e : ''}>
      <div className="cot-l"><b>{nomDe(c) || c.plateforme}{yms.length > 1 ? ` · ${nomMois(c.ym)}` : ''}</b>{c.etat && c.luC == null ? <button type="button" className="cot-lien" data-retenue-changer="" onClick={() => redemander(c)}>{tr('upc.changer')}</button> : null}</div>
      <p>{[c.luC != null ? `${c.virement && !(c.luC > c.virement.c) ? tr('cot.virement') : tr('upc.lu')} : ${eur(c.luC)}` : c.etat ? tr(c.etat.e === 'oui' ? 'upc.e.oui' : c.etat.e === 'sans' ? 'upc.e.sans' : 'upc.e.non') : '', c.estimeC > 0 ? tr('upc.estimeA', { t: tauxTxt(c.taux) }) : ''].filter(Boolean).join(' · ')}</p>
      {c.etat && c.etat.e === 'oui' && c.luC == null ? <TauxCompte c={c} poser={(t) => poserTaux(c, t)}/> : null}
    </section>)}
    <section data-precompte-form="">
      <b>{tr('upc.recopier')}</b><p>{tr('upc.recopier.titre')}</p>
      {rel ? <div className="cot-l" data-precompte-note={rel.cotC}><span>{nomMois(ymF)} : {eur(rel.cotC)}</span><button type="button" className="cot-lien" data-precompte-retirer={ymF} onClick={() => save(CLE_RELEVE_PRECOMPTE, retirerReleve(brut, ymF, site))}>{tr('upc.retirer')}</button></div> : null}
      {yms.length > 1 ? <label className="cot-champ"><span>{tr('upc.champ.mois')}</span><select data-precompte-champ-mois="" value={ymF} onChange={(e) => setYmF(e.target.value)}>{yms.map((x) => <option key={x} value={x}>{nomMois(x)}</option>)}</select></label> : null}
      <label className="cot-champ"><span>{tr('upc.champ.cot')}</span><span className="cot-champ-v"><input data-precompte-champ-cot="" inputMode="decimal" value={cot} onChange={(e) => { setCot(e.target.value); setRefus(false); }}/><i aria-hidden="true">€</i></span></label>
      <label className="cot-champ"><span>{tr('upc.champ.ca')}</span><span className="cot-champ-v"><input data-precompte-champ-ca="" inputMode="decimal" value={ca} onChange={(e) => { setCa(e.target.value); setRefus(false); }}/><i aria-hidden="true">€</i></span></label>
      {refus ? <p role="status" className="cot-refus" data-precompte-refus="">{tr('upc.refus')}</p> : null}
      <button type="button" className="cot-b is-calme" data-precompte-enregistrer="" onClick={enregistrer}>{tr('upc.enregistrer')}</button>
    </section>
    {S && S.concerne ? <section data-precompte-stats="">
      <div className="cot-l"><span>{tr('upc.cumul', { annee: S.annee })}</span><b data-precompte-cumul={S.cumulCotC == null ? '' : S.cumulCotC}>{eur(S.cumulCotC)}</b></div>
      {S.cumulEstimeC > 0 ? <div className="cot-l"><span>{tr('upc.cumulEstime')}</span><b data-precompte-cumul-estime={S.cumulEstimeC}>{`≈ ${eur(S.cumulEstimeC)}`}</b></div> : null}
      <div className="cot-l"><span>{tr('upc.part')}</span><b data-precompte-part={S.partCouverte == null ? '' : S.partCouverte.toFixed(4)}>{S.partCouverte == null ? '—' : `${Math.round(S.partCouverte * 100)} %`}</b></div>
      {S.parMois.length > 1 ? S.parMois.map((m) => <div className="cot-l" key={m.ym} data-precompte-mois={m.ym}><span>{nomMois(m.ym)}</span><b>{m.cotC != null ? eur(m.cotC) : m.estimeC > 0 ? `≈ ${eur(m.estimeC)}` : '—'}</b></div>) : null}
      {entC > 0 ? <div className="cot-l" data-precompte-entreprise={entC}><span>{tr('upc.entreprise')}</span><b>{ents.some((x) => x.partiel) ? tr('upc.auMoins', { x: eur(entC) }) : eur(entC)}</b></div> : null}
      {caEbayC != null ? <p data-precompte-ca-ebay={caEbayC}>{tr('upc.caEbay', { x: eur(caEbayC) })}</p> : null}
    </section> : null}
  </div>;
}

// Les noms des comptes Vinted : la lecture des profils, partagée (aucune requête de plus).
function useNoms(actif) {
  const [noms, setNoms] = React.useState({});
  React.useEffect(() => { if (!actif) return undefined; let stop = false; lireProfilsComptes(lireTout).then((r) => { if (!stop && Array.isArray(r)) setNoms(Object.fromEntries(r.map((x) => [String(x.uid || ''), x.login || '']))); }).catch(() => {}); return () => { stop = true; }; }, [actif]);
  return noms;
}

// `p` : la période choisie ({ cle, yms, nom, etat, ca, apayer, avant, ouvreLe, faitLe, declareC, payeC, ecart, apayerEcart, declarer, corriger, detail, manque }).
export function EcranCotisations({ p, suivante = null, onChoix, ligne, PC }) {
  const { ctx, reglage, releve, brut, types, typesVinted } = PC;
  const yms = p.yms.filter((ym) => ym >= DEBUT_PRECOMPTE.Vinted), noms = useNoms(yms.length > 0);
  const [sautes, setSautes] = React.useState(() => new Set()), [force, setForce] = React.useState(null), [detail, setDetail] = React.useState(null);
  const parts = yms.map((ym) => partageMois({ entree: entreeDuMois(ligne, ym) || { ym, ca: 0 }, ...ctx })).filter((x) => x.concerne);
  const comptes = parts.flatMap((x) => x.comptes.map((c) => ({ ...c, ym: x.ym })));
  const nPros = Object.values(typesVinted || {}).filter((t) => t === 'pro').length + Object.values(types || {}).filter((t) => t === 'pro').length;
  const nomDe = (c) => (c.plateforme === 'Vinted' ? noms[c.ref] : (() => { const x = (PC.comptesEbay || []).find((y) => y && (y.ref || (y.principal ? 'principal' : y.cle)) === c.ref); return (x && x.pseudo) || (x ? nomCompteEbay(x) : ''); })()) || '';
  const poser = (c, e, taux = null) => { const n = poserRetenue(load(CLE_RETENUES, {}), { plateforme: c.plateforme, ref: c.ref, ym: c.ym, e, taux }); if (!n) return false; save(CLE_RETENUES, n); return true; };
  const aDire = comptes.filter((c) => c.statut === 'aVerifier' && c.caC > 0 && c.ref != null && c.type !== undefined);
  const q = force || (p.etat === 'declaree' ? null : aDire.find((c) => !sautes.has(cleQ(c))) || null);
  if (q) return <Question c={q} nom={nPros > 1 ? nomDe(q) : ''} repondre={(e) => { if (poser(q, e)) setForce(null); }} sauter={() => { setForce(null); setSautes((s) => new Set(s).add(cleQ(q))); }}/>;

  const incoherent = parts.some((x) => x.etat === 'incoherent' || x.etat === 'encours');
  const sites = Object.keys(DEBUT_PRECOMPTE).map((site) => {
    const P = parts.map((x) => x.parPlateforme[site]).filter(Boolean); if (!P.length) return null;
    const s = (k) => P.reduce((t, x) => t + (x[k] || 0), 0), lus = P.filter((x) => x.dejaPayeC !== null), luC = lus.length ? lus.reduce((t, x) => t + x.dejaPayeC, 0) : null;
    const estC = P.some((x) => x.estimeC === null) ? null : s('estimeC'), cs = comptes.filter((c) => c.plateforme === site && c.statut !== 'particulier');
    // Prise plus tard, sur un virement : rien n'est chiffré dans ce mois, et c'est dit.
    const plusTard = luC == null && estC === 0 && s('couvertC') > 0 ? (cs.find((c) => c.virement && c.virement.le > yms[yms.length - 1]) || {}).virement : null;
    return { site, couvertC: s('couvertC'), aVerifierC: s('aVerifierC'), luC, estC, plusTard, comptes: cs, valC: plusTard || estC == null ? luC : luC == null && !(s('couvertC') > 0) ? null : (luC || 0) + estC, approx: estC > 0, caEbayC: site === 'eBay' ? (P.find((x) => x.caDeclareC != null) || {}).caDeclareC : null };
  }).filter((x) => x && (x.couvertC > 0 || x.aVerifierC > 0 || x.luC != null || x.comptes.some((c) => c.etat)));
  const payes = sites.filter((x) => x.couvertC > 0 || x.luC != null), attente = sites.filter((x) => x.aVerifierC > 0);
  const payeC = payes.reduce((t, x) => t + (x.valC || 0), 0), approx = payes.some((x) => x.approx), ouvert = attente.length > 0;
  const enPlus = p.etat === 'declaree' && p.ecart > 0, regle = p.etat === 'declaree' && !enPlus;
  const caC = enPlus ? Math.round(p.ecart * 100) : p.ca == null || incoherent ? null : Math.round(p.ca * 100), aC = enPlus ? (p.apayerEcart == null ? null : Math.round(p.apayerEcart * 100)) : p.apayer == null || incoherent || (ouvert && !(caC > 0)) ? null : Math.round(p.apayer * 100);
  const moins = ouvert && !regle, totalC = regle && p.payeC != null && payes.every((x) => x.valC != null) ? payeC + p.payeC : null;
  const part = regle ? 1 : aC == null || !(payeC + aC > 0) ? 0 : payeC / (payeC + aC);
  const bas = regle ? (totalC == null ? '' : tr('cot.total', { x: `${approx ? '≈ ' : ''}${eur(totalC)}` })) : p.etat === 'en_cours' ? (p.ouvreLe ? tr('cot.des', { date: p.ouvreLe }) : '') : p.etat === 'en_retard' || enPlus ? tr('cot.retard') : p.avant ? tr('upc.avantLe', { date: p.avant }) : '';
  const bouton = regle || p.etat === 'en_cours' ? null : moins && aDire.length ? { t: tr('cot.repondre', { site: aDire[0].plateforme }), k: 'repondre', f: () => setSautes(new Set()) }
    : { t: enPlus ? tr('cot.ajouter', { x: rond(caC) }) : caC == null ? tr('cot.declarer') : tr('cot.bouton', { x: rond(caC) }), k: enPlus ? 'corriger' : 'declarer', f: enPlus ? p.corriger : p.declarer };
  const D = detail ? sites.find((x) => x.site === detail) : null;
  return <section className="cot cot-a" data-declarer-urssaf="" data-cot={regle ? 'regle' : 'reste'} data-cot-periode-vue={p.cle} data-cot-reste={regle ? '' : aC == null ? '' : aC} data-cot-ventes={caC == null ? '' : caC} data-cot-moins={moins ? '1' : undefined} data-cot-paye={payes.length ? payeC : ''} data-cot-approx={approx ? '1' : undefined}>
    <Anneau part={part} haut={regle ? p.nom : p.etat === 'en_cours' ? tr('cot.instant') : enPlus ? tr('cot.manqueDecl') : moins && aC != null ? tr('cot.resteMoins') : tr('cot.reste')} gros={regle ? tr('cot.regle') : eur(aC)} bas={bas}/>
    <div className="cot-suite">
      <div className="cot-groupe">
        {sites.map((x) => (x.aVerifierC > 0 && !(x.couvertC > 0) && x.luC == null
          ? <Rangee key={x.site} signe={<Logo site={x.site}/>} titre={tr('cot.averif', { site: x.site })} sous={tr('upc.ventesDe', { x: rond(x.aVerifierC) })} valeur="—" onClick={aDire.length ? () => { setSautes(new Set()); setForce(aDire.find((c) => c.plateforme === x.site) || null); } : undefined} attrs={{ 'data-cot-site': x.site, 'data-cot-source': 'averifier' }}/>
          : x.couvertC > 0 || x.luC != null ? <Rangee key={x.site} signe={<Logo site={x.site}/>} titre={tr('cot.paye', { site: x.site })}
            sous={x.plusTard ? tr('cot.plusTard', { mois: nomMois(x.plusTard.le) }) : x.couvertC > 0 ? tr('upc.surVentes', { x: rond(x.couvertC) }) : tr('cot.virement')} valeur={x.valC == null ? '—' : `${x.approx ? '≈ ' : ''}${eur(x.valC)}`} onClick={() => setDetail(x.site)}
            attrs={{ 'data-cot-site': x.site, 'data-cot-source': x.valC == null ? '' : x.approx ? 'estime' : 'lu', 'data-cot-lu': x.luC == null ? '' : x.luC, 'data-cot-estime': x.estC == null ? '' : x.estC }}/>
          : <Rangee key={x.site} signe={<Logo site={x.site}/>} titre={tr('cot.rienPris', { site: x.site })} sous={tr(x.comptes.some((c) => c.etat && c.etat.e === 'sans') ? 'upc.e.sans' : 'upc.e.non')} onClick={() => setDetail(x.site)} attrs={{ 'data-cot-site': x.site, 'data-cot-source': 'rien' }}/>))}
        {regle ? <Rangee signe={<span className="cot-rond is-fait"><Trait d={COCHE} taille={16} trait={3}/></span>} titre={tr('cot.parToi')} sous={p.faitLe ? tr('cot.le', { date: p.faitLe }) : ''} valeur={p.payeC == null ? '—' : eur(p.payeC)} onClick={p.detail} attrs={{ 'data-cot-toi': 'fait' }}/>
          : <Rangee signe={<span className="cot-rond"/>} titre={enPlus ? tr('cot.aAjouter') : tr('cot.toi')} sous={caC == null || (moins && !(caC > 0)) ? '' : tr('upc.ventesDe', { x: moins ? tr('upc.auMoins', { x: rond(caC) }) : rond(caC) })} valeur={eur(aC)} onClick={p.detail} attrs={{ 'data-cot-toi': 'reste' }}/>}
        {p.manque > 0 && !regle ? <button type="button" className="cot-manque" data-cot-manque={p.manque} onClick={p.detail}><span>{tr('cot.manque', { n: p.manque })}</span><Trait d={DROITE} taille={18} trait={2.2}/></button> : null}
      </div>
      {regle && suivante ? <button type="button" className="cot-suivante" data-cot-suivante={suivante.cle} onClick={() => onChoix(suivante.cle)}><span>{tr('cot.prochaine')}</span><b>{suivante.nom} · {tr('upc.avantLe', { date: suivante.avant })}</b><Trait d={DROITE} taille={18} trait={2.2}/></button> : null}
      {bouton ? <button type="button" className="cot-b is-plein cot-geste" data-cot-geste={bouton.k} onClick={bouton.f}>{bouton.t}</button> : null}
    </div>
    <Feuille ouverte={!!D} onFermer={() => setDetail(null)} titre={D ? tr('cot.detail', { site: D.site }) : ''}>
      {D ? <DetailSite {...D} yms={yms} releve={releve} brut={brut} nomDe={nomDe} ligne={ligne} poserTaux={(c, t) => poser(c, 'oui', t)} redemander={(c) => { setDetail(null); setForce(c); }} S={statsPrecompte({ ligne, ...ctx, annee: yms[0] ? yms[0].slice(0, 4) : '' })}/> : null}
    </Feuille>
  </section>;
}
