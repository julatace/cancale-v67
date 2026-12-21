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
//   'trouve'      une marque lue (seuil ET somme de contrôle justes) qui désigne UN article de SES dossiers ;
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

// LES DOSSIERS QUI PEUVENT ÊTRE DÉSIGNÉS : ses fiches réellement filigranées (`marquees`), pas retirées, avec un N°.
const dossiers = (fiches) => Object.values(fiches && typeof fiches === 'object' ? fiches : {}).filter((f) => f && f.id && f.marquees && !f.retireeAt && str(f.numero));

// LE VERDICT. `lectures` : [{ cle, ancien } | { erreur }] (une par photo, sorties de `lirePhoto`) ; `cle` : SA clé ; `fiches` :
// `vrm_fiches_neuves`. Rend { etat: 'trouve' | 'introuvable' | 'rien' | 'passu', fiche?, numero?, code?, par?: 'cle' | 'ancien',
// raison?, n, lues, illisibles }.
export function verdictScan({ lectures = [], cle = null, fiches = {}, cleNum = cleDefaut } = {}) {
  const l = Array.isArray(lectures) ? lectures : [];
  const n = l.length;
  const illisibles = l.filter((x) => !x || x.erreur).length;
  const base = { n, illisibles };
  if (!n) return { ...base, etat: 'passu', raison: 'aucune' };
  if (illisibles === n) return { ...base, etat: 'passu', raison: 'illisible' };
  const ok = l.filter((x) => x && !x.erreur);
  const ds = dossiers(fiches);
  // Ce que chaque lecture désigne : { cible (identité de ce qui est désigné), fiche | null, code, par }.
  const cibles = [];
  // 1. La marque à clé : l'accord de toutes les photos (deux identifiants différents ⇒ contradiction).
  const lk = ok.map((x) => x.cle).filter(Boolean);
  if (lk.length && cleValide(cle)) {
    const acc = accordMarques(lk, cle);
    if (acc && acc.raison === 'contradiction') return { ...base, etat: 'passu', raison: 'contradiction' };
    if (acc && idValide(Number(acc.id))) {
      const id = Number(acc.id);
      const parId = ds.filter((f) => f.marqueId != null && Number(f.marqueId) === id);
      if (parId.length > 1) return { ...base, etat: 'passu', raison: 'double', code: 'k' + id };
      cibles.push({ cible: parId.length ? 'f:' + parId[0].id : 'k:' + id, fiche: parId[0] || null, code: 'k' + id, par: 'cle', accord: acc.par });
    }
  }
  // 2. L'ancienne marque (le N°), sur les photos où la marque à clé n'a rien lu.
  const nums = [...new Set(ok.map((x) => x.ancien).filter((a) => a && a.etat === 'lu').map((a) => cleNum(a.numero)).filter(Boolean))];
  if (nums.length > 1) return { ...base, etat: 'passu', raison: 'contradiction' };
  if (nums.length === 1) {
    const k = nums[0];
    const parN = ds.filter((f) => cleNum(f.numero) === k);
    if (parN.length > 1) return { ...base, etat: 'passu', raison: 'double', code: k };
    cibles.push({ cible: parN.length ? 'f:' + parN[0].id : 'n:' + k, fiche: parN[0] || null, code: k, par: 'ancien' });
  }
  const distinctes = [...new Set(cibles.map((c) => c.cible))];
  if (distinctes.length > 1) return { ...base, etat: 'passu', raison: 'contradiction' };
  if (!cibles.length) return { ...base, etat: 'rien', lues: ok.length };
  const c = cibles[0];
  if (!c.fiche) return { ...base, etat: 'introuvable', code: c.code, par: c.par };
  return { ...base, etat: 'trouve', fiche: c.fiche, numero: str(c.fiche.numero), code: c.code, par: c.par, accord: c.accord || null };
}
