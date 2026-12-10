// ════════════════════════════════════════════════════════════════════════════
// eBAY → CHIFFRES (9 déc., lot ebay-chiffres — Julien : « fais tout »). Trois blocs, LECTURE SEULE :
//   1. « Où cette paire te rapporte le plus » — la calculette qui existe (src/ouVendre.js + src/OuVendre.jsx,
//      posée par la coque : `ouVendre`) : au même prix saisi, le net de chaque site ; aucun prix proposé (§3).
//   2. « Ce qui part vite sur eBay » — délai médian eBay contre Vinted, par modèle · marque · taille
//      (src/ebay/chiffres.js `comparerVite`) ; un petit échantillon est DIT, jamais une tendance.
//   3. « Le relevé eBay du mois » — les lignes eBay du CA déclaré (`ventesDeclarables`, daté au versement),
//      frais, sponsorisation lue, reçu ; comparé au centime à Argent ; export CSV et PDF.
// Aucune écriture, aucun appel à eBay : des lignes de la base PROJETÉES (§4.4) et les règles de l'app.
// Trois états partout : undefined en cours · null pas su (« — » + raison) · valeur lue. Textes : tr('ebc.*').
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, monnaie, nombre, date as dateTr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Bouton, Segmente, Pourquoi } from '../natif/index.js';
import { lignesDuReleve } from '../lignesReleve.js';
import { datesVersementEbay } from './tableau.js';
import { AXES_VITE_EBAY, SEUIL_COMPARER, debutsEbay, lignesEbayVendues, comparerVite, moisDuReleve, partPubliee, releveMoisEbay, csvReleveEbay, pdfReleveEbay } from './chiffres.js';
import { clesVenteStats, dateMiseEnLigneMs, lireReleveVentes, lireExtrasRepartition, lireEbayParCompte, lireEbayTous, ventesDeclarables, commandeEbayEngagee, lireDeclarations, useExcluAutre, useLigneUrssaf, ymDeTs, ymCourant, load, telechargerFichier } from '../App.jsx';
import './chiffres-ebay.css';
import { BarresMois } from '../natif/v4.jsx';   // (10 déc.) la pièce des six mois de la v4 (Argent) : un seul style de graphique

const eurC = (c) => (c == null ? '—' : monnaie(c / 100));
const jours = (j) => (j == null ? '—' : tr('ebc.jours', { n: Math.round(j * 10) / 10 }));
const libMois = (ym) => { const s = dateTr(ym + '-15T12:00:00Z', { month: 'long', year: 'numeric' }); return s ? s.charAt(0).toUpperCase() + s.slice(1) : ym; };

// Les lectures de la base, une fois par montage (projetées ; une ligne pas lue ⇒ null pour CE morceau).
function useLecturesEbay(cmdTous) {
  const [fin, setFin] = React.useState(undefined);      // { dates, commandes } · null
  const [deb, setDeb] = React.useState(undefined);      // { itemId: ms } · null
  const [extras, setExtras] = React.useState(undefined);
  const comptesCle = cmdTous && Array.isArray(cmdTous.comptes) ? cmdTous.comptes.map((c) => c && c.ref).join(',') : '';
  React.useEffect(() => {
    let mort = false;
    (async () => {
      try {
        const r = await lireEbayParCompte('ebay_versements', 'd:data->dates,c:data->commandes', cmdTous && cmdTous.comptes);
        if (!r || r.lignes.some((x) => x.ligne === undefined)) { if (!mort) setFin(null); return; }
        const commandes = {};
        for (const { ligne } of r.lignes) { const c = ligne && ligne.c && typeof ligne.c === 'object' ? ligne.c : null; if (c) Object.assign(commandes, c); }
        if (!mort) setFin({ dates: datesVersementEbay(r.lignes), commandes });
      } catch (_) { if (!mort) setFin(null); }
    })();
    lireEbayTous('ebay_listings', 'items:data->items', 'items', cmdTous && cmdTous.comptes)
      .then((r) => { if (!mort) setDeb(r && !r.illisibles.length ? debutsEbay([{ items: r.items }]) : null); }, () => { if (!mort) setDeb(null); });
    lireExtrasRepartition().then((x) => { if (!mort) setExtras(x || { txn: null, items: null, dates: null }); }, () => { if (!mort) setExtras({ txn: null, items: null, dates: null }); });
    return () => { mort = true; };
  }, [comptesCle]); // eslint-disable-line react-hooks/exhaustive-deps
  return { fin, deb, extras };
}

// ── 2. CE QUI PART VITE ─────────────────────────────────────────────────────
const VERDICT = { ebay: 'ebc.v.ebay', vinted: 'ebc.v.vinted', egal: 'ebc.v.egal' };
function phraseGroupe(g) {
  if (g.verdict === 'peu' || g.verdict === 'seul') return tr('ebc.peu', { n: Math.min(g.ebay ? g.ebay.nDelai : 0, g.vinted ? g.vinted.nDelai : 0), min: SEUIL_COMPARER });
  return tr(VERDICT[g.verdict]);
}
function BlocVite({ cmdTous, lectures }) {
  const [axe, setAxe] = React.useState('modele');
  const { deb, extras } = lectures;
  const ebay = React.useMemo(() => {
    if (cmdTous === undefined || deb === undefined || extras === undefined) return undefined;
    if (!cmdTous || !Array.isArray(cmdTous.items) || (cmdTous.illisibles || []).length) return null;
    let liens = {}; try { liens = load('vrm_ebay_liens', {}) || {}; } catch (_) { liens = {}; }
    return lignesEbayVendues(cmdTous.items, { debuts: deb || {}, liens, items: extras && extras.items, engagee: commandeEbayEngagee, cles: clesVenteStats });
  }, [cmdTous, deb, extras]);
  const vinted = React.useMemo(() => {
    if (extras === undefined) return undefined;
    const r = lireReleveVentes();
    if (!r) return null;
    if (!extras || extras.items == null || extras.txn == null) return null;
    return lignesDuReleve(r, extras, null, { clesVenteStats, dateMiseEnLigneMs });
  }, [extras]);
  const C = React.useMemo(() => comparerVite(ebay, vinted, axe), [ebay, vinted, axe]);
  const etat = C === undefined ? 'en-cours' : C === null ? 'pas-su' : 'lu';
  return (
    <section className="ebc-bloc" data-ebc-bloc="vite" data-etat={etat} data-ebc-verdict={C ? C.global.verdict : ''} aria-labelledby="ebc-vite-t">
      <h3 className="ebc-titre" id="ebc-vite-t">{tr('ebc.vite.titre')}</h3>
      <Segmente libelle={tr('ebc.vite.axe')} valeur={axe} onChange={setAxe} options={AXES_VITE_EBAY.map((a) => ({ cle: a, libelle: tr('ebc.axe.' + a), attrs: { 'data-ebc-axe': a } }))}/>
      <div className="ebc-carte">
        {C === undefined ? <div className="ebc-os" aria-busy="true"/> : C === null ? (
          <p className="ebc-vide" data-ebc-raison={ebay === null ? 'ebay' : 'vinted'}>{tr(ebay === null ? 'ebc.vite.passuEbay' : 'ebc.vite.passuVinted')}</p>
        ) : <>
          <div className="ebc-face" data-ebc-global="">
            <div className="ebc-case" data-ebc-site="ebay" data-n={C.ebay.nDelai} data-mediane={C.ebay.mediane == null ? '' : C.ebay.mediane}>
              <span className="ebc-case-v">{jours(C.ebay.nDelai ? C.ebay.mediane : null)}</span>
              <span className="ebc-case-l">{tr('ebc.vite.ebay', { n: C.ebay.nDelai })}</span>
            </div>
            <div className="ebc-case" data-ebc-site="vinted" data-n={C.vinted.nDelai} data-mediane={C.vinted.mediane == null ? '' : C.vinted.mediane}>
              <span className="ebc-case-v">{jours(C.vinted.nDelai ? C.vinted.mediane : null)}</span>
              <span className="ebc-case-l">{tr('ebc.vite.vinted', { n: C.vinted.nDelai })}</span>
            </div>
          </div>
          <p className="ebc-ligne" data-ebc-phrase={C.global.verdict}>{C.global.verdict === 'seul' || C.global.verdict === 'peu'
            ? tr('ebc.peu', { n: Math.min(C.ebay.nDelai, C.vinted.nDelai), min: SEUIL_COMPARER }) : tr(VERDICT[C.global.verdict])}</p>
          {C.groupes.length ? <ul className="ebc-liste" role="list">
            {C.groupes.map((g) => (
              <li key={g.k} className="ebc-rangee" data-ebc-groupe={g.k} data-ebc-verdict={g.verdict}>
                <span className="ebc-textes"><span className="ebc-nom">{g.k}</span><span className="ebc-detail">{phraseGroupe(g)}</span></span>
                <span className="ebc-duo"><b>{jours(g.ebay.nDelai ? g.ebay.mediane : null)}</b><span>{jours(g.vinted.nDelai ? g.vinted.mediane : null)}</span></span>
              </li>
            ))}
          </ul> : <p className="ebc-vide" data-ebc-aucun="">{tr('ebc.vite.aucunGroupe')}</p>}
        </>}
      </div>
      <Pourquoi>{tr('ebc.vite.pourquoi', { min: SEUIL_COMPARER, n: C ? nombre(C.nonDateesEbay) : '—' })}</Pourquoi>
    </section>
  );
}

// ── 3. LE RELEVÉ DU MOIS ────────────────────────────────────────────────────
function BlocReleve({ cmdTous, lectures, maintenant = Date.now() }) {
  const { fin } = lectures;
  const excluAutre = useExcluAutre();
  const ligneUrssaf = useLigneUrssaf();
  const decl = React.useMemo(() => {
    if (cmdTous === undefined || fin === undefined) return undefined;
    if (!cmdTous || !Array.isArray(cmdTous.items) || (cmdTous.illisibles || []).length) return null;
    // La date de VERSEMENT posée comme le fait Argent (Comptabilite.jsx : `_versementEbay`, par n° de commande) ;
    // Finances pas lu ⇒ rien n'est posé (la règle date alors à la commande, comme Argent dans ce cas).
    const dates = fin && fin.dates ? fin.dates : {};
    const ebay = cmdTous.items.map((o) => (o && o.orderId && dates[o.orderId] ? { ...o, _versementEbay: dates[o.orderId] } : o));
    return ventesDeclarables({ ebay, excluAutre, declare: lireDeclarations() });
  }, [cmdTous, fin, excluAutre]);
  const mois = React.useMemo(() => (decl ? moisDuReleve(decl, ymDeTs(maintenant)) : []), [decl, maintenant]);
  const [ym, setYm] = React.useState(() => ymDeTs(maintenant) || ymCourant());
  const R = React.useMemo(() => releveMoisEbay({ decl, ym, finances: fin ? fin.commandes : null, publie: partPubliee(ligneUrssaf, ym), ymDe: ymDeTs }), [decl, ym, fin, ligneUrssaf]);
  const [tout, setTout] = React.useState(false);
  const etat = R === undefined ? 'en-cours' : R === null ? 'pas-su' : 'lu';
  const exporter = async (sorte) => {
    if (!R) return undefined;
    const nom = `Releve-eBay-${R.ym}.${sorte}`;
    if (sorte === 'csv') { telechargerFichier(csvReleveEbay(R, tr), nom, 'text/csv;charset=utf-8'); return tr('ebc.export.fait'); }
    const octets = await pdfReleveEbay(R, tr);
    telechargerFichier(new Blob([octets], { type: 'application/pdf' }), nom, 'application/pdf');
    return tr('ebc.export.fait');
  };
  const visibles = R ? (tout ? R.lignes : R.lignes.slice(0, 20)) : [];
  return (
    <section className="ebc-bloc" data-ebc-bloc="releve" data-etat={etat} data-ebc-mois={ym} data-ebc-recu={R ? R.cRecu : ''} data-ebc-accord={R ? (R.accord == null ? 'pas-su' : R.accord ? '1' : '0') : ''} aria-labelledby="ebc-rel-t">
      <div className="ebc-tete">
        <h3 className="ebc-titre" id="ebc-rel-t">{tr('ebc.releve.titre')}</h3>
        {mois.length ? <label className="ebc-mois">
          <span className="ebc-sr">{tr('ebc.releve.choisir')}</span>
          <select value={ym} onChange={(e) => { setYm(e.target.value); setTout(false); }} data-ebc-choix-mois="">
            {mois.map((m) => <option key={m} value={m}>{libMois(m)}</option>)}
          </select>
        </label> : null}
      </div>
      <div className="ebc-carte">
        {R === undefined ? <div className="ebc-os" aria-busy="true"/> : R === null ? <p className="ebc-vide" data-ebc-raison="commandes">{tr('ebc.releve.passu')}</p> : <>
          <div className="ebc-cases">
            <div className="ebc-case" data-ebc-chiffre="ventes" data-n={R.n}><span className="ebc-case-v">{nombre(R.n)}</span><span className="ebc-case-l">{tr('ebc.releve.ventes')}</span></div>
            <div className="ebc-case" data-ebc-chiffre="frais" data-c={R.cFrais}><span className="ebc-case-v">{eurC(R.cFrais)}</span><span className="ebc-case-l">{tr('ebc.releve.frais')}</span></div>
            <div className="ebc-case" data-ebc-chiffre="pub" data-c={R.nPub ? R.cPub : 'pas-su'}>{R.n && R.nPub && !R.pubComplete ? <span className="ebc-case-pre">{tr('ebc.auMoins')}</span> : null}<span className="ebc-case-v">{R.n && !R.nPub ? '—' : eurC(R.cPub)}</span><span className="ebc-case-l">{R.n && !R.pubComplete ? tr('ebc.releve.pubSur', { n: R.nPub, total: R.n }) : tr('ebc.releve.pub')}</span></div>
            <div className="ebc-case is-fort" data-ebc-chiffre="recu" data-c={R.cRecu}>{R.partiel ? <span className="ebc-case-pre" data-ebc-au-moins="">{tr('ebc.auMoins')}</span> : null}<span className="ebc-case-v">{eurC(R.cRecu)}</span><span className="ebc-case-l">{tr('ebc.releve.recu')}</span></div>
          </div>
          <p className="ebc-ligne" data-ebc-coherence={R.accord == null ? 'pas-su' : R.accord ? 'ok' : 'ecart'}>
            {R.accord == null ? tr('ebc.releve.accordPasSu') : R.accord ? tr('ebc.releve.accordOk') : tr('ebc.releve.accordEcart', { argent: eurC(R.publie.c) })}
          </p>
          {R.aPart.length ? <p className="ebc-ligne" data-ebc-apart={R.aPart.length}>{tr('ebc.releve.aPart', { n: R.aPart.length })}</p> : null}
          {R.aPartSansMois || R.aDater ? <p className="ebc-ligne" data-ebc-sans-mois={R.aPartSansMois + R.aDater}>{tr('ebc.releve.sansMois', { n: R.aPartSansMois + R.aDater })}</p> : null}
          {R.lignes.length ? <ul className="ebc-liste" role="list" data-ebc-lignes={R.lignes.length}>
            {visibles.map((l) => (
              <li key={l.id} className="ebc-rangee" data-ebc-ligne={l.orderId} data-c={l.cRecu}>
                <span className="ebc-textes">
                  <span className="ebc-nom">{l.titre || tr('ebc.releve.commande', { id: l.orderId })}</span>
                  <span className="ebc-detail">{[l.ts ? tr('ebc.datee.' + l.dateeAu + '.le', { date: dateTr(l.ts, { day: 'numeric', month: 'short' }) }) : tr('ebc.datee.' + l.dateeAu), tr('ebc.releve.fraisLigne', { m: eurC(l.cFrais) }), l.cPub ? tr('ebc.releve.pubLigne', { m: eurC(l.cPub) }) : ''].filter(Boolean).join(' · ')}</span>
                </span>
                <span className="ebc-valeur">{eurC(l.cRecu)}</span>
              </li>
            ))}
          </ul> : <p className="ebc-vide" data-ebc-vide-mois="">{tr('ebc.releve.vide')}</p>}
          {!tout && R.lignes.length > 20 ? <div className="ebc-plus"><Bouton variante="texte" onClick={() => setTout(true)}>{tr('ebc.toutAfficher', { n: R.lignes.length })}</Bouton></div> : null}
        </>}
      </div>
      {R ? <div className="ebc-export" data-ebc-export="">
        <Bouton variante="teinte" onClick={() => exporter('csv')} attrs={{ 'data-ebc-export-csv': '' }}>{tr('ebc.export.csv')}</Bouton>
        <Bouton variante="teinte" onClick={() => exporter('pdf')} attrs={{ 'data-ebc-export-pdf': '' }}>{tr('ebc.export.pdf')}</Bouton>
      </div> : null}
      <Pourquoi>{tr('ebc.releve.pourquoi')}</Pourquoi>
    </section>
  );
}

// cmdTous : `ebayCmdTous` de la coque ({ items, illisibles, comptes } · null · undefined) ; ouVendre : la calculette.
// (10 déc., Julien : « ça peut être encore plus visuel ») LES VENTES eBAY DES SIX DERNIERS MOIS : le NOMBRE de ventes (la règle du CA
// eBay de l'app, `commandeEbayEngagee` : payées, pas annulées), par mois de la vente (heure de Paris). Les commandes pas lues ⇒ barres
// « pas su » (jamais 0) ; un compte illisible ⇒ tout « pas su » (un total partiel ne se présente pas comme complet).
const moisParisDe = (t) => { try { const p = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).format(new Date(t)); return p.slice(0, 7); } catch (_) { return ''; } };
export function ventesSixMois(cmdTous, maintenant = Date.now()) {
  const cles = []; const d = new Date(maintenant);
  for (let k = 5; k >= 0; k--) cles.push(moisParisDe(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - k, 15, 12)));
  const lu = cmdTous && Array.isArray(cmdTous.items) && !(Array.isArray(cmdTous.illisibles) && cmdTous.illisibles.length);
  const n = Object.fromEntries(cles.map((c) => [c, 0]));
  if (lu) for (const o of cmdTous.items) { if (!o || !commandeEbayEngagee(o)) continue; const c = moisParisDe(Date.parse(o.creationDate || '')); if (c in n) n[c] += 1; }
  return cles.map((c, k) => ({ cle: c, v: lu ? n[c] : null, courant: k === cles.length - 1, libelle: dateTr(c + '-15T12:00:00Z', { month: 'narrow' }) }));
}
function BlocSixMois({ cmdTous }) {
  if (cmdTous === undefined) return null;
  const M = ventesSixMois(cmdTous);
  const total = M.every((m) => m.v != null) ? M.reduce((t, m) => t + m.v, 0) : null;
  return (
    <section className="ebc-bloc" data-ebc-bloc="six-mois" data-total={total == null ? 'pas-su' : total}>
      <h3 className="ebc-titre">{tr('ebc.six.titre')}</h3>
      <p className="ebc-six-total"><b>{total == null ? '—' : nombre(total)}</b> {total == null ? tr('ebc.six.passu') : tr('ebc.six.ventes')}</p>
      <BarresMois mois={M} libelle={tr('ebc.six.titre')}/>
    </section>
  );
}

// (10 déc., onglet eBay → Chiffres · Le mois) `releveDabord` : le relevé du mois (ventes, frais, reçu) en premier ; sans `ouVendre`,
// pas de bloc « Où cet article te rapporte le plus » (l'onglet eBay ne parle que d'eBay).
export default function ChiffresEbay({ cmdTous, ouVendre = null, maintenant, releveDabord = false }) {
  useLangue();
  const lectures = useLecturesEbay(cmdTous);
  const ov = ouVendre ? (
    <section className="ebc-bloc" data-ebc-bloc="ouvendre" aria-labelledby="ebc-ov-t">
      <h3 className="ebc-titre" id="ebc-ov-t">{tr('ebc.ov.titre')}</h3>
      <div className="ebc-ov">{ouVendre}</div>
    </section>
  ) : null;
  const releve = <BlocReleve cmdTous={cmdTous} lectures={lectures} maintenant={maintenant}/>;
  return (
    <div className="ebc" data-ebc="" data-ebc-ordre={releveDabord ? 'releve' : 'ouvendre'}>
      {releveDabord ? <BlocSixMois cmdTous={cmdTous}/> : null}
      {releveDabord ? releve : ov}
      <BlocVite cmdTous={cmdTous} lectures={lectures}/>
      {releveDabord ? ov : releve}
    </div>
  );
}
