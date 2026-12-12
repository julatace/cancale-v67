#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES BALAYAGES DU PASSAGE « COLIS » PAR LA FAMILLE (5 déc. 2026, lot 7
//  du chantier « VRM prêt pour des milliers de vendeurs », avec la migration 054 de R8)
// ════════════════════════════════════════════════════════════════════════════
// `api/_lib/colis-frequent.js` ajoute `famille=like.<préfixe échappé>*` à chacun de ses
// balayages globaux, SANS retirer l'ancien `id=like.` : la base peut prendre l'index
// `(famille, owner)` au lieu de lire toutes les lignes « email » ou « harvest ».
//   E  ÉGALITÉ : pour chaque balayage, sur toutes les formes d'identifiants (celles du code,
//      celles de R8, et des voisines piégeuses : `email_bordretour_`, `harvest_…_label_latest`,
//      `transp_pause`), les lignes trouvées AVEC la famille = celles trouvées SANS, exactement ;
//   V  la copie JavaScript de `vrm_famille` rend la famille attendue des 33 formes de R8 ;
//   G  la garde, en EXÉCUTANT `passageColisFrequent` : colonne présente ⇒ toutes les requêtes
//      portent `famille=` et les vendeurs trouvés sont les mêmes ; colonne absente (054 pas posée,
//      400) ⇒ l'ancien filtre seul, mêmes vendeurs.
// Aucune donnée réelle : identifiants inventés.
'use strict';
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };

// La règle de supabase/migrations/054-famille-index.sql (R8), recopiée pour juger les lignes.
function vrmFamille(id) {
  if (id == null || id === '') return null;
  const t = String(id).split('_'); let r = [], i = 0;
  if (t[0] === 'harvest' && /^[0-9]+$/.test(t[1] || '')) { r = ['harvest']; i = 2; }
  while (i < t.length && r.length < 3) { if (!/^[a-z]+$/.test(t[i]) || t[i].length >= 16) break; r.push(t[i]); i++; }
  if (r[0] === 'email' && r[1] === 'track') return 'email_track';
  return r.length ? r.join('_') : '';
}
// LIKE de PostgreSQL : `%` toute suite, `_` un caractère, `\` échappe. (PostgREST : `*` ⇒ `%`.)
function like(valeur, motif) {
  let re = '^';
  for (let i = 0; i < motif.length; i++) {
    const c = motif[i];
    if (c === '\\' && i + 1 < motif.length) { re += motif[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); continue; }
    re += c === '%' || c === '*' ? '[\\s\\S]*' : c === '_' ? '[\\s\\S]' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(re + '$').test(String(valeur == null ? '' : valeur));
}

(async () => {
  const F = await import('file://' + path.join(R, 'api', '_lib', 'colis-frequent.js'));
  const NOW = Date.parse('2026-12-05T10:00:00Z');
  const sans = F.requetesColisDus(NOW);
  let avec = [];
  try { avec = F.requetesColisDus(NOW, { famille: true }); } catch (_) { avec = []; }
  dit(avec.length === sans.length && avec.every((q) => /[?&]famille=like\./.test(q)), 'G0 les balayages savent porter le filtre `famille` (et le gardent `id=like.`)', String(avec.length));

  // ── V : la copie de la règle ──
  const FORMES = [
    ['harvest_3900000010_txn_14000123456', 'harvest_txn'], ['harvest_3900000010_label_14000123456', 'harvest_label'],
    ['harvest_3900000010_suivi_14000123456', 'harvest_suivi'], ['harvest_3900000010_conv_19000555', 'harvest_conv'],
    ['harvest_3900000010_orders_sold', 'harvest_orders_sold'], ['harvest_3900000010_orders_purchased', 'harvest_orders_purchased'],
    ['harvest_3900000010_listings', 'harvest_listings'], ['harvest_3900000010_inbox', 'harvest_inbox'],
    ['harvest_3900000010_releve_2026', 'harvest_releve'], ['harvest_3900000010_retour_14000123456', 'harvest_retour'],
    ['email_bord_14000123456', 'email_bord'], ['email_bordretour_14000123456', 'email_bordretour'],
    ['email_retourdemande_ab12cd', 'email_retourdemande'], ['email_track_colissimo_6A12345678901', 'email_track'],
    ['email_track_mondialrelay_ZX9', 'email_track'], ['email_track_chronopost', 'email_track'],
    ['email_inconnu_9f86d081884c7d659a2feaa0c55ad015', 'email_inconnu'], ['email_sale_1700000000', 'email_sale'],
    ['colis_suivi_6A12345', 'colis_suivi'], ['plantage_1764000000000', 'plantage'], ['main', 'main'],
    ['vrm_email_preuve_' + 'a1'.repeat(20), 'vrm_email_preuve'], ['vrm_email_owners', 'vrm_email_owners'],
    ['vrm_reglages_auto', 'vrm_reglages_auto'], ['coffre_3900000010_5512', 'coffre'], ['cmd_dist_1764000000', 'cmd_dist'],
    ['lbc_listings', 'lbc_listings'], ['vc_ventes', 'vc_ventes'], ['presence_9f86d081884c7d65', 'presence'],
    ['actions_compte_3900000010_2026-12-05', 'actions_compte'], ['ebay_orders_0123456789abcdef', 'ebay_orders'],
    ['ebay_orders', 'ebay_orders'], ['moderation_vinted_3900000010', 'moderation_vinted'], ['transp_mr_6A12', 'transp_mr'],
  ];
  const faux = FORMES.filter(([id, f]) => vrmFamille(id) !== f);
  dit(!faux.length, `V les ${FORMES.length} formes de R8 : la copie de vrm_famille rend leur famille`, JSON.stringify(faux));

  // ── E : l'égalité, balayage par balayage ──
  const corpus = [...FORMES.map((x) => x[0]),
    // les formes écrites par le code pour ces familles
    'transp_colissimo_6A12345678901', 'transp_mondialrelay_12345678', 'transp_chronopost_XY123456789FR', 'transp_vintedgo_ABC123', 'transp_pause',
    'depart_vinted_14000123456', 'depart_colissimo_6A12345678901', 'depart_mondialrelay_12345678', 'depart_chronopost_XY1', 'depart_relaiscolis_9',
    'email_bord_14000123457', 'email_bordretour_14000123457', 'email_bordebay_12-34567-89012', 'email_bordebay_1234567890',
    'email_track_colissimo_6A1', 'email_track_dpd_0987', 'email_track_gls_ZZ', 'email_texte_abc', 'email_html_9f86', 'email_reception_9f86', 'email_journal',
    'harvest_683_label_14000123456', 'harvest_683_label_latest', 'harvest_683_labels', 'harvest_683_txn_1', 'harvest_683_listings',
    'harvest_683_wreq_api_v2_conversations', 'harvest_683_seen_urls',
    // des voisines sans rapport
    'transport_x', 'departement_1', 'emailbord_1', 'harvest_label_sans_uid', 'deparT_vinted_1',
  ];
  // Les « artefacts du joker » : un id où le `_` du motif tombe sur un AUTRE caractère (le défaut que R9
  // corrige, `email_bord_*` qui attrape `email_bordretour_`). Aucun code n'écrit cette forme (contrôlé
  // plus bas) ; c'est le seul cas où la famille rend MOINS que l'ancien filtre — et c'est elle qui a raison.
  const ARTEFACTS = ['harvestx_1_label_2', 'emailXbord_3', 'transpXcolissimo_4'];
  let ecarts = [];
  for (let k = 0; k < sans.length; k++) {
    const mId = /[?&]id=like\.([^&]+)/.exec(sans[k]);
    const mFam = avec[k] && /[?&]famille=like\.([^&]+)/.exec(avec[k]);
    if (!mId || !mFam) { ecarts.push(`requête ${k} sans filtre lisible`); continue; }
    const motifId = decodeURIComponent(mId[1]), motifFam = decodeURIComponent(mFam[1]);
    const ancien = corpus.filter((id) => like(id, motifId));
    const nouveau = corpus.filter((id) => like(id, motifId) && like(vrmFamille(id) || '', motifFam));
    if (ancien.join('|') !== nouveau.join('|')) ecarts.push(`${motifId} + famille ${motifFam} : perd ${ancien.filter((x) => !nouveau.includes(x)).join(',')}`);
    if (!ancien.length) ecarts.push(`${motifId} : aucune forme du corpus (corpus à compléter)`);
  }
  dit(!ecarts.length, `E1 les ${sans.length} balayages : les MÊMES lignes avec et sans la famille (${corpus.length} formes d’identifiants)`, ecarts.join(' · '));
  // E2 : les seules différences possibles sont des artefacts du joker, et aucun code n'écrit un id de cette forme.
  const diff = [];
  for (let k = 0; k < sans.length; k++) {
    const motifId = decodeURIComponent(/[?&]id=like\.([^&]+)/.exec(sans[k])[1]), motifFam = decodeURIComponent(/[?&]famille=like\.([^&]+)/.exec(avec[k])[1]);
    for (const id of ARTEFACTS) if (like(id, motifId) && !like(vrmFamille(id) || '', motifFam)) diff.push(id);
  }
  const fs = require('fs');
  const sources = ['api', 'src', 'vinted-sync-extension'].flatMap((d) => { const out = []; const marche = (x) => { for (const e of fs.readdirSync(x, { withFileTypes: true })) { const p = path.join(x, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') marche(p); } else if (/\.(js|jsx|mjs)$/.test(e.name)) out.push(p); } }; marche(path.join(R, d)); return out; });
  const prefixes = new Set();
  for (const f of sources) for (const m of fs.readFileSync(f, 'utf8').matchAll(/['`"](harvest|email|transp|depart)([A-Za-z0-9]+)_/g)) prefixes.add(m[1] + m[2] + '_');
  dit(new Set(diff).size >= 1 && [...prefixes].length === 0, 'E2 seule différence possible : un artefact du joker (`harvestx_…`), et AUCUN code n’écrit un id `harvest|email|transp|depart` suivi d’autre chose que `_`', JSON.stringify({ diff: [...new Set(diff)], prefixes: [...prefixes] }));
  const bord = avec.find((q) => /id=like\.email\\?_bord\\?_/.test(q)) || '';   // (5 déc., R9) le motif `id=like.` est lui-même échappé (`email\_bord\_*`)
  dit(/famille=like\.email%5C_bord\*/.test(bord), 'E le préfixe est ÉCHAPPÉ (`email\\_bord*`) : l’index sert « email_bord », pas tout « email »', decodeURIComponent(bord).slice(0, 120));

  // ── G : la garde, en exécutant le passage ──
  const lignes = [];
  const owners = Array.from({ length: 6 }, (_, i) => `${String(i).padStart(8, '0')}-0000-4000-8000-000000000000`);
  corpus.forEach((id, i) => lignes.push({ owner: owners[i % owners.length], id }));
  const fabriquerLire = (colonne) => { const vues = []; return { vues, lire: async (q) => {
    vues.push(q);
    const u = new URL('https://b.test/rest/v1/' + q);
    if (u.searchParams.has('famille') && !colonne) return null;      // 400 de PostgREST : colonne inconnue ⇒ « pas su »
    if (q === F.SONDE_FAMILLE) return colonne ? [{ id: 'main' }] : null;
    const idm = u.searchParams.get('id').replace(/^like\./, ''), fm = (u.searchParams.get('famille') || '').replace(/^like\./, '');
    return lignes.filter((l) => like(l.id, idm) && (!fm || like(vrmFamille(l.id) || '', fm))).map((l) => ({ owner: l.owner }));
  } }; };
  const passe = async (colonne) => { const L = fabriquerLire(colonne); const r = await F.passageColisFrequent({ lire: L.lire, traiter: async () => ({}), maintenant: NOW }); return { r, vues: L.vues }; };
  const a = await passe(true), b = await passe(false);
  const balayagesA = a.vues.filter((q) => q !== F.SONDE_FAMILLE), balayagesB = b.vues.filter((q) => q !== F.SONDE_FAMILLE);
  dit(a.r.fait && balayagesA.length === sans.length && balayagesA.every((q) => /famille=like\./.test(q)), 'G1 colonne présente (054 posée) : chaque balayage passe par la famille', `${balayagesA.length} requêtes`);
  dit(b.r.fait && balayagesB.length === sans.length && balayagesB.every((q) => !/famille=/.test(q)), 'G2 colonne absente (054 pas posée) : l’ancien filtre seul, rien en « pas su »', JSON.stringify(b.r).slice(0, 120));
  dit(a.r.dus === b.r.dus && a.r.dus > 0, `G3 les mêmes vendeurs à visiter dans les deux cas (${a.r.dus})`);

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
