// de · eBay : importer les annonces Vinted en brouillons, publier la sélection, l'écran de réussite à la première
// vente eBay, la part eBay de « Ma semaine » (9 déc., lot ebay-import-reussite) — src/ebay/ImportVinted.jsx, PremiereVenteEbay.jsx.
export default {
  "eimp.entree": "Meine Vinted-Anzeigen importieren",
  "eimp.entree.n": {
    "one": "{n} Anzeige bereit für eBay",
    "other": "{n} Anzeigen bereit für eBay"
  },
  "eimp.titre": "Von Vinted importieren",
  "eimp.phrase": {
    "one": "{n} Anzeige bereit für eBay.",
    "other": "{n} Anzeigen bereit für eBay."
  },
  "eimp.toutCocher": "Alle auswählen",
  "eimp.toutDecocher": "Alle abwählen",
  "eimp.choisir": "Nr. {num} wählen",
  "eimp.ligne.prix": "{prix} auf eBay",
  "eimp.ligne.fait": "Entwurf erstellt",
  "eimp.ligne.arret": "Nicht erledigt: siehe unten",
  "eimp.ecartees": {
    "one": "{n} ausgelassen",
    "other": "{n} ausgelassen"
  },
  "eimp.raison.pasEnLigne": {
    "one": "{n} nicht mehr auf Vinted",
    "other": "{n} nicht mehr auf Vinted"
  },
  "eimp.raison.sansNumero": {
    "one": "{n} ohne Lagernummer",
    "other": "{n} ohne Lagernummer"
  },
  "eimp.raison.numeroDouble": {
    "one": "{n} mit doppelt vergebener Nr.",
    "other": "{n} mit doppelt vergebener Nr."
  },
  "eimp.raison.vendue": {
    "one": "{n} schon verkauft",
    "other": "{n} schon verkauft"
  },
  "eimp.raison.dejaEbay": {
    "one": "{n} schon auf eBay",
    "other": "{n} schon auf eBay"
  },
  "eimp.raison.brouillon": {
    "one": "{n} schon als eBay-Entwurf",
    "other": "{n} schon als eBay-Entwurf"
  },
  "eimp.raison.jumelle": {
    "one": "{n} mit demselben Foto wie eine andere",
    "other": "{n} mit demselben Foto wie eine andere"
  },
  "eimp.raison.photosManquent": {
    "one": "{n}: Fotos fehlen, öffne Vinted am Computer",
    "other": "{n}: Fotos fehlen, öffne Vinted am Computer"
  },
  "eimp.raison.sansPhoto": {
    "one": "{n} ohne Foto",
    "other": "{n} ohne Foto"
  },
  "eimp.raison.sansPrix": {
    "one": "{n} ohne lesbaren Preis",
    "other": "{n} ohne lesbaren Preis"
  },
  "eimp.raison.sousPlancher": {
    "one": "{n} unter deinem Mindestpreis",
    "other": "{n} unter deinem Mindestpreis"
  },
  "eimp.pasSu": "Nicht alles gelesen: gleich noch einmal versuchen.",
  "eimp.pasSu.annonces": "deine Vinted-Anzeigen",
  "eimp.pasSu.vinted": "was auf Vinted online ist",
  "eimp.pasSu.ventes": "deine Verkäufe",
  "eimp.pasSu.ebay": "deine eBay-Anzeigen",
  "eimp.pasSu.brouillons": "deine eBay-Entwürfe",
  "eimp.vide": "Alles ist schon auf eBay.",
  "eimp.enCours": "Entwurf {i} von {n}…",
  "eimp.fini": {
    "one": "{n} Entwurf erstellt.",
    "other": "{n} Entwürfe erstellt."
  },
  "eimp.reste": {
    "one": "{n} übrig: erneut starten.",
    "other": "{n} übrig: erneut starten."
  },
  "eimp.arret": "Bei Nr. {num} angehalten.",
  "eimp.geste.reessaie": "Gleich noch einmal versuchen.",
  "eimp.geste.lecture": "Entwürfe nicht neu gelesen: später versuchen.",
  "eimp.geste.ecriture": "Speichern fehlgeschlagen: erneut versuchen.",
  "eimp.geste.numero": "Nr. unlesbar: in Anzeigen korrigieren.",
  "eimp.geste.prix": "Preis unlesbar: auf Vinted korrigieren.",
  "eimp.voir": "Meine Entwürfe ansehen",
  "eimp.coche": "Mindestens eine Anzeige auswählen.",
  "eimp.creer.aucun": "Entwürfe erstellen",
  "eimp.creer": {
    "one": "{n} Entwurf erstellen",
    "other": "{n} Entwürfe erstellen"
  },
  "eimp.jamaisPublie": "Nichts wird ohne deinen Tipp veröffentlicht.",
  "eimp.patiente": "Entwürfe werden erstellt: bitte warten.",
  "eimp.pub.un": "Veröffentlichen",
  "eimp.pub.selection": {
    "one": "Auswahl veröffentlichen ({n})",
    "other": "Auswahl veröffentlichen ({n})"
  },
  "eimp.pub.titre": {
    "one": "{n} Anzeige auf eBay veröffentlichen?",
    "other": "{n} Anzeigen auf eBay veröffentlichen?"
  },
  "eimp.pub.desc": "Sofort im Verkauf, zum Preis des Entwurfs.",
  "eimp.pub.descCompte": "Auf dem eBay-Konto „{compte}“.",
  "eimp.pub.max": "Höchstens {n} pro Tipp.",
  "eimp.pub.oui": "Ja, veröffentlichen",
  "eimp.annuler": "Abbrechen",
  "eimp.pub.enCours": "Veröffentlichung {i} von {n}…",
  "eimp.pub.fini": {
    "one": "{n} Anzeige online.",
    "other": "{n} Anzeigen online."
  },
  "eimp.pub.arret": "Bei „{titre}“ angehalten.",
  "eimp.pub.plancher": "Unter deinem Minimum ({plancher}): Preis erhöhen.",
  "eimp.pub.zero": "Preis unlesbar: Entwurf korrigieren.",
  "eimp.pub.incomplet": "Zu ergänzen: auf Bearbeiten tippen.",
  "eimp.pub.incertain": "eBay hat nicht geantwortet: zuerst auf eBay prüfen.",
  "eimp.pub.refus": "eBay hat abgelehnt: {raison}",
  "eimp.pub.lecture": "Versand nicht vorbereitet: erneut versuchen.",
  "eimp.fete.titre": "Dein erster eBay-Verkauf!",
  "eimp.fete.recu": "Was eBay dir für diesen Verkauf zahlt.",
  "eimp.fete.etiquette": "eBay-Etikett drucken",
  "eimp.fete.plusTard": "Später",
  "eimp.fete.port": "Etikett von eBay, nie von VRM gekauft.",
  "eimp.semaine.titre": "eBay",
  "eimp.semaine.ventes": {
    "one": "{n} Verkauf · eBay netto",
    "other": "{n} Verkäufe · eBay netto"
  },
  "eimp.semaine.frais": {
    "one": "Gebühren nicht gelesen für {n} Verkauf",
    "other": "Gebühren nicht gelesen für {n} Verkäufe"
  },
  "eimp.semaine.pasLu": "eBay-Verkäufe nicht gelesen",
  "eimp.semaine.hors": "Beobachter und Angebote: im eBay-Bereich."
};
