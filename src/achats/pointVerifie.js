// ── UN POINT RELAIS, VÉRIFIÉ AVANT D'ÊTRE MONTRÉ (19 déc., Julien : « avant d'afficher le point relais, elle va regarder si
// le point relais existe vraiment… “c'est le nom de la rue, c'est pas du tout le point relais”… si le statut du colis est
// encore en ligne ») ─────────────────────────────────────────────────────────────────────────────────────────────────────
// Trois questions, dans l'ordre, avant qu'un colis s'affiche « à retirer » :
//   1. le point existe-t-il ? — croisé entre des sources INDÉPENDANTES du MÊME colis (le transporteur, l'envoi Vinted,
//      l'e-mail) ; une seule source faible ne suffit pas : elle se montre avec sa confiance (`partiel`) ;
//   2. nom ou rue ? — une rue (« 12 rue … », « Parc d'activité … », le même texte que la ligne d'adresse) n'est JAMAIS un
//      titre : le nom d'une autre source, sinon « Point <transporteur> · <ville> » ;
//   3. le colis y est-il ENCORE ? — l'état le plus récent de TOUTES les identités du colis : un retrait, un retour, une
//      livraison prouvés plus tard gagnent ; un « au point » plus vieux que la garde du point, sans preuve fraîche, est
//      « à vérifier » avec son âge.
// Seulement alors il s'affiche. Pure, sans import d'écran : l'app, les bancs et l'audit lisent la même règle
// (`audit-point-verifie`). Les états de confiance sont ceux de la fiabilité générale : sur · partiel · perime · pas_su.
// Toutes les sources passées ici sont celles des identités de CE colis (§5) — jamais un point voisin par ressemblance.

export const FIAB = Object.freeze({ SUR: 'sur', PARTIEL: 'partiel', PERIME: 'perime', PAS_SU: 'pas_su' });

const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[’'`]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

// Les mots qui ouvrent une ADRESSE, jamais une enseigne (fr, et les langues des transporteurs voisins).
const TYPES_VOIE = [
  'rue', 'avenue', 'av', 'boulevard', 'bd', 'bld', 'place', 'pl', 'chemin', 'che', 'chem', 'impasse', 'imp', 'allee', 'allees',
  'route', 'rte', 'quai', 'cours', 'square', 'esplanade', 'passage', 'voie', 'sentier', 'faubourg', 'fbg', 'chaussee',
  'rond point', 'lotissement', 'lot', 'lieu dit', 'hameau', 'residence', 'parc d activite', 'parc d activites', 'parc activite',
  'zone', 'za', 'zi', 'zac', 'zae', 'zone artisanale', 'zone industrielle', 'zone commerciale', 'parvis', 'promenade', 'mail',
  'strasse', 'str', 'calle', 'via', 'viale', 'piazza', 'plaza', 'avenida', 'rua', 'straat', 'laan', 'weg', 'platz', 'street', 'road',
];
const RE_TYPE_VOIE = new RegExp('^(?:\\d{1,4}\\s*(?:bis|ter|b|a)?\\s+)?(?:' + TYPES_VOIE.map((t) => t.replace(/ /g, '\\s+')).join('|') + ')\\b');
const RE_NUMERO_VOIE = /^\d{1,4}\s*(?:bis|ter)?\s*,?\s+\S{2,}/i;
const RE_CP = /\b\d{5}\b/;

// Ce texte est-il une ADRESSE plutôt qu'un nom de point ? `adresse` : les lignes d'adresse connues du même point.
export function estUneRue(nom, { rue = '', adresse = '', ville = '' } = {}) {
  const brut = String(nom == null ? '' : nom).trim();
  if (!brut) return false;
  const n = norm(brut);
  if (!n) return false;
  if (RE_NUMERO_VOIE.test(brut)) return true;           // « 12 rue Hoche », « 3, Grande Rue »
  if (RE_TYPE_VOIE.test(n)) return true;                // « Rue de la Bétonnière », « Parc d'activité du Grand Rigné »
  if (RE_CP.test(brut)) return true;                    // un code postal dans le titre : c'est une adresse
  for (const a of [rue, adresse]) { const x = norm(a); if (x && (x === n || x.startsWith(n + ' ') || n.startsWith(x + ' '))) return true; }
  if (ville && norm(ville) === n) return true;          // la ville seule n'est pas un point
  return false;
}

const RANG_SOURCE = { transporteur: 0, vinted: 1, email: 2, sms: 3 };
const rangSource = (s) => (s in RANG_SOURCE ? RANG_SOURCE[s] : 9);
const propre = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

// Le TITRE d'un point : le premier nom qui n'est pas une rue, des sources les plus sûres d'abord ; sinon le repli
// « Point <transporteur> · <ville> ». `adresse` : la meilleure ligne d'adresse (deuxième ligne), jamais répétée en titre.
export function nomDuPoint(sources = [], { transporteur = '', nomTransporteur = (k) => k, ville = '', motPoint = null } = {}) {
  const ss = (Array.isArray(sources) ? sources : []).filter(Boolean).slice().sort((a, b) => rangSource(a.source) - rangSource(b.source));
  const villeLue = propre(ville) || propre((ss.find((s) => propre(s.ville)) || {}).ville);
  const rueLue = propre((ss.find((s) => propre(s.rue)) || {}).rue);
  const cpLu = propre((ss.find((s) => propre(s.cp)) || {}).cp);
  let titre = '', depuis = '';
  const rues = [];
  for (const s of ss) {
    const nm = propre(s.nom);
    if (!nm) continue;
    if (estUneRue(nm, { rue: s.rue || rueLue, adresse: s.adresse || '', ville: s.ville || villeLue })) { rues.push(nm); continue; }
    titre = nm; depuis = s.source || ''; break;
  }
  const rue = rueLue || rues[0] || '';
  const adresse = [rue, [cpLu, villeLue].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  if (titre) return { titre, adresse, depuis, repli: false };
  const tn = transporteur && transporteur !== 'autre' ? propre(nomTransporteur(transporteur)) : '';
  const tete = typeof motPoint === 'function' ? motPoint(tn) : '';
  const repli = [tete || ('Point' + (tn ? ' ' + tn : ' relais')), villeLue].filter(Boolean).join(' · ');
  return { titre: repli, adresse, depuis: '', repli: true };
}

// LE POINT EXISTE-T-IL ? Des sources de nature différente qui désignent le même endroit (même identifiant de point, ou
// même code postal et même nom ou même rue) ⇒ `sur`. Une seule nature de source ⇒ `partiel`. Deux sources qui se
// contredisent (deux identifiants, deux codes postaux) ⇒ `partiel` + `desaccord` (aucune n'est choisie en silence).
// Rien ⇒ `pas_su`.
export function confiancePoint(sources = []) {
  const ss = (Array.isArray(sources) ? sources : []).filter((s) => s && (propre(s.pointId) || propre(s.nom) || propre(s.rue) || propre(s.cp)));
  if (!ss.length) return { etat: FIAB.PAS_SU, raison: 'aucune source ne nomme ce point', sources: 0, desaccord: false };
  const natures = [...new Set(ss.map((s) => s.source || '?'))];
  const ids = [...new Set(ss.map((s) => propre(s.pointId).toUpperCase()).filter(Boolean))];
  const cps = [...new Set(ss.map((s) => propre(s.cp)).filter(Boolean))];
  if (ids.length > 1 || cps.length > 1) return { etat: FIAB.PARTIEL, raison: 'les sources ne désignent pas le même point', sources: natures.length, desaccord: true };
  if (natures.length < 2) return { etat: FIAB.PARTIEL, raison: 'une seule source', sources: 1, desaccord: false };
  const memeEndroit = (a, b) => {
    if (propre(a.pointId) && propre(b.pointId)) return propre(a.pointId).toUpperCase() === propre(b.pointId).toUpperCase();
    if (!(propre(a.cp) && propre(a.cp) === propre(b.cp))) return false;
    const na = norm(a.nom), nb = norm(b.nom), ra = norm(a.rue), rb = norm(b.rue);
    return (!!na && na === nb) || (!!ra && ra === rb);
  };
  for (let i = 0; i < ss.length; i++) for (let j = i + 1; j < ss.length; j++) {
    if ((ss[i].source || '?') !== (ss[j].source || '?') && memeEndroit(ss[i], ss[j])) return { etat: FIAB.SUR, raison: '', sources: natures.length, desaccord: false };
  }
  return { etat: FIAB.PARTIEL, raison: 'les sources ne se recoupent pas', sources: natures.length, desaccord: false };
}

// LE COLIS Y EST-IL ENCORE ? `etats` : ce que disent TOUTES les identités du colis —
// [{ etat: 'au_point' | 'fini' | 'retour' | 'en_route' | 'incident', at: ms (l'heure du fait), lu: ms (l'heure de la lecture) }].
// Rend { statut: 'a_retirer' | 'fini' | 'reparti' | 'a_verifier', fiab, raison, ageJ }.
const JOUR = 86400000;
const ms = (v) => { const n = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(n) && n > 0 ? n : null; };
export function etatColisVerifie(etats = [], { gardeJ = 7, maintenant = Date.now() } = {}) {
  const es = (Array.isArray(etats) ? etats : []).filter((e) => e && e.etat).map((e) => ({ ...e, at: ms(e.at), lu: ms(e.lu) }));
  // Un retrait / une livraison prouvés gagnent toujours, à n'importe quelle date (« un retiré reste retiré »).
  if (es.some((e) => e.etat === 'fini')) return { statut: 'fini', fiab: FIAB.SUR, raison: 'retiré', ageJ: null };
  const auPoint = es.filter((e) => e.etat === 'au_point');
  const arrivee = auPoint.map((e) => e.at).filter(Boolean).sort((a, b) => a - b)[0] || null;
  if (es.some((e) => e.etat === 'retour' && (arrivee == null || e.at == null || e.at >= arrivee))) return { statut: 'reparti', fiab: FIAB.SUR, raison: 'reparti chez l’expéditeur', ageJ: null };
  if (!auPoint.length) return { statut: 'a_verifier', fiab: FIAB.PAS_SU, raison: 'aucune preuve que le colis est au point', ageJ: null };
  const dernierAuPoint = Math.max(...auPoint.map((e) => e.at || 0));
  const plusTard = es.filter((e) => (e.etat === 'en_route' || e.etat === 'incident') && e.at != null && e.at > dernierAuPoint);
  if (plusTard.length) return { statut: 'a_verifier', fiab: FIAB.PARTIEL, raison: plusTard.some((e) => e.etat === 'incident') ? 'le transporteur signale un incident après l’arrivée' : 'le transporteur le dit reparti en route après l’arrivée', ageJ: null };
  // La fraîcheur : la lecture la plus récente qui dit encore « au point » (sinon le fait lui-même).
  const frais = Math.max(...auPoint.map((e) => e.lu || e.at || 0));
  const ageJ = frais ? Math.floor((maintenant - frais) / JOUR) : null;
  if (ageJ == null) return { statut: 'a_verifier', fiab: FIAB.PAS_SU, raison: 'on ne sait pas depuis quand', ageJ: null };
  if (ageJ > gardeJ) return { statut: 'a_verifier', fiab: FIAB.PERIME, raison: `dernière nouvelle il y a ${ageJ} j`, ageJ };
  return { statut: 'a_retirer', fiab: FIAB.SUR, raison: '', ageJ };
}

// LES TROIS QUESTIONS, ENSEMBLE. `colis` : { etats, sources, transporteur, ville }. `afficher` n'est vrai que pour un colis
// encore au point ; le titre n'est jamais une rue ; la confiance du point est dite à côté.
export function verifierPoint(colis = {}, { gardeJ = 7, maintenant = Date.now(), nomTransporteur = (k) => k } = {}) {
  const c = colis || {};
  const etat = etatColisVerifie(c.etats, { gardeJ, maintenant });
  const nom = nomDuPoint(c.sources, { transporteur: c.transporteur || '', nomTransporteur, ville: c.ville || '' });
  const conf = confiancePoint(c.sources);
  return { afficher: etat.statut === 'a_retirer', statut: etat.statut, fiabColis: etat.fiab, raison: etat.raison, ageJ: etat.ageJ,
    titre: nom.titre, adresse: nom.adresse, repli: nom.repli, confiance: conf.etat, raisonPoint: conf.raison, desaccord: conf.desaccord };
}
