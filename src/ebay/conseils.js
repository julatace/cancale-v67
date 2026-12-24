// ── src/ebay/conseils.js — LES CONSEILS DU ROBOT, côté eBay (11 déc., Julien : « Et améliore, fais un robot qui conseille. ») ──
// Le MOTEUR commun et le robot appartiennent au lot robot-conseiller (src/conseils/, src/robot/Robot.jsx) ; ici, seulement les
// RÈGLES eBay, chacune PURE : (donnees) ⇒ un conseil, ou null. Aucune IA, aucune clé (§2.9) : des faits LUS chez eBay.
// Deux usages, UNE source de vérité (les juges ci-dessous) :
//  · `JUGES_EBAY` (d) ⇒ { id, site:'ebay', urgence, phrase:{ cle, v }, geste:{ cle, ecran, cible? }, preuve:{ n, ouvre } } — la ligne
//    de l'espace eBay (src/ebay/ConseilEbay.jsx), qui a les données brutes sous la main ;
//  · `REGLES_EBAY` + `donneesEbay` : le CONTRAT du moteur commun (src/conseils/moteur.js, LigneConseil.jsx les charge par
//    import.meta.glob) — l'espace eBay PUBLIE ses conseils jugés (`publierChiffre('ebay.conseils', …)`), Ma journée les relit.
// `preuve.ouvre` est l'écran qui montre CES n éléments (§2.7 : un chiffre qu'on ne peut pas vérifier est invendable) ;
// « pas su » (undefined / null / lecture en panne) ⇒ AUCUN conseil, jamais un 0 deviné.
// Ordre : ce qui presse (argent, délai), puis ce qui fait vendre, puis l'entretien.
// ⚠️ Refusés par Julien le 11 oct. (CLAUDE.md §3), JAMAIS ici : prix conseillé, « bonne affaire », saisonnalité, acheteurs fidèles,
// rappel des messages sans réponse, rappel des évaluations, « argent bloqué », « achat jamais arrivé ». Aucune phrase n'affirme ce
// qu'eBay ne documente pas ou ce que SES chiffres ne prouvent pas (« se vend moins », « mis moins en avant » : jamais dit).
// §2.10 : « Pas maintenant » écarte un conseil jusqu'à ce que son FAIT change (son empreinte), et jamais deux fois le même jour.
// Exécuté par scripts/audit-ebay-conseils.cjs (cas vrai · faux · pas su par règle, + --mutation).
import { quotaFrais } from './quotaEbay.js';   // (24 déc., ebay-quota) le quota eBay de tout VRM, frais 15 min
import { jourParis } from '../dateParis.js';

export const URGENCES = Object.freeze(['presse', 'vend', 'entretien']);
export const TITRE_MAX = 80;            // la longueur d'un titre eBay (limite d'eBay)
export const TITRE_COURT = 40;          // moins de la moitié des 80 caractères : la place laissée vide est dite, rien d'autre

const entier = (n) => Number.isInteger(n) && n >= 0;
const lu = (t, part) => (t && t.ok !== false && t[part] && !t[part].ko ? t[part] : null);
const conseil = (id, urgence, cle, v, geste, preuve) => Object.freeze({ id, site: 'ebay', urgence, phrase: Object.freeze({ cle, v: Object.freeze(v || {}) }), geste: Object.freeze(geste), preuve: Object.freeze(preuve) });

// Les annonces EN LIGNE d'un compte dont le titre laisse plus de la moitié des 80 caractères vides (PUR). `lu` : la lecture
// `ebay_listings` de l'app ({ items, illisibles }) ; undefined en cours · null pas su · { n, ids }.
export function titresCourtsDe(lecture, ref = 'principal', seuil = TITRE_COURT) {
  if (lecture === undefined) return undefined;
  if (!lecture || !Array.isArray(lecture.items)) return null;
  const r = String(ref || 'principal');
  if (Array.isArray(lecture.illisibles) && lecture.illisibles.some((c) => c && String(c.ref || 'principal') === r)) return null;
  const ids = [];
  for (const x of lecture.items) {
    if (!x || typeof x !== 'object' || x.itemId == null) continue;
    if ((x._compte ? String(x._compte) : 'principal') !== r) continue;
    const t = typeof x.title === 'string' ? x.title.trim() : null;
    if (t == null) continue;                       // un titre pas lu n'est ni court ni long
    if (t.length < seuil) ids.push(String(x.itemId));
  }
  return { n: ids.length, ids };
}

// ── Les règles. `d` : { aExpedier, limite (ms, la plus proche date limite d'envoi lue), tableau (la lecture `tableau` de la route
// eBay), enLigne ({ n }), politiques (politiquesLues : { retour:[], expedition:[], activees }), titres ({ n, ids }),
// comptes ([{ pseudo, jeton:{ etat, joursRestants } }]) } — chaque champ facultatif : absent ⇒ la règle se tait.
export const JUGES_EBAY = Object.freeze([
  // Ce qui presse : les colis payés à envoyer (le délai d'eBay court).
  function envoyer(d) {
    if (!d || !entier(d.aExpedier) || d.aExpedier === 0) return null;
    const lim = Number(d.limite);
    return conseil('envoyer', 'presse', Number.isFinite(lim) && lim > 0 ? 'econ.envoyer.avant' : 'econ.envoyer', { n: d.aExpedier, limite: Number.isFinite(lim) && lim > 0 ? lim : null },
      { cle: 'econ.g.voir', ecran: 'ventes' }, { n: d.aExpedier, ouvre: 'ventes' });
  },
  // Ce qui presse : une offre d'acheteur attend SA réponse (eBay la fait expirer). Jamais une acceptation : son toucher, §3.
  function offres(d) {
    const of = lu(d && d.tableau, 'offres');
    if (!of || !entier(of.n) || of.n === 0) return null;
    return conseil('offres', 'presse', 'econ.offres', { n: of.n, plus: of.auMoins ? '+' : '' }, { cle: 'econ.g.repondre', ecran: 'echanges', cible: 'offres' }, { n: of.n, ouvre: 'offres' });
  },
  // Ce qui presse : l'autorisation donnée à VRM chez eBay expire (ou a expiré) — plus rien ne se lit ensuite.
  function autorisation(d) {
    const L = d && Array.isArray(d.comptes) ? d.comptes : null;
    if (!L) return null;
    const touches = L.filter((c) => c && c.jeton && (c.jeton.etat === 'expire' || c.jeton.etat === 'bientot') && Number.isFinite(Number(c.jeton.joursRestants)));
    if (!touches.length) return null;
    const c = touches.slice().sort((a, b) => Number(a.jeton.joursRestants) - Number(b.jeton.joursRestants))[0];
    const j = Math.max(0, Math.floor(Number(c.jeton.joursRestants)));
    return conseil('autorisation', 'presse', j === 0 ? 'econ.autorisation.expiree' : 'econ.autorisation', { jours: j, compte: String(c.pseudo || '') },
      { cle: 'econ.g.relier', ecran: 'compte' }, { n: touches.length, ouvre: 'compte' });
  },
  // Ce qui fait vendre : aucune annonce en ligne (rien ne peut se vendre).
  function premiereAnnonce(d) {
    if (!d || !d.enLigne || !entier(d.enLigne.n) || d.enLigne.n > 0) return null;
    return conseil('premiere-annonce', 'vend', 'econ.premiere', {}, { cle: 'econ.g.publier', ecran: 'publier' }, { n: 0, ouvre: 'annonces' });
  },
  // Ce qui fait vendre : une politique de retour ou d'expédition manque chez eBay (eBay en exige une pour publier).
  function politiques(d) {
    const p = d && d.politiques;
    if (!p || !Array.isArray(p.retour) || !Array.isArray(p.expedition)) return null;
    const manque = p.activees === false ? 'activer' : !p.retour.length ? 'retour' : !p.expedition.length ? 'expedition' : '';
    if (!manque) return null;
    return conseil('politiques', 'vend', 'econ.politiques.' + manque, {}, { cle: 'econ.g.regler', ecran: 'compte' }, { n: 1, ouvre: 'compte' });
  },
  // Ce qui fait vendre : des annonces qu'eBay lui-même dit « à corriger » (Compliance : caractéristiques, photos, titres).
  function aCorriger(d) {
    const s = lu(d && d.tableau, 'sante');
    if (!s || !Array.isArray(s.aCorriger) || !s.aCorriger.length) return null;
    return conseil('a-corriger', 'vend', 'econ.corriger', { n: s.aCorriger.length }, { cle: 'econ.g.corriger', ecran: 'sante' }, { n: s.aCorriger.length, ouvre: 'sante' });
  },
  // Ce qui fait vendre : des titres qui laissent plus de la moitié des 80 caractères vides — la place est dite, pas un effet.
  function titresCourts(d) {
    const t = d && d.titres;
    if (!t || !entier(t.n) || t.n === 0) return null;
    return conseil('titres-courts', 'vend', 'econ.titres', { n: t.n, max: TITRE_MAX }, { cle: 'econ.g.completer', ecran: 'titres' }, { n: t.n, ouvre: 'titres' });
  },
  // L'entretien : le niveau vendeur d'eBay est sous le standard (eBay le dit lui-même : Seller Standards).
  function niveau(d) {
    const s = lu(d && d.tableau, 'sante');
    const n = s && s.niveau && !s.niveau.ko ? s.niveau.niveau : null;
    if (n !== 'BELOW_STANDARD') return null;
    return conseil('niveau', 'entretien', 'econ.niveau', {}, { cle: 'econ.g.voir', ecran: 'analyse' }, { n: 1, ouvre: 'analyse' });
  },
]);

// Tout ce que les règles ont besoin de LIRE est-il lu ? (« pas su » ⇒ jamais « tout est à jour »).
export function toutLu(d) {
  if (!d) return false;
  const t = d.tableau;
  return entier(d.aExpedier) && !!lu(t, 'offres') && !!lu(t, 'sante') && !!(d.enLigne && entier(d.enLigne.n))
    && !!(d.politiques && Array.isArray(d.politiques.retour)) && !!(d.titres && entier(d.titres.n));
}

// Tous les conseils, dans l'ordre (urgence, puis l'ordre des règles). Une règle qui lève ne fait rien taire d'autre.
export function conseilsEbay(d) {
  const out = [];
  for (const r of JUGES_EBAY) { let c = null; try { c = r(d); } catch (_) { c = null; } if (c) out.push(c); }
  return out.sort((a, b) => URGENCES.indexOf(a.urgence) - URGENCES.indexOf(b.urgence));
}

// L'empreinte d'un conseil : ce qui doit CHANGER pour qu'un conseil écarté revienne.
export const empreinte = (c) => (c ? c.id + ':' + String(c.preuve && c.preuve.n) : '');
// Le jour de Paris d'un instant (AAAA-MM-JJ).
// (11 déc., intégration) LA règle du jour de Paris (src/dateParis.js), pas une copie : rien n'est daté à l'UTC.
export { jourParis };

// LE conseil à montrer (UN à la fois). `ecartes` : { [id]: { e: empreinte, j: jour } } — écarté ⇒ caché tant que le fait n'a pas
// changé, et jamais remontré le jour même. Rend { sorte:'conseil', conseil } · { sorte:'bien' } (tout lu, rien à faire) · null
// (pas su : le robot se tait).
export function conseilAMontrer(d, ecartes = {}, maintenant = Date.now()) {
  const jour = jourParis(maintenant);
  const E = ecartes && typeof ecartes === 'object' ? ecartes : {};
  const liste = conseilsEbay(d);
  for (const c of liste) {
    const x = E[c.id];
    if (x && (x.e === empreinte(c) || x.j === jour)) continue;
    return { sorte: 'conseil', conseil: c };
  }
  if (!liste.length && toutLu(d)) return { sorte: 'bien' };
  return null;
}

// Écarter un conseil (PUR : rend le nouveau registre).
export function ecarter(ecartes, c, maintenant = Date.now()) {
  const E = ecartes && typeof ecartes === 'object' ? { ...ecartes } : {};
  if (c && c.id) E[c.id] = { e: empreinte(c), j: jourParis(maintenant) };
  return E;
}

// ══ LE CONTRAT DU MOTEUR COMMUN (src/conseils/moteur.js, 11 déc.) ═══════════════════════════════════════════════════════
// L'espace eBay publie, quand il a lu, `{ at, conseils }` sous `ebay.conseils` (src/accompagnement.js `publierChiffre`) ;
// l'écran « eBay relié » publie de même l'autorisation de SES comptes sous `ebay.conseils.compte` (l'espace ne lit pas les
// jetons). Le moteur (src/conseils/LigneConseil.jsx) les relit ici. Pas publié (écran pas ouvert dans cette session) ⇒
// undefined ; publié il y a plus de 30 min ⇒ undefined aussi (un fait vieux ne se redit pas comme frais). `requis:false` :
// une source d'écran ne bloque jamais « Tout est à jour ». (11 déc. soir, coordination robot) `ecrans:['ebay']` : Ma
// journée voit tout ; l'espace eBay voit SES conseils par la MÊME ligne du moteur (une seule voie, jamais deux lignes).
export const SOURCE_EBAY = 'ebay.conseils';
export const SOURCE_EBAY_COMPTE = 'ebay.conseils.compte';
export const FRAIS_MS = 30 * 60000;
const frais = (v, maintenant) => {
  if (v === undefined || v === null) return v;
  if (!v || typeof v !== 'object' || !Array.isArray(v.conseils) || !Number.isFinite(v.at)) return null;
  if (maintenant - v.at > FRAIS_MS || v.at > maintenant + 60000) return undefined;
  return v;
};
// (24 déc., ebay-quota) Le quota eBay de TOUT VRM et les pannes d'eBay (publiés par src/ebay/quotaEbay.js, lus de /api/sante) :
// pas publié ou plus vieux que 15 min ⇒ undefined ; publié « pas su » ⇒ null ; sinon { niveau, panne, pct, api }.
export const SOURCE_EBAY_QUOTA = 'ebay.quota';
export function donneesEbay(ing, maintenant = Date.now()) {
  const ch = ing && ing.chiffres ? ing.chiffres : {};
  return { [SOURCE_EBAY]: frais(ch[SOURCE_EBAY], maintenant), [SOURCE_EBAY_COMPTE]: frais(ch[SOURCE_EBAY_COMPTE], maintenant), [SOURCE_EBAY_QUOTA]: quotaFrais(ch[SOURCE_EBAY_QUOTA], maintenant) };
}
// La règle du robot : quota épuisé ou eBay en panne ⇒ UN conseil (le robot ne dit donc jamais « Tout est à jour » au-dessus).
const jourUtcDe = (ms) => jourParis(ms);   // (24 déc.) le jour de Paris (src/dateParis.js), jamais le jour UTC
export function jugerQuotaEbay(v, o) {
  if (!v || typeof v !== 'object' || !(v.niveau === 'epuise' || v.panne === true)) return null;
  const panne = v.panne === true;
  const maintenant = (o && o.maintenant) || Date.now();
  return { id: 'ebay-quota', site: 'ebay', urgence: 'presse', phrase: { cle: panne ? 'econ.j.panne' : 'econ.j.quota' },
    geste: { cle: 'rc.geste.voirEbay', tab: 'ebay' }, preuve: { n: 1, ouvre: { tab: 'ebay' } }, fait: (panne ? 'panne|' : 'epuise|') + jourUtcDe(maintenant) };
}
// Ce que l'espace publie (PUR) : les conseils jugés, sans rien d'autre.
export const aPublier = (d, maintenant = Date.now()) => ({ at: maintenant, conseils: conseilsEbay(d).map((c) => ({ id: c.id, urgence: c.urgence, phrase: c.phrase, geste: c.geste, preuve: c.preuve })) });

const jourParisDe = (ms) => jourParis(ms);
const ecartJours = (a, b) => Math.round((Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10)) - Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10))) / 86400000);
// Le geste depuis Ma journée : l'onglet eBay, puis SA partie (le clic sur la pilule de l'espace) ; un geste sans partie
// (reconnecter, régler, publier, corriger, niveau) touche le bouton de la ligne de l'espace qui porte CE conseil.
const CLIC_PARTIE = { ventes: 'ventes', echanges: 'echanges', titres: 'annonces' };
const PHRASE_JOURNEE = { envoyer: 'econ.j.envoyer', offres: 'econ.j.offres', 'titres-courts': 'econ.j.titres' };
export function versMoteur(c, maintenant = Date.now()) {
  if (!c || !c.id || !c.phrase || !c.geste || !c.preuve) return null;
  const v = { ...(c.phrase.v || {}) };
  let cle = PHRASE_JOURNEE[c.id] || c.phrase.cle;
  if (c.id === 'envoyer') {
    delete v.limite;
    const lim = Number(c.phrase.v && c.phrase.v.limite);
    if (Number.isFinite(lim) && lim > 0) {
      const jour = jourParisDe(lim), e = ecartJours(jour, jourParisDe(maintenant));
      v.quand = e < 0 ? 'passe' : e === 0 ? 'aujourdhui' : e === 1 ? 'demain' : 'date';
      v.jour = jour; cle = 'econ.j.envoyer.quand';
    }
  }
  const partie = CLIC_PARTIE[c.geste.ecran];
  const geste = { cle: c.geste.cle, tab: ECRAN_EBAY, clic: partie ? `[data-ebe-partie-choix="${partie}"]` : `[data-econ-ouvrir="${c.id}"]` };
  return { id: 'ebay-' + c.id, site: 'ebay', urgence: c.urgence, phrase: { cle, v }, geste, preuve: { n: c.preuve.n, ouvre: { tab: ECRAN_EBAY } }, fait: empreinte(c) };
}
export const ECRAN_EBAY = 'ebay';   // l'onglet eBay (EspaceEbayEcran, App.jsx `tab==='ebay'`)
// L'autorisation (publiée par « eBay relié ») : Ma journée seulement — sur l'espace, une source qu'il ne publie pas laisserait
// sa ligne « en cours » pour toujours.
// `poids` : l'ordre de l'espace eBay à urgence égale (une vente à envoyer passe avant des offres, quel que soit leur nombre :
// sans lui, le moteur départage par le nombre de la preuve — 2 offres passaient devant 1 colis dont le délai court).
const regle = (id, urgence, source = SOURCE_EBAY, ecrans = [ECRAN_EBAY], poids = 0) => Object.freeze({
  id: 'ebay-' + id, source, urgence, ecrans: Object.freeze(ecrans), requis: false, poids,
  juger: (v, o) => { const c = v && Array.isArray(v.conseils) ? v.conseils.find((x) => x && x.id === id) : null; return c ? versMoteur(c, (o && o.maintenant) || Date.now()) : null; },
});
export const REGLES_EBAY = Object.freeze([
  // (11 déc. nuit, coordinateur : « le bandeau du robot répète la case À expédier : garde UN seul des deux ») À envoyer, les offres et
  // la 1re annonce ont LEUR place sur l'accueil de l'onglet (le geste du moment, la rangée « Offres et messages », « Publier un
  // article ») : le robot ne les redit que sur Ma journée (`ecrans: []`), jamais deux fois le même nombre à l'écran (§7).
  regle('envoyer', 'presse', SOURCE_EBAY, [], 0), regle('offres', 'presse', SOURCE_EBAY, [], 1), regle('autorisation', 'presse', SOURCE_EBAY_COMPTE, []),
  regle('premiere-annonce', 'vend', SOURCE_EBAY, []), regle('politiques', 'vend'), regle('a-corriger', 'vend'), regle('titres-courts', 'vend'),
  regle('niveau', 'entretien'),
  // (24 déc., ebay-quota) Ma journée et l'onglet eBay : le quota de tout VRM épuisé, eBay en panne.
  Object.freeze({ id: 'ebay-quota', source: SOURCE_EBAY_QUOTA, urgence: 'presse', ecrans: Object.freeze(['ebay']), requis: false, facultatif: true, poids: -1, juger: jugerQuotaEbay }),
]);
// Les portes des gestes sans partie de l'espace (src/ebay/ConseilEbay.jsx) : l'id du conseil ⇒ l'écran du geste.
export const PORTES_EBAY = Object.freeze({ autorisation: 'compte', politiques: 'compte', 'premiere-annonce': 'publier', 'a-corriger': 'sante', niveau: 'analyse' });
