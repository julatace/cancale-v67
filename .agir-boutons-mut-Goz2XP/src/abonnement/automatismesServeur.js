// ═══════════════════════════════════════════════════════════════════════════
// LES RÉGLAGES DES AUTOMATISMES DU GRATUIT ET DE L'EXTENSION, PAR LE SERVEUR (21 déc.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (21 déc.) : au Gratuit et à l'Extension, l'écran Automatismes reste net et modifiable. La base n'écrit rien au
// nom de ces comptes (RLS) : un réglage d'automatisme rangé par `save` (App.jsx, `save.serveur`) part aussi par
// `POST /api/compte?mode=automatismes` (api/_lib/automatismes.js : liste fermée, fusion dans `main` sous condition).
//   · `parLeServeur(cle, abo)` : seulement une clé de la liste fermée, abonnement obligatoire, offre Gratuit ou
//     Extension, jamais le propriétaire ; « pas su » (réponse absente) ⇒ non (l'écriture ordinaire suit son cours) ;
//   · les fiches (`vinted_annonce_numeros`) : seulement les fiches dont `min` ou `refuse` a changé, et seulement ces deux
//     champs (`fichesPrixChangees`) — rien d'autre ne part ;
//   · `envoyerAutomatisme` rend { ok, raison } ; un refus est dit, jamais avalé.
// ═══════════════════════════════════════════════════════════════════════════
import { CLES_AUTOMATISMES, CLE_FICHES, CHAMPS_FICHE } from '../../api/_lib/automatismes-cles.js';
import { PLANS_APERCU } from './offresApp.js';

export const ROUTE_AUTOMATISMES = '/api/compte?mode=automatismes';

export function parLeServeur(cle, abo) {
  if (!abo || typeof abo !== 'object' || abo.obligatoire !== true || abo.proprietaire === true) return false;
  return PLANS_APERCU.includes(abo.plan) && CLES_AUTOMATISMES.includes(String(cle || ''));
}

// Les fiches dont le prix mini ou le seuil de refus a changé, réduites à ces deux champs : `null` = rien à envoyer.
export function fichesPrixChangees(avant, apres) {
  const A = avant && typeof avant === 'object' && !Array.isArray(avant) ? avant : {};
  const B = apres && typeof apres === 'object' && !Array.isArray(apres) ? apres : {};
  const out = {};
  for (const [id, f] of Object.entries(B)) {
    if (!f || typeof f !== 'object') continue;
    const a = A[id] && typeof A[id] === 'object' ? A[id] : {};
    if (CHAMPS_FICHE.some((c) => JSON.stringify(a[c] ?? null) !== JSON.stringify(f[c] ?? null))) {
      const r = {};
      for (const c of CHAMPS_FICHE) if (f[c] != null && f[c] !== '') r[c] = f[c];
      out[id] = r;
    }
  }
  return Object.keys(out).length ? out : null;
}

// Ce qui part pour UNE sauvegarde : `null` = rien (pas une clé de la liste, ou aucune fiche changée).
export function demandeAutomatisme(cle, avant, apres) {
  if (!CLES_AUTOMATISMES.includes(String(cle || ''))) return null;
  if (cle === CLE_FICHES) { const v = fichesPrixChangees(avant, apres); return v ? { cle, valeur: v } : null; }
  return { cle, valeur: apres === undefined ? null : apres };
}

export async function envoyerAutomatisme(demande, { fetcher = (typeof fetch === 'function' ? fetch : null), entetes = {} } = {}) {
  if (!demande || !fetcher) return { ok: false, raison: 'demande' };
  try {
    const r = await fetcher(ROUTE_AUTOMATISMES, { method: 'POST', headers: { ...entetes, 'Content-Type': 'application/json' }, body: JSON.stringify(demande), cache: 'no-store' });
    const j = r ? await r.json().catch(() => null) : null;
    if (r && r.ok && j && j.ok === true) return { ok: true, raison: null };
    return { ok: false, raison: (j && j.raison) || 'pas-su' };
  } catch (_) { return { ok: false, raison: 'pas-su' }; }
}
