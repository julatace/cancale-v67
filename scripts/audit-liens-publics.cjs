// AUDIT « LIENS DES PAGES PUBLIQUES » (4 déc., chantier A4 audit-site-4).
// Chaque page HTML servie telle quelle (index.html, public/**/*.html : accueil, pages légales, aide, récupération,
// retour de l'extension…) : chaque href / src LOCAL doit désigner un fichier qui existe (ou une route de vercel.json).
// Un lien mort ne lève aucune erreur à la compilation : le visiteur tombe sur une page blanche ou un 404.
// Usage : node scripts/audit-liens-publics.cjs [racine du dépôt]   (racine = un arbre `git archive` pour prouver le rouge)
'use strict';
const fs = require('fs'), path = require('path');
const R = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const pub = path.join(R, 'public');
const vj = JSON.parse(fs.readFileSync(path.join(R, 'vercel.json'), 'utf8'));
// Préfixe fixe de chaque route déclarée (« /r/:code(...) » → « /r/ »).
const routes = [...(vj.rewrites || []), ...(vj.redirects || [])].map((r) => r.source.split(':')[0].replace(/\(.*$/, '')).filter((s) => s.length > 1);
const pages = [];
(function parcourir(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) parcourir(p); else if (/\.html$/.test(f)) pages.push(p); } })(pub);
pages.push(path.join(R, 'index.html'));
const existe = (p) => { try { return fs.statSync(p).isFile(); } catch (_) { return false; } };
const morts = [];
let n = 0;
for (const f of pages) {
  const h = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  for (const m of h.matchAll(/\s(?:href|src)\s*=\s*["']([^"']+)["']/g)) {
    const brut = m[1];
    if (/^(https?:|mailto:|tel:|sms:|data:|blob:|#|javascript:|\{|\$)/i.test(brut)) continue;
    const u = brut.split(/[?#]/)[0];
    if (!u) continue;
    n++;
    if (u === '/' || /^\/(src|assets)\//.test(u)) continue;   // l'app (Vite) et ses paquets
    const abs = u.startsWith('/') ? path.join(pub, u) : path.join(path.dirname(f), u);
    if (existe(abs) || existe(abs + '.html') || existe(path.join(abs, 'index.html'))) continue;
    if (routes.some((r) => u.startsWith(r))) continue;
    morts.push(path.relative(R, f) + ' → ' + brut);
  }
}
for (const l of morts) console.log('❌ lien mort : ' + l);
console.log((morts.length ? '❌ ' : '✅ ') + `${pages.length} pages, ${n} liens locaux, ${morts.length} mort(s)`);
process.exit(morts.length ? 1 : 0);
