// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LA CONNEXION NE S'OUVRE QUE DANS LE PANNEAU » (29 nov., ext. 5.460.1)
//
//  Julien, 29 nov. : « je veux que tu enlèves cet option de connexion et que lorsque on appuie et que on est pas co sur
//  l'extension ca ouvre le panneau au lieu d'un petit onglet de merde, directement dans le panneau avec captcha etc ».
//
//  Le VRAI background.js (`_fond-vm.cjs`) contre le faux GoTrue :
//   F1  « Continuer avec Google / Discord » touché DANS le panneau (vrm-badge, cadre de l'onglet) ⇒ AUCUNE petite fenêtre
//       (`chrome.windows.create`) ni onglet de plus : le départ rend l'adresse de Supabase (`memeOnglet`) que l'onglet du
//       site suit lui-même, et la page d'où il part est gardée pour le retour.
//   F2  le retour (oauth-retour.js) rend cette page (`retour`) et ne ferme aucun onglet ; la session est rangée.
//   F3  la fenêtre de connexion ouverte dans un onglet (ancien lien, menu d'avant) alors qu'on n'est PAS connecté ⇒
//       `ouvrirPanneauConnexion` ouvre le panneau ; demandé par un script de site ⇒ refusé ; connecté ⇒ rien.
//   F4  l'état que lit le panneau ne promet plus de petite fenêtre (`oauthFenetre` faux).
//  `--src chemin` : un autre background.js (§6.1 — sur origin/main d'avant la 5.460.1, F1, F3 et F4 sont rouges).
// ════════════════════════════════════════════════════════════════════════════
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const { fauxGoTrue } = require('./tests/_faux-gotrue.cjs');
const SRC = cheminSource();
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log('✅ ' + quoi); } else { ko++; console.log('❌ ' + quoi + (det ? ' — ' + String(det).slice(0, 300) : '')); } };
const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { ko++; console.log('❌ ' + quoi + ' — a levé : ' + String(e && e.message).slice(0, 200)); } };
const ONGLET = { id: 7, url: 'https://www.vinted.fr/items/1', status: 'complete', active: true, windowId: 3 };
const ID = 'abcdefghijklmnopabcdefghijklmnop';
const POPUP = 'chrome-extension://' + ID + '/popup.html';

function monde() {
  const g = fauxGoTrue({ captcha: true, formeReelle: true, comptes: { 'google@exemple.fr': null } });
  const f = faireFond({ src: SRC, store: { __sansSession: true }, onglets: [Object.assign({}, ONGLET)] });
  f.ctx.chrome.runtime.id = ID;
  f.ctx.chrome.runtime.getURL = (p) => 'chrome-extension://' + ID + '/' + String(p || '').replace(/^\//, '');
  f.ouvert = { fenetres: [], onglets: [], fermes: [], messages: [] };
  f.ctx.chrome.windows = Object.assign({}, f.ctx.chrome.windows || {}, {
    create: (o, cb) => { f.ouvert.fenetres.push(o); if (typeof cb === 'function') { cb({ id: 5 }); return; } return Promise.resolve({ id: 5 }); },
    update: (id, o, cb) => { if (typeof cb === 'function') cb({}); return Promise.resolve({}); },
  });
  f.ctx.chrome.tabs.query = (q, cb) => { if (typeof cb === 'function') { cb([]); return; } return Promise.resolve([]); };
  f.ctx.chrome.tabs.get = (id, cb) => { const t = id === ONGLET.id ? Object.assign({}, ONGLET) : null; if (typeof cb === 'function') { cb(t); return; } return t ? Promise.resolve(t) : Promise.reject(new Error('no tab')); };
  f.ctx.chrome.tabs.create = (o, cb) => { f.ouvert.onglets.push(o.url); const t = { id: 50 + f.ouvert.onglets.length }; if (typeof cb === 'function') { cb(t); return; } return Promise.resolve(t); };
  f.ctx.chrome.tabs.update = (id, o, cb) => { if (typeof cb === 'function') cb({}); return Promise.resolve({}); };
  f.ctx.chrome.tabs.remove = (id, cb) => { f.ouvert.fermes.push(id); if (typeof cb === 'function') cb(); return Promise.resolve(); };
  // La page du site répond au fond : le panneau s'ouvre SUR PLACE (vrm-badge.js `panneauConnexion`).
  f.ctx.chrome.tabs.sendMessage = (id, m, cb) => { f.ouvert.messages.push({ id, m }); const r = m && m.action === 'panneauConnexion' ? { ok: true } : null; if (typeof cb === 'function') { cb(r); return; } return Promise.resolve(r); };
  g.brancher(f.ctx);
  f.gt = g;
  return f;
}

(async () => {
  console.log('\n── Google / Discord depuis le panneau');
  await essaie('F1-F2', async () => {
    const f = monde();
    const dep = await f.envoyer({ from: 'vrm-badge', action: 'oauthDepart', fournisseur: 'google' }, { id: ID, tab: Object.assign({}, ONGLET), url: POPUP + '?mode=carte', frameId: 4 });
    dit(f.ouvert.fenetres.length === 0, 'F1 aucune petite fenêtre (`chrome.windows.create`) depuis le panneau', JSON.stringify(f.ouvert.fenetres));
    dit(f.ouvert.onglets.length === 0, 'F1 aucun onglet de plus', JSON.stringify(f.ouvert.onglets));
    dit(!!dep && dep.ok === true && dep.memeOnglet === true && /^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1\/authorize\?provider=google&/.test(String(dep.url || '')), 'F1 le départ rend l’adresse de Supabase que l’onglet du site suit lui-même', JSON.stringify(dep));
    const d = f.store.vrmOAuthDepart;
    dit(!!d && d.memeOnglet === true && d.retour === ONGLET.url && d.tab === ONGLET.id, 'F1 la page d’où l’on part est gardée pour le retour', JSON.stringify(d || null));
    if (!d) return;
    const defi = require('crypto').createHash('sha256').update(String(d.v)).digest('base64url');
    const code = f.gt.autoriser(defi, 'google@exemple.fr');
    const r = await f.envoyer({ from: 'vrm-oauth-retour', action: 'oauthRetour', fixe: true, code }, { tab: { id: ONGLET.id, url: 'https://vrm.center/extension-retour.html?code=' + code } });
    dit(!!r && r.ok === true && r.retour === ONGLET.url, 'F2 le retour rend la page de départ (le panneau s’y rouvre)', JSON.stringify(r));
    dit(f.ouvert.fermes.length === 0, 'F2 aucun onglet fermé (rien n’a été ouvert)', JSON.stringify(f.ouvert.fermes));
    dit(!!(f.store.vrmSession && f.store.vrmSession.email === 'google@exemple.fr'), 'F2 la session est rangée', JSON.stringify(Object.keys(f.store)));
  });
  console.log('\n── la fenêtre de connexion dans un onglet, pas connecté');
  await essaie('F3', async () => {
    const f = monde();
    const r = await f.envoyer({ from: 'cancale-popup', action: 'ouvrirPanneauConnexion', tab: ONGLET.id }, { id: ID, url: POPUP + '?mode=onglet&depuis=7', tab: { id: 60, url: POPUP + '?mode=onglet&depuis=7' } });
    dit(!!r && r.ok === true && f.ouvert.messages.some((x) => x.id === ONGLET.id && x.m && x.m.action === 'panneauConnexion'), 'F3 pas connecté ⇒ le panneau s’ouvre dans l’onglet d’où l’on venait', JSON.stringify({ r, m: f.ouvert.messages }));
    dit(f.ouvert.fenetres.length === 0 && !f.ouvert.onglets.some((u) => /popup\.html|vrm\.center/.test(u)), 'F3 ni petite fenêtre, ni onglet de connexion, ni vrm.center', JSON.stringify(f.ouvert));
    const g = monde();
    const r2 = await g.envoyer({ from: 'cancale-popup', action: 'ouvrirPanneauConnexion', tab: ONGLET.id }, { id: ID, url: 'https://www.vinted.fr/items/1', tab: Object.assign({}, ONGLET) });
    dit(!(r2 && r2.ok) && g.ouvert.messages.length === 0 && g.ouvert.onglets.length === 0, 'F3 demandé par un script posé sur un site ⇒ refusé, rien ouvert', JSON.stringify({ r2, o: g.ouvert }));
    const h = monde();
    h.store.vrmSession = { access_token: 'x', refresh_token: 'r', expires_at: Date.now() + 3600e3, user_id: 'u1', email: 'a@exemple.fr' };
    delete h.store.__sansSession;
    const r3 = await h.envoyer({ from: 'cancale-popup', action: 'ouvrirPanneauConnexion', tab: ONGLET.id }, { id: ID, url: POPUP + '?mode=onglet', tab: { id: 60, url: POPUP + '?mode=onglet' } });
    dit(!!r3 && r3.ok === false && r3.code === 'connecte' && h.ouvert.messages.length === 0, 'F3 connecté ⇒ rien (la page montre l’état)', JSON.stringify(r3));
  });
  console.log('\n── l’état lu par le panneau');
  await essaie('F4', async () => {
    const f = monde();
    const e = await f.envoyer({ from: 'vrm-badge', action: 'etat' }, { id: ID, tab: Object.assign({}, ONGLET), url: ONGLET.url });
    dit(!!e && e.oauthFenetre === false, 'F4 l’état du panneau ne promet aucune petite fenêtre (`oauthFenetre` faux)', JSON.stringify(e && { ok: e.ok, f: e.oauthFenetre }));
  });
  console.log(`\n${ko ? '❌' : '✅'} audit-connexion-sans-fenetre : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ le banc est tombé :', e && e.message); process.exit(1); });
