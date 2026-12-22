#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — UN ROBOT NE PEUT PAS ESSAYER TOUS LES CODES (20 déc., codes-anti-robot)
//  Julien : « empêche le spamming dans l'endroit où on remplit le code : sinon une
//  personne met un bot qui essaie tous les codes et pourrait se connecter au compte ».
//  Récit, chiffres et gestes : docs/passation/2026-12-20-codes-anti-robot.md.
//
//  A. L'inventaire : chaque endroit où l'on tape un code est nommé dans la passation,
//     et aucune route `api/` ne vérifie un code court sans compteur d'essais rangé en base.
//  B. NOTRE route à code (Discord, autre navigateur : 6 chiffres à retaper) EXÉCUTÉE avec
//     une fausse base PostgREST (comparer-et-échanger réel) :
//       · un robot qui change d'adresse IP à chaque essai : 5 essais, puis tout est effacé ;
//       · le BON code après le blocage : refusé (il faut un nouveau code) ;
//       · 60 codes envoyés EN MÊME TEMPS, le bon parmi eux : aucun ne passe, ≤ 5 comparés ;
//       · un essai que la base n'a pas compté : « pas su » (503), jamais une réponse.
//  C. Le verrou de l'écran (src/auth/verrouCode.js, confort) : 5 faux ⇒ verrouillé,
//     paliers croissants, code juste ⇒ effacé, nouveau code ⇒ rouvert, 429 ⇒ verrouillé,
//     stockage qui casse ⇒ la règle tient quand même.
//  D. Les réglages Supabase (scripts/configurer-auth-production.mjs) : longueur = celle de
//     l'écran, ≥ 8 ; durée ≤ 10 min ; vérifications ≤ 10 / 5 min / IP ; et le RISQUE calculé
//     (1 000 adresses IP pendant 24 h) reste sous 5 %.
//  E. L'écran : l'étape du code et la double vérification branchent le verrou ; un 429 de
//     Supabase verrouille ; les textes existent dans les 5 langues.
//  --prouve : rejoue l'audit sur des MUTATIONS (le compteur après la comparaison, le verrou
//  à 999 essais, 6 chiffres côté Supabase) — chacune doit faire rougir.
//  Usage : node scripts/audit-codes-anti-robot.cjs [--prouve]
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const MUT = process.env.AUDIT_MUTATION || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 220) : '')); };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return null; } };

if (process.argv.includes('--prouve')) {
  const muts = ['compte-apres', 'verrou-999', 'six-chiffres', 'sans-verrou-ecran'];
  let bons = 0;
  for (const m of muts) {
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_MUTATION: m }, encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » : ${rouge ? 'rouge, comme il faut' : 'RESTE VERTE (le contrôle ne la voit pas)'}`);
    if (rouge) bons++;
  }
  console.log(`\n${bons}/${muts.length} mutations vues`);
  process.exit(bons === muts.length ? 0 : 1);
}

process.env.DISCORD_CLIENT_ID = '1562176038098702467';
process.env.DISCORD_CLIENT_SECRET = 'secret-de-banc-0123456789abcdef';
process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
process.env.SUPABASE_URL = 'https://base.test';
const A = '11111111-1111-4111-8111-111111111111';

// Une mutation modifie une COPIE du code, posée à côté de l'original (mêmes imports relatifs), jamais le test.
const copies = [];
function source(rel, muter) {
  const f = path.join(RACINE, rel);
  if (!muter) return f;
  const t = fs.readFileSync(f, 'utf8'); const m = muter(t);
  if (m === t) { console.log(`❌ mutation sans effet sur ${rel} (ancre introuvable)`); process.exit(1); }
  const c = f.replace(/\.(m?js)$/, `.mutation-${process.pid}.$1`); fs.writeFileSync(c, m); copies.push(c); return c;
}
process.on('exit', () => { for (const c of copies) { try { fs.unlinkSync(c); } catch (_) {} } });

(async () => {
  // ── A. L'inventaire ────────────────────────────────────────────────────────
  console.log('── A. Chaque endroit où l\'on tape un code est connu');
  const doc = lire('docs/passation/2026-12-20-codes-anti-robot.md') || '';
  dit(doc.length > 2000, 'la passation existe (docs/passation/2026-12-20-codes-anti-robot.md)');
  for (const [quoi, re] of [['code de l\'e-mail (inscription / connexion)', /code de l.e-mail/i], ['double vérification (TOTP)', /TOTP/], ['changement de mot de passe', /mot de passe/i], ['Discord', /Discord/], ['preuve d\'adresse', /preuve d.adresse/i], ['connexion par QR', /QR/], ['extension', /extension/i], ['lien de l\'aidant', /aidant/i]])
    dit(re.test(doc), `la passation nomme : ${quoi}`);
  // Aucune route à nous ne fabrique un code court sans compteur d'essais en base.
  const api = [];
  const parcourir = (d) => { for (const n of fs.readdirSync(path.join(RACINE, d))) { const p = path.join(d, n); if (fs.statSync(path.join(RACINE, p)).isDirectory()) parcourir(p); else if (/\.m?js$/.test(n) && !/\.mutation-/.test(n)) api.push(p); } };
  parcourir('api');
  const courts = api.filter((f) => /randomInt\(\s*0\s*,\s*10{4,8}\s*\)/.test(lire(f) || ''));
  dit(courts.length >= 1 && courts.every((f) => /ESSAIS_[A-Z_]+\s*=\s*[1-9]\b/.test(lire(f))), 'chaque code court fabriqué par une route a un nombre d\'essais borné', courts.join(', '));
  const proxys = api.filter((f) => /auth\/v1\/(verify|factors\/[^'"`]*\/verify)/.test(lire(f) || ''));
  dit(!proxys.length, 'aucune route `api/` ne relaie une vérification de code Supabase (sinon elle devrait compter par adresse)', proxys.join(', '));

  // ── B. Notre route à code : Discord ────────────────────────────────────────
  console.log('── B. Un robot contre la route du code Discord (vraie route, fausse base)');
  const d = await import(source('api/_lib/discord.js', MUT === 'compte-apres' ? (t) => {
    // L'ANCIEN ordre : comparer d'abord, compter seulement un essai faux.
    const i = t.indexOf("  const n = essais + 1;\n  try {"), j = t.indexOf("  if (!CODE_RE.test(code) || !egal(d.c, empreinteCode(ticket, code))) {", i);
    if (i < 0 || j < 0) return t;
    return t.slice(0, i) + "  const n = essais + 1;\n" + t.slice(j).replace("    if (n >= ESSAIS_CODE) { await effacer();", "    try { const r = await f(ligne + '&data->>essais=eq.' + essais, { method: 'PATCH', headers: { ...enTetesService(), 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data: { ...d, essais: n } }) }); const j = r && r.ok ? await r.json().catch(() => null) : null; if (!Array.isArray(j) || j.length !== 1) return res.status(503).json({ ok: false, erreur: 'pas-su' }); } catch (_) { return res.status(503).json({ ok: false, erreur: 'pas-su' }); }\n    if (n >= ESSAIS_CODE) { await effacer();");
  } : null));
  const base = new Map(); let comparaisons = 0;
  const fauxBase = async (url, o = {}) => {
    await new Promise((r) => setImmediate(r));   // une vraie base répond plus tard : les requêtes simultanées s'entrelacent
    const u = new URL(url); const m = (o.method || 'GET');
    if (m === 'POST') { for (const l of JSON.parse(o.body)) base.set(l.owner + '|' + l.id, l.data); return { ok: true, json: async () => null }; }
    const own = (u.searchParams.get('owner') || '').slice(3), id = (u.searchParams.get('id') || '').slice(3);
    if (m === 'DELETE') { base.delete(own + '|' + id); return { ok: true, json: async () => null }; }
    if (m === 'PATCH') {   // comparer-et-échanger sur data->>essais, comme PostgREST
      const v = base.get(own + '|' + id), att = u.searchParams.get('data->>essais');
      if (!v || (att != null && 'eq.' + String(v.essais) !== att)) return { ok: true, json: async () => [] };
      const neuf = JSON.parse(o.body).data; base.set(own + '|' + id, neuf); comparaisons++; return { ok: true, json: async () => [{ data: neuf }] };
    }
    const v = base.get(own + '|' + id); return { ok: true, json: async () => (v ? [{ data: v }] : []) };
  };
  const res = () => ({ statusCode: 200, corps: null, setHeader() {}, status(n) { this.statusCode = n; return this; }, json(o) { this.corps = o; return this; } });
  // Le robot change d'adresse IP à chaque essai : la route ne compte pas par IP, elle compte par CODE MONTRÉ.
  let ipN = 0;
  const essai = async (ticket, code, f = fauxBase) => { const r = res(); ipN++; await d.attenteDiscord({ headers: { 'x-forwarded-for': `203.0.113.${ipN % 250}`, 'x-real-ip': `198.51.100.${ipN % 250}` } }, r, { id: A }, { ticket, code }, f); return r; };
  const ranger = async (ticket, code) => { base.clear(); comparaisons = 0; return d.rangerAttente(A, ticket, 'victime.vraie', 'carte', fauxBase, code); };
  const T1 = 'a'.repeat(32), BON = '482917';
  dit(await ranger(T1, BON), 'le code montré est rangé (empreinte seule)');
  let dernier = null;
  for (let i = 0; i < d.ESSAIS_CODE; i++) dernier = await essai(T1, String(100000 + i));
  dit(dernier && dernier.corps && dernier.corps.code === 'epuise', `robot, une IP par essai : ${d.ESSAIS_CODE} essais, puis tout est effacé`, JSON.stringify(dernier && dernier.corps));
  const apres = await essai(T1, BON);
  dit(apres.corps && apres.corps.pret === false && !apres.corps.preuve, 'le BON code après le blocage : refusé (il faut un nouveau code)', JSON.stringify(apres.corps));
  // 60 codes EN MÊME TEMPS, le bon au milieu.
  const T2 = 'b'.repeat(32);
  await ranger(T2, BON);
  const salve = Array.from({ length: 60 }, (_, i) => (i === 37 ? BON : String(200000 + i)));
  const rep = await Promise.all(salve.map((c) => essai(T2, c)));
  const gagnes = rep.filter((r) => r.corps && r.corps.pret === true);
  dit(!gagnes.length, '60 codes envoyés en même temps, le bon parmi eux : aucun ne passe', `${gagnes.length} passé(s)`);
  dit(comparaisons <= d.ESSAIS_CODE, `au plus ${d.ESSAIS_CODE} essais comptés (donc comparés) par la base`, String(comparaisons));
  // Un essai que la base n'a pas pu compter : « pas su », jamais la réponse (ni « faux », ni la preuve).
  const T3 = 'c'.repeat(32);
  await ranger(T3, BON);
  const muet = await essai(T3, BON, async (url, o = {}) => ((o.method || 'GET') === 'PATCH' ? { ok: false, json: async () => null } : fauxBase(url, o)));
  dit(muet.statusCode === 503 && !(muet.corps && muet.corps.preuve), 'un essai que la base n\'a pas compté (même juste) : « pas su » (503), rien ne sort', muet.statusCode + ' ' + JSON.stringify(muet.corps));
  const juste = await essai(T3, BON);
  dit(juste.corps && juste.corps.pret === true, 'le bon code, du premier coup : la preuve sort (le geste normal marche)', JSON.stringify(juste.corps));

  // ── C. Le verrou de l'écran ────────────────────────────────────────────────
  console.log('── C. Le verrou du champ (src/auth/verrouCode.js — confort)');
  const V = await import(source('src/auth/verrouCode.js', MUT === 'verrou-999' ? (t) => t.replace('export const ESSAIS_PERMIS = 5;', 'export const ESSAIS_PERMIS = 999;') : null)).catch(() => null);
  dit(!!V, 'la règle du verrou existe (src/auth/verrouCode.js)');
  if (V) {
  const memo = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
  const st = memo(); const K = 'email:lea@exemple.test'; let t = 1e12;
  for (let i = 0; i < 4; i++) V.noterEchec(st, K, t);
  dit(!V.etatVerrou(st, K, t).verrouille && V.etatVerrou(st, K, t).restants === 1, '4 codes faux : le champ reste ouvert, « encore 1 essai »', JSON.stringify(V.etatVerrou(st, K, t)));
  const e5 = V.noterEchec(st, K, t);
  dit(e5.verrouille && e5.reste === 30, '5e code faux : verrouillé 30 s', JSON.stringify(e5));
  const pendant = V.noterEchec(st, K, t + 1000);
  dit(pendant.verrouille && pendant.reste === 29, 'un essai pendant le verrou ne compte pas et ne rouvre rien', JSON.stringify(pendant));
  t += 31000;
  dit(!V.etatVerrou(st, K, t).verrouille, 'au bout des 30 s : rouvert');
  for (let i = 0; i < 5; i++) V.noterEchec(st, K, t);
  dit(V.etatVerrou(st, K, t).reste === 60, 'cinq faux de plus : 1 min (paliers croissants)', JSON.stringify(V.etatVerrou(st, K, t)));
  V.noterNouveauCode(st, K, t + 5000);
  dit(!V.etatVerrou(st, K, t + 5000).verrouille && V.etatVerrou(st, K, t + 5000).niveau === 2, 'un nouveau code : rouvert, le palier reste (le prochain verrou sera de 2 min)', JSON.stringify(V.etatVerrou(st, K, t + 5000)));
  V.noterReussite(st, K);
  dit(V.etatVerrou(st, K, t).niveau === 0 && V.etatVerrou(st, K, t).restants === 5, 'le code juste efface tout');
  dit(V.noterTrop(st, K, 0, t).reste === 60 && V.noterTrop(st, 'autre', 300, t).reste === 300, '« trop de demandes » de Supabase : verrouillé (au moins 60 s, ou ce qu\'il dit)');
  const casse = { getItem() { throw new Error('bloqué'); }, setItem() { throw new Error('bloqué'); }, removeItem() { throw new Error('bloqué'); } };
  let tient = false; try { for (let i = 0; i < 5; i++) V.noterEchec(casse, 'x', t); tient = true; } catch (_) { tient = false; }
  dit(tient, 'un stockage qui refuse (navigation privée) ne casse rien');
  dit(V.noterEchec(null, 'k', t) && [1, 2, 3, 4].map(() => V.noterEchec(null, 'k', t)).pop().verrouille, 'sans stockage du tout : la règle tient en mémoire');
  }

  // ── D. Les réglages Supabase et le risque ──────────────────────────────────
  console.log('── D. Les réglages Supabase (la vraie barrière) et le risque calculé');
  const C = await import(source('scripts/configurer-auth-production.mjs', MUT === 'six-chiffres' ? (t) => t.replace(/mailer_otp_length: \d+,/, 'mailer_otp_length: 6,').replace(/rate_limit_verify: \d+,/, 'rate_limit_verify: 30,') : null));
  const S = C.REGLAGES_SECURITE || {};
  const regle = lire('src/codeEmail/regle.js') || '';
  const L = Number((regle.match(/export const LONGUEUR_CODE = (\d+);/) || [])[1]);
  dit(S.mailer_otp_length === L, `longueur du code chez Supabase = cases de l'écran (${S.mailer_otp_length} / ${L})`);
  dit(S.mailer_otp_length >= 8 && S.mailer_otp_length <= 10, `code d'au moins 8 chiffres (${S.mailer_otp_length})`);
  dit(S.mailer_otp_exp > 0 && S.mailer_otp_exp <= 600, `code valable 10 min au plus (${S.mailer_otp_exp} s)`);
  dit(S.rate_limit_verify > 0 && S.rate_limit_verify <= 10, `vérifications ≤ 10 / 5 min / adresse IP (${S.rate_limit_verify})`);
  // Le risque : Supabase ne compte PAS par adresse e-mail, seulement par IP (doc « Rate limits », lue le 20 déc.).
  // Essais par heure et par IP = rate_limit_verify × 12 (+ une rafale de 30). Chaque essai : 1 chance sur 10^L.
  const essaisJour = (ip) => ip * (S.rate_limit_verify * 12 * 24 + 30);
  const risque = (ip) => Math.min(1, essaisJour(ip) / Math.pow(10, S.mailer_otp_length || 6));
  const r1000 = risque(1000);
  console.log(`     (1 IP, 24 h : ${(risque(1) * 100).toPrecision(2)} % · 1 000 IP, 24 h : ${(r1000 * 100).toPrecision(2)} %)`);
  dit(r1000 < 0.05, `1 000 adresses IP pendant 24 h : ${(r1000 * 100).toPrecision(2)} % de chances de tomber sur le code (< 5 %)`);
  dit(S.security_captcha_enabled === true && C.securiteApplicable({ security_captcha_enabled: true }).security_captcha_enabled === true, 'anti-robot (Turnstile, gratuit) gardé à l\'ENVOI du code : chaque nouveau code coûte un défi');

  // ── E. L'écran ─────────────────────────────────────────────────────────────
  console.log('── E. L\'écran branche le verrou (confort) et dit quoi faire');
  const ecran = MUT === 'sans-verrou-ecran' ? (lire('src/codeEmail/CodeEmail.jsx') || '').replace(/verrou\.echec\(\)/g, '0') : (lire('src/codeEmail/CodeEmail.jsx') || '');
  const cx = lire('src/ecrans/Connexion.jsx') || '';
  dit(/useVerrouCode\(/.test(ecran) && /verrou\.echec\(\)/.test(ecran) && /verrou\.trop\(/.test(ecran) && /verrou\.reussite\(\)/.test(ecran) && /verrou\.nouveauCode\(\)/.test(ecran), 'l\'étape du code : faux ⇒ compté, 429 ⇒ verrou, juste ⇒ effacé, nouveau code ⇒ rouvert');
  dit(/readOnly=\{envoi \|\| verrou\.verrouille\}/.test(ecran) && /data-code-verrou=/.test(ecran), 'verrouillé : le champ ne se tape plus, le compte à rebours se lit');
  dit(/function PorteMfa[\s\S]{0,1200}useVerrouCode\(/.test(cx) && /verrou\.echec\(\)/.test(cx) && /data-mfa-verrou=/.test(cx), 'la double vérification (TOTP) a le même verrou');
  dit(/r\.status === 429\) return \{ ok: false, trop: true/.test(cx), 'un « trop de demandes » de Supabase (429) verrouille l\'étape du code');
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
    const f = lire(`src/i18n/langues/${lg}.js`) || '';
    dit(['code.verrou', 'code.verrouMfa', 'code.restants', 'code.trop', 'code.valider'].every((k) => f.includes(`"${k}"`)) && /"code\.verrou": "[^"]*\{t\}/.test(f), `textes du verrou en ${lg}`);
    dit(!/"code\.champ": "[^"]*\b6\b/.test(f), `${lg} : le champ ne promet plus « 6 chiffres »`);
  }

  console.log(`\n${ko ? '❌' : '✅'} ${ok}/${ok + ko}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
