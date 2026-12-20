// ════════════════════════════════════════════════════════════════════════════
//  LE VERROU DU CHAMP DE CODE (20 déc., codes-anti-robot) — pur, sans React.
//  Julien : « empêche le spamming dans l'endroit où on remplit le code : sinon une
//  personne met un bot qui essaie tous les codes ».
//
//  ⚠️ CE VERROU EST DU CONFORT, PAS LA BARRIÈRE. Un robot n'utilise pas l'écran : il
//  appelle Supabase directement. La vraie barrière est chez Supabase (longueur du code,
//  durée de vie, limite de vérifications par adresse IP, anti-robot à l'envoi) — voir
//  docs/passation/2026-12-20-codes-anti-robot.md et scripts/configurer-auth-production.mjs.
//  Ici : une personne (ou un script qui pilote la page) qui tape des codes faux à la
//  chaîne voit le champ se verrouiller, avec un compte à rebours et le geste à faire.
//
//  La règle :
//   · ESSAIS_PERMIS (5) codes faux de suite ⇒ verrouillé PALIERS_S[niveau] secondes ;
//     chaque verrou suivant est plus long (30 s, 1 min, 2 min, 5 min, 15 min) ;
//   · un refus « trop de demandes » de Supabase (429) verrouille aussi (au moins 60 s) ;
//   · un code JUSTE efface tout ; une heure sans faute aussi (OUBLI_MS) ;
//   · un NOUVEAU code (e-mail renvoyé) rouvre le champ et remet les essais à zéro,
//     mais garde le niveau (le verrou suivant reste plus long).
//  Rangé dans le navigateur (`localStorage`, clé VERROU_CLE), chaque accès sous try/catch :
//  sans stockage, la règle tient en mémoire le temps de la page.
// ════════════════════════════════════════════════════════════════════════════
export const ESSAIS_PERMIS = 5;
export const PALIERS_S = [30, 60, 120, 300, 900];
export const ATTENTE_TROP_S = 60;
export const OUBLI_MS = 60 * 60 * 1000;
export const VERROU_CLE = 'vrm_verrou_code';

const memoire = {};
const lireTout = (st) => {
  if (!st) return memoire;
  try { const o = JSON.parse(st.getItem(VERROU_CLE) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (_) { return memoire; }
};
const ecrireTout = (st, o) => {
  if (!st) return;
  try { if (Object.keys(o).length) st.setItem(VERROU_CLE, JSON.stringify(o)); else st.removeItem(VERROU_CLE); } catch (_) {}
};
const cleDe = (cle) => String(cle == null ? '' : cle).trim().toLowerCase().slice(0, 200) || '-';
const vide = () => ({ n: 0, niveau: 0, jusqua: 0, at: 0 });

function lire(st, cle, maintenant) {
  const e = lireTout(st)[cleDe(cle)];
  if (!e || typeof e !== 'object') return vide();
  const r = { n: Number(e.n) || 0, niveau: Number(e.niveau) || 0, jusqua: Number(e.jusqua) || 0, at: Number(e.at) || 0 };
  // Une heure sans faute (et plus de verrou en cours) : tout est oublié.
  if (r.jusqua <= maintenant && maintenant - r.at > OUBLI_MS) return vide();
  return r;
}
function poser(st, cle, e) {
  const o = lireTout(st); const k = cleDe(cle);
  if (!e) delete o[k]; else o[k] = e;
  if (st) ecrireTout(st, o); else if (!e) delete memoire[k]; else memoire[k] = e;
}

// { verrouille, reste (s), restants (essais avant le prochain verrou), niveau }
export function etatVerrou(st, cle, maintenant = Date.now()) {
  const e = lire(st, cle, maintenant);
  const reste = e.jusqua > maintenant ? Math.ceil((e.jusqua - maintenant) / 1000) : 0;
  return { verrouille: reste > 0, reste, restants: Math.max(0, ESSAIS_PERMIS - e.n), niveau: e.niveau };
}

export function noterEchec(st, cle, maintenant = Date.now()) {
  const e = lire(st, cle, maintenant);
  if (e.jusqua > maintenant) return etatVerrou(st, cle, maintenant);   // déjà verrouillé : rien ne compte en plus
  e.n += 1; e.at = maintenant;
  if (e.n >= ESSAIS_PERMIS) {
    e.jusqua = maintenant + PALIERS_S[Math.min(e.niveau, PALIERS_S.length - 1)] * 1000;
    e.niveau += 1; e.n = 0;
  }
  poser(st, cle, e);
  return etatVerrou(st, cle, maintenant);
}

// Supabase a dit « trop de demandes » : on attend ce qu'il dit, au moins ATTENTE_TROP_S.
export function noterTrop(st, cle, secondes = 0, maintenant = Date.now()) {
  const e = lire(st, cle, maintenant);
  const s = Math.max(ATTENTE_TROP_S, Math.min(3600, Number(secondes) || 0));
  e.jusqua = Math.max(e.jusqua, maintenant + s * 1000); e.at = maintenant; e.n = 0;
  poser(st, cle, e);
  return etatVerrou(st, cle, maintenant);
}

export function noterReussite(st, cle) { poser(st, cle, null); }

// Un nouveau code est parti : le champ se rouvre, les essais repartent, le niveau reste.
export function noterNouveauCode(st, cle, maintenant = Date.now()) {
  const e = lire(st, cle, maintenant);
  if (!e.niveau && !e.n && !e.jusqua) return etatVerrou(st, cle, maintenant);
  e.n = 0; e.jusqua = 0; e.at = maintenant;
  poser(st, cle, e);
  return etatVerrou(st, cle, maintenant);
}

export const stockageNavigateur = () => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (_) { return null; } };
