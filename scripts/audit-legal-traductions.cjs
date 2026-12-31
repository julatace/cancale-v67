// ════════════════════════════════════════════════════════════════════════════
// AUDIT DES DOCUMENTS LÉGAUX TRADUITS (24 déc., prop. 79 — décision de Julien : « une traduction fidèle, sans rien
// ajouter ; la version française fait foi, et chaque page le dit »). Lecture seule.
//   L1 chaque document (CGV, CGU, confidentialité ; depuis le 30 déc. mentions légales, cookies, rétractation) existe en
//      en, es, it, de, et sa source est signée ;
//   L2 FIDÈLE : même forme que le français (titres, articles, lignes de tableau, gras, champs de l'éditeur, ancres, liens) ;
//   L3 À JOUR : la source traduit le français ACTUEL (empreinte) — sinon la page le dit, et ce contrôle rougit ;
//   L4 la page publiée est exactement ce que le générateur donne (rien écrit à la main) ;
//   L5 chaque page dit « seule la version française fait foi », renvoie au français, porte lang, canonique et hreflang ;
//   L6 les mots d'attente d'editeur.js dans chaque langue sont ceux du dictionnaire (une seule source) ;
//   L7 le plan du site nomme chaque page traduite ;
//   L8 (30 déc.) TOUT le dossier légal français est traduit (seule la page de l'extension reste en français), et le plan
//      du site comme la barre des pages le savent (LEGAUX_TRADUITS = DOCS_TRADUITS).
//   `--prouve` : chaque mutation doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');

function verifierPage(html, l, doc) {
  const out = [];
  if (!new RegExp(`<html lang="${l}">`).test(html)) out.push('lang absent');
  if (!/data-legal-traduction="[a-z]{2}"/.test(html)) out.push('avertissement « fait foi » absent');
  if (!html.includes(`href="/legal/${doc}.html" hreflang="fr"`)) out.push('lien vers le français absent');
  if (!html.includes(`<link rel="canonical" href="https://vrm.center/legal/${l}/${doc}.html">`)) out.push('canonique');
  for (const x of ['fr', 'en', 'es', 'it', 'de', 'x-default']) if (!new RegExp(`hreflang="${x}" href="https://vrm\\.center/legal/`).test(html)) out.push('hreflang ' + x);
  return out;
}

async function juger(mut = {}) {
  const L = await import(pathToFileURL(path.join(R, 'scripts/legal-traductions.mjs')).href);
  const rouges = [];
  const plan = mut.plan != null ? mut.plan : lire('public/sitemap.xml');
  const editeur = mut.editeur != null ? mut.editeur : lire('public/legal/editeur.js');
  const S = await import(pathToFileURL(path.join(R, 'src/seo/pagesPubliques.js')).href);
  const docs = mut.docs || L.DOCS_TRADUITS, legaux = mut.legaux || S.LEGAUX_TRADUITS;
  for (const d of S.PAGES_LEGALES.filter((x) => x !== 'extension')) {
    if (!docs.includes(d)) rouges.push(`L8 ${d} : document légal français sans traduction (DOCS_TRADUITS)`);
    if (!legaux.includes(d)) rouges.push(`L8 ${d} : absent de LEGAUX_TRADUITS (plan du site)`);
  }
  for (const l of L.LANGUES_LEGAL) {
    const D = (await import(pathToFileURL(path.join(R, `src/i18n/langues/${l}/vitrine.js`)).href)).default;
    const mots = new RegExp(`${l}: \\['([^']+)', '([^']+)'\\]`).exec(editeur);
    if (!mots || mots[1] !== D['vtr.lg.attente.mediateur'] || mots[2] !== D['vtr.lg.aCompleter']) rouges.push(`L6 ${l} : editeur.js ≠ dictionnaire`);
    for (const d of L.DOCS_TRADUITS) {
      const id = `${l}/${d}`;
      const src = L.lireSource(l, d);
      if (!src) { rouges.push(`L1 ${id} : source absente`); continue; }
      if (!src.signe) rouges.push(`L1 ${id} : source non signée`);
      const frMain = mut.frMain && mut.frMain[d] != null ? mut.frMain[d] : L.mainFr(lire(`public/legal/${d}.html`));
      const corps = mut.corps && mut.corps[id] != null ? mut.corps[id] : src.corps;
      const e = L.ecarts(frMain, corps);
      if (e.length) rouges.push(`L2 ${id} : pas la forme du français — ${e.join(' ; ')}`);
      if (src.signe !== L.empreinte(frMain)) rouges.push(`L3 ${id} : le français a changé depuis la traduction (retraduire ce qui a changé, puis node scripts/legal-traductions.mjs --signer ${id})`);
      const p = `public/legal/${l}/${d}.html`;
      let publie = null; try { publie = mut.page && mut.page[id] != null ? mut.page[id] : lire(p); } catch (_) {}
      if (!mut.frMain) {
        const attendu = (await L.fabriquerPage(l, d)).html;
        if (publie !== attendu) rouges.push(`L4 ${p} n'est pas ce que le générateur donne (node scripts/legal-traductions.mjs)`);
      }
      if (publie) for (const x of verifierPage(publie, l, d)) rouges.push(`L5 ${id} : ${x}`);
      if (!plan.includes(`<loc>https://vrm.center/legal/${l}/${d}.html</loc>`)) rouges.push(`L7 ${id} : absent du plan du site`);
    }
  }
  return rouges;
}

(async () => {
  const rouges = await juger();
  const L0 = await import(pathToFileURL(path.join(R, 'scripts/legal-traductions.mjs')).href);
  for (const r of rouges) console.log('✗ ' + r);
  console.log(rouges.length ? `audit-legal-traductions : ${rouges.length} rouge(s)` : `audit-legal-traductions : vert (${L0.LANGUES_LEGAL.length * L0.DOCS_TRADUITS.length} pages, fidèles, à jour, « le français fait foi »)`);
  if (process.argv.includes('--prouve')) {
    const L = await import(pathToFileURL(path.join(R, 'scripts/legal-traductions.mjs')).href);
    const src = L.lireSource('en', 'cgv').corps, page = lire('public/legal/de/cgu.html'), fr = L.mainFr(lire('public/legal/confidentialite.html'));
    const mutations = [
      ['un article de liste perdu dans la traduction', { corps: { 'en/cgv': src.replace(/<li>[\s\S]*?<\/li>\n/, '') } }, 'L2'],
      ['une phrase en gras ajoutée', { corps: { 'en/cgv': src.replace('<p>', '<p><b>Note.</b> ') } }, 'L2'],
      ['un lien inventé', { corps: { 'en/cgv': src.replace('</h1>', '</h1>\n<p><a href="/ailleurs">x</a></p>') } }, 'L2'],
      ['le français change (une phrase de plus)', { frMain: { confidentialite: fr.replace('</h1>', '</h1><p>Nouvelle phrase.</p>') } }, 'L3'],
      ['l’avertissement « fait foi » retiré', { page: { 'de/cgu': page.replace(/data-legal-traduction="de"/, '') } }, 'L5'],
      ['un hreflang retiré', { page: { 'de/cgu': page.replace(/<link rel="alternate" hreflang="it"[^>]*>/, '') } }, 'L5'],
      ['une page modifiée à la main', { page: { 'de/cgu': page.replace('Datenschutz', 'Daten') } }, 'L4'],
      ['un mot d’editeur.js différent', { editeur: lire('public/legal/editeur.js').replace("'wird benannt'", "'wird ernannt'") }, 'L6'],
      ['un document légal retiré des traductions', { docs: ['cgv', 'cgu', 'confidentialite'] }, 'L8'],
      ['le plan du site qui ignore les cookies traduits', { legaux: ['cgv', 'cgu', 'confidentialite', 'mentions-legales', 'retractation'] }, 'L8'],
      ['une page absente du plan du site', { plan: lire('public/sitemap.xml').replace('<loc>https://vrm.center/legal/it/cgu.html</loc>', '<loc>x</loc>') }, 'L7'],
    ];
    let ok = 0;
    for (const [nom, mut, code] of mutations) {
      const r = await juger(mut);
      const vu = r.some((x) => x.startsWith(code));
      console.log(`${vu ? '✓' : '✗'} mutation « ${nom} » ${vu ? 'attrapée' : 'PAS attrapée'} (${code})`);
      if (vu) ok++;
    }
    console.log(`--prouve : ${ok}/${mutations.length}`);
    if (ok !== mutations.length) process.exit(1);
  }
  process.exit(rouges.length ? 1 : 0);
})();
