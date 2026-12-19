#!/usr/bin/env node
// Modèles des e-mails de compte Supabase (8 nov.) — UNE source pour les six
// modèles : supabase/templates/*.html et supabase/templates/sujets.json sont
// FABRIQUÉS ici, jamais modifiés à la main.
//   node scripts/modeles-email.cjs --ecrire     réécrit les fichiers
//   node scripts/modeles-email.cjs --verifier   échoue si un fichier diffère
//
// Langue : `user_metadata.langue` (fr, en, es, it, de — Paramètres → Langue,
// src/langueCompte.js) ; Supabase la passe aux modèles sous `.Data`. Français
// par défaut ; une autre langue seulement si `.Data.langue` la vaut exactement.
// `printf "%v"` : une langue absente (vieux compte, invitation) rend "<nil>"
// au lieu d'une erreur de comparaison.
//
// Style : le kit du 18 déc. — api/_lib/mail-verre.js, commun à tous les e-mails.
// Tables et styles en ligne (clients mail).
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const DOSSIER = path.join(RACINE, 'supabase', 'templates');
// (11 déc., lot emails-da-vrm) La copie « à coller » rangée avec le pas-à-pas de Julien : docs/emails/supabase/ (mêmes
// octets que supabase/templates/, vérifiés par --verifier ; supabase/templates reste lu par configurer-auth-production.mjs).
const DOSSIER_DOCS = path.join(RACINE, 'docs', 'emails', 'supabase');
const LIEN_RECUPERATION = 'https://vrm.center/recuperation.html#token_hash={{ .TokenHash }}&amp;type=recovery';

// (18 déc., lot kit-mails — Julien envoie le « Kit professionnel » : « Voici les nouveaux mails, je veux que tu les
// implémentes tous ») LES DOUZE MODÈLES PRENNENT LE TEXTE ET LA FORME DU KIT (modèles inscription, invitation, code,
// nouvelle-adresse, mot-de-passe, mot-de-passe-modifie, changement-adresse, methode-ajoutee/retiree, double-auth-active/
// desactivee). Ils remplacent les mots courts du 1er déc. et la forme blanche du 11 déc. Vouvoiement (le kit) ; les quatre
// autres langues au registre poli (you · usted · Lei · Sie). Ce que le kit ne pouvait pas savoir est gardé :
//   · Confirm signup porte le CODE {{ .Token }} ET le bouton (l'extension et l'écran de connexion attendent un code à 6
//     chiffres — 29 nov., ext. 5.460 ; inscription-connexion du 18 déc.) ;
//   · Magic Link garde son bouton « Me connecter » (se connecter sur l'appareil où l'e-mail est ouvert) ;
//   · « Adresse modifiée » : la victime n'a plus le compte — le bouton ÉCRIT à l'assistance (mailto de src/contact.js) ;
//   · les autres alertes de sécurité n'ont AUCUN bouton (le kit : « ouvrez VRM.center depuis votre navigateur habituel »).
// Le préentête est celui du kit, par famille : jamais le code.
const LANGS5 = ['fr', 'en', 'es', 'it', 'de'];
const PRE = {
  compte: { fr: 'Un message au sujet de votre espace VRM.center.', en: 'A message about your VRM.center space.', es: 'Un mensaje sobre su espacio VRM.center.', it: 'Un messaggio sul suo spazio VRM.center.', de: 'Eine Nachricht zu Ihrem VRM.center-Bereich.' },
  securite: { fr: 'Un message concernant la sécurité de votre compte VRM.center.', en: 'A message about the security of your VRM.center account.', es: 'Un mensaje sobre la seguridad de su cuenta VRM.center.', it: 'Un messaggio sulla sicurezza del suo account VRM.center.', de: 'Eine Nachricht zur Sicherheit Ihres VRM.center-Kontos.' },
};
// Les libellés des rangées.
const LIB = {
  adresse: { fr: 'Adresse', en: 'Address', es: 'Dirección', it: 'Indirizzo', de: 'Adresse' },
  compte: { fr: 'Compte', en: 'Account', es: 'Cuenta', it: 'Account', de: 'Konto' },
  actuelle: { fr: 'Adresse actuelle', en: 'Current address', es: 'Dirección actual', it: 'Indirizzo attuale', de: 'Aktuelle Adresse' },
  nouvelle: { fr: 'Nouvelle adresse', en: 'New address', es: 'Nueva dirección', it: 'Nuovo indirizzo', de: 'Neue Adresse' },
  ancienne: { fr: 'Ancienne adresse', en: 'Previous address', es: 'Dirección anterior', it: 'Indirizzo precedente', de: 'Bisherige Adresse' },
  methode: { fr: 'Méthode', en: 'Method', es: 'Método', it: 'Metodo', de: 'Methode' },
};
const L5 = (o) => o;   // lisibilité : un objet { fr, en, es, it, de }
// Les phrases communes du kit.
const CODE_SEUL = { fr: 'Saisissez ce code uniquement dans VRM.center. Ne le partagez avec personne.', en: 'Enter this code only in VRM.center. Do not share it with anyone.', es: 'Introduzca este código únicamente en VRM.center. No lo comparta con nadie.', it: 'Inserisca questo codice solo su VRM.center. Non lo condivida con nessuno.', de: 'Geben Sie diesen Code nur bei VRM.center ein. Teilen Sie ihn mit niemandem.' };
const EXPIRE60 = { fr: 'Expire dans 60 min.', en: 'Expires in 60 min.', es: 'Caduca en 60 min.', it: 'Scade tra 60 min.', de: 'Läuft in 60 Min. ab.' };
const UNE_FOIS = { fr: 'Ce code ne sert qu’une fois.', en: 'This code can only be used once.', es: 'Este código solo sirve una vez.', it: 'Questo codice vale una sola volta.', de: 'Dieser Code gilt nur einmal.' };
const PAS_DEMANDE_CODE = { fr: 'Vous n’avez pas demandé ce code ? Ignorez ce message.', en: 'Didn’t request this code? Ignore this message.', es: '¿No ha solicitado este código? Ignore este mensaje.', it: 'Non ha richiesto questo codice? Ignori questo messaggio.', de: 'Sie haben diesen Code nicht angefordert? Ignorieren Sie diese Nachricht.' };

// Ordre de l'écran Supabase (Authentication → Emails → Templates, puis Security).
const MODELES = [
  { id: 'confirmation', onglet: 'Confirm signup', famille: 'compte', lien: '{{ .ConfirmationURL }}', code: '{{ .Token }}',
    lignes: [['adresse', '{{ .Email }}']],
    sujet: { fr: 'Confirmez votre adresse e-mail | VRM.center', en: 'Confirm your email address | VRM.center', es: 'Confirme su dirección de correo | VRM.center', it: 'Confermi il suo indirizzo e-mail | VRM.center', de: 'Bestätigen Sie Ihre E-Mail-Adresse | VRM.center' },
    titre: { fr: 'Confirmez votre adresse', en: 'Confirm your address', es: 'Confirme su dirección', it: 'Confermi il suo indirizzo', de: 'Bestätigen Sie Ihre Adresse' },
    texte: { fr: 'Validez votre adresse e-mail pour activer votre compte VRM.center. Si vous n’avez pas créé de compte, ignorez ce message.', en: 'Confirm your email address to activate your VRM.center account. If you did not create an account, ignore this message.', es: 'Valide su dirección de correo para activar su cuenta VRM.center. Si no ha creado ninguna cuenta, ignore este mensaje.', it: 'Convalidi il suo indirizzo e-mail per attivare il suo account VRM.center. Se non ha creato alcun account, ignori questo messaggio.', de: 'Bestätigen Sie Ihre E-Mail-Adresse, um Ihr VRM.center-Konto zu aktivieren. Wenn Sie kein Konto erstellt haben, ignorieren Sie diese Nachricht.' },
    codeTexte: CODE_SEUL, validite: EXPIRE60,
    bouton: { fr: 'Confirmer mon adresse', en: 'Confirm my address', es: 'Confirmar mi dirección', it: 'Conferma il mio indirizzo', de: 'Meine Adresse bestätigen' } },
  { id: 'invite', onglet: 'Invite user', famille: 'compte', lien: '{{ .ConfirmationURL }}',
    lignes: [['adresse', '{{ .Email }}']],
    sujet: { fr: 'Vous êtes invité sur VRM.center', en: 'You are invited to VRM.center', es: 'Le invitan a VRM.center', it: 'È invitato su VRM.center', de: 'Sie sind zu VRM.center eingeladen' },
    titre: { fr: 'Vous êtes invité', en: 'You are invited', es: 'Está invitado', it: 'È invitato', de: 'Sie sind eingeladen' },
    texte: { fr: 'Acceptez l’invitation pour rejoindre VRM.center.', en: 'Accept the invitation to join VRM.center.', es: 'Acepte la invitación para unirse a VRM.center.', it: 'Accetti l’invito per unirsi a VRM.center.', de: 'Nehmen Sie die Einladung an, um VRM.center beizutreten.' },
    bouton: { fr: 'Accepter l’invitation', en: 'Accept the invitation', es: 'Aceptar la invitación', it: 'Accetta l’invito', de: 'Einladung annehmen' },
    note: { fr: 'Vous ne vous y attendiez pas ? Ignorez ce message.', en: 'Not expecting this? Ignore this message.', es: '¿No lo esperaba? Ignore este mensaje.', it: 'Non se lo aspettava? Ignori questo messaggio.', de: 'Sie haben das nicht erwartet? Ignorieren Sie diese Nachricht.' } },
  { id: 'magic_link', onglet: 'Magic Link', famille: 'securite', lien: '{{ .ConfirmationURL }}', code: '{{ .Token }}', codeDabord: true,
    sujet: { fr: 'Votre code de confirmation | VRM.center', en: 'Your confirmation code | VRM.center', es: 'Su código de confirmación | VRM.center', it: 'Il suo codice di conferma | VRM.center', de: 'Ihr Bestätigungscode | VRM.center' },
    titre: { fr: 'Code de confirmation', en: 'Confirmation code', es: 'Código de confirmación', it: 'Codice di conferma', de: 'Bestätigungscode' },
    texte: CODE_SEUL, validite: EXPIRE60,
    bouton: { fr: 'Me connecter', en: 'Sign me in', es: 'Iniciar sesión', it: 'Accedi', de: 'Anmelden' },
    note: PAS_DEMANDE_CODE },
  { id: 'email_change', onglet: 'Change Email Address', famille: 'compte', lien: '{{ .ConfirmationURL }}',
    lignes: [['actuelle', '{{ .Email }}'], ['nouvelle', '{{ .NewEmail }}']],
    sujet: { fr: 'Confirmez votre nouvelle adresse e-mail', en: 'Confirm your new email address', es: 'Confirme su nueva dirección de correo', it: 'Confermi il suo nuovo indirizzo e-mail', de: 'Bestätigen Sie Ihre neue E-Mail-Adresse' },
    titre: { fr: 'Votre nouvelle adresse', en: 'Your new address', es: 'Su nueva dirección', it: 'Il suo nuovo indirizzo', de: 'Ihre neue Adresse' },
    texte: { fr: 'Confirmez cette adresse pour l’utiliser sur votre compte VRM.center.', en: 'Confirm this address to use it on your VRM.center account.', es: 'Confirme esta dirección para usarla en su cuenta VRM.center.', it: 'Confermi questo indirizzo per usarlo sul suo account VRM.center.', de: 'Bestätigen Sie diese Adresse, um sie für Ihr VRM.center-Konto zu verwenden.' },
    bouton: { fr: 'Confirmer cette adresse', en: 'Confirm this address', es: 'Confirmar esta dirección', it: 'Conferma questo indirizzo', de: 'Diese Adresse bestätigen' },
    note: { fr: 'Vous n’avez pas demandé ce changement ? Ignorez ce message et changez votre mot de passe.', en: 'Didn’t request this change? Ignore this message and change your password.', es: '¿No ha solicitado este cambio? Ignore este mensaje y cambie su contraseña.', it: 'Non ha richiesto questa modifica? Ignori questo messaggio e cambi la password.', de: 'Sie haben diese Änderung nicht angefordert? Ignorieren Sie diese Nachricht und ändern Sie Ihr Passwort.' } },
  { id: 'recovery', onglet: 'Reset Password', famille: 'securite', lien: LIEN_RECUPERATION,
    lignes: [['compte', '{{ .Email }}']],
    sujet: { fr: 'Réinitialisation de votre mot de passe | VRM.center', en: 'Reset your password | VRM.center', es: 'Restablecimiento de su contraseña | VRM.center', it: 'Reimpostazione della password | VRM.center', de: 'Zurücksetzen Ihres Passworts | VRM.center' },
    titre: { fr: 'Réinitialisez votre mot de passe', en: 'Reset your password', es: 'Restablezca su contraseña', it: 'Reimposti la sua password', de: 'Setzen Sie Ihr Passwort zurück' },
    texte: { fr: 'Ce lien vous permet de choisir un nouveau mot de passe. Si vous n’avez pas fait cette demande, ignorez ce message.', en: 'This link lets you choose a new password. If you did not make this request, ignore this message.', es: 'Este enlace le permite elegir una nueva contraseña. Si no ha hecho esta solicitud, ignore este mensaje.', it: 'Questo link le permette di scegliere una nuova password. Se non ha fatto questa richiesta, ignori questo messaggio.', de: 'Über diesen Link können Sie ein neues Passwort wählen. Wenn Sie dies nicht angefordert haben, ignorieren Sie diese Nachricht.' },
    bouton: { fr: 'Choisir un nouveau mot de passe', en: 'Choose a new password', es: 'Elegir una nueva contraseña', it: 'Scegli una nuova password', de: 'Neues Passwort wählen' },
    note: { fr: 'Le lien ne sert qu’une fois. Si vous avez demandé plusieurs e-mails, ouvrez le plus récent.', en: 'The link works only once. If you requested several emails, open the most recent one.', es: 'El enlace solo sirve una vez. Si pidió varios correos, abra el más reciente.', it: 'Il link vale una sola volta. Se ha richiesto più e-mail, apra la più recente.', de: 'Der Link gilt nur einmal. Haben Sie mehrere E-Mails angefordert, öffnen Sie die neueste.' } },
  { id: 'reauthentication', onglet: 'Reauthentication', famille: 'securite', code: '{{ .Token }}', codeDabord: true,
    sujet: { fr: 'Votre code de confirmation | VRM.center', en: 'Your confirmation code | VRM.center', es: 'Su código de confirmación | VRM.center', it: 'Il suo codice di conferma | VRM.center', de: 'Ihr Bestätigungscode | VRM.center' },
    titre: { fr: 'Code de confirmation', en: 'Confirmation code', es: 'Código de confirmación', it: 'Codice di conferma', de: 'Bestätigungscode' },
    texte: CODE_SEUL, validite: UNE_FOIS, note: PAS_DEMANDE_CODE },
];
// Les notifications de sécurité (Authentication → Emails → Security, à ALLUMER une par une). Variables : {{ .Email }},
// {{ .OldEmail }} (adresse changée), {{ .Provider }} (méthode reliée ou retirée), {{ .FactorType }} (double authentification).
const LIEN_SECURITE = 'https://vrm.center/?tab=settings&amp;section=appareils';   // (gardé pour les scripts qui le lisent ; plus posé)
const NAVIGATEUR = (fr, en, es, it, de) => ({ fr, en, es, it, de });
const SECURITE = [
  { id: 'password_changed', onglet: 'Password changed', securite: true, famille: 'securite',
    lignes: [['compte', '{{ .Email }}']],
    sujet: { fr: 'Votre mot de passe VRM.center a changé', en: 'Your VRM.center password has changed', es: 'Su contraseña de VRM.center ha cambiado', it: 'La password di VRM.center è cambiata', de: 'Ihr VRM.center-Passwort wurde geändert' },
    titre: { fr: 'Mot de passe modifié', en: 'Password changed', es: 'Contraseña modificada', it: 'Password modificata', de: 'Passwort geändert' },
    texte: NAVIGATEUR('Si vous n’êtes pas à l’origine du changement, ouvrez VRM.center depuis votre navigateur habituel et sécurisez votre compte.', 'If you did not make this change, open VRM.center from your usual browser and secure your account.', 'Si no ha realizado este cambio, abra VRM.center desde su navegador habitual y proteja su cuenta.', 'Se non è stato lei a fare la modifica, apra VRM.center dal suo browser abituale e protegga il suo account.', 'Wenn Sie diese Änderung nicht vorgenommen haben, öffnen Sie VRM.center in Ihrem gewohnten Browser und sichern Sie Ihr Konto.') },
  { id: 'email_changed', onglet: 'Email address changed', securite: true, famille: 'securite',
    lignes: [['ancienne', '{{ .OldEmail }}'], ['nouvelle', '{{ .Email }}']],
    sujet: { fr: 'L’adresse de votre compte a changé', en: 'Your account email address has changed', es: 'La dirección de su cuenta ha cambiado', it: 'L’indirizzo del suo account è cambiato', de: 'Die Adresse Ihres Kontos wurde geändert' },
    titre: { fr: 'Adresse modifiée', en: 'Address changed', es: 'Dirección modificada', it: 'Indirizzo modificato', de: 'Adresse geändert' },
    texte: NAVIGATEUR('Si vous n’avez pas demandé ce changement, ouvrez VRM.center depuis votre navigateur habituel et contactez l’assistance.', 'If you did not request this change, open VRM.center from your usual browser and contact support.', 'Si no ha solicitado este cambio, abra VRM.center desde su navegador habitual y contacte con el soporte.', 'Se non ha richiesto questa modifica, apra VRM.center dal suo browser abituale e contatti l’assistenza.', 'Wenn Sie diese Änderung nicht angefordert haben, öffnen Sie VRM.center in Ihrem gewohnten Browser und kontaktieren Sie den Support.'),
    bouton: { fr: 'Contacter l’assistance', en: 'Contact support', es: 'Contactar con el soporte', it: 'Contatta l’assistenza', de: 'Support kontaktieren' } },
  { id: 'identity_linked', onglet: 'Identity linked', securite: true, famille: 'securite',
    lignes: [['methode', '{{ .Provider }}'], ['compte', '{{ .Email }}']],
    sujet: { fr: 'Une méthode de connexion a été ajoutée', en: 'A sign-in method was added', es: 'Se ha añadido un método de acceso', it: 'È stato aggiunto un metodo di accesso', de: 'Eine Anmeldemethode wurde hinzugefügt' },
    titre: { fr: 'Nouvelle méthode de connexion', en: 'New sign-in method', es: 'Nuevo método de acceso', it: 'Nuovo metodo di accesso', de: 'Neue Anmeldemethode' },
    texte: NAVIGATEUR('Si vous ne reconnaissez pas cette modification, ouvrez VRM.center depuis votre navigateur habituel et vérifiez les accès à votre compte.', 'If you do not recognise this change, open VRM.center from your usual browser and check access to your account.', 'Si no reconoce este cambio, abra VRM.center desde su navegador habitual y revise los accesos a su cuenta.', 'Se non riconosce questa modifica, apra VRM.center dal suo browser abituale e verifichi gli accessi al suo account.', 'Wenn Sie diese Änderung nicht kennen, öffnen Sie VRM.center in Ihrem gewohnten Browser und prüfen Sie die Zugänge zu Ihrem Konto.') },
  { id: 'identity_unlinked', onglet: 'Identity unlinked', securite: true, famille: 'securite',
    lignes: [['methode', '{{ .Provider }}'], ['compte', '{{ .Email }}']],
    sujet: { fr: 'Une méthode de connexion a été retirée', en: 'A sign-in method was removed', es: 'Se ha quitado un método de acceso', it: 'È stato rimosso un metodo di accesso', de: 'Eine Anmeldemethode wurde entfernt' },
    titre: { fr: 'Méthode de connexion retirée', en: 'Sign-in method removed', es: 'Método de acceso quitado', it: 'Metodo di accesso rimosso', de: 'Anmeldemethode entfernt' },
    texte: NAVIGATEUR('Si vous n’avez pas fait ce changement, ouvrez VRM.center depuis votre navigateur habituel et vérifiez vos accès.', 'If you did not make this change, open VRM.center from your usual browser and check your access.', 'Si no ha hecho este cambio, abra VRM.center desde su navegador habitual y revise sus accesos.', 'Se non ha fatto questa modifica, apra VRM.center dal suo browser abituale e verifichi i suoi accessi.', 'Wenn Sie diese Änderung nicht vorgenommen haben, öffnen Sie VRM.center in Ihrem gewohnten Browser und prüfen Sie Ihre Zugänge.') },
  { id: 'mfa_factor_enrolled', onglet: 'MFA method added', securite: true, famille: 'securite',
    lignes: [['methode', '{{ .FactorType }}'], ['compte', '{{ .Email }}']],
    sujet: { fr: 'Double authentification activée', en: 'Two-factor authentication enabled', es: 'Autenticación en dos pasos activada', it: 'Autenticazione a due fattori attivata', de: 'Zwei-Faktor-Authentifizierung aktiviert' },
    titre: { fr: 'Votre compte est mieux protégé', en: 'Your account is better protected', es: 'Su cuenta está mejor protegida', it: 'Il suo account è più protetto', de: 'Ihr Konto ist besser geschützt' },
    texte: NAVIGATEUR('Gardez vos codes de secours en lieu sûr. Si vous n’avez pas activé la double authentification, ouvrez VRM.center depuis votre navigateur habituel.', 'Keep your backup codes somewhere safe. If you did not enable two-factor authentication, open VRM.center from your usual browser.', 'Guarde sus códigos de respaldo en un lugar seguro. Si no ha activado la autenticación en dos pasos, abra VRM.center desde su navegador habitual.', 'Conservi i codici di riserva in un luogo sicuro. Se non ha attivato l’autenticazione a due fattori, apra VRM.center dal suo browser abituale.', 'Bewahren Sie Ihre Backup-Codes sicher auf. Wenn Sie die Zwei-Faktor-Authentifizierung nicht aktiviert haben, öffnen Sie VRM.center in Ihrem gewohnten Browser.') },
  { id: 'mfa_factor_unenrolled', onglet: 'MFA method removed', securite: true, famille: 'securite',
    lignes: [['methode', '{{ .FactorType }}'], ['compte', '{{ .Email }}']],
    sujet: { fr: 'Double authentification désactivée', en: 'Two-factor authentication disabled', es: 'Autenticación en dos pasos desactivada', it: 'Autenticazione a due fattori disattivata', de: 'Zwei-Faktor-Authentifizierung deaktiviert' },
    titre: { fr: 'Protection désactivée', en: 'Protection disabled', es: 'Protección desactivada', it: 'Protezione disattivata', de: 'Schutz deaktiviert' },
    texte: NAVIGATEUR('Si vous n’avez pas effectué ce changement, ouvrez VRM.center depuis votre navigateur habituel pour sécuriser votre compte.', 'If you did not make this change, open VRM.center from your usual browser to secure your account.', 'Si no ha realizado este cambio, abra VRM.center desde su navegador habitual para proteger su cuenta.', 'Se non ha effettuato questa modifica, apra VRM.center dal suo browser abituale per proteggere il suo account.', 'Wenn Sie diese Änderung nicht vorgenommen haben, öffnen Sie VRM.center in Ihrem gewohnten Browser, um Ihr Konto zu sichern.') },
];
for (const m of SECURITE) MODELES.push(m);
// La forme par langue (m[l] = { apercu, titre, texte, … }), pour les scripts qui lisent `m.fr.titre`.
for (const m of MODELES) for (const l of LANGS5) {
  m[l] = { apercu: PRE[m.famille][l], titre: m.titre[l], texte: m.texte[l], codeTexte: m.codeTexte ? m.codeTexte[l] : '', validite: m.validite ? m.validite[l] : '',
    bouton: m.bouton ? m.bouton[l] : '', note: m.note ? m.note[l] : '', lignes: (m.lignes || []).map(([k, v]) => [LIB[k][l], v]), pied: 'VRM.center' };
}
void L5;

// Les langues, dans l'ordre des blocs du modèle ; le français est le bloc `else` (défaut).
const LANGUES = ['en', 'es', 'it', 'de', 'fr'];
const TETE = '{{- $l := printf "%v" .Data.langue -}}';
const { VERRE, teteVerre, phraseVerre, noteVerre, boutonVerre, codeVerre, lignesVerre, piedVerre, enveloppeVerre } = require('../api/_lib/mail-verre.js');
const SECOURS = { fr: 'Le bouton ne marche pas ? Copiez ce lien dans votre navigateur :', en: 'Button not working? Copy this link into your browser:',
  es: '¿El botón no funciona? Copie este enlace en su navegador:', it: 'Il pulsante non funziona? Copi questo link nel browser:', de: 'Der Button funktioniert nicht? Kopieren Sie diesen Link in Ihren Browser:' };
// Le code s'écrit d'UN bloc, `{{ .Token }}` seul (un appui long copie « 123456 ») ; jamais dans le préentête.
const CODE = '{{ .Token }}';
// « Adresse modifiée » : la victime n'a PLUS accès au compte — le bouton ÉCRIT à l'assistance depuis l'ancienne adresse
// (celle qui reçoit cet e-mail), l'ancienne et la nouvelle dans le message. L'adresse : src/contact.js, la seule source ;
// vide ⇒ aucun bouton (jamais une adresse inventée, §2.3).
const CONTACT = (() => { try { const s = fs.readFileSync(path.join(__dirname, '..', 'src', 'contact.js'), 'utf8'); const m = /export const CONTACT_EMAIL = '([^'@\s]+@[^'\s]+\.[^'\s]+)'/.exec(s); return m ? m[1] : ''; } catch (_) { return ''; } })();
const SUJET_VOL = { fr: 'Mon adresse VRM a été changée sans moi', en: 'My VRM email was changed without me', es: 'Cambiaron mi dirección de VRM sin mí', it: 'Il mio indirizzo VRM è stato cambiato senza di me', de: 'Meine VRM-Adresse wurde ohne mich geändert' };
const lienVol = (l) => `mailto:${CONTACT}?subject=${encodeURIComponent(SUJET_VOL[l])}&amp;body={{ .OldEmail }}%20-%3E%20{{ .Email }}`;   // les variables restent lisibles par le moteur de Supabase
const ins = (x) => String(x).replace(/ ([?!:;»])/g, '\u00A0$1');
const bloc = (m, l) => {
  // LA FORME DU KIT (api/_lib/mail-verre.js), la même que les e-mails que VRM envoie : « VRM.center », le titre, la phrase
  // (ou le code d'abord pour un e-mail de code, comme le modèle « code » du kit), les rangées, LE bouton, les notes, le pied.
  const t = m[l];
  const vol = m.id === 'email_changed' && CONTACT;
  const url = m.id === 'recovery' ? `${m.lien}&amp;l=${l}` : vol ? lienVol(l) : m.lien;
  const codeHtml = m.code ? codeVerre({ codeHtml: CODE }) : '';
  const corps = teteVerre({ titreHtml: t.titre })
    + (m.codeDabord
      ? codeHtml + phraseVerre(ins(t.texte), '0') + (t.validite ? noteVerre(ins(t.validite), '9px 0 0') : '')
      : phraseVerre(ins(t.texte)) + (m.code ? codeHtml + phraseVerre(ins(t.codeTexte), '0') + (t.validite ? noteVerre(ins(t.validite), '9px 0 0') : '') : ''))
    + lignesVerre(t.lignes)
    + (url && t.bouton ? boutonVerre({ urlHtml: url, motHtml: t.bouton }) : '')
    + (t.note ? noteVerre(ins(t.note)) : '');
  return enveloppeVerre({ lang: l, titreDoc: 'VRM.center', apercuHtml: t.apercu, corpsHtml: corps, piedHtml: piedVerre({ signatureHtml: t.pied }) });
};
void VERRE;

// (17 nov.) Un document entier par langue : `{{ if eq $l "en" }}` … `{{ else if eq $l "es" }}` …
// `{{ else }}` <le français> `{{ end }}`. `printf "%v"` : une langue absente rend "<nil>".
const html = (m) => [
  TETE,
  ...LANGUES.flatMap((l, i) => [l === 'fr' ? '{{ else }}' : `{{ ${i ? 'else ' : ''}if eq $l "${l}" }}`, bloc(m, l)]),
  `{{ end }}`,
  '',
].join('\n');
// Les blocs d'un modèle fabriqué, par langue (pour les audits) : { en, es, it, de, fr } ou null.
const blocsLangues = (src) => {
  const out = {};
  const marques = LANGUES.map((l, i) => (l === 'fr' ? '\n{{ else }}\n' : `\n{{ ${i ? 'else ' : ''}if eq $l "${l}" }}\n`));
  let pos = 0;
  const debuts = marques.map((mq) => { const k = src.indexOf(mq, pos); if (k >= 0) pos = k + mq.length; return k < 0 ? -1 : k + mq.length; });
  const fin = src.lastIndexOf('\n{{ end }}');
  if (debuts.some((d) => d < 0) || fin < 0) return null;
  LANGUES.forEach((l, i) => { out[l] = src.slice(debuts[i], i + 1 < LANGUES.length ? debuts[i + 1] - marques[i + 1].length : fin); });
  return out;
};

// Sujet : Supabase passe aussi le sujet au moteur de modèles (Go). Si un jour
// ce n'était plus le cas, `sujetFr` (français seul) se colle à la place.
const sujet = (m) => `${TETE}${LANGUES.map((l, i) => (l === 'fr' ? `{{ else }}${m.sujet.fr}` : `{{ ${i ? 'else ' : ''}if eq $l "${l}" }}${m.sujet[l]}`)).join('')}{{ end }}`;

const fichiers = () => {
  const out = {};
  for (const m of MODELES) { out[path.join(DOSSIER, `${m.id}.html`)] = html(m); out[path.join(DOSSIER_DOCS, `${m.id}.html`)] = html(m); }
  out[path.join(DOSSIER, 'sujets.json')] = JSON.stringify(Object.fromEntries(MODELES.map((m) => [m.id, { onglet: m.onglet, sujet: sujet(m), sujetFr: m.sujet.fr, sujetEn: m.sujet.en, sujetEs: m.sujet.es, sujetIt: m.sujet.it, sujetDe: m.sujet.de }])), null, 2) + '\n';
  return out;
};

module.exports = { DOSSIER_DOCS, SECURITE, LIEN_SECURITE, MODELES, html, sujet, fichiers, DOSSIER, LIEN_RECUPERATION, LANGUES, blocsLangues, SECOURS };

if (require.main === module) {
  const f = fichiers();
  if (process.argv.includes('--ecrire')) {
    fs.mkdirSync(DOSSIER, { recursive: true }); fs.mkdirSync(DOSSIER_DOCS, { recursive: true });
    for (const [p, c] of Object.entries(f)) fs.writeFileSync(p, c);
    console.log(`${Object.keys(f).length} fichiers écrits dans supabase/templates/ et docs/emails/supabase/.`);
  } else {
    const diff = Object.entries(f).filter(([p, c]) => !fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== c).map(([p]) => path.relative(RACINE, p));
    if (diff.length) { console.error('Modèles à refabriquer (node scripts/modeles-email.cjs --ecrire) : ' + diff.join(', ')); process.exit(1); }
    console.log(`OK : les ${MODELES.length} modèles et leurs sujets sont ceux de scripts/modeles-email.cjs.`);
  }
}
