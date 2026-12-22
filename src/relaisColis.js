// ════════════════════════════════════════════════════════════════════════════
//  LES COLIS À ALLER CHERCHER, PAR POINT RELAIS (31 octobre)
//  Julien : « l'extension peut essayer de capter le nom des points relais où
//  les colis vont arriver, pour prévoir ; objectif : une carte avec les colis à
//  aller chercher par point relais, et des prévisions ».
//  Une règle PURE (aucune lecture, aucune écriture), testée seule
//  (scripts/audit-relais-carte.cjs) :
//   · `arrives`  — les colis DÉJÀ au point relais (e-mail du transporteur ou
//                  conversation Vinted), chacun avec SON lieu lu ;
//   · `attendus` — les achats EN ROUTE dont la destination est connue PAR
//                  IDENTITÉ : le suivi Vinted de CETTE transaction
//                  (`harvest_{uid}_suivi_{tx}` → relaisNom/Rue/Cp/Ville,
//                  relevés par l'extension 5.295), jamais un lieu deviné depuis
//                  le titre, le transporteur ou le relais « habituel » (§5) ;
//                  leur arrivée n'est qu'ESTIMÉE (celle que Vinted donne), ou
//                  pas dite.
//  Deux colis sont au MÊME point quand le nom propre normalisé (sans accents,
//  espaces ni ponctuation — « TABA'VAP » = « TABAVAP », la règle des blocs
//  « Va à » ; sans le type de lieu en tête — « Point relais TABAVAP » =
//  « TABAVAP ») ET le code postal sont les mêmes ; un lieu sans code postal ne
//  rejoint un point que si UN SEUL point porte ce nom (dans sa ville, à sa rue).
//  Ce sont des LIEUX qu'on regroupe, jamais des colis qu'on rapproche : chaque
//  colis garde son identité.
//  (1er nov.) Un colis dont AUCUNE source ne nomme le lieu n'est plus écarté :
//  il tombe sous « Point pas encore connu » (`CLE_INCONNU`), avec sa raison.
// ════════════════════════════════════════════════════════════════════════════

export const normNomRelais = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '').trim();
export const cpDe = (s) => { const m = /\b(\d{5})\b/.exec(String(s || '')); return m ? m[1] : ''; };

// ── LE NOM D'UN POINT (1er nov.) ─────────────────────────────────────────────
// Julien : « certains colis n'ont pas de point ou un point mal nommé ». Mesuré
// sur les formes rangées (historique colis-retraits) :
//   · le TYPE de lieu pris pour son nom : « Votre Relais Pickup TERRA CBD »
//     (Chronopost, « disponible dans votre Relais Pickup … »), « Consigne
//     Vinted Go » seule, « Point relais TABAVAP » ;
//   · un TRANSPORTEUR pris pour un lieu (« chez Mondial Relay ») ;
//   · la VILLE prise pour le nom : `cleanLieu` nomme le point d'après sa ville
//     quand l'e-mail ne donne que « 40 RUE DU PORT 35260 CANCALE » (« Cancale »).
// Le nom propre est rendu, ou '' : un point sans nom reste un point (son
// adresse le désigne), jamais un nom inventé.
const TYPE_EN_TETE = /^(?:(?:votre|ton|le|la|au|en|dans)\s+)?(?:relais\s+vinted(?:\s*go)?|point\s+relais|point\s+de\s+retrait|relais\s+pick-?up|consigne(?:\s+vinted\s*go|\s+pick-?up|\s+automatique)?|locker(?:\s*24\s*\/?\s*7)?(?:\s+vinted\s*go)?|casier|vinted\s*go|mondial\s+relay|relais\s+colis|chrono\s*relais|relais\s+shop2shop|chronopost(?:\s+pick-?up)?)\b\s*[:,\-–]?\s*/i;
// (1er nov., « plus fiable ») Le TYPE peut aussi venir EN QUEUE : « Kusmi Tea -
// Consigne Vinted Go », « TABAVAP (Point Relais) ». Il est retiré de la même façon.
const TYPE_EN_QUEUE = /\s*(?:[,\-–(]\s*)(?:point\s+relais|point\s+de\s+retrait|relais\s+pick-?up|consigne(?:\s+vinted\s*go|\s+pick-?up)?|locker(?:\s+vinted\s*go)?|vinted\s*go)\s*\)?\s*$/i;
const PAS_UN_POINT = /^(?:mondialrelay|chronopost|chronopostpickup|vinted|vintedgo|relaiscolis|laposte|colissimo|pickup|relaispickup|ups|dpd|gls|inpost|pointrelais|pointderetrait|consigne|consignevintedgo|consignepickup|locker|casier|lieunonindique)$/;
// (11 nov., retraits fiables) « un UPS Access Point », « votre relais Shop2Shop » : que des articles,
// des types de lieu et des noms de réseau ⇒ aucun nom (la même liste qu'api/_lib/retrait-colis.js,
// `lieuGenerique` ; ce module reste sans import).
const MOTS_TYPE = new Set(['votre', 'vos', 'ton', 'ta', 'un', 'une', 'le', 'la', 'les', 'l', 'au', 'aux', 'en', 'dans', 'du', 'de', 'des', 'd', 'point', 'points', 'relais', 'retrait', 'pickup', 'pick', 'up', 'consigne', 'locker', 'casier', 'automatique', 'colis', 'bureau', 'poste', 'station', 'mondial', 'relay', 'inpost', 'chronopost', 'shop2shop', 'vinted', 'go', 'colissimo', 'laposte', 'dpd', 'ups', 'access', 'gls', 'parcelshop', 'dhl', 'servicepoint', '24', '7']);
const queDesMotsDeType = (s) => { const w = String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').trim().split(/\s+/).filter(Boolean); return w.length > 0 && w.every((x) => MOTS_TYPE.has(x)); };
export function nomRelaisPropre(nom, ville = '') {
  let s = String(nom || '').replace(/®|™|©|[*_]+/g, ' ').replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 2; i++) {
    const m = TYPE_EN_TETE.exec(s);
    if (!m) break;
    const reste = s.slice(m[0].length).trim();
    if (!reste) { s = ''; break; }   // (11 nov.) le TYPE seul (« Point relais », « votre Relais Pickup ») n'est pas un nom
    s = reste;
  }
  { const q = TYPE_EN_QUEUE.exec(s); if (q && s.slice(0, q.index).trim()) s = s.slice(0, q.index).trim(); }
  s = s.replace(/^[\s,;:\-–]+|[\s,;:\-–]+$/g, '').trim();
  const n = normNomRelais(s);
  if (!n || n.replace(/[0-9]/g, '').length < 2 || PAS_UN_POINT.test(n) || queDesMotsDeType(s)) return '';
  if (ville && n === normNomRelais(ville)) return '';
  // « le Narval » (l'article mis en minuscule par la mise en forme du lieu) : la
  // première lettre d'un nom reste une majuscule.
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// L'adresse qu'on peut chercher sur une carte : une RUE (qui commence par son
// numéro) ET un code postal ou une ville. Sinon `null` — un nom de commerce
// seul, ou une ville seule, poserait l'épingle au centre de la ville : faux.
// (1er nov., « plus fiable ») Une rue lue SANS code postal ni ville à part
// (« 29 RUE HOCHE VANNES » : la ville collée à la rue) est cherchée telle quelle,
// et le résultat n'est gardé que si SA ville termine le texte et SON adresse en
// est tout le début, mot pour mot (`jugerBan`, mode `texte`) — sinon rien, dit.
const RUE = /^\d{1,4}\s*(?:bis|ter)?[\s,]+\S{2,}/i;
// (2 nov., 23 h) Une VOIE sans numéro (« Rue de la Bretonnière », le locker d'un
// supermarché) est une adresse cherchable AVEC son code postal seulement : la Base
// Adresse rend alors la rue (type `street`) et `jugerBan` exige le même code postal.
// Sans code postal, une rue sans numéro reste trop vague : rien.
const VOIE_SANS_NUMERO = /^(?:rue|avenue|av\.?|boulevard|bd|place|quai|chemin|all[ée]e|route|impasse|cours|square|faubourg|passage|esplanade|promenade|rond-point|r[ée]sidence|zac|za|zi|zone|parc|lotissement|lieu[- ]dit|centre\s+commercial)\s+\S{2,}/i;
export const rueCherchable = (rue, cp) => { const r = String(rue || '').trim(); return RUE.test(r) || (/^\d{5}$/.test(String(cp || '')) && VOIE_SANS_NUMERO.test(r)); };
// Un nom suivi de « <numéro> <type de voie> … » : l'adresse collée au nom.
const ADRESSE_DANS_NOM = /^(.*?[A-Za-zÀ-ÿ].*?)[\s,]+(\d{1,4}\s*(?:bis|ter)?[\s,]+(?:rue|avenue|av\.?|boulevard|bd|place|pl\.?|quai|chemin|all[ée]e|route|impasse|cours|square|faubourg|passage|esplanade|promenade|rond-point|r[ée]sidence|zac|za|zi)\b.*)$/i;
export function adresseGeocodable(p) {
  if (!p) return null;
  const rue = String(p.rue || '').trim(), cp = String(p.cp || '').trim(), ville = String(p.ville || '').trim();
  if (!rueCherchable(rue, cp)) return null;
  if (!/^\d{5}$/.test(cp) && ville.length < 2) return rue.split(/\s+/).length >= 4 && !rue.includes(',') ? rue.replace(/\s+/g, ' ') : null;
  return `${rue}, ${[cp, ville].filter(Boolean).join(' ')}`.replace(/\s+/g, ' ').trim();
}

// « 12 Rue du Port, 35260 Cancale » → { rue, cp, ville } ; sinon ce qu'on en lit.
// (1er nov.) « 35260 CANCALE » seul (le transporteur ne donne que la ville) n'est
// PAS une rue : avant, il passait pour la rue et l'adresse s'écrivait « 35260
// CANCALE, 35260 ».
export function decouperAdresse(adresse) {
  const s = String(adresse || '').replace(/\s+/g, ' ').replace(/[,\s]*\bfrance\s*$/i, '').trim();
  const seul = /^(\d{5})\s+([A-Za-zÀ-ÿ'’ -]{2,40})$/.exec(s);
  if (seul) return { rue: '', cp: seul[1], ville: seul[2].trim() };
  const m = /^(.*?)[,\s]+(\d{5})\s+([A-Za-zÀ-ÿ'’ -]{2,40}?)$/i.exec(s);
  if (m) return { rue: m[1].replace(/[,\s]+$/, ''), cp: m[2], ville: m[3].trim() };
  const sansVille = /^(.*?)[,\s]+(\d{5})$/.exec(s);
  if (sansVille) return { rue: sansVille[1].replace(/[,\s]+$/, ''), cp: sansVille[2], ville: '' };
  // (1er nov.) « 29 Rue Hoche, Vannes » : la rue, une virgule, la ville SANS code
  // postal. Avant, le tout passait pour la rue et le point n'avait pas de ville :
  // jamais cherché sur la carte (« il manque le code postal et la ville »). La
  // ville est le DERNIER morceau, des lettres seulement, après une rue numérotée.
  const rueVille = /^(\d{1,4}\s*(?:bis|ter)?[\s,]+[^,]{3,60}?)\s*,\s*([A-Za-zÀ-ÿ'’ -]{2,40})$/i.exec(s);
  if (rueVille) return { rue: rueVille[1].trim(), cp: '', ville: rueVille[2].trim() };
  return { rue: /^\d{5}\b/.test(s) ? '' : s, cp: cpDe(s), ville: '' };
}
// Un texte TOUT EN MAJUSCULES (« 29 RUE HOCHE ») s'écrit lisiblement ; le reste tel quel.
const lisible = (s) => {
  const t = String(s || '').trim();
  if (!t || t !== t.toUpperCase() || !/[A-Z]/.test(t)) return t;
  return t.toLowerCase().replace(/(^|[\s'’-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase())
    .replace(/(\s)(De|Du|La|Le|Les|Des|Et)(?=\s)/g, (m, a, w) => a + w.toLowerCase());
};

// Une « adresse » qui n'en est pas une (le pied d'un e-mail, un slogan) : jamais écrite comme adresse.
const PAS_UNE_ADRESSE = /super\s*pratique|retrouve|juste\s*ici|horaires|ouvert|cliquez|suivez|code|colis|jusqu|avec\s+\d|points?\s+de\s+proximit/i;
const jourValide = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && Number.isFinite(Date.parse(s + 'T12:00:00Z'));

// Le point « pas encore connu » : les colis dont AUCUNE source ne nomme le lieu.
// Ils restent listés (§5 : un colis caché est un colis perdu), avec la raison.
export const CLE_INCONNU = '__inconnu';

// arrives  : [{ id, nom, adresse | rue/cp/ville, transporteur, aCode, titre, … }]
//            (tout autre champ est GARDÉ sur le colis : photo, code, N°, jours…)
// attendus : [{ id, nom, rue, cp, ville, transporteur, estimee, titre }]
export function regrouperRelais({ arrives = [], attendus = [] } = {}) {
  const points = new Map();
  const vu = new Set();   // un colis (son identité) ne compte qu'une fois
  const poser = (x, sorte) => {
    if (!x) return;
    const idc = String(x.id || '');
    if (idc) { if (vu.has(idc)) return; vu.add(idc); }
    let morceaux = x.adresse != null && x.rue == null ? decouperAdresse(x.adresse) : { rue: x.rue || '', cp: x.cp || '', ville: x.ville || '' };
    let nomLu = x.nom;
    // (27 nov., capture de Julien : « 10 Rue du Bois Aurant · Vinted Go · Saint-Malo ») Le lieu du SUIVI Vinted Go, « <n° et rue>,
    // <ville> », arrive coupé en nom = la rue, adresse = la ville seule : la rue est la RUE du point et la ville sa VILLE (une
    // adresse, donc un endroit), plus un « nom » isolé sans adresse.
    if (!String(morceaux.rue || '').match(RUE) && RUE.test(String(nomLu || '').trim()) && !morceaux.cp && !morceaux.ville && /^[A-Za-zÀ-ÿ'’ -]{2,40}$/.test(String(morceaux.rue || '').trim()))
      morceaux = { rue: String(nomLu).trim(), cp: '', ville: String(morceaux.rue).trim() };
    // (1er nov.) L'adresse COLLÉE au nom (« TABAVAP 29 RUE HOCHE VANNES » : sans
    // code postal, `cleanLieu` garde tout comme nom) : le nom est ce qui précède le
    // numéro de la rue, l'adresse ce qui suit. Sans quoi ce point était un « nom »
    // à part, sans adresse — jamais sur la carte, et pas avec les autres Tabavap.
    if (!RUE.test(String(morceaux.rue || '').trim())) {
      const colle = ADRESSE_DANS_NOM.exec(String(nomLu || '').replace(/[*_]+/g, ' ').replace(/\s+/g, ' ').trim());
      if (colle) {
        const d = decouperAdresse(colle[2]);
        nomLu = colle[1];
        morceaux = { rue: d.rue, cp: morceaux.cp && /^\d{5}$/.test(String(morceaux.cp)) ? morceaux.cp : d.cp, ville: morceaux.ville || d.ville };
      }
    }
    const cp = /^\d{5}$/.test(String(morceaux.cp || '')) ? String(morceaux.cp) : '';
    const rueLue = String(morceaux.rue || '').trim();
    const rueOk = rueCherchable(rueLue, cp) ? rueLue : '';
    // (12 nov., Julien : « Intermarche — 35350 St Meloir des Ondes », rue absente) Une ligne d'adresse LUE qui n'est
    // pas une rue cherchable (un lieu-dit : « LE PORTAIL ») reste l'adresse ÉCRITE du point — affichée, jamais
    // cherchée sur la carte (`adresseGeocodable` exige toujours une rue) ni utilisée comme identité.
    const rueEcrite = rueOk || (rueLue && rueLue.length <= 60 && /[A-Za-zÀ-ÿ]{3}/.test(rueLue) && !/\d{5}|https?:|@/.test(rueLue) && !PAS_UNE_ADRESSE.test(rueLue) && cp ? rueLue : '');
    // (6 nov.) Un CASIER le dit devant son nom (« Casier 24/7 Super U ») : le type lu en tête du lieu
    // (`lieuType`, posé par l'écran Colis). Un casier et un comptoir du même nom sont deux points.
    const nom0 = nomRelaisPropre(nomLu, morceaux.ville);
    const nom = nom0 && /^Casier(?: 24\/7)?$/.test(String(x.lieuType || '')) ? `${x.lieuType} ${nom0}` : nom0;
    // L'identité d'un LIEU : son nom propre + son code postal ; sans nom, sa rue
    // + son code postal (une adresse est un endroit) ; sans rien, « pas connu ».
    // (11 nov., retraits fiables — Julien : « là tu me regroupes tout à Super U ») LA RUE FAIT PARTIE DE
    // L'IDENTITÉ quand elle est lue : deux « Super U » au même code postal, à deux rues, sont deux points
    // (avant : un seul, nom + code postal). Un lieu SANS code postal, SANS rue et SANS ville (le nom
    // seul, « Locker 24/7 Super U ») ne désigne pas UN endroit : il reste SEUL sur sa carte (« adresse
    // pas lue »), jamais rangé avec un autre colis du même nom — c'est ce qui mettait sous un même
    // « Super U » des colis de plusieurs villes. Un nom qui n'est que le type de lieu (« votre Relais
    // Pickup ») n'est pas un nom.
    const rueCle = rueOk ? normRue(rueOk) : '';
    const villeLue = String(morceaux.ville || '').trim();
    const nomSeul = !!nom && !cp && !rueCle && !villeLue;
    // (19 nov., retraits parfaits) UNE CONSIGNE N'EST JAMAIS LE COMPTOIR DU MÊME MAGASIN : la sorte du colis
    // (`sorte`, posée par l'écran depuis src/retraitSorte.js — le nom du lieu, le drapeau de SON e-mail, le libellé
    // du transporteur de SON n°) entre dans l'identité du point. Mesuré chez Julien : « Locker 24/7 Intermarché » et
    // « Intermarché Le Portail » au même code postal ; un colis de consigne Vinted Go à l'Intermarché, au nom sans
    // « locker ». Deux endroits, deux gestes (taper le code / le donner au comptoir).
    const sorteCle = x.sorte === 'consigne' ? 'consigne~' : '';
    const cle = nom
      ? (nomSeul ? `seul:${sorteCle}${normNomRelais(nom)}:${idc || points.size}` : sorteCle + normNomRelais(nom) + '|' + cp + '|' + rueCle + (cp ? '' : '|' + normNomRelais(villeLue)))
      : (rueOk && cp ? 'adr:' + sorteCle + normNomRelais(rueOk) + '|' + cp
        // (27 nov.) Une rue AVEC son numéro et une ville lues, sans code postal (le suivi Vinted Go : « 10 Rue …, Saint-Malo ») :
        // une adresse, donc un endroit — jamais « pas encore connu », où elle se mêlait aux colis sans lieu.
        : rueOk && RUE.test(rueOk) && villeLue ? 'adr:' + sorteCle + normNomRelais(rueOk) + '|~' + normNomRelais(villeLue) : CLE_INCONNU);
    const inconnu = cle === CLE_INCONNU;
    const p = points.get(cle) || { cle, nom: inconnu ? '' : nom, nomConnu: !!nom, inconnu, adressePasLue: nomSeul, rue: '', cp, ville: '', transporteurs: [], arrives: [], attendus: [] };
    // (19 déc.) Le même nom écrit par deux sources (« MARCHE » chez le transporteur, « Marché » dans l'e-mail) : l'écriture la
    // plus complète (accents, minuscules) est montrée. Le même point (même clé) : rien d'autre ne change.
    { const ecr = (t) => { const x = String(t || ''); return (/[À-ÿ]/.test(x) ? 2 : 0) + (x !== x.toUpperCase() ? 1 : 0); };
      if (!inconnu && nom && p.nom && p.nom !== nom && ecr(nom) > ecr(p.nom)) p.nom = nom; }
    if (!inconnu) {
      p.rue = p.rue || rueEcrite || '';
      p.ville = p.ville || morceaux.ville || '';
      // Toutes les écritures LUES de la rue et de la ville de CE point : la plus complète l'emportera.
      (p.ecrituresRue = p.ecrituresRue || []).push(rueEcrite); (p.ecrituresVille = p.ecrituresVille || []).push(morceaux.ville || '');
    }
    if (x.transporteur && !p.transporteurs.includes(x.transporteur)) p.transporteurs.push(x.transporteur);
    (p.lieuxLus = p.lieuxLus || []).push(String(x.adresse || ''));
    const reste = { ...x };
    for (const k of ['nom', 'adresse', 'rue', 'cp', 'ville']) delete reste[k];
    const colis = { ...reste, id: idc, titre: x.titre || '', aCode: x.aCode === true };
    if (sorte === 'attendu') colis.estimee = jourValide(x.estimee) ? x.estimee : null;
    p[sorte === 'attendu' ? 'attendus' : 'arrives'].push(colis);
    points.set(cle, p);
  };
  for (const x of arrives) poser(x, 'arrive');
  for (const x of attendus) poser(x, 'attendu');
  // (11 nov., retraits fiables) LES ÉCRITURES D'UN MÊME ENDROIT SE REJOIGNENT PAR SON ADRESSE, JAMAIS PAR
  // SON NOM SEUL : (a) même nom + même code postal, l'un sans rue lue ⇒ il rejoint le point de ce nom et de
  // ce code postal s'il est le SEUL (sinon il reste à part : on ne choisit pas) ; (b) sans code postal ⇒
  // il ne rejoint qu'un point de même nom, à la MÊME rue ET dans la MÊME ville (une adresse). Avant : « le
  // seul point de ce nom », même sans rue ni ville — un « Super U » sans adresse partait chez le seul
  // Super U connu, dans une autre ville.
  const nomDe = (cle) => cle.split('|')[0];
  for (const [cle, p] of [...points.entries()]) {
    if (p.inconnu || p.adressePasLue || cle.startsWith('adr:')) continue;
    const autres = [...points.values()].filter((q) => q !== p && !q.inconnu && !q.adressePasLue && !q.cle.startsWith('adr:') && nomDe(q.cle) === nomDe(cle));
    let memes = [];
    const memeVille = (q) => !p.ville || !q.ville || normNomRelais(q.ville) === normNomRelais(p.ville);
    if (p.cp && !p.rue) memes = autres.filter((q) => q.cp === p.cp && q.rue);
    // Sans code postal : la MÊME rue avec son numéro (une adresse), dans une ville qui ne contredit pas.
    else if (!p.cp && p.rue && RUE.test(p.rue)) memes = autres.filter((q) => q.rue && normRue(q.rue) === normRue(p.rue) && memeVille(q));
    // « Speed Queen - Vannes » (consigne sans code postal) : le nom ET la ville écrits, la rue si les deux l'ont.
    if (!memes.length && !p.cp) {
      const tiret = /^(.*?)\s+[-–]\s+(.{2,40})$/.exec(p.nom);
      if (tiret) memes = [...points.values()].filter((q) => q !== p && q.cp && !q.adressePasLue && nomDe(q.cle) === (cle.startsWith('consigne~') ? 'consigne~' : '') + normNomRelais(tiret[1]) && normNomRelais(q.ville) === normNomRelais(tiret[2]) && (!p.rue || !q.rue || normRue(q.rue) === normRue(p.rue)));
    }
    if (memes.length !== 1) continue;
    const q = memes[0];
    q.arrives.push(...p.arrives); q.attendus.push(...p.attendus);
    for (const t of p.transporteurs) if (!q.transporteurs.includes(t)) q.transporteurs.push(t);
    q.rue = q.rue || p.rue; q.ville = q.ville || p.ville;
    points.delete(cle);
  }
  // (27 nov., capture de Julien : « Joubert Peintures · Transporteur, 10 Rue du Bois Aurant, 35400 Saint-Malo » ET « 10 Rue du
  // Bois Aurant · Vinted Go · Saint-Malo », deux cartes) UN POINT = UNE CARTE, PAR SON ADRESSE. Le suivi Vinted Go d'un colis
  // ne donne que « <n° et rue>, <ville> » (pas le nom du commerce) : son point se nommait de sa rue. Deux points se rejoignent
  // quand leur ADRESSE est la même — la rue avec son numéro (`normRue`), et le même code postal si les deux l'ont lu, sinon la
  // même ville lue des deux côtés — et qu'au plus l'un des deux a un vrai nom (l'autre n'a pour nom que sa rue, ou aucun) ;
  // deux noms différents à la même adresse (deux commerces d'une galerie) restent deux points, une consigne et un comptoir
  // aussi. JAMAIS par la ressemblance des noms.
  {
    const consigneDe = (p) => /(^|:)consigne~/.test(p.cle);
    const rueDe = (p) => { const r = String(p.rue || '').trim(), n = String(p.nom || '').trim(); return RUE.test(r) ? normRue(r) : RUE.test(n) ? normRue(n) : ''; };
    const nomEstRue = (p) => !p.nom || (RUE.test(String(p.nom).trim()) && normRue(p.nom) === rueDe(p));
    const memeAdresse = (p, q) => {
      const r = rueDe(p); if (!r || r !== rueDe(q) || consigneDe(p) !== consigneDe(q)) return false;
      if (p.cp && q.cp) return p.cp === q.cp;
      const vp = normNomRelais(p.ville || ''), vq = normNomRelais(q.ville || '');
      return !!vp && vp === vq;
    };
    for (const [cle, p] of [...points.entries()]) {
      if (p.inconnu || p.adressePasLue || !points.has(cle)) continue;
      const memes = [...points.values()].filter((q) => q !== p && !q.inconnu && !q.adressePasLue && memeAdresse(p, q) && (nomEstRue(p) || nomEstRue(q) || normNomRelais(p.nom) === normNomRelais(q.nom)));
      if (memes.length !== 1) continue;                       // plusieurs candidats : on ne choisit pas
      const q = memes[0];
      if (nomEstRue(q) && !nomEstRue(p)) continue;            // la carte qui reste est celle qui porte le vrai nom (traitée à son tour)
      q.arrives.push(...p.arrives); q.attendus.push(...p.attendus);
      for (const t of p.transporteurs) if (!q.transporteurs.includes(t)) q.transporteurs.push(t);
      q.rue = q.rue || p.rue || (RUE.test(String(p.nom || '').trim()) ? p.nom : ''); q.ville = q.ville || p.ville; q.cp = q.cp || p.cp;
      if (!q.nom && p.nom && !nomEstRue(p)) { q.nom = p.nom; q.nomConnu = true; }
      (q.ecrituresRue = q.ecrituresRue || []).push(...(p.ecrituresRue || [])); (q.ecrituresVille = q.ecrituresVille || []).push(...(p.ecrituresVille || []));
      points.delete(cle);
    }
  }
  // (12 nov., Julien : « Rue de la Bretonniere » et « Rue de la Bretonnière » pour deux points du même magasin)
  // UNE ÉCRITURE PAR RUE : les écritures lues de la MÊME rue (même code postal, même rue une fois les accents, la
  // casse et les abréviations retirés : `normRue`) prennent la plus complète — accents, minuscules, numéro.
  // Un comptoir et un casier du même magasin restent DEUX points ; seule leur adresse s'écrit pareil.
  const complete = (t) => { const x = String(t || ''); return (/[À-ÿ]/.test(x) ? 4 : 0) + (x !== x.toUpperCase() ? 2 : 0) + (/^\d/.test(x) ? 1 : 0) + x.length / 1000; };
  const meilleure = (l) => (l || []).filter(Boolean).sort((a, b) => complete(b) - complete(a))[0] || '';
  const parRue = new Map();
  for (const p of points.values()) {
    if (p.inconnu || !p.cp) continue;
    for (const r of (p.ecrituresRue || []).concat(p.rue || [])) if (r) { const k = p.cp + '|' + normRue(r); parRue.set(k, meilleure([parRue.get(k), r])); }
  }
  const parVille = new Map();
  for (const p of points.values()) for (const v of (p.ecrituresVille || []).concat(p.ville || [])) if (v && p.cp) { const k = p.cp + '|' + normRue(v); parVille.set(k, meilleure([parVille.get(k), v])); }
  for (const p of points.values()) {
    if (p.inconnu || !p.cp) continue;
    if (p.rue) p.rue = parRue.get(p.cp + '|' + normRue(p.rue)) || p.rue;
    if (p.ville) p.ville = parVille.get(p.cp + '|' + normRue(p.ville)) || p.ville;
    delete p.ecrituresRue; delete p.ecrituresVille;
  }
  // (19 déc.) LE MÊME IDENTIFIANT DE POINT CHEZ LE MÊME TRANSPORTEUR = LE MÊME POINT. Deux colis dont le suivi de LEUR n° donne
  // le même identifiant (`pointId`, posé par l'écran : Vinted Go le donne) sont au même endroit, même quand leurs e-mails
  // l'écrivent autrement (« <Enseigne>, <lieu-dit> » et « <lieu-dit>, <Ville>, <CP> ») : une carte. Pour tous les vendeurs,
  // aucun nom ni transporteur écrit ici. Un point qui porte DEUX identifiants du même transporteur ne se réunit à rien (on ne
  // choisit pas) ; une consigne et un comptoir (sorte) ne se réunissent jamais. La carte qui reste : celle qui a un vrai nom
  // (pas sa rue), puis l'adresse la plus complète ; l'autre la complète (rue, code postal, ville).
  {
    const consigneDe = (p) => /(^|:)consigne~/.test(p.cle);
    const idsDe = (p) => { const m = new Map(); for (const c of [...p.arrives, ...p.attendus]) { const t = String(c.transporteur || '').trim(), i = String(c.pointId || '').trim(); if (!t || !i || t === 'autre') continue; if (!m.has(t)) m.set(t, new Set()); m.get(t).add(i); } return m; };
    const ambigu = (m) => [...m.values()].some((s) => s.size > 1);
    const nomRue = (p) => !p.nom || RUE.test(String(p.nom).trim()) || VOIE_SANS_NUMERO.test(String(p.nom).trim());
    const poids = (p) => (nomRue(p) ? 0 : 8) + (p.cp ? 4 : 0) + (p.rue ? 2 : 0) + (p.ville ? 1 : 0);
    let change = true;
    while (change) {
      change = false;
      const L = [...points.values()].filter((p) => !p.inconnu);
      for (let i = 0; i < L.length && !change; i++) for (let j = i + 1; j < L.length && !change; j++) {
        const a = L[i], b = L[j];
        if (consigneDe(a) !== consigneDe(b)) continue;
        const ia = idsDe(a), ib = idsDe(b);
        if (!ia.size || !ib.size || ambigu(ia) || ambigu(ib)) continue;
        let commun = false, contraire = false;
        for (const [t, s] of ia) if (ib.has(t)) { const x = [...s][0], y = [...ib.get(t)][0]; if (x === y) commun = true; else contraire = true; }
        if (!commun || contraire) continue;
        // Le nom d'un point qui n'est que le lieu (rue, ville, lieu-dit) de l'AUTRE n'est pas une enseigne : l'autre garde son nom.
        const lieuDeLAutre = (x, y) => { const n = normRue(x.nom || ''); if (!n) return false; return [y.rue, y.ville, ...(y.lieuxLus || []).flatMap((v) => v.split(','))].some((v) => v && normRue(String(v).replace(/\b\d{5}\b/g, '')) === n); };
        const pa = poids(a) - (lieuDeLAutre(a, b) ? 8 : 0), pb = poids(b) - (lieuDeLAutre(b, a) ? 8 : 0);
        const [q, p] = pb > pa ? [b, a] : [a, b];
        q.arrives.push(...p.arrives); q.attendus.push(...p.attendus);
        for (const t of p.transporteurs) if (!q.transporteurs.includes(t)) q.transporteurs.push(t);
        q.rue = q.rue || p.rue; q.cp = q.cp || p.cp; q.ville = q.ville || p.ville;
        if ((nomRue(q) || lieuDeLAutre(q, p)) && !nomRue(p) && !lieuDeLAutre(p, q)) { q.nom = p.nom; q.nomConnu = true; }
        q.adressePasLue = q.adressePasLue && p.adressePasLue; (q.lieuxLus = q.lieuxLus || []).push(...(p.lieuxLus || []));
        (q.ecrituresRue = q.ecrituresRue || []).push(...(p.ecrituresRue || [])); (q.ecrituresVille = q.ecrituresVille || []).push(...(p.ecrituresVille || []));
        points.delete(p.cle); change = true;
      }
    }
  }
  // La clé rendue garde la forme d'avant (« nom|code postal ») quand UN seul point porte ce nom à ce code
  // postal ; deux points du même nom au même code postal (deux rues) gardent leur rue dans la clé.
  { const parBase = new Map();
    for (const p of points.values()) { if (p.inconnu || p.adressePasLue || p.cle.startsWith('adr:')) continue; const b = p.cle.split('|').slice(0, 2).join('|'); parBase.set(b, (parBase.get(b) || 0) + 1); }
    for (const p of points.values()) { if (p.inconnu || p.adressePasLue || p.cle.startsWith('adr:')) continue; const b = p.cle.split('|').slice(0, 2).join('|'); if (parBase.get(b) === 1) p.cle = b; } }
  const liste = [...points.values()].map((p) => {
    delete p.ecrituresRue; delete p.ecrituresVille; delete p.lieuxLus;
    const est = p.attendus.map((c) => c.estimee).filter(Boolean).sort();
    p.attendus.sort((a, b) => (a.estimee ? 0 : 1) - (b.estimee ? 0 : 1) || String(a.estimee || '').localeCompare(String(b.estimee || '')));
    // La date limite la plus proche, parmi les colis COMPTÉS (un « à vérifier »
    // n'a plus de date à tenir).
    const lims = p.arrives.filter((c) => !c.aVerifier && Number.isFinite(c.jours)).map((c) => c.jours);
    const prochaineLimite = lims.length ? Math.min(...lims) : null;
    // (2 nov., revue du 23 oct. rétablie) Pour TRIER seulement : sans date limite lue,
    // ce qui reste de la garde de SON transporteur (`urgenceTri`, posé par l'écran sur
    // chaque colis : Mondial Relay 5 j, Vinted Go 6 j…). Jamais affiché, jamais « en retard ».
    const tris = p.arrives.filter((c) => !c.aVerifier && Number.isFinite(c.tri)).map((c) => c.tri);
    const triPoint = lims.length ? Math.min(...lims, ...tris) : (tris.length ? Math.min(...tris) : null);
    p.arrives.sort((a, b) => (a.aVerifier ? 1 : 0) - (b.aVerifier ? 1 : 0) || (Number.isFinite(a.jours) ? a.jours : 99) - (Number.isFinite(b.jours) ? b.jours : 99));
    const rue = lisible(p.rue), ville = lisible(p.ville);
    return { ...p, rue, ville, adresse: [rue, [p.cp, ville].filter(Boolean).join(' ')].filter(Boolean).join(', '), adresseCourte: [rue, ville].filter(Boolean).join(', ') || p.cp,
      geocode: p.inconnu ? null : adresseGeocodable({ rue, cp: p.cp, ville }),
      nArrives: p.arrives.length, nAttendus: p.attendus.length, nComptes: p.arrives.filter((c) => !c.horsCompte).length,
      consigne: p.arrives.length > 0 && p.arrives.every((c) => c && c.sorte === 'consigne'),
      prochaineEstimee: est[0] || null, prochaineLimite, triPoint, urgent: prochaineLimite != null && prochaineLimite <= 1 };
  });
  // Le point où des colis ATTENDENT d'abord (ils repartent si on ne vient pas) :
  // la date limite la plus proche en tête, puis le plus chargé ; puis les points
  // où des colis vont arriver, le plus tôt d'abord ; « pas encore connu » à la fin.
  const lim = (x) => (x.triPoint != null ? x.triPoint : x.prochaineLimite == null ? 99 : x.prochaineLimite);
  return liste.sort((a, b) => (a.inconnu ? 1 : 0) - (b.inconnu ? 1 : 0) || (b.nArrives > 0) - (a.nArrives > 0) || lim(a) - lim(b) || b.nArrives - a.nArrives
    || String(a.prochaineEstimee || '9999').localeCompare(String(b.prochaineEstimee || '9999')) || b.nAttendus - a.nAttendus || a.nom.localeCompare(b.nom, 'fr'));
}

// ── LE LIEU COMPLÉTÉ PAR LE TRANSPORTEUR, PAR LE N° DE SUIVI (1er nov.) ─────
// Julien : « Kusmi Tea · 13 Rue Saint-Vincent — Pas sur la carte : le message
// donne la rue du point mais ni son code postal ni sa ville » ; « je sais que tu
// peux avoir les infos en regardant sur Vinted Go ». L'e-mail de la consigne
// Vinted Go ne porte ni code postal ni ville ; le SUIVI Vinted Go de CE colis
// (`transp_vinted_{n°}`, lu par le serveur, ou relayé par l'extension) porte
// l'adresse du point où il attend : rue + ville (mesuré : « 24 Rue Hoche,
// Vannes, FR », jamais de code postal). Le rattachement est le n° de suivi (une
// identité, §5) — jamais le nom du point.
// `lu` : { lieuNom, lieuAdresse } (tel que l'e-mail ou la conversation l'écrit) ;
// `tr` : la ligne `transp_` du MÊME n° (ou rien).
// Rend `lu` inchangé, ou complété (`lieuComplete: 'transporteur'`), ou marqué
// `lieuConflit` quand les deux sources donnent deux adresses (rien n'est choisi).
// Seul un transporteur qui donne la RUE (Vinted Go) agit ici : Chronopost et
// Mondial Relay (nom + ville, sans rue) ne changent rien à ce qui marchait.
const ABREV_RUE = [[/\bst\b/g, 'saint'], [/\bste\b/g, 'sainte'], [/\bav\b/g, 'avenue'], [/\bbd\b/g, 'boulevard'], [/\bpl\b/g, 'place'], [/\bche?m\b/g, 'chemin'], [/\bimp\b/g, 'impasse'], [/\bfbg\b/g, 'faubourg']];
export const normRue = (s) => {
  let t = String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  for (const [re, w] of ABREV_RUE) t = t.replace(re, w);
  return t.replace(/\s+/g, '');
};
// (2 nov., mesuré en base) Des lignes `transp_vinted_…` rangées avant le
// correctif du serveur portent le PAYS à la place de la ville et la ville collée à
// la rue (rue « 13 Rue Saint-Vincent, Vannes », ville « France ») : la rue ne
// ressemblait plus à celle de l'e-mail ⇒ « deux adresses » ⇒ pas sur la carte.
// On les relit dans LEUR forme (« <rue>, <Ville> » + pays), sans rien deviner :
// un pays seul en ville et une rue qui finit par « , <Ville> ». Sinon rien.
export const PAYS_VILLE = /^(?:[A-Z]{2}|France|Belgique|Belgi[eë]|Belgium|Nederland|Pays-Bas|Netherlands|Deutschland|Allemagne|Germany|Italia|Italie|Italy|Espa[ñn]a|Espagne|Spain|Portugal|Österreich|Autriche|Austria|Polska|Pologne|Poland)$/i;
export function lieuTransporteurRepare(tr) {
  if (!tr || typeof tr !== 'object') return tr;
  const ville = String(tr.lieuVille || '').trim();
  const rue = String(tr.lieuRue || '').trim();
  if (!PAYS_VILLE.test(ville)) return tr;
  const m = /^(.+?),\s*(?:(\d{5})\s+)?([A-Za-zÀ-ÿ'’ -]{2,60})$/.exec(rue);
  if (!m || !RUE.test(m[1].trim()) || PAYS_VILLE.test(m[3].trim())) return { ...tr, lieuVille: '' };   // un pays n'est jamais une ville
  return { ...tr, lieuRue: m[1].trim(), lieuCp: /^\d{5}$/.test(String(tr.lieuCp || '')) ? String(tr.lieuCp) : (m[2] || ''), lieuVille: m[3].trim() };
}
// (11 nov., retraits fiables) `emailMs` : la date de l'e-mail qui a donné `lu`. Quand le transporteur dit le
// colis DISPONIBLE à une AUTRE adresse, par un événement daté APRÈS cet e-mail, le plus récent PROUVÉ gagne :
// son adresse, et `lieuDeplace` ({ carrier, at }) pour que l'écran le dise (« déplacé · selon … à 14:05 »).
// Sans date des deux côtés : le conflit est dit, rien n'est choisi (comme avant).
// (19 déc., Julien : deux colis du même casier, un pull et un colis, en deux cartes : « c'était censé être au même
// endroit ») UN E-MAIL QUI NE NOMME LE POINT QUE PAR SA RUE, NOMMÉ PAR LE TRANSPORTEUR DE CE N°. Mesuré (lecture
// seule) : l'e-mail Vinted « … a été livré » écrit « RUE DE …, <VILLE>, <CP> » (la rue sans numéro, aucun nom) ; le suivi
// Chronopost du MÊME n° dit « CONSIGNE PICKUP <ENSEIGNE> », même code postal, même ville. Le point de ce colis se nommait de
// sa rue (une carte) et l'autre colis du même casier de son enseigne (une 2e carte). Le nom vient du transporteur de CE n°
// (une source du MÊME colis, règle du 11 nov.), seulement quand : l'e-mail n'a pour nom que sa rue, les deux disent le MÊME
// code postal, la ville ne se contredit pas, et le transporteur ne donne pas une autre rue. Jamais le nom d'un autre colis.
// Rend le lieu nommé, ou null (rien ne change).
const villeDeAdresse = (s) => String(s || '').replace(/\b\d{5}\b/g, ' ').replace(/[,;]+/g, ' ').replace(/\s+/g, ' ').trim();
export function nommeParLeTransporteur(base, tr) {
  if (!base || !tr || typeof tr !== 'object') return null;
  const nom = String(base.lieuNom || '').trim();
  if (!nom || !(VOIE_SANS_NUMERO.test(nom) || RUE.test(nom))) return null;              // l'e-mail a un vrai nom : rien
  const trNom = String(tr.lieuNom || '').trim();
  if (!trNom || !nomRelaisPropre(trNom) || VOIE_SANS_NUMERO.test(nomRelaisPropre(trNom)) || RUE.test(trNom)) return null;
  const adr = String(base.lieuAdresse || '');
  const cps = [...new Set(adr.match(/\b\d{5}\b/g) || [])];
  const trCp = /^\d{5}$/.test(String(tr.lieuCp || '')) ? String(tr.lieuCp) : '';
  if (cps.length !== 1 || !trCp || cps[0] !== trCp) return null;                          // le même code postal, lu des deux côtés
  const ville = villeDeAdresse(adr), trVille = String(tr.lieuVille || '').trim();
  if (/\d/.test(ville)) return null;
  if (ville && trVille && normNomRelais(ville) !== normNomRelais(trVille)) return null;
  const trRue = String(tr.lieuRue || '').trim();
  if (trRue && normRue(trRue) !== normRue(nom)) return null;                               // une autre rue : on ne choisit pas
  const v = ville || trVille;
  return { lieuNom: lisible(trNom), lieuAdresse: `${lisible(nom)}, ${[trCp, lisible(v)].filter(Boolean).join(' ')}`, lieuComplete: 'transporteur', lieuNommePar: String(tr.carrier || '') };
}
// (22 déc., capture de Julien : deux colis Chronopost sous « Point Chronopost », « ça devrait mettre … accueil Super U ») UN E-MAIL
// QUI NE NOMME PAS LE COMMERCE. Mesuré (lecture seule) : l'e-mail Chronopost « arrivé en relais Pickup » rangé avec le lieu « DPD
// Pickup » (le RÉSEAU, aucun nom), et le suivi Chronopost du MÊME n° qui dit le commerce, son code postal et sa ville ; l'e-mail Vinted
// « … a été livré » écrit « <ADRESSE>, <VILLE>, <CP> » (un lieu-dit, jamais un nom) et le suivi du même n° nomme la consigne. Le nom
// vient alors du transporteur de CE n° (une source du MÊME colis, règle du 11 nov.) — seulement si rien ne se contredit : même code
// postal quand les deux en ont un, même ville, même rue. Jamais le nom d'un autre colis.
const FORME_VINTED_ADRESSE = /^[^\d,]{2,60},\s*\d{5}$/;   // « St Meloir des Ondes, 35350 » : la ville PUIS le code postal (Vinted)
export function nommeQuandSansNom(base, tr) {
  if (!base || !tr || typeof tr !== 'object') return null;
  const nom = String(base.lieuNom || '').trim(), adr = String(base.lieuAdresse || '').trim();
  const sansNom = !nomRelaisPropre(nom);
  const formeVinted = !!nom && FORME_VINTED_ADRESSE.test(adr) && !RUE.test(nom);
  if (!sansNom && !formeVinted) return null;
  const trNom = String(tr.lieuNom || '').trim();
  const propre = nomRelaisPropre(trNom);
  if (!propre || VOIE_SANS_NUMERO.test(propre) || RUE.test(trNom)) return null;
  const trCp = /^\d{5}$/.test(String(tr.lieuCp || '')) ? String(tr.lieuCp) : '';
  const trVille = String(tr.lieuVille || '').trim(), trRue = String(tr.lieuRue || '').trim();
  const d = decouperAdresse(adr);
  const cps = [...new Set(adr.match(/\b\d{5}\b/g) || [])];
  if (cps.length > 1 || (cps.length && trCp && cps[0] !== trCp)) return null;
  const villeE = formeVinted ? adr.replace(/,\s*\d{5}$/, '').trim() : String(d.ville || '').trim();
  if (villeE && trVille && normNomRelais(villeE) !== normNomRelais(trVille)) return null;
  const rueE = formeVinted ? nom : (RUE.test(String(d.rue || '')) || VOIE_SANS_NUMERO.test(String(d.rue || '')) ? String(d.rue).trim() : '');
  if (rueE && trRue && normRue(rueE) !== normRue(trRue)) return null;
  if (!cps.length && !trCp && !(villeE || trVille)) return null;   // ni code postal ni ville : pas un endroit
  const rue = rueE || trRue, cp = cps[0] || trCp, ville = villeE || trVille;
  return { lieuNom: lisible(trNom), lieuAdresse: [lisible(rue), [cp, lisible(ville)].filter(Boolean).join(' ')].filter(Boolean).join(', '), lieuComplete: 'transporteur', lieuNommePar: String(tr.carrier || '') };
}
export function lieuCompleteParTransporteur(lu, tr, emailMs = null) {
  const base = { lieuNom: String((lu && lu.lieuNom) || ''), lieuAdresse: String((lu && lu.lieuAdresse) || '') };
  if (!tr || typeof tr !== 'object' || !['disponible', 'retire'].includes(tr.etat)) return base;
  tr = lieuTransporteurRepare(tr);
  const trRue = String(tr.lieuRue || '').trim();
  const trCp = /^\d{5}$/.test(String(tr.lieuCp || '')) ? String(tr.lieuCp) : '';
  const trVille = String(tr.lieuVille || '').trim();
  { const n = nommeParLeTransporteur(base, tr); if (n) return n; }
  { const n = nommeQuandSansNom(base, tr); if (n) return n; }
  if (!RUE.test(trRue) || (!trCp && trVille.length < 2)) return base;
  const e = decouperAdresse(base.lieuAdresse);
  const eRue = RUE.test(String(e.rue || '').trim()) ? String(e.rue).trim() : '';
  const trAt = Date.parse(String(tr.etatAt || ''));
  const plusRecent = tr.etat === 'disponible' && Number.isFinite(trAt) && Number.isFinite(emailMs) && trAt > emailMs;
  // (14 nov., Vinted Go réacheminé) Le colis DÉPLACÉ ne garde pas le NOM de l'ancien point : « Tabac du Port » au-dessus
  // de la nouvelle adresse désignait l'ancien lieu. Le nom vient du transporteur (s'il le donne), sinon le point est
  // désigné par sa RUE lue chez le transporteur (Vinted Go ne donne ni nom ni code postal, mesuré) — jamais « point
  // pas encore connu » pour un colis dont l'adresse est lue.
  const conflit = (quoi) => plusRecent
    ? { lieuNom: String(tr.lieuNom || '') || trRue, lieuAdresse: `${trRue}, ${[trCp, trVille].filter(Boolean).join(' ')}`, lieuComplete: 'transporteur', lieuDeplace: { carrier: String(tr.carrier || ''), at: trAt, avant: base.lieuNom || base.lieuAdresse } }
    : ({ ...base, lieuConflit: { quoi, email: [eRue, [e.cp, e.ville].filter(Boolean).join(' ')].filter(Boolean).join(', '), transporteur: [trRue, [trCp, trVille].filter(Boolean).join(' ')].filter(Boolean).join(', '), carrier: String(tr.carrier || '') } });
  if (eRue && normRue(eRue) !== normRue(trRue)) return conflit('rue');
  if (e.cp && trCp && e.cp !== trCp) return conflit('cp');
  if (e.ville && trVille && normNomRelais(e.ville) !== normNomRelais(trVille)) return conflit('ville');
  const cp = e.cp || trCp, ville = e.ville || trVille, rue = eRue || trRue;
  if (cp === e.cp && ville === e.ville && rue === eRue) return base;   // rien à ajouter
  return { lieuNom: base.lieuNom || String(tr.lieuNom || ''), lieuAdresse: `${rue}, ${[cp, ville].filter(Boolean).join(' ')}`, lieuComplete: 'transporteur' };
}

// ── LE REPÈRE DONNÉ PAR VINTED LUI-MÊME (1er nov.) ──────────────────────────
// La liste des points relais que l'extension relève chez Vinted
// (`harvest_{uid}_pickup_points` → nom, adresse, latitude, longitude) porte la
// position EXACTE du point. On la prend pour un point de la colonne seulement
// par identité : le MÊME nom propre ET le même code postal (ou, sans code
// postal lu, la même rue). Plusieurs positions possibles ⇒ rien (on ne choisit
// pas). Jamais le nom seul : « Carrefour City » existe dans chaque ville.
// (1er nov., « plus fiable ») Le nom est comparé SANS accents, majuscules,
// espaces ni ponctuation, et sans le type de lieu (« TABA'VAP » = « Tabavap »,
// « Relais Pickup TERRA CBD » = « Terra Cbd ») ; et la MÊME ADRESSE (même rue
// avec son numéro, même code postal) désigne le même endroit même quand Vinted
// écrit le nom autrement (« SARL TABAVAP ») — une adresse est une identité de
// lieu, pas une ressemblance. Plusieurs positions à cette adresse ⇒ rien.
const posValide = (q) => {
  if (!q || q.lat === '' || q.lon === '' || q.lat == null || q.lon == null) return false;
  const lat = Number(q.lat), lon = Number(q.lon);
  return Number.isFinite(lat) && Number.isFinite(lon) && !(!lat && !lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
};
const unePosition = (bons) => {
  const pos = [...new Set(bons.map((q) => `${Number(q.lat).toFixed(4)},${Number(q.lon).toFixed(4)}`))];
  return pos.length;
};
export function repereDepuisPointsVinted(p, liste) {
  if (!p || p.inconnu || !Array.isArray(liste)) return null;
  const sortie = (q, par) => { const a = decouperAdresse(q.adresse); return { lat: Number(q.lat), lon: Number(q.lon), rue: a.rue, cp: a.cp, ville: a.ville, source: 'vinted', par }; };
  if (p.nom) {
    const n = normNomRelais(p.nom);
    const bons = liste.filter((q) => {
      if (!posValide(q) || normNomRelais(nomRelaisPropre(q.nom)) !== n) return false;
      const a = decouperAdresse(q.adresse);
      if (p.cp) return a.cp === p.cp;
      return !!(p.rue && a.rue && normNomRelais(a.rue) === normNomRelais(p.rue));
    });
    const k = unePosition(bons);
    if (k === 1) return sortie(bons[0], 'nom');
    if (k > 1) return { plusieurs: true };
  }
  if (p.rue && p.cp && RUE.test(String(p.rue))) {
    const r = normNomRelais(p.rue);
    const bons = liste.filter((q) => { if (!posValide(q)) return false; const a = decouperAdresse(q.adresse); return a.cp === p.cp && !!a.rue && normNomRelais(a.rue) === r; });
    const k = unePosition(bons);
    if (k === 1) return sortie(bons[0], 'adresse');
    if (k > 1) return { plusieurs: true };
  }
  return null;
}

// Le NOMBRE d'une épingle (1er nov., Julien : « il doit y avoir UN point par
// relais avec le NOMBRE de colis ») : les colis à y RETIRER (ceux du compte de
// Ma journée, `vrm_colis_retirer`) ; un point sans colis compté porte ses « à
// vérifier », sinon ses colis en route. La ligne du point dit CE nombre, de la
// même fonction (une seule source).
export function nombreEpingle(p) {
  if (!p) return { n: 0, sorte: 'aretirer' };
  const hors = (p.arrives || []).filter((c) => c.horsCompte).length;
  if (p.nComptes > 0) return { n: p.nComptes, sorte: 'aretirer' };
  if (hors > 0) return { n: hors, sorte: 'averifier' };
  return { n: p.nAttendus || 0, sorte: 'enroute' };
}

// (9 nov., retraits frais) UNE ÉPINGLE SUR LA CARTE DE « À RETIRER » = un point où un colis COMPTÉ attend
// (`nComptes`, le même nombre que l'onglet, Ma journée, la cloche et le widget). Les « à vérifier », « peut-
// être en double » et « en route » restent dans leurs replis sous la carte — jamais une épingle : la carte
// disait 18 points sous un onglet « À retirer · 0 ».
export const surLaCarte = (p) => !!p && !p.inconnu && Number(p.nComptes) > 0;

// (9 nov., soir, lot AJ) `ordonner` : l'ordre des points et de leurs colis, donné par l'appelant —
// Colis passe `ordreRecentPoints` (src/ordreRecent.js : le plus récent en haut, décision de Julien).
// Sans lui, l'ordre de `regrouperRelais` (inchangé ; ce module reste sans import).
// ── LA COLONNE « À RETIRER », PAR POINT (1er nov.) ──────────────────────────
// Julien : « je crois qu'il n'y a pas tous les points relais, il ne doit pas y
// avoir d'erreur et ça doit être un peu plus clair ». Chaque colis de la colonne
// (ceux que `pickupUnion` compte, et ses « à vérifier » marqués `horsCompte`)
// tombe sous SON point, ou sous « Point pas encore connu » avec sa raison —
// jamais écarté. Les points reçoivent un rang (`numero`, l'ordre de la liste),
// le nombre de leur épingle (`nombreEpingle`) et, s'ils ne peuvent pas être sur
// la carte, la raison en clair.
// (19 déc.) `verifierTitre` (facultatif) : la vérification du titre d'un point (src/achats/pointVerifie.js `verifierTitrePoint`,
// passée par l'écran) — ce module reste sans import.
export function pointsARetirer({ colis = [], attendus = [], pointsVinted = [], ordonner = null, verifierTitre = null } = {}) {
  const groupes0 = regrouperRelais({ arrives: colis, attendus });
  const groupes = typeof ordonner === 'function' ? ordonner(groupes0) : groupes0;
  let numero = 0;
  const points = groupes.map((g) => {
    if (g.inconnu) return { ...g, numero: null, repere: null, sansCarte: null, epingle: nombreEpingle(g) };
    let x = typeof verifierTitre === 'function' ? (verifierTitre({ ...g }) || { ...g }) : { ...g };
    // (1er nov.) Deux adresses pour un colis de ce point (l'e-mail et le suivi du
    // transporteur, même n°) : AUCUNE n'est mise sur la carte, et c'est dit.
    const conflit = (g.arrives || []).map((c) => c.lieuConflit).find(Boolean) || null;
    if (conflit) x.geocode = null;
    const lu = conflit ? null : repereDepuisPointsVinted(g, pointsVinted);
    const rv = lu && lu.lat != null ? lu : null;
    if (rv) {
      const rue = x.rue || lisible(rv.rue), cp = x.cp || rv.cp, ville = x.ville || lisible(rv.ville);
      x = { ...x, rue, cp, ville, adresse: [rue, [cp, ville].filter(Boolean).join(' ')].filter(Boolean).join(', '), adresseCourte: [rue, ville].filter(Boolean).join(', ') || cp, geocode: adresseGeocodable({ rue, cp, ville }) };
    }
    numero++;
    // Une consigne Vinted Go dont le suivi n'a pas encore donné l'adresse : dit, avec le geste.
    const vgPasLu = (x.transporteurs || []).includes('vinted') && !(x.arrives || []).some((c) => c.lieuComplete);
    let sansCarte = rv ? null
      : !x.rue ? (x.cp || x.ville ? 'le message donne la ville du point mais pas sa rue' : 'le message ne donne pas l’adresse du point')
      : !x.geocode ? 'le message donne la rue du point mais ni son code postal ni sa ville'
      : null;
    let sansCarteCode = sansCarte ? 'adresse' : '';
    if (conflit) {
      sansCarte = `deux adresses pour ce colis (e-mail : ${conflit.email || '—'} ; suivi ${conflit.carrier === 'vinted' ? 'Vinted Go' : 'du transporteur'} : ${conflit.transporteur}) : aucune n’est choisie`;
      sansCarteCode = 'deux-adresses';
    } else if (sansCarte && vgPasLu && x.rue && !x.geocode) {
      sansCarte += ' — le suivi Vinted Go de ce colis ne l’a pas encore donné : VRM le relit tout seul ; sinon ouvre le suivi Vinted Go du colis une fois dans le navigateur où est l’extension VRM';
      sansCarteCode = 'vintedgo-pas-lu';
    }
    return { ...x, numero, repere: rv ? { lat: rv.lat, lon: rv.lon, source: 'vinted' } : null, sansCarte, sansCarteCode, vintedPlusieurs: !!(lu && lu.plusieurs), epingle: nombreEpingle(x) };
  });
  const nComptes = points.reduce((t, p) => t + p.nComptes, 0);
  const nHors = points.reduce((t, p) => t + p.arrives.filter((c) => c.horsCompte).length, 0);
  return { points, nComptes, nHors, nAttendus: points.reduce((t, p) => t + p.nAttendus, 0) };
}

// ── LA BASE ADRESSE NATIONALE : un repère SÛR, ou la raison (1er nov.) ──────
// Un résultat n'est GARDÉ que s'il est sûr : une adresse (numéro ou rue, jamais
// une commune ni un lieu-dit), un score suffisant, et
//   · mode « code postal » : le MÊME code postal que celui lu ;
//   · mode « ville » (rue + ville lues, sans code postal) : la MÊME ville, et un
//     score plus haut (0,7) ;
//   · mode « texte » (la ville collée à la rue) : SA ville termine le texte et
//     SON adresse (« 29 Rue Hoche ») en est tout le début, mot pour mot.
// Et il doit être SEUL : deux résultats qui passent ces filtres à plus de 80 m
// l'un de l'autre, avec des scores proches ⇒ plusieurs endroits possibles ⇒
// rien (on ne choisit pas), et c'est dit.
// Rend { lat, lon } ou { echec: 'introuvable' | 'incertain' | 'ville' | 'ambigu' }.
const metres = (a, b) => {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};
export function jugerBan(json, attendu = {}) {
  const cp = /^\d{5}$/.test(String(attendu.cp || '')) ? String(attendu.cp) : '';
  const ville = cp ? '' : String(attendu.ville || '').trim();
  const texte = !cp && !ville && attendu.texte ? normNomRelais(attendu.texte) : '';
  const seuil = cp ? 0.6 : 0.7;
  const feats = json && Array.isArray(json.features) ? json.features : [];
  if (!feats.length) return { echec: 'introuvable' };
  let raison = 'introuvable';
  const bons = [];
  for (const f of feats) {
    if (!f || !f.geometry || !Array.isArray(f.geometry.coordinates)) continue;
    const pr = f.properties || {};
    const [lon, lat] = f.geometry.coordinates.map(Number);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (pr.type && !/^(housenumber|street)$/.test(String(pr.type))) { if (raison === 'introuvable') raison = 'incertain'; continue; }
    if (!(Number(pr.score) >= seuil)) { if (raison === 'introuvable') raison = 'incertain'; continue; }
    if (cp && String(pr.postcode || '') !== cp) { raison = 'ville'; continue; }
    if (ville && normNomRelais(pr.city) !== normNomRelais(ville)) { raison = 'ville'; continue; }
    if (texte) {
      const c = normNomRelais(pr.city), nm = normNomRelais(pr.name);
      if (!c || c.length < 3 || !texte.endsWith(c) || texte.slice(0, texte.length - c.length) !== nm) { raison = 'ville'; continue; }
    }
    if (!cp && !ville && !texte) { /* aucun contrôle de lieu possible */ raison = 'ville'; continue; }
    bons.push({ lat, lon, score: Number(pr.score), type: String(pr.type || ''), ville: String(pr.city || ''), cpTrouve: String(pr.postcode || '') });
  }
  if (!bons.length) return { echec: raison };
  const numeros = bons.filter((b) => b.type === 'housenumber');
  const parmi = (numeros.length ? numeros : bons).sort((a, b) => b.score - a.score);
  const tete = parmi[0];
  if (parmi.some((b) => b !== tete && b.score >= tete.score - 0.1 && metres(b, tete) > 80)) return { echec: 'ambigu' };
  // (3 nov.) La ville et le code postal du résultat SÛR (pour nommer la ville d'un point qui n'a
  // que son code postal — `villeDuPoint`, src/villeRelais.js, au même code postal seulement).
  return { lat: tete.lat, lon: tete.lon, ville: tete.ville, cp: tete.cpTrouve };
}
// L'ancienne forme (un repère ou `null`), gardée pour ceux qui ne veulent pas la raison.
export function repereDepuisBan(json, cpAttendu) {
  const r = jugerBan(json, { cp: cpAttendu });
  return r && r.lat != null ? { lat: r.lat, lon: r.lon } : null;
}

// (1er nov.) LES REQUÊTES À LA BASE ADRESSE NATIONALE, dans l'ordre : l'adresse
// complète filtrée par son code postal ; puis la rue + la ville seules (un code
// postal mal relié à la ville dans la base) — le résultat devant TOUJOURS
// porter le code postal lu. Sans code postal : rue + ville (la ville exigée), ou
// le texte lu tel quel (mode « texte »). Rien à chercher sans rue. Chaque
// requête porte ce que `jugerBan` doit vérifier (`attendu`).
export function requetesBan(p) {
  const g = adresseGeocodable(p);
  if (!g) return [];
  const cp = /^\d{5}$/.test(String(p.cp || '')) ? String(p.cp) : '';
  const ville = String(p.ville || '').trim();
  if (cp) {
    const q = [{ q: g, postcode: cp, attendu: { cp } }];
    if (ville) q.push({ q: `${String(p.rue).trim()}, ${ville}`, postcode: '', attendu: { cp } });
    return q;
  }
  if (ville.length >= 2) return [{ q: g, postcode: '', attendu: { ville } }];
  return [{ q: g, postcode: '', attendu: { texte: g } }];
}

// La raison, en français simple, pour laquelle la Base Adresse n'a pas placé un point.
export const RAISONS_BAN = {
  introuvable: 'adresse introuvable sur la carte',
  incertain: 'l’adresse n’a pas été reconnue avec assez de certitude',
  ville: 'la ville trouvée n’est pas celle du message (ou la ville n’est pas écrite) : rien n’est deviné',
  ambigu: 'plusieurs endroits possibles pour cette adresse : aucun n’est choisi',
};
