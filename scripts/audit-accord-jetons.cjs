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
  // 7. (27 déc., audit) L'ACCORD EST CELUI D'UN COMPTE VRM : A dit oui, B se connecte dans le même Chrome ⇒ aucun jeton, la question se pose.
  {
    const f = monter(src, { preuve: true });
    const s0 = await f.ctx.loadSession();
    dit(!!(s0 && s0.user_id), 'banc : une session VRM existe');
    dit((await vm.runInContext("noterAccordJetons('oui')", f.ctx)) === true, 'compte A : « oui » noté');
    const A = await f.ctx.accordJetons();
    await f.ctx.saveSession(Object.assign({}, s0, { user_id: '22222222-2222-4222-8222-222222222222' }));
    const B = await f.ctx.accordJetons();
    dit(A === 'oui' && B === null, `compte B dans le même Chrome : pas répondu (${B}), la question se pose`);
    await f.ctx.captureDomain('www.vinted.fr');
    dit(f.ecrits.flat().every((l) => !aJeton(l)) && f.liaisons.length === 0, 'compte B : aucun jeton ne part');
    await f.ctx.saveSession(s0);
    dit((await f.ctx.accordJetons()) === 'oui', 'retour au compte A : SA réponse est gardée');
  }
  // 8. L'ancien accord, sans propriétaire : rattaché UNE fois au compte connecté, jamais au suivant.
  {
    const f = monter(src, { accord: 'oui' });
    const s0 = await f.ctx.loadSession(), un = await f.ctx.accordJetons();
    await f.ctx.saveSession(Object.assign({}, s0, { user_id: '33333333-3333-4333-8333-333333333333' }));
    dit(un === 'oui' && (await f.ctx.accordJetons()) === null, 'ancien format : au compte connecté, pas au suivant');
  }
  // 9. « Retirer l'accord » depuis la FENÊTRE : tous ses comptes Vinted effacés en base ; base en panne ⇒ jamais dit effacé, retenté.
  for (const panne of [false, true]) {
    const f = monter(src, { accord: 'oui' });
    const patchs = []; let casse = panne; const fetch1 = f.ctx.fetch;
    f.ctx.fetch = async (url, o = {}) => { if (/\/rest\/v1\/vinted_accounts/.test(String(url)) && o.method === 'PATCH') { patchs.push({ url: String(url), corps: JSON.parse(o.body) }); return { ok: !casse, status: casse ? 503 : 204, headers: { get: () => '' }, json: async () => null, text: async () => '' }; } return fetch1(url, o); };
    const s0 = await f.ctx.loadSession();
    const envoyer = (m) => new Promise((ok) => { let fini = false; const rep = (r) => { if (!fini) { fini = true; ok(r); } }; const ex = { id: f.ctx.chrome.runtime.id, url: f.ctx.chrome.runtime.getURL('popup.html') };
      for (const l of f.ecouteurs || f.listeners || []) l(m, ex, rep); setTimeout(() => rep(null), 4000); });
    const r = f.envoyer ? await f.envoyer({ from: 'cancale-popup', action: 'accordJetons', choix: 'non' }, { id: f.ctx.chrome.runtime.id, url: f.ctx.chrome.runtime.getURL('popup.html') }) : await envoyer({ from: 'cancale-popup', action: 'accordJetons', choix: 'non' });
    const p = patchs[0];
    dit(!!p && p.url.includes('owner=eq.' + encodeURIComponent(s0.user_id)) && !/vinted_user_id=/.test(p.url) && JETONS.every((k) => p.corps[k] === null), `fenêtre, « non » : TOUS ses comptes Vinted effacés en base (${patchs.length} écriture(s))`);
    dit(!!r && r.ok === true && r.efface === !panne, panne ? 'base en panne : jamais dit « effacé »' : '« effacé » dit après la réponse de la base');
    if (panne && f.ctx.effacerJetonsRefuses) { casse = false; vm.runInContext('_effaceJetonsAt = 0', f.ctx); await f.ctx.effacerJetonsRefuses(); dit(patchs.length === 2 && (await f.ctx.effacerJetonsRefuses()) === true && patchs.length === 2, 'effacement retenté seul, puis plus rien à refaire'); }
  }
  // 6. Le geste existe : carte du logo et fenêtre.
  const badge = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
  const popup = fs.readFileSync(path.join(EXT, 'popup.js'), 'utf8');
  // (27 déc., v18) les textes passent par vrm-ui.js : la question, les deux réponses et ce qui part, dans les CINQ langues.
  const ui = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
  const cinq = (k, fr) => { const m = new RegExp('\\n\\s+' + k + ': \\{ fr: "([^"]+)", en: "([^"]+)", es: "([^"]+)", it: "([^"]+)", de: "([^"]+)" \\}').exec(ui); return !!m && (!fr || m[1] === fr) && new Set(m.slice(1)).size === 5; };
  // (29 déc.) d7f27c5803 : chaque geste part une fois avec « En cours… » — les deux boutons passent par `boutonRepVol`,
  // qui pose `data-jetons="oui|non"` et le mot (esc) ; le mot affiché hors vol reste « Autoriser » / « Refuser ».
  const repVol = /const boutonRepVol = \(attr, val, vol, mot\) => `data-\$\{attr\}="\$\{val\}"[^`\n]*\$\{esc\(vol === val \? TU\('vc9_d_cours'\) : mot\)\}`;/.test(badge);
  const bouton = (v, k) => new RegExp('data-jetons="' + v + '">\\$\\{esc\\(TU\\(\'' + k + '\'\\)\\)\\}<').test(badge)
    || (repVol && new RegExp('<button class="b[^"]*" \\$\\{boutonRepVol\\(\'jetons\', \'' + v + '\', accordEnVol, TU\\(\'' + k + '\'\\)\\)\\}</button>').test(badge));
  dit(bouton('oui', 'jt_oui') && bouton('non', 'jt_non') && cinq('jt_oui', 'Autoriser') && cinq('jt_non', 'Refuser') && cinq('jt_titre') && cinq('jt_quoi'), 'carte du logo : « Autoriser » et « Refuser », la question et ce qui part, en 5 langues');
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
