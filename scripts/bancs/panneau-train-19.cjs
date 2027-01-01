// ════════════════════════════════════════════════════════════════════════
//  BANC « TRAIN EXTENSION 19 » DANS LE PANNEAU (5.802.0) — le VRAI vrm-badge.js + vrm-ui.js dans une page de vinted.fr (faux
//  `chrome` : il répond ce que dirait le fond, lui-même EXÉCUTÉ par audit-train-ext-19). 390 px au doigt et 1512 px, clair et sombre :
//   G  la grille des annonces : toucher une tuile, cocher : AUCUNE <img> recréée (vidéo de Julien : tout clignotait, « voile blanc ») ;
//      la tuile cochée porte l'anneau, les autres gardent leur photo ; l'emplacement du N° sur CHAQUE tuile (« N° — » sinon), lien
//      vers la fiche dans VRM ; à 9,99 € (`numerosVrm` faux) le N° lu seul, sans lien ;
//   S  « Annonces qui stagnent » : replié, 3 rangées ouvert, « Republier ces N » n'ouvre QUE l'atelier (aucun atelierLancer) ;
//      plafond du jour atteint ⇒ bouton éteint, raison dite ;
//   A  l'aperçu de l'app complète à la portée `extension` : flouté, `inert`, `aria-hidden`, aucun chiffre, UN lien ; autre portée ⇒ rien ;
//   B  un compte BLOQUÉ par Vinted n'est pas dit sur l'Accueil ; un compte RESTREINT l'est.
//  Captures : BANC_CAPTURES/panneau-train-19 (à regarder). Tout est inventé. Mutation : BANC_EXT=<copie de l'extension> ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const os = require('os');

const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = require('./_badge-source.cjs').toutEnUn(EXT, ['vrm-ui.js']);   // (1er janv. 2027, v21) tous les fichiers, comme dans Chrome
const PUB = '';
const UI = fs.existsSync(path.join(EXT, 'vrm-ui.js')) ? fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8') : '';
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'panneau-train-19') : path.join(os.tmpdir(), 'banc-panneau-train-19');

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
LISTES.annonces.froides = { liste: [{ id: '7001', titre: ANN[1].titre, photo: ANN[1].photo, num: '121', vues: 412, favoris: 0, jours: 21 }, { id: '7004', titre: ANN[4].titre, photo: ANN[4].photo, num: '124', vues: 268, favoris: 1, jours: 15 }], n: 2, jugees: 9, pasSu: 1, seuils: { vues: 150, favoris: 1, jours: 7 } };
LISTES.annonces.deuxFois = { groupes: [{ cle: 'g1', numeros: ['120', '127'], annonces: [{ id: '7000', titre: ANN[0].titre, photo: ANN[0].photo, prix: 55, numero: '120' }, { id: '7007', titre: ANN[7].titre, photo: ANN[0].photo, prix: 90, numero: '127' }] }], ecartes: 0 };
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.410.0', code: '5.410.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', semaine: { uid: '111', jours: 14, messages: 6, republications: 3, ventes: 11, apres: 4, aVerifier: 1, auMoins: true, apresAuMoins: true }, jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: { apercu: { at: T0 - MIN, etat: 'pret', total: 8 }, file: null } },
  secu: { niveau: 'ok', texte: 'Tout va bien sur ce compte' }, toutArrete: false,
  flux: { okAt: T0 - 3 * MIN }, liens: [{ cle: 'messages', libelle: 'Messages', url: 'https://www.vinted.fr/inbox' }], capteCoupe: false };
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO4eechAAUoApeWrujeAAAAAElFTkSuQmCC', 'base64');

async function ouvrir(nav, { scheme = 'light', largeur = 1512, hauteur = 900, mobile = false, orion = false, L = LISTES, url = 'https://www.vinted.fr/catalog', E = null, mocks = null, pre = null } = {}) {
  // Orion (iPhone) : le moteur WebKit n'est pas installé ici ; on joue Chromium avec l'agent et l'écran d'Orion sur iPhone.
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, process.env.BANC_ECHELLE ? { deviceScaleFactor: Number(process.env.BANC_ECHELLE) } : {},   // BANC_ECHELLE=2 : captures à 2x (à montrer)
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}, orion ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 Orion/1.0' } : {}));
  const pg = await ctx.newPage();
  if (pre) await pg.addInitScript(pre);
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
  await pg.evaluate(({ e, js, ui, pub, ap, L }) => {
    window.__exclus = [{ site: 'vinted', id: '4242', le: '2026-12-20T10:00:00.000Z' }, { site: 'vinted', id: '777', compte: '111', le: '2026-12-21T10:00:00.000Z' }];
    window.__export = { etat: 'rien', etats: { rien: { ok: true, etat: 'rien' }, cours: { ok: true, etat: 'cours', annonces: 10, photos: 30, faites: 12, ko: 1 },
      coupe: { ok: true, etat: 'coupe', annonces: 10, photos: 30, faites: 12, ko: 1, raison: 'frein' }, fait: { ok: true, etat: 'fait', bilan: { annonces: 10, photos: 27, photosManquantes: 3, sansDescription: 1 }, parties: 1 } } };
    window.__pret = [{ id: 'f1aaaaaa', numero: '124', photo: '', nPhotos: 4, manque: [], etat: { prete: true, premier: '' }, champs: { titre: 'Nike Air Max 90 blanches 42', prix: 60, min: null, marque: 'Nike', taille: '42', etat: 'Très bon état', couleurs: ['Blanc'], matieres: [], description: 'Portées deux fois.', categorie: 'Baskets' }, grille: { etat: 'lue', tailles: ['41', '42', '43'] }, taches: {} }];
    window.__envoyes = []; window.__ouverts = []; const ouvrirVrai = window.open; window.open = (u) => { window.__ouverts.push(String(u)); return null; };
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null, onMessage: { addListener() {}, removeListener() {} },
        sendMessage: (msg, cb) => {
          window.__envoyes.push(copie(msg));
          let rep = { ok: true };
          if (window.__rep && window.__rep[msg.action]) rep = window.__rep[msg.action](msg, copie);
          else if (msg.action === 'etat') rep = copie(e);
          // 23 déc. (5.779) : la liste des membres exclus et « Exclure » (le fond, lui, est EXÉCUTÉ par audit-exclusion-membre E12).
          else if (msg.action === 'membresExclus') { if (msg.reintegrer) window.__exclus = window.__exclus.filter((x) => !(x.id === msg.id && String(x.compte || '') === String(msg.portee || ''))); rep = { ok: true, l: copie(window.__exclus) }; }
          else if (msg.action === 'exclureMembre') rep = msg.confirme === true && (msg.portee === 'tous' || msg.portee === 'compte') ? { ok: true, membre: '501', portee: msg.portee } : { ok: false, code: 'portee', raison: 'Choisis.' };
          else if (msg.action === 'carteListes') rep = copie(L);
          // 23 déc. (5.782, ext-qualite) : l'export et « Tes photos » (le fond lui-même est EXÉCUTÉ par audit-ext-qualite F et G).
          else if (msg.action === 'exportAnnonces') { const X = window.__export; if (msg.quoi === 'demarrer') X.etat = 'cours'; else if (msg.quoi === 'reprendre') X.etat = 'cours'; else if (msg.quoi === 'annuler') X.etat = 'rien'; rep = copie(X.etats[X.etat]); }
          else if (msg.action === 'pretListe') rep = { ok: true, site: 'vinted', compte: '111', articles: copie(window.__pret) };
          else if (msg.action === 'pretQualitePhotos') rep = msg.numero === '124' ? { ok: true, n: 4, aRevoir: [{ i: 1, mots: ['sombre'], w: 1080, h: 1440 }, { i: 2, mots: ['petite'], w: 300, h: 300 }], mesurees: 4, pasSu: 0 } : { ok: false };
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
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { (window.__ranges = window.__ranges || []).push(copie(o)); if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } },
    };
    if (pub) { const p = document.createElement('script'); p.textContent = pub; document.documentElement.appendChild(p); }
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: E || ETAT, js: BADGE, ui: UI, pub: PUB, ap: APERCU, L });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
const lire = (pg) => pg.evaluate(() => {
  const r = document.getElementById('vrm-badge').shadowRoot, q = (s) => r.querySelector(s);
  const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }; };
  const vis = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const carte = q('.carte');
  const ctl = Array.from(r.querySelectorAll('.carte button, .carte a[href], .carte input')).filter(vis);
  const texte = carte ? carte.innerText : '';
  return {
    carte: rect(carte), grand: !!(carte && carte.hasAttribute('data-grand')), on: !!(carte && carte.classList.contains('on')),
    onglet: q('[data-listes]') && q('[data-listes]').getAttribute('data-onglet'),
    onglets: Array.from(r.querySelectorAll('.side6 [data-onglet-b]')).filter(vis).map((b) => b.getAttribute('data-onglet-b')),
    vx: q('[data-vx]') ? { page: q('[data-vx]').getAttribute('data-page'), reduit: q('[data-vx]').hasAttribute('data-reduit'), side: rect(q('.side6')), titre: q('[data-vx-titre]') ? q('[data-vx-titre]').innerText : '', compte: q('[data-vx-compte]') ? q('[data-vx-compte]').innerText : '', maj: q('[data-vx-maj]') ? q('[data-vx-maj]').innerText : '', courant: (q('.side6 [aria-current="page"]') || { getAttribute: () => null }).getAttribute('data-onglet-b'), navW: q('.side6 .nav6') ? Math.round(q('.side6 .nav6').getBoundingClientRect().width) : 0 } : null,
    accueil: q('[data-accueil-page]') ? { tuiles: Array.from(r.querySelectorAll('[data-accueil]')).map((x) => x.getAttribute('data-accueil') + ':' + x.querySelector('b').innerText.replace(/\s/g, '')), capte: Array.from(r.querySelectorAll('[data-accueil-capte]')).map((x) => x.getAttribute('data-accueil-capte')), jauge: !!q('[data-accueil-jauge]') } : null,
    statutsMenu: Array.from(r.querySelectorAll('[data-ann-statut]')).map((c) => c.getAttribute('data-ann-statut') + ':' + c.closest('label').querySelector('b').textContent + (c.checked ? '' : '-')),
    nArticles: q('[data-ann-n]') ? Number(q('[data-ann-n]').getAttribute('data-ann-n')) : null,
    entetes: Array.from(r.querySelectorAll('.table6 .th6r .th6')).filter(vis).map((b) => b.textContent.replace(/[▲▼↑↓↕]/g, '').trim()),
    tri: q('.table6') ? q('.table6').getAttribute('data-tri') : null,
    ordreAnn: Array.from(r.querySelectorAll('.table6 [data-annonce]')).map((x) => x.getAttribute('data-annonce')),
    etiquettes: Array.from(r.querySelectorAll('.table6 .et6')).map((x) => x.getAttribute('data-statut') + ':' + (x.getAttribute('data-ton') || '')),
    ventesT: Array.from(r.querySelectorAll('.table6 [data-vente]')).map((x) => x.getAttribute('data-vente-etat')),
    logos: r.querySelectorAll('.table6 .vu-transp').length, sousTitres: Array.from(r.querySelectorAll('.table6 .st6')).map((x) => x.innerText).filter(Boolean).length,
    avatars: r.querySelectorAll('img.av6').length, initiales: r.querySelectorAll('span.av6').length, vignettesMsg: r.querySelectorAll('.vig6').length,
    autoListe: Array.from(r.querySelectorAll('[data-auto-choix]')).map((x) => x.getAttribute('data-auto-choix') + ':' + x.querySelector('[data-etat]').getAttribute('data-etat') + (x.getAttribute('aria-selected') === 'true' ? '*' : '')),
    autoSections: Array.from(r.querySelectorAll('.au6-d .sec6 h3')).filter(vis).map((x) => x.textContent.trim()), autoMessages: Array.from(r.querySelectorAll('[data-rf-texte]')).filter((t) => t.value).length, autoDemarrer: !!q('[data-auto-guide]'), apercu: q('[data-paliers-apercu]') ? q('[data-paliers-apercu]').getAttribute('data-paliers-apercu') : null,
    lienPanneau: document.getElementById('vrm-badge').getAttribute('data-lien-panneau'), adresse: location.href,
    couleursVives: (() => { const out = []; for (const el of r.querySelectorAll('.vx6 *')) { if (!vis(el)) continue; const cs = getComputedStyle(el); for (const v of [cs.color, cs.backgroundColor]) { const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/.exec(v); if (!m || (m[4] !== undefined && Number(m[4]) < 0.2)) continue; const [R, G, B] = [+m[1], +m[2], +m[3]]; if ((R > 180 && G < 90 && B < 90) || (G > 160 && R < 90 && B < 110) || (R > 120 && B > 160 && G < 90)) out.push(el.className + ':' + v); } } return out.slice(0, 5); })(),
    msgs: r.querySelectorAll('[data-conv]').length, volet: q('[data-volet-conv]') ? q('[data-volet-conv]').getAttribute('data-volet-conv') : null,
    convOuverte: Array.from(r.querySelectorAll('[data-conv-ouverte]')).filter(vis).map((x) => x.getAttribute('data-conv-ouverte')),
    repondre: Array.from(r.querySelectorAll('[data-geste="repondre"]')).filter(vis).map((a) => a.href),
    fiche: q('[data-fiche]') ? { id: q('[data-fiche]').getAttribute('data-fiche'), faits: Object.fromEntries(Array.from(r.querySelectorAll('[data-fiche] [data-fait]')).map((f) => [f.getAttribute('data-fait'), f.querySelector('b').innerText.replace(/\s/g, ' ')])), photos: r.querySelectorAll('[data-fiche] .ph5 img').length, desc: !!q('[data-fiche] [data-desc]') } : null,
    etape: q('[data-fav-etape]') ? q('[data-fav-etape]').getAttribute('data-fav-etape') : null, guide: q('[data-fav-guide]') ? q('[data-fav-guide]').innerText : '',
    rythme: q('[data-fav-rythme]') ? q('[data-fav-rythme]').getAttribute('data-fav-rythme') : null,
    secu: /Sécurité du compte/.test(texte), toutArreter: !!q('[data-tout-arreter]'),
    repOk: !!q('[data-rep-etat="ok"]'),
    confirmeM: q('[data-ann-confirme]') ? q('[data-ann-confirme]').getAttribute('data-ann-confirme') : null, resultatM: q('[data-ann-resultat]') ? q('[data-ann-resultat]').getAttribute('data-ann-resultat') : null,
    chips: Array.from(r.querySelectorAll('[data-ann-statut]')).map((b) => b.getAttribute('data-ann-statut') + ':' + (b.innerText.split('·')[1] || '').trim()),
    annVue: q('[data-vue]') ? q('[data-vue]').getAttribute('data-vue') : null,
    lignesAnn: r.querySelectorAll('.table6 [data-annonce]').length, cartesGrille: r.querySelectorAll('.grille5 [data-annonce]').length,
    action: q('[data-ann-action]') ? { off: q('[data-ann-action]').disabled, options: Array.from(q('[data-ann-action]').options).map((o) => o.value) } : null,
    cols: q('[data-cols]') ? q('[data-cols]').getAttribute('data-cols').split(' ') : [],
    coches: Array.from(r.querySelectorAll('[data-ann-sel]')).filter((c) => c.checked).length,
    ranges: window.__ranges || [],
    auto: Array.from(r.querySelectorAll('[data-auto-carte]')).map((x) => x.getAttribute('data-auto-carte') + ':' + x.querySelector('[data-etat]').getAttribute('data-etat')),
    notifs: Array.from(r.querySelectorAll('[data-notif]')).map((x) => x.getAttribute('data-notif') + ':' + x.getAttribute('data-notif-statut-l')),
    parametres: !!q('[data-parametres]'), remettre: !!q('[data-parametres] [data-replacer-logo]'), details: !!q('[data-parametres] [data-detail]'),
    petits: ctl.filter((b) => b.offsetHeight < 44 && !b.closest('.outils') && !b.closest('.detail') && b.tagName !== 'INPUT').map((b) => (b.className || b.tagName) + ':' + b.offsetHeight + ':' + (b.innerText || '').slice(0, 20)),
    debord: document.documentElement.scrollWidth > window.innerWidth || (carte && carte.scrollWidth > carte.clientWidth + 1),
    envoyes: window.__envoyes.filter((m) => m.action !== 'etat' && m.action !== 'capteLot'),
    froides: q('[data-q-froides]') ? { n: q('[data-q-froides]').getAttribute('data-q-froides'), open: q('[data-q-froides]').open, lignes: Array.from(r.querySelectorAll('[data-q-froide]')).filter((x) => (x.checkVisibility ? x.checkVisibility() : vis(x))).map((x) => x.getAttribute('data-q-froide') + ':' + x.getAttribute('data-q-vues') + ':' + x.getAttribute('data-q-favoris')) } : null,
    deux: q('[data-q-deux]') ? { n: q('[data-q-deux]').getAttribute('data-q-deux'), lignes: Array.from(r.querySelectorAll('[data-q-deux-annonce]')).filter((x) => (x.checkVisibility ? x.checkVisibility() : vis(x))).map((x) => x.getAttribute('data-q-deux-annonce')) } : null,
    exportEtat: q('[data-q-export-etat]') ? q('[data-q-export-etat]').getAttribute('data-q-export-etat') : null, exportTexte: q('[data-q-export-etat]') ? q('[data-q-export-etat]').innerText.replace(/\s+/g, ' ').trim() : '',
    qph: q('[data-pret-photos]') ? { etat: q('[data-pret-photos]').getAttribute('data-pret-photos'), ph: Array.from(r.querySelectorAll('[data-pret-photo]')).map((x) => x.getAttribute('data-pret-photo') + ':' + x.getAttribute('data-pret-photo-mots')), t: q('[data-pret-photos]').innerText.replace(/\s+/g, ' ') } : null,
  };
});
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(220); };
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(400);
};

const LISTES_VIDE = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_sophie' },
  annonces: { lu: T0 - 20 * MIN, aConfirmer: false, total: 0, liste: [], toutes: [], nTous: 0, statuts: { en_vente: 0, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 } },
  automatisations: { offres: { actif: false, minis: 0, refus: false }, favoris: { regle: false, versions: 0, rythme: 'normal', textes: [], auto: { actif: false } }, paliers: { actif: false, paliers: [], remiseMax: null, messages: 0 }, baisse: { actif: false, pct: null, jours: null } },
  notifications: { vu: T0 - H, liste: [] }, ventes: { lu: T0 - 10 * MIN, total: 0, liste: [] }, messages: { lu: T0 - 5 * MIN, liste: [] }, autres: null };

const sr = (pg, f, arg) => pg.evaluate(({ f, arg }) => { const r = document.getElementById('vrm-badge').shadowRoot; return (new Function('r', 'arg', f))(r, arg); }, { f, arg });
const remplir = (pg, sel, v) => pg.evaluate(({ sel, v }) => { const el = document.getElementById('vrm-badge').shadowRoot.querySelector(sel); if (!el) return false; el.value = v; el.dispatchEvent(new Event('input')); return true; }, { sel, v });
const LBC_ETAT = Object.assign({}, ETAT, { plateforme: 'leboncoin', site: { id: 'lbc-account:8442aaaa', nom: 'Julie (Leboncoin)', choix: 'oui', jauge: ETAT.site.jauge } });
const VC_ETAT = Object.assign({}, ETAT, { plateforme: 'vestiaire', site: { id: '777000111', nom: 'boutique_vc', choix: 'oui', jauge: ETAT.site.jauge } });
const MSG_SITE = (site) => ({ lu: T0 - 5 * MIN, site, liste: [{ conv: site === 'leboncoin' ? 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d' : '33334444-66668888', qui: site === 'leboncoin' ? 'Paire synthétique' : 'Baskets inventées', texte: 'Je vous propose…', at: T0 - H, nonlu: true, photo: '' }] });
const LBC_L = Object.assign({}, LISTES, { plateforme: 'leboncoin', compte: { id: 'lbc-account:8442aaaa', nom: 'Julie (Leboncoin)' }, offres: [], messages: MSG_SITE('leboncoin') });
const VC_L = Object.assign({}, LISTES, { plateforme: 'vestiaire', compte: { id: '777000111', nom: 'boutique_vc' }, offres: [], messages: MSG_SITE('vestiaire') });
const LBC_OFF = { ok: true, compte: '8442aaaa', liste: [{ conv: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d', offre: 'msg-offre-77', prix: 40, at: new Date(T0 - H).toISOString(), annonce: '3290000104', affiche: 50, titre: 'Paire synthétique', mini: 45 }], appris: { accepter: true, refuser: true, contrer: true } };
const VC_OFF = { ok: true, compte: '777000111', liste: [{ nego: '170000001', produit: '66668888', prix: 200, titre: 'Baskets inventées', affiche: 249, mini: 210, at: new Date(T0 - H).toISOString() }], appris: { accepter: true, refuser: true, contre: true } };


const sansNumOffre = (droits) => Object.assign({}, ETAT, { offre: { etat: 'lu', plan: droits.plan || 'pro', quotas: null, comptes: null, droits: Object.assign({ plateformes: ['vinted'], kops: true, filigrane: true, numerosVrm: true }, droits), prix: {}, at: T0, portee: droits.portee || 'complete', apercuApp: droits.apercuApp || null } });
const APERCU_APP = { version: 1, tuiles: [{ cle: 'benefice', forme: 'chiffre' }, { cle: 'stock', forme: 'liste', lignes: 3 }, { cle: 'statistiques', forme: 'courbe', points: [0.32, 0.44, 0.38, 0.58, 0.5, 0.7, 0.64] }], lien: 'https://vrm.center/?tab=settings&reglage=abonnement', cible: 'pro',
  textes: { fr: { titre: 'Dans l’app complète', benefice: 'Bénéfice', stock: 'Stock', statistiques: 'Statistiques', passer: 'Passer à 19,99 €', pourquoi: 'Aperçu, sans tes données' } } };
const STAG = { n: 5, liste: [0, 1, 2, 4, 7].map((i) => ({ id: ANN[i].id, titre: ANN[i].titre, photo: ANN[i].photo, num: ANN[i].num, jours: 30 + i * 5, vues: 4 + i, favoris: i % 2 })), reste: 12, plafond: 30, autres: 0, pasSu: 1, reglage: { jours: 30, vues: 25, favoris: 1 } };
const L_STAG = (extra) => Object.assign({}, LISTES, { annonces: Object.assign({}, LISTES.annonces, { stagnantes: Object.assign({}, STAG, extra || {}) }) });
const imgs = (pg) => sr(pg, 'return Array.from(r.querySelectorAll(".grille5 img")).map((x) => (window.__photos && window.__photos.has(x) ? "garde" : "neuf") + ":" + x.getAttribute("src"));');

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };
  const voir = (pg, sel) => sr(pg, 'const b = Array.from(r.querySelectorAll(arg)).find((x) => x.getClientRects().length); if (b) b.scrollIntoView({ block: "center" }); return !!b;', sel);
  try {
    for (const [largeur, hauteur, mobile] of [[1512, 900, false], [390, 844, true]]) for (const scheme of ['light', 'dark']) {
      const T = `${largeur} ${scheme}`, N = (k) => `${k}-${largeur}-${scheme}`;
      console.log(`\n${T}`);
      await essaie(T + ' grille', async () => {
        const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, E: sansNumOffre({}) });
        await montrer(t.pg, mobile);
        await clic(t.pg, '[data-onglet-b="annonces"]');
        await clic(t.pg, '[data-ann-vue="grille"]');
        await t.pg.waitForTimeout(300);
        await sr(t.pg, 'window.__photos = new Set(r.querySelectorAll(".grille5 img")); return 1;');
        const n0 = (await imgs(t.pg)).length;
        await clic(t.pg, '.grille5 [data-annonce="7001"]');
        await t.pg.waitForTimeout(300);
        const a1 = await imgs(t.pg);
        dit(n0 >= 9 && a1.length >= 9 && a1.every((x) => x.startsWith('garde:')), `${T} G1 toucher une tuile : aucune photo recréée (${a1.filter((x) => x.startsWith('neuf')).length} neuve(s) sur ${a1.length})`, a1.filter((x) => x.startsWith('neuf')).slice(0, 3).join());
        await clic(t.pg, '[data-ann-sel="7002"]');
        await t.pg.waitForTimeout(300);
        const a2 = await imgs(t.pg);
        dit(a2.every((x) => x.startsWith('garde:')), `${T} G2 cocher : aucune photo recréée`, a2.filter((x) => x.startsWith('neuf')).length);
        const st = await sr(t.pg, 'const li = r.querySelector("[data-ann-sel=\\"7002\\"]").closest("li"); const dbg = li.outerHTML.slice(0,90); const autre = r.querySelector("[data-ann-sel=\\"7003\\"]").closest("li"); const c = li.querySelector(".carte5"); const im = autre.querySelector("img"); return { ring: getComputedStyle(li, "::after").boxShadow, op: getComputedStyle(li.querySelector("img")).opacity, autreOp: im ? getComputedStyle(im).opacity : "1", autreFiltre: im ? getComputedStyle(im).filter : "none", dbg, sel: li.querySelector("input").checked };');
        dit(st && st.ring && st.ring !== 'none' && st.op === '1' && st.autreOp === '1' && st.autreFiltre === 'none', `${T} G3 la tuile cochée : un anneau, sa photo visible ; les autres : aucun voile`, JSON.stringify(st));
        const nums = await sr(t.pg, 'return Array.from(r.querySelectorAll(".grille5 li")).map((li) => { const n = li.querySelector("[data-num-tuile]"); return n ? (n.tagName + ":" + n.getAttribute("data-num-tuile") + ":" + (n.getAttribute("href") ? "lien" : "")) : "absent"; });');
        dit(nums.length >= 9 && nums.every((x) => x !== 'absent' && /:lien$/.test(x)) && nums.some((x) => /^A::lien$/.test(x)), `${T} G4 l’emplacement du N° sur CHAQUE tuile, « N° — » sans N°, toucher ⇒ la fiche dans VRM`, nums.join(' '));
        const hrefs = await sr(t.pg, 'return Array.from(r.querySelectorAll("[data-num-modifier]")).map((a) => a.href);');
        dit(hrefs.every((h) => /^https:\/\/vrm\.center\/\?tab=annonces&site=vinted&annonce=\d+&numero=modifier$/.test(h)), `${T} G5 le lien ouvre la fiche de CET article (identité), jamais une écriture de N° par l’extension`, hrefs[0]);
        const h44 = await sr(t.pg, 'return Array.from(r.querySelectorAll(".grille5 .num5")).map((x) => Math.round(x.getBoundingClientRect().height));');
        dit(h44.length >= 9 && h44.every((h) => h >= (mobile ? 44 : 36)), `${T} G6 l’emplacement du N° fait ${mobile ? '44 px au doigt' : '36 px à la souris'}`, h44.slice(0, 4).join());
        await voir(t.pg, '.grille5');
        await cap(t.pg, N('grille-cochee'));
        dit(t.erreurs.length === 0, `${T} aucune erreur`, t.erreurs.join(' | '));
        await t.ctx.close();
      });
      await essaie(T + ' grille 9,99', async () => {
        const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, E: sansNumOffre({ plan: 'extension', numerosVrm: false, portee: 'extension' }) });
        await montrer(t.pg, mobile);
        await clic(t.pg, '[data-onglet-b="annonces"]');
        await clic(t.pg, '[data-ann-vue="grille"]');
        // 26 déc. (Julien : « tu fais une case vide juste ») : SON N° déjà écrit reste montré, sans lien vers un écran fermé ; l'article sans N° (7003) a la case vide, qui ouvre les offres.
        const nums = await sr(t.pg, 'return Array.from(r.querySelectorAll(".grille5 li")).map((li) => { const n = li.querySelector(".num5"); return n ? { t: n.tagName, n: n.getAttribute("data-num-tuile"), v: n.getAttribute("data-num-verrou"), o: n.getAttribute("data-offres-ouvrir"), h: n.getAttribute("href"), x: n.textContent.trim() } : null; });');
        const vides = nums.filter((x) => x && x.v), ecrits = nums.filter((x) => x && x.n);
        dit(nums.length >= 9 && nums.every(Boolean) && vides.length === 1 && vides[0].v === '7003' && vides[0].t === 'BUTTON' && vides[0].o === 'pro' && !/\d/.test(vides[0].x) && ecrits.length === nums.length - 1 && ecrits.every((x) => x.t === 'SPAN' && !x.h && x.x.includes(x.n)), `${T} G7 à 9,99 € (sans N° de VRM) : SES N° montrés sans lien, la case vide de l’article sans N° ouvre les offres`, JSON.stringify(nums.slice(0, 5)));
        await t.ctx.close();
      });
      await essaie(T + ' stagnantes', async () => {
        const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, L: L_STAG() });
        await montrer(t.pg, mobile);
        await clic(t.pg, '[data-onglet-b="annonces"]');
        let s = await sr(t.pg, 'const d = r.querySelector("[data-q-stag]"); return d ? { n: d.getAttribute("data-q-stag"), open: d.open, lignes: Array.from(d.querySelectorAll("[data-q-stag-ligne]")).filter((x) => x.checkVisibility()).length } : null;');
        dit(s && s.n === '5' && !s.open && s.lignes === 0, `${T} S1 « Annonces qui stagnent » : 5, replié`, JSON.stringify(s));
        await voir(t.pg, '[data-q-stag] > summary');
        await clic(t.pg, '[data-q-stag] > summary');
        s = await sr(t.pg, 'const d = r.querySelector("[data-q-stag]"); const b = d.querySelector("[data-q-stag-republier]"); return { open: d.open, lignes: Array.from(d.querySelectorAll("[data-q-stag-ligne]")).map((x) => x.getAttribute("data-q-stag-ligne")), b: b && b.innerText, off: b && b.disabled, h: b && Math.round(b.getBoundingClientRect().height), reste: (d.querySelector("[data-q-stag-reste]") || {}).innerText || "" };');
        dit(s.open && s.lignes.length === 3 && /Republier ces 5/.test(s.b) && !s.off && s.h >= 44 && /2 autre/.test(s.reste), `${T} S2 ouvert : 3 rangées, « 2 autre(s) », « Republier ces 5 » (44 px)`, JSON.stringify(s));
        await voir(t.pg, '[data-q-stag]');
        await cap(t.pg, N('stagnantes'));
        const avant = (await lire(t.pg)).envoyes.length;
        await clic(t.pg, '[data-q-stag-republier]');
        await t.pg.waitForTimeout(400);
        const env = (await lire(t.pg)).envoyes.slice(avant);
        dit(!env.some((m) => m.action === 'atelierLancer') && env.some((m) => m.action === 'atelierVerifier' && Array.isArray(m.tous || m.ids)), `${T} S3 « Republier ces 5 » ouvre l’atelier (vérification) — rien ne part sans SON « Lancer »`, env.map((m) => m.action).join());
        const at = await sr(t.pg, 'return !!r.querySelector("[data-atelier-lancer]");');
        dit(at, `${T} S4 l’atelier est ouvert, son « Lancer » à lui`);
        await cap(t.pg, N('stagnantes-atelier'));
        await t.ctx.close();
        const t2 = await ouvrir(nav, { scheme, largeur, hauteur, mobile, L: L_STAG({ reste: 0, liste: [] , n: 5, autres: 5 }) });
        await montrer(t2.pg, mobile);
        await clic(t2.pg, '[data-onglet-b="annonces"]');
        await clic(t2.pg, '[data-q-stag] > summary');
        const s2 = await sr(t2.pg, 'const b = r.querySelector("[data-q-stag-republier]"); return { off: b && b.disabled, raison: (r.querySelector("[data-q-stag-raison]") || {}).innerText || "" };');
        dit(s2.off === true && /Limite du jour/.test(s2.raison), `${T} S5 plafond du jour atteint ⇒ bouton éteint, la limite dite`, JSON.stringify(s2));
        await t2.ctx.close();
        const t3 = await ouvrir(nav, { scheme, largeur, hauteur, mobile, L: L_STAG({ reste: null }) });
        await montrer(t3.pg, mobile);
        await clic(t3.pg, '[data-onglet-b="annonces"]');
        await clic(t3.pg, '[data-q-stag] > summary');
        const s3 = await sr(t3.pg, 'const b = r.querySelector("[data-q-stag-republier]"); return { off: b && b.disabled, raison: (r.querySelector("[data-q-stag-raison]") || {}).innerText || "" };');
        dit(s3.off === true && /pas lu/.test(s3.raison), `${T} S6 compteur du jour pas lu ⇒ bouton éteint, la raison dite`, JSON.stringify(s3));
        await t3.ctx.close();
      });
      await essaie(T + ' apercu', async () => {
        const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, E: sansNumOffre({ plan: 'extension', numerosVrm: false, portee: 'extension', apercuApp: APERCU_APP }) });
        await montrer(t.pg, mobile);
        await clic(t.pg, '[data-onglet-b="accueil"]');
        await t.pg.waitForTimeout(250);
        // 26 déc. : l'aperçu flouté (`apercu-app`) est remplacé par « Avec Pro » (vrm-accueil.js) : quatre cases fermées, aucun montant, chacune ouvre les offres.
        const a = await sr(t.pg, 'const s = r.querySelector("[data-mz-avec]"); if (!s) return null; const c = Array.from(s.querySelectorAll("[data-mz-avec-case]")); return { cases: c.map((x) => x.getAttribute("data-mz-avec-case")), ouvrent: c.every((x) => x.getAttribute("data-offres-ouvrir") === "pro"), verrous: s.querySelectorAll(".mz-vr svg").length, chiffres: /\\d/.test(s.textContent), tout: !!s.querySelector("header [data-offres-ouvrir=pro]"), vu: s.getClientRects().length > 0, ancien: !!r.querySelector("[data-apercu-app]") };');
        dit(a && a.vu && a.cases.join() === 'benefice,stock,achats,acheteurs' && a.ouvrent && a.verrous === 4 && a.tout && !a.chiffres && !a.ancien, `${T} A1 à 9,99 € Vinted : « Avec Pro », quatre cases fermées, aucun chiffre, chacune ouvre les offres`, JSON.stringify(a));
        await voir(t.pg, '[data-mz-avec]');
        await cap(t.pg, N('apercu-app'));
        await t.ctx.close();
        const t2 = await ouvrir(nav, { scheme, largeur, hauteur, mobile, E: sansNumOffre({ portee: 'complete', apercuApp: APERCU_APP }) });
        await montrer(t2.pg, mobile);
        await clic(t2.pg, '[data-onglet-b="accueil"]');
        dit(await sr(t2.pg, 'return !!r.querySelector("[data-mz]") && !r.querySelector("[data-mz-avec], [data-apercu-app]");'), `${T} A2 Pro ⇒ l’Accueil sans « Avec Pro »`);
        await t2.ctx.close();
      });
      await essaie(T + ' offres', async () => {
        const pre = `window.__envoyesO = []; window.__rep = { offresCompte: (m) => { window.__envoyesO.push(m); if (m.quoi === 'parrainLien') return { ok: true, code: 'ABCD2345', lien: 'https://vrm.center/r/ABCD2345' }; if (m.quoi === 'site') return m.confirme === true ? { ok: true, plateformeSolo: { id: 'vinted' } } : { ok: false, code: 'confirme' }; return { ok: true, connecte: true, plan: 'extension', actif: true, statut: 'active', finPeriode: '2027-01-24', annuleFinPeriode: false, peutGerer: true, proprietaire: false, configure: true, paiementOuvert: true, essaiDispo: false, droits: { plateformes: ['ebay'], app: 'ebay' }, mentionTva: 'ttc', portee: 'ebay', apercuApp: null,
          grille: { gratuit: { id: 'gratuit', ouvert: true, texte: null, limites: null }, extension: { id: 'extension', ouvert: true, texte: '9,99 € / mois', annuel: { ouvert: false }, limites: null }, pro: { id: 'pro', ouvert: true, texte: '19,99 € / mois', annuel: { ouvert: false }, limites: null }, illimite: { id: 'illimite', ouvert: false, texte: null, annuel: { ouvert: false }, limites: null } }, places: undefined }; } };`;
        const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, pre, E: sansNumOffre({ plan: 'extension', plateformes: ['ebay'], portee: 'ebay' }) });
        await montrer(t.pg, mobile);
        await clic(t.pg, '[data-onglet-b="accueil"]');
        await clic(t.pg, '[data-offres-ouvrir]');
        await t.pg.waitForTimeout(500);
        const o = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const v = r.querySelector('[data-offres-feuille]'); if (!v) return null; return { tva: Array.from(v.querySelectorAll('[data-of8-tva]')).map((x) => x.getAttribute('data-of8-tva') + ':' + x.innerText), versions: Array.from(v.querySelectorAll('[data-version-offre]')).map((x) => x.getAttribute('data-version-offre')), site: !!v.querySelector('[data-of8-site]'), ebay: /ebay/i.test((v.querySelector('[data-of8-site="autre"]') || v).innerText) || !!v.querySelector('[data-version-offre$=":ebay"]') }; });
        dit(o && o.tva.length === 1 && o.tva[0] === 'ttc:TTC', `${T} O1 « TTC » dit une fois, sous les prix des offres`, JSON.stringify(o && o.tva));
        dit(o && o.versions.includes('extension:vinted') && o.versions.includes('pro:vinted'), `${T} O2 le panneau vend la version Vinted (dite sur la carte)`, JSON.stringify(o && o.versions));
        dit(o && o.site && !o.ebay, `${T} O3 offre rangée sur un autre site : « Passer sur Vinted » proposé, l’autre site pas nommé, aucune version eBay vendue`, JSON.stringify(o));
        const ml = await t.pg.evaluate(() => { const v = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-of8-mon-lien]'); return v ? { e: v.getAttribute('data-of8-mon-lien'), t: (v.querySelector('[data-of8-lien-texte]') || {}).innerText, c: !!v.querySelector('[data-of8-copier]'), f: (v.querySelector('[data-of8-filleuls]') || {}).href } : null; });
        dit(ml && ml.e === 'lu' && ml.t === 'https://vrm.center/r/ABCD2345' && ml.c && /tab=parrainage/.test(ml.f || ''), `${T} O6 « Ton lien de parrain » : le lien lu, « Copier », « Voir mes filleuls »`, JSON.stringify(ml));
        // v21 : la feuille ouverte est GARDÉE par un rendu du panneau (elle rejouait son fondu depuis zéro, remontait, perdait le code tapé).
        const garde = await t.pg.evaluate(async () => { const r = document.getElementById('vrm-badge').shadowRoot, v = r.querySelector('[data-offres-feuille]'), att = (n) => new Promise((f) => setTimeout(f, n)); await att(400);
          v.scrollTop = 60; const haut = v.scrollTop, dedans = v.firstElementChild; let n = 0; const a = chrome.runtime.sendMessage; chrome.runtime.sendMessage = function (...x) { n++; return a.apply(this, x); };
          let refaites = 0; const mo = new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((x) => { if (x.nodeType === 1 && x.matches('[data-offres-feuille]')) refaites++; }))); mo.observe(r, { childList: true, subtree: true });
          const m = r.querySelector('[data-onglet-b="accueil"]'); for (let i = 0; i < 3; i++) { m.click(); await att(60); }
          await att(700); mo.disconnect(); chrome.runtime.sendMessage = a; const w = r.querySelector('[data-offres-feuille]');
          return { meme: w === v, contenu: !!dedans && w.firstElementChild === dedans, refaites, op: getComputedStyle(w).opacity, haut, apres: w.scrollTop, messages: n }; });
        dit(garde.meme && garde.contenu && garde.refaites === 0 && garde.op === '1' && garde.apres === garde.haut, `${T} O7 un rendu du panneau garde la feuille : même élément, même contenu, visible, même défilement`, JSON.stringify(garde));
        dit(garde.messages < 25, `${T} O8 le panneau au repos ne redemande rien en boucle (réponse du fond pour un autre compte)`, garde.messages);
        await cap(t.pg, N('offres-site'));
        await t.pg.evaluate(() => { const v = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-of8-site]'); if (v) v.click(); });
        await t.pg.waitForTimeout(300);
        let env = await t.pg.evaluate(() => window.__envoyesO.filter((m) => m.quoi === 'site'));
        const conf = await t.pg.evaluate(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-of8-site-confirme]'));
        dit(conf && env.length === 0, `${T} O4 toucher ⇒ SA confirmation d’abord, rien ne part`, JSON.stringify(env));
        await cap(t.pg, N('offres-site-confirme'));
        await t.pg.evaluate(() => { const v = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-of8-site-oui]'); if (v) v.click(); });
        await t.pg.waitForTimeout(400);
        env = await t.pg.evaluate(() => window.__envoyesO.filter((m) => m.quoi === 'site'));
        dit(env.length === 1 && env[0].plateforme === 'vinted' && env[0].confirme === true, `${T} O5 « Passer sur Vinted » confirmé ⇒ le geste site part (vinted, confirmé)`, JSON.stringify(env));
        dit(t.erreurs.length === 0, `${T} aucune erreur`, t.erreurs.join(' | '));
        await t.ctx.close();
      });
      await essaie(T + ' bloque', async () => {
        const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, pre: "window.__rep = { santeCarte: () => ({ ok: true, ici: '111', comptes: [           { uid: '111', nom: 'shop_sophie', sante: { etat: 'bon', raison: 'bon' } },           { uid: '333', nom: 'julieta_banc', sante: { etat: 'pause', raison: 'bloque', geste: 'bloque' }, bloque: 'banni' },           { uid: '444', nom: 'compte_restreint', sante: { etat: 'pause', raison: 'restreint', date: '2026-12-30' } }] }) }; " });
        await montrer(t.pg, mobile);
        await clic(t.pg, '[data-onglet-b="accueil"]');
        await t.pg.waitForTimeout(600);
        await clic(t.pg, '[data-onglet-b="accueil"]');
        const b = await sr(t.pg, 'const s = r.querySelector("[data-accueil-restreint]"); return { ids: s ? Array.from(s.querySelectorAll("[data-sante-compte]")).map((x) => x.getAttribute("data-sante-compte")) : [], texte: (r.querySelector("[data-accueil-page]") || {}).innerText || "" };');
        dit(!b.ids.includes('333') && !/julieta_banc/.test(b.texte), `${T} B1 un compte BLOQUÉ n’est pas dit sur l’Accueil`, JSON.stringify(b.ids));
        dit(b.ids.includes('444'), `${T} B2 un compte RESTREINT (temporaire) l’est encore`, JSON.stringify(b.ids));
        await cap(t.pg, N('accueil-sans-bloque'));
        await t.ctx.close();
      });
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} panneau-train-19 : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
