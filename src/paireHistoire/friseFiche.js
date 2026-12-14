// ════════════════════════════════════════════════════════════════════════════
//  LA FRISE DE LA FICHE (1er déc. 2026, Julien : « lance tout ») — RANGER, PUR
//  La fiche d'un article se lit de haut en bas : la photo, la plaque N°, le titre et la taille, puis TOUT ce qui est
//  PROUVÉ sur cette paire, le plus récent en haut, chaque ligne avec sa date et sa source.
//  ⚠️ AUCUNE RÈGLE NEUVE : les événements sont ceux de `ligneDeTemps` (./ligneDeTemps.js), qui range dans le temps ce que
//     `histoireArticle` a trouvé PAR IDENTITÉ (n° de transaction, id d'annonce, SKU, n° de suivi, clé du N°). Ce module
//     ne fait que les ORDONNER pour la fiche :
//       · dates : du plus récent au plus ancien (à date égale, le plus avancé dans le cycle d'abord) ;
//       · prouvés SANS date : après, chacun « date pas sue » (jamais une date déduite, jamais placé entre deux dates) ;
//       · une source pas lue reste NOMMÉE (`pasSu`), jamais « rien » ;
//       · deux paires présentes sous ce N° : AUCUNE ligne (on ne mélange pas deux histoires, §5).
//  `place` (facultatif) : le texte de la case du Stock de CE N° (le fait « place » de la fiche, même identité) — il
//  complète l'événement « rangée » qui existe déjà ; sans événement « rangée », il n'en crée pas.
// ════════════════════════════════════════════════════════════════════════════
import { QUOI } from './ligneDeTemps.js';

const rang = (q) => { const i = QUOI.indexOf(q); return i < 0 ? 99 : i; };

// lt : la sortie de `ligneDeTemps` ({ evenements, sansDate, pasSu, double? }) · rend { double, lignes, pasSu } | null.
// Chaque ligne : l'événement tel quel + { sue: bool, ordre } — `sue` false ⇔ « date pas sue ».
export function friseFiche(lt, { place = '' } = {}) {
  if (!lt || typeof lt !== 'object') return null;
  if (lt.double) return { double: true, lignes: [], pasSu: [] };
  const date = (e) => Date.parse(e.at);
  const dates = (Array.isArray(lt.evenements) ? lt.evenements : []).filter((e) => e && e.at && Number.isFinite(date(e)))
    .slice().sort((a, b) => (date(b) - date(a)) || (rang(b.quoi) - rang(a.quoi)));
  const sans = [
    ...(Array.isArray(lt.sansDate) ? lt.sansDate : []),
    // Un événement dont la date ne se lit pas est « sans date », jamais placé au hasard.
    ...(Array.isArray(lt.evenements) ? lt.evenements : []).filter((e) => e && !(e.at && Number.isFinite(date(e)))),
  ].filter(Boolean).slice().sort((a, b) => rang(b.quoi) - rang(a.quoi));
  const p = String(place || '').trim();
  const lignes = [...dates.map((e) => ({ ...e, sue: true })), ...sans.map((e) => ({ ...e, at: null, sue: false }))]
    .map((e, i) => ({ ...e, ordre: i, ...(e.quoi === 'rangee' && p ? { place: p } : {}) }));
  return { double: false, lignes, pasSu: Array.isArray(lt.pasSu) ? [...lt.pasSu] : [] };
}

// Repliée, la frise montre ses N plus récentes ; « Tout voir » montre le reste.
export const FRISE_REPLIEE = 6;
