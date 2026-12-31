// ══════════════════════════════════════════════════════════════════════════
// LES PAGES PUBLIQUES POUR LES MOTEURS ET LES IA — REFAITES DEPUIS LA SOURCE (21 déc., landing-seo)
// ══════════════════════════════════════════════════════════════════════════
//   node scripts/seo-pages-publiques.mjs            écrit index.html (tête + JSON-LD + hreflang), public/sitemap.xml, public/llms.txt,
//                                                   et (24 déc.) la vitrine statique en cinq langues (src/seo/vitrine.js)
//   node scripts/seo-pages-publiques.mjs --verifier n'écrit rien ; sort en 1 si un fichier n'est plus ce que la source donne
// À relancer après un changement de prix (api/_lib/plan-offres.js), d'offre, de question ou de date (src/accueil-reglages.js).
// La règle : src/seo/pagesPubliques.js. Juge : scripts/audit-landing-seo.cjs.
// ══════════════════════════════════════════════════════════════════════════
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = process.env.VRM_RACINE || join(dirname(fileURLToPath(import.meta.url)), '..');
const S = await import(join(RACINE, 'src/seo/pagesPubliques.js'));
const V = await import(join(RACINE, 'src/seo/vitrine.js'));   // (24 déc.) la vitrine en cinq langues
const CC = await import(join(RACINE, 'src/vitrine/casClients.js'));
const lire = (p) => readFileSync(join(RACINE, p), 'utf8');

export function fabriquer() {
  const dates = {};
  for (const n of S.PAGES_LEGALES) { try { dates[`/legal/${n}.html`] = S.dateVisible(lire(`public/legal/${n}.html`)); } catch (_) {} }
  const aide = readdirSync(join(RACINE, 'public/aide')).filter((f) => /^[a-z-]+\.html$/.test(f) && f !== 'index.html').map((f) => f.replace(/\.html$/, '')).sort();
  return {
    'index.html': S.teteAccueil(lire('index.html')),
    'public/sitemap.xml': S.planDuSite({ dates, aide, casClients: CC.CAS_CLIENTS.map((c) => c.slug) }),
    'public/llms.txt': S.llmsTxt(),
    ...V.pagesVitrine(),
    'public/404.html': V.page404(),   // (30 déc., v18-pret) la page des adresses sans page (audit-vitrine V10)
  };
}

const verifier = process.argv.includes('--verifier');
let differents = 0;
for (const [p, contenu] of Object.entries(fabriquer())) {
  let avant = null; try { avant = lire(p); } catch (_) {}
  if (avant === contenu) { console.log(`= ${p}`); continue; }
  differents++;
  if (verifier) console.log(`✗ ${p} n'est plus ce que la source donne (relancer node scripts/seo-pages-publiques.mjs)`);
  else { mkdirSync(dirname(join(RACINE, p)), { recursive: true }); writeFileSync(join(RACINE, p), contenu); console.log(`✎ ${p}`); }
}
if (verifier) process.exit(differents ? 1 : 0);
