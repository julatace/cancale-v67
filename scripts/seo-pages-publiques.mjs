// ══════════════════════════════════════════════════════════════════════════
// LES PAGES PUBLIQUES POUR LES MOTEURS ET LES IA — REFAITES DEPUIS LA SOURCE (21 déc., landing-seo)
// ══════════════════════════════════════════════════════════════════════════
//   node scripts/seo-pages-publiques.mjs            écrit index.html (tête + JSON-LD), public/sitemap.xml, public/llms.txt
//   node scripts/seo-pages-publiques.mjs --verifier n'écrit rien ; sort en 1 si un fichier n'est plus ce que la source donne
// À relancer après un changement de prix (api/_lib/plan-offres.js), d'offre, de question ou de date (src/accueil-reglages.js).
// La règle : src/seo/pagesPubliques.js. Juge : scripts/audit-landing-seo.cjs.
// ══════════════════════════════════════════════════════════════════════════
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = process.env.VRM_RACINE || join(dirname(fileURLToPath(import.meta.url)), '..');
const S = await import(join(RACINE, 'src/seo/pagesPubliques.js'));
const lire = (p) => readFileSync(join(RACINE, p), 'utf8');

export function fabriquer() {
  const dates = {};
  for (const n of S.PAGES_LEGALES) { try { dates[`/legal/${n}.html`] = S.dateVisible(lire(`public/legal/${n}.html`)); } catch (_) {} }
  const aide = readdirSync(join(RACINE, 'public/aide')).filter((f) => /^[a-z-]+\.html$/.test(f) && f !== 'index.html').map((f) => f.replace(/\.html$/, '')).sort();
  return {
    'index.html': S.teteAccueil(lire('index.html')),
    'public/sitemap.xml': S.planDuSite({ dates, aide }),
    'public/llms.txt': S.llmsTxt(),
  };
}

const verifier = process.argv.includes('--verifier');
let differents = 0;
for (const [p, contenu] of Object.entries(fabriquer())) {
  let avant = null; try { avant = lire(p); } catch (_) {}
  if (avant === contenu) { console.log(`= ${p}`); continue; }
  differents++;
  if (verifier) console.log(`✗ ${p} n'est plus ce que la source donne (relancer node scripts/seo-pages-publiques.mjs)`);
  else { writeFileSync(join(RACINE, p), contenu); console.log(`✎ ${p}`); }
}
if (verifier) process.exit(differents ? 1 : 0);
