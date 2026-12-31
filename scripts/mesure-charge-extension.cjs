// ════════════════════════════════════════════════════════════════════════════
//  MESURE — LA CHARGE QU'UNE EXTENSION INSTALLÉE MET SUR SUPABASE ET VRM.CENTER (5 déc., chantier « échelle client »)
//      node scripts/mesure-charge-extension.cjs [--src background.js] [--heures 1] [--json sortie.json]
//
//  Le VRAI background.js (`_fond-vm.cjs`), un vendeur connecté, un onglet vinted.fr ouvert, AU REPOS (rien à faire :
//  base vide, Vinted qui répond vide). On joue UNE HEURE d'alarmes avec leurs vraies périodes (`PERIODES` du fichier,
//  l'horloge avancée à chaque réveil) et on COMPTE chaque requête qui part : Supabase (REST, par table et par méthode),
//  vrm.center/api, Vinted. Aucune donnée réelle, aucun réseau réel.
//  C'est le plancher : ce qu'un vendeur coûte quand il ne se passe RIEN. Multiplié par 1 000 / 5 000 vendeurs dans
//  docs/passation/2026-12-05-echelle-client.md.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const argv = process.argv;
const val = (n, d) => { const i = argv.indexOf(n); return i > 0 ? argv[i + 1] : d; };
const HEURES = Number(val('--heures', 1)) || 1;
const UID = '424242', PID = 990001;

// Le VOLUME d'un vendeur actif (ordres de grandeur MESURÉS en base et notés dans le code : `main` ≈ 197 Ko dont
// 127 Ko de `vinted_annonce_numeros` et 25 Ko de `vinted_sale_overrides` — background.js, « Mesuré le 15 septembre »).
// Contenu INVENTÉ (dépôt public) : seule la taille compte.
function lignesVolume() {
  const num = {}; for (let i = 0; i < 2400; i++) num['9' + String(100000000 + i)] = { n: String(i + 1), at: '2026-11-01T10:00:00.000Z', c: '424242' };
  const ov = {}; for (let i = 0; i < 400; i++) ov['8' + String(100000000 + i)] = { statut: 'fini', note: 'x'.repeat(20) };
  const regl = { cles: {}, rev: 3 }; for (let i = 0; i < 60; i++) regl.cles['vrm_reglage_' + i] = { v: i % 2 === 0, at: '2026-11-20T10:00:00.000Z' };
  return {
    main: { rev: 12, vinted_annonce_numeros: num, vinted_sale_overrides: ov, vinted_accounts: ['424242'], vinted_account_labels: { 424242: 'compte_banc' }, vrm_cle_marque: { cle: 'k' } },
    vrm_reglages_auto: regl,
    vrm_repub_programme: { rev: 1, programme: [] },
  };
}
// `--nouveau` (28 déc., charge) : un vendeur qui vient de s'inscrire — ni `vrm_reglages_auto` ni `vrm_repub_programme` encore écrites.
function lignesDe() {
  const l = lignesVolume();
  if (argv.includes('--nouveau')) { delete l.vrm_reglages_auto; delete l.vrm_repub_programme; }
  return l;
}
// `--app` (31 déc., données — Julien : « que ça ne gaspille pas trop de données, le fait d'avoir à la fois l'extension et
// l'application ») : l'app vrm.center est OUVERTE à côté — son battement (`battementExt`, App.jsx, toutes les 20 s, onglet
// visible) demande l'état à l'extension par `onMessageExternal` (`favorisEtat`), comme en vrai.
const APP_BAT_MS = 20000;
async function mesurer(src, opts = {}) {
  const app = opts.app != null ? !!opts.app : argv.includes('--app');
  // `--geste <min>` : il touche l'app toutes les <min> minutes (0 = sans arrêt, le pire ; absent = au début seulement : un écran
  // posé) ; `--app-ancienne` : une app d'avant le 31 déc. (son battement ne dit pas `geste`).
  const gesteMin = opts.gesteMin != null ? Number(opts.gesteMin) : (argv.includes('--geste') ? Number(val('--geste', 0)) : Infinity);
  const ancienne = opts.ancienne != null ? !!opts.ancienne : argv.includes('--app-ancienne');
  const heures = opts.heures != null ? Number(opts.heures) : HEURES;
  const F = faireFond({ src, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
    onglets: [{ id: 7, url: 'https://www.vinted.fr/member/' + PID, status: 'complete' }],
    lignes: Object.assign({ [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: new Date().toISOString(), payload: { user: { id: PID, login: 'compte_banc' } } } }, lignesDe()),
    vinted: (r) => {
      if (/\/api\/v2\/users\/current/.test(r.chemin)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
      return { status: 200, body: { items: [], my_orders: [], conversations: [], pagination: { total_entries: 0, total_pages: 1 } } };
    } });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; var D = Date; })();', F.ctx);
  F.ctx.__decalage = 0;
  const compte = { app, gesteMin: Number.isFinite(gesteMin) ? gesteMin : null, ancienne, battements: 0, supabase: 0, supabaseOctetsEnvoyes: 0, supabaseOctetsRecus: 0, octetsParCle: {}, parCle: {}, vrmApi: 0, vrmApiParMode: {}, vinted: 0, autres: 0 };
  const avant = F.ctx.fetch;
  F.ctx.fetch = async (u, o) => {
    const url = String(u); const m = String((o && o.method) || 'GET').toUpperCase();
    if (/supabase\.co\/rest\/v1\//.test(url)) {
      compte.supabase++;
      if (o && o.body) compte.supabaseOctetsEnvoyes += Buffer.byteLength(String(o.body));
      const table = (/\/rest\/v1\/([a-z_]+)/.exec(url) || [])[1] || '?';
      const id = (/[?&]id=(?:eq|like|in)\.([^&]*)/.exec(url) || [])[1] || '';
      if (process.env.MESURE_DETAIL) { const sel = (/[?&]select=([^&]*)/.exec(url) || [])[1] || ''; compte.detail = compte.detail || {}; const kk = m + ' ' + (table !== 'app_data' ? table + ' ' : '') + decodeURIComponent(id).replace(/\d{3,}/g, '#') + ' ' + decodeURIComponent(sel).slice(0, 90); compte.detail[kk] = (compte.detail[kk] || 0) + 1; }
      // Une écriture (POST/PATCH) : les ids qu'elle porte (le corps), pour savoir CE qui est réécrit.
      let idsCorps = ''; if (m !== 'GET' && o && o.body) { try { const b = JSON.parse(String(o.body)); idsCorps = [].concat(b).map((x) => x && x.id ? String(x.id) : '').filter(Boolean).join(',').replace(/\d{3,}/g, '#').slice(0, 60); } catch (_) {} }
      if (idsCorps && process.env.MESURE_DETAIL) { compte.detail = compte.detail || {}; const kk = m + ' ⇢ ' + idsCorps; compte.detail[kk] = (compte.detail[kk] || 0) + 1; }
      const forme = (idsCorps ? '⇢ ' + idsCorps : decodeURIComponent(id).replace(/\d{3,}/g, '#').replace(/\(.*\)/, '(…)')).slice(0, 40);
      const k = `${m} ${table}${forme ? ' ' + forme : ''}`;
      compte.parCle[k] = (compte.parCle[k] || 0) + 1;
      const r = await avant(u, o);
      let n = 0; try { n = Buffer.byteLength(String(await r.text())); } catch (_) {}
      compte.supabaseOctetsRecus += n; compte.octetsParCle[k] = (compte.octetsParCle[k] || 0) + n;
      return r;
    } else if (/^https:\/\/vrm\.center\/api\//.test(url)) { compte.vrmApi++; const k = m + ' ' + (new URL(url).searchParams.get('mode') || new URL(url).pathname); compte.vrmApiParMode[k] = (compte.vrmApiParMode[k] || 0) + 1; }
    else if (/vinted\./.test(url)) compte.vinted++;
    else compte.autres++;
    return avant(u, o);
  };
  const PERIODES = vm.runInContext('typeof PERIODES === "object" ? PERIODES : {}', F.ctx);
  const surAlarme = F.ctx.surAlarme;
  if (typeof surAlarme !== 'function') throw new Error('surAlarme absente');
  // L'heure jouée par pas de 10 s (la plus petite période est 30 s ; le battement de l'app, 20 s) : chaque alarme part quand son tour vient.
  const PAS = 10000, fin = heures * 3600000;
  const prochain = {}; for (const [n, min] of Object.entries(PERIODES)) prochain[n] = min * 60000;
  const attendre = () => new Promise((r) => setTimeout(r, 25));
  // Le démarrage (premier passage) n'est pas compté : on mesure le régime de croisière.
  for (let t = PAS; t <= fin; t += PAS) {
    F.ctx.__decalage = t;
    for (const n of Object.keys(PERIODES)) if (t >= prochain[n]) { prochain[n] += PERIODES[n] * 60000; try { surAlarme({ name: n }); } catch (_) {} }
    if (app && t % APP_BAT_MS === 0 && typeof F.j.externe === 'function') {
      compte.battements++;
      const dernierGeste = gesteMin === 0 ? t : Number.isFinite(gesteMin) && gesteMin > 0 ? Math.floor(t / (gesteMin * 60000)) * gesteMin * 60000 : 0;
      try { await F.j.externe(ancienne ? { type: 'favorisEtat' } : { type: 'favorisEtat', geste: t - dernierGeste }); } catch (_) {}
    }
    await attendre();
  }
  await new Promise((r) => setTimeout(r, 200));
  return { heures, periodes: PERIODES, ...compte };
}
module.exports = { mesurer };
if (require.main === module)

(async () => {
  const srcI = argv.indexOf('--src');
  const src = srcI > 0 ? path.resolve(argv[srcI + 1]) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
  const r = await mesurer(src);
  const parH = (n) => Math.round(n / r.heures);
  console.log(`Extension au repos${r.app ? ', app vrm.center ouverte (' + r.battements + ' battements' + (r.ancienne ? ', app d’avant' : r.gesteMin == null ? ', posée sans geste' : ', un geste toutes les ' + r.gesteMin + ' min') + ')' : ''}, ${r.heures} h jouée(s) — ${path.relative(process.cwd(), src)}`);
  console.log(`  Supabase REST : ${parH(r.supabase)} requêtes/h · reçu ${(parH(r.supabaseOctetsRecus) / 1024).toFixed(1)} Ko/h · envoyé ${(parH(r.supabaseOctetsEnvoyes) / 1024).toFixed(1)} Ko/h`);
  for (const [k, n] of Object.entries(r.parCle).sort((a, b) => (r.octetsParCle[b[0]] || 0) - (r.octetsParCle[a[0]] || 0) || b[1] - a[1]).slice(0, 25)) console.log(`     ${String(parH(n)).padStart(5)}/h  ${(parH(r.octetsParCle[k] || 0) / 1024).toFixed(1).padStart(8)} Ko/h  ${k}`);
  console.log(`  vrm.center/api : ${parH(r.vrmApi)} requêtes/h`);
  for (const [k, n] of Object.entries(r.vrmApiParMode).sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(`     ${String(parH(n)).padStart(5)}/h  ${k}`);
  console.log(`  Vinted : ${parH(r.vinted)} requêtes/h · autres : ${parH(r.autres)}`);
  for (const v of [1000, 5000]) console.log(`  × ${v} vendeurs : Supabase ${(parH(r.supabase) * v / 3600).toFixed(1)} req/s, ${(parH(r.supabaseOctetsRecus) * v * 24 * 30 / 1e9).toFixed(0)} Go/mois d'égress si ouvert 24 h/24 · vrm.center ${(parH(r.vrmApi) * v / 3600).toFixed(1)} req/s (≈ ${Math.round(parH(r.vrmApi) * v * 24 * 30 / 1e6)} M invocations/mois)`);
  if (r.detail) for (const [k, n] of Object.entries(r.detail).sort((a, b) => b[1] - a[1]).slice(0, 20)) console.log(`   détail ${String(parH(n)).padStart(5)}/h  ${k}`);
  const j = val('--json', ''); if (j) fs.writeFileSync(j, JSON.stringify(r, null, 2));
  process.exit(0);
})().catch((e) => { console.error(e && e.stack); process.exit(1); });
