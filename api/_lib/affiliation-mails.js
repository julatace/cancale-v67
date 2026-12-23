// (23 déc.) Les e-mails des virements automatiques des créateurs, dans la langue du compte qui reçoit (fusionnés dans
// TEXTES_MAIL par api/_lib/mail-textes.js). {montant} et {mois} sont déjà mis en forme dans la langue ; {code} est le
// code du lien. Aucun nom de client, aucun e-mail.
export const TEXTES_AFFILIATION = {
  fr: {
    'aff.releve.sujet': 'Ton virement VRM : {montant}',
    'aff.releve.texte': '{montant} viennent de partir vers ton compte relié (commissions jusqu’à {mois}). Le relevé détaillé est sur ta page partenaire. Ces sommes sont à déclarer par toi.',
    'aff.echec.sujet': 'Ton virement VRM n’est pas parti',
    'aff.echec.texte': 'Le virement de {montant} n’a pas pu partir. Rien n’est retenté tout seul : VRM regarde et te tient au courant. Ton solde reste acquis.',
    'aff.echecAdmin.sujet': 'Virement créateur à regarder : {code}',
    'aff.echecAdmin.texte': 'Le virement de {montant} vers le lien {code} n’est pas parti ({raison}). Rien n’est retenté : Administration → Partenaires → le versement en suspens.',
  },
  en: {
    'aff.releve.sujet': 'Your VRM payout: {montant}',
    'aff.releve.texte': '{montant} has just been sent to your linked account (commissions up to {mois}). The detailed statement is on your partner page. You are responsible for declaring these amounts.',
    'aff.echec.sujet': 'Your VRM payout did not go through',
    'aff.echec.texte': 'The payout of {montant} could not be sent. Nothing is retried automatically: VRM is looking into it and will keep you posted. Your balance is kept.',
    'aff.echecAdmin.sujet': 'Creator payout to check: {code}',
    'aff.echecAdmin.texte': 'The payout of {montant} to link {code} did not go through ({raison}). Nothing is retried: Administration → Partners → the pending payout.',
  },
  es: {
    'aff.releve.sujet': 'Tu transferencia de VRM: {montant}',
    'aff.releve.texte': 'Acabamos de enviar {montant} a tu cuenta vinculada (comisiones hasta {mois}). El extracto detallado está en tu página de socio. Te corresponde declarar estas cantidades.',
    'aff.echec.sujet': 'Tu transferencia de VRM no se ha enviado',
    'aff.echec.texte': 'La transferencia de {montant} no se ha podido enviar. No se reintenta sola: VRM lo revisa y te mantiene informado. Tu saldo se conserva.',
    'aff.echecAdmin.sujet': 'Transferencia de creador por revisar: {code}',
    'aff.echecAdmin.texte': 'La transferencia de {montant} al enlace {code} no se ha enviado ({raison}). No se reintenta: Administración → Socios → la transferencia pendiente.',
  },
  it: {
    'aff.releve.sujet': 'Il tuo bonifico VRM: {montant}',
    'aff.releve.texte': '{montant} sono appena partiti verso il tuo conto collegato (commissioni fino a {mois}). L’estratto dettagliato è sulla tua pagina partner. Spetta a te dichiarare queste somme.',
    'aff.echec.sujet': 'Il tuo bonifico VRM non è partito',
    'aff.echec.texte': 'Il bonifico di {montant} non è potuto partire. Nulla viene ritentato da solo: VRM controlla e ti tiene aggiornato. Il tuo saldo resta acquisito.',
    'aff.echecAdmin.sujet': 'Bonifico creator da controllare: {code}',
    'aff.echecAdmin.texte': 'Il bonifico di {montant} verso il link {code} non è partito ({raison}). Nulla viene ritentato: Amministrazione → Partner → il versamento in sospeso.',
  },
  de: {
    'aff.releve.sujet': 'Deine VRM-Auszahlung: {montant}',
    'aff.releve.texte': '{montant} wurden gerade auf dein verknüpftes Konto überwiesen (Provisionen bis {mois}). Die ausführliche Abrechnung findest du auf deiner Partnerseite. Diese Beträge musst du selbst angeben.',
    'aff.echec.sujet': 'Deine VRM-Auszahlung ist nicht erfolgt',
    'aff.echec.texte': 'Die Auszahlung von {montant} konnte nicht erfolgen. Es wird nichts automatisch wiederholt: VRM sieht es sich an und hält dich auf dem Laufenden. Dein Guthaben bleibt erhalten.',
    'aff.echecAdmin.sujet': 'Creator-Auszahlung prüfen: {code}',
    'aff.echecAdmin.texte': 'Die Auszahlung von {montant} an den Link {code} ist nicht erfolgt ({raison}). Es wird nichts wiederholt: Verwaltung → Partner → die offene Auszahlung.',
  },
};
