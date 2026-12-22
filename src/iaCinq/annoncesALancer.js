// ══════════════════════════════════════════════════════════════════════════════
//  RELANCER UNE ANNONCE QUI NE MARCHE PAS (22 déc. 2026, lot ia-cinq-idees)
// ══════════════════════════════════════════════════════════════════════════════
//  QUI : une annonce Vinted EN LIGNE (l'état que <enligne-regle> a donné) depuis PLUS de `JOURS_SANS_FAVORI` jours
//  (date de mise en ligne LUE ; inconnue ⇒ dehors, jamais devinée), avec ZÉRO favori LU (favoris pas lus ⇒ dehors :
//  « pas su » ne vaut pas « 0 »). Si VRM lit les vues, des vues sans favori le disent (`raison: 'vues_sans_favori'`).
//  LE ROBOT : AU PLUS UN regroupement par jour (heure de Paris) — « 4 annonces à relancer » ; « Non merci » sur une annonce
//  ⇒ plus proposée avant `PAUSE_REFUS_JOURS`.
//  LA PROPOSITION : un meilleur TITRE et de meilleurs MOTS-CLÉS — par l'IA de Chrome si elle est prête (src/iaNavigateur.js,
//  `consigneRelance` + `SCHEMA_RELANCE`), sinon par règles (`propositionParRegles`). Dans les deux cas la sortie est
//  VALIDÉE ici (`validerProposition`) : chaque mot du titre et chaque mot-clé doit venir de ce que VRM SAIT de l'article
//  (titre, description, marque, modèle, couleur, taille, catégorie) — rien d'inventé (ni défaut, ni matière, ni « neuf »),
//  jamais une AUTRE marque. Une autre PHOTO de couverture : la règle de la meilleure photo (`claude/ia-trois-idees-22dec`)
//  si elle est passée en argument, sinon la photo suivante — un point d'entrée seulement.
//  L'ENVOI : SON toucher, par la MODIFICATION D'ANNONCE existante (`modifannonce`, requêtes de la page, `peutAgir`,
//  action groupée « modifier » de src/agir/) — titre et description SEULEMENT. Jamais le prix (la baisse existe déjà, par
//  règle), jamais une suppression. La couverture ne part PAS par « modifier » (la commande ne porte pas les photos) : elle
//  est proposée pour l'atelier « Republier » (SON plan de photos).
//  Module PUR. Exécuté par scripts/audit-ia-cinq-idees.cjs.
// ══════════════════════════════════════════════════════════════════════════════
import { MARQUES_VERIFIER } from './verifierAnnonce.js';
import { jourParis } from '../dateParis.js';

export const JOURS_SANS_FAVORI = 21;
export const VUES_SIGNE = 30;              // des vues sans favori : au moins tant de vues lues
export const PAUSE_REFUS_JOURS = 30;
export const MOTS_CLES_MAX = 5;
export const TITRE_MAX = 100;              // src/modifierAnnonces.js TITRE_MAX
export const CLE_RELANCE = 'vrm_relance_annonces';
const JOUR = 864e5;
const PARIS = (ms) => jourParis(ms);

const str = (v) => String(v == null ? '' : v);
const plat = (s) => str(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'");
const entier = (v) => (v == null || v === '' || typeof v === 'boolean' || !Number.isFinite(Number(v)) || Number(v) < 0 ? null : Math.round(Number(v)));

// LA RÈGLE. `annonces` : [{ site, compte, id, enLigne, depuis (ms), favoris, vues, titre, marque, photos }].
// `memoire` : { refus: { 'compte:id': ms } }. Rend [{ cle, site, compte, id, jours, favoris, vues, raison }], la plus vieille d'abord.
export function annoncesALancer(annonces, { maintenant = Date.now(), jours = JOURS_SANS_FAVORI, memoire = null } = {}) {
  const refus = (memoire && memoire.refus && typeof memoire.refus === 'object') ? memoire.refus : {};
  const out = [], vus = new Set();
  for (const a of Array.isArray(annonces) ? annonces : []) {
    if (!a || a.site !== 'vinted' || a.enLigne !== true || !/^\d{1,20}$/.test(str(a.id)) || !str(a.compte)) continue;
    const cle = str(a.compte) + ':' + str(a.id);
    if (vus.has(cle)) continue;
    const depuis = Number(a.depuis);
    if (!Number.isFinite(depuis) || depuis <= 0) continue;                 // date pas lue : jamais devinée
    const age = Math.floor((maintenant - depuis) / JOUR);
    if (!(maintenant - depuis > jours * JOUR)) continue;
    const favoris = entier(a.favoris);
    if (favoris !== 0) continue;                                           // pas lu ⇒ dehors ; ≥ 1 favori ⇒ elle plaît
    const r = Number(refus[cle]);
    if (Number.isFinite(r) && maintenant - r < PAUSE_REFUS_JOURS * JOUR) continue;
    const vues = entier(a.vues);
    vus.add(cle);
    out.push({ cle, site: 'vinted', compte: str(a.compte), id: str(a.id), jours: age, favoris: 0, vues, raison: vues != null && vues >= VUES_SIGNE ? 'vues_sans_favori' : 'sans_favori' });
  }
  return out.sort((x, y) => (y.jours - x.jours) || x.cle.localeCompare(y.cle));
}
// LE ROBOT : le regroupement du jour, ou null (rien, ou déjà proposé aujourd'hui). `memoire.jour` : le jour de Paris du dernier.
export function regroupementDuJour(liste, memoire, maintenant = Date.now()) {
  const l = Array.isArray(liste) ? liste : [];
  if (!l.length) return null;
  const j = PARIS(maintenant);
  if (memoire && memoire.jour === j) return null;
  return { n: l.length, cles: l.map((x) => x.cle), jour: j, evenement: 'relancer:' + j };
}
export const marquerPropose = (memoire, maintenant = Date.now()) => ({ ...(memoire || {}), jour: PARIS(maintenant) });
export const marquerRefus = (memoire, cle, maintenant = Date.now()) => ({ ...(memoire || {}), refus: { ...((memoire && memoire.refus) || {}), [str(cle)]: maintenant } });

// CE QUE VRM SAIT de l'article : ses mots (≥ 2 lettres), sans accents. Rien d'autre n'a le droit d'entrer.
const motsDe = (t) => plat(t).split(/[^a-z0-9']+/).filter((m) => m.length >= 2);
export function faitsDe(a) {
  const x = a && typeof a === 'object' ? a : {};
  return new Set([x.titre, x.description, x.marque, x.modele, x.couleur, x.couleur2, x.taille, x.categorie, x.matiere].flatMap(motsDe));
}
const LIENS = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'et', 'en', 'pour', 'avec', 'taille', 't', 'pointure', 'eu', 'homme', 'femme', 'mixte', 'x']);

// La consigne de l'IA de Chrome (le modèle tourne SUR l'appareil, rien ne part, aucune clé). La sortie est contrainte
// (`SCHEMA_RELANCE`) puis VALIDÉE (`validerProposition`) : jamais affichée telle quelle.
export const SCHEMA_RELANCE = Object.freeze({ type: 'object', properties: { titre: { type: 'string', maxLength: TITRE_MAX }, motsCles: { type: 'array', items: { type: 'string' }, maxItems: MOTS_CLES_MAX } }, required: ['titre', 'motsCles'] });
export function consigneRelance(a) {
  const x = a && typeof a === 'object' ? a : {};
  return [
    'Tu réécris le titre d’une annonce Vinted qui ne reçoit aucun favori, et tu proposes au plus ' + MOTS_CLES_MAX + ' mots-clés.',
    'Règles : n’utilise QUE les mots des informations ci-dessous ; n’invente rien (aucun défaut, aucune matière, aucun état) ;',
    'aucune autre marque que « ' + str(x.marque || 'aucune') + ' » ; ordre conseillé : marque, modèle, couleur, taille ; ' + TITRE_MAX + ' caractères au plus.',
    'Titre actuel : ' + str(x.titre), 'Marque : ' + str(x.marque), 'Modèle : ' + str(x.modele), 'Couleur : ' + str(x.couleur), 'Taille : ' + str(x.taille),
    'Catégorie : ' + str(x.categorie), 'Description : ' + str(x.description).slice(0, 600),
  ].join('\n');
}
// LA VALIDATION (IA ou règles) : rend { titre, motsCles } nettoyés, ou null (rien de sûr à proposer). Refusé :
// un mot qui ne vient pas des faits, une autre marque, un titre identique ou vide.
export function validerProposition(a, sortie, opts = {}) {
  if (!sortie || typeof sortie !== 'object') return null;
  const faits = faitsDe(a);
  const marque = plat(a && a.marque).trim();
  const marques = [...MARQUES_VERIFIER, ...(Array.isArray(opts.marques) ? opts.marques : [])].map((m) => plat(m).trim()).filter((m) => m && m !== marque && !marque.includes(m) && !m.includes(marque || '\u0000'));
  const autreMarque = (t) => { const p = ' ' + plat(t).replace(/[^a-z0-9']+/g, ' ') + ' '; return marques.some((m) => p.includes(' ' + m.replace(/[^a-z0-9']+/g, ' ') + ' ')); };
  const titre = str(sortie.titre).replace(/\s+/g, ' ').trim().slice(0, TITRE_MAX);
  if (!titre || autreMarque(titre)) return null;
  if (motsDe(titre).some((m) => !faits.has(m) && !LIENS.has(m))) return null;
  if (plat(titre) === plat(str(a && a.titre).replace(/\s+/g, ' ').trim())) return null;
  const motsCles = [...new Set((Array.isArray(sortie.motsCles) ? sortie.motsCles : []).map((k) => plat(k).replace(/^#/, '').trim()).filter(Boolean))]
    .filter((k) => !autreMarque(k) && motsDe(k).length && motsDe(k).every((m) => faits.has(m))).slice(0, MOTS_CLES_MAX);
  return { titre, motsCles };
}
// SANS IA : marque, modèle, couleur, taille — les faits rangés dans l'ordre qui se cherche ; les mots-clés en découlent.
export function propositionParRegles(a) {
  const x = a && typeof a === 'object' ? a : {};
  const parts = [x.marque, x.modele, x.couleur, x.taille ? 'taille ' + str(x.taille) : ''].map((p) => str(p).trim()).filter(Boolean);
  const titre = parts.join(' ').replace(/\s+/g, ' ').trim();
  const motsCles = [x.marque, x.modele, x.couleur].map((p) => plat(p).trim()).filter(Boolean);
  return validerProposition(x, { titre, motsCles });
}
// Une autre photo de couverture : la meilleure photo (si la règle est fournie), sinon la suivante. null : une seule photo.
export function couvertureProposee(a, meilleurePhoto = null) {
  const photos = (a && Array.isArray(a.photos) ? a.photos : []).filter(Boolean);
  if (photos.length < 2) return null;
  if (typeof meilleurePhoto === 'function') {
    const i = Number(meilleurePhoto(photos));
    if (Number.isInteger(i) && i > 0 && i < photos.length) return { index: i, photo: photos[i], de: 'meilleure' };
    if (i === 0) return null;                                 // la couverture est déjà la meilleure
  }
  return { index: 1, photo: photos[1], de: 'suivante' };
}
// Les mots-clés sur Vinted : une ligne de hashtags en fin de description (la ligne posée par VRM est remplacée, jamais doublée).
export const LIGNE_MOTS = /\n?(?:#[\p{L}\p{N}_-]+\s*){1,}$/u;
export function descriptionAvecMots(description, motsCles) {
  const d = str(description).replace(LIGNE_MOTS, '').trimEnd();
  const l = (Array.isArray(motsCles) ? motsCles : []).map((k) => '#' + plat(k).replace(/[^a-z0-9]+/g, '')).filter((k) => k.length > 1);
  return l.length ? (d ? d + '\n\n' : '') + l.join(' ') : d;
}
// LA COMMANDE envoyée sur SON toucher : une action « modifier » (src/agir/groupees.js), titre et description seulement.
// JAMAIS `prix`, jamais une suppression. null si rien ne change.
export function commandeRelance(a, proposition) {
  if (!a || !proposition || !proposition.titre) return null;
  const args = { id: str(a.id) };
  if (proposition.titre !== str(a.titre)) args.titre = proposition.titre;
  const d = descriptionAvecMots(a.description, proposition.motsCles);
  if (d && d !== str(a.description)) args.description = d;
  if (Object.keys(args).length === 1) return null;
  return { site: 'vinted', compte: str(a.compte), geste: 'modifier', args, confirme: false };
}

// ── LE DIAGNOSTIC « PRIX OU PHOTOS ? » (22 déc., ajout validé par Julien) ────────────────────────────────────────────
//  Pour une annonce relevée par `annoncesALancer` (beaucoup de vues sans favori si VRM lit les vues, sinon la durée) :
//   · PRIX : SON prix comparé à la MÉDIANE de SES ventes comparables (même marque ET même famille de catégorie), seulement
//     s'il y en a au moins `COMPARABLES_MIN` ; `prixDepart` (le prix conseillé de l'annonce, s'il existe) passe avant ;
//     au moins `ECART_PRIX_PCT` % au-dessus ⇒ cause « prix » (« Ton prix est 25 % au-dessus de tes ventes comparables (5) ») ;
//   · PHOTOS : le score de la MEILLEURE photo (netteté, lumière, cadrage, fond — 0 à 1, donné par la règle de la meilleure
//     photo, `claude/ia-trois-idees-22dec`) sous `SEUIL_PHOTO_SCORE` ⇒ cause « photos » ; score absent ⇒ rien n'est dit ;
//   · ni l'un ni l'autre DÉMONTRÉ ⇒ « pas de cause claire » — jamais une cause inventée. L'IA ne sert qu'à formuler.
//  Le geste suit la cause : « photos » ⇒ la relance avec une autre couverture ; « prix » ⇒ l'ajustement sur SON toucher par
//  la modification existante (`modifannonce`) — jamais une baisse seule (la baisse par règle existe ailleurs).
export const COMPARABLES_MIN = 3;
export const ECART_PRIX_PCT = 20;
export const SEUIL_PHOTO_SCORE = 0.45;
const euroN = (p) => { const v = p && typeof p === 'object' ? p.amount : p; if (v == null || String(v).trim() === '') return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
const mediane = (l) => { const s = [...l].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const famille = (c) => plat(Array.isArray(c) ? c.join(' > ') : c).split('>').map((x) => x.trim()).filter(Boolean).pop() || '';
// `article` : { prix, marque, categorie, prixDepart, scorePhoto (0…1 | { nettete, lumiere, cadrage, fond }) } ;
// `ventes` : SES ventes [{ prix, marque, categorie }]. Rend { causes: ['prix'|'photos'], prix?: { ecart, n, mediane }, photo?: { score }, geste }.
export function diagnosticAnnonce(article, ventes = []) {
  const a = article && typeof article === 'object' ? article : {};
  const causes = [], out = {};
  const prix = euroN(a.prix);
  const marque = plat(a.marque).trim(), fam = famille(a.categorie);
  let reference = null, n = 0;
  if (prix != null && marque && fam) {
    const comp = (Array.isArray(ventes) ? ventes : []).filter((v) => v && plat(v.marque).trim() === marque && famille(v.categorie) === fam).map((v) => euroN(v.prix)).filter((x) => x != null);
    if (comp.length >= COMPARABLES_MIN) { reference = mediane(comp); n = comp.length; }
  }
  const depart = euroN(a.prixDepart);
  if (depart != null && prix != null && reference == null) { reference = depart; n = 0; }
  if (reference != null && prix != null) {
    const ecart = Math.round((prix - reference) / reference * 100);
    if (ecart >= ECART_PRIX_PCT) { causes.push('prix'); out.prix = { ecart, n, reference: Math.round(reference * 100) / 100, de: n ? 'ventes' : 'prixDepart' }; }
  }
  const sp = a.scorePhoto;
  const score = typeof sp === 'number' ? sp : sp && typeof sp === 'object' ? (() => { const l = ['nettete', 'lumiere', 'cadrage', 'fond'].map((k) => Number(sp[k])).filter((x) => Number.isFinite(x)); return l.length === 4 ? l.reduce((s, x) => s + x, 0) / 4 : null; })() : null;
  if (Number.isFinite(score) && score >= 0 && score <= 1 && score < SEUIL_PHOTO_SCORE) { causes.push('photos'); out.photo = { score: Math.round(score * 100) / 100 }; }
  const geste = causes.includes('photos') ? 'relancer_photo' : causes.includes('prix') ? 'ajuster_prix' : 'relancer_titre';
  return { causes, ...out, geste };
}
