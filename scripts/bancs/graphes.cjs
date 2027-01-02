// ═══════════════════════════════════════════════════════════════════════════
// BANC : LES GRAPHIQUES (26 déc. 2026) — Statistiques et Argent (Mois · Année · Depuis le début), à 390 et 1440, un gros compte et un neuf.
//   npm run build && node scripts/bancs/graphes.cjs   (BANC_DIST ; BANC_PORT ; SHOTS=dossier ; MODES=gros-390,… ; BANC_DEV=1 : le serveur de
//   développement tourne déjà sur BANC_PORT, aucun build)
// Base INVENTÉE (`_base-volume.cjs` + deux ans et demi de ventes fabriquées). On joue CHAQUE ligne de la liste et on juge la règle :
//   G1 toucher une ligne met SON graphique en grand, et sa valeur est celle de la ligne ; G2 la courbe, les colonnes et les parts font le total
//   de la période ; G3 toucher le dessin donne une valeur, sans que la carte change de hauteur ; G4 aucune valeur coupée, aucun libellé d'axe
//   sur un autre, aucun texte sous 12 px, rien ne déborde ; G5 aucune phrase visible (plus de 8 mots) ; G6 un compte neuf : la même liste, « — »
//   partout, aucun « 0 € » inventé ; G7 le nombre est en premier : la scène et 5 lignes au moins tiennent sur le premier écran.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { fabriquer } = require('./_base-volume.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d == null ? '' : ' — ' + JSON.stringify(d).slice(0, 400))); };
function base(neuf) {
  const b = fabriquer({ comptes: 3 }), at = '2026-11-01T10:00:00.000Z', m = b.main[0].data;
  Object.assign(m, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_bilan_annee_vu: { at }, vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at } });
  // Un compte relié, son dressing et ses ventes LUS, vides (sans aucun compte, Statistiques montre l'accueil « relier » : `etatStatsNouveau`).
  if (neuf) { b.accounts = b.accounts.slice(0, 1); const u = String(b.accounts[0].vinted_user_id || b.accounts[0].id); b.rows = b.rows.filter((r) => r.id.startsWith(`harvest_${u}_`) && /_orders_/.test(r.id)); for (const r of b.rows) { r.data.nItems = 0; r.data.payload.my_orders = []; } b.main[0].data = { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_bilan_annee_vu: { at } }; return b; }
  let g = 11; const al = () => { g = (g * 1103515245 + 12345) & 0x7fffffff; return g / 0x7fffffff; };
  const V = b.rows.filter((r) => /^harvest_\d+_orders_sold$/.test(r.id)), debut = new Date(2024, 4, 6).getTime(), J = 864e5; let tx = 31000000000; const imp = [];
  for (let t = debut; t < Date.now() - 80 * J; t += J) for (let k = Math.floor(al() * 2.6); k > 0; k--) { const d = new Date(t), h = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 8 + Math.floor(al() * 15), 7), prix = Math.round(12 + al() * al() * 170);
    if (al() < 0.2) imp.push({ id: 'i' + imp.length, plateforme: 'eBay', ref: '', date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, prix: String(prix), titre: 'x' });
    else V[Math.floor(al() * V.length)].data.payload.my_orders.push({ transaction_id: tx++, title: 'article', price: { amount: String(prix), currency_code: 'EUR' }, status: 'Commande finalisée', date: h.toISOString(), item_id: tx + 5, transaction_user_status: 'completed', photo: { url: '' } }); }
  for (const r of V) r.data.nItems = r.data.payload.my_orders.length;
  m.vrm_ventes_importees = imp; return b;
}
const lire = (pg) => pg.evaluate(() => {
  const S = document.querySelector('[data-gx-poste] .gx-scene'), C = S && S.querySelector('[data-gx]'); if (!C) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, mur = document.querySelector('[data-gx-mur]');
  const T = [...C.querySelectorAll('svg text')].map((e) => ({ t: e.textContent, r: e.getBoundingClientRect() })).filter((x) => x.r.width > 0), sur = [];
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i].r, b = T[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 3 && b.top < a.bottom - 3) sur.push(T[i].t + '|' + T[j].t); }
  const b = C.querySelector('.gx-val b'), feuilles = [...mur.querySelectorAll('*')].filter((e) => vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const at = (n) => { const e = C.querySelector(`[${n}]`); return e ? e.getAttribute(n) : null; };
  return { id: C.getAttribute('data-gx'), etat: C.getAttribute('data-gx-etat'), val: b ? b.textContent.trim() : '', coupe: !!b && !b.classList.contains('is-long') && b.scrollWidth > b.clientWidth + 1, h: Math.round(C.getBoundingClientRect().height), sur,
    petits: feuilles.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.textContent.slice(0, 30)), phrases: feuilles.map((e) => e.textContent.trim()).filter((t) => t.split(/\s+/).filter((m) => /[A-Za-zÀ-ÿ]{2}/.test(m)).length > 8),
    total: Number(mur.getAttribute('data-gx-total')), courbe: at('data-gx-courbe'), colonnes: at('data-gx-colonnes'), serie: at('data-gx-points-serie'), trous: C.querySelectorAll('svg circle.gx-point').length, svg: !!C.querySelector('.gx-zone svg'), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
});
(async () => {
  if (process.env.BANC_DEV !== '1') await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [qui, W] of (process.env.BANC_LARGEURS ? process.env.BANC_LARGEURS.split(',').flatMap((w) => [['gros', Number(w)], ['neuf', Number(w)]]) : [['gros', 390], ['gros', 1440], ['neuf', 390], ['neuf', 1440]])) {
      const mode = `${qui}-${W}`; if (process.env.MODES && !process.env.MODES.split(',').includes(mode)) continue;
      console.log('── ' + mode);
      const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre: process.env.BANC_CLAIR !== '1', b: base(qui === 'neuf'), url: '/?tab=dashboard', ls: { vrm_design_v2: '1', vrm_banc_dom_ancien: '0' } });
      try {
        if (W > 600) await pg.setViewportSize({ width: W, height: 900 });
        await P.pret(pg);
        for (const [lieu, onglet] of [['stats', ''], ['mois', 'mois'], ['annee', 'annee'], ['tout', 'tout']]) {
          if (onglet === 'mois') await pg.goto(`http://localhost:${P.PORT}/?tab=argent`, { waitUntil: 'domcontentloaded' });
          else if (onglet) { await pg.waitForSelector(`[data-section="${onglet}"]`, { timeout: 40000 }).catch(() => {}); await pg.evaluate((s) => { const e = document.querySelector(`[data-section="${s}"]`); if (e) e.click(); }, onglet); }
          // (28 déc., bancs v18) Argent, depuis le 27 déc. (0ff98b9fb7 : quatre carrés, « le reste derrière Plus ») : la liste des graphiques
          // s'ouvre par SON « Plus » (`data-arg-plus`) ; le banc la déplie comme lui, puis juge la même liste.
          if (lieu === 'mois' || lieu === 'annee') { await pg.waitForSelector('[data-arg-plus]', { timeout: 30000 }).catch(() => {}); await pg.evaluate(() => { const p = document.querySelector('[data-arg-plus]'); if (p && p.getAttribute('aria-expanded') !== 'true') p.click(); }); }
          await pg.waitForFunction(() => { const c = document.querySelector('[data-gx-poste] [data-gx]'); return c && c.getAttribute('data-gx-etat') !== 'lecture'; }, null, { timeout: 60000 }).catch(() => {});
          await pg.waitForTimeout(2500);
          const L = await pg.evaluate(() => [...document.querySelectorAll('[data-gx-choix]')].map((e) => ({ id: e.getAttribute('data-gx-choix'), v: e.getAttribute('data-gx-choix-val') })));   // (29 déc., revue argent n° 8) la ligne choisie laisse son nombre à la grande carte : sa valeur se lit dans son attribut
          const nom = `${mode} ${lieu}`; dit(L.length >= 7, `${nom} : la liste (${L.length} graphiques)`, L); if (!L.length) { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${mode}-${lieu}-vide.png`) }); continue; }
          // (2 janv. 2027, Julien : « toutes les cases, même si elles n'ont pas de données ») chaque sujet a sa ligne ET son cadre, à chaque période ; un cadre vide dit pourquoi.
          if (lieu === 'stats' && qui === 'gros') for (const p of ['mois', 'annee']) { await pg.evaluate((p) => { const b = document.querySelector(`[data-gx-p="${p}"]`); if (b) b.click(); }, p); await pg.waitForTimeout(700);
            const z = await pg.evaluate(() => ({ lignes: document.querySelectorAll('[data-gx-choix]').length, cadres: document.querySelectorAll('[data-gx-cadre]').length, muets: [...document.querySelectorAll('[data-gx-cadre] [data-gx-case-vide]')].filter((e) => !e.textContent.trim()).length, plie: !!document.querySelector('[data-gx-vides]') }));
            dit(z.cadres === L.length - 1 && z.lignes === L.length && !z.plie && !z.muets, `G8 ${nom} ${p} : ${z.cadres + 1} cases pour ${L.length} sujets, rien de plié, chaque case vide dit pourquoi`, z);
            if (SHOTS) { const b = await pg.$('.gx-suite'); if (b) await b.screenshot({ path: path.join(SHOTS, `cases-${W}-${p}.png`) }).catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `haut-${W}-${p}.png`) }); } }
          const premier = await pg.evaluate(() => [...document.querySelectorAll('[data-gx-choix]')].filter((e) => e.getBoundingClientRect().bottom <= innerHeight).length);
          // (28 déc., bancs v18) Argent v4 (27 déc., 0ff98b9fb7) range la liste sous les quatre carrés et la courbe, derrière « Plus » : ouverte, elle
          // COMMENCE sur le premier écran (une rangée au moins) ; Statistiques, dont c'est tout l'écran, en montre cinq à l'ordinateur.
          if (lieu === 'stats' || W > 600) dit(premier >= (W > 600 && lieu === 'stats' ? 5 : 1), `G7 ${nom} : la liste commence sur le premier écran`, premier);
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${process.env.BANC_CLAIR === '1' ? 'clair' : 'sombre'}-${mode}-${lieu}.jpg`), type: 'jpeg', quality: 72, fullPage: !!process.env.BANC_PLEINE });
          const faux = { g1: [], g2: [], g3: [], g4: [], g5: new Set(), g6: [] };
          for (const l of L) {
            if (!(await pg.evaluate((id) => { const e = document.querySelector(`[data-gx-choix="${id}"]`); if (e) e.click(); return !!e; }, l.id))) { faux.g1.push(l.id + ' : sa rangée a disparu de la liste'); if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${mode}-${lieu}-disparu-${l.id}.jpg`), type: 'jpeg', quality: 70 }); continue; }
            await pg.waitForTimeout(W < 600 ? 650 : 250);
            l.v = await pg.evaluate((id) => { const e = document.querySelector(`[data-gx-choix="${id}"]`); return e ? e.getAttribute('data-gx-choix-val') : null; }, l.id);   // relue : le relevé des articles arrive après la liste
            if (l.v === null) { faux.g1.push(l.id + ' : sa rangée a disparu de la liste après le toucher'); continue; }   // (28 déc.) un banc ne meurt pas, il rapporte
            const r = await lire(pg); if (!r) { faux.g1.push(l.id + ' rien'); continue; }
            if (r.id !== l.id || (r.val !== l.v && r.etat === 'lu')) faux.g1.push([l.id, r.id, l.v, r.val]);
            if (r.courbe != null && Number(r.courbe) !== r.total) faux.g2.push([l.id, r.courbe, r.total]);
            if (r.colonnes != null && r.colonnes.split(',').reduce((s, x) => s + Number(x), 0) !== r.total) faux.g2.push([l.id, r.total]);
            // (28 déc.) la courbe à points : la somme de SES points (un trou = rien) = le total de la période
            if (l.id === 'colonnes' && r.serie != null && r.serie.split('|').pop().split(',').reduce((s, x) => s + (x === '' ? 0 : Number(x)), 0) !== r.total) faux.g2.push([l.id, 'points', r.total]);
            if (r.coupe || r.sur.length || r.petits.length || r.sw > r.cw) faux.g4.push([l.id, r.coupe, r.sur, r.petits, r.sw - r.cw]);
            r.phrases.forEach((t) => faux.g5.add(t)); /* (1er janv. 2027) le grand titre peut DIRE « Aucune vente » à la place de « — » ; jamais un chiffre */ if (qui === 'neuf' && (!(r.val === '—' || (l.id === 'cumul' && r.val === 'Aucune vente')) || l.v !== '—')) faux.g6.push([l.id, l.v, r.val]);
            if (SHOTS && process.env.TOUS) { const c = await pg.$('.gx-scene'); if (c) await c.screenshot({ path: path.join(SHOTS, `${mode}-${lieu}-${l.id}.png`) }); }
            if (r.svg && r.etat === 'lu' && l.id !== 'entonnoir') { const z = await pg.$('.gx-scene .gx-zone svg'), q = await z.boundingBox(); if (q) { for (const fx of [0.62, 0.6, 0.64, 0.57]) { if (await pg.evaluate(() => !!(document.querySelector('.gx-scene .gx-lu') || {}).textContent)) break;   /* un vide entre deux barres ne dit rien : le doigt suivant tombe dessus */ await z.dispatchEvent('pointerdown', { clientX: q.x + q.width * fx, clientY: q.y + q.height * 0.55, pointerType: 'touch', bubbles: true }); await pg.waitForTimeout(120); }
              const v = await pg.evaluate(() => { const e = document.querySelector('.gx-scene .gx-lu'); return { t: e ? e.textContent : '', h: Math.round(document.querySelector('.gx-scene [data-gx]').getBoundingClientRect().height) }; }); if (!v.t || v.h !== r.h) faux.g3.push([l.id, v, r.h]); } }
          }
          dit(!faux.g1.length, `G1 ${nom} : chaque ligne ouvre SON graphique, même valeur`, faux.g1); if (qui === 'gros') { dit(!faux.g2.length, `G2 ${nom} : courbe et colonnes = le total`, faux.g2); dit(!faux.g3.length, `G3 ${nom} : toucher le dessin dit une valeur, rien ne bouge`, faux.g3); }
          dit(!faux.g4.length, `G4 ${nom} : rien de coupé, superposé, sous 12 px ni débordant`, faux.g4); dit(!faux.g5.size, `G5 ${nom} : aucune phrase visible`, [...faux.g5]); if (qui === 'neuf') dit(!faux.g6.length, `G6 ${nom} : « — » partout, aucun zéro inventé`, faux.g6);
        }
        dit(!erreurs.length, `${mode} : aucune erreur d’app`, erreurs);
      } finally { await ctx.close(); }
    }
  } catch (e) { dit(false, 'le banc a fini', String(e && e.message).slice(0, 300)); }
  await nav.close(); console.log(ko ? `\n❌ graphes : ${ok} verts, ${ko} rouges` : `\n✅ graphes : ${ok} verts, 0 rouge`); process.exit(ko ? 1 : 0);
})();
