// Fabrique le bloc <statut-commande-regle> de background.js : la COPIE exacte de api/_lib/statut-commande.js et des
// règles de site qu'il lit (vestiaire-regle.js, ventes-regle.js), enfermée dans une fonction (aucun nom ne fuit dans
// le fond). Utilisé par scripts/audit-statut-commandes.cjs (--recopie, et le contrôle « copie exacte »).
const fs = require('fs');
const path = require('path');
const { parse } = require('@babel/parser');

const DEPUIS = {
  'api/_lib/vestiaire-regle.js': ['objet', 'VC_VENTE_ETAPES', 'etapeMotVc', 'vcVenteAnnulee', 'ETAPES_APRES_ENVOI', 'STATUT_EN_LIVRAISON', 'msVc', 'expeditionVc', 'heureAExpedierVc', 'STATUT_ENVOI_ATTENDU', 'envoiAttenduVc', 'VC_ETAT_ACTION', 'attendEnvoiLuVc', 'aExpedierVc'],
  'api/_lib/ventes-regle.js': ['lbcAnnulee', 'lbcFinalisee', 'lbcExpediee'],
};
function declarations(src, noms) {
  const ast = parse(src, { sourceType: 'module' });
  const out = [];
  for (const nom of noms) {
    const n = ast.program.body.find((x) => {
      const d = x.type === 'ExportNamedDeclaration' ? x.declaration : x;
      if (!d) return false;
      if (d.type === 'FunctionDeclaration') return d.id && d.id.name === nom;
      if (d.type === 'VariableDeclaration') return d.declarations.some((v) => v.id && v.id.name === nom);
      return false;
    });
    if (!n) throw new Error('déclaration absente : ' + nom);
    const d = n.type === 'ExportNamedDeclaration' ? n.declaration : n;
    out.push(src.slice(d.start, d.end));
  }
  return out.join('\n');
}
function corpsStatut(src) {
  return src.split('\n').filter((l) => !/^import /.test(l)).join('\n').replace(/^export /gm, '');
}
function bloc(racine) {
  const lire = (f) => fs.readFileSync(path.join(racine, f), 'utf8');
  const parts = Object.entries(DEPUIS).map(([f, noms]) => `// — de ${f}\n` + declarations(lire(f), noms));
  parts.push('// — api/_lib/statut-commande.js\n' + corpsStatut(lire('api/_lib/statut-commande.js')));
  return '// <statut-commande-regle> — COPIE de api/_lib/statut-commande.js et des règles de site qu’il lit (scripts/audit-statut-commandes.cjs --recopie). Ne pas modifier ici.\n'
    + 'const STATUT_COMMANDE = (() => {\n' + parts.join('\n') + '\nreturn { statutVenteVc, statutVenteLbc, normSuiviSc, STATUTS_COMMANDE };\n})();\n// </statut-commande-regle>';
}
const RE_BLOC = /\/\/ <statut-commande-regle>[\s\S]*?\/\/ <\/statut-commande-regle>/;
module.exports = { bloc, RE_BLOC };
