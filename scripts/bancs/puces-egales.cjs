// ════════════════════════════════════════════════════════════════════════
//  BANC « PUCES ÉGALES » (20 déc. 2026). Julien : « c'est surtout le contour quand on sélectionne qui est moche » ;
//  captures du train 4 : la puce choisie (« À retirer 7 », « En cours 5 ») était PLUS GROSSE que ses voisines (≈ 44 px contre 36).
//  Vendeur INVENTÉ (_bt-commun.cjs). Écrans Achats, Ventes, Annonces ; vues 390 tactile sombre et clair, 1512 sombre et clair.
//  Pour CHAQUE rangée de puces visible (statuts `.stc-puce`, segmentés en pilules `.n-segmente-choix`), il MESURE la boîte :
//    P1 toutes les puces d'une rangée ont la même hauteur (à 1 px près), le même rayon, la même marge ; seule la couleur change ;
//    P2 toucher une autre puce ne fait pas bouger la rangée (haut et hauteur de la rangée, haut de chaque puce, à 1 px près) ;
//    P3 la puce choisie est entière à l'écran (la première n'est jamais coupée à gauche).
//  (21 déc., train 7) + les CASES de statut (`Compteurs`, `.n-v3-compteur`) : à l'ordinateur, Achats n'a plus que cette rangée depuis que
//  « Photos · Liste » (le segmenté mesuré jusque-là) est retiré (633a717073, Julien : « liste toujours ») ; P0 reste exigé, la rangée
//  des statuts est mesurée comme les autres (P1, P2, P3).
//  SHOTS=<dossier> : captures.  BANC_DIST=<dist d'avant> : doit être ROUGE.  VUES=tel-sombre,... : sous-ensemble.
// ════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const VUES = (process.env.VUES || 'tel-sombre,tel,ordi-sombre,ordi').split(',');
const ECRANS = (process.env.ECRANS || 'achats,ventes,annonces').split(',');

const MESURER = () => {
  const vis = (e) => { if (!e || !e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none'; };
  const main = document.querySelector('#vrm-contenu') || document.querySelector('.vrm-main') || document.body;
  const rangees = [];
  const groupes = new Set();
  for (const p of main.querySelectorAll('.stc-puce, .n-segmente > .n-segmente-choix, .n-v3-capsule > .n-v3-capsule-choix, .n-v3-compteurs > .n-v3-compteur')) {
    if (!vis(p)) continue;
    const g = p.closest('.stc-defile') || p.parentElement; groupes.add(g);
  }
  let i = 0;
  for (const g of groupes) {
    const puces = [...g.querySelectorAll('.stc-puce, :scope > .n-segmente-choix, :scope > .n-v3-capsule-choix, :scope > .n-v3-compteur')].filter(vis);
    if (puces.length < 2) continue;
    const rg = g.getBoundingClientRect();
    g.setAttribute('data-banc-rangee', String(i));
    const cle = puces.map((p) => (p.innerText || '').replace(/[\d\s\u202f\u00a0]+/g, ' ').trim()).join('|');
    // (20 déc.) La puce des sites (« Tous ⌄ », `.n-fsc-fusion`) posée en tête de la rangée est une puce de la rangée : même boîte,
    // même ligne (elle était 4 px plus haute et peinte 36 au lieu de 34). Mesurée avec les autres (P1), jamais touchée (elle ouvre une feuille).
    const fusion = [g.querySelector(':scope > .n-fsc-fusion'), g.parentElement && g.parentElement.querySelector(':scope > .n-fsc-fusion')].find(vis);
    const fiche = (p) => {
      const r = p.getBoundingClientRect(), s = getComputedStyle(p);
      // La boîte PEINTE : un fond rogné au rembourrage (`background-clip: padding-box`) ne peint pas les bords transparents ;
      // un fond qui déborde sur eux (la puce choisie du 19 déc.) paraît plus grosse à hauteur de boîte égale.
      const bt = parseFloat(s.borderTopWidth) || 0, bb = parseFloat(s.borderBottomWidth) || 0, clip = s.backgroundClip.split(',')[0].trim();
      const peinte = r.height - (clip === 'border-box' ? 0 : bt + bb);
      return { cle: (p.innerText || '').replace(/[\d\s\u202f\u00a0]+/g, ' ').trim(), peinte: Math.round(peinte * 10) / 10, clip, lib: (p.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 30), choisie: p.getAttribute('aria-checked') === 'true' || p.getAttribute('aria-selected') === 'true' || p.getAttribute('aria-pressed') === 'true',
        h: Math.round(r.height * 10) / 10, top: Math.round((r.top - rg.top) * 10) / 10, gauche: Math.round(r.left), droite: Math.round(r.right),
        rayon: s.borderTopLeftRadius, marge: [s.marginTop, s.marginBottom].join(' '), bord: s.borderTopWidth, pad: [s.paddingTop, s.paddingBottom].join(' '), contour: s.outlineStyle !== 'none' ? s.outlineWidth : '0',
        y: Math.round(r.top * 10) / 10, police: s.fontSize };
    };
    // (22 déc., Achats au téléphone — capture de Julien : statuts « coupés des deux côtés ») une GRILLE de tuiles, toutes visibles :
    // la rangée passe à la ligne exprès ; ses colonnes sont lues pour juger l'alignement ligne par ligne (P1).
    const gs = getComputedStyle(g), cols = gs.display === 'grid' ? gs.gridTemplateColumns.split(' ').filter(Boolean).length : 0;
    rangees.push({ cols, i: i++, cle, haut: Math.round(rg.top), h: Math.round(rg.height), gauche: Math.round(rg.left), puces: puces.map(fiche), toutes: [...(fusion ? [{ ...fiche(fusion), avance: true }] : []), ...puces.map(fiche)] });
  }
  return { rangees, W: innerWidth };
};

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('puces-egales');
  for (const vue of VUES) for (const ecran of ECRANS) {
    const { pg, ctx } = await B.ouvrir(nav, vue, B.fabriquer({ qr: true }));
    const nom = `${ecran}-${vue}`;
    try {
      await B.demarrer(pg, ICI, ecran);
      await pg.waitForTimeout(5000);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${nom}.png`) });
      const m = await pg.evaluate(MESURER);
      // À 1512, Annonces filtre par un menu « Statut » (aucune rangée de puces) : rien à mesurer, c'est dit.
      if (ecran === 'annonces' && /^ordi/.test(vue)) console.log(`   [${nom}] ${m.rangees.length} rangée(s) de puces (le statut est un menu à cette largeur)`);
      else J.dit(nom, 'P0 au moins une rangée de puces à mesurer', m.rangees.length >= 1, String(m.rangees.length));
      for (const r of m.rangees) {
        const T = r.toutes;
        const hs = T.map((p) => p.peinte), hb = T.map((p) => p.h), ys = T.map((p) => p.y), ray = new Set(T.map((p) => p.rayon)), mar = new Set(T.map((p) => p.marge)), bd = new Set(T.map((p) => p.bord)), ct = new Set(T.map((p) => p.contour));
        const P = r.puces, grilleOk = r.cols > 1 && !T.some((p) => p.avance) && P.every((p, k) => Math.abs(p.y - P[k - (k % r.cols)].y) <= 1) && P.every((p) => p.gauche >= 0 && p.droite <= m.W);
        const egales = Math.max(...hs) - Math.min(...hs) <= 1 && Math.max(...hb) - Math.min(...hb) <= 1 && (Math.max(...ys) - Math.min(...ys) <= 1 || grilleOk) && ray.size === 1 && mar.size === 1 && bd.size === 1 && ct.size === 1;
        J.dit(nom, `P1 rangée ${r.i} : puces (celle des sites comprise) de même hauteur, ligne, rayon, marge, bord (seule la couleur change)`, egales, JSON.stringify(T.map((p) => [p.lib, p.avance ? 'sites' : p.choisie ? 'choisie' : '', p.peinte, p.h, p.y, p.clip, p.rayon, p.bord, p.contour])));
        const ch = r.puces.find((p) => p.choisie);
        if (ch) J.dit(nom, `P3 rangée ${r.i} : la puce choisie est entière à l'écran`, ch.gauche >= 0 && ch.droite <= m.W, JSON.stringify(ch));
        // P2 : toucher une autre puce (la deuxième non choisie, sinon la première) puis mesurer la rangée.
        const idx = r.puces.findIndex((p) => !p.choisie);
        if (idx < 0) continue;
        await pg.evaluate(MESURER);   // les repères `data-banc-rangee` reposés sur l'écran d'origine
        await pg.evaluate(({ i, k }) => { const g = document.querySelector(`[data-banc-rangee="${i}"]`); if (!g) return; const ps = [...g.querySelectorAll('.stc-puce, :scope > .n-segmente-choix, :scope > .n-v3-capsule-choix, :scope > .n-v3-compteur')].filter((e) => e.getClientRects().length); ps[k] && ps[k].click(); }, { i: r.i, k: idx });
        await pg.waitForTimeout(900);
        const m2 = await pg.evaluate(MESURER);
        // La même rangée après le toucher : celle qui porte la puce touchée (un statut peut apparaître ou partir, « Annulées »).
        const touchee = r.puces[idx].cle;
        const r2 = m2.rangees.find((x) => x.puces.some((p) => p.cle === touchee));
        const apres = r2 ? { h: r2.h, ps: r.puces.map((p) => r2.puces.find((q) => q.cle === p.cle)).filter(Boolean) } : null;
        if (SHOTS && r.i === 0) await pg.screenshot({ path: path.join(SHOTS, `${nom}-apres.png`) });
        const stable = !!apres && Math.abs(apres.h - r.h) <= 1 && apres.ps.length >= 2 && apres.ps.every((p) => { const a = r.puces.find((q) => q.cle === p.cle); return a && Math.abs(p.peinte - a.peinte) <= 1 && Math.abs(p.top - a.top) <= 1; });
        J.dit(nom, `P2 rangée ${r.i} : toucher une autre puce ne fait pas bouger la rangée`, stable, JSON.stringify({ avant: { h: r.h, ps: r.puces.map((p) => p.peinte) }, apres: apres && { h: apres.h, ps: apres.ps.map((p) => p.peinte) } }));
        // Remettre le statut d'avant (la rangée suivante est jugée sur l'écran d'origine : sous « En cours » seulement, « À envoyer · En route »).
        const avantCle = (r.puces.find((p) => p.choisie) || {}).cle;
        if (avantCle) { await pg.evaluate((c) => { const b = [...document.querySelectorAll('.stc-puce, .n-segmente > .n-segmente-choix, .n-v3-capsule > .n-v3-capsule-choix, .n-v3-compteurs > .n-v3-compteur')].find((e) => e.getClientRects().length && (e.innerText || '').replace(/[\d\s\u202f\u00a0]+/g, ' ').trim() === c); if (b) b.click(); }, avantCle); await pg.waitForTimeout(900); }
        const ch2 = apres && apres.ps.find((p) => p.choisie);
        if (ch2) J.dit(nom, `P3 rangée ${r.i} : après le toucher, la puce choisie est entière`, ch2.gauche >= 0 && ch2.droite <= m.W, JSON.stringify(ch2));
      }
    } catch (e) { J.dit(nom, 'le banc a tourné', false, String(e && e.message || e).slice(0, 300)); }
    await ctx.close();
  }
  await nav.close(); srv.close();
  process.exit(J.fin() ? 1 : 0);
})();
