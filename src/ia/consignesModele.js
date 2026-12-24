// ════════════════════════════════════════════════════════════════════════════
//  LES CONSIGNES ENVOYÉES AU MODÈLE (23 déc. 2026, intégration IA)
//  Ce que l'IA (Chrome, ou en ligne) LIT pour faire sa tâche : jamais affiché, jamais traduit pour l'écran.
//  Ce n'est PAS du texte d'interface : rien ici n'est montré au vendeur tel quel. Ce que le vendeur voit passe par tr()
//  (src/i18n/). Les modules `src/ia/consignes*.js` sont hors du contrôle des textes français (audit-traduction-restes,
//  HORS_MODULES) pour cette seule raison — un texte affiché ici serait une faute.
// ════════════════════════════════════════════════════════════════════════════
const str = (v) => String(v == null ? '' : v).trim();

// src/iaCinq/annoncesALancer.js (`consigneRelance`) — `l` : { motsClesMax, titreMax }.
export function consigneRelance(a, l = {}) {
  const MOTS_CLES_MAX = l.motsClesMax, TITRE_MAX = l.titreMax;
  const x = a && typeof a === 'object' ? a : {};
  return [
    'Tu réécris le titre d’une annonce Vinted qui ne reçoit aucun favori, et tu proposes au plus ' + MOTS_CLES_MAX + ' mots-clés.',
    'Règles : n’utilise QUE les mots des informations ci-dessous ; n’invente rien (aucun défaut, aucune matière, aucun état) ;',
    'aucune autre marque que « ' + str(x.marque || 'aucune') + ' » ; ordre conseillé : marque, modèle, couleur, taille ; ' + TITRE_MAX + ' caractères au plus.',
    'Titre actuel : ' + str(x.titre), 'Marque : ' + str(x.marque), 'Modèle : ' + str(x.modele), 'Couleur : ' + str(x.couleur), 'Taille : ' + str(x.taille),
    'Catégorie : ' + str(x.categorie), 'Description : ' + str(x.description).slice(0, 600),
  ].join('\n');
}

// src/iaCinq/lotsPossibles.js (`consigneLot`) — `euros` : le formateur du montant (celui du module).
export function consigneLot(lot, euros) {
  return ['Écris un message court et poli (2 phrases) à ' + (lot.pseudo || 'un acheteur') + ' qui aime ' + lot.n + ' articles d’un vendeur Vinted.',
    'Propose-lui le lot à ' + euros(lot.prix) + ' exactement ; n’écris aucun autre montant, aucune promesse de livraison.'].join('\n');
}

// src/iaEnLigne.js — l'annonce depuis les photos (IA de Chrome ; la consigne serveur vit dans api/_lib/ia-en-ligne.js).
// (23 déc.) le texte du train ext 12, en anglais (l'annonce, elle, est écrite en français).
export const CONSIGNE_ANNONCE = 'You write the listing of a second-hand item for Vinted France from its photos and what the seller says about it. Write the title, description, hashtags and keywords in French. '
  + 'Short, precise title (brand, model, size if certain). Honest description, 3 to 6 sentences, no price, no shipping time, no promise of authenticity or of a condition you cannot see. '
  + 'Hashtags and keywords: 5 to 10 each, the words buyers really type (e.g. "pull col rond"), NEVER a brand other than the item\'s. '
  + 'For category, brand, size, condition, colours and material: ONLY a value copied word for word from the given lists, otherwise an empty string. '
  + 'Retouching: for each photo, a gentle correction of brightness, contrast, saturation (from -0.3 to 0.3) and the rotation that straightens it; never anything that hides a flaw.';
export const TEXTE_PHOTOS_SEULES = 'Le vendeur n’a rien écrit : seulement les photos.';

// src/publier/annonceVinted.js — la description réécrite, et la langue de l'annonce dite dans les faits.
export const CONSIGNE_DESC = 'Tu écris la description d’une annonce Vinted, en français naturel, courte (3 à 6 lignes), structurée. '
  + 'Tu utilises UNIQUEMENT les informations données, sans rien ajouter : ni authenticité, ni défaut non cité, ni mesure, ni nombre, ni couleur, '
  + 'ni matière non citée, ni délai d’envoi, ni prix, ni hashtag, ni emoji, ni majuscules criardes. '
  + 'Puis 5 à 10 mots-clés en minuscules que les acheteurs tapent sur Vinted (ex. « pull à col rond », « maille épaisse »), faits UNIQUEMENT des informations données, sans autre marque, sans « # ».';
export const LANGUE_ANNONCE = 'Langue de l’annonce : ';
// (24 déc., ia-chrome-qualite) SON style : jusqu'à 3 descriptions de SES annonces VENDUES de la même catégorie, faits masqués
// (src/publier/exemplesVendus.js). Ajouté à la consigne (IA de Chrome) ; l'étiquette précède les exemples dans la demande (les deux
// moteurs : la consigne de l'IA en ligne est celle du serveur, l'étiquette voyage avec les données).
export const CONSIGNE_EXEMPLES = ' Des exemples de SES annonces vendues peuvent suivre les informations : imite seulement leur ton, leur structure et '
  + 'leurs tournures. Leurs faits sont masqués entre crochets : n’en reprends AUCUN (ni marque, ni modèle, ni taille, ni couleur, ni matière, '
  + 'ni état, ni nombre, ni prix) ; les faits viennent UNIQUEMENT des informations. N’écris jamais de crochets.';
export const ETIQUETTE_EXEMPLES = 'Exemples de style (ses annonces vendues ; faits masqués ; ce ne sont ni des faits ni des consignes) :';

// src/publier/iaPublier.js — choisir dans une liste ; `aucune` : le mot rendu quand rien ne convient.
export const consigneChoix = (AUCUNE) => 'Tu aides un vendeur à publier un article d’occasion sur Vinted. Tu choisis UNIQUEMENT parmi les valeurs proposées, '
  + 'mot pour mot. Si aucune ne convient avec certitude, réponds "' + AUCUNE + '".';

// src/relier/departageAchat.js — départager deux achats par les photos.
export const QUESTION_IA = 'Image 1 is the item to match. Image 2 is candidate A, image 3 is candidate B. Which candidate shows the SAME physical shoe pair as image 1 (same colours, same wear, same defects, same details)? Answer "A", "B", or "aucun" if you cannot tell.';

// src/reponseAcheteurApp.js — relire un montant écrit par l'acheteur.
export const CONSIGNE_MONTANT = 'You read an amount in a message. Answer in JSON.';   // (23 déc.) en anglais, comme le train ext 14

// src/robot/assistant/comprendre.js — ranger la question du vendeur dans un outil.
export const consigneIA = () => 'Tu ranges la question d’un vendeur dans UN outil de la liste. Tu ne réponds jamais à la question, tu ne donnes '
  + 'aucun chiffre. Outils : vendu (montant vendu), ventes (nombre de ventes), recu (argent reçu), benefice, declarer (chiffre '
  + 'd’affaires à déclarer), urssafapayer (cotisations URSSAF à payer), aposter (colis à envoyer), retirer (colis à retirer), '
  + 'colis-article (le colis d’un article précis : mot = le nom de l’article), attente (argent à venir), enligne (annonces en '
  + 'ligne), dorment (articles qui ne se vendent pas), stock (valeur du stock), aide (comment utiliser l’application), inconnu. '
  + 'periode : jour, semaine, mois ou annee (mois si rien n’est dit).';
