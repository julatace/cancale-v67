require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LE TRAIT D'UNION NE S'ÉLARGIT PLUS, LES COLONNES D'ARGENT RESTENT ALIGNÉES (16 déc.) — sur l'app RENDUE.
//
//  « e - mail », « Micro - entreprise », « achat - revente » : sous « tnum » (font-variant-numeric: tabular-nums, ou
//  font-feature-settings "tnum"), Inter donne au trait d'union (et à l'espace, la virgule, le point…) la chasse d'un
//  chiffre (+0,19 em). Le « tnum » était posé sur `body` (studio.css) et sur les conteneurs natif (.n-rangee, .n-groupe,
//  .n-feuille, .n-champ-saisie…) : tout le texte en héritait. Ce banc juge la RÈGLE :
//
//    T  (trait)    pour un mot à trait d'union (« e-mail », « Micro-entreprise »), la largeur rendue dans le style
//                  CALCULÉ de l'élément = la largeur d'une sonde de même police SANS « tnum » (écart ≤ 0,5 px) ; sur
//                  quatre formes : rangée de liste (E-mails), champ de saisie (`.n-champ-saisie` posé dans l'écran),
//                  feuille (Ventes › « Comptes »), tableau (Argent, Statistiques), plus le texte courant (Achats) ;
//    N  (nombre)   un champ de NOMBRE (inputmode decimal) garde ses chiffres alignés ;
//    A  (aligné)   dans les colonnes d'argent (cellules de tableau, valeurs de rangées, prix), deux montants de même forme
//                  (« 12,00 € » / « 88,00 € ») ont leurs caractères aux MÊMES abscisses (écart ≤ 0,5 px), d'une ligne à
//                  l'autre — au moins un couple mesuré par écran d'argent. Seuil 1 px : à 1512, le crénage d'Inter entre un
//                  chiffre et la virgule décale déjà de 0,7 px (mesuré sur origin/main) ; des chiffres proportionnels, +2 px et plus.
//
//  390 tactile (et 1512 par `LARGEURS`), clair et sombre. Base INVENTÉE (design-passe) ; garde réseau.
//  `MUTATION=tnum-partout` (le tnum remis partout ⇒ T rouge) · `MUTATION=sans-tnum` (plus aucun tnum ⇒ A rouge).
//  `BANC_DIST=` le build jugé ; `SHOTS=` les captures. Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, pret, srv, PORT, chromium } = P;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const THEMES = liste('THEMES', 'clair,sombre');
const LARGEURS = liste('LARGEURS', '390').map(Number);
const MUTATION = process.env.MUTATION || '';
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-traits-union');
fs.mkdirSync(SHOTS, { recursive: true });
const MOTS = ['e-mail', 'Micro-entreprise', 'achat-revente'];

// ── Dans la page ───────────────────────────────────────────────────────────
// L'écart d'un mot entre le style calculé de `el` et le même style sans « tnum » (sonde hors écran, même police).
function outils() {
  const PROPS = ['font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch', 'letter-spacing', 'word-spacing', 'font-kerning', 'font-variant-ligatures', 'font-variant-caps', 'text-transform', 'font-variation-settings'];
  const sansTnum = (ffs) => (ffs === 'normal' ? 'normal' : ffs.split(',').map((x) => x.trim()).filter((x) => !/^"tnum"/.test(x)).join(', ') || 'normal');
  const largeur = (s, mot, neutre) => {
    const sp = document.createElement('span');
    sp.textContent = mot;
    const st = sp.style;
    st.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;padding:0;border:0;margin:0;';
    // `important` : une feuille qui forcerait « tnum » partout (!important) ne doit pas atteindre la sonde.
    for (const p of PROPS) st.setProperty(p, s.getPropertyValue(p), 'important');
    st.setProperty('font-feature-settings', neutre ? sansTnum(s.fontFeatureSettings) : s.fontFeatureSettings, 'important');
    st.setProperty('font-variant-numeric', neutre ? s.fontVariantNumeric.replace(/tabular-nums/g, '').trim() || 'normal' : s.fontVariantNumeric, 'important');
    document.body.appendChild(sp);
    const w = sp.getBoundingClientRect().width; sp.remove(); return w;
  };
  window.__tu = {
    ecart(el, mots) {
      const s = getComputedStyle(el);
      return mots.map((m) => ({ mot: m, ecart: Math.round((largeur(s, m, false) - largeur(s, m, true)) * 100) / 100 }));
    },
    tnum(el) { const s = getComputedStyle(el); return /tabular-nums/.test(s.fontVariantNumeric) || /"tnum"(?! 0)/.test(s.fontFeatureSettings); },
    nom(el) { return el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''); },
    visible(el) { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== 'hidden'; },
    // Les colonnes d'argent : montants de même forme ⇒ mêmes abscisses de caractères.
    colonnes() {
      const RE = /^[+−-]?\s?\d{1,3}(?:[\s\u00a0\u202f.]\d{3})*(?:,\d{2})?\s?€$/;
      const cand = [...document.querySelectorAll('td, th, .n-rangee-valeur, .n-rangee-detail, .n-vr-prix, [data-prix], .vrm-ca-table *, .n-tuile-valeur')]
        .filter((e) => e.children.length === 0 && RE.test(e.textContent.trim()) && this.visible(e));
      const xs = (el) => {
        const t = el.firstChild; if (!t || t.nodeType !== 3) return null;
        const debut = t.data.length - t.data.trimStart().length, fin = t.data.trimEnd().length;
        const r = document.createRange(), out = [];
        for (let i = debut; i < fin; i++) { r.setStart(t, i); r.setEnd(t, i + 1); const b = r.getBoundingClientRect(); out.push(b.left); }
        return out;
      };
      const groupes = new Map();
      for (const e of cand) {
        const td = e.closest('td, th');
        const cle = td ? `${td.closest('table') ? [...document.querySelectorAll('table')].indexOf(td.closest('table')) : -1}:${td.cellIndex}` : `${e.className}:${Math.round(e.getBoundingClientRect().right)}`;
        const forme = e.textContent.trim().replace(/\d/g, '9');
        const k = cle + '|' + forme;
        if (!groupes.has(k)) groupes.set(k, []);
        groupes.get(k).push(e);
      }
      let couples = 0; const fautes = [];
      for (const [k, els] of groupes) {
        if (els.length < 2) continue;
        const ref = xs(els[0]); if (!ref) continue;
        const r0 = ref.map((x) => x - ref[0]);
        for (const e of els.slice(1)) {
          const p = xs(e); if (!p || p.length !== ref.length) continue;
          // Deux montants IDENTIQUES ne prouvent rien : il faut des chiffres différents.
          if (e.textContent.trim() === els[0].textContent.trim()) continue;
          couples++;
          const d = Math.max(...p.map((x, i) => Math.abs(x - p[0] - r0[i])));
          if (d > 1) fautes.push(`« ${els[0].textContent.trim()} » / « ${e.textContent.trim()} » (${this.nom(e)}) : ${Math.round(d * 100) / 100} px`);
        }
      }
      return { couples, fautes: fautes.slice(0, 6), nFautes: fautes.length };
    },
  };
}

async function page(nav, W, theme, url) {
  const o = await ouvrir(nav, { W, sombre: theme === 'sombre', b: base(), url });
  await o.pg.addInitScript(outils);
  if (MUTATION) {
    const css = MUTATION === 'tnum-partout' ? '*{font-variant-numeric:tabular-nums!important}' : '*{font-variant-numeric:normal!important;font-feature-settings:normal!important}';
    await o.pg.addInitScript((css) => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }); }, css);
  }
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await pret(o.pg);
  return o;
}

const jugerTrait = (fautes, ou, r) => { for (const x of r) if (x.ecart > 0.5) fautes.push(`T ${ou} : « ${x.mot} » +${x.ecart} px`); };

async function scenarios(nav, W, theme) {
  const fautes = [], notes = [];
  const shot = (o, nom) => o.pg.screenshot({ path: path.join(SHOTS, `${nom}-${W}-${theme}.png`) }).catch(() => {});

  // 1. Rangée de liste : E-mails, les titres de rangée (« E-mail … ») — le style RENDU de `.n-rangee-titre`.
  {
    // (à 1512, E-mails n'a pas de rangée natif : Mes comptes, puis Paramètres)
    let r = null;
    for (const tab of ['emails', 'vintedaccounts', 'settings']) {
      const o = await page(nav, W, theme, '/?tab=' + tab);
      r = await o.pg.evaluate((M) => { const el = [...document.querySelectorAll('.n-rangee-titre')].find((e) => __tu.visible(e)); return el ? { nom: __tu.nom(el), r: __tu.ecart(el, M) } : null; }, MOTS);
      if (r) { r.nom = tab + ' ' + r.nom; await shot(o, 'rangee-' + tab); }
      await o.ctx.close();
      if (r) break;
    }
    if (!r) fautes.push('rangée : aucune `.n-rangee-titre` visible (le banc ne mesurerait rien)'); else { jugerTrait(fautes, 'rangée ' + r.nom, r.r); notes.push(`rangée ${r.r.map((x) => x.ecart).join('/')}`); }
  }
  // 2. Champ : un `.n-champ` posé dans l'écran (la vraie cascade) — texte, puis nombre.
  {
    const o = await page(nav, W, theme, '/?tab=journee');
    const r = await o.pg.evaluate((M) => {
      const hote = document.querySelector('.vrm-main'); if (!hote) return null;
      const c = document.createElement('div');
      c.innerHTML = '<div class="n-champ"><div class="n-champ-ligne"><input class="n-champ-saisie" type="text" value="Micro-entreprise"></div></div><div class="n-champ"><div class="n-champ-ligne"><input class="n-champ-saisie" inputmode="decimal" value="12,50"></div></div>';
      hote.prepend(c);
      const [t, n] = c.querySelectorAll('input');
      return { r: __tu.ecart(t, M), nombre: __tu.tnum(n) };
    }, MOTS);
    if (!r) fautes.push('champ : aucun `.vrm-main`'); else { jugerTrait(fautes, 'champ .n-champ-saisie', r.r); if (!r.nombre) fautes.push('N champ de nombre (inputmode decimal) : chiffres PAS alignés'); notes.push(`champ ${r.r.map((x) => x.ecart).join('/')}`); }
    await shot(o, 'champ'); await o.ctx.close();
  }
  // 3. Feuille : Ventes › « Comptes : Tous » — le texte de la feuille ouverte.
  {
    const o = await page(nav, W, theme, '/?tab=ventes');
    await o.pg.evaluate(() => { const b = [...document.querySelectorAll('[aria-haspopup]')].find((e) => __tu.visible(e)); b && b.click(); });
    await o.pg.waitForSelector('.n-feuille', { timeout: 5000 }).catch(() => {});
    await o.pg.waitForTimeout(700);
    const r = await o.pg.evaluate((M) => {
      const f = [...document.querySelectorAll('.n-feuille')].find((e) => __tu.visible(e)); if (!f) return null;
      const el = [...f.querySelectorAll('.n-rangee-titre, .n-rangee-sous, p, span')].find((e) => __tu.visible(e) && /\p{L}{3}/u.test(e.textContent)) || f;
      return { nom: __tu.nom(el), r: __tu.ecart(el, M), feuille: __tu.ecart(f, M) };
    }, MOTS);
    if (!r) fautes.push('feuille : « Comptes » ne s’est pas ouverte (le banc ne mesurerait rien)'); else { jugerTrait(fautes, 'feuille ' + r.nom, r.r); jugerTrait(fautes, 'feuille .n-feuille', r.feuille); notes.push(`feuille ${r.r.map((x) => x.ecart).join('/')}`); }
    await shot(o, 'feuille-comptes'); await o.ctx.close();
  }
  // 4. Tableaux et colonnes d'argent : Argent (Compta), Statistiques, Ventes.
  for (const [nom, tab, tableau] of [['argent', 'compta', true], ['statistiques', 'dashboard', true], ['ventes', 'ventes', false]]) {
    const o = await page(nav, W, theme, '/?tab=' + tab);
    await o.pg.waitForTimeout(600);
    const r = await o.pg.evaluate((M) => {
      const td = [...document.querySelectorAll('td, th')].find((e) => __tu.visible(e) && /\p{L}{3}/u.test(e.textContent) && !/\d/.test(e.textContent));
      return { td: td ? { nom: __tu.nom(td), r: __tu.ecart(td, M) } : null, col: __tu.colonnes() };
    }, MOTS);
    if (tableau) { if (!r.td) fautes.push(`tableau ${nom} : aucune cellule de texte visible`); else { jugerTrait(fautes, `tableau ${nom} ${r.td.nom}`, r.td.r); notes.push(`${nom} td ${r.td.r.map((x) => x.ecart).join('/')}`); } }
    if (r.col.nFautes) fautes.push(`A ${nom} : ${r.col.nFautes} montant(s) désaligné(s) — ${r.col.fautes.join(' ; ')}`);
    if (tableau && !r.col.couples) fautes.push(`A ${nom} : aucun couple de montants de même forme mesuré (le banc ne mesurerait rien)`);
    notes.push(`${nom} colonnes ${r.col.couples} couples`);
    await shot(o, 'colonnes-' + nom); await o.ctx.close();
  }
  // 5. Texte courant : Achats (un paragraphe qui hérite de body).
  {
    const o = await page(nav, W, theme, '/?tab=achats');
    const r = await o.pg.evaluate((M) => { const el = [...document.querySelectorAll('.vrm-main p, .vrm-main summary')].find((e) => __tu.visible(e) && /\p{L}{3}/u.test(e.textContent)); return el ? { nom: __tu.nom(el), r: __tu.ecart(el, M) } : null; }, MOTS);
    if (r) { jugerTrait(fautes, 'texte ' + r.nom, r.r); notes.push(`texte ${r.r.map((x) => x.ecart).join('/')}`); }
    await shot(o, 'texte-achats'); await o.ctx.close();
  }
  return { fautes, notes };
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  let rouges = 0;
  console.log(`traits-union${MUTATION ? ' · MUTATION=' + MUTATION : ''} · captures ${SHOTS}`);
  for (const W of LARGEURS) for (const th of THEMES) {
    try {
      const { fautes, notes } = await scenarios(nav, W, th);
      console.log(fautes.length ? `ROUGE ${W} ${th}\n    ${fautes.join('\n    ')}` : `vert  ${W} ${th}`);
      console.log(`      (${notes.join(' · ')})`);
      if (fautes.length) rouges++;
    } catch (e) { console.log('ÉCHEC', W, th, String(e.message || e).slice(0, 200)); rouges++; }
  }
  await nav.close(); srv.close();
  console.log(rouges ? `\n${rouges} rouge(s) — captures : ${SHOTS}` : `\nTout vert — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
