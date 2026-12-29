// ═══════════════════════════════════════════════════════════════════════════
// JOURNAL DE SÉCURITÉ d'un vendeur (29 déc., lot journal-securite) — RÈGLE PURE
// ═══════════════════════════════════════════════════════════════════════════
// Une ligne `vrm_journal_securite` par vendeur (SA ligne app_data, owner = lui,
// écrite par le serveur seul). Événements : connexion d'un appareil nouveau,
// changement d'e-mail, de mot de passe, de double vérification, export des
// données, demande de suppression du compte.
// Petite : 100 événements au plus (les plus récents gardés). AUCUNE IP en clair :
// une empreinte courte (SHA-256 salé, 12 caractères) ; aucune géolocalisation.
// Branchement dans api/compte.js : PAS ENCORE FAIT (voir la passation du lot).
// Tenu par scripts/audit-journal-securite.cjs.
// ═══════════════════════════════════════════════════════════════════════════
import { createHash } from 'node:crypto';

export const LIGNE_JOURNAL_SECURITE = 'vrm_journal_securite';
export const JOURNAL_MAX = 100;
export const TYPES_SECURITE = Object.freeze(['appareil_nouveau', 'email_change', 'mot_de_passe_change', 'mfa_change', 'export_donnees', 'suppression_demandee']);

// Empreinte courte d'une IP : jamais l'IP elle-même. Sans sel (variable absente) ⇒ null (pas su), jamais l'IP.
export function empreinteIp(ip, sel) {
  const s = String(ip || '').trim();
  if (!s || !sel) return null;
  return createHash('sha256').update(String(sel) + '|' + s).digest('hex').slice(0, 12);
}

// Ajoute un événement à un journal (tableau) et rend le NOUVEAU journal, borné à JOURNAL_MAX, le plus récent d'abord.
// Type inconnu ⇒ rien n'est ajouté (null). Seuls des champs courts et connus sont gardés.
export function ajouterEvenement(journal, ev, { maintenant = Date.now(), sel = '' } = {}) {
  if (!ev || !TYPES_SECURITE.includes(ev.type)) return null;
  const ligne = { type: ev.type, ts: Number.isFinite(ev.ts) ? ev.ts : maintenant };
  if (ev.appareil) ligne.appareil = String(ev.appareil).slice(0, 60);
  const h = empreinteIp(ev.ip, sel);
  if (h) ligne.ip = h;
  const avant = Array.isArray(journal) ? journal.filter(x => x && TYPES_SECURITE.includes(x.type)) : [];
  return [ligne, ...avant].sort((a, b) => b.ts - a.ts).slice(0, JOURNAL_MAX);
}
