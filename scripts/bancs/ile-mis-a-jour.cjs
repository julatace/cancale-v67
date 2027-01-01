// ════════════════════════════════════════════════════════════════════════════
//  « MIS À JOUR À … » NE CACHE RIEN (12 déc., onglets-justes — regard extérieur)
//  Capture à 390 : l'île « Mis à jour à 18:58 » posée SUR « Aujourd'hui » (« Aujou… ») et sur la pastille 9 des messages.
//  Une confirmation de lecture que personne n'a demandée (src/VeilleTempsReel.jsx, `PastilleNeuf`) ne cache jamais le titre
//  ni un contrôle du haut : elle se tait si sa place tomberait dessus (`ileCouvreLeHaut`).
//  La VRAIE app (`dist`, design de l'app : BANC_DESIGN_V2=defaut), base INVENTÉE (design-passe). Chaque onglet principal,
//  390 et 1512 sombre. On juge par la GÉOMÉTRIE (jamais un libellé) :
//    I1 · pendant 9 s après l'ouverture, chaque fois que l'île `temps-reel-neuf` est là, son rectangle ne coupe aucun titre
//         (h1, h2), bouton, lien ou champ visible hors de l'île ;
//    I2 · à 1512, elle se montre sur CHAQUE écran où rien ne la fait taire (la raison du silence est lue dans la page : une lecture
//         encore dite, l'heure déjà dans l'en-tête, Argent, un contrôle à sa place), et sur deux écrans au moins : jamais supprimée.
//  (31 déc.) La donnée neuve n'est plus attendue au hasard du sondage : l'écran prêt (aucune ligne « en cours de lecture », aucun os), le
//  banc donne à la veille de l'app une ligne écrite à l'instant (`__vrmVeille.recu`, le message du temps réel), puis juge l'île.
//  MUTATION=1 : la garde retirée dans la page (window.__vrmIleSansGarde) n'est pas possible sans rebâtir ; pour prouver le banc
//  rouge, le lancer sur un `dist` d'avant (BANC_DIST=…) : I1 rouge à 390 (Aujourd'hui, Achats…).
//    node scripts/bancs/ile-mis-a-jour.cjs   (BANC_DIST=<dist> · VUES=390,1512 · ECRANS=journee,… · BANC_CAPTURES=<dossier>)
//  Captures à REGARDER (§6.2). Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const CAPT = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');
fs.mkdirSync(CAPT, { recursive: true });
const VUES = String(process.env.VUES || '390,1512').split(',').filter(Boolean).map(Number);
const ECRANS = String(process.env.ECRANS || 'journee,annonces,ventes,achats,compta,garage,messages,favoris').split(',').filter(Boolean);

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + d : '')); };

// Ce que l'île coupe, mesuré dans la page (l'île réelle, pas une estimation).
function mesurer() {
  const ile = document.querySelector('.n-ile[data-n-ile-cle="temps-reel-neuf"]');
  if (!ile) return null;
  const ri = ile.getBoundingClientRect();
  if (!ri.width || !ri.height) return null;
  const coupe = [];
  const bt = (e) => { if (!/^H[12]$/.test(e.tagName)) return e.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };   // un titre : la boîte de son TEXTE
  for (const el of document.querySelectorAll('h1, h2, button, a[href], [role="button"], input')) {
    if (ile.contains(el) || el.closest('.n-ile-zone')) continue;
    const r = bt(el);
    if (!r.width || !r.height || r.top >= ri.bottom || r.bottom <= ri.top || r.right <= ri.left || r.left >= ri.right) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    coupe.push(el.tagName.toLowerCase() + (el.getAttribute('aria-label') ? '[' + el.getAttribute('aria-label').slice(0, 20) + ']' : '') + '@' + Math.round(r.left) + ',' + Math.round(r.top));
  }
  return { rect: [Math.round(ri.left), Math.round(ri.top), Math.round(ri.right), Math.round(ri.bottom)], coupe };
}

// L'écran est prêt : plus de squelette ni de ligne d'état de lecture (ce qui fait taire l'île, à raison).
const pret = () => !!document.querySelector('.vrm-main') && !!window.__vrmVeille && ![...document.querySelectorAll('[data-etat-lecture], .vrm-main [data-squelette]')].some((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
// Pourquoi l'île aurait raison de se taire ICI (les règles de src/VeilleTempsReel.jsx, relues dans la page rendue) ; '' ⇒ elle doit se montrer.
function silence() {
  const vu = (s) => [...document.querySelectorAll(s)].some((e) => e.getClientRects().length);
  const r = document.documentElement, c = document.getElementById('vrm-contenu');
  if (r.hasAttribute('data-tete-lu') || vu('.n-tb-lu')) return 'heure dans l’en-tête';
  if (c && c.getAttribute('data-espace') === 'argent') return 'argent';
  if (vu('[data-etat-lecture]')) return 'lecture en cours';
  const bt = (e) => { if (!/^H[12]$/.test(e.tagName)) return e.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };   // un titre : la boîte de son TEXTE
  const z = document.querySelector('.n-ile-zone'), b = z ? z.getBoundingClientRect() : { left: 0, right: innerWidth, top: 10 }, x = (b.left + b.right) / 2;
  for (const el of document.querySelectorAll('h1, h2, button, a[href], [role="button"], input')) { if (z && z.contains(el)) continue; const q = bt(el); if (!q.width || !q.height || q.top > b.top + 56 || q.bottom < b.top || q.right < x - 120 || q.left > x + 120) continue; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue; return 'place prise : ' + (el.getAttribute('aria-label') || el.innerText || el.tagName).replace(/\s+/g, ' ').slice(0, 24); }
  return '';
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  try {
    for (const W of VUES) {
      let vueUneFois = 0; const raisons = [];
      for (const ecran of ECRANS) {
        let o = null;
        try {
          o = await P.ouvrir(nav, { W, sombre: true, b: P.base(), url: '/manifest.webmanifest', ls: { vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
          await o.pg.goto(`http://localhost:${P.PORT}/?tab=${ecran}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
          await o.pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {});
          let vue = 0, pire = null, dit0 = false; const voir = async (ms) => { for (const fin = Date.now() + ms; Date.now() < fin && vue < 5;) {
            const m = await o.pg.evaluate(mesurer).catch(() => null);
            if (m) { vue++; if (m.coupe.length && !pire) { pire = m; await o.pg.screenshot({ path: path.join(CAPT, `ile-mis-a-jour-${W}-${ecran}.png`) }).catch(() => {}); } }
            if (!vue && !dit0 && ms > 9000 && await o.pg.evaluate(pret).catch(() => false)) { dit0 = true; break; }
            await o.pg.waitForTimeout(120);
          } };
          await voir(45000);   // jusqu'à l'écran prêt (ou l'île déjà venue seule)
          let raison = '';
          if (!vue) {
            await o.pg.waitForTimeout(800);
            raison = (await o.pg.evaluate(silence).catch(() => '?')) || (dit0 ? '' : 'écran jamais prêt');
            await o.pg.evaluate(() => { try { window.__vrmVeille.recu({ id: 'harvest_555000111_listings', cap: new Date().toISOString() }); } catch (_) {} });
            await voir(5000);
            if (!vue && !raison) raison = (await o.pg.evaluate(silence).catch(() => '')) || 'AUCUNE';
          }
          raisons.push(`${ecran} : ${vue ? 'vue' : raison}`);
          if (W >= 900 && !vue) dit(raison !== 'AUCUNE' && raison !== 'écran jamais prêt', `I2 ${W} ${ecran} : l'île se tait pour une raison`, raison);
          if (vue) vueUneFois++;
          dit(!pire, `I1 ${W} ${ecran} : l'île « Mis à jour » ne coupe ni titre ni contrôle (${vue ? 'vue' : 'tue'})`, pire ? `île ${pire.rect} sur ${pire.coupe.slice(0, 4).join(' ')}` : '');
        } catch (e) { dit(false, `I1 ${W} ${ecran} : écran ouvert`, String(e.message || e).slice(0, 160)); }
        if (o) await o.ctx.close().catch(() => {});
      }
      if (W >= 900) dit(vueUneFois >= Math.min(2, ECRANS.length), `I2 ${W} : la confirmation se montre encore là où elle ne cache rien (${vueUneFois} écran(s)) — ${raisons.join(' ; ')}`);
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
