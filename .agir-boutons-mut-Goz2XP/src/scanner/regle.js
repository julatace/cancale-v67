// ══════════════════════════════════════════════════════════════════════════════
//  « SCANNER UNE PHOTO » — LA RÈGLE (20 déc. 2026, lot scanner-filigrane)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (20 déc.) : « un endroit où on peut scanner une photo et VRM te dit s'il y a un filigrane avec un numéro ».
// Il choisit une ou plusieurs photos (sa galerie, une capture de Vinted, une photo d'annonce téléchargée, l'appareil photo) ;
// VRM lit la marque invisible DANS LE NAVIGATEUR — aucun serveur, aucune IA, aucune clé (§2.9).
//
// AUCUN DÉCODEUR NEUF : la lecture est celle des marques existantes, dans cet ordre —
//   1. la marque À CLÉ du vendeur (src/enAttente/filigraneCle.js `lireMarqueCle` : versions 2 puis 1, rotations, échelles),
//      avec SA clé (`vrm_cle_marque`) ; elle porte un identifiant opaque (`marqueId` de la fiche), jamais le N° ;
//   2. sans lecture, l'ANCIENNE marque du 29 nov. (src/enAttente/filigrane.js `lireFiligraneImage`), qui porte le N°.
// Plusieurs photos : l'accord de la marque à clé (`accordMarques` : deux identifiants différents ⇒ contradiction), puis
// tout ce qui a été lu doit désigner la MÊME chose — sinon « pas su », jamais l'une des deux.
//
// TROIS ÉTATS SEULEMENT, jamais deviné (§5 « Pas su ne vaut pas oui, rien lu ne vaut pas rien ») :
//   'trouve'      une marque lue (seuil ET somme de contrôle justes) qui désigne UN article : SES dossiers (même sans N° ou
//                 retirés), SES republications à la main, ou l'annonce où l'extension l'a lue (21 déc.) ;
//                 (sous-cas 'introuvable' : la marque est lue, juste, mais aucun dossier ne la porte — le code est dit) ;
//   'rien'        aucune marque lue — ce n'est PAS une preuve d'absence (un fort recadrage ou une capture l'efface) ;
//   'passu'       contradiction (deux marques différentes) ou erreur (photo illisible, deux dossiers au même N°) — la raison dite.
// Module PUR (aucun DOM) : le Worker, l'écran et le banc exécutent CES fonctions.
import { lireMarqueCle, accordMarques, idValide, cleValide } from '../enAttente/filigraneCle.js';
import { lireFiligraneImage } from '../enAttente/filigrane.js';

const str = (v) => String(v == null ? '' : v).trim();
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };

// LIRE UNE PHOTO (octets RGBA `w` × `h`) : la marque à clé d'abord (si SA clé est là), puis l'ancienne marque.
// Rend { cle: <lecture de lireMarqueCle, sans `proj`/`soft` lourds gardés pour l'accord> | null, ancien: { etat, numero? } | null }.
export function lirePhoto(rgba, w, h, cle) {
  if (!rgba || !(w > 0) || !(h > 0)) return { erreur: 'illisible' };
  let lk = null;
  if (cleValide(cle)) {
    const r = lireMarqueCle(rgba, w, h, cle);
    lk = { etat: r && r.etat === 'lu' && idValide(Number(r.id)) ? 'lu' : 'rien', id: r && r.etat === 'lu' ? Number(r.id) : null, version: (r && r.version) || null,
      soft: r && Array.isArray(r.soft) ? Array.from(r.soft) : null, proj: r && Array.isArray(r.proj) ? Array.from(r.proj) : null };
  }
  if (lk && lk.etat === 'lu') return { cle: lk, ancien: null };
  const a = lireFiligraneImage(rgba, w, h);
  return { cle: lk, ancien: a && a.etat === 'lu' && /^\d{1,7}$/.test(str(a.numero)) ? { etat: 'lu', numero: str(a.numero) } : { etat: 'rien' } };
}

// ── (21 déc., scanner-introuvable) OÙ VIT UN IDENTIFIANT DE MARQUE ─────────────────────────────────────────────────────
// Julien (21 déc., iPhone) : « Filigrane lu, article introuvable · Code k604622 » — la marque était lue et JUSTE, mais la règle
// ne cherchait que dans les fiches de `vrm_fiches_neuves` marquées, pas retirées ET numérotées. Or un identifiant vit aussi :
//   · dans une fiche SANS N° (article préparé, N° pas encore posé), RETIRÉE (publiée, vendue, rangée), ou dont `marquees`
//     n'a pas été écrit (marque posée, fiche pas encore relue) — c'est toujours SON article ;
//   · dans le suivi de « Republier à la main » (`vrm_repub_main[ancienId].marqueId`, src/republierMain.js) : la republication
//     à la main pose sa marque sur les photos SANS créer de fiche — c'était le cas réel du 20 déc.
// L'identifiant suit l'ARTICLE (`marqueDeLaSource` : une fiche et ses republications, une chaîne de suivis) : plusieurs
// porteurs du MÊME article (même N°, ou un seul suivi ouvert) sont UN article ; deux fiches, deux suivis ouverts, ou deux N°
// différents ⇒ « pas su » (double), jamais l'un des deux. En dernier recours, les annonces dont l'extension a LU la marque
// (`photo_marque_{uid}`, src/enAttente/marquesLues.js) : une seule annonce (ou toutes au même N°) ⇒ elle.
const msDe = (v) => { const n = Date.parse(str(v)); return Number.isFinite(n) ? n : 0; };
const tete = (ss) => {
  const ouverts = ss.filter(([, s]) => !str(s.nouvelId));
  if (ouverts.length > 1) return null;                         // deux republications ouvertes au même identifiant : pas su
  if (ouverts.length === 1) return ouverts[0];
  // Toutes closes : la plus récente de la chaîne (sa nouvelle annonce est la dernière connue).
  return [...ss].sort((a, b) => (msDe(b[1].lieAt) || msDe(b[1].marqueesAt) || msDe(b[1].at)) - (msDe(a[1].lieAt) || msDe(a[1].marqueesAt) || msDe(a[1].at)))[0];
};
// Rend { article } · { double: true } · null (personne ne porte cet identifiant).
// article : { source: 'fiche' | 'repub' | 'annonce', id, numero, titre, fiche?, suivi?, ancienId?, annonceId?, domain?, retireeAt? }.
export function articleDeMarque(id, { fiches = {}, suivis = {}, annonces = null, numerosAnnonces = {}, cleNum = cleDefaut } = {}) {
  const x = Number(id); if (!idValide(x)) return null;
  const fs = Object.values(fiches && typeof fiches === 'object' ? fiches : {}).filter((f) => f && f.id && f.marqueId != null && Number(f.marqueId) === x);
  if (fs.length > 1) return { double: true };
  const ss = Object.entries(suivis && typeof suivis === 'object' ? suivis : {}).filter(([, s]) => s && typeof s === 'object' && s.marqueId != null && Number(s.marqueId) === x);
  const t = ss.length ? tete(ss) : null;
  if (ss.length && !t) return { double: true };
  const f = fs[0] || null;
  const s = t ? t[1] : null;
  if (f && s && str(f.numero) && str(s.num) && cleNum(f.numero) !== cleNum(s.num)) return { double: true };
  if (f) return { article: { source: 'fiche', id: 'f:' + f.id, numero: str(f.numero) || (s ? str(s.num) : ''), titre: str(f.titre) || (s ? str(s.titre) : ''), fiche: f, retireeAt: str(f.retireeAt) || null, ...(s ? { suivi: s, ancienId: t[0] } : {}) } };
  if (s) return { article: { source: 'repub', id: 'r:' + t[0], numero: str(s.num), titre: str(s.nouveauTitre) || str(s.titre), suivi: s, ancienId: t[0], annonceId: str(s.nouvelId) || t[0], domain: str(s.domain) || 'www.vinted.fr' } };
  // Les annonces dont l'extension a lu CETTE marque : une seule, ou toutes sous le même N°.
  if (annonces && typeof annonces === 'object') {
    const ids = Object.entries(annonces).filter(([, c]) => str(c) === 'k' + x).map(([a]) => String(a));
    if (ids.length) {
      const nums = [...new Set(ids.map((a) => cleNum(numerosAnnonces && numerosAnnonces[a] && numerosAnnonces[a].numero)))];
      if (ids.length > 1 && (nums.length > 1 || !nums[0])) return { double: true };
      const a = ids[0], e = (numerosAnnonces && numerosAnnonces[a]) || {};
      return { article: { source: 'annonce', id: 'a:' + (nums[0] || a), numero: str(e.numero), titre: str(e.title || e.titre), annonceId: a, domain: 'www.vinted.fr' } };
    }
  }
  return null;
}
// L'ANCIENNE marque (le N°, 29 nov.) : la fiche de ce N°, présente d'abord (une retirée seulement s'il n'y en a pas d'autre).
function articleDeNumero(k, { fiches = {}, cleNum = cleDefaut } = {}) {
  const fs = Object.values(fiches && typeof fiches === 'object' ? fiches : {}).filter((f) => f && f.id && str(f.numero) && cleNum(f.numero) === k);
  const vivantes = fs.filter((f) => !f.retireeAt);
  const l = vivantes.length ? vivantes : fs;
  if (l.length > 1) return { double: true };
  if (!l.length) return null;
  const f = l[0];
  return { article: { source: 'fiche', id: 'f:' + f.id, numero: str(f.numero), titre: str(f.titre), fiche: f, retireeAt: str(f.retireeAt) || null } };
}

// LE VERDICT. `lectures` : [{ cle, ancien } | { erreur }] (une par photo, sorties de `lirePhoto`) ; `cle` : SA clé ; `fiches` :
// `vrm_fiches_neuves` ; `suivis` : `vrm_repub_main` ; `annonces` : { [idAnnonce]: 'k…' } lu par l'extension (null = pas lu) ;
// `numerosAnnonces` : `vinted_annonce_numeros`. Rend { etat: 'trouve' | 'introuvable' | 'rien' | 'passu', article?, fiche?, numero?,
// sansNumero?, retiree?, code?, par?: 'cle' | 'ancien', raison?, n, lues, illisibles }.
export function verdictScan({ lectures = [], cle = null, fiches = {}, suivis = {}, annonces = null, numerosAnnonces = {}, cleNum = cleDefaut } = {}) {
  const l = Array.isArray(lectures) ? lectures : [];
  const n = l.length;
  const illisibles = l.filter((x) => !x || x.erreur).length;
  const base = { n, illisibles };
  if (!n) return { ...base, etat: 'passu', raison: 'aucune' };
  if (illisibles === n) return { ...base, etat: 'passu', raison: 'illisible' };
  const ok = l.filter((x) => x && !x.erreur);
  // Ce que chaque lecture désigne : { cible (identité de ce qui est désigné), article | null, code, par }.
  const cibles = [];
  // 1. La marque à clé : l'accord de toutes les photos (deux identifiants différents ⇒ contradiction).
  const lk = ok.map((x) => x.cle).filter(Boolean);
  if (lk.length && cleValide(cle)) {
    const acc = accordMarques(lk, cle);
    if (acc && acc.raison === 'contradiction') return { ...base, etat: 'passu', raison: 'contradiction' };
    if (acc && idValide(Number(acc.id))) {
      const id = Number(acc.id);
      const r = articleDeMarque(id, { fiches, suivis, annonces, numerosAnnonces, cleNum });
      if (r && r.double) return { ...base, etat: 'passu', raison: 'double', code: 'k' + id };
      const a = r ? r.article : null;
      cibles.push({ cible: a ? (str(a.numero) ? 'n:' + cleNum(a.numero) : a.id) : 'k:' + id, article: a, code: 'k' + id, par: 'cle', accord: acc.par });
    }
  }
  // 2. L'ancienne marque (le N°), sur les photos où la marque à clé n'a rien lu.
  const nums = [...new Set(ok.map((x) => x.ancien).filter((a) => a && a.etat === 'lu').map((a) => cleNum(a.numero)).filter(Boolean))];
  if (nums.length > 1) return { ...base, etat: 'passu', raison: 'contradiction' };
  if (nums.length === 1) {
    const k = nums[0];
    const r = articleDeNumero(k, { fiches, cleNum });
    if (r && r.double) return { ...base, etat: 'passu', raison: 'double', code: k };
    cibles.push({ cible: 'n:' + k, article: r ? r.article : null, code: k, par: 'ancien' });
  }
  const distinctes = [...new Set(cibles.map((c) => c.cible))];
  if (distinctes.length > 1) return { ...base, etat: 'passu', raison: 'contradiction' };
  if (!cibles.length) return { ...base, etat: 'rien', lues: ok.length };
  const c = cibles.find((y) => y.article) || cibles[0];
  if (!c.article) return { ...base, etat: 'introuvable', code: c.code, par: c.par };
  const a = c.article;
  return { ...base, etat: 'trouve', article: a, fiche: a.fiche || null, numero: str(a.numero), sansNumero: !str(a.numero), retiree: !!a.retireeAt,
    code: c.code, par: c.par, accord: c.accord || null };
}
