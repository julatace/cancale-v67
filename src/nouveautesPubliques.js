// ═══════════════════════════════════════════════════════════════════════════
// LA PAGE PUBLIQUE vrm.center/nouveautes (1er déc., lot « nouveautes-publique »)
// docs/passation/2026-12-01-nouveautes-publique.md
// ═══════════════════════════════════════════════════════════════════════════
// Générée AU BUILD (vite.config.js, greffon `nouveautesPubliques`) depuis
// `NOUVEAUTES` (src/nouveautes.js, « Quoi de neuf ») : jamais écrite à la main,
// jamais en retard sur l'app — chaque lot qui ajoute sa ligne la publie.
// Lue par quelqu'un qui n'est PAS client :
//   · le propriétaire seul (`pour: 'proprietaire'`) n'y est jamais ;
//   · une ligne qui parle de la cuisine interne (banc, audit, migration,
//     branche, Supabase, Vercel…) n'y est pas ;
//   · « Extension 5.476.0 : … » ⇒ « … » (un numéro de version ne dit rien) ;
//   · la version « article » d'un texte (`titreArt`, `phraseArt`) d'abord : un
//     visiteur ne vend pas forcément des sneakers ;
//   · groupée par SEMAINE (lundi de Paris), la plus récente en haut.
// Module PUR : exécuté par scripts/audit-nouveautes-publiques.cjs.
// ═══════════════════════════════════════════════════════════════════════════

import { nommeCachee } from './plateformesVisibles.js';
export const POUR_PUBLIC = Object.freeze(['tous', 'sneakers', 'autre', 'pro']);
// Les mots de la cuisine : une ligne qui en porte un n'est pas publique.
export const MOTS_INTERNES = /\b(banc|bancs|audit|audits|migration|branche|commit|supabase|vercel|julien|cron|webhook|fixture|mutation|serverless)\b|`|#\d|claude\//i;
const SIGLES_INTERNES = /\b(PR|CI)\b/;
const interne = (s) => MOTS_INTERNES.test(s) || SIGLES_INTERNES.test(s);
const VERSION = /\b(?:l['’]\s*)?extension\s+\d+\.\d+(?:\.\d+)*\s*(?::\s*)?/gi;
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

const propre = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
// « Extension 5.476.0 : clics et frappe » ⇒ « Clics et frappe » ; ailleurs ⇒ « l’extension ».
export function sansVersion(s) {
  const t = propre(s);
  const debut = t.match(/^extension\s+\d+\.\d+(?:\.\d+)*\s*:\s*/i);
  let out = debut ? t.slice(debut[0].length) : t;
  out = out.replace(VERSION, 'l’extension ').replace(/\s+/g, ' ').trim();
  if (!out) return '';
  // « eBay » garde sa minuscule ; seule une phrase coupée de son début prend sa majuscule.
  return debut && !/^e[A-Z]/.test(out) ? out.charAt(0).toUpperCase() + out.slice(1) : out;
}

// Le lundi (AAAA-MM-JJ) de la semaine d'une date 'AAAA-MM-JJ' ; '' si illisible.
export function lundiDe(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return '';
  const t = Date.parse(date + 'T12:00:00Z');
  if (!Number.isFinite(t)) return '';
  const j = new Date(t).getUTCDay();   // 0 = dimanche
  const recul = (j + 6) % 7;
  // Une date de CALENDRIER (midi UTC, aucun fuseau en jeu) : ses champs UTC, écrits à la main.
  const d = new Date(t - recul * 864e5);
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${z(d.getUTCMonth() + 1)}-${z(d.getUTCDate())}`;
}
export function libelleSemaine(lundi) {
  const [a, m, j] = String(lundi).split('-').map(Number);
  return `Semaine du ${j === 1 ? '1er' : j} ${MOIS[m - 1]} ${a}`;
}

// Une ligne de NOUVEAUTES ⇒ { id, date, titre, phrase } publique, ou null.
export function lignePublique(n) {
  if (!n || typeof n !== 'object') return null;
  if (!POUR_PUBLIC.includes(n.pour)) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(n.date || ''))) return null;
  const titre = sansVersion(n.titreArt || n.titre);
  const phrase = sansVersion(n.phraseArt || n.phrase);
  if (!titre) return null;
  if (interne(titre) || interne(phrase)) return null;
  if (nommeCachee(titre) || nommeCachee(phrase)) return null;   // (30 déc., lancement) une plateforme cachée n'est pas nommée (src/plateformesVisibles.js)
  return { id: String(n.id), date: n.date, titre, phrase };
}

// Les semaines, de la plus récente à la plus ancienne ; dans une semaine, l'ordre du fichier
// (le plus récent d'abord). Un même titre deux fois dans la semaine n'est dit qu'une fois.
export function semainesPubliques(nouveautes) {
  const parLundi = new Map();
  for (const n of Array.isArray(nouveautes) ? nouveautes : []) {
    const l = lignePublique(n);
    if (!l) continue;
    const lundi = lundiDe(l.date);
    if (!lundi) continue;
    if (!parLundi.has(lundi)) parLundi.set(lundi, []);
    const liste = parLundi.get(lundi);
    if (liste.some((x) => x.titre.toLowerCase() === l.titre.toLowerCase())) continue;
    liste.push(l);
  }
  return [...parLundi.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0))
    .map(([lundi, lignes]) => ({ lundi, libelle: libelleSemaine(lundi), lignes: lignes.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)) }));
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// La page entière (statique : aucun script en ligne, la feuille et le thème du centre d'aide).
export function pageNouveautes(nouveautes) {
  const semaines = semainesPubliques(nouveautes);
  const n = semaines.reduce((a, s) => a + s.lignes.length, 0);
  const corps = semaines.map((s) => `  <section class="nv-semaine" data-semaine="${esc(s.lundi)}">
    <h2>${esc(s.libelle)}</h2>
    <ul class="nv-liste">
${s.lignes.map((l) => `      <li data-nouveaute="${esc(l.id)}"><b>${esc(l.titre)}</b>${l.phrase ? `<span>${esc(l.phrase)}</span>` : ''}</li>`).join('\n')}
    </ul>
  </section>`).join('\n');
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Nouveautés de VRM</title>
<meta name="description" content="Ce qui change dans VRM, semaine après semaine.">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/vrm-icon-v7-192.png">
<link rel="canonical" href="/nouveautes">
<link rel="stylesheet" href="/aide/aide.css">
<link rel="stylesheet" href="/nouveautes.css">
<script src="/aide/aide.js"></script>
</head>
<body data-nouveautes-publiques="${n}">
<main>
  <header class="tete"><a href="/" class="marque"><img src="/vrm-logo-v7-96.png" alt="" width="32" height="32"><span>VRM <em>Nouveautés</em></span></a><a class="ouvrir" href="/">Ouvrir VRM</a></header>
  <h1>Nouveautés</h1>
  <p class="chapo">Ce qui change dans VRM, semaine après semaine.</p>
${corps}
  <footer class="pied"><p><a href="/">vrm.center</a> · <a href="/aide">Aide</a> · <a href="/tarifs">Prix</a></p></footer>
</main>
</body>
</html>
`;
}
