// ════════════════════════════════════════════════════════════════════════════
//  « PRÉLEVÉ PAR TES SITES » (22 déc. 2026, refaite le 31 déc. pour les cotisations 2027)
// ════════════════════════════════════════════════════════════════════════════
// La règle : src/urssafPrecompte.js (pure) ; les faits : docs/passation/2026-12-31-cotisations-2027.md.
// UN mois à la fois : ce que Vinted ou eBay a déjà prélevé (LU ; l'ESTIMÉ est dit et écrit à part, jamais additionné), et UNE ligne par
// compte pro, où il répond une fois : « Prélève » (son taux, facultatif) · « Aucun taux ce mois-ci » · « Pas concerné ».
// Rien avant le 1er janvier 2027 (heure de Paris), rien sans compte pro : un compte particulier seul ne voit pas cette carte.
// (31 déc. au soir) Les deux chiffres sont NOMMÉS : des VENTES à déclarer, des COTISATIONS prélevées ; ceux du mois affiché, jamais de l'année.
// Tant qu'une réponse manque, les ventes sont dites « au moins ». Jamais « encaissé ».
import './declare/preleve.css';
import React, { useState } from 'react';
import { Bouton, Pourquoi, save, load, fmt, useComptesEbay, useTypesVinted, useLigneSynchro, lireMontantSaisi, tauxUrssaf, aPayerUrssaf, lireTout, nomCompteEbay } from './App.jsx';
import { lireProfilsComptes } from './lectureProfils.js';
import { MarqueSite } from './plateformes/MarqueSite.jsx';
import { tr, localeCourante } from './i18n/index.js';
import { CLE_COMPTES_PRO, caEntrepriseDuMois } from './comptesEntreprise.js';   // (22 déc.) les comptes pro reliés à SON entreprise
import { CLE_RELEVE_PRECOMPTE, CLE_RETENUES, DEBUT_PRECOMPTE, PLATEFORMES_PRECOMPTE, typesEbayDuRegistre, lireReleve, poserReleve, retirerReleve, partageMois, statsPrecompte, poserRetenue, etatRetenue, retenueDeVente, precompteCommence, moisAParis } from './urssafPrecompte.js';

const lireBrut = () => { const v = load(CLE_RELEVE_PRECOMPTE, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };

// Les comptes eBay (types LUS) et le relevé recopié — une lecture, pour la carte, la prévision et le registre.
const lireRetenues = () => { const v = load(CLE_RETENUES, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
// Sur UNE vente Vinted versée depuis 2027 : ce que Vinted a prélevé et ce qui arrive sur le solde. LU, ou « estimé » sur SA réponse ; sinon rien.
export function RetenueVente({ prix, tx, uid, versements }) {
  const verse = versements && tx != null ? versements[String(tx)] : null, t = verse ? Date.parse(verse) : NaN, ym = Number.isFinite(t) ? moisAParis(t) : '';
  if (prix == null || !ym || ym < DEBUT_PRECOMPTE.Vinted) return null;
  const lus = versements.__vrmRetenues, r = retenueDeVente({ prixC: Math.round(Number(prix) * 100), ym, plateforme: 'Vinted', lu: lus instanceof Map ? lus.get(String(tx)) || null : null, etat: etatRetenue(load(CLE_RETENUES, null), 'Vinted', uid == null ? null : String(uid), ym), tauxDefaut: tauxUrssaf(ym) });
  if (!r || r.cotC == null) return null;
  const e = r.source === 'estime' ? '≈ ' : '';
  return <>
    <div className="vrm-recap-ligne" data-retenue-vente={r.cotC} data-retenue-source={r.source}><dt>{tr('upc.v.preleve', { t: tauxTxt(r.taux) })}{e ? ` · ${tr('upc.estime')}` : ''}</dt><dd>{e}{eur(r.cotC)}</dd></div>
    <div className="vrm-recap-ligne" data-retenue-net={r.netC}><dt>{tr('upc.v.verse')}</dt><dd>{e}{eur(r.netC)}</dd></div>
  </>;
}
export function usePrecompte() {
  const comptes = useComptesEbay();
  const typesVinted = useTypesVinted();   // (22 déc., Vinted comme eBay) le type LU de chaque compte Vinted (src/comptePro.js)
  const [brut, pret] = useLigneSynchro(CLE_RELEVE_PRECOMPTE, lireBrut);
  // (23 déc., train app 5) des valeurs STABLES d'un rendu à l'autre : Comptabilité (toujours montée) ne recalcule pas son
  // précompte à chaque rendu (banc rendus-moteur M3).
  const types = React.useMemo(() => typesEbayDuRegistre(comptes), [comptes]);
  const b = pret ? brut : null;
  const releve = React.useMemo(() => lireReleve(b), [b]);
  // (31 déc., cotisations 2027) SA réponse par compte (« Vinted prélève », taux), relue à chaque réponse.
  const [retenues, pretR] = useLigneSynchro(CLE_RETENUES, lireRetenues);
  const reglage = pretR ? retenues : null;
  const ctx = React.useMemo(() => ({ types, typesVinted, releve, reglage, taux: tauxUrssaf }), [types, typesVinted, releve, reglage]);
  return React.useMemo(() => ({ ...ctx, ctx, comptesEbay: comptes, brut: b, pret: pret && pretR }), [ctx, comptes, b, pret, pretR]);
}

const eur = (c) => (c == null ? '—' : fmt(c / 100));
const nomMois = (ym, seul = false) => { const [y, m] = String(ym).split('-'); const t = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString(localeCourante(), seul ? { month: 'long' } : { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1); };
const pct = (x) => (x == null ? '—' : `${Math.round(x * 100)} %`);
const tauxTxt = (t) => (t == null ? '' : String(Math.round(t * 1000) / 1000).replace('.', ','));
// Un taux tapé (« 12,3 ») : vide ⇒ null ; illisible ⇒ undefined (rien n'est écrit).
const lireTaux = (t) => { const x = String(t == null ? '' : t).replace(/[\s\u00a0%]/g, '').replace(',', '.'); return x === '' ? null : /^\d{1,2}(\.\d{1,3})?$/.test(x) ? Number(x) : undefined; };
const LOGO = { Vinted: 'vinted', eBay: 'ebay' };

// Les noms des comptes Vinted : la lecture des profils, partagée (aucune requête de plus).
function useNomsVinted(actif) {
  const [noms, setNoms] = useState({});
  React.useEffect(() => { if (!actif) return undefined; let stop = false; lireProfilsComptes(lireTout).then((r) => { if (!stop && Array.isArray(r)) setNoms(Object.fromEntries(r.map((x) => [String(x.uid || ''), x.login || '']))); }).catch(() => {}); return () => { stop = true; }; }, [actif]);
  return noms;
}

// UN COMPTE : sa réponse, en trois boutons qui disent où regarder ; une fois donnée, une ligne et « Changer ». Ce qui est LU n'est pas demandé.
const REPONSES = [['oui', 'upc.e.oui', 'upc.ou.oui'], ['sans', 'upc.e.sans', 'upc.ou.sans'], ['non', 'upc.e.non', 'upc.ou.non']];
// Le champ du taux ne porte QUE ce qu'il a tapé pour CE mois : ni le taux de ses réglages, ni celui d'un mois d'avant.
const tauxPose = (e) => (e && !e.reporte ? tauxTxt(e.taux) : '');
function LigneCompte({ c, nom, poser }) {
  const e = c.etat || null, [t, setT] = useState(tauxPose(e)), [refus, setRefus] = useState(false), [change, setChange] = useState(false);
  React.useEffect(() => { setT(tauxPose(e)); setRefus(false); setChange(false); }, [e && e.e, e && e.taux, e && e.depuis]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ecrireTaux = () => { const v = lireTaux(t); if (v === undefined || !poser('oui', v)) setRefus(true); };
  const choisir = (k) => { if (e && e.e === k && !e.reporte) setChange(false); else poser(k, null); };
  const lu = c.luC != null, demande = !lu && (!e || change), dite = !lu && e && !change ? REPONSES.find((r) => r[0] === e.e) : null;
  return <li className="upc-compte" data-retenue-compte={`${c.plateforme}:${c.ref}`} data-retenue-etat={lu ? 'lu' : e ? e.e : ''} data-retenue-reporte={e && e.reporte ? '1' : undefined}>
    <div className="upc-qui"><MarqueSite site={LOGO[c.plateforme]} taille={24} forme="tuile" ton="encre"/>
      <span className="upc-nom">{nom || c.plateforme}<small>{lu ? tr('upc.lu') : dite ? tr(dite[1]) : c.caC > 0 ? tr('upc.ventesDe', { x: eur(c.caC) }) : ''}</small></span>
      {dite ? <button type="button" className="sb-lien upc-changer" data-retenue-changer="" onClick={() => setChange(true)}>{tr('upc.changer')}</button> : null}
    </div>
    {dite && e.e === 'oui' ? <label className="upc-taux"><span>{tr('upc.taux')}</span><input data-retenue-taux="" inputMode="decimal" value={t} placeholder="—" onChange={(x) => { setT(x.target.value); setRefus(false); }} onBlur={() => { if (t !== tauxPose(e)) ecrireTaux(); }} onKeyDown={(x) => { if (x.key === 'Enter') x.currentTarget.blur(); }}/><span aria-hidden="true">%</span></label> : null}
    {demande ? <div className="upc-rep" role="group" aria-label={tr('upc.q')}>{REPONSES.map(([k, l, ou]) => <button key={k} type="button" className="upc-rep-b" data-retenue-choix={k} aria-pressed={e && e.e === k ? 'true' : 'false'} onClick={() => choisir(k)}><b>{tr(l)}</b><small>{tr(k === 'oui' && c.plateforme !== 'Vinted' ? 'upc.ou.espace' : ou)}</small></button>)}</div> : null}
    {refus ? <small role="status" className="upc-refus" data-retenue-refus="">{tr('upc.tauxRefus')}</small> : null}
  </li>;
}

// `yms` : les mois que le guide fait déclarer ; aucun en 2027 (en janvier, on déclare décembre) ⇒ le mois en cours.
export function CartePrecompte({ ligne, yms = null, quand = '', dues = null, maintenant = new Date() }) {
  const PC = usePrecompte(), { types, typesVinted, releve, reglage, ctx, brut, pret } = PC;
  const commence = precompteCommence(maintenant), noms = useNomsVinted(commence);
  const [form, setForm] = useState(null);   // null | { ym, pl, ca, cot, refus }
  const [choisi, setChoisi] = useState(null);
  if (!commence) return null;
  const courant = moisAParis(maintenant), annee = courant.slice(0, 4), premier = DEBUT_PRECOMPTE.Vinted;
  const S = statsPrecompte({ ligne, ...ctx, annee });
  const entreeDe = (ym) => (ligne && Array.isArray(ligne.mois) ? ligne.mois.find((m) => m && m.ym === ym) : null) || null;
  // Les comptes pro connus, même sans vente ce mois-là : la question se pose dès le 1er janvier.
  const pros = [...Object.entries(typesVinted || {}).filter(([, t]) => t === 'pro').map(([ref]) => ['Vinted', ref]), ...Object.entries(types || {}).filter(([, t]) => t === 'pro').map(([ref]) => ['eBay', ref])];
  const duGuide = (yms || []).filter((ym) => ym >= premier && ym <= courant), mois = duGuide.length ? duGuide : [courant];
  const partDe = (ym) => { const e = entreeDe(ym); return partageMois({ entree: e || { ym, ca: 0 }, ...ctx }); };
  if (!S.concerne && !pros.length && !form) return null;
  const parts = mois.map((ym) => ({ ym, P: partDe(ym) })), aDire = parts.find((x) => x.P.concerne && x.P.aVerifierC > 0);
  const ym = choisi && mois.includes(choisi) ? choisi : aDire ? aDire.ym : mois[mois.length - 1], P = parts.find((x) => x.ym === ym).P;
  const parCompte = new Map((P.comptes || []).filter((c) => c.ref != null && c.statut !== 'particulier').map((c) => [`${c.plateforme}:${c.ref}`, c]));
  for (const [plateforme, ref] of pros) if (!parCompte.has(`${plateforme}:${ref}`)) parCompte.set(`${plateforme}:${ref}`, { plateforme, ref, caC: 0, luC: null, etat: etatRetenue(reglage, plateforme, ref, ym) });
  // La question ne se pose que quand elle sert : un compte sans réponse et sans vente payée ce mois-ci ne demande rien.
  const comptes = [...parCompte.values()].filter((c) => c.caC > 0 || c.etat);
  // LES DEUX CHIFFRES du mois affiché : les ventes qui restent à déclarer, et les cotisations déjà prises (LU ; l'estimé à part, jamais additionné).
  const R = P, sur = R.concerne && R.etat !== 'incoherent' && R.etat !== 'encours', lu = sur ? R.dejaPayeC : null, est = sur ? R.estimeC : null;
  const val = lu != null ? lu : sur && R.couvertC > 0 ? est : null, estimeSeul = lu == null && val != null;
  const nomsSites = R.concerne ? Object.entries(R.parPlateforme).filter(([, y]) => y.couvertC > 0 || y.aVerifierC > 0 || y.dejaPayeC != null).map(([k]) => k) : [];
  // Une réponse manque ⇒ le reste n'est qu'un minimum : « au moins », et un minimum nul est « — » (§5).
  const ouvert = sur && R.aVerifierC > 0, resteTxt = !sur || (ouvert && !(R.resteC > 0)) ? '—' : eur(R.resteC);
  const aPayer = sur && R.resteC > 0 ? aPayerUrssaf(R.resteC / 100, tauxUrssaf(ym)) : null;
  // Le taux de l'estimation, dit : SON taux du compte, sinon celui de ses réglages.
  const tauxEst = [...new Set((R.comptes || []).filter((c) => c.estimeC > 0).map((c) => tauxTxt(c.taux)))];
  const nomDe = (c) => (c.plateforme === 'Vinted' ? noms[c.ref] : (() => { const x = (PC.comptesEbay || []).find((y) => y && (y.ref || (y.principal ? 'principal' : y.cle)) === c.ref); return (x && x.pseudo) || (typeof nomCompteEbay === 'function' && x ? nomCompteEbay(x) : ''); })());
  const poser = (c) => (e, taux) => { const n = poserRetenue(load(CLE_RETENUES, {}), { plateforme: c.plateforme, ref: c.ref, ym, e, taux }); if (!n) return false; save(CLE_RETENUES, n); return true; };
  const moisChoix = [];
  for (let d = new Date(maintenant.getFullYear(), maintenant.getMonth() - 1, 1), i = 0; i < 12; i++, d.setMonth(d.getMonth() - 1)) { const x = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; if (x >= premier && x < courant) moisChoix.push(x); }
  const enregistrer = () => {
    const cot = lireMontantSaisi(form.cot), ca = String(form.ca || '').trim() ? lireMontantSaisi(form.ca) : null;
    const nouveau = cot == null || (String(form.ca || '').trim() && ca == null) ? null : poserReleve(brut, form.ym, form.pl, { ca, cotisations: cot });
    if (!nouveau) { setForm((f) => ({ ...f, refus: true })); return; }
    save(CLE_RELEVE_PRECOMPTE, nouveau); setForm(null);
  };
  const E = P.concerne && entreeDe(ym) ? caEntrepriseDuMois(entreeDe(ym), load(CLE_COMPTES_PRO, null)) : null;   // (22 déc.) les comptes RELIÉS seuls
  const du = Array.isArray(dues) ? dues : [];   // les déclarations de 2026 encore dues passent AVANT « rien à faire »
  const passes = S.parMois.filter((m) => m.ym !== ym);
  return (
    <section className="gx-carte n-dg-cadre upc" data-precompte="" data-precompte-etat={P.concerne ? P.etat : 'releve'} data-precompte-ym={ym}>
      <header className="n-dg-cadre-tete"><h3>{tr('upc.titre')}</h3><span className="gx-couv">{nomMois(ym)}</span></header>
      {R.concerne ? <span hidden data-precompte-deja={lu == null ? '' : lu} data-precompte-estime={est == null ? '' : est} data-precompte-deja-partiel={P.dejaPayePartiel ? '1' : undefined} data-precompte-reste={sur ? R.resteC : ''} data-precompte-partiel={R.aVerifierC > 0 ? '1' : undefined}/> : null}
      {R.concerne ? <div className="upc-deux">
        <div data-precompte-grand="reste" data-precompte-ouvert={ouvert ? '1' : undefined}><span className="upc-dit">{tr('upc.ventesReste')}</span><b className="upc-val">{ouvert && R.resteC > 0 ? <i className="upc-moins">{tr('upc.auMoins', { x: '' }).trim()} </i> : null}{resteTxt}</b>
          <small className="upc-sous">{[aPayer != null ? tr('upc.cotisAPayer', { x: ouvert ? tr('upc.auMoins', { x: eur(Math.round(aPayer * 100)) }) : `≈ ${eur(Math.round(aPayer * 100))}` }) : ''].filter(Boolean).join('')}{duGuide.length && quand ? <span className="upc-quand" data-precompte-quand="">{quand}</span> : null}</small></div>
        <div data-precompte-grand="preleve" data-precompte-source={val == null ? '' : estimeSeul ? 'estime' : 'lu'}><span className="upc-dit">{nomsSites.length === 1 ? tr('upc.cotisPar', { site: nomsSites[0] }) : tr('upc.cotisSites')}</span><b className="upc-val">{val == null ? '—' : estimeSeul ? `≈ ${eur(val)}` : eur(val)}</b>
          <small className="upc-sous">{[val == null ? '' : estimeSeul ? (tauxEst.length === 1 ? tr('upc.estimeA', { t: tauxEst[0] }) : tr('upc.estime')) : tr('upc.luCourt'), sur && R.couvertC > 0 ? tr('upc.surVentes', { x: eur(R.couvertC) }) : '', lu != null && est > 0 ? tr('upc.estimeEnPlus', { x: eur(est) }) : ''].filter(Boolean).join(' · ')}</small></div>
      </div> : <div className="upc-rien" data-precompte-rien={du.length ? 'due' : 'jour'}>
        {du.length ? <ul className="upc-dues">{du.map((d) => <li key={d.label}><button type="button" className="upc-due" data-precompte-due={d.etat} onClick={d.onClick}><b>{d.label}</b><span>{d.etat === 'en_retard' ? tr('upc.dueRetard') : tr('upc.avantLe', { date: d.date })}</span><i aria-hidden="true">›</i></button></li>)}</ul> : null}
        {du.length ? <p className="upc-sous">{tr('upc.rien2027')}</p> : <b>{tr('upc.rien')}</b>}<p className="upc-sous">{tr('upc.rienSuite')}</p></div>}
      {mois.length > 1 ? <div className="gx-seg" role="group" aria-label={tr('upc.champ.mois')}>{mois.map((x) => <button key={x} type="button" className="gx-choix" data-precompte-choix-mois={x} aria-pressed={x === ym ? 'true' : 'false'} onClick={() => setChoisi(x)}>{nomMois(x, true)}</button>)}</div> : null}
      {P.concerne && P.aVerifierC > 0 ? <p className="upc-adire" data-precompte-averifier={P.aVerifierC}>{tr('upc.aVerifier', { x: eur(P.aVerifierC) })}</p> : null}
      {comptes.length ? <><ul className="upc-comptes">{comptes.map((c) => <LigneCompte key={`${c.plateforme}:${c.ref}:${ym}`} c={c} nom={nomDe(c)} poser={poser(c)}/>)}</ul></> : null}
      {E ? <div className="upc-ligne" data-precompte-entreprise={E.caC} data-precompte-entreprise-partiel={E.partiel ? '1' : undefined}><span>{tr('upc.entreprise')}</span><b>{E.partiel ? tr('upc.auMoins', { x: eur(E.caC) }) : eur(E.caC)}</b></div> : null}
      {passes.length || Object.keys(releve).length ? <details className="upc-annee" data-precompte-stats=""><summary>{tr('upc.depuis', { annee })}<span className="upc-chev" aria-hidden="true">›</span></summary>
        {/* Un seul mois : le cumul serait le nombre déjà écrit au-dessus. */}
        {passes.length ? <div className="upc-ligne"><span>{tr('upc.cumul', { annee })}</span><b data-precompte-cumul={S.cumulCotC == null ? '' : S.cumulCotC}>{eur(S.cumulCotC)}</b></div> : null}
        {S.cumulEstimeC > 0 ? <div className="upc-ligne"><span>{tr('upc.cumulEstime')}</span><b data-precompte-cumul-estime={S.cumulEstimeC}>{`≈ ${eur(S.cumulEstimeC)}`}</b></div> : null}
        <div className="upc-ligne"><span>{tr('upc.part')}</span><b data-precompte-part={S.partCouverte == null ? '' : S.partCouverte.toFixed(4)}>{pct(S.partCouverte)}</b></div>
        {S.parMois.map((m) => { const rec = releve[m.ym] ? Object.keys(releve[m.ym]) : []; return <div key={m.ym} className="upc-ligne" data-precompte-mois={m.ym} data-precompte-mois-cot={m.cotC == null ? '' : m.cotC}>
          <span>{nomMois(m.ym)}</span>
          <span className="upc-fin"><b>{m.cotC != null ? eur(m.cotC) : m.estimeC > 0 ? `≈ ${eur(m.estimeC)}` : '—'}</b>{rec.length ? <button type="button" className="sb-lien" data-precompte-retirer={m.ym} onClick={() => save(CLE_RELEVE_PRECOMPTE, rec.reduce((b, pl) => retirerReleve(b, m.ym, pl), brut))}>{tr('upc.retirer')}</button> : null}</span>
        </div>; })}
      </details> : null}
      {form ? (
        <div className="upc-form" data-precompte-form="">
          <p className="upc-sous">{tr('upc.recopier.titre')}</p>
          <label>{tr('upc.champ.mois')}<select data-precompte-champ-mois="" value={form.ym} onChange={(e) => setForm((f) => ({ ...f, ym: e.target.value, refus: false }))}>{moisChoix.map((x) => <option key={x} value={x}>{nomMois(x)}</option>)}</select></label>
          <label>{tr('upc.champ.plateforme')}<select data-precompte-champ-plateforme="" value={form.pl} onChange={(e) => setForm((f) => ({ ...f, pl: e.target.value, refus: false }))}>{PLATEFORMES_PRECOMPTE.map((pl) => <option key={pl} value={pl}>{pl}</option>)}</select></label>
          <label>{tr('upc.champ.cot')}<input data-precompte-champ-cot="" inputMode="decimal" value={form.cot} onChange={(e) => setForm((f) => ({ ...f, cot: e.target.value, refus: false }))}/></label>
          <label>{tr('upc.champ.ca')}<input data-precompte-champ-ca="" inputMode="decimal" value={form.ca} onChange={(e) => setForm((f) => ({ ...f, ca: e.target.value, refus: false }))}/></label>
          {form.refus ? <p data-precompte-refus="" role="status" className="upc-refus">{tr('upc.refus')}</p> : null}
          <div className="upc-gestes"><Bouton variante="secondaire" data-precompte-enregistrer="" disabled={!form.ym} onClick={enregistrer}>{tr('upc.enregistrer')}</Bouton><Bouton variante="discret" onClick={() => setForm(null)}>{tr('upc.annuler')}</Bouton></div>
        </div>
      ) : (
        <>
          {moisChoix.length && pret && R.concerne && (est !== 0 || R.aVerifierC > 0) ? <div className="upc-gestes"><Bouton variante="secondaire" icone="doc" data-precompte-recopier="" onClick={() => setForm({ ym: moisChoix.includes(ym) ? ym : moisChoix[0], pl: nomsSites.length === 1 ? nomsSites[0] : pros.length && pros.every(([p]) => p === 'eBay') ? 'eBay' : 'Vinted', ca: '', cot: '', refus: false })}>{tr('upc.recopier')}</Bouton><small className="upc-sous">{tr('upc.recopier.sert')}</small></div> : null}
          <Pourquoi>{tr('upc.pourquoi')}{P.caDeclareParEbayC != null ? <span data-precompte-ca-ebay={P.caDeclareParEbayC} style={{ display: 'block', marginTop: 6 }}>{tr('upc.caEbay', { x: eur(P.caDeclareParEbayC) })}</span> : null}</Pourquoi>
        </>
      )}
    </section>
  );
}
