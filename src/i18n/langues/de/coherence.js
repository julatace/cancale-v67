// de · la garde de cohérence des données (11 déc., lot coherence-donnees)
export default {
  "coherence.ligne": {
    "one": "{n} Angabe zu prüfen",
    "other": "{n} Angaben zu prüfen"
  },
  "coherence.pourquoi": "Diese Daten widersprechen sich: VRM zeigt sie nicht als wahr an. Nichts wurde geändert.",
  "coherence.voir": "Ansehen",
  "coherence.panneau.titre": "Datenkonsistenz",
  "coherence.panneau.at": "Auf diesem Gerät geprüft am {quand}.",
  "coherence.panneau.jamais": "Auf diesem Gerät noch nicht geprüft.",
  "coherence.etat.ok": "ok",
  "coherence.etat.passu": "noch nicht geprüft",
  "coherence.nom.vendue-presente": "Verkauft und im Bestand",
  "coherence.r.vendue-presente": {
    "one": "{n} verkaufter Artikel noch im Bestand",
    "other": "{n} verkaufte Artikel noch im Bestand"
  },
  "coherence.d.vendue-presente": "Der Verkauf ist belegt: der Artikel zählt nicht mehr zum Bestand.",
  "coherence.nom.envoi-parti": "Zu versenden und weg",
  "coherence.r.envoi-parti": {
    "one": "{n} Paket zu versenden und schon weg",
    "other": "{n} Pakete zu versenden und schon weg"
  },
  "coherence.d.envoi-parti": "Der Versand ist belegt: prüfe das Paket auf Vinted.",
  "coherence.nom.numero-double": "Doppelte Nr.",
  "coherence.r.numero-double": {
    "one": "{n} Nr. auf zwei Artikeln",
    "other": "{n} Nrn. auf zwei Artikeln"
  },
  "coherence.d.numero-double": "Schreib eine andere Nr. auf einen der Kartons.",
  "coherence.nom.fiche-hors-comptes": "Nr. eines anderen Kontos",
  "coherence.r.fiche-hors-comptes": {
    "one": "{n} Nr. auf einem Artikel eines unbekannten Kontos",
    "other": "{n} Nrn. auf Artikeln eines unbekannten Kontos"
  },
  "coherence.d.fiche-hors-comptes": "Dieses Konto gehört nicht zu dir: verknüpfe es oder ignoriere die Nrn.",
  "coherence.nom.mauvais-compte": "Beim falschen Konto",
  "coherence.r.mauvais-compte": {
    "one": "{n} Angabe beim falschen Konto",
    "other": "{n} Angaben beim falschen Konto"
  },
  "coherence.d.mauvais-compte": "VRM zeigt sie beim Konto, das sie belegt.",
  "coherence.nom.achat-vente": "Kauf als Verkauf gezählt",
  "coherence.r.achat-vente": {
    "one": "{n} Kauf in deinen Verkäufen",
    "other": "{n} Käufe in deinen Verkäufen"
  },
  "coherence.d.achat-vente": "Eine Transaktion kann nicht zugleich Kauf und Verkauf sein.",
  "coherence.nom.compte-exclu": "Ausgeschlossenes Konto in einer Summe",
  "coherence.r.compte-exclu": {
    "one": "{n} Verkauf eines ausgeschlossenen Kontos",
    "other": "{n} Verkäufe eines ausgeschlossenen Kontos"
  },
  "coherence.d.compte-exclu": "Ein ausgeschlossenes Konto zählt in keiner Summe.",
  "coherence.nom.montant-illisible": "Unlesbarer Betrag",
  "coherence.r.montant-illisible": {
    "one": "{n} unlesbarer Betrag",
    "other": "{n} unlesbare Beträge"
  },
  "coherence.d.montant-illisible": "Andere Währung oder falsch gelesener Preis: nie umgerechnet, nie geraten.",
  "coherence.nom.deux-mois": "Verkauf in zwei Monaten",
  "coherence.r.deux-mois": {
    "one": "{n} Verkauf doppelt gezählt",
    "other": "{n} Verkäufe doppelt gezählt"
  },
  "coherence.d.deux-mois": "Ein Verkauf zählt nur in einem Monat.",
  "coherence.nom.dates-impossibles": "Unmögliches Datum",
  "coherence.r.dates-impossibles": {
    "one": "{n} unmögliches Datum",
    "other": "{n} unmögliche Daten"
  },
  "coherence.d.dates-impossibles": "Datum in der Zukunft oder Geld vor dem Verkauf erhalten: lies den Verkauf auf Vinted neu.",
  "coherence.nom.doublon": "Doppelt",
  "coherence.r.doublon": {
    "one": "{n} Zeile doppelt angezeigt",
    "other": "{n} Zeilen doppelt angezeigt"
  },
  "coherence.d.doublon": "Derselbe Verkauf stammt aus zwei Lesungen.",
  "coherence.nom.totaux": "Summen passen nicht",
  "coherence.r.totaux": {
    "one": "{n} Summe weicht zwischen Ansichten ab",
    "other": "{n} Summen weichen zwischen Ansichten ab"
  },
  "coherence.d.totaux": "Öffne Geld erneut: VRM zählt neu.",
  "coherence.nom.passu-zero": "„Unbekannt“ als 0",
  "coherence.r.passu-zero": {
    "one": "{n} unbekannte Zahl als 0",
    "other": "{n} unbekannte Zahlen als 0"
  },
  "coherence.d.passu-zero": "Eine nicht gelesene Zahl wird „—“ geschrieben.",
  "coherence.nom.a-envoyer": "Anzahl „Zu versenden“",
  "coherence.r.a-envoyer": {
    "one": "{n} Abweichung bei „zu versenden“",
    "other": "{n} Abweichungen bei „zu versenden“"
  },
  "coherence.d.a-envoyer": "Vinted meldet mehr Pakete: öffne Verkäufe.",
  "coherence.nom.bordereau-annulee": "Etikett eines stornierten Verkaufs",
  "coherence.r.bordereau-annulee": {
    "one": "{n} Etikett eines stornierten Verkaufs",
    "other": "{n} Etiketten stornierter Verkäufe"
  },
  "coherence.d.bordereau-annulee": "Nicht drucken: der Verkauf ist storniert.",
  "coherence.nom.etat-contredit": "Status von Vinted widerlegt",
  "coherence.r.etat-contredit": {
    "one": "{n} Verkauf laut Vinted erstattet",
    "other": "{n} Verkäufe laut Vinted erstattet"
  },
  "coherence.d.etat-contredit": "Laut Vinted erstattet: nicht als verkauft gezählt.",
  "fiab.ctl.l.coherence-donnees": {
    "one": "{n} Widerspruch in deinen Daten",
    "other": "{n} Widersprüche in deinen Daten"
  },
  "fiab.ctl.d.coherence-donnees": "Nichts wurde geändert. Öffne Einstellungen → Daten → Datensicherheit für Details.",
  "fiab.ctl.g.coherence-donnees": "Ansehen"
};
