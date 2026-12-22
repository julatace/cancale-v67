// « PUBLIER EN SÉRIE » — LES CALCULS DE PIXELS (21 déc., publier-serie). Purs : les mêmes dans le worker (src/serie/pixels.worker.js)
// et, sans worker, sur la page. Rien ne sort de l'appareil.
import { preparerAuto } from '../enAttente/autoPhoto.js';
import { resserrer, couleursSansHalo, composer } from '../studioDetourage.js';
import { nettete, pixelsFondSerie } from './serie.js';

// La lumière (luminance seule, gardée par sa mesure) puis la netteté et le débruitage légers. ⇒ { data, lumiere }
export function ameliorer(data, w, h) {
  const auto = preparerAuto({ data, width: w, height: h });
  const net = nettete(auto.image);
  return { data: net.data, lumiere: !!auto.change };
}
const FONDS = new Map();   // le fond d'une série se dessine UNE fois (clé + taille + vignette)
// L'article (RGBA déjà placé au gabarit) et son masque (Float32) ⇒ posé sur le fond, ombre de contact douce.
export function poserSurFond(src, a0, w, h, { fond, vignette = 0, ombre = 0.3 }) {
  const k = fond + ':' + w + 'x' + h + ':' + vignette;
  let f = FONDS.get(k); if (!f) { f = pixelsFondSerie(fond, w, h, { vignette }); if (FONDS.size > 6) FONDS.clear(); FONDS.set(k, f); }
  const a = resserrer(a0);
  const propre = couleursSansHalo(src, a, w, h);
  return composer(propre, a, f, w, h, { ombre: true, forceOmbre: ombre });
}
