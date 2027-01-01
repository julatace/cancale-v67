// ════════════════════════════════════════════════════════════════════════════
//  « COTISATIONS » (31 déc. 2026) — les deux dessins validés par Julien, sa règle : « c'est automatique par Vinted donc rien à déclarer
//  pour les comptes pro, c'est pour tous les comptes hors compte pro »
// ════════════════════════════════════════════════════════════════════════════
// Argent → Déclarer, UN écran pour la période choisie, sans question :
//   A · seulement des comptes Pro ⇒ « Rien à déclarer · Vinted s'en occupe » ;
//   B · des ventes à déclarer ⇒ leur total, « Tes autres comptes » (une ligne par compte), « Fait par Vinted », UN bouton ;
//   C · sa déclaration notée ⇒ « Tout est en règle ».
// L'URSSAF (FAQ officielle, lue par extrait) : seulement des plateformes qui prélèvent ⇒ aucune déclaration, SAUF un mois sans aucun CA par elles
// (déclarer « 0 »). Avec une autre activité : pas su ⇒ « Valide quand même 0 € », jamais rien de caché.
// Aucun calcul de règle ici : src/urssafPrecompte.js (le partage) et `suiviUrssaf` (les périodes, reçues). « ≈ » : estimé ; « — » : pas su.
// La seule alerte : une vente Pro lue sans retenue (« Vinted n'a rien prélevé »). Un type pas lu est dit sur sa ligne, avec le geste.
import './cotisations.css';
import React from 'react';
import { save, load, fmt, lireMontantSaisi, tauxUrssaf, lireTout, nomCompteEbay } from '../App.jsx';
import { lireProfilsComptes } from '../lectureProfils.js';
import { MarqueSite } from '../plateformes/MarqueSite.jsx';
import { Feuille } from '../natif/Feuille.jsx';
import { AvatarCompte } from '../natif/CompteV4.jsx';
import { tr, localeCourante } from '../i18n/index.js';
import { CLE_COMPTES_PRO, caEntrepriseDuMois } from '../comptesEntreprise.js';
import { CLE_RELEVE_PRECOMPTE, CLE_RETENUES, DEBUT_PRECOMPTE, poserReleve, retirerReleve, partageMois, entreeDuMois, statsPrecompte, poserRetenue } from '../urssafPrecompte.js';

const LOGO = { Vinted: 'vinted', eBay: 'ebay', Leboncoin: 'leboncoin', Vestiaire: 'vestiaire' };
const eur = (c) => (c == null ? '—' : fmt(c / 100));
const rond = (c) => eur(c).replace(/[.,]00(?=\s*€)/, '');   // des ventes : « 600 € », les centimes seulement quand il y en a
const nomMois = (ym) => { const [y, m] = String(ym).split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString(localeCourante(), { month: 'long' }); };
const tauxTxt = (t) => (t == null ? '' : String(Math.round(t * 1000) / 1000).replace('.', ','));
const lireTaux = (t) => { const x = String(t == null ? '' : t).replace(/[\s\u00a0%]/g, '').replace(',', '.'); return x === '' ? null : /^\d{1,2}(\.\d{1,3})?$/.test(x) ? Number(x) : undefined; };
const tauxPose = (e) => (e && !e.reporte ? tauxTxt(e.taux) : '');   // le champ ne porte que ce qu'il a tapé pour CE mois
const cleC = (c) => `${c.plateforme}:${c.ref}:${c.ym}`;

const Trait = ({ d, taille, trait = 2.4 }) => <svg viewBox="0 0 24 24" width={taille} height={taille} aria-hidden="true" focusable="false"><path d={d} fill="none" stroke="currentColor" strokeWidth={trait} strokeLinecap="round" strokeLinejoin="round"/></svg>;
const COCHE = 'M5 12.5l4.5 4.5L19 7.5', DROITE = 'M9 5l7 7-7 7', GAUCHE = 'M15 5l-7 7 7 7', BAS = 'M6 9l6 6 6-6';
const Logo = ({ site }) => <span className="cot-logo" data-cot-logo={site}>{LOGO[site] ? <MarqueSite site={LOGO[site]} taille={24} forme="serree" ton="herite"/> : null}</span>;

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
// Une rangée : la photo du compte (ou le logo du site), deux lignes, le montant ; elle s'ouvre au toucher, ou mène chez Vinted (`href`).
function Rangee({ signe, titre, pro = false, sous, valeur, fait = false, onClick, href, attrs }) {
  const B = onClick ? 'button' : href ? 'a' : 'div';
  return <B {...(onClick ? { type: 'button', onClick } : href ? { href, target: '_blank', rel: 'noopener noreferrer' } : {})} className="cot-r" {...(attrs || {})}>{signe}<span className="cot-r-txt"><b><span className="cot-r-nom">{titre}</span>{pro ? <i className="cot-pro">{tr('cpro.badge')}</i> : null}</b>{sous ? <small>{sous}</small> : null}</span>
    {fait || valeur != null ? <strong>{fait ? <span className="cot-fait"><Trait d={COCHE} taille={20} trait={3}/></span> : null}{valeur}</strong> : null}</B>;
}

// LE DÉTAIL D'UN SITE, sur sa rangée : la réponse et le taux de chaque compte, le montant de l'URSSAF, l'année.
function TauxCompte({ c, poser }) {
  const e = c.etat, [t, setT] = React.useState(tauxPose(e)), [refus, setRefus] = React.useState(false);
  React.useEffect(() => { setT(tauxPose(e)); setRefus(false); }, [e && e.taux, e && e.depuis, c.ym]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ecrire = () => { if (t === tauxPose(e)) return; const v = lireTaux(t); if (v === undefined || !poser(v)) setRefus(true); };
  return <><label className="cot-champ"><span>{tr('upc.taux')}</span><span className="cot-champ-v"><input data-retenue-taux="" inputMode="decimal" value={t} placeholder="—" onChange={(x) => { setT(x.target.value); setRefus(false); }} onBlur={ecrire} onKeyDown={(x) => { if (x.key === 'Enter') x.currentTarget.blur(); }}/><i aria-hidden="true">%</i></span></label>
    {refus ? <p role="status" className="cot-refus" data-retenue-refus="">{tr('upc.tauxRefus')}</p> : null}</>;
}
// SA réponse, seulement s'il la change : le type du compte a déjà répondu.
const REPONSES = [['oui', 'upc.e.oui'], ['sans', 'upc.e.sans'], ['non', 'upc.e.non']];
function Reponse({ c, poser }) {
  const [ouvert, setOuvert] = React.useState(false), e = c.etat ? c.etat.e : null;
  return <>
    <div className="cot-l"><span>{tr(c.tauxLu != null ? 'cot.tauxLu' : c.sansTaux ? 'upc.e.sans' : e ? REPONSES.find((r) => r[0] === e)[1] : c.rienPris ? 'cot.rienPris' : c.statut === 'couvert' ? 'cot.auto' : 'cot.toiMeme', { site: c.plateforme, t: tauxTxt(c.tauxLu) })}</span><button type="button" className="cot-lien" data-retenue-changer="" aria-expanded={ouvert} onClick={() => setOuvert((v) => !v)}>{tr('upc.changer')}</button></div>
    {ouvert ? <div className="cot-choix" role="group">{REPONSES.map(([k, l]) => <button key={k} type="button" className="cot-b is-calme" data-cot-choix={k} aria-pressed={e === k ? 'true' : 'false'} onClick={() => { if (poser(k)) setOuvert(false); }}>{tr(l)}</button>)}</div> : null}
  </>;
}
function DetailSite({ site, comptes, yms, releve, brut, nomDe, poser, S, ligne, caEbayC }) {
  const [ymF, setYmF] = React.useState(yms[yms.length - 1]), rel = releve && releve[ymF] && releve[ymF][site] ? releve[ymF][site] : null;
  const [cot, setCot] = React.useState(''), [ca, setCa] = React.useState(''), [refus, setRefus] = React.useState(false);
  const enregistrer = () => {
    const c = lireMontantSaisi(cot), a = String(ca).trim() ? lireMontantSaisi(ca) : null, n = c == null || (String(ca).trim() && a == null) ? null : poserReleve(brut, ymF, site, { ca: a, cotisations: c });
    if (!n) { setRefus(true); return; }
    save(CLE_RELEVE_PRECOMPTE, n); setCot(''); setCa(''); setRefus(false);
  };
  const ents = yms.map((ym) => { const e = entreeDuMois(ligne, ym); return e ? caEntrepriseDuMois(e, load(CLE_COMPTES_PRO, null)) : null; }).filter(Boolean), entC = ents.reduce((t, x) => t + x.caC, 0);
  return <div className="cot-feuille" data-cot-detail={site}>
    {comptes.map((c) => <section key={cleC(c)} data-retenue-compte={`${c.plateforme}:${c.ref}`} data-retenue-ym={c.ym} data-retenue-etat={c.luC != null ? 'lu' : c.etat ? c.etat.e : ''}>
      <b>{nomDe(c)}{yms.length > 1 ? ` · ${nomMois(c.ym)}` : ''}</b>
      {c.luC != null ? <p>{`${c.virement && !(c.luC > c.virement.c) ? tr('cot.virement') : tr('upc.lu')} : ${eur(c.luC)}`}</p> : null}
      {c.estimeC > 0 ? <p>{tr('upc.estimeA', { t: tauxTxt(c.taux) })}</p> : null}
      <Reponse c={c} poser={(e) => poser(c, e)}/>
      {c.statut === 'couvert' && c.tauxLu == null && c.luC == null ? <TauxCompte c={c} poser={(t) => poser(c, 'oui', t)}/> : null}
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

// Le jour où VRM a VU le compte passer en Pro (`proDepuis`, src/urssafPrecompte.js).
const jourDe = (ligne, uid) => { const d = ligne && ligne.proDepuis ? String(ligne.proDepuis[uid] || '') : ''; return /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T12:00:00`).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long' }) : ''; };

// Les noms des comptes Vinted : la lecture des profils, partagée (aucune requête de plus).
function useNoms(actif) {
  const [noms, setNoms] = React.useState({});
  React.useEffect(() => { if (!actif) return undefined; let stop = false; lireProfilsComptes(lireTout).then((r) => { if (!stop && Array.isArray(r)) setNoms(Object.fromEntries(r.map((x) => [String(x.uid || ''), x.login || '']))); }).catch(() => {}); return () => { stop = true; }; }, [actif]);
  return noms;
}

// Les comptes d'une période : ceux de la règle dès 2027, sinon (2026, tous à déclarer) ceux de la ligne publiée ; les autres sites, une ligne chacun.
function lignesDe({ p, ligne, comptes }) {
  const parCle = new Map(), ajouter = (k, x) => { const y = parCle.get(k); if (!y) parCle.set(k, { ...x, etats: [x] }); else { y.caC += x.caC; y.n += x.n; y.etats.push(x); } };
  for (const ym of p.yms) {
    const e = entreeDuMois(ligne, ym); if (!e) continue;
    const vus = new Set(); for (const c of comptes) if (c.ym === ym) { vus.add(c.plateforme); ajouter(`${c.plateforme}:${c.ref == null ? '' : c.ref}`, c); }
    for (const [site, x] of Object.entries(e.par || {})) {
      if (vus.has(site)) continue;
      const det = site === 'Vinted' ? e.vinted : site === 'eBay' ? e.ebay : null, L = det ? Object.entries(det) : [[null, x]];
      for (const [ref, v] of L) { const caC = Math.round(Number(v && v.ca) * 100); if (caC > 0) ajouter(`${site}:${ref == null ? '' : ref}`, { plateforme: site, ref, caC, n: Number(v.n) || 0, statut: 'aDeclarer', ym }); }
    }
  }
  return [...parCle.values()];
}

// `p` : la période choisie ({ cle, yms, nom, etat, ca, apayer, avant, ouvreLe, faitLe, payeC, ecart, apayerEcart, declarer, corriger, detail, manque }).
export function EcranCotisations({ p, suivante = null, onChoix, ligne, PC, accounts = null }) {
  const { ctx, releve, brut } = PC;
  const yms = p.yms.filter((ym) => ym >= DEBUT_PRECOMPTE.Vinted), noms = useNoms(true), [detail, setDetail] = React.useState(null);
  const parts = yms.map((ym) => partageMois({ entree: entreeDuMois(ligne, ym) || { ym, ca: 0 }, ...ctx })).filter((x) => x.concerne);
  const comptes = parts.flatMap((x) => x.comptes.map((c) => ({ ...c, ym: x.ym })));
  const nomDe = (c) => (c.plateforme === 'Vinted' && c.ref != null ? noms[c.ref] || ((accounts || []).find((a) => String(a.vinted_user_id) === String(c.ref)) || {}).login : c.plateforme === 'eBay' && c.ref != null ? (() => { const x = (PC.comptesEbay || []).find((y) => y && (y.ref || (y.principal ? 'principal' : y.cle)) === c.ref); return (x && x.pseudo) || (x ? nomCompteEbay(x) : ''); })() : '') || (c.plateforme === 'Vestiaire' ? 'Vestiaire Collective' : c.plateforme);
  const poser = (c, e, taux = null) => { const n = poserRetenue(load(CLE_RETENUES, {}), { plateforme: c.plateforme, ref: c.ref, ym: c.ym, e, taux }); if (!n) return false; save(CLE_RETENUES, n); return true; };
  const L = lignesDe({ p, ligne, comptes }), pas = (c) => c.statut === 'couvert';
  const pros = L.filter((x) => x.etats.some(pas)), autres = L.filter((x) => x.etats.some((c) => (!pas(c) || c.nulC > 0) && c.caC > 0));
  const incertain = parts.some((x) => x.etat === 'incoherent' || x.etat === 'encours');
  const couvertC = comptes.reduce((t, c) => t + (pas(c) ? c.caC - (c.nulC || 0) : 0), 0), ouvert = comptes.some((c) => c.statut === 'aVerifier' && c.caC > 0);
  // Un site : le relevé recopié vaut pour toute la plateforme ; sinon, compte par compte.
  const prisDe = (x) => { const cs = x.etats.filter((c) => pas(c) || c.luC != null), seul = pros.filter((y) => y.plateforme === x.plateforme).length === 1, rels = x.etats.map((c) => (releve && releve[c.ym] ? releve[c.ym][x.plateforme] : null));
    if (rels.some(Boolean)) return seul && rels.every(Boolean) ? { c: rels.reduce((t, r) => t + r.cotC, 0), approx: false } : null;
    if (cs.some((c) => c.estimeC == null && pas(c)) || cs.every((c) => c.luC == null && !(c.estimeC > 0) && !(c.taux === 0))) return null;
    return { c: cs.reduce((t, c) => t + (c.luC || 0) + (c.estimeC || 0), 0), approx: cs.some((c) => c.estimeC > 0) }; };
  const enPlus = p.etat === 'declaree' && p.ecart > 0, regle = p.etat === 'declaree' && !enPlus;
  const caC = enPlus ? Math.round(p.ecart * 100) : p.ca == null || incertain ? null : Math.round(p.ca * 100);
  // A : des ventes couvertes, et rien d'autre à déclarer. Un autre compte ou un autre site existe ⇒ l'URSSAF peut attendre un « 0 ».
  const rien = !regle && !enPlus && caC === 0 && couvertC > 0 && !ouvert && !incertain && !(p.manque > 0) && !p.partiel;
  const autreActivite = rien && (Object.values(ctx.typesVinted || {}).some((t) => t !== 'pro') || (ligne && Array.isArray(ligne.mois) ? ligne.mois : []).some((m) => m && m.par && Object.entries(m.par).some(([k, v]) => k !== 'Vinted' && Number(v && v.ca) > 0)));
  const part = regle || rien ? 1 : caC == null || !(couvertC + caC > 0) ? 0 : couvertC / (couvertC + caC);
  const bas = rien ? tr('cot.auto', { site: pros.every((x) => x.plateforme === 'Vinted') ? 'Vinted' : pros[0].plateforme }) : regle ? (p.payeC != null ? tr('cot.payes', { x: eur(p.payeC) }) : '') : p.etat === 'en_cours' ? (p.ouvreLe ? tr('cot.des', { date: p.ouvreLe }) : '') : p.etat === 'en_retard' || enPlus ? tr('cot.retard') : p.avant ? tr('upc.avantLe', { date: p.avant }) : '';
  const bouton = regle || rien || p.etat === 'en_cours' ? null : { t: enPlus ? tr('cot.ajouter', { x: rond(caC) }) : caC == null || (ouvert && caC === 0) ? tr('cot.declarer') : tr('cot.bouton', { x: rond(caC) }), k: enPlus ? 'corriger' : 'declarer', f: enPlus ? p.corriger : p.declarer };
  const photo = (x) => (x.plateforme === 'Vinted' && x.ref != null ? <AvatarCompte compte={{ uid: x.ref, login: nomDe(x), site: 'vinted' }} taille={44} site={false}/> : <Logo site={x.plateforme}/>);
  const gros = regle ? tr('cot.regle') : rien ? tr('cot.rien') : caC == null || (ouvert && caC === 0) ? '—' : rond(caC);
  const annee = yms.length ? yms[0].slice(0, 4) : null, S = annee ? statsPrecompte({ ligne, ...ctx, annee }) : null, cumul = S && S.concerne ? (S.cumulCotC != null ? { c: S.cumulCotC + (S.cumulEstimeC || 0), approx: S.cumulEstimeC > 0 } : S.cumulEstimeC > 0 ? { c: S.cumulEstimeC, approx: true } : null) : null;
  const tauxDe = (x) => { const t = [...new Set(x.etats.map((c) => c.tauxLu).filter((v) => v != null))]; return t.length === 1 ? t[0] : null; };   // le taux LU sur sa page Vinted
  const ecrit = (x) => (x == null ? '—' : `${x.approx ? '≈ ' : ''}${eur(x.c)}`);
  const D = detail ? { site: detail, comptes: comptes.filter((c) => c.plateforme === detail && c.ref != null && c.statut !== 'particulier'), caEbayC: detail === 'eBay' ? (parts.map((x) => x.caDeclareParEbayC).find((x) => x != null) ?? null) : null } : null;
  const ventesDe = (n) => tr('dg.site.ventes', { n });
  return <section className="cot" data-declarer-urssaf="" data-cot={regle ? 'regle' : rien ? 'rien' : 'reste'} data-cot-periode-vue={p.cle} data-cot-ventes={caC == null ? '' : caC} data-cot-couvert={couvertC} data-cot-moins={ouvert ? '1' : undefined} data-cot-zero={autreActivite ? '1' : undefined}>
    <Anneau part={part} haut={regle ? p.nom : rien ? tr('cot.comptePro', { n: pros.length }) : enPlus ? tr('cot.manqueDecl') : ouvert && caC > 0 ? tr('cot.toiMoins') : tr('cot.toi')} gros={gros} bas={bas}/>
    <div className="cot-suite">
      {autres.length && !regle ? <><h2 className="cot-h">{tr(pros.length ? 'cot.autres' : 'cot.comptes')}</h2><div className="cot-groupe" data-cot-groupe="autres">
        {autres.map((x) => { const inconnu = x.etats.some((c) => c.statut === 'aVerifier'), rienPris = x.etats.some((c) => c.rienPris || c.nulC > 0), pro = x.etats.some((c) => c.type === 'pro'), a = x.etats.reduce((t, c) => t + (pas(c) ? c.nulC || 0 : c.caC), 0), passage = x.etats.find((c) => c.passage), v = x.plateforme === 'Vinted' && x.ref != null;
          // eBay annonce lui aussi un prélèvement en 2027 pour les comptes pro : tant que rien n'est lu, recopié ou dit, la ligne prévient (jamais deux fois sans le dire).
          const ebayPeut = x.plateforme === 'eBay' && x.etats.some((c) => c.type === 'pro' && c.ym >= DEBUT_PRECOMPTE.eBay && c.statut === 'aDeclarer' && !c.etat);
          return <Rangee key={`${x.plateforme}:${x.ref}`} signe={photo(x)} titre={nomDe(x)} pro={pro} sous={x.etats.some((c) => c.sansTaux) ? tr('upc.e.sans') : ebayPeut ? tr('cot.ebayPeut') : rienPris ? tr('cot.rienPris', { site: x.plateforme }) : passage ? tr('cot.passage', { date: jourDe(ligne, x.ref) }) : inconnu ? tr(v ? 'cot.typePasLu' : 'cot.typePasLuSite') : ventesDe(x.n)} valeur={inconnu && !rienPris ? `${rond(a)} ?` : rond(a)}
            onClick={v && inconnu && !passage ? undefined : pro ? () => setDetail(x.plateforme) : p.detail} href={v && inconnu && !passage ? `https://www.vinted.fr/member/${encodeURIComponent(x.ref)}` : undefined}
            attrs={{ 'data-cot-compte': `${x.plateforme}:${x.ref == null ? '' : x.ref}`, 'data-cot-etat': rienPris ? 'rien-pris' : ebayPeut ? 'peut-etre' : inconnu ? 'pas-su' : 'a-declarer', 'data-cot-ca': a }}/>; })}
      </div></> : null}
      {!autres.length && !regle && !rien ? <div className="cot-groupe"><Rangee signe={<span className="cot-rond"/>} titre={tr('cot.toi')} sous={p.avant ? tr('upc.avantLe', { date: p.avant }) : ''} valeur={gros} onClick={p.detail} attrs={{ 'data-cot-toi': 'detail' }}/></div> : null}
      {p.manque > 0 && !regle ? <div className="cot-groupe"><button type="button" className="cot-manque" data-cot-manque={p.manque} onClick={p.detail}><span>{tr('cot.manque', { n: p.manque })}</span><Trait d={DROITE} taille={18} trait={2.2}/></button></div> : null}
      {regle ? <div className="cot-groupe"><Rangee signe={<span className="cot-rond is-fait"><Trait d={COCHE} taille={16} trait={3}/></span>} titre={tr('cot.parToi')} sous={p.faitLe ? tr('cot.le', { date: p.faitLe }) : ''} valeur={p.declareC == null ? '—' : rond(p.declareC)} onClick={p.detail} attrs={{ 'data-cot-toi': 'fait' }}/></div> : null}
      {pros.length ? <>{rien ? null : <h2 className="cot-h">{tr('cot.faitPar', { site: [...new Set(pros.map((x) => x.plateforme))].join(', ') })}</h2>}<div className="cot-groupe" data-cot-groupe="pros">
        {pros.map((x) => { const pris = prisDe(x), tard = pris ? null : x.etats.map((c) => c.virement).find((v) => v && v.le > yms[yms.length - 1]);
          return <Rangee key={`${x.plateforme}:${x.ref}`} signe={photo(x)} titre={nomDe(x)} pro={x.etats.some((c) => c.type === 'pro')} fait sous={tard ? tr('cot.plusTard', { mois: nomMois(tard.le) }) : tauxDe(x) != null ? `${rien ? tr('cot.sur', { x: rond(x.caC) }) : tr('cot.preleve', { site: x.plateforme })} · ${tauxTxt(tauxDe(x))}\u00a0%` : rien ? tr('upc.ventesDe', { x: rond(x.etats.reduce((t, c) => t + (pas(c) ? c.caC - (c.nulC || 0) : 0), 0)) }) : tr('cot.rienPetit')} valeur={rien ? ecrit(pris) : null} onClick={() => setDetail(x.plateforme)}
            attrs={{ 'data-cot-compte': `${x.plateforme}:${x.ref == null ? '' : x.ref}`, 'data-cot-etat': 'fait', 'data-cot-taux': tauxDe(x) == null ? '' : tauxDe(x), 'data-cot-pris': pris ? pris.c : '', 'data-cot-approx': pris && pris.approx ? '1' : undefined }}/>; })}
      </div></> : null}
      {autreActivite ? <button type="button" className="cot-zero" data-cot-zero-geste="" onClick={p.declarer}>{tr('cot.zero')}</button> : null}
      {rien && S ? <button type="button" className="cot-suivante" data-cot-cumul={cumul ? cumul.c : ''} onClick={() => setDetail(pros[0].plateforme)}><span>{tr('cot.depuis', { site: pros[0].plateforme })}</span><b>{ecrit(cumul)}</b><Trait d={DROITE} taille={18} trait={2.2}/></button> : null}
      {regle && suivante ? <button type="button" className="cot-suivante" data-cot-suivante={suivante.cle} onClick={() => onChoix(suivante.cle)}><span>{tr('cot.prochaine')}</span><b>{suivante.nom} · {tr('upc.avantLe', { date: suivante.avant })}</b><Trait d={DROITE} taille={18} trait={2.2}/></button> : null}
      {bouton ? <button type="button" className="cot-b is-plein cot-geste" data-cot-geste={bouton.k} onClick={bouton.f}>{bouton.t}</button> : null}
    </div>
    <Feuille ouverte={!!D} onFermer={() => setDetail(null)} titre={D ? tr('cot.detail', { site: D.site }) : ''}>
      {D ? <DetailSite {...D} yms={yms} releve={releve} brut={brut} nomDe={nomDe} ligne={ligne} poser={poser} S={S}/> : null}
    </Feuille>
  </section>;
}
