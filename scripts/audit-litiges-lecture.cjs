#!/usr/bin/env node
// ── audit-litiges-lecture — LA LECTURE DES E-MAILS DE LITIGE NE TOMBE PLUS EN DÉLAI DÉPASSÉ (4 déc.) ──
// En prod : `requeteEmailsLitiges` (src/litiges.js) répondait 500 « statement timeout » (8 s) — elle filtrait sur
// `data->>receivedAt` / `data->>subject` (Postgres décompresse `data` de CHAQUE ligne de la table, 41 800 blocs) et
// projetait `brut` (6,2 Mo pour 2 641 e-mails). Et trois écrans montés à 20 ms d'écart lançaient chacun la requête,
// et un échec restait gardé 10 min comme `null`. Ce que cet audit EXÉCUTE (la vraie src/litiges.js, une fausse base
// qui interprète les trois formes de requête) :
//   L1 la passe de tri ne lit RIEN de `data` (ni filtre ni projection) : `meta->>receivedAt`, `meta->>subject`, `id` ;
//   L2 `brut` n'est lu qu'en seconde passe, `id=in.(…)`, pour les seules lignes gardées ;
//   L3 une ligne dont le sujet n'est pas dans `meta` (> 600 octets, `vrm_meta`) est quand même trouvée — et triée
//      par la même règle (sujet, 90 jours) ;
//   L4 une passe ratée ⇒ `null` (jamais une demi-liste) ;
//   L5 trois montages simultanés ⇒ UNE lecture (la promesse en cours est partagée) ;
//   L6 un échec n'est gardé que 30 s (relu ensuite), un succès 10 min ;
//   L7 l'écran (src/ecrans/Comptabilite.jsx) passe par cette lecture partagée, avec son cache.
//   node scripts/audit-litiges-lecture.cjs            la règle du dépôt
//   node scripts/audit-litiges-lecture.cjs --prouve   chaque mutation doit rougir
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src', 'litiges.js');
const ECRAN = path.join(RACINE, 'src', 'ecrans', 'Comptabilite.jsx');

const MUTATIONS = {
  'filtre-data': ["  + `&meta->>receivedAt=gte.${encodeURIComponent(depuisLitiges(maintenant))}`", "  + `&data->>receivedAt=gte.${encodeURIComponent(depuisLitiges(maintenant))}`"],
  'brut-partout': ["  + `&select=id&order=id.asc&limit=${MAX_EMAILS_LITIGES}`;", "  + `&select=${SELECT_EMAILS_LITIGES}&order=id.asc&limit=${MAX_EMAILS_LITIGES}`;"],
  'sans-meta-oublie': ['...a, ...b.filter((r) => emailLitigeSansMeta(r, maintenant))', '...a'],
  'sans-meta-tout': ['...b.filter((r) => emailLitigeSansMeta(r, maintenant))', '...b'],
  'demi-liste': ['  return Array.isArray(rows) ? rows : null;\n}', '  return Array.isArray(rows) ? rows : [];\n}'],
  'sans-promesse': ['  if (c.p) return c.p;\n', ''],
  'echec-10-min': ['export const LITIGES_ECHEC_MS = 30 * 1000;', 'export const LITIGES_ECHEC_MS = 10 * 60 * 1000;'],
};
const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}

(async () => {
  let ko = 0, n = 0;
  const dit = (c, msg, det) => { n++; if (c) console.log('✅ ' + msg); else { ko++; console.log('❌ ' + msg + (det !== undefined ? ' — ' + JSON.stringify(det).slice(0, 300) : '')); } };
  let src = fs.readFileSync(SRC, 'utf8');
  if (mut) {
    const m = MUTATIONS[mut]; if (!m) { console.log('mutation inconnue'); process.exit(2); }
    if (!src.includes(m[0])) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); }
    src = src.replace(m[0], m[1]);
  }
  src = src.replace("'../api/_lib/achat-arrive-relais.js'", JSON.stringify(pathToFileURL(path.join(RACINE, 'api', '_lib', 'achat-arrive-relais.js')).href));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'litiges-lecture-')); require('./_i18n-copie.cjs').copierI18n(dir);
  const f = path.join(dir, 'litiges.mjs'); fs.writeFileSync(f, src);
  let L;
  try { L = await import(pathToFileURL(f).href); } catch (e) { console.log('❌ la règle ne se charge pas : ' + e.message); process.exit(1); }
  if (typeof L.lireEmailsLitiges !== 'function' || typeof L.lireEmailsLitigesPartage !== 'function') {
    console.log('❌ L0 aucune lecture en passes (`lireEmailsLitiges`, `lireEmailsLitigesPartage`) : la requête lit `data` de toute la table');
    process.exit(1);
  }

  // ── La fausse base : les lignes à la FORME de la vraie (`data` = l'e-mail gardé ; `meta` = ses scalaires ≤ 600 octets).
  const NOW = Date.parse('2026-12-04T12:00:00Z'), J = 864e5;
  const meta = (d) => Object.fromEntries(Object.entries(d).filter(([, v]) => typeof v === 'string' && JSON.stringify(v).length <= 600));
  const LONG = 'Action requise : problème avec la commande ' + 'x'.repeat(700);
  const lignes = [
    { id: 'email_inconnu_a1', data: { subject: 'Action requise : problème avec la commande Nike', receivedAt: new Date(NOW - 3 * J).toISOString(), brut: '{"text":"a1"}' } },
    { id: 'email_achat_a2', data: { subject: 'Retourne ta commande d\'ici le 9 déc.', receivedAt: new Date(NOW - 10 * J).toISOString(), brut: '{"text":"a2"}' } },
    { id: 'email_inconnu_vieux', data: { subject: 'Action requise : problème', receivedAt: new Date(NOW - 120 * J).toISOString(), brut: '{"text":"v"}' } },
    { id: 'email_inconnu_autre', data: { subject: 'Ta commande est arrivée', receivedAt: new Date(NOW - 1 * J).toISOString(), brut: '{"text":"o"}' } },
    { id: 'email_inconnu_long', data: { subject: LONG, receivedAt: new Date(NOW - 2 * J).toISOString(), brut: '{"text":"long"}' } },
    { id: 'email_inconnu_longautre', data: { subject: 'Bonjour ' + 'y'.repeat(700), receivedAt: new Date(NOW - 2 * J).toISOString(), brut: '{"text":"lo"}' } },
  ].map((l) => ({ ...l, meta: meta(l.data) }));
  const RE = new RegExp(L.SUJETS_LITIGES.replace(/\./g, '[\\s\\S]'));
  const journal = [];
  let rate = null;   // une forme de requête à faire échouer
  const lire = async (q) => {
    const d = decodeURIComponent(q);
    journal.push(d);
    await new Promise((r) => setTimeout(r, 5));
    const famille = lignes.filter((l) => /^email_(inconnu|achat|retourdemande)_/.test(l.id));
    if (/(^|&)id=in\.\(/.test(d)) {
      if (rate === 'bruts') return null;
      const ids = /id=in\.\(([^)]*)\)/.exec(d)[1].split(',');
      return famille.filter((l) => ids.includes(l.id)).map((l) => ({ id: l.id, subject: l.data.subject, receivedAt: l.data.receivedAt, brut: l.data.brut }));
    }
    if (/meta->>subject\.is\.null/.test(d)) {
      if (rate === 'sansmeta') return null;
      return famille.filter((l) => l.meta.subject == null || l.meta.receivedAt == null).map((l) => ({ id: l.id, subject: l.data.subject, receivedAt: l.data.receivedAt }));
    }
    // La passe de tri : la fausse base n'applique QUE les filtres écrits (meta ou data), comme PostgREST.
    const col = (nom) => { const m = new RegExp(`(meta|data)->>${nom}=`).exec(d); return m ? m[1] : null; };
    const depuis = /receivedAt=gte\.([^&]+)/.exec(d)[1];
    return famille.filter((l) => {
      const s = (col('subject') === 'data' ? l.data : l.meta).subject;
      const r = (col('receivedAt') === 'data' ? l.data : l.meta).receivedAt;
      return s != null && r != null && r >= depuis && RE.test(s);
    }).map((l) => (/select=id(&|$)/.test(d) ? { id: l.id } : { id: l.id, subject: l.data.subject, receivedAt: l.data.receivedAt, brut: l.data.brut }));
  };

  // L1
  const q1 = decodeURIComponent(L.requeteEmailsLitiges(NOW));
  dit(!/data->/.test(q1), 'L1 la passe de tri ne lit rien de `data` (ni filtre ni projection)', q1);
  dit(/meta->>receivedAt=gte\./.test(q1) && /meta->>subject=match\./.test(q1) && /limit=\d+/.test(q1), 'L1 filtrée sur `meta` (date, sujet), bornée', q1);
  const q2 = decodeURIComponent(L.requeteEmailsLitigesSansMeta());
  dit(!/data->>[a-zA-Z]+=/.test(q2) && !/brut/.test(q2), 'L1 la passe « sans meta » ne filtre pas sur `data` et ne lit pas `brut`', q2);

  // L2 + L3
  journal.length = 0; rate = null;
  const rows = await L.lireEmailsLitiges(lire, NOW);
  const ids = Array.isArray(rows) ? rows.map((r) => r.id).sort() : rows;
  dit(Array.isArray(rows) && JSON.stringify(ids) === JSON.stringify(['email_achat_a2', 'email_inconnu_a1', 'email_inconnu_long']), 'L3 les litiges des 90 jours, y compris celui au sujet trop long pour `meta` ; ni le vieux, ni les autres sujets', ids);
  const avecBrut = journal.filter((q) => /brut/.test(q));
  dit(avecBrut.length === 1 && /id=in\.\(/.test(avecBrut[0]), 'L2 `brut` est lu UNE fois, par `id=in.(…)`', journal);
  dit(avecBrut[0] && !/email_inconnu_autre|email_inconnu_vieux|email_inconnu_longautre/.test(avecBrut[0]), 'L2 seulement pour les lignes gardées', avecBrut[0]);
  dit(Array.isArray(rows) && rows.every((r) => typeof r.brut === 'string'), 'L2 chaque ligne rendue porte son `brut`');

  // L4
  for (const r of ['bruts', 'sansmeta']) {
    rate = r;
    const v = await L.lireEmailsLitiges(lire, NOW);
    dit(v === null, `L4 passe « ${r} » ratée ⇒ null (pas su), jamais une demi-liste`, v);
  }
  rate = null;

  // L5 + L6
  const c = { v: undefined, at: 0, p: null };
  journal.length = 0;
  const trois = await Promise.all([0, 1, 2].map(() => L.lireEmailsLitigesPartage((q) => lire(q), c)));
  const passes = journal.length;
  dit(passes === 3 && trois.every((v) => v === trois[0]) && Array.isArray(trois[0]), 'L5 trois montages simultanés ⇒ une seule lecture (3 requêtes, pas 9)', passes);
  journal.length = 0;
  await L.lireEmailsLitigesPartage((q) => lire(q), c, Date.now() + 5 * 60 * 1000);
  dit(journal.length === 0, 'L6 un succès est gardé 10 min', journal.length);
  const e = { v: undefined, at: 0, p: null };
  rate = 'bruts';
  const v1 = await L.lireEmailsLitigesPartage((q) => lire(q), e);
  rate = null;
  journal.length = 0;
  const v2 = await L.lireEmailsLitigesPartage((q) => lire(q), e, Date.now() + 31 * 1000);
  dit(v1 === null && journal.length > 0 && Array.isArray(v2), 'L6 un échec n’est pas gardé 10 min : relu après 30 s', { v1, relu: journal.length, v2: Array.isArray(v2) });

  // L7
  const ecran = fs.readFileSync(ECRAN, 'utf8').replace(/\/\/.*$/gm, '');
  dit(/lireEmailsLitigesPartage\([^)]*\)[^;]*EMAILS_LITIGES_CACHE/.test(ecran) && !/requeteEmailsLitiges\(/.test(ecran), 'L7 l’écran lit par la lecture partagée (son cache), plus par la requête d’avant');

  console.log(`\n${n - ko}/${n} contrôles verts.`);
  process.exit(ko ? 1 : 0);
})();
