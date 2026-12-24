// ═════════════════════════════════════════════════════════════════════════════
//  BANC « ARGENT · STATISTIQUES : VENTES | ACHATS » (20 déc. 2026, lot argent-stats). Julien : « une partie à gauche sur la vente,
//  une partie à droite sur l'achat », « des graphiques en bâton, mais beaux, bien lisibles, bien séparés, très clairs, très précis ».
//  Vrai `dist/`, vendeur INVENTÉ (`_base-volume`), publication d'achats INVENTÉE (la forme de src/achats/statsAchatsLigne.js),
//  1512 sombre (comme Julien), 1512 clair, 390 tactile clair et sombre :
//    S0 (21 déc.) au téléphone, Statistiques s'ouvre DIRECTEMENT sur Ventes | Achats (dans la page, au premier écran) ;
//    S1 deux côtés : à l'ordinateur Ventes à gauche, Achats à droite, dans chaque bloc ; au téléphone un choix Ventes · Achats ;
//    S2 « En bref » achats (30 j) = un calcul FAIT ICI : annulé et dollars écartés, un achat sans prix compté sans montant et NOMMÉ ;
//    S3 les montants : les deux graphes ont les MÊMES cases et la MÊME échelle ; Jour · Semaine · Mois ; le mois en cours = ce calcul ;
//    S4 des bâtons lisibles : deux montants écrits au plus par graphe, sans centimes, qui ne se chevauchent pas ; noms de cases
//       séparés ; une case pas sue n'a pas de barre ; la période en cours en contour ;
//    S5 le bénéfice dit sa couverture en UNE phrase (« k/n »), aucune rangée de fractions écrasées ;
//    S6 par marque : deux anneaux ; côté achats = la marque du CHAMP seulement (ce calcul) ;
//    S7 provenance : achats par site (ce calcul), la ville du vendeur « — » et sa raison ;
//    S8 aucun montant redit dans « En bref » + les graphes ; rien ne déborde ; aucune erreur de page ;
//    S9 les rubriques (Aperçu, Pilotage…) : tuile à diode, rayon ≤ 12, jamais une pilule pleine ; S9b (21 déc.) chaque choix pris
//       (rubriques, Jour · Semaine · Mois, la barre Mois · Année · Statistiques · Déclarer · Factures) : rayon ≤ 12, jamais un aplat blanc ;
//    S10 (21 déc.) une période, un compte : la tuile « ventes » = le centre de l'anneau = la somme des sites ; pareil côté achats ;
//       un bloc sur une autre période la NOMME dans son en-tête (le Bénéfice : « N derniers mois », N = ses colonnes) ;
//    S11 (21 déc.) rien n'est coupé dans la barre des rubriques (390 compris), aucune sous « 30 j » ;
//    S12 (21 déc.) « Compléter les prix d'achat » : une tuile rayon ≤ 12, jamais une capsule ;
//    S13 (21 déc.) relevé vide : la marque d'une vente vient de SON annonce par identité (transaction → item_id → `brand_title`) ;
//    S15 (21 déc.) Argent · Mois : le choix du mois et « N prix manquants » en tuiles (rayon ≤ 12) ;
//    S16 (21 déc.) Statistiques : un seul style de choix, aucun rail ; au téléphone « 30 j » sur la ligne Ventes | Achats ;
//    S11b, S17 (21 déc.) téléphone : rubriques en grille égale ; « 30 derniers jours » une fois ; pas d'en-tête de côté redit ;
//    S17b (24 déc.) ordinateur : « En bref » ne redit pas la période du héros ;
//    S14 (21 déc.) Argent · Mois au téléphone (390, 375, 360) : chaque rangée tient libellé et montant, jamais « … » ni débord.
//  SHOTS=<dossier> : les captures. BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
const VUES = String(process.env.VUES || 'ordi-sombre,ordi,tel,tel-sombre').split(',').filter(Boolean);
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// [t, site, compte, centimes | null, devise, marque, annulé, marque lue]
function inventee(owner) {
  const J = 864e5, now = Date.now();
  const debutMois = new Date(now); debutMois.setHours(0, 0, 0, 0); debutMois.setDate(1);
  const dansMois = (k) => Math.max(debutMois.getTime() + 3600e3, now - k * 3600e3);   // toujours dans le mois en cours
  const L = [
    [dansMois(1), 'vinted', 'achats_lyon', 4200, 'EUR', 'Nike', 0, 1],
    [dansMois(2), 'vinted', 'achats_lyon', 3800, 'EUR', 'Nike', 0, 1],
    [dansMois(3), 'vinted', 'achats_lyon', 2500, 'EUR', 'Adidas', 0, 1],
    [dansMois(4), 'vinted', 'achats_lyon', null, 'EUR', 'Adidas', 0, 1],       // sans prix : compté, jamais 0
    [dansMois(5), 'leboncoin', 'lbc_paris', 6000, 'EUR', 'Asics', 0, 0],       // marque du titre seulement ⇒ non renseignée
    [dansMois(6), 'vinted', 'achats_lyon', 9900, 'EUR', 'Nike', 1, 1],         // annulé : écarté
    [dansMois(7), 'ebay', 'ebay_carl', 7000, 'USD', 'Jordan', 0, 1],           // dollars : écartés
    [now - 40 * J, 'vinted', 'achats_lyon', 5000, 'EUR', 'Salomon', 0, 1],
    [now - 70 * J, 'leboncoin', 'lbc_paris', 15000, 'EUR', 'Nike', 0, 1],
  ];
  const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(1); d.setMonth(d.getMonth() - 23);
  return { v: 1, owner, depuis: d.getTime(), L, at: now };
}
const compte = (P, de, a = Infinity) => {
  const L = P.L.filter((l) => l[0] >= de && l[0] < a && !l[6] && !(l[4] !== 'EUR' && l[3] != null));
  const prix = L.filter((l) => l[3] != null);
  return { n: L.length, cent: prix.reduce((t, l) => t + l[3], 0), sansPrix: L.length - prix.length, L };
};
// (21 déc., S13) L'ANNONCE de chaque vente, dans le dressing lu (`harvest_<uid>_listings`) : fermée, `brand_title` Nike si son
// item_id est pair, Asics s'il est impair. Les titres des ventes nomment d'autres marques (la base au volume) : c'est exprès.
function marquerAnnoncesVendues(base) {
  const rows = base.rows;
  for (const r of rows) {
    const m = /^harvest_(\d+)_orders_sold$/.exec(String(r.id)); if (!m) continue;
    const L = rows.find((x) => x.id === `harvest_${m[1]}_listings`); if (!L) continue;
    const items = L.data.payload.items; const vus = new Set(items.map((x) => String(x.id)));
    for (const v of r.data.payload.my_orders || []) {
      if (v.item_id == null || vus.has(String(v.item_id))) continue;
      items.push({ id: v.item_id, title: v.title, brand_title: Number(v.item_id) % 2 === 0 ? 'Nike' : 'Asics', size_title: '42', status: 'Très bon état',
        price: v.price, is_closed: true, is_hidden: false, is_draft: false, favourite_count: 0, view_count: 0, created_at_ts: v.date });
    }
    L.data.nItems = items.length; L.data.payload.pagination = { total_entries: items.length };
  }
  return base;
}
const debut30 = () => { const f = new Date(); f.setHours(0, 0, 0, 0); f.setDate(f.getDate() + 1); f.setDate(f.getDate() - 30); return f.getTime(); };
const debutMois = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(1); return d.getTime(); };

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('argent-stats-comparees');
  for (const vue of VUES) {
    const tel = vue.startsWith('tel');
    const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, marquerAnnoncesVendues(B.fabriquer()));
    const touche = async (loc) => { if (!(await loc.count())) return; await loc.evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {}); await pg.waitForTimeout(200); if (tel) await loc.tap(); else await loc.click(); };
    try {
      await B.demarrer(pg, ICI, 'achats');
      await pg.waitForFunction(() => { try { return !!(JSON.parse(localStorage.getItem('vrm_achats_stats') || 'null') || {}).owner; } catch (_) { return false; } }, null, { timeout: 30000 }).catch(() => {});
      const owner = await pg.evaluate(() => { try { return (JSON.parse(localStorage.getItem('vrm_achats_stats') || 'null') || {}).owner || ''; } catch (_) { return ''; } });
      await B.aller(pg, 'cat_ventes', 4000);
      await pg.evaluate(() => { localStorage.setItem('vrm_stats_seg', 'apercu'); localStorage.setItem('vrm_st2_pas', 'mois'); localStorage.setItem('vrm_st2_cote', 'ventes'); localStorage.setItem('vrm_st2_mesure', 'n'); localStorage.setItem('vrm_stats_fenetre', '30'); });
      await B.aller(pg, 'dashboard', 3000);
      const P = inventee(owner);
      await pg.evaluate((p) => { localStorage.setItem('vrm_achats_stats', JSON.stringify(p)); window.dispatchEvent(new Event('vrm:stats-achats')); }, P);
      // (21 déc., décision 3) Au téléphone aussi, Statistiques s'ouvre DIRECTEMENT sur Ventes | Achats : aucun toucher ici (plus de
      // page de questions ni de feuille « Toutes les statistiques » devant). S0 le juge : le choix est dans la PAGE, au premier écran.
      await pg.waitForSelector('[data-st2-bref="achats"][data-st2-pub="lue"]', { timeout: 20000, state: 'attached' }).catch(() => {});
      await pg.waitForTimeout(1500);
      const S0 = await pg.evaluate(() => { const d = document.querySelector('[data-st2-duo]'); const c = document.querySelector('[data-st2-choix-cote], [data-st2-cote]');
        const r = c && c.getBoundingClientRect();
        return { duo: !!d, feuille: !!(d && d.closest('[data-stats-v4-detail], .n-feuille, [data-n-feuille], [role="dialog"]')), questions: !!document.querySelector('[data-arg-v4-stats]'),
          haut: r ? Math.round(r.top) : null, H: innerHeight }; });
      J.dit(vue, 'S0 Statistiques s\'ouvre sur Ventes | Achats : dans la page, au premier écran, sans page de questions devant', S0.duo && !S0.feuille && !S0.questions && S0.haut != null && S0.haut >= 0 && S0.haut < S0.H, JSON.stringify(S0));
      const A30 = compte(P, debut30()), AM = compte(P, debutMois());

      // S1 — deux côtés
      const cotes = await pg.evaluate(() => [...document.querySelectorAll('[data-st2-duo]')].map((d) => [...d.querySelectorAll(':scope > [data-st2-cote]')].map((c) => c.getAttribute('data-st2-cote')).join('|')));
      if (!tel) J.dit(vue, 'S1 chaque bloc : Ventes à gauche, Achats à droite', cotes.length >= 4 && cotes.every((x) => x === 'ventes|achats'), JSON.stringify(cotes));
      else { const y = await pg.evaluate(() => { const d = document.querySelector('[data-st2-duo]'); const f = d && d.closest('[data-stats-v4-detail]'); return d ? { y: Math.round(d.getBoundingClientRect().top), w: Math.round(d.getBoundingClientRect().width), feuille: !!f } : null; }); console.log('   tel · Ventes | Achats à', JSON.stringify(y)); }
      if (tel) J.dit(vue, 'S1 téléphone : un choix Ventes · Achats, un seul côté montré', await pg.locator('[data-st2-choix-cote]').count() === 2 && cotes.length >= 4 && cotes.every((x) => x === 'ventes'), JSON.stringify(cotes));
      if (SHOTS) await capture(pg, vue, path.join(SHOTS, `stats-${vue}.png`));
      if (tel) { await touche(pg.locator('[data-st2-choix-cote="achats"]').first()); await pg.waitForTimeout(500);
        const c2 = await pg.evaluate(() => [...document.querySelectorAll('[data-st2-duo]')].map((d) => [...d.querySelectorAll(':scope > [data-st2-cote]')].map((c) => c.getAttribute('data-st2-cote')).join('|')));
        J.dit(vue, 'S1 téléphone : « Achats » montre le côté achats, même mise en page', c2.length === cotes.length && c2.every((x) => x === 'achats'), JSON.stringify(c2));
        if (SHOTS) await capture(pg, vue, path.join(SHOTS, `stats-${vue}-achats.png`));
      }

      // S2 — En bref achats (30 j)
      const bref = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-st2-bref="achats"] [data-sa-tuile]')].map((e) => [e.getAttribute('data-sa-tuile'), { v: e.getAttribute('data-sa-tuile-v'), sp: e.getAttribute('data-st2-sans-prix'), t: e.innerText.replace(/[\u00a0\u202f]/g, ' ').replace(/\n/g, ' | ') }])));
      const panierAtt = A30.n - A30.sansPrix ? String(Math.round(A30.cent / (A30.n - A30.sansPrix))) : '';
      J.dit(vue, `S2 En bref achats : ${A30.n} achats, ${A30.cent / 100} € dépensés, ${A30.sansPrix} sans prix nommé, prix moyen ${Number(panierAtt) / 100} € (annulé et dollars écartés)`,
        bref.achats && bref.achats.v === String(A30.n) && bref.depense && bref.depense.v === String(A30.cent) && bref.depense.sp === String(A30.sansPrix) && /sans prix/.test(bref.depense.t)
          && bref.panierAchat && bref.panierAchat.v === panierAtt && /au prix connu/.test(bref.panierAchat.t), JSON.stringify(bref));

      // S3 — montants
      // Au téléphone, un côté à la fois : on lit les ventes, puis les achats (même bloc, même échelle `data-st2-echelle`).
      const cote = async (c) => { if (tel) { await touche(pg.locator(`[data-st2-choix-cote="${c}"]`).first()); await pg.waitForTimeout(400); } };
      const lireG = async () => { if (!tel) return lireG1(); await cote('ventes'); const a = await lireG1(); await cote('achats'); const b = await lireG1(); return a && b ? { ...b, V: a.V } : null; };
      const lireG1 = () => pg.evaluate(() => { const b = document.querySelector('[data-st2-bloc="montants"]'); if (!b) return null;
        const g = (s) => { const e = b.querySelector(`[data-st2-serie="${s}"]`); return e ? [...e.querySelectorAll('[data-sg-mois]')].map((c) => ({ cle: c.getAttribute('data-sg-mois'), v: c.getAttribute('data-sg-v'), barre: !!c.querySelector('[data-sg-barre]'), courant: c.hasAttribute('data-courant') })) : null; };
        return { pas: b.getAttribute('data-st2-pas-choisi'), echelle: b.getAttribute('data-st2-echelle'), V: g('ventes'), A: g('achats') }; });
      let G = await lireG();
      const cles = (x) => (x || []).map((c) => c.cle).join(',');
      J.dit(vue, 'S3 Mois : ventes et achats ont les mêmes cases (même fenêtre), le mois en cours en dernier', !!G && G.V && G.A && G.V.length > 1 && cles(G.V) === cles(G.A) && G.V[G.V.length - 1].courant, JSON.stringify(G && { v: cles(G.V), a: cles(G.A) }));
      const dernierA = G && G.A ? G.A[G.A.length - 1] : null;
      J.dit(vue, `S3 Mois : la barre achats du mois en cours = ${AM.cent / 100} € (ce calcul)`, !!dernierA && dernierA.v === String(AM.cent), JSON.stringify(dernierA));
      const lireH = () => pg.evaluate(() => { const b = document.querySelector('[data-st2-bloc="montants"]'); if (!b) return { V: [], A: [] }; const h = (s) => [...b.querySelectorAll(`[data-st2-serie="${s}"] [data-sg-mois]`)].map((c) => { const x = c.querySelector('[data-sg-barre]'); return [Number(c.getAttribute('data-sg-v') || 0), x ? x.getBoundingClientRect().height : 0, c.hasAttribute('data-courant')]; });
        return { V: h('ventes'), A: h('achats') }; });
      let hauteurs; if (tel) { await cote('ventes'); const a = await lireH(); await cote('achats'); const b = await lireH(); hauteurs = { V: a.V, A: b.A }; } else hauteurs = await lireH();
      const ratios = [...hauteurs.V, ...hauteurs.A].filter((x) => x[0] > 0 && x[1] > 0).map((x) => x[1] / x[0]);
      J.dit(vue, 'S3 une seule échelle pour les deux graphes (hauteur ∝ montant, des deux côtés)', ratios.length >= 2 && ratios.every((r) => Math.abs(r - ratios[0]) / ratios[0] < 0.03), JSON.stringify(ratios.map((r) => r.toFixed(5))));
      for (const [p, n] of [['jour', tel ? 7 : 14], ['semaine', tel ? 8 : 12]]) {
        await touche(pg.locator(`[data-st2-pas="${p}"]`).first());
        await pg.waitForSelector(`[data-st2-bloc="montants"][data-st2-pas-choisi="${p}"]`, { timeout: 5000 }).catch(() => {});
        await pg.waitForTimeout(400);
        G = await lireG();
        J.dit(vue, `S3 ${p} : ${n} cases au plus, les mêmes des deux côtés, la période en cours en dernier`, !!G && G.pas === p && G.A && G.A.length > 1 && G.A.length <= n && cles(G.V) === cles(G.A) && G.A[G.A.length - 1].courant, JSON.stringify(G && { pas: G.pas, nV: (G.V || []).length, nA: (G.A || []).length }));
        if (SHOTS && p === 'semaine' && !tel) await pg.locator('[data-st2-bloc="montants"]').screenshot({ path: path.join(SHOTS, `montants-semaine-${vue}.png`) }).catch(() => {});
      }
      await touche(pg.locator('[data-st2-pas="mois"]').first()); await pg.waitForTimeout(400);

      // S4 — lisibilité des bâtons (tous les graphes en bâtons de l'Aperçu : montants et bénéfice)
      const L4 = await pg.evaluate(() => [...document.querySelectorAll('.n-bt')].filter((g) => g.getBoundingClientRect().width > 0).map((g) => {
        const rect = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
        const vals = [...g.querySelectorAll('[data-sg-val]')].filter((e) => e.textContent.trim()).map((e) => ({ t: e.textContent.replace(/[\u00a0\u202f]/g, ' ').trim(), r: rect(e) }));
        const noms = [...g.querySelectorAll('.n-bt-nom')].map((e) => ({ t: e.textContent, r: rect(e) }));
        const chev = (L) => L.some((a, i) => L.some((b, j) => j > i && a.r.width && b.r.width && a.r.left < b.r.right - 0.5 && b.r.left < a.r.right - 0.5 && a.r.top < b.r.bottom && b.r.top < a.r.bottom));
        const cols = [...g.querySelectorAll('[data-sg-mois]')];
        const sansBarre = cols.filter((c) => c.getAttribute('data-sg-v') === '').every((c) => !c.querySelector('[data-sg-barre]'));
        const cour = cols.find((c) => c.hasAttribute('data-courant')); const bc = cour && cour.querySelector('[data-sg-barre]');
        const cs = bc ? getComputedStyle(bc) : null;
        const contour = !bc || (/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) && cs.boxShadow !== 'none');
        const coupes = noms.filter((x) => x.t && x.r.width > 0 && x.r.width > (cols[0] ? cols[0].getBoundingClientRect().width : 0) + 0.5).length;
        return { nVals: vals.length, vals: vals.map((x) => x.t), centimes: vals.some((x) => /,\d\d\s?€/.test(x.t)), chevVals: chev(vals), chevNoms: chev(noms), coupes, sansBarre, contour, n: cols.length };
      }));
      J.dit(vue, 'S4 deux montants écrits au plus par graphe, à la forme courte (jamais de centimes, jamais « 0 € »)', L4.length >= (tel ? 1 : 2) && L4.every((g) => g.nVals >= 1 && g.nVals <= 2 && !g.centimes && !g.vals.some((v) => /^0\s?€$/.test(v))), JSON.stringify(L4.map((g) => g.vals)));
      J.dit(vue, 'S4 aucun montant ni nom de case ne se chevauche ; un nom tient dans sa colonne', L4.every((g) => !g.chevVals && !g.chevNoms && !g.coupes), JSON.stringify(L4.map((g) => [g.chevVals, g.chevNoms, g.coupes])));
      J.dit(vue, 'S4 une case pas sue n’a pas de barre ; la période en cours en contour', L4.every((g) => g.sansBarre && g.contour), JSON.stringify(L4.map((g) => [g.sansBarre, g.contour])));
      // La bulle : survol / toucher d'une case ⇒ sa phrase complète ; une case pas sue ⇒ « — ».
      const cible = pg.locator('[data-st2-serie="achats"] .n-bt-cible').first();
      if (await cible.count()) { if (tel) await touche(cible); else { await cible.scrollIntoViewIfNeeded().catch(() => {}); await cible.hover(); } await pg.waitForTimeout(300); }
      const bulle = await pg.evaluate(() => { const b = document.querySelector('[data-st2-serie="achats"] .n-bt-bulle'); return b ? b.textContent : ''; });
      J.dit(vue, 'S4 la valeur d’une case se lit dans sa bulle (au survol ou au toucher)', /€|—/.test(bulle), bulle);

      // S5 — bénéfice
      const S5 = await pg.evaluate(() => { const b = document.querySelector('[data-sa-bloc="benefice"]'); if (!b) return null;
        const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.n-bt-sr'); };
        const fractions = [...b.querySelectorAll('*')].filter((e) => e.children.length === 0 && vis(e) && /^\s*\d+\s*\/\s*\d+\s*$/.test(e.textContent)).length;
        const p = b.querySelector('[data-st2-benef-couv]');
        return { fractions, couv: p ? p.getAttribute('data-st2-benef-couv') : null, phrase: p ? p.textContent : '', parCase: [...b.querySelectorAll('[data-sa-benef-couv]')].map((e) => e.getAttribute('data-sa-benef-couv')) }; });
      const somme = S5 ? S5.parCase.filter(Boolean).reduce((t, x) => { const [k, n] = x.split('/').map(Number); return [t[0] + k, t[1] + n]; }, [0, 0]).join('/') : '';
      J.dit(vue, 'S5 bénéfice : la couverture en UNE phrase (= la somme des cases ; aucun bâton ⇒ « 0 sur n »), aucune rangée de fractions visible', !!S5 && S5.fractions === 0 && /\d/.test(S5.phrase) && (S5.parCase.length ? S5.couv === somme : /^0\/\d+$/.test(S5.couv || '')), JSON.stringify(S5));

      // S6 — marques
      if (tel) { await touche(pg.locator('[data-st2-choix-cote="achats"]').first()); await pg.waitForTimeout(400); }
      const S6 = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-st2-marques]')].map((e) => [e.getAttribute('data-st2-marques'), { parts: e.getAttribute('data-st2-marques-parts'), donut: !!e.querySelector('[data-donut]') }])));
      const attM = {}; for (const l of A30.L) { const k = l[7] ? l[5].toLowerCase() : '∅'; attM[k] = (attM[k] || 0) + 1; }
      const lu = S6.achats && S6.achats.parts ? Object.fromEntries(JSON.parse(S6.achats.parts).map((x) => [x[0], x[1]])) : null;
      J.dit(vue, 'S6 marques achetées (nombre) = la marque du CHAMP seulement, la marque du titre ⇒ non renseignée', !!lu && S6.achats.donut && JSON.stringify(Object.keys(attM).sort().map((k) => [k, attM[k]])) === JSON.stringify(Object.keys(lu).sort().map((k) => [k, lu[k]])), JSON.stringify({ lu, attM }));
      if (!tel) J.dit(vue, 'S6 deux anneaux côte à côte : marques vendues | marques achetées', !!S6.ventes && !!S6.achats && S6.achats.donut && (S6.ventes.donut || S6.ventes.parts === ''), JSON.stringify(S6));

      const leg = await pg.evaluate(() => [...document.querySelectorAll('[data-st2-marques] .n-donut-ligne')].filter((e) => e.getBoundingClientRect().width).map((e) => { const c = getComputedStyle(e); return c.display + '|' + c.backgroundColor; }));
      J.dit(vue, 'S6 la légende des anneaux est dessinée (nom, valeur, %), jamais un bouton gris du navigateur', leg.length > 0 && leg.every((x) => /^grid\|(rgba\(0, 0, 0, 0\)|transparent)$/.test(x)), JSON.stringify(leg));
      // S7 — provenance
      const S7 = await pg.evaluate(() => { const b = document.querySelector('[data-st2-bloc="provenance"]'); if (!b) return null; const s = b.querySelector('[data-st2-sites-achats]');
        const v = b.querySelector('[data-st2-raison="ville"]'); return { sites: s ? s.getAttribute('data-st2-sites-achats') : null, ville: v ? v.textContent : null }; });
      const attS = {}; for (const l of A30.L) attS[l[1]] = (attS[l[1]] || 0) + 1;
      const luS = S7 && S7.sites ? Object.fromEntries(S7.sites.split(',').map((x) => x.split(':')).map(([k, n]) => [k, Number(n)])) : null;
      J.dit(vue, 'S7 achats par site = ce calcul ; la ville du vendeur « — » et sa raison, jamais devinée', !!luS && JSON.stringify(Object.keys(attS).sort().map((k) => [k, attS[k]])) === JSON.stringify(Object.keys(luS).sort().map((k) => [k, luS[k]])) && /^—/.test(S7.ville || ''), JSON.stringify({ S7, attS }));
      if (tel) { await touche(pg.locator('[data-st2-choix-cote="ventes"]').first()); await pg.waitForTimeout(300); }

      // S10 — LA MÊME PÉRIODE, LES MÊMES VENTES (21 déc., la revue : « 133 ventes » en haut, « 84 » dans l'anneau, « 210 » au
      // bénéfice). Sur la fenêtre choisie : le nombre d'« En bref » = le centre de l'anneau (au nombre) = la somme des sites ; pour
      // les ventes ET pour les achats. Un bloc sur une AUTRE période la nomme dans son en-tête (bénéfice : « 3 derniers mois »).
      if (tel) { await touche(pg.locator('[data-st2-choix-cote="ventes"]').first()); await pg.waitForTimeout(300); }
      const lireS10 = () => pg.evaluate(() => { const at = (q, a) => { const e = document.querySelector(q); return e ? e.getAttribute(a) : null; };
        const somme = (q, a) => { const L = [...document.querySelectorAll(q)]; return L.length ? L.reduce((t, e) => t + Number(e.getAttribute(a) || 'NaN'), 0) : null; };
        const ach = at('[data-st2-sites-achats]', 'data-st2-sites-achats');
        const B = document.querySelector('[data-sa-bloc="benefice"]');
        return { vTuile: at('[data-st2-bref="ventes"] [data-sa-tuile="ventes"]', 'data-sa-tuile-v'), vAnneau: at('[data-st2-marques="ventes"]', 'data-st2-marques-total'), vSites: somme('[data-st2-bloc="provenance"] [data-sa-site]', 'data-sa-n'),
          aTuile: at('[data-st2-bref="achats"] [data-sa-tuile="achats"]', 'data-sa-tuile-v'), aAnneau: at('[data-st2-marques="achats"]', 'data-st2-marques-total'), aSites: ach ? ach.split(',').reduce((t, x) => t + Number(x.split(':')[1]), 0) : null,
          bPeriode: B ? B.getAttribute('data-st2-periode') : null, bSous: B ? (B.querySelector('.n-carte-sous') || { textContent: '' }).textContent : null,
          bMois: B && document.querySelector('[data-st2-serie="ventes"]') ? document.querySelectorAll('[data-st2-serie="ventes"] [data-sg-mois]').length : null }; });
      let S10 = await lireS10();
      if (tel) { await touche(pg.locator('[data-st2-choix-cote="achats"]').first()); await pg.waitForTimeout(300); const b = await lireS10(); S10 = { ...S10, aTuile: b.aTuile, aAnneau: b.aAnneau, aSites: b.aSites }; await touche(pg.locator('[data-st2-choix-cote="ventes"]').first()); await pg.waitForTimeout(300); }
      J.dit(vue, 'S10 ventes : « En bref » = centre de l’anneau des marques = somme des sites, sur la même fenêtre', !!S10.vTuile && S10.vTuile === S10.vAnneau && Number(S10.vTuile) === S10.vSites, JSON.stringify(S10));
      J.dit(vue, `S10 achats : « En bref » = centre de l’anneau = somme des sites (${A30.n})`, S10.aTuile === String(A30.n) && S10.aAnneau === String(A30.n) && S10.aSites === A30.n, JSON.stringify(S10));
      J.dit(vue, 'S10 le bénéfice, sur une autre période, la nomme dans son en-tête (ses mois = ceux du graphe des montants)', !!S10.bPeriode && /^mois:\d+$/.test(S10.bPeriode) && (S10.bMois == null || S10.bPeriode === 'mois:' + S10.bMois) && /\d/.test(S10.bSous || ''), JSON.stringify(S10));

      // S8 — aucun montant redit (En bref + étiquettes des graphes + centres des anneaux), rien ne déborde, aucune erreur
      const S8 = await pg.evaluate(() => { const t = []; const net = (x) => x.replace(/[\u00a0\u202f]/g, ' ').trim();
        for (const e of document.querySelectorAll('.n-st2-tuile-v, [data-sg-val], .n-donut-centre b, .n-ps-mois-v, [data-st2-bloc="provenance"] [data-sa-site] .n-st2-part-d b')) { const r = e.getBoundingClientRect(); if (r.width && net(e.textContent) && /€/.test(e.textContent)) t.push(net(e.textContent)); }
        { const h = document.querySelector('[data-ps-vendu]'); const v = h && h.getAttribute('data-ps-vendu'); if (v) { const e = [...h.querySelectorAll('*')].reverse().find((x) => !x.children.length && /€/.test(x.textContent) && x.getBoundingClientRect().width); if (e) t.push(net(e.textContent)); else { const m = net(h.textContent).match(/[\d\s]+(,\d+)?\s?€/); if (m) t.push(net(m[0])); } } }
        const vus = {}; t.forEach((x) => { vus[x] = (vus[x] || 0) + 1; });
        return { redits: Object.keys(vus).filter((k) => vus[k] > 1), deborde: document.documentElement.scrollWidth > innerWidth + 1,
          horsCarte: [...document.querySelectorAll('[data-st2-bloc], [data-sa-bloc="bref"], [data-sa-bloc="benefice"]')].flatMap((c) => { const R = c.getBoundingClientRect(); return [...c.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && !e.closest('.n-bt-sr') && (r.right > R.right + 1 || r.left < R.left - 1); }).map((e) => e.className || e.tagName); }).slice(0, 5) }; });
      J.dit(vue, 'S8 aucun montant écrit deux fois (le Vendu du haut, En bref, graphes, anneaux, provenance par site)', !S8.redits.length, JSON.stringify(S8.redits));
      J.dit(vue, 'S8 rien ne déborde de sa carte ni de la page', !S8.deborde && !S8.horsCarte.length, JSON.stringify(S8));
      const errs = JJ.erreurs.filter((e) => /pageerror|unhandledrejection/.test(e));
      J.dit(vue, 'S8 aucune erreur de page', !errs.length, errs.join(' | '));

      // S9 — rubriques : tuile + diode
      const S9 = await pg.evaluate(() => { const ch = document.querySelector('.n-ps-barre [data-ps-seg-choix][aria-checked="true"]');
        if (!ch) return null; const cs = getComputedStyle(ch); const r = ch.getBoundingClientRect(); const d = ch.querySelector('.n-st2-diode');
        return { rayon: parseFloat(cs.borderTopLeftRadius), rayonV: parseFloat(String(cs.borderTopLeftRadius).split(' ').pop()), h: r.height, diode: !!d && getComputedStyle(d).opacity === '1' && d.getBoundingClientRect().width > 0, fond: cs.backgroundColor }; });
      const S9b = await pg.evaluate(() => [...document.querySelectorAll('.n-st2-choix-c[aria-checked="true"], :is([data-arg-nav-large], [data-arg-pilules]) :is(.n-v3-pilule, .n-contour, .n-segmente-choix):is(.is-actif, [aria-pressed="true"], [aria-checked="true"])')].filter((e) => e.getBoundingClientRect().width).map((e) => { const c = getComputedStyle(e); return { t: e.textContent.trim().slice(0, 14), r: parseFloat(c.borderTopLeftRadius), fond: c.backgroundColor, h: e.getBoundingClientRect().height }; }));
      J.dit(vue, 'S9 chaque choix pris (côté, pas, mesure, barre d’Argent) : tuile rayon ≤ 12, jamais une plaque blanche', S9b.length >= 3 && S9b.every((x) => x.r <= 12 && !/^rgba?\(255, 255, 255(, 1)?\)$/.test(x.fond)), JSON.stringify(S9b));
      J.dit(vue, 'S9 Aperçu · Pilotage · … : la rubrique choisie est une tuile (rayon ≤ 12) marquée d’une diode, pas une pilule', !!S9 && S9.rayon <= 12 && S9.rayonV <= 12 && S9.rayon < S9.h / 2 - 2 && S9.diode, JSON.stringify(S9));

      // S11 — (21 déc.) rien n'est coupé dans la barre des rubriques : chaque tuile entière, dans son rail et dans l'écran, aucune
      // sous « 30 j » ; le rail ne défile pas en cachant une rubrique.
      await pg.evaluate(() => { const b = document.querySelector('[data-ps-barre]'); if (b) b.scrollIntoView({ block: 'center' }); });
      await pg.waitForTimeout(300);
      const S11 = await pg.evaluate(() => {
        const rail = document.querySelector('.n-ps-rubriques'); const fen = document.querySelector('.n-ps-barre .n-ps-fenetre');
        if (!rail) return null; const R = rail.getBoundingClientRect(); const F = fen ? fen.getBoundingClientRect() : null;
        const coupe = [...rail.querySelectorAll('.n-st2-choix-c')].map((e) => ({ t: e.textContent.trim(), r: e.getBoundingClientRect() }))
          .filter(({ r }) => r.left < R.left - 0.5 || r.right > R.right + 0.5 || r.left < -0.5 || r.right > innerWidth + 0.5 || (F && r.right > F.left + 0.5 && r.left < F.right - 0.5 && r.bottom > F.top + 0.5 && r.top < F.bottom - 0.5))
          .map((x) => x.t);
        return { n: rail.querySelectorAll('.n-st2-choix-c').length, coupe, defile: rail.scrollWidth > rail.clientWidth + 1 };
      });
      J.dit(vue, 'S11 Aperçu · Pilotage · Finances · Gains · Livreurs : chaque rubrique entière, aucune sous « 30 j », rien à faire défiler', !!S11 && S11.n >= 5 && !S11.coupe.length && !S11.defile, JSON.stringify(S11));

      // S11b / S17 — (21 déc., revue du coordinateur) Au téléphone : les cinq rubriques en grille de trois colonnes égales, alignée à
      // gauche (Gains sous Aperçu, Livreurs sous Pilotage, même largeur partout) ; « ces 30 derniers jours » une fois (le héros), pas
      // sous « En bref » ; aucun en-tête « Ventes »/« Achats » visible dans une carte quand un seul côté est montré.
      if (tel) {
        const G = await pg.evaluate(() => {
          const b = [...document.querySelectorAll('.n-ps-rubriques .n-st2-choix-c')].map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim(), l: Math.round(r.left), top: Math.round(r.top), w: Math.round(r.width) }; });
          const bref = document.querySelector('[data-sa-bloc="bref"]'); const sous = bref ? (bref.querySelector('.n-carte-sous') || { textContent: '' }).textContent.trim() : null;
          const qui = [...document.querySelectorAll('.vrm-main .n-st2-qui')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.textContent.trim());
          return { b, sous, qui };
        });
        const B5 = G.b; const ok = B5.length === 5 && B5[0].top === B5[1].top && B5[1].top === B5[2].top && B5[3].top > B5[0].top && B5[3].top === B5[4].top
          && Math.abs(B5[3].l - B5[0].l) <= 1 && Math.abs(B5[4].l - B5[1].l) <= 1 && B5.every((x) => Math.abs(x.w - B5[0].w) <= 1);
        J.dit(vue, 'S11b rubriques : grille de trois colonnes égales, Gains sous Aperçu, Livreurs sous Pilotage, même largeur', ok, JSON.stringify(G.b));
        J.dit(vue, 'S17 « En bref » sans « ces 30 derniers jours » (le héros le dit), aucun en-tête de côté redit dans une carte', G.sous === '' && !G.qui.length, JSON.stringify({ sous: G.sous, qui: G.qui }));
      }
      // S17b — (24 déc., Julien le 21 déc. : « la phrase répétée ») À l'ordinateur aussi : le héros nomme la période, « En bref » ne la
      // redit pas juste dessous. Les deux côtés y gardent leur nom (« Ventes » | « Achats »), une fois chacun par carte.
      if (!tel) {
        const G = await pg.evaluate(() => {
          const bref = document.querySelector('[data-sa-bloc="bref"]'); const sous = bref ? (bref.querySelector('.n-carte-sous') || { textContent: '' }).textContent.trim() : null;
          const heros = (document.querySelector('[data-ps-mois-periode]') || { textContent: '' }).textContent.trim();
          const qui = bref ? [...bref.querySelectorAll('.n-st2-qui')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.getAttribute('data-st2-qui')) : [];
          return { sous, heros, qui };
        });
        J.dit(vue, 'S17b « En bref » sans la période redite (le héros la dit), un nom par côté', G.sous === '' && /\d/.test(G.heros) && G.qui.join(',') === 'ventes,achats', JSON.stringify(G));
      }

      // S16 — (21 déc., le coordinateur : « trois rangées de choix empilées, allège ») UN style de choix dans Statistiques : aucun rail
      // sous une rangée de choix (fond transparent), chaque choix pris a le MÊME fond ; au téléphone, « 30 j » est sur la ligne
      // Ventes | Achats (même hauteur à 4 px près), plus dans la barre des rubriques.
      const S16 = await pg.evaluate(() => {
        const vis = (e) => !!e && e.getBoundingClientRect().width > 0;
        const rails = [...document.querySelectorAll('.vrm-main .n-st2-choix')].filter(vis);
        const pleins = rails.filter((e) => { const c = getComputedStyle(e).backgroundColor; return c && c !== 'transparent' && !/rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(c); }).map((e) => e.getAttribute('aria-label') || e.className);
        const pris = [...new Set([...document.querySelectorAll('.vrm-main .n-st2-choix-c[aria-checked="true"]')].filter(vis).map((e) => getComputedStyle(e).backgroundColor))];
        const L = document.querySelector('[data-st2-ligne-cote]'); const F = L && L.querySelector('.n-ps-fenetre'); const C = L && L.querySelector('[data-st2-choix-cote]');
        const dansBarre = !!document.querySelector('.n-ps-barre .n-ps-fenetre');
        const ligne = F && C ? Math.abs((F.getBoundingClientRect().top + F.getBoundingClientRect().bottom) / 2 - (C.getBoundingClientRect().top + C.getBoundingClientRect().bottom) / 2) : null;
        return { rails: rails.length, pleins, pris, ligne, dansBarre, lc: !!L };
      });
      J.dit(vue, 'S16 un seul style de choix : aucun rail sous une rangée, chaque choix pris au même fond', S16.rails >= 3 && !S16.pleins.length && S16.pris.length === 1, JSON.stringify(S16));
      if (tel) J.dit(vue, 'S16 téléphone : « 30 j » sur la ligne Ventes | Achats, plus dans la barre des rubriques', S16.ligne != null && S16.ligne <= 4 && !S16.dansBarre, JSON.stringify(S16));
      else J.dit(vue, 'S16 ordinateur : « 30 j » reste dans la barre des rubriques', S16.dansBarre && !S16.lc, JSON.stringify(S16));

      // S12 — (21 déc.) le geste d'une carte (« Compléter les prix d'achat ») est une tuile, jamais une capsule
      const S12 = await pg.evaluate(() => [...document.querySelectorAll('[data-sa-geste]')].filter((e) => e.getBoundingClientRect().width).map((e) => { const c = getComputedStyle(e); return { g: e.getAttribute('data-sa-geste'), r: parseFloat(c.borderTopLeftRadius), h: Math.round(e.getBoundingClientRect().height) }; }));
      J.dit(vue, 'S12 le geste « Compléter les prix d’achat » : tuile rayon ≤ 12, 44 px au doigt', (tel || S12.some((x) => x.g === 'prix-achat')) && S12.every((x) => x.r <= 12 && x.h >= 44), JSON.stringify(S12));

      // S13 — (21 déc.) la marque d'une vente vient de SON annonce, par identité (transaction → item_id → annonce, `brand_title`),
      // même avec un relevé VIDE. La base de ce banc pose sur l'annonce de chaque vente Nike (item_id pair) ou Asics (impair) ; les
      // TITRES disent d'autres marques (Adidas, New Balance…) : une règle qui lirait le titre en ferait apparaître.
      await pg.evaluate(() => { localStorage.setItem('vrm_stats_ventes', JSON.stringify({ v: 1, l: [], at: Date.now() })); window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: 'vrm_stats_ventes' } })); });
      if (tel) await touche(pg.locator('[data-st2-choix-cote="ventes"]').first());
      await pg.waitForTimeout(1200);
      const S13 = await pg.evaluate(() => { const m = document.querySelector('[data-st2-marques="ventes"]'); const t = document.querySelector('[data-sa-tuile="ventes"]');
        let parts = []; try { parts = JSON.parse((m && m.getAttribute('data-st2-marques-parts')) || '[]'); } catch (_) {}
        return { parts, total: m ? m.getAttribute('data-st2-marques-total') : null, tuile: t ? t.getAttribute('data-sa-tuile-v') : null }; });
      const cles13 = S13.parts.map((x) => x[0]); const som13 = S13.parts.reduce((t, x) => t + Number(x[1] || 0), 0);
      J.dit(vue, 'S13 relevé vide : chaque vente prend la marque de SON annonce (Nike, Asics), aucune « non renseignée », aucune marque du titre ; la somme = la tuile',
        cles13.includes('nike') && cles13.includes('asics') && cles13.every((k) => k === 'nike' || k === 'asics') && String(som13) === S13.tuile && S13.total === S13.tuile, JSON.stringify(S13));

      // S14 — (21 déc., le coordinateur : « 1 623,00 € déborde de la rangée Vendu au téléphone ») Argent · Mois au téléphone : chaque
      // rangée de chiffres (`.n-v4-r`) tient son libellé ET son montant (4 chiffres et plus) dans la rangée, à 390, 375 et 360 px —
      // par un retour à la ligne, jamais par des points de suspension ni un texte rogné.
      if (tel) {
        await B.aller(pg, 'compta', 3500);
        await pg.waitForSelector('[data-arg-v4-vue] .n-v4-r', { timeout: 20000 }).catch(() => {});
        const S14 = [];
        for (const W of [390, 375, 360]) {
          await pg.setViewportSize({ width: W, height: 844 }); await pg.waitForTimeout(500);
          S14.push(await pg.evaluate((W) => {
            const rangs = [...document.querySelectorAll('.vrm-main [data-arg-v4-vue] .n-v4-r')].filter((r) => r.getBoundingClientRect().width > 0);
            const mal = [];
            for (const r of rangs) {
              const R = r.getBoundingClientRect();
              for (const e of r.querySelectorAll('*')) {
                const q = e.getBoundingClientRect(); if (!q.width) continue;
                const cs = getComputedStyle(e);
                const hors = q.right > R.right + 0.5 || q.left < R.left - 0.5 || q.right > W + 0.5;
                const rogne = cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1;
                if (hors || rogne) { mal.push(`${(r.innerText || '').replace(/\s+/g, ' ').slice(0, 50)} › ${(e.innerText || '').trim().slice(0, 24)}${rogne ? ' (rogné)' : ''}`); break; }
              }
            }
            // … et toute ligne de montant de la vue (l'en-tête du graphique « 4 186,00 € 63 ventes +33 % vs nov. », les précisions
            // sous un libellé) : ni elle ni ses voisines directes ne s'abrègent, rien ne sort de l'écran.
            const euro = (x) => !!x && /€/.test(x.textContent || '');
            for (const e of document.querySelectorAll('.vrm-main [data-arg-v4-vue] *')) {
              const q = e.getBoundingClientRect(); if (!q.width || !q.height) continue;
              if (!(euro(e) || euro(e.parentElement))) continue;
              const cs = getComputedStyle(e);
              const rogne = cs.textOverflow === 'ellipsis' && cs.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1;
              const hors = q.right > W + 0.5 || q.left < -0.5;
              if (rogne || hors) mal.push(`${(e.parentElement?.innerText || '').replace(/\s+/g, ' ').slice(0, 50)} › ${(e.innerText || '').trim().slice(0, 24)}${rogne ? ' (rogné)' : ' (hors écran)'}`);
            }
            const quatre = rangs.filter((r) => /\d[\s\u202f\u00a0]?\d{3},\d{2}/.test(r.innerText || '')).length;
            return { W, n: rangs.length, quatre, mal };
          }, W));
        }
        await pg.setViewportSize({ width: 390, height: 844 });
        J.dit(vue, 'S14 Argent · Mois au téléphone (390, 375, 360) : chaque rangée et chaque ligne de montant (en-tête du graphique compris) tient entière, 4 chiffres et plus, sans « … » ni débord',
          S14.every((x) => x.n >= 2 && x.quatre >= 1 && !x.mal.length), JSON.stringify(S14));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `mois-${vue}.png`) }).catch(() => {});
      }
      // S15 — (21 déc., le coordinateur : « trois capsules arrondies restent ») Argent · Mois : le choix du mois et la porte des prix
      // manquants sont des tuiles (rayon ≤ 12), aux deux largeurs ; ils doivent être là.
      await B.aller(pg, 'compta', 3500);
      await pg.waitForSelector('[data-arg-choix-mois] .n-v3-pilule', { timeout: 20000 }).catch(() => {});
      const S15 = await pg.evaluate(() => {
        const r = (e) => e && e.getBoundingClientRect().width ? parseFloat(getComputedStyle(e).borderTopLeftRadius) : null;
        return { mois: r(document.querySelector('[data-arg-choix-mois] .n-v3-pilule')), manque: r(document.querySelector('.vrm-main .n-v4a-manque-pil')) };
      });
      J.dit(vue, 'S15 Argent · Mois : « Décembre 2026 » et « N prix manquants » sont des tuiles (rayon ≤ 12), jamais des capsules', S15.mois != null && S15.mois <= 12 && S15.manque != null && S15.manque <= 12, JSON.stringify(S15));
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `argent-mois-${vue}.png`) }).catch(() => {});
    } catch (e) { J.dit(vue, 'le banc a tourné jusqu’au bout', false, e.message); }
    await ctx.close();
  }
  await nav.close(); srv.close();
  process.exit(J.fin(SHOTS || null) ? 1 : 0);
})();

async function capture(pg, vue, fichier) {
  if (vue.startsWith('tel')) {   // au téléphone : deux écrans, à partir du haut de la page puis des marques
    const shots = [['.vrm-main', ''], ['[data-st2-bloc="marques"]', '-2']];
    for (const [sel, suf] of shots) { await pg.evaluate((q) => { const e = document.querySelector(q); if (e) e.scrollIntoView({ block: 'start' }); }, sel); await pg.waitForTimeout(500); await pg.screenshot({ path: fichier.replace(/\.png$/, suf + '.png') }).catch(() => {}); }
    return;
  }
  const V = B.VUES[vue];
  const h = await pg.evaluate(() => { let m = document.documentElement.scrollHeight; for (const e of document.querySelectorAll('*')) { if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) m = Math.max(m, e.scrollHeight + 200); } return m; });
  await pg.setViewportSize({ width: V.W, height: Math.min(5000, Math.max(V.H, h)) }); await pg.waitForTimeout(600);
  await pg.screenshot({ path: fichier }).catch(() => {});
  await pg.setViewportSize({ width: V.W, height: V.H }); await pg.waitForTimeout(300);
}
