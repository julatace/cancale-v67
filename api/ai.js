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
import { routeIaEnLigne, fournisseurGemini, IA_EN_LIGNE, cleNumIa, cleIaEnLigne, palierIaEnLigne, modeleIaEnLigne, listerModelesGemini, ID_BANC, CACHE_IA } from './_lib/ia-en-ligne.js';
import { lireVerdictsBanc, viderMemoireVerdicts } from './_lib/ia-ouverture.js';
import { modifierLigneCas } from './_lib/cas.js';
import { utilisateurDe } from './_lib/session.js';
import { sbCle } from './_lib/cle.js';
import { fetchAvecDelai } from './_lib/fetch-delai.js';
import { proprietaireInstallation } from './_lib/signalement.js';
import { planServeur, accesDeRequete } from './_lib/offres-serveur.js';
import { corsExtension } from './_lib/cors-extension.js';   // (22 déc., 5.764) l'IA en ligne appelée par l'extension (Orion : préalable CORS)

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
function modifierJournal(id, owner, modifier) {
  const S = process.env.SUPABASE_SERVICE_KEY || '';
  if (!S || !UUID.test(String(owner || ''))) return Promise.resolve(null);
  return modifierLigneCas({ url: SUPABASE_URL, entetes: sbCle(S), owner, id, modifier });
}
export const depsIaEnLigne = () => ({
  utilisateurDe,
  cle: cleIaEnLigne(),
  palier: palierIaEnLigne(),   // (23 déc.) `IA_EN_LIGNE_PALIER=payant`, confirmé par Julien ; sinon fermée aux clients
  modele: modeleIaEnLigne(),
  // (24 déc., lot ia-jetons) les réponses identiques du MÊME vendeur, en mémoire de l'instance (jamais en base) ; le banc n'en a pas.
  cache: CACHE_IA,
  // (22 déc., lot ia-banc-prod) Fermée aux clients tant que le banc serveur n'a pas dit PRÊT (api/_lib/ia-ouverture.js).
  verdictsBanc: () => lireVerdictsBanc(),
  async lireAbonnement(owner) {
    if (!UUID.test(owner)) return undefined;
    const a = await lireJson(`abonnements?owner=eq.${encodeURIComponent(owner)}&select=plan,statut,fin_periode&limit=1`);
    return a === undefined ? undefined : (a[0] || null);
  },
  // (27 déc.) LE PLAN EFFECTIF de la demande (essai, impayé toléré, propriétaire, « Voir comme ») : { plan, libre } — `libre` : aucune offre
  // exigée pour ce compte ; undefined = pas su.
  async planDe(owner, req) {
    const acc = await accesDeRequete(req).catch(() => undefined);
    if (!acc || acc.refusVoirComme) return undefined;
    const p = await planServeur(owner, { proprietaire: !!acc.proprietaire, obligatoire: !!acc.obligatoire, simule: acc.voirComme || null }).catch(() => null);
    if (!p || p.pasSu) return undefined;
    return { plan: acc.voirComme ? p.plan : (p.planPaye || p.plan || null), libre: p.plan == null };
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
  // (22 déc., revue) L'identifiant d'article VÉRIFIÉ chez CE vendeur, par des lectures PROJETÉES (jamais `select=data` :
  // `main` et les captures sont des lignes lourdes). true = trouvé · false = pas chez lui · undefined = pas su (⇒ 503).
  //   num:<N°>     ⇒ le pool des N° réservés (`main.data->vinted_used_numeros`, seule cette clé), comparé par `cleNum` ;
  //   annonce:<id> ⇒ une annonce Vinted lue (`harvest_*_enligne` `data->ids`, ou `harvest_*_listings` items) ;
  //   conv:<id>    ⇒ une conversation lue (`harvest_*_conv_<id>`, la ligne existe).
  async articleConnu(owner, idt) {
    if (!UUID.test(owner) || !idt || typeof idt !== 'object') return undefined;
    const o = encodeURIComponent(owner);
    if (idt.type === 'num') {
      const l = await lireJson(`app_data?owner=eq.${o}&id=eq.main&select=nums:data->vinted_used_numeros&limit=1`);
      if (l === undefined) return undefined;
      const nums = l[0] && Array.isArray(l[0].nums) ? l[0].nums : [];
      return nums.some((x) => (typeof x === 'string' || typeof x === 'number') && cleNumIa(x) === idt.valeur);
    }
    if (idt.type === 'conv' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(String(idt.valeur || ''))) {
      const [l, b] = await Promise.all([lireJson(`app_data?owner=eq.${o}&id=like.harvest_*_conv_${idt.valeur}&select=id&limit=1`), lireJson(`app_data?owner=eq.${o}&id=like.harvest_*_conv_*&data->payload->conversation->>uuid=eq.${idt.valeur}&select=id&limit=1`)]);
      if ((l && l.length) || (b && b.length)) return true;
      return l === undefined || b === undefined ? undefined : false;
    }
    if (!/^\d{1,15}$/.test(String(idt.valeur || ''))) return false;
    if (idt.type === 'conv') {
      const l = await lireJson(`app_data?owner=eq.${o}&id=like.harvest_*_conv_${idt.valeur}&select=id&limit=1`);
      return l === undefined ? undefined : l.length > 0;
    }
    if (idt.type === 'annonce') {
      const n = Number(idt.valeur);
      const [a, b] = await Promise.all([
        lireJson(`app_data?owner=eq.${o}&id=like.harvest_*_enligne&data->ids=cs.${encodeURIComponent(JSON.stringify([n]))}&select=id&limit=1`),
        lireJson(`app_data?owner=eq.${o}&id=like.harvest_*_listings&data->payload->items=cs.${encodeURIComponent(JSON.stringify([{ id: n }]))}&select=id&limit=1`),
      ]);
      if ((a && a.length) || (b && b.length)) return true;
      return a === undefined || b === undefined ? undefined : false;
    }
    return false;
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
  modifierJournal,   // (27 déc.) le journal de l'IA, SA ligne `vrm_ia_journal`
});

// (22 déc., lot ia-banc-prod) LE BANC QUALITÉ, CÔTÉ SERVEUR (api/_lib/ia-banc.js) : propriétaire seul, budget dur, découpé.
// Sa ligne : `app_data` id `vrm_ia_banc` du PROPRIÉTAIRE de l'installation, écrite par comparer-et-échanger.
export const depsBancIa = (proprio) => {
  const S = process.env.SUPABASE_SERVICE_KEY || '';
  const cle = cleIaEnLigne();
  return {
    proprietaire: async () => proprio,
    cle, modeleService: modeleIaEnLigne(),
    fournisseur: (d) => fournisseurGemini(d),
    listerModeles: () => listerModelesGemini({ cle }),
    async lireEtat() {
      if (!S || !UUID.test(String(proprio || ''))) return undefined;
      const l = await lireJson(`app_data?owner=eq.${encodeURIComponent(proprio)}&id=eq.${ID_BANC}&select=data&limit=1`);
      return l === undefined ? undefined : (l[0] ? l[0].data || null : null);
    },
    modifierEtat(modifier) {
      if (!S || !UUID.test(String(proprio || ''))) return Promise.resolve(null);
      return modifierLigneCas({ url: SUPABASE_URL, entetes: sbCle(S), owner: proprio, id: ID_BANC, modifier });
    },
  };
};

async function lireCorps(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (_) { return null; } }
  return null;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');   // (11 nov., B116) la réponse ne se met jamais en cache
  if (req.query && req.query.mode === 'en-ligne') {
    if (corsExtension(req, res)) return;   // origines d'extension seulement ; le jeton du vendeur reste exigé par la route
    if (req.method !== 'POST') return res.status(405).json({ ok: false, raison: 'POST seulement' });
    return routeIaEnLigne(req, res, await lireCorps(req), depsIaEnLigne());
  }
  if (req.query && req.query.mode === 'banc') {
    if (req.method !== 'POST') return res.status(405).json({ ok: false, raison: 'POST seulement' });
    const utilisateur = await utilisateurDe(req);
    if (utilisateur === undefined) return res.status(503).json({ ok: false, raison: 'pas-su' });
    const proprio = utilisateur ? await proprietaireInstallation() : null;
    const { routeBancIa } = await import('./_lib/ia-banc.js');   // le banc (cas, juge, moteur) ne se charge que pour lui
    const r = await routeBancIa({ utilisateur, corps: await lireCorps(req) }, depsBancIa(proprio));
    viderMemoireVerdicts();
    return res.status(r.code).json(r.corps);
  }
  const detourage = !!(req.query && req.query.mode === 'detourage');
  res.status(410).json({ ok: false, ready: false, reason: 'retire', moteur: 'navigateur',
    message: detourage
      ? 'Le détourage se fait maintenant dans VRM (Studio photo), sans clé : mets ton extension à jour.'
      : "L'IA de VRM tourne maintenant dans ton navigateur, sans clé : recharge la page." });
}
