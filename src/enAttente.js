// ══════════════════════════════════════════════════════════════════════════════
//  LES ARTICLES EN ATTENTE DE PUBLICATION (29 nov., lot en-attente)
// ══════════════════════════════════════════════════════════════════════════════
// Julien, 29 nov. : « je veux que tu règles le pb de quand je poste sur mon tel et que je vends avant d'avoir chargé
// l'extension […] un dossier avec les annonces en attente où l'app attribue si on a choisi un numéro, comme ça quand
// on poste on dit qu'on a posté et elle est capable de reconnaître l'article, le seul pb c'est que les sites changent
// peut-être les photos quand on téléverse dessus. » Puis : « et si je ne mets pas de numéro dans la description ? »,
// et « une marque sur la photo, un filigrane pour la reconnaître ».
//
// L'ARTICLE EN ATTENTE est une fiche « À publier » (`vrm_fiches_neuves`, la même famille que « Dupliquer » et « Rangé
// à l'arrivée », `origine: 'en-attente'`) : son N° est réservé à la création (`prochainLibre` sur TOUS les N° servis,
// pool append-only : jamais réattribué, jamais un trou). Retirée de la liste par SON toucher, la fiche garde son N°
// servi (il est écrit sur un carton).
//
// QUATRE CHEMINS POUR RECONNAÎTRE L'ANNONCE (et sa vente), dans cet ordre — les trois premiers sont des IDENTITÉS
// (§5 : « même avec 50 articles identiques, tu ne dois pas pouvoir te tromper ») :
//   1. LE LIEN de l'annonce (Partager → Copier le lien dans l'app Vinted, collé ou partagé vers VRM) : son
//      identifiant d'annonce (`items/123…`) est noté sur la fiche (`lien.itemId`). L'annonce de CET identifiant, et la
//      vente qui la vend (transaction → item_id), portent le N° de la fiche.
//   2. LA RÉFÉRENCE « Réf. VRM-217 » qu'il colle à la fin de la description (le texte prêt à copier) : l'extension la
//      LIT déjà dans le dressing (`numEcrit`, 5.334 — la règle src/numeroEcrit.js), annonces en ligne ET fermées
//      « vendue ». Un N° de fiche ouverte lu une seule fois ⇒ cette annonce.
//   3. LA MARQUE SUR LA PHOTO (réglage « Marquer mes photos », éteint par défaut) : un filigrane INVISIBLE qui porte le
//      N° et sa somme de contrôle (src/enAttente/filigrane.js), lu localement, sans IA — une identité quand il est LU
//      avec sa somme juste, jamais devinée (la lecture des photos de vinted.net est celle de l'extension).
//   4. SANS RIEN DE TOUT ÇA : une PROPOSITION « C'est celle-ci ? » — le compte choisi, l'heure de « J'ai posté »,
//      l'empreinte de photo (src/photoEmpreinte.js, résiste à la recompression) ; une marque différente l'écarte ;
//      plusieurs candidates ⇒ toutes montrées, aucune pré-choisie ; c'est TOUJOURS SON toucher qui relie. Tant
//      qu'une proposition attend sa réponse, AUCUN N° neuf n'est donné à cette annonce / vente (un N° faux ne se
//      voit pas, un blanc se voit) ; « Non, autre paire » ⇒ la règle normale (N° neuf).
// Jamais le titre, jamais la taille (§5). Module PUR : la numérotation (src/ecrans/Comptabilite.jsx), l'écran
// (src/enAttente/EnAttente.jsx), `scripts/audit-en-attente.cjs` et `scripts/audit-identite.cjs` l'EXÉCUTENT.
import { distanceEmpreintes, empreinteValide } from './photoEmpreinte.js';

export const ORIGINE_EN_ATTENTE = 'en-attente';
export const CLE_FICHES = 'vrm_fiches_neuves';
// { ['annonce:<id>' | 'vente:<tid>']: { choix: 'oui', fiche, at } | { choix: 'non', at } } — SES réponses, synchronisées.
export const CLE_REPONSES = 'vrm_en_attente_reponses';
// { actif: bool } — « Marquer mes photos », éteint par défaut, synchronisé.
export const CLE_MARQUER = 'vrm_marquer_photos';
// La proposition ne vaut que pour une annonce / vente apparue dans cette fenêtre autour de « J'ai posté ».
export const FENETRE_POSTE_MS = 3 * 86400e3;
export const AVANCE_POSTE_MS = 3600e3;          // « J'ai posté » touché un peu AVANT que l'annonce existe
// Au-delà de cette distance d'empreinte (photos lues des deux côtés), ce n'est pas la même photo : écartée.
// Mesuré (banc photos-comptes-seuil) : même photo recompressée ≤ 13, autre photo ≥ 19.
export const SEUIL_ECART_PHOTO = 24;
export const SEUIL_PROCHE_PHOTO = 13;
// Sans « J'ai posté » : la photo doit RESSEMBLER (le seuil « même photo » de src/photoEmpreinte.js), et l'annonce être
// apparue dans les 30 jours après la création de la fiche.
export const SEUIL_RESSEMBLE = 16;
export const OUBLI_MAX_MS = 30 * 86400e3;
// Combien de jours une fiche reconnue reste visible dans le dossier (« Reconnues »).
export const RECONNUE_VISIBLE_MS = 14 * 86400e3;

const str = (v) => String(v == null ? '' : v).trim();
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
const ms = (v) => { const t = typeof v === 'number' ? v : Date.parse(v); return Number.isFinite(t) ? t : null; };

// ── LA RÉFÉRENCE À COLLER ─────────────────────────────────────────────────────
// La forme que src/numeroEcrit.js lit (« Réf. VRM-123 », celle de Leboncoin) — sur la DERNIÈRE ligne.
export const texteReference = (numero) => `Réf. VRM-${str(numero)}`;
const LIGNE_REF = /^\s*R[ée]f\.?\s*:?\s*VRM[-\s]?[A-Za-z]{0,3}\d{1,6}\s*$/i;
export function descriptionAvecReference(description, numero) {
  const lignes = String(description == null ? '' : description).replace(/\s+$/, '').split('\n');
  while (lignes.length && (LIGNE_REF.test(lignes[lignes.length - 1]) || !lignes[lignes.length - 1].trim())) lignes.pop();
  const corps = lignes.join('\n').replace(/\s+$/, '');
  return (corps ? corps + '\n\n' : '') + texteReference(numero);
}

// ── LE LIEN DE L'ANNONCE ──────────────────────────────────────────────────────
// Le texte collé ou partagé (« https://www.vinted.fr/items/1234567890-nike-air?referrer=… », ou la phrase de
// partage de l'app qui le contient). Seuls les domaines Vinted ; UN identifiant, sinon rien (deux liens ⇒ null).
const RE_LIEN = /(?:^|[^A-Za-z0-9])(?:https?:\/\/)?(?:[a-z]{2,4}\.)?vinted\.(?:fr|be|es|it|de|nl|pl|pt|lu|at|cz|sk|lt|co\.uk|com|ie|se|dk|fi|gr|hr|hu|ro)\/(?:[a-z]{2}\/)?items\/(\d{5,14})(?![0-9])/gi;
export function itemIdDuLien(texte) {
  const t = String(texte == null ? '' : texte);
  const ids = new Set(); let m; RE_LIEN.lastIndex = 0;
  while ((m = RE_LIEN.exec(t))) ids.add(m[1]);
  return ids.size === 1 ? [...ids][0] : null;
}

// ── LA MARQUE SUR LA PHOTO ────────────────────────────────────────────────────
// Un FILIGRANE INVISIBLE (src/enAttente/filigrane.js) qui porte le N° et sa somme de contrôle : une lecture n'existe que
// si la somme est juste. Ce qui est rangé / transmis : le N° LU (« 217 »). Il ne désigne qu'une fiche dont les photos
// ont été marquées par VRM (`marquees`) — une autre forme ⇒ null (rien lu, jamais deviné).
export const codeMarque = (fiche) => (fiche && fiche.numero ? String(fiche.numero).trim() : '');
export function numeroDeMarque(code) {
  const m = /^(\d{1,7})$/.exec(str(code));
  return m ? String(parseInt(m[1], 10)) : null;
}

// ── LES FICHES ────────────────────────────────────────────────────────────────
// Toutes les fiches OUVERTES (pas retirées, un N°) — les identités 1 à 3 valent pour toute fiche « À publier » ;
// la proposition (4) seulement pour celles qu'il a dit « postées ».
export function fichesOuvertes(neuves) {
  return Object.values(neuves && typeof neuves === 'object' ? neuves : {}).filter((f) => f && f.id && str(f.numero) && !f.retireeAt);
}
export const estEnAttente = (f) => !!(f && f.origine === ORIGINE_EN_ATTENTE);

// L'état d'une fiche du dossier. `portes` : Set des clés de N° portés par une annonce ou une vente (par identité) ;
// `aConfirmer` : Set des id de fiches proposées à une annonce / vente qui attend sa réponse.
export function etatFiche(f, { portes = new Set(), aConfirmer = new Set(), cle = cleDefaut } = {}) {
  if (!f) return null;
  if (portes.has(cle(f.numero))) return 'reconnue';
  if (aConfirmer.has(String(f.id))) return 'a-confirmer';
  if (f.posteAt) return 'pas-vue';
  return 'a-poster';
}

// ── L'IDENTITÉ (chemins 1 à 3) ────────────────────────────────────────────────
// `cible` : { id (annonce) } ou { itemId (l'annonce d'une vente) } ; `lecture` : la lecture du N° écrit dans SA
// description (`numEcritDesc` : { etat, cle } ; undefined = pas lue) ; `codePhoto` : le code lu sur SA photo (ou '') ;
// `enDouble` : Set des clés de N° écrites dans deux annonces ou plus (aucune n'est prise) ;
// `porteAilleurs(cleN)` : vrai si ce N° est déjà porté par une AUTRE annonce présente ou une vente.
// Rend { fiche, numero, par } — ou { conflit: true } si deux chemins désignent deux fiches — ou null.
export function identiteEnAttente({ itemId, lecture, codePhoto, ouvertes = [], enDouble = new Set(), porteAilleurs = () => false, cle = cleDefaut } = {}) {
  const id = str(itemId);
  const trouves = [];
  if (id) {
    const parLien = ouvertes.filter((f) => f.lien && str(f.lien.itemId) === id);
    if (parLien.length > 1) return { conflit: true };
    if (parLien.length) trouves.push({ fiche: parLien[0], par: 'lien' });
  }
  const nm = numeroDeMarque(codePhoto);
  if (nm) {
    const parMarque = ouvertes.filter((x) => x.marquees && cle(x.numero) === cle(nm));
    if (parMarque.length === 1) trouves.push({ fiche: parMarque[0], par: 'marque' });
  }
  if (lecture && lecture.etat === 'lu' && lecture.cle) {
    const k = cle(lecture.cle);
    const parRef = ouvertes.filter((f) => cle(f.numero) === k);
    if (parRef.length === 1 && !enDouble.has(k)) trouves.push({ fiche: parRef[0], par: 'reference' });
  }
  if (!trouves.length) return null;
  const fiches = new Set(trouves.map((t) => String(t.fiche.id)));
  if (fiches.size > 1) return { conflit: true };
  // Une fiche liée par son LIEN à une AUTRE annonce n'est pas celle-ci, même si sa référence est lue ici.
  const f = trouves[0].fiche;
  if (id && f.lien && str(f.lien.itemId) && str(f.lien.itemId) !== id) return { conflit: true };
  const k = cle(f.numero);
  if (porteAilleurs(k)) return { conflit: true };
  return { fiche: f, numero: str(f.numero), par: trouves[0].par };
}

// ── LA PROPOSITION (chemin 4) ─────────────────────────────────────────────────
// `cible` : { creeMs (mise en ligne de l'annonce, ou date de la vente), uid (son compte), marqueArticle (la marque
// de l'ARTICLE lue sur l'annonce, ou ''), empreintes: [hex…] (ses photos lues) } ;
// `prises` : Set des id de fiches déjà reliées (reconnues) ; `estVente` : la fenêtre part de la vente.
// Rend la liste des candidates [{ fiche, distance (ou null) }], la plus proche d'abord — AUCUNE n'est choisie.
const normMarque = (m) => str(m).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
export function distanceFiche(fiche, empreintes) {
  const a = (Array.isArray(fiche && fiche.empreintes) ? fiche.empreintes : []).filter(empreinteValide);
  const b = (Array.isArray(empreintes) ? empreintes : []).filter(empreinteValide);
  if (!a.length || !b.length) return null;
  let d = null;
  for (const x of a) for (const y of b) { const v = distanceEmpreintes(x, y); if (v != null && (d == null || v < d)) d = v; }
  return d;
}
export function candidatsEnAttente({ cible = {}, ouvertes = [], prises = new Set(), estVente = false } = {}) {
  const t = ms(cible.creeMs);
  const out = [];
  for (const f of ouvertes) {
    if (!estEnAttente(f) || prises.has(String(f.id))) continue;
    if (f.lien && str(f.lien.itemId)) continue;                     // reliée par son lien : jamais proposée ailleurs
    const p = ms(f.posteAt), c = ms(f.creeAt);
    if (t == null) continue;
    if (c != null && t < c - AVANCE_POSTE_MS) continue;               // l'annonce existait avant la fiche
    if (f.compte && cible.uid && String(f.compte) !== String(cible.uid)) continue;
    const ma = normMarque(f.marque), mb = normMarque(cible.marqueArticle);
    if (ma && mb && ma !== mb) continue;                              // une marque différente l'écarte
    const d = distanceFiche(f, cible.empreintes);
    if (d != null && d > SEUIL_ECART_PHOTO) continue;                 // photos lues des deux côtés, différentes
    if (p != null) {
      // « J'ai posté » touché : l'heure suffit (la photo, si lue, classe).
      if (estVente) { if (Math.abs(p - t) > FENETRE_POSTE_MS) continue; }
      else if (t > p + AVANCE_POSTE_MS || p - t > FENETRE_POSTE_MS) continue;
    } else {
      // (29 nov., « si on oublie d'appuyer sur J'ai posté ») PAS dit posté : seulement une annonce apparue après la
      // création de la fiche (30 jours au plus) dont la photo RESSEMBLE (lue des deux côtés, ≤ SEUIL_RESSEMBLE).
      if (c == null || t > c + OUBLI_MAX_MS) continue;
      if (d == null || d > SEUIL_RESSEMBLE) continue;
    }
    out.push({ fiche: f, distance: d });
  }
  return out.sort((x, y) => (x.distance == null ? 999 : x.distance) - (y.distance == null ? 999 : y.distance) || String(y.fiche.posteAt || y.fiche.creeAt || '').localeCompare(String(x.fiche.posteAt || x.fiche.creeAt || '')));
}

// ── LA DÉCISION, pour une annonce ou une vente SANS N° ────────────────────────
// `reponse` : SA réponse pour cette cible (CLE_REPONSES). Rend :
//   { action: 'relier', fiche, numero, par: 'lien'|'reference'|'marque'|'toucher' } — le N° de la fiche ;
//   { action: 'attendre', candidats } — une proposition attend SON toucher : aucun N° neuf ;
//   { action: 'aucune' } — la règle normale (identités habituelles, puis N° neuf).
export function decisionEnAttente({ identite, candidats = [], reponse, ouvertes = [], porteAilleurs = () => false, cle = cleDefaut } = {}) {
  if (identite && identite.conflit) return { action: 'aucune', conflit: true };
  if (identite && identite.fiche) return { action: 'relier', fiche: identite.fiche, numero: identite.numero, par: identite.par };
  if (reponse && reponse.choix === 'oui' && reponse.fiche) {
    const f = ouvertes.find((x) => String(x.id) === String(reponse.fiche));
    if (f && !porteAilleurs(cle(f.numero))) return { action: 'relier', fiche: f, numero: str(f.numero), par: 'toucher' };
    return { action: 'aucune' };
  }
  if (reponse && reponse.choix === 'non') return { action: 'aucune' };
  if (candidats.length) return { action: 'attendre', candidats };
  return { action: 'aucune' };
}

// La clé d'une réponse.
export const cibleAnnonce = (id) => 'annonce:' + str(id);
export const cibleVente = (tid) => 'vente:' + str(tid);
export const repondre = (reponses, cible, choix, ficheId = null, at = new Date().toISOString()) => ({ ...(reponses || {}), [cible]: choix === 'oui' ? { choix: 'oui', fiche: String(ficheId), at } : { choix: 'non', at } });

// ── LE DOSSIER ────────────────────────────────────────────────────────────────
// Les fiches « En attente » rangées pour l'écran : à confirmer, pas encore postées, postées pas encore vues,
// reconnues (les 14 derniers jours). `reconnues` : { [cleN]: { at, par } } (quand et comment le N° a été pris).
export function dossierEnAttente(neuves, { portes = new Set(), aConfirmer = new Set(), reconnues = {}, maintenant = Date.now(), cle = cleDefaut } = {}) {
  const g = { 'a-confirmer': [], 'a-poster': [], 'pas-vue': [], reconnue: [] };
  for (const f of Object.values(neuves && typeof neuves === 'object' ? neuves : {})) {
    if (!f || !estEnAttente(f) || f.retireeAt || !str(f.numero)) continue;
    const e = etatFiche(f, { portes, aConfirmer, cle });
    if (e === 'reconnue') {
      const r = reconnues[cle(f.numero)] || null;
      const at = ms(r && r.at);
      if (at != null && maintenant - at > RECONNUE_VISIBLE_MS) continue;
      g.reconnue.push({ ...f, _reconnue: r });
    } else g[e].push(f);
  }
  for (const k of Object.keys(g)) g[k].sort((a, b) => String(b.posteAt || b.creeAt || '').localeCompare(String(a.posteAt || a.creeAt || '')));
  return g;
}
