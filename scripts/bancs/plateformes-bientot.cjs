#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// BANC : LEBONCOIN ET VESTIAIRE CACHÉS À L'ÉCRAN (30 déc. 2026, lancement — décision de Julien)
// « Tu enlèves tout ce qui parle de Leboncoin et Vestiaire Collective. Tu gardes tout dans le code, mais il n'y a rien de
// visuellement présent dans l'application pour l'instant pour les utilisateurs. Hormis le fait que ça arrive. »
//   node scripts/bancs/plateformes-bientot.cjs        (vrai dist/, base inventée : Vinted + Leboncoin + eBay + Vestiaire remplis)
// Variables : LARGEURS (390,1512) · THEMES (clair,sombre) · ECRANS · VUES (lancement,proprio,client) · SHOTS (captures) · BANC_DIST
//             SORTIE_JSON (le relevé, pour comparer les totaux avant/après) · CAPTURES=0 (sans captures)
// Juge, sur chaque écran rendu :
//   B1 aucun texte visible (texte, aria-label, title, alt, placeholder) qui nomme Leboncoin, Vestiaire ou « LBC »,
//      hors de la ligne unique « Bientôt » (`[data-pf-bientot-ligne]`) ;
//   B2 aucune marque dessinée de ces sites (logo, tuile, image /brands/leboncoin|vestiaire) ;
//   B3 au plus UNE ligne « Bientôt » par écran, et seulement sur les écrans qui listent les plateformes ;
//   B4 ni erreur de page, ni écran vide (l'écran est bien rendu).
// Les TOTAUX (le grand chiffre d'Argent, Ventes « Toutes ») sont relevés dans SORTIE_JSON : le même banc lancé sur le dist
// d'avant (BANC_DIST) doit relever les mêmes (cacher est visuel, aucun euro ne sort d'un total).
// Aucune donnée réelle (dépôt PUBLIC) : la base inventée de rendu-sites.cjs.
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const RS = require('./rendu-sites.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const VUES = liste('VUES', 'lancement,proprio,client');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-plateformes-bientot');
const CAPTURES = process.env.CAPTURES !== '0';
fs.mkdirSync(SHOTS, { recursive: true });

// `liste` : l'écran montre une liste de plateformes (la ligne « Bientôt » y est permise, une fois).
const TOUS = [
  { cle: 'journee', url: '/?tab=journee' },
  { cle: 'annonces', url: '/?tab=annonces' },
  { cle: 'ventes', url: '/?tab=ventes' },
  { cle: 'achats', url: '/?tab=achats' },
  { cle: 'stock', url: '/?tab=garage' },
  { cle: 'argent', url: '/?tab=compta' },
  { cle: 'stats', url: '/?tab=stats' },
  { cle: 'messages', url: '/?tab=messages' },
  { cle: 'colis', url: '/?tab=cat_bord' },
  { cle: 'emails', url: '/?tab=emails' },
  { cle: 'comptes', url: '/?tab=vintedaccounts' },
  { cle: 'connexions', url: '/?tab=connexions', liste: true },
  { cle: 'messites', url: '/?tab=messites', liste: true },
  { cle: 'menu', url: '/?tab=menu' },
  { cle: 'parametres', url: '/?tab=settings' },
  { cle: 'reglages-plateformes', url: '/?tab=settings', clic: '[data-categorie-ouvrir="plateformes"]', liste: true },
  { cle: 'ancien-lien-lbc', url: '/?tab=plat_leboncoin' },
  { cle: 'ancien-lien-vc', url: '/?tab=espace_vestiaire' },
  { cle: 'publier', url: '/?tab=annonces', evt: { nom: 'vrm:publier-ailleurs', detail: { num: '3267' } }, liste: true },
  { cle: 'accueil', url: '/', sansSession: true, public: true, liste: true },
  { cle: 'tarifs', url: '/tarifs', sansSession: true, public: true },
];
const VOULUS = liste('ECRANS', TOUS.map((e) => e.cle).join(','));
const ECRANS = TOUS.filter((e) => VOULUS.includes(e.cle));

// ── La mesure, DANS la page ─────────────────────────────────────────────────
function relever() {
  const MOT = /leboncoin|le bon coin|vestiaire|\blbc\b/i;
  const vis = (e) => {
    if (!e || !e.isConnected || e.closest('[hidden], [inert], .vrm-sr-only, .sr-only, [aria-hidden="true"]')) return false;
    if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = e.getBoundingClientRect();
    return r.width >= 2 && r.height >= 2;
  };
  const dansLigne = (e) => !!(e && e.closest && e.closest('[data-pf-bientot-ligne]'));
  const nom = (el) => {
    const c = typeof el.className === 'string' ? el.className.split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
    const d = [...el.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 2).map((a) => `[${a.name}${a.value ? '=' + a.value.slice(0, 24) : ''}]`).join('');
    return `${el.tagName.toLowerCase()}${c ? '.' + c : ''}${d}`;
  };
  const textes = [];
  // Les textes rendus (nœuds texte) — un défilement interne n'efface rien : on relève tout ce qui est rendu, pas seulement l'écran visible.
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.textContent; if (!t || !MOT.test(t)) continue;
    const el = n.parentElement; if (!el || el.closest('script, style, noscript, template, svg title') || dansLigne(el) || !vis(el)) continue;
    textes.push({ ou: nom(el), t: t.trim().replace(/\s+/g, ' ').slice(0, 140) });
  }
  for (const el of document.querySelectorAll('[aria-label], [title], [alt], [placeholder]')) {
    for (const a of ['aria-label', 'title', 'alt', 'placeholder']) {
      const t = el.getAttribute(a); if (!t || !MOT.test(t) || dansLigne(el)) continue;
      if (!vis(el) && !(a === 'aria-label' && el.tagName === 'svg' && vis(el.parentElement))) continue;
      textes.push({ ou: nom(el) + ' @' + a, t: t.slice(0, 140) });
    }
  }
  // Les marques dessinées de ces sites.
  const SEL = '[data-marque-site="leboncoin"], [data-marque-site="vestiaire"], img[src*="/brands/leboncoin"], img[src*="/brands/vestiaire"], [data-logo-site="leboncoin"], [data-logo-site="vestiaire"]';
  const marques = [...document.querySelectorAll(SEL)].filter((e) => vis(e) && !dansLigne(e)).map((e) => nom(e));
  for (const e of document.querySelectorAll('span, i, div, b')) {
    const cs = getComputedStyle(e); const m = (cs.maskImage || cs.webkitMaskImage || '') + ' ' + (cs.backgroundImage || '');
    if (/\/brands\/(leboncoin|vestiaire)/.test(m) && vis(e)) marques.push(nom(e) + ' (masque)');
  }
  const lignes = [...document.querySelectorAll('[data-pf-bientot-ligne]')].filter(vis).map((e) => e.textContent.trim());
  const main = document.querySelector('.vrm-main') || document.querySelector('#root');
  const nTextes = main ? (main.innerText || '').trim().length : 0;
  // Les totaux montrés (pour comparer avant / après) : les grands chiffres d'Argent et de Ventes, tels que rendus.
  const chiffres = [...document.querySelectorAll('[data-heros-montant], [data-argent-total], [data-vendu-total], [data-toutes-n], [data-compta-total], .n-heros-chiffre, [data-chiffre-heros]')]
    .filter(vis).map((e) => ({ ou: nom(e), t: (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60) }));
  return { textes, marques, lignes, nTextes, chiffres };
}

(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const rapport = []; let rouges = 0, verts = 0;
  try {
    for (const vue of VUES) for (const W of LARGEURS) for (const theme of THEMES) for (const e of ECRANS) {
      if (e.public && vue !== 'proprio') continue;   // une page publique n'a pas de compte
      const suf = `${e.cle}-${vue}-${W}-${theme}`;
      let o;
      try {
        const b = RS.base();
        if (vue === 'client' || vue === 'lancement') b.abonnement = { ok: true, proprietaire: false, acces: true, plan: 'pro', ouvertes: ['vinted', 'ebay'] };
        // « lancement » : un vendeur du 31 décembre — Vinted et eBay, AUCUNE donnée Leboncoin ou Vestiaire (l'extension ne lit plus leurs
        // pages). « client » / « proprio » : la même base avec des données des quatre sites (celles que Julien a déjà) — rien ne doit les nommer.
        if (vue === 'lancement') { b.rows = b.rows.filter((r) => !/^(lbc_|vc_)/.test(r.id)); b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'ebay'], at: new Date().toISOString() }; }
        o = await P.ouvrir(nav, { W, sombre: theme === 'sombre', b, url: e.url, sansSession: !!e.sansSession });
        await o.pg.waitForSelector(e.sansSession ? '#root *' : '.vrm-main', { timeout: 30000 }).catch(() => {});
        await o.pg.waitForTimeout(3200);
        if (e.clic) { await o.pg.locator(e.clic).first().click({ timeout: 8000 }).catch(() => {}); await o.pg.waitForTimeout(1500); }
        if (e.evt) { await o.pg.evaluate((x) => window.dispatchEvent(new CustomEvent(x.nom, { detail: x.detail })), e.evt); await o.pg.waitForTimeout(2500); }
        const m = await o.pg.evaluate(relever);
        const url = o.pg.url();
        if (CAPTURES) await o.pg.screenshot({ path: path.join(SHOTS, `bientot-${suf}.png`), fullPage: false });
        const fautes = [];
        if (m.textes.length) fautes.push(`B1 ${m.textes.length} texte(s) nomment Leboncoin/Vestiaire`);
        if (m.marques.length) fautes.push(`B2 ${m.marques.length} marque(s) dessinée(s)`);
        if (m.lignes.length > 1 || (m.lignes.length && !e.liste)) fautes.push(`B3 ${m.lignes.length} ligne(s) « Bientôt »${e.liste ? '' : ' (écran sans liste de plateformes)'}`);
        if (o.erreurs.length) fautes.push(`B4 ${o.erreurs.length} erreur(s) de page`);
        if (m.nTextes < 20) fautes.push('B4 écran vide');
        rapport.push({ suf, ecran: e.cle, vue, W, theme, url, ...m, erreurs: o.erreurs.slice(0, 3), fautes });
        console.log(`${fautes.length ? '✗' : '✓'} ${suf}${fautes.length ? ' — ' + fautes.join(' · ') : ''}${m.lignes.length ? ' · « ' + m.lignes[0] + ' »' : ''}`);
        for (const t of m.textes.slice(0, 8)) console.log(`    B1 ${t.ou} : « ${t.t} »`);
        for (const t of m.marques.slice(0, 4)) console.log(`    B2 ${t}`);
        for (const x of o.erreurs.slice(0, 2)) console.log('    B4 ' + x.slice(0, 200));
        if (fautes.length) rouges++; else verts++;
      } catch (err) { rouges++; console.log(`✗ ${suf} : ${String(err.message || err).slice(0, 200)}`); }
      finally { if (o) await o.ctx.close().catch(() => {}); }
    }
  } finally { await nav.close(); P.srv.close(); }
  if (process.env.SORTIE_JSON) fs.writeFileSync(process.env.SORTIE_JSON, JSON.stringify(rapport, null, 1));
  console.log(`\nplateformes-bientot : ${verts} verts · ${rouges} rouges  (captures : ${SHOTS})`);
  process.exit(rouges ? 1 : 0);
})();
