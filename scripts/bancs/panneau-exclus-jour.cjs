// ════════════════════════════════════════════════════════════════════════
//  BANC « EXCLURE UN MEMBRE : TOUJOURS OU AUJOURD'HUI » (30 déc.) — le VRAI vrm-badge.js + vrm-ui.js dans une page de vinted.fr
//  (faux `chrome` : il répond ce que dirait le fond, lui-même EXÉCUTÉ par audit-exclusion-jour). 1440 et 390 px, clair et sombre :
//   · Paramètres → Membres exclus : le curseur dans le champ, SANS rien taper ⇒ la liste des membres qui ont aimé récemment,
//     du plus récent au plus ancien, chaque ligne : photo, @pseudo, l'article · « il y a 2 h » ;
//   · taper filtre ; toucher un membre ⇒ deux choix « Toujours » / « Aujourd'hui seulement » (≥ 44 px), Annuler ⇒ rien n'est envoyé ;
//   · « Aujourd'hui seulement » ⇒ le fond reçoit `duree: 'jour'` ; la liste des exclus le montre « Jusqu'à 00:00 » ; Réintégrer reste ;
//   · favoris jamais lus ⇒ UNE ligne qui le dit ; rien ne déborde, aucune erreur.
//  Captures : BANC_CAPTURES/panneau-exclus-jour (ou EXCLUS_CAPTURES=<dossier> : exclus-<étape>-<largeur>-<thème>.png). À REGARDER.
//  Tout est inventé. Mutation : BANC_EXT=<copie de l'extension> ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.existsSync(path.join(EXT, 'vrm-ui.js')) ? fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8') : '';
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'panneau-exclus-jour') : path.join(__dirname, 'captures', 'panneau-exclus-jour');

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.message).slice(0, 220)}`); return null; } };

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
const CADENCE = { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 40, pauseMax: 90, poses: [] };
// 5.410.4 : les réglages « comme Bleam » de CE compte, tels que le fond les rend (bleamDe : chaque section, éteinte sauf le bordereau).
const BLEAM = { bordereau: { actif: true, colissimo: 'relais' }, msgVente: { actif: false, textes: ['Merci pour ton achat, je prépare ton colis !', 'Merci beaucoup, le colis part vite.'] }, msgFinalise: { actif: false, textes: [] }, msgRelais: { actif: false, textes: [], heures: 24 }, msgEvaluation: { actif: false, textes: [], heures: 24 }, eval5: { actif: false, textes: [] },
  stockAuto: { actif: false, stock: { 12: 3 } }, cycle: { actif: false, strategie: 'anti', etapes: [{ apres: 7, action: 'baisse', pct: 10 }, { apres: 10, action: 'republier' }], repeter: 7, plafondPct: 20, ensuite: 0, rythme: { repub: { min: 5, max: 10 }, prix: { min: 5, max: 10 }, jours: [1, 2, 3, 4, 5], heureDebut: 9, heureFin: 21 } },
  favoris: { actif: false, noteMin: 0, parArticle: 0, periodeJours: 0, apresMin: 0, reecrireJours: 1 }, sauvegarde: { actif: false }, dressing: { actif: false, tri: 'recentes', filtre: 'toutes' } };
const AUTO = { bleam: BLEAM, sauvegarde: { at: Date.now() - 20 * 60000, n: 42 }, cadence: CADENCE, offres: { actif: true, minis: 12, refus: true }, favoris: { regle: true, versions: 3, rythme: 'normal', textes: ['Bonjour {pseudo}, une offre rien que pour toi.', 'Salut {pseudo} ! Je te fais un prix.', 'Hello {pseudo}, elle t’attend.'], auto: { actif: false, attenteMin: 10, attenteMax: 60, parJour: 30, parHeure: 12, heureDebut: 9, heureFin: 21 } }, paliers: { actif: true, paliers: [50, 80, 100], remiseMax: null, messages: 2 }, baisse: { actif: false, pct: 5, jours: 14 } };
const NOTIFS = { vu: T0 - 3 * H, liste: [{ p: 'vinted', c: '111', s: 'ventes', id: '91000000000', t: T0 - H }, { p: 'vinted', c: '111', s: 'codes', id: '91000000002:AB12', t: T0 - 2 * H }, { p: 'vinted', c: '111', s: 'messages', id: '60000@x', t: T0 - 5 * H }, { p: 'vinted', c: '111', s: 'refus', id: 'pause@1', q: 'pause', t: T0 - 2 * J }] };
const OFFRES = [{ conv: '60000', prix: 48, tx: '91000000009', oid: '777', item: '7001', titre: 'Adidas Samba OG noires 40', pseudo: 'acheteuse_0' }];
const LISTES = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_sophie' }, offres: OFFRES,
  annonces: { lu: T0 - 20 * MIN, aConfirmer: false, total: ANN.length, liste: ANN, toutes: TOUTES, nTous: TOUTES.length, statuts: { en_vente: 5, brouillon: 2, masque: 1, reserve: 1, vendu: 1, a_confirmer: 0 } }, automatisations: AUTO, notifications: NOTIFS, ventes: { lu: T0 - 10 * MIN, total: VEN.length, liste: VEN }, messages: { lu: T0 - 5 * MIN, liste: MSG }, autres: null };
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.410.0', code: '5.410.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', semaine: { uid: '111', jours: 14, messages: 6, republications: 3, ventes: 11, apres: 4, aVerifier: 1, auMoins: true, apresAuMoins: true }, jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: { apercu: { at: T0 - MIN, etat: 'pret', total: 8 }, file: null } },
  secu: { niveau: 'ok', texte: 'Tout va bien sur ce compte' }, toutArrete: false,
  flux: { okAt: T0 - 3 * MIN }, liens: [{ cle: 'messages', libelle: 'Messages', url: 'https://www.vinted.fr/inbox' }], capteCoupe: false };
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO4eechAAUoApeWrujeAAAAAElFTkSuQmCC', 'base64');

async function ouvrir(nav, { scheme = 'light', largeur = 1512, hauteur = 900, mobile = false, orion = false, L = LISTES, url = 'https://www.vinted.fr/catalog', E = null, mocks = null } = {}) {
  // Orion (iPhone) : le moteur WebKit n'est pas installé ici ; on joue Chromium avec l'agent et l'écran d'Orion sur iPhone.
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, process.env.BANC_ECHELLE ? { deviceScaleFactor: Number(process.env.BANC_ECHELLE) } : {},   // BANC_ECHELLE=2 : captures à 2x (à montrer)
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}, orion ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 Orion/1.0' } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff;font-family:sans-serif"><header style="height:64px;border-bottom:1px solid #ddd;padding:20px">Une page Vinted</header><main style="padding:20px;height:2000px">Annonces…</main></body></html>' });
  });
  await pg.goto(url);
  if (mocks) await pg.evaluate((m) => { window.__lbcOff = m.lbc || null; window.__vcOff = m.vc || null; }, mocks);
  await pg.evaluate(({ e, js, ui, ap, L }) => {
    window.__exclus = [{ site: 'vinted', id: '4242', le: '2026-12-20T10:00:00.000Z' }, { site: 'vinted', id: '777', compte: '111', le: '2026-12-21T10:00:00.000Z' }];
    window.__envoyes = []; window.__ouverts = []; const ouvrirVrai = window.open; window.open = (u) => { window.__ouverts.push(String(u)); return null; };
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, cb) => {
          window.__envoyes.push(copie(msg));
          let rep = { ok: true };
          if (msg.action === 'etat') rep = copie(e);
          // 30 déc. : la liste déroulante (le fond, lui, est EXÉCUTÉ par audit-exclusion-jour J4/J5).
          else if (msg.action === 'favorisMembres') { const q = String(msg.q || '').toLowerCase(); const l = window.__membres === null ? null : window.__membres.filter((m) => !q || m.pseudo.toLowerCase().includes(q)); rep = l ? { ok: true, l: copie(l), total: window.__membres.length } : { ok: false, code: 'lecture' }; }
          else if (msg.action === 'exclureMembre' && msg.source === 'membre') { if (msg.duree !== 'jour' && msg.duree !== 'toujours') rep = { ok: false, code: 'duree', raison: 'Choisis.' }; else { window.__exclus.unshift(Object.assign({ site: 'vinted', id: msg.membre, pseudo: (window.__membres.find((m) => m.id === msg.membre) || {}).pseudo }, msg.duree === 'jour' ? { jusqua: window.__minuit } : {})); rep = { ok: true, membre: msg.membre, portee: 'tous' }; } }
          // 23 déc. (5.779) : la liste des membres exclus et « Exclure » (le fond, lui, est EXÉCUTÉ par audit-exclusion-membre E12).
          else if (msg.action === 'membresExclus') { if (msg.reintegrer) window.__exclus = window.__exclus.filter((x) => !(x.id === msg.id && String(x.compte || '') === String(msg.portee || ''))); rep = { ok: true, l: copie(window.__exclus) }; }
          else if (msg.action === 'exclureMembre') rep = msg.confirme === true && (msg.portee === 'tous' || msg.portee === 'compte') ? { ok: true, membre: '501', portee: msg.portee } : { ok: false, code: 'portee', raison: 'Choisis.' };
          else if (msg.action === 'carteListes') rep = copie(L);
          else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          else if (msg.action === 'favorisCarte' && msg.quoi === 'apercu') rep = { ok: true, uid: '111', apercu: copie(ap) };
          else if (msg.action === 'favorisCarte' && msg.quoi === 'lancer') rep = msg.confirme === true ? { ok: true } : { ok: false };
          else if (msg.action === 'repondreCarte') rep = msg.confirme === true ? { ok: true } : { ok: false, raison: 'non' };
          else if (msg.action === 'reglagesFavoris') rep = { ok: true };
          else if (msg.action === 'prixCarte') rep = msg.confirme === true ? { ok: true, ranges: msg.items.map((x) => x.id), refus: [] } : { ok: false };
          else if (msg.action === 'atelierVerifier') { const okR = !!(msg.reponses && msg.reponses['7001']); const paires = Object.fromEntries((msg.tous || msg.ids).map((id) => [id, id === '7001' && !okR ? { id, etat: 'a-corriger', corrections: [], manque: ['la taille'], question: { champ: 'size_id', nom: 'la taille', options: [['206', '42'], ['207', '43']] } } : { id, etat: id === '7007' ? 'corrige' : 'ok', corrections: id === '7007' ? [{ champ: 'size_id', nom: 'Taille', raison: 'même libellé dans la grille du jour' }] : [], manque: [] }]));
            const aC = Object.values(paires).filter((x) => x.etat === 'a-corriger').length; rep = { ok: true, paires, resume: { total: msg.tous.length, verifiees: msg.tous.length, ok: 1, corrige: 1, aCorriger: aC, absente: 0, pasVerifie: 0 }, lancer: aC ? { ok: false, raison: 'a-corriger', n: aC } : { ok: true } }; }
          else if (msg.action === 'atelierLancer') rep = msg.confirme === true ? { ok: true } : { ok: false };
          // 1er déc. (5.474) : « Faire une offre » (sous 45 € ⇒ la garde demande SA confirmation du chiffre), offres Leboncoin et Vestiaire.
          else if (msg.action === 'offreAcheteurCarte') rep = msg.confirme !== true ? { ok: false, code: 'confirmation' } : Number(msg.prix) < 45 && msg.gardeConfirmeC == null ? { ok: false, code: 'garde-confirmer', garde: { prixC: Math.round(Number(msg.prix) * 100), plancherC: 4500, actuelC: 6000, raisons: ['plancher'], aConfirmer: true } } : { ok: true, vu: true };
          else if (msg.action === 'offresLbc') rep = copie(window.__lbcOff || { ok: false });
          else if (msg.action === 'lbcOffreCarte') rep = msg.confirme === true ? { accepte: true, etape: 'fait', vu: true } : { accepte: false };
          else if (msg.action === 'offresVc') rep = copie(window.__vcOff || { ok: false });
          else if (msg.action === 'vcOffreCarte') rep = msg.confirme === true ? { accepte: true } : { accepte: false };
          else if (msg.action === 'offreCarte') rep = msg.quoi === 'accept' && msg.avisVu !== true ? { ok: false, code: 'avis', avis: 'VRM n’a pas pu vérifier tes autres sites : vérifie qu’elle n’y est pas vendue.' } : { ok: true };
          else if (msg.action === 'publierCarte') rep = !msg.reponses ? { ok: false, code: 'questions', questions: [{ champ: 'categorie', choix: ['Baskets', 'Bottes'], saisie: '' }] } : msg.verifVu !== true ? { accepte: false, code: 'verification', problemes: [{ code: 'photos', texte: '1 photo seulement' }] } : { accepte: true };
          else if (msg.action === 'favorisAuto') rep = msg.actif && msg.confirme !== true ? { ok: false, code: 'confirmation' } : { ok: true, actif: msg.actif };
          else if (msg.action === 'reglageAuto') rep = msg.cle === 'vinted_cadence' && msg.valeur.actionsHeure > 50 && msg.confirme !== true ? { ok: false, code: 'confirmation' } : { ok: true, relu: true };
          else if (msg.action === 'commeBleamLire') rep = { ok: true, reglages: window.__cb || (window.__cb = { methode: 'formulaire', favoris: true, messageLot: 'Bonjour {username}, je peux vous faire un prix sur un lot !', offreMin: 8, offreMax: 15 }), onglet: { tabId: 9, chemin: '/items/…/edit', etape: 'champ', travaille: true, maj: Date.now() } };
          else if (msg.action === 'commeBleamPoser') { window.__cb = Object.assign({}, window.__cb, msg.valeur); rep = { ok: true, reglages: window.__cb }; }
          else if (msg.action === 'masquerCarte') rep = msg.confirme === true ? { ok: true, faits: (msg.ids || []).map((id) => ({ id, ok: true, relu: true })) } : { ok: false };
          setTimeout(() => cb && cb(rep), 0);
        } },
      storage: { local: { get: (k, cb) => { const v = { vrmApparence: matchMedia('(prefers-color-scheme: dark)').matches ? 'sombre' : 'clair' }; if (cb) setTimeout(() => cb(v), 0); return Promise.resolve(v); }, set: (o, cb) => { (window.__ranges = window.__ranges || []).push(copie(o)); if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } },
    };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: E || ETAT, js: BADGE, ui: UI, ap: APERCU, L });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}

const sr = (pg, f, arg) => pg.evaluate(({ f, arg }) => { const r = document.getElementById('vrm-badge').shadowRoot; return (new Function('r', 'arg', f))(r, arg); }, { f, arg });
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = Array.from(document.getElementById('vrm-badge').shadowRoot.querySelectorAll(s)).find((x) => x.getClientRects().length) || document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(220); };
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(400);
};
const MEMBRES = [
  { id: '7002', pseudo: 'camille_sneak', n: 1, at: T0 - 2 * H, titre: 'Adidas Samba OG noires 40', photo: img('m1') },
  { id: '7001', pseudo: 'lea.vintage', n: 3, at: T0 - 5 * H, titre: 'Nike Air Max 90 blanches 42', photo: img('m2') },
  { id: '7003', pseudo: 'max_paris', n: 1, at: T0 - 26 * H, titre: 'New Balance 550 crème 41', photo: '' },
  { id: '7004', pseudo: 'jules_88', n: 2, at: T0 - 3 * J, titre: 'Puma Suede bleues 43', photo: img('m4') },
];
const CAP = process.env.EXCLUS_CAPTURES || '';

let MINUIT = 0;
(async () => {
  MINUIT = (await import(path.join(RACINE, 'api/_lib/ebay-crm-regle.js'))).finJourParis(Date.now());   // la fin que le serveur pose
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true }); if (CAP) fs.mkdirSync(CAP, { recursive: true });
  const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); if (CAP) await pg.screenshot({ path: path.join(CAP, 'exclus-' + nom + '.png') }); } catch (_) {} };
  const voir = (pg, sel) => sr(pg, 'const b = Array.from(r.querySelectorAll(arg)).find((x) => x.getClientRects().length); if (b) b.scrollIntoView({ block: "center" }); return !!b;', sel);
  const ouvrirExclus = async (scheme, largeur, hauteur, mobile, membres) => {
    const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile });
    await t.pg.evaluate(({ m, minuit }) => { window.__membres = m; window.__minuit = minuit; window.__exclus = [{ site: 'vinted', id: '4242', pseudo: 'ancien_client', le: 1 }]; }, { m: membres, minuit: MINUIT });
    await montrer(t.pg, mobile);
    await clic(t.pg, '[data-onglet-b="parametres"]');
    await clic(t.pg, '[data-par-sous-b="exclus"]');
    await t.pg.waitForTimeout(300);
    return t;
  };
  const focus = async (pg) => { await sr(pg, 'const i = r.querySelector("[data-ex6-q]"); if (i) { i.scrollIntoView({ block: "start" }); i.focus(); i.dispatchEvent(new Event("focus")); } return !!i;'); await pg.waitForTimeout(350); };
  const taper = async (pg, v) => { await sr(pg, 'const i = r.querySelector("[data-ex6-q]"); i.value = arg; i.dispatchEvent(new Event("input")); return true;', v); await pg.waitForTimeout(500); };
  try {
    for (const [largeur, hauteur, mobile] of [[1440, 900, false], [390, 844, true]]) for (const scheme of ['light', 'dark']) {
      if (process.env.EXCLUS_SEUL && process.env.EXCLUS_SEUL !== `${largeur}-${scheme}`) continue;
      const T = `${largeur} ${scheme}`, N = (k) => `${k}-${largeur}-${scheme === 'light' ? 'clair' : 'sombre'}`;
      console.log(`\n${T}`);
      await essaie(T + ' liste', async () => {
        const t = await ouvrirExclus(scheme, largeur, hauteur, mobile, MEMBRES);
        const avant = await sr(t.pg, 'return { liste: !!r.querySelector("[data-ex6-m]"), q: !!r.querySelector("[data-ex6-q]") };');
        // 31 déc. (Julien : « ça me propose pas de liste ») : la liste est là DÈS l'ouverture, sans attendre le curseur.
        dit(avant.q && avant.liste, `${T} Membres exclus : le champ est là, la liste des favoris récents aussi (sans attendre le curseur)`, JSON.stringify(avant));
        await focus(t.pg);
        const l = await sr(t.pg, 'return Array.from(r.querySelectorAll("[data-ex6-m]")).map((b) => ({ id: b.getAttribute("data-ex6-m"), t: b.innerText.replace(/\\s+/g, " ").trim(), img: !!b.querySelector("img.ex6-av"), h: Math.round(b.getBoundingClientRect().height) }));');
        const envoi = await t.pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'favorisMembres'));
        dit(l.map((x) => x.id).join() === '7002,7001,7003,7004' && envoi.length >= 1 && envoi[0].q === '', `${T} le curseur dans le champ, SANS rien taper ⇒ la liste, du plus récent au plus ancien`, JSON.stringify({ l: l.map((x) => x.id), envoi }));
        dit(/@camille_sneak/.test(l[0] && l[0].t) && /Adidas Samba OG noires 40/.test(l[0].t) && /2 h/.test(l[0].t) && l[0].img && l[2] && !l[2].img, `${T} chaque ligne : la photo (sinon l’initiale), @pseudo, l’article · « il y a 2 h »`, JSON.stringify(l.slice(0, 3)));
        dit(l.every((x) => x.h >= 44), `${T} chaque ligne ≥ 44 px`, JSON.stringify(l.map((x) => x.h)));
        await cap(t.pg, N('liste'));
        await taper(t.pg, 'lea');
        const f = await sr(t.pg, 'return Array.from(r.querySelectorAll("[data-ex6-m]")).map((b) => b.getAttribute("data-ex6-m"));');
        dit(f.join() === '7001', `${T} taper « lea » filtre la liste`, JSON.stringify(f));
        await taper(t.pg, '');
        await clic(t.pg, '[data-ex6-m="7002"]');
        const ch = await sr(t.pg, 'const d = r.querySelector("[data-ex6-duree-l]"); return d ? { id: d.getAttribute("data-ex6-duree-l"), b: Array.from(d.querySelectorAll("button")).map((x) => [x.getAttribute("data-ex6-duree") || "annuler", x.innerText.trim(), Math.round(x.getBoundingClientRect().height)]) } : null;');
        dit(ch && ch.id === '7002' && ch.b.length === 3 && ch.b[0][1] === 'Toujours' && ch.b[1][1] === 'Aujourd’hui seulement' && ch.b.every((x) => x[2] >= 44), `${T} toucher un membre ⇒ « Toujours » / « Aujourd’hui seulement » (≥ 44 px), Annuler`, JSON.stringify(ch));
        dit(!(await t.pg.evaluate(() => window.__envoyes.some((m) => m.action === 'exclureMembre'))), `${T} … rien n’est envoyé avant SON choix`);
        await voir(t.pg, '[data-ex6-duree-l]');
        if (process.env.EXCLUS_DEBUG) console.log(await sr(t.pg, 'const b = r.querySelector("[data-ex6-duree=\\"toujours\\"]"); const cs = getComputedStyle(b); return [cs.backgroundColor, cs.color, getComputedStyle(b).getPropertyValue("--n-teal"), b.className];'));
        await cap(t.pg, N('choix'));
        await clic(t.pg, '[data-ex6-duree-annuler]');
        dit(!(await sr(t.pg, 'return !!r.querySelector("[data-ex6-duree-l]");')) && !(await t.pg.evaluate(() => window.__envoyes.some((m) => m.action === 'exclureMembre'))), `${T} Annuler ⇒ les choix se ferment, rien n’est envoyé`);
        await clic(t.pg, '[data-ex6-m="7002"]');
        await clic(t.pg, '[data-ex6-duree="jour"]');
        await t.pg.waitForTimeout(400);
        const ex = await t.pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'exclureMembre'));
        dit(ex.length === 1 && ex[0].duree === 'jour' && ex[0].membre === '7002' && ex[0].source === 'membre' && ex[0].confirme === true, `${T} « Aujourd’hui seulement » ⇒ le fond reçoit la durée « jour » et le membre choisi`, JSON.stringify(ex));
        const apres = await sr(t.pg, 'const e = r.querySelector("[data-ex6-res-etat]"); const m = r.querySelector("[data-ex6-membre^=\\"7002:\\"]"); return { etat: e ? e.innerText.trim() : null, ligne: m ? m.innerText.replace(/\\s+/g, " ").trim() : null, jusqua: m ? m.getAttribute("data-ex6-jusqua") : null, reint: m ? Math.round(m.querySelector("[data-ex6-reintegrer]").getBoundingClientRect().height) : 0, perm: !!r.querySelector("[data-ex6-membre^=\\"4242:\\"][data-ex6-toujours]") };');
        dit(apres.etat && /@camille_sneak est exclu jusqu’à minuit/.test(apres.etat) && apres.ligne && /@camille_sneak/.test(apres.ligne) && /Jusqu’à 00:00/.test(apres.ligne) && apres.jusqua && apres.reint >= 44 && apres.perm, `${T} la liste des exclus : « @camille_sneak · Jusqu’à 00:00 », « Réintégrer » ≥ 44 px ; l’ancien reste « Toujours »`, JSON.stringify(apres));
        await voir(t.pg, '[data-ex6-membre^="7002:"]');
        await cap(t.pg, N('exclu-jour'));
        await focus(t.pg);
        const deja = await sr(t.pg, 'const b = r.querySelector("[data-ex6-m=\\"7002\\"]"); return b ? { off: b.disabled, t: b.innerText.replace(/\\s+/g, " ") } : null;');
        dit(deja && deja.off && /Jusqu’à 00:00/.test(deja.t), `${T} dans la liste déroulante, le membre exclu aujourd’hui est éteint et dit sa fin`, JSON.stringify(deja));
        const dim = await sr(t.pg, 'const c = r.querySelector(".carte"); return { debord: document.documentElement.scrollWidth > innerWidth || (c && c.scrollWidth > c.clientWidth + 1) };');
        dit(!dim.debord && t.erreurs.length === 0, `${T} rien ne déborde, aucune erreur`, JSON.stringify({ dim, e: t.erreurs }));
        await t.ctx.close();
      });
      await essaie(T + ' rien lu', async () => {
        const t = await ouvrirExclus(scheme, largeur, hauteur, mobile, []);
        await focus(t.pg);
        const v = await sr(t.pg, 'const p = r.querySelector("[data-ex6-res-aucun]"); return p ? p.innerText.trim() : null;');
        dit(v === 'Aucun favori lu pour l’instant.', `${T} aucun favori lu ⇒ UNE ligne qui le dit`, String(v));
        if (largeur === 390 && scheme === 'light') await cap(t.pg, N('rien-lu'));
        await t.ctx.close();
      });
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} panneau-exclus-jour : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
