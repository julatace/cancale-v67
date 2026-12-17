// ════════════════════════════════════════════════════════════════════════════
//  BANC « espace-site-carre » (17 déc.) — l'onglet d'un site en cases carrées (src/ecrans/EspaceSite.jsx ;
//  récit : docs/passation/2026-12-17-sites-et-vinted.md). Base INVENTÉE (harnais `_ux-harnais.cjs`, rien ne sort).
//  Il MESURE (data-*, rectangles, nombres) :
//   K1 les cases dans l'ordre de l'usage du jour (Vinted : ventes, messages, achats, annonces, favoris, republier) ;
//   K2 toutes de la MÊME taille, carrées de forme (hauteur fixe), en grille : 2 colonnes à 390, 3 à 1512 ;
//   K3 AUCUN MOUVEMENT depuis la première image de l'espace jusqu'à « prêt » (chaque case et chaque chiffre gardent leur
//      rectangle à chaque image ; CLS de l'espace = 0), y compris quand une publication ARRIVE page ouverte ;
//   K5b les cases ne touchent pas le bord de l'écran ; K8 le nom du site en titre visible (téléphone ET ordinateur) ;
//   K4 les nombres sont ceux des propriétaires (`vrm_colis_aposter[site]`, `vrm_colis_retirer.total`), « — » quand pas su ;
//   K5 rien ne déborde : un chiffre à six chiffres tient dans sa case (jamais coupé), le libellé et l'unité aussi ;
//   K6 chaque case ≥ 44 px, nommée (aria-label avec son nombre), aucun bouton plein, aucun texte d'accent coloré.
//  Scénarios : lu · grand (six chiffres) · passu (publications vieilles) · vide (aucun compte) · arrive (publication posée
//  page ouverte) · lbc (l'espace Leboncoin).
//  `BANC_DIST`, `LARGEURS=390,1512`, `THEMES=clair,sombre`, `SHOTS=<dossier>`, `SCENARIOS=…`.
//  Mutation : `BANC_MUTATION=hauteur` (cases à hauteur libre) ⇒ K2/K3 rouges ; `BANC_MUTATION=coupe` (chiffre sans réduction,
//  case étroite) ⇒ K5 rouge. Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le design par défaut de l'app (consigne du 17 déc.)
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (5390 + Math.floor(Math.random() * 200));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const SCENARIOS = liste('SCENARIOS', 'lu,grand,passu,vide,arrive,lbc');
const MUTATION = process.env.BANC_MUTATION || '';
const CSS_MUT = { hauteur: ':root:root:root body .vrm-esc-case{height:auto!important}:root:root:root body .vrm-esc-attente{height:40px!important;display:block!important}',
  coupe: ':root:root:root body .vrm-esc-n-long{font-size:34px!important}' }[MUTATION] || '';
let ko = 0, ok = 0; const rouges = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; rouges.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 500) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const nav0 = async () => chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
const iso = H.iso;
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };
const PLAT = { sites: ['vinted', 'leboncoin', 'vestiaire'], at: iso(0) };
const main = () => H.MAIN({ vrm_aides_accueil: AIDES_OFF, vrm_plateformes_affichees: PLAT, vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: iso(0), vues: [] } });
const ORDRE = { vinted: ['ventes', 'messages', 'achats', 'annonces', 'favoris', 'republier'], leboncoin: ['ventes', 'messages', 'annonces'] };

const pubs = (o) => {
  const at = Date.now() - (o.vieux ? 14 * 3600e3 : 600e3);
  return { vrm_colis_aposter: { total: o.v + o.l, enRetard: 0, vinted: o.v, ebay: null, leboncoin: o.l, vestiaire: null, at },
    vrm_colis_retirer: { total: o.r, prets: o.r, sansCode: 0, aVerifier: 0, urgents: 0, enVerification: 0, colis: [], verif: [], vus: [], vusTx: [], finis: [], at } };
};
const SC = {
  lu: { site: 'vinted', local: pubs({ v: 18, l: 2, r: 3 }), attendu: { ventes: '18', achats: '3' } },
  grand: { site: 'vinted', local: pubs({ v: 123456, l: 2, r: 987654 }), attendu: { ventes: '123456', achats: '987654' } },
  passu: { site: 'vinted', local: pubs({ v: 18, l: 2, r: 3, vieux: true }), attendu: { ventes: '', achats: '' }, etats: { ventes: 'passu', achats: 'passu' } },
  vide: { site: 'vinted', comptes: [], local: {}, attendu: {}, etats: { ventes: 'passu', achats: 'passu', messages: 'passu', annonces: 'passu' } },
  arrive: { site: 'vinted', local: {}, plusTard: pubs({ v: 7, l: 1, r: 2 }), attendu: { ventes: '7', achats: '2' } },
  lbc: { site: 'leboncoin', local: pubs({ v: 18, l: 2, r: 3 }), attendu: { ventes: '2' } },
};

const instrumenter = (pg) => pg.addInitScript((css) => {
  if (css) { const pose = () => { const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pose); else pose(); }
  const E = window.__esc = { shifts: [], vu: null, rects: null, bouge: 0, quoi: [], images: 0 };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { const srcs = (e.sources || []).map((x) => x.node).filter(Boolean); E.shifts.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, dans: srcs.some((n) => n.isConnected && n.closest && n.closest('[data-espace-site]')) }); } }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  const mesure = () => [...document.querySelectorAll('[data-espace-site] .vrm-esc-case, [data-espace-site] .vrm-esc-n, [data-espace-site] .vrm-esc-libelle, [data-espace-site] .vrm-esc-unite')]
    .map((e) => { const z = e.getBoundingClientRect(); return [Math.round(z.left), Math.round(z.top + (window.scrollY || 0)), Math.round(z.width), Math.round(z.height)]; });
  const tour = () => {
    const g = document.querySelector('[data-espace-site] .vrm-esc-grille');
    if (g && g.getBoundingClientRect().height > 0 && !g.closest('.vrm-attente-cache')) {
      const m = mesure();
      if (!E.rects) { E.rects = m; E.vu = performance.now(); }
      else { E.images++; if (m.length !== E.rects.length) { E.bouge++; E.quoi.push('nombre ' + E.rects.length + '→' + m.length); E.rects = m; } else m.forEach((r, i) => { const a = E.rects[i]; const d = Math.max(...r.map((v, k) => Math.abs(v - a[k]))); if (d > 0.5) { E.bouge++; if (E.quoi.length < 6) E.quoi.push(i + ':' + a.join(',') + '→' + r.join(',')); } }); E.rects = m; }
    }
    requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
}, CSS_MUT);

const sonde = (pg) => pg.evaluate(() => {
  const g = document.querySelector('[data-espace-site]'); if (!g) return null;
  const cases = [...g.querySelectorAll('.vrm-esc-case')].map((b) => { const z = b.getBoundingClientRect(); const n = b.querySelector('.vrm-esc-n');
    const deb = [...b.querySelectorAll('.vrm-esc-n, .vrm-esc-libelle, .vrm-esc-unite')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className + ':' + e.textContent);
    const zn = n.getBoundingClientRect(); const sort = zn.right > z.right + 0.5 || zn.left < z.left - 0.5;
    return { cle: b.getAttribute('data-espace-site-rubrique'), etat: b.getAttribute('data-esc-etat'), n: b.getAttribute('data-esc-n'), texte: n.textContent, aria: b.getAttribute('aria-label') || '',
      l: Math.round(z.left), t: Math.round(z.top), w: Math.round(z.width), h: Math.round(z.height), deb, sort, plein: b.matches('.sb-btn-plein,[data-n-variante="plein"]') }; });
  const E = window.__esc || {};
  const cls = (E.shifts || []).filter((x) => !x.input && x.dans && E.vu != null && x.t >= E.vu - 1).reduce((a, x) => a + x.v, 0);
  return { cases, bouge: E.bouge, quoi: E.quoi, images: E.images, cls: +cls.toFixed(4), titre: (g.querySelector('h1,h2') || {}).textContent || '', titreVu: [...document.querySelectorAll('.vrm-main h1, .vrm-main h2')].some((h) => { const z = h.getBoundingClientRect(); const st = getComputedStyle(h); return z.width > 0 && z.height > 0 && st.visibility !== 'hidden' && +st.opacity > 0 && /\S/.test(h.textContent) && z.top < (g.querySelector('.vrm-esc-grille') || g).getBoundingClientRect().top; }) };
});

async function scenario(nav, nom, W, th) {
  const s = SC[nom]; const T = `[${nom} ${W} ${th}]`;
  const base = { lignes: [main()], comptes: s.comptes || H.COMPTE, panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base, tab: 'espace_' + s.site, local: s.local, creeLe: iso(90) });
  await instrumenter(o.pg);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await H.attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-espace-site] .vrm-esc-case')), 25000);
  if (s.plusTard) {
    await o.pg.waitForTimeout(1500);
    await o.pg.evaluate((p) => { for (const [k, v] of Object.entries(p)) { localStorage.setItem(k, JSON.stringify(v)); window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k } })); } window.dispatchEvent(new CustomEvent('vrm:colis')); }, s.plusTard);
  }
  const att = Object.keys(s.attendu);
  await H.attendre(o.pg, async () => { const x = await sonde(o.pg); return !!x && att.every((k) => { const c = x.cases.find((y) => y.cle === k); return c && c.n === s.attendu[k]; })
    && Object.entries(s.etats || {}).every(([k, e]) => { const c = x.cases.find((y) => y.cle === k); return c && c.etat === e; }); }, 15000);
  await o.pg.waitForTimeout(1200);
  await o.pg.mouse.move(2, 2);
  const x = await sonde(o.pg);
  if (!x || !x.cases.length) { dit(false, `${T} K0 l'espace en cases s'affiche`, x); await capture(o.pg, `esc-${nom}-${W}-${th}`); await o.ctx.close(); return; }
  const C = x.cases;
  dit(JSON.stringify(C.map((c) => c.cle)) === JSON.stringify(ORDRE[s.site]), `${T} K1 l'ordre de l'usage du jour`, C.map((c) => c.cle));
  const hs = new Set(C.map((c) => c.h)), ws = new Set(C.map((c) => c.w)), cols = new Set(C.map((c) => c.l)).size;
  dit(hs.size === 1 && ws.size === 1 && C[0].h >= 100 && C[0].h <= 130, `${T} K2 cases de même taille (${[...ws]}×${[...hs]})`, { hs: [...hs], ws: [...ws] });
  dit(cols === (W < 700 ? 2 : 3), `${T} K2b ${W < 700 ? 2 : 3} colonnes`, cols);
  dit(x.bouge === 0 && x.cls === 0 && x.images > 10, `${T} K3 rien ne bouge de la première image à « prêt » (${x.images} images, CLS ${x.cls})`, { bouge: x.bouge, quoi: x.quoi, cls: x.cls });
  const malLus = att.filter((k) => { const c = C.find((y) => y.cle === k); return !c || c.n !== s.attendu[k]; });
  dit(!malLus.length, `${T} K4 nombres des propriétaires ${JSON.stringify(s.attendu)}`, C.map((c) => c.cle + '=' + c.etat + ':' + c.texte));
  for (const [k, e] of Object.entries(s.etats || {})) { const c = C.find((y) => y.cle === k); dit(!!c && c.etat === e && (e !== 'passu' || c.texte === '—'), `${T} K4b ${k} « ${e} »${e === 'passu' ? ' s’écrit —' : ''}`, c); }
  dit(C.every((c) => !c.deb.length && !c.sort), `${T} K5 rien ne déborde ni n'est coupé`, C.filter((c) => c.deb.length || c.sort).map((c) => c.cle + ' ' + c.deb.join(',')));
  const gMin = Math.min(...C.map((c) => c.l)), dMax = Math.max(...C.map((c) => c.l + c.w));
  dit(gMin >= 12 && dMax <= W - 12, `${T} K5b les cases gardent la marge de l'écran (${gMin} · ${W - dMax})`, { gauche: gMin, droite: W - dMax });
  dit(x.titreVu, `${T} K8 le nom du site est un titre visible au-dessus des cases`, x.titre);
  dit(C.every((c) => c.w >= 44 && c.h >= 44 && c.aria.length > 2 && !c.plein), `${T} K6 cibles ≥ 44, nommées, aucun plein`, C.map((c) => c.aria));
  const ariaN = C.filter((c) => c.etat === 'lu').every((c) => c.aria.replace(/\s/g, '').includes(c.n));
  dit(ariaN, `${T} K6b le nombre est dit au lecteur d'écran`, C.map((c) => c.aria));
  await capture(o.pg, `esc-${nom}-${W}-${th}`);
  if (o.journal.erreurs.length) dit(false, `${T} aucune erreur de page`, o.journal.erreurs);
  await o.ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build d’abord'); process.exit(1); }
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  let nav = await nav0();
  // Un onglet tué par la machine (mémoire partagée avec d'autres bancs : « Target crashed ») se REJOUE une fois, navigateur neuf ;
  // un second échec est rapporté. Ce n'est jamais un vert donné : le scénario entier rejoue et mesure.
  for (const W of LARGEURS) for (const th of THEMES) for (const s of SCENARIOS) {
    for (let essai = 0; essai < 2; essai++) {
      const avant = ko;
      try { await scenario(nav, s, W, th); break; } catch (e) {
        const m = String(e && e.message || e);
        if (essai === 0 && /crash|closed/i.test(m)) { console.log(`..  [${s} ${W} ${th}] onglet tué (${m.slice(0, 60)}) : rejoué`); ko = avant; try { await nav.close(); } catch (_) {} nav = await nav0(); continue; }
        dit(false, `[${s} ${W} ${th}] le scénario a pu jouer`, m); break;
      }
    }
  }
  await nav.close(); srv.close();
  console.log(`\n${ok} OK · ${ko} KO${rouges.length ? '\nRouges : ' + rouges.slice(0, 20).join(' | ') : ''}`);
  process.exit(ko ? 1 : 0);
})();
