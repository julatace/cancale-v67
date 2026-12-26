// ════════════════════════════════════════════════════════════════════════
//  BANC « LE GRAND PANNEAU » SUR LEBONCOIN ET VESTIAIRE (19 nov., ext. 5.409) — Julien : « tout doit marcher aussi
//  pour Leboncoin et Vestiaire Collective ». Même harnais que grand-panneau.cjs (vrai vrm-badge.js + vrm-ui.js).
//  On juge : le panneau s'ouvre en grand, les annonces du compte de l'onglet (statuts), celles lues sans compte
//  DITES, les ventes, ce que le site ne permet pas dit UNE fois (favoris, automatisations), « Choisir une action »
//  sans geste qu'il n'a pas (pas de « Republier » ni d'« Offre aux favoris »), Notifications filtrées sur ce site.
//  ---------------------------------------------------------------------------------------------------------------
//  (l'en-tête d'origine suit)
//
//  Julien, 19 nov. : « je veux que l'extension prenne tout l'écran, ou une très grosse partie de l'écran sur
//  Vinted […] Fais un onglet Messages (très important), Mes annonces / mon dressing, Favoris, et Ventes. Dès qu'on
//  clique sur un élément, le grand déroulé s'affiche […] "Sécuriser le compte" ça sert à rien, tu peux enlever
//  l'onglet, et "Tout arrêter" ».
//  Le VRAI vrm-badge.js + vrm-ui.js dans une page vinted.fr (faux `chrome` : il répond ce que dirait le service
//  worker ; `carteListes` est exécuté sur le vrai background.js par scripts/audit-carte-listes.cjs). 390 px au
//  doigt et 1512 px à la souris, clair et sombre ; captures dans `captures/grand-panneau`. On juge :
//   · le panneau : ≥ 70 % de la largeur à l'ordinateur, plein écran au téléphone, dans l'écran, rien ne déborde ;
//   · cinq onglets Messages · Annonces · Favoris · Ventes · Paramètres, Messages d'abord ;
//   · Messages : les conversations du compte, « Non lus · N » filtre, toucher ⇒ la conversation (volet droit à
//     l'ordinateur, sous la rangée au téléphone) avec « Répondre sur Vinted » ;
//   · Annonces : toucher ⇒ la fiche dépliée (photos, N°, prix, prix mini, acheté, taille, marque, vues…) ;
//     « pas su » ⇒ « — », jamais un chiffre inventé ;
//   · Favoris : les étapes numérotées (1 Choisir…) et la phrase qui dit quoi faire ; le rythme « au hasard 40–90 s »
//     ou « plus prudent » à l'étape de confirmation, envoyé avec `lancer` ;
//   · plus de « Sécurité du compte » ni de « Tout arrêter » ; Paramètres : le logo (remettre en place), Détails ;
//   · Échap ferme ; cibles ≥ 44 px ; aucune erreur de page.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : la 5.408 (rouge attendu). Tout est inventé (dépôt public).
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
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'grand-panneau-sites') : path.join(__dirname, 'captures', 'grand-panneau-sites');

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
VEN[0].transporteur = 'Chronopost';
const AUTO = { offres: { actif: true, minis: 12, refus: true }, favoris: { regle: true, versions: 3, rythme: 'normal', auto: { actif: false, attenteMin: 10, attenteMax: 60, parJour: 30, parHeure: 12, heureDebut: 9, heureFin: 21 } }, baisse: null };
const NOTIFS = { vu: T0 - 3 * H, liste: [{ p: 'vinted', c: '111', s: 'ventes', id: '91000000000', t: T0 - H }, { p: 'vinted', c: '111', s: 'codes', id: '91000000002:AB12', t: T0 - 2 * H }, { p: 'vinted', c: '111', s: 'messages', id: '60000@x', t: T0 - 5 * H }, { p: 'vinted', c: '111', s: 'refus', id: 'pause@1', q: 'pause', t: T0 - 2 * J }] };
const LISTES = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_sophie' },
  annonces: { lu: T0 - 20 * MIN, aConfirmer: false, total: ANN.length, liste: ANN, toutes: TOUTES, nTous: TOUTES.length, statuts: { en_vente: 5, brouillon: 2, masque: 1, reserve: 1, vendu: 1, a_confirmer: 0 } }, automatisations: AUTO, notifications: NOTIFS, ventes: { lu: T0 - 10 * MIN, total: VEN.length, liste: VEN }, messages: { lu: T0 - 5 * MIN, liste: MSG }, autres: null };
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.410.0', code: '5.410.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: { apercu: { at: T0 - MIN, etat: 'pret', total: 8 }, file: null } },
  secu: { niveau: 'ok', texte: 'Tout va bien sur ce compte' }, toutArrete: false,
  flux: { okAt: T0 - 3 * MIN }, liens: [{ cle: 'messages', libelle: 'Messages', url: 'https://www.vinted.fr/inbox' }], capteCoupe: false };
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO4eechAAUoApeWrujeAAAAAElFTkSuQmCC', 'base64');

async function ouvrir(nav, { scheme = 'light', largeur = 1512, hauteur = 900, mobile = false, orion = false } = {}) {
  // Orion (iPhone) : le moteur WebKit n'est pas installé ici ; on joue Chromium avec l'agent et l'écran d'Orion sur iPhone.
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}, orion ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 Orion/1.0' } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String((e && e.stack) || e).slice(0, 600)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff;font-family:sans-serif"><header style="height:64px;border-bottom:1px solid #ddd;padding:20px">Une page Vinted</header><main style="padding:20px;height:2000px">Annonces…</main></body></html>' });
  });
  await pg.goto('https://www.vinted.fr/catalog');
  await pg.evaluate(({ e, js, ui, ap, L }) => {
    window.__envoyes = [];
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, cb) => {
          window.__envoyes.push(copie(msg));
          let rep = { ok: true };
          if (msg.action === 'etat') rep = copie(e);
          else if (msg.action === 'carteListes') rep = copie(L);
          else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          else if (msg.action === 'favorisCarte' && msg.quoi === 'apercu') rep = { ok: true, uid: '111', apercu: copie(ap) };
          else if (msg.action === 'favorisCarte' && msg.quoi === 'lancer') rep = msg.confirme === true ? { ok: true } : { ok: false };
          else if (msg.action === 'repondreCarte') rep = msg.confirme === true ? { ok: true } : { ok: false, raison: 'non' };
          // (intégration 21 nov.) Vestiaire · Favoris montre, depuis la 5.412, les personnes qui ont aimé (`aimesVcCarte`) : la
          // forme RÉELLE de la réponse du fond (src : background.js `aimesVcCarte`), pas un `{ ok: true }` vide qui faisait planter la page.
          else if (msg.action === 'aimesVcCarte') rep = { ok: true, compte: 'moi', appris: false, articles: [], sansArticle: true };
          setTimeout(() => cb && cb(rep), 0);
        } },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { (window.__ranges = window.__ranges || []).push(copie(o)); if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } },
    };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: ETAT, js: BADGE, ui: UI, ap: APERCU, L: LISTES });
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
    onglets: Array.from(r.querySelectorAll('[data-onglet-b]')).filter(vis).map((b) => b.getAttribute('data-onglet-b')),
    msgs: r.querySelectorAll('[data-conv]').length, volet: q('[data-volet-conv]') ? q('[data-volet-conv]').getAttribute('data-volet-conv') : null,
    convOuverte: Array.from(r.querySelectorAll('[data-conv-ouverte]')).filter(vis).map((x) => x.getAttribute('data-conv-ouverte')),
    repondre: Array.from(r.querySelectorAll('[data-geste="repondre"]')).filter(vis).map((a) => a.href),
    fiche: q('[data-fiche]') ? { id: q('[data-fiche]').getAttribute('data-fiche'), faits: Object.fromEntries(Array.from(r.querySelectorAll('[data-fiche] [data-fait]')).map((f) => [f.getAttribute('data-fait'), f.querySelector('b').innerText.replace(/\s/g, ' ')])), photos: r.querySelectorAll('[data-fiche] .ph5 img').length, desc: !!q('[data-fiche] [data-desc]') } : null,
    etape: q('[data-fav-etape]') ? q('[data-fav-etape]').getAttribute('data-fav-etape') : null, guide: q('[data-fav-guide]') ? q('[data-fav-guide]').innerText : '',
    rythme: q('[data-fav-rythme]') ? q('[data-fav-rythme]').getAttribute('data-fav-rythme') : null,
    secu: /Sécurité du compte/.test(texte), toutArreter: !!q('[data-tout-arreter]'),
    repOk: !!q('[data-rep-etat="ok"]'),
    chips: Array.from(r.querySelectorAll('[data-ann-statut]')).map((b) => b.getAttribute('data-ann-statut') + ':' + (b.innerText.split('·')[1] || '').trim()),
    annVue: q('[data-vue]') ? q('[data-vue]').getAttribute('data-vue') : null,
    lignesAnn: r.querySelectorAll('.table5 [data-annonce]').length, cartesGrille: r.querySelectorAll('.grille5 [data-annonce]').length,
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


const SITES = {
  leboncoin: { url: 'https://www.leboncoin.fr/mes-annonces', etat: { ok: true, plateforme: 'leboncoin', capte: true, offre: { etat: 'libre' }, version: '5.410.0', code: '5.410.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr' }, site: { id: 'lbc-account:moi', nom: 'Sophie' }, lbc: { compte: { ok: true, texte: 'Sophie' }, annonces: { ok: true, texte: '2 annonces' }, ventes: { ok: true, texte: '1 vente' } }, flux: { okAt: T0 - 3 * MIN }, liens: [], capteCoupe: false },
    listes: { ok: true, plateforme: 'leboncoin', compte: { id: 'moi', nom: 'Sophie' }, annonces: { lu: T0 - H, aConfirmer: false, total: 2, liste: [], toutes: [{ id: 'a1', titre: 'Paire A', prix: 80, statut: 'en_vente', url: 'https://www.leboncoin.fr/ad/a1', photos: [], photo: '' }, { id: 'a2', titre: 'Paire B', prix: 60, statut: 'masque', url: 'https://www.leboncoin.fr/ad/a2', photos: [], photo: '' }], nTous: 2, statuts: { en_vente: 1, brouillon: 0, masque: 1, reserve: 0, vendu: 0, a_confirmer: 0 }, sansCompte: 124 }, ventes: { lu: null, total: 1, liste: [{ tx: 'T1', titre: 'Paire A', prix: 80, date: T0 - H, etat: 'a_expedier', vendue: true, num: '' }] }, messages: { lu: null, site: 'leboncoin', nonlusSite: 3, liste: [] }, automatisations: { site: 'leboncoin', cle: 'lbc:moi', baisse: { actif: false, pct: null, jours: null } }, notifications: { vu: T0 - 2 * H, liste: [{ p: 'leboncoin', c: 'moi', s: 'ventes', id: 'T1', t: T0 - H }] }, autres: null } },
  vestiaire: { url: 'https://www.vestiairecollective.com/', etat: { ok: true, plateforme: 'vestiaire', capte: true, offre: { etat: 'libre' }, version: '5.410.0', code: '5.410.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr' }, site: { id: '42', nom: 'Sophie VC' }, vcCapte: { ventes: { n: 1, at: T0 - H } }, flux: { okAt: T0 - 3 * MIN }, liens: [], capteCoupe: false },
    listes: { ok: true, plateforme: 'vestiaire', compte: { id: '42', nom: 'Sophie VC' }, annonces: { lu: T0 - H, aConfirmer: false, total: 1, liste: [], toutes: [{ id: 'p1', titre: 'Sac', prix: 300, depuis: T0 - 9 * 864e5, depuisAuMoins: true, statut: 'en_vente', favoris: 7, photos: [], photo: '' }], nTous: 1, statuts: { en_vente: 1, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 }, sansCompte: 0 }, ventes: { lu: null, total: 1, liste: [{ tx: 'p9', titre: 'Sac vendu', prix: 250, date: T0 - H, etat: 'a_expedier', vendue: true, num: '', bordereau: true, transporteur: 'Chronopost' }] }, messages: { lu: T0 - H, site: 'vestiaire', liste: [{ conv: 'conv-1', qui: 'Sac', texte: 'Bonjour, prix ferme ?', at: T0 - H, nonlu: true, photo: '' }] }, automatisations: { site: 'vestiaire', cle: 'vc:42', baisse: { actif: false, pct: null, jours: null } }, notifications: { vu: T0 - 2 * H, liste: [] }, autres: null } },
};
async function ouvrirSite(nav, site, { scheme, largeur, hauteur, mobile }) {
  const S = SITES[site];
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String((e && e.stack) || e).slice(0, 600)));
  await pg.route('**/*', (r) => (/logo-vrm-96\.png/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/png', body: LOGO }) : r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;font-family:sans-serif"><main style="padding:20px;height:2000px">Le site</main></body></html>' })));
  await pg.goto(S.url);
  await pg.evaluate(({ e, js, ui, L }) => {
    window.__envoyes = [];
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
      sendMessage: (msg, cb) => { window.__envoyes.push(copie(msg)); let rep = { ok: true }; if (msg.action === 'etat') rep = copie(e); else if (msg.action === 'carteListes') rep = copie(L); else if (msg.action === 'capteLot') rep = { ok: true, lot: null }; else if (msg.action === 'aimesVcCarte') rep = { ok: true, compte: 'moi', appris: false, articles: [], sansArticle: true }; else if (msg.action === 'repondreCarte') rep = msg.confirme === true ? { ok: true } : { ok: false }; else if (msg.action === 'interessesLbc') rep = { ok: true, compte: 'moi', appris: true, annonces: [{ annonce: 'a1', n: 2, aEcrire: 1, attendent: 1 }], liste: [{ conv: 'c1', annonce: 'a1', messagesDeLui: 2, dernierAt: new Date(Date.now() - 3600000).toISOString(), attendTaReponse: true, dejaEcrit: false }, { conv: 'c2', annonce: 'a1', messagesDeLui: 1, dernierAt: new Date(Date.now() - 7200000).toISOString(), attendTaReponse: false, dejaEcrit: true }], serie: null, parToucher: 10, ecartS: [40, 90] }; else if (msg.action === 'ecrireInteressesLbc') rep = msg.confirme === true ? { accepte: true } : { accepte: false }; else if (msg.action === 'reglageAuto') rep = msg.confirme === true || !(msg.valeur && msg.valeur.actif) ? { ok: true } : { ok: false, code: 'confirmation' }; else if (msg.action === 'supprimerLbcCarte') rep = msg.sansRetour === true ? { accepte: true, etape: 'fait' } : { accepte: false, code: 'sans-retour', confirmation: { titre: 'Supprimer le N°7 de Leboncoin ?', lignes: ['N°7 · Paire A'], reste: 'L’article reste dans ton stock, avec son N°.', sansRetour: 'C’est sans retour : Leboncoin ne rend pas une annonce supprimée.', ok: 'Oui, supprimer de Leboncoin', irreversible: true } }; setTimeout(() => cb && cb(rep), 0); } },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: S.etat, js: BADGE, ui: UI, L: S.listes });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
const lireS = (pg) => pg.evaluate(() => {
  const r = document.getElementById('vrm-badge').shadowRoot, q = (s) => r.querySelector(s);
  const carte = q('.carte'), b = carte ? carte.getBoundingClientRect() : null;
  return { grand: !!(carte && carte.hasAttribute('data-grand')), on: !!(carte && carte.classList.contains('on')), w: b ? Math.round(b.width) : 0,
    onglets: [...new Set(Array.from(r.querySelectorAll('.side6 [data-onglet-b]')).map((x) => x.getAttribute('data-onglet-b')))],   // au téléphone, « Plus » répète Articles
    vx: q('[data-vx]') ? q('[data-vx]').getAttribute('data-page') : null, grpSite: Array.from(r.querySelectorAll('.side6 .grp6')).map((x) => x.textContent.trim()).join('|'),
    lignes: r.querySelectorAll('.table6 [data-annonce]').length, sansCompte: q('[data-sans-compte]') ? q('[data-sans-compte]').getAttribute('data-sans-compte') : null,
    options: Array.from(r.querySelectorAll('[data-ann-geste]')).map((o) => o.getAttribute('data-ann-geste')),   // 5.805 : la barre de boutons d'une sélection
    ventes: Array.from(r.querySelectorAll('[data-vente]')).map((x) => x.getAttribute('data-vente') + ':' + x.getAttribute('data-vente-etat')),
    favSite: q('[data-favoris-site]') ? q('[data-favoris-site]').innerText : q('[data-vc-aimes-note]') ? q('[data-vc-aimes-note]').innerText : '', autoSite: q('[data-auto-site]') ? q('[data-auto-site]').innerText : '',
    notifs: r.querySelectorAll('[data-notif]').length, msgSite: q('[data-messages-site]') ? q('[data-messages-site]').getAttribute('data-messages-site') : null, msgTexte: q('[data-messages-site]') ? q('[data-messages-site]').innerText : '', convs: r.querySelectorAll('[data-conv-b]').length, transporteur: q('[data-fait="transporteur"] b') ? q('[data-fait="transporteur"] b').innerText : '',
    debord: document.documentElement.scrollWidth > window.innerWidth };
});

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  try {
    for (const site of (process.env.SITES || 'leboncoin,vestiaire').split(',')) for (const [largeur, hauteur, mobile] of [[1512, 900, false], [390, 844, true]]) for (const scheme of ['light', 'dark']) {
      const T = `${site} ${largeur} ${scheme}`; console.log('\n' + T);
      await essaie(T, async () => {
        const t = await ouvrirSite(nav, site, { scheme, largeur, hauteur, mobile });
        await montrer(t.pg, mobile);
        await t.pg.waitForTimeout(250);
        const nl = await t.pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-accueil="v6_non_lus"] b'); return x ? x.innerText.trim() : null; });
        dit(nl === (site === 'leboncoin' ? '3' : '1'), `${T} : Accueil : « Messages non lus » dit le nombre du site, jamais un 0 pour une liste pas lue`, nl);
        await clic(t.pg, '[data-onglet-b="messages"]');
        await t.pg.waitForTimeout(250);
        let a = await lireS(t.pg);
        await t.pg.screenshot({ path: path.join(SORTIE, `${site}-messages-${largeur}-${scheme}.png`) });
        dit(site === 'leboncoin' ? a.msgSite === 'leboncoin' && /3/.test(a.msgTexte) : a.convs === 1, `${T} : Messages : ${site === 'leboncoin' ? 'les 3 non lus de CE compte, dits' : 'la conversation rangée de CE compte'}`, JSON.stringify({ s: a.msgSite, t: a.msgTexte, c: a.convs }));
        if (site === 'vestiaire') {
          await clic(t.pg, '[data-conv-b="conv-1"]');
          await t.pg.evaluate(() => { const ta = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-rep-texte="conv-1"]'); ta.value = 'Oui'; ta.dispatchEvent(new Event('input')); });
          await clic(t.pg, '[data-rep-envoyer="conv-1"]');
          await t.pg.waitForTimeout(150);
          const env = await t.pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'repondreCarte'));
          dit(env.length === 1 && env[0].conv === 'conv-1' && env[0].confirme === true, `${T} : répondre depuis le volet (chemin gardé de Vestiaire)`, JSON.stringify(env));
        }
        await clic(t.pg, '[data-onglet-b="annonces"]');
        a = await lireS(t.pg);
        await t.pg.screenshot({ path: path.join(SORTIE, `${site}-annonces-${largeur}-${scheme}.png`) });
        dit(a.on && a.grand && (mobile ? a.w >= largeur - 1 : a.w >= largeur * 0.7) && !a.debord, `${T} : le grand panneau s’ouvre aussi ici`, JSON.stringify(a));
        dit(a.onglets.join(',') === (site === 'leboncoin' ? 'accueil,annonces,ventes,messages,parametres' : 'accueil,favoris,annonces,ventes,messages,parametres') && a.vx === 'annonces' && a.grpSite.includes(site === 'leboncoin' ? 'Leboncoin' : 'Vestiaire'), `${T} : la barre latérale du site, nommé ; Favoris seulement où le site dit QUI aime (12 déc.)`, JSON.stringify({ o: a.onglets, g: a.grpSite }));
        await t.pg.evaluate(() => { const c = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ann-sel]'); c.checked = true; c.dispatchEvent(new Event('change')); });
        await t.pg.waitForTimeout(150);
        a.options = (await lireS(t.pg)).options; a.sel0 = a.options.length;
        await t.pg.screenshot({ path: path.join(SORTIE, `${site}-selection-${largeur}-${scheme}.png`) });
        dit(a.lignes === (site === 'leboncoin' ? 2 : 1) && ['baisser', 'supprimer', 'ouvrir'].every((k) => a.options.includes(k)) && !['republier', 'favoris', 'cloud'].some((k) => a.options.includes(k)), `${T} : toutes les annonces du compte de l’onglet (tous statuts, comme Vintex) ; la barre d’une sélection sans le « Republier » de Vinted ni Offre aux favoris`, JSON.stringify(a));
        if (site === 'leboncoin') {
          // 5.410 : « Supprimer » d'UNE annonce : la confirmation « sans retour » du fond, puis SON « Oui ».
          await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const c = r.querySelector('[data-ann-sel="a1"]'); c.checked = true; c.dispatchEvent(new Event('change')); });
          await t.pg.waitForTimeout(150);
          await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const s2 = r.querySelector('[data-ann-geste="supprimer"]'); if (s2) s2.click(); });
          await t.pg.waitForTimeout(250);
          const c1 = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const b = r.querySelector('[data-ann-confirme="supprimer"]'); return b ? b.innerText : ''; });
          await t.pg.screenshot({ path: path.join(SORTIE, `${site}-supprimer-${largeur}-${scheme}.png`) });
          const env1 = await t.pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'supprimerLbcCarte'));
          dit(/sans retour/.test(c1) && /Oui, supprimer de Leboncoin/.test(c1) && env1.length === 1 && env1[0].sansRetour !== true, `${T} : « Supprimer » : la confirmation « sans retour » d'abord, rien ne part`, JSON.stringify({ c1, env1 }));
          await clic(t.pg, '[data-ann-confirme-ok]');
          await t.pg.waitForTimeout(200);
          const env2 = await t.pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'supprimerLbcCarte'));
          dit(env2.length === 2 && env2[1].sansRetour === true && env2[1].confirme === true && env2[1].id === 'a1', `${T} : « Oui, supprimer de Leboncoin » ⇒ la demande part avec « sans retour »`, JSON.stringify(env2));
        }
        if (site === 'leboncoin') dit(a.sansCompte === '124', `${T} : les 124 annonces lues sans compte sont DITES, jamais montrées`, a.sansCompte);
        // 5.410 (lot lbc-vc-interesses) : Leboncoin — les intéressés et « Leur écrire » confirmé ; Vestiaire — la date « au moins ».
        if (site === 'leboncoin') {
          await clic(t.pg, '[data-onglet-b="annonces"]');
          await t.pg.waitForTimeout(200);
          await clic(t.pg, '[data-lbc-int-voir="a1"]');
          const gi = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; return { n: r.querySelector('[data-lbc-interesses]') && r.querySelector('[data-lbc-interesses]').getAttribute('data-lbc-interesses'), gens: Array.from(r.querySelectorAll('[data-lbc-int-conv]')).map((c) => c.getAttribute('data-lbc-int-conv') + ':' + (c.checked ? 'coche' : '') + (c.disabled ? 'deja' : '')) }; });
          await t.pg.evaluate(() => { const ta = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-lbc-int-texte="0"]'); ta.value = 'Bonjour, toujours dispo !'; ta.dispatchEvent(new Event('input')); ta.dispatchEvent(new Event('change')); });
          await t.pg.waitForTimeout(150);
          await clic(t.pg, '[data-lbc-int-ecrire]');
          await t.pg.screenshot({ path: path.join(SORTIE, `${site}-interesses-${largeur}-${scheme}.png`) });
          const avant = await t.pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'ecrireInteressesLbc').length);
          await clic(t.pg, '[data-lbc-int-oui]');
          const ei = await t.pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'ecrireInteressesLbc'));
          dit(gi.n === '1' && gi.gens.join(',') === 'c1:coche,c2:deja' && avant === 0 && ei.length === 1 && ei[0].annonce === 'a1' && ei[0].convs.join(',') === 'c1' && ei[0].textes[0] === 'Bonjour, toujours dispo !' && ei[0].confirme === true, `${T} : intéressés de l’annonce (déjà écrits grisés) ; « Leur écrire » ⇒ récapitulatif ⇒ SA confirmation`, JSON.stringify({ gi, ei }));
        } else {
          await clic(t.pg, '[data-onglet-b="annonces"]');
          const am = await t.pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-date-au-moins]'); return x ? x.innerText : ''; });
          dit(/au moins depuis/.test(am), `${T} : Vestiaire — date de mise en ligne « au moins » (jamais une date inventée)`, am);
        }
        const nav0 = require('./_panneau-chemin.cjs');
        await nav0.ouvrirAuto(t.pg, 'baisse');
        await clic(t.pg, '[data-ra-bascule="baisse"]');
        await clic(t.pg, '[data-ra-oui]');
        await t.pg.screenshot({ path: path.join(SORTIE, `${site}-baisse-${largeur}-${scheme}.png`) });
        const rb = await t.pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'reglageAuto'));
        dit(rb.length === 1 && rb[0].cle === 'vinted_baisse_regle' && rb[0].valeur.uid === (site === 'leboncoin' ? 'lbc:moi' : 'vc:42') && rb[0].confirme === true && (site === 'leboncoin' || !!(await t.pg.evaluate(() => document.getElementById('vrm-badge').shadowRoot.querySelector('[data-au-baisse-vc-date]')))), `${T} : baisse par règle de CE compte ${site === 'leboncoin' ? 'Leboncoin' : 'Vestiaire (date « au moins » dite)'} réglée ici, allumer ⇒ confirmation`, JSON.stringify(rb));
        await clic(t.pg, '[data-onglet-b="ventes"]');
        await clic(t.pg, '[data-fiche-b]');
        a = await lireS(t.pg);
        await t.pg.screenshot({ path: path.join(SORTIE, `${site}-ventes-${largeur}-${scheme}.png`) });
        { const sansImp = await t.pg.evaluate(() => !document.getElementById('vrm-badge').shadowRoot.querySelector('[data-imprimer],[data-imprimer-n],[data-bordereau-manque]'));
          dit(sansImp, `${T} : 5.410.2 — pas de bouton d'impression ici (le bordereau ${site === 'leboncoin' ? 'Leboncoin' : 'Vestiaire'} reste sur le site, rien n'est promis)`); }
        dit(a.ventes.length === 1 && /a_expedier/.test(a.ventes[0]) && (site === 'vestiaire' ? a.transporteur === 'Chronopost' : true), `${T} : ventes du compte (à expédier${site === 'vestiaire' ? ', transporteur lu' : ''})`, JSON.stringify(a));
        const favOuvert = await nav0.toucher(t.pg, '[data-onglet-b="favoris"]');
        const favPage = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const x = r.querySelector('[data-vx]'), c = r.querySelector('.corps6'); return { page: x && x.getAttribute('data-page'), t: c ? c.innerText.trim() : '' }; });
        dit(site === 'leboncoin' ? !favOuvert : favOuvert && favPage.page === 'favoris' && favPage.t.length > 20, `${T} : Favoris : ${site === 'leboncoin' ? 'pas de page (Leboncoin ne dit pas qui aime)' : 'la page des « j’aime »'}`, JSON.stringify([favOuvert, favPage]));
        await nav0.ouvrirAuto(t.pg, 'baisse');
        a = await lireS(t.pg);
        await t.pg.screenshot({ path: path.join(SORTIE, `${site}-automatisations-${largeur}-${scheme}.png`) });
        dit(a.autoSite.length > 20, `${T} : Automatisations : ce qui existe et ce qui arrive pour ce site, dit`, a.autoSite);
        // 5.473 : la page « Notifications » est retirée du panneau (Julien, 1er déc.).
        dit(!(await t.pg.evaluate(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-onglet-b="notifications"]'))), `${T} : plus de page « Notifications »`);
        dit(t.erreurs.length === 0, `${T} : aucune erreur de page`, JSON.stringify(t.erreurs));
        await t.ctx.close();
      });
    }
  } finally { await nav.close(); }
  console.log(ko ? `\n❌ grand-panneau-sites : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ grand-panneau-sites : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
