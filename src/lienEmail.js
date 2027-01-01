// ── UN LIEN DE CONNEXION NE S'OUVRE QUE DANS LE NAVIGATEUR QUI L'A DEMANDÉ ──
// (11 nov., revue de sécurité) Les e-mails de compte de Supabase (confirmation
// d'inscription, lien de connexion, renvoi) ramènent sur vrm.center avec la
// session EN CLAIR dans le fragment (`#access_token=…&refresh_token=…`, flux
// implicite). Avant : l'app adoptait n'importe quel fragment valide. Un lien
// fabriqué par un tiers avec SES propres jetons ouvrait donc l'app de la
// victime sur le compte du tiers — et l'extension suivait ce compte, rangeant
// chez lui les captures de la victime.
//
// La règle : un fragment n'est adopté que si
//   · CE navigateur a demandé un e-mail de compte récemment (`noterLienDemande`,
//     posé par l'inscription, le lien de connexion, le renvoi, le changement
//     d'adresse), ou que le compte du lien est DÉJÀ celui connecté ici ;
//   · et jamais par-dessus la session d'un AUTRE compte (on ne change pas de
//     compte tout seul).
// Le chemin `?code=` (PKCE) n'est pas concerné : il exige le vérificateur
// rangé par CE navigateur.
export const CLE_LIEN_DEMANDE = 'vrm_lien_demande';
// La confirmation d'inscription de Supabase vaut 24 h ; on laisse 48 h.
export const LIEN_DEMANDE_MS = 48 * 3600 * 1000;

export function noterLienDemande(st, maintenant = Date.now()) {
  try { st.setItem(CLE_LIEN_DEMANDE, String(maintenant)); } catch (_) {}
}
export function oublierLienDemande(st) {
  try { st.removeItem(CLE_LIEN_DEMANDE); } catch (_) {}
}
export function lienDemandeIci(st, maintenant = Date.now()) {
  let v = NaN;
  try { v = Number(st.getItem(CLE_LIEN_DEMANDE)); } catch (_) { return false; }
  if (!Number.isFinite(v) || v <= 0) return false;
  const age = maintenant - v;
  return age >= 0 && age <= LIEN_DEMANDE_MS;
}

// `sessionId` : le compte connecté ici avant le lien ('' si aucun) ;
// `jetonId` : le compte que désigne le jeton du lien (lu chez Supabase).
// Rend 'oui' · 'autre_session' · 'pas_demande'.
export function adopterJetonsDuLien({ demandeIci, sessionId, jetonId }) {
  const ici = String(sessionId || ''), lien = String(jetonId || '');
  if (!lien) return 'pas_demande';
  if (ici && ici !== lien) return 'autre_session';
  if (ici && ici === lien) return 'oui';
  return demandeIci ? 'oui' : 'pas_demande';
}

// ⚠️ (29 déc., revue coque — connexion forcée) Un lien de RÉCUPÉRATION est accepté sans la marque de ce navigateur (il s'ouvre
// souvent sur un autre appareil, décision du 7 déc.). Mais `type=recovery` est écrit dans le fragment par celui qui fabrique le lien :
// un tiers y mettait SES jetons (connexion par mot de passe) et la victime se retrouvait sur SON compte (l'extension y rangeait ses
// captures). Désormais la récupération se PROUVE par le jeton lui-même : son `amr` (méthodes d'authentification, signé par Supabase)
// doit porter une méthode de lien e-mail (`recovery`, `otp`, `magiclink`) de moins de 15 minutes. Un jeton de mot de passe ⇒ non.
export const RECUPERATION_RECENTE_MS = 15 * 60 * 1000;
const METHODES_LIEN = new Set(['recovery', 'otp', 'magiclink']);
export function chargeJeton(jeton) {
  try {
    const p = String(jeton || '').split('.')[1]; if (!p) return null;
    const b64 = p.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((p.length + 3) % 4);
    const txt = typeof atob === 'function' ? decodeURIComponent(Array.from(atob(b64), (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''))
      : (typeof Buffer !== 'undefined' ? Buffer.from(b64, 'base64').toString('utf8') : '');
    const o = JSON.parse(txt);
    return o && typeof o === 'object' ? o : null;
  } catch (_) { return null; }
}
export function recuperationProuvee(jeton, maintenant = Date.now()) {
  const c = chargeJeton(jeton);
  const amr = c && Array.isArray(c.amr) ? c.amr : [];
  return amr.some((m) => m && METHODES_LIEN.has(String(m.method || '')) && Number.isFinite(Number(m.timestamp))
    && Math.abs(maintenant - Number(m.timestamp) * 1000) <= RECUPERATION_RECENTE_MS);
}

// (15 nov., Julien : capture d'un lien ouvert depuis Gmail) Court, et le geste d'abord. La règle (un lien ouvert ailleurs
// que là où il a été demandé n'ouvre rien) ne change pas.
export const MSG_LIEN_PAS_DEMANDE = 'Ce lien s’est ouvert dans un autre navigateur que celui où tu l’as demandé. Connecte-toi ici avec ton e-mail et ton mot de passe.';
export const MSG_LIEN_AUTRE_COMPTE = 'Ce lien ouvre un autre compte VRM que celui connecté ici : VRM ne change pas de compte tout seul. Ta session est conservée.';
