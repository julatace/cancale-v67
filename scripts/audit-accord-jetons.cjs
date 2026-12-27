// ════════════════════════════════════════════════════════════════════════════
//  audit-accord-jetons — AUCUN JETON VINTED NE PART SANS SON ACCORD (18 déc.)
//
//  Chrome Web Store : les cookies de session Vinted de l'onglet
//  (`access_token_web`, `refresh_token_web`, `anon_id`) et le csrf de la page
//  partaient vers la base (`vinted_accounts`) et vers
//  `vrm.center/api/vinted-connect` sans accord explicite. Désormais, une fois,
//  « Autoriser » ou « Refuser » (carte du logo sur vinted.fr, fenêtre de
//  l'extension), rangé dans `chrome.storage.local.vrmAccordJetons`.
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`) et on regarde chaque
//  écriture de `vinted_accounts` et chaque appel à la route de liaison :
//   · pas répondu ⇒ la ligne part SANS aucun champ de jeton, la route n'est
//     jamais appelée ;
//   · « non » ⇒ les jetons partent à null (effacés), la route jamais appelée ;
//   · « oui » ⇒ comme avant (jetons écrits, la route sur un refus « preuve ») ;
//   · donner l'accord réécrit la ligne tout de suite (empreinte) ;
//   · le renouvellement (`refreshIfActive`) passe par la même porte ;
//   · la carte et la fenêtre portent « Autoriser » et « Refuser ».
//  Aucune donnée réelle (jetons inventés). `--src chemin` : sur une autre copie.
//  `--mutation` : réaffaiblit la porte ⇒ l'audit DOIT être rouge.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const vm = require('vm');

const RACINE = path.join(__dirname, '..');
const EXT = path.join(RACINE, 'vinted-sync-extension');
const MUTATION = process.argv.includes('--mutation');
const JETONS = ['access_token', 'refresh_token', 'anon_id', 'csrf_token'];

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jwt = (acc, n) => `${b64({ alg: 'none' })}.${b64({ account_id: acc, n })}.sig`;

function monter(src, { accord, preuve = false } = {}) {
  const f = faireFond({ src });
  const { ctx } = f;
  if (accord) f.store.vrmAccordJetons = { choix: accord, at: 1 };
  const cookies = { access_token_web: jwt(4242, 1), refresh_token_web: 'r-invente-1', anon_id: 'anon-invente-1' };
  ctx.getCookie = async (_d, nom) => cookies[nom] || null;
  ctx.blockedAccounts = async () => new Set();
  ctx.unblockedAccounts = async () => new Set();
  ctx.compteRefuse = async () => false;
  vm.runInContext(`lastCsrfByDomain['www.vinted.fr'] = 'csrf-invente-1'`, ctx);
  const ecrits = [], liaisons = [];
  const fetch0 = ctx.fetch;
  ctx.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (/\/rest\/v1\/vinted_accounts/.test(u) && (opts.method || 'GET') === 'POST') {
      ecrits.push(JSON.parse(opts.body || '[]'));
      if (preuve) return { ok: false, status: 403, headers: { get: () => 'application/json' }, json: async () => ({}), text: async () => '{"message":"vrm_vinted_preuve"}' };
      return { ok: true, status: 201, headers: { get: () => 'application/json' }, json: async () => [], text: async () => '' };
    }
    if (/vrm\.center\/api\/vinted-connect/.test(u)) {
      liaisons.push(JSON.parse(opts.body || '{}'));
      return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ ok: true, account: { vinted_user_id: '4242', login: 'invente' } }), text: async () => '' };
    }
    return fetch0(url, opts);
  };
  return Object.assign(f, { cookies, ecrits, liaisons });
}

function sourceMutee() {
  const vrai = fs.readFileSync(cheminSource(), 'utf8');
  const m = vrai
    .replace("if (table === 'vinted_accounts') list = lignesSelonAccord(list, await accordJetons());", '')
    .replace("if ((await accordJetons()) !== 'oui') { noterDiag('liaison_serveur_sans_accord'); return false; }", '');
  if (m === vrai) throw new Error('mutation : rien n\'a été remplacé (la porte a changé de forme ?)');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-accord-jetons-'));
  const f = path.join(d, 'background.js');
  fs.writeFileSync(f, m);
  return f;
}

async function cas(src) {
  const fautes = [];
  const dit = (c, msg) => { if (!c) fautes.push(msg); };
  const aJeton = (l) => JETONS.some((k) => l[k] != null && l[k] !== '');

  // 1. Pas répondu : aucun champ de jeton, la route jamais appelée.
  {
    const f = monter(src, { preuve: true });
    await f.ctx.captureDomain('www.vinted.fr');
    const l = (f.ecrits[0] || [])[0] || {};
    dit(f.ecrits.length >= 1, 'pas répondu : la ligne du compte part quand même (sans jetons)');
    dit(JETONS.every((k) => !(k in l)), `pas répondu : aucun champ de jeton dans l'écriture (${Object.keys(l).join(',')})`);
    dit(f.liaisons.length === 0, `pas répondu : la route de liaison n'est jamais appelée (${f.liaisons.length})`);
  }
  // 2. Refusé : jetons à null (effacés), route jamais appelée.
  {
    const f = monter(src, { accord: 'non', preuve: true });
    await f.ctx.captureDomain('www.vinted.fr');
    const l = (f.ecrits[0] || [])[0] || {};
    dit(JETONS.every((k) => k in l && l[k] === null), 'refusé : chaque jeton part à null (effacé en base)');
    dit(f.liaisons.length === 0, 'refusé : la route de liaison n\'est jamais appelée');
  }
  // 3. Autorisé : comme avant.
  {
    const f = monter(src, { accord: 'oui', preuve: true });
    await f.ctx.captureDomain('www.vinted.fr');
    const l = (f.ecrits[0] || [])[0] || {};
    dit(l.access_token === f.cookies.access_token_web && l.refresh_token === 'r-invente-1' && l.anon_id === 'anon-invente-1', 'autorisé : les jetons du cookie sont écrits');
    dit(f.liaisons.length === 1 && f.liaisons[0].accessToken === f.cookies.access_token_web, 'autorisé : un compte neuf passe par la route de liaison');
  }
  // 4. Donner l'accord réécrit tout de suite.
  {
    const f = monter(src);
    await f.ctx.captureDomain('www.vinted.fr');
    f.store.vrmAccordJetons = { choix: 'oui', at: 2 };
    await f.ctx.captureDomain('www.vinted.fr');
    const l = (f.ecrits[1] || [])[0] || {};
    dit(f.ecrits.length === 2 && aJeton(l), `l'accord donné réécrit la ligne avec les jetons (${f.ecrits.length} écriture(s))`);
  }
  // 5. Le renouvellement passe par la même porte.
  {
    const f = monter(src);
    f.cookies.access_token_web = jwt(4242, 2);
    await f.ctx.refreshIfActive({ vinted_user_id: '4242', domain: 'www.vinted.fr', access_token: jwt(4242, 1), refresh_token: 'r0' });
    const l = (f.ecrits[0] || [])[0] || {};
    dit(f.ecrits.length === 1 && !aJeton(l), 'renouvellement sans accord : aucun jeton écrit');
  }
  // 6. Le geste existe : carte du logo et fenêtre.
  const badge = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
  const popup = fs.readFileSync(path.join(EXT, 'popup.js'), 'utf8');
  // (27 déc., v18) les textes passent par vrm-ui.js : la question, les deux réponses et ce qui part, dans les CINQ langues.
  const ui = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
  const cinq = (k, fr) => { const m = new RegExp('\\n\\s+' + k + ': \\{ fr: "([^"]+)", en: "([^"]+)", es: "([^"]+)", it: "([^"]+)", de: "([^"]+)" \\}').exec(ui); return !!m && (!fr || m[1] === fr) && new Set(m.slice(1)).size === 5; };
  dit(/data-jetons="oui">\$\{esc\(TU\('jt_oui'\)\)\}</.test(badge) && /data-jetons="non">\$\{esc\(TU\('jt_non'\)\)\}</.test(badge) && cinq('jt_oui', 'Autoriser') && cinq('jt_non', 'Refuser') && cinq('jt_titre') && cinq('jt_quoi'), 'carte du logo : « Autoriser » et « Refuser », la question et ce qui part, en 5 langues');
  dit(/action: 'accordJetons'/.test(badge) && /montrerAccordJetons\(\)/.test(popup), 'carte et fenêtre envoient `accordJetons`');
  return fautes;
}

(async () => {
  const src = MUTATION ? sourceMutee() : cheminSource();
  let fautes;
  try { fautes = await cas(src); } catch (e) { fautes = ['a levé : ' + (e && e.stack || e)]; }
  if (MUTATION) {
    if (fautes.length) { console.log(`✅ mutation : la porte retirée rend l'audit rouge (${fautes.length} faute(s))`); process.exit(0); }
    console.log('❌ mutation : la porte retirée laisse l\'audit vert — il ne prouve rien'); process.exit(1);
  }
  for (const f of fautes) console.log('❌ ' + f);
  console.log(fautes.length ? `❌ audit-accord-jetons : ${fautes.length} rouge(s)` : '✅ audit-accord-jetons : aucun jeton Vinted ne part sans son accord');
  process.exit(fautes.length ? 1 : 0);
})();
