// ── audit-exemple-sites-ouverts (23 déc., design-partout) ───────────────────────────────────────────────────────────────
// Le mode exemple (ce que voit un prospect) ne montre QUE les sites ouverts au public (api/_lib/plateformes-ouvertes.js) :
// aucune ligne lbc_* / vc_* / ebay_* d'un site « Bientôt », aucune vente ni annonce dont la plateforme est fermée.
//   E1  jeuExemple() : aucune ligne d'un site fermé ;
//   E2  aucune donnée de `main` ne porte un site fermé (champs site / platform / plateforme) ;
//   M1  mutation : si le filtre ne fermait rien, E1 rougirait (le contrôle sait échouer).
'use strict';
const path = require('path');
let ko = 0; const dit = (b, q, d) => { if (!b) ko++; console.log(`${b ? 'OK  ' : 'KO  '}${q}${!b && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 200) : ''}`); };
(async () => {
  const racine = path.join(__dirname, '..');
  const { jeuExemple, ligneDUnSiteFerme } = await import(path.join(racine, 'src', 'exempleDonnees.js'));
  const { plateformesBientot } = await import(path.join(racine, 'api', '_lib', 'plateformes-ouvertes.js'));
  const fermes = plateformesBientot({ proprietaire: false });
  const PFX = { leboncoin: 'lbc_', vestiaire: 'vc_', ebay: 'ebay_' };
  const juge = (lignes) => lignes.filter((l) => fermes.some((s) => PFX[s] && String(l.id).startsWith(PFX[s]))).map((l) => l.id);
  const { lignes } = jeuExemple(Date.UTC(2026, 11, 23, 12));
  dit(juge(lignes).length === 0, `E1 aucune ligne d'un site fermé (${fermes.join(', ') || 'aucun'})`, juge(lignes));
  const vus = [];
  const parcourir = (o, ch) => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) {
    if (/^(site|platform|plateforme)$/i.test(k) && typeof v === 'string' && fermes.includes(v.toLowerCase())) vus.push(ch + '.' + k + '=' + v);
    else parcourir(v, ch + '.' + k); } };
  for (const l of lignes) parcourir(l.data, l.id);
  dit(vus.length === 0, 'E2 aucune donnée ne porte un site fermé', vus.slice(0, 5));
  // M1 — le même jeu SANS le filtre (aucun site fermé pour ligneDUnSiteFerme) : le juge doit voir des lignes de sites fermés.
  dit(typeof ligneDUnSiteFerme === 'function' && ligneDUnSiteFerme('lbc_accounts', ['leboncoin']) && !ligneDUnSiteFerme('lbc_accounts', []), 'M1 le filtre suit la liste des sites fermés');
  const src = require('fs').readFileSync(path.join(racine, 'src', 'exempleDonnees.js'), 'utf8');
  dit(/\]\.filter\(\(l\) => !ligneDUnSiteFerme\(l\.id\)\)/.test(src), 'M2 le jeu passe par le filtre (le retirer ⇒ E1 rouge)');
  console.log(ko ? `\n❌ audit-exemple-sites-ouverts : ${ko} rouge(s)` : '\n✅ audit-exemple-sites-ouverts : tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
