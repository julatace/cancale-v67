process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ══════════════════════════════════════════════════════════════════════════════
//  « NOUVEAU » À L'ÉCRAN (21 déc. 2026, src/vu/) — l'app RENDUE, réglage « comme Julien » (sombre, trois comptes), données
//  inventées, vrai `dist/`, 390 tactile et 1470.
//    N1 E-mails (variante forte) / Messages / Colis à retirer : un registre amorcé HIER ⇒ les captures d'aujourd'hui portent
//       « Nouveau » (la marque + la rangée teintée `data-vrm-nouveau`) ;
//    N2 une marque restée ≥ 1 s à l'écran est notée VUE dans le registre synchronisé, puis s'efface (fondu) ; celles hors de
//       l'écran restent ;
//    N3 rechargé : ce qui a été vu ne se rallume pas ;
//    N4 sans registre (première ouverture) : l'amorce ne rallume RIEN de ce qui existe ;
//    N5 le menu (colonne de l'ordinateur) porte le nombre de nouveautés d'un écran.
//    N6 (22 déc., nouveau-fin) UN SEUL POINT : dans Messages, une conversation non lue n'a plus de point « non lu » (son nom est en
//       gras) ; le point d'une rangée est TOUJOURS celui de « Nouveau » (6 px), jamais tu ;
//    N7 Achats (« En route ») : un achat d'après l'amorce porte « Nouveau », noté vu à l'écran — la mémoire des ventes.
//  `SHOTS=<dossier>` : les captures (avant / après « vu »).
// ══════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1470').split(',').map(Number).filter(Boolean);
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };
const cap = async (o, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };

const HIER = Date.now() - 86400e3;
// `garderEcritures` : la ligne `main` garde ce que l'app y écrit (comme la vraie base) — sinon N3 relit un registre périmé.
const baseAvec = (registre) => { const b = J.base(); b.garderEcritures = true; if (registre) b.main[0].data.vrm_captes_vus = registre; return b; };
// `achatsNeufs` : N7 amorce les achats il y a 6 jours (ses achats de démonstration sont nouveaux) ; ailleurs ils sont amorcés MAINTENANT,
// pour que N5 (« À retirer ») compare le menu aux seules marques des retraits — le menu d'Achats compte aussi les achats neufs (22 déc.).
const registreHier = (achatsNeufs = false) => ({ v: 1, depuis: { emails: HIER, messages: HIER, retraits: HIER, ventes: Date.now() - 30 * 86400e3, annonces: HIER, favoris: HIER, achats: achatsNeufs ? Date.now() - 6 * 86400e3 : Date.now() }, vus: {} });

async function ouvrirSur(nav, W, b, tab) {
  const o = await J.ouvrir(P, nav, { W: W < 600 ? 390 : 1512, b });
  if (W >= 600 && W !== 1512) await o.pg.setViewportSize({ width: W, height: 950 });
  await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await P.pret(o.pg);
  return o;
}
const marques = (o, genre) => o.pg.evaluate((g) => [...document.querySelectorAll(`[data-nouveau="${g}"]`)].map((m) => {
  // Visible = dans la fenêtre ET dans chaque conteneur qui découpe (une liste qui défile s'arrête au-dessus de la barre du bas).
  const r = m.getBoundingClientRect(); const h = m.closest('[data-vrm-nouveau]');
  let haut = 0, bas = innerHeight;
  for (let p = m.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(o.overflowY)) { const q = p.getBoundingClientRect(); haut = Math.max(haut, q.top); bas = Math.min(bas, q.bottom); } }
  const vu = Math.min(r.bottom, bas) - Math.max(r.top, haut);
  return { id: m.getAttribute('data-nouveau-id'), phase: m.getAttribute('data-nouveau-phase'), visible: r.width > 0 && vu >= r.height * 0.99, cache: r.width === 0 || vu <= 0, hote: h ? h.getAttribute('data-vrm-nouveau') : '' };
}), genre);
const registre = (o) => o.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_captes_vus') || 'null'); } catch (_) { return null; } });

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      for (const [tab, genre, fort] of [['emails', 'emails', true], ['messages', 'messages', false], ['achats', 'retraits', true]]) {
        const v = `${W} · ${tab}`;
        const o = await ouvrirSur(nav, W, baseAvec(registreHier()), tab);
        await o.pg.waitForSelector(`[data-nouveau="${genre}"]`, { timeout: 20000 }).catch(() => {});
        const m0 = await marques(o, genre);
        await cap(o, `nouveautes-${tab}-${W}-avant`);
        dire(m0.length > 0, `${v} · N1 des captures d'aujourd'hui portent « Nouveau » (${m0.length})`);
        dire(m0.length > 0 && m0.every((m) => m.hote === (fort ? 'fort' : '1') || m.hote === 'vu'), `${v} · N1 la rangée hôte est teintée (${fort ? 'variante forte' : 'discrète'}) : ${JSON.stringify(m0.slice(0, 2).map((m) => m.hote))}`);
        if (tab === 'messages') {
          const P6 = await o.pg.evaluate(() => {
            const rangs = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')];
            const nonLues = rangs.filter((b) => b.getAttribute('data-nonlu') === '1');
            const point = (b) => [...b.querySelectorAll('*')].some((x) => { if (x.closest('.vrm-nouveau') || x.closest('[data-fil-tuile]') || x.closest('[data-fil-article]')) return false; const c = getComputedStyle(x), r = x.getBoundingClientRect(); return r.width > 3 && r.width <= 12 && Math.abs(r.width - r.height) < 1.5 && parseFloat(c.borderTopLeftRadius) >= r.width / 2 - 0.5 && c.backgroundColor !== 'rgba(0, 0, 0, 0)'; });
            const nom = (b) => { const n = b.querySelector('.vrm-kr-nom'); return n ? Number(getComputedStyle(n).fontWeight) : 0; };
            const diodes = rangs.map((b) => b.querySelector('.vrm-nouveau .vrm-nouveau-diode')).filter(Boolean).map((d) => { const r = d.getBoundingClientRect(); return Math.round(r.width); });
            return { n: rangs.length, nonLues: nonLues.length, pointNonLu: nonLues.filter(point).length, grasNonLu: nonLues.filter((b) => nom(b) >= 700).length, diodes };
          });
          dire(P6.nonLues > 0 && P6.pointNonLu === 0, `${v} · N6 aucun point « non lu » sur les ${P6.nonLues} conversations non lues (points trouvés : ${P6.pointNonLu})`);
          dire(P6.nonLues > 0 && P6.grasNonLu === P6.nonLues, `${v} · N6 « non lu » = le nom en gras (${P6.grasNonLu}/${P6.nonLues})`);
          dire(P6.diodes.length > 0 && P6.diodes.every((w) => w === 6), `${v} · N6 le point d'une rangée est celui de « Nouveau », 6 px, jamais tu (${JSON.stringify(P6.diodes.slice(0, 6))})`);
        }
        const vues = m0.filter((m) => m.visible).map((m) => m.id);
        // N2 : ≥ 1 s à l'écran ⇒ notée vue ; puis le fondu (1,6 s + 0,7 s).
        await o.pg.waitForTimeout(4200);
        const r = await registre(o);
        const notes = r && r.vus && r.vus[genre] ? Object.keys(r.vus[genre]) : [];
        dire(vues.length > 0 && vues.every((id) => notes.includes(id)), `${v} · N2 les ${vues.length} marques visibles sont notées vues (registre synchronisé : ${notes.length})`);
        const m1 = await marques(o, genre);
        dire(vues.every((id) => !m1.some((m) => m.id === id)), `${v} · N2 elles se sont effacées (${m1.length} restent, hors de l'écran : ${m0.filter((m) => !m.visible).length})`);
        dire(m0.filter((m) => m.cache).every((x) => m1.some((m) => m.id === x.id)), `${v} · N2 celles hors de l'écran restent allumées (${m0.filter((m) => m.cache).length})`);
        await cap(o, `nouveautes-${tab}-${W}-apres`);
        // N5 : le nombre au menu (colonne de l'ordinateur) — publié par l'écran.
        if (W >= 600) {
          const n = await o.pg.evaluate((e) => { const d = document.querySelector(`[data-nav-nouveaux="${e}"]`); return d ? Number(d.getAttribute('data-n')) : null; }, tab === 'achats' ? 'achats' : tab);
          dire((n == null ? 0 : n) === m1.length && (m1.length === 0 || n != null), `${v} · N5 la colonne dit ${n} nouveauté(s) (= ${m1.length} encore allumées)`);
        }
        // N3 : rechargé, ce qui a été vu reste éteint.
        await o.pg.waitForTimeout(3000);   // la sauvegarde part au nuage
        await o.pg.reload({ waitUntil: 'domcontentloaded' }).catch(() => {}); await P.pret(o.pg);
        await o.pg.waitForTimeout(800);
        const m2 = await marques(o, genre);
        dire(vues.every((id) => !m2.some((m) => m.id === id)), `${v} · N3 rechargé : les ${vues.length} vues ne se rallument pas`);
        if (o.erreurs && o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
        await o.ctx.close().catch(() => {});
      }
      // N7 : Achats « En route » — un achat d'après l'amorce porte « Nouveau » et se note vu (la mémoire des ventes).
      {
        const v = `${W} · achats en route`;
        const o = await ouvrirSur(nav, W, baseAvec(registreHier(true)), 'achats');
        await o.pg.waitForSelector('[data-av-pastille="route"]', { timeout: 20000 }).catch(() => {});
        await o.pg.locator('[data-av-pastille="route"]').first().click().catch(() => {});
        await o.pg.waitForSelector('[data-nouveau="achats"]', { timeout: 15000 }).catch(() => {});
        const m0 = await marques(o, 'achats');
        await cap(o, `nouveautes-achats-route-${W}-avant`);
        dire(m0.length > 0 && m0.every((m) => m.hote === '1' || m.hote === 'vu'), `${v} · N7 des achats d'après l'amorce portent « Nouveau », rangée teintée (${m0.length})`);
        const vues = m0.filter((m) => m.visible).map((m) => m.id);
        await o.pg.waitForTimeout(4200);
        const r = await registre(o);
        const notes = r && r.vus && r.vus.achats ? Object.keys(r.vus.achats) : [];
        dire(vues.length > 0 && vues.every((id) => notes.includes(id)), `${v} · N7 les ${vues.length} visibles sont notées vues dans le registre synchronisé (${notes.length})`);
        await cap(o, `nouveautes-achats-route-${W}-apres`);
        if (o.erreurs && o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
        await o.ctx.close().catch(() => {});
      }
      // N4 : sans registre, l'amorce n'allume rien.
      {
        const o = await ouvrirSur(nav, W, baseAvec(null), 'emails');
        await o.pg.waitForSelector('[data-boite-email]', { timeout: 20000 }).catch(() => {});
        await o.pg.waitForTimeout(4500);   // l'amorce est écrite après 1,2 s + 0,5 s (sauvegarde regroupée)
        const m = await marques(o, 'emails');
        const r = await registre(o);
        dire(m.length === 0 && r && r.depuis && Number.isFinite(r.depuis.emails), `${W} · N4 première ouverture : amorcé (${r && r.depuis ? Object.keys(r.depuis).length : 0} genres), aucune marque (${m.length})`);
        await o.ctx.close().catch(() => {});
      }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko ? `❌ nouveautes-captees : ${ko} rouge(s)` : '✅ nouveautes-captees : tout est vert');
  process.exit(ko ? 1 : 0);
})();
