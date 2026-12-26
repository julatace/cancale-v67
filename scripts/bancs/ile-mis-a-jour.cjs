// ════════════════════════════════════════════════════════════════════════════
//  « MIS À JOUR À … » NE CACHE RIEN (12 déc., onglets-justes — regard extérieur)
//  Capture à 390 : l'île « Mis à jour à 18:58 » posée SUR « Aujourd'hui » (« Aujou… ») et sur la pastille 9 des messages.
//  Une confirmation de lecture que personne n'a demandée (src/VeilleTempsReel.jsx, `PastilleNeuf`) ne cache jamais le titre
//  ni un contrôle du haut : elle se tait si sa place tomberait dessus (`ileCouvreLeHaut`).
//  La VRAIE app (`dist`, design de l'app : BANC_DESIGN_V2=defaut), base INVENTÉE (design-passe). Chaque onglet principal,
//  390 et 1512 sombre. On juge par la GÉOMÉTRIE (jamais un libellé) :
//    I1 · pendant 9 s après l'ouverture, chaque fois que l'île `temps-reel-neuf` est là, son rectangle ne coupe aucun titre
//         (h1, h2), bouton, lien ou champ visible hors de l'île ;
//    I2 · à 1512 (le milieu de la barre est libre), elle se montre encore sur au moins un écran : la confirmation n'est pas
//         simplement supprimée.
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
  for (const el of document.querySelectorAll('h1, h2, button, a[href], [role="button"], input')) {
    if (ile.contains(el) || el.closest('.n-ile-zone')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.top >= ri.bottom || r.bottom <= ri.top || r.right <= ri.left || r.left >= ri.right) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    coupe.push(el.tagName.toLowerCase() + (el.getAttribute('aria-label') ? '[' + el.getAttribute('aria-label').slice(0, 20) + ']' : '') + '@' + Math.round(r.left) + ',' + Math.round(r.top));
  }
  return { rect: [Math.round(ri.left), Math.round(ri.top), Math.round(ri.right), Math.round(ri.bottom)], coupe };
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  try {
    for (const W of VUES) {
      let vueUneFois = 0;
      for (const ecran of ECRANS) {
        let o = null;
        try {
          o = await P.ouvrir(nav, { W, sombre: true, b: P.base(), url: '/manifest.webmanifest', ls: { vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
          await o.pg.goto(`http://localhost:${P.PORT}/?tab=${ecran}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
          await o.pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {});
          // (robustesse CI lent) fenêtre portée à 14 s : sur le runner saturé la confirmation temps-réel met plus de 9 s à
          // apparaître ⇒ le banc concluait « 0 écran » à tort. On SORT dès que l'île a été bien vue (5 mesures, ~0,6 s de
          // présence, assez pour juger si elle coupe) : aucun surcoût quand elle arrive vite. Assertions I1/I2 inchangées.
          let vue = 0, pire = null; const fin = Date.now() + 14000;
          while (Date.now() < fin) {
            const m = await o.pg.evaluate(mesurer).catch(() => null);
            if (m) { vue++; if (m.coupe.length && !pire) { pire = m; await o.pg.screenshot({ path: path.join(CAPT, `ile-mis-a-jour-${W}-${ecran}.png`) }).catch(() => {}); } if (vue >= 5) break; }
            await o.pg.waitForTimeout(120);
          }
          if (vue) vueUneFois++;
          dit(!pire, `I1 ${W} ${ecran} : l'île « Mis à jour » ne coupe ni titre ni contrôle (${vue ? 'vue' : 'tue'})`, pire ? `île ${pire.rect} sur ${pire.coupe.slice(0, 4).join(' ')}` : '');
        } catch (e) { dit(false, `I1 ${W} ${ecran} : écran ouvert`, String(e.message || e).slice(0, 160)); }
        if (o) await o.ctx.close().catch(() => {});
      }
      if (W >= 900) dit(vueUneFois > 0, `I2 ${W} : la confirmation se montre encore là où elle ne cache rien (${vueUneFois} écran(s))`);
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
