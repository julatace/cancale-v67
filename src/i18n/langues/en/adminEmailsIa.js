// en · « E-mails à mieux lire » et la lecture de secours par l’IA (22 déc., lot emails-ia) : src/admin/BlocEmailsIa.jsx, src/natif/RetraitsPoints.jsx, src/tesDonnees.js.
export default {
  "eia.titre": "Emails to read better",
  "eia.sous": {
    "one": "{n} time · last on {quand}",
    "other": "{n} times · last on {quand}"
  },
  "eia.manque": "missing: {champs}",
  "eia.pourquoi": "Why?",
  "eia.d.trouve": "Found by the AI: {quoi}",
  "eia.d.rien": "nothing",
  "eia.d.rejets": {
    "one": "{n} value rejected (not written as is)",
    "other": "{n} values rejected (not written as is)"
  },
  "eia.d.depuis": "First seen on {quand}",
  "eia.d.regle": "Next step: a rule (node scripts/emails-gabarits.cjs), reviewed and tested. The AI never changes the rules.",
  "eia.pasSu": "Unknown: the database did not answer.",
  "eia.jour": {"one": "Today: {n} read out of {max}", "other": "Today: {n} reads out of {max}"},
  "eia.jourPasSu": "Today: —",
  "eia.pasBranche": "Backup AI not connected: nothing is sent",
  "eia.appris": {
    "one": "{n} already learned",
    "other": "{n} already learned"
  },
  "eia.rien": "The rules read everything",
  "eia.c.code": "code",
  "eia.c.suivi": "tracking no.",
  "eia.c.lieu": "place",
  "eia.c.limite": "deadline",
  "eia.c.transaction": "transaction",
  "eia.c.montant": "amount",
  "retraits.v.codeIa": "Read by the AI: {code} · to check",
  "pp17.td.st.ia.titre": "The backup AI for emails",
  "pp17.td.st.ia": "At Google (Gemini API, paid), only when the rules could not read a useful email: the shortened text, without addresses or links. Google does not keep it to learn."
};
