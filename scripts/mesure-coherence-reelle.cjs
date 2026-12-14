// ════════════════════════════════════════════════════════════════════════════
// L’AUDIT DES DONNÉES RÉELLES (11 déc., lot coherence-donnees) — nommé `mesure-coherence-reelle` :
// `audit-donnees-reelles.cjs` est déjà le gardien des adresses réelles (2 déc.), et un `audit-*` est lancé par la CI sans clé. — LECTURE SEULE.
//
//   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/mesure-coherence-reelle.cjs
//
// Refait, sur la VRAIE base, le contrôle de cohérence de chaque famille de lignes de
// `app_data` (api/_lib/coherence-base.js — la même règle que le contrôle de nuit,
// greffé sur le cron du matin : aucune fonction de plus). N'imprime que des
// COMPTAGES : jamais un pseudo, un titre, un montant, un identifiant.
//
// Garanties (vérifiées par scripts/audit-coherence-donnees.cjs) :
//   · seules des requêtes GET partent (`lire` refuse toute autre méthode) ;
//   · chaque lecture est projetée (`select=` sans `data` entier) et paginée (`Range`) ;
//   · rien n'est écrit, nulle part (ni base, ni fichier).
// Sans clé : dit comment le lancer et sort (code 2), sans rien lire.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const R = path.join(__dirname, '..');

const URL_BASE = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const CLE = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const PAGE = 1000;

// La seule porte vers la base : GET, projeté, paginé.
async function lire(chemin, { methode = 'GET' } = {}) {
  if (methode !== 'GET') throw new Error('mesure-coherence-reelle : lecture seule (GET uniquement)');
  if (!/[?&]select=/.test(chemin) || /select=(?:[^&]*,)?data(?:,|&|$)/.test(chemin)) throw new Error('mesure-coherence-reelle : lecture non projetée refusée');
  const out = [];
  for (let de = 0; ; de += PAGE) {
    const r = await fetch(`${URL_BASE}/rest/v1/${chemin}`, { method: 'GET', headers: { apikey: CLE, Authorization: `Bearer ${CLE}`, Range: `${de}-${de + PAGE - 1}`, 'Range-Unit': 'items' } });
    if (!r.ok && r.status !== 206) return null;
    const j = await r.json();
    if (!Array.isArray(j)) return null;
    out.push(...j);
    if (j.length < PAGE) return out;
  }
}

async function main() {
  if (!URL_BASE || !CLE) {
    console.log('mesure-coherence-reelle : SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont nécessaires (lecture seule). Rien n’a été lu.');
    process.exit(2);
  }
  const B = await import('file://' + path.join(R, 'api', '_lib', 'coherence-base.js'));
  const L = await B.lireCoherence({ lireTout: (p) => lire(p) });
  const { vendeurs, mesures } = B.calculerCoherence(L);
  console.log(`Cohérence des données — ${vendeurs} vendeur(s), lecture seule`);
  for (const [famille, lignes] of Object.entries(L)) console.log(`  lu · ${famille} : ${Array.isArray(lignes) ? lignes.length + ' lignes' : 'pas su'}`);
  let defauts = 0;
  for (const k of B.MESURES) {
    const v = mesures[k];
    if (Number.isInteger(v) && v > 0 && k !== 'achats-anciens-lignes' && k !== 'ventes-a-envoyer-par-etat') defauts += 1;
    console.log(`  ${v == null ? '—' : String(v).padStart(5)}  ${k}`);
  }
  console.log(`${defauts} famille(s) en défaut`);
}

if (require.main === module) main().catch((e) => { console.log('mesure-coherence-reelle : ' + String((e && e.message) || e)); process.exit(1); });
module.exports = { lire };
