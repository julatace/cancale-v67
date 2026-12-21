process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  VINTED · PLUS · AUJOURD'HUI (17 déc., revue en lecture seule sur le réglage « comme Julien »)
//  Réglage « comme Julien » (_comme-julien.cjs : SA barre Aujourd'hui · Annonces · Ventes · Vinted · Plus, sombre, trois comptes
//  Vinted, photos de baskets dessinées), données inventées, vrai `dist/`, 390 tactile (iPhone) et 1512, sombre.
//
//    V1 l'onglet Vinted porte SON titre (« Vinted ») ; à 1512 la loupe et la cloche ne couvrent plus la 1re rangée ;
//    V2 ses rubriques sont des TUILES (celles de « Plus ») : icône ≥ 20 px, 56 px de haut au moins, trois par rangée au plus —
//       plus une liste nue sur toute la largeur aux icônes de 16 px ;
//    V3 chaque tuile qu'une source compte porte son nombre : Messages = la pastille de la tête (12), Ventes et Annonces = un
//       nombre ou « — » (jamais « 0 » inventé, jamais vide) ;
//    V4 sous les tuiles, « Mes comptes » : une rangée par compte Vinted, SA photo de profil (l'initiale sinon ; 20 déc., la photo
//       de profil de chaque compte), l'écran n'est plus vide ;
//    P1 SA barre porte « Plus » : aucun rond ⊞ (`data-v4-grille-menu`) en tête d'Aujourd'hui, d'Annonces, de Ventes ;
//    P2 la page de l'onglet « Plus » s'appelle « Plus » (plus « Menu ») et aucune de ses sections ne s'appelle aussi « Plus » ;
//    P3 la barre d'origine (sans « Plus ») garde le ⊞ : c'est sa seule porte du Menu ; à 1512 la colonne de gauche est là ;
//    J1 un seul site a vendu : pas de case « Ventes de la semaine par site » (elle redisait « 18 ventes ») ;
//    J2 « En ligne » ne porte pas l'icône du cœur (celle des favoris) ;
//    J3 ce qui manque au total se dit en 6 mots au plus, sans « pas lu », le détail sous « Pourquoi ? » ;
//    J4 rien à retirer : « Retraits à jour » est UNE ligne discrète (coche + texte), pas une carte : fond transparent,
//       ≤ 40 px de haut, une icône dedans (revue 2 : une carte pleine largeur pour « rien à faire » pesait trop) ;
//    J5 (1512) la barre « 1 alerte » a la largeur de la colonne du contenu (même bord gauche, même bord droit) ;
//    J7 la courbe : chaque lettre de jour sous SON point (±4 px) ; J8 un CA « — » dit pourquoi, un 0 lu s’écrit 0 ;
//    J6 (1512) colonne de droite sans bande vide : le titre « Dernières ventes » commence ≤ 32 px sous les cases du
//       porte-monnaie (revue 2 : la colonne étirée laissait un grand vide entre les cases et les photos).
//  `BANC_DIST=…` (avant/après), `LARGEURS=390,1512`, `SHOTS=<dossier>` (captures « comme Julien »).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l, d) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${d !== undefined ? '  ' + JSON.stringify(d) : ''}`); };
const cap = async (o, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };
// Le tracé du cœur, lu dans la source de CET arbre (ICON_PATHS) : la règle juge le dessin rendu, pas un nom.
const COEUR = (() => { try { const s = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8'); const m = /\n\s*heart:\s*<><path d="([^"]+)"/.exec(s); return m ? m[1].trim() : ''; } catch (_) { return ''; } })();

async function aller(o, tab, attendre = 2500) {
  await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await P.pret(o.pg);
  await o.pg.waitForTimeout(attendre);
}
// `__V(sel)` dans la page : les éléments VISIBLES (une boîte, pas cachés).
const posertV = (o) => o.pg.addInitScript(() => { window.__V = (sel) => [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }); });

(async () => {
  if (!COEUR) dire(false, 'le tracé de « heart » est introuvable dans src/App.jsx');
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const tel = W < 600, v = `${W} sombre`;
      const o = await J.ouvrir(P, nav, { W }); await posertV(o);
      // ── VINTED ──
      await aller(o, 'espace_vinted', 4000);
      await o.pg.waitForSelector('[data-espace-site-rubrique]', { timeout: 15000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      const e = await o.pg.evaluate(() => {
        const tuiles = __V('[data-espace-site-rubrique]');
        const r = (x) => { const q = x.getBoundingClientRect(); return { l: Math.round(q.left), t: Math.round(q.top), r: Math.round(q.right), b: Math.round(q.bottom), w: Math.round(q.width), h: Math.round(q.height) }; };
        const titres = __V('h1, .n-v3-titre, .n-grand-titre').filter((x) => x.getBoundingClientRect().top < 200).map((x) => x.textContent.trim());
        const main = document.querySelector('.vrm-main'); const lm = main ? main.getBoundingClientRect().width : innerWidth;
        // l'île du haut : tout bouton visible hors des tuiles, dans les 120 premiers px
        const ile = __V('button, a[href]').filter((b) => !b.closest('[data-espace-site-rubrique]') && !b.closest('.n-laterale, nav, [data-n-laterale]') && b.getBoundingClientRect().top < 120);
        const couvre = [];
        for (const b of ile) { const q = b.getBoundingClientRect(); for (const t of tuiles) { const z = t.getBoundingClientRect(); if (q.left < z.right && q.right > z.left && q.top < z.bottom && q.bottom > z.top) couvre.push((b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 20) + '→' + t.getAttribute('data-espace-site-rubrique')); } }
        return { titres, couvre, largeurMain: Math.round(lm),
          tuiles: tuiles.map((t) => { const svg = t.querySelector('svg'); const s = svg ? svg.getBoundingClientRect() : null; return { cle: t.getAttribute('data-espace-site-rubrique'), ...r(t), ic: s ? Math.round(Math.min(s.width, s.height)) : 0, n: t.getAttribute('data-esc-n') || (t.getAttribute('data-esc-etat') === 'passu' ? '—' : null) }; }) };
      });
      dire(e.titres.includes('Vinted'), `${v} · V1 l'onglet Vinted porte son titre`, e.titres);
      dire(e.couvre.length === 0, `${v} · V1 aucun bouton du haut ne couvre une rubrique`, e.couvre);
      const tl = e.tuiles;
      dire(tl.length === 6 && tl.every((t) => t.ic >= 20 && t.h >= 56 && t.w <= e.largeurMain * 0.45), `${v} · V2 six TUILES (icône ≥ 20 px, ≥ 56 px de haut, trois par rangée au plus)`, tl.map((t) => `${t.cle} ${t.w}x${t.h} ic${t.ic}`));
      const n = Object.fromEntries(tl.map((t) => [t.cle, t.n]));
      const nombreOuTiret = (x) => typeof x === 'string' && /^(\d[\d\s\u202f\u00a0]*\+?|—)$/.test(x);
      dire(n.messages === '12' && nombreOuTiret(n.ventes) && nombreOuTiret(n.annonces), `${v} · V3 Messages = 12, Ventes et Annonces : un nombre ou « — »`, n);
      // V4 (revue 2) sous les tuiles, « Mes comptes » : une rangée par compte Vinted (les 3 du préréglage), son « en ligne » en
      //    nombre ou « — » ; au téléphone l'écran n'est plus vide aux deux tiers (le bas du contenu passe la moitié de l'écran).
      const c4 = await o.pg.evaluate(() => {
        const g = document.querySelector('[data-espace-site-comptes]'); const grille = document.querySelector('[data-espace-site-rubriques]');
        const rangs = g ? [...g.querySelectorAll('[data-espace-compte]')] : [];
        return { n: rangs.length, v: rangs.map((x) => (x.querySelector('[data-v4-av]') || { getAttribute: () => '' }).getAttribute('data-v4-av')), sousGrille: !!(g && grille && g.getBoundingClientRect().top >= grille.getBoundingClientRect().bottom - 1),
          bas: g ? Math.round(g.getBoundingClientRect().bottom) : (grille ? Math.round(grille.getBoundingClientRect().bottom) : 0), h: innerHeight,
          cibles: rangs.map((x) => Math.round(x.getBoundingClientRect().height)),
          contour: (() => { const k = g && g.querySelector('.n-groupe-carte'); if (!k) return null; const cs = getComputedStyle(k); return ['Top', 'Right', 'Bottom', 'Left'].some((c) => parseFloat(cs['border' + c + 'Width']) > 0 && !/rgba\(0, 0, 0, 0\)|transparent/.test(cs['border' + c + 'Color'])) || (cs.boxShadow && cs.boxShadow !== 'none'); })(),
          bords: (() => { const k = g && g.querySelector('.n-groupe-carte'); if (!k || !grille) return null; const a = k.getBoundingClientRect(), b = grille.getBoundingClientRect(); return [Math.round(a.left - b.left), Math.round(a.right - b.right)]; })() };
      });
      dire(c4.n === 3 && c4.v.every((x) => x === 'photo' || x === 'initiale') && c4.sousGrille && c4.cibles.every((h) => h >= 44) && c4.contour === false && !!c4.bords && c4.bords.every((x) => Math.abs(x) <= 2) && (!tel || c4.bas >= c4.h * 0.5), `${v} · V4 « Mes comptes » sous les tuiles : 3 comptes, chacun sa photo de profil ou son initiale, carte sans contour aux bords des tuiles, plus de grand vide`, c4);
      await o.pg.evaluate(() => window.scrollTo(0, 0)); await cap(o, `${W}-sombre-vinted`);
      // V5 (20 déc., revue) « — » dit sa raison UNE fois, collée aux cases (la phrase + « Pourquoi ? » juste sous la grille, avant
      //    « Mes comptes ») ; aucune case ne redit « Pas encore lu » ; V6 la phrase des comptes du bloc d'identité n'est pas coupée.
      const v5 = await o.pg.evaluate(() => {
        const g = document.querySelector('[data-espace-site-rubriques]'), pq = document.querySelector('[data-esc-passu-une]'), mc = document.querySelector('[data-espace-site-comptes]');
        const passu = __V('[data-espace-site-rubrique][data-esc-etat="passu"]').length;
        const raisons = __V('[data-espace-site-rubrique] [data-esc-raison]').map((x) => x.closest('[data-espace-site-rubrique]').getAttribute('data-espace-site-rubrique'));
        const lg = document.querySelector('.vrm-ids-ligne');
        return { passu, une: pq ? Number(pq.getAttribute('data-esc-passu-une')) : 0, colle: !!(pq && g && mc && pq.getBoundingClientRect().top >= g.getBoundingClientRect().bottom - 1 && pq.getBoundingClientRect().bottom <= mc.getBoundingClientRect().top + 1 && pq.getBoundingClientRect().top - g.getBoundingClientRect().bottom <= 32),
          pourquoi: !!(pq && pq.querySelector('[data-esc-pourquoi]')), raisons, ligne: lg ? { coupe: lg.scrollWidth > lg.clientWidth + 1 || lg.scrollHeight > lg.clientHeight + 1, texte: lg.textContent } : null };
      });
      dire((v5.passu === 0 && v5.une === 0) || (v5.une >= 1 && v5.colle && v5.pourquoi), `${v} · V5 « — » dit sa raison UNE fois, sous les cases, avec « Pourquoi ? »`, v5);
      dire(v5.raisons.every((k) => k === 'ventes' || k === 'achats'), `${v} · V5 aucune case ne redit « Pas encore lu » (seul « Touche pour relire », un geste)`, v5.raisons);
      dire(!!v5.ligne && !v5.ligne.coupe, `${v} · V6 la phrase des comptes n'est pas coupée`, v5.ligne);
      // V7 les nombres PUBLIÉS par leurs propriétaires (Colis, Achats, Ma journée) s'écrivent dans leurs cases : aucun « — » quand ils
      //    sont sus (la même page, les publications posées comme leurs propriétaires les posent, `vrm:save`).
      await o.pg.evaluate(() => {
        const at = Date.now(); const pose = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} try { window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k } })); } catch (_) {} };
        pose('vrm_colis_aposter', { total: 4, vinted: 4, ebay: 0, leboncoin: 0, vestiaire: 0, enRetard: 0, at });
        pose('vrm_colis_retirer', { total: 2, at });
        pose('vrm_favoris_nouveaux', { n: 5, at });
        pose('vrm_republier_proposees', { n: 3, at });
        try { window.dispatchEvent(new CustomEvent('vrm:colis')); } catch (_) {}
      });
      await o.pg.waitForTimeout(800);
      const v7 = await o.pg.evaluate(() => Object.fromEntries(__V('[data-espace-site-rubrique]').map((t) => [t.getAttribute('data-espace-site-rubrique'), t.getAttribute('data-esc-etat') + ':' + (t.getAttribute('data-esc-n') || '')])));
      dire(v7.ventes === 'lu:4' && v7.achats === 'lu:2' && v7.favoris === 'lu:5' && v7.republier === 'lu:3', `${v} · V7 publiés ⇒ écrits : Ventes 4, Achats 2, Favoris 5, Republier 3`, v7);
      const v7b = await o.pg.evaluate(() => ({ une: !!document.querySelector('[data-esc-passu-une]'), passu: __V('[data-espace-site-rubrique][data-esc-etat="passu"]').map((t) => t.getAttribute('data-espace-site-rubrique')) }));
      dire(v7b.passu.length === 0 ? !v7b.une : true, `${v} · V7 tout su ⇒ aucune phrase « — »`, v7b);
      await o.pg.evaluate(() => window.scrollTo(0, 0)); await cap(o, `${W}-sombre-vinted-connu`);

      // ── PLUS ──
      if (tel) {
        const grilles = {};
        for (const t of ['journee', 'paires', 'ventes']) { await aller(o, t, 2500); grilles[t] = await o.pg.evaluate(() => __V('[data-v4-grille-menu]').length); }
        dire(Object.values(grilles).every((x) => x === 0), `${v} · P1 « Plus » dans la barre : aucun rond ⊞ en tête`, grilles);
        await aller(o, 'menu', 2500);
        const m = await o.pg.evaluate(() => ({
          titre: __V('.n-v3-titre, h1, .n-grand-titre, .n-barre-centre').map((x) => x.textContent.trim()).filter(Boolean).slice(0, 3),
          sections: __V('.n-grille-menu-titre').map((x) => x.textContent.trim()) }));
        dire(m.titre[0] === 'Plus' && !m.titre.includes('Menu') && !m.sections.includes('Plus'), `${v} · P2 la page s'appelle « Plus », aucune section « Plus »`, m);
        await cap(o, `${W}-sombre-plus`);
      } else {
        const lat = await o.pg.evaluate(() => __V('aside button, aside a, .n-laterale button, nav button').length);
        dire(lat >= 5, `${v} · P3 à l'ordinateur, la colonne de gauche mène partout (${lat} entrées)`);
      }

      // ── AUJOURD'HUI ──
      await aller(o, 'journee', 2500);
      await o.pg.waitForSelector('[data-v4-journee] [data-v4-gros]', { timeout: 25000 }).catch(() => {});
      await o.pg.waitForSelector('[data-v4-info="enligne"]', { timeout: 20000 }).catch(() => {});
      await o.pg.waitForTimeout(2500);
      await o.pg.waitForSelector('[data-rpg-ajour], [data-rpg-carte-num]', { timeout: 15000 }).catch(() => {});
      const a = await o.pg.evaluate(({ coeur }) => {
        const r = (x) => { if (!x) return null; const q = x.getBoundingClientRect(); return { l: Math.round(q.left), r: Math.round(q.right), t: Math.round(q.top + scrollY), b: Math.round(q.bottom + scrollY) }; };
        const sites = document.querySelector('[data-v4-sites]');
        const el = document.querySelector('[data-v4-info="enligne"]');
        const traces = el ? [...el.querySelectorAll('path')].map((p) => (p.getAttribute('d') || '').trim()) : null;
        const manque = (document.querySelector('[data-v4-manque]') || { getAttribute: () => '' }).getAttribute('data-v4-manque') || '';
        const pq = document.querySelector('[data-v4-manque-pourquoi]');
        const aj = document.querySelector('[data-rpg-ajour]');
        const ajLigne = aj ? (() => { const cs = getComputedStyle(aj); const q = aj.getBoundingClientRect(); const fond = /rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) && cs.backgroundImage === 'none';
          return { fond, h: Math.round(q.height), icone: !!aj.querySelector('svg'), carte: !!aj.closest('.rpg-carte') || aj.classList.contains('rpg-carte') }; })() : null;
        // l'alerte : la boîte qui se voit (son fond) — le premier descendant de [data-tb=alertes] qui a une largeur
        const al = document.querySelector('[data-tb="alertes"]');
        let barre = null; if (al) { for (const x of [al, ...al.querySelectorAll('*')]) { const cs = getComputedStyle(x); const q = x.getBoundingClientRect(); if (q.width > 40 && q.height > 20 && cs.backgroundColor && !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)) { barre = x; break; } } }
        const g = document.querySelector('.n-v4-j-gauche'), d = document.querySelector('.n-v4-j-droite');
        const contenu = (c) => { if (!c) return null; const k = [...c.children].filter((x) => x.getBoundingClientRect().height > 0); return k.length ? Math.round(Math.max(...k.map((x) => x.getBoundingClientRect().bottom)) + scrollY) : null; };
        return { sites: sites ? sites.getAttribute('data-v4-sites') : null, traces, coeur: traces ? traces.includes(coeur) : null, manque, pourquoi: !!pq, ajour: ajLigne || 'absente',
          barre: r(barre), gros: r(document.querySelector('[data-v4-journee] [data-v4-gros]')), duo: r(document.querySelector('.n-v4-journee .n-v4-duo')), carte: r(document.querySelector('.n-v4-journee .rpg-carte')),
          finG: (() => { const x = document.querySelector('.n-v4-j-gauche [data-v2-geste-jour]'); return x ? Math.round(x.getBoundingClientRect().bottom + scrollY) : contenu(g); })(), duoD: (() => { const x = document.querySelector('.n-v4-j-droite > .n-v4-duo'); return x ? Math.round(x.getBoundingClientRect().bottom + scrollY) : null; })(), labD: (() => { const x = document.querySelector('.n-v4-j-droite > .n-v4-lab-section'); return x ? Math.round(x.getBoundingClientRect().top + scrollY) : null; })(), deuxCol: !!(g && d && getComputedStyle(g).display !== 'contents' && getComputedStyle(d).display !== 'contents') };
      }, { coeur: COEUR });
      const nSites = a.sites ? a.sites.split(',').filter(Boolean).length : 0;
      dire(a.sites === null || nSites >= 2, `${v} · J1 « Ventes par site » seulement à partir de deux sites`, a.sites);
      dire(Array.isArray(a.traces) && a.traces.length > 0 && a.coeur === false, `${v} · J2 « En ligne » sans l'icône du cœur`, { coeur: a.coeur, n: a.traces && a.traces.length });
      const mots = a.manque ? a.manque.split(' · ').map((x) => x.trim().split(/\s+/).length) : [];
      dire(!a.manque || (!/pas lus?\b/i.test(a.manque) && mots.every((x) => x <= 6) && a.pourquoi), `${v} · J3 ce qui manque en 6 mots au plus, sans « pas lu », détail sous « Pourquoi ? »`, { manque: a.manque, pourquoi: a.pourquoi });
      const j4 = a.ajour === 'absente' || (a.ajour.fond && a.ajour.h > 0 && a.ajour.h <= 40 && a.ajour.icone && !a.ajour.carte);
      dire(j4, `${v} · J4 rien à retirer : « Retraits à jour » en une ligne discrète (coche + texte), pas une carte`, a.ajour);
      if (a.ajour === 'absente') console.log('   (J4 : une vente à retirer occupe la carte — pas de « à jour » à juger ici)');
      if (!tel) {
        const bordD = a.duo ? a.duo.r : (a.carte ? a.carte.r : null), bordG = a.gros ? a.gros.l : (a.carte ? a.carte.l : null);
        dire(!!a.barre && bordG != null && bordD != null && Math.abs(a.barre.l - bordG) <= 2 && Math.abs(a.barre.r - bordD) <= 2, `${v} · J5 la barre d'alerte a les bords de la colonne du contenu`, { barre: a.barre, gauche: bordG, droite: bordD });
        dire(a.deuxCol && a.duoD != null && a.labD != null && a.labD - a.duoD >= 0 && a.labD - a.duoD <= 32, `${v} · J6 « Dernières ventes » juste sous les cases du porte-monnaie (≤ 32 px, pas de bande vide)`, { cases: a.duoD, titre: a.labD, ecart: a.labD != null && a.duoD != null ? a.labD - a.duoD : null });
      }
      // J7 (revue 3) la courbe « Vendu cette semaine » : chaque lettre de jour centrée sous SON point (±4 px), les 7 jours ; le dernier
      //    point lu est bien le bout du tracé (le repère dit la vérité du dessin) ; un jour pas su a un repère, jamais un point à 0.
      // J8 (revue 3) le CA « — » de la case (pas su) dit POURQUOI sous lui ; un CA lu à 0 s'écrit 0, jamais « — ».
      const c7 = await o.pg.evaluate(() => {
        const fig = document.querySelector('[data-v4-journee] figure[data-v4-courbe]'); if (!fig) return null;
        const cx = (e) => { const q = e.getBoundingClientRect(); return Math.round((q.left + q.width / 2) * 10) / 10; };
        const jours = [...fig.querySelectorAll('[data-v4-jour]')].map(cx), pts = [...fig.querySelectorAll('[data-v4-point]')];
        const px = pts.map(cx), etats = pts.map((e) => e.getAttribute('data-v4-point-etat'));
        const svg = fig.querySelector('svg'), path = svg && svg.querySelector('path[fill="none"]');
        let bout = null; if (path) { const n = (path.getAttribute('d').match(/-?[\d.]+,-?[\d.]+/g) || []).pop(); if (n) { const q = svg.getBoundingClientRect(); bout = Math.round((q.left + (parseFloat(n) / 346) * q.width) * 10) / 10; } }
        let dernierLu = -1; etats.forEach((e, i) => { if (e === 'lu') dernierLu = i; });
        const ca = document.querySelector('[data-v4-journee] [data-v4-ind-cle="ca"]');
        return { jours, px, etats, bout, xDernierLu: dernierLu >= 0 ? px[dernierLu] : null, valeurs: fig.getAttribute('data-v4-courbe'),
          ca: ca ? { etat: ca.getAttribute('data-v4-ind-etat'), v: ca.getAttribute('data-v4-ind-v'), txt: (ca.querySelector('.n-v4-ind-v') || {}).textContent, sous: ((ca.querySelector('.n-v4-ind-s') || {}).textContent || '').replace(/\u00a0/g, ' ').trim() } : null };
      });
      dire(!!c7 && c7.jours.length === 7 && c7.px.length === 7 && c7.jours.every((xj, i) => Math.abs(xj - c7.px[i]) <= 4) && c7.bout != null && c7.xDernierLu != null && Math.abs(c7.bout - c7.xDernierLu) <= 4,
        `${v} · J7 chaque lettre de la courbe sous SON point (±4 px), 7 jours, le dernier point lu au bout du tracé`, c7 && { jours: c7.jours, points: c7.px, etats: c7.etats, bout: c7.bout, valeurs: c7.valeurs });
      const ca = c7 && c7.ca;
      dire(!!ca && (ca.etat !== 'passu' || ca.sous.length > 0) && !(ca.v === '0' && ca.txt === '—'), `${v} · J8 CA « — » dit pourquoi dessous ; un 0 lu s'écrit 0`, ca);
      await o.pg.evaluate(() => window.scrollTo(0, 0)); await cap(o, `${W}-sombre-aujourdhui`);
      await o.pg.evaluate((y) => window.scrollTo(0, y), tel ? 1100 : 700); await o.pg.waitForTimeout(500); await cap(o, `${W}-sombre-aujourdhui-bas`);
      if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
      await o.ctx.close().catch(() => {});

      // ── LA BARRE D'ORIGINE (sans « Plus ») : le ⊞ reste, seule porte du Menu ──
      if (tel) {
        const b = J.base(); delete b.main[0].data.vrm_onglets_barre;
        const o2 = await J.ouvrir(P, nav, { W, b }); await posertV(o2);
        await aller(o2, 'journee', 3500);
        const g = await o2.pg.evaluate(() => ({ grille: __V('[data-v4-grille-menu]').length, plus: __V('[data-n-onglet="__plus"], [data-nav-entree="__plus"]').length }));
        dire(g.grille === 1 && g.plus === 0, `${v} · P3 barre d'origine (sans « Plus ») : le ⊞ reste`, g);
        await o2.ctx.close().catch(() => {});
      }
    }
    // Captures en CLAIR (390) quand SHOTS est posé : le même préréglage, `vinted_dark` à false — rien n'y est jugé.
    if (process.env.SHOTS && LARGEURS.includes(390)) {
      const B = require('./_base-messages-stock.cjs');
      const o3 = await P.ouvrir(nav, { W: 390, sombre: false, dsf: 2, b: J.base(), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(390) });
      await aller(o3, 'espace_vinted', 4000); await cap(o3, '390-clair-vinted');
      await aller(o3, 'journee', 5000); await o3.pg.waitForSelector('[data-rpg-ajour], [data-rpg-carte-num]', { timeout: 15000 }).catch(() => {});
      await cap(o3, '390-clair-aujourdhui');
      await o3.pg.evaluate(() => window.scrollTo(0, 1100)); await o3.pg.waitForTimeout(500); await cap(o3, '390-clair-aujourdhui-bas');
      await o3.ctx.close().catch(() => {});
    }
  } finally {
    await nav.close().catch(() => {});
    P.srv.close();
  }
  console.log(ko ? `\n❌ vinted-menu-journee : ${ko} rouge(s)` : '\n✅ vinted-menu-journee : tout est vert');
  process.exit(ko ? 1 : 0);
})();
