// ════════════════════════════════════════════════════════════════════════
//  BANC « LES FAVORIS AUTOMATIQUES DISENT POURQUOI » (31 déc.) — reprend le banc « EXCLURE UN MEMBRE : TOUJOURS OU AUJOURD'HUI » (30 déc.) — le VRAI vrm-badge.js + vrm-ui.js dans une page de vinted.fr
//  (faux `chrome` : il répond ce que dirait le fond, lui-même EXÉCUTÉ par audit-exclusion-jour). 1440 et 390 px, clair et sombre :
//   · Paramètres → Membres exclus : le curseur dans le champ, SANS rien taper ⇒ la liste des membres qui ont aimé récemment,
//     du plus récent au plus ancien, chaque ligne : photo, @pseudo, l'article · « il y a 2 h » ;
//   · taper filtre ; toucher un membre ⇒ deux choix « Toujours » / « Aujourd'hui seulement » (≥ 44 px), Annuler ⇒ rien n'est envoyé ;
//   · « Aujourd'hui seulement » ⇒ le fond reçoit `duree: 'jour'` ; la liste des exclus le montre « Jusqu'à 00:00 » ; Réintégrer reste ;
//   · favoris jamais lus ⇒ UNE ligne qui le dit ; rien ne déborde, aucune erreur.
//  31 déc. : la page Favoris porte la carte d'état (vrm-fav-auto.js) — « En pause · Limite de 30 messages sur 24 h · Reprend seul à
//  HH:MM », envoyés · en file · cette heure ; « ab » tapé, une mise à jour du fond, « c » ⇒ « abc » et le curseur gardé ; la liste des
//  favoris récents tout de suite, filtrée à la frappe, Entrée = le pseudo tapé ; l'interrupteur bascule en moins de 100 ms même si le fond
//  répond en 2 s, et revient avec UNE ligne si rien n'est relu. Captures : FAVAUTO_CAPTURES=<dossier> (ext-favoris-auto-*.png, ext-exclus-*.png).
//  Ancien en-tête : Captures : BANC_CAPTURES/panneau-exclus-jour (ou EXCLUS_CAPTURES=<dossier> : exclus-<étape>-<largeur>-<thème>.png). À REGARDER.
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
const FA = fs.existsSync(path.join(EXT, 'vrm-fav-auto.js')) ? fs.readFileSync(path.join(EXT, 'vrm-fav-auto.js'), 'utf8') : '';
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-favoris-auto') : path.join(__dirname, 'captures', 'ext-favoris-auto');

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
  await pg.evaluate(({ e, js, ui, fa, ap, L }) => {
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
          else if (msg.action === 'favorisMembres' && window.__membresDelai) { const l = window.__membres; setTimeout(() => cb && cb({ ok: true, l: JSON.parse(JSON.stringify(l)), total: l.length }), window.__membresDelai); return; }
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
          else if (msg.action === 'favorisAuto') { rep = msg.actif && msg.confirme !== true ? { ok: false, code: 'confirmation' } : window.__swKo ? { ok: false, code: 'serveur', raison: 'VRM a refusé : rien n’a changé.' } : { ok: true, actif: msg.actif }; if (!window.__swKo && rep.ok) { e.site.favoris.agent.actif = msg.actif; L.automatisations.favoris.auto = Object.assign({}, L.automatisations.favoris.auto, { actif: msg.actif }); } setTimeout(() => cb && cb(rep), window.__swDelai || 0); return; }
          else if (msg.action === 'reglageAuto') rep = msg.cle === 'vinted_cadence' && msg.valeur.actionsHeure > 50 && msg.confirme !== true ? { ok: false, code: 'confirmation' } : { ok: true, relu: true };
          else if (msg.action === 'commeBleamLire') rep = { ok: true, reglages: window.__cb || (window.__cb = { methode: 'formulaire', favoris: true, messageLot: 'Bonjour {username}, je peux vous faire un prix sur un lot !', offreMin: 8, offreMax: 15 }), onglet: { tabId: 9, chemin: '/items/…/edit', etape: 'champ', travaille: true, maj: Date.now() } };
          else if (msg.action === 'commeBleamPoser') { window.__cb = Object.assign({}, window.__cb, msg.valeur); rep = { ok: true, reglages: window.__cb }; }
          else if (msg.action === 'masquerCarte') rep = msg.confirme === true ? { ok: true, faits: (msg.ids || []).map((id) => ({ id, ok: true, relu: true })) } : { ok: false };
          setTimeout(() => cb && cb(rep), 0);
        } },
      storage: { local: { get: (k, cb) => { const v = { vrmApparence: matchMedia('(prefers-color-scheme: dark)').matches ? 'sombre' : 'clair' }; if (cb) setTimeout(() => cb(v), 0); return Promise.resolve(v); }, set: (o, cb) => { (window.__ranges = window.__ranges || []).push(copie(o)); if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener(fn) { (window.__chg = window.__chg || []).push(fn); } } },
    };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    if (fa) { const u = document.createElement('script'); u.textContent = fa; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: E || ETAT, js: BADGE, ui: UI, fa: FA, ap: APERCU, L });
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

const CAP = process.env.FAVAUTO_CAPTURES || '';
const AGENT = (t) => ({ actif: true, pause: false, envoyes: 0, parHeure: 10, prochain: t + 63 * MIN, journal: [{ at: t - 19 * H, etat: 'envoye', item: '7001', qui: '7002' }],
  dernier: { etat: 'quota_jour', at: t - 2 * MIN, uid: '111', jusqua: t + 114 * MIN, limite: 30 }, avance: { etat: 'arret', code: 'jour', avenir: 54, envoyes: 0, jusqua: t + 114 * MIN, max: 30, sur: 'favoris', sautes: [], derniers: [] }, serie: null, lot: true });
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true }); if (CAP) fs.mkdirSync(CAP, { recursive: true });
  const cap = async (pg, nom, haut) => { if (haut !== false) await sr(pg, 'const s = r.querySelector("[data-fz]"); for (let x = s && s.parentElement; x; x = x.parentElement) if (x.scrollHeight > x.clientHeight) x.scrollTop = 0; return 1;'); await pg.waitForTimeout(80); try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); if (CAP) await pg.screenshot({ path: path.join(CAP, nom + '.png') }); } catch (_) {} };
  const LAUTO = (() => { const l = JSON.parse(JSON.stringify(LISTES)); l.automatisations.favoris.auto = { actif: true, parHeure: 10 }; return l; })();
  const etatAvec = (ag) => { const e = JSON.parse(JSON.stringify(ETAT)); e.site.favoris.agent = ag; return e; };
  const versFavoris = async (pg) => { await clic(pg, '[data-onglet-b="messages"]'); await pg.waitForTimeout(150); await clic(pg, '[data-onglet-b="favoris"]'); await pg.waitForTimeout(400); };
  const fond = async (pg) => { await pg.evaluate(() => { for (const f of window.__chg || []) try { f({ vrmFavorisListeLue: { newValue: Date.now() } }, 'local'); } catch (_) {} }); await pg.waitForTimeout(120); };
  try {
    // ── 1. la carte d'état : SES chiffres (limite de 30 sur 24 h, reprise, 54 en file) ──
    for (const [largeur, hauteur, mobile, scheme] of [[1440, 900, false, 'dark'], [1440, 900, false, 'light'], [390, 844, true, 'dark']]) {
      const T = `${largeur} ${scheme}`, N = `ext-favoris-auto-${largeur}-${scheme === 'light' ? 'clair' : 'sombre'}`;
      console.log(`\n${T}`);
      await essaie(T + ' carte', async () => {
        const t0 = Date.now(), ag = AGENT(t0), t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, E: etatAvec(ag), L: LAUTO });
        await t.pg.evaluate((m) => { window.__membres = m; }, MEMBRES);
        await montrer(t.pg, mobile); await versFavoris(t.pg);
        const c = await sr(t.pg, 'const s = r.querySelector("[data-fz]"); if (!s) return null; s.scrollIntoView({ block: "start" }); const b = s.getBoundingClientRect(); return { genre: s.getAttribute("data-fz"), raison: s.getAttribute("data-fz-raison"), t: s.innerText.replace(/\\s+/g, " ").trim(), w: Math.round(b.width), vu: b.width > 0 && b.height > 0 };');
        const hj = new Date(ag.dernier.jusqua).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        dit(c && c.vu && c.genre === 'pause' && c.raison === 'fz_r_quota_jour' && /En pause/.test(c.t) && /Limite de 30 messages sur 24 h\./.test(c.t) && c.t.includes('Prochain message à ' + hj), `${T} la carte dit « En pause · Limite de 30 messages sur 24 h. · Prochain message à ${hj} »`, JSON.stringify(c));
        dit(c && /0 Envoyés aujourd’hui/.test(c.t) && /54 En file/.test(c.t) && /0\/10 Cette heure/.test(c.t), `${T} … envoyés aujourd’hui · en file · cette heure n/limite`, c && c.t);
        dit(!(await sr(t.pg, 'return /tour fini/i.test(r.textContent);')), `${T} … jamais « tour fini »`);
        await t.pg.waitForTimeout(150); await cap(t.pg, N);
        dit(t.erreurs.length === 0, `${T} aucune erreur`, t.erreurs.join(' | '));
        await t.ctx.close();
      });
    }
    // ── 2. en marche, puis arrêté sans onglet ──
    await essaie('marche', async () => {
      const t0 = Date.now(), ag = Object.assign(AGENT(t0), { envoyes: 7, dernier: { etat: 'attente_favori', at: t0 - 5000, uid: '111' }, avance: { etat: 'marche', code: 'prochain', avenir: 3, envoyes: 7, sautes: [], derniers: [], prochain: { at: t0 + 40000, nom: 'camille_sneak' } } });
      const t = await ouvrir(nav, { scheme: 'dark', largeur: 1440, hauteur: 900, E: etatAvec(ag) }); await t.pg.evaluate((m) => { window.__membres = m; }, MEMBRES);
      await montrer(t.pg, false); await versFavoris(t.pg);
      const c = await sr(t.pg, 'const s = r.querySelector("[data-fz]"); return s ? { g: s.getAttribute("data-fz"), t: s.innerText.replace(/\\s+/g, " ") } : null;');
      dit(c && c.g === 'marche' && /Automatique/.test(c.t) && /Prochain message à/.test(c.t) && /Un nouveau favori attend 20 à 60 s\./.test(c.t), '1440 sombre en marche : « Automatique », « Prochain message à HH:MM »', JSON.stringify(c));
      await cap(t.pg, 'ext-favoris-auto-marche-1440-sombre');
      await t.ctx.close();
      const t2 = await ouvrir(nav, { scheme: 'dark', largeur: 1440, hauteur: 900, E: etatAvec(Object.assign(AGENT(t0), { dernier: { etat: 'onglet', at: t0, uid: '111' } })) });
      await montrer(t2.pg, false); await versFavoris(t2.pg);
      const c2 = await sr(t2.pg, 'const s = r.querySelector("[data-fz]"); return s ? { g: s.getAttribute("data-fz"), t: s.innerText.replace(/\\s+/g, " ") } : null;');
      dit(c2 && c2.g === 'arret' && /Arrêté/.test(c2.t) && /Ouvre vinted\.fr sur ce compte\./.test(c2.t), '… sans onglet vinted.fr : « Arrêté · Ouvre vinted.fr sur ce compte. »', JSON.stringify(c2));
      await t2.ctx.close();
    });
    // ── 3. Membres exclus : la liste tout de suite, la frappe gardée pendant une mise à jour du fond, Entrée = pseudo ──
    for (const [largeur, hauteur, mobile, scheme] of [[1440, 900, false, 'dark'], [390, 844, true, 'light']]) {
      const T = `exclus ${largeur} ${scheme}`, N = (k) => `ext-exclus-${k}-${largeur}-${scheme === 'light' ? 'clair' : 'sombre'}`;
      await essaie(T, async () => {
        const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, E: etatAvec(AGENT(Date.now())) });
        await t.pg.evaluate((m) => { window.__membres = m; window.__exclus = [{ site: 'vinted', id: '4242', pseudo: 'ancien_client', le: 1 }, { site: 'vinted', id: '4243', pseudo: 'jo_revente', le: 1 }]; }, MEMBRES);
        await montrer(t.pg, mobile); await clic(t.pg, '[data-onglet-b="parametres"]'); await clic(t.pg, '[data-par-sous-b="exclus"]'); await t.pg.waitForTimeout(400);
        const l0 = await sr(t.pg, 'return Array.from(r.querySelectorAll("[data-ex6-m]")).map((b) => b.getAttribute("data-ex6-m"));');
        dit(l0.join() === '7002,7001,7003,7004', `${T} la liste des favoris récents est là tout de suite, du plus récent au plus ancien`, JSON.stringify(l0));
        // « ab », une mise à jour du fond, « c »
        await sr(t.pg, 'const i = r.querySelector("[data-ex6-q]"); i.scrollIntoView({ block: "start" }); i.focus(); return 1;');
        await t.pg.keyboard.type('ab', { delay: 30 });
        await fond(t.pg); await fond(t.pg);
        await t.pg.keyboard.type('c', { delay: 30 });
        await fond(t.pg);
        const v = await sr(t.pg, 'const i = r.querySelector("[data-ex6-q]"); return { v: i.value, focus: r.activeElement === i };');
        dit(v.v === 'abc' && v.focus, `${T} « ab », une mise à jour du fond, « c » ⇒ « abc », le curseur gardé`, JSON.stringify(v));
        await sr(t.pg, 'const i = r.querySelector("[data-ex6-q]"); i.select(); return 1;');
        await t.pg.keyboard.type('lea', { delay: 30 }); await t.pg.waitForTimeout(200);
        const f = await sr(t.pg, 'return Array.from(r.querySelectorAll("[data-ex6-m]")).map((b) => b.getAttribute("data-ex6-m"));');
        const nLect = await t.pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'favorisMembres').length);
        dit(f.join() === '7001' && nLect === 1, `${T} taper « lea » filtre la liste ICI (une seule lecture du fond)`, JSON.stringify({ f, nLect }));
        await cap(t.pg, N('filtre'), false);
        // un pseudo qui n'est pas dans la liste : Entrée ⇒ ses deux choix, puis « Toujours » l'exclut par son pseudo
        await sr(t.pg, 'const i = r.querySelector("[data-ex6-q]"); i.select(); return 1;');
        await t.pg.keyboard.type('nouveau_membre', { delay: 15 }); await t.pg.keyboard.press('Enter'); await t.pg.waitForTimeout(200);
        const ch = await sr(t.pg, 'const d = r.querySelector("[data-ex6-duree-l]"); return d ? { id: d.getAttribute("data-ex6-duree-l"), h: Array.from(d.querySelectorAll("button")).map((b) => Math.round(b.getBoundingClientRect().height)) } : null;');
        dit(ch && ch.id === 'p:nouveau_membre' && ch.h.every((x) => x >= 44), `${T} Entrée sur un pseudo tapé ⇒ « Toujours » / « Aujourd’hui seulement » (≥ 44 px)`, JSON.stringify(ch));
        await cap(t.pg, N('pseudo'), false);
        await clic(t.pg, '[data-ex6-duree="toujours"]'); await t.pg.waitForTimeout(300);
        const ex = await t.pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'exclureMembre'));
        dit(ex.length === 1 && ex[0].source === 'pseudo' && ex[0].pseudo === 'nouveau_membre' && ex[0].duree === 'toujours', `${T} … le fond reçoit le PSEUDO (jamais un numéro deviné)`, JSON.stringify(ex));
        const puces = await sr(t.pg, 'return Array.from(r.querySelectorAll("[data-ex6-membre]")).map((m) => { const x = m.querySelector("[data-ex6-reintegrer]").getBoundingClientRect(); return { t: m.innerText.replace(/\\s+/g, " ").trim(), h: Math.round(x.height), w: Math.round(x.width), radius: getComputedStyle(m).borderRadius }; });');
        dit(puces.length >= 2 && puces.every((p) => p.h >= 44 && p.w >= 44), `${T} chaque exclu a son « Réintégrer » de 44 px au moins`, JSON.stringify(puces));
        await sr(t.pg, 'const s = r.querySelector("[data-ex6-liste]"); if (s) s.scrollIntoView({ block: "start" }); return 1;'); await cap(t.pg, N('puces'), false);
        dit(t.erreurs.length === 0, `${T} aucune erreur`, t.erreurs.join(' | '));
        await t.ctx.close();
      });
    }
    // ── 4. l'interrupteur bascule tout de suite, même si le fond répond en 2 s ; revient avec une ligne si rien n'est relu ──
    await essaie('interrupteur', async () => {
      const t = await ouvrir(nav, { scheme: 'dark', largeur: 1440, hauteur: 900, E: etatAvec(AGENT(Date.now())), L: LAUTO });
      await t.pg.evaluate(() => { window.__swDelai = 2000; });
      await montrer(t.pg, false); await versFavoris(t.pg);
      const trouve = await sr(t.pg, 'const b = r.querySelector("[data-ag-switch]"); if (b) b.scrollIntoView({ block: "center" }); return b ? b.getAttribute("aria-checked") : null;');
      if (trouve !== 'true') { dit(false, 'interrupteur des favoris trouvé, allumé', String(trouve)); await t.ctx.close(); return; }
      const ms = await sr(t.pg, 'const b = r.querySelector("[data-ag-switch]"); const t0 = performance.now(); b.click(); return new Promise((res) => requestAnimationFrame(() => { const x = r.querySelector("[data-ag-switch]"); res({ ms: performance.now() - t0, v: x.getAttribute("aria-checked") }); }));');
      dit(ms.v === 'false' && ms.ms < 100, `toucher « éteindre » : l’interrupteur montre « éteint » en ${Math.round(ms.ms)} ms (le fond répond en 2 s)`, JSON.stringify(ms));
      await fond(t.pg); await t.pg.waitForTimeout(300);
      const pendant = await sr(t.pg, 'return r.querySelector("[data-ag-switch]").getAttribute("aria-checked");');
      dit(pendant === 'false', '… une mise à jour du fond pendant l’attente ne le fait pas revenir', pendant);
      await cap(t.pg, 'ext-favoris-auto-interrupteur');
      await t.ctx.close();
      const t2 = await ouvrir(nav, { scheme: 'dark', largeur: 1440, hauteur: 900, E: etatAvec(AGENT(Date.now())), L: LAUTO });
      await t2.pg.evaluate(() => { window.__swKo = true; });
      await montrer(t2.pg, false); await versFavoris(t2.pg);
      await sr(t2.pg, 'r.querySelector("[data-ag-switch]").click(); return 1;');
      await t2.pg.waitForTimeout(400); await fond(t2.pg);
      const apres = await sr(t2.pg, 'const b = r.querySelector("[data-ag-switch]"); return { v: b.getAttribute("aria-checked"), t: r.textContent.includes("VRM a refusé") || !!r.querySelector("[data-vf-ko]") };');
      dit(apres.v === 'true' && apres.t, 'une écriture refusée ⇒ l’interrupteur revient « allumé » et UNE ligne dit pourquoi', JSON.stringify(apres));
      await t2.ctx.close();
    });
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-favoris-auto : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
