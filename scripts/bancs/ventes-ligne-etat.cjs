// ════════════════════════════════════════════════════════════════════════════
//  VENTES : PAS DE TROU SOUS « IMPRIMER » (12 déc., ventes-ligne-etat)
//  Capture de Julien (390 px) : une bande vide de ~56 px entre « Imprimer N bordereaux » et « À envoyer · N ». C'était la
//  ligne d'état de Ventes (`LigneEtatVentes`, src/natif/ecrans/Ventes.jsx) qui gardait 44 + 12 px réservés même sans rien à
//  dire. Une place vide réservée ressemble à une panne : elle se REFERME (`data-vn-ligne-etat="vide"`, hauteur 0).
//  La VRAIE app (`dist`), la base de démonstration INVENTÉE (`_base-demo-v4`, rien de réel). Vues : 390 sombre/clair,
//  1512 sombre/clair (VUES=…). On juge par la GÉOMÉTRIE et des attributs, jamais un libellé :
//    L1 · rien à dire (aucun incident `vrm_fraicheur`, aucune vente « à confirmer ») : la ligne est « vide » et sa hauteur est 0 ;
//    L2 · l'écart bouton « Imprimer » → 1er titre de section n'excède pas l'espacement NORMAL entre deux groupes du même écran
//         (cases → bouton, liste → titre de section suivant ; le plus grand) ;
//    L3 · quelque chose à dire (un incident « ventes » dans `vrm_fraicheur`) : la ligne parle (« pleine », ≥ 40 px, la date
//         `data-vn-perime` posée) — refermer le vide ne cache jamais une alerte.
//  MUTATION=1 : la place réservée remise dans la page (l'ancienne règle) ⇒ L1/L2 doivent être ROUGES.
//    node scripts/bancs/ventes-ligne-etat.cjs   (BANC_DIST=<dist> · VUES=390-sombre,… · BANC_CAPTURES=<dossier>)
//  Captures à REGARDER (§6.2). Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const CAPT = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');
fs.mkdirSync(CAPT, { recursive: true });
const VUES = String(process.env.VUES || '390-sombre,390-clair,1512-sombre,1512-clair').split(',').filter(Boolean);
const MUTATION = process.env.MUTATION === '1';

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + d : '')); };

function base(parle) {
  const b = fabriquerDemo();
  b.rows = b.rows.filter((r) => r.id !== 'vrm_fraicheur');
  const LE = Date.now() - 9 * 864e5;
  b.rows.push({ id: 'vrm_fraicheur', data: { at: new Date().toISOString(), incidents: parle ? {
    'casse:vinted:ventes': { cle: 'casse:vinted:ventes', type: 'casse', site: 'vinted', flux: ['ventes'], cause: 'site', depuis: LE, comptes: 1 },
  } : {} } });
  return b;
}

// Dans la page : la ligne, le bouton, les sections et l'espacement normal entre deux groupes.
function mesure() {
  const vis = (e) => e && e.getClientRects().length && !e.closest('[hidden],[inert],[data-ecran-cache],.n-feuille');
  const main = document.querySelector('.vrm-main') || document.body;
  const ligne = [...main.querySelectorAll('[data-vn-ligne-etat]')].find((e) => e.isConnected && !e.closest('[hidden],[data-ecran-cache]'));
  const btnE = [...main.querySelectorAll('[data-colis-barre-btn="imprimer"]')].find(vis);
  const col = btnE ? (btnE.closest('.n-v4-col') || btnE) : null;
  const secs = [...main.querySelectorAll('[data-vn-v4-section]')].filter(vis);
  const rb = col ? col.getBoundingClientRect() : null;
  const premiere = rb ? secs.find((s) => s.getBoundingClientRect().top >= rb.bottom - 1) : null;
  const ecart = rb && premiere ? Math.round(premiere.getBoundingClientRect().top - rb.bottom) : null;
  // L'espacement normal : des cases au bouton, et de chaque liste au titre de section qui la suit.
  const normaux = [];
  const cases = [...main.querySelectorAll('[data-vn-colle]')].find(vis);
  if (cases && rb) { const rc = cases.getBoundingClientRect(); if (rc.height > 0 && rc.bottom <= rb.top + 1) normaux.push(Math.round(rb.top - rc.bottom)); }
  for (const s of secs) {
    if (s === premiere) continue;
    let p = s.previousElementSibling; while (p && !vis(p)) p = p.previousElementSibling;
    if (p && !p.hasAttribute('data-vn-v4-section') && !p.hasAttribute('data-vn-ligne-etat')) normaux.push(Math.round(s.getBoundingClientRect().top - p.getBoundingClientRect().bottom));
  }
  return { etat: ligne ? ligne.getAttribute('data-vn-ligne-etat') : null, h: ligne ? Math.round(ligne.getBoundingClientRect().height) : null,
    perime: !!(ligne && ligne.querySelector('[data-vn-perime]')), bouton: !!col, premiere: premiere ? premiere.getAttribute('data-vn-v4-section') : null,
    ecart, normaux };
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  let jugesL2 = 0;
  try {
    for (const vue of VUES) {
      const [Ws, theme] = vue.split('-'); const W = Number(Ws); const sombre = theme !== 'clair';
      for (const parle of [false, true]) {
        const nom = `${vue}${parle ? '-parle' : ''}${MUTATION ? '-mutation' : ''}`;
        let o = null;
        try {
          o = await P.ouvrir(nav, { W, sombre, b: base(parle), url: '/?tab=ventes', dsf: 1,
            ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
          if (MUTATION) await o.pg.addStyleTag({ content: ':root body .n-vn-ligne-etat, :root body .n-vn-ligne-etat[data-vn-ligne-etat="vide"] { height: 44px !important; margin: 0 0 12px !important; }' }).catch(() => {});
          // (12 déc., ci-sante) À l'ordinateur, Ventes est son tableau (`VentesBureau`, son « ⋯ » `[data-vn-plus]`) : jamais de section v4.
          // Le banc attendait la section 30 s puis la ligne pleine 15 s sur chaque gabarit 1512 (3 min par PR à ne rien attendre).
          // On attend l'un OU l'autre écran ; le jugement (aucune place réservée à l'ordinateur) est inchangé.
          await o.pg.waitForSelector('[data-vn-v4-section="envoyer"], .vrm-main [data-vn-plus]', { timeout: 30000 }).catch(() => {});
          const tableau = !(await o.pg.$('[data-vn-v4-section="envoyer"]'));
          // la lecture partagée de `vrm_fraicheur` : on attend qu'elle ait parlé (scénario « parle ») ou le calme
          if (parle && !tableau) await o.pg.waitForSelector('[data-vn-ligne-etat="pleine"]', { timeout: 15000 }).catch(() => {});
          await o.pg.waitForTimeout(2500);
          if (MUTATION) await o.pg.addStyleTag({ content: ':root body .n-vn-ligne-etat, :root body .n-vn-ligne-etat[data-vn-ligne-etat="vide"] { height: 44px !important; margin: 0 0 12px !important; }' }).catch(() => {});
          const m = await o.pg.evaluate(mesure);
          await o.pg.screenshot({ path: path.join(CAPT, `ventes-ligne-etat-${nom}.png`) });
          console.log(`   ${nom} : ${JSON.stringify(m)}`);
          if (!m.bouton || m.etat == null) {
            // À l'ordinateur, Ventes est son tableau de travail : ni bouton plein v4 ni ligne d'état — rien à réserver.
            const W1512 = W >= 760;
            dit(W1512, `${nom} : ${W1512 ? 'à l’ordinateur, aucune ligne d’état réservée (tableau de travail)' : 'l’écran a son bouton « Imprimer » et sa ligne d’état'}`, JSON.stringify(m));
            if (W1512) dit(!m.etat, `${nom} : aucune place réservée sous « Imprimer »`, JSON.stringify(m));
            if (W1512) console.log(`   (${nom} : pas de ligne d'état sur ce gabarit — rien à juger)`);
            continue;
          }
          if (!parle) {
            dit(m.etat === 'vide' && m.h === 0, `${nom} L1 : rien à dire ⇒ la ligne d'état est vide et ne prend aucune place (${m.h} px)`, `${m.etat} · ${m.h} px`);
            const normal = m.normaux.length ? Math.max(...m.normaux) : null;
            dit(normal != null, `${nom} L2 : un espacement normal entre deux groupes a été mesuré`, JSON.stringify(m.normaux));
            if (normal != null) { jugesL2++; dit(m.ecart != null && m.ecart <= normal + 1, `${nom} L2 : « Imprimer » → « ${m.premiere} » : ${m.ecart} px, l'espacement normal est ${normal} px`, `${m.ecart} > ${normal}`); }
          } else {
            dit(m.etat === 'pleine' && m.h >= 40 && m.perime, `${nom} L3 : un incident « ventes » ⇒ la ligne parle (${m.h} px, la date posée)`, JSON.stringify(m));
          }
          dit(!o.erreurs.length, `${nom} : aucune erreur de page`, o.erreurs.join(' | '));
        } catch (e) { dit(false, `${nom} s'exécute`, String(e.message || e).slice(0, 200)); }
        finally { if (o) await o.ctx.close().catch(() => {}); }
      }
    }
    dit(jugesL2 >= 1, `l'écart « Imprimer » → 1re section a été jugé (${jugesL2} vue(s))`);
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 200)); }
  finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)${MUTATION ? ' — MUTATION : des rouges sont ATTENDUS' : ''}`);
  process.exit(ko ? 1 : 0);
})();
