// de · « E-mails à mieux lire » et la lecture de secours par l’IA (22 déc., lot emails-ia) : src/admin/BlocEmailsIa.jsx, src/natif/RetraitsPoints.jsx, src/tesDonnees.js.
export default {
  "eia.titre": "Besser zu lesende E-Mails",
  "eia.sous": {
    "one": "{n}-mal · zuletzt am {quand}",
    "other": "{n}-mal · zuletzt am {quand}"
  },
  "eia.manque": "fehlte: {champs}",
  "eia.pourquoi": "Warum?",
  "eia.d.trouve": "Von der KI gefunden: {quoi}",
  "eia.d.rien": "nichts",
  "eia.d.rejets": {
    "one": "{n} Wert abgelehnt (nicht wörtlich geschrieben)",
    "other": "{n} Werte abgelehnt (nicht wörtlich geschrieben)"
  },
  "eia.d.depuis": "Zuerst gesehen am {quand}",
  "eia.d.regle": "Nächster Schritt: eine Regel (node scripts/emails-gabarits.cjs), geprüft und getestet. Die KI ändert nie die Regeln.",
  "eia.pasSu": "Unbekannt: die Datenbank hat nicht geantwortet.",
  "eia.jour": {"one": "Heute: {n} Lesung von {max}", "other": "Heute: {n} Lesungen von {max}"},
  "eia.jourPasSu": "Heute: —",
  "eia.pasBranche": "Reserve-KI nicht angeschlossen: nichts wird gesendet",
  "eia.appris": {
    "one": "{n} schon gelernt",
    "other": "{n} schon gelernt"
  },
  "eia.rien": "Die Regeln lesen alles",
  "eia.c.code": "Code",
  "eia.c.suivi": "Sendungsnr.",
  "eia.c.lieu": "Ort",
  "eia.c.limite": "Frist",
  "eia.c.transaction": "Transaktion",
  "eia.c.montant": "Betrag",
  "retraits.v.codeIa": "Von der KI gelesen: {code} · zu prüfen",
  "pp17.td.st.ia.titre": "Die Reserve-KI für E-Mails",
  "pp17.td.st.ia": "Bei Google (Gemini-API, kostenpflichtig), nur wenn die Regeln eine nützliche E-Mail nicht lesen konnten: der gekürzte Text, ohne Adressen und Links. Google behält ihn nicht zum Lernen."
};
