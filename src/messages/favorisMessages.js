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

import { favoriTropAncien, favoriAutoPermis } from '../favorisAge.js';

export const ETATS_NOUVEAUX = Object.freeze(['choisir', 'attente', 'cours', 'pas', 'exclu']);   // (28 déc.) « Exclu » : vu, jamais cochable
export const ETATS_ENVOYES = Object.freeze(['envoye', 'deja', 'verifier']);
export const PROGRAMME_MAX = 15;                 // la borne d'un envoi (PILOTE_MAX, jamais relevée ici)
export const PROGRAMME_VIE_MS = 7 * 864e5;       // un programme plus vieux ne part plus (dit, à refaire)
export const LISTE_FRAICHE_MS = 30 * 60000;      // la liste des conversations doit avoir été lue depuis moins de 30 min

const str = (v) => String(v == null ? '' : v);
const t = (x) => (Number.isFinite(Number(x)) && x != null ? Number(x) : -Infinity);

export function sectionsFavoris(lignes, maintenant = Date.now()) {
  // 29 déc. : `ancien` — favori de plus de 3 semaines (jours de Paris, src/favorisAge.js) : visible, cochable à la main, jamais coché
  //    d'office ; `dateInconnue` — heure du favori pas lue (jamais devinée).
  const L = (Array.isArray(lignes) ? lignes : []).filter((l) => l && l.id).map((l) => { const v = favoriTropAncien(l.recu, maintenant); return { ...l, ancien: v === true, dateInconnue: v === null }; });
  const ordre = (a, b) => (t(b.recu) - t(a.recu)) || (t(b.heure) - t(a.heure));
  const nouveaux = L.filter((l) => ETATS_NOUVEAUX.includes(l.etat)).sort(ordre);
  const envoyes = L.filter((l) => ETATS_ENVOYES.includes(l.etat)).sort((a, b) => (t(b.heure) - t(a.heure)) || ordre(a, b));
  const indispo = L.filter((l) => !ETATS_NOUVEAUX.includes(l.etat) && !ETATS_ENVOYES.includes(l.etat)).length;
  return { nouveaux, envoyes, indispo, cochables: nouveaux.filter((l) => l.cochable === true).length };
}

// 29 déc. (Julien : pas de message que l'extension envoie seule à un favori de plus de 3 semaines) — « Tout cocher » ne prend que les
// favoris cochables DATÉS de moins de 3 semaines ; un plus ancien (ou sans date) ne se coche que par SON toucher, rangée par rangée.
export function cochablesParDefaut(lignes, maintenant = Date.now()) {
  return (Array.isArray(lignes) ? lignes : []).filter((l) => l && l.cochable === true && l.aConfirmer !== true && favoriAutoPermis(l.recu, maintenant, false));   // « en ligne » à confirmer : jamais coché d'office non plus
}
// 29 déc. (capture de Julien : le même article répété rangée après rangée) — les favoris rangés PAR ARTICLE (identité : le compte +
// l'annonce), l'article au favori le plus récent d'abord, ses personnes du plus récent au plus ancien. Une rangée sans annonce lue
// reste seule (jamais regroupée par titre).
export function groupesParArticle(lignes) {
  const m = new Map(), out = [];
  for (const l of Array.isArray(lignes) ? lignes : []) {
    const k = l && l.itemId ? `${str(l.uid)}:${str(l.itemId)}` : `seul:${str(l && l.cle)}`;
    let g = m.get(k);
    if (!g) { g = { cle: k, itemId: str(l.itemId), titre: l.titre || '', photo: l.photo || '', prix: l.prix, num: l.num || '', personnes: [], dernier: -Infinity }; m.set(k, g); out.push(g); }
    g.personnes.push(l);
    if (!g.titre && l.titre) g.titre = l.titre; if (!g.photo && l.photo) g.photo = l.photo; if (!g.num && l.num) g.num = l.num; if (g.prix == null && l.prix != null) g.prix = l.prix;
    if (t(l.recu) > g.dernier) g.dernier = t(l.recu);
  }
  for (const g of out) g.personnes.sort((a, b) => t(b.recu) - t(a.recu));
  return out.sort((a, b) => b.dernier - a.dernier);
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
    cibles.push({ id: str(x.id), personne, itemId: str(x.itemId), pseudo: str(x.pseudo), titre: str(x.titre), photo: str(x.photo), texte: tx || null, at: maintenant });
    if (cibles.length >= PROGRAMME_MAX) break;
  }
  return cibles.length ? { v: 1, uid: str(uid), at: maintenant, texte: tx || null, cibles } : null;
}

// `conversations` : undefined (pas encore lu) · null (lecture ratée) · { lueA, liste: [{ personne, at }] } — les conversations
// de CE compte, l'instant de leur dernier mouvement (ms) et l'identifiant de l'autre personne (identité, jamais le pseudo).
export function trierProgramme(programme, conversations, maintenant = Date.now()) {
  const out = { envoyer: [], ecrit: [], pasSu: [], perimes: [], perime: false };
  if (!programme || !Array.isArray(programme.cibles)) return out;
  if (maintenant - Number(programme.at || 0) > PROGRAMME_VIE_MS) { out.perime = true; return out; }
  const lue = conversations && Array.isArray(conversations.liste) && Number(conversations.lueA) > 0 && maintenant - Number(conversations.lueA) <= LISTE_FRAICHE_MS;
  for (const c of programme.cibles) {
    // (29 déc., revue messages) l'âge de CHAQUE personne : une personne programmée il y a 8 jours ne part plus, les autres restent.
    if (maintenant - Number(c.at || programme.at || 0) > PROGRAMME_VIE_MS) { out.perimes.push(c.id); continue; }
    if (!lue || !c.personne) { out.pasSu.push(c.id); continue; }
    const bouge = conversations.liste.some((x) => x && str(x.personne) === c.personne && Number(x.at) > Number(c.at || programme.at));
    (bouge ? out.ecrit : out.envoyer).push(c.id);
  }
  return out;
}

// (28 déc., v18) CHAQUE personne garde SON texte (`null` = « mes modèles ») : une seconde programmation ne change plus la première.
export const texteDeCible = (programme, c) => (c && c.texte !== undefined ? c.texte : (programme && programme.texte) || null);
// Fusion avec un programme déjà posé : jamais deux fois la même personne, 15 au plus. (29 déc., revue messages) Le programme prend
// la date la PLUS RÉCENTE (chaque personne garde la sienne, jugée par `trierProgramme`) : l'ajout d'aujourd'hui n'expire plus
// avec celui d'il y a 7 jours.
export function fusionnerProgrammes(avant, prog) {
  if (!avant || !Array.isArray(avant.cibles) || !avant.cibles.length) return prog;
  const deja = new Set(avant.cibles.map((c) => c.id));
  const anciennes = avant.cibles.map((c) => ({ ...c, texte: texteDeCible(avant, c), at: Number(c.at) || Number(avant.at) || prog.at }));
  return { ...prog, at: Math.max(Number(avant.at) || prog.at, prog.at), texte: null, cibles: [...anciennes, ...prog.cibles.filter((c) => !deja.has(c.id))].slice(0, PROGRAMME_MAX) };
}
// Les envois à déposer : UNE commande par texte différent.
export function lotsParTexte(programme, ids) {
  const m = new Map();
  for (const id of ids) {
    const c = programme.cibles.find((x) => x.id === id); if (!c) continue;
    const tx = texteDeCible(programme, c); const k = tx == null ? '' : tx;
    if (!m.has(k)) m.set(k, { texte: tx || null, ids: [] }); m.get(k).ids.push(id);
  }
  return [...m.values()];
}
// UN passage du programme d'UN compte (l'écran Favoris, ou le fond de l'app : la même règle). `deposer(args)` ⇒ l'issue de la porte.
// Rend { suite, issues } — `suite` : ce qui reste à envoyer (null : plus rien) ; rien n'est retiré qui n'a pas été pris par la file.
export async function passerProgramme({ programme, conversations, cochables, deposer, maintenant = Date.now() }) {
  const t = trierProgramme(programme, conversations, maintenant);
  if (t.perime) return { suite: null, partis: programme.cibles.map((c) => c.id), issues: [{ cle: 'perime', n: programme.cibles.length }] };
  // (29 déc., revue messages) Les favoris pas connus (aucune liste, ou vide) : « pas su », la personne RESTE au programme — jamais
  // comptée partie. Connus : une personne qui n'est plus à écrire est retirée, et c'est DIT (`indispo`).
  const encore = cochables instanceof Set ? cochables : Array.isArray(cochables) ? new Set(cochables) : new Set();
  const connu = encore.size > 0;
  const pasSu = connu ? t.pasSu : [...t.pasSu, ...t.envoyer];
  const ids = t.envoyer.filter((id) => connu && encore.has(id));
  const indispo = connu ? t.envoyer.filter((id) => !encore.has(id)) : [];
  const partis = new Set([...t.ecrit, ...indispo, ...t.perimes]);
  let envoyes = 0, refuses = 0;
  for (const lot of lotsParTexte(programme, ids)) {
    const r = await deposer({ ids: lot.ids, ...(lot.texte ? { texte: lot.texte } : {}) });
    if (r && (r.ok || (r.raison === 'deja' && r.id))) { envoyes += lot.ids.length; for (const id of lot.ids) partis.add(id); } else refuses += lot.ids.length;
  }
  const reste = programme.cibles.filter((c) => !partis.has(c.id));
  return { suite: reste.length ? { ...programme, cibles: reste } : null, partis: [...partis],
    issues: [envoyes ? { cle: 'parti', n: envoyes } : null, refuses ? { cle: 'refus', n: refuses } : null, t.ecrit.length ? { cle: 'ecrit', n: t.ecrit.length } : null, indispo.length ? { cle: 'indispo', n: indispo.length } : null,
      t.perimes.length ? { cle: 'perime', n: t.perimes.length } : null, pasSu.length ? { cle: 'pasSu', n: pasSu.length } : null].filter(Boolean) };
}
