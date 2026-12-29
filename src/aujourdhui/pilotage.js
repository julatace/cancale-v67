// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES · PILOTAGE ET FINANCES (21 nov., lot journee-stats) — Julien : « je veux que tu proposes beaucoup plus de
//  statistiques […] de la vraie data », « toujours dans le style Vintex », puis « toute l'application doit être simplifiée
//  et ergonomique » : le détail vit dans Statistiques, deux segments (Pilotage · Finances) et une période 7 j · 30 j · 90 j.
//  Ce module est PUR (aucun React, aucune lecture) et il est LE PROPRIÉTAIRE des seules règles neuves de ce lot :
//    fenetre            les bornes [de, a) d'une fenêtre glissante de 7, 30 ou 90 jours finissant maintenant ;
//    gestesFenetre      les gestes ACCEPTÉS de VRM sur la fenêtre (la règle de « Ce que VRM a fait » : `gestesVrmEntre`),
//                       dont automatiques (`auto === true`, noté par l'extension) ;
//    tempsGagneFenetre  ces gestes × la durée de RÉFÉRENCE de leur type (src/accueil/tempsGagne.js `secondesGeste`) —
//                       une ESTIMATION, dite ; un type sans durée ne compte pas et c'est dit (« sur N gestes ») ;
//    serieActivite      les jours d'affilée, jusqu'à aujourd'hui (ou hier si rien encore aujourd'hui), où VRM a fait
//                       au moins un geste accepté ;
//    joursFenetre       les jours de la fenêtre (minuit → minuit), pour les barres « Activité quotidienne » ;
//    favorisVersVentes  « Messages aux favoris » du journal (repli) : envoyés (gestes favori acceptés) — les ventes
//                       obtenues sont celles de `attribuerVentesFavoris` (src/favorisVentes.js), jamais recalculées ici ;
//    dernierGeste       le geste accepté le plus récent de VRM (la carte « VRM vient de … ») ;
//    parPlateforme      CA et ventes par site sur la fenêtre (chaque nombre DEMANDÉ au propriétaire `valeurChiffre`).
//  Tout le reste (vendu, ventes, panier, bénéfice brut, délai, marge, marques, comptes) est DEMANDÉ à son propriétaire :
//  src/design/carteChiffres.js `valeurChiffre`, src/statsVentes.js, src/aujourdhui/modele.js. Trois états : `undefined`
//  en lecture · `null` pas su (« — » et la raison) · valeur.
// ════════════════════════════════════════════════════════════════════════════
import { gestesVrmEntre, heureEvenement, statsPeriodes, releveParPeriode, parCompteEtSite } from './modele.js';
import { secondesGeste } from '../accueil/tempsGagne.js';
import { vendsMieux } from '../vendsMieux.js';
import { attribuerVentesFavoris, FV_JOURS } from '../favorisVentes.js';
import { margesPar } from '../statsVentes.js';   // 29 déc. (revue favoris) LE bénéfice d'une vente : la règle du propriétaire, jamais recalculé ici

const JOUR = 86400000;
// (17 déc., stats-tous-sites) + « 12 mois » (365 jours glissants), comme les tableaux de bord pros ; les mêmes bornes (`fenetre`).
export const FENETRES = ['7', '30', '90', '365'];
// (24 nov., lot gains-reels) « Gains » : Ce que tu gagnes vraiment (src/natif/ecrans/StatsGains.jsx).
export const SEGMENTS_STATS = ['apercu', 'pilotage', 'finances', 'gains', 'transporteurs'];   // (5 déc.) « Aperçu » : les graphiques d'abord
// Les bornes d'une fenêtre : du minuit d'il y a (n − 1) jours jusqu'à demain minuit (aujourd'hui compris en entier).
export function fenetre(cle, maintenant = Date.now()) {
  const n = Number(cle) || 30;
  const fin = new Date(maintenant); fin.setHours(0, 0, 0, 0); fin.setDate(fin.getDate() + 1);
  const de = new Date(fin); de.setDate(de.getDate() - n);
  return { de: de.getTime(), a: fin.getTime(), n, label: '' };
}
export function joursFenetre(cle, maintenant = Date.now()) {
  const F = fenetre(cle, maintenant); const out = [];
  for (let d = new Date(F.de); d.getTime() < F.a; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const f = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    out.push({ de: d.getTime(), a: f.getTime(), cle: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` });
  }
  return out;
}

export function gestesFenetre(evenements, cle, maintenant = Date.now()) {
  const F = fenetre(cle, maintenant);
  const L = gestesVrmEntre(evenements, F.de, Math.min(F.a, maintenant + 60000));
  if (!L) return null;
  return { n: L.length, auto: L.filter((e) => e.auto === true).length };
}

export function tempsGagneFenetre(evenements, cle, maintenant = Date.now()) {
  const F = fenetre(cle, maintenant);
  const L = gestesVrmEntre(evenements, F.de, Math.min(F.a, maintenant + 60000));
  if (!L) return null;
  let s = 0, k = 0;
  for (const e of L) { const x = secondesGeste(e.type); if (x != null) { s += x; k += 1; } }
  return { minutes: Math.round(s / 60), nCompte: k, n: L.length };
}

export function serieActivite(evenements, maintenant = Date.now()) {
  if (!Array.isArray(evenements)) return null;
  const minuit = new Date(maintenant); minuit.setHours(0, 0, 0, 0);
  const actif = (d) => { const f = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); const L = gestesVrmEntre(evenements, d.getTime(), f.getTime()); return !!L && L.length > 0; };
  let d = new Date(minuit);
  if (!actif(d)) d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
  let n = 0;
  while (n < 400 && actif(d)) { n += 1; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1); }
  return { jours: n, aujourdhui: actif(minuit) };
}

// L'activité de chaque jour : ventes et CA (DEMANDÉS à `valeur`), gestes de VRM (journal). Pas su ⇒ null par série.
export function activiteParJour({ cle, valeur, evenements, maintenant = Date.now() }) {
  return joursFenetre(cle, maintenant).map((j) => {
    const p = { de: j.de, a: j.a, label: '' };
    const V = valeur('vendu', p) || {}, N = valeur('ventes', p) || {};
    const G = gestesVrmEntre(evenements, j.de, j.a);
    return { ...j, ca: V.valeur == null ? null : V.valeur, caPartiel: !!V.partiel, ventes: N.valeur == null ? null : N.valeur, gestes: G ? G.length : null };
  });
}

// Les messages aux favoris du JOURNAL des gestes (repli de la carte quand les envois relus `favoris_reponses_*` ne sont pas
// lus). ⚠️ 28 déc. (lot attribution) : « Vendues ensuite » / « Taux de vente » calculés ICI (la même annonce vendue dans les
// 14 jours, N'IMPORTE QUEL acheteur) sont RETIRÉS — c'était une 2e règle de la même notion. LA règle des ventes obtenues
// par un message est `attribuerVentesFavoris` (src/favorisVentes.js : même article ET même acheteur), plus bas.
export const DELAI_FAVORI_VENTE_J = FV_JOURS;   // la fenêtre de LA règle (src/favorisVentes.js)
export function favorisVersVentes({ evenements, cle, maintenant = Date.now() }) {
  if (!Array.isArray(evenements)) return null;
  const F = fenetre(cle, maintenant);
  const msg = evenements.filter((e) => e && e.resultat === 'ok' && (e.type === 'favori' || e.type === 'favori_offre')).map((e) => ({ t: heureEvenement(e.at), item: e.cle && e.cle.item ? String(e.cle.item) : '', offre: e.type === 'favori_offre' }))
    .filter((m) => m.t != null && m.t >= F.de && m.t < F.a);
  const relies = msg.filter((m) => m.item);
  return { envoyes: msg.length, avecOffre: msg.filter((m) => m.offre).length, relies: relies.length, annonces: new Set(relies.map((m) => m.item)).size };
}

// (21 nov., ext. 5.420) LES VENTES OBTENUES PAR LES MESSAGES AUX FAVORIS — la règle unique `attribuerVentesFavoris`
// (src/favorisVentes.js, la même que le panneau de l'extension). `rowsReponses` : les lignes `favoris_reponses_{uid}_{nav}`
// publiées par l'extension 5.420 ({ id, e: [...] }) ; `releve` : les lignes de Statistiques (Vinted : tx, ts, eur, achat,
// frais) ; `txn` : tx → { item, acheteur } ; `items` : annonce → { price }. Le bénéfice = la règle des marges
// (`margesPar` : prix − achat − frais), seulement si l'achat est connu. Lignes pas lues ⇒ null (« — »).
export function ventesFavorisFenetre({ rowsReponses, releve, txn, items, cle, maintenant = Date.now() }) {
  if (!Array.isArray(rowsReponses)) return null;
  const F = fenetre(cle, maintenant);
  const vus = new Set(), envois = [];
  let lignesLues = 0;
  for (const r of rowsReponses) {
    const m = /^favoris_reponses_(\d{1,20})_[A-Za-z0-9-]{1,64}$/.exec(String((r && r.id) || ''));
    if (!m || !Array.isArray(r.e)) continue;
    lignesLues += 1;
    for (const e of r.e) { const k = m[1] + ':' + (e && e.t) + ':' + (e && e.i); if (!e || vus.has(k)) continue; vus.add(k); envois.push({ ...e, compte: m[1] }); }
  }
  // 29 déc. (revue favoris) AUCUNE ligne de l'extension (navigateur qui ne publie pas, première fois) : « rien lu », pas « 0 ».
  // La carte prend alors le journal des gestes, ou dit « — » — jamais « Envoyés 0 » tiré d'une source absente.
  if (!lignesLues) return null;
  let ventes = null;
  if (Array.isArray(releve) && txn) {
    ventes = [];
    for (const l of releve) {
      if (!l || l.plateforme !== 'Vinted' || l.id == null) continue;
      // 29 déc. (revue favoris) une vente dont la transaction n'est pas lue n'est plus jetée : elle part sans annonce, et la règle
      // la compte à part (`nonJugees`, « au moins »).
      const t = txn[String(l.id)] || null; const item = t && t.item ? String(t.item) : null;
      const ts = Number(l.ts), eur = Number(l.eur);
      const ok = Number.isFinite(ts) && ts > 0;
      const it = item && items && items[item];
      // Le bénéfice = `margesPar` (src/statsVentes.js), la règle de Finances : frais pas lus ⇒ net null (« au moins … sur N »),
      // jamais 0 € de frais deviné.
      const mg = margesPar([l], () => 'v'); const g0 = mg && mg.groupes && mg.groupes[0];
      ventes.push({ tx: String(l.id), item, ts: ok ? ts : null, dateSure: ok, acheteur: (t && t.acheteur) || '', compte: '',
        montant: Number.isFinite(eur) ? eur : null, benefice: g0 && g0.net != null ? g0.net : null,
        prixAnnonce: it && Number(it.price) > 0 ? Number(it.price) : null });
    }
  }
  return attribuerVentesFavoris({ envois, ventes, de: F.de, a: F.a });
}

export function dernierGeste(evenements, maintenant = Date.now()) {
  const L = gestesVrmEntre(evenements, 0, maintenant + 60000);
  if (!L) return null;
  let best = null;
  for (const e of L) { const t = heureEvenement(e.at); if (best == null || t > best.t) best = { t, type: e.type, compte: e.compte || '', auto: e.auto === true, site: e.site || '' }; }
  return best;
}

const PLATEFORMES = [['Vinted', 'vinted'], ['Leboncoin', 'leboncoin'], ['eBay', 'ebay'], ['Vestiaire', 'vestiaire']];
export function parPlateforme({ valeur, p }) {
  return PLATEFORMES.map(([nom, site]) => {
    const sel = { site, compte: null, periode: null };
    const V = valeur('vendu', p, sel) || {}, N = valeur('ventes', p, sel) || {};
    return { cle: site, nom, v: V.valeur == null ? null : V.valeur, vp: !!V.partiel, n: N.valeur == null ? null : N.valeur };
  }).filter((x) => (x.n || 0) > 0 || (x.v || 0) > 0).sort((a, b) => (b.v || 0) - (a.v || 0));
}

// LE MODÈLE DE L'ÉCRAN, pour une fenêtre : tout ce que Statistiques dessine, rien de calculé dans l'écran.
// `valeur(id, p, sel?)` = `valeurChiffre` ; `releve` = les lignes de Statistiques (ou null) ; `regles` : { delaisPar, margesPar }.
export function statsFenetre({ cle, valeur, evenements, lignes, itemDeTx, releve, regles, enLigne = null, dorment = null, raisonCourte = () => '', maintenant = Date.now(), reponsesFavoris = undefined, txn = null, items = null, annonces = null }) {
  const F = fenetre(cle, maintenant);
  const P = { [cle]: F };
  const chiffres = statsPeriodes({ valeur: (id, k) => valeur(id, P[k] || k), periodes: [cle], raisonCourte })[cle];
  const R = Array.isArray(releve) ? releveParPeriode({ lignes: releve, bornes: (k) => P[k] || null, delaisPar: regles.delaisPar, margesPar: regles.margesPar, periodes: [cle] })[cle] : (releve === undefined ? undefined : null);
  const ecoulement = chiffres.ventes.valeur != null && !chiffres.ventes.partiel && enLigne && enLigne.valeur > 0 ? { pct: Math.round((chiffres.ventes.valeur / enLigne.valeur) * 100), ventes: chiffres.ventes.valeur, enLigne: enLigne.valeur } : null;
  const comptes = parCompteEtSite({ lignes, valeur: (id, k, sel) => valeur(id, P[k] || k, sel), periodes: [cle] });
  const jours = activiteParJour({ cle, valeur, evenements, maintenant });
  return {
    cle, n: F.n, chiffres, releve: R, ecoulement, dorment,
    // (21 nov., lot rentabilite — choix n° 36) « Ce que tu vends le mieux » : les quatre axes, sur les ventes de la fenêtre
    // (src/vendsMieux.js, sur `classementRapporte` et `quoiRacheter`) ; relevé en lecture ⇒ undefined, pas lu ⇒ null.
    mieux: Array.isArray(releve) ? vendsMieux({ lignes: releve.filter((l) => l && Number.isFinite(l.ts) && l.ts >= F.de && l.ts < F.a), annonces, de: F.de, a: F.a }) : (releve === undefined ? undefined : null),
    comptes: comptes ? comptes[cle] : null,
    plateformes: Array.isArray(lignes) ? parPlateforme({ valeur, p: F }) : null,
    gestes: gestesFenetre(evenements, cle, maintenant),
    temps: tempsGagneFenetre(evenements, cle, maintenant),
    serie: serieActivite(evenements, maintenant),
    favoris: favorisVersVentes({ evenements, cle, maintenant }),
    favorisVentes: reponsesFavoris === undefined ? undefined : ventesFavorisFenetre({ rowsReponses: reponsesFavoris, releve: Array.isArray(releve) ? releve : null, txn, items, cle, maintenant }),
    dernier: dernierGeste(evenements, maintenant),
    jours,
    // (21 nov., captures de Julien : « barres sans repère ») L'ÉCHELLE de chaque série (sa barre la plus haute) : dite sous
    // ses barres, avec le premier et le dernier jour. Une série sans aucune valeur lue n'a pas d'échelle (null).
    echelles: Object.fromEntries(['ventes', 'ca', 'gestes'].map((k) => { const v = jours.map((j) => j[k]).filter((x) => x != null); return [k, v.length ? Math.max(0, ...v) : null]; })),
  };
}
