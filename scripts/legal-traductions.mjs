// ══════════════════════════════════════════════════════════════════════════
// LES DOCUMENTS LÉGAUX TRADUITS — CGV, CGU, CONFIDENTIALITÉ EN ANGLAIS, ESPAGNOL, ITALIEN, ALLEMAND (24 déc., prop. 79)
// ══════════════════════════════════════════════════════════════════════════
// Décision de Julien du 24 déc. : « une traduction fidèle, sans rien ajouter ; la version française reste celle qui fait foi,
// et chaque page le dit ».
//   node scripts/legal-traductions.mjs              écrit public/legal/{en,es,it,de}/{cgv,cgu,confidentialite}.html
//   node scripts/legal-traductions.mjs --verifier   n'écrit rien ; sort en 1 si une page n'est plus ce que la source donne
//   node scripts/legal-traductions.mjs --signer en/cgv   pose, en tête de la source traduite, l'empreinte du français ACTUEL
//                                                    (à faire SEULEMENT après avoir retraduit ce qui a changé en français)
// LES SOURCES : scripts/legal-traductions/{l}/{doc}.html — le CORPS traduit (du <h1> à la fin), sans la ligne « Dernière mise
// à jour » (posée ici, à la date française). Première ligne : `<!-- fr:XXXXXXXXXXXX -->`, l'empreinte du <main> français
// traduit. Les liens s'écrivent comme en français (`/legal/cgu.html`) : ils sont menés ici vers la page de la même langue.
// FIDÉLITÉ CONTRÔLÉE (scripts/audit-legal-traductions.cjs, `structure`) : mêmes titres h2, mêmes articles de liste, mêmes
// lignes de tableau, mêmes champs de l'éditeur (`data-e`), mêmes ancres (`id`), mêmes liens que le français.
// PÉRIMÉE : si le français change (son empreinte n'est plus celle de la source), la page traduite le DIT en tête (« la version
// française a changé… lis la version française ») et l'audit rougit jusqu'à la nouvelle traduction — jamais une traduction
// qui se présente comme à jour alors qu'elle ne l'est plus.
// ══════════════════════════════════════════════════════════════════════════
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = process.env.VRM_RACINE || join(dirname(fileURLToPath(import.meta.url)), '..');
export const LANGUES_LEGAL = ['en', 'es', 'it', 'de'];
// (30 déc., v18-pret) + mentions légales, formulaire de rétractation, cookies : tout le dossier légal sauf la page de
// l'extension (en français seulement). L'ordre est celui de la barre des pages françaises.
export const DOCS_TRADUITS = ['mentions-legales', 'cgu', 'cgv', 'confidentialite', 'cookies', 'retractation'];
const LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
const SITE = 'https://vrm.center';
const lire = (p) => readFileSync(join(RACINE, p), 'utf8');

const DICOS = {};
async function dico(l) {
  if (!DICOS[l]) DICOS[l] = (await import(pathToFileURL(join(RACINE, `src/i18n/langues/${l}/vitrine.js`)).href)).default;
  return DICOS[l];
}
const tDe = (D) => (cle, p = {}) => {
  const v = D[cle];
  if (v == null) throw new Error(`legal-traductions : clé absente ${cle}`);
  return String(v).replace(/\{(\w+)\}/g, (m, k) => (p[k] == null ? m : String(p[k])));
};
const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Le <main> français, et son empreinte (espaces normalisés : un retour à la ligne ne périme rien).
export function mainFr(html) {
  const m = /<main>([\s\S]*?)<\/main>/.exec(String(html || ''));
  if (!m) throw new Error('legal-traductions : <main> introuvable');
  return m[1];
}
export const empreinte = (main) => createHash('sha256').update(String(main).replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 12);
// « Dernière mise à jour : 23 décembre 2026 (version 9) » ⇒ { iso: '2026-12-23', version: '9' }
const MOIS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export function majFr(main) {
  const m = /Dernière mise à jour\s*:\s*(\d{1,2})(?:er)?\s+([a-zéû]+)\s+(\d{4})(?:\s*\(version\s*(\d+)\))?/i.exec(main);
  if (!m) return null;
  const mois = MOIS_FR.indexOf(m[2].toLowerCase());
  if (mois < 0) return null;
  return { iso: `${m[3]}-${String(mois + 1).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`, version: m[4] || null };
}
// Le corps à comparer : sans la ligne de date (posée par ce script).
const sansMaj = (h) => String(h).replace(/<p class="maj">[\s\S]*?<\/p>/, '');

// LA FIDÉLITÉ, mesurée sur la forme : ce qu'une traduction ne doit ni ajouter ni perdre.
export function structure(corps) {
  const h = sansMaj(String(corps).replace(/<!--[\s\S]*?-->/g, ''));
  const compte = (re) => (h.match(re) || []).length;
  return {
    h1: compte(/<h1[\s>]/g), h2: compte(/<h2[\s>]/g), p: compte(/<p[\s>]/g), li: compte(/<li[\s>]/g), tr: compte(/<tr[\s>]/g), td: compte(/<t[dh][\s>]/g),
    gras: compte(/<b>|<strong>/g),
    champs: (h.match(/data-e="[a-z]+"/g) || []).join(','),
    ancres: (h.match(/\sid="[^"]+"/g) || []).map((x) => x.trim()).join(','),
    attributs: (h.match(/\sdata-[a-z-]+=""/g) || []).map((x) => x.trim()).join(','),
    liens: (h.match(/href="[^"]+"/g) || []).join(','),
  };
}
export function ecarts(fr, tr) {
  const a = structure(fr), b = structure(tr), out = [];
  for (const k of Object.keys(a)) if (a[k] !== b[k]) out.push(`${k} : français ${JSON.stringify(a[k])} ≠ traduction ${JSON.stringify(b[k])}`);
  return out;
}

export function lireSource(l, doc) {
  const p = `scripts/legal-traductions/${l}/${doc}.html`;
  if (!existsSync(join(RACINE, p))) return null;
  const brut = lire(p);
  const m = /^<!-- fr:([0-9a-f]{12}) -->\n?/.exec(brut);
  return { chemin: p, signe: m ? m[1] : null, corps: m ? brut.slice(m[0].length) : brut };
}

// Les liens vers un document traduit restent dans la langue ; les autres (la page de l'extension) vont au français, qui seul
// existe.
const RE_TRADUIT = new RegExp(`href="/legal/(${DOCS_TRADUITS.join('|')})\\.html(#[^"]*)?"`, 'g');
const mener = (corps, l) => corps.replace(RE_TRADUIT, (m, d, a) => `href="/legal/${l}/${d}.html${a || ''}"`);

export function alternates(doc) {
  return [
    `<link rel="alternate" hreflang="fr" href="${SITE}/legal/${doc}.html">`,
    ...LANGUES_LEGAL.map((x) => `<link rel="alternate" hreflang="${x}" href="${SITE}/legal/${x}/${doc}.html">`),
    `<link rel="alternate" hreflang="x-default" href="${SITE}/legal/${doc}.html">`,
  ].join('\n');
}

export async function fabriquerPage(l, doc) {
  const D = await dico(l), t = tDe(D);
  const main = mainFr(lire(`public/legal/${doc}.html`));
  const src = lireSource(l, doc);
  if (!src) throw new Error(`legal-traductions : source absente scripts/legal-traductions/${l}/${doc}.html`);
  const maj = majFr(main);
  const dateL = maj ? new Date(maj.iso + 'T12:00:00Z').toLocaleDateString(LOCALES[l], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) + (maj.version ? ` (v${maj.version})` : '') : '—';
  const perimee = src.signe !== empreinte(main);
  const nav = DOCS_TRADUITS.map((d) => `<a href="/legal/${l}/${d}.html"${d === doc ? ' aria-current="page"' : ''}>${esc(t('vtr.lg.titre.' + d))}</a>`).join('');
  const autres = [['extension', 'extension']]
    .map(([f, k]) => `<a href="/legal/${f}.html" hreflang="fr" lang="fr">${esc(t('vtr.lg.autre.' + k))}</a>`).join(' · ');
  // Le corps : le <h1> d'abord, puis la date et l'avertissement « seule la version française fait foi », puis le texte.
  const corps = mener(src.corps.trim(), l);
  const iH1 = corps.indexOf('</h1>');
  if (iH1 < 0) throw new Error(`legal-traductions : ${l}/${doc} sans <h1>`);
  const avis = `<p class="maj">${esc(t('vtr.lg.maj', { date: dateL }))}</p>
<div class="encadre" data-legal-traduction="${l}" data-legal-perimee="${perimee ? '1' : '0'}"><p><b>${esc(t('vtr.lg.foi.titre'))}.</b> ${esc(t('vtr.lg.foi.texte'))} <a href="/legal/${doc}.html" hreflang="fr" lang="fr">${esc(t('vtr.lg.foi.lien'))}</a></p>${perimee ? `<p data-legal-perimee-texte=""><b>${esc(t('vtr.lg.perimee'))}</b></p>` : ''}</div>`;
  const html = `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t('vtr.lg.titre.' + doc))} — VRM</title>
<meta name="description" content="${esc(t('vtr.lg.desc.' + doc))}">
<link rel="canonical" href="${SITE}/legal/${l}/${doc}.html">
${alternates(doc)}
<meta name="robots" content="index,follow">
<link rel="icon" type="image/png" href="/vrm-icon-v7-192.png">
<link rel="stylesheet" href="/legal/legal.css">
</head>
<body>
<div class="page">
<header><img src="/vrm-logo-v7-192.png" alt=""><a href="/${l}/">VRM</a></header>
<nav aria-label="${esc(t('vtr.lg.nav'))}">${nav}</nav>
<main>
${corps.slice(0, iH1 + 5)}
${avis}
${corps.slice(iH1 + 5).trim()}
<p class="maj">${esc(t('vtr.lg.autres'))} : ${autres}</p>
</main>
<footer>${esc(t('vtr.lg.pied'))}</footer>
</div>
<script src="/legal/editeur.js"></script>
</body>
</html>
`;
  return { html, perimee, signe: src.signe, actuelle: empreinte(main), maj };
}

export async function fabriquerTout() {
  const out = {};
  for (const l of LANGUES_LEGAL) for (const d of DOCS_TRADUITS) out[`public/legal/${l}/${d}.html`] = await fabriquerPage(l, d);
  return out;
}

const principal = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (principal) {
  const iSigner = process.argv.indexOf('--signer');
  if (iSigner > 0) {
    const [l, d] = String(process.argv[iSigner + 1] || '').split('/');
    const src = lireSource(l, d);
    if (!src) { console.error(`✗ source absente : ${l}/${d}`); process.exit(1); }
    const main = mainFr(lire(`public/legal/${d}.html`));
    const e = ecarts(main, src.corps);
    if (e.length) { console.error(`✗ ${l}/${d} n'a pas la forme du français :\n  ${e.join('\n  ')}`); process.exit(1); }
    writeFileSync(join(RACINE, src.chemin), `<!-- fr:${empreinte(main)} -->\n${src.corps}`);
    console.log(`✎ ${src.chemin} signée fr:${empreinte(main)}`);
    process.exit(0);
  }
  const verifier = process.argv.includes('--verifier');
  let differents = 0;
  for (const [p, r] of Object.entries(await fabriquerTout())) {
    let avant = null; try { avant = lire(p); } catch (_) {}
    if (r.perimee) console.log(`⚠ ${p} : le français a changé depuis la traduction (fr:${r.signe} ≠ fr:${r.actuelle}) — la page le dit`);
    if (avant === r.html) { console.log(`= ${p}`); continue; }
    differents++;
    if (verifier) console.log(`✗ ${p} n'est plus ce que la source donne (relancer node scripts/legal-traductions.mjs)`);
    else { mkdirSync(dirname(join(RACINE, p)), { recursive: true }); writeFileSync(join(RACINE, p), r.html); console.log(`✎ ${p}`); }
  }
  if (verifier) process.exit(differents ? 1 : 0);
}
