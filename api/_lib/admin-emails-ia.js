// ═══════════════════════════════════════════════════════════════════════════
// « E-MAILS À MIEUX LIRE » — L'ADMINISTRATION (22 déc. 2026, lot emails-ia) · `/api/compte?mode=pilotage&quoi=emails-ia`
// ═══════════════════════════════════════════════════════════════════════════
// Les GABARITS anonymisés que la lecture de secours par l'IA a consignés (api/_lib/email-ia-secours.js, ligne neutre
// `email_ia_gabarits`) : domaine de l'expéditeur, sujet normalisé, champs qui manquaient aux règles, texte en jetons
// (⟨CODE⟩, ⟨NUM⟩, ⟨DATE⟩…), combien de fois, ce que l'IA a trouvé. Triés par fréquence ; un gabarit marqué `regle`
// (une session a ajouté la règle) passe dans « déjà appris ». Plus les appels du jour (global, jamais par vendeur).
// Lecture seule : rien n'est écrit, rien n'est envoyé. Le propriétaire de l'installation seul (403 sinon, rien lu).
// `scripts/emails-gabarits.cjs` lit la même ligne (ou un export) et propose une RÈGLE à relire et tester.
// ═══════════════════════════════════════════════════════════════════════════
import { proprietaireInstallation } from './signalement.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { sbCle } from './cle.js';
import { ID_GABARITS, ID_PLAFONDS, IA_EMAIL, CHAMPS_EMAIL, jourParisIa } from './email-ia-secours.js';
import { cleIaPosee } from './ia-en-ligne.js';   // (22 déc., lot ia-banc-prod) la PRÉSENCE de la clé, lue là-bas seulement

const NEUTRE = '00000000-0000-0000-0000-000000000000';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Le tri, PUR : les nouveaux (sans règle) par fréquence puis le plus récent ; chaque champ re-validé (rien d'autre ne sort).
export function assemblerGabarits(d) {
  if (d === undefined) return null;
  const g = (d && d.gabarits && typeof d.gabarits === 'object') ? d.gabarits : {};
  const lignes = Object.entries(g).filter(([cle]) => /^[0-9a-f]{8,32}$/.test(cle)).map(([cle, x]) => ({
    cle, domaine: String((x && x.domaine) || '—').slice(0, 60), sujet: String((x && x.sujet) || '').slice(0, 200),
    manquants: Array.isArray(x && x.manquants) ? x.manquants.filter((k) => CHAMPS_EMAIL.includes(k)) : [],
    gabarit: String((x && x.gabarit) || '').slice(0, IA_EMAIL.gabaritMax), n: Math.max(0, Number(x && x.n) || 0),
    premier: String((x && x.premier) || ''), dernier: String((x && x.dernier) || ''),
    trouves: Object.fromEntries(CHAMPS_EMAIL.map((k) => [k, Math.max(0, Number(x && x.trouves && x.trouves[k]) || 0)]).filter(([, v]) => v > 0)),
    rejets: Math.max(0, Number(x && x.rejets) || 0), regle: !!(x && x.regle === true),
  }));
  lignes.sort((a, b) => b.n - a.n || b.dernier.localeCompare(a.dernier));
  return { nouveaux: lignes.filter((x) => !x.regle), appris: lignes.filter((x) => x.regle).length, total: lignes.length };
}

async function lireLigne(id, select, env, fetcher) {
  const url = env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
  try {
    const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${NEUTRE}&id=eq.${id}&select=${select}&limit=1`, { headers: sbCle(env.SUPABASE_SERVICE_KEY || '') });
    if (!r || !r.ok) return undefined;
    const j = await r.json();
    return Array.isArray(j) ? (j[0] || null) : undefined;
  } catch (_) { return undefined; }
}

export async function routeEmailsIaAdmin({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  if (!utilisateur || !UUID.test(String(utilisateur.id || ''))) return { code: 401, corps: { ok: false, raison: 'session' } };
  if (!env.SUPABASE_SERVICE_KEY) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'proprietaire-inconnu' } };
  if (String(utilisateur.id).toLowerCase() !== proprio) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  const [g, p] = await Promise.all([lireLigne(ID_GABARITS, 'data', env, fetcher), lireLigne(ID_PLAFONDS, 'jour:data->>jour,global:data->>global', env, fetcher)]);
  const gab = assemblerGabarits(g === undefined ? undefined : (g ? g.data : null));
  const jour = jourParisIa(maintenant);
  const aujourdhui = p === undefined ? null : { appels: p && p.jour === jour ? Number(p.global) || 0 : 0, plafond: IA_EMAIL.parJourGlobal, parVendeur: IA_EMAIL.parJourVendeur };
  return { code: 200, corps: { ok: true, branche: cleIaPosee(env), gabarits: gab, aujourdhui } };
}
