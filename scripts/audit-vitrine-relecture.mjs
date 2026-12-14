// Audit (10 déc., train-10dec-b) : une relecture des colis à retirer ne vide pas la vitrine d’Achats (banc onglets-v3 « rien ne bouge »).
// Rouge sur le code d’avant (2 KO). node scripts/audit-vitrine-relecture.mjs [racine]
import path from "path"; import { fileURLToPath } from "url";
const RACINE = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const m = await import(RACINE + '/src/achats/vitrineRetraits.js');
const pt = (k) => ({ cle: k, arrives: [{ cle: k + 'c', code: '1' }] });
const att = (ms) => new Promise((r) => setTimeout(r, ms));
const n = () => (m.lireRetraitsVitrine() || {}).points?.length ?? 'undef';
const lu = () => (m.lireRetraitsVitrine() || {}).lu;
let ok = true; const dit = (c, l) => { console.log((c ? 'OK ' : 'KO ') + l); if (!c) ok = false; };
m.poserRetraitsVitrine({ points: [pt('a'), pt('b')], lu: true });
dit(n() === 2, 'lus : 2 points');
m.poserRetraitsVitrine({ points: [], lu: false });
dit(n() === 2 && lu(), 'relecture « pas lu » : les 2 points restent');
m.poserRetraitsVitrine({ points: [], lu: true });
dit(n() === 2, 'vide tout juste publié : les points restent');
await att(300);
m.poserRetraitsVitrine({ points: [pt('a'), pt('b')], lu: true });
await att(1600);
dit(n() === 2, 'vide puis les mêmes points 300 ms plus tard : rien ne bouge, même après 1,5 s');
m.poserRetraitsVitrine({ points: [], lu: true });
for (let i = 0; i < 6; i++) { await att(300); m.poserRetraitsVitrine({ points: [], lu: true }); }
dit(n() === 0, 'vide republié à chaque rendu : appliqué après 1,5 s');
m.poserRetraitsVitrine({ points: [pt('z')], lu: true });
dit(n() === 1, 'de nouveaux points : tout de suite');
m.poserRetraitsVitrine(undefined);
dit(n() === 'undef', 'changement de compte : vidé tout de suite');
process.exit(ok ? 0 : 1);
