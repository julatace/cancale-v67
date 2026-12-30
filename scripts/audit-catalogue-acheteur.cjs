// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LA PAGE DU CATALOGUE QUE VOIT L'ACHETEUR (29 déc., revue api-sécurité n° 8, 9, 10, 25, 26)
//        node scripts/audit-catalogue-acheteur.cjs
// ═══════════════════════════════════════════════════════════════════════════
// EXÉCUTE api/_lib/catalogue-prive.js :
//   A1 base illisible ou clé absente (503) ⇒ « momentanément indisponible, réessaie » — jamais « ce lien a expiré » (§5) ;
//      un lien inconnu (404) ⇒ « n'existe pas » ;
//   A2 trop de visites (429) ⇒ une PAGE dans la langue du visiteur (5 langues), jamais le JSON adressé au vendeur
//      (api/compte.js : la route du catalogue n'appelle pas `refuserTropVite`) ;
//   A3 le noir du kit (#0d0d0f, plaques graphite, filet), aucune ombre portée, aucune bascule claire ;
//      un titre sans espace se coupe (`overflow-wrap` sur h1 et .t) ;
//   A4 sous le titre, UNE phrase de 8 mots au plus (« 12 articles · jusqu'au 5 janvier »).
'use strict';
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const sansBalises = (h) => String(h || '').replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '\n');
(async () => {
  const C = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'catalogue-prive.js')).href);
  const jeton = 'c'.repeat(43);
  const JET = (C.RE_JETON_CATALOGUE && C.RE_JETON_CATALOGUE.test(jeton)) ? jeton : (() => { for (const n of [32, 40, 43, 48, 64]) for (const ch of ['a', 'A', '0']) { const t = ch.repeat(n); if (!C.RE_JETON_CATALOGUE || C.RE_JETON_CATALOGUE.test(t)) return t; } return jeton; })();
  const panne = async () => new Response('<html>522</html>', { status: 522 });
  for (const [nom, deps] of [['base illisible', { cle: 'k', fetch: panne }], ['clé absente', { cle: '' }]]) {
    const r = await C.traiterCatalogue({ base: 'https://base.exemple', methode: 'GET', jeton: JET, langue: 'fr', ...deps });
    const t = sansBalises(r.body);
    dit(r.status === 503 && /indisponible/i.test(t) && /Réessaie/.test(t) && !/n’existe pas|expiré|retiré/.test(t), `A1 ${nom} (503) : « momentanément indisponible, réessaie », jamais « expiré »`, `${r.status} ${t.replace(/\s+/g, ' ').trim().slice(0, 90)}`);
  }
  { const vide = async () => new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } });
    const r = await C.traiterCatalogue({ base: 'https://base.exemple', cle: 'k', fetch: vide, methode: 'GET', jeton: JET, langue: 'fr' });
    dit(r.status === 404 && /n’existe pas/.test(sansBalises(r.body)), 'A1 lien inconnu (404) : « ce lien n’existe pas »', String(r.status)); }
  // A2
  const langues = ['fr', 'en', 'es', 'it', 'de'];
  const pages = typeof C.pageTropVite === 'function' ? langues.map((l) => [l, C.pageTropVite(l, 120)]) : [];
  dit(pages.length === 5 && pages.every(([l, h]) => new RegExp(`<html lang="${l}"`).test(h) && /\b2\b/.test(sansBalises(h))) && new Set(pages.map(([, h]) => sansBalises(h))).size === 5, 'A2 trop de visites : une page HTML dans chacune des 5 langues, avec le délai (2 min)');
  const cmp = fs.readFileSync(path.join(RACINE, 'api', 'compte.js'), 'utf8');
  const fn = (cmp.match(/async function catalogue\(req, res\) \{[\s\S]*?\n\}/) || [''])[0];
  dit(fn && /prendreDebitPublic\('catalogue'/.test(fn) && !/refuserTropVite\(/.test(fn) && /pageTropVite\(/.test(fn) && /Retry-After/.test(fn) && /429/.test(fn), 'A2 api/compte.js : le débit du catalogue répond la page (429, Retry-After), pas le JSON du vendeur');
  // A3
  const h = C.pageCatalogue({ paires: Array.from({ length: 12 }, (_, i) => ({ titre: 'SélectionJordan1RetroHighOGChicago2024', marque: 'Nike', taille: '42', prix: 120 + i, photo: '' })), expire: '2027-01-05T10:00:00Z', titre: 'SélectionJordan1RetroHighOGChicago2024', langue: 'fr' });
  const style = (h.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1];
  dit(/#0d0d0f/i.test(style) && /#171719/i.test(style) && /#2d2d30/i.test(style) && !/box-shadow/.test(style) && !/prefers-color-scheme/.test(style) && !/#F5F5F7|#1C1C1E|--carte:#fff\b/i.test(style) && /color-scheme:dark/.test(style), 'A3 le noir du kit (#0d0d0f, graphite #171719, filet #2d2d30), sans ombre ni bascule claire', style.slice(0, 120));
  dit(/h1\{[^}]*overflow-wrap:anywhere/.test(style) && /\.t\{[^}]*overflow-wrap:anywhere/.test(style), 'A3 un titre long sans espace se coupe (h1 et .t)');
  // A4
  const sous = sansBalises((h.match(/<p class="sous">[\s\S]*?<\/p>/) || [''])[0]).replace(/&[a-z#0-9]+;/g, "'").trim();
  const mots = sous.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
  dit(mots > 0 && mots <= 8 && /12 articles/.test(sous) && /janvier/.test(sous), 'A4 sous le titre : une phrase de 8 mots au plus (le nombre et l’échéance)', `${mots} mots : « ${sous} »`);
  console.log(ko ? `\n❌ audit-catalogue-acheteur : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-catalogue-acheteur : ${ok} vert(s), 0 rouge`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
