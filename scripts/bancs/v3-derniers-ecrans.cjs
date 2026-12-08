// ════════════════════════════════════════════════════════════════════════════
//  BANC « v3, LES DERNIERS ÉCRANS » (8 déc.) — Julien : « Je ne dois avoir aucun ancien design dans l'application à partir
//  de maintenant. » Le balayage visuel de la v3 (#1863) a trouvé quatre écrans encore dessinés à l'ancienne ; ce banc ÉCHOUE
//  tant qu'une classe ou une structure de l'ancien dessin y est montrée.
//
//    npm run build && node scripts/bancs/v3-derniers-ecrans.cjs     (BANC_DIST=<dist> · VUES=tel,tel-sombre,ordi,ordi-sombre · SHOTS=<dossier>)
//
//  Vrai `dist/`, base INVENTÉE (`_base-volume.cjs` : vendeur fictif, rien de réel). Vues : 390 tactile clair et sombre, 1512
//  clair et sombre. On juge par des classes, des attributs et la géométrie — jamais un libellé :
//    M · MESSAGES : au téléphone, le grand titre est DANS la tête v3 (`[data-v3-tete] h1.n-v3-titre`), aucun autre titre visible
//        (plus la ligne de titre sous la barre) ; partout, aucune capsule d'avant (`.n-segmente` hors forme « pilules »,
//        `.n-v3-capsule`) : Conversations · Favoris et Toutes · Offres · Non lues sont des rangées de PILULES v3 ;
//    S · PARAMÈTRES : au téléphone, la tête v3 (titre dans la barre), plus la barre « ‹ Menu » (`.n-barre-retour`) ni le grand
//        titre d'avant (`.vrm-set-h1`, `.ux-pm-titre`) ; le retour au Menu est le ROND de la tête (`[data-v3-retour]`, 44 × 44 au
//        doigt) ; une catégorie ouverte met SON titre dans la barre et le rond y ramène ; à l'ordinateur, le titre fait 30 px ;
//    A · ARGENT à l'ordinateur : aucun segmenté (`.n-segmente` en capsule, `.n-v3-capsule`, `.vrm-seg`) au-dessus du héros —
//        UNE rangée de pilules (`[data-arg-pilules]`) : les quatre pages d'hier (Mois · Statistiques · Déclarer · Factures) puis les
//        quatre questions (radios), sur UNE ligne ;
//    P · LES PAGES DE PARAMÈTRES au téléphone (Mes comptes, Connexions de l'extension, Organisation, Masqués) : la tête v3 porte leur
//        titre ENTIER (pas rogné sous la barre), le rond ramène aux Paramètres ; ni « ‹ Paramètres », ni titre redit, ni capsule, ni
//        bouton plein en bloc ;
//    C · ACHATS : le code de retrait (`.av3-plaque`) n'est plus une plaque à chasse fixe — la police de l'app, ≥ 17 px, le
//        contour de la surface v3.
//  Chaque vue : pas d'erreur JS. Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const VUES = String(process.env.VUES || 'tel,tel-sombre,ordi,ordi-sombre').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const J = B.journal('v3-derniers-ecrans');
const dit = (vue, quoi, ok, d) => J.dit(vue, quoi, ok, d && typeof d === 'object' ? JSON.stringify(d) : d);   // un détail lisible

// Ce qui est VU (boîte non vide, pas caché, pas lecteur d'écran seul) — injecté dans la page.
const VU = `(e) => { if (!e || !e.getClientRects().length) return false; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
  for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || x.hidden || x.hasAttribute('inert') || (x.classList && x.classList.contains('vrm-sr-seul'))) return false; } return true; }`;
const decrire = `(e) => { const r = e.getBoundingClientRect(); return e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0] + ' [' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + '×' + Math.round(r.height) + ']'; }`;

async function capture(pg, nom) { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); }

async function messages(pg, vue, tel) {
  const m = await pg.evaluate(([VUs, Ds]) => {
    const vu = eval(VUs), d = eval(Ds);
    const main = document.querySelector('.vrm-main') || document.body;
    const tete = [...document.querySelectorAll('[data-v3-tete] h1.n-v3-titre')].filter(vu);
    const titresHors = [...main.querySelectorAll('h1')].filter((h) => vu(h) && !h.closest('[data-v3-tete]')).map(d);
    const capsules = [...main.querySelectorAll('.n-segmente:not([data-v3-forme="pilules"]), .n-v3-capsule, .vrm-messages-sections')].filter(vu).map(d);
    const pilules = [...main.querySelectorAll('.n-segmente[data-v3-forme="pilules"]')].filter(vu).map(d);
    return { tete: tete.length, titresHors, capsules, pilules };
  }, [VU, decrire]);
  if (tel) {
    dit(vue, 'M1 Messages : le grand titre est dans la tête v3', m.tete === 1, m.tete);
    dit(vue, 'M2 Messages : aucun titre posé sous la barre', !m.titresHors.length, m.titresHors);
  }
  dit(vue, 'M3 Messages : aucune capsule ni segmenté d\'avant', !m.capsules.length, m.capsules);
  dit(vue, 'M4 Messages : les vues sont des pilules v3 (deux rangées)', m.pilules.length >= 2, m.pilules);
}

async function parametres(pg, vue, tel) {
  const lire = () => pg.evaluate(([VUs, Ds]) => {
    const vu = eval(VUs), d = eval(Ds);
    const t = [...document.querySelectorAll('[data-v3-tete]')].find(vu);
    const h1 = t ? t.querySelector('h1.n-v3-titre') : null;
    const r = t ? t.querySelector('[data-v3-retour]') : null;
    const rr = r && vu(r) ? r.getBoundingClientRect() : null;
    const vieux = [...document.querySelectorAll('.n-barre-retour, .vrm-set .vrm-set-h1, .vrm-set .ux-pm-titre')].filter(vu).map(d);
    const h = [...document.querySelectorAll('.vrm-set .vrm-set-tete > .vrm-set-h1')].find(vu);
    return { tete: !!t, titre: h1 && vu(h1) ? h1.textContent.trim() : '', retour: rr ? { w: Math.round(rr.width), h: Math.round(rr.height), reglages: r.hasAttribute('data-n-retour-reglages') } : null, vieux,
      taille: h ? parseFloat(getComputedStyle(h).fontSize) : null };
  }, [VU, decrire]);
  const m = await lire();
  if (!tel) { dit(vue, 'S5 Paramètres (ordinateur) : le titre a la taille des autres écrans (30)', m.taille === 30, m.taille); return; }
  dit(vue, 'S1 Paramètres : la tête v3 porte le titre', m.tete && !!m.titre, m);
  dit(vue, 'S2 Paramètres : plus de « ‹ Menu » ni de grand titre d\'avant', !m.vieux.length, m.vieux);
  dit(vue, 'S3 Paramètres : le retour est le rond de la tête, 44 × 44 au doigt', !!m.retour && m.retour.w >= 44 && m.retour.h >= 44, m.retour);
  // Une catégorie ouverte : SON titre dans la barre, le rond ramène aux Paramètres.
  const cat = await pg.$('[data-categorie-ouvrir]');
  dit(vue, 'S4 Paramètres : une catégorie s\'ouvre', !!cat);
  if (!cat) return;
  await cat.click(); await pg.waitForTimeout(900);
  const c = await lire();
  dit(vue, 'S4 Paramètres : la catégorie met SON titre dans la barre, sans titre d\'avant', c.tete && !!c.titre && c.titre !== m.titre && !c.vieux.length, { avant: m.titre, apres: c.titre, vieux: c.vieux });
  dit(vue, 'S4 Paramètres : le rond de la tête ramène aux Paramètres', !!c.retour && c.retour.reglages && c.retour.w >= 44, c.retour);
  await capture(pg, `settings-categorie-${vue}`);
}

async function argent(pg, vue, tel) {
  if (tel) return;   // au téléphone : la capsule v3 validée (#1863), une seule
  const m = await pg.evaluate(([VUs, Ds]) => {
    const vu = eval(VUs), d = eval(Ds);
    const heros = [...document.querySelectorAll('[data-arg-grand], .n-arg-affiche')].find(vu);
    const haut = heros ? heros.getBoundingClientRect().top : Infinity;
    const segs = [...document.querySelectorAll('.n-segmente:not([data-v3-forme="pilules"]), .n-v3-capsule, .vrm-seg')].filter((e) => vu(e) && e.getBoundingClientRect().top < haut).map(d);
    const rangees = [...document.querySelectorAll('[data-arg-pilules]')].filter(vu);
    const r = rangees[0];
    const choix = r ? [...r.querySelectorAll('[role="radio"][data-arg-q], [data-arg-pilule="page"]')].filter(vu) : [];
    const tops = [...new Set(choix.map((b) => Math.round(b.getBoundingClientRect().top)))];
    // L'ordre d'hier : les pages (Mois · Statistiques · Déclarer · Factures, le segmenté de la tête) PUIS les questions.
    const ordre = choix.map((b) => b.hasAttribute('data-arg-q') ? 'q' : 'p').join('');
    return { heros: !!heros, segs, rangees: rangees.length, questions: r ? r.querySelectorAll('[role="radio"][data-arg-q]').length : 0, pages: r ? r.querySelectorAll('[data-arg-pilule="page"]').length : 0, tops, ordre };
  }, [VU, decrire]);
  dit(vue, 'A1 Argent (ordinateur) : aucun segmenté au-dessus du héros', m.heros && !m.segs.length, m);
  dit(vue, 'A2 Argent (ordinateur) : UNE rangée de pilules, les 4 pages d\'hier puis les 4 questions, sur une ligne', m.rangees === 1 && m.questions === 4 && m.pages === 4 && m.ordre === 'ppppqqqq' && m.tops.length === 1, m);
}

// P · LES PAGES DE PARAMÈTRES (Mes comptes, Connexions de l'extension, Organisation, Masqués) au téléphone : la tête v3 porte LEUR
// titre, entier (pas rogné sous la barre), le rond ramène aux Paramètres ; plus de « ‹ Paramètres », aucun titre redit sous la barre,
// aucun segmenté en capsule, aucun bouton plein en bloc collé en bas (`.n-page-plein`).
async function pageReglages(pg, vue) {
  const m = await pg.evaluate(([VUs, Ds]) => {
    const vu = eval(VUs), d = eval(Ds);
    const t = [...document.querySelectorAll('[data-v3-tete]')].find(vu);
    const h1 = t ? t.querySelector('h1.n-v3-titre') : null;
    const titre = h1 && vu(h1) ? h1.textContent.trim() : '';
    let entier = false;
    if (h1 && t) { const a = h1.getBoundingClientRect(), b = t.getBoundingClientRect(); entier = a.top >= b.top - 1 && a.bottom <= b.bottom + 1 && a.height >= 20; }
    const r = t ? t.querySelector('[data-v3-retour]') : null;
    const rr = r && vu(r) ? r.getBoundingClientRect() : null;
    const main = document.querySelector('.vrm-main') || document.body;
    const norm = (x) => x.replace(/\s+/g, ' ').trim().toLowerCase();
    const redits = [...main.querySelectorAll('h1, h2')].filter((h) => vu(h) && !h.closest('[data-v3-tete]') && titre && norm(h.textContent) === norm(titre)).map(d);
    // Le bouton du bas reste à sa place (« change seulement le dessin ») : il doit être le GRAND bouton de la v3, pas le bloc d'avant.
    const vieux = [...document.querySelectorAll('.n-barre-retour, .n-segmente:not([data-v3-forme="pilules"]), .n-v3-capsule, .n-page-plein > :not(.n-v3-grand)')].filter(vu).map(d);
    return { titre, entier, retour: rr ? { w: Math.round(rr.width), h: Math.round(rr.height), reglages: r.hasAttribute('data-n-retour-reglages') } : null, redits, vieux };
  }, [VU, decrire]);
  dit(vue, 'P1 Page de Paramètres : la tête v3 porte son titre, entier', !!m.titre && m.entier, m);
  dit(vue, 'P2 Page de Paramètres : le rond de la tête ramène aux Paramètres, 44 × 44', !!m.retour && m.retour.reglages && m.retour.w >= 44 && m.retour.h >= 44, m.retour);
  dit(vue, 'P3 Page de Paramètres : aucun titre redit, ni « ‹ », ni capsule, ni bouton en bloc d\'avant', !m.redits.length && !m.vieux.length, { redits: m.redits, vieux: m.vieux });
}

async function achats(pg, vue) {
  await pg.waitForSelector('.av3-plaque', { timeout: 10000 }).catch(() => {});   // machine chargée : attendre la carte, pas un délai fixe
  const m = await pg.evaluate(([VUs]) => {
    const vu = eval(VUs);
    return [...document.querySelectorAll('.av3-plaque')].filter(vu).slice(0, 3).map((e) => { const c = getComputedStyle(e); return { police: c.fontFamily, taille: parseFloat(c.fontSize), contour: c.boxShadow }; });
  }, [VU]);
  dit(vue, 'C0 Achats : des codes de retrait sont montrés', m.length > 0, m.length);
  dit(vue, 'C1 Achats : le code n\'est plus en chasse fixe, ≥ 17 px, sur la surface cerclée v3',
    m.length > 0 && m.every((x) => !/mono|menlo|courier|consolas/i.test(x.police) && x.taille >= 17 && x.contour && x.contour !== 'none'), m);
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of VUES) {
      const tel = /^tel/.test(vue);
      const pages = tel ? ['vintedaccounts', 'connexions', 'organisation', 'masques'].map((o) => [o, pageReglages]) : [];
      for (const [onglet, juger] of [['messages', messages], ['settings', parametres], ['compta', argent], ['achats', achats], ...pages]) {
        const { pg, J: jn } = await B.ouvrir(nav, vue, B.fabriquer({ qr: true }));
        try {
          await B.demarrer(pg, ICI, onglet);
          await pg.waitForTimeout(2500);
          await capture(pg, `${onglet}-${vue}`);
          await juger(pg, vue, tel);
          const err = jn.erreurs.filter((e) => /pageerror/.test(e));
          dit(vue, `E ${onglet} : aucune erreur JS`, !err.length, err.slice(0, 2));
        } catch (e) { dit(vue, `${onglet} : le banc a pu juger`, false, String(e && e.message || e)); }
        await pg.context().close().catch(() => {});
      }
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  const ko = J.fin(SHOTS || '');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
