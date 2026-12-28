// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — DES CENTAINES DE VENDEURS (28 déc., Julien : « l'extension doit être capable de subir des centaines d'utilisateurs,
//  la base de données aussi »)
//      node scripts/audit-v18-charge.cjs [racine] [--mutations]
//  Le VRAI background.js (scripts/_fond-vm.cjs), données inventées, aucun réseau :
//   A · un vendeur NEUF (ni `vrm_reglages_auto` ni `vrm_repub_programme` encore écrites) au repos ne coûte pas plus qu'un
//       vendeur installé (mesuré avant : 521 requêtes/h contre 255) — et une ligne absente n'est jamais servie « absente »
//       après sa création (<absente-regle>) ;
//   B · panneau ouvert : ce qu'il MONTRE à côté de ses listes (coffre à finir, supprimées, retraits, masquées) part une fois
//       par minute, et une écriture d'ici le fait relire aussitôt.
//  `--mutations` : chaque règle ôtée ⇒ rouge. Le compte des requêtes est celui de ce scénario, pas un relevé de production.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), cp = require('child_process');
const args = process.argv.slice(2), RACINE = path.resolve(args.find((a) => !a.startsWith('--')) || path.join(__dirname, '..'));
const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
const SRC = process.env.AUDIT_BG || path.join(RACINE, 'vinted-sync-extension/background.js');
const PLAFOND_NEUF = 330;   // requêtes Supabase par heure, vendeur neuf au repos (installé : ~255 ; avant ce lot : 521)
let ko = 0; const dit = (ok, quoi, plus) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${quoi}${plus === undefined ? '' : ' — ' + (typeof plus === 'string' ? plus : JSON.stringify(plus)).slice(0, 300)}`); };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const UID = '424242', PID = 990001, TAB = { frameId: 0, tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/' };
function monter(lignes) {
  const F = faireFond({ src: SRC, connecte: UID, vraisComptes: true, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], lignes, store: {},
    vinted: (r) => (/users\/current/.test(r.chemin) ? { status: 200, body: { user: { id: PID, login: 'compte_banc' } } } : { status: 200, body: { items: [], my_orders: [], conversations: [], pagination: { total_entries: 0, total_pages: 1 } } }) });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', F.ctx); F.ctx.__decalage = 0;
  const vues = [], orig = F.ctx.fetch;
  F.ctx.fetch = async (u, o) => { const url = String(u); if (/\/rest\/v1\//.test(url)) { vues.push({ m: String((o && o.method) || 'GET').toUpperCase(), url: decodeURIComponent(url) }); if (/rest\/v1\/vinted_accounts\?select=\*/.test(url)) return new Response(JSON.stringify([{ owner: 'owner-banc', vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'j' }]), { status: 200 }); } return orig(u, o); };
  return Object.assign(F, { vues });
}
const lignesDe = (L) => L.filter((x) => /id=eq\.vrm_reglages_auto&select=cles/.test(x.url)).length;
(async () => {
  // ── A1 : la charge d'un vendeur neuf au repos (le script de mesure, sur CE background.js) ──
  { const j = path.join(os.tmpdir(), `v18c-${process.pid}.json`);
    const x = cp.spawnSync(process.execPath, [path.join(__dirname, 'mesure-charge-extension.cjs'), '--heures', '1', '--nouveau', '--src', SRC, '--json', j], { encoding: 'utf8', timeout: 600000 });
    let n = null; try { n = JSON.parse(fs.readFileSync(j, 'utf8')).supabase; fs.rmSync(j, { force: true }); } catch (_) { n = null; }
    dit(n !== null && n <= PLAFOND_NEUF, `A1 vendeur neuf au repos : ${PLAFOND_NEUF} requêtes Supabase par heure au plus`, n === null ? (x.stderr || x.stdout || '').slice(-300) : String(n)); }
  // ── A2-A5 : une ligne absente, servie « absente » seulement si c'est sûr ──
  { const F = monter({ main: { rev: 3, vinted_accounts: [UID] }, vrm_repub_programme: { rev: 1, attentes: [] } }), C = F.ctx;
    const a = await C.lireClesReglagesAuto(); const n1 = lignesDe(F.vues);
    F.lignes.vrm_reglages_auto = { cles: { vrm_banc: { v: true } } };   // créée par l'app, SANS `rev`, dans le même réveil
    const b = await C.lireClesReglagesAuto();
    dit(Array.isArray(a) && a.length === 0 && Array.isArray(b) && b[0] && b[0].cles && b[0].cles.vrm_banc, 'A2 créée juste après une lecture « absente » (même réveil, mémo des versions plus ancien) : vue aussitôt', { a, b });
    delete F.lignes.vrm_reglages_auto; C.__decalage += 30000; await C.lireClesReglagesAuto(); const n2 = lignesDe(F.vues);
    C.__decalage += 30000; const c = await C.lireClesReglagesAuto(); const n3 = lignesDe(F.vues);
    C.__decalage += 30000; const d = await C.lireClesReglagesAuto(); const n4 = lignesDe(F.vues);
    dit(Array.isArray(c) && c.length === 0 && Array.isArray(d) && d.length === 0 && n3 === n2 && n4 === n2, 'A3 toujours absente : la ligne n’est plus relue à chaque tic (ses versions suffisent)', { n1, n2, n3, n4 });
    F.lignes.vrm_reglages_auto = { rev: 1, cles: { vrm_banc: { v: 2 } } }; C.__decalage += 30000; const e = await C.lireClesReglagesAuto();
    dit(e && e[0] && e[0].cles && e[0].cles.vrm_banc && e[0].cles.vrm_banc.v === 2, 'A4 créée ensuite : vue au tic suivant', e); }
  { // A5 : une lecture NON vide faite alors que les versions disaient « absente » n'est jamais rangée « absente ».
    const F = monter({ main: { rev: 3, vinted_accounts: [UID] }, vrm_repub_programme: { rev: 1, attentes: [] } }), C = F.ctx;
    await C.versionsLignesTravail();   // versions : absente
    F.lignes.vrm_reglages_auto = { cles: { vrm_banc: { v: 'vieux' } } }; await C.lireClesReglagesAuto();   // la ligne lue : présente (rangée ?)
    delete F.lignes.vrm_reglages_auto; C.__decalage += 30000; const r = await C.lireClesReglagesAuto();
    dit(Array.isArray(r) && r.length === 0, 'A5 supprimée ensuite : jamais l’ancienne valeur servie', r); }
  // ── B : le panneau ouvert ──
  { const iso = (m) => new Date(Date.now() - m * 60000).toISOString();
    const F = monter({ main: { rev: 3, vinted_accounts: [UID] }, vrm_reglages_auto: { rev: 2, cles: {} }, vrm_repub_programme: { rev: 1, attentes: [] },
      [`harvest_${UID}_profile`]: { capturedAt: iso(1), payload: { user: { id: PID, login: 'compte_banc' } } },
      [`harvest_${UID}_listings`]: { capturedAt: iso(2), nItems: 2, payload: { items: [{ id: 600001, title: 'A', price: { amount: '20.0' } }, { id: 600002, title: 'B', price: { amount: '20.0' } }] } },
      [`harvest_${UID}_supprimees`]: { ids: {} }, vinted_masquees_vrm: { items: {} }, vrm_retraits_partout: { items: {} },
      [`coffre_${UID}_600001`]: { versBrouillon: { etat: 'brouillon', at: Date.now() } } }), C = F.ctx;
    const fam = { coffre: /id=like\.coffre.*versBrouillon->>etat=not\.is\.null/, supprimees: /_supprimees&select=ids/, masquees: /vinted_masquees_vrm&select=items/, retraits: /vrm_retraits_partout&select=items/ };
    const compte = () => Object.fromEntries(Object.entries(fam).map(([k, re]) => [k, F.vues.filter((x) => x.m === 'GET' && re.test(x.url)).length]));
    await F.envoyer({ from: 'vrm-badge', action: 'carteListes' }, TAB); const c1 = compte();
    for (let i = 0; i < 3; i++) { C.__decalage += 15000; await F.envoyer({ from: 'vrm-badge', action: 'carteListes' }, TAB); }
    const c2 = compte();
    dit(Object.keys(fam).every((k) => c1[k] >= 1 && c2[k] === c1[k]), 'B1 panneau ouvert, ses listes toutes les 15 s : coffre à finir, supprimées, masquées, retraits relus une fois par minute (le quota du jour, un garde-fou, reste lu en direct)', { c1, c2 });
    await C.supabaseUpsert('app_data', [{ id: `coffre_${UID}_600002`, data: { versBrouillon: { etat: 'brouillon', at: Date.now() } } }], 'owner,id');
    await F.envoyer({ from: 'vrm-badge', action: 'carteListes' }, TAB); const c3 = compte();
    dit(c3.coffre === c2.coffre + 1, 'B2 une écriture d’ici sur le coffre : relu aussitôt', { avant: c2.coffre, apres: c3.coffre });
    C.__decalage += 61000; await F.envoyer({ from: 'vrm-badge', action: 'carteListes' }, TAB); const c4 = compte();
    dit(Object.keys(fam).every((k) => c4[k] > c3[k]), 'B3 une minute passée : tout est relu (une écriture d’un autre appareil se voit)', { c3, c4 }); }
  // ── les moteurs, eux, lisent en direct (jamais la lecture gardée du panneau) ──
  { const s = fs.readFileSync(SRC, 'utf8'); const def = (n) => (new RegExp(`async function ${n}\\(([^)]*)\\)`).exec(s) || [])[1] || '';
    // (28 déc., b8b313ec24) rpRegistreLu prend `regarder = false` : gardé 60 s pour le tableau du panneau SEULEMENT quand on le lui
    //   demande ; par défaut (les moteurs) la lecture reste en direct.
    const rpDirect = /^regarder = false$/.test(def('rpRegistreLu').trim()) && /const rows = regarder \? await sbGetGarde\(q, \d+\) : await sbGet\(q\);/.test(s);
    dit(['retraitsPourPanneau', 'repubsAFinir', 'suppressionsModeration'].every((n) => /lire = sbGet/.test(def(n))) && rpDirect, 'C1 par défaut, chaque lecteur lit la base en direct (`lire = sbGet` ; le registre : `regarder = false` ⇒ sbGet)');
    dit(!/suppressionsModeration\(u, lireAfficheBase\)[^\n]*evenementsDressingModeration/.test(s) && /supprimees: await suppressionsModeration\(u\)/.test(s), 'C2 la modération (un moteur) lit les supprimées en direct'); }
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ des centaines de vendeurs : la charge ne grandit pas pour rien');
  if (args.includes('--mutations') && !ko) {
    const s = fs.readFileSync(SRC, 'utf8'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'v18c-')); let mal = 0;
    for (const [nom, a, b, attendu] of [
      ['absente servie sur un mémo plus ancien', '&& versionsLuesA(v) > Number(c.lu)) {', ') {', /❌ A2/],
      ['absente jamais servie', "if (moi && absente && c && c.ver === 'absente'", "if (false && absente && c && c.ver === 'absente'", /❌ A[13]/],
      ['le registre gardé par défaut', 'async function rpRegistreLu(regarder = false) {', 'async function rpRegistreLu(regarder = true) {', /❌ C1/],
      ['panneau en direct', 'const lireAfficheBase = (q) => lireAffiche(sbGet, q);', 'const lireAfficheBase = (q) => sbGet(q);', /❌ B1/],
      ['écriture d’ici ignorée', 'const e = idsEcritsBase(url, init); oublierBase(e.table, e.ids);\n    try { return await envoiBase(url, init); } finally { oublierBase(e.table, e.ids); }', 'const e = idsEcritsBase(url, init);\n    return await envoiBase(url, init);', /❌ B2/],
    ]) {
      let src = s; if (!src.includes(a)) { mal++; console.log('❌ mutation introuvable : ' + nom); continue; } src = src.split(a).join(b);
      const f = path.join(d, 'background.js'); fs.writeFileSync(f, src);
      const x = cp.spawnSync(process.execPath, [__filename, RACINE], { env: { ...process.env, AUDIT_BG: f }, encoding: 'utf8', timeout: 900000 });
      const rouges = (x.stdout.match(/❌ [A-C]\d/g) || []).join(' '), bon = attendu.test(x.stdout);
      if (!bon) mal++; console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouges || 'PASSE'}`);
    }
    fs.rmSync(d, { recursive: true, force: true }); ko += mal;
  }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
