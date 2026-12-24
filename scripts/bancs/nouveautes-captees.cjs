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
const registreHier = () => ({ v: 1, depuis: { emails: HIER, messages: HIER, retraits: HIER, ventes: Date.now() - 30 * 86400e3, annonces: HIER, favoris: HIER }, vus: {} });

async function ouvrirSur(nav, W, b, tab) {
  const o = await J.ouvrir(P, nav, { W: W < 600 ? 390 : 1512, b });
  if (W >= 600 && W !== 1512) await o.pg.setViewportSize({ width: W, height: 950 });
  await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await P.pret(o.pg);
  return o;
}
const marques = (o, genre) => o.pg.evaluate((g) => [...document.querySelectorAll(`[data-nouveau="${g}"]`)].map((m) => {
  // Visible = dans la fenêtre ET dans chaque conteneur qui découpe (une liste qui défile s'arrête au-dessus de la barre du bas).
  // (24 déc.) Une conversation NON LUE porte déjà le point du non-lu : sa marque n'a ni diode ni mot visible (largeur 0,
  // src/messages/messages-21dec.css `vrm-nouveau-sans-diode`) — c'est la RANGÉE teintée qui se voit ; on la mesure elle.
  const h = m.closest('[data-vrm-nouveau]'); const r0 = m.getBoundingClientRect(); const r = r0.width > 0 || !h ? r0 : h.getBoundingClientRect();
  let haut = 0, bas = innerHeight;
  for (let p = m.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(o.overflowY)) { const q = p.getBoundingClientRect(); haut = Math.max(haut, q.top); bas = Math.min(bas, q.bottom); } }
  const vu = Math.min(r.bottom, bas) - Math.max(r.top, haut);
  // (24 déc.) Visible comme la règle le juge (IntersectionObserver : une partie à l'écran) : une ligne de conversation tronque son texte
  // (`overflow: hidden`) et rogne la diode d'un pixel — « 99 % visible » disait « cachée » une marque que l'app voyait (N2 messages).
  return { id: m.getAttribute('data-nouveau-id'), phase: m.getAttribute('data-nouveau-phase'), visible: r.width > 0 && vu >= r.height * 0.5, cache: r.width === 0 || vu <= 0, hote: h ? h.getAttribute('data-vrm-nouveau') : '' };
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
        // (24 déc.) Les rangées se posent pendant la lecture (liste fenêtrée, arrivée en mouvement) : on relève les marques VISIBLES
        // pendant 1,4 s (avant que la première vue ne s'efface : 1 s + 1,6 s), pas sur une seule image prise trop tôt.
        const vuesSet = new Set(m0.filter((m) => m.visible).map((m) => m.id));
        for (let i = 0; i < 7; i++) { await o.pg.waitForTimeout(200); for (const m of await marques(o, genre)) if (m.visible && m.phase === 'oui') vuesSet.add(m.id); }
        const vues = [...vuesSet];
        // N2 : ≥ 1 s à l'écran ⇒ notée vue ; puis le fondu (1,6 s + 0,7 s).
        await o.pg.waitForTimeout(4200);
        const r = await registre(o);
        const notes = r && r.vus && r.vus[genre] ? Object.keys(r.vus[genre]) : [];
        // (24 déc.) `P.pret` attend 2,8 s après l'ouverture : une liste qui arrive vite (Messages) a déjà vu ET effacé ses rangées
        // visibles avant le premier relevé (1 s + 1,6 s + 0,7 s). On juge donc : des rangées sont notées vues, aucune de celles
        // relevées hors de l'écran ne l'est, et toute marque relevée visible l'est.
        const caches0 = m0.filter((m) => m.cache).map((m) => m.id);
        dire(notes.length > 0 && vues.every((id) => notes.includes(id)) && caches0.every((id) => !notes.includes(id)), `${v} · N2 ${notes.length} rangées vues à l'écran sont notées vues (registre synchronisé ; relevées visibles : ${vues.length}, hors de l'écran jamais notées : ${caches0.length})`);
        const m1 = await marques(o, genre);
        dire(vues.every((id) => !m1.some((m) => m.id === id)), `${v} · N2 elles se sont effacées (${m1.length} restent, hors de l'écran : ${m0.filter((m) => !m.visible).length})`);
        dire(m0.filter((m) => m.cache).every((x) => m1.some((m) => m.id === x.id)), `${v} · N2 celles hors de l'écran restent allumées (${m0.filter((m) => m.cache).length})`);
        await cap(o, `nouveautes-${tab}-${W}-apres`);
        // N5 : le nombre au menu (colonne de l'ordinateur) — publié par l'écran.
        if (W >= 600) {
          // (24 déc., navigation par espaces) Achats et Ventes de Vinted sont DANS l'espace Vinted : en tête de la colonne, la diode du
          // site (src/vu/nouveaute.js `compteEspace`) ; une entrée propre à l'écran (E-mails, Messages) porte la sienne.
          const lu = await o.pg.evaluate((e) => { const q = (k) => { const d = document.querySelector(`[data-nav-nouveaux="${k}"]`); return d ? Number(d.getAttribute('data-n')) : null; };
            const entree = !!document.querySelector(`[data-nav-entree="${e}"]`);
            return { n: q(e) ?? q('vinted:' + e), entree, site: q('vinted') }; }, tab);
          if (lu.entree || lu.n != null) dire((lu.n == null ? 0 : lu.n) === m1.length && (m1.length === 0 || lu.n != null), `${v} · N5 la colonne dit ${lu.n} nouveauté(s) (= ${m1.length} encore allumées)`);
          else dire(m1.length === 0 || (lu.site != null && lu.site >= m1.length), `${v} · N5 dans l'espace Vinted : le site en tête dit ${lu.site} nouveauté(s) (au moins les ${m1.length} encore allumées)`);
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
