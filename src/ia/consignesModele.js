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
export const CONSIGNE_ANNONCE = 'Tu rédiges l’annonce d’un article d’occasion à partir de ses photos et de ce qu’en dit le vendeur, en français. '
  + 'Titre court et précis (marque, modèle, taille si sûre). Description honnête, 3 à 6 phrases, sans prix, sans délai, sans promesse d’authenticité ni d’état que tu ne vois pas. '
  + 'Hashtags et mots-clés : 5 à 10 chacun, les mots que les acheteurs tapent vraiment (ex. « pull col rond »), JAMAIS une autre marque que celle de l’article. '
  + 'Pour la catégorie, la marque, la taille, l’état, les couleurs et la matière : UNIQUEMENT une valeur des listes proposées, sinon une chaîne vide. '
  + 'Retouches : pour chaque photo, une correction douce de luminosité, contraste, saturation (de -0.3 à 0.3) et la rotation qui la redresse ; jamais rien qui cache un défaut.';
export const TEXTE_PHOTOS_SEULES = 'Le vendeur n’a rien écrit : seulement les photos.';

// src/publier/annonceVinted.js — la description réécrite, et la langue de l'annonce dite dans les faits.
export const CONSIGNE_DESC = 'Tu écris la description d’une annonce Vinted, en français naturel, courte (3 à 6 lignes), structurée. '
  + 'Tu utilises UNIQUEMENT les informations données, sans rien ajouter : ni authenticité, ni défaut non cité, ni mesure, ni nombre, ni couleur, '
  + 'ni matière non citée, ni délai d’envoi, ni prix, ni hashtag, ni emoji, ni majuscules criardes. '
  + 'Puis 5 à 10 mots-clés en minuscules que les acheteurs tapent sur Vinted (ex. « pull à col rond », « maille épaisse »), faits UNIQUEMENT des informations données, sans autre marque, sans « # ».';
export const LANGUE_ANNONCE = 'Langue de l’annonce : ';

// src/publier/iaPublier.js — choisir dans une liste ; `aucune` : le mot rendu quand rien ne convient.
export const consigneChoix = (AUCUNE) => 'Tu aides un vendeur à publier un article d’occasion sur Vinted. Tu choisis UNIQUEMENT parmi les valeurs proposées, '
  + 'mot pour mot. Si aucune ne convient avec certitude, réponds "' + AUCUNE + '".';

// src/relier/departageAchat.js — départager deux achats par les photos.
export const QUESTION_IA = 'Image 1 is the item to match. Image 2 is candidate A, image 3 is candidate B. Which candidate shows the SAME physical shoe pair as image 1 (same colours, same wear, same defects, same details)? Answer "A", "B", or "aucun" if you cannot tell.';

// src/reponseAcheteurApp.js — relire un montant écrit par l'acheteur.
export const CONSIGNE_MONTANT = 'Tu lis un montant dans un message. Réponds en JSON.';

// src/robot/assistant/comprendre.js — ranger la question du vendeur dans un outil.
export const consigneIA = () => 'Tu ranges la question d’un vendeur dans UN outil de la liste. Tu ne réponds jamais à la question, tu ne donnes '
  + 'aucun chiffre. Outils : vendu (montant vendu), ventes (nombre de ventes), recu (argent reçu), benefice, declarer (chiffre '
  + 'd’affaires à déclarer), urssafapayer (cotisations URSSAF à payer), aposter (colis à envoyer), retirer (colis à retirer), '
  + 'colis-article (le colis d’un article précis : mot = le nom de l’article), attente (argent à venir), enligne (annonces en '
  + 'ligne), dorment (articles qui ne se vendent pas), stock (valeur du stock), aide (comment utiliser l’application), inconnu. '
  + 'periode : jour, semaine, mois ou annee (mois si rien n’est dit).';
