// ════════════════════════════════════════════════════════════════════════════
// BANC : LA FEUILLE RESTE INTACTE (8 déc.)
//        npm run build && BANC_PORT=9463 node scripts/bancs/feuille-intacte.cjs
//        NAVIGATEUR=webkit … (le moteur de Safari : .github/workflows/iphone-webkit.yml)
// ════════════════════════════════════════════════════════════════════════════
// Julien (capture iPhone, 8 déc., 08 h 29, Argent → « Argent à venir ») : « Regarde, ce genre
// de bug visuel n'est pas possible ». La feuille était rognée en OVALE (bas et côtés courbés),
// son contenu décalé à gauche hors de l'écran (« …s conclues », « 33,23 € » sans ses premiers
// chiffres, les N° 215 et 199 coupés), la croix sur le titre.
// Cause mesurée : la feuille portait la classe `vrm-av` (l'espace de noms de l'écran) — la même
// que l'AVATAR rond des Messages (src/messages/messages-parfaits.css : `border-radius: 50%;
// overflow: hidden; display: inline-grid; place-items: center`, chargé dans le paquet de l'app).
// Sur iPhone, les thèmes ne forcent QUE les coins du haut : les coins du bas prenaient 50 %, la
// grille centrait un contenu plus large que la feuille et le rognait des deux côtés.
// Ce banc ouvre chaque feuille qu'on peut ouvrir depuis les écrans principaux et vérifie, sur la
// forme RENDUE (jamais un libellé) :
//  F1 ouverte (animation finie) : `transform` calculé = none, `clip-path` = none, aucun masque ;
//  F2 les coins : aucun rayon en %, ≤ 40 px ; à 390 px, une feuille du bas (SheetShell) a ses
//     coins du BAS à 0 ;
//  F3 chaque texte visible de la feuille tient dans l'écran (gauche ≥ 0, droite ≤ largeur) ;
//  F4 aucun débordement horizontal (feuille, son corps, la page : scrollWidth ≤ clientWidth) ;
//  F5 la croix ne chevauche pas le titre ;
//  F6 la feuille est une colonne (display flex, column) de la largeur de l'écran au plus ;
//  … le tout aussi après « ouvrir → fermer → ouvrir » rapide, après un passage en arrière-plan
//  (visibilitychange) EN PLEINE animation, et après une rotation (390 ⇄ 844) en pleine animation.
// Données INVENTÉES, de la vraie forme (le dépôt est public) : des ventes aux titres longs, des
// N° (215, 199…), un total à quatre chiffres (1 233,23 €).
// `SHOTS=<dossier>` : une capture par feuille et par épreuve (à REGARDER, §6.2).
// `LARGEURS=390,1512` · `THEMES=sombre,clair` · `FEUILLES=argent,prix,profil,question` restreignent.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer, NAVIGATEUR } = require('./_navigateur.cjs');
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const VOULUES = liste('FEUILLES', 'argent,prix,profil,question');
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 600) : ''}`); };

// ── LE JEU (inventé) ─────────────────────────────────────────────────────────
const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString();
const RELAIS_ST = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";
const vente = (tx, titre, eur, statut, tus, j) => ({ transaction_id: tx, conversation_id: tx + 9000, title: titre, price: { amount: String(eur), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: iso(j), photo: null });
const txn = (uid, tx, s, titre) => ({ id: `harvest_${uid}_txn_${tx}`, data: { capturedAt: iso(0.01), payload: { transaction: { id: tx, item_id: tx + 500000, status: s, status_title: titre, status_updated_at: iso(0.5), shipment: { id: tx + 1, status: 1, status_title: '', status_updated_at: iso(0.5) } } } } });
const LONG = 'chaussures bateau Timberland 3-Eye Lug cuir marron taille 37,5';
const VA = [
  vente(63100, LONG, 387, "Commande expédiée et en cours d'acheminement ! ", 'waiting', 1),
  vente(63101, 'Nike Air Max 90 Essential blanche et grise semelle air visible taille 42', 245.23, RELAIS_ST, 'waiting', 2),
  vente(63102, 'Adidas Samba OG noire gomme T39 état neuf jamais portée boîte d’origine', 186, 'Bordereau envoyé au vendeur', 'needs_action', 0.2),
  vente(63103, 'New Balance 2002R Protection Pack Rain Cloud grise taille 43', 240, 'Commande livrée ! ', 'waiting', 3),
];
const VB = [vente(63200, 'Asics Gel-Kayano 14 Cream Pure Silver argent et crème taille 41,5', 175, "Commande expédiée et en cours d'acheminement ! ", 'waiting', 4)];
// 387 + 245,23 + 186 + 240 + 175 = 1 233,23 €
const NUMS = { 63100: '215', 63101: '199', 63102: '1204', 63103: 'B1187', 63200: '88' };
const jeu = () => {
  const L = JSON.parse(JSON.stringify(NV.JEU_LIGNES));
  L.find((r) => r.id === 'harvest_111_orders_sold').data.payload.my_orders = VA;
  L.find((r) => r.id === 'harvest_222_orders_sold').data.payload.my_orders = VB;
  for (const v of VA) L.push(txn(111, v.transaction_id, 230, 'Payée'));
  for (const v of VB) L.push(txn(222, v.transaction_id, 230, 'Payée'));
  return { lignes: L, comptes: NV.JEU_COMPTES, ecritures: 0 };
};
const FICHES = Object.fromEntries(Object.entries(NUMS).map(([tx, n]) => [String(Number(tx) + 500000), { numero: n }]));

// ── LES FEUILLES : comment les ouvrir (l'événement que leur bouton émet), et les reconnaître ──
const FEUILLES = [
  { id: 'argent', nom: 'Argent à venir', ev: 'vrm:argent-a-venir', sel: '[data-argent-a-venir-ecran]' },
  { id: 'prix', nom: 'Prix d’achat', ev: 'vrm:prix-achat-ouvrir', sel: '[data-feuille].vrm-sr-sheet' },
  { id: 'profil', nom: 'Mon profil', ev: 'vrm:profil-ouvrir', sel: '[data-feuille]' },
  { id: 'question', nom: 'Une question ?', ev: 'vrm:question', sel: '[data-feuille].n-feuille' },
].filter((f) => VOULUES.includes(f.id));

const ouvrirF = (pg, f) => pg.evaluate((ev) => window.dispatchEvent(new CustomEvent(ev, { detail: {} })), f.ev);
const fermerTout = async (pg) => { for (let i = 0; i < 4; i++) { if (!(await pg.$('[data-feuille]'))) return; await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(350); } };
// Ouverte = la feuille du dessus est là ET ses animations sont finies (jamais un délai fixe seul : §6.5) ; 4 s au plus.
const attendre = async (pg, f) => {
  await pg.waitForSelector(f.sel, { timeout: 8000 }).catch(() => {});
  await pg.waitForFunction((sel) => { const t = [...document.querySelectorAll(sel)]; const F = t[t.length - 1]; return !!F && (!F.getAnimations || F.getAnimations().every((a) => a.playState !== 'running')); }, f.sel, { timeout: 4000, polling: 50 }).catch(() => {});
  await pg.waitForTimeout(450);   // la transition CSS de la Feuille native (getAnimations la compte aussi) et un rendu
  // (8 déc., CI chargée : 3 bancs à la fois) une entrée ralentie (une transition pas encore partie au premier regard, une
  // image sur deux sautée) a été jugée en plein vol (translateY 16 px, 62 px). On attend que la feuille soit IMMOBILE :
  // aucune animation en cours ET la même forme calculée à 300 ms d'écart, 8 s au plus. Une forme restée de travers mais
  // immobile (le défaut cherché) est jugée telle quelle : F1 reste rouge.
  const forme = () => pg.evaluate((sel) => { const t = [...document.querySelectorAll(sel)]; const F = t[t.length - 1]; if (!F) return null; const s = getComputedStyle(F); const court = !F.getAnimations || F.getAnimations({ subtree: false }).some((a) => a.playState === 'running'); return `${s.transform}|${s.opacity}|${court}`; }, f.sel).catch(() => null);
  const fin = Date.now() + 8000;
  let a = await forme();
  while (Date.now() < fin) {
    await pg.waitForTimeout(300);
    const b = await forme();
    if (b === a && b && !b.endsWith('|true')) break;
    a = b;
  }
};
// Une capture ratée (le navigateur du banc qui tombe sous la charge) est DITE, jamais un arrêt du banc.
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); try { await pg.screenshot({ path: path.join(SHOTS, `${nom}.png`) }); } catch (e) { console.log(`⚠️ capture ${nom} ratée : ${String(e.message || e).split('\n')[0].slice(0, 120)}`); } };

// La forme RENDUE de la feuille du dessus.
const mesurer = (pg, sel) => pg.evaluate((sel) => {
  const tous = [...document.querySelectorAll(sel)];
  const F = tous[tous.length - 1];
  if (!F) return null;
  const W = document.documentElement.clientWidth;
  const s = getComputedStyle(F);
  const r = F.getBoundingClientRect();
  const rayons = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'].map((k) => s[k]);
  // un texte « pour lecteur d'écran seulement » (boîte de 1 px rognée) ne se voit pas
  const cache = (e) => { for (let p = e; p && p !== F.parentElement; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || Number(c.opacity) < 0.05) return true; if (c.clipPath === 'inset(50%)' || /rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)/.test(c.clip)) { const b = p.getBoundingClientRect(); if (b.width <= 1 && b.height <= 1) return true; } } return false; };
  const corps = F.querySelector('.vrm-fs-corps, .n-feuille-corps');
  const cb = corps ? corps.getBoundingClientRect() : r;
  const dehors = [];
  for (const e of F.querySelectorAll('*')) {
    const direct = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!direct || !e.getClientRects().length || cache(e)) continue;
    const b = e.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) continue;
    if (b.bottom < cb.top || b.top > cb.bottom) continue;   // défilé hors de la vue du corps : jugé quand on y défile, pas ici
    if (b.left < -1 || b.right > W + 1) dehors.push(`« ${e.textContent.trim().slice(0, 40)} » [${Math.round(b.left)}…${Math.round(b.right)}]`);
  }
  const debord = [];
  for (const [nom, x] of [['feuille', F], ['corps', corps], ['page', document.documentElement]]) if (x && x.scrollWidth > x.clientWidth + 1) debord.push(`${nom} ${x.scrollWidth}>${x.clientWidth}`);
  const titre = F.querySelector('.vrm-fs-titre, .n-feuille-titre');
  const croix = F.querySelector('[data-feuille-croix], .n-feuille-croix');
  let chevauche = null;
  if (titre && croix) {
    const a = titre.getBoundingClientRect(), c = croix.getBoundingClientRect();
    const x = Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left)), y = Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top));
    chevauche = x * y > 1 ? `${Math.round(x)}×${Math.round(y)} px` : '';
  }
  const couche = F.closest('[data-n-etat]');
  return { W, etat: couche ? couche.getAttribute('data-n-etat') : '', enLigne: F.style.transform || '', anims: F.getAnimations ? F.getAnimations().map((a) => `${a.constructor.name}:${a.playState}:${a.transitionProperty || a.animationName || ''}`).join(',') : '', classe: String(F.className || ''), fs: F.classList.contains('vrm-fs'), transform: s.transform, clip: s.clipPath, masque: s.maskImage || s.webkitMaskImage || 'none',
    display: s.display, dir: s.flexDirection, largeur: Math.round(r.width), gauche: Math.round(r.left), droite: Math.round(r.right), rayons, dehors, debord, chevauche, titre: titre ? titre.textContent.trim() : '' };
}, sel);

const juger = (m, T, quoi) => {
  if (!m) { dit(false, `${T} ${quoi} : la feuille s'ouvre`); return; }
  dit(m.transform === 'none' && m.clip === 'none' && (!m.masque || m.masque === 'none'), `F1 ${T} ${quoi} : au repos, ni transformée, ni rognée (transform ${m.transform}, clip-path ${m.clip})`, JSON.stringify({ t: m.transform, c: m.clip, m: m.masque, etat: m.etat, enLigne: m.enLigne, anims: m.anims }));
  const px = m.rayons.map((x) => (/%/.test(x) ? Infinity : Math.max(...x.split(' ').map(parseFloat))));
  const basNul = !(m.fs && m.W < 768) || (px[2] === 0 && px[3] === 0);
  dit(px.every((v) => v <= 40) && basNul, `F2 ${T} ${quoi} : coins normaux${m.fs && m.W < 768 ? ', ceux du bas à 0' : ''} (${m.rayons.join(' / ')})`, m.rayons.join(' / '));
  dit(!m.dehors.length, `F3 ${T} ${quoi} : chaque texte tient dans l'écran`, m.dehors.slice(0, 6).join(' · '));
  dit(!m.debord.length, `F4 ${T} ${quoi} : aucun débordement horizontal`, m.debord.join(' · '));
  dit(m.chevauche === null || m.chevauche === '', `F5 ${T} ${quoi} : la croix ne chevauche pas le titre « ${m.titre} »`, m.chevauche);
  dit(m.display === 'flex' && m.dir === 'column' && m.gauche >= -1 && m.droite <= m.W + 1, `F6 ${T} ${quoi} : une colonne dans l'écran (${m.display} ${m.dir}, ${m.gauche}…${m.droite} / ${m.W})`, JSON.stringify({ d: m.display, f: m.dir, g: m.gauche, dr: m.droite, W: m.W, classe: m.classe }));
};

// visibilitychange : l'app passe en arrière-plan puis revient (le geste iPhone « quitter, revenir »).
const arrierePlan = (pg) => pg.evaluate(async () => {
  const poser = (v) => { try { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => v === 'hidden' }); } catch (_) {} document.dispatchEvent(new Event('visibilitychange')); };
  poser('hidden'); window.dispatchEvent(new Event('pagehide'));
  await new Promise((r) => setTimeout(r, 600));
  poser('visible'); window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
});

(async () => {
  await new Promise((r) => NV.srv.listen(NV.PORT, r));
  const nav = await lancer(PW, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      if (W > 600 && theme === 'clair' && THEMES.length > 1) continue;   // l'ordinateur : le thème par défaut suffit
      const sombre = theme === 'sombre';
      const T = `${NAVIGATEUR} ${W}${sombre ? ' sombre' : ' clair'}`;
      const o = await NV.ouvrir(nav, { W, sombre, base: jeu(), tab: 'compta' });
      const pg = o.pg;
      try {
        await pg.evaluate((f) => { try { localStorage.setItem('vinted_annonce_numeros', JSON.stringify(f)); } catch (_) {} }, FICHES);
        await pg.goto(`http://localhost:${NV.PORT}/?tab=compta`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('.vrm-main', { timeout: 20000 }).catch(() => {});
        await pg.waitForSelector('section.vrm-a-venir[data-a-venir]', { timeout: 25000 }).catch(() => {});
        await pg.waitForTimeout(3000);
        // Sous WebKit, le `goto` du banc (la page relancée avec les N°) COUPE les lectures de l'ANCIEN document, écrites
        // « Fetch API cannot load … due to access control checks » (scripts/bancs/_erreur-coupee.cjs, APRES_NAV_MS = 3 s) :
        // seules les erreurs d'APRÈS cette navigation sont jugées — aucune n'est écartée par son texte.
        const n0 = o.journal.erreurs.length;
        const tag = `${NAVIGATEUR}-${W}-${theme}`;
        for (const f of FEUILLES) {
          // 1. l'ouverture ordinaire, et des images PENDANT l'entrée (à regarder)
          await ouvrirF(pg, f);
          for (const ms of [60, 160]) { await pg.waitForTimeout(ms === 60 ? 60 : 100); await capture(pg, `${f.id}-${tag}-entree-${ms}ms`); }
          await attendre(pg, f);
          const m = await mesurer(pg, f.sel);
          juger(m, T, f.nom);
          if (f.id === 'argent' && m) {
            const d = await pg.evaluate(() => { const E = document.querySelector('[data-argent-a-venir-ecran]'); const a = E && E.querySelector('[data-av-total]'); return { total: a ? a.getAttribute('data-av-total') : '', plaques: [...E.querySelectorAll('[data-av-vente][data-num]')].map((x) => x.getAttribute('data-num')) }; });
            dit(d.total === '123323', `${T} le jeu : 1 233,23 € à venir`, JSON.stringify(d));
          }
          await capture(pg, `${f.id}-${tag}-ouverte`);
          if (f.id === 'argent') {
            // les étapes dépliées : les ventes aux titres longs, leurs N°
            await pg.evaluate(() => { for (const b of document.querySelectorAll('[data-argent-a-venir-ecran] .vg-av-groupe-tete[aria-expanded="false"]')) b.click(); });
            await pg.waitForTimeout(400);
            const m2 = await mesurer(pg, f.sel);
            juger(m2, T, `${f.nom} (étapes dépliées)`);
            const plaques = await pg.evaluate(() => [...document.querySelectorAll('[data-argent-a-venir-ecran] [data-av-vente][data-num]')].map((x) => x.getAttribute('data-num')));
            dit(plaques.includes('215') && plaques.includes('199'), `${T} ${f.nom} : les N° (215, 199…) sont posés sur les ventes`, plaques.join(','));
            await capture(pg, `${f.id}-${tag}-depliee`);
            // jusqu'en bas : chaque bloc passé dans la vue du corps
            const blocs = await pg.evaluate(() => document.querySelectorAll('[data-argent-a-venir-ecran] .vrm-av-corps > *').length);
            for (let i = 0; i < blocs; i++) {
              await pg.evaluate((i) => { const x = document.querySelectorAll('[data-argent-a-venir-ecran] .vrm-av-corps > *')[i]; if (x) x.scrollIntoView({ block: 'start' }); }, i);
              await pg.waitForTimeout(150);
              const mb = await mesurer(pg, f.sel);
              if (mb && mb.dehors.length) { juger(mb, T, `${f.nom} (bloc ${i + 1} en vue)`); break; }
              if (i === blocs - 1) dit(!!mb, `F3 ${T} ${f.nom} : défilée jusqu'en bas, chaque bloc tient dans l'écran`);
            }
            await capture(pg, `${f.id}-${tag}-bas`);
          }
          await fermerTout(pg);
          // 2. ouvrir → fermer → ouvrir, vite (une feuille reprise en plein mouvement)
          await ouvrirF(pg, f); await pg.waitForTimeout(90);
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(60);
          await ouvrirF(pg, f); await pg.waitForTimeout(40);
          await fermerTout(pg); await ouvrirF(pg, f);
          await attendre(pg, f);
          juger(await mesurer(pg, f.sel), T, `${f.nom} après ouvrir/fermer/ouvrir`);
          await fermerTout(pg);
          // 3. arrière-plan EN PLEINE animation d'entrée
          await ouvrirF(pg, f); await pg.waitForTimeout(80);
          await arrierePlan(pg);
          await attendre(pg, f);
          juger(await mesurer(pg, f.sel), T, `${f.nom} après un passage en arrière-plan`);
          await capture(pg, `${f.id}-${tag}-apres-arriere-plan`);
          await fermerTout(pg);
          // 4. rotation EN PLEINE animation (téléphone seulement)
          if (W < 600) {
            await ouvrirF(pg, f); await pg.waitForTimeout(80);
            await pg.setViewportSize({ width: 844, height: 390 }); await pg.waitForTimeout(250);
            await pg.setViewportSize({ width: 390, height: 844 });
            await attendre(pg, f);
            juger(await mesurer(pg, f.sel), T, `${f.nom} après une rotation`);
            await fermerTout(pg);
          }
        }
        const errs = o.journal.erreurs.slice(n0);
        dit(!errs.length, `${T} aucune erreur d'app`, errs.join(' | '));
      } finally { await o.ctx.close(); }
    }
  } finally { await nav.close(); NV.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc feuille-intacte (${NAVIGATEUR}) : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
