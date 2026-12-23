// ════════════════════════════════════════════════════════════════════════════
//  LE VOCABULAIRE QUE L'IA ET LES RÈGLES LISENT OU ÉCRIVENT DANS L'ANNONCE (23 déc. 2026, intégration IA)
//  Les façons de dire un état, les mots d'une question, les mots-clés de Vinted : comparés au texte de l'acheteur ou
//  du vendeur, ou écrits dans l'annonce (en français : la langue de Vinted.fr), jamais affichés comme interface.
//  Ce n'est PAS du texte d'interface : rien ici n'est montré au vendeur tel quel. Ce que le vendeur voit passe par tr()
//  (src/i18n/). Les modules `src/ia/consignes*.js` sont hors du contrôle des textes français (audit-traduction-restes,
//  HORS_MODULES) pour cette seule raison — un texte affiché ici serait une faute.
// ════════════════════════════════════════════════════════════════════════════
// src/publier/annonceVinted.js — les mots d'état d'une description (le contrôle).
export const MOTS_ETAT = ['neuf avec etiquette', 'neuf sans etiquette', 'tres bon etat', 'bon etat', 'satisfaisant', 'etat neuf', 'comme neuf', 'jamais porte', 'jamais portee', 'jamais portes', 'parfait etat', 'impeccable', 'neuf', 'neuve'];

// src/publier/annonceVinted.js — les détails qu'une photo peut montrer (liste fermée).
export const DETAILS_VUS = Object.freeze(['col rond', 'col v', 'col roulé', 'col montant', 'capuche', 'zippé', 'boutonné', 'manches longues', 'manches courtes',
  'sans manches', 'oversize', 'coupe droite', 'coupe slim', 'coupe large', 'taille haute', 'maille épaisse', 'maille fine', 'côtelé', 'matelassé', 'imprimé',
  'rayé', 'à carreaux', 'uni', 'brodé', 'logo brodé', 'vintage', 'montante', 'basse', 'à lacets', 'à scratch', 'semelle épaisse', 'plateforme', 'à talon', 'délavé']);

// src/publier/annonceVinted.js — les mots-clés d'un article neuf.
export const MOT_CLE_NEUF_ETIQUETTE = ' neuf avec étiquette';
export const MOT_CLE_NEUF = ' neuf';

// src/publier/dictee.js — les façons de DIRE un état (fr, en, es, it, de) ⇒ la valeur de Vinted.
export const ETATS_DITS = [
  ['neuf avec etiquette', 'Neuf avec étiquette'], ['new with tags', 'Neuf avec étiquette'], ['nuevo con etiqueta', 'Neuf avec étiquette'], ['nuovo con cartellino', 'Neuf avec étiquette'], ['neu mit etikett', 'Neuf avec étiquette'],
  ['neuf sans etiquette', 'Neuf sans étiquette'], ['new without tags', 'Neuf sans étiquette'], ['nuevo sin etiqueta', 'Neuf sans étiquette'], ['nuovo senza cartellino', 'Neuf sans étiquette'], ['neu ohne etikett', 'Neuf sans étiquette'],
  ['tres bon etat', 'Très bon état'], ['very good condition', 'Très bon état'], ['muy buen estado', 'Très bon état'], ['ottime condizioni', 'Très bon état'], ['sehr gut', 'Très bon état'],
  ['bon etat', 'Bon état'], ['good condition', 'Bon état'], ['buen estado', 'Bon état'], ['buone condizioni', 'Bon état'], ['guter zustand', 'Bon état'],
  ['satisfaisant', 'Satisfaisant'], ['satisfactory', 'Satisfaisant'], ['satisfactorio', 'Satisfaisant'], ['discrete condizioni', 'Satisfaisant'], ['zufriedenstellend', 'Satisfaisant'],
  ['comme neuf', 'Très bon état'], ['jamais porte', 'Neuf sans étiquette'],
];

// src/robot/assistant/comprendre.js — les mots d'une question du vendeur, par outil.
export const REGLES_MOTS = [
  ['declarer', ['declarer', 'declaration', 'chiffre d affaires', 'ca declare', 'declare', 'tax', 'impots', 'dichiarare', 'declarar', 'steuer']],
  ['urssafapayer', ['urssaf', 'cotisation', 'cotisations', 'je dois', 'dois payer', 'a payer']],
  ['colis-article', ['colis de', 'colis du', 'colis des', 'colis pour', 'ou en est', 'where is', 'donde esta', 'dov e', 'wo ist']],
  ['retirer', ['retirer', 'a retirer', 'point relais', 'recuperer', 'pick up', 'pickup', 'abholen', 'ritirare', 'recoger']],
  ['aposter', ['envoyer', 'a envoyer', 'expedier', 'a poster', 'poster', 'deposer', 'colis', 'bordereau', 'bordereaux', 'ship', 'parcel', 'envio', 'spedire', 'versenden', 'paket']],
  ['benefice', ['benefice', 'marge', 'j ai gagne', 'combien gagne', 'combien j ai gagne', 'gagne ce mois', 'profit', 'beneficio', 'guadagno', 'gewinn']],
  ['recu', ['recu', 'verse', 'versement', 'versements', 'vire', 'virement', 'paye moi', 'received', 'recibido', 'ricevuto', 'erhalten']],
  ['attente', ['a venir', 'en attente', 'on me doit', 'me doivent', 'pending', 'pendiente', 'in arrivo', 'ausstehend']],
  ['dorment', ['dorment', 'dort', 'qui dorment', 'pas vendu', 'invendu', 'invendus', 'sleeping', 'unsold', 'sin vender', 'invenduti', 'unverkauft']],
  ['stock', ['valeur du stock', 'stock', 'inventaire', 'inventory', 'inventario', 'lager']],
  ['enligne', ['en ligne', 'annonces', 'online', 'listings', 'anuncios', 'annunci', 'anzeigen']],
  ['ventes', ['combien de ventes', 'nombre de ventes', 'how many sales', 'cuantas ventas', 'quante vendite', 'wie viele verkaufe']],
  ['vendu', ['vendu', 'vendus', 'vente', 'ventes', 'chiffre', 'sold', 'sales', 'vendido', 'venduto', 'verkauft']],
];

// src/robot/assistant/comprendre.js — les mots d'une période (`periodeDe`).
export const MOTS_PERIODE = Object.freeze({
  jour: ['aujourd hui', 'aujourdhui', 'ce jour', 'today', 'hoy', 'oggi', 'heute'],
  semaine: ['semaine', 'week', 'semana', 'settimana', 'woche'],
  annee: ['annee', 'cette annee', 'an', 'year', 'ano', 'anno', 'jahr'],
});
