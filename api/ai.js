// api/ai.js — UN SEUL mode actif : l'IA EN LIGNE des offres payées (`?mode=en-ligne`, 22 déc. 2026). Tout le reste répond 410 `retire`
// (le plan Hobby plafonne à 12 fonctions : une ancienne app ou une ancienne extension qui l'appelle reçoit une réponse
// claire, jamais une erreur muette).
//
// ⚠️⚠️ (28 nov. 2026, lot ia-sans-cle) AUCUNE IA GRATUITE NE PASSE PAR LE SERVEUR. Julien : « je ne veux pas avoir à
//    mettre de clé, ni pour moi ni pour les utilisateurs ». Les anciens modes (rédaction d'annonce, `reply`,
//    `rangement`) sont RETIRÉS : l'IA gratuite tourne dans le navigateur (src/iaNavigateur.js), sinon les règles.
// ⚠️⚠️ (18 déc. 2026, lot sans-cle-detourage) LE DÉTOURAGE NON PLUS : il se fait dans le navigateur (src/studioPhoto.js).
//    Une ancienne extension qui l'appelle reçoit 410 `retire` et garde la photo d'origine.
// ⚠️⚠️ (22 déc. 2026, lot ia-en-ligne) SEULE EXCEPTION, décidée par Julien (« Oui » à « On change la règle "aucune clé
//    IA" pour permettre une IA payante ? », puis la décision finale : Tout VRM 25 annonces + 500 réponses, Illimité sans
//    limite affichée) : l'IA EN LIGNE, `?mode=en-ligne`, api/_lib/ia-en-ligne.js — la clé du fournisseur dans la
//    variable Vercel `IA_EN_LIGNE_CLE` seulement, un appel seulement pour un abonné PAYÉ, crédit pris AVANT, toutes les
//    gardes côté serveur (scripts/audit-ia-en-ligne.cjs l'EXÉCUTE avec un faux fournisseur). Aucune clé n'est lue
//    ailleurs dans ce fichier.

import './_lib/sans-bruit.js';
import { routeIaEnLigne, fournisseurGemini, MODELE_DEFAUT, IA_EN_LIGNE } from './_lib/ia-en-ligne.js';
import { utilisateurDe } from './_lib/session.js';
import { sbCle } from './_lib/cle.js';
import { fetchAvecDelai } from './_lib/fetch-delai.js';
import { proprietaireInstallation } from './_lib/signalement.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const UUID = /^[0-9a-f-]{36}$/i;

// Les lectures et la RPC de l'IA en ligne, par la clé de service. `undefined` = pas su (⇒ aucun appel au fournisseur).
async function lireJson(chemin) {
  const S = process.env.SUPABASE_SERVICE_KEY || '';
  if (!S) return undefined;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${chemin}`, { headers: sbCle(S), signal: AbortSignal.timeout(8000) });
    if (!r.ok) return undefined;
    const j = await r.json();
    return Array.isArray(j) ? j : undefined;
  } catch (_) { return undefined; }
}
export const depsIaEnLigne = () => ({
  utilisateurDe,
  cle: process.env.IA_EN_LIGNE_CLE || '',
  modele: process.env.IA_EN_LIGNE_MODELE || MODELE_DEFAUT,
  async lireAbonnement(owner) {
    if (!UUID.test(owner)) return undefined;
    const a = await lireJson(`abonnements?owner=eq.${encodeURIComponent(owner)}&select=plan,statut,fin_periode&limit=1`);
    return a === undefined ? undefined : (a[0] || null);
  },
  async lireCompteurs(owner, periode) {
    const l = await lireJson(`ia_compteurs?owner=eq.${encodeURIComponent(owner)}&periode=eq.${encodeURIComponent(periode)}&select=sorte,n`);
    if (l === undefined) return undefined;
    const o = { annonce: 0, reponse: 0 };
    for (const x of l) if (x && (x.sorte === 'annonce' || x.sorte === 'reponse')) o[x.sorte] = Number(x.n) || 0;
    return o;
  },
  async lireGlobal(periode) {
    const l = await lireJson(`ia_global?periode=eq.${encodeURIComponent(periode)}&select=micro`);
    return l === undefined ? undefined : (l[0] ? Number(l[0].micro) || 0 : 0);
  },
  // Combien de comptes ont touché le plafond de sécurité caché ce mois (un nombre : jamais qui).
  async lireAlertes(periode) {
    const { annonces, reponses } = IA_EN_LIGNE.illimite;
    const l = await lireJson(`ia_compteurs?periode=eq.${encodeURIComponent(periode)}&or=(and(sorte.eq.annonce,n.gte.${annonces}),and(sorte.eq.reponse,n.gte.${reponses}))&select=owner`);
    return l === undefined ? undefined : new Set(l.map((x) => x && x.owner)).size;
  },
  async rpc(nom, params) {
    const S = process.env.SUPABASE_SERVICE_KEY || '';
    if (!S) return { ok: false };
    try {
      const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/rpc/${nom}`, { method: 'POST', headers: { ...sbCle(S), 'Content-Type': 'application/json' }, body: JSON.stringify(params), signal: AbortSignal.timeout(8000) });
      if (!r.ok) return { ok: false };
      return { ok: true, data: await r.json() };
    } catch (_) { return { ok: false }; }
  },
  fournisseur: (d) => fournisseurGemini(d),
  proprietaire: () => proprietaireInstallation(),
});

async function lireCorps(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (_) { return null; } }
  return null;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');   // (11 nov., B116) la réponse ne se met jamais en cache
  if (req.query && req.query.mode === 'en-ligne') {
    if (req.method !== 'POST') return res.status(405).json({ ok: false, raison: 'POST seulement' });
    return routeIaEnLigne(req, res, await lireCorps(req), depsIaEnLigne());
  }
  const detourage = !!(req.query && req.query.mode === 'detourage');
  res.status(410).json({ ok: false, ready: false, reason: 'retire', moteur: 'navigateur',
    message: detourage
      ? 'Le détourage se fait maintenant dans VRM (Studio photo), sans clé : mets ton extension à jour.'
      : "L'IA de VRM tourne maintenant dans ton navigateur, sans clé : recharge la page." });
}
