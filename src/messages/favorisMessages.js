// ═════════════════════════════════════════════════════════════════════════════
//  LES FAVORIS DANS MESSAGES (21 déc. 2026, lot messages-favoris-21dec)
// ═════════════════════════════════════════════════════════════════════════════
// Julien (21 déc.) : « J'aimerais voir sur l'ordinateur et sur le téléphone les derniers favoris, pour chaque compte Vinted,
// puis ceux où les messages ont déjà été envoyés, puis pouvoir sélectionner ceux qui n'ont pas encore été envoyés pour les
// envoyer : on clique dessus, on sélectionne les prochains envois, et on dit "la prochaine fois, tu envoies ce message si la
// personne n'a pas déjà envoyé de message entre-temps". »
//
// RÈGLE PURE (aucune lecture, aucun rendu, aucune langue).
//  1. `sectionsFavoris(lignes)` : les rangées de `vuePilote` (src/favorisPilote/pilote.js — la MÊME lecture : aperçu + file
//     du serveur) rangées en deux sections, du plus récent au plus ancien (`recu`, la date du favori LUE ; inconnue en dernier) :
//       · « Nouveaux favoris » : jamais écrits (cochables), en file, en cours, pas partis (avec leur raison) ;
//       · « Message envoyé »   : envoyés (relus, avec l'heure), déjà en conversation, à vérifier.
//     Indisponibles (vendus, fermés) : comptés, pas montrés.
//  2. LA PROGRAMMATION « pour la prochaine fois » : `programmer(...)` pose { at, texte, cibles } — SON clic ; `trierProgramme`
//     décide, AU MOMENT de l'envoi, pour chaque personne :
//       · `envoyer`  : aucune conversation avec elle n'a bougé depuis `at` (lue dans la liste des conversations du compte) ;
//       · `ecrit`    : une conversation avec ELLE a bougé depuis `at` (elle a écrit, ou une offre, un message) — rien ne part ;
//       · `pasSu`    : la liste des conversations du compte n'est pas lue (ou trop vieille pour juger) — rien ne part, c'est dit.
//     Puis, au départ, l'extension RELIT la conversation juste avant d'écrire et saute si un message y est déjà
//     (`messagesEcritsMessagerie`, background.js — `conversation_deja_contactee` ; illisible ⇒ `fil_non_relu`, rien ne part).
//     Deux contrôles, le même sens : « pas su » ne vaut jamais « oui ».
//  Exécutée par scripts/audit-favoris-programme.cjs (rouge par mutation sans la règle).
// ═════════════════════════════════════════════════════════════════════════════

export const ETATS_NOUVEAUX = Object.freeze(['choisir', 'attente', 'cours', 'pas']);
export const ETATS_ENVOYES = Object.freeze(['envoye', 'deja', 'verifier']);
export const PROGRAMME_MAX = 15;                 // la borne d'un envoi (PILOTE_MAX, jamais relevée ici)
export const PROGRAMME_VIE_MS = 7 * 864e5;       // un programme plus vieux ne part plus (dit, à refaire)
export const LISTE_FRAICHE_MS = 30 * 60000;      // la liste des conversations doit avoir été lue depuis moins de 30 min

const str = (v) => String(v == null ? '' : v);
const t = (x) => (Number.isFinite(Number(x)) && x != null ? Number(x) : -Infinity);

export function sectionsFavoris(lignes) {
  const L = (Array.isArray(lignes) ? lignes : []).filter((l) => l && l.id);
  const ordre = (a, b) => (t(b.recu) - t(a.recu)) || (t(b.heure) - t(a.heure));
  const nouveaux = L.filter((l) => ETATS_NOUVEAUX.includes(l.etat)).sort(ordre);
  const envoyes = L.filter((l) => ETATS_ENVOYES.includes(l.etat)).sort((a, b) => (t(b.heure) - t(a.heure)) || ordre(a, b));
  const indispo = L.filter((l) => !ETATS_NOUVEAUX.includes(l.etat) && !ETATS_ENVOYES.includes(l.etat)).length;
  return { nouveaux, envoyes, indispo, cochables: nouveaux.filter((l) => l.cochable === true).length };
}

// La programmation : SON clic, ses personnes (au plus 15, cochables seulement), SON texte (vide ⇒ ses modèles, tirés au hasard
// par l'extension). `choisis` : les personnes de `personnesVinted` (src/favorisPilote/centre.js : id, acheteurId, itemId…).
// Rend null si rien de valide.
export function programmer({ uid, texte = '', choisis, maintenant = Date.now() }) {
  const tx = str(texte).replace(/\r\n?/g, '\n').trim();
  if (!/^\d{1,20}$/.test(str(uid)) || tx.length > 2000) return null;
  const cibles = [];
  const vus = new Set();
  for (const x of Array.isArray(choisis) ? choisis : []) {
    if (!x || x.cochable !== true || !x.id || vus.has(str(x.id))) continue;
    vus.add(str(x.id));
    const personne = /^[1-9]\d{0,19}$/.test(str(x.acheteurId)) ? str(x.acheteurId) : '';
    cibles.push({ id: str(x.id), personne, itemId: str(x.itemId), pseudo: str(x.pseudo), titre: str(x.titre), photo: str(x.photo) });
    if (cibles.length >= PROGRAMME_MAX) break;
  }
  return cibles.length ? { v: 1, uid: str(uid), at: maintenant, texte: tx || null, cibles } : null;
}

// `conversations` : undefined (pas encore lu) · null (lecture ratée) · { lueA, liste: [{ personne, at }] } — les conversations
// de CE compte, l'instant de leur dernier mouvement (ms) et l'identifiant de l'autre personne (identité, jamais le pseudo).
export function trierProgramme(programme, conversations, maintenant = Date.now()) {
  const out = { envoyer: [], ecrit: [], pasSu: [], perime: false };
  if (!programme || !Array.isArray(programme.cibles)) return out;
  if (maintenant - Number(programme.at || 0) > PROGRAMME_VIE_MS) { out.perime = true; return out; }
  const lue = conversations && Array.isArray(conversations.liste) && Number(conversations.lueA) > 0 && maintenant - Number(conversations.lueA) <= LISTE_FRAICHE_MS;
  for (const c of programme.cibles) {
    if (!lue || !c.personne) { out.pasSu.push(c.id); continue; }
    const bouge = conversations.liste.some((x) => x && str(x.personne) === c.personne && Number(x.at) > Number(programme.at));
    (bouge ? out.ecrit : out.envoyer).push(c.id);
  }
  return out;
}
