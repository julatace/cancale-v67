// it · « E-mails à mieux lire » et la lecture de secours par l’IA (22 déc., lot emails-ia) : src/admin/BlocEmailsIa.jsx, src/natif/RetraitsPoints.jsx, src/tesDonnees.js.
export default {
  "eia.titre": "Email da leggere meglio",
  "eia.sous": {
    "one": "{n} volta · ultima il {quand}",
    "other": "{n} volte · ultima il {quand}"
  },
  "eia.manque": "mancava: {champs}",
  "eia.pourquoi": "Perché?",
  "eia.d.trouve": "Trovato dall’IA: {quoi}",
  "eia.d.rien": "niente",
  "eia.d.rejets": {
    "one": "{n} valore rifiutato (non scritto così)",
    "other": "{n} valori rifiutati (non scritti così)"
  },
  "eia.d.depuis": "Visto la prima volta il {quand}",
  "eia.d.regle": "Prossimo passo: una regola (node scripts/emails-gabarits.cjs), riletta e testata. L’IA non cambia mai le regole.",
  "eia.pasSu": "Non so: il database non ha risposto.",
  "eia.jour": {"one": "Oggi: {n} lettura su {max}", "other": "Oggi: {n} letture su {max}"},
  "eia.jourPasSu": "Oggi: —",
  "eia.pasBranche": "IA di riserva non collegata: non si invia nulla",
  "eia.appris": {
    "one": "{n} già imparato",
    "other": "{n} già imparati"
  },
  "eia.rien": "Le regole leggono tutto",
  "eia.c.code": "codice",
  "eia.c.suivi": "n. di tracciamento",
  "eia.c.lieu": "luogo",
  "eia.c.limite": "scadenza",
  "eia.c.transaction": "transazione",
  "eia.c.montant": "importo",
  "retraits.v.codeIa": "Letto dall’IA: {code} · da verificare",
  "pp17.td.st.ia.titre": "L’IA di riserva per le email",
  "pp17.td.st.ia": "Presso Google (API Gemini, a pagamento), solo se le regole non hanno saputo leggere un’email utile: il testo ridotto, senza indirizzi né link. Google non lo conserva per imparare."
};
