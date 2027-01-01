// ═════════════════════════════════════════════════════════════════════════════
//  BANC « RIEN NE SE SUPERPOSE, RIEN NE BOUGE PENDANT LE CHARGEMENT » (27 déc. 2026)
//
//  Julien (27 déc., capture de Ventes → « Terminées » : le squelette gris PAR-DESSUS les onglets) : « les bugs de chargement, il faut que
//  tu t'en occupes, tu dois être fixe ». Chaque écran et CHAQUE segment, au téléphone (390, tactile) et à l'ordinateur (1512). Les
//  lectures de la base sont TENUES (jamais un délai fixe) : l'état « pendant » est figé, regardé, puis relâché. Quatre moments :
//    neuf      première ouverture, appareil vide ;
//    segment   chaque segment touché, la base tenue ;
//    copie     l'app rouverte sur ce segment, avec sa copie ;
//    rouvert   l'app rouverte sur ce segment, sans copie (l'écran vrai monté sous le squelette) ;
//    version   idem, avec les scripts de démarrage d'une AUTRE version (le service worker les gardait après une mise en ligne).
//  À chaque image peinte :
//    O · une forme grise (os, carte de squelette) posée sur un titre, un onglet ou un bouton de l'écran, ou l'inverse ;
//    D · un titre, un onglet, un bouton fixe déplacé (> 2 px) après sa première image ;
//    C · l'onglet choisi qui change sans geste ;
//    V · un écran vide (ni forme grise ni texte) plus de 150 ms ;
//    R · (sauf à la toute première ouverture : la place dépend de SES données) la première rangée grise loin de la première vraie (> 8 px) ou d'une autre hauteur (> 24 px).
//
//    node scripts/bancs/attente-fixe.cjs   (BANC_DIST=<dist> · LARGEURS=390,1512 · ECRANS=ventes,… · MOMENTS=neuf,segment,… ·
//      CAPTURES=<dossier> · PAR=4 pages à la fois)
//  Base de démonstration INVENTÉE (`_base-demo-v4`). Un banc ne meurt pas, il rapporte : une ligne par cas, code de sortie 1.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const env = (k, d) => String(process.env[k] || d).split(',').filter(Boolean);
const LARGEURS = env('LARGEURS', '390,1512').map(Number);
const ECRANS = env('ECRANS', 'ventes,annonces,achats,messages,favoris,journee,compta,garage,plat_ebay,emails,settings');
const MOMENTS = env('MOMENTS', 'neuf,segment,copie,rouvert,version');
const CAPTURES = process.env.CAPTURES || '';
const PAR = Number(process.env.PAR || 4);
// Le paquet rapide (scripts/bancs/outils/paquet-rapide.mjs) pose chaque feuille de styles quand son module s'évalue : une COPIE y est peinte
// avant sa feuille (le vrai build la charge d'abord, src/copieEcran.js `chargerFeuillesCopie`). Le moment `copie` n'y juge que O, C et V.
const RAPIDE = !fs.existsSync(path.join(process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), 'assets'));
if (RAPIDE && MOMENTS.includes('copie')) console.log('   ·  paquet rapide : au moment « copie », les places (D) ne sont pas jugées');

// Dans la page : regarde chaque image, garde ce qui se superpose et ce qui bouge.
function sonde() {
  const OS = '.n-os, .vrm-sq-barre, .vrm-sq-carte, .fe i, .fe .fe-c, [data-squelette] .n-groupe-carte, [data-n-attente] .n-groupe-carte';
  const FIXES = 'h1, .n-v3-titre, .n-barre-titre button, .bs-entete [data-sq-repere], [data-sq-repere="spuce"], [data-sq-repere="segment"], [data-sq-repere="acase"], [data-sq-repere="vues"], [data-sq-repere="creer"], [data-sq-repere="recherche"], '
    + '.vrm-main [role="tab"], .vrm-main [role="radio"], .vrm-main .n-segmente-choix, .vrm-main [data-av3-tuile], .vrm-main [data-colis-onglet-choix], .vrm-main .n-fsc-fusion, .vrm-main .n-recherche, .vrm-main [data-na-creer]';
  const RANG = '.n-v4a-liste .n-ar-glisse, .n-v3-liste > .n-vt-rang, .n-v3-liste > .n-v3-ligne, .vg-ms-liste .vg-fil, .n-vtb-ligne, .n-tb-ligne';
  const S = window.__af = { O: [], D: [], C: [], os: null, vrai: null, choisi: null, places: {}, images: 0, attente: 0, etats: [] };
  const vu = (e) => {
    if (!e.getClientRects().length || e.closest('[hidden],.n-feuille,[role="dialog"],.n-ile-zone,.vrm-sr-only')) return null;
    const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom <= 0 || r.top >= innerHeight - 70 || r.left >= innerWidth || r.right <= 0) return null;
    for (let q = e; q && q !== document.documentElement; q = q.parentElement) { const c = getComputedStyle(q); if (parseFloat(c.opacity) < 0.05) return null; if (q === e && c.visibility === 'hidden') return null; if (q.classList.contains('vrm-attente-cache') && !q.closest('[data-attente-tot]')) return null; }
    return r;
  };
  const nom = (e) => (e.getAttribute('aria-label') || e.textContent || '').replace(/[\d\s.,:€%–—+·−-]+/g, ' ').trim().toLowerCase().slice(0, 26) || String(e.getAttribute('data-sq-repere') || e.className).slice(0, 24);
  const sq = (e) => e.closest('[data-squelette],[data-attente-suite],[data-n-attente],#vrm-demarrage');
  const ajoute = (l, x) => { if (l.length < 12 && !l.includes(x)) l.push(x); };
  S.raz = () => { S.O = []; S.D = []; S.C = []; S.os = null; S.vrai = null; S.places = {}; S.choisi = null; S.images = 0; S.attente = 0; S.etats = []; S.vide = 0; S.videDe = 0; };
  const tour = () => {
    try {
      S.images++;
      const dem = document.getElementById('vrm-demarrage'); const demVu = !!dem && dem.isConnected && getComputedStyle(dem).display !== 'none' && parseFloat(getComputedStyle(dem).opacity) > 0.5;
      const dans = (e) => (demVu ? !!e.closest('#vrm-demarrage') : !e.closest('#vrm-demarrage'));
      const os = [...document.querySelectorAll(OS)].filter(dans).map((e) => [e, vu(e)]).filter((x) => x[1]);
      const fixes = [...document.querySelectorAll(FIXES)].filter(dans).filter((e) => !(e.closest('[data-sq-repere]') && e.closest('[data-sq-repere]') !== e)).map((e) => [e, vu(e)]).filter((x) => x[1]);
      const at = document.querySelector('.vrm-attente'); const et = (demVu ? 'demarrage' : at ? at.getAttribute('data-attente') : 'sans') + (at && at.hasAttribute('data-attente-tot') ? '+tot' : ''); if (S.etats[S.etats.length - 1] !== et) S.etats.push(et);
      S.gris = os.length; if (os.length) S.attente++;
      // V : la page est là, son contenu non — ni forme grise, ni texte.
      if (!demVu && at && !os.length && (at.innerText || '').trim().length < 4) { S.videDe = S.videDe || performance.now(); S.vide = Math.max(S.vide || 0, Math.round(performance.now() - S.videDe)); } else S.videDe = 0;
      const defile = window.scrollY > 0 || (document.querySelector('.vrm-main') || {}).scrollTop > 0;   // défilé : la tête collante couvre la liste, exprès
      for (const [f, r] of defile ? [] : fixes) {
        const boite = sq(f);
        for (const [o, q] of os) {
          if (f.contains(o) || o.contains(f) || (boite && boite === sq(o))) continue;
          // le même bloc, l'un sous l'autre à la même place : ce n'est pas une superposition vue, seulement ce qui dépasse
          const w = Math.min(r.right, q.right) - Math.max(r.left, q.left), h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
          if (w > 4 && h > 3) { ajoute(S.O, `« ${nom(f)} » ${Math.round(r.top)}–${Math.round(r.bottom)} sous .${String(o.className).split(' ').slice(0, 2).join('.')} ${Math.round(q.top)}–${Math.round(q.bottom)}`); break; }
        }
      }
      const rang = {}; const ici = new Set();
      for (const [f, r] of fixes) {
        const n = (f.matches('h1, .n-v3-titre, [data-sq-repere="titre"]') ? 'titre ' : '') + nom(f); if (ici.has(n + Math.round(r.left / 8))) continue; ici.add(n + Math.round(r.left / 8));
        const k = n + '#' + (rang[n] = (rang[n] || 0) + 1), a = S.places[k], p = n.startsWith('titre ') ? [Math.round(r.left), Math.round(r.top + r.height / 2), 0] : [Math.round(r.left), Math.round(r.top), Math.round(r.height)];
        if (!a) S.places[k] = p; else if (Math.abs(a[0] - p[0]) > 2 || Math.abs(a[1] - p[1]) > 2 || Math.abs(a[2] - p[2]) > 2) { ajoute(S.D, `« ${k} » ${a} → ${p} (${et})`); S.places[k] = p; }
      }
      const on = fixes.filter(([f]) => f.matches('.fe-on, [aria-selected="true"], [aria-checked="true"], [aria-pressed="true"]')).map(([f]) => nom(f)).sort().join(' + ');
      if (on) { const ici2 = on.split(' + '); if (S.choisi && !S.choisi.split(' + ').every((x) => ici2.includes(x))) ajoute(S.C, `« ${S.choisi} » → « ${on} » (${et})`); S.choisi = on; }
      const o1 = [...document.querySelectorAll('[data-sq-repere="rangee"],[data-sq-repere="mrangee"],[data-squelette] .n-rangee,.vrm-main [data-n-attente] .n-rangee,.n-ar-os')].filter(dans).map(vu).filter(Boolean)[0];
      if (o1 && !defile) S.os = [Math.round(o1.top), Math.round(o1.height)];
      const v1 = [...document.querySelectorAll(RANG)].filter((e) => dans(e) && !sq(e)).map(vu).filter(Boolean)[0];
      if (v1 && !defile) S.vrai = [Math.round(v1.top), Math.round(v1.height)];
    } catch (e) { S.erreur = String(e); }
    // (1er janv.) La sonde mesure en DERNIER dans l'image : ce qui est PEINT. Redemandée d'ici, elle passait avant les recalages de l'écran (le rappel
    // d'image d'`AttenteSuite`) et lisait une place que personne ne voit. Aucune image n'est sautée : le message arrive avant l'image suivante.
    canal.port2.postMessage(0);
  };
  const canal = new MessageChannel(); canal.port1.onmessage = () => requestAnimationFrame(tour);
  requestAnimationFrame(tour);
}
// Les segments d'un écran posé : tout choix du haut de la page, dans l'ordre.
const segments = (pg) => pg.evaluate(() => {
  const vus = new Set(); const l = [];
  for (const e of document.querySelectorAll('.vrm-main [role="tab"], .vrm-main [role="radio"], .vrm-main .n-segmente-choix, .vrm-main [data-av3-tuile], .vrm-main [data-colis-onglet-choix]')) {
    const r = e.getBoundingClientRect(); if (!r.width || r.top > 420 || r.top < 0 || e.disabled || e.closest('[inert],.vrm-attente-cache,[hidden]')) continue;
    const n = (e.textContent || '').replace(/[\d\s.,:€%–—+·−-]+/g, ' ').trim(); if (!n || vus.has(n)) continue; vus.add(n);
    l.push({ n, on: e.matches('[aria-selected="true"], [aria-checked="true"], [aria-pressed="true"]') });
  }
  return l;
});
const toucher = (pg, n) => pg.evaluate((n) => {
  for (const e of document.querySelectorAll('.vrm-main [role="tab"], .vrm-main [role="radio"], .vrm-main .n-segmente-choix, .vrm-main [data-av3-tuile], .vrm-main [data-colis-onglet-choix]')) {
    if (!e.getBoundingClientRect().width || e.closest('[inert],.vrm-attente-cache')) continue;
    if ((e.textContent || '').replace(/[\d\s.,:€%–—+·−-]+/g, ' ').trim() === n) { window.__af.raz(); e.click(); return true; }
  } return false;
}, n);

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  let defauts = 0, cas = 0; const t0 = Date.now();
  if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
  const travail = LARGEURS.flatMap((W) => ECRANS.map((e) => [W, e]));
  const juger = async (W, ecran) => {
    const sorties = [];
    const o = await P.ouvrir(nav, { W, sombre: true, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 1, ls: { vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
    const pg = o.pg; pg.on('crash', () => console.log(`   ⚠️  ${W} ${ecran} : la page est tombée (mémoire ?)`)); let tenir = null; const file = [];
    const lacher = () => { tenir = null; file.splice(0).forEach((k) => k()); };
    try {
      await pg.route('**/rest/v1/**', async (r) => { if (tenir && tenir(decodeURIComponent(r.request().url()))) await new Promise((k) => file.push(k)); await r.fallback().catch(() => {}); });
      await pg.addInitScript(sonde);
      // Sans copie : l'index des copies retiré avant l'app, et la base de l'appareil fermée. Autre version : un script de démarrage qui ne
      // donne pas la forme des écrans (le cas de la capture de Julien : l'app du matin, le script de la veille).
      await pg.addInitScript(() => { try {
        if (sessionStorage.getItem('sans_copie')) { for (const k of Object.keys(localStorage)) if (/copie_|instantane/i.test(k)) localStorage.removeItem(k); indexedDB.open = () => { throw new Error('banc : sans copie'); }; }
        if (sessionStorage.getItem('vieux')) Object.defineProperty(window, '__vrmFormeEcran', { get: () => undefined, set: () => {} });
      } catch (_) {} });
      const tout = () => true, sansCoque = (u) => !/vinted_accounts|eq\.main|vrm_/.test(u);
      const images = (n) => pg.evaluate((n) => new Promise((ok) => { const t = () => (n-- > 0 ? requestAnimationFrame(t) : ok()); t(); }), n).catch(() => {});
      const pose = async () => {   // l'écran posé : ouvert, plus une forme grise à l'écran, plus rien ne bouge depuis 400 ms
        let av = '', stable = 0; const lim = Date.now() + Number(process.env.BANC_ATTENTE || 25000);
        while (Date.now() < lim && stable < 4) {
          await pg.waitForTimeout(100);
          const j = await pg.evaluate(() => { const a = document.querySelector('.vrm-attente'), S = window.__af; return JSON.stringify([!!a && !/^(attente|instantane)$/.test(a.dataset.attente) && !S.gris, S.places, S.vrai]); }).catch(() => '');
          stable = j === av && j.startsWith('[true') ? stable + 1 : 0; av = j;
        }
      };
      const lire = async (moment, seg) => {
        cas++; const m = await pg.evaluate(() => window.__af).catch(() => ({ O: [], D: [], C: [], etats: ['?'] }));
        const e = []; if (m.erreur) e.push('sonde ' + m.erreur);
        if (m.O.length) e.push('O ' + m.O.slice(0, 3).join(' | ')); if (m.D.length && !(RAPIDE && moment === 'copie')) e.push(`D(${m.D.length}) ` + m.D.slice(0, 4).join(' | ')); if (moment !== 'segment' && m.C.length) e.push('C ' + m.C.join(' | '));
        if (m.vide > 150) e.push(`V écran vide ${m.vide} ms`);
        if (moment !== 'neuf' && m.os && m.vrai && (Math.abs(m.os[0] - m.vrai[0]) > 8 || Math.abs(m.os[1] - m.vrai[1]) > 24)) e.push(`R gris ${m.os} ≠ vrai ${m.vrai}`);
        if (e.length) defauts++;
        sorties.push(`${e.length ? '❌' : '✅'} ${W} ${ecran}${seg ? ' › ' + seg : ''} · ${moment} [${m.etats.join(' → ')}]${e.length ? ' — ' + e.join(' ‖ ') : ''}`);
      };
      const capture = async (n) => { if (CAPTURES) await pg.screenshot({ path: path.join(CAPTURES, `${W}-${ecran}-${n.replace(/[^\wÀ-ÿ]+/g, '_')}.png`) }).catch(() => {}); };
      const pendant = async (n) => { await images(6); await capture(n + '-pendant'); lacher(); };
      // neuf
      tenir = sansCoque; await pg.goto(`http://localhost:${P.PORT}/?tab=${ecran}`, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('.vrm-attente', { timeout: 15000 }).catch(() => {}); await images(20);
      await pendant('neuf'); await pose(); await capture('neuf-pose'); if (MOMENTS.includes('neuf')) await lire('neuf');
      const segs = await segments(pg); const liste = segs.length ? [...segs.filter((s) => !s.on), ...segs.filter((s) => s.on).slice(0, 1)] : [{ n: '' }];
      // La copie d'abord (une fois par écran : elle se prend au repos), puis chaque segment ; un écran qui ne se souvient pas de son
      // segment n'est rouvert qu'une fois.
      const rouvrir = async (moment, n) => {
        await pg.evaluate(([c, v]) => { for (const [k, oui] of [['sans_copie', c], ['vieux', v]]) if (oui) sessionStorage.setItem(k, '1'); else sessionStorage.removeItem(k); }, [moment !== 'copie', moment === 'version']);
        if (moment === 'copie') await pg.waitForFunction(() => Object.keys(localStorage).some((k) => /^vrm_copie_index/.test(k)), null, { timeout: 7000 }).catch(() => {});
        tenir = sansCoque; await pg.reload({ waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('.vrm-attente', { timeout: 15000 }).catch(() => {}); await images(20);
        await pendant(n + '-' + moment); await pose(); await capture(n + '-' + moment + '-pose'); await lire(moment, n);
        return pg.evaluate((n) => !n || (window.__af.choisi || '').includes(n.toLowerCase().slice(0, 26)), n);
      };
      if (MOMENTS.includes('copie')) await rouvrir('copie', '');
      let souvenir = true, version = MOMENTS.includes('version') && W < 600;
      for (const s of liste) {
        if (s.n) { tenir = tout;
          let touche = await toucher(pg, s.n);
          // (1er janv.) « Déclarer » (Argent) est une PAGE, « ‹ » à la place des pilules (31 déc.) : revenu à l'écran de départ, le segment doit y être.
          if (!touche) { lacher(); await pg.goto(`http://localhost:${P.PORT}/?tab=${ecran}`, { waitUntil: 'domcontentloaded' }); await pose(); tenir = tout; touche = await toucher(pg, s.n); }
          if (!touche) { lacher(); defauts++; sorties.push(`❌ ${W} ${ecran} › ${s.n} · segment introuvable (écran pas posé ?)`); continue; } await pendant(s.n + '-segment'); await pose(); if (MOMENTS.includes('segment')) await lire('segment', s.n); }
        if (souvenir && MOMENTS.includes('rouvert')) souvenir = await rouvrir('rouvert', s.n);
        if (version) { version = false; await rouvrir('version', s.n); }
      }
    } catch (e) { defauts++; sorties.push(`❌ ${W} ${ecran} · le banc n'a pas fini : ${String(e.message || e).slice(0, 200)}`); } finally { lacher(); await o.ctx.close().catch(() => {}); }
    console.log(sorties.join('\n'));
  };
  await Promise.all(Array.from({ length: PAR }, async () => { while (travail.length) { const [W, e] = travail.shift(); await Promise.race([juger(W, e), new Promise((r) => setTimeout(() => r('trop long'), 420000).unref())]).then((r) => { if (r) { defauts++; console.log(`❌ ${W} ${e} · arrêté après 7 min (navigateur bloqué ?)`); } }); } }));
  await nav.close().catch(() => {}); P.srv.close();
  console.log(`${defauts ? '❌' : '✅'} attente-fixe : ${defauts} cas en défaut sur ${cas} (${Math.round((Date.now() - t0) / 1000)} s)`);
  process.exit(defauts ? 1 : 0);
})();
