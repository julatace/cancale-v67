// ════════════════════════════════════════════════════════════════════════════
//  LES IMAGES DE LA FICHE DU CHROME WEB STORE (1er janv. 2027)
//
//  Cinq captures 1280×800 par langue : le VRAI panneau de l'extension (le code de ce dépôt, réglé comme le paquet de la
//  boutique), ouvert sur une boutique INVENTÉE (scripts/_boutique-donnees.cjs). Une idée par image, un titre court, le
//  panneau agrandi pour rester lisible quand Google réduit l'image à 640×400. Rien n'est redessiné : un cadre, un titre.
//  Plus la petite tuile 440×280, le bandeau 1400×560 (une seule version pour toutes les langues : Google ne les traduit
//  pas) et l'icône du magasin 128×128 (dessin 96×96, 16 px vides autour).
//
//    node scripts/web-store-images.cjs            tout
//    SEUL=ventes,tuile LANGUES=fr SORTIE=/tmp/x   pour essayer
//
//  Une capture avec un vide (« — », « pas lu », liste vide, chargement) ou une erreur de page n'est PAS écrite : le script
//  s'arrête et dit laquelle. `captures.json` garde, pour chaque image, ce qui était écrit dessus (audit-web-store le relit).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./bancs/_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const S = require('./_boutique-scene.cjs');
const { chromium } = require(path.join(S.RACINE, 'node_modules', 'playwright'));
const { trouverVides } = require('./_boutique-vides.cjs');
const SORTIE = process.env.SORTIE || path.join(S.RACINE, 'docs', 'web-store', 'images');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LANGUES = liste('LANGUES', 'fr,en,es,it,de');
const M = 60000;

// La série de republication en cours : deux articles faits, le troisième à l'envoi de ses photos.
function serie({ T0, d }) {
  const E = d.enVente.slice(0, 6), id = (k) => String(E[k].id), fin = (k) => T0 - (16 - k * 9) * M;
  const fait = (k) => ({ [id(k)]: { etape: 'fait', at: fin(k), nouvelId: String(111900 + k), preuves: { coffre: fin(k) - 5 * M, brouillon: fin(k) - 4 * M, supprimee: fin(k) - 2 * M, enligne: fin(k) } } });
  return { vrmPanneauReduit: true,
    vrmAtelierRepub: { v: 1, uid: S.D.UID, ids: E.map((x) => String(x.id)), i: 2, etat: 'cours', espacement: { mode: 'aleatoire', min: 3, max: 9 }, options: {}, reponses: {}, lanceLe: T0 - 22 * M, prochain: T0, noms: Object.fromEntries(E.map((x, i) => [x.id, { titre: x.title, num: String(226 + i), photo: x.photo.url }])), paires: { ...fait(0), ...fait(1), [id(2)]: { etape: 'cours', at: T0 - M } } },
    vrmActionEnCours: { v: 1, uid: S.D.UID, sorte: 'republier', actif: true, enCours: true, fait: 2, total: 6, maj: T0, item: { id: id(2) }, modif: { id: id(2), sorte: 'republier', debut: T0 - M, preuves: { coffre: T0 - M } }, repub: { photos: { fait: 5, total: 8 } } } };
}
const onglet = (e) => `[data-onglet-b="${e}"]`;
// haut / bas : le premier et le dernier élément montrés (la coupe tombe entre deux blocs, jamais dans une ligne).
const SCENES = [
  { nom: 'capture-1-accueil', largeur: 880, hauteur: 464, aller: [onglet('accueil')], haut: ['h3.mz-t', 0], marge: 16, bas: ['[data-mz-pro="benefice"]', 0], apres: 10,
    titre: { fr: 'Ventes et bénéfice, en clair', en: 'Your sales and profit, made clear', es: 'Ventas y beneficio, de un vistazo', it: 'Vendite e guadagno, in chiaro', de: 'Verkäufe und Gewinn auf einen Blick' } },
  { nom: 'capture-2-ventes', largeur: 988, hauteur: 660, aller: [onglet('ventes')], haut: ['.barre6', 0], marge: 12, bas: ['ul.rangs[data-gv9="a_expedier"] > li', 2], apres: 12,
    titre: { fr: 'Tous tes bordereaux en un clic', en: 'All your labels in one click', es: 'Todas tus etiquetas en un clic', it: 'Tutte le etichette in un clic', de: 'Alle Versandetiketten mit einem Klick' } },
  { nom: 'capture-3-annonces', largeur: 946, hauteur: 620, aller: [onglet('annonces')], haut: ['.barre6', 0], marge: -1, bas: ['ul.rangs > li', 4], statut: 'en_vente',
    titre: { fr: 'Un numéro pour chaque article', en: 'A number for every item', es: 'Un número para cada artículo', it: 'Un numero per ogni articolo', de: 'Eine Nummer für jeden Artikel' } },
  { nom: 'capture-4-republication', largeur: 1240, store: serie, aller: [onglet('annonces'), '[data-pl-b]'], detail: '[data-sr18-carte]', dessous: true,
    titre: { fr: 'Republie tes annonces en série', en: 'Relist your items in one go', es: 'Republica tus anuncios en serie', it: 'Ripubblica gli annunci in serie', de: 'Anzeigen der Reihe nach neu einstellen' } },
  // ⚠️ En allemand et en italien, la colonne Prix des favoris (112 px, fixe) coupe « Angebot 81 € » : défaut du panneau signalé
  //    le 1er janv. Ces deux langues montrent la messagerie, qui se lit entièrement.
  { nom: 'capture-5-acheteurs', autre: { langues: ['de', 'it'], largeur: 880, hauteur: 560, aller: [onglet('messages')], cocher: null, haut: ['.tc6-seg', 0], marge: 8, bas: ['ul.rangs[data-messages] > li', 3], apres: 0 }, largeur: 980, hauteur: 512, aller: [onglet('messages'), onglet('favoris')], cocher: ['[data-fav-liste] > li input[type=checkbox]', 3], haut: ['.fav6-table', 0], marge: 10, bas: ['.carte', 0],
    titre: { fr: 'Une offre à ceux qui aiment', en: 'Make an offer to interested buyers', es: 'Una oferta a cada interesado', it: 'Tutti i messaggi in un posto', de: 'Alle Nachrichten an einem Ort' } },
];
const EXEMPLE = { fr: 'Données d’exemple', en: 'Sample data', es: 'Datos de ejemplo', it: 'Dati di esempio', de: 'Beispieldaten' };

const policeDe = () => { const a = path.join(S.RACINE, 'dist', 'assets'); const f = fs.readdirSync(a).find((x) => /^inter-latin-wght-normal.*\.woff2$/i.test(x)); if (!f) throw new Error('police Inter absente de dist/assets : lance npm run build'); return fs.readFileSync(path.join(a, f)).toString('base64'); };
const CSS = () => `@font-face{font-family:Inter;src:url(data:font/woff2;base64,${policeDe()});font-weight:100 900}*{box-sizing:border-box;margin:0}body{font-family:Inter,sans-serif;background:#0B0B0D;color:#F4F4F5;-webkit-font-smoothing:antialiased;overflow:hidden}`;
async function composer(nav, l, h, html, sortie, fond = false) {
  const c = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 1 }); const p = await c.newPage();
  await p.setContent(`<!doctype html><meta charset="utf-8"><style>${CSS()}</style>${html}`, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  fs.mkdirSync(path.dirname(sortie), { recursive: true });
  await p.screenshot({ path: sortie, omitBackground: fond }); await c.close();
}
const src = (b) => `data:image/png;base64,${b.toString('base64')}`;

/** Cadre la scène dans le panneau et rend { image, largeur, hauteur, texte } à `zoom` points par pixel. */
async function photographier(nav, scene0, langue, zoom, { boite = null } = {}) {
  const scene = scene0.autre && scene0.autre.langues.includes(langue) ? { ...scene0, ...scene0.autre } : scene0;
  const ouvrir = (z) => S.panneau(nav, { langue, largeur: scene.largeur, hauteur: scene.hauteur || 900, zoom: z, store: scene.store || { vrmPanneauReduit: true } });
  const mesurer = async (t) => {
    for (const s of scene.aller) if (!(await t.touche(s))) throw new Error(`${scene.nom} (${langue}) : ${s} introuvable`);
    if (scene.statut) { await t.touche('[data-ann-statut-menu] summary'); if (!(await t.touche(`[data-fs-statut="${scene.statut}"][data-fs-de="annonces"]`))) throw new Error('statut introuvable'); await t.touche('[data-ann-statut-menu] summary'); }
    if (scene.cocher) { await t.pg.evaluate(([q, n]) => { const r = document.getElementById('vrm-badge').shadowRoot; for (let i = 0; i < n; i++) [...r.querySelectorAll(q)].filter((e) => e.getClientRects().length)[i].click(); }, scene.cocher); await t.calme(); }
    return t.pg.evaluate((s) => {
      const r = document.getElementById('vrm-badge').shadowRoot, vus = (x) => [...r.querySelectorAll(x)].filter((e) => e.getClientRects().length), B = (e) => e.getBoundingClientRect();
      const texteDe = (zone, y0, y1) => [...zone.querySelectorAll('*')].filter((e) => !e.children.length && e.getClientRects().length && e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }) && B(e).bottom > y0 && B(e).top < y1).map((e) => (e.textContent || '').trim()).filter(Boolean);
      if (s.detail) { const e = vus(s.detail)[0]; if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const b = B(e); return { x: b.x, y: b.y, l: b.width, h: b.height, textes: texteDe(e, b.top, b.bottom) }; }
      const corps = r.querySelector('.corps6'), tete = r.querySelector('.tete6'), carte = B(r.querySelector('.carte')), haut = vus(s.haut[0])[s.haut[1]], bas = vus(s.bas[0])[s.bas[1]];
      if (!haut || !bas) return null;
      corps.scrollTop += B(haut).top - B(tete).bottom - s.marge;
      const y1 = Math.round(B(bas).bottom + s.apres);
      if (y1 > carte.bottom + 1) return { trop: y1 - carte.bottom };
      return { x: carte.x, y: carte.y, l: carte.width, h: y1 - carte.y, textes: texteDe(r.querySelector('.carte'), carte.y, y1) };
    }, { haut: scene.haut, bas: scene.bas, detail: scene.detail, marge: scene.marge || 0, apres: scene.apres || 0 });
  };
  const t = await ouvrir(1); const m = await mesurer(t);
  if (!m || m.trop) throw new Error(`${scene.nom} (${langue}) : cadre introuvable${m ? ' (dépasse de ' + m.trop + ' px)' : ''}`);
  const z = zoom || Math.min(boite.l / m.l, boite.h / m.h);
  // La même page, aux points qu'il faut : l'image finale n'est jamais agrandie ni réduite (le texte reste net).
  const cdp = await t.pg.context().newCDPSession(t.pg);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: scene.largeur, height: scene.hauteur || 900, deviceScaleFactor: z, mobile: false });
  await t.pg.waitForTimeout(250);
  const photo = async (clip) => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: 1 }, captureBeyondViewport: false })).data, 'base64');
  if (process.env.VOIR) await t.pg.screenshot({ path: path.join(SORTIE, 'page-' + scene.nom + '.png') });
  // Derrière la carte agrandie : la page où elle s'ouvre, telle quelle, assombrie.
  let fond = null;
  if (scene.dessous) { await t.touche('[data-pl-b]'); fond = await photo({ x: 12, y: 12, width: scene.largeur - 24, height: 660 }); await t.touche('[data-pl-b]'); await t.pg.waitForTimeout(250); }
  const image = await photo({ x: m.x, y: m.y, width: m.l, height: m.h });
  if (Math.abs(image.readUInt32BE(16) - m.l * z) > 2) throw new Error(`${scene.nom} : image de ${image.readUInt32BE(16)} px au lieu de ${Math.round(m.l * z)} (floue)`);
  const erreurs = t.erreurs.slice(); await t.fermer();
  if (erreurs.length) throw new Error(`${scene.nom} (${langue}) : erreur de page ${erreurs[0]}`);
  const vides = trouverVides(m.textes); if (vides.length) throw new Error(`${scene.nom} (${langue}) : écran vide — ${vides.join(' · ')}`);
  return { image, fond, l: Math.round(m.l * z), h: Math.round(m.h * z), zoom: z, textes: m.textes };
}
const BOITE = { l: 1200, h: 648 };
async function capture(nav, scene, langue) {
  const p = await photographier(nav, scene, langue, 0, { boite: BOITE });
  await composer(nav, 1280, 800, `<style>
    h1{position:absolute;left:40px;top:38px;font-size:50px;line-height:60px;font-weight:700;letter-spacing:-.034em;white-space:nowrap}
    p{position:absolute;right:40px;top:66px;font-size:15px;color:#A1A1AA}
    .v{position:absolute;left:0;right:0;top:128px;height:${BOITE.h}px;display:flex;justify-content:center;align-items:flex-start}
    .v img{display:block;width:${p.l}px;height:${p.h}px;border-radius:18px;box-shadow:0 0 0 1px #2A2A2E}</style>
    <h1>${scene.titre[langue]}</h1><p>${EXEMPLE[langue]}</p>${p.fond ? `<div class="v" style="opacity:.28"><img style="width:1200px;height:auto" src="${src(p.fond)}"></div>` : ''}<div class="v"><img src="${src(p.image)}"></div>`, path.join(SORTIE, langue, scene.nom + '.png'));
  console.log(`  ${langue}/${scene.nom} · ${p.l}×${p.h} · zoom ${p.zoom.toFixed(2)}`);
  const png = require('crypto').createHash('sha256').update(fs.readFileSync(path.join(SORTIE, langue, scene.nom + '.png'))).digest('hex').slice(0, 16);   // audit-web-store : l'image est bien celle relevée
  return [`${langue}/${scene.nom}.png`, { png, titre: scene.titre[langue], zoom: Number(p.zoom.toFixed(2)), textes: p.textes }];
}
// ── Les tuiles : le produit et la marque, presque aucun mot (Google ne les traduit pas et les montre à moitié de leur taille).
const LOGO = () => src(fs.readFileSync(path.join(S.RACINE, 'public', 'vrm-icon-v7-512.png')));
const LUEUR = 'background:radial-gradient(90% 120% at 78% 30%,#16393B 0%,#0E1B1D 42%,#0B0B0D 78%)';
async function tuile(nav) {
  const p = await photographier(nav, { nom: 'tuile', largeur: 880, hauteur: 940, aller: [onglet('accueil')], detail: '.mz-c.mz-8' }, 'fr', 0.95);
  await composer(nav, 440, 280, `<style>.f{position:absolute;inset:0;${LUEUR}}.l{position:absolute;left:22px;top:-58px;width:180px;height:180px;mix-blend-mode:screen}.c{position:absolute;left:${Math.round((440 - p.l) / 2)}px;top:60px;width:${p.l}px;height:${p.h}px;border-radius:16px;box-shadow:0 0 0 1px #33474A,0 24px 60px #000}</style><div class="f"></div><img class="l" src="${LOGO()}"><img class="c" src="${src(p.image)}">`, path.join(SORTIE, 'tuile-440x280.png'));
}
async function bandeau(nav) {
  const p = await photographier(nav, { ...SCENES[0], nom: 'bandeau' }, 'fr', 1.12);
  await composer(nav, 1400, 560, `<style>.f{position:absolute;inset:0;${LUEUR}}.l{position:absolute;left:36px;top:110px;width:340px;height:340px;mix-blend-mode:screen}.c{position:absolute;left:404px;top:42px;width:${p.l}px;height:${p.h}px;border-radius:20px;box-shadow:0 0 0 1px #33474A,0 30px 90px #000}</style><div class="f"></div><img class="l" src="${LOGO()}"><img class="c" src="${src(p.image)}">`, path.join(SORTIE, 'bandeau-1400x560.png'));
}
// L'icône du magasin : le dessin tient dans 96×96, 16 px transparents autour, un filet clair pour se détacher d'un fond sombre.
async function icone(nav) {
  await composer(nav, 128, 128, `<style>body{background:transparent}.i{position:absolute;left:16px;top:16px;width:96px;height:96px;border-radius:22px;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22)}.i:before{content:'';position:absolute;inset:0;border-radius:22px;background:url(${LOGO()}) center/100% 100%;z-index:-1}</style><div class="i"></div>`, path.join(SORTIE, 'icone-128.png'), true);
}
module.exports = { SCENES, LANGUES_TOUTES: ['fr', 'en', 'es', 'it', 'de'], EXEMPLE };

if (require.main === module) (async () => {
  const nav = await S.navigateur(chromium), seul = liste('SEUL', ''), veut = (n) => !seul.length || seul.some((s) => n.includes(s));
  const taches = []; for (const l of LANGUES) for (const sc of SCENES) if (veut(sc.nom)) taches.push(() => capture(nav, sc, l));
  for (const [n, f] of [['tuile', tuile], ['bandeau', bandeau], ['icone', icone]]) if (veut(n)) taches.push(async () => { await f(nav); console.log('  ' + n); return null; });
  const fiches = {}, fautes = [];
  const ouvrier = async () => { while (taches.length) { const f = taches.shift(); try { const r = await f(); if (r) fiches[r[0]] = r[1]; } catch (e) { fautes.push(String(e.message)); } } };
  await Promise.all([ouvrier(), ouvrier(), ouvrier(), ouvrier()]);
  const fj = path.join(SORTIE, 'captures.json'), avant = fs.existsSync(fj) ? JSON.parse(fs.readFileSync(fj, 'utf8')) : {};
  if (Object.keys(fiches).length) fs.writeFileSync(fj, JSON.stringify(Object.fromEntries(Object.entries({ ...avant, ...fiches }).sort(([a], [b]) => a.localeCompare(b))), null, 1) + '\n');
  await nav.close();
  for (const f of fautes) console.error('  ❌ ' + f);
  process.exitCode = fautes.length ? 1 : 0;
})();
