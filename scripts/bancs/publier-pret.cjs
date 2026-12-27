// ════════════════════════════════════════════════════════════════════════════
//  BANC — PRÉPARER À L'AVANCE, LE ROBOT DEMANDE, ON PUBLIE (15 déc., ext. 5.666.0 `publierpret`)
//
//  Julien : « On doit pouvoir sélectionner la catégorie, le prix, absolument tout dans l'extension et dans VRM […] préparer
//  ça à l'avance. Dès qu'on allume l'extension, le robot demande pour publier et on publie. » Le VRAI panneau (vrm-badge.js +
//  vrm-publier.js), le VRAI robot (vrm-capte.js) et le VRAI fond (background.js en vm, `_pont-panneau.cjs`), base inventée.
//   P1  « ?vrm=panneau&page=publier » : la carte « À publier » s'ouvre, les articles numérotés (photo, N°, titre, état) ;
//   P2  la fiche : chaque champ (titre, catégorie, prix, prix mini, marque, taille, état, couleurs, matière, colis,
//       description) ; une saisie part au fond et revient « Enregistré dans VRM » ; la base a la saisie (`vrm_fiches_modifs`) ;
//   P3  la catégorie : l'ARBRE servi par Vinted (`vinted_catalogue`), du haut à la feuille ; la recherche ;
//   P4  « Plus tard » : la tâche attend le robot (rien ne part) ;
//   R1  le robot, à l'allumage : « 2 articles attendent ce compte. Je les publie ? » + la pile + [Publier] [Plus tard] [Voir] ;
//       celui d'un autre compte n'est pas proposé ;
//   R2  « Publier » : « C'est parti… », puis « 1/2 en ligne · N° 41 » (sur l'identifiant rendu), « La suivante vers… »,
//       puis le bilan « Fini : 2 sur 2 en ligne. » ;
//   R3  « Plus tard » : « D'accord. Je redemanderai… », la question ne revient pas à la page suivante ;
//   L1-L5 (15 déc., Julien : « je vais publier que 1. Je dois avoir la liste qui déroule ») : « Voir » déroule SUR PLACE la
//       liste des 3 articles prêts (vignette, site · compte, titre, N° · prix), toutes les cases cochées ; il en décoche 2 ⇒
//       « Publier 1 » ; 0 coché ⇒ éteint + « Coche au moins un article. » ; SEUL le coché part ; les 2 autres restent en
//       attente et ne sont pas reproposés à la page suivante ;
//   T1-T3 ordinateur SEULEMENT : le paquet Orion (iPhone) ne pose jamais la question (ni liste ni « Publier »), et un
//       « Publier » envoyé quand même au fond est refusé (`telephone`) ;
//   C1-C4 (15 déc., Julien : « toutes les catégories, absolument tout ») : hors chaussures, la taille vient de la GRILLE servie
//       par Vinted pour la catégorie : une robe (Femmes > Vêtements > Robes, grille S/M/L) ⇒ un menu S/M/L, « M » choisi ⇒
//       enregistré, plus rien ne manque ; un vase (Maison > Décoration > Vases, lu SANS taille) ⇒ « Pas de taille », « Prête » ;
//       une jupe dont la grille n'est pas lue ⇒ « Lire les tailles de Vinted » (la page « Vendre » de l'onglet, une lecture) ⇒ le
//       menu de SA grille ;
//   cibles ≥ 44 px dans la fiche, rien ne déborde, aucune erreur de page.
//  Images : 390 (tactile) et 1512, clair et sombre. `BANC_EXT=<arbre>/vinted-sync-extension` : le code d'avant ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || (process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'publier-pret') : path.join(__dirname, 'captures', 'publier-pret'));
const TAILLES = (arg('tailles') || '390,1512').split(',');
const THEMES = (arg('themes') || 'clair,sombre').split(',');
const SCENES = arg('scenes') ? arg('scenes').split(',') : null;   // ex. --scenes=categories (sinon toutes)
const jouer = (n) => !SCENES || SCENES.includes(n);
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const VIGNETTE = (teinte) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#EDEBE7"/><path d="M14 78c10-2 22-10 30-22 4-6 12-8 18-4l10 7c8 5 18 8 30 8 6 0 8 4 8 9v6H14z" fill="${teinte}"/><path d="M14 84h96v8H14z" fill="#fff"/></svg>`;
const IMG = (t) => 'data:image/svg+xml;base64,' + Buffer.from(VIGNETTE(t)).toString('base64');
const PHOTO_404 = 'https://www.vinted.fr/banc/photo-absente';   // le banc la sert en 404 (une photo qui ne charge pas)
const IMG_JPEG = 'data:image/jpeg;base64,' + Buffer.from('vignette-inventee').toString('base64');

// Un arbre de catégories INVENTÉ, de la forme que Vinted sert (`catalogs` imbriqués).
const ARBRE = { catalogs: [
  { id: 5, title: 'Hommes', catalogs: [{ id: 1231, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets', catalogs: [] }, { id: 1238, title: 'Bottes', catalogs: [] }, { id: 1233, title: 'Sandales', catalogs: [] }] }, { id: 2050, title: 'Vêtements', catalogs: [{ id: 76, title: 'Sweats', catalogs: [] }] }] },
  { id: 1904, title: 'Femmes', catalogs: [{ id: 16, title: 'Chaussures', catalogs: [{ id: 2632, title: 'Baskets', catalogs: [] }] }] },
] };
const fiche = (id, numero, o = {}) => Object.assign({ id, numero, origine: 'en-attente', titre: '', description: '', categorie: '', marque: '', taille: '', etat: '', couleurs: [], colis: '', prix: null, creeAt: new Date(Date.now() - Number(numero) * 60000).toISOString(), depot: { photos: ['p1', 'p2'], couverture: 'p1' } }, o);
function lignesBanc(FA, cleNum, avec46) {
  const f41 = fiche('ea41aaaaa', '41', { titre: 'Nike Air Max 90 blanches 42', description: 'Portées deux fois, semelle propre, boîte d’origine.', categorie: 'Hommes > Chaussures > Baskets', marque: 'Nike', taille: '42', etat: 'Très bon état', couleurs: ['Blanc'], colis: 'moyen', prix: 65 });
  const f42 = fiche('ea42aaaaa', '42', { titre: 'Adidas Samba OG noires 41', description: 'Très bon état, lacets neufs, aucune trace.', categorie: 'Hommes > Chaussures > Baskets', marque: 'Adidas', taille: '41', etat: 'Très bon état', couleurs: ['Noir'], colis: 'moyen', prix: 70 });
  const f43 = fiche('ea43aaaaa', '43', { titre: 'New Balance 550 crème', marque: 'New Balance', taille: '43' });
  const f44 = fiche('ea44aaaaa', '44', { titre: 'Puma Suede bleues 40', description: 'Bon état, quelques marques sur le daim.', categorie: 'Hommes > Chaussures > Baskets', marque: 'Puma', taille: '40', etat: 'Bon état', couleurs: ['Bleu'], colis: 'moyen', prix: 45 });
  const f45 = fiche('ea45aaaaa', '45', { titre: 'Asics Gel-Lyte III grises 44', description: 'Bon état, semelle propre.', categorie: 'Hommes > Chaussures > Baskets', marque: 'Asics', taille: '44', etat: 'Bon état', couleurs: ['Gris'], colis: 'moyen', prix: null });
  const f46 = fiche('ea46aaaaa', '46', { titre: 'Converse Chuck 70 hautes écru 42', description: 'Très bon état, toile propre.', categorie: 'Hommes > Chaussures > Baskets', marque: 'Converse', taille: '42', etat: 'Très bon état', couleurs: ['Beige'], colis: 'moyen', prix: 55 });
  const t = Date.now() - 3 * 3600e3;
  const j46 = avec46 ? FA.faDemande({ site: 'vinted', brouillon: f46.id, numero: '46', compte: P.UID, attendre: true }, null, t + 4000, cleNum) : null;
  const j41 = FA.faDemande({ site: 'vinted', brouillon: f41.id, numero: '41', compte: P.UID, attendre: true }, null, t, cleNum);
  const j42 = FA.faDemande({ site: 'vinted', brouillon: f42.id, numero: '42', compte: P.UID, attendre: true }, null, t + 1000, cleNum);
  const j44 = FA.faDemande({ site: 'vinted', brouillon: f44.id, numero: '44', compte: '222', attendre: true }, null, t + 2000, cleNum);
  const j45 = FA.faDemande({ site: 'vinted', brouillon: f45.id, numero: '45', compte: P.UID, attendre: true }, null, t + 3000, cleNum);
  return { lignes: {
    vrm_fiches_neuves_banc: null,
    vrm_aussi_file: { v: 1, rev: 1, jobs: Object.assign({ [j41.cle]: j41.job, [j42.cle]: j42.job, [j44.cle]: j44.job, [j45.cle]: j45.job }, j46 ? { [j46.cle]: j46.job } : {}) },
    vinted_catalogue: { corps: JSON.stringify(ARBRE) },
    studio_photos_41: { numero: '41', photos: [{ id: 'p1', img: PHOTO_404 }] }, studio_photos_42: { numero: '42', photos: [{ id: 'p1', img: IMG_JPEG }] },
    studio_photos_43: { numero: '43', photos: [{ id: 'p1', img: IMG_JPEG }] }, studio_photos_44: { numero: '44', photos: [{ id: 'p1', img: IMG_JPEG }] },
    studio_photos_45: { numero: '45', photos: [{ id: 'p1', img: IMG_JPEG }] }, studio_photos_46: { numero: '46', photos: [{ id: 'p1', img: IMG_JPEG }] },
  }, fiches: Object.assign({ [f41.id]: f41, [f42.id]: f42, [f43.id]: f43, [f44.id]: f44, [f45.id]: f45 }, avec46 ? { [f46.id]: f46 } : {}), cles: [j41.cle, j42.cle, j44.cle, j45.cle] };
}
async function monde(FA, cleNum, avec46) {
  const L = lignesBanc(FA, cleNum, avec46);
  delete L.lignes.vrm_fiches_neuves_banc;
  const m = await P.monde({ lignes: L.lignes, store: { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } } });
  const main = m.f.lignes.main.data || m.f.lignes.main; main.vrm_fiches_neuves = L.fiches;
  // La publication sur Vinted elle-même (le dépôt du formulaire) est jugée ailleurs (audit-atelier-publier, banc publier-article) :
  // ici elle rend l'issue qu'un site rendrait, par le MÊME chemin d'écriture de la file (`faEcrire`, `faApres`, `prApresTache`).
  const C = m.f.ctx; m.publies = [];
  // `chrome.storage.session` (« Plus tard », les décochés : jusqu'à la prochaine ouverture du navigateur), comme Chrome.
  if (!C.chrome.storage.session) { const ses = {}; const cl = (k) => (Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k || {}));
    C.chrome.storage.session = { get: async (k) => { const o = {}; for (const c of cl(k)) if (ses[c] !== undefined) o[c] = JSON.parse(JSON.stringify(ses[c])); return o; }, set: async (o) => { Object.assign(ses, JSON.parse(JSON.stringify(o))); }, remove: async (k) => { for (const c of [].concat(k)) delete ses[c]; } }; }
  C.relaisSessionOwner = async () => P.OWNER;   // la session VRM du banc (la base cloisonnée n'est pas sondée ici)
  C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
  C.faVintedTache = async (p) => {
    m.publies.push(p.job.numero);
    await C.faEcrire(p.cle, (x) => (x.etat === 'attente' ? Object.assign(x, { etat: 'en-cours', maj: Date.now() }) : null));
    const r = { etat: 'publiee', id: '77' + p.job.numero + '000', lien: 'https://www.vinted.fr/items/77' + p.job.numero + '000' };
    await C.faEcrire(p.cle, (x) => C.faApres(x, r, Date.now()));
    await C.prApresTache(p.job, r);
    return { fait: p.cle };
  };
  return { m, L };
}
// Dans la page : le robot (racine ouverte par le pont) et la carte « À publier » du panneau.
const LIRE_ROBOT = () => {
  const h = document.querySelector('vrm-robot'); const r = h && h.shadowRoot; if (!r) return null;
  const c = r.querySelector('[data-coin]');
  return { pub: c ? c.getAttribute('data-pub') || '' : '', k: c ? c.getAttribute('data-pub-k') || '' : '', prets: c ? c.getAttribute('data-pub-prets') || '' : '', dit: ((r.querySelector('[data-dit]') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
    fiches: Array.from(r.querySelectorAll('[data-fiches] .fiche')).map((f) => f.textContent.replace(/\s+/g, ' ').trim()),
    boutons: Array.from(r.querySelectorAll('[data-dit] button, .acts button')).map((b) => (b.textContent || '').trim()),
    casses: Array.from(r.querySelectorAll('[data-fiches] img')).filter((i) => i.complete && i.naturalWidth === 0).length, vides: r.querySelectorAll('[data-fiches] [data-ph-vide]').length,
    liste: c ? c.getAttribute('data-pub-liste') || '' : '', listeVue: !!(r.querySelector('[data-liste]') && !r.querySelector('[data-liste]').hidden),
    lignes: Array.from(r.querySelectorAll('[data-liste] [data-pub-ligne]')).map((l) => ({ cle: l.getAttribute('data-pub-ligne'), coche: !!(l.querySelector('input') || {}).checked, t: l.textContent.replace(/\s+/g, ' ').trim(), img: !!l.querySelector('img,[data-ph-vide]'), h: Math.round(l.getBoundingClientRect().height) })),
    oui: (() => { const b = r.querySelector('[data-pub-oui]'); return b ? { t: b.textContent.trim(), off: b.disabled, n: b.getAttribute('data-pub-n') } : null; })(),
    note: (() => { const n = r.querySelector('[data-note]'); return n && !n.hidden ? n.textContent.trim() : ''; })(),
    debord: (() => { const b = r.querySelector('[data-bulle]'); if (!b) return false; const q = b.getBoundingClientRect(); return q.right > window.innerWidth + 1 || q.left < -1; })() };
};
const LIRE_PANNEAU = () => {
  const h = document.getElementById('vrm-badge'); const r = h && h.shadowRoot; if (!r) return null;
  const q = (s) => r.querySelector(s);
  const vis = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const sec = q('[data-pret]'); const carte = q('.carte');
  const ctl = Array.from(r.querySelectorAll('[data-pret] button, [data-pret] input, [data-pret] select, [data-pret] textarea')).filter(vis).filter((b) => !b.closest('.pb-fil') && !b.closest('summary'));
  return { pret: sec ? sec.getAttribute('data-pret') : null, n: sec ? sec.getAttribute('data-pret-n') : null,
    lignes: Array.from(r.querySelectorAll('[data-pret-ouvrir]')).map((b) => b.textContent.replace(/\s+/g, ' ').trim()),
    fiche: q('[data-pret-fiche]') ? q('[data-pret-fiche]').getAttribute('data-pret-fiche') : null,
    manque: q('[data-pret-fiche]') ? q('[data-pret-fiche]').getAttribute('data-pret-manque') : null,
    champs: Array.from(r.querySelectorAll('[data-pret-ligne]')).map((x) => x.getAttribute('data-pret-ligne')),
    cat: (q('[data-pret-cat]') || {}).textContent || '',
    noeuds: Array.from(r.querySelectorAll('[data-pret-noeud],[data-pret-feuille]')).map((b) => b.getAttribute('data-pret-noeud') || b.getAttribute('data-pret-feuille')),
    absent: !!q('[data-pret-cat-absent]'),
    statut: q('[data-pret-statut]') ? { k: q('[data-pret-statut]').getAttribute('data-pret-statut'), t: q('[data-pret-statut]').textContent } : null,
    publier: q('[data-pret-publier="maintenant"]') ? { off: q('[data-pret-publier="maintenant"]').disabled } : null,
    petits: ctl.filter((b) => b.getBoundingClientRect().height < 40).map((b) => (b.getAttribute('data-pret-champ') || b.className || b.tagName) + ':' + Math.round(b.getBoundingClientRect().height)),
    casses: Array.from(r.querySelectorAll('img.pb-ph')).filter((i) => i.complete && i.naturalWidth === 0).length, vides: r.querySelectorAll('[data-ph-vide]').length,
    aucune: Array.from(r.querySelectorAll('[data-pret] select option')).some((o) => /^(Aucune|None|Ninguna|Nessuna|Keine)$/.test((o.textContent || '').trim())),
    debord: document.documentElement.scrollWidth > window.innerWidth || !!(carte && carte.scrollWidth > carte.clientWidth + 1) };
};
async function attendre(pg, lire, cond, max = 8000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(lire).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(80); }
  return e;
}
const sr = (pg, sel, fn) => pg.evaluate(({ sel, fn }) => { const h = document.getElementById('vrm-badge'); const el = h && h.shadowRoot && h.shadowRoot.querySelector(sel); if (!el) return false; new Function('el', fn)(el); return true; }, { sel, fn });
const clic = async (pg, sel) => { const r = await sr(pg, sel, 'el.click()'); await pg.waitForTimeout(250); return r; };
const poser = async (pg, sel, v) => { const r = await sr(pg, sel, `el.value = ${JSON.stringify(v)}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));`); await pg.waitForTimeout(250); return r; };
const clicRobot = (pg, sel) => pg.evaluate((s) => { const h = document.querySelector('vrm-robot'); const b = h && h.shadowRoot && h.shadowRoot.querySelector(s); if (b) b.click(); return !!b; }, sel);
async function teinter(pg, theme) { if (theme === 'sombre') await pg.evaluate(() => { document.body.style.background = '#121212'; document.body.style.color = '#ddd'; }); }
const ligneBase = (m, id) => { const l = m.f.lignes[id]; return l && l.data ? l.data : l; };

// C1-C4 : un vêtement à grille S/M/L, un objet sans taille, une grille pas encore lue (base inventée, forme de Vinted).
const ARBRE_TOUT = { catalogs: [
  { id: 1904, title: 'Femmes', catalogs: [{ id: 4, title: 'Vêtements', catalogs: [{ id: 10, title: 'Robes', catalogs: [] }, { id: 11, title: 'Jupes', catalogs: [] }] }, { id: 16, title: 'Chaussures', catalogs: [{ id: 2632, title: 'Baskets', catalogs: [] }] }] },
  { id: 1918, title: 'Maison', catalogs: [{ id: 1920, title: 'Décoration', catalogs: [{ id: 1934, title: 'Vases', catalogs: [] }] }] },
  { id: 2309, title: 'Électronique', catalogs: [{ id: 3661, title: 'Jeux vidéo et consoles', catalogs: [{ id: 3025, title: 'Consoles', catalogs: [] }] }] },
] };
async function sceneCategories(nav, FA, cleNum, cfg, theme, photos) {
  const commun = { description: 'Très bon état, propre, envoi soigné.', etat: 'Très bon état', colis: 'petit', couleurs: ['Bleu'] };
  const f47 = fiche('ea47aaaaa', '47', Object.assign({}, commun, { titre: 'Robe Zara fleurie', categorie: 'Femmes > Vêtements > Robes', marque: 'Zara', taille: '', prix: 25 }));
  const f48 = fiche('ea48aaaaa', '48', Object.assign({}, commun, { titre: 'Vase en grès bleu', categorie: 'Maison › Décoration › Vases', marque: 'Sans marque', taille: '', prix: 18 }));
  const f49 = fiche('ea49aaaaa', '49', Object.assign({}, commun, { titre: 'Jupe plissée H&M', categorie: 'Femmes > Vêtements > Jupes', marque: 'H&M', taille: '', prix: 12 }));
  const lignes = { vrm_aussi_file: { v: 1, rev: 1, jobs: {} }, vinted_catalogue: { corps: JSON.stringify(ARBRE_TOUT) },
    vinted_tailles_10: { v: 1, cat: 10, options: [{ id: 206, t: 'S' }, { id: 207, t: 'M' }, { id: 208, t: 'L' }], at: new Date().toISOString() },
    vinted_tailles_1934: { v: 1, cat: 1934, sansTaille: true, options: [], at: new Date().toISOString() },
    studio_photos_47: { numero: '47', photos: [{ id: 'p1', img: IMG_JPEG }] }, studio_photos_48: { numero: '48', photos: [{ id: 'p1', img: IMG_JPEG }] }, studio_photos_49: { numero: '49', photos: [{ id: 'p1', img: IMG_JPEG }] } };
  const m = await P.monde({ lignes, store: { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } } });
  const main = m.f.lignes.main.data || m.f.lignes.main; main.vrm_fiches_neuves = { [f47.id]: f47, [f48.id]: f48, [f49.id]: f49 };
  const C = m.f.ctx; C.relaisSessionOwner = async () => P.OWNER; C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
  // La page « Vendre » de Vinted rend la grille de la jupe (S, M) : le VRAI rangement (`rangerGrilleTailles`) la garde et la publie.
  const lues = []; C.grilleTailles = async (uid, acc, cat) => { lues.push(String(cat)); return C.rangerGrilleTailles(cat, { attributes: [{ code: 'size', required: true, configuration: { options: [{ id: 206, title: 'S' }, { id: 207, title: 'M' }] } }] }); };
  const t = await P.ouvrir(nav, m, Object.assign({}, cfg, { scheme: theme === 'sombre' ? 'dark' : 'light', url: 'https://www.vinted.fr/catalog?vrm=panneau&page=publier' }));
  const nom = `${cfg.largeur} ${theme}`;
  const photo = async (n) => { if (!photos) return; fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.waitForTimeout(250); await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.largeur}-${theme}-${n}.png`) }); };
  const TAILLE = () => { const h = document.getElementById('vrm-badge'); const r = h && h.shadowRoot; const l = r && r.querySelector('[data-pret-ligne="taille"]'); const sel = l && l.querySelector('select');
    const f = r && r.querySelector('[data-pret-fiche]');
    return { fiche: f ? f.getAttribute('data-pret-fiche') : null, manque: f ? f.getAttribute('data-pret-manque') : null, etat: l ? l.getAttribute('data-pret-taille') || (sel && sel.getAttribute('data-pret-taille')) : null, t: l ? l.textContent.replace(/\s+/g, ' ').trim() : '',
      options: sel ? Array.from(sel.options).filter((o) => o.value).map((o) => o.value) : [], valeur: sel ? sel.value : null, h: sel ? Math.round(sel.getBoundingClientRect().height) : null,
      lire: !!(l && l.querySelector('[data-pret-grille-lire]')), statut: (r && r.querySelector('[data-pret-statut]')) ? r.querySelector('[data-pret-statut]').getAttribute('data-pret-statut') : null }; };
  try {
    await teinter(t.pg, theme);
    let a = await attendre(t.pg, LIRE_PANNEAU, (e) => e.pret === 'liste', 10000);
    if (!a || a.pret !== 'liste') { await t.montrer(); a = await attendre(t.pg, LIRE_PANNEAU, (e) => e.pret === 'liste', 8000); }
    const li = (n) => (a && a.lignes || []).find((x) => new RegExp('N°\\s*' + n + '(?!\\d)').test(x)) || '';
    dit(!!a && a.lignes.length === 3 && /Il manque : la taille/.test(li(47)) && /Prête/.test(li(48)) && !/Il manque/.test(li(48)) && /Il manque : la taille/.test(li(49)),
      `${nom} · C1 hors chaussures : la robe et la jupe « Il manque : la taille », le vase (sans taille chez Vinted) « Prête »`, JSON.stringify(a && a.lignes));
    await photo('c1-liste');
    await clic(t.pg, '[data-pret-ouvrir="ea47aaaaa"]');
    let x = await attendre(t.pg, TAILLE, (e) => e.fiche === 'ea47aaaaa' && e.etat, 5000);
    dit(!!x && x.etat === 'lue' && x.options.join() === 'S,M,L' && !x.valeur && /taille/.test(x.manque), `${nom} · C2 la robe : la taille est un menu de SA grille Vinted (S, M, L), rien de choisi d'office`, JSON.stringify(x));
    await photo('c2-robe-grille');
    await poser(t.pg, '[data-pret-champ="taille"]', 'M');
    x = await attendre(t.pg, TAILLE, (e) => e.statut === 'ok' && e.manque === '', 6000);
    const mods = ligneBase(m, 'vrm_fiches_modifs');
    dit(!!x && x.manque === '' && x.valeur === 'M' && mods && mods.fiches.ea47aaaaa && mods.fiches.ea47aaaaa.taille && mods.fiches.ea47aaaaa.taille.v === 'M', `${nom} · C2 « M » choisi : enregistré dans VRM, plus rien ne manque`, JSON.stringify({ x, mods }));
    dit(!!x && x.h >= 40, `${nom} · C2 le menu des tailles se touche au doigt (≥ 40 px)`, String(x && x.h));
    await photo('c2b-robe-m');
    const retour = await sr(t.pg, '[data-pret-retour]', 'el.click()'); if (retour) await attendre(t.pg, LIRE_PANNEAU, (e) => e.pret === 'liste', 4000);
    await clic(t.pg, '[data-pret-ouvrir="ea48aaaaa"]');
    x = await attendre(t.pg, TAILLE, (e) => e.fiche === 'ea48aaaaa' && e.etat, 5000);
    dit(!!x && x.etat === 'sans' && /Pas de taille/.test(x.t) && x.manque === '', `${nom} · C3 le vase : « Pas de taille pour cette catégorie », rien ne manque`, JSON.stringify(x));
    await photo('c3-vase');
    const retour2 = await sr(t.pg, '[data-pret-retour]', 'el.click()'); if (retour2) await attendre(t.pg, LIRE_PANNEAU, (e) => e.pret === 'liste', 4000);
    await clic(t.pg, '[data-pret-ouvrir="ea49aaaaa"]');
    x = await attendre(t.pg, TAILLE, (e) => e.fiche === 'ea49aaaaa' && e.etat, 5000);
    dit(!!x && x.etat === 'pas-lue' && x.lire && /taille/.test(x.manque), `${nom} · C4 la jupe : grille pas lue ⇒ « Lire les tailles de Vinted », la taille manque (jamais devinée)`, JSON.stringify(x));
    await photo('c4-jupe-pas-lue');
    await clic(t.pg, '[data-pret-grille-lire]');
    x = await attendre(t.pg, TAILLE, (e) => e.etat === 'lue', 8000);
    dit(!!x && x.etat === 'lue' && x.options.join() === 'S,M' && lues.join() === '11' && (ligneBase(m, 'vinted_tailles_11') || {}).options, `${nom} · C4 lue sur la page « Vendre » (catégorie 11) : le menu de SA grille (S, M), publiée pour VRM`, JSON.stringify({ x, lues }));
    await photo('c4b-jupe-lue');
    dit(!t.erreurs.length, `${nom} · C aucune erreur de page`, JSON.stringify(t.erreurs));
  } finally { await t.fermer(); }
}

async function sceneRobot(nav, FA, cleNum, cfg, theme, photos) {
  const { m } = await monde(FA, cleNum);
  const t = await P.ouvrir(nav, m, Object.assign({}, cfg, { robot: true, scheme: theme === 'sombre' ? 'dark' : 'light' }));
  const nom = `${cfg.largeur} ${theme}`;
  const photo = async (n) => { if (!photos) return; fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.largeur}-${theme}-${n}.png`) }); };
  try {
    await teinter(t.pg, theme);
    const e1 = await attendre(t.pg, LIRE_ROBOT, (e) => e.pub === 'question' && e.fiches.length > 0 && /\?$/.test(e.dit), 15000);
    dit(!!e1 && e1.pub === 'question' && /^2 articles attendent ce compte\. Je les publie \?/.test(e1.dit) && e1.fiches.length === 2 && /N° 41/.test(e1.fiches.join(' ')) && !/N° 4[45]/.test(e1.fiches.join(' ')),
      `${nom} · R1 à l'allumage : « 2 articles attendent ce compte. Je les publie ? », la pile (N° 41, 42), jamais l'article d'un autre compte`, JSON.stringify(e1));
    dit(!!e1 && ['Publier tout', 'Plus tard', 'Voir'].every((b) => e1.boutons.includes(b)), `${nom} · R1 trois gestes : Publier tout · Plus tard · Voir`, e1 && JSON.stringify(e1.boutons));
    dit(!m.publies.length, `${nom} · R1 rien ne part avant SON « Publier »`, JSON.stringify(m.publies));
    await t.pg.waitForTimeout(800);
    const ev = await t.pg.evaluate(LIRE_ROBOT);
    dit(ev && ev.casses === 0 && ev.vides >= 2, `${nom} · R1 photo absente (404) ou illisible : l'emplacement neutre, jamais l'icône cassée`, JSON.stringify(ev && { c: ev.casses, v: ev.vides }));
    await photo('1-question');
    await clicRobot(t.pg, '[data-pub-oui]');
    const e2 = await attendre(t.pg, LIRE_ROBOT, (e) => /un par un\.$/.test(e.dit), 8000);
    dit(!!e2 && /C’est parti : je les publie un par un\./.test(e2.dit), `${nom} · R2 « C'est parti : je les publie un par un. »`, e2 && e2.dit);
    await photo('2-parti');
    const e3 = await attendre(t.pg, LIRE_ROBOT, (e) => /1\/2 en ligne · N° 41/.test(e.dit), 15000);
    dit(!!e3 && m.publies.join(',') === '41', `${nom} · R2 « 1/2 en ligne · N° 41 » (l'identifiant rendu par le site), une seule partie`, JSON.stringify({ e3, p: m.publies }));
    await t.pg.waitForTimeout(300); await photo('3-un-en-ligne');
    const e4 = await attendre(t.pg, LIRE_ROBOT, (e) => /1\/2 en ligne · prochain dans [1-3] min/.test(e.dit), 15000);
    dit(!!e4 && m.publies.length === 1 && ['Pause', 'Arrêter'].every((b) => e4.boutons.includes(b)), `${nom} · R2 « 1/2 en ligne · prochain dans N min » (1 à 3 min au hasard) + Pause · Arrêter, la suivante attend`, JSON.stringify({ e4, p: m.publies }));
    await photo('4-suivante');
    const sl = m.f.ctx.chrome.storage.local; const s = (await sl.get('vrmRobotPub')).vrmRobotPub; if (s) { s.prochain = Date.now() - 1; await sl.set({ vrmRobotPub: s }); }
    const e5 = await attendre(t.pg, LIRE_ROBOT, (e) => /Fini : 2 sur 2 en ligne\./.test(e.dit), 20000);
    const j45 = ligneBase(m, 'vrm_aussi_file').jobs['vinted:45'];
    dit(j45 && j45.etat === 'attente' && !j45.confirme && !m.publies.includes('45'), `${nom} · R2 la fiche N° 45 (sans prix) n'est jamais proposée ni publiée`, JSON.stringify(j45));
    dit(!!e5 && m.publies.join(',') === '41,42' && e5.pub === 'fini' && e5.k === '2/2', `${nom} · R2 le bilan « Fini : 2 sur 2 en ligne. »`, JSON.stringify({ e5, p: m.publies }));
    await t.pg.waitForTimeout(300); await photo('5-fini');
    const j44 = ligneBase(m, 'vrm_aussi_file').jobs['vinted:44'];
    dit(j44 && j44.etat === 'attente' && !j44.confirme, `${nom} · R2 l'article de l'autre compte attend toujours`, JSON.stringify(j44));
    dit(!t.erreurs.length, `${nom} · aucune erreur de page`, JSON.stringify(t.erreurs));
  } finally { await t.fermer(); }
}
async function sceneRobotTard(nav, FA, cleNum, cfg, theme, photos) {
  const { m } = await monde(FA, cleNum);
  const t = await P.ouvrir(nav, m, Object.assign({}, cfg, { robot: true, scheme: theme === 'sombre' ? 'dark' : 'light' }));
  const nom = `${cfg.largeur} ${theme}`;
  try {
    await teinter(t.pg, theme);
    await attendre(t.pg, LIRE_ROBOT, (e) => e.pub === 'question', 12000);
    await clicRobot(t.pg, '[data-pub-tard]');
    const e = await attendre(t.pg, LIRE_ROBOT, (x) => /Je redemanderai/.test(x.dit), 6000);
    dit(!!e && e.pub === 'plus-tard' && !m.publies.length, `${nom} · R3 « Plus tard » : « D'accord. Je redemanderai à la prochaine ouverture. », rien ne part`, JSON.stringify(e));
    if (photos) { fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.waitForTimeout(300); await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.largeur}-${theme}-6-plus-tard.png`) }); }
    await t.pg.reload(); await t.fermer();
    const t2 = await P.ouvrir(nav, m, Object.assign({}, cfg, { robot: true, scheme: theme === 'sombre' ? 'dark' : 'light' }));
    try {
      const e2 = await attendre(t2.pg, LIRE_ROBOT, (x) => x.pub === 'question', 4000);
      dit(!e2 || e2.pub !== 'question', `${nom} · R3 la page suivante : la question ne revient pas`, JSON.stringify(e2));
    } finally { await t2.fermer(); }
  } catch (x) { await t.fermer(); throw x; }
}
// L1-L5 : la liste qui se déroule, 1 coché sur 3, SEUL le coché part.
const cocher = (pg, cle, v) => pg.evaluate(({ cle, v }) => { const h = document.querySelector('vrm-robot'); const l = h && h.shadowRoot && h.shadowRoot.querySelector(`[data-pub-ligne="${cle}"] input`); if (!l) return false; if (l.checked !== v) l.click(); return true; }, { cle, v });
async function sceneListe(nav, FA, cleNum, cfg, theme, photos) {
  const { m } = await monde(FA, cleNum, true);
  const t = await P.ouvrir(nav, m, Object.assign({}, cfg, { robot: true, scheme: theme === 'sombre' ? 'dark' : 'light' }));
  const nom = `${cfg.largeur} ${theme}`;
  const photo = async (n) => { if (!photos) return; fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.largeur}-${theme}-${n}.png`) }); };
  try {
    await teinter(t.pg, theme);
    const e1 = await attendre(t.pg, LIRE_ROBOT, (e) => e.pub === 'question' && /\?$/.test(e.dit), 15000);
    dit(!!e1 && /^3 articles attendent ce compte/.test(e1.dit) && e1.oui && e1.oui.t === 'Publier tout' && e1.oui.n !== '0' && !e1.listeVue, `${nom} · L1 « 3 articles attendent ce compte » + « Publier tout », la liste repliée`, JSON.stringify(e1 && { d: e1.dit, o: e1.oui, l: e1.listeVue }));
    await clicRobot(t.pg, '[data-pub-voir]');
    let e = await attendre(t.pg, LIRE_ROBOT, (x) => x.listeVue && x.lignes.length === 3 && x.lignes.every((l) => l.img), 6000);
    const cles = e ? e.lignes.map((l) => l.cle) : [];
    dit(!!e && e.liste === 'ouverte' && e.lignes.length === 3 && e.lignes.every((l) => l.coche) && ['41', '42', '46'].every((n) => e.lignes.some((l) => new RegExp('N° ' + n + '\\b').test(l.t)))
      && e.lignes.every((l) => /Vinted/.test(l.t) && /€/.test(l.t)) && e.boutons.includes('Replier'),
      `${nom} · L2 « Voir » déroule SUR PLACE : 3 lignes (vignette, Vinted · compte, titre, N° · prix), toutes cochées`, JSON.stringify(e && e.lignes));
    dit(!!e && e.lignes.every((l) => l.h >= 44) && !e.debord, `${nom} · L2 lignes ≥ 44 px, la bulle ne déborde pas`, JSON.stringify(e && { h: e.lignes.map((l) => l.h), d: e.debord }));
    const c41 = cles.find((c) => /41$/.test(c)), c42 = cles.find((c) => /42$/.test(c)), c46 = cles.find((c) => /46$/.test(c));
    await cocher(t.pg, c41, false); await cocher(t.pg, c42, false); await cocher(t.pg, c46, false);
    e = await attendre(t.pg, LIRE_ROBOT, (x) => x.oui && x.oui.off, 3000);
    dit(!!e && e.oui.off && e.oui.t === 'Publier 0' && e.note === 'Coche au moins un article.', `${nom} · L3 rien de coché ⇒ « Publier » éteint, la raison dite`, JSON.stringify(e && { o: e.oui, n: e.note }));
    await cocher(t.pg, c41, true);
    e = await attendre(t.pg, LIRE_ROBOT, (x) => x.oui && x.oui.t === 'Publier 1', 3000);
    dit(!!e && !e.oui.off && e.oui.n === '1' && !e.note && e.lignes.filter((l) => l.coche).length === 1, `${nom} · L3 1 coché sur 3 ⇒ « Publier 1 »`, JSON.stringify(e && { o: e.oui, n: e.note }));
    await t.pg.waitForTimeout(400); await photo('7-liste-1-sur-3');
    await t.pg.waitForTimeout(1500);
    const e15 = await t.pg.evaluate(LIRE_ROBOT);
    dit(!!e15 && e15.pub === 'question' && e15.listeVue && !m.publies.length, `${nom} · L3 la liste dépliée reste, rien ne part avant SON « Publier 1 »`, JSON.stringify(e15 && { p: e15.pub, l: e15.listeVue, x: m.publies }));
    await clicRobot(t.pg, '[data-pub-oui]');
    e = await attendre(t.pg, LIRE_ROBOT, (x) => /restent en attente\.$/.test(x.dit), 9000);
    dit(!!e && /^2 autres restent en attente\.$/.test(e.dit), `${nom} · L4 « 2 autres restent en attente. »`, e && e.dit);
    e = await attendre(t.pg, LIRE_ROBOT, (x) => /Fini : 1 en ligne\./.test(x.dit), 20000);
    const J = ligneBase(m, 'vrm_aussi_file').jobs;
    dit(!!e && m.publies.join(',') === '41' && J['vinted:42'].etat === 'attente' && !J['vinted:42'].confirme && J['vinted:46'].etat === 'attente' && !J['vinted:46'].confirme,
      `${nom} · L4 SEUL le coché part (N° 41) ; 42 et 46 restent en attente, sans accord`, JSON.stringify({ p: m.publies, j42: J['vinted:42'], j46: J['vinted:46'] }));
    await t.fermer();
    const t2 = await P.ouvrir(nav, m, Object.assign({}, cfg, { robot: true, scheme: theme === 'sombre' ? 'dark' : 'light' }));
    try {
      const e2 = await attendre(t2.pg, LIRE_ROBOT, (x) => x.pub === 'question', 4500);
      dit(!e2 || e2.pub !== 'question', `${nom} · L5 les décochés ne sont pas reproposés avant la prochaine ouverture`, JSON.stringify(e2));
      dit(!t.erreurs.length && !t2.erreurs.length, `${nom} · aucune erreur de page`, JSON.stringify([t.erreurs, t2.erreurs]));
    } finally { await t2.fermer(); }
  } catch (x) { await t.fermer().catch(() => {}); throw x; }
}
// T1-T3 : l'iPhone (paquet Orion) — jamais de question, jamais de liste, un « Publier » envoyé quand même est refusé.
async function sceneTelephone(nav, FA, cleNum, cfg, theme, photos, pageAussi) {
  const { m } = await monde(FA, cleNum, true);
  m.f.ctx.__vrmOrionCompat = true;   // le paquet Orion pose ce drapeau dans le fond ET (pageAussi) dans la page
  const t = await P.ouvrir(nav, m, Object.assign({}, cfg, { robot: true, telephone: pageAussi, scheme: theme === 'sombre' ? 'dark' : 'light' }));
  const nom = `${cfg.largeur} ${theme} ${pageAussi ? 'Orion' : 'fond Orion seul'}`;
  try {
    await teinter(t.pg, theme);
    const e = await attendre(t.pg, LIRE_ROBOT, (x) => x.pub === 'telephone' || x.pub === 'question', 15000);
    await t.pg.waitForTimeout(1500);
    const e2 = await t.pg.evaluate(LIRE_ROBOT);
    dit(!!e && e.pub === 'telephone' && e2.pub !== 'question' && !e2.lignes.length && !e2.oui, `${nom} · T1 aucune question de publier, aucune liste, aucun « Publier »`, JSON.stringify({ e, e2 }));
    const r = await m.f.ctx.prRobotOui('https://www.vinted.fr/catalog', 1, ['vinted:41'], []);
    const J = ligneBase(m, 'vrm_aussi_file').jobs;
    dit(r && r.ok === false && r.code === 'telephone' && !J['vinted:41'].confirme && !m.publies.length, `${nom} · T2 un « Publier » envoyé quand même au fond : refusé (telephone), rien d'accordé`, JSON.stringify({ r, j: J['vinted:41'] }));
    if (photos) { fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.largeur}-${theme}-8-iphone.png`) }); }
    dit(!t.erreurs.length, `${nom} · aucune erreur de page`, JSON.stringify(t.erreurs));
  } finally { await t.fermer(); }
}
async function scenePanneau(nav, FA, cleNum, cfg, theme, photos) {
  const { m } = await monde(FA, cleNum);
  const t = await P.ouvrir(nav, m, Object.assign({}, cfg, { scheme: theme === 'sombre' ? 'dark' : 'light', url: 'https://www.vinted.fr/catalog?vrm=panneau&page=publier' }));
  const nom = `${cfg.largeur} ${theme}`;
  const photo = async (n) => { if (!photos) return; fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.waitForTimeout(250); await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.largeur}-${theme}-${n}.png`) }); };
  try {
    await teinter(t.pg, theme);
    let a = await attendre(t.pg, LIRE_PANNEAU, (e) => e.pret === 'liste', 10000);
    if (!a || a.pret !== 'liste') { await t.montrer(); a = await attendre(t.pg, LIRE_PANNEAU, (e) => e.pret === 'liste', 8000); }
    // (27 déc., publications) Un article déjà dans la file est dans « Publications en attente » (banc publications-attente-ext), jamais écrit deux fois.
    const fa = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const f = r.querySelector('[data-fa]'); if (f && f.getAttribute('data-fa') === 'ferme') r.querySelector('[data-fa-tete]').click(); return new Promise((ok) => setTimeout(() => ok([...r.querySelectorAll('[data-fa-l]')].map((x) => x.innerText.replace(/\s+/g, ' '))), 600)); });
    dit(!!a && a.pret === 'liste' && a.lignes.length === 1 && /N°\s*43.*Il manque : la catégorie/.test(a.lignes[0]) && fa.length === 4 && fa.some((x) => /À compléter : le prix/.test(x)) && fa.some((x) => /à toi de dire/.test(x)),
      `${nom} · P1 « page=publier » ouvre « À publier » : l'article pas encore en attente, ce qui manque nommé ; les 4 autres dans « Publications en attente »`, JSON.stringify({ l: a && a.lignes, fa }));
    await t.pg.waitForTimeout(600);
    { const x = await t.pg.evaluate(LIRE_PANNEAU); dit(x && x.casses === 0 && x.vides >= 1, `${nom} · P1 photos absentes ou illisibles : l'emplacement neutre dans la liste, jamais l'icône cassée`, JSON.stringify(x && { c: x.casses, v: x.vides })); }
    await photo('p1-liste');
    await clic(t.pg, '[data-pret-ouvrir="ea43aaaaa"]');
    a = await attendre(t.pg, LIRE_PANNEAU, (e) => e.pret === 'fiche', 4000);
    const attendus = ['titre', 'categorie', 'prix', 'min', 'marque', 'taille', 'etat', 'couleur', 'couleur2', 'matiere', 'colis', 'description'];
    dit(!!a && a.fiche === 'ea43aaaaa' && attendus.every((k) => a.champs.includes(k)) && /categorie/.test(a.manque) && a.publier && a.publier.off,
      `${nom} · P2 la fiche N° 43 : tous les champs, le manque dit, « Publier maintenant » éteint tant qu'il manque`, JSON.stringify(a));
    await t.pg.waitForTimeout(500);
    { const x = await t.pg.evaluate(LIRE_PANNEAU); dit(x && x.casses === 0 && x.vides >= 1 && !x.aucune, `${nom} · P2 en tête de fiche : l'emplacement neutre ; une valeur non choisie dit « Choisir », jamais « Aucune »`, JSON.stringify(x && { c: x.casses, v: x.vides, a: x.aucune })); }
    await photo('p2-fiche');
    dit(!a.petits.length && !a.debord, `${nom} · P2 cibles ≥ 40 px, rien ne déborde`, JSON.stringify({ p: a.petits, d: a.debord }));
    await poser(t.pg, '[data-pret-champ="prix"]', '89,90');
    a = await attendre(t.pg, LIRE_PANNEAU, (e) => e.statut && e.statut.k === 'ok', 6000);
    const mods = ligneBase(m, 'vrm_fiches_modifs');
    dit(!!a && /Enregistré dans VRM/.test(a.statut.t) && mods && mods.fiches && mods.fiches.ea43aaaaa && mods.fiches.ea43aaaaa.prix && mods.fiches.ea43aaaaa.prix.v === 89.9,
      `${nom} · P2 le prix saisi ⇒ « ✓ Enregistré dans VRM », la base l'a (89,90 €)`, JSON.stringify({ s: a && a.statut, mods }));
    await photo('p2b-enregistre');
    // P3 : la catégorie dans l'arbre servi par Vinted — « Il manque : la catégorie » touché ouvre l'arbre tout de suite.
    a = await attendre(t.pg, LIRE_PANNEAU, (e) => e.noeuds.length > 0 || e.absent, 5000);
    dit(!!a && JSON.stringify(a.noeuds) === '["Hommes","Femmes"]', `${nom} · P3 « Il manque : la catégorie » touché : la fiche s'ouvre sur l'arbre de Vinted, le haut`, JSON.stringify(a && a.noeuds));
    await clic(t.pg, '[data-pret-noeud="Hommes"]'); await attendre(t.pg, LIRE_PANNEAU, (e) => e.noeuds.includes('Chaussures'), 4000);
    await clic(t.pg, '[data-pret-noeud="Chaussures"]'); a = await attendre(t.pg, LIRE_PANNEAU, (e) => e.noeuds.includes('Baskets'), 4000);
    await photo('p3-arbre');
    await clic(t.pg, '[data-pret-noeud="Baskets"]');
    a = await attendre(t.pg, LIRE_PANNEAU, (e) => /Hommes > Chaussures > Baskets/.test(e.cat) && e.statut && e.statut.k === 'ok', 6000);
    const mods2 = ligneBase(m, 'vrm_fiches_modifs');
    dit(!!a && mods2.fiches.ea43aaaaa.categorie && mods2.fiches.ea43aaaaa.categorie.v === 'Hommes > Chaussures > Baskets', `${nom} · P3 la feuille choisie : « Hommes > Chaussures > Baskets », enregistrée`, JSON.stringify(a && a.cat));
    await clic(t.pg, '[data-pret-cat-choisir]');
    await attendre(t.pg, LIRE_PANNEAU, (e) => e.noeuds.length > 0, 4000);
    await t.pg.waitForTimeout(700);   // les réponses des saisies précédentes reviennent (le panneau se redessine)
    await sr(t.pg, '[data-pret-cat-q]', "el.value = 'bask'; el.dispatchEvent(new Event('input', { bubbles: true }));");
    a = await attendre(t.pg, LIRE_PANNEAU, (e) => e.noeuds.length === 2 && e.noeuds.every((x) => /Baskets/.test(x)), 4000);   // le haut de l'arbre compte AUSSI 2 nœuds
    dit(!!a && a.noeuds.every((x) => /Baskets/.test(x)), `${nom} · P3 la recherche « bask » : les deux feuilles « Baskets »`, JSON.stringify(a && a.noeuds));
    await clic(t.pg, '[data-pret-cat-choisir]');
    // Le reste, puis « Plus tard ».
    for (const [k, v] of [['description', 'Crème, très propres, semelle intacte.'], ['etat', 'Très bon état']]) await poser(t.pg, `[data-pret-champ="${k}"]`, v);
    await poser(t.pg, '[data-pret-couleur="0"]', 'Beige');
    await clic(t.pg, '[data-pret-colis="moyen"]');
    a = await attendre(t.pg, LIRE_PANNEAU, (e) => e.manque === '' && e.publier && !e.publier.off, 8000);
    dit(!!a && a.manque === '' && a.publier && !a.publier.off, `${nom} · P2 tout rempli : plus rien ne manque, « Publier maintenant » s'allume`, JSON.stringify(a));
    await photo('p4-prete');
    await clic(t.pg, '[data-pret-publier="robot"]');
    a = await attendre(t.pg, LIRE_PANNEAU, (e) => e.statut && e.statut.k === 'garde', 6000);
    const j43 = ligneBase(m, 'vrm_aussi_file').jobs['vinted:43'];
    dit(!!a && j43 && j43.attendre === true && !j43.confirme && j43.compte === P.UID && !m.publies.length, `${nom} · P4 « Plus tard » : « Prêt. Le robot te demandera à l'ouverture. », la tâche attend (compte de l'onglet)`, JSON.stringify({ s: a && a.statut, j43 }));
    await photo('p5-plus-tard');
    dit(!t.erreurs.length, `${nom} · aucune erreur de page`, JSON.stringify(t.erreurs));
  } finally { await t.fermer(); }
}

(async () => {
  const R = P.RACINE;
  const FA = await import('file://' + path.join(R, 'src/enAttente/fileAussi.js'));
  const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const larg of TAILLES) for (const theme of THEMES) {
      const cfg = larg === '390' ? { largeur: 390, hauteur: 844, mobile: true, orion: true } : { largeur: 1512, hauteur: 900 };
      console.log(`— ${larg} ${theme}`);
      if (jouer('robot')) try { await sceneRobot(nav, FA, cleNum, cfg, theme, true); } catch (e) { dit(false, `${larg} ${theme} · scène robot`, e && e.stack); }
      if (jouer('tard')) try { await sceneRobotTard(nav, FA, cleNum, cfg, theme, true); } catch (e) { dit(false, `${larg} ${theme} · scène « Plus tard »`, e && e.stack); }
      if (jouer('panneau')) try { await scenePanneau(nav, FA, cleNum, cfg, theme, true); } catch (e) { dit(false, `${larg} ${theme} · scène panneau`, e && e.stack); }
      if (jouer('liste')) try { await sceneListe(nav, FA, cleNum, cfg, theme, true); } catch (e) { dit(false, `${larg} ${theme} · scène liste`, e && e.stack); }
      if (jouer('categories')) try { await sceneCategories(nav, FA, cleNum, cfg, theme, true); } catch (e) { dit(false, `${larg} ${theme} · scène catégories`, e && e.stack); }
      if (larg === '390' && jouer('telephone')) for (const pageAussi of [true, false]) { try { await sceneTelephone(nav, FA, cleNum, Object.assign({}, cfg, { orion: true }), theme, pageAussi, pageAussi); } catch (e) { dit(false, `${larg} ${theme} · scène iPhone`, e && e.stack); } }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc publier-pret : ${ok} verts, ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
