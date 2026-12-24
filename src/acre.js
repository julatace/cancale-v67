// ═══════════════════════════════════════════════════════════════════════════
// L'ACRE ET LE TAUX URSSAF DATÉ (24 déc. 2026, compta-juste, propositions 152, 153, 156)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, 24 déc. : « l'ACRE, c'est important, mets-le bien si la personne est là ».
// UNE règle pure (aucun accès au navigateur) : l'app (`tauxUrssaf` de src/App.jsx), Comptabilité,
// et le serveur (api/_lib/rappel-urssaf.js, api/_lib/argent-passes.js) l'importent telle quelle ;
// scripts/audit-acre.cjs l'exécute. Les TAUX restent la propriété de src/profilFiscal.js
// (`tauxMicro`, `tauxEstOfficiel`, eux-mêmes égaux à `TAUX_MICRO` de Compta) : ici, on ne fait que
// DIRE QUEL taux vaut À QUELLE DATE.
//
// ── LES RÈGLES, ET LEURS SOURCES ────────────────────────────────────────────
// · DURÉE — pour un micro-entrepreneur, l'ACRE prend la forme d'un taux de cotisations réduit
//   « jusqu'à la fin du troisième trimestre civil qui suit celui du début d'activité ».
//   Sources (lues le 24 déc. 2026 par la recherche, les pages elles-mêmes n'étant pas joignables
//   depuis la session) : urssaf.fr, « Travailleurs indépendants relevant du régime micro-social »
//   (https://www.urssaf.fr/portail/home/independant/je-beneficie-dexonerations/accre/quelles-exonerations/travailleurs-independants-releva.html) ;
//   service-public, fiche F11677 « Aide à la création ou à la reprise d'une entreprise (Acre) »
//   (https://entreprendre.service-public.gouv.fr/vosdroits/F11677 : un début début juillet ⇒ ACRE
//   jusqu'au 30 juin de l'année suivante) ; guide Urssaf « Auto-entrepreneur » (création le
//   15 janvier 2024 ⇒ taux réduit jusqu'au 31 décembre 2024). Les deux exemples officiels sont
//   rejoués par l'audit (`finAcre`).
// · TAUX — décret n° 2026-69 du 6 février 2026 (déjà appliqué par Compta depuis le 2 nov.) :
//   début d'activité AVANT le 1er juillet 2026, cotisations réduites de 50 % ; à partir du
//   1er juillet 2026, réduites de 25 % (75 % du taux). Sa date de début DÉCIDE (`varianteAcre`).
// · L'ACRE SE DEMANDE (depuis le 1er janvier 2026, dans les 60 jours du début) : VRM ne lit pas
//   son espace URSSAF, donc l'ACRE ne vaut QUE s'il a dit en bénéficier (`vrm_micro_options.acre`).
//   Jamais déduite de la date seule.
//
// ── CE QUE ÇA CHANGE ───────────────────────────────────────────────────────
// · ACRE dite + date de début connue + taux enregistré OFFICIEL ⇒ le taux d'un JOUR (ou d'un MOIS)
//   est composé : réduit jusqu'à la fin de l'ACRE, plein ensuite. Le taux remonte SEUL à la bonne
//   date, SANS AUCUNE ÉCRITURE (calculé à la lecture), et un mois passé garde le taux de son époque.
// · Un taux posé à la main (pas un taux officiel) n'est JAMAIS remplacé : il vaut pour tous les mois.
// · ACRE dite sans date de début ⇒ rien ne change (le taux enregistré), et « fin de l'ACRE : — ».
// · Le régime n'est jamais deviné : ce module ne sert qu'au micro-entrepreneur (l'appelant le teste).
//
// ⚠️ Ce qui n'est PAS daté ici : un changement de taux PAR LA LOI (VRM ne connaît que les taux
//    officiels de 2026, `TAUX_ACTIVITE`). Les taux d'avant 2026 n'ont pas été relus sur un texte
//    officiel : ils ne sont pas codés (un mois de 2025 garde le taux enregistré, comme avant).
// ═══════════════════════════════════════════════════════════════════════════
import { tauxMicro, tauxEstOfficiel, activiteMicro } from './profilFiscal.js';
import { lireDebut } from './microEntreprise.js';

export const CLE_DEBUT = 'vrm_debut_activite';
export const ACRE_BASCULE = '2026-07-01';   // décret n° 2026-69 : avant ⇒ 50 %, à partir de ⇒ 25 %
export const TAUX_DEFAUT = 12.4;            // le même repli que `TAUX_URSSAF_DEFAUT` (App.jsx, urssaf-regle.js)

const pad = (n) => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const dernierJour = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();   // m : 1-12
// La date de début : LA lecture de src/microEntreprise.js (son propriétaire), réexportée.
export { lireDebut };

// La fin de l'ACRE : le dernier jour du 3e trimestre civil qui suit celui du début. Le mois suffit.
export function finAcre(debut) {
  const d = typeof debut === 'object' && debut ? debut : lireDebut(debut);
  if (!d) return null;
  const q = Math.floor((d.mois - 1) / 3);          // 0-3
  const qFin = q + 3;                              // le 3e trimestre qui suit
  const annee = d.annee + Math.floor(qFin / 4);
  const moisFin = (qFin % 4) * 3 + 3;              // 3, 6, 9, 12
  return iso(annee, moisFin, dernierJour(annee, moisFin));
}

// 'avant' (50 %) ou 'apres' (25 %) selon SA date de début. Le mois de juillet 2026 suffit à trancher.
export function varianteAcre(debut) {
  const d = typeof debut === 'object' && debut ? debut : lireDebut(debut);
  if (!d) return null;
  return `${d.annee}-${pad(d.mois)}` < ACRE_BASCULE.slice(0, 7) ? 'avant' : 'apres';
}

// Un jour : Date, nombre (ms) ou 'AAAA-MM-JJ' / 'AAAA-MM' (le 1er du mois) ⇒ 'AAAA-MM-JJ' (heure locale).
export function jourIso(j) {
  if (typeof j === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(j)) return j;
    if (/^\d{4}-\d{2}$/.test(j)) return j + '-01';
    return null;
  }
  const d = j instanceof Date ? j : new Date(Number.isFinite(Number(j)) ? Number(j) : Date.now());
  if (Number.isNaN(d.getTime())) return null;
  return iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

const acreDite = (options) => {
  const o = options && typeof options === 'object' ? options : {};
  return o.acre === true || o.acre === 'avant' || o.acre === 'apres' ? (o.acre === 'apres' ? 'apres' : 'avant') : false;
};

// L'état de l'ACRE à un jour donné. Rend :
//   { dite: false } — il n'a pas dit en bénéficier (rien ne change) ;
//   { dite: true, debut: null, fin: null, active: null, variante } — date de début pas dite (« — ») ;
//   { dite: true, debut, fin, active: bool, variante, joursRestants } — tout est connu.
export function etatAcre({ options = null, debut = null, jour = new Date() } = {}) {
  const dite = acreDite(options);
  if (!dite) return { dite: false, active: false };
  const d = lireDebut(debut);
  if (!d) return { dite: true, debut: null, fin: null, active: null, variante: dite };
  const fin = finAcre(d);
  const j = jourIso(jour);
  const active = !!(j && j <= fin && j >= (d.jour != null ? d.iso : `${d.iso}-01`));
  const ms = (s) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
  return { dite: true, debut: d.iso, fin, active, variante: varianteAcre(d), joursRestants: active ? Math.round((ms(fin) - ms(j)) / 86400000) : 0 };
}

// (24 déc., compta-restes — Julien : « mets-le bien si la personne est là ») LA LIGNE ACRE DE « DÉCLARER » : seulement s'IL a dit en
// bénéficier (jamais deviné). Rend null (pas dite) ou { etat: 'passu' (date de début pas dite) | 'encours' | 'finie', fin }.
export function ligneAcre({ options = null, debut = null, jour = new Date() } = {}) {
  const e = etatAcre({ options, debut, jour });
  if (!e.dite) return null;
  if (!e.debut || !e.fin) return { etat: 'passu', fin: null };
  const j = jourIso(jour);
  return { etat: j && j <= e.fin ? 'encours' : 'finie', fin: e.fin };
}

// Le versement libératoire du taux : SA réponse, sinon lu dans le taux officiel enregistré (comme Compta).
function liberatoireDe(options, brut, activite) {
  const o = options && typeof options === 'object' ? options : {};
  if (o.liberatoire === 'oui') return true;
  if (o.liberatoire === 'non') return false;
  const v = parseFloat(String(brut == null ? TAUX_DEFAUT : brut).replace(',', '.'));
  return [false, 'avant', 'apres'].some((acre) => tauxMicro({ activite, acre, liberatoire: true }) === v);
}

const tauxLu = (brut) => {
  const v = parseFloat(String(brut == null ? TAUX_DEFAUT : brut).replace(',', '.'));
  return (Number.isFinite(v) && v >= 0 && v <= 50) ? v : TAUX_DEFAUT;   // = `tauxDe` de l'app
};

// LE TAUX EN VIGUEUR à un jour (ou un mois 'AAAA-MM') : la seule règle « quel taux à quelle date ».
// Rend { taux, source } : source 'enregistre' (rien ne change : pas d'ACRE dite, pas de date, ou un
// taux posé à la main) · 'acre' (réduit, ACRE en cours) · 'apresAcre' (plein, l'ACRE est finie ou pas commencée).
export function tauxEnVigueur({ tauxBrut = null, options = null, debut = null, jour = new Date() } = {}) {
  const enregistre = tauxLu(tauxBrut);
  const e = etatAcre({ options, debut, jour });
  if (!e.dite || e.active == null || !tauxEstOfficiel(tauxBrut)) return { taux: enregistre, source: 'enregistre', acre: e };
  const activite = activiteMicro(options);
  const liberatoire = liberatoireDe(options, tauxBrut, activite);
  const taux = tauxMicro({ activite, liberatoire, acre: e.active ? e.variante : false });
  return { taux, source: e.active ? 'acre' : 'apresAcre', acre: e };
}
export const tauxDuJour = (ctx, jour) => tauxEnVigueur({ ...ctx, jour }).taux;
// Le taux d'un MOIS 'AAAA-MM' : l'ACRE finit toujours un dernier jour de trimestre, le 1er du mois suffit.
export const tauxDuMois = (ctx, ym) => tauxEnVigueur({ ...ctx, jour: jourIso(String(ym)) || new Date() }).taux;
