require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BOUTONS SANS ANNEAU (17 déc., lot boutons-propres — Julien, sur son iPhone : « surtout les boutons moches de merde qui
//  ont des contours moches quand on clique dessus »). Le design RÉEL (`BANC_DESIGN_V2=defaut`), SOMBRE, base INVENTÉE
//  (design-passe), 390 tactile (hasTouch, de vrais `touchscreen.tap`) et 1512 (de vrais clics de souris).
//  Sur chaque écran, chaque bouton, onglet et pilule visible du contenu (jusqu'à `MAX`, les onglets et pilules d'abord) est
//  TOUCHÉ ; si le toucher ouvre une feuille, on la ferme par SA croix, touchée elle aussi (c'est là que le code rend le focus
//  au bouton — l'anneau de « Filtrer » sur Annonces). Puis :
//    A1 l'élément qui a le focus (le bouton touché, ou celui à qui le code l'a donné) ne dessine AUCUN anneau : ni `outline`,
//       ni ombre (`box-shadow`), ni bordure, ni sur ses pseudo-éléments ou son parent, qui n'existeraient pas sans le focus
//       (lu focalisé, puis après `blur()`, transitions coupées) ; un champ de texte garde son repère (hors règle) ;
//    A2 un onglet / une pilule / un segment CHOISI (aria-selected, aria-pressed, aria-checked, aria-current) se distingue de son voisin par le FOND,
//       jamais par un anneau : pas d'`outline`, pas d'ombre en anneau (flou nul) qu'un voisin non choisi n'a pas ;
//    A3 au CLAVIER (Tab), l'anneau revient : chaque arrêt hors champ de texte dessine un contour (outline ≥ 1,5 px ou ombre) ;
//    A4 aucune surbrillance grise de WebKit au toucher (`-webkit-tap-highlight-color` transparent) ;
//    A0 l'écran a bien été touché (≥ 3 éléments) — un banc sans objet ne passe pas.
//  `ECRANS=…` `LARGEURS=390,1512` `MAX=14` `SHOTS=<dossier>` (captures) `BANC_DIST=<dist d'avant>` (rouge attendu sur
//  origin/main : l'anneau de « Filtrer ») ; `BANC_MUTATION=anneau` : un anneau d'ombre au focus de chaque bouton ⇒ A1 rouge ;
//  `BANC_MUTATION=clavier` : aucun anneau, même au clavier ⇒ A3 rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, pret, srv, PORT, chromium } = P;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = liste('ECRANS', 'journee,annonces,ventes,achats,argent,messages,favoris,settings,vintedaccounts,automatisations');
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const MAX = Number(process.env.MAX || 14);
const SHOTS = process.env.SHOTS || '';
const MUTATION = process.env.BANC_MUTATION || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? ' — ' + String(d).slice(0, 900) : '')); } };
const fichier = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '_').slice(0, 24);

// ── Dans la page ─────────────────────────────────────────────────────────────
const SANS_TRANSITION = () => { const st = document.createElement('style'); st.textContent = '*,*::before,*::after{transition:none!important;animation-duration:0s!important;animation-delay:0s!important}'; document.head.appendChild(st); };
const MUTER = (m) => {
  const st = document.createElement('style');
  if (m === 'anneau') st.textContent = 'button:focus,[role="tab"]:focus,[role="button"]:focus{box-shadow:0 0 0 3px #fff!important}';
  if (m === 'clavier') st.textContent = '*:focus,*:focus-visible{outline:none!important;box-shadow:none!important}';
  document.head.appendChild(st);
};
// Les candidats : visibles, dans le contenu, hors fenêtres par-dessus ; les onglets et pilules d'abord. Rien qui imprime,
// publie, envoie, supprime ou quitte l'app.
const CANDIDATS = (max) => {
  const DANGER = /imprim|publi|envoy|supprim|retir|efface|vider|déconnect|deconnect|payer|abonn|accepter|refuser|valider|télécharg|telecharg|export|install|copier|partager|scann|appareil|photo|lien/i;
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8) return false; if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; return !e.closest('[inert], [aria-hidden="true"], [hidden]'); };
  const nom = (e) => ((e.getAttribute('aria-label') || e.innerText || e.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 40));
  const racine = document.querySelector('.vrm-main') || document.querySelector('main') || document.body;
  const tous = [...racine.querySelectorAll('button, [role="button"], [role="tab"], a.n-bouton, a.sb-touche, summary')]
    .filter((e) => vis(e) && !e.disabled && e.getAttribute('aria-disabled') !== 'true')
    .filter((e) => !e.closest('[role="dialog"], [aria-modal="true"], .n-feuille, [data-n-feuille], .vrm-confirmation, [data-fiche-paire]'))
    .filter((e) => !(e.tagName === 'A' && (e.target === '_blank' || (/^https?:/.test(e.getAttribute('href') || '') && !(e.getAttribute('href') || '').includes(location.host)))))
    .filter((e) => !DANGER.test(nom(e)));
  const choix = (e) => e.matches('[role="tab"], [role="radio"], [aria-selected], [aria-pressed], [aria-current], .is-actif, [class*="puce"], [class*="pilule"], [class*="seg"], [class*="onglet"]') || /^filtr|^trier|^termin|^en cours|^en ligne|^tous|^toutes/i.test(nom(e));
  const ordre = [...tous.filter(choix), ...tous.filter((e) => !choix(e))];
  const vus = new Set(); const out = [];
  for (const e of ordre) { const n = nom(e) || e.className; if (vus.has(n)) continue; vus.add(n); out.push(e); if (out.length >= max) break; }
  document.querySelectorAll('[data-banc-c]').forEach((e) => e.removeAttribute('data-banc-c'));
  out.forEach((e, i) => e.setAttribute('data-banc-c', String(i)));
  return out.map((e, i) => ({ i, nom: nom(e) || '(sans nom)' }));
};
const POSITION = (nomVoulu) => {
  const e = [...document.querySelectorAll('[data-banc-c]')].find((x) => ((x.getAttribute('aria-label') || x.innerText || x.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 40) || '(sans nom)') === nomVoulu);
  if (!e) return null;
  e.scrollIntoView({ block: 'center', inline: 'center' });
  const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
// Ce que DESSINE le focus sur l'élément actif : lu focalisé, puis sans focus (blur), puis le focus lui est rendu.
const ANNEAU = () => {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return { rien: true };
  const champ = el.matches('input:not([type="button"],[type="submit"],[type="reset"],[type="checkbox"],[type="radio"],[type="range"],[type="file"],[type="color"],[type="image"]), textarea, [contenteditable]:not([contenteditable="false"])');
  const cibles = [[el, null], [el, '::before'], [el, '::after'], [el.parentElement, null]].filter((x) => x[0]);
  const lire = () => cibles.map(([x, p]) => { const s = getComputedStyle(x, p); return { o: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 ? `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}` : '', sh: s.boxShadow, b: `${s.borderTopWidth} ${s.borderTopColor} ${s.borderLeftColor}` }; });
  const avec = lire(); el.blur(); const sans = lire();
  const diffs = [];
  avec.forEach((a, i) => { const s = sans[i]; const ou = ['el', '::before', '::after', 'parent'][i];
    if (a.o && a.o !== s.o) diffs.push(`${ou} outline ${a.o}`);
    if (a.sh !== s.sh && a.sh !== 'none') diffs.push(`${ou} ombre ${a.sh.slice(0, 60)}`);
    if (a.b !== s.b && i === 0) diffs.push(`${ou} bordure ${a.b}`); });
  try { el.focus({ preventScroll: true }); } catch (_) {}
  const nom = ((el.getAttribute('aria-label') || el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30)) || el.tagName;
  return { champ, diffs, nom };
};
// L'état CHOISI d'un groupe (onglets, pilules, segments) : un choisi contre un voisin non choisi de la même forme.
const CHOISIS = () => {
  const racine = document.querySelector('.vrm-main') || document.body;
  const estChoisi = (e) => e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-checked') === 'true' || (e.getAttribute('aria-current') && e.getAttribute('aria-current') !== 'false');
  const anneau = (sh) => String(sh || '').split(/,(?![^(]*\))/).some((x) => { if (!x || x.trim() === 'none') return false; const n = (x.replace(/rgba?\([^)]*\)/g, '').match(/-?[\d.]+px/g) || []).map(parseFloat); const [ox = 0, oy = 0, flou = 0, ext = 0] = n; const c = (x.match(/rgba?\(([^)]*)\)/) || [])[1]; const p = c ? c.split(/[ ,/]+/).filter(Boolean).map(Number) : []; const a = p.length > 3 ? p[3] : 1; return a > 0.05 && flou === 0 && ox === 0 && oy === 0 && ext >= 1; });
  const out = [];
  for (const e of racine.querySelectorAll('[aria-selected="true"], [aria-pressed="true"], [role="radio"][aria-checked="true"], [aria-current]:not([aria-current="false"])')) {
    if (!e.matches('button, [role="tab"], [role="button"], a')) continue;
    const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || e.closest('[inert], [aria-hidden="true"], [role="dialog"]')) continue;
    const voisin = [...(e.parentElement ? e.parentElement.children : [])].find((x) => x !== e && x.tagName === e.tagName && !estChoisi(x) && x.getBoundingClientRect().width > 8);
    if (!voisin) continue;
    const a = getComputedStyle(e), b = getComputedStyle(voisin);
    const av = getComputedStyle(e, '::before'), bv = getComputedStyle(voisin, '::before');
    out.push({ nom: (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30),
      outline: a.outlineStyle !== 'none' && parseFloat(a.outlineWidth) > 0 ? `${a.outlineWidth} ${a.outlineColor}` : '',
      anneau: (anneau(a.boxShadow) && !anneau(b.boxShadow) ? a.boxShadow.slice(0, 60) : '') || (anneau(av.boxShadow) && !anneau(bv.boxShadow) ? '::before ' + av.boxShadow.slice(0, 60) : ''),
      fond: a.backgroundColor !== b.backgroundColor || av.backgroundColor !== bv.backgroundColor || a.backgroundImage !== b.backgroundImage });
  }
  return out;
};
const SURBRILLANCE = () => { const e = document.querySelector('.vrm-main button') || document.querySelector('button'); if (!e) return 'aucun bouton'; return getComputedStyle(e).webkitTapHighlightColor || getComputedStyle(e).getPropertyValue('-webkit-tap-highlight-color'); };
const FEUILLE = () => [...document.querySelectorAll('[role="dialog"][aria-modal="true"], .n-feuille')].some((x) => { const r = x.getBoundingClientRect(); return r.height > 20 && r.width > 20 && getComputedStyle(x).visibility !== 'hidden'; });
const CROIX = () => {
  const d = [...document.querySelectorAll('[role="dialog"], .n-feuille')].filter((x) => x.getBoundingClientRect().height > 20).pop(); if (!d) return null;
  const b = [...d.querySelectorAll('button')].find((x) => /^(fermer|close|terminé|ok|retour|annuler)/i.test((x.getAttribute('aria-label') || x.innerText || '').trim()) && x.getBoundingClientRect().width > 4);
  if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const W of LARGEURS) for (const ecran of ECRANS) {
    const T = `${ecran}@${W}`;
    let o = null;
    try {
      const ouvrirEcran = async () => {
        if (o) await o.ctx.close().catch(() => {});
        o = await ouvrir(nav, { W, sombre: true, b: base(), url: '/?tab=' + ecran, dsf: SHOTS ? 2 : 1 });
        await pret(o.pg);
        await o.pg.evaluate(SANS_TRANSITION);
        if (MUTATION) await o.pg.evaluate(MUTER, MUTATION);
      };
      await ouvrirEcran();
      const toucher = async (p) => { if (W < 600) await o.pg.touchscreen.tap(p.x, p.y); else await o.pg.mouse.click(p.x, p.y); };
      const cliche = async (nom, quand) => { if (SHOTS && /^filtr|^termin/i.test(nom)) await o.pg.screenshot({ path: path.join(SHOTS, `${ecran}-${W}-${fichier(nom)}-${quand}.png`) }); };
      const noms = (await o.pg.evaluate(CANDIDATS, MAX)).map((c) => c.nom);
      const anneaux = [], choisisMauvais = [];
      let touches = 0;
      for (const nom of noms) {
        let p = await o.pg.evaluate(POSITION, nom);
        if (!p) { await o.pg.evaluate(CANDIDATS, 60); p = await o.pg.evaluate(POSITION, nom); }
        if (!p) continue;
        const avant = o.pg.url();
        await toucher(p); touches++;
        await o.pg.waitForTimeout(350);
        let r = await o.pg.evaluate(ANNEAU);
        if (!r.rien && !r.champ && r.diffs.length) anneaux.push(`« ${nom} » → focus sur « ${r.nom} » : ${r.diffs.join(' ; ')}`);
        await cliche(nom, 'touche');
        // Une feuille ouverte : on la ferme par SA croix (le code rend alors le focus au bouton), et on relit.
        if (await o.pg.evaluate(FEUILLE)) {
          const x = await o.pg.evaluate(CROIX);
          if (x) {
            await toucher(x); await o.pg.waitForTimeout(500);
            r = await o.pg.evaluate(ANNEAU);
            if (!r.rien && !r.champ && r.diffs.length) anneaux.push(`« ${nom} » (feuille fermée) → focus sur « ${r.nom} » : ${r.diffs.join(' ; ')}`);
            await cliche(nom, 'feuille-fermee');
          }
        }
        for (const s of await o.pg.evaluate(CHOISIS)) {
          if (s.outline || s.anneau || !s.fond) choisisMauvais.push(`« ${s.nom} »${s.outline ? ' outline ' + s.outline : ''}${s.anneau ? ' anneau ' + s.anneau : ''}${!s.fond ? ' même fond que son voisin' : ''}`);
        }
        // Parti ailleurs (autre écran) ou une feuille restée ouverte : on rouvre l'écran.
        if (o.pg.url() !== avant || await o.pg.evaluate(FEUILLE)) { await ouvrirEcran(); await o.pg.evaluate(CANDIDATS, 60); }
        else await o.pg.evaluate(CANDIDATS, 60);
      }
      dit(touches >= 3, `${T} · A0 l'écran a été touché (${touches} éléments)`, JSON.stringify(noms));
      dit(anneaux.length === 0, `${T} · A1 aucun anneau après un ${W < 600 ? 'toucher' : 'clic'}`, `${anneaux.length} : ${anneaux.slice(0, 5).join(' ║ ')}`);
      const uniq = [...new Set(choisisMauvais)];
      dit(uniq.length === 0, `${T} · A2 le choisi se distingue par le fond, sans anneau`, `${uniq.length} : ${uniq.slice(0, 5).join(' ║ ')}`);
      const surb = await o.pg.evaluate(SURBRILLANCE);
      dit(/rgba\(0, 0, 0, 0\)|transparent/.test(String(surb)), `${T} · A4 aucune surbrillance WebKit au toucher`, surb);
      // A3 — au clavier : un écran neuf, Tab depuis le haut.
      await ouvrirEcran();
      const sansAnneau = [];
      let arrets = 0;
      for (let t = 0; t < 10; t++) {
        await o.pg.keyboard.press('Tab'); await o.pg.waitForTimeout(60);
        const r = await o.pg.evaluate(() => {
          const el = document.activeElement; if (!el || el === document.body) return null;
          const champ = el.matches('input, textarea, select, [contenteditable]');
          const ow = (x) => { if (!x) return 0; const s = getComputedStyle(x); return s.outlineStyle !== 'none' ? parseFloat(s.outlineWidth) || 0 : 0; };
          const o = Math.max(ow(el), ow(el.parentElement));
          const shAvec = getComputedStyle(el).boxShadow; el.blur(); const shSans = getComputedStyle(el).boxShadow; el.focus({ preventScroll: true });
          return { champ, o, ombre: shAvec !== shSans && shAvec !== 'none', nom: ((el.getAttribute('aria-label') || el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30)) || el.tagName };
        });
        if (!r) continue; arrets++;
        if (!r.champ && r.o < 1.5 && !r.ombre) sansAnneau.push(r.nom);
        if (SHOTS && t === 3) await o.pg.screenshot({ path: path.join(SHOTS, `${ecran}-${W}-clavier.png`) });
      }
      dit(arrets >= 3 && sansAnneau.length === 0, `${T} · A3 au clavier, l'anneau se voit (${arrets} arrêts)`, `${sansAnneau.length} sans anneau : ${sansAnneau.slice(0, 5).join(' ║ ')}`);
    } catch (e) { ko++; console.log(`  ❌ ${T} rendu : ${String((e && e.message) || e).slice(0, 300)}`); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} boutons-sans-anneau : ${ok} vert(s), ${ko} rouge(s)${MUTATION ? ' (mutation ' + MUTATION + ')' : ''}`);
  process.exitCode = ko ? 1 : 0;
})();
