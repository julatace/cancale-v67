// ════════════════════════════════════════════════════════════════════════════
//  LES MESSAGES ENVOYÉS À UN ACHETEUR (23 déc. 2026, intégration IA)
//  Écrits dans la langue de l'ACHETEUR (celle de l'annonce), jamais dans celle de l'écran du vendeur : ce n'est pas tr().
//  Ce n'est PAS du texte d'interface : rien ici n'est montré au vendeur tel quel. Ce que le vendeur voit passe par tr()
//  (src/i18n/). Les modules `src/ia/consignes*.js` sont hors du contrôle des textes français (audit-traduction-restes,
//  HORS_MODULES) pour cette seule raison — un texte affiché ici serait une faute.
// ════════════════════════════════════════════════════════════════════════════
// src/iaCinq/lotsPossibles.js — le message d'un lot (repli quand le vendeur n'a pas posé le sien).
export const MODELE_LOT = 'Bonjour {pseudo}, tu aimes {n} de mes articles : je te les laisse en lot à {prix}. Dis-moi si ça te va !';

// src/iaConseils/litige.js — le brouillon d'une réponse à un litige, langue par langue.
export const TEXTES_LITIGE = {
  fr: {
    salut: { tu: 'Bonjour,', vous: 'Bonjour,' },
    merci: { tu: 'Merci pour ton message, je comprends ta déception et je veux régler ça calmement avec toi.', vous: 'Merci pour votre message, je comprends votre déception et je souhaite régler cela calmement avec vous.' },
    faits: { tu: 'Voici ce que je peux montrer :', vous: 'Voici ce que je peux montrer :' },
    titre: 'Article : « {titre} ».', description: 'Description de l’annonce : « {description} ».', aucunDefaut: 'Aucun défaut n’était déclaré dans l’annonce.',
    defauts: 'Défauts déclarés dans l’annonce : {defauts}.', photos: 'Les photos de l’annonce sont jointes ({n}).', suivi: 'Numéro de suivi : {numero}.',
    depot: 'Colis déposé le {date}.', livraison: 'Colis livré le {date}.',
    suite: { tu: 'Peux-tu m’envoyer des photos de ce que tu constates ? On trouvera une solution par la plateforme.', vous: 'Pouvez-vous m’envoyer des photos de ce que vous constatez ? Nous trouverons une solution par la plateforme.' },
    fin: { tu: 'Bonne journée', vous: 'Bonne journée' },
  },
  en: {
    salut: { tu: 'Hello,', vous: 'Hello,' }, merci: { tu: 'Thank you for your message. I understand your disappointment and I want to settle this calmly with you.', vous: 'Thank you for your message. I understand your disappointment and I want to settle this calmly with you.' },
    faits: { tu: 'Here is what I can show:', vous: 'Here is what I can show:' }, titre: 'Item: “{titre}”.', description: 'Listing description: “{description}”.', aucunDefaut: 'No defect was declared in the listing.',
    defauts: 'Defects declared in the listing: {defauts}.', photos: 'The listing photos are attached ({n}).', suivi: 'Tracking number: {numero}.', depot: 'Parcel dropped off on {date}.', livraison: 'Parcel delivered on {date}.',
    suite: { tu: 'Could you send me photos of what you see? We will find a solution through the platform.', vous: 'Could you send me photos of what you see? We will find a solution through the platform.' }, fin: { tu: 'Have a nice day', vous: 'Have a nice day' },
  },
  es: {
    salut: { tu: 'Hola,', vous: 'Hola,' }, merci: { tu: 'Gracias por tu mensaje, entiendo tu decepción y quiero resolverlo con calma contigo.', vous: 'Gracias por su mensaje, entiendo su decepción y quiero resolverlo con calma con usted.' },
    faits: { tu: 'Esto es lo que puedo mostrar:', vous: 'Esto es lo que puedo mostrar:' }, titre: 'Artículo: «{titre}».', description: 'Descripción del anuncio: «{description}».', aucunDefaut: 'No se declaró ningún defecto en el anuncio.',
    defauts: 'Defectos declarados en el anuncio: {defauts}.', photos: 'Adjunto las fotos del anuncio ({n}).', suivi: 'Número de seguimiento: {numero}.', depot: 'Paquete depositado el {date}.', livraison: 'Paquete entregado el {date}.',
    suite: { tu: '¿Puedes enviarme fotos de lo que ves? Encontraremos una solución a través de la plataforma.', vous: '¿Puede enviarme fotos de lo que ve? Encontraremos una solución a través de la plataforma.' }, fin: { tu: 'Buen día', vous: 'Buen día' },
  },
  it: {
    salut: { tu: 'Ciao,', vous: 'Buongiorno,' }, merci: { tu: 'Grazie per il messaggio, capisco la tua delusione e voglio risolvere con calma insieme a te.', vous: 'Grazie per il messaggio, capisco la sua delusione e desidero risolvere con calma insieme a lei.' },
    faits: { tu: 'Ecco cosa posso mostrare:', vous: 'Ecco cosa posso mostrare:' }, titre: 'Articolo: «{titre}».', description: 'Descrizione dell’annuncio: «{description}».', aucunDefaut: 'Nell’annuncio non era dichiarato alcun difetto.',
    defauts: 'Difetti dichiarati nell’annuncio: {defauts}.', photos: 'Allego le foto dell’annuncio ({n}).', suivi: 'Numero di tracciamento: {numero}.', depot: 'Pacco spedito il {date}.', livraison: 'Pacco recapitato il {date}.',
    suite: { tu: 'Puoi mandarmi delle foto di ciò che vedi? Troveremo una soluzione tramite la piattaforma.', vous: 'Può mandarmi delle foto di ciò che vede? Troveremo una soluzione tramite la piattaforma.' }, fin: { tu: 'Buona giornata', vous: 'Buona giornata' },
  },
  de: {
    salut: { tu: 'Hallo,', vous: 'Guten Tag,' }, merci: { tu: 'Danke für deine Nachricht. Ich verstehe deine Enttäuschung und möchte das in Ruhe mit dir klären.', vous: 'Danke für Ihre Nachricht. Ich verstehe Ihre Enttäuschung und möchte das in Ruhe mit Ihnen klären.' },
    faits: { tu: 'Das kann ich zeigen:', vous: 'Das kann ich zeigen:' }, titre: 'Artikel: „{titre}“.', description: 'Beschreibung der Anzeige: „{description}“.', aucunDefaut: 'In der Anzeige war kein Mangel angegeben.',
    defauts: 'In der Anzeige angegebene Mängel: {defauts}.', photos: 'Die Fotos der Anzeige sind angehängt ({n}).', suivi: 'Sendungsnummer: {numero}.', depot: 'Paket abgegeben am {date}.', livraison: 'Paket zugestellt am {date}.',
    suite: { tu: 'Kannst du mir Fotos davon schicken, was du siehst? Wir finden eine Lösung über die Plattform.', vous: 'Können Sie mir Fotos davon schicken, was Sie sehen? Wir finden eine Lösung über die Plattform.' }, fin: { tu: 'Schönen Tag', vous: 'Schönen Tag' },
  },
};
