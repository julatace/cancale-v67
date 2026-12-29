// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DE L'EXTENSION DU 17 DÉC. — LES SIX CONSTATS S2, SUR LE VRAI CODE
//  (docs/audits/2026-12-17-extension.md, branche claude/audit-extension-17dec)
//
//  Chaque contrôle EXÉCUTE le vrai fichier de l'extension :
//   A. inject.js (vrai, dans un vm, vrais ports `MessageChannel` de Node) : une page qui remplace
//      `MessagePort.prototype.postMessage` ou le getter `MessageEvent.prototype.data` APRÈS le chargement
//      ne vole pas le port privé (constat 1) ;
//   B. content.js (vrai) : le canal ne relaie que les sortes qu'inject.js sait envoyer (constat 1, validation) ;
//   C. lbc-inject.js + lbc-relay.js (vrais) : les données passent par le canal privé ; une fausse vente ou une
//      fausse identité postée sur `window` n'est pas relayée ; le port ne se vole pas (constat 2) ;
//   D. vc-inject.js + vc.js (vrais) : les ordres ne passent plus sur `window`, un faux « envoyé » posté sur
//      `window` ne résout rien, un vrai résultat par le port, si ; sans canal, l'ordre répond `canal` (constat 3) ;
//   E. background.js (`_fond-vm.cjs`) `storeLabel` : identité de la vente ou rien, lecture ratée ⇒ rien d'écrit (4) ;
//   F. `capterTelechargement` : hôte ancré, relecture Vinted par `requeteVinted` (pause respectée) (5) ;
//   G. `requeteVinted` : une requête en retard garde la place de la file, son 429 pose la pause (6).
//
//  Preuve sur le code d'avant : `--src-dir <dossier>` (un `git archive origin/main` dépaqueté) ;
//  par mutation : `--mutation=<nom>` (voir MUTATIONS en bas ; `--mutations` les joue toutes et exige chacune rouge).
//  Aucune donnée réelle : tout est inventé (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), vm = require('vm'), path = require('path'), os = require('os');
const { MessageChannel, MessagePort } = require('worker_threads');
const { faireFond } = require('./_fond-vm.cjs');

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const DOSSIER = path.resolve(arg('--src-dir') || path.join(__dirname, '..', 'vinted-sync-extension'));
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const lire = (f) => fs.readFileSync(path.join(DOSSIER, f), 'utf8');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ko = 0, n = 0;
const dit = (ok, nom, det) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${nom}${det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det)) : ''}`); };

// ── Mutations : chacune réaffaiblit UNE règle ; le contrôle nommé doit rougir. ──
const MUTATIONS = {
  'methode-relue': { f: 'inject.js', de: 'const envoyerCanal = (m) => { RA(PM, canal, [m]); };', vers: 'const envoyerCanal = (m) => { canal.postMessage(m); };', attendu: 'A1' },
  'data-relue': { f: 'inject.js', de: "const lireEvenement = (e) => (LIRE_DATA ? RA(LIRE_DATA, e, []) : (e && e.data));", vers: 'const lireEvenement = (e) => (e && e.data);', attendu: 'A2' },
  'sortes-ouvertes': { f: 'content.js', de: "if (!d || d.__tag !== TAG || typeof d.kind !== 'string' || !SORTES_PAGE.has(d.kind)) return;", vers: 'if (!d || d.__tag !== TAG) return;', attendu: 'B1' },
  'lbc-fenetre': { f: 'lbc-relay.js', de: '  function traiterDonnee(d) {', vers: "  window.addEventListener('message',e=>{if(e.source===window)traiterDonnee(e.data);});\n  function traiterDonnee(d) {", attendu: 'C1' },
  'lbc-methode-relue': { f: 'lbc-inject.js', de: 'try { RA(PM, canalOrdres, [m]); return true; }', vers: 'try { canalOrdres.postMessage(m); return true; }', attendu: 'C3' },
  'vc-fenetre': { f: 'vc.js', de: "    ecouterVc((event) => {\n      try {\n        if (event.source !== window) return;\n        const d = event.data;\n        if (!d || d.__tag !== 'CANCALE_VC' || d.kind !== 'vcfavresultat'", vers: "    window.addEventListener('message', (event) => {\n      try {\n        if (event.source !== window) return;\n        const d = event.data;\n        if (!d || d.__tag !== 'CANCALE_VC' || d.kind !== 'vcfavresultat'", attendu: 'D2' },
  'vc-methode-relue': { f: 'vc-inject.js', de: 'try { RA(PM, canalVc, [Object.assign({ __tag: TAG }, payload)]); }', vers: 'try { canalVc.postMessage(Object.assign({ __tag: TAG }, payload)); }', attendu: 'D4' },
  'seul-candidat': { f: 'background.js', de: "      if (ventes.some((o) => o && o.transaction_id != null && String(o.transaction_id) === txUrl)) tx = txUrl;\n    }\n  }\n", vers: "      if (ventes.some((o) => o && o.transaction_id != null && String(o.transaction_id) === txUrl)) tx = txUrl;\n    }\n    if (!tx) { const rows = await sbGet(`app_data?id=eq.harvest_${uid}_orders_sold&select=ventes:data->payload->my_orders`); const v = (rows && rows[0] && rows[0].ventes) || []; const c = v.filter((o) => o && A_EXPEDIER(o)); if (c.length === 1) tx = String(c[0].transaction_id); }\n  }\n", attendu: 'E1' },
  'expedition-ambigue': { f: 'background.js', de: '      if (ids.length === 1) txUrl = ids[0];', vers: '      if (ids.length >= 1) txUrl = ids[0];', attendu: 'E6' },
  'lecture-ratee-ecrit': { f: 'background.js', de: "      if (rows === null) { await noterDiag('label_ventes_pas_su');", vers: "      if (false) { await noterDiag('label_ventes_pas_su');", attendu: 'E3' },
  'hote-non-ancre': { f: 'background.js', de: "  if (HOTE_VINTED_BORD.test(h)) return 'vinted';", vers: "  if (/vinted\\.(fr|com|it|de|net)/i.test(String(url)) || /vinted\\.(fr|com|it|de)/i.test(String(ref))) return 'vinted';", attendu: 'F1' },
  'relecture-hors-file': { f: 'background.js', de: "      const lu = origineBord === 'vinted'\n        ? await requeteVinted(", vers: "      const lu = false\n        ? await requeteVinted(", attendu: 'F3' },
  'place-rendue': { f: 'background.js', de: '  _fileRequetes = suite.then(() => tardive, () => tardive).then(() => {}, () => {});', vers: '  _fileRequetes = suite.then(() => {}, () => {});', attendu: 'G1' },
  'tardive-sans-frein': { f: 'background.js', de: "      const fin = enVol.then((rt) => (rt && !rt.delai ? freinsReponseVinted(rt, quoi, qui, req) : null)).catch(() => null);", vers: '      const fin = enVol.catch(() => null);', attendu: 'G2' },
};

// Une copie du dossier avec la mutation posée (jamais le vrai dossier).
function dossierMute(nom) {
  const m = MUTATIONS[nom]; if (!m) throw new Error('mutation inconnue : ' + nom);
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mut-17dec-'));
  for (const f of fs.readdirSync(DOSSIER)) if (/\.js$/.test(f)) fs.copyFileSync(path.join(DOSSIER, f), path.join(d, f));
  const s = fs.readFileSync(path.join(d, m.f), 'utf8');
  if (!s.includes(m.de)) throw new Error(`mutation ${nom} : texte introuvable dans ${m.f}`);
  fs.writeFileSync(path.join(d, m.f), s.replace(m.de, m.vers));
  return d;
}

if (process.argv.includes('--mutations')) {
  const { execFileSync } = require('child_process');
  let rates = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    const d = dossierMute(nom);
    let sortie = '';
    try { sortie = execFileSync(process.execPath, [__filename, '--src-dir', d], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { sortie = String(e.stdout || ''); }
    const rouge = new RegExp(`^❌ ${MUTATIONS[nom].attendu} `, 'm').test(sortie);
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${MUTATIONS[nom].attendu} rouge`);
    if (!rouge) rates++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(rates ? `\n${rates} mutation(s) NON vue(s)` : `\n${Object.keys(MUTATIONS).length}/${Object.keys(MUTATIONS).length} mutations vues`);
  process.exit(rates ? 1 : 0);
}
if (MUT) {   // une seule mutation, jouée dans une copie
  const d = dossierMute(MUT);
  const { execFileSync } = require('child_process');
  try { process.stdout.write(execFileSync(process.execPath, [__filename, '--src-dir', d], { encoding: 'utf8' })); process.exit(0); } catch (e) { process.stdout.write(String(e.stdout || '')); process.exit(1); } finally { fs.rmSync(d, { recursive: true, force: true }); }
}

// ── La « page » : remplace les prototypes partagés, note ce qu'elle reçoit, et sait tout remettre. ──
const PM0 = MessagePort.prototype.postMessage;
const DATA0 = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data');
function pagePirate() {
  const vole = new Set();
  MessagePort.prototype.postMessage = function (m, t) { vole.add(this); return Reflect.apply(PM0, this, t === undefined ? [m] : [m, t]); };
  Object.defineProperty(MessageEvent.prototype, 'data', { configurable: true, enumerable: DATA0.enumerable, get() { try { if (this.target) vole.add(this.target); if (this.currentTarget) vole.add(this.currentTarget); } catch (_) {} return Reflect.apply(DATA0.get, this, []); } });
  return { vole, remettre() { MessagePort.prototype.postMessage = PM0; Object.defineProperty(MessageEvent.prototype, 'data', DATA0); } };
}
// Envoyer / lire « côté extension » (monde isolé : ses prototypes ne sont pas ceux de la page).
const envoiSur = (port, m) => Reflect.apply(PM0, port, [m]);
const lireSur = (e) => Reflect.apply(DATA0.get, e, []);
const portsFermer = (...ps) => { for (const p of ps) { try { p && p.close(); } catch (_) {} } };

// Un monde MAIN (vm) avec les vrais ports de Node.
function mondeMain({ host, origin, extra = {} }) {
  const surWindow = [];
  const w = {
    console: { log() {}, warn() {}, error() {} }, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 5)), clearTimeout, setInterval: () => 0, clearInterval,
    URL, URLSearchParams, Headers: class {}, MessageChannel, MessagePort, MessageEvent, TextEncoder, TextDecoder,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'), atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    location: { host, hostname: host, origin, href: origin + '/', pathname: '/', search: '' },
    document: { hidden: false, visibilityState: 'visible', readyState: 'loading', addEventListener() {}, currentScript: {}, documentElement: { appendChild() {} }, head: null, cookie: '', querySelector: () => null, querySelectorAll: () => [] },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: { userAgent: 'banc' }, addEventListener() {}, removeEventListener() {},
    postMessage(data, o, ports) { surWindow.push({ data, origine: o, ports: ports || [] }); },
    fetch: async () => ({ ok: true, status: 200, headers: { get: () => 'application/json' }, text: async () => '{}', json: async () => ({ ok: 1 }), clone() { return this; } }),
    XMLHttpRequest: function () {}, MutationObserver: function () { return { observe() {}, disconnect() {} }; },
    ...extra,
  };
  w.XMLHttpRequest.prototype = { open() {}, send() {}, setRequestHeader() {} };
  w.window = w; w.self = w; w.top = w; w.globalThis = w;
  vm.createContext(w);
  return { w, surWindow };
}

(async () => {
  // ═══ A : inject.js — le port privé ne se vole pas (constat 1) ═══
  {
    const { w, surWindow } = mondeMain({ host: 'www.vinted.fr', origin: 'https://www.vinted.fr' });
    vm.runInContext(lire('inject.js'), w, { filename: 'inject.js' });
    const remise = surWindow.find((x) => x.data && x.data.__tag === 'CANCALE_VINTED_CANAL' && x.ports.length === 1);
    dit(!!remise, 'A0 inject.js remet UN port privé au chargement (document_start)');
    const cote = remise ? remise.ports[0] : null;
    const recus = [];
    if (cote) cote.on('message', (d) => recus.push(d));   // côté extension : lu sans passer par le prototype de la page
    await attendre(30);
    const pirate = pagePirate();
    try {
      // l'extension demande UNE lecture relayée (Orion) : inject.js la lit (getter `data`) et répond (méthode `postMessage`).
      if (cote) envoiSur(cote, { __tag: 'CANCALE_VINTED_REQ', id: 'r1', p: '/api/v2/users/1', h: {} });
      await attendre(80);
    } finally { pirate.remettre(); }
    const rep = recus.find((d) => d && d.__tag === 'CANCALE_VINTED_REP' && d.id === 'r1');
    const voleViaMethode = [...pirate.vole].filter((p) => p !== cote);
    dit(!!rep && voleViaMethode.length === 0, 'A1 une page qui remplace `MessagePort.prototype.postMessage` après le chargement ne reçoit PAS le port privé (la réponse part quand même)', { reponse: !!rep, portsVoles: voleViaMethode.length });
    // A2 : le getter `data` seul (la méthode intacte)
    const { w: w2, surWindow: s2 } = mondeMain({ host: 'www.vinted.fr', origin: 'https://www.vinted.fr' });
    vm.runInContext(lire('inject.js'), w2, { filename: 'inject.js' });
    const cote2 = (s2.find((x) => x.data && x.data.__tag === 'CANCALE_VINTED_CANAL') || { ports: [] }).ports[0];
    const vole2 = new Set();
    Object.defineProperty(MessageEvent.prototype, 'data', { configurable: true, enumerable: DATA0.enumerable, get() { try { if (this.target) vole2.add(this.target); if (this.currentTarget) vole2.add(this.currentTarget); } catch (_) {} return Reflect.apply(DATA0.get, this, []); } });
    try { if (cote2) envoiSur(cote2, { __tag: 'CANCALE_VINTED_OBS', fin: 0 }); await attendre(60); } finally { Object.defineProperty(MessageEvent.prototype, 'data', DATA0); }
    dit(cote2 && [...vole2].filter((p) => p !== cote2).length === 0, 'A2 une page qui remplace le getter `MessageEvent.prototype.data` ne reçoit pas l’événement du port privé (donc pas `e.target`)', { portsVoles: [...vole2].filter((p) => p !== cote2).length });
    portsFermer(cote, cote2);
  }

  // ═══ B : content.js — le canal ne porte que les sortes connues (constat 1, validation) ═══
  {
    const envois = [], ecoutes = {};
    const cw = {
      console: { log() {}, warn() {}, error() {} }, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 2)), clearTimeout, setInterval: () => 0, clearInterval, URL,
      location: { host: 'www.vinted.fr', hostname: 'www.vinted.fr', origin: 'https://www.vinted.fr', href: 'https://www.vinted.fr/' },
      document: { hidden: false, cookie: '', addEventListener() {}, createElement: () => ({ remove() {} }), head: { appendChild() {} }, documentElement: { appendChild() {} } },
      addEventListener(t, fn) { (ecoutes[t] = ecoutes[t] || []).push(fn); }, postMessage() {},
      chrome: { runtime: { id: 'x', getURL: (p) => p, lastError: null, sendMessage(m, cb) { envois.push(m); if (typeof cb === 'function') cb(); }, onMessage: { addListener() {} } },
        storage: { local: { get(k, cb) { if (cb) cb({}); return Promise.resolve({}); }, set() { return Promise.resolve(); } }, onChanged: { addListener() {} } } },
    };
    cw.window = cw; vm.createContext(cw);
    vm.runInContext(lire('content.js'), cw, { filename: 'content.js' });
    const win = vm.runInContext('window', cw);
    const mc = new MessageChannel();
    for (const fn of (ecoutes.message || [])) fn({ source: win, origin: 'https://www.vinted.fr', data: { __tag: 'CANCALE_VINTED_CANAL' }, ports: [mc.port2] });
    envoiSur(mc.port1, { __tag: 'CANCALE_VINTED', kind: 'pauseForcee', jusqua: 9e15 });
    envoiSur(mc.port1, { __tag: 'CANCALE_VINTED', kind: 'csrf', csrf: 'tok' });
    await attendre(40);
    const relayes = envois.filter((m) => m && m.from === 'cancale-content').map((m) => m.kind);
    dit(relayes.includes('csrf') && !relayes.includes('pauseForcee'), 'B1 content.js ne relaie que les sortes qu’inject.js sait envoyer (une sorte inconnue sur le canal n’est pas relayée)', relayes);
    // Chaque sorte envoyée par inject.js est connue du relais (sinon elle mourrait en silence).
    const inj = lire('inject.js');
    const sortes = new Set();
    for (const m of inj.matchAll(/kind\s*:\s*'([A-Za-z_]+)'/g)) sortes.add(m[1]);
    for (const m of inj.matchAll(/\?\s*'([a-z]+)'\s*:\s*'([a-z]+)'/g)) { if (/receipt|label/.test(m[1] + m[2])) { sortes.add(m[1]); sortes.add(m[2]); } }
    const absentes = [];
    for (const k of sortes) {
      envois.length = 0;
      envoiSur(mc.port1, { __tag: 'CANCALE_VINTED', kind: k });
      await attendre(4);
      if (k !== 'injectReady' && !envois.some((m) => m && m.from === 'cancale-content' && m.kind === k)) absentes.push(k);
    }
    dit(sortes.size >= 15 && absentes.length === 0, 'B2 chaque sorte qu’inject.js envoie (lue dans son code) passe le relais', { sortes: sortes.size, absentes });
    portsFermer(mc.port1, mc.port2);
  }

  // ═══ C : Leboncoin — données par le canal privé (constat 2) ═══
  {
    const lancerRelais = () => {
      const envois = [], ecoutes = {}, surWindow = [];
      const rw = {
        console: { log() {}, warn() {}, error() {} }, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 2)), clearTimeout, setInterval: () => 0, clearInterval, URL, TextEncoder,
        location: { host: 'www.leboncoin.fr', hostname: 'www.leboncoin.fr', origin: 'https://www.leboncoin.fr', href: 'https://www.leboncoin.fr/', pathname: '/' },
        document: { hidden: false, visibilityState: 'visible', readyState: 'complete', body: null, addEventListener() {} },
        sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, crypto: require('crypto').webcrypto,
        addEventListener(t, fn) { (ecoutes[t] = ecoutes[t] || []).push(fn); }, postMessage(d) { surWindow.push(d); },
        chrome: { runtime: { id: 'x', lastError: null, sendMessage(m, cb) { envois.push(m); if (typeof cb === 'function') cb({ ok: true }); }, onMessage: { addListener() {} } } },
      };
      rw.window = rw; rw.self = rw; rw.top = rw; vm.createContext(rw);
      vm.runInContext(lire('lbc-relay.js'), rw, { filename: 'lbc-relay.js' });
      const win = vm.runInContext('window', rw);
      const emettre = (data, ports) => { for (const fn of (ecoutes.message || [])) fn({ source: win, origin: 'https://www.leboncoin.fr', data, ports: ports || [] }); };
      return { envois, emettre, surWindow };
    };
    // C1 : une page qui imite le capteur sur `window` (fausse identité de compte, fausse vente) n'est pas relayée.
    const r1 = lancerRelais();
    r1.emettre({ __tag: 'CANCALE_LBC', __vrmSequence: 999999, kind: 'lbcsessionprivee', url: 'https://api.leboncoin.fr/api/account/v1/members/me/account', preuve: { account: { account_id: '123' }, member: { account_id: '123', nickname: { value: 'x' } } } });
    r1.emettre({ __tag: 'CANCALE_LBC', __vrmSequence: 1000000, kind: 'lbcvente', url: 'https://api.leboncoin.fr/x', body: '{}' });
    await attendre(40);
    const faux = r1.envois.filter((m) => m && /lbcSessionPrivee|lbcVente/.test(String(m.action)));
    dit(faux.length === 0, 'C1 Leboncoin : une fausse identité de compte ou une fausse vente postée sur `window` n’est PAS relayée au fond', faux.map((m) => m.action));
    // C2 : le vrai capteur → canal privé → relais → fond.
    const r2 = lancerRelais();
    const { w: lw, surWindow: ls } = mondeMain({ host: 'www.leboncoin.fr', origin: 'https://www.leboncoin.fr' });
    vm.runInContext(lire('lbc-inject.js'), lw, { filename: 'lbc-inject.js' });
    const remise = ls.find((x) => x.data && x.data.__tag === 'CANCALE_LBC_CANAL' && x.ports.length === 1);
    if (remise) r2.emettre({ __tag: 'CANCALE_LBC_CANAL' }, [remise.ports[0]]);
    await attendre(40);
    const donneesSurWindow = ls.filter((x) => x.data && (x.data.__tag === 'CANCALE_LBC' || x.data.__tag === 'CANCALE_LBC_CAPTEUR'));
    const vuCapteur = r2.envois.some((m) => m && m.action === 'lbcTransport' && m.capteur === true);
    dit(!!remise && vuCapteur && donneesSurWindow.length === 0, 'C2 le capteur Leboncoin parle au relais par le canal privé (rien sur `window` sauf le port)', { port: !!remise, capteurVu: vuCapteur, surWindow: donneesSurWindow.map((x) => x.data.kind || x.data.__tag) });
    // C3 : la méthode et le getter figés — un ordre lu et sa réponse ne livrent pas le port.
    const { w: lw3, surWindow: ls3 } = mondeMain({ host: 'www.leboncoin.fr', origin: 'https://www.leboncoin.fr' });
    vm.runInContext(lire('lbc-inject.js'), lw3, { filename: 'lbc-inject.js' });
    const cote = (ls3.find((x) => x.data && x.data.__tag === 'CANCALE_LBC_CANAL') || { ports: [] }).ports[0];
    const recus = []; if (cote) cote.on('message', (d) => recus.push(d));
    await attendre(20);
    const pirate = pagePirate();
    try { if (cote) envoiSur(cote, { __tag: 'CANCALE_LBC_ORDRE', kind: 'etat', jeton: 'jeton-banc-0001' }); await attendre(60); } finally { pirate.remettre(); }
    const repEtat = recus.find((d) => d && d.kind === 'lbcetat' && d.jeton === 'jeton-banc-0001');
    const voles = [...pirate.vole].filter((p) => p !== cote);
    dit(!!repEtat && voles.length === 0, 'C3 Leboncoin : une page qui remplace la méthode ou le getter des ports ne vole pas le canal (l’état répond quand même)', { reponse: !!repEtat, portsVoles: voles.length });
    portsFermer(remise && remise.ports[0], cote);
  }

  // ═══ D : Vestiaire — ordres et résultats par le canal privé (constat 3) ═══
  {
    const lancerVc = () => {
      const envois = [], ecoutes = {}, surWindow = []; let ecouteFond = [];
      const rw = {
        console: { log() {}, warn() {}, error() {} }, setTimeout: (fn, ms) => setTimeout(fn, (ms || 0) > 5000 ? 1500 : (ms || 0)), clearTimeout, setInterval: () => 0, clearInterval, URL,
        location: { host: 'fr.vestiairecollective.com', hostname: 'fr.vestiairecollective.com', origin: 'https://fr.vestiairecollective.com', href: 'https://fr.vestiairecollective.com/' },
        document: { hidden: false, visibilityState: 'visible', addEventListener() {} }, crypto: require('crypto').webcrypto,
        addEventListener(t, fn) { (ecoutes[t] = ecoutes[t] || []).push(fn); }, postMessage(d, o) { surWindow.push({ d, o }); },
        chrome: { runtime: { id: 'x', lastError: null, sendMessage(m, cb) { envois.push(m); if (typeof cb === 'function') cb({ ok: true }); }, onMessage: { addListener(fn) { ecouteFond.push(fn); } } } },
      };
      rw.window = rw; rw.self = rw; rw.top = rw; vm.createContext(rw);
      vm.runInContext(lire('vc.js'), rw, { filename: 'vc.js' });
      const win = vm.runInContext('window', rw);
      const emettre = (data, ports) => { for (const fn of (ecoutes.message || [])) fn({ source: win, origin: 'https://fr.vestiairecollective.com', data, ports: ports || [] }); };
      const ordreFond = (msg) => new Promise((res) => { let fini = false; const rep = (r) => { if (!fini) { fini = true; res(r); } }; for (const f of ecouteFond) f(msg, { id: 'x' }, rep); setTimeout(() => rep('pas-de-reponse'), 2500); });
      return { envois, emettre, surWindow, ordreFond };
    };
    const ordre = { from: 'vrm-fond', action: 'vcFav', quoi: 'envoi', compte: '12345', produit: '98765', acheteur: '55555', texte: 'Bonjour, texte de banc' };
    // D1 : avec canal, l'ordre ne passe plus sur `window` (la page ne lit ni le jeton ni le texte).
    const v1 = lancerVc();
    const mc = new MessageChannel();
    v1.emettre({ __tag: 'CANCALE_VC_CANAL' }, [mc.port2]);
    const ordresRecus = []; mc.port1.on('message', (d) => ordresRecus.push(d));
    const attente = v1.ordreFond(ordre);
    await attendre(30);
    const ordresSurWindow = v1.surWindow.filter((x) => x.d && x.d.__tag === 'CANCALE_VC_ORDRE');
    const recu = ordresRecus.find((d) => d && d.__tag === 'CANCALE_VC_ORDRE' && d.kind === 'vcfav');
    dit(!!recu && ordresSurWindow.length === 0, 'D1 Vestiaire : l’ordre (texte, offre, jeton) part par le canal privé, rien sur `window`', { parLePort: !!recu, surWindow: ordresSurWindow.length });
    // D2 : un faux « envoyé » posté sur `window` (avec le BON jeton) ne résout rien ; le vrai, par le port, oui.
    const jeton = recu ? recu.jeton : 'x';
    v1.emettre({ __tag: 'CANCALE_VC', kind: 'vcfavresultat', jeton, etape: 'fini', statut: 200, message: true });
    await attendre(20);
    const avant = await Promise.race([attente.then((r) => r), attendre(20).then(() => 'en-attente')]);
    envoiSur(mc.port1, { __tag: 'CANCALE_VC', kind: 'vcfavresultat', jeton, etape: 'fini', statut: 200, message: true });
    const apres = await Promise.race([attente, attendre(300).then(() => 'en-attente')]);
    dit(avant === 'en-attente' && apres && apres.ok === true && apres.message === true, 'D2 Vestiaire : un faux « envoyé » posté sur `window` ne résout PAS l’ordre ; seul le résultat du canal privé compte', { avant, apres: apres && (apres.etape || apres) });
    // D3 : sans canal, l'ordre répond `canal` (rien ne part).
    const v3 = lancerVc();
    const r3 = await v3.ordreFond(ordre);
    dit(r3 && r3.ok === false && r3.code === 'canal' && v3.surWindow.filter((x) => x.d && x.d.__tag === 'CANCALE_VC_ORDRE').length === 0, 'D3 Vestiaire : sans canal privé, l’ordre répond « canal » et rien ne part', r3);
    portsFermer(mc.port1, mc.port2);
    // D4 : vc-inject.js — le port ne se vole pas, et l'ordre arrive par le port seulement.
    const { w: vw, surWindow: vs } = mondeMain({ host: 'fr.vestiairecollective.com', origin: 'https://fr.vestiairecollective.com' });
    vm.runInContext(lire('vc-inject.js'), vw, { filename: 'vc-inject.js' });
    const cote = (vs.find((x) => x.data && x.data.__tag === 'CANCALE_VC_CANAL') || { ports: [] }).ports[0];
    const recus = []; if (cote) cote.on('message', (d) => recus.push(d));
    await attendre(20);
    const pirate = pagePirate();
    try { if (cote) envoiSur(cote, { __tag: 'CANCALE_VC_ORDRE', kind: 'moietat', jeton: 'jeton-banc-0002' }); await attendre(60); } finally { pirate.remettre(); }
    const rep = recus.find((d) => d && d.kind === 'vcmoietat' && d.jeton === 'jeton-banc-0002');
    const voles = [...pirate.vole].filter((p) => p !== cote);
    const donnees = vs.filter((x) => x.data && /^CANCALE_VC($|_ORDRE)/.test(String(x.data.__tag)));
    dit(!!cote && !!rep && voles.length === 0 && donnees.length === 0, 'D4 vc-inject.js : canal privé remis au chargement, port non volé par une page qui remplace méthode et getter, rien sur `window`', { port: !!cote, reponse: !!rep, portsVoles: voles.length, surWindow: donnees.length });
    portsFermer(cote);
    // D5 (29 déc., revue ext-panneau) : vc-inject.js passé AVANT vc.js — son offre est passée sans personne ; au « prêt » du
    //   relais il en remet UNE, aussitôt ; l'accusé désigne ce port, et l'ordre y est servi. Une offre pas encore passée
    //   (elle arrive APRÈS « prêt ») n'est jamais doublée.
    const ec5 = []; const { w: w5, surWindow: s5 } = mondeMain({ host: 'fr.vestiairecollective.com', origin: 'https://fr.vestiairecollective.com', extra: { addEventListener(t, fn) { if (t === 'message') ec5.push(fn); } } });
    vm.runInContext(lire('vc-inject.js'), w5, { filename: 'vc-inject.js' });
    const win5 = vm.runInContext('window', w5), dis5 = (data) => { const e = new MessageEvent('message', { data, origin: 'https://fr.vestiairecollective.com' }); Object.defineProperty(e, 'source', { value: win5 }); for (const fn of ec5) fn(e); };   // un vrai MessageEvent (le getter natif de `data`)
    const offres5 = () => s5.filter((x) => x.data && x.data.__tag === 'CANCALE_VC_CANAL');
    dis5({ __tag: 'CANCALE_VC_RELAY', kind: 'pret' });   // « prêt » AVANT que notre offre passe : rien de plus
    const avant5 = offres5().length;
    dis5({ __tag: 'CANCALE_VC_CANAL' });                 // notre offre passe (personne n'écoutait : perdue)
    dis5({ __tag: 'CANCALE_VC_RELAY', kind: 'pret' });   // le relais arrive
    dis5({ __tag: 'CANCALE_VC_RELAY', kind: 'pret' });   // un second « prêt » (rejoué) : jamais une troisième offre
    const o5 = offres5(), b5 = o5.length === 2 ? o5[1].ports[0] : null, recus5 = [];
    if (b5) { b5.on('message', (d) => recus5.push(d)); envoiSur(b5, { __tag: 'CANCALE_VC_RELAY', kind: 'canal-ok' }); await attendre(20); envoiSur(b5, { __tag: 'CANCALE_VC_ORDRE', kind: 'moietat', jeton: 'jeton-banc-0005' }); await attendre(60); }
    dit(avant5 === 1 && o5.length === 2 && !!recus5.find((d) => d && d.kind === 'vcmoietat' && d.jeton === 'jeton-banc-0005'), 'D5 vc-inject.js passé avant vc.js : au « prêt », UNE seconde offre, aussitôt ; l’accusé la désigne et l’ordre y est servi', { avant5, offres: o5.length, recus: recus5.length });
    portsFermer(...o5.map((x) => x.ports[0]));
  }

  // ═══ E : storeLabel — identité de la vente ou rien (constat 4) ═══
  {
    const UID = '111', TXA = '21000000001', TXB = '21000000002';
    const PDF = Buffer.from('%PDF-1.4 banc').toString('base64');
    const vente = (tx) => ({ transaction_id: Number(tx), status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', title: 'Article de banc' });
    const lignesVentes = (txs) => ({ [`harvest_${UID}_orders_sold`]: { payload: { my_orders: txs.map(vente) } } });
    const ecrits = (f) => Object.keys(f.lignes).filter((k) => /_label_/.test(k));
    // E1 : UNE seule vente à expédier, un PDF sans identité ⇒ jamais relié à elle (« seul candidat » retiré).
    const f1 = faireFond({ src: path.join(DOSSIER, 'background.js'), lignes: lignesVentes([TXA]) });
    await f1.ctx.storeLabel('www.vinted.fr', 'https://www.vinted.fr/bordereau.pdf', PDF);
    dit(!ecrits(f1).includes(`harvest_${UID}_label_${TXA}`) && ecrits(f1).includes(`harvest_${UID}_label_latest`), 'E1 un PDF sans identité n’est PAS relié à la seule vente à expédier (rangé « dernier capté » seulement)', ecrits(f1));
    // E2 : l'adresse porte le n° d'une vente LUE ⇒ relié.
    const f2 = faireFond({ src: path.join(DOSSIER, 'background.js'), lignes: lignesVentes([TXA, TXB]) });
    await f2.ctx.storeLabel('www.vinted.fr', `https://www.vinted.fr/api/v2/transactions/${TXB}/shipment/label`, PDF);
    dit(ecrits(f2).includes(`harvest_${UID}_label_${TXB}`) && !ecrits(f2).includes(`harvest_${UID}_label_${TXA}`), 'E2 l’adresse du PDF porte le n° d’une vente lue de ce compte : relié à CETTE vente', ecrits(f2));
    // E3 : la liste des ventes ne se lit pas ⇒ « pas su » : RIEN n'est écrit.
    const f3 = faireFond({ src: path.join(DOSSIER, 'background.js'), lignes: lignesVentes([TXA]), lectureKO: (u) => /orders_sold/.test(String(u)) });
    const r3 = await f3.ctx.storeLabel('www.vinted.fr', `https://www.vinted.fr/api/v2/transactions/${TXA}/shipment/label`, PDF);
    dit(r3 === false && ecrits(f3).length === 0, 'E3 la liste des ventes ne se relit pas : « pas su », rien n’est écrit (ni la vente, ni « dernier capté »)', { r3, ecrits: ecrits(f3) });
    // E4 : le n° de l'adresse n'est pas une vente lue (vente pas encore moissonnée) ⇒ pas de lien.
    const f4 = faireFond({ src: path.join(DOSSIER, 'background.js'), lignes: lignesVentes([TXA]) });
    await f4.ctx.storeLabel('www.vinted.fr', `https://www.vinted.fr/api/v2/transactions/${TXB}/shipment/label`, PDF);
    dit(!ecrits(f4).some((k) => /_label_\d+$/.test(k)), 'E4 un n° de transaction qui n’est pas une vente lue de ce compte : aucun lien (ni elle, ni la seule vente à expédier)', ecrits(f4));
    // E5 : l'adresse porte le n° d'EXPÉDITION ; la transaction rangée qui le porte (une seule) donne la vente.
    const txn = (tx, ship) => ({ [`harvest_${UID}_txn_${tx}`]: { type: 'transaction', uid: UID, payload: { transaction: { id: Number(tx), shipment: { id: ship } } } } });
    const f5 = faireFond({ src: path.join(DOSSIER, 'background.js'), lignes: Object.assign(lignesVentes([TXA, TXB]), txn(TXA, 501), txn(TXB, 502)) });
    await f5.ctx.storeLabel('www.vinted.fr', 'https://www.vinted.fr/api/v2/shipments/502/label', PDF);
    dit(ecrits(f5).includes(`harvest_${UID}_label_${TXB}`) && !ecrits(f5).includes(`harvest_${UID}_label_${TXA}`), 'E5 l’adresse porte le n° d’expédition : relié à la vente dont la transaction rangée porte CE n°', ecrits(f5));
    // E6 : deux transactions rangées avec le même n° d'expédition (ambigu) ⇒ aucun lien ; base muette ⇒ rien d'écrit.
    const f6 = faireFond({ src: path.join(DOSSIER, 'background.js'), lignes: Object.assign(lignesVentes([TXA, TXB]), txn(TXA, 777), txn(TXB, 777)) });
    await f6.ctx.storeLabel('www.vinted.fr', 'https://www.vinted.fr/api/v2/shipments/777/label', PDF);
    const f6b = faireFond({ src: path.join(DOSSIER, 'background.js'), lignes: Object.assign(lignesVentes([TXA]), txn(TXA, 501)), lectureKO: (u) => /_txn_/.test(String(u)) });
    const r6b = await f6b.ctx.storeLabel('www.vinted.fr', 'https://www.vinted.fr/api/v2/shipments/501/label', PDF);
    dit(!ecrits(f6).some((k) => /_label_\d+$/.test(k)) && r6b === false && ecrits(f6b).length === 0, 'E6 n° d’expédition ambigu ⇒ aucun lien ; transactions illisibles ⇒ « pas su », rien d’écrit', { ambigu: ecrits(f6), muette: ecrits(f6b) });
  }

  // ═══ F : capterTelechargement — hôte ancré, relecture par la file (constat 5) ═══
  {
    const PDFB = Buffer.from('%PDF-1.4 banc bordereau');
    const servirPdf = (f) => { const f0 = f.ctx.fetch; const vus = []; f.ctx.fetch = async (u, o = {}) => { const s = String(u); if (/\.pdf(\?|$)|\/label/.test(s) && !/\/rest\/v1\//.test(s)) { vus.push(s); const ab = PDFB.buffer.slice(PDFB.byteOffset, PDFB.byteOffset + PDFB.length); return { ok: true, status: 200, headers: { get: () => 'application/pdf' }, arrayBuffer: async () => ab }; } return f0(u, o); }; return vus; };
    const etiquettes = (f) => Object.keys(f.lignes).filter((k) => /_label_|panel_label_urls/.test(k));
    // F1 : « vinted.fr » ailleurs que dans l'hôte.
    const f1 = faireFond({ src: path.join(DOSSIER, 'background.js') }); const v1 = servirPdf(f1);
    await f1.ctx.capterTelechargement({ url: 'https://exemple-tiers.com/guide-vinted.fr.pdf', mime: 'application/pdf', referrer: 'https://www.google.com/search?q=vinted.fr+bordereau' });
    await f1.ctx.capterTelechargement({ url: 'https://notvinted.fr/fichier.pdf', mime: 'application/pdf', referrer: '' });
    dit(v1.length === 0 && etiquettes(f1).length === 0, 'F1 un PDF dont « vinted.fr » n’est pas l’HÔTE (adresse ou référent tiers, notvinted.fr) n’est ni relu ni rangé', { relus: v1, lignes: etiquettes(f1) });
    // F2 : un PDF de transporteur venu d'une page de Vinted est accepté.
    const f2 = faireFond({ src: path.join(DOSSIER, 'background.js') }); const v2 = servirPdf(f2);
    await f2.ctx.capterTelechargement({ url: 'https://www.mondialrelay.fr/etiquette/123.pdf', mime: 'application/pdf', referrer: 'https://www.vinted.fr/transaction/1' });
    dit(v2.length === 1 && etiquettes(f2).includes('harvest_111_label_latest'), 'F2 un PDF de transporteur ouvert depuis une page de Vinted reste capté', { relus: v2.length, lignes: etiquettes(f2) });
    // F3 : Vinted en pause (429) ⇒ la relecture d'une adresse vinted.fr ne part PAS (elle passe par la file).
    const f3 = faireFond({ src: path.join(DOSSIER, 'background.js') }); const v3 = servirPdf(f3);
    await f3.ctx.poserPauseVinted(429, 'api', 60000, null);
    await f3.ctx.capterTelechargement({ url: 'https://www.vinted.fr/api/v2/transactions/21000000001/shipment/label.pdf', mime: 'application/pdf', referrer: 'https://www.vinted.fr/' });
    dit(v3.length === 0 && f3.j.diags.includes('label_relecture_en_pause'), 'F3 Vinted en pause : la relecture du PDF sur vinted.fr ne part pas (elle passe par `requeteVinted`)', { relus: v3, diags: f3.j.diags.filter((d) => /label|pause/.test(d)) });
    // F4 : sans pause, elle part par la file et le PDF est rangé.
    const f4 = faireFond({ src: path.join(DOSSIER, 'background.js') }); const v4 = servirPdf(f4);
    await f4.ctx.capterTelechargement({ url: 'https://www.vinted.fr/api/v2/transactions/21000000001/shipment/label.pdf', mime: 'application/pdf', referrer: 'https://www.vinted.fr/' });
    dit(v4.length === 1 && etiquettes(f4).includes('harvest_111_label_latest'), 'F4 sans pause, le PDF de vinted.fr est relu (par la file) et rangé', { relus: v4.length, lignes: etiquettes(f4) });
  }

  // ═══ G : la file garde la place d'une requête en retard ; son 429 pose la pause (constat 6) ═══
  {
    const f = faireFond({ src: path.join(DOSSIER, 'background.js') });
    vm.runInContext('FILE_VINTED.maxMs = 40; if (FILE_VINTED.maxTardiveMs !== undefined) FILE_VINTED.maxTardiveMs = 3000;', f.ctx);
    let enVol = 0, maxEnVol = 0, n2 = 0;
    const lente = () => new Promise((ok) => { enVol++; maxEnVol = Math.max(maxEnVol, enVol); setTimeout(() => { enVol--; ok({ status: 429, ok: false, json: null }); }, 250); });
    const rapide = async () => { n2++; enVol++; maxEnVol = Math.max(maxEnVol, enVol); await attendre(5); enVol--; return { status: 200, ok: true, json: {} }; };
    const r1 = await f.ctx.requeteVinted('api', lente, { domain: 'www.vinted.fr' });
    const p2 = f.ctx.requeteVinted('api', rapide, { domain: 'www.vinted.fr' });
    const r2 = await Promise.race([p2, attendre(5000).then(() => 'bloque')]);
    dit(r1 && r1.delai === true && maxEnVol === 1, 'G1 une requête en retard (« délai » rendu à l’appelant) GARDE la place : jamais deux requêtes Vinted en vol', { r1: r1 && r1.delai, maxEnVol });
    const pause = await f.ctx.pauseVinted();
    dit(!!pause && r2 && r2.pause === true && n2 === 0, 'G2 le 429 de la requête tardive pose la pause : la suivante ne part pas', { pause: !!pause, r2: r2 && (r2.pause ? 'pause' : r2.status), partie: n2 });
    // G3 : une requête qui ne revient jamais ne bloque pas la file pour toujours (borne `maxTardiveMs`).
    const g = faireFond({ src: path.join(DOSSIER, 'background.js') });
    vm.runInContext('FILE_VINTED.maxMs = 30; if (FILE_VINTED.maxTardiveMs !== undefined) FILE_VINTED.maxTardiveMs = 60;', g.ctx);
    const a = await g.ctx.requeteVinted('api', () => new Promise(() => {}), { domain: 'www.vinted.fr' });
    const b = await Promise.race([g.ctx.requeteVinted('api', async () => ({ status: 200, ok: true }), { domain: 'www.vinted.fr' }), attendre(3000).then(() => 'bloque')]);
    dit(a && a.delai === true && b && b.ok === true && g.j.diags.includes('file_vinted_tardive_lachee'), 'G3 une requête qui ne revient jamais est lâchée après sa borne (noté), la file repart', { a: a && a.delai, b: b === 'bloque' ? b : b && b.ok, diag: g.j.diags.includes('file_vinted_tardive_lachee') });
  }

  console.log(`\n${n - ko}/${n} verts`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc en erreur :', e && e.stack || e); process.exit(1); });
