// (30 déc., lancement) L'interrupteur `PLATEFORMES_BIENTOT` (src/plateformesVisibles.js, recopié dans l'extension) cache Leboncoin
// et Vestiaire à l'écran. Les audits qui éprouvent leur MÉCANISME (accès facultatifs, scripts de page, « Arrive bientôt » des
// clients, offre par plateforme) le jouent INTERRUPTEUR COUPÉ : c'est ce code qui reviendra quand on le rebasculera, il doit
// rester juste. Ce qui est caché aujourd'hui est jugé par scripts/audit-plateformes-bientot.cjs (section V).
const fs = require('fs'), path = require('path'), os = require('os');
const LIGNE = "const PLATEFORMES_BIENTOT = Object.freeze(['leboncoin', 'vestiaire']);";
const COUPEE = 'const PLATEFORMES_BIENTOT = Object.freeze([]);';
const sansInterrupteur = (texte) => String(texte).split(LIGNE).join(COUPEE);
// Une copie du fichier, interrupteur coupé, dans un dossier temporaire (le même nom de fichier) ; sans interrupteur : le fichier.
function copieSansInterrupteur(fichier) {
  const t = fs.readFileSync(fichier, 'utf8');
  if (!t.includes(LIGNE)) return fichier;
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sans-interrupteur-'));
  const f = path.join(d, path.basename(fichier));
  fs.writeFileSync(f, sansInterrupteur(t));
  process.on('exit', () => { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) { /* rien */ } });
  return f;
}
module.exports = { LIGNE, COUPEE, sansInterrupteur, copieSansInterrupteur };
