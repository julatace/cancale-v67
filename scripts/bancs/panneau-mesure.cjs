// ════════════════════════════════════════════════════════════════════════
//  BANC « MESURER ET PROTÉGER » DANS LE PANNEAU (23 déc., ext. 5.779 `bilansemaine` · `exclumembre`)
//  Le VRAI vrm-badge.js + vrm-ui.js dans une page de vinted.fr (faux `chrome` : il répond ce que dirait le service worker ;
//  le fond lui-même est EXÉCUTÉ par audit-bilan-semaine-ext et audit-exclusion-membre E12). 390 px au doigt et 1512 px,
//  clair et sombre :
//   · Accueil : « Cette semaine : 3 republications, 6 messages aux favoris, au moins 11 ventes, dont au moins 4 après… » ;
//   · une OFFRE : « Exclure » ⇒ deux choix (tous mes comptes / ce compte) ⇒ le fond reçoit la clé de l'offre (tx:oid) et
//     SON choix, jamais un numéro ni un pseudo ; « Exclu : plus aucun automatisme » ;
//   · un FAVORI : « Exclure » ne coche pas la ligne ; « Sur ce compte » ⇒ la clé du favori ; Annuler ⇒ rien n'est envoyé ;
//   · Paramètres → Membres exclus : chaque membre et SA portée, « Réintégrer » renvoie SA portée.
//  Captures : BANC_CAPTURES/panneau-mesure (à regarder). Tout est inventé.
//  Mutation : BANC_EXT=<copie de l'extension> (ex. sans `exclureBouton6`) ⇒ rouge.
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
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'panneau-mesure') : path.join(__dirname, 'captures', 'panneau-mesure');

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
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { (window.__ranges = window.__ranges || []).push(copie(o)); if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } },
    };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: E || ETAT, js: BADGE, ui: UI, ap: APERCU, L });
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


(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };
  const voir = (pg, sel) => sr(pg, 'const b = Array.from(r.querySelectorAll(arg)).find((x) => x.getClientRects().length); if (b) b.scrollIntoView({ block: "center" }); return !!b;', sel);
  try {
    for (const [largeur, hauteur, mobile] of [[1512, 900, false], [390, 844, true]]) for (const scheme of ['light', 'dark']) {
      const T = `${largeur} ${scheme}`, N = (k) => `${k}-${largeur}-${scheme}`;
      console.log(`\n${T}`);
      await essaie(T + ' semaine', async () => {
        const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile });
        await montrer(t.pg, mobile);
        await voir(t.pg, '[data-accueil-semaine]');
        const s = await sr(t.pg, 'const p = Array.from(r.querySelectorAll("[data-accueil-semaine]")).find((x) => x.getClientRects().length); if (!p) return null; const b = p.getBoundingClientRect(); return { t: p.innerText.replace(/\\s+/g, " ").trim(), r: p.getAttribute("data-r"), m: p.getAttribute("data-m"), v: p.getAttribute("data-v"), x: p.getAttribute("data-x"), dedans: b.right <= innerWidth + 1 && b.width > 0 };');
        dit(s && s.t === 'Cette semaine : 3 republications, 6 messages aux favoris, au moins 11 ventes, dont au moins 4 après un message ou une republication' && s.r === '3' && s.m === '6' && s.v === '11' && s.x === '4' && s.dedans, `${T} Accueil : la phrase de la semaine, ses nombres, « au moins » quand la liste ne remonte pas au lundi`, JSON.stringify(s));
        await cap(t.pg, N('accueil-semaine'));
        const a = await lire(t.pg);
        dit(!a.debord && t.erreurs.length === 0, `${T} Accueil : rien ne déborde, aucune erreur`, JSON.stringify({ d: a.debord, e: t.erreurs }));
        await t.ctx.close();
      });
      await essaie(T + ' offre', async () => {
        const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile });
        await montrer(t.pg, mobile);
        await clic(t.pg, '[data-onglet-b="messages"]');
        await clic(t.pg, '[data-conv-b="60000"]');
        await voir(t.pg, '[data-ex6="offre"]');
        const b = await sr(t.pg, 'const b = Array.from(r.querySelectorAll("[data-ex6=\\"offre\\"]")).find((x) => x.getClientRects().length); return b ? { k: b.getAttribute("data-ex6-k"), t: b.innerText.trim() } : null;');
        dit(b && b.k === '91000000009:777' && b.t === 'Exclure', `${T} offre : « Exclure » sur la ligne de l’offre`, JSON.stringify(b));
        await clic(t.pg, '[data-ex6="offre"]');
        await voir(t.pg, '[data-ex6-choix="offre"]');
        const c = await sr(t.pg, 'const c = Array.from(r.querySelectorAll("[data-ex6-choix=\\"offre\\"]")).find((x) => x.getClientRects().length); return c ? { t: c.innerText.replace(/\\s+/g, " "), b: Array.from(c.querySelectorAll("button")).map((x) => x.innerText.trim()) } : null;');
        dit(c && JSON.stringify(c.b) === '["Sur tous mes comptes","Sur ce compte","Annuler"]', `${T} offre : deux choix et Annuler`, JSON.stringify(c));
        let a = await lire(t.pg);
        dit(!a.envoyes.some((m) => m.action === 'exclureMembre'), `${T} offre : rien n’est envoyé avant SON choix`);
        await cap(t.pg, N('offre-exclure-choix'));
        await clic(t.pg, '[data-ex6-choix="offre"] [data-ex6-portee="tous"]');
        await t.pg.waitForTimeout(200);
        a = await lire(t.pg);
        const env = a.envoyes.filter((m) => m.action === 'exclureMembre');
        const fin = await sr(t.pg, 'const e = Array.from(r.querySelectorAll("[data-ex6-etat]")).find((x) => x.getClientRects().length); return e ? e.getAttribute("data-ex6-etat") + ":" + e.innerText : null;');
        dit(env.length === 1 && env[0].source === 'offre' && env[0].tx === '91000000009' && env[0].oid === '777' && env[0].portee === 'tous' && env[0].confirme === true && !('membre' in env[0]) && !('pseudo' in env[0]), `${T} offre : « Sur tous mes comptes » ⇒ la clé de CETTE offre et SON choix, jamais un numéro ni un pseudo`, JSON.stringify(env));
        dit(fin === 'ok:Exclu : plus aucun automatisme vers ce membre.', `${T} offre : « Exclu : plus aucun automatisme vers ce membre. »`, String(fin));
        await cap(t.pg, N('offre-exclu'));
        dit(!a.debord && t.erreurs.length === 0, `${T} offre : rien ne déborde, aucune erreur`, JSON.stringify({ d: a.debord, e: t.erreurs }));
        await t.ctx.close();
      });
      await essaie(T + ' favori', async () => {
        const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile });
        await montrer(t.pg, mobile);
        await clic(t.pg, '[data-onglet-b="favoris"]');
        await t.pg.waitForTimeout(400);
        await voir(t.pg, '[data-ex6="favori"][data-ex6-k="n1"]');
        const avant = await sr(t.pg, 'return Array.from(r.querySelectorAll("[data-fav-coche]")).filter((c) => c.checked).length;');
        await clic(t.pg, '[data-ex6="favori"][data-ex6-k="n1"]');
        const apres = await sr(t.pg, 'return Array.from(r.querySelectorAll("[data-fav-coche]")).filter((c) => c.checked).length;');
        const c = await sr(t.pg, 'const c = Array.from(r.querySelectorAll("[data-ex6-choix=\\"favori\\"]")).find((x) => x.getClientRects().length); return c ? Array.from(c.querySelectorAll("button")).map((x) => x.innerText.trim()) : null;');
        dit(c && c.length === 3 && avant === apres, `${T} favori : « Exclure » ouvre les deux choix SANS cocher ni décocher la ligne`, JSON.stringify({ c, avant, apres }));
        await voir(t.pg, '[data-ex6-choix="favori"]');
        await cap(t.pg, N('favori-exclure-choix'));
        await clic(t.pg, '[data-ex6-annuler]');
        let a = await lire(t.pg);
        dit(!a.envoyes.some((m) => m.action === 'exclureMembre') && !(await sr(t.pg, 'return !!r.querySelector("[data-ex6-choix]");')), `${T} favori : Annuler ⇒ rien n’est envoyé, les choix se ferment`);
        await clic(t.pg, '[data-ex6="favori"][data-ex6-k="n1"]');
        await clic(t.pg, '[data-ex6-choix="favori"] [data-ex6-portee="compte"]');
        await t.pg.waitForTimeout(200);
        a = await lire(t.pg);
        const env = a.envoyes.filter((m) => m.action === 'exclureMembre');
        dit(env.length === 1 && env[0].source === 'favori' && env[0].favori === 'n1' && env[0].portee === 'compte' && !('membre' in env[0]), `${T} favori : « Sur ce compte » ⇒ la clé de CE favori et SON choix`, JSON.stringify(env));
        await voir(t.pg, '[data-ex6-etat]');
        await cap(t.pg, N('favori-exclu'));
        dit(!a.debord && t.erreurs.length === 0, `${T} favori : rien ne déborde, aucune erreur`, JSON.stringify({ d: a.debord, e: t.erreurs }));
        await t.ctx.close();
      });
      await essaie(T + ' liste', async () => {
        const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile });
        await montrer(t.pg, mobile);
        let a = await lire(t.pg);
        dit(!a.envoyes.some((m) => m.action === 'membresExclus'), `${T} liste : jamais lue à l’ouverture du panneau (seulement sur SA page)`, JSON.stringify(a.envoyes.map((m) => m.action)));
        await clic(t.pg, '[data-onglet-b="parametres"]');
        await clic(t.pg, '[data-par-sous-b="exclus"]');
        await t.pg.waitForTimeout(300);
        const l = await sr(t.pg, 'const s = r.querySelector("[data-ex6-liste]"); return s ? { n: s.getAttribute("data-ex6-liste"), lignes: Array.from(s.querySelectorAll("[data-ex6-membre]")).map((x) => [x.getAttribute("data-ex6-membre"), x.innerText.replace(/\\s+/g, " ").trim()]) } : null;');
        dit(l && l.n === '2' && l.lignes.length === 2 && l.lignes.some((x) => x[0] === '4242:tous' && /Tous les comptes/.test(x[1])) && l.lignes.some((x) => x[0] === '777:111' && /Compte shop_sophie/.test(x[1])), `${T} liste : Paramètres → Membres exclus, chaque membre et SA portée`, JSON.stringify(l));
        const tb = await sr(t.pg, 'const b = r.querySelector("[data-ex6-reintegrer=\\"777\\"]"); return b ? Math.round(b.getBoundingClientRect().height) : 0;');
        dit(tb >= 44, `${T} liste : « Réintégrer » ≥ 44 px`, String(tb));
        await cap(t.pg, N('membres-exclus'));
        await clic(t.pg, '[data-ex6-reintegrer="777"]');
        await t.pg.waitForTimeout(250);
        a = await lire(t.pg);
        const r = a.envoyes.filter((m) => m.action === 'membresExclus' && m.reintegrer);
        const n2 = await sr(t.pg, 'const s = r.querySelector("[data-ex6-liste]"); return s ? s.getAttribute("data-ex6-liste") : null;');
        dit(r.length === 1 && r[0].id === '777' && r[0].portee === '111' && n2 === '1', `${T} liste : « Réintégrer » renvoie SA portée (ce compte) ; la liste relue n’a plus qu’un membre`, JSON.stringify({ r, n2 }));
        dit(!a.debord && t.erreurs.length === 0, `${T} liste : rien ne déborde, aucune erreur`, JSON.stringify({ d: a.debord, e: t.erreurs }));
        await t.ctx.close();
      });
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} panneau-mesure : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
