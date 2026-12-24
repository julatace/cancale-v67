// ═══════════════════════════════════════════════════════════════════════════
// DE L'INSCRIPTION AU PREMIER CHIFFRE — LE TEMPS, MESURÉ EN PRODUCTION (24 déc. 2026, proposition 255)
// ═══════════════════════════════════════════════════════════════════════════
// Le premier résultat est le moment qui fait payer, et personne ne savait s'il arrive en 3 min ou en 40. Le serveur range
// déjà, pour chaque compte, la PREMIÈRE date de chaque étape du parcours (api/_lib/parcours-essai.js, `vrm_parcours.faits` :
// extension branchée, dressing lu — c'est là que « Ton premier résultat » montre ses chiffres —, bénéfice réel…) et
// Supabase Auth la date de création du compte. Ce module en tire, POUR L'ADMIN SEUL (le propriétaire de l'installation,
// api/_lib/parcours-comptes.js), des NOMBRES PAR ÉTAPE — jamais un compte, jamais une date :
//   · combien ont atteint l'étape, le temps MÉDIAN depuis l'inscription (en minutes), la répartition par tranches
//     (≤ 5 min · ≤ 15 · ≤ 1 h · ≤ 24 h · plus) ;
//   · où ils s'arrêtent : la première étape PAS faite, pour chacun.
// Anonymat (la règle de src/mesureDemarrage.js) : rien du tout sous 5 comptes mesurés ; une médiane et des tranches
// seulement si 5 au moins ont atteint l'étape. Le propriétaire, le propriétaire NEUTRE et ceux qui ont coupé la mesure
// du démarrage (Paramètres → Données, `vrm_mesure_demarrage_coupee`) ne comptent pas.
// « Pas su » (§5) : une lecture ratée ⇒ `{ ok: false }` ; un compte créé AVANT le 23 déc. (le registre `faits` n'existait
// pas : ses dates disent quand l'app l'a remarqué, pas quand il l'a fait) n'est pas mesuré, et c'est dit (`avant`).
// JS pur : scripts/audit-propositions-251.cjs l'exécute et le mute.
// ═══════════════════════════════════════════════════════════════════════════

export const DEBUT_MESURE_FAITS = Date.parse('2026-12-23T00:00:00Z');
export const ETAPES_DELAI = Object.freeze(['extension', 'dressing', 'numeros', 'benefice']);
// L'ordre du parcours (src/parcoursEssai/regle.js ETAPES_PARCOURS, sans `compte`, toujours fait) : la marche manquée.
export const ORDRE_ARRET = Object.freeze(['extension', 'dressing', 'numeros', 'benefice', 'colis', 'republier', 'favoris']);
export const TRANCHES_MIN = Object.freeze([5, 15, 60, 1440]);
export const SEUIL_DELAI = 5;
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const mediane = (xs) => { const a = [...xs].sort((x, y) => x - y); const n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : Math.round((a[n / 2 - 1] + a[n / 2]) / 2)) : null; };
const tranche = (m) => { const i = TRANCHES_MIN.findIndex((t) => m <= t); return i < 0 ? 'plus' : String(TRANCHES_MIN[i]); };

// `comptes` : [{ id, cree (ms) }] ou null ; `parcours` : [{ owner, f: { etape: ISO } }] ou null ; `coupes` : Set d'owners.
export function delaisPremierResultat({ comptes, parcours, coupes = new Set(), proprio = null, seuil = SEUIL_DELAI } = {}) {
  if (!Array.isArray(comptes) || !Array.isArray(parcours)) return { ok: false, raison: 'base' };
  const faits = new Map();
  for (const r of parcours) {
    const o = String((r && r.owner) || '').toLowerCase();
    if (UUID.test(o) && r.f && typeof r.f === 'object' && !Array.isArray(r.f)) faits.set(o, r.f);
  }
  const exclus = new Set([NEUTRE, String(proprio || '').toLowerCase()]);
  let avant = 0;
  const mesures = [];
  for (const c of comptes) {
    const id = String((c && c.id) || '').toLowerCase();
    if (!UUID.test(id) || exclus.has(id) || (coupes && coupes.has(id))) continue;
    const cree = Number(c.cree);
    if (!Number.isFinite(cree)) continue;
    if (cree < DEBUT_MESURE_FAITS) { avant++; continue; }
    const f = faits.get(id) || {};
    const min = {};
    for (const e of ORDRE_ARRET) {
      const t = Date.parse(String(f[e] || ''));
      if (Number.isFinite(t) && t >= cree - 60000) min[e] = Math.max(0, Math.round((t - cree) / 60000));
    }
    mesures.push(min);
  }
  const n = mesures.length;
  if (n < seuil) return { ok: true, assez: false, seuil, avant };
  const etapes = ETAPES_DELAI.map((etape) => {
    const xs = mesures.map((m) => m[etape]).filter((v) => Number.isFinite(v));
    if (xs.length < seuil) return { etape, atteinte: xs.length, mediane: null, tranches: null };
    const tr = Object.fromEntries([...TRANCHES_MIN.map(String), 'plus'].map((k) => [k, 0]));
    for (const v of xs) tr[tranche(v)] += 1;
    return { etape, atteinte: xs.length, mediane: mediane(xs), tranches: tr };
  });
  const arrets = Object.fromEntries([...ORDRE_ARRET, 'fini'].map((k) => [k, 0]));
  for (const m of mesures) arrets[ORDRE_ARRET.find((e) => !Number.isFinite(m[e])) || 'fini'] += 1;
  return { ok: true, assez: true, seuil, n, avant, etapes, arrets };
}
