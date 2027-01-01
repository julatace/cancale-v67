// ── LA NUMÉROTATION DES ANNONCES, CÔTÉ SERVEUR — COPIE REFABRIQUÉE ──
// ⚠️ NE RIEN MODIFIER ICI À LA MAIN : le texte vient de src/ecrans/Comptabilite.jsx (<numerotation-passage>) et de src/App.jsx.
//    Les modifier, puis : node scripts/recopie-numerotation-serveur.cjs (`--verifier` passe au rouge si cette copie diffère).
/* eslint-disable */
import { clesLuesEnDouble, retenirNumerosNeufs } from '../../src/accueilReste/cartonsNumeros.js';
import { enVerificationVinted, fusionLiensRecrees, liensRepubMain, lusDuDressing } from '../../src/annoncesActions.js';
import { fichesAnciennesAnnulees } from '../../src/annuleesChezToi.js';
import { CLE_FICHES as CLE_FICHES_EA, CLE_REPONSES as CLE_REPONSES_EA, attendLecture as attendLectureEA, candidatsEnAttente, cibleAnnonce as cibleAnnonceEA, decisionEnAttente, fichesOuvertes as fichesOuvertesEA, identiteEnAttente } from '../../src/enAttente.js';
import { originesReprise as originesRepriseEA } from '../../src/enAttente/reprise.js';
import { CLE_DEPART, CLE_MODELE, lireModele, numeroNeuf, retenuDepart } from '../../src/etiquetage/modeles.js';
import { CLE_STOCK_IMPORTE } from '../../src/importStockCles.js';
import { CLE_NUMERO_ECRIT, decisionEcrite, lectureRecue, lireNumeroEcrit as lireNumeroEcritRegle, lireNumeroTexte, lireReglageNumeroEcrit } from '../../src/numeroEcrit.js';
import { annonceNumerotablePartout, questionEchue } from '../../src/numeroPartout.js';
import { CLE_ACCORD_NUM, decisionNeufAccord } from '../../src/numerosAccord.js';
import { annoncesANumeroter, lectureCompleteAnnonce, marquerNouveau, numeroNeufPermis } from '../../src/numerosNouvelles.js';
import { carteNumerosVc } from '../../src/numerosVestiaire.js';
import { photoArticle } from '../../src/photosArticles.js';
import { aDire as aDireRC, idReconnu as idReconnuRC } from '../../src/reconnu/ancienne.js';
import { trace as traceRC } from '../../src/reconnu/pourquoiTrace.js';
import { CLE_REFUS as CLE_REFUS_RC, refuseePour as refuseePourRC, reprenableParMarque as reprenableParMarqueRC, republiables as republiablesRC } from '../../src/reconnu/regle.js';
import { liensRepublies } from '../../src/relier/fichesRemplacees.js';
import { repriseNumerosRecreation, reprisesRecouvertes, tableRecrees } from '../../src/repriseNumero.js';
import { attenteRepubEchue, attenteRepubMain, liensParMarque, marqueTardive as marqueTardiveRM, reprisesSansToucher, suivisAvecMarques } from '../../src/republierMain.js';
import { CLE_EMPREINTES_FICHES, CLE_PHOTOS_VRM, CLE_REPUB_ATTENTE, CLE_REPUB_REPONSES, decisionRepublie, disparuesDuCompte, empreintesDe } from '../../src/republieTelephone.js';
import { CLE_SANS_FILIGRANE, decisionSansFiligrane } from '../../src/sansFiligrane.js';

// `load(cle, defaut)` : la ligne `main` du vendeur, relue à l’instant.
export function reglesNumerotation(load) {
  const horsLigneMaintenant = () => false;
  const chargerPublie = load;
  const vcCarte = (k) => lireObjet(k);
  const enregistrerGaleries = () => {};
  const noterLectureNumero = () => {};
const marqueurNumerotation = () => { const m = load('vrm_numerotation', null); return m && typeof m === 'object' && !Array.isArray(m) ? m : null; };
const archiveNumeros = () => { const m = marqueurNumerotation(); const a = m && !m.annule ? String(m.archive || '') : ''; return /^[A-Z]{1,3}$/.test(a) ? a : ''; };
const cleNum = (v) => {
  let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, '');
  if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1');
  return s;
};
const estArchive = (num, arch = archiveNumeros()) => !!arch && new RegExp('^' + arch + '\\d+(\\+' + arch + '\\d+)*$').test(cleNum(num));
const numeroReprenable = (num, arch = archiveNumeros()) => { const n = String(num == null ? '' : num).trim(); return n && !estArchive(n, arch) ? n : null; };
const photoKey = (url) => {
  // (12 nov., vitesse-volume) Mémoire par chaîne : la même règle, appelée des centaines de milliers de fois par rendu à 20 000 ventes (profil). Pure : même entrée, même sortie.
  const memo = typeof url === 'string' ? (photoKey.memo || (photoKey.memo = new Map())) : null;
  if (memo && memo.has(url)) return memo.get(url);
  const r = ((url) => {
    const raw = String(url || '').split('?')[0].split('#')[0];
    if (!raw) return null;
    const path = raw.replace(/^https?:\/\/[^/]+/i, '');            // enlève l'hôte
    const segs = path.split('/').filter(Boolean)
      .filter(seg => !/^(f\d{2,4}|\d{2,4}x\d{2,4}|thumbnails?)$/i.test(seg)); // enlève le répertoire de taille
    if (!segs.length) return null;
    const key = segs.slice(-2).join('/').replace(/\.(jpe?g|png|webp|gif|avif)$/i, '').toLowerCase();
    return key || null;
  })(url);
  if (memo) { if (memo.size > 5000) memo.clear(); memo.set(url, r); }
  return r;
};
const entryPhotoKey = (e) => (e && e.photoK) || (e ? photoKey(e.photo) : null);
const NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;
const entreePool = (v) => {
  const c = cleNum(v); if (!c || !NUM_OK.test(c)) return null;
  if (/^\d+$/.test(c)) { const n = Number(c); return n > 0 ? n : null; }
  return c;
};
const lireListeCle = (k) => { const v = load(k, []); return Array.isArray(v) ? v : []; };
const lireStockImporte = () => lireListeCle(CLE_STOCK_IMPORTE);
const ajouterNumerosHorsEcran = (taken, takenK) => {
  const add = (v) => { const c = cleNum(v); if (!c) return; if (takenK) takenK.add(c); if (/^\d+$/.test(c)) taken.add(Number(c)); };
  try { Object.values(carteNumerosVc(vcCarte('vrm_vc_numeros'))).forEach(add); } catch (_) {}
  try { (chargerPublie('vinted_used_numeros', []) || []).forEach(add); } catch (_) {}
  // (11 nov.) Le stock importé (Paramètres → Importer) : ses N° sont écrits sur des cartons.
  try { lireStockImporte().forEach((x) => add(x && x.numero)); } catch (_) {}
  // (11 nov., lot rangement-guide) Les fiches à publier (dupliquées, rangées à l'arrivée) : leurs N° sont servis.
  try { Object.values(load('vrm_fiches_neuves', {}) || {}).forEach((x) => add(x && x.numero)); } catch (_) {}
  // ⚠️ (5 déc.) Les fiches et les ventes RANGÉES, en attente comprises (`chargerPublie` : `save` attend 500 ms) — sinon deux passes
  //    donnaient le même N° (docs/passation/historique-numeros.md, 5 déc. ; banc ouverture.cjs 12, audit-numeros-deja-pris).
  try { Object.values(chargerPublie('vinted_annonce_numeros', {}) || {}).forEach((e) => add(e && e.numero)); } catch (_) {}
  try { Object.values(chargerPublie('vinted_sale_overrides', {}) || {}).forEach((e) => add(e && e.numero)); } catch (_) {}
};
const lireObjet = (cle) => { try { const v = load(cle, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (_) { return {}; } };
const ouNumeroEcrit = () => { try { return lireReglageNumeroEcrit(load(CLE_NUMERO_ECRIT, null)).ou; } catch (_) { return undefined; } };
const lireNumeroEcrit = (o) => lireNumeroEcritRegle({ ou: ouNumeroEcrit(), ...o });
const motifNumeroReglage = () => { try { const o = load(CLE_NUMERO_ECRIT, null); return o && typeof o === 'object' && o.actif === true ? (o.motif || null) : null; } catch (_) { return null; } };
const lectureEcriteVinted = (it) => lireNumeroEcrit({ titre: it && it.title, descriptionLue: it && it.numEcritDesc, motif: motifNumeroReglage() });
const dateMiseEnLigneMs = (it, dates) => {
  const ms = (v) => { const n = Number(v); return v != null && isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : null; };
  const t = ms(it && it.createdTs); if (t != null) return t;
  const d = dates && it ? dates[String(it.id)] : null;
  return d ? ms(d.ts) : null;
};
const prochainLibre = (prisInt, prisCles, pref) => {
  if (!pref) {
    let c = 1;
    for (const x of prisInt) { const n = Number(x); if (Number.isFinite(n) && n >= c) c = n + 1; }
    prisInt.add(c); return String(c);
  }
  let c = 1;
  for (const k of prisCles) { const m = String(k).match(/^([A-Z]{1,3})(\d+)$/); if (m && m[1] === pref && Number(m[2]) >= c) c = Number(m[2]) + 1; }
  prisCles.add(pref + c); return pref + c;
};
const SOUS_FAMILLES = [
  ['sandales', 'chaussures', /(sandale|\btongs?\b|claquette|\bmules?\b|nu-?pieds|slides?\b)/],
  ['escarpins', 'chaussures', /escarpin/],
  ['ballerines', 'chaussures', /ballerine/],
  ['espadrilles', 'chaussures', /espadrille/],
  ['mocassins', 'chaussures', /(mocassin|loafer)/],
  ['derbies', 'chaussures', /(\bderby\b|derbies|richelieu|oxford)/],
  // (15 nov.) « Chaussures et bottes de randonnée » (Vinted) n'est pas une botte : 305 de ses ventes.
  ['randonnee', 'chaussures', /randonn[ée]e/],
  ['bottes', 'chaussures', /(\bbottes?\b|bottine|\bboots?\b|chelsea)/],
  ['baskets', 'chaussures', /(basket|sneaker|running|trainer|\brunners?\b)/],
  ['chaussures', 'chaussures', /chaussure/],
  ['sacs-dos', 'sacs', /(sacs? [àa] dos|backpack)/],
  ['sacs-banane', 'sacs', /(banane|bum ?bag|waist ?bag)/],
  ['pochettes', 'sacs', /pochette/],
  ['portefeuilles', 'accessoires', /(portefeuille|porte-?monnaie|porte-?cartes)/],
  ['sacs', 'sacs', /(\bsacs?\b|sacoche|bandouli|cabas|\btote\b)/],
  ['tee-shirts', 'vetements', /(t-?shirt|tee-?shirt|\btee\b|d[ée]bardeur)/],
  ['polos', 'vetements', /\bpolos?\b/],
  ['chemises', 'vetements', /chemise/],
  ['pulls', 'vetements', /(\bpulls?\b|sweat|hoodie|gilet|cardigan)/],
  ['manteaux', 'vetements', /(manteau|doudoune|parka)/],
  ['vestes', 'vetements', /(\bvestes?\b|blouson|bomber|coupe-?vent)/],
  ['jeans', 'vetements', /\bjeans?\b/],
  ['pantalons', 'vetements', /(pantalon|jogging|\bcargo\b|legging|surv[êe]tement)/],
  ['shorts', 'vetements', /\bshorts?\b/],
  ['robes', 'vetements', /\brobes?\b/],
  ['jupes', 'vetements', /\bjupes?\b/],
  ['vetements', 'vetements', /(v[êe]tement|maillot|combinaison)/],
  ['montres', 'accessoires', /\bmontres?\b/],
  ['bijoux', 'bijoux', /(bijou|collier|bracelet|\bbagues?\b|boucles? d.oreille|pendentif)/],
  ['casquettes', 'accessoires', /(casquette|bonnet|chapeau|\bbob\b)/],
  ['ceintures', 'accessoires', /ceinture/],
  ['lunettes', 'accessoires', /lunettes/],
  ['echarpes', 'accessoires', /([ée]charpe|foulard)/],
  ['gants', 'accessoires', /\bgants?\b/],
];
const MARQUES_BASKETS = /\b(nike|adidas|new balance|salomon|asics|puma|reebok|vans|converse|jordan|autry|veja|hoka|on running|saucony|mizuno|onitsuka|diadora|le coq sportif|k-?swiss|fila|yeezy)\b/;
function familleArticle(o) {
  const x = o || {};
  const ch = String(x.chemin || '').toLowerCase();
  const seg = ch ? ch.split('>').map((s) => s.trim()) : [];
  let genre = '', famille = '', sous = '', source = '';
  if (/^femmes?$/.test(seg[0] || '')) genre = 'femme';
  else if (/^hommes?$/.test(seg[0] || '')) genre = 'homme';
  else if (/^enfants?$/.test(seg[0] || '')) genre = 'enfant';
  // (15 nov.) Vinted range les chaussures d'enfant SOUS « Vêtements pour filles / garçons >
  // Chaussures » : le segment suivant décide (une basket d'enfant partait en « Vêtements enfants »).
  const deux = /^v[êe]tements pour (filles|gar[çc]ons)$/.test(seg[1] || '') && /chaussure/.test(seg[2] || '') ? seg[2] : (seg[1] || '');
  if (/chaussure/.test(deux)) famille = 'chaussures';
  else if (/v[êe]tement/.test(deux)) famille = 'vetements';
  else if (/^sacs?\b/.test(deux)) famille = 'sacs';
  else if (/bijou/.test(deux)) famille = 'bijoux';
  else if (/accessoire/.test(deux)) famille = 'accessoires';
  // (13 déc.) Vinted range aussi « Chapeaux et casquettes », « Montres » et une racine « Accessoires de mode » (sans genre).
  else if (/montre/.test(deux)) famille = 'bijoux';
  else if (/chapeau|casquette/.test(deux) || /^accessoires de mode$/.test(seg[0] || '')) famille = 'accessoires';
  if (famille) source = 'vinted';
  const essai = (txt) => {
    for (const [s, f, re] of SOUS_FAMILLES) if ((!famille || famille === f || (famille === 'accessoires' && f === 'bijoux') || (famille === 'sacs' && f === 'accessoires')) && re.test(txt)) return [s, f];
    return null;
  };
  let r = seg.length > 2 ? essai(seg.slice(2).join(' ')) : null;
  if (!r) r = essai(String(x.titre || '').toLowerCase());
  if (r) { if (r[0] !== r[1]) sous = r[0]; if (!famille) { famille = r[1]; source = 'titre'; } }
  if (!famille) {
    const t = String(x.taille || '').trim();
    const p = parseFloat(t.replace(',', '.'));
    if (/^\d{2}(?:[.,]5)?$/.test(t) && p >= 34 && p <= 50) { famille = 'chaussures'; source = 'pointure'; }
  }
  if (!famille) { r = essai(String(x.description || '').toLowerCase()); if (r) { famille = r[1]; if (r[0] !== r[1]) sous = r[0]; source = 'description'; } }
  if (famille === 'chaussures' && !sous && MARQUES_BASKETS.test((String(x.marque || '') + ' ' + String(x.titre || '')).toLowerCase())) sous = 'baskets';
  return { famille, sous, genre, source };
}
const VUS_EN_LIGNE = 'vrm_vus_en_ligne';
const CYCLE_DECISIONS = 'vrm_cycle_decisions';
function annonceDeclareePartie(id, fiches, perdues) {
  if (!perdues || typeof perdues !== 'object') return false;
  const moi = String(id);
  for (const k in perdues) { const e = perdues[k]; if (e && e.id != null && String(e.id) === moi) return true; }
  const n = cleNum(fiches && fiches[moi] && fiches[moi].numero);
  if (!n) return false;
  let ancienne = false;
  for (const k in perdues) { const e = perdues[k]; if (e && e.id == null && cleNum(k) === n) { ancienne = true; break; } }
  if (!ancienne) return false;
  for (const autre in (fiches || {})) if (autre !== moi && cleNum((fiches[autre] || {}).numero) === n) return false;
  return true;
}
const numeroEcritActif = () => { try { return lireReglageNumeroEcrit(load(CLE_NUMERO_ECRIT, null)).actif; } catch (_) { return false; } };
const annonceNumerotable = () => annonceNumerotablePartout();
const ficheEcrite = (cur, it, pk, dec) => ({ ...(cur || {}), numero: dec.numero, title: it.title, photo: it.photo || null, photoK: pk || (cur && cur.photoK) || null, price: it.price ?? null, size: it.size ?? (cur && cur.size) ?? null, accountId: it._acc?.vinted_user_id, numberedAt: (cur && cur.numberedAt) || new Date().toISOString(), auto: false, ...(dec.ecrit ? { ecrit: dec.ecrit, ecritAt: new Date().toISOString() } : {}) });
function masqueesPresentes(masquees, fiches, perdues) {
  return (Array.isArray(masquees) ? masquees : []).filter((it) => it && !annonceDeclareePartie(it.id, fiches, perdues));
}
const orderPhoto = photoArticle;
function texteAlerteVerif(v) { return typeof v === 'string' && v.trim() !== '' && !/^(null|false|none)$/i.test(v.trim()) ? v.trim().slice(0, 40) : ''; }
function alerteVerifLue(it) {
  if (!it || typeof it !== 'object') return '';
  const al = it.item_alert && typeof it.item_alert === 'object' ? it.item_alert : null;
  return texteAlerteVerif(it.item_alert_type) || (al ? texteAlerteVerif(al.item_alert_type) || texteAlerteVerif(al.type) : '');
}
const mapWardrobeItem = (it) => (enregistrerGaleries([it]), noterLectureNumero(it && it.id, it && it.numEcrit), ({
  id: String(it.id),
  title: it.title || '',
  price: it.price?.amount ?? (typeof it.price === 'number' ? it.price : null),
  currency: it.price?.currency_code || 'EUR',
  // Certaines annonces ont photo=null mais une liste photos[] : on prend la 1re.
  photo: photoArticle(it),
  url: it.url || null,
  // Champs "à la Vinted" pour un affichage proche du site.
  // ⚠️ Vinted renvoie la marque/taille TANTÔT en objet ({title}), TANTÔT en
  // simple chaîne ("Nike", "38") — vérifié en base : la moisson porte
  // `brand:"Nike"`, `size:"38"`. L'ancien code ne lisait que `.title` → il
  // voyait null et affichait « marque manquante / taille manquante » sur TOUTES
  // les annonces (faux), ce qui plombait les conseils de republication et le
  // rapprochement de prix. On accepte donc les deux formes.
  brand: it.brand_title || (typeof it.brand === 'string' ? it.brand : (it.brand && it.brand.title)) || null,
  size: it.size_title || (typeof it.size === 'string' ? it.size : (it.size && it.size.title)) || null,
  condition: it.status || null,
  // (17 déc., annonces-filtres) Les couleurs écrites par Vinted sur l'annonce (`color1`/`color2`, texte ou `{ title }`) : le filtre Couleur.
  colors: [it.color1, it.color2].map((c) => (typeof c === 'string' ? c.trim() : (c && typeof c.title === 'string' ? c.title.trim() : ''))).filter(Boolean),
  // (10 nov., lot U) Le champ a-t-il été LU dans le dressing ? Un champ lu vide est un manque
  // (« À compléter », src/annoncesACompleter.js) ; un champ jamais vu est « pas su ».
  champsLus: { photos: Number.isFinite(it.nPhotos), marque: ['brand', 'brand_title'].some((k) => k in it), taille: ['size', 'size_title'].some((k) => k in it), etat: 'status' in it },
  // Pourquoi l'annonce est fermée, quand Vinted l'a dit ('sold' = vendue).
  closingAction: it.item_closing_action || null,
  reserved: !!it.is_reserved,
  // Engagement (défensif : présent sur la plupart des articles wardrobe, mais on
  // ne suppose rien — n'affiché que si c'est bien un nombre). Précieux pour un
  // revendeur : beaucoup de vues sans vente = prix trop haut ; favoris = proche
  // de vendre. Voir badges dans l'onglet Annonces.
  // (9 nov., Julien : « ça met que mes annonces ont zéro vue ») Vinted renvoie `view_count: 0`
  // sur des annonces qui ont 9 ou 10 favoris : ce 0 ne veut pas dire « aucune vue », il veut dire
  // que Vinted ne donne plus le nombre. Pas su ≠ 0 (§5) : un 0 n'est jamais affiché comme un fait.
  views: (Number.isFinite(it.view_count) && it.view_count > 0) ? it.view_count : null,
  favourites: Number.isFinite(it.favourite_count) ? it.favourite_count
            : (Number.isFinite(it.favourites_count) ? it.favourites_count : null),
  // Timestamp de mise en ligne (secondes epoch) si Vinted le fournit -> "âge".
  // Boost en cours (3 octobre) — Vinted l'envoie dans le dressing. TROIS états :
  // `true` boostée · `false` non · `null` pas su (capture ancienne, champ
  // absent) : on n'affiche alors RIEN, jamais un « non boostée » inventé.
  promoted: typeof it.promoted === 'boolean' ? it.promoted : null,
  createdTs: Number.isFinite(it.created_at_ts) ? it.created_at_ts
           : (it.photo?.high_resolution?.timestamp && Number.isFinite(it.photo.high_resolution.timestamp) ? it.photo.high_resolution.timestamp : null),
  // Qualité d'annonce (défensif : selon ce que la penderie renvoie). Nb de photos
  // et longueur de description — null si Vinted ne le fournit pas (on ne signale
  // alors rien, pour éviter les faux positifs).
  // ⚠️ `it.nPhotos` D'ABORD. L'allègement de la moisson (§23) ne garde qu'une
  // photo par annonce : sans ce compteur, TOUTES les annonces moissonnées
  // ressortaient à « 1 seule photo » — 15 points retirés à chacune dans la note
  // d'annonce, et le conseil « ajoute des photos » servi à des annonces qui en
  // ont six. L'extension pose maintenant le vrai nombre.
  photoCount: Number.isFinite(it.nPhotos) ? it.nPhotos
            : (Array.isArray(it.photos) ? it.photos.length : (it.photo ? 1 : null)),
  // ⚠️ Même règle que `photoCount` : l'extension pose l'entier (`descLen`), le
  // texte complet n'est jamais dans la moisson (il pèse — il va au coffre).
  // Sans ça, ce critère était TOUJOURS inconnu et la note d'annonce ne pouvait
  // jamais juger la description.
  descLen: Number.isFinite(it.descLen) ? it.descLen
         : (typeof it.description === 'string' ? it.description.trim().length : null),
  // (9 nov., extension 5.334) Le N° écrit à la fin de la description, LU par
  // l'extension dans le dressing (`numEcrit`, jamais le texte). Une forme inconnue
  // vaut « pas lue » ; un dressing non allégé porte encore le texte : lu ici.
  numEcritDesc: lectureRecue(it.numEcrit) || (typeof it.description === 'string' && it.description.trim() ? lectureRecue(lireNumeroTexte(it.description, 'description')) : null) || undefined,
  // (5 nov., `src/annoncesActions.js`) « En vérification par Vinted » : Vinted
  // envoie `is_processing` et `item_alert_type` dans le dressing (mesuré le 5 nov.
  // sur 2 annonces non allégées). L'extension ne les garde pas encore : absents ⇒
  // `null`, jamais « en vérification » deviné (pas su ≠ oui).
  // (23 déc.) La règle partagée <verification-regle> (src/verificationVinted.js = background.js) ; l'extension 5.748 garde ces champs.
  verifVinted: enVerificationVinted(it) ? (alerteVerifLue(it) || 'processing') : null,
  // Ce que « vérifier avant de publier » peut juger : seulement ce qui a été LU.
  // (revue du 5 nov.) Un `null` du dressing est « pas su » (mesuré : le dressing
  // envoie `color1`/`catalog_id` à null sur des annonces qui en ont) — la règle
  // est `lusDuDressing` (src/annoncesActions.js).
  ...lusDuDressing(it),
}));
const RESA_ATTENTE_MS = 3 * 3600e3;
function numerosReserves(data, maintenant) {
  const out = { cles: new Set(), parItem: {} };
  if (!data || typeof data !== 'object') return out;
  const t = Number(maintenant) || Date.now();
  for (const [n, v] of Object.entries((data.attente && typeof data.attente === 'object') ? data.attente : {})) {
    // 5.356 : une réservation MONTRÉE (peut-être écrite sur un carton) ne redevient jamais libre avec le temps (§5).
    void v; void t; void RESA_ATTENTE_MS;
    { const c = cleNum(n); if (c) out.cles.add(c); }
  }
  for (const [id, v] of Object.entries((data.items && typeof data.items === 'object') ? data.items : {})) {
    const c = cleNum(v && v.numero); if (!c || !/^\d{4,15}$/.test(id)) continue;
    out.cles.add(c); out.parItem[id] = String(v.numero);
  }
  return out;
}
const triPool = (a, b) => (typeof a === 'number' && typeof b === 'number') ? a - b
  : typeof a === 'number' ? -1 : typeof b === 'number' ? 1 : String(a).localeCompare(String(b), 'fr', { numeric: true });
const versionNumerotation = () => { const m = marqueurNumerotation(); const v = m ? Number(m.version) : NaN; return isFinite(v) ? v : null; };
  return { mapWardrobeItem, numerosReserves, cleNum, entreePool, triPool, annoncesANumeroter, tableRecrees, numeroEcritActif, versionNumerotation, photoKey, orderPhoto, passage };
  function passage(donnees) {
    const { listings, listingDates, reservesNum, recreesNum, txnItem, sales, eaMarques, eaMarquesSans, eaCouv, empreintesVinted, venduesVinted, numeros, usedNumeros, saleOv, pairsLost, repubMain, prefNum, garageGrid, extSait } = donnees;
    const garageNums = (()=>{ const s=new Set(); Object.values(garageGrid||{}).forEach(a=>{ if(Array.isArray(a)) a.forEach(v=>{const t=(v||'').trim().toLowerCase(); if(t)s.add(t);}); }); return s; })();
    const takenNums = (() => {
    const taken = new Set();
    usedNumeros.forEach(x=>{const n=parseInt(String(x),10);if(!isNaN(n))taken.add(n);});
    Object.values(numeros).forEach(e=>{const n=parseInt(String(e&&e.numero),10);if(!isNaN(n))taken.add(n);});
    Object.values(saleOv).forEach(e=>{const n=parseInt(String(e&&e.numero),10);if(!isNaN(n))taken.add(n);});
    // Ce qui est en ligne / au garage reste pris quoi qu'il arrive.
    for (const it of (listings.items||[])) { const n=parseInt(String(numeros[it.id]?.numero),10); if(!isNaN(n)) taken.add(n); }
    garageNums.forEach(g=>{ const n=parseInt(String(g),10); if(!isNaN(n)) taken.add(n); });
    if (reservesNum) reservesNum.cles.forEach((c) => { const n = /^\d+$/.test(c) ? Number(c) : NaN; if (!isNaN(n)) taken.add(n); });
    return taken;
  })();
    const takenCles = (() => {
    const t = new Set(); const add = (v) => { const c = cleNum(v); if (c) t.add(c); };
    usedNumeros.forEach(add);
    Object.values(numeros).forEach(e => add(e && e.numero));
    Object.values(saleOv).forEach(e => add(e && e.numero));
    garageNums.forEach(add);
    if (reservesNum) reservesNum.cles.forEach((c) => t.add(c));
    return t;
  })();
    const repubMainEff = (() => {
    if (!eaMarques) return repubMain;
    const uidDe = new Map();
    for (const it of Array.isArray(listings.items) ? listings.items : []) if (it && it.id != null && it._acc) uidDe.set(String(it.id), String(it._acc.vinted_user_id || ''));
    const lM = liensParMarque(repubMain, { marques: eaMarques, compteDe: (id) => uidDe.get(String(id)) || '', fiches: load('vrm_fiches_neuves', {}) || {} });
    return suivisAvecMarques(repubMain, lM);
  })();
    const recreesEff = (() => {
    const pres = new Set();
    for (const l of [listings.masquees, listings.aConfirmer, listings.brouillons]) if (Array.isArray(l)) for (const it of l) if (it && it.id != null) pres.add(String(it.id));
    return fusionLiensRecrees(recreesNum, liensRepubMain(repubMainEff, { presentes: pres, dejaRecrees: recreesNum || {} }));
  })();
    const masqueesSurEtagere = (() => masqueesPresentes(listings.masquees, numeros, pairsLost))();
    const numVentesParIdentite = (() => {
    const parItem = {}, parPhoto = {}, litige = new Set();
    // (16 déc., <pourquoi-regle>) la raison de CE N° de vente : 'email' quand il ne vient QUE de la marque lue sur la photo de
    // son e-mail (le serveur l'a écrite : `_numeroMarque`) ; sinon l'annonce de la vente (identifiant) ou sa photo.
    const parItemPar = {}, parPhotoPar = {};
    for (const o of (sales.items || [])) {
      const tid = o && o.transaction_id != null ? String(o.transaction_id) : null;
      if (!tid) continue;
      const n = String(((saleOv[tid] || {}).numero) || '').trim();
      if (!n) continue;
      const item = txnItem[tid];
      if (item) { parItem[String(item)] = n; parItemPar[String(item)] = 'annonce'; }
      const pk = photoKey(orderPhoto(o));
      const parMarqueEmail = !!(o._venteEmail && o._numeroMarque && cleNum(o._numeroMarque) === cleNum(n));
      if (pk) { if (parPhoto[pk] && parPhoto[pk] !== n) litige.add(pk); else { parPhoto[pk] = n; parPhotoPar[pk] = parMarqueEmail ? 'email' : 'photo'; } }
    }
    litige.forEach(k => { delete parPhoto[k]; delete parPhotoPar[k]; });
    return { parItem, parPhoto, parItemPar, parPhotoPar };
  })();
    const items = annoncesANumeroter(listings.items, masqueesSurEtagere);
    const taken = new Set(takenNums);
    // Index des paires déjà numérotées, UNIQUEMENT PAR PHOTO (fiable, unique par
    // paire). On NE réutilise PAS par titre : deux paires différentes (ex. sur deux
    // comptes) peuvent avoir le même titre → ça mélangerait leurs numéros.
    // (4 déc.) Deux fiches à la même photo exacte et aux N° DIFFÉRENTS : la photo est ambiguë
    // (comme `numerosByPhoto`) — elle ne donne AUCUN N°, et l'annonce n'en reçoit pas de neuf
    // (le carton porte l'un des deux : mieux vaut un blanc qu'un faux, §5).
    const byPhoto = {}; const byPhotoDup = new Set();
    for (const k in numeros) {
      const e = numeros[k]; if (!e || !String(e.numero || '').trim()) continue;
      // Un numéro d'archive ne se redonne jamais par une photo (Julien, 10 octobre).
      if (!numeroReprenable(e.numero)) continue;
      const pk = entryPhotoKey(e); if (!pk) continue;
      if (byPhoto[pk]) { if (cleNum(byPhoto[pk]) !== cleNum(e.numero)) byPhotoDup.add(pk); }
      else byPhoto[pk] = String(e.numero);
    }
    byPhotoDup.forEach((pk) => { delete byPhoto[pk]; });
    const nextNum = { ...numeros };
    // ⚠️ Le pool garde AUSSI les numéros à lettres (B125) : avant, cette ligne
    //    ne gardait que les entiers et la réécriture plus bas les EFFAÇAIT.
    const nextUsed = new Set(usedNumeros.map(entreePool).filter(x => x != null));
    const takenK = new Set(takenCles);
    ajouterNumerosHorsEcran(taken, takenK);   // (2 nov.) les N° donnés aux annonces Vestiaire
    let changed = false;
    // ⚠️ (12 nov., intégration) DEUX ÉCRANS MONTÉS ENSEMBLE (Ventes porte « À expédier » en tête depuis
    //    revue-colis) : chacun a son état. Le second numérotait la MÊME annonce une 2e fois (N°7 puis N°8,
    //    banc achats-sourcing) et réécrivait le pool sans le N°7. On reprend d'abord ce que l'APPAREIL a
    //    déjà rangé : une annonce numérotée par l'autre écran garde SON numéro, et son N° reste au pool.
    //    Rien n'est écrit pour ça seul (`changed` intact) : l'état de CET écran peut être en retard d'un geste.
    {
      const ranges = load('vinted_annonce_numeros', {}) || {};
      for (const it of items) {
        const r = ranges[it.id], c = nextNum[it.id];
        if (r && String(r.numero || '').trim() && !(c && String(c.numero || '').trim())) nextNum[it.id] = { ...(c || {}), ...r };
      }
      for (const x of (load('vinted_used_numeros', []) || [])) { const ep = entreePool(x); if (ep != null) nextUsed.add(ep); }
    }
    // (29 nov., src/enAttente.js) Les fiches ouvertes, SES réponses, les références écrites deux fois (aucune n'est prise).
    // Hors du bloc <numerotation-passage> (exécuté tel quel par les audits) : le bloc l'appelle s'il existe.
    const eaOuvertes = fichesOuvertesEA(load(CLE_FICHES_EA, {}) || {}), eaReponses = lireObjet(CLE_REPONSES_EA);
    const eaOrigines = originesRepriseEA(eaOuvertes, cleNum);
    const eaEnDouble = clesLuesEnDouble(items.map((x) => lectureEcriteVinted(x)));
    const eaPrises = new Set(Object.values(nextNum).map((e) => e && e.enAttente && e.enAttente.fiche).filter(Boolean).map(String));
    for (const e of Object.values(saleOv || {})) if (e && e.enAttente && e.enAttente.fiche) eaPrises.add(String(e.enAttente.fiche));
    // (22 déc., filigrane-reconnu — src/republierMain.js `attenteRepubEchue`) L'extension de CE navigateur sait-elle lire la marque
    // d'une NOUVELLE annonce (5.735 `marquesrelevees`) ? Non ou pas su ⇒ la nouvelle d'un suivi attend jusqu'à 72 h, pas 24.
    const lectureMarquesOk = typeof extSait === 'function' && extSait('marquesrelevees') === 'ok';
    // (14 déc., filigrane-dossiers) SES « Ce n'est pas la même paire » et les N° déjà vus sur une annonce (src/reconnu/regle.js).
    const reconnuRefus = lireObjet(CLE_REFUS_RC);
    const eaDejaVus = new Set(Object.values(nextNum).map((e) => e && cleNum(e.numero)).filter(Boolean));
    const eaConflits = [];
    const conflitRC = (it, d) => ({ id: String(it.id), uid: String(it._acc?.vinted_user_id ?? ''), numero: d.fiche ? String(d.fiche.numero) : '', fiche: d.fiche ? String(d.fiche.id) : '', titre: it.title || '', photo: it.photo || null });
    const decisionAnnonceEA = (it, fiches, presents) => {
      if (!eaOuvertes.length) return { action: 'aucune' };
      const uid = String(it._acc?.vinted_user_id ?? '');
      // (29 nov., en-attente-3) L'annonce d'origine d'une reprise (restée sur le compte bloqué) ne compte pas pour SON N°.
      const porte = (k) => [...presents].some((pid) => pid !== String(it.id) && fiches[pid] && cleNum(fiches[pid].numero) === k && eaOrigines[pid] !== k);
      let identite = identiteEnAttente({ itemId: it.id, lecture: it.numEcritDesc, codePhoto: (eaMarques && eaMarques[String(it.id)]) || (typeof eaCouv !== 'undefined' && eaCouv[String(it.id)] && eaCouv[String(it.id)].code) || '', ouvertes: eaOuvertes, enDouble: eaEnDouble, porteAilleurs: porte, cle: cleNum });
      // (14 déc., filigrane-dossiers) SON « Ce n'est pas la même paire » (src/reconnu/regle.js) : la marque ne relie plus CETTE annonce à CE dossier.
      if (identite && identite.fiche && refuseePourRC(reconnuRefus, it.id, identite.fiche.id)) identite = null;
      const libres = eaOuvertes.filter((f) => !eaPrises.has(String(f.id)) && !porte(cleNum(f.numero)));
      const candidats = identite ? [] : candidatsEnAttente({ cible: { creeMs: dateMiseEnLigneMs(it, listingDates), uid, marqueArticle: it.brand || '', empreintes: empreintesDe(empRep(uid, it.id)) }, ouvertes: libres, prises: eaPrises });
      // (11 déc., studio-photo) Ses photos pas encore lues alors qu'un dossier FILIGRANÉ l'attend peut-être : « pas su », aucun N° à ce passage.
      // (14 déc., filigrane-dossiers) Aussi un dossier marqué dont l'annonce a DISPARU : sa republication peut venir de n'importe quel compte.
      const repub = republiablesRC(eaOuvertes, { porte, vendu: (k) => Object.values(saleOv || {}).some((o) => o && cleNum(o.numero) === k), dejaVus: eaDejaVus, cle: cleNum });
      const lire = !identite && attendLectureEA({ cible: { creeMs: dateMiseEnLigneMs(it, listingDates), uid }, ouvertes: [...libres, ...eaOuvertes.filter((f) => repub.has(String(f.id)) && !libres.includes(f))], republiables: repub, lecture: (eaMarquesSans && eaMarquesSans.has(String(it.id))) || (typeof eaCouv !== 'undefined' && eaCouv[String(it.id)] && eaCouv[String(it.id)].etat === 'autre') ? 'sans' : undefined });
      return decisionEnAttente({ identite, candidats, reponse: eaReponses[cibleAnnonceEA(it.id)], ouvertes: libres, porteAilleurs: porte, cle: cleNum, lire });
    };
    const eaAttente = [], eaReconnues = [];
    // (src/sansFiligrane.js) SES réponses d'avant le 17 déc. à l'ancienne question (« oui, le 300 ») : SA saisie, jamais écrasée.
    const sfReponses = typeof CLE_SANS_FILIGRANE !== 'undefined' ? lireObjet(CLE_SANS_FILIGRANE) : {};
    // (24 déc., src/etiquetage/modeles.js) SON MODÈLE de numérotation (pour les N° NEUFS seulement : un N° donné ne change jamais) et
    // le DÉPART : les articles déjà là à l'arrivée attendent SON « Oui » (« Tu veux commencer avec l'étiquetage VRM ? ») ; ceux publiés
    // après reçoivent leur N° tout seuls. Le modèle « simple » (et l'ancienne lettre) garde `prochainLibre` tel quel.
    // Un audit qui exécute ce passage sans ces règles (typeof) garde la numérotation de toujours.
    const modeleNum = typeof lireModele === 'function' ? lireModele(load(CLE_MODELE, null), prefNum) : null;
    const departNum = typeof CLE_DEPART !== 'undefined' ? load(CLE_DEPART, null) : null;
    // « Aucun N° jamais donné » se juge UNE fois, avant le passage (un N° posé pendant le passage ne libère pas les autres).
    const poolVideDepart = nextUsed.size === 0 && taken.size === 0 && !Object.values(nextNum).some((e) => e && String(e.numero || '').trim());
    const retenuDepartAnnonce = typeof retenuDepart !== 'function' ? null : (it) => retenuDepart({ depart: departNum, poolVide: poolVideDepart, creeMs: dateMiseEnLigneMs(it, listingDates) });
    const neufSelonModele = !modeleNum ? null : (it, { taken, takenK, nextUsed, nextNum }) => {
      if (modeleNum.id === 'simple' || (modeleNum.id === 'lettre' && !modeleNum.choisi)) return prochainLibre(taken, takenK, prefNum);
      const pris = new Set(takenK); for (const n of taken) pris.add(String(n)); for (const x of nextUsed) pris.add(cleNum(x));
      for (const e of Object.values(nextNum)) if (e && String(e.numero || '').trim()) pris.add(cleNum(e.numero));
      const r = numeroNeuf({ modele: modeleNum, article: { uid: String(it._acc?.vinted_user_id ?? ''), famille: familleArticle({ titre: it.title, taille: it.size, marque: it.brand }).famille }, pris, archive: archiveNumeros() || 'B' });
      if (r.refus) return prochainLibre(taken, takenK, prefNum);   // préfixe refusé (archive) : la série de toujours, jamais un N° faux
      takenK.add(r.cle); if (/^\d+$/.test(r.cle)) taken.add(Number(r.cle));
      return r.numero;
    };
    // (15 nov., src/numerosNouvelles.js) <numerotation-passage> — `scripts/audit-numeros-nouvelles.cjs`
    // EXÉCUTE ce bloc tel quel (de cette balise à la balise fermante) : ne pas renommer ses variables.
    const nouveauxNum = [];
    // (30 déc., src/numerosAccord.js) Les N° NEUFS que VRM PROPOSE (rien d'écrit) : SON « Accepter » les donne.
    const propositionsNum = [];
    // (14 déc., src/numeroPartout.js) UNE QUESTION D'IDENTITÉ GARDE 24 h, PAS PLUS : passé 24 h depuis la mise en ligne (ou
    // sans date), l'annonce qui attendait SA réponse ou une lecture reçoit son N° neuf — aucune annonce n'attend sans N°.
    const echuQ = (it) => typeof questionEchue === 'function' && questionEchue(dateMiseEnLigneMs(it, listingDates));
    // (22 déc., filigrane-reconnu) La nouvelle d'une republication à la main : 24 h si la marque PEUT être lue, sinon 72 h (pas su).
    const echuRM = (it) => (typeof attenteRepubEchue === 'function'
      ? attenteRepubEchue({ creeMs: dateMiseEnLigneMs(it, listingDates), lecturePossible: typeof lectureMarquesOk === 'undefined' ? true : !!lectureMarquesOk })
      : echuQ(it));
    // (15 nov., src/republieTelephone.js) <republie-telephone> LE DERNIER RECOURS AVANT UN N° NEUF : une annonce
    // du MÊME compte a disparu récemment (vue en ligne, absente de la lecture complète, ni vendue, ni remplacée,
    // ni sortie) ⇒ la nouvelle attend la comparaison des photos (24 h au plus) ; même photo ⇒ PROPOSÉE (son clic) ;
    // la photo que VRM a FABRIQUÉE pour un N° (registre `vrm_photos_vrm`, seuil sûr) ⇒ ce N° repris, dit une fois.
    const reconnusNum = [], republieAttente = [], republiePropositions = [];
    // (16 déc., repub-reconnu) Les nouvelles d'une republication à la main reconnues par leur marque, et l'ancienne « encore en
    // ligne » : true seulement si la lecture COMPLÈTE de son compte (<enligne-regle>, < 24 h) la montre ; false si cette lecture
    // prouve qu'elle n'y est plus ; null « pas su ».
    const repubReconnus = [];
    // (20 déc., repub-reconnu-20dec — src/filigraneAttente.js) CE QUE LA NUMÉROTATION TIENT, dit sur la rangée de la nouvelle annonce :
    // « Filigrane pas encore lu », « N° 12 · ancienne en ligne », « N° 12 reconnu » — jamais une rangée muette.
    const filigraneEtats = {};
    // (16 déc., src/reconnu/pourquoi.js <pourquoi-regle>) CE QUI A RELIÉ L'ANNONCE À SON N° : écrit sur sa fiche (`relie`), ICI, par
    // l'identité qui pose le N° — jamais re-devinée ensuite (le robot de la page et la fiche du N° la disent telle quelle).
    const tRC = (par) => (typeof traceRC === 'function' && par ? traceRC(par) : {});
    const parEA = (p) => (p === 'marque' ? 'filigrane' : p === 'lien' ? 'annonce' : p === 'reference' ? 'reference' : p === 'toucher' ? 'toi' : '');
    const enLigneRC = (id) => {
      const x = (listings.items || []).find((y) => y && String(y.id) === String(id));
      if (x) return lectureCompleteAnnonce(x, listings) ? true : null;
      const sv = typeof repubMainEff !== 'undefined' && repubMainEff ? repubMainEff[String(id)] : null;
      return sv && lectureCompleteAnnonce({ _acc: { vinted_user_id: String(sv.uid || '') } }, listings) ? false : null;
    };
    const presentsRep = new Set([...items, ...(listings.aConfirmer || []), ...(listings.brouillons || [])].map((x) => String(x && x.id)));
    const vusRep = lireObjet(VUS_EN_LIGNE), decisionsRep = lireObjet(CYCLE_DECISIONS);
    const registreRep = lireObjet(CLE_PHOTOS_VRM), memRep = lireObjet(CLE_EMPREINTES_FICHES), reponsesRep = lireObjet(CLE_REPUB_REPONSES), attenteRep = lireObjet(CLE_REPUB_ATTENTE);
    const remplaceesRep = new Set(Object.values(recreesEff || {}).map(String));
    // (30 déc., banc annonces-actions M) Pour l'attente d'une nouvelle (<repub-main-attente>), un suivi n'est « déjà remplacé » que par une
    // AUTRE annonce : remplacé par CELLE-CI (le lien que SA marque vient de faire, ancienne encore en ligne), il la retient — sinon la
    // marque lue avant le départ de l'ancienne donnait un N° neuf (52) et la reprise ne rendait jamais le sien (42). Table { nouvelle: ancienne }.
    const remplaceesHorsDe = (id) => new Set(Object.entries(recreesEff || {}).filter(([n]) => String(n) !== String(id)).map(([, a]) => String(a)));
    const numVenduRep = (k) => Object.values(saleOv || {}).some((o) => o && cleNum(o.numero) === k);
    const empRep = (uid, id) => { const e = empreintesVinted && empreintesVinted[`vinted:${uid}`]; return (e && e[String(id)]) || null; };
    const disparuesRep = {};
    const disparuesDe = (uid) => {
      if (!disparuesRep[uid]) disparuesRep[uid] = disparuesDuCompte({ uid, fiches: nextNum, presentes: presentsRep, vus: vusRep, lu: (listings.lues || {})[uid],
        vendue: (id, f) => !!numVentesParIdentite.parItem[id] || !!(venduesVinted && venduesVinted.has(id)) || numVenduRep(cleNum(f.numero)),
        remplacees: remplaceesRep, sortie: (id) => annonceDeclareePartie(id, nextNum, pairsLost) || ['vendu-main', 'separe'].includes((decisionsRep[id] || {}).choix),
        reprenable: (n) => !!numeroReprenable(n) }).map((d) => ({ ...d, hexes: (memRep[d.id] && Array.isArray(memRep[d.id].h) && memRep[d.id].h.length) ? memRep[d.id].h : empreintesDe(empRep(uid, d.id)) }));
      return disparuesRep[uid];
    };
    const republieDe = (it) => {
      const uid = String(it._acc?.vinted_user_id ?? '');
      return decisionRepublie({ id: it.id, creee: dateMiseEnLigneMs(it, listingDates), hexes: [...empreintesDe(empRep(uid, it.id)), ...(typeof eaCouv !== 'undefined' && eaCouv[String(it.id)] && eaCouv[String(it.id)].hex ? [eaCouv[String(it.id)].hex] : [])], disparues: disparuesDe(uid), registre: registreRep, reponse: reponsesRep[String(it.id)], depuis: attenteRep[String(it.id)],
        sourcePresente: (src) => presentsRep.has(String(src)),
        numeroPresentAilleurs: (k) => [...presentsRep].some((pid) => pid !== String(it.id) && nextNum[pid] && cleNum(nextNum[pid].numero) === k),
        numeroVendu: numVenduRep, ficheDe: (src) => nextNum[src] || null, cle: cleNum });
    };
    // </republie-telephone>
    // La paire REPUBLIÉE reprend le numéro de l'annonce qu'elle remplace (et
    // une annonce renumérotée automatiquement par erreur le retrouve).
    if (recreesEff) {
      const reprises = repriseNumerosRecreation({
        // (6 nov., vague 2 · point 1) Une vente annulée avant l'envoi dont le N° est posé
        // sur la VENTE (aucune fiche sous l'annonce fermée) : la reprise lit l'ancienne
        // fiche par `numeros[ancienId]` — elle lui est prêtée ici, en lecture seulement
        // (src/annuleesChezToi.js ; un N° d'archive jamais).
        // (22 déc., filigrane-reconnu) Un N° déjà posé n'est plus changé par un lien que la seule MARQUE dérive : SON toucher décide
        // (<marque-tardive> plus bas) ; l'extension et SON clic restent des identités prouvées.
        enLigneIds: items.map((x) => x.id), numeros: { ...fichesAnciennesAnnulees(repubMain, nextNum, { reprenable: numeroReprenable }), ...nextNum },
        recrees: typeof reprisesSansToucher === 'function' ? reprisesSansToucher(recreesEff, { suivisBruts: repubMain || {}, recreesExt: (typeof recreesNum !== 'undefined' && recreesNum) || {}, numeros: nextNum }) : recreesEff,
        reprenable: numeroReprenable, cle: cleNum,
        numeroVente: (nid) => { const n = nextNum[nid] && nextNum[nid].numero; return !!numVentesParIdentite.parItem[String(nid)] || (n != null && Object.values(saleOv).some((o) => o && cleNum(o.numero) === cleNum(n))); },
      });
      for (const nid of Object.keys(reprises)) {
        { const sv0 = typeof repubMainEff !== 'undefined' && repubMainEff && recreesEff[nid] != null ? repubMainEff[String(recreesEff[nid])] : null;
          nextNum[nid] = { ...reprises[nid], ...tRC(sv0 && sv0.par === 'marque' ? 'filigrane' : 'reprise') }; }
        changed = true;
        // (16 déc., repub-reconnu) La nouvelle d'une republication à la main reliée PAR SA MARQUE reprend SON N° : « N° 12 reconnu »
        // (une fois ; l'ancienne n'est plus là, sinon la reprise n'aurait pas eu lieu — rien à avertir).
        if (typeof idReconnuRC === 'function' && typeof repubMainEff !== 'undefined' && repubMainEff) {
          const ancRC = recreesEff[nid] != null ? String(recreesEff[nid]) : '';   // la table de reprise : { nouvelle: ancienne }
          const sRC = ancRC ? repubMainEff[ancRC] : null;
          const itRC = items.find((x) => String(x.id) === String(nid));
          if (sRC && sRC.par === 'marque' && String(sRC.nouvelId || '') === String(nid) && itRC && reprises[nid] && String(reprises[nid].numero || '').trim()) {
            const idRC = idReconnuRC(nid, reprises[nid].numero, cleNum);
            repubReconnus.push({ id: idRC, idReconnu: idRC, item: String(nid), uid: String(itRC._acc?.vinted_user_id ?? ''), numero: String(reprises[nid].numero), par: 'repub', ancien: '', titre: itRC.title || '', photo: itRC.photo || null });
          }
        }
      }
    }
    // (22 déc., filigrane-reconnu — src/repriseNumero.js `reprisesRecouvertes`) <reprise-recouverte> Une fiche reprise par identité
    // (`recreeDe`) qui porte de nouveau le N° neuf qu'elle avait rendu (`numeroRendu.de`) : une copie plus ancienne l'a recouvert ;
    // la reprise gagne, le N° neuf brûlé ne revient jamais.
    if (typeof reprisesRecouvertes === 'function') {
      const rec = reprisesRecouvertes({ enLigneIds: items.map((x) => x.id), numeros: nextNum, reprenable: numeroReprenable, cle: cleNum,
        numeroVente: (nid, n) => !!numVentesParIdentite.parItem[String(nid)] || Object.values(saleOv).some((o) => o && cleNum(o.numero) === cleNum(n)) });
      for (const nid of Object.keys(rec)) { nextNum[nid] = rec[nid]; changed = true; }
    }
    // </reprise-recouverte>
    // (26 déc., lot ro-relier) Le lien d'achat suit la republication même quand le N° ne suit pas (N° posé à la main sur la nouvelle,
    // ancien N° d'archive) : par la même identité (la nouvelle remplace l'ancienne), jamais par-dessus un prix saisi ou un « Délier ».
    if (typeof liensRepublies === 'function' && recreesEff) {
      const lr = liensRepublies({ recrees: recreesEff, numeros: nextNum, enLigneIds: items.map((x) => x.id) });
      for (const nid of Object.keys(lr)) { nextNum[nid] = { ...nextNum[nid], ...lr[nid] }; changed = true; }
    }
    // Dans l'ORDRE DE MISE EN LIGNE (1, 2, 3… comme il les reposte), par la même
    // date que celle qui décide si l'annonce se numérote.
    const sorted = [...items].sort((a, b) => (dateMiseEnLigneMs(a, listingDates) || 0) - (dateMiseEnLigneMs(b, listingDates) || 0));
    const ecritOn = numeroEcritActif();
    // (14 nov., idée d'accueil 134) « J'AI DÉJÀ MES N° SUR MES CARTONS » (src/accueilReste/cartonsNumeros.js) :
    // un compte SANS AUCUN N° encore (pool, fiches, ventes), qui n'a jamais dit qui numérote, et dont des
    // annonces sans N° portent un N° écrit lisible ⇒ AUCUN N° neuf tant qu'il n'a pas répondu (Ma journée
    // lui montre les N° lus). Ses identités (vente de la même annonce, même photo) restent prises.
    const lecturesSansNum = sorted.filter((it) => !String((nextNum[it.id] || {}).numero || '').trim() && annonceNumerotable(it, listingDates)).map((it) => lectureEcriteVinted(it));
    const retenueCartons = retenirNumerosNeufs({ reglage: load(CLE_NUMERO_ECRIT, null), poolVide: nextUsed.size === 0 && taken.size === 0 && !Object.values(nextNum).some((e) => e && String(e.numero || '').trim()), lectures: lecturesSansNum, reprenable: (k) => !!numeroReprenable(k) });
    // §5 : un N° ÉCRIT dans deux annonces ou plus n'est pris pour AUCUNE (deux paires sous un N°,
    // le bloc rouge le montre) ; ni un N° déjà porté par une autre fiche.
    const ecritsEnDouble = ecritOn ? clesLuesEnDouble(items.map((it) => lectureEcriteVinted(it))) : new Set();
    // (15 nov., src/numerosNouvelles.js) LE N° NEUF, dernier recours : « VRM numérote » et la lecture COMPLÈTE
    // du compte de l'annonce (règle <enligne-regle>, `complets[uid]`). Une lecture partielle ⇒ aucun N° neuf.
    // (17 déc., décision de Julien : « N° posé tout seul » — src/sansFiligrane.js) Une annonce lue SANS filigrane (toutes ses
    // photos, prouvé par l'extension) qui aurait reçu un N° NEUF le reçoit, sans rien demander ; seule SA réponse d'avant (un N°
    // qu'il avait dit, encore libre) passe devant. Rend { action: 'neuf' | 'poser', numero, sans }.
    const sansFiligraneDe = typeof decisionSansFiligrane !== 'function' ? null : (it) => {
      const sans = !!(eaMarquesSans && eaMarquesSans.has(String(it.id)));
      if (!sans) return { action: 'neuf', sans };
      const pris = (k) => takenK.has(k) || (/^\d+$/.test(k) && taken.has(Number(k))) || nextUsed.has(entreePool(k)) || Object.values(nextNum).some((e) => e && cleNum(e.numero) === k);
      const d = decisionSansFiligrane({ sans: true, reponse: sfReponses[String(it.id)], pris, reprenable: (k) => !!numeroReprenable(k), cle: cleNum });
      if (d.action === 'poser') { takenK.add(cleNum(d.numero)); if (/^\d+$/.test(String(d.numero))) taken.add(Number(d.numero)); }
      return { ...d, sans };
    };
    const neufPermis = (it) => numeroNeufPermis({ mode: ecritOn ? 'moi' : 'vrm', complet: lectureCompleteAnnonce(it, listings) });
    // (24 déc., src/etiquetage/modeles.js) Le modèle de N° et le départ (définis AVANT ce bloc ; absents ⇒ la règle de toujours).
    const neufModele = (it) => (typeof neufSelonModele === 'function' ? neufSelonModele(it, { taken, takenK, nextUsed, nextNum }) : prochainLibre(taken, takenK, prefNum));
    const retenuDepartIci = (it) => typeof retenuDepartAnnonce === 'function' && retenuDepartAnnonce(it, { taken, nextUsed, nextNum });
    for (const it of sorted) {
      const cur = nextNum[it.id];
      const pk = photoKey(it.photo);
      if (cur && String(cur.numero || '').trim()) { // déjà numérotée → on complète juste la clé photo mémorisée si absente
        if (pk && !cur.photoK) { nextNum[it.id] = { ...cur, photoK: pk }; changed = true; }
        // (14 déc., filigrane-dossiers — src/reconnu/regle.js) <reprise-par-marque> LE FILET : un N° NEUF automatique (pas écrit sur
        // le carton, aucune vente, jamais posé à la main) donné AVANT que la marque soit lue ⇒ le N° de SON dossier, une fois lue.
        // Le N° neuf reste brûlé (pool, §5). SON « Ce n'est pas la même paire » ⇒ le lien se défait : un N° NEUF (jamais celui
        // d'une autre paire), à écrire sur son carton ; le N° du dossier reste au dossier.
        if (typeof decisionAnnonceEA === 'function' && typeof reprenableParMarqueRC === 'function') {
          const clesVendues = new Set(Object.values(saleOv || {}).filter(Boolean).map((o) => cleNum(o.numero)));   // (27 déc.) une table, pas toutes les ventes relues pour chaque annonce
          const vendu = (k) => clesVendues.has(k);
          const c2 = nextNum[it.id];
          if (c2.enAttente && c2.enAttente.par === 'marque' && typeof refuseePourRC === 'function' && refuseePourRC(reconnuRefus, it.id, c2.enAttente.fiche) && !vendu(cleNum(c2.numero))) {
            const n2 = typeof neufModele === 'function' ? neufModele(it) : prochainLibre(taken, takenK, prefNum); const at = new Date().toISOString();   // (24 déc.) le N° neuf suit SON modèle
            const { enAttente: _ea, ...reste } = c2; void _ea;
            nextNum[it.id] = marquerNouveau({ ...reste, numero: String(n2), auto: true, numberedAt: at, lienDefait: { de: String(c2.numero), fiche: String(c2.enAttente.fiche), at }, ...tRC('neuf') });
            nouveauxNum.push({ id: String(it.id), numero: String(n2), title: it.title || '', uid: String(it._acc?.vinted_user_id ?? '') });
            { const ep = entreePool(n2); if (ep != null) nextUsed.add(ep); }
            changed = true;
          } else if (reprenableParMarqueRC(c2, { vendu, cle: cleNum }) && typeof eaMarques !== 'undefined' && eaMarques && eaMarques[String(it.id)]) {
            const d2 = decisionAnnonceEA(it, nextNum, presentsRep);
            if (d2 && d2.action === 'relier' && d2.par === 'marque' && cleNum(d2.numero) !== cleNum(c2.numero)) {
              const at = new Date().toISOString();
              const { nouveau: _n, ...reste } = c2; void _n;
              nextNum[it.id] = { ...reste, numero: String(d2.numero), auto: false, enAttente: { fiche: String(d2.fiche.id), par: 'marque', at }, numeroRendu: { de: String(c2.numero), at }, ...tRC('filigrane') };
              eaReconnues.push({ cible: cibleAnnonceEA(it.id), sorte: 'annonce', numero: String(d2.numero), par: 'marque', titre: it.title || '', at, id: String(it.id), uid: String(it._acc?.vinted_user_id ?? ''), photo: it.photo || null, fiche: String(d2.fiche.id) });
              { const ep = entreePool(d2.numero); if (ep != null) nextUsed.add(ep); }
              changed = true;
            }
          }
        }
        // </reprise-par-marque>
        // (22 déc., filigrane-reconnu — src/republierMain.js `marqueTardive`) <marque-tardive> LA MARQUE LUE APRÈS UN N° NEUF : « Cette
        // annonce est la N° X republiée. Remettre le N° X ? » — Ma journée, la feuille des republiées ; SON « Oui » relie (le lien de
        // « Republier à la main ») et la reprise remet le N° ; SON « Non » est gardé. Rien ne change tout seul.
        if (typeof marqueTardiveRM === 'function' && typeof eaMarques !== 'undefined' && eaMarques && eaMarques[String(it.id)]) {
          const c3 = nextNum[it.id];
          const mt = marqueTardiveRM({ itemId: it.id, uid: String(it._acc?.vinted_user_id ?? ''), cur: c3, code: eaMarques[String(it.id)], suivis: repubMain || {}, numeros: nextNum,
            reponse: reponsesRep[String(it.id)], presente: (id) => presentsRep.has(String(id)),
            numeroPresentAilleurs: (k) => [...presentsRep].some((pid) => pid !== String(it.id) && nextNum[pid] && cleNum(nextNum[pid].numero) === k),
            vendu: numVenduRep, reprenable: (n) => !!numeroReprenable(n), cle: cleNum });
          if (mt) republiePropositions.push({ id: String(it.id), titre: it.title || '', photo: it.photo || null, uid: String(it._acc?.vinted_user_id ?? ''), actuel: String(c3.numero),
            candidats: [{ id: mt.ancien, numero: mt.numero, title: mt.titre || ((nextNum[mt.ancien] || {}).title) || '', photo: ((nextNum[mt.ancien] || {}).photo) || null }], raison: 'marque-tardive' });
        }
        // </marque-tardive>
        continue;
      }
      // ⚠️ D'ABORD le numéro déjà écrit sur le carton par une VENTE de cette même
      // paire (voir `numVentesParIdentite` juste au-dessus) : sans ça, une
      // annonce postée depuis le téléphone puis vendue avant d'être captée
      // repartirait sur un numéro neuf alors que sa boîte en porte déjà un.
      // Après la remise à zéro : une annonce d'AVANT la coupure (ou sans date)
      // n'est pas numérotée toute seule — seules les annonces republiées le sont.
      if (!annonceNumerotable(it, listingDates)) continue;   // (14 déc.) toujours vrai : la coupure ne retient plus rien
      // (7 nov., `ecritOn` plus bas) IL NUMÉROTE LUI-MÊME DANS SES ANNONCES (src/numeroEcrit.js) : le N° écrit
      // (fin de la description, titre) est pris pour CETTE annonce ; sinon seules les
      // identités (vente de la même annonce, même photo) — jamais un N° neuf, jamais le N°
      // réservé à côté de « Publier ». Deux numéros écrits, un N° d'archive, ou un N° écrit
      // qui contredit l'identité ⇒ RIEN n'est posé (« à vérifier », son clic choisit).
      let num = numeroReprenable(numVentesParIdentite.parItem[String(it.id)])
             || numeroReprenable(pk && numVentesParIdentite.parPhoto[pk])
             || null;
      // La raison du N° de la VENTE : son annonce (identifiant), ou la photo — et l'e-mail quand la vente ne tient son N° QUE
      // de la marque lue sur la photo de son e-mail (`parItemPar` / `parPhotoPar`, posés avec la vente).
      let numPar = !num ? '' : numeroReprenable(numVentesParIdentite.parItem[String(it.id)])
        ? ((numVentesParIdentite.parItemPar || {})[String(it.id)] || 'annonce') : ((numVentesParIdentite.parPhotoPar || {})[pk] || 'photo');
      if (ecritOn) {
        const dec = decisionEcrite({ lecture: lectureEcriteVinted(it), ident: num || numeroReprenable(pk && byPhoto[pk]) || '', reprenable: (k) => !!numeroReprenable(k) });
        if (!dec) continue;
        const n = dec.numero;
        // (15 nov., <republie-telephone>) Le N° écrit porté par la fiche d'une annonce de CE compte qui vient de DISPARAÎTRE
        // (ni vendue, ni remplacée, ni sortie) : c'est elle, republiée dans l'app Vinted — le N° écrit fait foi, rien demandé.
        const autresN = dec.ecrit ? Object.keys(nextNum).filter((k) => k !== String(it.id) && nextNum[k] && cleNum(nextNum[k].numero) === cleNum(n)) : [];
        const disparuesIds = autresN.length ? new Set(disparuesDe(String(it._acc?.vinted_user_id ?? '')).map((d) => d.id)) : null;
        const republieeEcrite = autresN.length > 0 && autresN.every((k) => disparuesIds.has(String(k)));
        if (dec.ecrit && (ecritsEnDouble.has(cleNum(n)) || (autresN.length && !republieeEcrite))) continue;
        nextNum[it.id] = { ...(republieeEcrite ? { ...ficheEcrite(cur, it, pk, dec), recreeDe: String(autresN[0]), recreeAt: new Date().toISOString(), recreeOrigine: 'numero-ecrit' } : ficheEcrite(cur, it, pk, dec)),
          ...tRC(dec.ecrit ? 'ecrit' : (numPar || 'photo')) };
        { const ep = entreePool(n); if (ep != null) nextUsed.add(ep); }
        if (pk && !byPhoto[pk] && !byPhotoDup.has(pk)) byPhoto[pk] = n;
        changed = true;
        continue;
      }
      // Le numéro AFFICHÉ À CÔTÉ DU BOUTON « Publier » de Vinted pour CETTE
      // annonce (réservé puis lié par l'extension, par son identifiant) : il
      // l'a écrit sur le carton. Seulement s'il n'est pas déjà sur une autre fiche.
      if (!num) { const r = reservesNum.parItem[String(it.id)]; if (r && !Object.keys(nextNum).some((k) => k !== String(it.id) && nextNum[k] && cleNum(nextNum[k].numero) === cleNum(r))) { num = r; numPar = 'annonce'; } }
      // (29 nov., src/enAttente.js) <en-attente-annonce> L'ARTICLE EN ATTENTE : son LIEN (l'identifiant de CETTE annonce,
      // collé après « J'ai posté »), la RÉFÉRENCE « Réf. VRM-N » lue à la fin de SA description, ou la MARQUE lue sur SA
      // photo ⇒ le N° réservé de la fiche (identités). Sans identité : une fiche « postée » plausible (compte, heure,
      // photo, marque) ⇒ AUCUN N° neuf, la proposition attend SON toucher (« C'est celle-ci ? »).
      let eaDec = null;
      if (!num && typeof decisionAnnonceEA === 'function') {
        eaDec = decisionAnnonceEA(it, nextNum, presentsRep);
        if (eaDec.action === 'relier') { num = eaDec.numero; numPar = parEA(eaDec.par); }
      }
      if (!num) { num = numeroReprenable(pk && byPhoto[pk]); if (num) numPar = 'photo'; } // réutilisation par PHOTO (jamais un numéro d'archive)
      if (!num && pk && byPhotoDup.has(pk) && !(eaDec && eaDec.action === 'attendre') && !echuQ(it)) continue;   // (4 déc.) photo ambiguë : aucun des deux N° ; (14 déc.) un N° neuf après 24 h
      if (!num && eaDec && eaDec.action === 'lire' && !echuQ(it)) { filigraneEtats[String(it.id)] = { etat: 'lecture' }; continue; }   // (11 déc.) filigrane pas encore lu : ni N° neuf, ni question (24 h au plus)
      // (14 déc.) Marque d'un dossier déjà sur une AUTRE annonce présente : ni son N°, ni un neuf — un conflit DIT (src/reconnu/).
      if (!num && eaDec && eaDec.conflit && eaDec.porte) { if (typeof eaConflits !== 'undefined') eaConflits.push(conflitRC(it, eaDec)); continue; }
      // (15 déc., numeros-filigrane — src/republierMain.js `attenteRepubMain`) <repub-main-attente> LA NOUVELLE D'UNE REPUBLICATION À
      // LA MAIN : sa marque est celle d'un suivi ouvert (l'ancienne encore là), ou ses photos pas encore lues alors qu'un suivi de CE
      // compte attend sa nouvelle ⇒ ni N° neuf, ni question (24 h au plus) : la reprise lui remet SON N° dès que le lien est fait.
      // Lue en entier SANS marque ⇒ « N° 212 republiée ? » à SON toucher (la question d'une republiée), jamais un N° deviné.
      if (!num && typeof attenteRepubMain === 'function' && typeof repubMainEff !== 'undefined' && !echuRM(it)) {
        const rmA = attenteRepubMain({ itemId: it.id, uid: String(it._acc?.vinted_user_id ?? ''), creeMs: dateMiseEnLigneMs(it, listingDates), code: (eaMarques && eaMarques[String(it.id)]) || '', sans: !!(eaMarquesSans && eaMarquesSans.has(String(it.id))), suivis: repubMainEff, remplacees: remplaceesHorsDe(it.id), reponse: (typeof reponsesRep !== 'undefined' && reponsesRep) ? reponsesRep[String(it.id)] : null });
        if (rmA === 'attendre') {
          // (16 déc., repub-reconnu — src/reconnu/ancienne.js <ancienne-regle>) Sa MARQUE désigne UN suivi : « N° 12 reconnu », dit une
          // fois ; l'ancienne PROUVÉE encore en ligne (lecture complète < 24 h de son compte) ⇒ « L'ancienne annonce est encore en
          // ligne · Supprime-la » avec « Voir l'ancienne ». Pas su ⇒ aucun avertissement. Rien n'est supprimé d'ici (§3).
          const codeRC = (eaMarques && eaMarques[String(it.id)]) || '';
          if (codeRC && typeof aDireRC === 'function') {
            const dRC = aDireRC({ itemId: it.id, uid: String(it._acc?.vinted_user_id ?? ''), code: codeRC, suivis: repubMainEff, fiches: load(CLE_FICHES_EA, {}) || {}, numeros: nextNum, enLigne: enLigneRC, cle: cleNum });
            if (dRC && dRC.par === 'repub') repubReconnus.push({ ...dRC, uidAncien: dRC.ancien ? String(((repubMainEff || {})[dRC.ancien] || {}).uid || '') : '', titre: it.title || '', photo: it.photo || null });
            filigraneEtats[String(it.id)] = dRC && dRC.numero ? (dRC.ancien ? { etat: 'ancienne', numero: dRC.numero, ancien: dRC.ancien } : { etat: 'reconnu', numero: dRC.numero }) : { etat: 'lecture' };
          } else filigraneEtats[String(it.id)] = { etat: 'lecture' };
          continue;
        }
        if (rmA && rmA.action === 'proposer') { republieAttente.push(String(it.id)); republiePropositions.push({ id: String(it.id), titre: it.title || '', photo: it.photo || null, uid: String(it._acc?.vinted_user_id ?? ''), candidats: rmA.candidats, raison: 'repub-main-sans-marque' }); continue; }
      }
      // </repub-main-attente>
      if (!num && eaDec && eaDec.action === 'attendre' && !echuQ(it)) { eaAttente.push({ cible: cibleAnnonceEA(it.id), sorte: 'annonce', id: String(it.id), titre: it.title || '', photo: it.photo || null, uid: String(it._acc?.vinted_user_id ?? ''), marque: it.brand || '', candidats: eaDec.candidats }); continue; }
      // </en-attente-annonce>
      // Prochain numéro = le premier JAMAIS UTILISÉ. `taken` contient tous les
      // numéros déjà donnés (à vie, §5.40) : la séquence monte et ne redescend
      // pas. C'est voulu — elle compte les paires passées, pas le stock.
      // (11 nov.) Hors ligne : jamais un N° neuf (réservé au serveur seul) — l'annonce le reçoit au retour.
      if (!num && horsLigneMaintenant()) continue;
      if (!num && retenueCartons && !echuQ(it)) continue;
      if (!num && retenuDepartIci(it)) continue;   // (24 déc.) déjà là à l'arrivée : SON « Oui » d'abord (src/etiquetage/modeles.js)   // (14 nov., 134) il n'a pas encore dit si ses cartons portent déjà leurs N° (24 h au plus)
      const neuf = !num;
      if (neuf && !neufPermis(it) && !echuQ(it)) continue;   // (14 déc.) lecture partielle : 24 h au plus
      // (15 nov., <republie-telephone>) Avant un N° neuf : republiée dans l'app Vinted ?
      if (neuf) {
        const dr = republieDe(it);
        if ((dr.action === 'attendre' || dr.action === 'proposer') && !echuQ(it)) {
          republieAttente.push(String(it.id));
          if (dr.action === 'proposer') republiePropositions.push({ id: String(it.id), titre: it.title || '', photo: it.photo || null, uid: String(it._acc?.vinted_user_id ?? ''), candidats: dr.candidats, raison: dr.raison });
          continue;
        }
        if (dr.action === 'reprendre') {
          const at = new Date().toISOString();
          nextNum[it.id] = { ...(cur || {}), numero: String(dr.numero), title: it.title, photo: it.photo || null, photoK: pk || (cur && cur.photoK) || null, price: it.price ?? null, size: it.size ?? (cur && cur.size) ?? null, accountId: it._acc?.vinted_user_id, numberedAt: at, auto: true, recreeDe: String(dr.source), recreeAt: at, recreeOrigine: 'photo-vrm' };
          nextNum[it.id] = { ...nextNum[it.id], ...tRC('photo') };   // la photo que VRM a fabriquée pour ce N° (registre)
          reconnusNum.push({ id: String(it.id), numero: String(dr.numero), title: it.title || '', photo: it.photo || null });
          { const ep = entreePool(dr.numero); if (ep != null) nextUsed.add(ep); }
          changed = true;
          continue;
        }
      }
      // <sans-filigrane> PUBLIÉE SANS LE FILIGRANE VRM (17 déc., « N° posé tout seul ») : le N° neuf, ou SA saisie d'avant.
      let choisiSF = false, sansSF = false;
      if (neuf && typeof sansFiligraneDe === 'function') {
        const dsf = sansFiligraneDe(it);
        sansSF = !!dsf.sans;
        if (dsf.action === 'poser') { num = dsf.numero; choisiSF = true; }
      }
      // </sans-filigrane>
      // <numeros-accord> (30 déc., décision de Julien — src/numerosAccord.js) UN N° NEUF n'est donné que s'il a choisi « Toujours accepter
      // les numéros de VRM », ou s'il a accepté CE N° pour CETTE annonce ; sinon VRM le PROPOSE (rien n'est écrit ; le N° est tenu pour
      // ce passage seulement : deux propositions, deux N°). Les N° d'IDENTITÉ (ci-dessus) et SA saisie ne passent pas ici.
      if (!num && !choisiSF && !(eaDec && eaDec.action === 'relier') && typeof decisionNeufAccord === 'function') {
        const nP = neufModele(it);
        // SON « Oui » au départ (« Numéroter mes N articles », src/etiquetage/modeles.js) EST son accord pour les articles déjà là ce jour-là.
        const ouiDepart = (() => { const d = departNum && typeof departNum === 'object' ? departNum : null; if (!d || d.choix !== 'oui') return false; const arr = Date.parse(d.arrivee || d.at || ''), t = Number(dateMiseEnLigneMs(it, listingDates)); return Number.isFinite(arr) && Number.isFinite(t) && t > 0 && t <= arr; })();
        if (!ouiDepart && decisionNeufAccord({ accord: load(CLE_ACCORD_NUM, null), id: it.id, numero: nP, cle: cleNum }) !== 'donner') { propositionsNum.push({ id: String(it.id), numero: String(nP), titre: it.title || '', photo: it.photo || null, uid: String(it._acc?.vinted_user_id ?? '') }); continue; }
        num = nP;
      }
      // </numeros-accord>
      if (!num) num = neufModele(it);
      nextNum[it.id] = { ...(cur || {}), numero: String(num), title: it.title, photo: it.photo || null, photoK: pk || (cur && cur.photoK) || null, price: it.price ?? null, size: it.size ?? (cur && cur.size) ?? null, accountId: it._acc?.vinted_user_id, numberedAt: (cur && cur.numberedAt) || new Date().toISOString(), auto: true };
      if (eaDec && eaDec.action === 'relier' && cleNum(num) === cleNum(eaDec.numero)) { const at = new Date().toISOString(); nextNum[it.id] = { ...nextNum[it.id], auto: false, enAttente: { fiche: String(eaDec.fiche.id), par: eaDec.par, at },
        // (29 nov., en-attente-3) La reprise d'une annonce d'un compte bloqué EST sa recréation (identité de la fiche) : le
        // même carton, jamais renuméroté (`doublonsAReattribuer` épargne une annonce et sa recréation).
        ...(eaDec.fiche.reprise && eaDec.fiche.reprise.itemId ? { recreeDe: String(eaDec.fiche.reprise.itemId) } : {}) }; eaReconnues.push({ cible: cibleAnnonceEA(it.id), sorte: 'annonce', numero: String(num), par: eaDec.par, titre: it.title || '', at, id: String(it.id), uid: String(it._acc?.vinted_user_id ?? ''), photo: it.photo || null, fiche: String(eaDec.fiche.id) }); }
      // Un N° NEUF est « à écrire sur son carton » jusqu'à « C'est écrit » ; l'appareil qui l'a donné le dit.
      if (choisiSF) nextNum[it.id] = { ...nextNum[it.id], auto: false, manuelAt: new Date().toISOString(), sansFiligrane: true };
      // Posé tout seul : jamais repris ensuite par une marque (src/reconnu/regle.js `reprenableParMarque`) — un N° posé ne change plus.
      else if (sansSF) nextNum[it.id] = { ...nextNum[it.id], sansFiligrane: true };
      nextNum[it.id] = { ...nextNum[it.id], ...tRC(choisiSF ? 'toi' : neuf ? 'neuf' : numPar) };
      if (neuf && !choisiSF) { nextNum[it.id] = marquerNouveau(nextNum[it.id]); nouveauxNum.push({ id: String(it.id), numero: String(num), title: it.title || '', uid: String(it._acc?.vinted_user_id ?? '') }); }
      { const ep = entreePool(num); if (ep != null) nextUsed.add(ep); }
      if (pk && !byPhoto[pk] && !byPhotoDup.has(pk)) byPhoto[pk] = String(num);
      changed = true;
    }
    return { fiches: nextNum, pool: [...nextUsed], nouveaux: nouveauxNum, propositions: typeof propositionsNum === 'undefined' ? [] : propositionsNum, prisAvant: { nums: takenNums, cles: takenCles }, attente: { republiee: republieAttente, enAttente: eaAttente.map((x) => x.id), filigrane: Object.keys(filigraneEtats), conflits: eaConflits.map((x) => x.id) }, items };
  }
}
