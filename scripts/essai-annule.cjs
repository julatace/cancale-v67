#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  L'ESSAI ANNULÉ D'UNE MIGRATION, FABRIQUÉ DEPUIS LA MIGRATION ELLE-MÊME (5 déc. 2026, lots de l'échelle de la base)
//
//    node scripts/essai-annule.cjs supabase/migrations/054-famille-index.sql            écrit supabase/essais/054-essai-annule.sql
//    node scripts/essai-annule.cjs supabase/migrations/054-famille-index.sql --verifie  rouge si le fichier écrit a divergé
//
//  L'essai = `begin;` + le SQL de la migration (sans `concurrently`, interdit dans une transaction ; `set` devient
//  `set local`) + les contrôles en lecture seule de `supabase/essais/{n°}-controles.sql` + `rollback;`. On le colle
//  AVANT la vraie migration : s'il passe jusqu'au bout, la migration passera ; et rien n'est gardé (ROLLBACK).
//  Le fichier n'est JAMAIS modifié à la main : l'audit du lot exige qu'il soit égal à ce que ce script fabrique.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');

function fabriquer(cheminMigration) {
  const nom = path.basename(cheminMigration);
  const num = (/^(\d{3})/.exec(nom) || [])[1];
  if (!num) throw new Error('nom de migration sans numéro : ' + nom);
  const sql = fs.readFileSync(cheminMigration, 'utf8');
  // Un `begin;` / `commit;` de PREMIER niveau (seul sur sa ligne) est retiré : l'essai enveloppe déjà tout dans SA
  // transaction. Un `rollback;` dans la migration n'a pas de sens : refusé.
  if (/^\s*rollback\s*;\s*$/im.test(sql)) throw new Error(nom + ' : la migration porte un rollback');
  const sansTx = sql.replace(/^\s*(begin|commit)\s*;\s*$/gim, '-- ($1 de la migration : l\'essai a sa propre transaction)');
  // Hors commentaires : `concurrently` retiré des seules instructions ; seul un `set …;` de PREMIER niveau (en début de
  // ligne et terminé par `;`) devient `set local` — jamais le `set search_path` d'une définition de fonction.
  const corps = sansTx.split('\n').map((l) => (/^\s*--/.test(l) ? l : l
    .replace(/\bconcurrently\s+/gi, '')
    .replace(/^set\s+(?!local\b)(.*;)\s*$/i, 'set local $1'))).join('\n');
  const ctrl = path.join(RACINE, 'supabase', 'essais', `${num}-controles.sql`);
  const controles = fs.existsSync(ctrl) ? fs.readFileSync(ctrl, 'utf8') : '';
  return {
    num,
    contenu: `-- ════════════════════════════════════════════════════════════════════════════\n` +
      `-- ESSAI ANNULÉ de ${nom} — FABRIQUÉ par scripts/essai-annule.cjs, ne pas modifier à la main.\n` +
      `-- Se colle tel quel : tout se déroule dans une transaction puis ROLLBACK — RIEN n'est gardé.\n` +
      `-- S'il s'arrête sur une erreur, la migration ne doit PAS être appliquée.\n` +
      `-- ════════════════════════════════════════════════════════════════════════════\n` +
      `begin;\n\n${corps.trim()}\n\n-- ── Contrôles (lecture seule) ──\n${controles.trim()}\n\nrollback;\n`,
  };
}

if (require.main === module) {
  const src = process.argv[2];
  if (!src) { console.error('usage : node scripts/essai-annule.cjs <migration.sql> [--verifie]'); process.exit(2); }
  const { num, contenu } = fabriquer(path.resolve(src));
  const dest = path.join(RACINE, 'supabase', 'essais', `${num}-essai-annule.sql`);
  if (process.argv.includes('--verifie')) {
    const ok = fs.existsSync(dest) && fs.readFileSync(dest, 'utf8') === contenu;
    console.log(ok ? `✅ ${path.relative(RACINE, dest)} = l'essai fabriqué depuis la migration` : `❌ ${path.relative(RACINE, dest)} a divergé de la migration : relancer le script`);
    process.exit(ok ? 0 : 1);
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, contenu);
  console.log('écrit', path.relative(RACINE, dest));
}
module.exports = { fabriquer };
