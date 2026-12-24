// ── src/aujourdhui/StatsBranche.jsx — Statistiques · Pilotage et Finances, chargé à la demande (21 nov., lot journee-stats) ──
// L'app (src/App.jsx `StatsPilotageApp`) passe la question au propriétaire (`valeurSel` = `valeurChiffre` sur les sources de
// la carte des chiffres), les ventes de la coque et ses outils de lecture ; ce morceau lit le journal et le relevé par les
// MÊMES lectures qu'Aujourd'hui (src/aujourdhui/lectures.js) et range le tout par `statsFenetre` (src/aujourdhui/pilotage.js).
// Aucune règle ici. Le segment et la fenêtre choisis sont gardés sur cet appareil (`vrm_stats_seg`, `vrm_stats_fenetre`).
import React from 'react';
import StatsPilotage from '../natif/ecrans/StatsPilotage.jsx';
import { poserIcone, iconePosee } from '../natif/index.js';
import { statsFenetre, FENETRES, SEGMENTS_STATS, fenetre } from './pilotage.js';
import { statsTransporteurs, reunirPubTransp, SITES, statsNonRetires, CLE_PUB_NON_RETIRES } from '../statsTransporteurs.js';
import { useLectures, lignesReleve, annoncesLues } from './lectures.js';
import { delaisPar, margesPar } from '../statsVentes.js';
import { raisonCourte } from '../design/carteChiffres.js';
import { rentabiliteParSource, lireMeilleures, CLE_MEILLEURES, EVT_MEILLEURES } from '../rentabiliteSource.js';   // (23 nov.) par source d'achat
import { gainsReels } from '../gainsReels.js';   // (24 nov.) « Ce que tu gagnes vraiment »
import { vraiBenefice } from '../vraiBenefice.js';   // (27 nov.) le vrai bénéfice par mois et par compte
import { moisRecents } from '../dateParis.js';
import { memeMomentMoisAvant } from '../argentComparaison.js';   // (5 déc., Argent lisible) le même moment du mois d'avant
import { fenetresComparees, NB_CASES } from '../statsComparees.js';   // (20 déc., lot argent-stats) ventes | achats, mêmes fenêtres
import { retoursParCompte, CLE_PUB_RETOURS, EVT_PUB_RETOURS } from '../retoursParCompte.js';   // (29 nov., lot parcours-recherche)

const SEL_TOUT = { site: 'toutes', compte: null, periode: null };
const lire = (k, ok, d) => { try { const v = localStorage.getItem(k); return ok.includes(v) ? v : d; } catch (_) { return d; } };
// La publication des colis par transporteur (src/App.jsx, l'écran Ventes / Achats) : sur cet appareil, de CE compte.
// Absente ⇒ null (« ouvre Ventes »), jamais une liste vide.
// (21 nov., transp-depenses) UNE publication par site (src/statsTransporteurs.js `reunirPubTransp`) : les sites lus sont réunis,
// ceux qui ne le sont pas sont NOMMÉS (`pasLus`) — jamais comptés à zéro.
const lireCle = (owner) => (cle) => { try { const v = JSON.parse(localStorage.getItem(cle) || 'null'); return v && Array.isArray(v.L) && owner && v.owner === owner ? v.L : null; } catch (_) { return null; } };
const lirePubTransp = (sens, owner) => reunirPubTransp(sens, lireCle(owner));
// (21 nov., lot relier-retires) Les colis non retirés : TOUS ses achats lus, publiés par l'écran Achats (null = pas su).
const lirePubNonRetires = (owner) => { try { const v = JSON.parse(localStorage.getItem(CLE_PUB_NON_RETIRES) || 'null'); return v && Array.isArray(v.L) && owner && v.owner === owner ? v.L : null; } catch (_) { return null; } };
const garder = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* rien */ } };
// (29 nov., lot parcours-recherche) Les retours et litiges publiés par Ventes (groupe « Retours et litiges », sur cet appareil, de
// CE compte VRM). Jamais publiés ⇒ null (« ouvre Ventes »), jamais une liste vide.
const lirePubRetours = (owner) => { try { const v = JSON.parse(localStorage.getItem(CLE_PUB_RETOURS) || 'null'); return v && owner && v.owner === owner && v.etat === 'lu' && Array.isArray(v.L) ? v : null; } catch (_) { return null; } };

export default function StatsBranche({ valeurSel, live, outils, montant, Icon, onNav = null, onSaisirPrix = null, onDorment = null, automatisations = null, onAutomatisations = null, comptesLien = null }) {
  if (Icon && !iconePosee()) poserIcone(Icon);
  const [seg, setSeg] = React.useState(() => lire('vrm_stats_seg', SEGMENTS_STATS, 'apercu'));   // (5 déc.) l'aperçu en graphiques d'abord
  const [f, setF] = React.useState(() => lire('vrm_stats_fenetre', FENETRES, '30'));
  const L = useLectures(outils, { avecCapte: false });
  // (1er déc., groupes pro) Le relevé du groupe (délai mise en ligne → vente, marque et modèle LUS) : rangé sur cet
  // appareil seulement ; rien ne part tant que le membre ne partage rien (src/communaute/groupesPro.js `publierPro`).
  React.useEffect(() => {
    if (L.extras === undefined || L.releve === undefined) return;
    try { const r = lignesReleve(L.releve, L.extras, outils && outils.enLigne); if (Array.isArray(r)) import('../communaute/groupesPro.js').then((m) => m.noterReleveGroupe(r)).catch(() => {}); } catch (_) { /* pas su : rien rangé */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L.extras, L.releve]);
  // (21 nov., ext. 5.420) Les réponses aux messages des favoris, publiées par l'extension (`favoris_reponses_{uid}_{nav}`,
  // scalaires) : `undefined` on lit · `null` pas su · lignes.
  const [repFav, setRepFav] = React.useState(undefined);
  React.useEffect(() => {
    let vivant = true;
    if (!outils || typeof outils.lireTout !== 'function') { setRepFav(null); return undefined; }
    outils.lireTout('id=like.favoris_reponses_%25&select=id,e:data->e').then((r) => { if (vivant) setRepFav(Array.isArray(r) ? r : null); }, () => { if (vivant) setRepFav(null); });
    return () => { vivant = false; };
  }, [outils]);
  const owner = outils && typeof outils.uid === 'function' ? outils.uid() : null;
  const [pubR, setPubT] = React.useState(() => ({ ventes: lirePubTransp('ventes', owner), achats: lirePubTransp('achats', owner), nonRetires: lirePubNonRetires(owner) }));
  const pubT = { ventes: pubR.ventes.L, achats: pubR.achats.L, nonRetires: pubR.nonRetires };
  const [siteT, setSiteT] = React.useState(() => lire('vrm_stats_transp_site', ['toutes', ...SITES], 'toutes'));
  React.useEffect(() => {
    const relire = () => setPubT({ ventes: lirePubTransp('ventes', owner), achats: lirePubTransp('achats', owner), nonRetires: lirePubNonRetires(owner) });
    relire(); window.addEventListener('vrm:stats-transporteurs', relire); window.addEventListener('storage', relire);
    return () => { window.removeEventListener('vrm:stats-transporteurs', relire); window.removeEventListener('storage', relire); };
  }, [owner]);
  // (23 nov., lot rentabilite-source) « Tes meilleures sources », publiée par Ventes/Achats (sur cet appareil, de CE compte VRM) :
  // le 5e regroupement de « Ce que tu vends le mieux ». Jamais publiée ⇒ null (« ouvre Achats »), jamais une liste vide.
  const [bilanSrc, setBilanSrc] = React.useState(() => (owner ? lireMeilleures(owner) : null));
  React.useEffect(() => {
    if (!owner) return undefined;
    const relire = () => setBilanSrc(lireMeilleures(owner));
    const surStockage = (e) => { if (!e || e.key == null || e.key === CLE_MEILLEURES) relire(); };
    relire(); window.addEventListener(EVT_MEILLEURES, relire); window.addEventListener('storage', surStockage);
    return () => { window.removeEventListener(EVT_MEILLEURES, relire); window.removeEventListener('storage', surStockage); };
  }, [owner]);
  const sources = React.useMemo(() => { try { return rentabiliteParSource(bilanSrc); } catch (_) { return null; } }, [bilanSrc]);
  const [pubRet, setPubRet] = React.useState(() => (owner ? lirePubRetours(owner) : null));
  React.useEffect(() => {
    if (!owner) return undefined;
    const relire = () => setPubRet(lirePubRetours(owner));
    const surStockage = (e) => { if (!e || e.key == null || e.key === CLE_PUB_RETOURS) relire(); };
    relire(); window.addEventListener(EVT_PUB_RETOURS, relire); window.addEventListener('storage', surStockage);
    return () => { window.removeEventListener(EVT_PUB_RETOURS, relire); window.removeEventListener('storage', surStockage); };
  }, [owner]);
  const RL = React.useMemo(() => { try { const F = fenetre(f); return retoursParCompte(pubRet, { de: F.de, a: F.a }); } catch (_) { return null; } }, [f, pubRet]);
  // (24 nov., lot gains-reels) « Ce que tu gagnes vraiment » : le relevé de la période (le MÊME que « Ce que tu vends le
  // mieux »), la publication des sources, les commandes eBay hors euro. Aucune règle ici (src/gainsReels.js).
  const gains = React.useMemo(() => {
    try {
      const releve = L.extras === undefined ? undefined : lignesReleve(L.releve, L.extras, outils && outils.enLigne);
      if (!Array.isArray(releve)) return releve === undefined ? undefined : null;
      const F = fenetre(f);
      return gainsReels({ lignes: releve.filter((l) => l && Number.isFinite(l.ts) && l.ts >= F.de && l.ts < F.a), bilan: bilanSrc, horsEuro: L.horsEuro });
    } catch (_) { return null; }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, L.extras, L.releve, L.horsEuro, bilanSrc]);
  // (27 nov., lot vrai-benefice) PAR MOIS (les 12 derniers, au mois du versement, comme l'export comptable) et PAR COMPTE (la
  // période choisie) : le relevé tel que Ventes le publie, par LA règle de l'export (src/vraiBenefice.js). Aucune règle ici.
  const VB = React.useMemo(() => {
    try {
      if (L.releve === undefined) return undefined;
      const F = fenetre(f);
      return vraiBenefice(L.releve, { mois: moisRecents(12), de: F.de, a: F.a });
    } catch (_) { return null; }
  }, [f, L.releve]);
  const T = React.useMemo(() => { try { const F = fenetre(f); return statsTransporteurs({ ventes: pubT.ventes, achats: pubT.achats, de: F.de, a: F.a, site: siteT }); } catch (_) { return null; } }, [f, pubR, siteT]);
  const NR = React.useMemo(() => { try { const F = fenetre(f); return pubT.nonRetires ? { periode: statsNonRetires({ achats: pubT.nonRetires, de: F.de, a: F.a }), tout: statsNonRetires({ achats: pubT.nonRetires }) } : null; } catch (_) { return null; } }, [f, pubR]);
  const lignes = live && Array.isArray(live.venduLignes) ? live.venduLignes : (live && live.venduPasSu ? null : undefined);
  const etats = {
    ventes: lignes === undefined ? 'encours' : lignes ? 'lu' : 'passu',
    journal: L.journal === undefined ? 'encours' : L.journal ? 'lu' : 'passu',
    releve: L.releve === undefined || L.extras === undefined ? 'encours' : L.releve ? 'lu' : 'passu',
  };
  const M = React.useMemo(() => {
    try {
      const v = (id, p = null, sel = SEL_TOUT) => valeurSel(id, p, sel) || {};
      const releve = L.extras === undefined ? undefined : lignesReleve(L.releve, L.extras, outils && outils.enLigne);
      const txn = L.extras && L.extras.txn ? L.extras.txn : null;
      const EL = v('enligne'), Do = v('dorment');
      const annonces = L.extras ? annoncesLues(L.extras, outils && outils.enLigne) : null;
      return statsFenetre({ cle: f, valeur: v, evenements: L.journal === undefined ? null : L.journal, lignes: lignes || null, annonces,
        itemDeTx: txn ? (tx) => (txn[tx] && txn[tx].item) || null : null, releve, regles: { delaisPar, margesPar }, raisonCourte,
        enLigne: EL.valeur == null ? null : { valeur: EL.valeur },
        dorment: { valeur: Do.valeur == null ? null : Do.valeur, partiel: !!Do.partiel, raison: Do.valeur == null ? raisonCourte(Do) : '' },
        reponsesFavoris: repFav, txn, items: L.extras && L.extras.items ? L.extras.items : null });
    } catch (_) { return null; /* pas su ⇒ « — » partout, la boîte reste */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, L.journal, L.extras, L.releve, lignes, valeurSel, repFav]);
  // (1er déc., lot argent-simple) LE chiffre du mois en tête : « Vendu en décembre », la MÊME lecture que l'objectif du mois
  // (`valeurSel('vendu', 'mois')`, src/design/carteChiffres.js) — rien de recalculé ; pas su ⇒ « — » et sa raison.
  const chiffreMois = React.useMemo(() => {
    if (etats.ventes === 'encours') return { enCours: true, v: null, auMoins: false, raison: '' };
    try {
      // (5 déc., Argent lisible — UN héros, qui suit la période choisie) le vendu de la FENÊTRE (7 · 30 · 90 j), la règle du vendu
      // sur la plage (`valeurSel('vendu', { de, a })`) — la même que les sites et les comptes de l'Aperçu ; le mois civil vit dans Mois.
      const F = fenetre(f);
      const x = valeurSel('vendu', { de: F.de, a: F.a, label: '' }, SEL_TOUT) || {};
      const v = x.valeur == null ? null : Number(x.valeur);
      return { enCours: false, v: Number.isFinite(v) ? v : null, auMoins: !!x.partiel && Number.isFinite(v), raison: Number.isFinite(v) ? '' : raisonCourte(x) };
    } catch (_) { return { enCours: false, v: null, auMoins: false, raison: '' }; }
  }, [valeurSel, etats.ventes, f]);
  // (5 déc., Argent lisible) L'APERÇU : les six mois du vendu et le même moment du mois d'avant, par la MÊME lecture que le chiffre
  // du mois (`valeurSel('vendu')`, mois plein ou plage) et la MÊME couverture qu'Argent · Mois (une vente lue AVANT le mois, sinon un
  // 0 ne prouve rien ⇒ « — ») : les barres de Statistiques et celles d'Argent · Mois sont les mêmes nombres.
  const apercu = React.useMemo(() => {
    if (etats.ventes === 'encours') return undefined;
    try {
      const couvreAvant = (t) => Array.isArray(lignes) && lignes.some((l) => Number(l && l.ts) < t);
      const d = new Date(); const mois12 = [];
      for (let k = 11; k >= 0; k--) {
        const de = new Date(d.getFullYear(), d.getMonth() - k, 1), a = new Date(d.getFullYear(), d.getMonth() - k + 1, 1);
        const plage = { de: de.getTime(), a: a.getTime(), label: '' };
        const x = k === 0 ? (valeurSel('vendu', 'mois', SEL_TOUT) || {}) : (valeurSel('vendu', plage, SEL_TOUT) || {});
        const xn = k === 0 ? (valeurSel('ventes', 'mois', SEL_TOUT) || {}) : (valeurSel('ventes', plage, SEL_TOUT) || {});
        const couvert = k === 0 || couvreAvant(de.getTime());
        const v = x.valeur == null || (x.valeur === 0 && !couvert) ? null : Number(x.valeur);
        const n = v == null || xn.valeur == null ? null : Number(xn.valeur);
        mois12.push({ cle: `${de.getFullYear()}-${String(de.getMonth() + 1).padStart(2, '0')}`, de: de.getTime(), v, n, partiel: !!x.partiel && v != null, courant: k === 0 });
      }
      const B = memeMomentMoisAvant();
      const xa = valeurSel('vendu', { de: B.de, a: B.a, label: '' }, SEL_TOUT) || {};
      const avant = { cle: B.ym, v: xa.valeur != null && couvreAvant(B.de) ? Number(xa.valeur) : null, partiel: !!xa.partiel, de: B.de };
      // (5 déc., graphiques) LE RYTHME DU MOIS : le cumul du vendu du 1er à la fin de CHAQUE jour, par la MÊME lecture sur une plage
      // (`valeurSel('vendu', { de, a })`) — ce mois-ci jusqu'à aujourd'hui, et le mois d'avant aux mêmes jours (borné à sa fin, comme
      // `memeMomentMoisAvant`). Le dernier point du mois d'avant = `avant` (le même moment) : la pastille d'écart est celle de Mois.
      const now = Date.now(), d0 = new Date(d.getFullYear(), d.getMonth(), 1), dA = new Date(d.getFullYear(), d.getMonth() - 1, 1);
      const nj = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), auj = d.getDate();
      const cumul = (base, fin) => { const x = valeurSel('vendu', { de: base, a: fin, label: '' }, SEL_TOUT) || {}; return x.valeur == null ? null : { v: Number(x.valeur), partiel: !!x.partiel }; };
      const cur = [], prev = [];
      for (let j = 1; j <= auj; j++) {
        const fin = j === auj ? now : new Date(d.getFullYear(), d.getMonth(), j + 1).getTime();
        cur.push(cumul(d0.getTime(), fin));
        prev.push(avant.v == null ? null : cumul(dA.getTime(), j === auj ? B.a : Math.min(new Date(dA.getFullYear(), dA.getMonth(), j + 1).getTime(), d0.getTime())));
      }
      const rythme = { nj, auj, cur, prev: avant.v == null ? null : prev, cle: mois12[11].cle, cleAvant: B.ym };
      // LE BÉNÉFICE, mois par mois : `vraiBenefice` (la règle de l'export et de Gains, src/vraiBenefice.js), mois du versement.
      const parYm = VB && Array.isArray(VB.mois) ? new Map(VB.mois.map((g) => [g.ym, g])) : null;
      const benef = VB === undefined ? undefined : !parYm ? null : mois12.map((m) => { const g = parYm.get(m.cle);
        return g ? { cle: m.cle, de: m.de, net: g.net == null ? null : g.net / 100, n: g.n, nNet: g.nNet, plafond: !!g.plafond, auPlus: Number(g.auPlus) || 0, courant: m.courant } : { cle: m.cle, de: m.de, net: null, n: null, nNet: null, plafond: false, courant: m.courant }; });
      // (20 déc., lot argent-stats — Julien : « au cours du mois, des jours, de la semaine ») LES JOURS ET LES SEMAINES, par la MÊME
      // lecture que les mois (`valeurSel('vendu' | 'ventes', plage)`) et la MÊME couverture (un 0 avant la 1re vente lue ne prouve rien
      // ⇒ « — ») ; les fenêtres sont celles du côté Achats (src/statsComparees.js) : les deux barres d'une case couvrent les mêmes heures.
      const serieVentes = (pas) => fenetresComparees(pas, NB_CASES[pas].large).map((w) => {
        const plage = { de: w.de, a: w.a, label: '' };
        const x = valeurSel('vendu', plage, SEL_TOUT) || {}, xn = valeurSel('ventes', plage, SEL_TOUT) || {};
        const v = x.valeur == null || (x.valeur === 0 && !(w.courant || couvreAvant(w.de))) ? null : Number(x.valeur);
        return { cle: w.cle, de: w.de, v, n: v == null || xn.valeur == null ? null : Number(xn.valeur), partiel: !!x.partiel && v != null, courant: w.courant };
      });
      return { mois12, mois6: mois12.slice(6), avant, rythme, benef, jours: serieVentes('jour'), semaines: serieVentes('semaine') };
    } catch (_) { return null; }
  }, [valeurSel, etats.ventes, lignes, VB]);
  return <StatsPilotage comptesLien={comptesLien} venduLignes={lignes} onSaisirPrix={onSaisirPrix} apercu={apercu} chiffreMois={chiffreMois} retours={RL} M={M} etats={etats} montant={montant} Icon={Icon} onNav={onNav} onDorment={onDorment} automatisations={automatisations} onAutomatisations={onAutomatisations}
    sources={sources} gains={gains} vraiBenefice={VB} transporteurs={T} etatsTransp={{ ventes: pubT.ventes ? 'lu' : 'passu', achats: pubT.achats ? 'lu' : 'passu', nonRetires: pubT.nonRetires ? 'lu' : 'passu', pasLus: { ventes: pubR.ventes.pasLus, achats: pubR.achats.pasLus },
      site: siteT, setSite: (x) => { setSiteT(x); garder('vrm_stats_transp_site', x); } }} nonRetires={NR} pointsRelais={pubT.achats}
    seg={seg} setSeg={(x) => { setSeg(x); garder('vrm_stats_seg', x); }} f={f} setF={(x) => { setF(x); garder('vrm_stats_fenetre', x); try { window.dispatchEvent(new CustomEvent('vrm:stats-fenetre', { detail: x })); } catch (_) { /* rien */ } }}
    onJournal={onNav ? () => onNav('settings') : null}/>;
}
