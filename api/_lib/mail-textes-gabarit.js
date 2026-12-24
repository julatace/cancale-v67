// api/_lib/mail-textes-gabarit.js
// ════════════════════════════════════════════════════════════════════════════
// (24 déc.) LES MOTS DU GABARIT DES E-MAILS (api/_lib/mail-gabarit.js) ET LA LANGUE SÛRE — sortis tels quels de
// api/_lib/mail-textes.js, qui les reverse dans TEXTES_MAIL (une seule source, les mêmes clés : audit-emails-beaux).
// Pourquoi à part : l'app montre l'aperçu d'une facture (src/facturePro/regle.js `emailFacture` → gabaritMail) ;
// le gabarit ne lit que ces neuf phrases, mais son import de mail-textes.js emportait les mots de TOUS les e-mails
// (≈ 90 Ko, cycle d'abonnement compris) dans l'écran Argent de l'app. Module PUR, sans import, données seules.
// ════════════════════════════════════════════════════════════════════════════
export const LANGUES_MAIL = ['fr', 'en', 'es', 'it', 'de'];
// Une langue sûre : les cinq, sinon le français (jamais une erreur).
export const langueMail = (l) => { const x = String(l == null ? '' : l).toLowerCase().slice(0, 2); return LANGUES_MAIL.includes(x) ? x : 'fr'; };

export const TEXTES_GABARIT = {
  fr: {
    'g.secours': 'Le bouton ne marche pas ? Copie cette adresse dans ton navigateur :',
    'g.gerer': 'Gérer mes e-mails',
    'g.signature': 'VRM.center',
    'g.pre.compte': 'Un message au sujet de votre espace VRM.center.',
    'g.pre.securite': 'Un message concernant la sécurité de votre compte VRM.center.',
    'g.pre.achat': 'Un message au sujet de votre achat.',
    'g.pre.facture': 'Votre facture est disponible en pièce jointe.',
    'g.via': 'Envoyé via VRM.center',
    'g.lien': 'Lien',
  },
  en: {
    'g.secours': 'Button not working? Copy this address into your browser:',
    'g.gerer': 'Manage my emails',
    'g.signature': 'VRM.center',
    'g.pre.compte': 'A message about your VRM.center space.',
    'g.pre.securite': 'A message about the security of your VRM.center account.',
    'g.pre.achat': 'A message about your purchase.',
    'g.pre.facture': 'Your invoice is attached.',
    'g.via': 'Sent via VRM.center',
    'g.lien': 'Link',
  },
  es: {
    'g.secours': '¿El botón no funciona? Copia esta dirección en tu navegador:',
    'g.gerer': 'Gestionar mis correos',
    'g.signature': 'VRM.center',
    'g.pre.compte': 'Un mensaje sobre su espacio VRM.center.',
    'g.pre.securite': 'Un mensaje sobre la seguridad de su cuenta VRM.center.',
    'g.pre.achat': 'Un mensaje sobre su compra.',
    'g.pre.facture': 'Su factura está adjunta.',
    'g.via': 'Enviado a través de VRM.center',
    'g.lien': 'Enlace',
  },
  it: {
    'g.secours': 'Il pulsante non funziona? Copia questo indirizzo nel browser:',
    'g.gerer': 'Gestisci le mie e-mail',
    'g.signature': 'VRM.center',
    'g.pre.compte': 'Un messaggio sul suo spazio VRM.center.',
    'g.pre.securite': 'Un messaggio sulla sicurezza del suo account VRM.center.',
    'g.pre.achat': 'Un messaggio sul suo acquisto.',
    'g.pre.facture': 'La sua fattura è in allegato.',
    'g.via': 'Inviato tramite VRM.center',
    'g.lien': 'Link',
  },
  de: {
    'g.secours': 'Der Button funktioniert nicht? Kopiere diese Adresse in deinen Browser:',
    'g.gerer': 'Meine E-Mails verwalten',
    'g.signature': 'VRM.center',
    'g.pre.compte': 'Eine Nachricht zu Ihrem VRM.center-Bereich.',
    'g.pre.securite': 'Eine Nachricht zur Sicherheit Ihres VRM.center-Kontos.',
    'g.pre.achat': 'Eine Nachricht zu Ihrem Kauf.',
    'g.pre.facture': 'Ihre Rechnung finden Sie im Anhang.',
    'g.via': 'Gesendet über VRM.center',
    'g.lien': 'Link',
  },
};

// La phrase d'une clé du gabarit dans la langue (repli : le français, jamais une clé brute) — la règle de `tm`.
export function tg(langue, cle, vars = {}) {
  const l = langueMail(langue);
  const s = (TEXTES_GABARIT[l] && TEXTES_GABARIT[l][cle]) || TEXTES_GABARIT.fr[cle] || '';
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? '' : String(vars[k])));
}
