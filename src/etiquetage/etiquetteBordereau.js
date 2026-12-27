// ── CE QUI S'ÉCRIT SUR LE BORDEREAU, DEMANDÉ PAR L'EXTENSION (26 déc. 2026) ─────────────────────────────────────────
// Julien (26 déc.) : la première fois qu'il imprime, l'extension demande ce qu'on écrit (le titre, les derniers mots, SON
// numéro, rien), avec un aperçu ; ensuite c'est retenu. « Numéro automatique par VRM » : à partir de 19,99 €.
// Aucun second réglage : le choix EST `vrm_tampons` (src/impression/tampons.js, partagé avec l'app) — ce fichier ne fait que
// traduire « un choix » en cases et en règle, et l'inverse. Pur (audit-bordereau-extension l'exécute) ; empaqueté dans
// l'extension par scripts/recopier-gardes-extension.cjs.
// ⚠️ L'annonce est donnée par l'appelant, trouvée par IDENTIFIANT (jamais un titre qui ressemble) ; pas lue ⇒ le titre de la
// vente, et c'est dit (`repli`). Sans rien à écrire, le bordereau sort tel quel.
import { reglageTampons, aEcrire, avecEtiquetage, avecCasesEtiquetage, texteDuCartouche, etiquetageDe, titreCourt, MOTS_SKU } from '../impression/tampons.js';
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
export function texteEtiquette(brut, { vente = {}, annonce = null, numeroVrm = '', ranges = null, reglageNumero = null, site = 'vinted', support = 'a4', vrmPermis = false } = {}) {
  const { choix } = choixEtiquette(brut, support);
  const net = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  const titreVente = net(vente && vente.titre), titre = net(annonce && annonce.titre) || titreVente;
  const description = annonce && typeof annonce.description === 'string' ? annonce.description : undefined;
  const auTitre = (repli) => ({ choix, grand: titreCourt(titreVente || titre, MAX_LIGNE), petit: '', repli });
  if (choix === 'rien') return { choix, grand: '', petit: '', repli: '' };
  if (choix === 'titre') return { choix, grand: titreCourt(titre, MAX_LIGNE), petit: '', repli: annonce ? '' : 'annonce-pas-lue' };
  const r = reglageTampons(brut), c = support === 'th' ? r.th : r.a4;
  if (choix === 'vrm') {
    if (!vrmPermis) return auTitre('offre');
    const n = net(numeroVrm);
    if (!n) return auTitre('numero-vrm-absent');
    const t = texteDuCartouche({ ...c, taille: false }, { numero: n, titre: titreCourt(titre, MAX_LIGNE) });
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
  if (!sku || sku.etat !== 'lu') return auTitre('annonce-pas-lue');
  return { choix, grand: sku.sku, petit: '', repli: choix === 'mots_titre' && !annonce ? 'annonce-pas-lue' : '' };
}
