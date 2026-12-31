// ═════════════════════════════════════════════════════════════════════════════
//  BANC « L'APP EST FLUIDE » (30 déc. 2026, lot v18-fluide)
//
//  Julien, la veille du lancement : « tout beaucoup plus vite, l'application bien découpée… beaucoup plus fluide. On doit
//  avoir des chargements beaucoup mieux. Des visuels beaucoup mieux. »
//  Ce banc mesure la VITESSE PERÇUE, sur la base de démonstration INVENTÉE (`_base-demo-v4`), réponses retenues BANC_LENT ms :
//    F1 · CLS par écran (PerformanceObserver `layout-shift`, fenêtres de session de 5 s / 1 s comme Chrome, sans geste) — les
//         5 onglets du niveau 1 et Réglages, à 390 (tactile, CPU ×4) et à 1512 ; seuil CLS < 0,05 ;
//    F2 · premier rendu d'un changement d'onglet : du toucher (`pointerdown`, son horodatage) à la première image où l'écran
//         montré n'est plus le même (`[data-attente-ecran]` visible change), écran DÉJÀ ouvert une fois ou non ; seuil < 100 ms
//         (médiane des touchers, à la vitesse de la machine : CPU_F2=1 ; CPU_F2=4 pour les conditions dures) ;
//    F3 · la forme du squelette = la forme de l'écran : à la première image où le contenu remplace le squelette, le titre et
//         les 6 premiers repères de texte (`h1`, en-têtes de groupe, rangées) ne bougent pas de plus de 4 px pendant les 2 s qui
//         suivent (le squelette leur a gardé leur place) ;
//    F4 · aucune erreur de page (dont « ResizeObserver loop »).
//  Une ligne par défaut, code de sortie 1. Un banc ne meurt pas, il rapporte.
//
//    node scripts/bancs/app-fluidite.cjs   (BANC_DIST=<dist> · LARGEURS=390,1512 · ECRANS=journee,…,settings · CPU=4 ·
//      BANC_LENT=150 · THEME=sombre|clair · CAPTURES=<dossier> · VIDEO=<dossier> · SEUL=F1|F2|F3 · CPU_F2=1 · DETAIL_F2=1)
//  Garde réseau : rien ne sort (design-passe.cjs sert la base et refuse tout hôte réel).
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
if (!process.env.BANC_LENT) process.env.BANC_LENT = '150';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const ECRANS = String(process.env.ECRANS || 'journee,annonces,ventes,achats,compta,settings').split(',').filter(Boolean);
const CPU = Number(process.env.CPU || 4);
// F2 se juge à la vitesse de CETTE machine (CPU_F2=1) : 100 ms est un seuil de ressenti, il ne se divise pas ; un téléphone récent
// est plus rapide qu'un cœur de ce conteneur. CPU_F2=4 le rejoue en conditions dures (rapporté, mêmes seuils).
const CPU_F2 = Number(process.env.CPU_F2 || 1);
const SOMBRE = process.env.THEME !== 'clair';
const CAPTURES = process.env.CAPTURES || '';
const VIDEO = process.env.VIDEO || '';
const SEUL = process.env.SEUL || '';
const SEUIL_CLS = 0.05, SEUIL_PASSAGE = 100, SEUIL_SAUT = 4;
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};

// ── Dans la page, dès le premier octet : le CLS en fenêtres de session, les gestes, les repères du premier écran. ──
function sonde() {
  const S = window.__af = { cls: 0, fen: 0, debut: 0, dernier: 0, sauts: [], geste: false, reperes: {}, bouges: [], contenu: null };
  for (const ev of ['pointerdown', 'keydown', 'wheel']) addEventListener(ev, () => { S.geste = true; }, true);
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        if (e.hadRecentInput || S.geste) continue;
        if (S.fen && e.startTime - S.dernier < 1000 && e.startTime - S.debut < 5000) S.fen += e.value; else { S.fen = e.value; S.debut = e.startTime; }
        S.dernier = e.startTime; S.cls = Math.max(S.cls, S.fen);
        if (S.sauts.length < 8 && e.value > 0.002) {
          const src = (e.sources || []).slice(0, 2).map((s) => { const n = s.node; const nom = n && n.nodeType === 1 ? (n.tagName.toLowerCase() + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) : (n ? '#texte' : '?'); return `${nom} ${Math.round(s.previousRect.y)}→${Math.round(s.currentRect.y)}${s.previousRect.height !== s.currentRect.height ? ` h${Math.round(s.previousRect.height)}→${Math.round(s.currentRect.height)}` : ''}`; }).join(', ');
          S.sauts.push(`${Math.round(e.startTime)} ms +${e.value.toFixed(3)} ${src}`);
        }
      }
    }).observe({ type: 'layout-shift', buffered: true });
  } catch (_) {}
  // F3 : quand le squelette s'en va (plus aucun `[data-squelette]` / `[data-demarrage-attente]` / démarrage visible), on note la place
  // des repères ; ils ne doivent plus bouger pendant 2 s.
  const vu = (e) => { if (!e.getClientRects().length || e.closest('[hidden],.vrm-attente-cache,[aria-hidden="true"],.n-feuille,[role="dialog"],.n-ile-zone')) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.top < innerHeight - 90 && r.bottom > 0; };
  const enAttente = () => { const d = document.getElementById('vrm-demarrage'); if (d && d.isConnected && getComputedStyle(d).display !== 'none' && parseFloat(getComputedStyle(d).opacity) > 0.05) return true; return [...document.querySelectorAll('[data-squelette],[data-demarrage-attente]')].some((e) => e.getClientRects().length && !e.closest('[hidden],.vrm-attente-cache')); };
  const reperes = () => { const out = {}; const rg = {}; const l = [...document.querySelectorAll('.vrm-main h1, .vrm-main .n-groupe-entete, .vrm-main .n-groupe-titre, .vrm-main [role="heading"], .vrm-main .n-rangee, .vrm-main .n-v3-ligne, .vrm-main .n-v4-gros, .vrm-main .n-v4-lab')].filter(vu).slice(0, 7);
    for (const e of l) { const k = (e.tagName + '.' + (typeof e.className === 'string' ? e.className.split(/\s+/)[0] : '')); const i = (rg[k] = (rg[k] || 0) + 1); const r = e.getBoundingClientRect(); out[k + '#' + i] = { y: Math.round(r.top), h: Math.round(r.height) }; } return out; };
  let attendu = true;
  const tour = () => {
    const t = performance.now();
    try {
      if (S.geste) return;
      if (attendu) { if (!enAttente() && document.querySelector('.vrm-main')) { attendu = false; S.contenu = Math.round(t); S.reperes = reperes(); } }
      else if (t - S.contenu < 2000) { const m = reperes(); for (const [k, p] of Object.entries(m)) { const a = S.reperes[k]; if (!a) continue; const d = Math.max(Math.abs(a.y - p.y), Math.abs(a.h - p.h)); if (d > 4 && S.bouges.length < 6) { S.bouges.push(`${Math.round(t - S.contenu)} ms ${k} y${a.y}→${p.y} h${a.h}→${p.h}`); S.reperes[k] = p; } } }
      else return;
    } catch (_) {}
    requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  const URL = (t) => `${process.env.BANC_URL || `http://localhost:${P.PORT}`}/?tab=${t}`;
  let defauts = 0;
  const tableau = [];
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts++; };
  if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
  const ouvrir = async (W, extra = {}) => {
    const o = await P.ouvrir(nav, { W, sombre: SOMBRE, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: W < 600 ? 2 : 1,
      contexte: W < 600 ? { userAgent: IPHONE.userAgent } : {}, video: extra.video || '',
      ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
    const s = await o.ctx.newCDPSession(o.pg);
    if (W < 600) await s.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34, left: 0, right: 0 } }).catch(() => {});
    await o.pg.addInitScript(sonde);
    return { ...o, s };
  };
  try {
    for (const W of LARGEURS) {
      const cpu = W < 600 ? CPU : Math.max(1, Math.round(CPU / 2));
      // ── F1 + F3 + F4 : chaque écran ouvert à froid (l'app a déjà tourné une fois : la copie d'écran peut être montrée). ──
      if (!SEUL || SEUL === 'F1' || SEUL === 'F3') for (const ecran of ECRANS) {
        const o = await ouvrir(W);
        const T = `${ecran} · ${W}`;
        try {
          await o.pg.goto(URL(ecran), { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(5000);   // une première ouverture (copies, morceaux en cache)
          await o.s.send('Emulation.setCPUThrottlingRate', { rate: cpu });
          await o.pg.goto(URL(ecran), { waitUntil: 'commit' });
          await o.pg.waitForTimeout(9000);
          await o.s.send('Emulation.setCPUThrottlingRate', { rate: 1 });
          const m = await o.pg.evaluate(() => window.__af);
          if (CAPTURES) await o.pg.screenshot({ path: path.join(CAPTURES, `${ecran}-${W}.png`) }).catch(() => {});
          const ligne = { ecran, W, cls: m.cls, contenu: m.contenu };
          tableau.push(ligne);
          console.log(`   ⏱  ${T} : CLS ${m.cls.toFixed(3)} · contenu à ${m.contenu ?? '—'} ms`);
          if (!SEUL || SEUL === 'F1') dire(m.cls < SEUIL_CLS, `${T} · F1 CLS ${m.cls.toFixed(3)} < ${SEUIL_CLS}${m.cls >= SEUIL_CLS ? ' — ' + m.sauts.join(' | ') : ''}`);
          if (!SEUL || SEUL === 'F3') dire(m.contenu != null && !m.bouges.length, `${T} · F3 squelette → contenu sans saut${m.contenu == null ? ' — contenu jamais montré' : m.bouges.length ? ' — ' + m.bouges.join(' | ') : ''}`);
          const erreurs = o.erreurs.filter((x) => !/access control checks|net::ERR_|Failed to fetch|Load failed/.test(String(x)));
          dire(!erreurs.length, `${T} · F4 aucune erreur de page${erreurs.length ? ' — ' + erreurs.slice(0, 2).map((x) => x.slice(0, 160)).join(' | ') : ''}`);
        } catch (e) { dire(false, `${T} · le banc a échoué : ${String(e && e.message || e).slice(0, 160)}`); }
        await o.ctx.close().catch(() => {});
      }
      // ── F2 : changer d'onglet, toucher par toucher (deux tours : le 2e revient sur des écrans déjà vus). ──
      if (!SEUL || SEUL === 'F2') {
        const o = await ouvrir(W, { video: VIDEO ? path.join(VIDEO, String(W)) : '' });
        try {
          await o.pg.goto(URL('journee'), { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(8000);
          const barre = W < 600 ? '[data-n-onglets]' : '[data-n-laterale]';
          await o.pg.waitForTimeout(5000);
          await o.s.send('Emulation.setCPUThrottlingRate', { rate: CPU_F2 });
          const temps = [], tour = [];
          // Chaque toucher vise l'entrée qui SUIT l'entrée allumée dans la barre montrée (le niveau 1, puis celle d'un espace) :
          // les gestes de quelqu'un qui passe d'onglet en onglet. NB_PASSAGES touchers (défaut 10 : chaque écran vu deux fois).
          for (let i = 0; i < Number(process.env.NB_PASSAGES || 10); i++) {
            const id = await o.pg.evaluate((barre) => { const l = [...document.querySelectorAll(`${barre} [data-nav-entree]`)].filter((e) => e.getClientRects().length && !e.closest('[hidden]'));
              const ids = [...new Set(l.map((e) => e.getAttribute('data-nav-entree')))]; const a = l.find((e) => e.getAttribute('aria-current') === 'page'); const k = a ? ids.indexOf(a.getAttribute('data-nav-entree')) : -1; return ids.length ? ids[(k + 1) % ids.length] : null; }, barre).catch(() => null);
            if (!id) break;
            tour.push(id);
            await o.pg.evaluate(() => {
              const sig = () => [...document.querySelectorAll('.vrm-main [data-attente-ecran]')].filter((e) => e.getClientRects().length && !e.closest('[hidden],[data-ecran-cache]')).map((e) => e.getAttribute('data-attente-ecran')).join(',') + '|' + ((document.querySelector('.vrm-main h1') || {}).textContent || '') + '|' + [...document.querySelectorAll('[data-apercu-instant]')].map((e) => e.getAttribute('data-apercu-instant')).join(',');
              const S = window.__pa = { t0: null, ms: null, ev: 0, avant: sig() };
              // L'image qui SUIT le toucher (Event Timing : du toucher à la peinture d'après ses gestionnaires) : un écran posé dans le
              // gestionnaire n'est vu qu'à cette peinture (style, mise en page, peinture comprises, ce que rAF ne voit pas).
              if (!window.__paObs) { window.__paObs = true; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (window.__pa && window.__pa.t0 != null && /^(pointerdown|pointerup|click|touchstart|touchend)$/.test(e.name) && e.startTime >= window.__pa.t0 - 2) window.__pa.ev = Math.max(window.__pa.ev, e.duration); }).observe({ type: 'event', durationThreshold: 16, buffered: false }); } catch (_) {} }
              addEventListener('pointerdown', (e) => { if (S.t0 == null) { S.t0 = e.timeStamp; const f = () => { if (sig() !== S.avant) { S.ms = performance.now() - S.t0; return; } if (performance.now() - S.t0 < 6000) requestAnimationFrame(f); }; requestAnimationFrame(f); } }, { capture: true, once: true });
            });
            // Au téléphone, un vrai toucher (`tap` : touchstart/touchend, aucun survol) ; à l'ordinateur, la souris (survol compris).
            const cible = o.pg.locator(`${barre} [data-nav-entree="${id}"]`).first();
            await (W < 600 ? cible.tap({ timeout: 5000 }) : cible.click({ timeout: 5000 })).catch(() => {});
            await o.pg.waitForTimeout(3000);
            // Premier rendu = la plus tardive de : l'image où l'écran montré change (rAF), la peinture qui suit le toucher.
            const ms = await o.pg.evaluate(() => window.__pa && window.__pa.ms != null ? Math.max(window.__pa.ms, window.__pa.ev || 0) : null);
            temps.push(ms == null ? null : Math.round(ms));
            if (process.env.DETAIL_F2) console.log('     ', id, JSON.stringify(await o.pg.evaluate(() => window.__pa && { image: Math.round(window.__pa.ms), peinture: window.__pa.ev, sig: window.__pa.avant.slice(0, 60) })));
          }
          await o.s.send('Emulation.setCPUThrottlingRate', { rate: 1 });
          const vals = temps.filter((x) => x != null).sort((a, b) => a - b);
          const med = vals.length ? vals[Math.floor(vals.length / 2)] : null;
          tableau.push({ ecran: 'passage', W, ms: temps });
          console.log(`   ⏱  passages · ${W} (${tour.join(' → ')}) : ${temps.join(' · ')} ms`);
          dire(med != null && med < SEUIL_PASSAGE && temps.every((x) => x != null), `passage d'onglet · ${W} · F2 médiane ${med ?? '—'} ms (CPU ×${CPU_F2}) < ${SEUIL_PASSAGE} (pire ${vals.length ? vals[vals.length - 1] : '—'} ms${temps.some((x) => x == null) ? ', un toucher sans nouvel écran' : ''})`);
        } catch (e) { dire(false, `passage · ${W} · le banc a échoué : ${String(e && e.message || e).slice(0, 160)}`); }
        await o.ctx.close().catch(() => {});
      }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  if (process.env.SORTIE_JSON) fs.writeFileSync(process.env.SORTIE_JSON, JSON.stringify(tableau, null, 1));
  console.log(`\n${defauts ? '❌' : '✅'} app-fluidite : ${defauts} défaut(s) (${LARGEURS.join(' et ')}, ${SOMBRE ? 'sombre' : 'clair'}, CPU ×${CPU}, base +${process.env.BANC_LENT} ms)`);
  process.exit(defauts ? 1 : 0);
})();
