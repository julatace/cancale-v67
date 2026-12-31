// ── CE QUI S'ÉCRIT SUR LE BORDEREAU, DEMANDÉ PAR L'EXTENSION (26 déc. 2026) ─────────────────────────────────────────
// Julien (26 déc.) : la première fois qu'il imprime, l'extension demande ce qu'on écrit (le titre, les derniers mots, SON
// numéro, rien), avec un aperçu ; ensuite c'est retenu. « Numéro automatique par VRM » : à partir de 19,99 €.
// Aucun second réglage : le choix EST `vrm_tampons` (src/impression/tampons.js, partagé avec l'app) — ce fichier ne fait que
// traduire « un choix » en cases et en règle, et l'inverse. Pur (audit-bordereau-extension l'exécute) ; empaqueté dans
// l'extension par scripts/recopier-gardes-extension.cjs.
// ⚠️ L'annonce est donnée par l'appelant, trouvée par IDENTIFIANT (jamais un titre qui ressemble) ; pas lue ⇒ le titre de la
// vente, et c'est dit (`repli`). Sans rien à écrire, le bordereau sort tel quel.
import { reglageTampons, aEcrire, avecEtiquetage, avecCasesEtiquetage, texteDuCartouche, etiquetageDe, titreCourt, etiquetteSansNum, MOTS_SKU } from '../impression/tampons.js';
import { motsTamponRetour } from '../impression/retoursLot.js';
import { numeroDuVendeur, valeurValide, cleAnnonceVendeur } from './numeroVendeur.js';

export const CHOIX_ETIQUETTE = Object.freeze(['titre', 'mots_titre', 'mots_desc', 'numero', 'rien', 'vrm']);
const REGLES_NUMERO = ['numero', 'titre', 'description', 'prefixe'];   // celles de l'app : toutes « mon numéro »
const MAX_LIGNE = 60;

// Le choix lu dans le réglage partagé. `vu` : la question a déjà été posée.
export function choixEtiquette(brut, support = 'a4') {
  const r = reglageTampons(brut), c = support === 'th' ? r.th : r.a4, e = r.etiquetage;
  const choix = c.sku ? (REGLES_NUMERO.includes(e.regle) ? 'numero' : e.regle) : c.num ? 'vrm' : c.titre ? 'titre' : 'rien';
  return { choix, mots: e.mots, vu: e.vu === true };
}
// SON toucher ⇒ le réglage complet à ranger (tout le reste du réglage est gardé). Choix inconnu ⇒ null.
export function avecChoixEtiquette(brut, choix, mots) {
  if (!CHOIX_ETIQUETTE.includes(choix)) return null;
  let r = reglageTampons(brut);
  const n = Number(mots), regle = choix === 'numero' ? (REGLES_NUMERO.includes(r.etiquetage.regle) && r.a4.sku ? r.etiquetage.regle : 'numero') : /^mots_/.test(choix) ? choix : r.etiquetage.regle;
  r = avecEtiquetage(r, { regle, vu: true, ...(Number.isInteger(n) && n >= MOTS_SKU.min && n <= MOTS_SKU.max ? { mots: n } : {}) });
  r = avecCasesEtiquetage(r, { num: choix === 'vrm', sku: choix === 'numero' || /^mots_/.test(choix), titre: choix === 'titre' || choix === 'vrm' });
  return aEcrire(r);
}

// LE TEXTE D'UN BORDEREAU. `vente` : { titre } ; `annonce` : { titre, description, id } ou null (pas lue) ;
// `numeroVrm` : le N° de VRM de CETTE annonce ; `ranges` : `vrm_numeros_vendeur` ; `reglageNumero` : `vrm_numero_vendeur`.
// Rend { choix, grand, petit, repli } — `repli` : pourquoi ce n'est pas ce qu'il a choisi (annonce-pas-lue · numero-pas-trouve ·
// numero-ambigu · numero-vrm-absent · offre · ''). Rien à écrire ⇒ grand et petit vides.
// (28 déc., lot tampon — Julien : « l'extension, il n'y a pas de tamponnage […] dans l'application, il y a ») LE N° DE VRM
// s'écrit COMME DANS L'APP (src/ecrans/Impression.js `poserBordereau`, src/abonnement/numerosOffre.js `numeroDuTampon`) :
//   · offre qui donne les N° de VRM (19,99 € et plus) et N° connu par IDENTITÉ ⇒ « N° 124 » et le titre ;
//     pas de N° sûr ⇒ « <titre> · N° ? » (`sansNum(titre)`, le libellé traduit de l'app, `etiquetteSansNum`) — jamais deviné ;
//   · offre sans N° de VRM (9,99 €) ⇒ SON numéro écrit dans SON annonce (`numeroEcrit` : SA règle `vrm_numero_ecrit`,
//     `lireNumeroEcrit`), sinon le TITRE seul — jamais « N° ? », jamais un N° du pool ;
//   · offre PAS LUE (`offreLue: false`) ⇒ le titre seul et c'est dit (`repli: 'offre-pas-lue'`) : rien d'inventé.
// (31 déc., v18-tampon — Julien, Elite : « pour les abonnements premium il y a les numéros normalement ») « Les derniers mots »
// (du titre, de la description) avec une offre qui donne les N° de VRM : le N° est écrit QUAND MÊME, comme le moteur de l'app
// (`poserBordereau` pose num:true), SES mots à côté — l'aperçu et la question « N° à vérifier » voient le N° qui sera imprimé.
// Sans N° sûr : « <titre> · N° ? », jamais deviné. (« Mon numéro » reste à part : l'app peut imprimer SON numéro à la place,
// `vrm_numero_vendeur.imprimer`.) À 9,99 € rien ne change : SES mots, jamais le N° de VRM.
export function texteEtiquette(brut, o = {}) {
  const choix0 = choixEtiquette(brut, o.support || 'a4').choix;
  if (!o.vrmPermis || !/^mots_/.test(choix0)) return texteEtiquetteSeul(brut, o);
  const sien = texteEtiquetteSeul(brut, { ...o, vrmPermis: false });
  const n = String(o.numeroVrm == null ? '' : o.numeroVrm).replace(/\s+/g, ' ').trim();
  if (n) return { choix: 'vrm', grand: `N° ${n}`, petit: sien.repli ? '' : sien.grand, repli: '' };
  const tv = String((o.vente && o.vente.titre) || (o.annonce && o.annonce.titre) || '').replace(/\s+/g, ' ').trim();
  const q = etiquetteSansNum(tv, { avec: typeof o.sansNum === 'function' ? o.sansNum : null, seul: typeof o.sansNum === 'function' ? o.sansNum('') : '' });
  return q ? { choix: 'vrm', grand: q, petit: '', repli: 'numero-vrm-absent' } : { choix: 'vrm', grand: titreCourt(tv, MAX_LIGNE), petit: '', repli: 'numero-vrm-absent' };
}
function texteEtiquetteSeul(brut, { vente = {}, annonce = null, numeroVrm = '', ranges = null, reglageNumero = null, site = 'vinted', support = 'a4', vrmPermis = false, offreLue = true, numeroEcrit = '', sansNum = null } = {}) {
  // (30 déc., v18-tampon) Une offre qui donne les N° de VRM écrit TOUJOURS le N° (src/ecrans/Impression.js `poserBordereau`) :
  // « Le titre » ou « Rien » rangés dans `vrm_tampons` n'enlèvent plus le N° de l'article (Julien, Elite : « je n'ai plus les numéros »).
  const choix0 = choixEtiquette(brut, support).choix, choix = vrmPermis && (choix0 === 'titre' || choix0 === 'rien') ? 'vrm' : choix0;
  const net = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  const titreVente = net(vente && vente.titre), titre = net(annonce && annonce.titre) || titreVente;
  const description = annonce && typeof annonce.description === 'string' ? annonce.description : undefined;
  const auTitre = (repli) => ({ choix, grand: titreCourt(titreVente || titre, MAX_LIGNE), petit: '', repli });
  if (choix === 'rien') return { choix, grand: '', petit: '', repli: '' };
  if (choix === 'titre') return { choix, grand: titreCourt(titre, MAX_LIGNE), petit: '', repli: annonce ? '' : 'annonce-pas-lue' };
  const r = reglageTampons(brut), c = support === 'th' ? r.th : r.a4;
  if (choix === 'vrm') {
    if (!vrmPermis && offreLue === false) return auTitre('offre-pas-lue');
    const n = net(vrmPermis ? numeroVrm : numeroEcrit);
    if (!n && !vrmPermis) return auTitre('offre');
    if (!n) {
      const q = etiquetteSansNum(titreVente || titre, { avec: typeof sansNum === 'function' ? sansNum : null, seul: typeof sansNum === 'function' ? sansNum('') : '' });
      return q ? { choix, grand: q, petit: '', repli: 'numero-vrm-absent' } : auTitre('numero-vrm-absent');
    }
    const t = texteDuCartouche({ ...c, num: true, taille: false }, { numero: n, titre: titreCourt(titre, MAX_LIGNE) });   // (30 déc.) le N° toujours écrit
    return { choix, grand: `N° ${t.numero}`, petit: t.titre || '', repli: '' };
  }
  if (choix === 'numero') {
    const k = annonce && annonce.id ? cleAnnonceVendeur(site, annonce.id) : null, e = k && ranges && typeof ranges === 'object' ? ranges[k] : null;
    const l = e && valeurValide(String(e.valeur || '')) ? { etat: 'lu', valeur: String(e.valeur) } : numeroDuVendeur({ titre, description }, reglageNumero);
    if (l.etat === 'lu') return { choix, grand: l.valeur, petit: titreCourt(titre, MAX_LIGNE), repli: '' };
    if (l.etat === 'question') return auTitre('numero-ambigu');
    // Pas reconnu ⇒ la règle réglée dans l'app (fin du titre, de la description, préfixe) essaie, puis le titre.
    const sku = etiquetageDe(r, c, { titre, description });
    if (sku && sku.etat === 'lu') return { choix, grand: sku.sku, petit: titreCourt(titre, MAX_LIGNE), repli: '' };
    return auTitre(sku && sku.raison === 'ambigu' ? 'numero-ambigu' : description === undefined ? 'annonce-pas-lue' : 'numero-pas-trouve');
  }
  const sku = etiquetageDe(r, c, { titre, description });
  // (29 déc., revue colis) Annonce LUE mais rien trouvé (description vide ou trop courte) : « n° pas trouvé », pas « pas lue ».
  if (!sku || sku.etat !== 'lu') return auTitre(sku && sku.raison === 'ambigu' ? 'numero-ambigu' : (annonce ? 'numero-pas-trouve' : 'annonce-pas-lue'));
  return { choix, grand: sku.sku, petit: '', repli: choix === 'mots_titre' && !annonce ? 'annonce-pas-lue' : '' };
}

// (28 déc., lot tampon) LE BORDEREAU DE RETOUR d'un achat, comme l'app (`cartoucheTampon`, retour) : « RETOUR » en grand, cerné,
// le N° de l'article relié à CET achat (`numerosParAchat`, par SON n° de transaction) selon la MÊME porte de l'offre que les
// ventes, le titre, « Achat renvoyé · pas une vente ». Quel que soit le réglage des ventes (« Rien » compris), comme l'app.
// `t(cle)` : les mots de l'app (impr.retour.pdfHaut / pdfBas). Rend { lignes, cadre: true, repli }.
export function texteRetour({ num = '', titre = '', vrmPermis = false, offreLue = true, numeroEcrit = '' } = {}, t = null) {
  const net = (x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
  const n = vrmPermis ? net(num) : offreLue === false ? '' : net(numeroEcrit);
  const m = motsTamponRetour({ num: n }, t), tt = titreCourt(net(titre), MAX_LIGNE);
  const repli = !vrmPermis && offreLue === false ? 'offre-pas-lue' : '';
  return { lignes: [{ t: m.haut, g: true, k: 'tres' }, ...(m.num ? [{ t: m.num, g: true, k: 'grand' }] : []), ...(tt ? [{ t: tt, g: false, k: 'petit' }] : []), { t: m.bas, g: true, k: 'petit' }], cadre: true, repli, grand: m.haut };
}
