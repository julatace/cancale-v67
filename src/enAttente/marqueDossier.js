// ══════════════════════════════════════════════════════════════════════════════
//  UNE PHOTO AJOUTÉE OU REFAITE DANS UN DOSSIER MARQUÉ PORTE LA MÊME MARQUE (2 déc. 2026, lot marque-irreprochable)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « on va peut-être republier des articles et échanger les photos, donc le filigrane doit s'adapter ». Une photo
// rangée dans le studio pour un N° dont le dossier est MARQUÉ (`vrm_fiches_neuves` : `marquees`, `marqueId`), ou refaite
// (détourée, améliorée), reçoit la marque de CE dossier avant d'être rangée — jamais celle d'un autre, jamais une deuxième :
//   · elle porte déjà l'identifiant du dossier ⇒ rien n'est changé (une photo REFAITE par l'app : la marque est reposée en dernier) ;
//   · elle ne porte rien ⇒ la marque du dossier est posée (la clé du vendeur, `vrm_cle_marque`) ;
//   · elle porte l'identifiant d'un AUTRE dossier ⇒ elle est rangée telle quelle et c'est DIT (« conflit ») : une annonce
//     dont les photos portent deux dossiers est lue « pas su » (l'extension range « x »), rien n'est relié.
// Le dossier est trouvé par SON N° (`cleNum`), une seule fiche ouverte : deux fiches ouvertes au même N° ⇒ rien n'est posé.
// Pure : `fiches`, `cle` et les fonctions d'image sont passés (l'écran fournit les vrais : photos.js).

const cleDefaut = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };

// Le dossier marqué d'un N° : { id: marqueId } · null (aucun, ou deux fiches ouvertes à ce N°).
export function dossierMarqueDuNumero(fiches, numero, cle = cleDefaut) {
  const k = cle(numero);
  if (!k) return null;
  const l = Object.values(fiches && typeof fiches === 'object' ? fiches : {}).filter((f) => f && !f.retireeAt && cle(f.numero) === k);
  if (l.length !== 1) return null;
  const f = l[0], id = Number(f.marqueId);
  return f.marquees && Number.isInteger(id) && id > 0 ? { id, fiche: f.id } : null;
}

// Rend { img, etat } : 'sans' (pas de dossier marqué / pas de clé) · 'deja' · 'marquee' · 'conflit' (autre dossier) ·
// 'rate' (lecture ou pose impossible : la photo est rangée telle quelle et c'est dit).
// `toujours` : une photo REFAITE par l'app (améliorée, détourée) reçoit la marque en DERNIER même si un reste de l'ancienne se lit
// encore (mesuré : un reste se lit à 900 px puis tombe après la recompression du site) — sauf celle d'un autre dossier.
export async function marquerPourDossier(img, { fiches, numero, cleVendeur, lire, marquer, cle = cleDefaut, toujours = false } = {}) {
  const d = dossierMarqueDuNumero(fiches, numero, cle);
  if (!d || !/^[0-9a-f]{64}$/.test(String(cleVendeur || '')) || !img) return { img, etat: 'sans' };
  let lu = null; try { lu = await lire(img, cleVendeur); } catch (_) { lu = null; }
  if (!lu) return { img, etat: 'rate' };
  if (lu.etat === 'lu' && lu.id !== d.id) return { img, etat: 'conflit' };
  if (lu.etat === 'lu' && !toujours) return { img, etat: 'deja' };
  // Une marque qui se lit encore est RENFORCÉE, alignée sur elle (`geometrie`, 70 %) ; sinon une marque neuve.
  const aligne = lu.etat === 'lu' && lu.geometrie ? { geometrie: lu.geometrie } : {};
  let m = null; try { m = await marquer([img], { cle: cleVendeur, id: d.id, ...aligne }); } catch (_) { m = null; }
  return Array.isArray(m) && m[0] ? { img: m[0], etat: 'marquee' } : { img, etat: 'rate' };
}

// Pour l'écran : les vraies fonctions (fiches et clé du vendeur lues dans SES données, images de photos.js).
export async function marquerPhotoDuDossier(img, numero, { toujours = false } = {}) {
  try {
    const [{ load, cleNum }, photos] = await Promise.all([import('../App.jsx'), import('./photos.js')]);
    const cleV = (load('vrm_cle_marque', null) || {}).cle;
    return await marquerPourDossier(img, { fiches: load('vrm_fiches_neuves', {}), numero, cleVendeur: cleV, lire: photos.lireMarqueCleImage, marquer: photos.marquerPhotosCle, cle: cleNum, toujours });
  } catch (_) { return { img, etat: 'rate' }; }
}
