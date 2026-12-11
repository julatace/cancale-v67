// ══════════════════════════════════════════════════════════════════════════════
//  LA RECONNAISSANCE DES PHOTOS D'UN ARTICLE (11 déc., lot studio-photo-11dec)
// ══════════════════════════════════════════════════════════════════════════════
// Julien, définitif : « Une photo porte le filigrane VRM : c'est cet article, à 100 %. Une annonce dont aucune photo ne
// porte le filigrane : c'est un NOUVEL article, qui reçoit un nouveau N° attribué par VRM. » AUCUN état « doute » ni
// « à trancher ». Les garde-fous de CLAUDE.md §5 restent au-dessus : un article qui a DÉJÀ un N° par une identité prouvée
// (item_id, `repriseNumero`, SKU, lien) le GARDE ; un N° n'est jamais réattribué ; `prochainLibre` part du plus haut.
//
// LE REGISTRE : à l'enregistrement d'un dossier du studio, chaque photo produite y est inscrite (sur SA fiche,
// `vrm_fiches_neuves[id].registre`) : { id (la photo), octets (SHA-256 des octets EXACTS de la photo finale), empreinte
// (empreinte perceptuelle, src/photoEmpreinte.js) } ; la fiche porte le N° et `marqueId`, l'identifiant (20 bits, tiré au
// hasard, unique chez ce vendeur) que le filigrane à clé (src/enAttente/filigraneCle.js) porte dans CHAQUE photo.
//   · le FILIGRANE donne l'ARTICLE (son identifiant, lu par la machine, robuste à la recompression, au redimensionnement,
//     au WebP et au recadrage léger — banc scripts/bancs/studio-marque-100.cjs) ;
//   · les OCTETS donnent la photo exacte (la même, jamais retouchée) ; l'EMPREINTE donne la photo DANS cet article (la
//     plus proche de SES photos seulement, jamais d'un autre article : jamais une ressemblance entre articles).
// JAMAIS le titre, la marque, la taille, ni une ressemblance d'objet entre deux articles (§5).
//
// Module PUR (aucun import) : exécuté tel quel par scripts/audit-studio-reconnaissance.cjs et par le banc.
// ══════════════════════════════════════════════════════════════════════════════

const str = (v) => String(v == null ? '' : v).trim();
// Le code rangé par l'extension pour une marque à clé : « k » + l'identifiant (1 … 2^20 − 1).
export const idDuCode = (code) => { const m = /^k(\d{1,7})$/.exec(str(code)); const n = m ? Number(m[1]) : null; return Number.isInteger(n) && n > 0 && n < (1 << 20) ? n : null; };

// Le registre d'un vendeur : identifiant de marque → { ficheId, numero }. Seulement les dossiers RÉELLEMENT filigranés
// (`marquees`) et pas retirés. Deux dossiers au même identifiant (impossible par `nouvelId`) ⇒ l'identifiant est écarté.
export function registreDe(fiches) {
  const par = new Map(), doubles = new Set();
  for (const f of Object.values(fiches && typeof fiches === 'object' ? fiches : {})) {
    if (!f || !f.marquees || f.retireeAt || f.marqueId == null || !str(f.numero)) continue;
    const id = Number(f.marqueId);
    if (!Number.isInteger(id)) continue;
    if (par.has(id)) doubles.add(id);
    par.set(id, { ficheId: String(f.id), numero: str(f.numero), photos: Array.isArray(f.registre) ? f.registre : [] });
  }
  for (const id of doubles) par.delete(id);
  return par;
}

// Ce que dit UNE photo d'une annonce relue (`code`, écrit par l'extension) :
//   'k123'   ⇒ le filigrane d'un dossier lu ;   ''  ⇒ lue, aucun filigrane ;   null ⇒ illisible ;   undefined ⇒ pas encore lue.
// Rend, pour l'annonce : { article: { ficheId, numero } | null, par: 'filigrane' | null, photos: [{ cle, statut, numero?, raison? }] }
//   statut d'une photo : 'filigrane' (SON filigrane désigne CET article) · 'annonce' (pas de filigrane lu sur elle, mais l'annonce
//   est cet article : toutes les photos d'une annonce sont un article) · 'autre-article' (SON filigrane désigne un AUTRE de ses
//   dossiers : elle EST de cet autre article, à 100 %, et c'est dit) · 'inconnue' avec sa raison : 'pas-lue', 'illisible',
//   'sans-filigrane' (photo d'avant le studio, ou d'un autre outil), 'hors-registre' (filigrane d'un dossier retiré).
// L'article de l'annonce : celui du filigrane de la 1re photo (dans l'ordre de l'annonce, la couverture d'abord) qui en porte
// un connu — jamais un vote, jamais une ressemblance.
export function reconnaitreAnnonce({ photos = [], registre = new Map() } = {}) {
  const lues = (Array.isArray(photos) ? photos : []).map((p, i) => {
    const cle = p && p.cle != null ? String(p.cle) : String(i);
    const code = p ? p.code : undefined;
    if (code === undefined) return { cle, statut: 'inconnue', raison: 'pas-lue' };
    if (code === null) return { cle, statut: 'inconnue', raison: 'illisible' };
    const id = idDuCode(code);
    if (id == null) return { cle, statut: 'inconnue', raison: 'sans-filigrane' };
    const a = registre.get(id);
    if (!a) return { cle, statut: 'inconnue', raison: 'hors-registre' };
    return { cle, statut: 'filigrane', article: { ficheId: a.ficheId, numero: a.numero } };
  });
  const premiere = lues.find((x) => x.statut === 'filigrane');
  const article = premiere ? premiere.article : null;
  const out = lues.map((x) => {
    if (!article) return x;
    if (x.statut === 'filigrane') return x.article.ficheId === article.ficheId ? x : { ...x, statut: 'autre-article' };
    return { cle: x.cle, statut: 'annonce', article, raison: x.raison };
  });
  return { article, par: article ? 'filigrane' : null, photos: out };
}

// LE N° D'UNE ANNONCE (la décision, dans l'ordre des garde-fous) :
//   1. un N° déjà porté par une IDENTITÉ prouvée (item_id, republication, SKU, lien) ⇒ GARDÉ — jamais un N° neuf « parce que
//      ses photos n'ont pas de filigrane » (ses anciennes photos n'en ont pas) ;
//   2. une photo filigranée ⇒ le N° du dossier (l'article du studio) ;
//   3. ses photos pas encore toutes lues alors qu'un dossier filigrané l'attend peut-être ⇒ `lire` (pas su : rien posé, aucune
//      question, au passage suivant) ;
//   4. sinon ⇒ un NOUVEL article : `prochain()` (prochainLibre, du plus haut, jamais un trou ni un ancien N°).
// Rend { numero, source: 'identite' | 'filigrane' | 'neuf' } ou { numero: null, source: 'lire' }.
export function numeroDeLAnnonce({ numeroIdentite = '', reco = null, lire = false, prochain = () => null } = {}) {
  if (str(numeroIdentite)) return { numero: str(numeroIdentite), source: 'identite' };
  if (reco && reco.article && str(reco.article.numero)) return { numero: str(reco.article.numero), source: 'filigrane' };
  if (lire) return { numero: null, source: 'lire' };
  const n = prochain();
  return n == null || !str(n) ? { numero: null, source: 'lire' } : { numero: str(n), source: 'neuf' };
}

// LA PHOTO EXACTE dans SON article (jamais entre articles) : les octets d'abord (la même photo, telle que VRM l'a produite),
// sinon la plus proche des photos de CET article par l'empreinte (`distance`, injectée : src/photoEmpreinte.js), à
// `seuil` au plus (SEUIL_PHOTO = 16 : la même photo recompressée est à ≤ 13, une autre à ≥ 19). Rend
// { id, par: 'octets' | 'empreinte' } ou null (l'article reste sûr : c'est le filigrane qui le dit).
export function photoDansArticle({ octets = '', empreinte = '', article = null, distance = () => null, seuil = 16 } = {}) {
  const l = article && Array.isArray(article.photos) ? article.photos : [];
  if (str(octets)) { const x = l.find((p) => p && p.octets === octets); if (x) return { id: String(x.id), par: 'octets' }; }
  let best = null;
  for (const p of l) { const d = p && p.empreinte ? distance(empreinte, p.empreinte) : null; if (d != null && d <= seuil && (!best || d < best.d)) best = { id: String(p.id), d }; }
  return best ? { id: best.id, par: 'empreinte', distance: best.d } : null;
}

// Une entrée du registre (validée) : ce qui est écrit sur la fiche à l'enregistrement.
export function entreeRegistre({ id, octets, empreinte } = {}) {
  const o = /^[0-9a-f]{64}$/.test(str(octets)) ? str(octets) : '';
  const e = /^[0-9a-f]{96}$/.test(str(empreinte)) ? str(empreinte) : '';
  return str(id) && (o || e) ? { id: str(id), ...(o ? { octets: o } : {}), ...(e ? { empreinte: e } : {}) } : null;
}
