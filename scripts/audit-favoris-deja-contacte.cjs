// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « DÉJÀ CONTACTÉ » PAR IDENTITÉ (ext. 5.554, 5 déc. 2026)
//
//  Julien, 5 déc. : le panneau proposait « Envoyer » à un acheteur déjà contacté (la conversation existait), puis la
//  fenêtre disait « ! Sauté ». La règle : un favori n'est plus envoyable quand la conversation avec CET acheteur existe —
//  par IDENTITÉ (article + acheteur), jamais par le titre ni le pseudo.
//   S1  le serveur (VRAIE règle `apercuCarte`, api/_lib/favoris-carte.js) donne l'acheteur de chaque favori (`acheteurId`) — la
//       personne PORTÉE par la notification (`offering_id`, lien d'application), JAMAIS `n.user_id` : sur la vraie base (11 déc.,
//       5.602.0) `user_id` est l'id du COMPTE lui-même, le même pour toutes ; une notification sans personne ⇒ pas d'`acheteurId` ;
//   S2  de bout en bout : l'aperçu du serveur + le registre écrit à l'envoi (article + `recipientId`) ⇒ `marquerDejaContactes`
//       reconnaît le favori déjà contacté (rouge sur la 5.601 : la clé lue était article + id du compte) ;
//   F1  le VRAI `marquerDejaContactes` (background.js) : registre `m` (message parti) ou `c` (conversation déjà commencée) pour
//       CET article + CET acheteur ⇒ `deja`, `cochable: false` ; même titre, même pseudo, autre acheteur ⇒ rien ; registre
//       illisible ⇒ rien ; offre seule (`o`) ⇒ rien (la reprise du message reste possible) ;
//   F2  `noterApercuCarte` marque AVANT `cochablesApercu` (ce que `lancer` accepte) ;
//   F3  un saut « conversation déjà commencée » est noté par identité (registre `c`) et sur CE favori (`faits.deja`).
//  `--src <background.js>` : une autre copie (la 5.551 : rouge attendu). `--prouve` : chaque mutation ⇒ rouge.
//  Données inventées.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const RACINE = path.join(__dirname, '..');
const SRC0 = arg('--src') ? path.resolve(arg('--src')) : path.join(RACINE, 'vinted-sync-extension', 'background.js');
const CARTE0 = arg('--carte') ? path.resolve(arg('--carte')) : path.join(RACINE, 'api', '_lib', 'favoris-carte.js');
const MUTATIONS = {
  'sans-registre': ['bg', "    if (r && (Number(r.m) > 0 || Number(r.c) > 0)) {", '    if (false) {'],
  'par-titre': ['bg', "    const r = reg[cleRegistreFavori(x.itemId, x.acheteurId)];", "    const r = Object.entries(reg).find(([k]) => k.startsWith(String(x.itemId) + ':'))?.[1];"],
  'apres-cochables': ['bg', "    { const rg = await registreFavori(uid); const fa = await faitsFavoris(uid).catch(() => null); marquerDejaContactes(a, rg, fa); }\n", ''],
  'saut-non-note': ['bg', "await noterRegistreFavori(msg.uid,bd.itemId,bd.recipientId,'c');", ';'],
  'serveur-sans-acheteur': ['carte', "...(/^[1-9]\\d{0,19}$/.test(acheteurId) ? { acheteurId } : {}), ", ''],
  'acheteur-user-id': ['carte', "const acheteurId = ident && String(ident.itemId) === String(itemId) ? String(ident.recipientId) : '';", "const acheteurId = typeof l.identiteNotification === 'string' && l.identiteNotification.startsWith(String(itemId) + ':') ? l.identiteNotification.slice(String(itemId).length + 1) : '';"],
};
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation', m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
let BG = fs.readFileSync(SRC0, 'utf8'), CARTE = CARTE0;
if (arg('--mutation')) {
  const M = MUTATIONS[arg('--mutation')]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  if (M[0] === 'bg') { if (!BG.includes(M[1])) { console.log('mutation introuvable'); process.exit(2); } BG = BG.split(M[1]).join(M[2]); }
  else {
    const dir = fs.mkdtempSync(path.join(RACINE, 'api', '_lib', '.mut-'));
    process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} });
    const s = fs.readFileSync(CARTE0, 'utf8'); if (!s.includes(M[1])) { console.log('mutation introuvable'); process.exit(2); }
    // La copie vit À CÔTÉ de l'original (mêmes imports relatifs `../../src/…`) : un dossier frère dans api/_lib.
    CARTE = path.join(dir, 'favoris-carte.js'); fs.writeFileSync(CARTE, s.split(M[1]).join(M[2]).replace(/from '\.\//g, "from '../"));
  }
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };

(async () => {
  // ── S1 : le serveur donne l'acheteur (la forme MESURÉE : `user_id` = le compte, la personne dans `offering_id`) ──
  let apS = null;
  try {
    const M = await import(pathToFileURL(CARTE).href);
    const T0 = Date.parse('2026-12-05T18:00:00Z'), iso = (t) => new Date(t).toISOString();
    const COMPTE = 4242;   // l'id de profil du compte vendeur : le MÊME `user_id` sur chaque notification (mesuré)
    const notifs = [0, 1].map((i) => ({ id: 'n' + i, user_id: COMPTE, body: `acheteuse_${i} a ajouté ton article à ses favoris.`, link: `/items/${6000 + i}/want_it/new?offering_id=${900 + i}`, created_at: iso(T0 - (i + 1) * 60000) }))
      .concat([{ id: 'n2', user_id: COMPTE, body: 'acheteuse_2 a ajouté ton article à ses favoris.', link: '/items/6002/conversation/new?from_notification=true', created_at: iso(T0 - 3 * 60000) }]);
    const items = [0, 1, 2].map((i) => ({ id: 6000 + i, title: 'Baskets inventées ' + i, price: { amount: '50.0', currency_code: 'EUR' } }));
    const prefs = { version: 1, envoisActifs: false, message: 'Bonjour {pseudo}', pourcentage: 5, offreMode: 'pct', offreValeur: null, arrondi: false, intervalleMinutes: 1, intervalleMaxMinutes: 2 };
    apS = M.apercuCarte({ prefs, capture: { type: 'notifications', uid: '777', payload: { notifications: notifs }, domain: 'www.vinted.fr' }, vue: { jobs: [] }, dressing: { cap: iso(T0), pg: { total_entries: 3 }, items }, prouve: () => true, maintenant: T0 });
    const t = (apS && apS.tous) || [], par = Object.fromEntries(t.map((x) => [x.id, x]));
    dit(t.length === 3 && par.n0 && par.n0.acheteurId === '900' && par.n1 && par.n1.acheteurId === '901' && t.every((x) => x.cochable === true), 'S1 : le serveur donne l’acheteur de chaque favori (`acheteurId` = la personne de `offering_id`)', JSON.stringify(t.map((x) => [x.id, x.acheteurId, x.cochable])));
    dit(t.every((x) => x.acheteurId !== String(COMPTE)) && par.n2 && par.n2.acheteurId === undefined, 'S1 : jamais `n.user_id` (l’id du compte) ; sans personne dans la notification ⇒ pas d’`acheteurId`', JSON.stringify(t.map((x) => [x.id, x.acheteurId])));
  } catch (e) { dit(false, 'S1 — a levé', e && e.message); }

  // ── F1 : la règle pure ──
  const i0 = BG.indexOf('const cleRegistreFavori'), i1 = BG.indexOf('\n', i0);
  const j0 = BG.indexOf('const RAISONS_DEJA_CONTACTE'), j1 = BG.indexOf('async function noterApercuCarte');
  if (i0 < 0 || j0 < 0 || j1 < 0) dit(false, 'F1 : `marquerDejaContactes` existe dans background.js', 'absente');
  else {
    const c = {}; vm.runInNewContext(BG.slice(i0, i1) + '\n' + BG.slice(j0, j1) + '\n;globalThis.__f = marquerDejaContactes;', c);
    const f = c.__f;
    const fav = (id, item, ach, x) => Object.assign({ id, itemId: item, acheteurId: ach, titre: 'Nike Dunk Low Panda 42', pseudo: 'acheteuse', cochable: true, envoi: 'a_envoyer' }, x);
    const a = { tous: [fav('a', '7001', '501'), fav('b', '7001', '502'), fav('c', '7002', '501'), fav('d', '7003', '503'), fav('e', '7004', '504'), fav('g', '7005', '505', { cochable: false, envoi: 'envoye' })] };
    const reg = { '7001:501': { m: 1 }, '7002:501': { o: 1 }, '7003:503': { c: 1 }, '7005:505': { m: 1 } };
    const n = f(a, reg);
    const R = Object.fromEntries(a.tous.map((x) => [x.id, (x.deja || '-') + ':' + x.cochable]));
    dit(n === 2 && R.a === 'registre:false' && R.d === 'conversation:false', 'F1 : registre `m` ou `c` pour CET article + CET acheteur ⇒ déjà contacté, plus envoyable', JSON.stringify(R));
    dit(R.b === '-:true', 'F1 : même article, même titre, même pseudo, AUTRE acheteur ⇒ toujours envoyable (identité, jamais le titre)', JSON.stringify(R));
    dit(R.c === '-:true' && R.e === '-:true' && R.g === '-:false', 'F1 : offre seule (`o`) ⇒ la reprise reste possible ; rien au registre ⇒ inchangé', JSON.stringify(R));
    const b = { tous: [fav('a', '7001', '501')] };
    dit(f(b, null) === 0 && b.tous[0].cochable === true, 'F1 : registre illisible ⇒ rien n’est changé (l’envoi relit le registre et refuse)', JSON.stringify(b.tous[0]));
  }
  // ── S2 : de bout en bout — l'aperçu du serveur + le registre écrit à l'envoi (article + recipientId) ⇒ « déjà contacté » ──
  {
    const i0 = BG.indexOf('const cleRegistreFavori'), i1 = BG.indexOf('\n', i0);
    const j0 = BG.indexOf('const RAISONS_DEJA_CONTACTE'), j1 = BG.indexOf('async function noterApercuCarte');
    if (!apS || i0 < 0 || j0 < 0) dit(false, 'S2 : aperçu et `marquerDejaContactes` disponibles', 'absents');
    else {
      const c = {}; vm.runInNewContext(BG.slice(i0, i1) + '\n' + BG.slice(j0, j1) + '\n;globalThis.__f = marquerDejaContactes; globalThis.__k = cleRegistreFavori;', c);
      const a = JSON.parse(JSON.stringify(apS));
      // Le registre tel que l'ENVOI l'écrit : `noterRegistreFavori(uid, itemId, recipientId, 'm')` (le vrai destinataire, 900).
      const reg = { [c.__k('6000', '900')]: { m: 1 } };
      c.__f(a, reg);
      const par = Object.fromEntries(a.tous.map((x) => [x.id, x]));
      dit(par.n0 && par.n0.deja === 'registre' && par.n0.cochable === false && par.n1 && par.n1.cochable === true, 'S2 : un favori dont l’acheteur a déjà reçu un message (registre de l’envoi) n’est plus envoyable ; l’autre reste envoyable', JSON.stringify(a.tous.map((x) => [x.id, x.deja || '-', x.cochable])));
    }
  }
  // ── F2 : marqué AVANT `cochablesApercu` ──
  {
    const k0 = BG.indexOf('async function noterApercuCarte'), k1 = BG.indexOf('\n}\n', k0);
    const corps = k0 > 0 ? BG.slice(k0, k1) : '';
    const m = corps.indexOf('marquerDejaContactes('), cb = corps.indexOf('cochablesApercu(');
    dit(m > 0 && cb > m, 'F2 : `noterApercuCarte` marque les déjà contactés AVANT de fixer les cochables (ce que `lancer` accepte)', `${m} ${cb}`);
  }
  // ── F3 : le saut est noté ──
  {
    const l = BG.split('\n').find((x) => /RAISONS_DEJA_CONTACTE\.includes\(String\(r\.json\.raison/.test(x)) || '';
    dit(/noterRegistreFavori\(msg\.uid,bd\.itemId,bd\.recipientId,'c'\)/.test(l) && /noterFaitFavori\(msg\.uid,bd\.notificationId,\{deja:Date\.now\(\)\}\)/.test(l), 'F3 : « conversation déjà commencée » ⇒ registre `c` (article + acheteur) et `faits.deja` sur CE favori', l.slice(0, 200));
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
