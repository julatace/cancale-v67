#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-achats-outil-tiers — 5.486 (`formetiers`) : la FORME des pages d'un autre outil Vinted (phase 1)
//
//  EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs), le vrai tiers-forme.js dans une fausse page de l'outil
//  (fetch et XMLHttpRequest de la page servis par le banc) et le vrai tiers-relais.js, puis juge :
//   A  rien sans SON droit (7 déc. : le mode est « Automatique » par défaut, mais sans le droit accordé par son clic, rien
//      ne tourne — audit-kops-capte §I) : aucun script ni droit d'hôte fixe sur ces domaines ; droit FACULTATIF = les 8 motifs exacts ;
//      un relevé reçu éteint n'écrit rien ;
//   B  allumer = SON toucher → la page de l'extension (tiers.html) ; le fond n'enregistre rien sans le droit accordé ;
//      « activer » venu d'ailleurs que tiers.html est refusé ;
//   C  droit accordé : deux scripts enregistrés, sur les 8 motifs exacts, la forme dans le monde de la page ;
//   D  la page lit un achat INVENTÉ : la ligne rangée (`harvest_{compte VRM}_forme_tiers_t1`) porte des chemins et des
//      SORTES — AUCUNE valeur du corps (pseudo, n° de suivi, id, prix, titre, paramètre, segment d'adresse) ; la page
//      reçoit sa réponse ORIGINALE ;
//   E  une réponse d'un AUTRE site (statistiques…) n'est jamais relevée ;
//   F  un onglet hors liste, une API d'un autre outil, une ligne qui porte une valeur : refusés au fond / au relais ;
//   G  aucune requête de notre part vers l'outil (fond : `j.ailleurs` ; page : seuls ses propres appels) ; aucun cookie ;
//   H  éteindre : scripts désenregistrés, droit RENDU, état effacé ;
//   I  phase 2 : `achatsTiersCertains` rend null (« pas su ») et rien d'autre que la forme n'est rangé ;
//   J  aucun nom d'outil tiers dans un texte visible ; les mots tt_* en 5 langues.
//  `--mutations` : chaque garde réaffaiblie dans une copie ⇒ l'audit doit devenir ROUGE.
//  Tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { faireFond } = require('./_fond-vm.cjs');

const RACINE = path.join(__dirname, '..');
// (21 déc., ext. 5.753 `soukcapte`) + Souk (souk.to) : 8 motifs ; chaque outil a SON droit (background.js `tiersPermisOutil`).
const MOTIFS = ['https://getkops.com/*', 'https://*.getkops.com/*', 'https://v-tools.com/*', 'https://*.v-tools.com/*', 'https://kops.gg/*', 'https://*.kops.gg/*', 'https://souk.to/*', 'https://*.souk.to/*'];
const OWNER = '0a1b2c3d-1111-4222-8333-944455556666';
// Un achat INVENTÉ, tel qu'un outil pourrait le rendre (aucune forme réelle : on juge qu'AUCUNE valeur ne passe).
const CORPS = {
  purchases: [{
    transaction_id: '88880001111', item_id: 99990002222, title: 'Paire inventée banc', price: { amount: '12.50', currency_code: 'EUR' },
    seller: { login: 'vendeur_invente_42', id: 77770003333 }, buyer_account: 'acheteur_invente_x', status: 'Completed',
    shipment: { carrier: 'BRT-INVENTE', tracking_number: 'ZZ123456789FR', events: [{ label: 'Livré quelque part', at: '2026-11-21T14:00:00Z' }] },
    messages: [{ body: 'Bonjour secret du banc', from: 'vendeur_invente_42' }],
  }],
  by_user: { acheteur_invente_x: { n: 1 }, autre_pseudo_banc: { n: 2 } },
  notes: { vendeur99banc: 'lu' },
};
const URL_API = 'https://api.getkops.com/v1/users/pseudobanc/purchases?page=2&token=SECRETBANC';
const VALEURS = ['88880001111', '99990002222', 'Paire inventée banc', '12.50', 'vendeur_invente_42', '77770003333', 'acheteur_invente_x', 'Completed', 'BRT-INVENTE', 'ZZ123456789FR', 'Livré quelque part', '2026-11-21', 'Bonjour secret', 'autre_pseudo_banc', 'pseudobanc', 'SECRETBANC', 'vendeur99banc'];

function lire(dir, f) { return fs.readFileSync(path.join(dir, f), 'utf8'); }

// La fausse page de l'outil : fetch / XHR de la PAGE servis ici ; postMessage relevé ; puis le relais.
function pageOutil(dir, { hote = 'app.getkops.com', reponses }) {
  const posts = [], appelsPage = [], ecoutes = [], envoisRelais = [];
  const rendus = [];
  const repOf = (url) => { const r = reponses(url); const texte = typeof r.body === 'string' ? r.body : JSON.stringify(r.body);
    const o = { ok: true, status: 200, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? (r.ct || 'application/json') : null) }, text: async () => texte, json: async () => JSON.parse(texte) };
    o.clone = () => ({ ...o }); return o; };
  class FauxXHR {
    constructor() { this.l = {}; this.status = 0; this.responseType = ''; }
    open(m, u) { this.m = m; this.u = u; }
    send() { appelsPage.push({ url: this.u, xhr: true }); const r = reponses(this.u); this.status = 200; this.responseText = typeof r.body === 'string' ? r.body : JSON.stringify(r.body); this.response = this.responseText; setTimeout(() => (this.l.load || []).forEach((f) => f()), 0); }
    addEventListener(t, f) { (this.l[t] = this.l[t] || []).push(f); }
  }
  const win = {
    location: new URL(`https://${hote}/achats`),
    fetch: async (u) => { appelsPage.push({ url: String(u) }); const r = repOf(String(u)); rendus.push(r); return r; },
    XMLHttpRequest: FauxXHR,
    postMessage: (d, origine) => { posts.push({ d: JSON.parse(JSON.stringify(d)), origine }); for (const f of ecoutes) f({ source: win, data: d }); },
    addEventListener: (t, f) => { if (t === 'message') ecoutes.push(f); },
  };
  win.window = win; win.self = win;
  const ctx = vm.createContext(Object.assign(win, { URL, JSON, Object, Array, Set, Math, Number, String, Promise, setTimeout, console: { log() {} } }));
  vm.runInContext(lire(dir, 'tiers-forme.js'), ctx, { filename: 'tiers-forme.js' });
  // Le relais : monde isolé, même fenêtre (mêmes messages), son propre `chrome`.
  // `window` du relais = la MÊME fenêtre (mêmes messages, `event.source === window`) ; son propre `chrome`.
  const iso = { window: win, chrome: { runtime: { id: 'x', lastError: null, sendMessage: (m, cb) => { envoisRelais.push(JSON.parse(JSON.stringify(m))); if (cb) cb({ ok: true }); } } }, JSON, Array, Number, String, Object, console: { log() {} } };
  vm.runInContext(lire(dir, 'tiers-relais.js'), vm.createContext(iso), { filename: 'tiers-relais.js' });
  return { win, posts, appelsPage, envoisRelais, rendus };
}
const attendre = (ms = 20) => new Promise((r) => setTimeout(r, ms));

async function juger(dir) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  const man = JSON.parse(lire(dir, 'manifest.json'));
  const bgSrc = lire(dir, 'background.js');

  // ── A : rien sans son droit, droits ───────────────────────────────────────
  const tousCs = (man.content_scripts || []).flatMap((c) => c.matches || []);
  ok(!tousCs.some((m) => /getkops|v-tools|kops\.gg/i.test(m)), 'A · un script fixe du manifeste vise un outil tiers (il tournerait éteint)');
  ok(!(man.host_permissions || []).some((m) => /getkops|v-tools|kops\.gg/i.test(m)), 'A · droit d’hôte FIXE sur un outil tiers (accordé sans SON toucher)');
  // (23 déc., 5.783 `ebayoptionnel`) eBay est AUSSI un droit facultatif (le sien, demandé par « Autoriser eBay ») : ses 3 hôtes exacts
  // s'ajoutent, nommés ; les outils d'achat gardent leurs 8 motifs, rien d'autre.
  // (24 déc., 5.800 `ebaypays`) + eBay.de, .it, .es (l'étiquette déjà payée d'une vente sur ces sites), demandés par la même carte.
  const EBAY_FACULTATIF = ['https://*.ebay.fr/*', 'https://*.ebay.com/*', 'https://*.ebay.de/*', 'https://*.ebay.it/*', 'https://*.ebay.es/*', 'https://i.ebayimg.com/*'];
  // (23 déc., 5.793 `lbcvcoptionnel`) Leboncoin et Vestiaire sont AUSSI des droits facultatifs (« Autoriser Leboncoin / Vestiaire ») :
  // leurs 2 hôtes exacts, relus de scripts/_sites-facultatifs.cjs (jamais recopiés), s'ajoutent ; rien d'autre.
  const SITES_FACULTATIF = require('./_sites-facultatifs.cjs').HOTES_SITES.map((h) => h.hote);
  ok(JSON.stringify((man.optional_host_permissions || []).slice().sort()) === JSON.stringify(MOTIFS.concat(EBAY_FACULTATIF, SITES_FACULTATIF).sort()), 'A · droit facultatif ≠ les 8 motifs exacts (+ les 6 hôtes eBay, les 2 de Leboncoin et Vestiaire) : ' + JSON.stringify(man.optional_host_permissions));
  ok(!(man.web_accessible_resources || []).some((w) => (w.resources || []).some((r) => /^tiers-/.test(r))), 'A · un script tiers exposé aux pages');

  let accorde = false;
  const enregistres = [], desenregistres = [], retraits = [];
  const F = faireFond({ src: path.join(dir, 'background.js'), permis: () => accorde, permisAccorde: true,
    store: { vrmSession: { access_token: 'jeton.banc', refresh_token: 'r', user_id: OWNER, email: 'banc@vrm.test', expires_at: Date.now() + 864e5 } } });
  const { ctx, j, store, lignes, envoyer } = F;
  ctx.chrome.scripting.registerContentScripts = async (l) => { enregistres.push(JSON.parse(JSON.stringify(l))); };
  ctx.chrome.scripting.getRegisteredContentScripts = async ({ ids } = {}) => enregistres.flat().filter((s) => !desenregistres.flat().includes(s.id) && (!ids || ids.includes(s.id)));
  ctx.chrome.scripting.unregisterContentScripts = async ({ ids }) => { desenregistres.push(ids); };
  if (ctx.chrome.permissions) ctx.chrome.permissions.remove = async (q) => { retraits.push(q.origins); accorde = false; return true; };
  const lignesTiers = () => Object.keys(lignes).filter((k) => /forme_tiers/.test(k));
  const ongletOutil = { id: 41, url: 'https://app.getkops.com/achats' };
  const senderOutil = { id: 'x', tab: ongletOutil, frameId: 0, url: ongletOutil.url };
  const releveSain = { from: 'vrm-tiers', action: 'forme', hote: 'api.getkops.com', chemin: '/v1/users/:x/purchases?page', methode: 'GET', op: '', statut: 200, forme: ['(racine):objet', 'purchases:liste[1]', 'purchases[].tracking_number:texte'] };

  const r0 = await envoyer(releveSain, senderOutil);
  ok(r0 && r0.ok === false && lignesTiers().length === 0, 'A · éteint : un relevé a été accepté ou rangé ' + JSON.stringify(r0));
  const e0 = await envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'etat' }, { id: 'x' });
  ok(e0 && e0.ok && e0.on === false, 'A · allumé sans le droit accordé par son clic ' + JSON.stringify(e0));

  // ── B : allumer sans droit ─────────────────────────────────────────────────
  const avantOnglets = (j.ongletsCrees || []).length;
  const b1 = await envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'allumer' }, { id: 'x' });
  const ouvert = (j.ongletsCrees || []).slice(avantOnglets).map((t) => t.url);
  ok(b1 && b1.on === false && ouvert.length === 1 && /^chrome-extension:\/\/x\/tiers\.html(?:\?outil=kops)?$/.test(ouvert[0]), 'B · « Allumer » doit ouvrir tiers.html et rien allumer : ' + JSON.stringify({ b1, ouvert }));
  ok(enregistres.length === 0, 'B · scripts enregistrés sans droit accordé');
  const b2 = await envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'activer' }, { id: 'x' });
  ok(enregistres.length === 0 && !(b2 && b2.on), 'B · le panneau a pu ACTIVER sans la page de l’extension');
  const b4 = await envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
  ok(b4 && b4.ok === false && enregistres.length === 0, 'B · allumé alors que Chrome n’a PAS accordé le droit ' + JSON.stringify(b4));

  // ── C : droit accordé ⇒ deux scripts, motifs exacts ──────────────────────
  accorde = true;
  const b3 = await envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'https://www.vinted.fr/', tab: { id: 2, url: 'https://www.vinted.fr/' } });
  ok(b3 && b3.ok === false && enregistres.length === 0, 'B · « activer » accepté hors de tiers.html (droit accordé)');
  const c1 = await envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
  const scripts = enregistres.flat();
  ok(c1 && c1.ok === true, 'C · droit accordé mais pas allumé ' + JSON.stringify(c1));
  const sF = scripts.find((s) => (s.js || []).includes('tiers-forme.js')), sR = scripts.find((s) => (s.js || []).includes('tiers-relais.js'));
  const sP = scripts.find((s) => (s.js || []).includes('tiers-parcours.js'));
  ok(sF && sF.world === 'MAIN' && sR && sR.world !== 'MAIN', 'C · forme dans la page, relais isolé : ' + JSON.stringify(scripts));
  // 5.584 (`bilanlecture`) : un 4e, isolé, la carte « Ajouté à VRM » (vrm-bilan.js) — rien d'autre.
  const sB = scripts.find((s) => (s.js || []).includes('vrm-bilan.js'));
  // 5.594 (`captevol`) : un 5e, isolé, le robot (vrm-ui.js, vrm-accueil.js, vrm-capte.js : dessin et parole, aucun clic retenu) — rien d'autre.
  const sRb = scripts.find((s) => (s.js || []).includes('vrm-capte.js'));
  ok(sRb && sRb.world !== 'MAIN' && JSON.stringify(sRb.js) === JSON.stringify(['vrm-ui.js', 'vrm-accueil.js', 'vrm-capte.js']), 'C · le robot (5.594), monde isolé : ' + JSON.stringify(sRb || null));
  // 5.700 (18 déc., `kopsrequetes`) : le parcours qui cliquait (tiers-parcours.js) n'est PLUS enregistré — lecture par requêtes.
  ok(scripts.length === 4 && sB && sB.world !== 'MAIN' && JSON.stringify(sB.js) === JSON.stringify(['vrm-bilan.js']) && !sP, 'C · le bilan (5.584) isolé, et AUCUN parcours qui clique (5.700) : ' + JSON.stringify(scripts.map((s) => [s.id, s.js, s.world])));
  ok(scripts.every((s) => JSON.stringify((s.matches || []).slice().sort()) === JSON.stringify(MOTIFS.slice().sort()) && s.allFrames === false), 'C · scripts sur d’autres adresses que les 8 motifs : ' + JSON.stringify(scripts.map((s) => s.matches)));

  // ── D / E / G : la fausse page de l'outil ─────────────────────────────────
  const P = pageOutil(dir, { reponses: (u) => (/stats\.exemple\.net/.test(u) ? { body: { visiteur: 'acheteur_invente_x', n: 3 } } : /\/html/.test(u) ? { body: '<p>acheteur_invente_x</p>', ct: 'text/html' } : { body: CORPS }) });
  const r1 = await P.win.fetch(URL_API);
  await P.win.fetch('https://stats.exemple.net/collect.json');
  await P.win.fetch('https://app.getkops.com/html');
  const x = new P.win.XMLHttpRequest(); x.open('GET', 'https://app.getkops.com/api/orders/123456/tracking'); x.send();
  await attendre(30);
  ok(r1 === P.rendus[0] && (await r1.json()).purchases[0].shipment.tracking_number === 'ZZ123456789FR', 'D · la page n’a pas reçu sa réponse ORIGINALE');
  ok(P.appelsPage.length === 4, 'G · la page a fait des requêtes en plus des siennes : ' + JSON.stringify(P.appelsPage));
  // (5.577) La page poste aussi les achats lus par IDENTITÉ (`__vrmTiersAchats1`, jugés par audit-kops-capte) : ici la FORME.
  const PF = P.posts.filter((p) => p.d && p.d.__vrmTiersForme1);
  ok(PF.length >= 1 && PF.every((p) => /getkops\.com$/.test(p.d.hote)), 'E · une réponse d’un autre site a été relevée : ' + JSON.stringify(PF.map((p) => p.d.hote)));
  ok(P.posts.every((p) => p.origine === 'https://app.getkops.com'), 'D · le relevé est posté à une autre origine que la page');
  const fuite = (texte) => VALEURS.filter((v) => texte.includes(v));
  ok(fuite(JSON.stringify(PF)).length === 0, 'D · une VALEUR sort de la page dans la forme : ' + fuite(JSON.stringify(PF)).join(', '));
  ok(!/SECRETBANC|Bonjour secret/.test(JSON.stringify(P.posts)), 'D · un jeton ou un message sort de la page');
  const RF = P.envoisRelais.filter((m) => m.action === 'forme');
  ok(RF.length === PF.length, 'D · le relais n’a pas transmis chaque relevé sain : ' + RF.length + '/' + PF.length);
  for (const m of P.envoisRelais) await envoyer(m, senderOutil);
  const ids = lignesTiers();
  ok(ids.length === 1 && ids[0] === `harvest_${OWNER}_forme_tiers_t1`, 'D · ligne rangée ≠ harvest_{compte VRM}_forme_tiers_t1 : ' + JSON.stringify(ids));
  const ligne = ids[0] ? JSON.stringify(lignes[ids[0]]) : '';
  ok(ids[0] && fuite(ligne).length === 0, 'D · la ligne rangée porte une VALEUR : ' + fuite(ligne).join(', '));
  ok(/purchases\[\]\.shipment\.tracking_number:texte/.test(ligne) && /purchases\[\]\.transaction_id:texte-chiffres/.test(ligne) && /purchases\[\]\.item_id:entier/.test(ligne), 'D · la forme attendue (chemins + sortes) manque');
  ok(/by_user:table\[2\]/.test(ligne) && /\/v1\/users\/:x\/purchases\?page&token/.test(ligne) && /\/api\/orders\/:x\/tracking/.test(ligne), 'D · table de pseudos ou adresse pas réduite : ' + ligne.slice(0, 400));
  ok(Object.keys(lignes).every((k) => !/orders_purchased|_txn_|achats_tiers/.test(k) || !/forme_tiers/.test(JSON.stringify(lignes[k]))), 'I · autre chose que la forme a été rangé');

  // ── F : origines et lignes refusées ───────────────────────────────────────
  const avant = ligne;
  const f1 = await envoyer(releveSain, { id: 'x', tab: { id: 9, url: 'https://www.vinted.fr/' }, frameId: 0 });
  const f2 = await envoyer(Object.assign({}, releveSain, { hote: 'api.v-tools.com' }), senderOutil);
  const f3 = await envoyer(Object.assign({}, releveSain, { forme: ['purchases[].login:vendeur_invente_42', 'purchases[].x=ZZ123456789FR:texte'] }), senderOutil);
  const f4 = await envoyer(Object.assign({}, releveSain, { chemin: '/v1/users/pseudobanc/purchases' }), senderOutil);
  const f5 = await envoyer(releveSain, { id: 'autre-extension', tab: ongletOutil, frameId: 0 });
  ok([f1, f2, f3, f4, f5].every((r) => r && r.ok === false), 'F · un relevé douteux accepté : ' + JSON.stringify([f1, f2, f3, f4, f5]));
  const formes = () => lignesTiers().map((k) => JSON.stringify(lignes[k])).join('') + JSON.stringify(Object.fromEntries(Object.entries(store).filter(([k]) => /forme/i.test(k))));
  ok(fuite(formes()).length === 0, 'F · une valeur est arrivée dans la forme rangée : ' + fuite(formes()).join(', '));
  ok(!/SECRETBANC|Bonjour secret|jeton\.banc/.test(JSON.stringify(lignes)), 'F · un jeton ou un message rangé dans la base');
  void avant;
  // Le relais seul : un message forgé par la page avec des valeurs.
  const P2 = pageOutil(dir, { reponses: () => ({ body: {} }) });
  P2.win.postMessage({ __vrmTiersForme1: 1, hote: 'api.getkops.com', chemin: '/v1/users/pseudobanc', methode: 'GET', forme: ['a:ZZ123456789FR'] }, 'https://app.getkops.com');
  P2.win.postMessage({ __vrmTiersForme1: 1, hote: 'api.getkops.com', chemin: '/v1/purchases', methode: 'GET', forme: ['login=vendeur_invente_42:texte', 'ok:texte'] }, 'https://app.getkops.com');
  ok(fuite(JSON.stringify(P2.envoisRelais)).length === 0, 'F · le relais a transmis une valeur forgée : ' + JSON.stringify(P2.envoisRelais));

  // ── G : aucune requête du fond vers l'outil, aucun cookie ─────────────────
  ok(!j.ailleurs.some((a) => /getkops|v-tools/i.test(a.url)), 'G · le fond a appelé l’outil : ' + JSON.stringify(j.ailleurs));
  // (23 déc., train ext 16) La section s'arrête à SON marqueur de fin : des sections ajoutées après elle (l'extension pratique,
  //    le rapport des pannes) ne sont pas les achats d'un autre outil. Sans marqueur, jusqu'à la fin du fichier, comme avant.
  const sectionFond = (bgSrc.split('LES ACHATS D\'UN AUTRE OUTIL VINTED : PHASE 1')[1] || '').split('FIN DES ACHATS D\'UN AUTRE OUTIL VINTED')[0];
  const pageSrc = lire(dir, 'tiers-forme.js') + lire(dir, 'tiers-relais.js');
  // (5.577) la phase 2 relit puis écrit SA ligne chez VRM (Supabase) : chaque `fetch(` de la section vise SUPABASE_URL, aucun autre.
  const fetchs = [...sectionFond.matchAll(/fetch\(([^,\n]{0,80})/g)].map((m) => m[1]);
  // (24 déc., train ext 19, `tierslignes`) les lignes passent par la route de VRM (`TIERS_LIGNES_API`, vrm.center seulement).
  const routeVrm = /const TIERS_LIGNES_API = 'https:\/\/vrm\.center\/api\/compte\?mode=lignes-tiers';/.test(bgSrc);
  ok(sectionFond && !/cookies/.test(sectionFond) && fetchs.every((f) => /^`\$\{SUPABASE_URL\}/.test(f.trim()) || (routeVrm && f.trim() === 'TIERS_LIGNES_API')), 'G · la section du fond lit des cookies ou fait une requête ailleurs que chez VRM : ' + JSON.stringify(fetchs));
  ok(!/document\.cookie|localStorage|sessionStorage|setRequestHeader|getAllResponseHeaders|indexedDB/.test(pageSrc.replace(/\/\/[^\n]*/g, '')), 'G · un script de page touche cookies, stockage ou en-têtes');

  // ── I : phase 2 = pas su ─────────────────────────────────────────────────
  // (5.577) phase 2 : seuls les achats à IDENTITÉ Vinted passent (le détail : audit-kops-capte.cjs).
  const cert = typeof ctx.achatsTiersCertains === 'function' ? ctx.achatsTiersCertains([{ titre: 'Paire inventée banc', prixC: 1250 }, { tx: '88880001111', titre: 'Paire inventée banc' }]) : null;
  ok(Array.isArray(cert) && cert.length === 1 && cert[0].tx === '88880001111', 'I · la phase 2 garde un achat sans identité, ou perd celui qui en a une : ' + JSON.stringify(cert));
  const e1 = await envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'etat' }, { id: 'x' });
  ok(e1 && e1.on === true && e1.pages >= 2, 'I · état allumé mal dit ' + JSON.stringify(e1));

  // ── H : éteindre ──────────────────────────────────────────────────────────
  const h1 = await envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'eteindre' }, { id: 'x' });
  ok(h1 && h1.on === false && desenregistres.flat().includes('vrm-tiers-forme') && desenregistres.flat().includes('vrm-tiers-relais'), 'H · scripts pas désenregistrés ' + JSON.stringify(desenregistres));
  ok(retraits.length && JSON.stringify(retraits[retraits.length - 1].slice().sort()) === JSON.stringify(MOTIFS.slice().sort()), 'H · droit pas rendu');
  ok(store.vrmTiersActif === undefined, 'H · état allumé resté');
  const nAvant = JSON.stringify(lignes[`harvest_${OWNER}_forme_tiers_t1`]);
  const h2 = await envoyer(Object.assign({}, releveSain, { chemin: '/v2/neuf' }), senderOutil);
  ok(h2 && h2.ok === false && JSON.stringify(lignes[`harvest_${OWNER}_forme_tiers_t1`]) === nAvant, 'H · éteint, un relevé a encore été rangé');

  // ── J : textes visibles ───────────────────────────────────────────────────
  const ui = lire(dir, 'vrm-ui.js');
  const motsTt = [...ui.matchAll(/^\s*(tt_[a-z_]+): \{([^\n]*)\},?$/gm)];
  ok(motsTt.length >= 15, 'J · mots tt_* absents (' + motsTt.length + ')');
  for (const m of motsTt) {
    ok(['fr', 'en', 'es', 'it', 'de'].every((l) => new RegExp(`\\b${l}: "`).test(m[2])), 'J · ' + m[1] + ' sans ses 5 langues');
    ok(!/kops|v-?tools|souk|vintex|bleam/i.test(m[2]), 'J · nom d’outil dans un texte visible : ' + m[1]);
  }
  const badge = lire(dir, 'vrm-badge.js'); const iT = badge.indexOf('function tiersHtml()');
  ok(iT > 0 && !/kops|v-?tools/i.test(badge.slice(iT, iT + 1500)), 'J · le panneau nomme un outil');
  ok(!/kops|v-?tools/i.test(lire(dir, 'tiers.html').replace(/<style>[\s\S]*?<\/style>/, '')), 'J · tiers.html nomme un outil');
  return ko;
}

// ── Mutations : chaque garde réaffaiblie ⇒ rouge ─────────────────────────────
const MUTATIONS = [
  // (5.578) ancres suivies après #1845 (`tiersEnService`, la petite garde son droit) : elles n'existaient plus, la mutation ne jouait pas.
  ['éteint ignoré', 'background.js', "  if (!outil) return { ok: false, code: 'hote' };\n  if (!(await tiersEnService(outil.code))) return { ok: false, code: 'eteint' };\n", "  if (!outil) return { ok: false, code: 'hote' };\n"],
  ['hôte de l’onglet ignoré', 'background.js', "  const outil = tiersOutilDe(hote);\n", "  const outil = tiersOutilDe(hote) || TIERS_OUTILS[0];\n"],
  ['valeur des feuilles gardée', 'tiers-forme.js', "      if (x === '') return 'texte-vide';", "      if (x !== '') return 'texte=' + x; if (x === '') return 'texte-vide';"],
  ['autres sites relevés', 'tiers-forme.js', '      if (!memeOutil(u.hostname)) return null;\n', ''],
  ['segments d’adresse gardés', 'tiers-forme.js', "        const garde = !apres && (/^[a-z][a-z_-]{0,29}$/.test(s) || /^v\\d{1,2}$/.test(s)) ? s : ':x';", '        const garde = s;'],
  ['relais sans contrôle', 'tiers-relais.js', '.filter((l) => RE_LIGNE.test(l))', ''],
  ['fond sans contrôle', 'background.js', '.filter((l) => RE_TIERS_LIGNE.test(l));\n  if (!forme.length) return null;\n  const methode', ';\n  if (!forme.length) return null;\n  const methode'],
  ['script fixe dans le manifeste', 'manifest.json', '"content_scripts": [', '"content_scripts": [\n    { "matches": ["https://*.getkops.com/*"], "js": ["tiers-relais.js"] },'],
  ['allumé sans droit', 'background.js', "  if (!(await tiersPermis())) return { ok: false, code: 'refuse' };\n", ''],
  ['droit pas rendu', 'background.js', '  try { if (tiersSait() && !globalThis.VRM_KOPS_SEUL) await chrome.permissions.remove({ origins: TIERS_MOTIFS }); } catch (_) {}', ''],
  ['activer hors tiers.html', 'background.js', "String(sender.url || '').startsWith(chrome.runtime.getURL('tiers.html'))", 'true'],
  ['achat sans identité gardé', 'background.js', '    if (!o.tx && !o.items) return null;', '    if (!o.tx && !o.items) o.items = [\'0000\'];'],
  ['parcours qui clique remis', 'background.js', "    { id: 'vrm-tiers-bilan', matches: TIERS_MOTIFS,", "    { id: 'vrm-tiers-parcours', matches: TIERS_MOTIFS, js: ['vrm-ui.js', 'tiers-parcours.js'], runAt: 'document_idle', allFrames: false, persistAcrossSessions: true },\n    { id: 'vrm-tiers-bilan', matches: TIERS_MOTIFS,"],
  ['table de pseudos gardée', 'tiers-forme.js', "if (ks.length > plafond || homogene || (ks.length && noms.every((n) => n === '#')))", 'if (false)'],
  ['clé à chiffres gardée', 'tiers-forme.js', "/^[A-Za-z_$][A-Za-z_$-]{0,39}$/.test(t) ? t : '#'", "/^[A-Za-z_$][A-Za-z0-9_$-]{0,39}$/.test(t) ? t : '#'"],
  ['pseudo après users accepté au fond', 'background.js', ' || !tiersApresNomMasque(chemin)', ''],
  ['nom d’outil visible', 'vrm-ui.js', 'tt_titre: { fr: "Achats d’un autre outil"', 'tt_titre: { fr: "Achats de Kops"'],
];

(async () => {
  const ext = path.join(RACINE, 'vinted-sync-extension');
  if (!fs.existsSync(path.join(ext, 'tiers-forme.js'))) { console.log('✗ audit-achats-outil-tiers : tiers-forme.js absent (la lecture d’un autre outil n’existe pas)'); process.exit(1); }
  const ko = await juger(ext);
  if (ko.length) { console.log('✗ audit-achats-outil-tiers'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-achats-outil-tiers : rien sans son droit, droit facultatif sur 8 motifs exacts, forme seule (aucune valeur), autres sites ignorés, rien envoyé à l’outil, éteindre rend le droit, phase 2 par identité seulement, textes sans nom d’outil');
  if (!process.argv.includes('--mutations')) return;
  let rouges = 0;
  for (const [nom, f, a, b] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tiers-mut-'));
    try {
      fs.cpSync(ext, tmp, { recursive: true });
      const s = fs.readFileSync(path.join(tmp, f), 'utf8');
      if (!s.includes(a)) { console.log('  ? mutation « ' + nom + ' » : ancre introuvable'); continue; }
      fs.writeFileSync(path.join(tmp, f), s.replace(a, b));
      let k; try { k = await juger(tmp); } catch (e) { k = ['exception : ' + e.message]; }
      if (k.length) { rouges++; console.log('  ✓ mutation « ' + nom + ' » ⇒ rouge (' + k[0].slice(0, 90) + ')'); }
      else console.log('  ✗ mutation « ' + nom + ' » ⇒ VERT (l’audit ne la voit pas)');
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(rouges === MUTATIONS.length ? `✓ ${rouges}/${MUTATIONS.length} mutations rouges` : `✗ ${rouges}/${MUTATIONS.length} mutations rouges`);
  if (rouges !== MUTATIONS.length) process.exit(1);
})().catch((e) => { console.log('✗ audit-achats-outil-tiers : ' + (e && e.stack || e)); process.exit(1); });
