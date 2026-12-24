// api/_lib/mails-jour.js
// ════════════════════════════════════════════════════════════════════════════
// UN E-MAIL FACULTATIF PAR JOUR, AU PLUS (24 déc. 2026, proposition 251 — Julien : « les gens reçoivent des mails
// constamment »)
// ════════════════════════════════════════════════════════════════════════════
// Les e-mails FACULTATIFS — ceux qu'un interrupteur de « Tes e-mails » peut couper : le résumé du mois, « Ta semaine »,
// les conseils (essai, inscription, relances d'après l'essai, « tes données sont toujours là ») — ne partent plus qu'UN
// par jour (Paris) et par compte. Le suivant attend : il n'est PAS réservé dans son propre registre, donc le passage du
// lendemain le reprend (la semaine a son rattrapage du mardi, les conseils leur fenêtre de jours).
// TOUJOURS ENVOYÉS, jamais comptés : la sécurité, les paiements et l'abonnement (« transactionnels » de cycle-mails.js),
// les reçus, la preuve d'adresse, l'effacement des données, la bienvenue du début d'essai.
// LE REGISTRE : la ligne `mails_jour` du vendeur `{ jour: 'AAAA-MM-JJ', cle, at }`, posée par comparer-et-échanger
// (cas.js) AVANT l'envoi. Même jour, même clé ⇒ permis sans réécrire (un passage rejoué ne se bloque pas lui-même).
// Lecture ratée ⇒ `null` : l'appelant n'envoie RIEN (la même règle que ses réservations : non confirmé ⇒ rien ne part).
// scripts/audit-propositions-251.cjs exécute la règle (`decisionJour`) et les vrais passages contre une fausse base.
// ════════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { modifierLigneCas } from './cas.js';

export const ID_MAILS_JOUR = 'mails_jour';
export const MAILS_FACULTATIFS_PAR_JOUR = 1;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function jourMailParis(t = Date.now()) {
  try {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(t));
    const v = (k) => (p.find((x) => x.type === k) || {}).value;
    return `${v('year')}-${v('month')}-${v('day')}`;
  } catch (_) { return null; }
}

// Pure. `d` : la ligne lue (ou null). Rend { permis: true, data? } (data : à écrire ; absent : déjà la même clé ce jour)
// ou { permis: false } (un autre e-mail facultatif est déjà parti aujourd'hui).
export function decisionJour(d, { cle, maintenant = Date.now() } = {}) {
  const jour = jourMailParis(maintenant);
  const k = String(cle || '').slice(0, 120);
  if (!jour || !k) return { permis: false };
  const x = d && typeof d === 'object' ? d : {};
  if (x.jour === jour) return x.cle === k ? { permis: true } : { permis: false };
  return { permis: true, data: { jour, cle: k, at: new Date(maintenant).toISOString() } };
}

// Réserve la place du jour pour CET e-mail. Rend true (permis) · false (déjà un autre aujourd'hui) · null (pas su).
export async function reserverMailDuJour(owner, cle, { maintenant = Date.now(), env = process.env, fetcher } = {}) {
  const o = String(owner || '').toLowerCase();
  const service = env.SUPABASE_SERVICE_KEY || '';
  if (!UUID.test(o) || !service || !cle) return null;
  let refuse = false, meme = false;
  const r = await modifierLigneCas({
    url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', entetes: sbCle(service), owner: o, id: ID_MAILS_JOUR,
    ...(fetcher ? { fetcher } : {}),
    modifier: (d) => {
      const x = decisionJour(d, { cle, maintenant });
      if (!x.permis) { refuse = true; return undefined; }
      if (!x.data) { meme = true; return undefined; }
      return { ...(d && typeof d === 'object' ? d : {}), ...x.data };
    },
  });
  if (r === true) return true;
  if (r === false) return meme ? true : refuse ? false : null;
  return null;
}
