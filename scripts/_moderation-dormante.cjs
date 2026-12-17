// ════════════════════════════════════════════════════════════════════════════
//  LA MODÉRATION DORMANTE (17 déc., ext. 5.683)
// ════════════════════════════════════════════════════════════════════════════
//  Julien, 17 déc. : « Arrête la modération ça me soule » — `ALERTE_MODERATION`
//  est FAUX (src/moderationVinted.js, recopié dans background.js) : ni événement,
//  ni notification, ni arrêt (audit-sans-moderation.cjs l'exige).
//  La mécanique reste dans le code, dormante. Les audits qui la jugent
//  (audit-alerte-moderation, audit-ext-5428) l'exécutent sur une COPIE du
//  background.js où le drapeau est remis à `true` : si Julien la rallume un jour,
//  elle tient toujours ses règles. Un fichier sans drapeau (code d'avant le
//  17 déc.) est rendu tel quel.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const DRAPEAU = '\nconst ALERTE_MODERATION = false;';
function avecAlerteModeration(src) {
  const txt = fs.readFileSync(src, 'utf8');
  if (!txt.includes(DRAPEAU)) return src;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moderation-dormante-'));
  const f = path.join(dir, path.basename(src));
  fs.writeFileSync(f, txt.replace(DRAPEAU, '\nconst ALERTE_MODERATION = true;'));
  return f;
}
module.exports = { avecAlerteModeration };
