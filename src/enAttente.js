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
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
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
// (27 déc.) Les articles qui font attendre une nouvelle annonce (src/enAttente/lectureCouverture.js) : ouverts, filigranés, pas encore reliés.
// (28 déc., budget-vitesse) Rangée ici (lectureCouverture.js la réexporte) : l'écran sait SANS charger la lecture des photos (ni la marque,
// 14 Ko) qu'aucun article n'attend — le cas de presque chaque ouverture.
export const fichesQuiFontAttendre = (ouvertes) => (Array.isArray(ouvertes) ? ouvertes : []).filter((f) => estEnAttente(f) && f.marquees && !f.retireeAt);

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
  // (1er déc., etagere-a-poster) La marque À CLÉ (src/enAttente/filigraneCle.js) porte un IDENTIFIANT opaque (« k601572 »),
  // relié au dossier par SA fiche (`marqueId`) — jamais un N°. L'ancienne marque (29 nov.) porte encore le N°.
  const idk = /^k(\d{1,7})$/.exec(str(codePhoto));
  if (idk) {
    const parId = ouvertes.filter((x) => x.marquees && x.marqueId != null && Number(x.marqueId) === Number(idk[1]));
    if (parId.length === 1) trouves.push({ fiche: parId[0], par: 'marque' });
  }
  const nm = idk ? null : numeroDeMarque(codePhoto);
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
  // (11 déc., studio-photo-11dec — Julien : « une photo porte le filigrane VRM : c'est cet article, à 100 % ») La MARQUE lue
  // l'emporte sur une référence ou un lien qui dirait autre chose : VRM l'a posée lui-même sur CE dossier.
  const parMarqueLue = trouves.find((t) => t.par === 'marque');
  // Seule exception (§5, deux annonces présentes sous un N°) : le N° du dossier déjà porté par une AUTRE annonce présente.
  if (parMarqueLue) return porteAilleurs(cle(parMarqueLue.fiche.numero)) ? { conflit: true, porte: true, fiche: parMarqueLue.fiche } : { fiche: parMarqueLue.fiche, numero: str(parMarqueLue.fiche.numero), par: 'marque' };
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
    // (29 nov., en-attente-2) Il a choisi un AUTRE site à la création (Leboncoin, Vestiaire, eBay) : une annonce ou une vente
    // Vinted ne lui est jamais proposée (la fiche n'est pas pour Vinted) ; sans choix, tous les sites restent possibles.
    if (f.site && f.site !== 'vinted') continue;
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
// ⚠️⚠️ (11 déc., lot studio-photo-11dec — Julien, définitif : « il ne doit exister AUCUN état doute ni à trancher ») :
//   · une photo qui porte le filigrane VRM ⇒ CET article (l'identité `par: 'marque'`, plus haut) ;
//   · aucune photo filigranée ET aucune identité ⇒ un NOUVEL article : `aucune` (la règle normale donne un N° neuf, ou garde
//     celui qu'une identité prouvée porte déjà — repriseNumero, SKU, item_id : jamais un N° neuf « parce que pas de filigrane ») ;
//   · `lire` : ses photos ne sont PAS ENCORE LUES alors qu'un dossier filigrané l'attend peut-être (`attendLecture`) — ce n'est
//     pas un doute, c'est « pas su » : aucun N° posé à ce passage, aucune question ; lue sans filigrane ⇒ `aucune`.
//   Plus jamais `attendre` (la question « C'est celle-ci ? ») : `candidats` n'est plus lu ici (gardé dans la signature : les
//   appels existants le passent encore). Une réponse « oui » DÉJÀ donnée avant le 11 déc. reste honorée (son geste passé).
// (30 déc., Julien : « il faut quand même que l'article ait un numéro automatique ») 6 h depuis la MISE EN LIGNE, plus 72 h : l'extension
// lit une couverture en quelques minutes ; au-delà, le N° neuf est donné et le filet <reprise-par-marque> (src/reconnu/regle.js) le
// remplace par celui de SON dossier si sa marque est lue ensuite (un N° neuf, jamais écrit, sans vente) — jamais un article sans N° 3 jours.
export const LECTURE_MAX_MS = 6 * 3600e3;   // au-delà, une annonce jamais lue reçoit son N° neuf (dit dans la passation)
// (14 déc., filigrane-dossiers — src/reconnu/regle.js) `republiables` : Set des id de dossiers marqués dont l'annonce a DISPARU
// (supprimée, remplacée, pas vendue) — leur republication peut arriver sur N'IMPORTE QUEL compte : ni le compte choisi, ni le
// lien de l'ancienne annonce ne les écartent (sinon le N° neuf partait avant que l'extension ait lu la marque).
export function attendLecture({ cible = {}, ouvertes = [], lecture, maintenant = Date.now(), republiables = null } = {}) {
  if (lecture === 'sans') return false;                      // lue en entier, aucun filigrane : un nouvel article
  const t = ms(cible.creeMs);
  if (t == null || maintenant - t > LECTURE_MAX_MS) return false;
  if (republiables instanceof Set && republiables.size && (ouvertes || []).some((f) => f && republiables.has(String(f.id)) && f.marquees && !f.retireeAt)) return true;
  return (ouvertes || []).some((f) => estEnAttente(f) && f.marquees && !f.retireeAt && !(f.lien && str(f.lien.itemId))
    && (!f.site || f.site === 'vinted') && (!f.compte || !cible.uid || String(f.compte) === String(cible.uid))
    && (ms(f.creeAt) == null || t >= ms(f.creeAt) - AVANCE_POSTE_MS)
    && dansFenetreFiche(f, t));
}
// (29 déc., lot numero-auto-tout-article — Julien : « les autres vestes ont eu un numéro, pas la veste en jean ») UN ARTICLE EN
// ATTENTE NE RETIENT QUE LES ANNONCES DE SA FENÊTRE. Mesuré (lecture seule) : deux fiches « en attente » filigranées du 17 et du
// 18 déc., jamais postées, sans compte, faisaient attendre la lecture de la couverture de TOUTE nouvelle annonce de TOUS les comptes ;
// une couverture « pas su » (lecture ratée, photo qui ressemble) ⇒ 24 h sans N°. La fenêtre est celle de la proposition
// (`FENETRE_POSTE_MS`, 3 jours après « J'ai posté », sinon après la création de la fiche) : au-delà, la nouvelle annonce reçoit
// son N° neuf ; si sa marque est lue ensuite, le filet <reprise-par-marque> (src/reconnu/regle.js) relie comme avant.
export function dansFenetreFiche(f, t) {
  const ref = ms(f && f.posteAt) ?? ms(f && f.creeAt);
  if (ref == null || t == null) return true;   // date inconnue : rien n'est écarté (la règle d'avant)
  return t - ref <= FENETRE_POSTE_MS;
}
export function decisionEnAttente({ identite, candidats = [], reponse, ouvertes = [], porteAilleurs = () => false, cle = cleDefaut, lire = false } = {}) {
  void candidats;
  // (14 déc., filigrane-dossiers) `porte` : la MARQUE désigne un dossier dont le N° est déjà sur une AUTRE annonce présente —
  // deux annonces actives de la même paire : un conflit à DIRE, jamais un N° neuf (src/reconnu/regle.js).
  if (identite && identite.conflit) return { action: 'aucune', conflit: true, ...(identite.porte ? { porte: true, fiche: identite.fiche || null } : {}) };
  if (identite && identite.fiche) return { action: 'relier', fiche: identite.fiche, numero: identite.numero, par: identite.par };
  if (reponse && reponse.choix === 'oui' && reponse.fiche) {
    const f = ouvertes.find((x) => String(x.id) === String(reponse.fiche));
    if (f && !porteAilleurs(cle(f.numero))) return { action: 'relier', fiche: f, numero: str(f.numero), par: 'toucher' };
    return { action: 'aucune' };
  }
  if (lire) return { action: 'lire' };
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

// ══════════════════════════════════════════════════════════════════════════════
//  LES AUTRES SITES (29 nov., lot en-attente-2) — Leboncoin, Vestiaire, eBay
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « tu peux aussi faire Vestiaire et eBay ». Les MÊMES chemins que Vinted, chacun par SON identité (§5) :
//   · Leboncoin : le lien collé (`vrm_lbc_liens[adId] = N°`, la carte de la liaison, déjà branchée) ;
//   · Vestiaire : le lien du produit collé (`vrm_vc_liens[productId] = { numero, … }`, la carte de src/lienVestiaire.js,
//     lue par `numeroVcIdentite` et `numerosVcAvecLiens`) ; la référence « Réf. VRM-217 » (lue en `ref` quand le site la
//     rend) ; la PROPOSITION par la photo (empreintes `photo_empreinte_vc` / `_lbc` écrites par l'extension) — SON toucher relie ;
//   · eBay : le SKU `VRM-{N°}` du brouillon préparé ici (src/ecrans/Ebay.jsx `preparerBrouillonPartout`, §2.8 : livraison gérée
//     par eBay, aucune étiquette, prix envoyé = le prix qu'il a tapé et VU dans la confirmation).
export const SITES_EA = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];

// L'identifiant d'un produit Vestiaire dans son lien (« fr.vestiairecollective.com/…/nike-air-max-41234567.shtml »,
// ou la phrase de partage qui le contient). UN identifiant, sinon rien (deux liens différents ⇒ null).
const RE_VC = /vestiairecollective\.[a-z.]{2,6}\/[\w\-/.%]*?-(\d{5,12})\.shtml(?![0-9])/gi;
export function produitVcDuLien(texte) {
  const t = String(texte == null ? '' : texte);
  const ids = new Set(); let m; RE_VC.lastIndex = 0;
  while ((m = RE_VC.exec(t))) ids.add(m[1]);
  return ids.size === 1 ? [...ids][0] : null;
}

// POSER le lien Vestiaire d'un article en attente (sur SON toucher). `liens` : `vrm_vc_liens` courant (undefined = pas lu ⇒
// refus) ; `numerosVc` : `vrm_vc_numeros` (le N° que VRM a peut-être déjà donné à ce produit — il devient `de`, à barrer sur
// le carton, jamais effacé ni redonné). Refus : identifiant illisible, produit déjà relié à un AUTRE N°, ce N° déjà relié à
// un autre produit Vestiaire. Le même lien, le même N° ⇒ rien ne change (`deja`).
export function lienVcEnAttente({ liens, numerosVc = {}, productId, numero, ficheId = '', cle = cleDefaut, maintenant = new Date().toISOString() } = {}) {
  if (!liens || typeof liens !== 'object') return { refus: 'lecture' };
  const id = str(productId), n = str(numero);
  if (!/^\d{5,12}$/.test(id) || !cle(n)) return { refus: 'identite' };
  const e = liens[id];
  if (e && typeof e === 'object' && str(e.numero)) return cle(e.numero) === cle(n) ? { deja: true, liens } : { refus: 'deja-relie', numero: str(e.numero) };
  for (const [pid, x] of Object.entries(liens)) if (pid !== id && x && typeof x === 'object' && cle(x.numero) === cle(n)) return { refus: 'numero-ailleurs', productId: pid };
  const a = numerosVc && numerosVc[id];
  const donne = a && typeof a === 'object' ? str(a.numero) : str(a);
  const de = donne && cle(donne) !== cle(n) ? donne : '';
  return { liens: { ...liens, [id]: { numero: n, item: '', de, at: maintenant, ecrit: null, ...(ficheId ? { enAttente: str(ficheId) } : {}) } } };
}

// LA PROPOSITION SUR LES AUTRES SITES (chemin 4, pour Leboncoin et Vestiaire) : les annonces dont une photo RESSEMBLE à
// celles de la fiche (empreintes lues des deux côtés, ≤ SEUIL_RESSEMBLE), PAS encore reliées (ni lien, ni N° porté par une
// identité). `empreintesSites` : { leboncoin: { [adId]: { [clé]: hex } }, vestiaire: { [productId]: … } } (null = pas lu ⇒
// rien proposé pour ce site) ; `relies` : { leboncoin: Set(adId), vestiaire: Set(productId) } déjà reliés.
// Rend [{ site, id, distance }] la plus proche d'abord — AUCUNE choisie : c'est SON toucher qui relie (`lienVcEnAttente`,
// `vrm_lbc_liens`). Une fiche déjà reliée sur ce site n'est plus proposée sur ce site.
export function propositionsAutresSites({ fiche, empreintesSites = {}, relies = {}, seuil = SEUIL_RESSEMBLE } = {}) {
  const f = fiche || {};
  const a = (Array.isArray(f.empreintes) ? f.empreintes : []).filter(empreinteValide);
  if (!a.length) return [];
  const out = [];
  for (const site of ['leboncoin', 'vestiaire']) {
    if (site === 'leboncoin' && f.lienLbc && str(f.lienLbc.adId)) continue;
    if (site === 'vestiaire' && f.lienVc && str(f.lienVc.productId)) continue;
    if (f.site && f.site !== site) continue;
    const ann = empreintesSites[site];
    if (!ann || typeof ann !== 'object') continue;
    const pris = relies[site] instanceof Set ? relies[site] : new Set();
    for (const [id, emp] of Object.entries(ann)) {
      if (pris.has(String(id))) continue;
      const d = distanceFiche(f, Object.values(emp && typeof emp === 'object' ? emp : {}));
      if (d != null && d <= seuil) out.push({ site, id: String(id), distance: d });
    }
  }
  return out.sort((x, y) => x.distance - y.distance || x.site.localeCompare(y.site) || x.id.localeCompare(y.id));
}

// L'ÉTAT DE L'ARTICLE SUR CHAQUE SITE — le logo et sa phrase sur la fiche.
//   'en-ligne'    : une annonce de ce site porte son N° PAR IDENTITÉ et a été vue (Vinted : N° pris par une annonce / une
//                   vente ; Leboncoin / Vestiaire : son identifiant collé est dans la dernière liste lue ; eBay : le SKU
//                   VRM-{N°} est dans les annonces eBay lues) ;
//   'a-confirmer' : une proposition attend SON toucher (aucun N° n'est donné entre-temps) ;
//   'poste'       : il a dit l'avoir posté (« J'ai posté », lien collé, brouillon eBay préparé) — pas encore vu ;
//   'a-publier'   : rien de tout ça.
// `vus` : { vinted: bool (N° porté), leboncoin: Set|null, vestiaire: Set|null, ebay: Set(cleN)|null } — null = « pas su » :
// un lien posé reste « posté », jamais « en ligne » (pas su ne vaut pas oui). `aConfirmer` : { vinted: bool, leboncoin: bool… }.
export function etatsSitesFiche(f, { vus = {}, aConfirmer = {}, cle = cleDefaut } = {}) {
  const x = f || {}, out = {};
  const dans = (s, v) => s instanceof Set && v != null && str(v) !== '' && s.has(str(v));
  // Vinted
  out.vinted = vus.vinted ? 'en-ligne' : aConfirmer.vinted ? 'a-confirmer'
    : ((x.lien && str(x.lien.itemId)) || (x.posteAt && (!x.site || x.site === 'vinted'))) ? 'poste' : 'a-publier';
  const lbc = x.lienLbc && str(x.lienLbc.adId);
  out.leboncoin = lbc && dans(vus.leboncoin, lbc) ? 'en-ligne' : aConfirmer.leboncoin ? 'a-confirmer' : (lbc || (x.posteAt && x.site === 'leboncoin')) ? 'poste' : 'a-publier';
  const vc = x.lienVc && str(x.lienVc.productId);
  out.vestiaire = vc && dans(vus.vestiaire, vc) ? 'en-ligne' : aConfirmer.vestiaire ? 'a-confirmer' : (vc || (x.posteAt && x.site === 'vestiaire')) ? 'poste' : 'a-publier';
  // (9 déc., filigrane-v2) eBay : aussi l'annonce reconnue par SA marque (`ebayMarque.itemId`) quand elle est dans les annonces lues.
  const ebm = x.ebayMarque && str(x.ebayMarque.itemId);
  out.ebay = dans(vus.ebay, cle(x.numero)) || (ebm && dans(vus.ebayIds, ebm)) ? 'en-ligne' : ebm || (x.ebay && str(x.ebay.brouillonId)) || (x.posteAt && x.site === 'ebay') ? 'poste' : 'a-publier';
  return out;
}

// ── LA MARQUE LUE SUR LEBONCOIN ET VESTIAIRE (30 nov., lot marque-lue, extension 5.469.0 `marquelue`) ───────────────────
// L'extension lit la marque invisible sur les photos de SES annonces Leboncoin / Vestiaire (`photo_marque_lbc` / `_vc`,
// { [idAnnonce]: N° LU avec sa somme juste }). Une marque LUE est une IDENTITÉ (§5) : elle relie la fiche à CETTE annonce,
// seule, sans son toucher (§2.10 : ce qui est certain se remplit seul) — par les MÊMES cartes que le lien collé
// (`vrm_lbc_liens`, `lienVcEnAttente`), donc avec leurs refus. Jamais deviné : seulement une fiche dont les photos ont été
// marquées par VRM (`marquees`), UNE annonce par site qui porte ce N° (deux ⇒ aucune), annonce pas déjà reliée ailleurs,
// fiche pas déjà reliée sur ce site, annonce présente dans SES annonces lues (`presentes[site]` : Set, null = pas su ⇒ rien).
// `marquesSites` : { leboncoin: {…} | null, vestiaire: {…} | null } ; `relies` : { leboncoin: { [adId]: N° }, vestiaire: { [id]: N° } }.
// Rend [{ fiche, site, id }].
// (9 déc., filigrane-v2) eBay aussi : `marquesSites.ebay` ({ [itemId]: code }), `presentes.ebay` (Set des itemId lus) ; la fiche
// reliée porte `ebayMarque.itemId` (aucune carte de lien eBay : le SKU VRM-{N°} reste l'autre identité). Même règle.
export function liaisonsParMarque({ fiches = [], marquesSites = {}, relies = {}, presentes = {}, cle = cleDefaut } = {}) {
  const out = [];
  for (const site of ['leboncoin', 'vestiaire', 'ebay']) {
    const m = marquesSites[site], vus = presentes[site];
    if (!m || typeof m !== 'object' || !(vus instanceof Set)) continue;
    const parN = {};
    // (1er déc.) Un code « k… » (marque à clé) est rangé tel quel : il ne désigne que la fiche de CET identifiant.
    const cleCode = (n) => (/^k\d{1,7}$/.test(str(n)) ? 'k' + Number(str(n).slice(1)) : cle(n));
    for (const [id, n] of Object.entries(m)) { const k = cleCode(n); if (k && vus.has(String(id))) (parN[k] = parN[k] || []).push(String(id)); }
    const rel = relies[site] && typeof relies[site] === 'object' ? relies[site] : {};
    const numsRelies = new Set(Object.values(rel).map((v) => cle(v && typeof v === 'object' ? v.numero : v)).filter(Boolean));
    for (const f of fiches) {
      if (!f || !f.marquees || f.retireeAt || !str(f.numero)) continue;
      if (site === 'leboncoin' && f.lienLbc && str(f.lienLbc.adId)) continue;
      if (site === 'vestiaire' && f.lienVc && str(f.lienVc.productId)) continue;
      if (site === 'ebay' && f.ebayMarque && str(f.ebayMarque.itemId)) continue;
      const k = cle(f.numero);
      // (1er déc., marque-cle-extension) L'identifiant de marque ne désigne CETTE fiche que s'il est le sien SEUL : deux fiches
      // ouvertes au même identifiant (deux appareils, une copie) ⇒ le code « k… » ne relie aucune des deux.
      const mid = f.marqueId != null ? Number(f.marqueId) : null;
      const sienSeul = mid != null && fiches.filter((x) => x && x.marquees && !x.retireeAt && x.marqueId != null && Number(x.marqueId) === mid).length === 1;
      const ids = [...(parN[k] || []), ...(sienSeul ? parN['k' + mid] || [] : [])];
      if (ids.length !== 1 || numsRelies.has(k)) continue;
      const deja = rel[ids[0]];
      if (deja != null && str(deja && typeof deja === 'object' ? deja.numero : deja)) continue;
      if (fiches.filter((x) => x && x.marquees && !x.retireeAt && cle(x.numero) === k).length !== 1) continue;
      out.push({ fiche: f, site, id: ids[0] });
    }
  }
  return out;
}
