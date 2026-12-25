// fr · « E-mails à mieux lire » et la lecture de secours par l’IA (22 déc., lot emails-ia) : src/admin/BlocEmailsIa.jsx, src/natif/RetraitsPoints.jsx, src/tesDonnees.js.
export default {
  "eia.titre": "E-mails à mieux lire",
  "eia.sous": {
    "one": "{n} fois · dernier le {quand}",
    "other": "{n} fois · dernier le {quand}"
  },
  "eia.manque": "manquait : {champs}",
  "eia.pourquoi": "Pourquoi ?",
  "eia.d.trouve": "Trouvé par l’IA : {quoi}",
  "eia.d.rien": "rien",
  "eia.d.rejets": {
    "one": "{n} valeur rejetée (pas écrite telle quelle)",
    "other": "{n} valeurs rejetées (pas écrites telles quelles)"
  },
  "eia.d.depuis": "Vu la première fois le {quand}",
  "eia.d.regle": "Prochaine étape : une règle (node scripts/emails-gabarits.cjs), relue et testée. L’IA ne change jamais les règles.",
  "eia.pasSu": "Pas su : la base n’a pas répondu.",
  "eia.jour": {"one": "Aujourd’hui : {n} lecture sur {max}", "other": "Aujourd’hui : {n} lectures sur {max}"},
  "eia.jourPasSu": "Aujourd’hui : —",
  "eia.pasBranche": "IA de secours pas branchée : rien n’est envoyé",
  "eia.appris": {
    "one": "{n} déjà appris",
    "other": "{n} déjà appris"
  },
  "eia.rien": "Les règles lisent tout",
  "eia.c.code": "code",
  "eia.c.suivi": "n° de suivi",
  "eia.c.lieu": "lieu",
  "eia.c.limite": "date limite",
  "eia.c.transaction": "transaction",
  "eia.c.montant": "montant",
  "retraits.v.codeIa": "Lu par l’IA : {code} · à vérifier",
  "pp17.td.st.ia.titre": "L’IA de secours des e-mails",
  "pp17.td.st.ia": "Chez Google (API Gemini, payante), seulement si les règles n’ont pas su lire un e-mail utile : le texte réduit, sans adresse ni lien. Google ne le garde pas pour apprendre."
};
