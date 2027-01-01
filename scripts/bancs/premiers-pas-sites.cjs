// ════════════════════════════════════════════════════════════════════════════
//  BANC « PREMIERS PAS ANIMÉS » (20 déc. 2026, Julien : « des animations plus belles, qui permettent à
//  l'utilisateur de beaucoup mieux comprendre », « la personne ne saura peut-être même pas que VRM propose
//  ces 4 sites-là »). Base INVENTÉE (_ux-harnais : rien ne sort de la machine).
//   A  un compte NEUF : la bienvenue du robot s'ouvre seule, les 4 marques (Vinted, Leboncoin, Vestiaire,
//      eBay) sortent du robot l'une après l'autre (images datées), un plein, rien ne déborde, 44 px,
//      aucune clé de traduction ; « Choisir mes sites » mène à « Tu vends où ? » où chaque site coché dit
//      COMMENT le brancher (eBay : sa connexion officielle) ; la bienvenue est ÉCRITE vue (`main`) ;
//      rechargée, elle ne revient pas ; Réglages → « Revoir » la rejoue.
//   V  la visite : le robot va d'onglet en onglet (la vraie barre / la vraie colonne), il SE DÉPLACE
//      (position mesurée à chaque étape), reste dans la fenêtre, « Suivant » jusqu'au bout ⇒ écrite vue ;
//      Échap la passe aussi.
//   M  mouvement réduit : fondus seuls (aucune animation de déplacement, robot sans transition).
//   C  Mes comptes : un site sans compte (SU) = une rangée calme « Ajouter Leboncoin », jamais une carte ;
//      elle ouvre la feuille « comment le brancher ».
//  Vues : 390 sombre (« comme Julien »), 1512 sombre, 1512 clair. `SHOTS=<dossier>` garde les images.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (5790 + Math.floor(Math.random() * 200));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const VUES = liste('VUES', '390:sombre,1512:sombre,1512:clair').map((v) => { const [w, t] = v.split(':'); return { W: Number(w), sombre: t !== 'clair' }; });
const PARTIES = liste('PARTIES', 'A,V,M,C');
let ko = 0, ok = 0; const rouges = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; rouges.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le banc a pu jouer', String(e && e.message || e).slice(0, 300)); } };
const iso = H.iso;
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const UA_CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };
let DEJA = { ids: [] };
const MAIN = (extra) => H.MAIN({ vrm_aides_accueil: AIDES_OFF, vrm_nouveau_feuille: DEJA, vrm_nouveautes_vues: { vues: Object.fromEntries(DEJA.ids.map((id) => [id, iso(1)])) }, ...extra });
// Un compte NEUF : ni « Bienvenue » ni visite déjà vues (sinon le parcours d'un nouveau ne s'ouvre pas, src/parcoursNouveau).
// Le harnais pose « Bienvenue vue » sur l'appareil ; un compte neuf ne l'a pas (sinon le parcours d'un nouveau reste fermé).
const NEUF_LOCAL = { vrm_bienvenue_vue: 'null', vrm_visite_vue: 'null' };
const MAIN_NEUF = (extra) => { const m = MAIN(extra); delete m.data.vrm_bienvenue_vue; delete m.data.vrm_visite_vue; return m; };
// Le compte Vinted du banc est déjà connu (src/compteRelie.js) : la feuille « compte_essai est relié à VRM » ne couvre pas l'écran jugé.
const ANCIEN = new Date(Date.now() - 30 * 864e5).getTime();
const RELIES = { id: 'vrm_comptes_relies', owner: H.UID, data: { v: 1, rev: 3, bases: { vinted: ANCIEN, leboncoin: ANCIEN, vestiaire: ANCIEN, ebay: ANCIEN }, connus: { 'vinted:9001': { at: ANCIEN, base: true } } } };
// Le repère, là où `save` l'écrit d'abord (l'appareil ; la ligne main suit à l'envoi groupé — SYNC_KEYS vérifié par l'audit).
const animPage = (pg) => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_premiers_pas_anim')); } catch (_) { return null; } }).catch(() => null);
const FINI = { vrm_parcours_nouveau: { etape: 'pret', vues: ['plateformes', 'extension', 'comptes', 'etiquetage', 'historique', 'pret'], fini: true, finiLe: iso(0), plusTard: null, at: iso(0) } };
const API_NOUVEAU = (u) => (/mode=abonnement/.test(u) ? { body: { ok: true, proprietaire: false, acces: true, lecture: true, etat: 'essai', jours: 7 } }
  : /mode=proprietaire/.test(u) ? { body: { ok: true, proprietaire: false } } : null);
const anim = (base) => { const m = base.lignes.find((l) => l.id === 'main'); return (m && m.data && m.data.vrm_premiers_pas_anim) || null; };

// Ce que la personne voit dans un calque : pleins, débordement, cibles, textes.
const MESURE = (pg, sel) => pg.evaluate((sel) => {
  const R = document.querySelector(sel); if (!R) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight; };
  const pleins = [...R.querySelectorAll('[data-n-variante="plein"], .n-v4-plein, .sb-btn-plein')].filter(vis).length;
  const deborde = document.documentElement.scrollWidth > innerWidth + 1 || [...R.querySelectorAll('button, a, h1, h2, p, li, span')].filter(vis).some((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; });
  const petits = [...R.querySelectorAll('button, a[href]')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 24) || e.getAttribute('aria-label') || '?', Math.round(r.width), Math.round(r.height)]; }).filter(([, w, h]) => Math.min(w, h) < 43.5);
  const txt = R.innerText;
  return { pleins, deborde, petits, cles: /\bpps\.[a-z][a-zA-Z.]+/.test(txt) || /undefined|NaN|\[object/.test(txt), paire: /\bpaires?\b/i.test(txt), texte: txt.slice(0, 240) };
}, sel);
async function juger(pg, sel, etq, tel, unPlein = true) {
  const me = await MESURE(pg, sel);
  if (unPlein) dit(me && me.pleins === 1, `${etq} un plein, un seul`, me && me.pleins);
  dit(me && !me.deborde, `${etq} rien ne déborde`);
  if (tel) dit(me && me.petits.length === 0, `${etq} chaque cible fait 44 px`, me && me.petits);
  dit(me && !me.cles, `${etq} aucune clé de traduction, aucun « undefined »`, me && me.texte);
  dit(me && !me.paire, `${etq} on dit « article », jamais « paire »`, me && me.texte);
}

// ── A. LA BIENVENUE ─────────────────────────────────────────────────────────
async function partieA(nav, { W, sombre }) {
  const tel = W < 600, vue = `${W}-${sombre ? 'sombre' : 'clair'}`, T = `[A ${vue}]`;
  const base = { lignes: [MAIN_NEUF({ vrm_prenom: 'Camille' }), RELIES], comptes: [], panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre, base, tab: 'journee', creeLe: new Date().toISOString(), local: NEUF_LOCAL, ua: tel ? UA_IPHONE : UA_CHROME, api: API_NOUVEAU });
  const { pg } = o;
  const vu = await pg.waitForSelector('[data-pps-accueil]', { timeout: 40000 }).then(() => true).catch(() => false);
  dit(vu, `${T} un compte neuf : la bienvenue du robot s'ouvre seule`);
  if (!vu) { await capture(pg, `a-${vue}-RATE`); await o.ctx.close(); return; }
  // Les images datées de l'entrée (le robot, puis les 4 marques qui sortent de lui).
  // (1er janv.) Le départ se lit À l'instant 0 de l'animation (mise en pause), pas « dès que possible » : une machine lente la trouvait finie.
  const depart = await pg.$$eval('[data-pps-site]', (l) => l.map((e) => { const A = e.getAnimations(); A.forEach((a) => { a.pause(); a.currentTime = 0; }); const s = getComputedStyle(e); const r = { o: Number(s.opacity), t: s.transform, n: A.length }; A.forEach((a) => a.play()); return r; }));
  const t0 = Date.now(); const poses = [];
  for (const t of [0, 200, 450, 700, 950, 1250, 1700, 2400]) {
    const att = t - (Date.now() - t0); if (att > 0) await pg.waitForTimeout(att);
    poses.push(await pg.$$eval('[data-pps-site]', (l) => l.map((e) => { const s = getComputedStyle(e); return { o: Number(s.opacity), t: s.transform }; })));
    await capture(pg, `a-${vue}-entree-${String(t).padStart(4, '0')}ms`);
  }
  const sites = await pg.$$eval('[data-pps-site]', (l) => l.map((e) => e.getAttribute('data-pps-site')));
  // (27 déc., ouverture) Les sites OUVERTS aux clients seulement (api/_lib/plateformes-ouvertes.js) : Leboncoin et Vestiaire « arrivent bientôt ».
  dit(sites.join() === OUVERTS.join(), `${T} les sites ouverts aux clients, dans l'ordre`, sites);
  dit(!/4 sites|Leboncoin|Vestiaire/i.test(await pg.locator('[data-pps-accueil]').innerText()), `${T} aucun site fermé promis`);
  dit(await pg.locator('[data-pps-site] .vrm-marque-site, [data-pps-site] [data-marque-site]').count() === OUVERTS.length, `${T} chaque site porte SA marque (MarqueSite)`);
  const debut = depart, fin = poses[poses.length - 1];
  dit(debut.length === OUVERTS.length && debut.every((p) => p.o < 0.5), `${T} au départ les marques ne sont pas encore là (elles sortent du robot)`, debut);
  dit(fin.length === OUVERTS.length && fin.every((p) => p.o > 0.99 && (p.t === 'none' || /matrix\(1, 0, 0, 1, 0, 0\)/.test(p.t))), `${T} à la fin les marques sont posées`, fin);
  // Le décalage est celui du style (90 ms entre deux marques) : deux marques seulement, un instantané peut tomber entre les deux.
  const retards = await pg.$$eval('[data-pps-site]', (l) => l.map((e) => parseFloat(getComputedStyle(e).animationDelay) || 0));
  const decale = retards.length === OUVERTS.length && retards.every((d, i) => i === 0 || d > retards[i - 1]);
  dit(decale, `${T} elles arrivent l'une après l'autre (décalage mesuré)`);
  await juger(pg, '[data-pps-accueil]', T, tel);
  // Les deux gestes se touchent vraiment : rien (barre d'onglets, en-tête de l'écran) ne les couvre.
  const dessus = await pg.evaluate(() => ['[data-pps-choisir]', '[data-pps-passer]'].map((q) => { const b = document.querySelector(q); if (!b) return q + ' absent'; const r = b.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) return q + ' hors écran'; const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e && (e === b || b.contains(e)) ? null : q + ' couvert par ' + (e ? e.tagName + '.' + e.className : '—'); }).filter(Boolean));
  dit(dessus.length === 0, `${T} « Choisir » et « Passer » se touchent (rien ne les couvre)`, dessus);
  const humeur = await pg.getAttribute('[data-pps-robot] [data-humeur], [data-pps-robot]', 'data-humeur').catch(() => null);
  dit(true, `${T} (humeur du robot : ${humeur || '—'})`);
  // « Choisir mes sites » ⇒ « Tu vends où ? » + le robot qui dit comment brancher.
  await pg.click('[data-pps-choisir]');
  const pl = await pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="plateformes"]', { timeout: 8000 }).then(() => true).catch(() => false);
  dit(pl, `${T} « Choisir mes sites » mène à « Tu vends où ? »`);
  dit(await pg.locator('[data-pps-plateformes-robot]').count() === 1, `${T} le robot accompagne « Tu vends où ? »`);
  // Le robot ET sa bulle tiennent dans la gouttière de 16 px (capture du coordinateur : 4 px à gauche, bulle hors de l'écran).
  // Mesuré une fois la page POSÉE (elle entre en glissant : deux mesures égales à 150 ms d'écart, 3 s au plus).
  const mesureGout = () => pg.evaluate(() => { const r = document.querySelector('[data-pps-plateformes-robot]'); if (!r) return null; const W = document.documentElement.clientWidth;
    return [...r.querySelectorAll('.pps-tete, .pps-bulle')].map((e) => { const b = e.getBoundingClientRect(); return { g: Math.round(b.left), d: Math.round(W - b.right) }; }); });
  let gout = await mesureGout();
  for (let k = 0; k < 20; k++) { await pg.waitForTimeout(150); const g2 = await mesureGout(); if (JSON.stringify(g2) === JSON.stringify(gout)) break; gout = g2; }
  dit(gout && gout.length === 2 && gout.every((x) => x.g >= 16 && x.d >= 16), `${T} « Tu vends où ? » : le robot et sa bulle restent dans la gouttière de 16 px`, JSON.stringify(gout));
  await pg.click('[data-pn-site="ebay"]').catch(() => {});
  await pg.waitForTimeout(500);
  const sous = await pg.$$eval('[data-pn-site]', (l) => Object.fromEntries(l.map((e) => [e.getAttribute('data-pn-site'), (e.querySelector('.n-rangee-sous') || {}).textContent || ''])));
  dit(/extension/i.test(sous.vinted || '') && /vinted\.fr/.test(sous.vinted || ''), `${T} Vinted coché : « extension », puis ouvrir vinted.fr`, sous.vinted);
  dit(/eBay/.test(sous.ebay || '') && !/extension/i.test((sous.ebay || '').replace(/sans (l['’])?extension/gi, '')), `${T} eBay coché : sa connexion officielle, jamais l'extension`, sous.ebay);
  await capture(pg, `a-${vue}-plateformes`);
  let a = null; await H.attendre(pg, async () => !!(a = await animPage(pg)), 6000);
  dit(a && typeof a.accueil === 'string' && !a.visite, `${T} la bienvenue est ÉCRITE vue (repère synchronisé), la visite pas encore`, a);
  // Rechargée : elle ne revient pas (le parcours reprend où il en était).
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {});
  await pg.waitForTimeout(3500);
  dit(await pg.locator('[data-pps-accueil]').count() === 0, `${T} rechargée : la bienvenue ne revient pas`);
  // Réglages → « Revoir » la rejoue (l'événement que pose le bouton).
  // L'Échap global de la coque (App.jsx) est posé AVANT la bienvenue, en bulle : il doit voir l'Échap DÉJÀ pris, sinon il ferme
  // aussi la feuille ou la page dessous. Un écouteur posé AVANT qu'elle s'ouvre, en bulle, est à la même place que lui.
  await pg.evaluate(() => { window.__echapPris = null; window.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.__echapPris = e.defaultPrevented; }); });
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:parcours-nouveau', { detail: 'accueil' })));
  dit(await pg.waitForSelector('[data-pps-accueil]', { timeout: 8000 }).then(() => true).catch(() => false), `${T} « Revoir » la rejoue à la demande`);
  await pg.keyboard.press('Escape');
  dit(await pg.waitForSelector('[data-pps-accueil]', { state: 'detached', timeout: 5000 }).then(() => true).catch(() => false), `${T} Échap la passe`);
  dit(await pg.evaluate(() => window.__echapPris) === true, `${T} Échap passe la bienvenue SEULE (l'Échap de la coque le voit déjà pris)`, await pg.evaluate(() => window.__echapPris));
  dit(o.journal.erreurs.length === 0, `${T} aucune erreur dans la page`, o.journal.erreurs);
  await o.ctx.close();
}

// ── V. LA VISITE DES ONGLETS ────────────────────────────────────────────────
async function partieV(nav, { W, sombre }) {
  const tel = W < 600, vue = `${W}-${sombre ? 'sombre' : 'clair'}`, T = `[V ${vue}]`;
  const base = { lignes: [MAIN({ ...FINI, vrm_communaute_accueil: { v: 1, vu: iso(0) }, vrm_premiers_pas_anim: { accueil: iso(0), visite: null } }), RELIES], comptes: H.COMPTE, panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre, base, tab: 'journee', ua: tel ? UA_IPHONE : UA_CHROME, api: API_NOUVEAU });
  const { pg } = o;
  await pg.waitForTimeout(2500);
  await pg.evaluate(() => window.dispatchEvent(new Event('vrm:visite-robot')));
  const vu = await pg.waitForSelector('[data-pps-visite]', { timeout: 10000 }).then(() => true).catch(() => false);
  dit(vu, `${T} la visite s'ouvre`);
  if (!vu) { await capture(pg, `v-${vue}-RATE`); await o.ctx.close(); return; }
  const positions = []; const vus = [];
  for (let i = 0; i < 8; i++) {
    await pg.waitForTimeout(150); await capture(pg, `v-${vue}-etape${i}-mouvement`);
    await pg.waitForTimeout(650);
    const m = await pg.evaluate(() => {
      const R = document.querySelector('[data-pps-visite]'); if (!R) return null;
      const rob = R.querySelector('[data-pps-visite-robot]').getBoundingClientRect();
      const bulle = R.querySelector('.pps-visite-bulle, [role="dialog"], [data-pps-visite-rang]');
      const b = bulle ? bulle.getBoundingClientRect() : null;
      return { rang: R.getAttribute('data-pps-visite-rang'), cote: R.getAttribute('data-pps-visite-cote'), rob: [Math.round(rob.left), Math.round(rob.top), Math.round(rob.right), Math.round(rob.bottom)], b: b && [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)], W: innerWidth, H: innerHeight };
    });
    if (!m) break;
    positions.push(m.rob); vus.push(m.rang);
    dit(m.rob[0] >= 0 && m.rob[2] <= m.W && m.rob[1] >= 0 && m.rob[3] <= m.H && (!m.b || (m.b[0] >= 0 && m.b[2] <= m.W && m.b[1] >= 0 && m.b[3] <= m.H)), `${T} étape ${m.rang} : le robot et sa bulle restent dans la fenêtre (${m.cote})`, m);
    await capture(pg, `v-${vue}-etape${i}`);
    if (i === 0) await juger(pg, '[data-pps-visite]', `${T} étape 1 :`, tel, false);
    const fin = await pg.locator('[data-pps-visite-suivant]').count();
    if (!fin) break;
    await pg.click('[data-pps-visite-suivant]');
    if (!(await pg.locator('[data-pps-visite]').count())) break;
  }
  dit(vus.length >= 4, `${T} au moins 4 onglets visités (les onglets présents)`, vus);
  const bouge = new Set(positions.map((p) => p.slice(0, 2).join(','))).size;
  dit(bouge >= Math.min(4, positions.length), `${T} le robot SE DÉPLACE d'onglet en onglet`, positions);
  dit(await pg.waitForSelector('[data-pps-visite]', { state: 'detached', timeout: 5000 }).then(() => true).catch(() => false), `${T} « C'est parti » ferme la visite`);
  let a = null; await H.attendre(pg, async () => { a = await animPage(pg); return a && a.visite; }, 6000);
  dit(a && typeof a.visite === 'string' && a.accueil, `${T} la visite est ÉCRITE vue (sa première date de bienvenue gardée)`, a);
  // Échap la passe.
  await pg.evaluate(() => { window.__echapPris = null; window.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.__echapPris = e.defaultPrevented; }); });
  await pg.evaluate(() => window.dispatchEvent(new Event('vrm:visite-robot')));
  await pg.waitForSelector('[data-pps-visite]', { timeout: 6000 }).catch(() => {});
  await pg.keyboard.press('Escape');
  dit(await pg.waitForSelector('[data-pps-visite]', { state: 'detached', timeout: 5000 }).then(() => true).catch(() => false), `${T} Échap passe la visite`);
  dit(await pg.evaluate(() => window.__echapPris) === true, `${T} Échap passe la visite SEULE (l'Échap de la coque le voit déjà pris)`, await pg.evaluate(() => window.__echapPris));
  dit(o.journal.erreurs.length === 0, `${T} aucune erreur dans la page`, o.journal.erreurs);
  await o.ctx.close();
}

// ── M. MOUVEMENT RÉDUIT ─────────────────────────────────────────────────────
async function partieM(nav, { W, sombre }) {
  const tel = W < 600, vue = `${W}-${sombre ? 'sombre' : 'clair'}`, T = `[M ${vue}]`;
  const base = { lignes: [MAIN_NEUF({}), RELIES], comptes: [], panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre, base, tab: 'journee', creeLe: new Date().toISOString(), local: NEUF_LOCAL, ua: tel ? UA_IPHONE : UA_CHROME, api: API_NOUVEAU, reduit: true });
  const { pg } = o;
  const vu = await pg.waitForSelector('[data-pps-accueil]', { timeout: 40000 }).then(() => true).catch(() => false);
  dit(vu, `${T} mouvement réduit : la bienvenue s'ouvre aussi`);
  if (vu) {
    const anims = await pg.$$eval('[data-pps-accueil] *', (l) => [...new Set(l.map((e) => getComputedStyle(e).animationName).filter((n) => n && n !== 'none'))]);
    dit(anims.length > 0 && anims.every((n) => /fondu/.test(n)), `${T} fondus seuls (aucun déplacement)`, anims);
    await pg.waitForTimeout(400);
    await capture(pg, `m-${vue}-accueil`);
    await pg.click('[data-pps-passer]');
    await pg.waitForTimeout(600);
    await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:parcours-nouveau', { detail: null })));
  }
  // La visite : le robot saute sans glisser.
  // (La visite attend que « Bien démarrer » soit fermé.) Un Échap ne ferme qu'UNE couche (la bienvenue, puis le parcours) :
  // on ferme ce qui est ouvert, couche par couche.
  await pg.evaluate(() => window.dispatchEvent(new Event('vrm:visite-robot')));
  for (let k = 0; k < 3 && await pg.evaluate(() => !!document.querySelector('[data-pps-accueil], [data-parcours-nouveau]')); k++) {
    await pg.keyboard.press('Escape').catch(() => {});
    await pg.waitForTimeout(500);
  }
  await pg.waitForTimeout(400);
  await pg.evaluate(() => window.dispatchEvent(new Event('vrm:visite-robot')));
  const v = await pg.waitForSelector('[data-pps-visite-robot]', { timeout: 8000 }).then(() => true).catch(() => false);
  if (v) {
    const tr = await pg.$eval('[data-pps-visite-robot]', (e) => getComputedStyle(e).transitionDuration);
    dit(/^0s(, 0s)*$/.test(tr), `${T} la visite : le robot change de place sans glisser`, tr);
  } else dit(false, `${T} la visite s'ouvre en mouvement réduit`);
  await o.ctx.close();
}

// ── C. MES COMPTES : « Ajouter Leboncoin » ──────────────────────────────────
async function partieC(nav, { W, sombre }) {
  const tel = W < 600, vue = `${W}-${sombre ? 'sombre' : 'clair'}`, T = `[C ${vue}]`;
  const base = { lignes: [MAIN({ ...FINI, vrm_premiers_pas_anim: { accueil: iso(0), visite: iso(0) }, vrm_plateformes_affichees: { sites: ['vinted', 'leboncoin'], at: iso(0) } }), RELIES], comptes: H.COMPTE, panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre, base, tab: 'vintedaccounts', ua: tel ? UA_IPHONE : UA_CHROME, api: API_NOUVEAU });
  const { pg } = o;
  const g = await pg.waitForSelector('[data-pps-ajouter]', { timeout: 20000 }).then(() => true).catch(() => false);
  dit(g, `${T} Mes comptes : le groupe « D'autres sites » est là (toutes les sources lues)`);
  if (!g) { await capture(pg, `c-${vue}-RATE`); await o.ctx.close(); return; }
  const sites = await pg.$$eval('[data-pps-ajouter-site]', (l) => l.map((e) => e.getAttribute('data-pps-ajouter-site')));
  dit(sites.join() === OUVERTS.filter((s) => s !== 'vinted').join(), `${T} seulement les sites ouverts sans compte ; Vinted (un compte vu) et les sites fermés jamais`, sites);
  const carte = await pg.evaluate(() => { const e = document.querySelector('[data-pps-ajouter]'); const r = e.getBoundingClientRect(); return { h: Math.round(r.height), pleins: e.querySelectorAll('[data-n-variante="plein"], .n-v4-plein').length }; });
  dit(carte.pleins === 0, `${T} une rangée calme : aucun bouton plein`, carte);
  await pg.locator('[data-pps-ajouter]').scrollIntoViewIfNeeded();
  await capture(pg, `c-${vue}-groupe`);
  await pg.click('[data-pps-ajouter-site="ebay"]');
  const f = await pg.waitForSelector('[data-pps-feuille]', { timeout: 6000 }).then(() => true).catch(() => false);
  dit(f, `${T} « Ajouter eBay » ouvre la feuille « comment le brancher »`);
  if (f) {
    await pg.waitForTimeout(500);
    const pas = await pg.$$eval('[data-pps-pas-cle]', (l) => l.map((e) => e.getAttribute('data-pps-pas-cle')));
    dit(pas.join() === 'relier', `${T} le geste d'eBay : sa connexion officielle, sans extension`, pas);
    dit((await pg.getAttribute('[data-pps-feuille-geste]', 'data-pps-feuille-geste').catch(() => null)) === 'relier', `${T} le plein relie eBay`);
    await capture(pg, `c-${vue}-feuille`);
  }
  dit(o.journal.erreurs.length === 0, `${T} aucune erreur dans la page`, o.journal.erreurs);
  await o.ctx.close();
}

let OUVERTS = [];
(async () => {
  OUVERTS = ['vinted', 'leboncoin', 'vestiaire', 'ebay'].filter((await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'api', '_lib', 'plateformes-ouvertes.js')).href)).estPropose);
  try { const N = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'nouveautes.js')).href); DEJA = { ids: N.NOUVEAUTES.map((n) => n.id), at: iso(1) }; } catch (_) {}
  const srv = H.serveur(DIST).listen(PORT);
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const v of VUES) {
    if (PARTIES.includes('A')) await essaie(`[A ${v.W}]`, () => partieA(nav, v));
    if (PARTIES.includes('V')) await essaie(`[V ${v.W}]`, () => partieV(nav, v));
    if (PARTIES.includes('C')) await essaie(`[C ${v.W}]`, () => partieC(nav, v));
  }
  if (PARTIES.includes('M')) await essaie('[M]', () => partieM(nav, { W: 390, sombre: true }));
  await nav.close(); srv.close();
  console.log(`\n${ok} verts, ${ko} rouges.`);
  if (ko) { console.log('Rouges :\n - ' + rouges.join('\n - ')); process.exit(1); }
})();
