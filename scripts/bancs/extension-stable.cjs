// ════════════════════════════════════════════════════════════════════════
//  BANC « L'EXTENSION NE BOUGE PAS » (28 déc., v18-stable)
//
//  Julien, 28 déc. : « elle bouge sans cesse, les boutons sont pas fixes, ça bouge dans tous les sens quand on navigue.
//  On dirait un truc fait rapidement » ; « les boutons, quand on appuie dessus, ne marchent pas forcément ».
//  Le VRAI vrm-badge.js + vrm-ui.js dans une page vinted.fr (faux `chrome` : il répond ce que dirait le service worker,
//  toujours LA MÊME chose ; `storage.onChanged` est rejoué comme Chrome le fait : chaque `set` prévient chaque écouteur).
//  Toutes les données sont INVENTÉES (dépôt public). 1512 px à la souris et 390 px au doigt, clair et sombre.
//  Pour chaque écran du grand panneau (chaque onglet de la barre, et « Plus » au téléphone), puis retour à l'Accueil :
//    N · NAVIGATION : `layout-shift` (toutes les entrées, geste compris) après le toucher ; somme ≤ 0,01 par écran ;
//    R · RAFRAÎCHISSEMENT À DONNÉES ÉGALES (le « tic » normal du moteur : un lot capté `vrmFlux`, puis un état relu) :
//        · aucun élément RECRÉÉ (MutationObserver : aucun élément retiré du panneau sans y revenir — un élément DÉPLACÉ qui garde
//          son état, comme la boîte e-mail garée le temps d'un rendu par `moveBefore`, n'est pas recréé) ;
//        · aucun bouton, lien, onglet, champ, compteur ne bouge de plus de 1 px (relevé à chaque image) ;
//        · aucun bouton ne disparaît puis ne revient (clignotement) ;
//        · le défilement de la liste reste où il était ;
//        · `layout-shift` = 0.
//    I · REPOS : IDLE_S secondes (60 sur la première configuration) avec un tic toutes les 5 s : mêmes règles que R.
//    P · LE BOUTON RESTE TOUCHABLE : un appui tenu (souris enfoncée) pendant un tic, relâché après ⇒ le clic arrive.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : le code d'avant (rouge attendu). `MUTATION=recree` : le rendu
//  recrée tout (poserHtml remplace les enfants) — doit rougir. `CONFIGS=1512-dark,390-light`, `IDLE_S`, `SHOTS=<dossier>`,
//  `FILM=<dossier>` (images d'une navigation, CDP screencast, JPEG), `JSON=<fichier>`.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
let BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
if (process.env.MUTATION === 'recree') {
  // Le rendu d'avant : chaque rendu REMPLACE les enfants (aucune réconciliation).
  const avant = BADGE;
  BADGE = BADGE.replace(/const poserHtml = \(el, html\) => \{/, 'const poserHtml = (el, html) => { if (globalThis.__mutationRecree) { const d = new DOMParser().parseFromString("<body>" + String(html) + "</body>", "text/html"); el.replaceChildren(...Array.from(d.body.childNodes)); return; }');
  if (BADGE === avant) { console.log('❌ MUTATION : poserHtml introuvable'); process.exit(1); }
}
// Les scripts de la page, dans l'ordre du manifeste (le groupe qui porte vrm-badge.js) : le panneau tel que Chrome le pose.
const MANIF = JSON.parse(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'manifest.json'), 'utf8'));
const GROUPE = (MANIF.content_scripts.find((c) => c.js.includes('vrm-badge.js')) || { js: ['vrm-ui.js', 'vrm-badge.js'] }).js;
const AVANT_BADGE = GROUPE.slice(0, GROUPE.indexOf('vrm-badge.js')), APRES_BADGE = GROUPE.slice(GROUPE.indexOf('vrm-badge.js') + 1);
const lireExt = (f) => fs.existsSync(path.join(EXT, f)) ? fs.readFileSync(path.join(EXT, f), 'utf8') : fs.existsSync(path.join(RACINE, 'vinted-sync-extension', f)) ? fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', f), 'utf8') : '';
const avecNom = (f) => lireExt(f) + '\n//# sourceURL=' + f;
const UI = AVANT_BADGE.map(avecNom), APRES = APRES_BADGE.map(avecNom);
BADGE += '\n//# sourceURL=vrm-badge.js';
const LOGO = fs.readFileSync(path.join(EXT, 'logo-vrm-96.png'));
const POLICE = fs.existsSync(path.join(EXT, 'inter-vrm.woff2')) ? fs.readFileSync(path.join(EXT, 'inter-vrm.woff2')) : null;
const SHOTS = process.env.SHOTS || '';
const FILM = process.env.FILM || '';
const IDLE_S = Number(process.env.IDLE_S || 60);

let ko = 0, ok = 0;
const rapport = [];
let dernierSigne = Date.now();
const dit = (bon, quoi, detail) => { dernierSigne = Date.now(); if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };
let nav = null;
const lancer = () => chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--disable-gpu', '--no-sandbox', '--no-proxy-server', '--renderer-process-limit=1', '--disable-site-isolation-trials', '--disable-dev-shm-usage', '--js-flags=--max-old-space-size=384'] });
// La machine des bancs est partagée : un navigateur tué faute de mémoire (« Target crashed ») rejoue la configuration, deux fois au plus.
const essaieConf = async (quoi, fn) => {
  for (let n = 1; n <= 6; n++) {
    const o = ok, k = ko, l = rapport.length;
    try { return await fn(); } catch (e) {
      if (/crashed|Target closed|has been closed|Timeout \d+ms exceeded/i.test(String(e && e.message)) && n < 6) { ok = o; ko = k; rapport.length = l; console.log(`  ⟳ ${quoi} : navigateur tué (mémoire de la machine), on rejoue (${n + 1}/6)`); try { await nav.close(); } catch (_) {} await new Promise((r) => setTimeout(r, 20000)); nav = await lancer(); dernierSigne = Date.now(); continue; }
      ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.stack || e).slice(0, 400)}`); return null;
    }
  }
};
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.stack || e).slice(0, 400)}`); return null; } };

const MIN = 60000, H = 3600000, J = 86400000, T0 = Date.now();
const MODELES = ['Nike Air Max 90 blanches', 'Adidas Samba OG noires', 'New Balance 550 crème', 'Puma Suede bleues', 'Asics Gel-Kayano 14 argent', 'Nike Dunk Low Panda'];
// Des vignettes dessinées (data:) : aucune image réelle, rien de joint au réseau.
const img = (c) => `https://images1.vinted.net/banc/${c}.jpg`;
const FAVS = Array.from({ length: 8 }, (_, k) => ({ id: 'n' + k, itemId: String(500 + k), pseudo: 'acheteur_' + k, titre: `${MODELES[k % 6]} ${38 + k}`, prix: 40 + k, offre: 36 + k, date: new Date(T0 - k * 37 * MIN).toISOString(), photo: '', cochable: true, texte: `Bonjour acheteur_${k}, une offre pour toi !` }));
const APERCU = { etat: 'pret', total: 8, nonProuves: 0, ecartes: 0, selection: FAVS.map((x) => x.id), liste: FAVS, tous: FAVS, max: 15,
  message: { versions: 1, offre: { mode: 'pct', valeur: 10, arrondi: false }, intervalleMinutes: 6, intervalleMaxMinutes: null, rythme: 'normal' }, reglages: { version: 1, message: 'Bonjour {pseudo}', pourcentage: 10, offreMode: 'pct' } };
const ANN = Array.from({ length: 10 }, (_, i) => ({ id: String(7000 + i), titre: `${MODELES[i % 6]} ${39 + (i % 6)}`, prix: 55 + i * 5, photo: img('a' + i), photos: [img('a' + i), img('b' + i), img('c' + i)], num: i === 3 ? '' : String(120 + i), jours: i * 3, favoris: i % 5, depuis: T0 - i * 3 * J,
  taille: String(39 + (i % 6)), marque: require('./_marque-banc.cjs')(MODELES[i % 6]), etat: 'Très bon état', vues: 30 + i * 7, description: 'Portées quelques fois, boîte d’origine.', mini: i % 2 ? 45 + i : null, achat: i === 0 ? 30 : null }));
const VEN = [['a_expedier', true], ['a_expedier', false], ['en_route', null], ['finalisee', null], ['annulee', null]].map(([etat, b], i) => ({ tx: String(91000000000 + i), conv: String(80000 + i), titre: `${MODELES[i]} 42`, prix: 60 + i * 10, photo: img('v' + i), date: T0 - i * 30 * H, etat, vendue: etat !== 'annulee', num: String(200 + i), bordereau: b }));
const MSG = Array.from({ length: 7 }, (_, i) => ({ conv: String(60000 + i), qui: 'acheteuse_' + i, texte: i === 0 ? 'Bonjour, elle est toujours disponible ?' : 'Merci, bonne journée !', at: T0 - (i * 3 + 1) * H, nonlu: i < 2, photo: img('m' + i) }));
const STATUTS = ['en_vente', 'en_vente', 'brouillon', 'masque', 'en_vente', 'reserve', 'vendu', 'en_vente', 'en_vente', 'brouillon'];
const TOUTES = ANN.map((x, i) => Object.assign({}, x, { statut: STATUTS[i] }));
VEN[0].transporteur = 'Chronopost'; VEN[0].transporteurCle = 'chronopost'; VEN[2].transporteur = 'Mondial Relay'; VEN[2].transporteurCle = 'mondialrelay';
VEN.forEach((x, i) => { x.statutVinted = ['Envoie le colis avant le 23 nov.', 'Bordereau en préparation', 'Colis en route vers l’acheteur', 'Commande finalisée', 'Commande annulée'][i]; });
MSG.forEach((x, i) => { if (i % 2 === 0) x.avatar = img('p' + i); });
// 5.478 : le DÉFAUT réel de la pause entre deux messages aux favoris (5.419, `RA_CADENCE_DEFAUT` du fond : 20–60 s).
const CADENCE = { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60, poses: [] };
// 5.410.4 : les réglages « comme Bleam » de CE compte, tels que le fond les rend (bleamDe : chaque section, éteinte sauf le bordereau).
const BLEAM = { bordereau: { actif: true, colissimo: 'relais' }, msgVente: { actif: false, textes: ['Merci pour ton achat, je prépare ton colis !', 'Merci beaucoup, le colis part vite.'] }, msgFinalise: { actif: false, textes: [] }, msgRelais: { actif: false, textes: [], heures: 24 }, msgEvaluation: { actif: false, textes: [], heures: 24 }, eval5: { actif: false, textes: [] },
  stockAuto: { actif: false, stock: { 12: 3 } }, cycle: { actif: false, strategie: 'anti', etapes: [{ apres: 7, action: 'baisse', pct: 10 }, { apres: 10, action: 'republier' }], repeter: 7, plafondPct: 20, ensuite: 0, rythme: { repub: { min: 5, max: 10 }, prix: { min: 5, max: 10 }, jours: [1, 2, 3, 4, 5], heureDebut: 9, heureFin: 21 } },
  favoris: { actif: false, noteMin: 0, parArticle: 0, periodeJours: 0, apresMin: 0, reecrireJours: 1 }, sauvegarde: { actif: false }, dressing: { actif: false, tri: 'recentes', filtre: 'toutes' } };
const AUTO = { bleam: BLEAM, sauvegarde: { at: Date.now() - 20 * 60000, n: 42 }, cadence: CADENCE, offres: { actif: true, minis: 12, refus: true }, favoris: { regle: true, versions: 3, rythme: 'normal', textes: ['Bonjour {pseudo}, une offre rien que pour toi.', 'Salut {pseudo} ! Je te fais un prix.', 'Hello {pseudo}, elle t’attend.'], auto: { actif: false, attenteMin: 10, attenteMax: 60, parJour: 30, parHeure: 12, heureDebut: 9, heureFin: 21 } }, paliers: { actif: true, paliers: [50, 80, 100], remiseMax: null, messages: 2 }, baisse: { actif: false, pct: 5, jours: 14 } };
const NOTIFS = { vu: T0 - 3 * H, liste: [{ p: 'vinted', c: '111', s: 'ventes', id: '91000000000', t: T0 - H }, { p: 'vinted', c: '111', s: 'codes', id: '91000000002:AB12', t: T0 - 2 * H }, { p: 'vinted', c: '111', s: 'messages', id: '60000@x', t: T0 - 5 * H }, { p: 'vinted', c: '111', s: 'refus', id: 'pause@1', q: 'pause', t: T0 - 2 * J }] };
const OFFRES = [{ conv: '60000', prix: 48, tx: '91000000009', oid: '777', item: '7001', titre: 'Adidas Samba OG noires 40', pseudo: 'acheteuse_0' }];
// « Retirée partout » tel que le fond le rend (`rpVue`) : les sites ouverts, une vente N° 121 vendue sur Vinted encore en ligne sur eBay.
const RETRAITS = { lu: T0 - 5 * MIN, n: 1, enRetard: 0, attente: {}, sites: ['vinted', 'ebay'], reglage: { vinted: true, ebay: true, leboncoin: false, vestiaire: false },
  lignes: [{ num: '121', venduSur: 'Vinted', sites: [{ site: 'ebay', etat: 'a-faire' }, { site: 'leboncoin', etat: 'attente' }] }] };
const LISTES = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_sophie' }, offres: OFFRES, retraits: RETRAITS,
  annonces: { lu: T0 - 20 * MIN, aConfirmer: false, total: ANN.length, liste: ANN, toutes: TOUTES, nTous: TOUTES.length, statuts: { en_vente: 5, brouillon: 2, masque: 1, reserve: 1, vendu: 1, a_confirmer: 0 } }, automatisations: AUTO, notifications: NOTIFS, ventes: { lu: T0 - 10 * MIN, total: VEN.length, liste: VEN }, messages: { lu: T0 - 5 * MIN, liste: MSG }, autres: null };
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.410.0', code: '5.410.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: { apercu: { at: T0 - MIN, etat: 'pret', total: 8 }, file: null } },
  secu: { niveau: 'ok', texte: 'Tout va bien sur ce compte' }, toutArrete: false,
  flux: { okAt: T0 - 3 * MIN }, liens: [{ cle: 'messages', libelle: 'Messages', url: 'https://www.vinted.fr/inbox' }], capteCoupe: false };
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO4eechAAUoApeWrujeAAAAAElFTkSuQmCC', 'base64');

async function ouvrir(nav, { scheme = 'light', largeur = 1512, hauteur = 900, mobile = false } = {}) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(60000);
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push((String(e) + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' ')).slice(0, 300)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/inter-vrm\.woff2/.test(u) && POLICE) return r.fulfill({ status: 200, contentType: 'font/woff2', body: POLICE });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff;font-family:sans-serif"><header style="height:64px;border-bottom:1px solid #ddd;padding:20px">Une page Vinted</header><main style="padding:20px;height:2000px">Annonces…</main></body></html>' });
  });
  await pg.goto('https://www.vinted.fr/catalog');
  await pg.evaluate(({ apres, e, js, ui, ap, L, mutation, teinte }) => {
    if (mutation) globalThis.__mutationRecree = true;
    window.__envoyes = []; window.open = () => null;
    const copie = (x) => JSON.parse(JSON.stringify(x));
    // Les écouteurs posés sur les éléments (avant tout script de l'extension) : combien sur les éléments PRÉSENTS du panneau.
    { const P = EventTarget.prototype, aj = P.addEventListener, re = P.removeEventListener, n = new WeakMap(), refs = [];
      P.addEventListener = function (t, f, o) { if (f && this instanceof Element) { if (!n.has(this)) refs.push(new WeakRef(this)); n.set(this, (n.get(this) || 0) + 1); } return aj.call(this, t, f, o); };
      P.removeEventListener = function (t, f, o) { if (f && this instanceof Element && n.get(this)) n.set(this, n.get(this) - 1); return re.call(this, t, f, o); };
      window.__ecouteurs = () => { const r = document.getElementById('vrm-badge'); const ra = r && r.shadowRoot; let k = 0; for (const w of refs) { const el = w.deref(); if (el && el.isConnected && (el === r || (ra && el.getRootNode() === ra))) k += n.get(el) || 0; } return k; }; }
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    // La teinte du panneau est celle choisie dans VRM (`vrmApparence`), pas celle du système : chaque configuration pose la sienne.
    const store = { vrmApparence: teinte }, ecoute = [];
    window.__tic = (cles) => { const ch = {}; for (const k of cles) ch[k] = { newValue: { at: Date.now() } }; for (const f of ecoute.slice()) { try { f(ch, 'local'); } catch (_) {} } };
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, cb) => {
          window.__envoyes.push(msg && msg.action);
          let rep = { ok: true };
          if (msg.action === 'etat') rep = copie(e);
          else if (msg.action === 'carteListes') rep = copie(L);
          else if (msg.action === 'comptesPanneau') rep = { ok: true, comptes: [{ site: 'vinted', id: '111', nom: 'shop_sophie' }, { site: 'vinted', id: '222', nom: 'atelier_paires' }] };
          else if (msg.action === 'offresCompte' && msg.quoi === 'risques-lire') rep = { ok: true, accepte: true };
          else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          else if (msg.action === 'favorisCarte' && msg.quoi === 'apercu') rep = { ok: true, uid: '111', apercu: copie(ap) };
          else if (msg.action === 'commeBleamLire') rep = { ok: true, reglages: { methode: 'formulaire', favoris: true, messageLot: 'Bonjour {username}', offreMin: 8, offreMax: 15 }, onglet: null };
          else if (msg.action === 'panneauGarde') rep = null;
          // Le journal de l'IA (`iaJournalHtml9`), INVENTÉ : un message aux favoris envoyé, un préparé, une réponse, un prix.
          else if (msg.action === 'iaJournal') { const t = Date.now(); rep = { ok: true, depuis: new Date(t - 20 * 86400000).toISOString(), l: [
            { at: t - 40 * 60000, s: 'favori', q: 'acheteur_1', t: 'Nike Air Max 90 blanches 39', p: 'Bonjour acheteur_1, une offre rien que pour toi !', i: 'envoye', iAt: t - 30 * 60000 },
            { at: t - 70 * 60000, s: 'favori', q: 'acheteur_2', t: 'Adidas Samba OG noires 40', p: 'Salut acheteur_2 ! Je te fais un prix.' },
            { at: t - 3 * 3600000, s: 'reponse', q: 'acheteuse_0', t: 'Puma Suede bleues 42', p: 'Bonjour, oui elle est toujours disponible.', i: 'envoye', iAt: t - 3 * 3600000 + 60000 },
            { at: t - 26 * 3600000, s: 'prix', a: 'num:121', e: [['prix', 62], ['min', 55], ['max', 70], ['raison', 'Trois ventes proches']] }] }; }
          else if (msg.action === 'fileLire' || msg.action === 'pubListe') rep = { ok: true, liste: [] };
          else if (msg.action === 'cloudVue') rep = { ok: true, lignes: [] };
          setTimeout(() => cb && cb(rep), 5);
        } },
      storage: { local: {
        get: (k, cb) => { const ks = k == null ? Object.keys(store) : Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k); const v = {}; for (const x of ks) if (x in store) v[x] = copie(store[x]); if (cb) setTimeout(() => cb(v), 0); return Promise.resolve(v); },
        set: (o, cb) => { const ch = {}; for (const [k, v] of Object.entries(o || {})) { const a = JSON.stringify(store[k]), b = JSON.stringify(v); store[k] = copie(v); if (a !== b) ch[k] = { newValue: copie(v) }; } if (cb) setTimeout(cb, 0); if (Object.keys(ch).length) setTimeout(() => { for (const f of ecoute.slice()) { try { f(ch, 'local'); } catch (_) {} } }, 0); return Promise.resolve(); },
        remove: (k, cb) => { for (const x of [].concat(k)) delete store[x]; if (cb) setTimeout(cb, 0); return Promise.resolve(); } },
        onChanged: { addListener(f) { ecoute.push(f); } } },
    };
    for (const code of ui) { const u = document.createElement('script'); u.textContent = code; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
    for (const code of apres) { const s2 = document.createElement('script'); s2.textContent = code; document.documentElement.appendChild(s2); }
  }, { apres: APRES, e: ETAT, js: BADGE, ui: UI, ap: APERCU, L: LISTES, mutation: process.env.MUTATION === 'recree', teinte: scheme === 'light' ? 'clair' : 'sombre' });
  await pg.waitForTimeout(400);
  await pg.evaluate(MESURE);
  return { ctx, pg, erreurs };
}

// La mesure, DANS la page : tout ce qui se touche (boutons, liens, onglets, champs, résumés) et les compteurs, relevés à
// chaque image ; un élément est suivi par sa SIGNATURE (balise, attributs data-*, texte sans chiffres, rang) pour qu'un
// élément recréé soit comparé à celui qu'il remplace.
function MESURE() {
  const R = () => document.getElementById('vrm-badge').shadowRoot;
  const st = window.__st = { partis: [], cls: 0, shifts: [], retires: 0, ajoutes: 0, exemples: [], base: null, depl: 0, deplEx: '', clign: 0, clignEx: '', actif: false };
  new PerformanceObserver((l) => { for (const x of l.getEntries()) { st.cls += x.value; if (st.shifts.length < 8) st.shifts.push(+x.value.toFixed(4) + ':' + (x.sources || []).map((s) => (s.node ? (s.node.className || s.node.nodeName || '').toString().slice(0, 24) : '?') + '@' + Math.round(s.previousRect.y) + '→' + Math.round(s.currentRect.y) + ',' + Math.round(s.previousRect.x) + '→' + Math.round(s.currentRect.x) + ' h' + Math.round(s.previousRect.height) + '→' + Math.round(s.currentRect.height)).join('+')); } }).observe({ type: 'layout-shift' });
  const nomEl = (n) => (n.tagName || '').toLowerCase() + (n.className && typeof n.className === 'string' ? '.' + n.className.split(/\s+/).slice(0, 2).join('.') : '') + Array.from(n.attributes || []).filter((a) => /^data-/.test(a.name)).slice(0, 2).map((a) => `[${a.name}]`).join('');
  new MutationObserver((ms) => { if (!st.actif) return; for (const m of ms) { for (const n of m.removedNodes) if (n.nodeType === 1) st.partis.push([n, nomEl(m.target) + ' ⊖ ' + nomEl(n)]); for (const n of m.addedNodes) if (n.nodeType === 1) st.ajoutes += 1 + n.querySelectorAll('*').length; } }).observe(R(), { childList: true, subtree: true });
  const vis = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth; };
  const SEL = 'button, a[href], [role="tab"], [role="button"], input, select, textarea, summary, [data-onglet-b], .tu6 b, .nb6, .pastille6, [data-n]';
  window.__releve = () => {
    const m = new Map(), vus = {};
    for (const el of R().querySelectorAll(SEL)) {
      if (!vis(el)) continue;
      const sig = nomEl(el) + '|' + Array.from(el.attributes).filter((a) => /^data-|^aria-label$|^name$|^type$/.test(a.name)).map((a) => a.name + '=' + a.value.replace(/\d/g, '#')).sort().join(',') + '|' + (el.textContent || '').replace(/\d/g, '#').replace(/\s+/g, ' ').trim().slice(0, 30);
      const k = sig + '#' + (vus[sig] = (vus[sig] || 0) + 1);
      const b = el.getBoundingClientRect();
      m.set(k, { x: b.left, y: b.top, w: b.width, h: b.height });
    }
    return m;
  };
  const tour = () => {
    if (st.actif && st.base) {
      const m = window.__releve();
      for (const [k, a] of st.base) {
        const b = m.get(k);
        if (!b) { st.manque = st.manque || new Set(); st.manque.add(k); continue; }
        if (st.manque && st.manque.has(k)) { st.manque.delete(k); st.clign++; if (!st.clignEx) st.clignEx = k.slice(0, 90); }
        const d = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.w - b.w), Math.abs(a.h - b.h));
        if (d > st.depl) { st.depl = d; st.deplEx = k.slice(0, 90) + ` (${Math.round(d)} px)`; }
      }
    }
    requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
  window.__debut = () => { st.cls = 0; st.shifts = []; st.retires = 0; st.ajoutes = 0; st.exemples = []; st.partis = []; st.depl = 0; st.deplEx = ''; st.clign = 0; st.clignEx = ''; st.manque = null; st.nEnv = window.__envoyes.length; st.base = window.__releve(); st.actif = true; };
  window.__fin = () => { st.actif = false; const vus = new Set(); for (const [n, ex] of st.partis) { if (n.isConnected || vus.has(n)) continue; vus.add(n); st.retires += 1 + n.querySelectorAll('*').length; if (st.exemples.length < 6) st.exemples.push(ex); } st.partis = []; const r = { cls: +st.cls.toFixed(4), shifts: st.shifts, retires: st.retires, ajoutes: st.ajoutes, exemples: st.exemples, depl: +st.depl.toFixed(2), deplEx: st.deplEx, clign: st.clign, clignEx: st.clignEx, suivis: st.base ? st.base.size : 0, messages: (() => { const c = {}; for (const a of window.__envoyes.slice(st.nEnv)) c[a] = (c[a] || 0) + 1; return c; })() }; return r; };
  window.__chemin = (el) => { const r = R(), c = []; while (el && el !== r) { const p = el.parentNode; c.unshift(Array.prototype.indexOf.call(p.children || p.childNodes, el)); el = p; } return c; };
  window.__par = (c) => { let el = R(); for (const i of c) { el = el && (el.children || el.childNodes)[i]; } return el || null; };
  window.__cls = () => { const v = st.cls; st.cls = 0; const s = st.shifts; st.shifts = []; return { cls: +v.toFixed(4), shifts: s }; };
  window.__defil = (poser) => { const c = R().querySelector('.corps6'); if (!c) return null; if (poser) c.scrollTop = Math.min(240, c.scrollHeight - c.clientHeight); return { t: Math.round(c.scrollTop), max: c.scrollHeight - c.clientHeight }; };
}

const toucher = async (pg, sel, mobile) => {
  const b = await pg.evaluate((s) => { const el = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (!el) return null; el.scrollIntoView({ block: 'nearest' }); const x = el.getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; }, sel);
  if (!b) return false;
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  return true;
};
// Le tic normal du moteur : un lot capté (`vrmFlux` ⇒ rafraîchi au plus toutes les 1,5 s), puis le retour sur l'onglet.
const tic = async (pg) => { await pg.evaluate(() => window.__tic(['vrmFlux'])); await pg.waitForTimeout(1900); };

(async () => {
  nav = await lancer();
  // Le chien de garde : un navigateur dont les processus ont été tués ne répond plus jamais (Playwright attend sans fin).
  //    240 s sans un seul résultat ⇒ il est tué, la configuration est rejouée (essaieConf).
  const chien = setInterval(() => { if (Date.now() - dernierSigne > 240000) { dernierSigne = Date.now(); console.log('  ⟳ navigateur muet depuis 240 s : arrêté'); try { nav.process().kill('SIGKILL'); } catch (_) {} } }, 10000);
  const CONFIGS = (process.env.CONFIGS || '1512-dark,1512-light,390-dark,390-light').split(',');
  try {
    for (const [ci, conf] of CONFIGS.entries()) {
      const [lg, scheme] = conf.split('-'); const largeur = Number(lg), mobile = largeur < 600, hauteur = mobile ? 844 : 900;
      const T = `${largeur} ${scheme}`;
      console.log(`\n${T}`);
      await essaieConf(T, async () => {
        const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile });
        const pg = t.pg;
        let cdp = null, nFilm = 0;
        if (FILM && ci === 0) {
          fs.mkdirSync(FILM, { recursive: true });
          cdp = await pg.context().newCDPSession(pg);
          cdp.on('Page.screencastFrame', async (f) => { try { nFilm++; fs.writeFileSync(path.join(FILM, `${String(nFilm).padStart(4, '0')}.jpg`), Buffer.from(f.data, 'base64')); await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (_) {} });
          await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 55, maxWidth: 1000, maxHeight: 700, everyNthFrame: 2 });
        }
        if (process.env.SONDE) { for (let i = 0; i < 12; i++) { const m = await pg.evaluate(() => { const c = {}; for (const a of window.__envoyes) c[a] = (c[a] || 0) + 1; return [performance.memory.usedJSHeapSize >> 20, window.__envoyes.length, JSON.stringify(c).slice(0, 300)]; }); console.log('    sonde', i, JSON.stringify(m)); await pg.waitForTimeout(2500); if (i === 3) { const b0 = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + 20, y: x.top + 20 }; }); await pg.mouse.click(b0.x, b0.y); } } }
        // Ouvrir le panneau (le logo).
        await pg.evaluate(() => window.__cls());
        const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
        if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
        await pg.waitForTimeout(1200);
        const ouverture = await pg.evaluate(() => window.__cls());
        dit(ouverture.cls <= 0.01, `${T} · ouverture du panneau : layout-shift ${ouverture.cls} ≤ 0,01`, JSON.stringify(ouverture.shifts));
        const ecrans = await pg.evaluate((mobile) => { const r = document.getElementById('vrm-badge').shadowRoot; const l = Array.from(r.querySelectorAll('.side6 [data-onglet-b]')).map((x) => x.getAttribute('data-onglet-b')); return Array.from(new Set(l)); }, mobile);
        // Au téléphone, les écrans de « Plus » : on ouvre la feuille pour les lister.
        let plus = [];
        if (mobile && await pg.evaluate(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-vx-plus]'))) {
          await toucher(pg, '[data-vx-plus]', mobile); await pg.waitForTimeout(500);
          plus = await pg.evaluate(() => Array.from(document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-vx-plus-feuille] [data-onglet-b]')).map((x) => x.getAttribute('data-onglet-b')));
          await toucher(pg, '[data-vx-plus]', mobile); await pg.waitForTimeout(500);
        }
        const tous = Array.from(new Set([...ecrans, ...plus])).filter((k) => k !== 'accueil').concat(['accueil']);
        console.log(`  écrans : ${tous.join(', ')}`);
        for (const k of tous.filter((x) => !process.env.ECRANS || process.env.ECRANS.split(',').includes(x))) {
          await pg.evaluate(() => window.__cls());
          if (plus.includes(k) && !ecrans.includes(k)) { await toucher(pg, '[data-vx-plus]', mobile); await pg.waitForTimeout(400); }
          const touche = await toucher(pg, `.side6 [data-onglet-b="${k}"]`, mobile);
          if (!touche) { dit(false, `${T} · ${k} : onglet introuvable`); continue; }
          await pg.waitForTimeout(1400);
          const n = await pg.evaluate(() => window.__cls());
          const ligne = { conf: T, ecran: k, navCls: n.cls };
          if (SHOTS && (k === 'annonces' || k === 'accueil' || k === 'ventes' || k === 'activite')) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `stable-${k}-${largeur}-${scheme}.jpg`), type: 'jpeg', quality: 70 }); }
          // R : deux tics à données égales, la liste défilée.
          const d0 = await pg.evaluate(() => window.__defil(true));
          await pg.waitForTimeout(250);
          const dAvant = await pg.evaluate(() => window.__defil(false));
          await pg.evaluate(() => window.__debut());
          await tic(pg); await tic(pg);
          await pg.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
          await pg.waitForTimeout(600);
          const r = await pg.evaluate(() => window.__fin());
          const dApres = await pg.evaluate(() => window.__defil(false));
          Object.assign(ligne, { recrees: r.retires, depl: r.depl, clign: r.clign, cls: r.cls, defil: dAvant && dApres ? [dAvant.t, dApres.t] : null });
          rapport.push(ligne);
          const nom = `${T} · ${k}`;
          dit(n.cls <= 0.01, `${nom} · navigation : layout-shift ${n.cls} ≤ 0,01`, JSON.stringify(n.shifts));
          dit(r.retires === 0, `${nom} · tic à données égales : aucun élément recréé (${r.retires})`, JSON.stringify(r.exemples));
          dit(r.depl <= 1, `${nom} · tic : rien ne bouge de plus de 1 px (${r.depl} px, ${r.suivis} suivis)`, r.deplEx);
          dit(r.clign === 0, `${nom} · tic : aucun bouton ne disparaît puis revient (${r.clign})`, r.clignEx);
          dit(r.cls === 0, `${nom} · tic : layout-shift ${r.cls}`, JSON.stringify(r.shifts));
          if (dAvant && dAvant.max > 40) dit(Math.abs(dApres.t - dAvant.t) <= 1, `${nom} · tic : la liste reste défilée (${dAvant.t} ⇒ ${dApres.t})`);
          void d0;
          // A : L'APPUI LUI-MÊME (Julien : « quand j'appuie sur les boutons, ils se déplacent, de gauche à droite, de haut en bas »).
          //     Chaque bouton visible (au plus APPUIS par écran) : survolé, enfoncé, relevé, relâché sur place — le clic est arrêté à la
          //     fenêtre avant d'atteindre le panneau (rien ne change). Le bouton ET ses voisins de rangée ne bougent pas de plus de 1 px.
          const appuis = await pg.evaluate((max) => {
            const r = document.getElementById('vrm-badge').shadowRoot, l = [];
            const cands = Array.from(r.querySelectorAll('.carte button, .carte [role="button"], .carte a[href], .carte summary')).filter((b) => { const x = b.getBoundingClientRect(); if (!(x.width > 0 && x.height > 0 && x.top >= 0 && x.bottom <= innerHeight && x.left >= 0 && x.right <= innerWidth)) return false; const h = r.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2); return h && (h === b || b.contains(h)); });
                        return cands.slice(0, max).map((b) => { const x = b.getBoundingClientRect(); return { i: window.__chemin(b), x: x.left + x.width / 2, y: x.top + x.height / 2, nom: (b.getAttribute('aria-label') || b.textContent || b.className || '').replace(/\s+/g, ' ').trim().slice(0, 28) }; });
          }, Number(process.env.APPUIS != null ? process.env.APPUIS : 20));
          const boites = (i) => pg.evaluate((i) => { const r = document.getElementById('vrm-badge').shadowRoot; const b = window.__par(i); if (!b || !b.getBoundingClientRect) return null; const rangee = Array.from((b.parentElement || b).children).filter((x) => x.matches('button, a, [role="button"], summary, input, select')); const bx = (e) => { const x = e.getBoundingClientRect(); return [x.left, x.top, x.width, x.height]; }; return [bx(b), ...rangee.filter((x) => x !== b).map(bx)]; }, i);
          let pire = { d: 0, nom: '' };
          await pg.evaluate(() => { if (!window.__bloque) { window.__bloque = (e) => { if (window.__bloquer) { e.preventDefault(); e.stopImmediatePropagation(); } }; for (const t of ['click', 'dragstart', 'auxclick', 'dblclick']) window.addEventListener(t, window.__bloque, true); } window.__bloquer = true; });
          for (const a of appuis) {
            dernierSigne = Date.now();
            if (process.env.DEBUG) console.log('    appui', a.nom, JSON.stringify(await pg.evaluate(() => [performance.memory.usedJSHeapSize >> 20, document.getElementById('vrm-badge').shadowRoot.querySelectorAll('*').length])));
            const avant = await boites(a.i); if (!avant) continue;
            await pg.mouse.move(a.x, a.y); await pg.waitForTimeout(60);
            const survol = await boites(a.i);
            await pg.mouse.down(); await pg.waitForTimeout(140);
            const pendant = await boites(a.i);
            await pg.mouse.up(); await pg.waitForTimeout(80);   // relâché SUR place : le clic est arrêté avant le panneau (aucun effet), jamais un glisser
            for (const [quand, b2] of [['survol', survol], ['appui', pendant]]) {
              if (!b2) continue;
              for (let j = 0; j < Math.min(avant.length, b2.length); j++) for (let q = 0; q < 4; q++) { const d = Math.abs(avant[j][q] - b2[j][q]); if (d > pire.d) pire = { d, nom: `« ${a.nom} » ${quand}${j ? ' (voisin ' + j + ')' : ''}` }; }
            }
          }
          await pg.evaluate(() => { window.__bloquer = false; });
          ligne.appui = +pire.d.toFixed(2);
          dit(pire.d <= 1, `${nom} · appui sur ${appuis.length} boutons : ni le bouton ni sa rangée ne bougent (${pire.d.toFixed(2)} px)`, pire.nom);
          // C : le CLIC sur un bouton qui reste (filtre, onglet de segment, case pressée) : sa rangée reste en place.
          if (SHOTS && process.env.DEBUG) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `avant-bascule-${k}-${largeur}-${scheme}.jpg`), type: 'jpeg', quality: 60 }); }
          const bascules = await pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const c = r.querySelector('.corps6'); if (c) c.scrollTop = 0; return Array.from(r.querySelectorAll('.corps6 [aria-pressed]:not(.rang), .corps6 [role="tab"]')).filter((b) => { const x = b.getBoundingClientRect(); if (!(x.width > 0 && x.top >= 0 && x.bottom <= innerHeight && x.left >= 0 && x.right <= innerWidth)) return false; const h = r.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2); return h && (h === b || b.contains(h)); }).slice(0, 4).map((b) => { const x = b.getBoundingClientRect(); return { pk: Array.from(b.parentElement.children).map((e) => e.tagName + '.' + (e.className || '') + '[' + (e.getAttribute('data-msg-f') || '') + ']').join(' '), p: window.__chemin(b.parentElement), x: x.left + x.width / 2, y: x.top + x.height / 2, nom: b.textContent.replace(/\s+/g, ' ').trim().slice(0, 24) }; }); });
          let pireC = { d: 0, nom: '' };
          for (const bq of bascules) {
            const rang = () => pg.evaluate((c) => Array.from((window.__par(c) || { children: [] }).children).map((e) => { const x = e.getBoundingClientRect(); return [x.left, x.top, x.width, x.height]; }), bq.p);
            const r0 = await rang();
            await pg.mouse.move(bq.x, bq.y); await pg.mouse.click(bq.x, bq.y); await pg.waitForTimeout(500);
            const r1 = await rang();
            if (SHOTS && process.env.DEBUG) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `bascule-${k}-${largeur}-${scheme}-${bq.nom.replace(/[^a-z0-9]+/gi, '_').slice(0, 16)}.jpg`), type: 'jpeg', quality: 60 }); }
            if (r0.length === r1.length) for (let j = 0; j < r0.length; j++) for (let q = 0; q < 4; q++) { const d = Math.abs(r0[j][q] - r1[j][q]); if (d > pireC.d) pireC = { d, nom: `« ${bq.nom} » (élément ${j} de ${bq.pk.slice(0, 160)} ; ${JSON.stringify(r0[j])} ⇒ ${JSON.stringify(r1[j])})` }; }
            await pg.mouse.click(bq.x, bq.y); await pg.waitForTimeout(400);   // remis comme avant
          }
          ligne.bascule = +pireC.d.toFixed(2);
          if (bascules.length) dit(pireC.d <= 1, `${nom} · clic sur ${bascules.length} filtres ou segments : la rangée ne bouge pas (${pireC.d.toFixed(2)} px)`, pireC.nom);
        }
        // I : repos avec un tic toutes les 5 s.
        const idle = ci === 0 ? IDLE_S : Math.min(IDLE_S, 10);
        await toucher(pg, '.side6 [data-onglet-b="accueil"]', mobile);
        await pg.waitForTimeout(1200);
        await pg.evaluate(() => window.__defil(true)); await pg.waitForTimeout(200);
        const dI = await pg.evaluate(() => window.__defil(false));
        const e0 = await pg.evaluate(() => window.__ecouteurs());
        await pg.evaluate(() => window.__debut());
        for (let s = 0; s < idle; s += 5) { dernierSigne = Date.now(); await pg.evaluate(() => window.__tic(['vrmFlux'])); await pg.waitForTimeout(5000); }
        const ri = await pg.evaluate(() => window.__fin());
        const e1 = await pg.evaluate(() => window.__ecouteurs());
        const dI2 = await pg.evaluate(() => window.__defil(false));
        console.log('  messages au fond pendant le repos : ' + JSON.stringify(ri.messages));
        rapport.push({ conf: T, ecran: `repos ${idle} s`, ecouteurs: [e0, e1], recrees: ri.retires, depl: ri.depl, clign: ri.clign, cls: ri.cls, defil: dI && dI2 ? [dI.t, dI2.t] : null });
        dit(ri.retires === 0 && ri.depl <= 1 && ri.clign === 0 && ri.cls === 0, `${T} · repos ${idle} s (un tic toutes les 5 s) : ${ri.retires} recréés, ${ri.depl} px, ${ri.clign} clignotements, CLS ${ri.cls}`, JSON.stringify([ri.exemples, ri.deplEx, ri.clignEx]));
        if (dI && dI.max > 40) dit(Math.abs(dI2.t - dI.t) <= 1, `${T} · repos : la liste reste défilée (${dI.t} ⇒ ${dI2.t})`);
        dit(e1 === e0 && e0 > 0, `${T} · repos : les écouteurs du panneau ne s'empilent pas (${e0} ⇒ ${e1})`);
        // U : « Mis à jour » touché PENDANT un rendu (souris enfoncée avant le tic, relâchée après) : la relecture part UNE fois.
        if (!mobile) {
          const m = await pg.evaluate(() => { const el = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-vx-maj]'); if (!el) return null; const x = el.getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
          if (m) {
            const compte = () => pg.evaluate(() => window.__envoyes.filter((a) => a === 'relireVinted').length);
            // D'abord un clic ordinaire (aucun rendu pendant) : ce qu'UN clic envoie (la relecture a deux temps).
            const a0 = await compte(); await pg.mouse.move(m.x, m.y); await pg.mouse.click(m.x, m.y); await pg.waitForTimeout(1500); const unClic = (await compte()) - a0;
            await pg.waitForTimeout(1500);
            const n0 = await compte();
            await pg.mouse.move(m.x, m.y); await pg.mouse.down();
            await pg.evaluate(() => window.__tic(['vrmFlux'])); await pg.waitForTimeout(1900);
            await pg.mouse.up(); await pg.waitForTimeout(900);
            const n1 = await compte();
            dit(unClic > 0 && n1 - n0 === unClic, `${T} · « Mis à jour » enfoncé pendant un rendu : le clic part exactement une fois (${n1 - n0} envoi(s), un clic ordinaire : ${unClic})`);
          }
        }
        // P : un appui TENU pendant un tic, relâché après : le clic arrive (le bouton n'a pas été remplacé sous le doigt).
        if (!mobile) {
          const cible = await pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const el = r.querySelector('.side6 [data-onglet-b="ventes"]'); const x = el.getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
          await pg.mouse.move(cible.x, cible.y); await pg.mouse.down();
          await pg.evaluate(() => window.__tic(['vrmFlux'])); await pg.waitForTimeout(1900);
          await pg.mouse.up(); await pg.waitForTimeout(700);
          const page = await pg.evaluate(() => { const v = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-vx]'); return v && v.getAttribute('data-page'); });
          dit(page === 'ventes', `${T} · appui tenu pendant un tic sur « Ventes », relâché après : le clic arrive (page ${page})`);
        }
        if (cdp) { await cdp.send('Page.stopScreencast'); console.log(`  film : ${nFilm} images dans ${FILM}`); }
        // La page « Retirée partout » (Automatisations), une capture APRÈS les mesures : une rangée par site ouvert (Vinted, eBay).
        if (SHOTS) {
          // (une capture seulement : des clics de programme, les mesures sont finies)
          const clic = (sel) => pg.evaluate((s) => { const el = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (el) el.click(); return !!el; }, sel);
          await clic('.side6 [data-onglet-b="automatisations"]'); await pg.waitForTimeout(900);
          const r = await clic('[data-auto-choix="retirer"], [data-auto-rangee="retirer"] button'); await pg.waitForTimeout(900);
          const sites = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-rp-reglages]'); return x ? x.getAttribute('data-rp-reglages') : null; });
          console.log(`  Retirée partout : ${r ? 'ouverte' : 'introuvable'}, sites ${sites}`);
          await pg.screenshot({ path: path.join(SHOTS, `stable-retirer-${largeur}-${scheme}.jpg`), type: 'jpeg', quality: 70 });
        }
        dit(t.erreurs.length === 0, `${T} · aucune erreur de page`, t.erreurs.slice(0, 3).join(' | '));
        await t.ctx.close();
      });
    }
  } finally { clearInterval(chien); try { await nav.close(); } catch (_) {} }
  console.log('\nRÉSUMÉ par écran (navigation CLS · recréés · déplacement px · clignotements · CLS au tic · défilement)');
  for (const l of rapport) console.log(`  ${l.conf.padEnd(11)} ${String(l.ecran).padEnd(16)} nav ${String(l.navCls ?? '-').padEnd(7)} recréés ${String(l.recrees).padEnd(6)} ${String(l.depl).padEnd(6)} px  clign ${l.clign}  cls ${l.cls}  défil ${l.defil ? l.defil.join('→') : '-'}  appui ${l.appui ?? '-'} px  bascule ${l.bascule ?? '-'} px`);
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(rapport, null, 1));
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
