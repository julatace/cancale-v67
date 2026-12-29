// ════════════════════════════════════════════════════════════════════════
//  BANC « MESSAGES ÉCRITS PAR VRM » DANS LE PANNEAU (29 déc., Julien : vidéo « Mon message » ne fait rien ; « les réglages, qu'est-ce qu'ils
//  font dans les favoris ? » ; son choix « Messages écrits par VRM »). Le VRAI vrm-badge.js + vrm-ui.js sur une FAUSSE page vinted.fr
//  (faux `chrome`), données INVENTÉES, le lot servi = la règle partagée (src/favorisIa.js `lotEcritParVrm`). On juge :
//   M1 « Mon message » est touchable, et son toucher ENVOIE `favorisAuto { ia: false }` (avant : toujours grisé, rien ne partait) ;
//   F1 la page Favoris montre SES 30 messages (écrits par VRM, dit), et AUCUN réglage (par heure, pause, style, qui écrit) ;
//   R1 Automatisations › Favoris porte les réglages : qui écrit (VRM d'abord, choisi), par heure, pause, l'interrupteur ;
//   aucune erreur de page. 390 Orion, puis 1512 clair et sombre. Captures : scripts/bancs/captures/favoris-ecrits-panneau.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const vm = require('vm');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const RACINE = process.env.BANC_RACINE ? path.resolve(process.env.BANC_RACINE) : path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const { pathToFileURL } = require('url');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.existsSync(path.join(EXT, 'vrm-ui.js')) ? fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8') : '';
const LOGO = fs.readFileSync(path.join(__dirname, '..', '..', 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'favoris-ecrits-panneau') : path.join(__dirname, 'captures', 'favoris-ecrits-panneau');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 600) : ''}`); } };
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
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: { apercu: { at: T0 - MIN, etat: 'pret', total: 8 }, file: null } },
  secu: { niveau: 'ok', texte: 'Tout va bien sur ce compte' }, toutArrete: false,
  flux: { okAt: T0 - 3 * MIN }, liens: [{ cle: 'messages', libelle: 'Messages', url: 'https://www.vinted.fr/inbox' }], capteCoupe: false };
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO4eechAAUoApeWrujeAAAAAElFTkSuQmCC', 'base64');

async function ouvrir(nav, { scheme = 'light', largeur = 1512, hauteur = 900, mobile = false, orion = false, L = LISTES, url = 'https://www.vinted.fr/catalog', AP = APERCU } = {}) {
  // Orion (iPhone) : le moteur WebKit n'est pas installé ici ; on joue Chromium avec l'agent et l'écran d'Orion sur iPhone.
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}, orion ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 Orion/1.0' } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff;font-family:sans-serif"><header style="height:64px;border-bottom:1px solid #ddd;padding:20px">Une page Vinted</header><main style="padding:20px;height:2000px">Annonces…</main></body></html>' });
  });
  if (FOND_PERSO) await pg.exposeFunction('__fpBg', (m) => FOND_PERSO(m, pg));
  await pg.goto(url);
  await pg.evaluate(({ e, js, ui, ap, L }) => {
    window.__envoyes = []; window.__ouverts = []; const ouvrirVrai = window.open; window.open = (u) => { window.__ouverts.push(String(u)); return null; };
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, cb) => {
          window.__envoyes.push(copie(msg));
          if (window.__r5 && window.__r5(msg, cb)) return;   // 5.421 : réponses rapides, lots, relances, agent
          let rep = { ok: true };
          if (msg.action === 'etat') rep = copie(window.__etat || e);
          else if (msg.action === 'carteListes') rep = copie(L);
          else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          else if (msg.action === 'favorisCarte' && msg.quoi === 'apercu') rep = { ok: true, uid: '111', apercu: copie(ap) };
          else if (msg.action === 'favorisCarte' && msg.quoi === 'lancer') rep = window.__refusLancer ? copie(window.__refusLancer) : msg.confirme === true ? { ok: true } : { ok: false };
          else if (msg.action === 'repondreCarte') rep = msg.confirme === true ? { ok: true } : { ok: false, raison: 'non' };
          else if (msg.action === 'favorisPerso') { window.__fpBg(copie(msg)).then((r) => cb && cb(r)); return; }
          else if (msg.action === 'reglagesFavoris') rep = { ok: true };
          else if (msg.action === 'prixCarte') rep = msg.confirme === true ? { ok: true, ranges: msg.items.map((x) => x.id), refus: [] } : { ok: false };
          else if (msg.action === 'atelierVerifier') { const okR = !!(msg.reponses && msg.reponses['7001']); const paires = Object.fromEntries((msg.tous || msg.ids).map((id) => [id, id === '7001' && !okR ? { id, etat: 'a-corriger', corrections: [], manque: ['la taille'], question: { champ: 'size_id', nom: 'la taille', options: [['206', '42'], ['207', '43']] } } : { id, etat: id === '7007' ? 'corrige' : 'ok', corrections: id === '7007' ? [{ champ: 'size_id', nom: 'Taille', raison: 'même libellé dans la grille du jour' }] : [], manque: [] }]));
            const aC = Object.values(paires).filter((x) => x.etat === 'a-corriger').length; rep = { ok: true, paires, resume: { total: msg.tous.length, verifiees: msg.tous.length, ok: 1, corrige: 1, aCorriger: aC, absente: 0, pasVerifie: 0 }, lancer: aC ? { ok: false, raison: 'a-corriger', n: aC } : { ok: true } }; }
          else if (msg.action === 'atelierLancer') rep = msg.confirme === true ? { ok: true } : { ok: false };
          else if (msg.action === 'offreCarte') rep = msg.quoi === 'accept' && msg.avisVu !== true ? { ok: false, code: 'avis', avis: 'VRM n’a pas pu vérifier tes autres sites : vérifie qu’elle n’y est pas vendue.' } : { ok: true };
          else if (msg.action === 'publierCarte') rep = !msg.reponses ? { ok: false, code: 'questions', questions: [{ champ: 'categorie', choix: ['Baskets', 'Bottes'], saisie: '' }] } : msg.verifVu !== true ? { accepte: false, code: 'verification', problemes: [{ code: 'photos', texte: '1 photo seulement' }] } : { accepte: true };
          else if (msg.action === 'favorisAuto') rep = msg.actif && msg.confirme !== true ? { ok: false, code: 'confirmation' } : { ok: true, actif: msg.actif };
          else if (msg.action === 'reglageAuto') rep = msg.cle === 'vinted_cadence' && msg.valeur.actionsHeure > 50 && msg.confirme !== true ? { ok: false, code: 'confirmation' } : { ok: true, relu: true };
          else if (msg.action === 'commeBleamLire') rep = { ok: true, reglages: window.__cb || (window.__cb = { methode: 'formulaire', favoris: true, messageLot: 'Bonjour {username}, je peux vous faire un prix sur un lot !', offreMin: 8, offreMax: 15 }), onglet: { tabId: 9, chemin: '/items/…/edit', etape: 'champ', travaille: true, maj: Date.now() } };
          else if (msg.action === 'commeBleamPoser') { window.__cb = Object.assign({}, window.__cb, msg.valeur); rep = { ok: true, reglages: window.__cb }; }
          else if (msg.action === 'masquerCarte') rep = msg.confirme === true ? { ok: true, faits: (msg.ids || []).map((id) => ({ id, ok: true, relu: true })) } : { ok: false };
          setTimeout(() => cb && cb(rep), 0);
        } },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { (window.__ranges = window.__ranges || []).push(copie(o)); if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener(f) { (window.__ecoutes = window.__ecoutes || []).push(f); } } },
    };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: ETAT, js: BADGE, ui: UI, ap: AP, L });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
// ── Les favoris inventés : 22 rangées, sur les 10 annonces inventées (TOUTES : prix mini sur les impaires, achat sur 7000) ──
const SPEC = { 4: { envoi: 'envoye', offreFaite: true }, 7: { envoi: 'envoye' }, 9: { raison: 'non_prouve' }, 12: { envoi: 'a_verifier' }, 15: { raisonFiltre: 'note' } };
const FAV2 = Array.from({ length: 22 }, (_, k) => { const a = TOUTES[k % 10]; const s = SPEC[k] || {}; const cochable = !s.envoi && !s.raison && !s.raisonFiltre;
  return Object.assign({ id: 'f' + k, itemId: a.id, pseudo: 'acheteur_' + k, titre: a.titre, prix: a.prix, date: new Date(T0 - (k * 41 + 3) * MIN).toISOString(), photo: img('a' + (k % 10)), num: a.num || undefined,
    envoi: s.envoi || 'a_envoyer', cochable }, cochable ? { offre: k === 3 ? 40 : Math.round(a.prix * 90) / 100, texte: `Bonjour acheteur_${k}, une offre pour toi !` } : {}, s.offreFaite ? { offreFaite: true } : {}, s.raison ? { raison: s.raison } : {}, s.raisonFiltre ? { cochable: false, raisonFiltre: s.raisonFiltre } : {}); });
FAV2.forEach((x) => { if (!x.num) delete x.num; });
const AP2 = { etat: 'pret', total: FAV2.filter((x) => x.cochable).length, nonProuves: 1, ecartes: 0, selection: [], liste: FAV2.filter((x) => x.cochable).slice(0, 15), tous: FAV2, totalTous: FAV2.length, retires: 2, max: 15,
  message: { versions: 3, offre: { mode: 'pct', valeur: 10, arrondi: false }, intervalleMinutes: 1, intervalleMaxMinutes: 2, rythme: 'normal' }, reglages: { version: 1, message: 'Bonjour {pseudo}', pourcentage: 10, offreMode: 'pct' } };
const COCHABLES = FAV2.filter((x) => x.cochable).map((x) => x.id);

const FOND_PERSO = null;
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(260); };
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(400);
};
const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };
const lire = (pg, sel) => pg.evaluate((s) => { const r = document.getElementById('vrm-badge').shadowRoot, z = r.querySelector(s); if (!z) return { la: false };
  return { la: true, texte: z.textContent.replace(/\s+/g, ' '), n: z.querySelectorAll('[data-fa18-n]').length, source: (z.querySelector('[data-fa18-source]') || z).getAttribute('data-fa18-source'),
    reglages: !!z.querySelector('[data-h17], [data-p17], [data-fa14-s], [data-fa18-ia], [data-fa11-mode]'), mode: Array.from(z.querySelectorAll('[data-fa11-mode]')).map((b) => b.getAttribute('data-fa11-mode') + ':' + (b.disabled ? 'off' : 'on') + ':' + b.getAttribute('aria-pressed')),
    ia: Array.from(z.querySelectorAll('[data-fa18-ia]')).map((b) => b.getAttribute('data-fa18-ia') + ':' + b.getAttribute('aria-pressed')), brut: /\{(?:pseudo|article|prix_offre)\}/.test(z.textContent) }; }, sel);
(async () => {
  const F = await import(pathToFileURL(path.join(RACINE, 'src', 'favorisIa.js')).href);
  const LOT = typeof F.lotEcritParVrm === 'function' ? F.lotEcritParVrm(true, { adresse: 'vous' }) : null;
  const L = JSON.parse(JSON.stringify(LISTES));
  L.automatisations.favoris = Object.assign({}, L.automatisations.favoris, { auto: { actif: true, parHeure: 15, parJour: 30, attenteMin: 5, attenteMax: 30, heureDebut: 0, heureFin: 24, lot: true, ia: true }, offre: { mode: 'pct', pct: 10, valeur: null, arrondi: false }, style: { adresse: 'vous' }, textes: ['Bonjour {pseudo}, merci pour votre favori.'] });
  const E = Object.assign({}, ETAT, { offre: { etat: 'libre' } });
  const EXEMPLES = ['Bonjour, merci d’avoir ajouté mon article en favori, je peux l’expédier rapidement, bonne journée', 'Bonjour {pseudo}, merci pour le favori. Il est toujours disponible. Bonne soirée.'];
  const LOTEX = { at: Date.now(), offre: true, style: { adresse: 'vous' }, ia: 'ecrit', exemples: EXEMPLES, textes: typeof F.variantesFavoriParRegles === 'function' ? F.variantesFavoriParRegles(EXEMPLES, true, { adresse: 'vous' }) : [] };
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  for (const o of [{ T: '390 Orion', largeur: 390, hauteur: 844, mobile: true, orion: true, scheme: 'light' }, { T: '1512 light', largeur: 1512, scheme: 'light' }, { T: '1512 dark', largeur: 1512, scheme: 'dark' }]) {
    const T = o.T, N = (s) => T.replace(' ', '-') + '-' + s; console.log('\n' + T);
    const t = await ouvrir(nav, Object.assign({}, o, { AP: APERCU, L, url: 'https://www.vinted.fr/catalog' }));
    await t.pg.evaluate((x) => { window.__lotEx = x; }, LOTEX);
    await t.pg.evaluate(({ lot, e, L }) => { window.__etat = e; window.__L = L; window.__r5 = (msg, cb) => {
      const r = (x) => { setTimeout(() => cb && cb(JSON.parse(JSON.stringify(x))), 0); return true; };
      if (msg.action === 'favorisLot') { if (msg.quoi === 'lire') return r({ ok: true, lot: window.__lot || lot, source: window.__ia || 'ecrit' });
        if (msg.quoi === 'exemples') { window.__ex = (window.__ex || []).concat([msg.exemples]); return r({ ok: true, lot: window.__lotEx }); }
        if (msg.quoi === 'regenerer') { const l = JSON.parse(JSON.stringify(window.__lot || lot)), i = l.textes.indexOf(msg.texte); window.__regen = (window.__regen || []).concat([msg.texte]); if (i >= 0) l.textes[i] = 'Bonjour {pseudo}, merci pour le favori. Belle journée à vous.'; window.__lot = l; return r({ ok: true, lot: l }); }
        if (msg.quoi === 'generer') { window.__genCb = () => { const l = JSON.parse(JSON.stringify(window.__lot || lot)); cb && cb({ ok: true, lot: l }); }; return true; }
        if (msg.quoi === 'suivi') { const n = window.__n || 0, base = (window.__lot || lot).textes; return r({ ok: true, cours: { quoi: 'generer', n, total: 30, textes: base.slice(0, n), ia: 'chrome' } }); } if (msg.quoi === 'etat') return r({ ok: true, chrome: { etat: 'prete' }, vrm: { etat: 'prete', reste: 200, total: 300 }, ia: window.__ia || 'ecrit', choisie: true }); if (msg.quoi === 'choisir') { window.__ia = msg.ia; return r({ ok: true, ia: msg.ia }); } return r({ ok: true, lot }); }
      if (msg.action === 'favorisMembres') { const M = [{ id: '501', pseudo: 'marie75', n: 2, at: 2 }, { id: '502', pseudo: 'Marco_sneak', n: 1, at: 1 }, { id: '503', pseudo: 'jules', n: 1, at: 0 }]; const q = String(msg.q || '').toLowerCase(); return r({ ok: true, l: M.filter((m) => !q || m.pseudo.toLowerCase().includes(q)), total: 3 }); }   // 29 déc. : « Exclure un membre »
      if (msg.action === 'membresExclus') { window.__exclus = window.__exclus || []; return r({ ok: true, l: JSON.parse(JSON.stringify(window.__exclus)) }); }
      if (msg.action === 'exclureMembre' && msg.source === 'membre') { (window.__exclus = window.__exclus || []).push({ site: 'vinted', id: String(msg.membre) }); return r({ ok: true, membre: String(msg.membre), portee: 'tous' }); }
      if (msg.action === 'carteListes') return r(window.__L);   // le fond relit SES réglages chez VRM (`autoFavNet`) : ce qui vient d'être écrit
      if (msg.action === 'favorisAuto') { if (msg.reglages && typeof msg.reglages.ia === 'boolean') window.__L.automatisations.favoris.auto.ia = msg.reglages.ia; } if (msg.action === 'favorisAuto') return r({ ok: true, actif: true, auto: Object.assign({ actif: true, parHeure: 15 }, msg.reglages || {}) });
      return false; }; }, { lot: LOT, e: E, L });
    await essaie(T, async () => {
      await montrer(t.pg, o.mobile);
      await clic(t.pg, '.side6 [data-onglet-b="messages"]'); await clic(t.pg, '.om17 [data-onglet-b="favoris"]'); await clic(t.pg, '[data-onglet-b="favoris"]'); await t.pg.waitForTimeout(900);
      let f = await lire(t.pg, '[data-fa11]');
      dit(f.la && f.n === 30 && f.source === 'ecrit' && /Écrits par VRM/.test(f.texte) && !f.brut, `${T} F1 — la page Favoris : SES 30 messages, écrits par VRM, variables lisibles`, JSON.stringify({ n: f.n, s: f.source, brut: f.brut, t: (f.texte || '').slice(0, 200) }));
      dit(f.la && !f.reglages, `${T} F1 — aucun réglage sur la page Favoris (par heure, pause, style, qui écrit)`, JSON.stringify(f.mode));
      await cap(t.pg, N('1-favoris'));
      await t.pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-fa18-liste]'); if (z) z.scrollIntoView({ block: 'start' }); }); await t.pg.waitForTimeout(200);
      await cap(t.pg, N('2-favoris-messages'));
      // U1 — le recyclage sur la 3e ligne : SEULE la 3e change, la demande part pour SON texte
      const lignes = () => t.pg.evaluate(() => Array.from(document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-fa14-liste] li[data-fa18-n] > p')).map((p) => p.textContent.trim()));
      const av = await lignes(), nUn = await t.pg.evaluate(() => document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-fa14-liste] li[data-fa18-n] [data-fa18-un]').length);
      await clic(t.pg, '[data-fa14-liste] li[data-fa18-n="3"] [data-fa18-un]'); await t.pg.waitForTimeout(600);
      const ap = await lignes(), diff = av.map((x, i) => (x !== ap[i] ? i + 1 : 0)).filter(Boolean), dem = await t.pg.evaluate(() => window.__regen || []);
      dit(nUn === 30 && av.length === 30 && ap.length === 30 && diff.length === 1 && diff[0] === 3 && dem.length === 1, `${T} U1 — une icône de recyclage par message ; touchée sur la 3e, seule la 3e change`, JSON.stringify({ nUn, diff, dem: dem.length }));
      await cap(t.pg, N('2b-recycle-3'));
      // Réglages ⇒ Automatisations › Favoris
      await clic(t.pg, '[data-fa11] [data-fav-ecrire]'); await t.pg.waitForTimeout(900);
      const g = await lire(t.pg, '[data-fa11-reglages]');
      dit(g.la && g.reglages && g.ia[0] === 'ecrit:true' && g.ia.length === 3, `${T} R1 — Automatisations › Favoris : les réglages, « Messages écrits par VRM » d’abord et choisi`, JSON.stringify({ la: g.la, ia: g.ia }));
      dit(g.mode.length === 2 && g.mode.every((m) => /:on:/.test(m)), `${T} M1 — « L’IA écrit » / « Mon message » sont touchables`, JSON.stringify(g.mode));
      await t.pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-fa11-reglages]'); if (z) z.scrollIntoView({ block: 'start' }); }); await t.pg.waitForTimeout(200);
      await cap(t.pg, N('3-reglages'));
      // X1 — SES exemples, un par ligne ⇒ « Préparer 30 messages » : UNE demande avec ses deux exemples, le résultat dit
      await t.pg.evaluate((ex) => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-fa19-saisie]'); if (z) { z.value = ex.join('\n'); z.dispatchEvent(new Event('input', { bubbles: true })); z.scrollIntoView({ block: 'center' }); } }, EXEMPLES);
      await clic(t.pg, '[data-fa11-reglages] [data-fa18-exemples]'); await t.pg.waitForTimeout(600);
      const ex = await t.pg.evaluate(() => ({ env: window.__ex || [], dit: ((document.getElementById('vrm-badge').shadowRoot.querySelector('[data-fa19-dit]') || {}).textContent || '') }));
      dit(ex.env.length === 1 && ex.env[0].length === 2 && ex.env[0][0] === EXEMPLES[0] && new RegExp(LOTEX.textes.length + ' messages prêts').test(ex.dit) && LOTEX.textes.length >= 10, `${T} X1 — ses exemples ⇒ UNE demande, « ${LOTEX.textes.length} messages prêts »`, JSON.stringify(ex));
      await cap(t.pg, N('3b-exemples'));
      await clic(t.pg, '[data-fa11-reglages] [data-fa11-mode="moi"]'); await t.pg.waitForTimeout(500);
      const env = (await t.pg.evaluate(() => window.__envoyes)).filter((m) => m.action === 'favorisAuto');
      dit(env.length === 1 && env[0].reglages && env[0].reglages.ia === false && env[0].actif === undefined, `${T} M1 — « Mon message » touché ⇒ UN réglage { ia: false }, rien d’allumé ni d’éteint`, JSON.stringify(env));
      const h = await lire(t.pg, '[data-fa11-reglages]');
      dit(h.mode.includes('moi:on:true') && /textarea/.test(await t.pg.evaluate(() => (document.getElementById('vrm-badge').shadowRoot.querySelector('[data-fa11-reglages]') || {}).innerHTML || '')), `${T} M1 — « Mon message » est alors enfoncé et son champ s’ouvre`, JSON.stringify(h.mode));
      await cap(t.pg, N('4-mon-message'));
      await t.pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-fa11-fenetre]'); if (z) z.scrollIntoView({ block: 'center' }); }); await t.pg.waitForTimeout(150);
      const fe = await t.pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-fa11-fenetre]'); return z ? { e: z.getAttribute('data-fa11-fenetre'), b: Array.from(z.querySelectorAll('[data-fa11-anciens]')).map((b) => b.getAttribute('data-fa11-anciens') + ':' + b.getAttribute('aria-pressed') + ':' + Math.round(b.getBoundingClientRect().height)) } : null; });
      dit(fe && fe.e === '21j' && /^0:true:/.test(fe.b[0]) && fe.b.every((x) => Number(x.split(':')[2]) >= 40), `${T} W1 — « Âge des favoris » : 3 semaines par défaut (29 déc.)`, JSON.stringify(fe));
      await clic(t.pg, '[data-fa11-anciens="1"]'); await t.pg.waitForTimeout(400);
      const envA = (await t.pg.evaluate(() => window.__envoyes)).filter((m) => m.action === 'favorisAuto' && m.reglages && 'anciens' in m.reglages);
      dit(envA.length === 1 && envA[0].reglages.anciens === true, `${T} W2 — « Plus anciens aussi » ⇒ UN réglage { anciens: true }`, JSON.stringify(envA));
      await cap(t.pg, N('5-fenetre'));
      await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const b = r.querySelector('[data-ch12-ouvrir]'); if (b) b.click(); }); await t.pg.waitForTimeout(300);
      await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const i = r.querySelector('[data-ch12-q]'); if (i) { i.value = 'exclus'; i.dispatchEvent(new Event('input', { bubbles: true })); } }); await t.pg.waitForTimeout(300);
      await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const b = r.querySelector('[data-ch12-va="par:exclus"]'); if (b) b.click(); }); await t.pg.waitForTimeout(600);
      await t.pg.evaluate(() => { const i = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ex6-q]'); if (i) { i.focus(); i.value = 'mar'; i.dispatchEvent(new Event('input', { bubbles: true })); } }); await t.pg.waitForTimeout(800);
      const res = await t.pg.evaluate(() => Array.from(document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-ex6-choix]')).map((b) => b.getAttribute('data-ex6-choix') + ':' + Math.round(b.getBoundingClientRect().height)));
      dit(res.length === 2 && res.every((x) => Number(x.split(':')[1]) >= 44), `${T} EX1 — « mar » : les 2 membres qui ont mis un favori, 44 px au doigt (29 déc.)`, JSON.stringify(res));
      await cap(t.pg, N('6-exclure-recherche'));
      await clic(t.pg, '[data-ex6-choix="501"]'); await t.pg.waitForTimeout(800);
      const ap2 = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; return { etat: (r.querySelector('[data-ex6-res-etat]') || {}).textContent || '', liste: Array.from(r.querySelectorAll('[data-ex6-membre]')).map((x) => x.getAttribute('data-ex6-membre')) }; });
      dit(ap2.liste.some((x) => /^501:/.test(x)) && /marie75/.test(ap2.etat), `${T} EX2 — toucher marie75 ⇒ exclue, dans la liste avec « Réintégrer »`, JSON.stringify(ap2));
      await cap(t.pg, N('7-exclure-fait'));
      dit(!t.erreurs.length, `${T} — aucune erreur de page`, t.erreurs.join(' | '));
    });
    await t.ctx.close();
  }
  // P1 — une IA choisie : la génération dit son avancée, un par un (« 3 messages vérifiés sur 30 »), puis la liste revient
  { const T = '1512 light IA', o = { largeur: 1512, scheme: 'light' };
    const t = await ouvrir(nav, Object.assign({}, o, { AP: APERCU, L, url: 'https://www.vinted.fr/catalog' }));
    const lotC = Object.assign({}, LOT, { ia: 'chrome', defaut: false, at: Date.now() - 3600000 });
    await t.pg.evaluate(({ lot, e, L }) => { window.__etat = e; window.__L = L; window.__ia = 'chrome'; window.__lot = lot; window.__n = 0; window.__r5 = (msg, cb) => {
      const r = (x) => { setTimeout(() => cb && cb(JSON.parse(JSON.stringify(x))), 0); return true; };
      if (msg.action === 'favorisLot') { if (msg.quoi === 'lire') return r({ ok: true, lot: window.__lot, source: 'chrome' }); if (msg.quoi === 'etat') return r({ ok: true, chrome: { etat: 'prete' }, vrm: { etat: 'prete', reste: 200, total: 300 }, ia: 'chrome', choisie: true });
        if (msg.quoi === 'generer') { window.__genCb = () => cb && cb({ ok: true, lot: JSON.parse(JSON.stringify(window.__lot)) }); return true; }
        if (msg.quoi === 'suivi') { const n = window.__n; return r({ ok: true, cours: { quoi: 'generer', n, total: 30, textes: window.__lot.textes.slice(0, n), ia: 'chrome' } }); } return r({ ok: true }); }
      if (msg.action === 'carteListes') return r(window.__L);
      if (msg.action === 'favorisAuto') return r({ ok: true, actif: true });
      return false; }; }, { lot: lotC, e: E, L });
    await essaie(T, async () => {
      await montrer(t.pg, false);
      await clic(t.pg, '.side6 [data-onglet-b="messages"]'); await clic(t.pg, '.om17 [data-onglet-b="favoris"]'); await clic(t.pg, '[data-onglet-b="favoris"]'); await t.pg.waitForTimeout(900);
      await clic(t.pg, '[data-fa14-liste] [data-fa16-generer]'); await t.pg.waitForTimeout(300);
      await t.pg.evaluate(() => { window.__n = 3; }); await t.pg.waitForTimeout(1600);
      const a = await t.pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-fa18-avance]'), b = z && z.querySelector('[role="progressbar"]'); return { la: !!z, t: z ? z.textContent.replace(/\s+/g, ' ') : '', v: b ? b.getAttribute('aria-valuenow') : null, l: document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-fa14-liste] [data-fa18-n]').length }; });
      dit(a.la && /3 messages vérifiés sur 30/.test(a.t) && a.v === '3' && a.l === 3, `${T} P1 — pendant la génération : « 3 messages vérifiés sur 30 », les 3 déjà écrits montrés`, JSON.stringify(a));
      await t.pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-fa18-avance]'); if (z) z.scrollIntoView({ block: 'start' }); }); await t.pg.waitForTimeout(200);
      await cap(t.pg, '1512-light-5-avance');
      await t.pg.evaluate(() => { window.__n = 7; }); await t.pg.waitForTimeout(1600);
      const b = await t.pg.evaluate(() => (document.getElementById('vrm-badge').shadowRoot.querySelector('[data-fa18-avance]') || {}).textContent || '');
      dit(/7 messages vérifiés sur 30/.test(b), `${T} P1 — l'avancée suit, un par un (7/30)`, b.slice(0, 120));
      await t.pg.evaluate(() => window.__genCb && window.__genCb()); await t.pg.waitForTimeout(600);
      const c = await t.pg.evaluate(() => ({ av: !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-fa18-avance]'), n: document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-fa14-liste] [data-fa18-n]').length }));
      dit(!c.av && c.n === 30, `${T} P1 — fini : la liste des 30 revient`, JSON.stringify(c));
      dit(!t.erreurs.length, `${T} — aucune erreur de page`, t.erreurs.join(' | '));
    });
    await t.ctx.close(); }
  await nav.close();
  console.log(`\nbanc favoris-ecrits-panneau : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
