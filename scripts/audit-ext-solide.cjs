// ════════════════════════════════════════════════════════════════════════════
//  L'EXTENSION QUI TIENT DEBOUT (23 déc. 2026, ext. 5.774 — `formeporte`, `coupees`, `quesestil`, `santejour`)
//  node scripts/audit-ext-solide.cjs [--src background.js] [--mutation nom | --prouve]
//
//  Julien (23 déc., « Lance les 8 idées » ; « elle doit s'adapter si elle rencontre des problèmes », « envisage tous les cas »).
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), sur des réponses INVENTÉES (le dépôt est public) :
//   F1. un champ LU disparu (`items[].price`) ⇒ la BAISSE ne démarre pas (`gardeStricte` : code `forme`, rien n'est parti, aucune
//       requête de plus chez Vinted) ; la MODIFICATION non plus ; les MESSAGES (autre famille) passent cette porte ;
//   F2. un champ EN PLUS ⇒ rien n'est arrêté ;
//   F3. un 404 répété sur la boîte (un statut, pas une forme) ⇒ les messages ne sont PAS arrêtés ;
//   F4. un événement d'une AUTRE version, ou revenu ⇒ rien n'est arrêté ;
//   F5. dit UNE fois : deux refus ⇒ un seul fait `coupee` au journal ;
//   F6. le signal anonyme : la fiche du navigateur porte l'événement avec sa famille (`f`) et la fonction arrêtée (`coupe`),
//       aucune valeur inventée ;
//   F7. une ÉCRITURE : le brouillon accepté sans identifiant ⇒ PUBLIER arrêté ; un brouillon REFUSÉ (400) ⇒ rien ;
//   F8. `garde` (gestes automatiques) : une transaction sans `status` ⇒ les OFFRES ne démarrent pas ;
//   K1–K5. fonctions coupées par VRM (liste SIGNÉE) : coupée ⇒ refus `coupee` ; mal signée, périmée ⇒ rien ; une réponse lue sans
//       liste ⇒ plus rien de coupé ; vrm.center injoignable ⇒ rien ne change ;
//   C1–C5. « Que s'est-il passé ? » : un refus de porte ⇒ « Rien n'est parti (vérifié) » + le geste ; une action incertaine ⇒ « pas
//       su » + « Regarde sur le site » ; un brouillon créé ⇒ « Quelque chose est parti » ; une action faite ⇒ aucun compte rendu ;
//       la présence relue par la règle de l'APP (src/robotJournal.js + src/extSolide.js) donne les MÊMES comptes rendus ;
//   H1–H7. le bilan de santé : tout va bien ⇒ rien ; « pas relié » ⇒ UNE ligne, pas redite ; réparé ⇒ `sante_ok` (muet) puis un
//       nouveau problème est dit ; pas dû (< 24 h) ⇒ rien, 25 h ⇒ rattrapé ; session Vinted 401 ⇒ « vinted » par UNE lecture
//       budgétée, aucune lecture sans onglet ; « pas su » ne dit rien ; un réveil manquant est REPOSÉ et pas dit.
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE. `--src <ancien background.js>` : rouge sur le code d'avant.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');

const MUTATIONS = {
  'porte-forme': ['ext', '  if (fc) {\n    noterDiag(\'solide_forme_\' + f);', '  if (false) {\n    noterDiag(\'solide_forme_\' + f);'],
  'statut-compte': ['ext', '      if (!RE_CH_FORME.test(String(x.ch || ""))) continue;', '      if (false) continue;'],
  'autre-version': ['ext', '      if (String(x.ver || "") !== String(version || "")) continue;', '      if (false) continue;'],
  'dit-deux-fois': ['ext', '  if (m[sig]) return false;\n  const t = Date.now();', '  const t = Date.now();'],
  'champ-en-plus': ['ext', "        if (vus.includes('ok')) continue;                        // un élément au moins la porte bien", "        if (vus.includes('ok') && items.every((it) => Object.keys(it).length < 7)) continue;"],
  'ecriture-refusee': ['ext', '  else if (st >= 200 && st < 300 && st !== 204) {\n    if (json === VIGIE_PAS_JSON', '  else if (true) {\n    if (json === VIGIE_PAS_JSON'],
  'garde-sans-porte': ['ext', "  { const ps = await porteSolide(opts.sorte, null, uid); if (ps) return ps; }", ''],
  'coupee-ignoree': ['ext', '  if (co && GARDES_APP.coupeePour(co, f)) {', '  if (false) {'],
  'signature': ['ext', "  if (!(await chargeSigneeOk(c.charge, c.sig, c.cle))) return { raison: 'signature' };", ''],
  'perimee': ['ext', '    if (t && (j <= t || e > t + 10 * 6e4)) return null;', '    if (false) return null;'],
  'absente-garde': ['ext', '  const neuf = { essai: t, at: t, o: v.o || null };', '  const neuf = { essai: t, at: t, o: v.o || (g && g.o) || null };'],
  'cr-parti': ['ext', '    let parti = "passu";', '    let parti = "non";'],
  'cr-rp-perdu': ['ext', "...(rpFile(r, err) ? { rp: rpFile(r, err) } : {})", '...{}'],
  'sante-redit': ['ext', '    if (k && k !== dit2) return { dire: k, taire: false, memo: { at: t, dit: k } };', '    if (k) return { dire: k, taire: false, memo: { at: t, dit: k } };'],
  'sante-pas-su': ['ext', '  try { const l = await lienVrm(); c.vrm = l.relie === false ? true : l.relie === true ? false : null; } catch (_) { c.vrm = null; }', '  try { const l = await lienVrm(); c.vrm = l.relie !== true; } catch (_) { c.vrm = true; }'],
  'sante-ouverture': ['ext', "  if (source === 'alarme' && Date.now() - _santeDemarre < 60000) return { saute: 'demarrage' };", ''],
  'sante-jour': ['ext', '    return !at || at > t + 6e4 || t - at >= SANTE_JOUR_MS;', '    return true;'],
  'alarmes-pas-reposees': ['ext', "  for (const n of m1) { try { chrome.alarms.create(n, { periodInMinutes: PERIODES[n] }); } catch (_) {} }   // elle se répare seule", ''],
  'vinted-sans-budget': ['ext', "  const g = await gardeLecture(String(uid), acc, 'enligne');\n  if (g) return null;", '  const g = null;'],
  // La règle de l'APP (relue par l'écran « Maintenant ») : une action faite deviendrait un « raté ».
  'app-faite': ['src', "  if (!v.i || v.i === 'faite') return null;", '  if (!v.i) return null;'],
};
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0;
    try { execFileSync(process.execPath, [__filename, '--mutation', nom, ...(arg('--src') ? ['--src', arg('--src')] : [])], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    const rouge = code === 1;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'rouge, comme il faut' : code ? `code ${code} (ancre ?)` : 'RESTÉE VERTE'}`);
    if (rouge) rouges++;
  }
  console.log(`${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

// La clé publique `c1` remplacée par une clé de BANC (comme audit-config-distante) : la liste coupée se signe ici.
const banc = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
const autre = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
const PUB_BANC = banc.publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
const signer = (obj, cle = banc.privateKey) => { const charge = JSON.stringify(obj); return { cle: 'c1', charge, sig: crypto.sign('sha256', Buffer.from(charge, 'utf8'), { key: cle, dsaEncoding: 'ieee-p1363' }).toString('base64') }; };

const nomMut = arg('--mutation');
let SRC = arg('--src') ? path.resolve(arg('--src')) : cheminSource();
let REGLE_SRC = path.join(RACINE, 'src', 'extSolide.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-ext-solide-'));
process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });
{
  let s = fs.readFileSync(SRC, 'utf8');
  if (nomMut) {
    const m = MUTATIONS[nomMut];
    if (!m) { console.log(`mutation inconnue : ${nomMut}`); process.exit(2); }
    if (m[0] === 'ext') {
      if (s.split(m[1]).length !== 2) { console.log(`❌ mutation ${nomMut} : ancre introuvable ou en double`); process.exit(3); }
      s = s.replace(m[1], m[2]);
    } else {
      // La règle de l'app : une copie COMPLÈTE de src/ (ses imports relatifs), la règle mutée dedans.
      const d = path.join(tmp, 'src'); fs.cpSync(path.join(RACINE, 'src'), d, { recursive: true, filter: (x) => !/node_modules/.test(x) });
      fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
      const r = fs.readFileSync(path.join(d, 'extSolide.js'), 'utf8');
      if (r.split(m[1]).length !== 2) { console.log(`❌ mutation ${nomMut} : ancre introuvable dans src/extSolide.js`); process.exit(3); }
      fs.writeFileSync(path.join(d, 'extSolide.js'), r.replace(m[1], m[2]));
      REGLE_SRC = path.join(d, 'extSolide.js');
    }
  }
  s = s.replace(/const CONFIG_CLES_PUBLIQUES = Object\.freeze\(\{ c1: '[^']+' \}\);/, `const CONFIG_CLES_PUBLIQUES = Object.freeze({ c1: '${PUB_BANC}' });`);
  SRC = path.join(tmp, 'background.js'); fs.writeFileSync(SRC, s);
}
console.log(`source : ${arg('--src') || 'vinted-sync-extension/background.js'}${nomMut ? ` (mutation « ${nomMut} »)` : ''}`);

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const SECRETS = ['Basket Zorglub 42', '987654321', '73.50', 'pseudo_zorglub'];
const UID = '111';
const URL_CONFIG = 'https://vrm.center/api/compte?mode=config-extension';
const article = (i, autre = {}) => Object.assign({ id: 987654321 + i, title: 'Basket Zorglub 42', price: { amount: '73.50', currency_code: 'EUR' }, user: { login: 'pseudo_zorglub' }, is_hidden: false }, autre);
const WARD = `/api/v2/wardrobe/${UID}/items?page=1&per_page=20`;

function monter({ vinted = () => ({ status: 404, body: {} }), servir = null, onglets, store = {} } = {}) {
  const T0 = Date.now();
  const f = faireFond({ src: SRC, connecte: UID, vinted, ...(onglets ? { onglets } : {}),
    store: Object.assign({ vrmChoixComptes: { [UID]: { choix: 'oui', login: 'banc_sophie', at: T0 } } }, store) });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
  f.servies = 0;
  const avant = f.ctx.fetch;
  f.ctx.fetch = async (u, o) => {
    if (String(u) === URL_CONFIG && servir) {
      f.servies++;
      const r = servir();
      if (r && r.reseau) throw new TypeError('Failed to fetch');
      const texte = JSON.stringify(r.body === undefined ? {} : r.body);
      return { ok: r.status >= 200 && r.status < 300, status: r.status, headers: { get: () => 'application/json' }, json: async () => JSON.parse(texte), text: async () => texte };
    }
    return avant(u, o);
  };
  f.g = (expr) => { try { return vm.runInContext(expr, f.ctx); } catch (e) { return { __erreur: String(e && e.message) }; } };
  f.acc = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
  f.ctx.compteOngletCapte = async () => ({ p: 'vinted', id: UID });
  f.ctx.lienVrmRobot = async () => ({ relie: true });
  f.decaler = (ms) => { f.ctx.__decalage = (f.ctx.__decalage || 0) + ms; };
  return f;
}
const vigieFinie = (f) => vm.runInContext("typeof _vigieChaine === 'undefined' ? null : _vigieChaine", f.ctx);
async function lire(f, chemin) { const r = await f.ctx.vintedGet(f.acc, chemin); await vigieFinie(f); await attendre(10); return r; }
const journal = async (f) => { await attendre(30); const j = await f.ctx.lireJournalRobot(); return Array.isArray(j) ? j : []; };
const requetesVinted = (f) => (f.j && Array.isArray(f.j.vinted) ? f.j.vinted.length : (f.j && f.j.requetes ? f.j.requetes.length : 0));
const nVinted = (f) => { const j = f.j || {}; for (const k of ['vinted', 'requetesVinted', 'reqVinted']) if (Array.isArray(j[k])) return j[k].length; return null; };

(async () => {
  const f0 = monter();
  const manque = ['porteSolide', 'santeTick', 'rafraichirCoupees', 'robotEtat'].filter((n) => typeof f0.ctx[n] !== 'function');
  if (manque.length) { dit(false, `F0 les fonctions de la 5.774 existent dans l’extension (manquent : ${manque.join(', ')})`); console.log(`\n❌ ext-solide : ${ko} rouge(s)`); process.exit(1); }

  console.log('\nF1. un champ lu disparu (items[].price) ⇒ baisse et modification arrêtées, rien ne part');
  { let n = 0;
    const f = monter({ vinted: () => { n++; return { status: 200, body: { items: [article(1, { price: undefined, price_numeric: 73.5 }), article(2, { price: undefined, price_numeric: 73.5 })] } }; } });
    await lire(f, WARD);
    const n0 = n;
    const r = await f.ctx.gardeStricte(UID, f.acc, { reserve: 5, sorte: 'baisse_prix', secu: { sorte: 'baisse', mode: 'serie' } });
    dit(r && r.code === 'forme' && r.rienParti === true && r.fonction === 'baisse', 'la baisse de prix ne démarre pas (code « forme », rien n’est parti)', r);
    dit(r && /Vinted a changé sa réponse/.test(String(r.error || '')) && /rien n’est parti/.test(String(r.error || '')), 'la raison est dite en mots simples', r && r.error);
    const r2 = await f.ctx.gardeStricte(UID, f.acc, { reserve: 5, recu: {}, sorte: 'modif_annonce', secu: { sorte: 'republication', mode: 'serie' } });
    dit(r2 && r2.code === 'forme' && r2.fonction === 'modifier', 'la modification d’annonce non plus', r2);
    dit(n === n0, 'aucune requête de plus chez Vinted', { avant: n0, apres: n });
    const r3 = await f.ctx.porteSolide('message', null, UID);
    dit(r3 === null, 'les messages (une autre famille) passent cette porte', r3);
  }

  console.log('\nF2. un champ EN PLUS ⇒ rien n’est arrêté');
  { const f = monter({ vinted: () => ({ status: 200, body: { items: [article(1, { nouveau_champ: 1, autre_nouveau: 'x', encore: true, et_encore: 2 }), article(2)] } }) });
    await lire(f, WARD);
    const r = await f.ctx.porteSolide('baisse_prix', null, UID);
    dit(r === null, 'la baisse reste permise', r);
    dit(Object.keys((f.store.vrmVigie && f.store.vrmVigie.e) || {}).length === 0, 'aucun événement de forme');
  }

  console.log('\nF3. un 404 sur la boîte (×3) : un statut, pas une forme ⇒ messages pas arrêtés');
  { const f = monter({ vinted: () => ({ status: 404, body: { message: 'introuvable' } }) });
    for (let i = 0; i < 3; i++) await lire(f, '/api/v2/inbox?page=1');
    const ev = Object.values((f.store.vrmVigie && f.store.vrmVigie.e) || {});
    dit(ev.some((x) => x.ch === 'statut:404'), 'la vigie a bien noté le 404 (le signal reste)', ev.map((x) => x.ch));
    const r = await f.ctx.porteSolide('message', null, UID);
    dit(r === null, 'les messages ne sont pas arrêtés par un statut', r);
  }

  console.log('\nF4. un événement d’une autre version, ou revenu ⇒ rien n’est arrêté');
  { const f = monter({ store: { vrmVigie: { v: 1, e: { 'annonces|cle-disparue:items[].price': { p: 'annonces', c: '/api/v2/wardrobe/:id/items', ch: 'cle-disparue:items[].price', prem: Date.now(), dern: Date.now(), n: 2, seuil: 1, ver: '5.0.0', rev: null } } } } });
    dit((await f.ctx.porteSolide('baisse_prix', null, UID)) === null, 'version 5.0.0 ⇒ la 5.774 n’est pas arrêtée');
    const g = monter({ store: { vrmVigie: { v: 1, e: { 'annonces|cle-disparue:items[].price': { p: 'annonces', c: '/api/v2/wardrobe/:id/items', ch: 'cle-disparue:items[].price', prem: Date.now() - 9e5, dern: Date.now() - 6e5, n: 2, seuil: 1, ver: f.g('CODE_VERSION'), rev: Date.now() } } } } });
    dit((await g.ctx.porteSolide('baisse_prix', null, UID)) === null, 'revenu (forme revue entière) ⇒ repart');
  }

  console.log('\nF5–F6. dit UNE fois ; le signal anonyme porte la famille et la fonction arrêtée');
  { const f = monter({ vinted: () => ({ status: 200, body: { items: [article(1, { price: 73.5 }), article(2, { price: 73.5 })] } }) });
    await lire(f, WARD);
    await f.ctx.porteSolide('baisse_prix', null, UID);
    await f.ctx.porteSolide('baisse_prix', null, UID);
    await f.ctx.porteSolide('baisse_prix', null, UID);
    const j = (await journal(f)).filter((e) => e.k === 'coupee');
    dit(j.length === 1 && j[0].v.f === 'baisse' && j[0].v.r === 'forme' && j[0].x === 1, 'UN seul fait « coupee » (baisse, forme) pour trois refus', j);
    await f.ctx.publierAppareil(true); await attendre(20);
    const k = Object.keys(f.lignes).find((x) => /^ext_appareil_/.test(x));
    const vc = (k && f.lignes[k] && f.lignes[k].vc) || [];
    const e = vc.find((x) => x.p === 'annonces');
    dit(e && e.f === 'dressing' && Array.isArray(e.coupe) && e.coupe.includes('baisse') && /^type-change:items\[\]\.price:prix>number$/.test(e.ch), 'la fiche porte l’événement : famille « dressing », fonction arrêtée « baisse »', e);
    const fu = SECRETS.filter((x) => JSON.stringify(vc).includes(x));
    dit(fu.length === 0, `aucune valeur inventée ne sort (fuite : ${fu.join(', ') || 'aucune'})`);
  }

  console.log('\nF7. une écriture : le brouillon accepté sans identifiant ⇒ publier arrêté ; un refus ⇒ rien');
  { const f = monter();
    const req = { m: 'POST', h: 'www', c: '/api/v2/item_upload/drafts' };
    await f.ctx.vigieRequete('api', req, { status: 422, ok: false, json: { code: 99, message: 'refus', errors: [] } }); await vigieFinie(f);
    dit((await f.ctx.porteSolide(null, 'publication', UID)) === null, 'un brouillon REFUSÉ (422) n’arrête rien');
    await f.ctx.vigieRequete('api', req, { status: 200, ok: true, json: { draft: { title_x: 'a', status_x: 1, photos_x: [], autre: 2 } } }); await vigieFinie(f);
    const r = await f.ctx.porteSolide(null, 'publication', UID);
    dit(r && r.code === 'forme' && r.fonction === 'publier', 'un brouillon accepté SANS identifiant ⇒ publier arrêté', r);
    const r2 = await f.ctx.porteSolide('republier', null, UID);
    dit(r2 && r2.code === 'forme' && r2.fonction === 'republier', 'republier aussi (même famille « création »)', r2);
  }

  console.log('\nF8. `garde` (gestes automatiques) : une transaction sans status ⇒ les offres ne démarrent pas');
  { const tx = { id: 5544, item_id: 1, buyer_id: 2, status_title: 'x', offer: null };
    const f = monter({ vinted: () => ({ status: 200, body: { transaction: tx } }) });
    await lire(f, '/api/v2/transactions/5544');
    const r = await f.ctx.garde(UID, f.acc, { sorte: 'offre', rythme: true });
    dit(r && r.code === 'forme' && r.fonction === 'offres' && r.rienParti === true, 'le moteur des offres s’arrête (code « forme »)', r);
  }

  console.log('\nK1–K5. fonctions coupées par VRM (liste signée)');
  { const maintenant = Date.now();
    const liste = (o = {}) => signer(Object.assign({ format: 1, nom: 'vrm-ext-coupees', emise: maintenant - 6e4, jusqua: maintenant + 3600e3, f: ['republier'] }, o));
    let rep = { status: 200, body: { format: 1, cle: 'c1', charge: '{}', sig: 'x', coupees: liste() } };
    const f = monter({ servir: () => rep });
    await f.ctx.rafraichirCoupees(true);
    const r = await f.ctx.gardeStricte(UID, f.acc, { reserve: 5, actions: 3, recu: {}, sorte: 'republier', cle: 'repub:1' });
    dit(r && r.code === 'coupee' && r.rienParti === true && r.fonction === 'republier', 'K1 republier coupé ⇒ ne démarre pas, rien n’est parti', r);
    dit(/coupé par VRM/.test(String(r && r.error)), 'K1 dit en mots simples', r && r.error);
    const r2 = await f.ctx.porteSolide('baisse_prix', null, UID);
    dit(r2 === null, 'K1 une fonction non coupée passe', r2);
    rep = { status: 500, body: {} };
    await f.ctx.rafraichirCoupees(true);
    dit((await f.ctx.porteSolide('republier', null, UID)) !== null, 'K5 vrm.center en panne ⇒ rien ne change (toujours coupé jusqu’à son échéance)');
    rep = { status: 200, body: { format: 1, cle: 'c1', charge: '{}', sig: 'x' } };
    await f.ctx.rafraichirCoupees(true);
    dit((await f.ctx.porteSolide('republier', null, UID)) === null, 'K4 une réponse lue SANS liste ⇒ plus rien de coupé');
    const g = monter({ servir: () => ({ status: 200, body: { coupees: signer({ format: 1, nom: 'vrm-ext-coupees', emise: maintenant - 6e4, jusqua: maintenant + 3600e3, f: ['tout'] }, autre.privateKey) } }) });
    await g.ctx.rafraichirCoupees(true);
    dit((await g.ctx.porteSolide('republier', null, UID)) === null, 'K2 mal signée ⇒ rien de coupé');
    const h = monter({ servir: () => ({ status: 200, body: { coupees: liste({ emise: maintenant - 7200e3, jusqua: maintenant - 3600e3 }) } }) });
    await h.ctx.rafraichirCoupees(true);
    dit((await h.ctx.porteSolide('republier', null, UID)) === null, 'K3 périmée ⇒ rien de coupé');
    const i = monter({ servir: () => ({ status: 200, body: { coupees: liste({ jusqua: maintenant + 30 * 864e5 }) } }) });
    await i.ctx.rafraichirCoupees(true);
    dit((await i.ctx.porteSolide('republier', null, UID)) === null, 'K3 plus de 72 h d’échéance ⇒ refusée, rien de coupé');
  }

  console.log('\nC1–C5. « Que s’est-il passé ? »');
  { const f = monter();
    const e = (id, o = {}) => Object.assign({ id, sorte: 'baisse', site: 'vinted', uid: UID, num: '12', titre: '' }, o);
    await f.ctx.finirEntreeFile('a1', e('a1'), { ok: false, code: 'forme', rienParti: true, error: 'x' });
    await f.ctx.finirEntreeFile('a2', e('a2', { sorte: 'republier', num: '7' }), { ok: false, accepte: true, etape: 'incertain', incertain: true });
    await f.ctx.finirEntreeFile('a3', e('a3', { sorte: 'republier', num: '8' }), { ok: false, parti: true, code: 'refus-vinted' });
    await f.ctx.finirEntreeFile('a4', e('a4', { num: '9' }), { ok: true });
    await attendre(40);
    const et = await f.ctx.robotEtat('https://www.vinted.fr/member/111', 7, 'fr');
    const cr = Array.isArray(et && et.comptesRendus) ? et.comptesRendus : [];
    const de = (n) => cr.find((x) => / N° ?/.test(x.quoi) && x.quoi.includes('N° ' + n));
    const c12 = de(12), c7 = de(7), c8 = de(8);
    dit(c12 && c12.parti === 'non' && c12.partiTexte === 'Rien n’est parti (vérifié)' && c12.geste === 'maj' && c12.gesteTexte === 'Mets l’extension à jour', 'C1 un refus de porte ⇒ « Rien n’est parti (vérifié) » + « Mets l’extension à jour »', c12);
    dit(c7 && c7.parti === 'passu' && c7.geste === 'site' && /pas su/.test(c7.partiTexte), 'C2 incertaine ⇒ « pas su » + « Regarde sur le site »', c7);
    dit(c8 && c8.parti === 'oui' && /Quelque chose est parti/.test(c8.partiTexte), 'C3 un brouillon créé ⇒ « Quelque chose est parti »', c8);
    dit(!de(9) && cr.length === 3, 'C4 une action faite ⇒ aucun compte rendu', cr.map((x) => x.quoi));
    dit(et && et.ui && et.ui.cr === 'Que s’est-il passé ?', 'le titre « Que s’est-il passé ? » vient des textes du robot', et && et.ui);
    // C5 : la présence relue par la règle de l'APP.
    const pres = await f.ctx.robotPourPresence([{ site: 'vinted', id: UID, nom: 'banc' }]);
    const RJ = await import(pathToFileURL(path.join(path.dirname(REGLE_SRC), 'robotJournal.js')).href);
    const ES = await import(pathToFileURL(REGLE_SRC).href);
    const lu = RJ.rjPresenceLue(JSON.parse(JSON.stringify(pres)), Date.now());
    const app = lu ? ES.crListe(lu.j, '', '') : [];
    dit(app.length === 3 && app.map((x) => x.parti).sort().join(',') === 'non,oui,passu', 'C5 l’app relit la présence : les MÊMES trois comptes rendus', app.map((x) => [x.n, x.parti, x.geste]));
  }

  console.log('\nH1–H7. le bilan de santé quotidien');
  const santeFond = (o = {}) => {
    const f = monter(Object.assign({ onglets: [] }, o));
    f.ctx.lienVrm = async () => ({ relie: true });
    f.ctx.etatMiseAJour = async () => ({ installee: f.g('CODE_VERSION'), nouvelle: false, depassees: [], origine: 'zip' });
    f.ctx.chrome.alarms.getAll = (cb) => { const l = Object.keys(f.g('PERIODES')).map((name) => ({ name })); if (cb) cb(l); return Promise.resolve(l); };
    return f;
  };
  const faitsSante = async (f) => (await journal(f)).filter((e) => e.k === 'sante' || e.k === 'sante_ok');
  { const f = santeFond();
    const r = await f.ctx.santeTick('forcer');
    dit(r && r.code === '' && (await faitsSante(f)).length === 0, 'H1 tout va bien ⇒ rien n’est dit', r);
    f.ctx.lienVrm = async () => ({ relie: false, raison: 'serveur' });
    await f.ctx.santeTick('forcer'); await f.ctx.santeTick('forcer');
    let s = await faitsSante(f);
    dit(s.length === 1 && s[0].k === 'sante' && s[0].v.g === 'vrm', 'H2 « pas relié » ⇒ UNE ligne, pas redite au bilan suivant', s);
    const et = await f.ctx.robotEtat('https://www.vinted.fr/', 7, 'fr');
    dit(et && et.sante && /pas reliée à VRM/.test(et.sante.texte) && /Se connecter avec VRM/.test(et.sante.texte), 'H2 la ligne dit le geste', et && et.sante);
    f.ctx.lienVrm = async () => ({ relie: true });
    await f.ctx.santeTick('forcer');
    s = await faitsSante(f);
    dit(s.length === 2 && s[0].k === 'sante_ok', 'H3 réparé ⇒ « sante_ok » noté', s.map((x) => x.k));
    const et2 = await f.ctx.robotEtat('https://www.vinted.fr/', 7, 'fr');
    dit(et2 && et2.sante === null, 'H3 la ligne disparaît de la fiche', et2 && et2.sante);
    const parle = f.g("GARDES_APP.rjParle({ k: 'sante_ok' })");
    dit(parle === false, 'H3 le retour au calme est muet', parle);
    f.ctx.etatMiseAJour = async () => ({ installee: '5.0.0', nouvelle: true, depassees: [], origine: 'zip' });
    await f.ctx.santeTick('forcer');
    s = await faitsSante(f);
    dit(s[0] && s[0].k === 'sante' && s[0].v.g === 'version', 'H3 un nouveau problème est dit', s[0]);
  }
  { const f = santeFond();
    f.ctx.lienVrm = async () => ({ relie: false });
    const r0 = await f.ctx.santeTick('alarme');
    dit(r0 && r0.saute === 'demarrage' && (await faitsSante(f)).length === 0 && f.servies === 0, 'H4 le réveil horaire dans la 1re minute du fond : rien (le passage « démarrage » fera le tour)', r0);
    f.decaler(61000);
    const r1 = await f.ctx.santeTick('alarme');
    const r2 = await f.ctx.santeTick('alarme');
    dit(r1 && r1.dit === 'vrm' && r2 && r2.saute === 'pas-encore', 'H4 une fois par jour (le 2e réveil ne refait rien)', [r1, r2]);
    f.decaler(25 * 3600e3);
    const r3 = await f.ctx.santeTick('alarme');
    dit(r3 && r3.code === 'vrm' && r3.dit === '', 'H4 25 h plus tard (ordinateur endormi) ⇒ rattrapé, et la même ligne n’est pas redite', r3);
  }
  { let lus = 0;
    const f = santeFond({ onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], vinted: (req) => { if (/users\/current/.test(String(req && (req.chemin || req.url || '')))) lus++; return { status: 401, body: { code: 'invalid_authentication_token' } }; } });
    const r = await f.ctx.santeTick('forcer');
    dit(r && r.code === 'vinted' && lus === 1, 'H5 onglet ouvert, Vinted répond 401 ⇒ « session expirée », par UNE lecture', { r, lus });
    const L = f.store.vrmLectures || f.store.vrmLecturesHeure || null;
    dit(L && JSON.stringify(L).includes(UID), 'H5 la lecture a pris sa place dans le budget de lecture du compte', Object.keys(f.store).filter((k) => /lect/i.test(k)));
    let lus2 = 0;
    const g = santeFond({ vinted: () => { lus2++; return { status: 200, body: { user: { id: 111 } } }; } });
    await g.ctx.santeTick('forcer');
    dit(lus2 === 0, 'H5 sans onglet Vinted : aucune lecture', lus2);
  }
  { const f = santeFond();
    f.ctx.lienVrm = async () => ({ relie: null, raison: 'renouvellement' });
    f.ctx.etatMiseAJour = async () => null;
    const r = await f.ctx.santeTick('forcer');
    dit(r && r.code === '' && (await faitsSante(f)).length === 0, 'H6 « pas su » ne dit rien (ni problème, ni « tout va bien »)', r);
  }
  { const f = santeFond();
    const voulues = Object.keys(f.g('PERIODES'));
    const posees = new Set(voulues.filter((n) => n !== 'vrm-sante' && n !== 'vrm-offres'));
    f.ctx.chrome.alarms.getAll = (cb) => { const l = [...posees].map((name) => ({ name })); if (cb) cb(l); return Promise.resolve(l); };
    f.ctx.chrome.alarms.create = (n) => { posees.add(n); };
    const r = await f.ctx.santeTick('forcer');
    dit(posees.has('vrm-sante') && posees.has('vrm-offres'), 'H7 les réveils manquants sont REPOSÉS (elle se répare seule)', [...posees]);
    dit(r && r.code === '' && (await faitsSante(f)).length === 0, 'H7 réparé ⇒ rien n’est dit', r);
  }

  console.log(`\n${ko ? '❌' : '✅'} ext-solide : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ erreur : ' + (e && e.stack || e)); process.exit(1); });
