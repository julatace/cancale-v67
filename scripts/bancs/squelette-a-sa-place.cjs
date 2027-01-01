// ═════════════════════════════════════════════════════════════════════════════
//  BANC « CHAQUE BLOC GRIS EST À LA PLACE DE SON VRAI BLOC » (17 déc. 2026, lot squelette-entete)
//
//  Coordination du 17 déc. : le squelette de Ventes dessinait une grille de 2 × 2 cases et un bouton de 0,6 à 1,5 s, puis l'écran
//  vrai arrivait avec une autre forme (les pilules des sites, la rangée des onglets d'état, « Imprimer », la liste) : un saut.
//  Chaque forme grise doit être la forme de l'écran vrai.
//
//  390 px tactile, sombre, vrai design (`BANC_DESIGN_V2=defaut`), processeur ×4, base de démonstration INVENTÉE (`_base-demo-v4`),
//  réponses retenues BANC_LENT ms. Dans la page, à chaque image jusqu'à 3,5 s : chaque bloc gris (`data-sq-repere`, celui peint
//  avant l'app dans index.html ou celui de l'app, src/Squelette.jsx) — son nom, son rang, sa boîte. Puis l'écran vrai (à 3 s, ou
//  dès qu'il est là, au plus BANC_ATTENTE ms) : la boîte du bloc vrai du même nom au même rang.
//    S1 · à 0,8 s : chaque bloc gris montré recouvre son bloc vrai à ± 4 px (les 4 bords ; un trait de texte : DANS son bloc vrai,
//         même bord gauche ; une rangée de pilules à nombres : même gauche, même haut, même bas) ;
//    S2 · même règle pour TOUT bloc gris vu entre la première image et l'arrivée de l'écran (aucun autre dessin passager) ;
//    S3 · le squelette porte les blocs qui font la forme de l'écran (`REQUIS`) : un squelette sans eux est une forme générique.
//  (26 déc.) Deux visites : « neuf » (rien de noté sur l'appareil) puis « revenu ». La tête (« ‹ », « ⋯ », titre, « ? », ronds) est jugée aussi ;
//  un bloc gris sans bloc vrai connu est un défaut. Écrans d'un site : une seule forme (public/demarrage-titres.js `formes`).
//  Rouge sur le code d'avant (Ventes et Achats : quatre cases 2 × 2 au lieu d'une rangée d'onglets ; Annonces : pas la recherche).
//
//    node scripts/bancs/squelette-a-sa-place.cjs   (BANC_DIST=<dist> · ONGLETS=ventes,annonces,achats,journee · CPU=4 ·
//      BANC_LENT=150 · CAPTURES=<dossier> : 0,8 s et 3 s · DETAIL=1 : toutes les boîtes)
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
if (!process.env.BANC_LENT) process.env.BANC_LENT = '150';
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const ONGLETS = String(process.env.ONGLETS || 'ventes,annonces,achats,messages,favoris,journee').split(',').filter(Boolean);
const CPU = Number(process.env.CPU || 4);
const ATTENTE = Number(process.env.BANC_ATTENTE || 12000);
const CAPTURES = process.env.CAPTURES || '';
const DETAIL = !!process.env.DETAIL;
const TOL = 4;
const CLAIR = !!process.env.CLAIR;

// Le bloc vrai de chaque nom (390, vrai design), par écran d'abord, sinon commun. Un nom absent d'ici est un DÉFAUT (un bloc gris qu'on ne
// sait pas comparer ne doit pas passer en silence) sauf `sansNom` (un os sans repère n'est pas relevé).
const COMMUN = {
  espretour: '[data-esp-retour]', espplus: '[data-esp-plus]', titre: '.n-v3-titre, .n-v3-titre-dessous', aide: '.n-v3-tete .vrm-aide-bouton svg',
  rond: '.n-v3-tete .n-barre-droite button',
};
const VRAI = {
  ventes: { statuts: '.stc-b .stc-defile', spuce: '.stc-b .stc-defile > .n-fsc-fusion, .stc-b .stc-puce', filtre: '.vq-toutes', plein: '.n-v4-plein', lab: '.n-v4-lab',
    rangee: '.n-v3-liste > .n-vt-rang', vignette: '.n-vt-rang .n-v3-vignette', rtitre: '.n-vt-rang .n-v3-ligne-titre' },
  annonces: { recherche: '.n-eg-recherche > .n-recherche', rfiltre: '.n-af-filtrer', creer: '[data-na-creer="annonces"]', spuce: '.n-fsc-fusion', segment: '[data-eg-tete-v3] .n-segmente-choix', ens: '.ens-bande', ranger: '.ens-ranger', tri: '.n-af-tri',
    rangee: '.n-v4a-liste .n-ar-glisse', vignette: '.n-ar-glisse .n-ar-photo', rtitre: '.n-ar-glisse .n-ar-titre', rsous: '.n-ar-glisse .n-ar-meta' },
  achats: { abande: '.dpb', acarte: '.apt-geo, [data-apt-geo]', acase: '[data-av3-tuile]', afiltre: '[data-achats-filtres-ouvrir]', rangee: '.apt-colis, .av3-tel [data-apt-colis]' },
  messages: { alertes: '.vrm-main .n-groupe-carte', vues: '.vg-ms-vues .n-segmente-choix', mrangee: '.vg-ms-liste .vg-fil' },
  // (1er janv.) L'écran du 31 déc. : l'état, la recherche. La ligne des alertes n'est dessinée en haut que si elle y était (elle est au pied sinon) : pas exigée, comparée quand elle est là.
  favoris: { alertes: '.vrm-main .n-groupe-carte', fetat: '.vfi-etat', fcherche: '.vfi-cherche > :first-child' },
  journee: { lab: '.n-v4-lab', gros: '.n-v4-gros', sous: '.n-v4-heros .n-v4-sous', graphe: '.n-v4-graphe', plein: '.n-v4-plein', jcreer: '[data-na-creer]', case: '.n-v4-duo > *', photo: '.n-v4-photos > *', indseg: '.n-v4-ind-seg' },
};
// Un trait de texte (sa largeur suit le texte lu) : DANS son bloc vrai, même bord gauche. Les autres : les quatre bords.
const TEXTE = new Set(['lab', 'gros', 'sous', 'filtre', 'rtitre', 'rsous', 'titre']);
// Un bouton dont la surface touchable (44) déborde de son dessin : mêmes bords gauche et droit, même milieu.
const CENTRE = new Set(['tri', 'jcreer']);
// La rangée défilante de Ventes (sa longueur dépasse l'écran) : même bord gauche, même haut, même bas.
const LIGNE = new Set(['statuts']);
// Ce dont la place dépend des DONNÉES (un groupe daté, un colis pressé en tête) : jugé à la visite « revenu » (l'appareil a vu l'écran
// une fois, src/attente/formesVues.js), pas à la toute première. Les boutons, les titres et les onglets sont jugés aux DEUX visites.
const DES_DONNEES = new Set(['rangee', 'vignette', 'rtitre', 'rsous', 'mrangee', 'lab',
  'acarte',   // (1er janv.) la carte des relais n'existe que si un colis a un point situé
  'fetat', 'fcherche']);   // (1er janv.) Favoris : sous la ligne des alertes, en haut seulement quand elle en compte une
const TETE = ['espretour', 'espplus', 'titre', 'rond'];
const REQUIS = {
  ventes: [...TETE, 'aide', 'statuts', 'spuce', 'filtre', 'plein', 'rangee', 'vignette'],
  annonces: [...TETE, 'aide', 'recherche', 'rfiltre', 'creer', 'segment', 'ens', 'ranger', 'tri', 'rangee', 'vignette'],
  achats: [...TETE, 'aide', 'abande', 'acarte', 'acase', 'afiltre', 'rangee'],
  messages: [...TETE, 'alertes', 'vues', 'mrangee'],
  favoris: [...TETE, 'fetat', 'fcherche'],
  journee: ['lab', 'gros', 'graphe', 'plein', 'jcreer', 'case', 'photo'],
};

function sonde() {
  const t0 = performance.now();
  const S = window.__sq = { vus: {}, a08: null, premier: null, images: 0 };
  const boite = (r) => [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
  const tour = () => {
    const t = Math.round(performance.now() - t0); S.images++;
    try {
      const rg = {}; const ici = {};
      for (const e of document.querySelectorAll('[data-sq-repere]')) {
        if (!e.getClientRects().length || e.closest('[hidden],.vrm-attente-cache')) continue;
        const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.top >= innerHeight - 60 || r.bottom <= 0) continue;
        const cs = getComputedStyle(e); if (cs.visibility === 'hidden') continue;
        let op = 1; for (let q = e; q && q !== document.documentElement; q = q.parentElement) op *= parseFloat(getComputedStyle(q).opacity); if (op < 0.05) continue;
        const src = e.closest('#vrm-demarrage') ? 'avant-app' : 'app';
        const n = e.getAttribute('data-sq-repere'); const k = src + '|' + n + '#' + (rg[src + n] = (rg[src + n] || 0) + 1);
        const b = boite(r); ici[k] = b;
        const l = S.vus[k] || (S.vus[k] = []); const s = b.join(','); if (!l.some((x) => x.s === s)) l.push({ s, b, t });
      }
      if (Object.keys(ici).length && S.premier == null) S.premier = t;
      if (S.a08 == null && t >= 800) S.a08 = { t, blocs: ici };
    } catch (_) {}
    if (t < 3500) requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  let defauts = 0;
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts++; };
  if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
  try {
    for (const onglet of ONGLETS) {
      const o = await P.ouvrir(nav, { W: 390, sombre: !CLAIR, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 2,
        ls: { vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }),
          // Un vendeur d'UN compte (la base du banc) : l'app le note au démarrage. « Pas encore su », la puce « Tous ⌄ » est réservée (src/natif/FiltrePlateformes.jsx).
          vrm_comptes_lies: JSON.stringify({ uids: ['1'] }) } });
      try {
        await o.pg.setViewportSize({ width: 390, height: 844 });
        const s = await o.ctx.newCDPSession(o.pg);
        await o.pg.addInitScript(sonde);
        for (const visite of onglet === 'journee' ? ['neuf'] : ['neuf', 'revenu']) {
          await s.send('Emulation.setCPUThrottlingRate', { rate: CPU });
          const tNav = Date.now();
          await o.pg.goto(`http://localhost:${P.PORT}/?tab=${onglet}`, { waitUntil: 'commit' });
          const attendre = async (ms) => { const r = ms - (Date.now() - tNav); if (r > 0) await o.pg.waitForTimeout(r); };
          await attendre(800); if (CAPTURES) await o.pg.screenshot({ path: path.join(CAPTURES, `${onglet}-${visite}-0800.png`) }).catch(() => {});
          await attendre(3600);
          await s.send('Emulation.setCPUThrottlingRate', { rate: 1 });
          // L'écran vrai : à 3 s, ou dès que ses blocs requis sont là (au plus ATTENTE ms) — le squelette parti.
          const lireVrai = () => o.pg.evaluate(([VRAI]) => {
            const out = {};
            for (const [n, sel] of Object.entries(VRAI)) {
              out[n] = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length && !e.closest('[data-squelette],#vrm-demarrage,.vrm-attente-cache,[hidden]'))
                .map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; })
                .filter((b) => b[1] < innerHeight - 60);
            }
            out.__sq = !!document.querySelector('[data-squelette]') || (() => { const d = document.getElementById('vrm-demarrage'); return !!d && getComputedStyle(d).display !== 'none'; })();
            return out;
          }, [{ ...COMMUN, ...VRAI[onglet] }]);
          let vrai = await lireVrai();
          while ((vrai.__sq || !(REQUIS[onglet] || []).every((n) => vrai[n] && vrai[n].length)) && Date.now() - tNav < ATTENTE) { await o.pg.waitForTimeout(250); vrai = await lireVrai(); }
          // L'écran POSÉ : la même mesure deux fois de suite (une seconde) — une ligne « Identique à… » lue en dernier grandit sa carte.
          for (let av = ''; Date.now() - tNav < ATTENTE;) { const j = JSON.stringify(vrai); if (j === av) break; av = j; await o.pg.waitForTimeout(1000); vrai = await lireVrai(); }
          if (CAPTURES) await o.pg.screenshot({ path: path.join(CAPTURES, `${onglet}-${visite}-3000.png`) }).catch(() => {});
          const m = await o.pg.evaluate(() => window.__sq);
          const T = `${onglet} · ${visite} · 390 ${CLAIR ? 'clair' : 'sombre'}`;
          console.log(`   ⏱  ${T} : premier bloc gris ${m.premier ?? '—'} ms · ${Object.keys(m.vus).length} blocs gris · ${m.images} images · à 0,8 s : ${m.a08 ? Object.keys(m.a08.blocs).length + ' blocs' : '—'}`);
          if (DETAIL) { for (const [k, l] of Object.entries(m.vus)) console.log(`      gris ${k} : ${l.map((x) => `${x.s} (${x.t} ms)`).join(' → ')}`); for (const [n, l] of Object.entries(vrai)) if (Array.isArray(l) && l.length) console.log(`      vrai ${n} : ${l.slice(0, 6).map((b) => b.join(',')).join(' | ')}`); }
          const juger = (k, b) => {
            const nom = k.split('|')[1].split('#')[0], rang = Number(k.split('#')[1]);
            if (!{ ...COMMUN, ...VRAI[onglet] }[nom]) return `${k} : aucun bloc vrai connu pour « ${nom} »`;
            if (visite === 'neuf' && DES_DONNEES.has(nom) && onglet !== 'journee') return null;
            const v = (vrai[nom] || [])[rang - 1];
            if (!v) return `${k} ${b.join(',')} : aucun bloc vrai « ${nom} » n° ${rang}`;
            const [x, y, w, h] = b, [X, Y, W, H] = v;
            const ok = LIGNE.has(nom) ? Math.abs(x - X) <= TOL && Math.abs(y - Y) <= TOL && Math.abs(y + h - Y - H) <= TOL
              : CENTRE.has(nom) ? Math.abs(x - X) <= TOL && Math.abs(x + w - X - W) <= TOL && Math.abs(y + h / 2 - Y - H / 2) <= TOL
              : TEXTE.has(nom)
              ? Math.abs(x - X) <= TOL && y >= Y - TOL && y + h <= Y + H + TOL && x + w <= X + W + TOL
              : Math.abs(x - X) <= TOL && Math.abs(y - Y) <= TOL && Math.abs(x + w - X - W) <= TOL && Math.abs(y + h - Y - H) <= TOL;
            return ok ? null : `${k} gris ${b.join(',')} ≠ vrai ${v.join(',')}`;
          };
          if (!m.premier) { dire(false, `${T} · aucun bloc gris vu en 3,5 s (squelette pas montré, ou sans repères) — rien à juger`); continue; }
          const e08 = m.a08 ? Object.entries(m.a08.blocs).map(([k, b]) => juger(k, b)).filter(Boolean) : [];
          if (m.a08 && Object.keys(m.a08.blocs).length) dire(!e08.length, `${T} · S1 à 0,8 s chaque bloc gris recouvre son bloc vrai (± ${TOL} px)${e08.length ? ' — ' + e08.slice(0, 6).join(' | ') : ''}`);
          else console.log(`   ·  ${T} · S1 rien de gris à 0,8 s (l'écran est déjà là)`);
          const eTous = []; for (const [k, l] of Object.entries(m.vus)) for (const x of l) { const e = juger(k, x.b); if (e) eTous.push(`${e} (${x.t} ms)`); }
          dire(!eTous.length, `${T} · S2 tout bloc gris vu avant l'écran recouvre son bloc vrai${eTous.length ? ' — ' + eTous.slice(0, 6).join(' | ') + (eTous.length > 6 ? ` … (${eTous.length})` : '') : ''}`);
          const noms = new Set(Object.keys(m.vus).map((k) => k.split('|')[1].split('#')[0]));
          const manque = (REQUIS[onglet] || []).filter((n) => !noms.has(n) && !(n === 'acarte' && visite === 'neuf'));   // jamais vue : rien n'est tenu (src/attente/formesVues.js)
          dire(!manque.length, `${T} · S3 le squelette porte la forme de l'écran${manque.length ? ' — il manque : ' + manque.join(', ') : ''}`);
          // L'écran posé au repos note la place de ses rangées (App.jsx, 3,5 s puis 9 s) : la visite suivante la relit.
          if (visite === 'neuf' && VRAI[onglet] && onglet !== 'favoris' && onglet !== 'journee') await o.pg.waitForFunction((t) => { try { return !!JSON.parse(localStorage.getItem('vrm_formes_vues') || '{}')[t]; } catch (_) { return false; } }, onglet, { timeout: 14000 }).catch(() => console.log('   ·  la place des rangées n’a pas été notée'));
        }
      } finally { await o.ctx.close().catch(() => {}); }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(defauts ? `❌ squelette-a-sa-place : ${defauts} défaut(s)` : '✅ squelette-a-sa-place : chaque bloc gris est à la place de son bloc vrai');
  process.exit(defauts ? 1 : 0);
})();
