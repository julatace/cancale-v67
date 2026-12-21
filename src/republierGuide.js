import { clePhoto } from './visionneuse.js';
import { largeurPhoto } from './photoTaille.js';
// ═══════════════════════════════════════════════════════════════════════════
// LE PARCOURS GUIDÉ « À LA MAIN » — republier, remettre en vente, publier (15 nov.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (15 nov.) : « pareil pour la republication à la main, tout doit être
// beaucoup mieux, accompagné, même la publication tout court ; […] une fois que
// l'application a modifié les photos, envoie directement dans la galerie les photos
// à l'utilisateur en lui disant que tout a été envoyé ».
//
// Ce module est LA règle du parcours (pur, sans React) : la feuille
// (`RepublierALaMain`, `PublierALaMain` dans src/ecrans/Republier.jsx) l'affiche,
// `scripts/audit-republier-guide.cjs` l'EXÉCUTE.
//
// LES ÉTAPES, dans l'ordre que Julien a choisi pour l'atelier le 28 oct. (garder,
// supprimer, recréer) : ses photos d'abord dans sa galerie (elles ne se perdent pas
// quand l'ancienne annonce disparaît), puis l'ancienne supprimée SUR VINTED par lui,
// puis la nouvelle créée par lui, puis « C'est republié », relu.
//   · republier : photos → supprimer → creer → fini
//   · remettre  : photos → creer → fini   (vente annulée : l'ancienne est fermée chez Vinted)
//   · publier   : photos → creer → fini   (une fiche « À publier » : rien à supprimer)
//
// ⚠️ UNE ÉTAPE EST COCHÉE SUR UNE PREUVE OU SUR SON GESTE FAIT, jamais devinée :
//    · photos   : le partage (ou le téléchargement) a RÉUSSI pour toutes les photos prêtes ;
//    · supprimer: l'ancienne n'est plus dans la lecture de ses annonces (`ancienne`
//                 = 'partie') — le lien ouvert seul ne vaut que « ouvert » ;
//    · creer    : la nouvelle annonce est désignée (SON clic) ou vue avec son N° ;
//    · fini     : le N° est sur la nouvelle annonce (relu) ⇒ « C'est republié ».
//    « Pas su » (lecture absente) n'est ni oui ni non : l'étape reste ouverte, dite.
// ⚠️ RIEN NE PART CHEZ VINTED d'ici : VRM ne supprime rien, ne publie rien. Les liens
//    ouvrent vinted.fr ; c'est lui qui supprime et qui publie.
// ⚠️ LE N° : la paire republiée GARDE son N° (src/repriseNumero.js, par identité : la
//    nouvelle annonce désignée par SON clic). Une fiche « À publier » porte le N° que
//    `prochainLibre` lui a donné à sa création : rien n'est attribué ici, jamais un
//    ancien N°.
// ⚠️ LES PHOTOS : celles du réglage de PRÉSENTATION choisi (un réglage pour toutes,
//    src/republierReglages.js), le même dessin que l'atelier ; aucun hasard, aucune
//    retouche d'une photo à l'autre. Les textes ne parlent que de présentation.
// ═══════════════════════════════════════════════════════════════════════════

export const ETAPES_GUIDE = Object.freeze({
  republier: Object.freeze(['photos', 'supprimer', 'creer', 'fini']),
  remettre: Object.freeze(['photos', 'creer', 'fini']),
  publier: Object.freeze(['photos', 'creer', 'fini']),
});
export const MODES_GUIDE = Object.keys(ETAPES_GUIDE);
export const modeGuide = (m) => (MODES_GUIDE.includes(m) ? m : 'republier');
export const etapesGuide = (mode) => ETAPES_GUIDE[modeGuide(mode)];

// Le prix à COLLER dans Vinted (« 44,10 », « 49 ») — jamais « 0 » pour un prix pas lu.
export const prixACopier = (p) => (p == null || !(Number(p) > 0) ? '' : (Number.isInteger(Number(p)) ? String(Number(p)) : Number(p).toFixed(2).replace('.', ',')));

// LA DESCRIPTION DE L'ANNONCE D'ORIGINE (20 déc., repub-description — Julien : « la description, VRM ne me l'a pas donnée »).
// Deux magasins la portent, par l'IDENTITÉ de CETTE annonce : la fiche lue sur SA page Vinted (`vinted_item_details[id]
// .description`, écrite par l'extension à chaque ouverture de l'annonce ou de « Modifier ») et le coffre (`coffre_{uid}_{id}
// .desc`, recopié de la fiche par lots). Avant, « Republier à la main » ne lisait QUE le coffre — mesuré le 15 août : coffre
// 0/25 avec description, fiches 23/23 — et l'écran disait « pas lue » d'une description que VRM avait. Même ordre que
// l'extension (`recreerVinted`) : la fiche (5 caractères au moins, la règle de Vinted), puis le coffre, puis la moins courte.
// Rien n'est inventé : aucune des deux ⇒ '' (l'écran le DIT). Trois états : undefined en cours · '' pas connue · texte.
export const DESCRIPTION_MIN_VINTED = 5;
export function descriptionConnue({ fiche, coffre } = {}) {
  if (fiche === undefined && coffre === undefined) return undefined;
  const l = [fiche, coffre].map((t) => (typeof t === 'string' ? t.replace(/\r\n?/g, '\n').trim() : ''));
  return l.find((t) => t.length >= DESCRIPTION_MIN_VINTED) || l.find((t) => t.length > 0) || '';
}

// LES CHAMPS DE L'ANNONCE, dans l'ordre du formulaire « Vendre » de Vinted (titre,
// description, catégorie, marque, taille, état, couleur, prix). Chaque champ porte sa
// valeur, ou '' (pas lu) : un champ pas lu se DIT, il ne se copie jamais vide.
export const CHAMPS_ANNONCE = Object.freeze(['titre', 'description', 'categorie', 'marque', 'taille', 'etat', 'couleur', 'prix']);
export function champsAnnonce(a = {}) {
  const s = (v) => String(v == null ? '' : v).trim();
  const val = {
    titre: s(a.titre), description: String(a.description == null ? '' : a.description).replace(/\r/g, '').trim(),
    categorie: s(a.categorie), marque: s(a.marque), taille: s(a.taille), etat: s(a.etat), couleur: s(a.couleur),
    prix: prixACopier(a.prix),
  };
  // Les champs que la source ne connaît pas du tout (`sans`) ne s'affichent pas ; les autres
  // s'affichent même vides (« pas lu »). Titre, description et prix sont toujours là.
  const sans = new Set(Array.isArray(a.sans) ? a.sans : []);
  return CHAMPS_ANNONCE.filter((k) => !sans.has(k) || ['titre', 'description', 'prix'].includes(k)).map((k) => ({ k, v: val[k] }));
}
// Combien de champs à coller sont copiés (ceux qui ont une valeur).
export function couvertureCopie(champs, copies) {
  const l = (Array.isArray(champs) ? champs : []).filter((c) => c && c.v);
  const vus = copies instanceof Set ? copies : new Set(Array.isArray(copies) ? copies : []);
  return { n: l.length, faits: l.filter((c) => vus.has(c.k)).length };
}

// L'ÉTAT DE CHAQUE ÉTAPE : 'fait' · 'ouvert' (geste lancé, pas encore prouvé) · 'a-faire' · 'sans' (rien à faire ici).
// e = {
//   photos:   { n: photos connues, pretes: fichiers prêts, envoyees: fichiers partagés/téléchargés avec succès },
//   ancienne: 'en-ligne' | 'partie' | undefined (pas su) ; ancienneOuverte: bool (son lien touché),
//   copies:   nombre de champs copiés ; vintedOuvert: bool ;
//   nouvelle: 'attente' | 'lie' (désignée par lui) | 'fait' (N° posé, relu) | 'vue' (fiche : vue en ligne avec son N°)
// }
export function etatsEtapes(mode, e = {}) {
  const m = modeGuide(mode);
  const ph = e.photos || {};
  const n = Number(ph.n) || 0, env = Number(ph.envoyees) || 0, pretes = Number(ph.pretes) || 0;
  const out = {};
  out.photos = n === 0 ? 'sans' : (pretes > 0 && env >= pretes ? 'fait' : (env > 0 ? 'ouvert' : 'a-faire'));
  if (m === 'republier') out.supprimer = e.ancienne === 'partie' ? 'fait' : (e.ancienneOuverte ? 'ouvert' : 'a-faire');
  const nv = e.nouvelle;
  out.creer = nv === 'lie' || nv === 'fait' || nv === 'vue' ? 'fait' : ((Number(e.copies) || 0) > 0 || e.vintedOuvert ? 'ouvert' : 'a-faire');
  out.fini = nv === 'fait' || nv === 'vue' ? 'fait' : (nv === 'lie' ? 'ouvert' : 'a-faire');
  return out;
}
// L'étape conseillée : la première qui n'est ni faite ni « sans ».
export function etapeConseillee(mode, etats) {
  const l = etapesGuide(mode);
  return l.find((k) => etats && etats[k] !== 'fait' && etats[k] !== 'sans') || l[l.length - 1];
}
export function nFaites(mode, etats) { return etapesGuide(mode).filter((k) => etats && (etats[k] === 'fait' || etats[k] === 'sans')).length; }

// L'ANCIENNE ANNONCE, d'après la lecture de ses annonces (les mêmes que la reprise du N°,
// `repriseNumerosRecreation` : `enLigneIds`). `items` absent ou en erreur ⇒ undefined (pas su).
// ⚠️ (23 nov., capture de Julien : « Supprimer » cochée alors qu'il était à l'étape 1) L'ABSENCE ne prouve
//    « partie » que si la lecture de CE compte est COMPLÈTE et a répondu (`complets[uid]`, pas dans `ko`) et que
//    l'annonce n'est ni « à confirmer » (lecture de plus de 24 h) ni masquée : une annonce hors de `items` parce que
//    sa lecture est partielle, ancienne, ratée, ou masquée est toujours chez lui — « pas su », jamais « partie »
//    (CLAUDE.md §5 : jamais déduit d'une absence, « rien lu » ≠ « rien »). Sans `uid` ni `complets` : pas su.
export function etatAncienne(id, items, { erreur = false, uid = '', complets = null, ko = null, aConfirmer = null, masquees = null } = {}) {
  if (!id || erreur || !Array.isArray(items)) return undefined;
  const meme = (x) => x && String(x.id) === String(id);
  if (items.some(meme)) return 'en-ligne';
  const u = String(uid || '');
  if (!u || !complets || complets[u] !== true) return undefined;
  if (Array.isArray(ko) && ko.map(String).includes(u)) return undefined;
  if ((Array.isArray(aConfirmer) && aConfirmer.some(meme)) || (Array.isArray(masquees) && masquees.some(meme))) return undefined;
  return 'partie';
}

// LE RÉSULTAT, en clés de traduction (`rg.fini.*`) : ce que la dernière étape dit.
// etatSuivi : 'attente' | 'lie' | 'fait' (annoncesActions.etatSuiviMain) ; candidats : nouvelles annonces lues.
export function resultatFin(mode, { etatSuivi = 'attente', numero = '', nCandidats = null, vue = false } = {}) {
  const m = modeGuide(mode);
  if (m === 'publier') return vue ? { cle: 'rg.fini.publieVue', etat: 'fait' } : { cle: 'rg.fini.publiePasVue', etat: 'pas-su' };
  if (etatSuivi === 'fait') return { cle: numero ? 'rg.fini.republieNum' : 'rg.fini.republie', etat: 'fait' };
  if (etatSuivi === 'lie') return { cle: numero ? 'rg.fini.lieNum' : 'rg.fini.lie', etat: 'lie' };
  if (nCandidats === null || nCandidats === undefined) return { cle: 'rg.fini.pasSu', etat: 'pas-su' };
  return { cle: nCandidats > 0 ? 'rg.fini.choisir' : 'rg.fini.pasVue', etat: 'attente' };
}

// LA LIGNE DE « CE QUE VRM A FAIT » (src/suiviTravail.js, `noterGesteFait`) : seulement
// quand c'est PROUVÉ (« C'est republié » relu / « vue en ligne »). Aucun texte d'annonce,
// aucun pseudo d'acheteur : le N°, le titre court, le compte.
export function travailFait(mode, { id, numero = '', titre = '', compte = '', nouvelId = '' } = {}) {
  const m = modeGuide(mode);
  if (!id) return null;
  return {
    sorte: m === 'publier' ? 'publier-main' : 'republier-main',
    cle: m === 'publier' ? 'rg.journal.publie' : m === 'remettre' ? 'rg.journal.remis' : 'rg.journal.republie',
    article: { id: String(nouvelId || id), num: String(numero || ''), titre: String(titre || '').slice(0, 90) },
    compte: String(compte || ''),
  };
}

// TOUTES LES PHOTOS DE L'ANNONCE (15 nov., capture de Julien : « on me propose qu'une seule photo,
// ce n'est pas possible, je veux TOUTES les photos »). Mesuré dans le code : la feuille ne lisait
// que le coffre (`coffre_{uid}_{id}`, écrit par l'atelier) puis retombait sur la VIGNETTE du
// dressing — une annonce jamais passée par l'atelier (une vente retournée, surtout) n'avait qu'UNE
// photo. Les sources, toutes par l'IDENTITÉ de l'annonce, jamais par ressemblance :
//   coffre     — ce que l'atelier a rangé ;
//   detail     — `vinted_item_details[id].photos` : la fiche lue sur la page de l'annonce ;
//   liste      — les photos portées par la lecture du dressing (`photos` / `photosDetail`) ;
//   couverture — la vignette seule.
// La source qui en porte LE PLUS gagne (à égalité : coffre, puis fiche, puis dressing) ; l'ordre
// est celui de Vinted (la 1re = la couverture), doublons retirés. `attendu` (le nombre que Vinted
// annonce, `nPhotos`) : s'il en manque, `manque` le dit ; la vignette seule ⇒ `manque` null
// (« pas su » : combien en a-t-elle ?) — l'écran dit le geste pour les avoir toutes.
// ⚠️ (19 déc., filigrane-net — Julien : « ça enregistre plusieurs fois les photos », « la photo, quand je télécharge depuis VRM,
// c'est une qualité de merde ») L'IDENTITÉ D'UNE PHOTO EST SON FICHIER, PAS SON ADRESSE. Vinted sert le MÊME fichier sous
// plusieurs adresses : la pleine taille (`/tc/…`, `full_size_url`) et la réduite (`/t/…/f800/…`, 600 × 800 au plus), chacune
// avec SA signature `?s=`. Mesuré (vraie base, lecture seule, 19 déc.) : 103 coffres sur 975 portaient le même fichier DEUX
// fois (478 photos en trop) — l'atelier y ajoutait la f800 de la page à côté de la pleine taille — et la fiche lue sur la page
// est en f800 à 99,6 %. Le doublon par adresse laissait passer les deux : la même photo partait deux fois dans la galerie, et
// la copie f800 (600 × 800) était celle qu'il voyait floue. Désormais : une photo = un fichier (`clePhoto`, la règle de la
// visionneuse : hôte, répertoire de taille et signature retirés) ; pour chaque fichier, la PLUS GRANDE adresse connue, toutes
// sources confondues (`largeurPhoto` : pleine taille > f800 > vignette) — jamais une adresse fabriquée. L'ordre reste celui de
// la source qui porte le plus de FICHIERS. `doublons` : les adresses écartées parce que leur fichier était déjà là.
const urlPhoto = (p) => (typeof p === 'string' ? p : (p && (p.full_size_url || p.url)) || '');
const fichierPhoto = (u) => clePhoto(u) || String(u);
export function photosDeLAnnonce({ coffre = null, detail = null, liste = null, couverture = '', attendu = null } = {}) {
  const meilleure = new Map();   // fichier → la plus grande adresse connue
  const noter = (u) => { const k = fichierPhoto(u), a = meilleure.get(k); if (!a || (largeurPhoto(u) || 0) > (largeurPhoto(a) || 0)) meilleure.set(k, u); };
  let doublons = 0;
  const net = (l) => {
    const vus = new Set(), out = []; let d = 0;
    for (const u of (Array.isArray(l) ? l : []).map(urlPhoto)) { if (!u) continue; noter(u); const k = fichierPhoto(u); if (vus.has(k)) { d++; continue; } vus.add(k); out.push(k); }
    return { fichiers: out.slice(0, 20), d };
  };
  const sources = [['coffre', net(coffre)], ['detail', net(detail)], ['liste', net(liste)]];
  let [source, base] = sources.reduce((m, x) => (x[1].fichiers.length > m[1].fichiers.length ? x : m), ['', { fichiers: [], d: 0 }]);
  doublons = base.d;
  let photos = base.fichiers.map((k) => meilleure.get(k));
  if (!photos.length && couverture) { source = 'couverture'; photos = [String(couverture)]; }
  const n = Number(attendu);
  const connu = attendu != null && attendu !== '' && Number.isFinite(n) && n > 0;
  const manque = connu ? Math.max(0, n - photos.length) : (source === 'couverture' ? null : 0);
  return { photos, source, attendu: connu ? n : null, manque, doublons };
}
// L'empreinte EXACTE d'une photo lue (ses octets, en data:) : deux hachages FNV-1a de 32 bits et la longueur — deux photos
// n'ont la même que si leurs octets sont identiques (à 2⁻⁶⁴ près). Jamais une ressemblance.
export function empreinteDonnee(s) {
  const t = String(s || ''); let a = 0x811c9dc5, b = 0x01000193 ^ t.length;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul((b ^ c) + 0x9e3779b9, 0x85ebca6b) >>> 0; }
  return `${t.length}:${a.toString(16)}:${b.toString(16)}`;
}
// (19 déc., Julien : « ça enregistre plusieurs fois les photos, je t'ai déjà dit ») CE QUI EST DÉJÀ DANS SA GALERIE, par
// article (compte:id) : la préparation (réglage + marque) et les FICHIERS envoyés, dans l'ordre. Avant, `envoyees` vivait dans
// la feuille seule : refermée après le 1er lot de 10, rouverte, elle repartait de la photo 1 — les 10 premières entraient deux
// fois dans Photos (et il en choisissait 20 sur Vinted, doublons compris). Désormais la feuille rouverte reprend où il en était ;
// toutes déjà envoyées ⇒ rien ne repart seul, et « Enregistrer encore » demande un 2e toucher. Gardé dans CE navigateur
// (30 articles au plus) ; rien ne part.
export const CLE_GALERIE_REPUB = 'vrm_rgm_galerie';
export function lireGalerieDe(stock, cle) {
  try { const v = JSON.parse(stock.getItem(CLE_GALERIE_REPUB) || '{}')[cle]; return v && typeof v.r === 'string' && Array.isArray(v.k) ? { r: v.r, k: v.k.filter((x) => typeof x === 'string'), v: v.v === 'telecharge' ? 'telecharge' : 'partage' } : null; }
  catch (_) { return null; }
}
export function garderGalerieDans(stock, cle, r, k, voie) {
  try {
    const v = JSON.parse(stock.getItem(CLE_GALERIE_REPUB) || '{}') || {};
    delete v[cle]; v[cle] = { r, k: k.slice(0, 20), v: voie === 'telecharge' ? 'telecharge' : 'partage', at: new Date().toISOString() };
    const c = Object.keys(v); for (const x of c.slice(0, Math.max(0, c.length - 30))) delete v[x];
    stock.setItem(CLE_GALERIE_REPUB, JSON.stringify(v));
  } catch (_) {}
}
// Combien des premiers fichiers préparés sont DÉJÀ dans la galerie (même préparation, mêmes fichiers, même ordre).
export function dejaEnvoyees(memo, r, cles) {
  if (!memo || memo.r !== r || !Array.isArray(cles)) return 0;
  let n = 0; while (n < cles.length && n < memo.k.length && memo.k[n] === cles[n]) n++;
  return n;
}
// Les photos CHOISIES (il peut en décocher) : l’ordre de l’annonce, sans celles qu’il a retirées (par adresse ou rang).
export function photosChoisies(photos, exclues) {
  const ex = exclues instanceof Set ? exclues : new Set(Array.isArray(exclues) ? exclues : []);
  return (Array.isArray(photos) ? photos : []).filter((u, i) => !ex.has(i) && !ex.has(u));
}

// (23 nov., « une grille de TOUTES les photos, sélection, ordre par glisser ») L'ORDRE choisi par lui : `ordre` est la
// liste des adresses dans SON ordre (glisser) ; une photo connue qui n'y est pas encore (lue après coup) va à la fin,
// une adresse qui n'est plus connue sort. Pur : la feuille garde `ordre`, la règle range.
export function photosRangees(photos, ordre) {
  const l = Array.isArray(photos) ? photos.filter(Boolean) : [];
  const o = Array.isArray(ordre) ? ordre.filter((u) => l.includes(u)) : [];
  return [...new Set([...o, ...l])];
}
// Déplacer une photo de la place `de` à la place `vers` (glisser), sans rien perdre ni doubler.
export function deplacerPhoto(liste, de, vers) {
  const l = Array.isArray(liste) ? liste.slice() : [];
  const a = Number(de), b = Number(vers);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || a >= l.length || b < 0 || b >= l.length || a === b) return l;
  const [x] = l.splice(a, 1); l.splice(b, 0, x);
  return l;
}

// ═══ (16 déc., republier-galerie — Julien : « ça n'envoie pas les photos dans la galerie », « le suivi n'est pas top ») ═══
// LE PARTAGE VERS PHOTOS (iPhone). iOS n'ouvre la feuille de partage que DANS un toucher qui vient d'avoir lieu, et refuse
// parfois beaucoup de fichiers d'un coup sans dire pourquoi (NotAllowedError, comme un geste manquant). L'issue d'un partage
// raté : 'ferme' (il a fermé la feuille) · 'toucher' (hors geste : il faut SON toucher) · 'refus' (dans SON toucher : c'est
// le paquet qui ne passe pas ⇒ un lot plus petit). `dansGeste` : appelé depuis son toucher (l'activation est sûre).
export function issuePartage(e, dansGeste) {
  const n = e && e.name;
  if (n === 'AbortError') return 'ferme';
  if (n === 'NotAllowedError' && !dansGeste) return 'toucher';
  return 'refus';
}
// Le lot suivant après un refus : la moitié (20 → 10 → 5 → 3 → 2 → 1), jamais moins d'une photo.
export const lotApresRefus = (n) => Math.max(1, Math.ceil((Number(n) || 1) / 2));
// LE SUIVI DE LA PUBLICATION, une ligne par pas, chacun sur SA preuve (jamais deviné) :
//   photos   : 'fait' quand toutes les photos prêtes sont parties dans la galerie (ou téléchargées), 'ouvert' en partie ;
//   ancienne : (republier) 'fait' relue partie ou supprimée prouvée ; 'ouvert' demandée / en attente ; 'a-faire' ;
//   creer    : 'fait' quand la nouvelle est désignée ou relue ; 'ouvert' Vinted ouvert ou un champ copié ;
//   nouvelle : 'fait' N° relu sur la nouvelle · 'lie' désignée, N° pas encore relu · 'attente' (en attente de lecture,
//              seulement une fois créée sur Vinted ou ouverte) · 'a-faire'.
export function suiviPublication(mode, { etats = {}, envoyees = 0, pretes = 0, supp = '', nouvelle = 'attente', lecture = false } = {}) {
  const m = modeGuide(mode);
  const out = [{ k: 'photos', etat: etats.photos === 'sans' ? 'sans' : etats.photos === 'fait' ? 'fait' : (Number(envoyees) > 0 ? 'ouvert' : 'a-faire'), n: Number(envoyees) || 0, m: Number(pretes) || 0 }];
  if (m === 'republier') out.push({ k: 'ancienne', etat: etats.supprimer === 'fait' || supp === 'faite' || supp === 'moi' ? 'fait' : supp === 'attente' || etats.supprimer === 'ouvert' ? 'ouvert' : 'a-faire' });
  out.push({ k: 'creer', etat: etats.creer === 'fait' ? 'fait' : etats.creer === 'ouvert' ? 'ouvert' : 'a-faire' });
  out.push({ k: 'nouvelle', etat: nouvelle === 'fait' || nouvelle === 'vue' ? 'fait' : nouvelle === 'lie' ? 'lie' : lecture === true ? 'lecture' : etats.creer === 'ouvert' || etats.creer === 'fait' ? 'attente' : 'a-faire' });
  return out;
}
