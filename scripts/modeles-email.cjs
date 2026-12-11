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
// Style : « Verre dépoli » (15 nov.) — api/_lib/mail-verre.js, commun à tous les
// e-mails. Tables et styles en ligne (clients mail) ; le bloc <style> ne sert
// qu'au mode sombre et au téléphone des clients qui le lisent.
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const DOSSIER = path.join(RACINE, 'supabase', 'templates');
// (11 déc., lot emails-da-vrm) La copie « à coller » rangée avec le pas-à-pas de Julien : docs/emails/supabase/ (mêmes
// octets que supabase/templates/, vérifiés par --verifier ; supabase/templates reste lu par configurer-auth-production.mjs).
const DOSSIER_DOCS = path.join(RACINE, 'docs', 'emails', 'supabase');
const LIEN_RECUPERATION = 'https://vrm.center/recuperation.html#token_hash={{ .TokenHash }}&amp;type=recovery';

// Ordre de l'écran Supabase (Authentication → Emails → Templates).
const MODELES = [
  {
    id: 'confirmation', onglet: 'Confirm signup', cle: 'confirmation',
    sujet: { fr: 'Confirme ton adresse e-mail VRM', en: 'Confirm your VRM email address' },
    lien: '{{ .ConfirmationURL }}',
    // (29 nov., ext. 5.460) « Créer un compte » dans le panneau de l'extension passe par /otp `create_user:true` : Supabase
    // envoie CE modèle (pas « Magic Link »). Sans {{ .Token }}, aucun code n'arrivait et le panneau attendait en vain.
    code: '{{ .Token }}',
    fr: {
      apercu: 'Ton code VRM pour ouvrir ton espace.',
      titre: 'Confirme ton adresse e-mail',
      texte: 'Ton compte VRM est presque prêt. Tape ce code là où VRM te le demande (l’extension ou l’app) pour confirmer ton adresse.',
      legende: 'Ton code VRM — valable 1 h, une seule fois',
      ou: 'Ou touche le bouton pour confirmer sur cet appareil :',
      bouton: 'Confirmer mon adresse',
      pied: 'Tu reçois cet e-mail parce qu’un compte VRM vient d’être créé avec l’adresse {{ .Email }}. Si ce n’est pas toi, ignore-le : aucun compte ne sera activé.',
    },
    en: {
      apercu: 'Your VRM code to open your workspace.',
      titre: 'Confirm your email address',
      texte: 'Your VRM account is almost ready. Enter this code where VRM asks for it (the extension or the app) to confirm your address.',
      legende: 'Your VRM code — valid for 1 hour, single use',
      ou: 'Or tap the button to confirm on this device:',
      bouton: 'Confirm my address',
      pied: 'You’re receiving this email because a VRM account was just created with {{ .Email }}. If this wasn’t you, ignore it: no account will be activated.',
    },
  },
  {
    id: 'invite', onglet: 'Invite user', cle: 'invite',
    sujet: { fr: 'On t’invite sur VRM', en: 'You’re invited to VRM' },
    lien: '{{ .ConfirmationURL }}',
    fr: {
      apercu: 'Accepte l’invitation et choisis ton mot de passe.',
      titre: 'On t’invite sur VRM',
      texte: 'Tu es invité à rejoindre VRM, l’outil qui range tes ventes, tes colis et tes chiffres. Touche le bouton pour accepter.',
      bouton: 'Accepter l’invitation',
      pied: 'Tu reçois cet e-mail parce que quelqu’un t’a invité sur VRM avec l’adresse {{ .Email }}. Si tu ne t’y attendais pas, ignore-le.',
    },
    en: {
      apercu: 'Accept the invitation and choose your password.',
      titre: 'You’re invited to VRM',
      texte: 'You’ve been invited to join VRM, the tool that keeps your sales, parcels and numbers in order. Tap the button to accept.',
      bouton: 'Accept the invitation',
      pied: 'You’re receiving this email because someone invited you to VRM with {{ .Email }}. If you weren’t expecting it, ignore it.',
    },
  },
  {
    id: 'magic_link', onglet: 'Magic Link', cle: 'magic_link',
    // (8 nov.) L'extension 5.330 connecte par CODE reçu par e-mail
    // (signInWithOtp puis verify type email) : le code en grand, ET le bouton.
    sujet: { fr: 'Ton code VRM', en: 'Your VRM code' },
    lien: '{{ .ConfirmationURL }}',
    code: '{{ .Token }}',
    fr: {
      apercu: 'Ton code VRM pour te connecter, valable 1 h.',
      titre: 'Ton code de connexion',
      texte: 'Saisis ce code là où VRM te le demande (l’extension ou l’app) pour te connecter sans mot de passe.',
      legende: 'Ton code VRM — valable 1 h, une seule fois',
      ou: 'Ou touche le bouton pour te connecter sur cet appareil :',
      bouton: 'Me connecter',
      pied: 'Tu reçois cet e-mail parce qu’une connexion a été demandée pour {{ .Email }}. Si ce n’est pas toi, ignore-le et ne donne ce code à personne : personne ne peut se connecter sans lui.',
    },
    en: {
      apercu: 'Your VRM code to sign in, valid for 1 hour.',
      titre: 'Your sign-in code',
      texte: 'Enter this code where VRM asks for it (the extension or the app) to sign in without a password.',
      legende: 'Your VRM code — valid for 1 hour, single use',
      ou: 'Or tap the button to sign in on this device:',
      bouton: 'Sign me in',
      pied: 'You’re receiving this email because a sign-in was requested for {{ .Email }}. If this wasn’t you, ignore it and don’t share this code: nobody can sign in without it.',
    },
  },
  {
    id: 'email_change', onglet: 'Change Email Address', cle: 'email_change',
    sujet: { fr: 'Confirme ta nouvelle adresse VRM', en: 'Confirm your new VRM email address' },
    lien: '{{ .ConfirmationURL }}',
    fr: {
      apercu: 'Confirme le changement d’adresse de ton compte VRM.',
      titre: 'Confirme ta nouvelle adresse',
      texte: 'Tu as demandé à remplacer <b>{{ .Email }}</b> par <b>{{ .NewEmail }}</b> sur ton compte VRM. Touche le bouton pour confirmer.',
      bouton: 'Confirmer la nouvelle adresse',
      pied: 'Tu reçois cet e-mail parce qu’un changement d’adresse a été demandé sur ton compte VRM. Si ce n’est pas toi, ignore-le et change ton mot de passe.',
    },
    en: {
      apercu: 'Confirm the new email address of your VRM account.',
      titre: 'Confirm your new address',
      texte: 'You asked to replace <b>{{ .Email }}</b> with <b>{{ .NewEmail }}</b> on your VRM account. Tap the button to confirm.',
      bouton: 'Confirm the new address',
      pied: 'You’re receiving this email because an address change was requested on your VRM account. If this wasn’t you, ignore it and change your password.',
    },
  },
  {
    id: 'recovery', onglet: 'Reset Password', cle: 'recovery',
    sujet: { fr: 'Choisis un nouveau mot de passe VRM', en: 'Choose a new VRM password' },
    // La forme qui marche : la page vérifie le jeton elle-même (un robot qui
    // « visite » le lien pour l'analyser ne le consomme pas).
    lien: LIEN_RECUPERATION,
    fr: {
      apercu: 'Touche le bouton pour choisir un nouveau mot de passe.',
      titre: 'Choisis un nouveau mot de passe',
      texte: 'Tu as demandé à changer le mot de passe de ton compte VRM. Touche le bouton : une page s’ouvre pour en choisir un nouveau.',
      bouton: 'Changer mon mot de passe',
      note: 'Le lien ne marche qu’une fois. Si tu as demandé plusieurs e-mails, ouvre le plus récent.',
      pied: 'Tu reçois cet e-mail parce qu’un nouveau mot de passe a été demandé pour {{ .Email }}. Si ce n’est pas toi, ignore-le : ton mot de passe ne change pas.',
    },
    en: {
      apercu: 'Tap the button to choose a new password.',
      titre: 'Choose a new password',
      texte: 'You asked to change the password of your VRM account. Tap the button: a page opens where you can choose a new one.',
      bouton: 'Choose a new password',
      note: 'The link only works once. If you asked for several emails, open the most recent one.',
      pied: 'You’re receiving this email because a new password was requested for {{ .Email }}. If this wasn’t you, ignore it: your password stays the same.',
    },
  },
  {
    id: 'reauthentication', onglet: 'Reauthentication', cle: 'reauthentication',
    sujet: { fr: 'Ton code de confirmation VRM', en: 'Your VRM confirmation code' },
    code: '{{ .Token }}',
    fr: {
      legende: 'Ton code VRM — une seule fois',
      apercu: 'Ton code pour confirmer que c’est bien toi.',
      titre: 'Ton code de confirmation',
      texte: 'Saisis ce code dans VRM pour confirmer que c’est bien toi. Il ne marche qu’une fois.',
      pied: 'Tu reçois cet e-mail parce qu’une action protégée a été demandée sur ton compte VRM ({{ .Email }}). Si ce n’est pas toi, ne donne ce code à personne et change ton mot de passe.',
    },
    en: {
      legende: 'Your VRM code — single use',
      apercu: 'Your code to confirm it’s really you.',
      titre: 'Your confirmation code',
      texte: 'Enter this code in VRM to confirm it’s really you. It only works once.',
      pied: 'You’re receiving this email because a protected action was requested on your VRM account ({{ .Email }}). If this wasn’t you, don’t share this code and change your password.',
    },
  },
];

// (17 nov., « Améliore les emails aussi ») LES CINQ LANGUES DE L'APP (src/i18n) : l'espagnol,
// l'italien et l'allemand rejoignent le français et l'anglais. `user_metadata.langue` vaut
// fr · en · es · it · de (src/langueCompte.js, `LANGUES_COMPTE`) ; toute autre valeur ⇒ français.
const AUTRES = {
  confirmation: {
    sujet: { es: 'Confirma tu correo de VRM', it: 'Conferma il tuo indirizzo e-mail VRM', de: 'Bestätige deine VRM-E-Mail-Adresse' },
    es: { apercu: 'Tu código de VRM para abrir tu espacio.', titre: 'Confirma tu correo', texte: 'Tu cuenta VRM está casi lista. Escribe este código donde VRM te lo pida (la extensión o la app) para confirmar tu dirección.', legende: 'Tu código de VRM — válido 1 h, un solo uso', ou: 'O pulsa el botón para confirmar en este dispositivo:', bouton: 'Confirmar mi dirección', pied: 'Recibes este correo porque se acaba de crear una cuenta VRM con la dirección {{ .Email }}. Si no has sido tú, ignóralo: no se activará ninguna cuenta.' },
    it: { apercu: 'Il tuo codice VRM per aprire il tuo spazio.', titre: 'Conferma il tuo indirizzo e-mail', texte: 'Il tuo account VRM è quasi pronto. Inserisci questo codice dove VRM te lo chiede (l’estensione o l’app) per confermare l’indirizzo.', legende: 'Il tuo codice VRM — valido 1 ora, una sola volta', ou: 'Oppure tocca il pulsante per confermare su questo dispositivo:', bouton: 'Conferma il mio indirizzo', pied: 'Ricevi questa e-mail perché è appena stato creato un account VRM con l’indirizzo {{ .Email }}. Se non sei stato tu, ignorala: nessun account sarà attivato.' },
    de: { apercu: 'Dein VRM-Code, um deinen Bereich zu öffnen.', titre: 'Bestätige deine E-Mail-Adresse', texte: 'Dein VRM-Konto ist fast fertig. Gib diesen Code dort ein, wo VRM danach fragt (Erweiterung oder App), um deine Adresse zu bestätigen.', legende: 'Dein VRM-Code — 1 Stunde gültig, nur einmal', ou: 'Oder tippe auf den Button, um auf diesem Gerät zu bestätigen:', bouton: 'Meine Adresse bestätigen', pied: 'Du erhältst diese E-Mail, weil gerade ein VRM-Konto mit der Adresse {{ .Email }} erstellt wurde. Warst du das nicht, ignoriere sie: Es wird kein Konto aktiviert.' },
  },
  invite: {
    sujet: { es: 'Te invitan a VRM', it: 'Sei invitato su VRM', de: 'Du bist zu VRM eingeladen' },
    es: { apercu: 'Acepta la invitación y elige tu contraseña.', titre: 'Te invitan a VRM', texte: 'Te invitan a unirte a VRM, la herramienta que ordena tus ventas, tus paquetes y tus cifras. Pulsa el botón para aceptar.', bouton: 'Aceptar la invitación', pied: 'Recibes este correo porque alguien te ha invitado a VRM con la dirección {{ .Email }}. Si no lo esperabas, ignóralo.' },
    it: { apercu: 'Accetta l’invito e scegli la tua password.', titre: 'Sei invitato su VRM', texte: 'Sei invitato a unirti a VRM, lo strumento che mette in ordine vendite, pacchi e cifre. Tocca il pulsante per accettare.', bouton: 'Accetta l’invito', pied: 'Ricevi questa e-mail perché qualcuno ti ha invitato su VRM con l’indirizzo {{ .Email }}. Se non te lo aspettavi, ignorala.' },
    de: { apercu: 'Nimm die Einladung an und wähle dein Passwort.', titre: 'Du bist zu VRM eingeladen', texte: 'Du bist eingeladen, VRM beizutreten, dem Tool, das deine Verkäufe, Pakete und Zahlen ordnet. Tippe auf den Button, um anzunehmen.', bouton: 'Einladung annehmen', pied: 'Du erhältst diese E-Mail, weil dich jemand mit der Adresse {{ .Email }} zu VRM eingeladen hat. Hast du das nicht erwartet, ignoriere sie.' },
  },
  magic_link: {
    sujet: { es: 'Tu código de VRM', it: 'Il tuo codice VRM', de: 'Dein VRM-Code' },
    es: { apercu: 'Tu código de VRM para iniciar sesión, válido 1 h.', titre: 'Tu código de acceso', texte: 'Escribe este código donde VRM te lo pida (la extensión o la app) para iniciar sesión sin contraseña.', legende: 'Tu código de VRM — válido 1 h, un solo uso', ou: 'O pulsa el botón para iniciar sesión en este dispositivo:', bouton: 'Iniciar sesión', pied: 'Recibes este correo porque se ha pedido un inicio de sesión para {{ .Email }}. Si no has sido tú, ignóralo y no des este código a nadie: nadie puede entrar sin él.' },
    it: { apercu: 'Il tuo codice VRM per accedere, valido 1 ora.', titre: 'Il tuo codice di accesso', texte: 'Inserisci questo codice dove VRM te lo chiede (l’estensione o l’app) per accedere senza password.', legende: 'Il tuo codice VRM — valido 1 ora, una sola volta', ou: 'Oppure tocca il pulsante per accedere su questo dispositivo:', bouton: 'Accedi', pied: 'Ricevi questa e-mail perché è stato chiesto un accesso per {{ .Email }}. Se non sei stato tu, ignorala e non dare questo codice a nessuno: nessuno può accedere senza.' },
    de: { apercu: 'Dein VRM-Code zum Anmelden, 1 Stunde gültig.', titre: 'Dein Anmeldecode', texte: 'Gib diesen Code dort ein, wo VRM danach fragt (Erweiterung oder App), um dich ohne Passwort anzumelden.', legende: 'Dein VRM-Code — 1 Stunde gültig, nur einmal', ou: 'Oder tippe auf den Button, um dich auf diesem Gerät anzumelden:', bouton: 'Anmelden', pied: 'Du erhältst diese E-Mail, weil eine Anmeldung für {{ .Email }} angefordert wurde. Warst du das nicht, ignoriere sie und gib diesen Code an niemanden weiter: Ohne ihn kann sich niemand anmelden.' },
  },
  email_change: {
    sujet: { es: 'Confirma tu nueva dirección de VRM', it: 'Conferma il tuo nuovo indirizzo VRM', de: 'Bestätige deine neue VRM-Adresse' },
    es: { apercu: 'Confirma el cambio de dirección de tu cuenta VRM.', titre: 'Confirma tu nueva dirección', texte: 'Has pedido sustituir <b>{{ .Email }}</b> por <b>{{ .NewEmail }}</b> en tu cuenta VRM. Pulsa el botón para confirmar.', bouton: 'Confirmar la nueva dirección', pied: 'Recibes este correo porque se ha pedido un cambio de dirección en tu cuenta VRM. Si no has sido tú, ignóralo y cambia tu contraseña.' },
    it: { apercu: 'Conferma il cambio di indirizzo del tuo account VRM.', titre: 'Conferma il tuo nuovo indirizzo', texte: 'Hai chiesto di sostituire <b>{{ .Email }}</b> con <b>{{ .NewEmail }}</b> sul tuo account VRM. Tocca il pulsante per confermare.', bouton: 'Conferma il nuovo indirizzo', pied: 'Ricevi questa e-mail perché è stato chiesto un cambio di indirizzo sul tuo account VRM. Se non sei stato tu, ignorala e cambia la password.' },
    de: { apercu: 'Bestätige die Adressänderung deines VRM-Kontos.', titre: 'Bestätige deine neue Adresse', texte: 'Du möchtest <b>{{ .Email }}</b> in deinem VRM-Konto durch <b>{{ .NewEmail }}</b> ersetzen. Tippe auf den Button, um zu bestätigen.', bouton: 'Neue Adresse bestätigen', pied: 'Du erhältst diese E-Mail, weil in deinem VRM-Konto eine Adressänderung angefordert wurde. Warst du das nicht, ignoriere sie und ändere dein Passwort.' },
  },
  recovery: {
    sujet: { es: 'Elige una nueva contraseña de VRM', it: 'Scegli una nuova password VRM', de: 'Wähle ein neues VRM-Passwort' },
    es: { apercu: 'Pulsa el botón para elegir una nueva contraseña.', titre: 'Elige una nueva contraseña', texte: 'Has pedido cambiar la contraseña de tu cuenta VRM. Pulsa el botón: se abre una página para elegir una nueva.', bouton: 'Cambiar mi contraseña', note: 'El enlace solo funciona una vez. Si pediste varios correos, abre el más reciente.', pied: 'Recibes este correo porque se ha pedido una nueva contraseña para {{ .Email }}. Si no has sido tú, ignóralo: tu contraseña no cambia.' },
    it: { apercu: 'Tocca il pulsante per scegliere una nuova password.', titre: 'Scegli una nuova password', texte: 'Hai chiesto di cambiare la password del tuo account VRM. Tocca il pulsante: si apre una pagina per sceglierne una nuova.', bouton: 'Cambia la mia password', note: 'Il link funziona una sola volta. Se hai chiesto più e-mail, apri la più recente.', pied: 'Ricevi questa e-mail perché è stata chiesta una nuova password per {{ .Email }}. Se non sei stato tu, ignorala: la tua password non cambia.' },
    de: { apercu: 'Tippe auf den Button, um ein neues Passwort zu wählen.', titre: 'Wähle ein neues Passwort', texte: 'Du möchtest das Passwort deines VRM-Kontos ändern. Tippe auf den Button: Eine Seite öffnet sich, auf der du ein neues wählst.', bouton: 'Mein Passwort ändern', note: 'Der Link funktioniert nur einmal. Hast du mehrere E-Mails angefordert, öffne die neueste.', pied: 'Du erhältst diese E-Mail, weil für {{ .Email }} ein neues Passwort angefordert wurde. Warst du das nicht, ignoriere sie: Dein Passwort bleibt gleich.' },
  },
  reauthentication: {
    sujet: { es: 'Tu código de confirmación de VRM', it: 'Il tuo codice di conferma VRM', de: 'Dein VRM-Bestätigungscode' },
    es: { legende: 'Tu código de VRM — un solo uso', apercu: 'Tu código para confirmar que eres tú.', titre: 'Tu código de confirmación', texte: 'Escribe este código en VRM para confirmar que eres tú. Solo funciona una vez.', pied: 'Recibes este correo porque se ha pedido una acción protegida en tu cuenta VRM ({{ .Email }}). Si no has sido tú, no des este código a nadie y cambia tu contraseña.' },
    it: { legende: 'Il tuo codice VRM — una sola volta', apercu: 'Il tuo codice per confermare che sei proprio tu.', titre: 'Il tuo codice di conferma', texte: 'Inserisci questo codice in VRM per confermare che sei proprio tu. Funziona una sola volta.', pied: 'Ricevi questa e-mail perché è stata chiesta un’azione protetta sul tuo account VRM ({{ .Email }}). Se non sei stato tu, non dare questo codice a nessuno e cambia la password.' },
    de: { legende: 'Dein VRM-Code — nur einmal', apercu: 'Dein Code, um zu bestätigen, dass du es bist.', titre: 'Dein Bestätigungscode', texte: 'Gib diesen Code in VRM ein, um zu bestätigen, dass du es bist. Er funktioniert nur einmal.', pied: 'Du erhältst diese E-Mail, weil in deinem VRM-Konto ({{ .Email }}) eine geschützte Aktion angefordert wurde. Warst du das nicht, gib diesen Code an niemanden weiter und ändere dein Passwort.' },
  },
};
for (const m of MODELES) { const a = AUTRES[m.id]; Object.assign(m.sujet, a.sujet); m.es = a.es; m.it = a.it; m.de = a.de; }
// (1er déc., lot mails-cycle — Julien : « les codes de vérification quand on relie à Discord, Google etc. ») LES SIX
// NOTIFICATIONS DE SÉCURITÉ de Supabase (Authentication → Emails → onglet « Security » : à ALLUMER une par une) :
// mot de passe changé, adresse changée, identité reliée (Google, Discord…), identité retirée, double vérification
// ajoutée ou retirée. Pas de code : un fait, et UN bouton « Ce n'est pas moi » qui ouvre Réglages → Appareils
// connectés (déconnecter, changer le mot de passe). Variables de Supabase : {{ .Email }} partout, {{ .OldEmail }}
// (adresse changée), {{ .Provider }} (identité), {{ .FactorType }} (double vérification).
const LIEN_SECURITE = 'https://vrm.center/?tab=settings&amp;section=appareils';
const SECURITE = [
  { id: 'password_changed', onglet: 'Password changed', securite: true, lien: LIEN_SECURITE,
    sujet: { fr: 'Ton mot de passe VRM a changé', en: 'Your VRM password was changed', es: 'Tu contraseña de VRM ha cambiado', it: 'La tua password VRM è cambiata', de: 'Dein VRM-Passwort wurde geändert' },
    fr: { apercu: 'Si ce n’est pas toi, un toucher pour sécuriser ton compte.', titre: 'Ton mot de passe a changé', texte: 'Le mot de passe de ton compte VRM ({{ .Email }}) vient d’être changé.', bouton: 'Ce n’est pas moi', note: 'C’est toi ? Rien à faire.', pied: 'Tu reçois cet e-mail pour la sécurité de ton compte VRM : il part à chaque changement de mot de passe.' },
    en: { apercu: 'If this wasn’t you, one tap to secure your account.', titre: 'Your password was changed', texte: 'The password of your VRM account ({{ .Email }}) was just changed.', bouton: 'This wasn’t me', note: 'Was it you? Nothing to do.', pied: 'You’re receiving this email for the security of your VRM account: it’s sent on every password change.' },
    es: { apercu: 'Si no has sido tú, un toque para proteger tu cuenta.', titre: 'Tu contraseña ha cambiado', texte: 'La contraseña de tu cuenta VRM ({{ .Email }}) se acaba de cambiar.', bouton: 'No he sido yo', note: '¿Has sido tú? No tienes que hacer nada.', pied: 'Recibes este correo por la seguridad de tu cuenta VRM: se envía en cada cambio de contraseña.' },
    it: { apercu: 'Se non sei stato tu, un tocco per proteggere l’account.', titre: 'La tua password è cambiata', texte: 'La password del tuo account VRM ({{ .Email }}) è appena stata cambiata.', bouton: 'Non sono stato io', note: 'Sei stato tu? Non devi fare nulla.', pied: 'Ricevi questa e-mail per la sicurezza del tuo account VRM: parte a ogni cambio di password.' },
    de: { apercu: 'Warst du das nicht? Ein Tippen sichert dein Konto.', titre: 'Dein Passwort wurde geändert', texte: 'Das Passwort deines VRM-Kontos ({{ .Email }}) wurde gerade geändert.', bouton: 'Das war ich nicht', note: 'Warst du es? Nichts zu tun.', pied: 'Du erhältst diese E-Mail zur Sicherheit deines VRM-Kontos: Sie kommt bei jeder Passwortänderung.' } },
  { id: 'email_changed', onglet: 'Email address changed', securite: true, lien: LIEN_SECURITE,
    sujet: { fr: 'L’adresse de ton compte VRM a changé', en: 'Your VRM email address was changed', es: 'La dirección de tu cuenta VRM ha cambiado', it: 'L’indirizzo del tuo account VRM è cambiato', de: 'Die Adresse deines VRM-Kontos wurde geändert' },
    fr: { apercu: 'Si ce n’est pas toi, un toucher pour sécuriser ton compte.', titre: 'Ton adresse a changé', texte: 'Ton compte VRM n’utilise plus <b>{{ .OldEmail }}</b> : il utilise maintenant <b>{{ .Email }}</b>.', bouton: 'Ce n’est pas moi', note: 'C’est toi ? Rien à faire.', pied: 'Tu reçois cet e-mail pour la sécurité de ton compte VRM : il part à chaque changement d’adresse.' },
    en: { apercu: 'If this wasn’t you, one tap to secure your account.', titre: 'Your email address was changed', texte: 'Your VRM account no longer uses <b>{{ .OldEmail }}</b>: it now uses <b>{{ .Email }}</b>.', bouton: 'This wasn’t me', note: 'Was it you? Nothing to do.', pied: 'You’re receiving this email for the security of your VRM account: it’s sent on every address change.' },
    es: { apercu: 'Si no has sido tú, un toque para proteger tu cuenta.', titre: 'Tu dirección ha cambiado', texte: 'Tu cuenta VRM ya no usa <b>{{ .OldEmail }}</b>: ahora usa <b>{{ .Email }}</b>.', bouton: 'No he sido yo', note: '¿Has sido tú? No tienes que hacer nada.', pied: 'Recibes este correo por la seguridad de tu cuenta VRM: se envía en cada cambio de dirección.' },
    it: { apercu: 'Se non sei stato tu, un tocco per proteggere l’account.', titre: 'Il tuo indirizzo è cambiato', texte: 'Il tuo account VRM non usa più <b>{{ .OldEmail }}</b>: ora usa <b>{{ .Email }}</b>.', bouton: 'Non sono stato io', note: 'Sei stato tu? Non devi fare nulla.', pied: 'Ricevi questa e-mail per la sicurezza del tuo account VRM: parte a ogni cambio di indirizzo.' },
    de: { apercu: 'Warst du das nicht? Ein Tippen sichert dein Konto.', titre: 'Deine Adresse wurde geändert', texte: 'Dein VRM-Konto verwendet nicht mehr <b>{{ .OldEmail }}</b>, sondern jetzt <b>{{ .Email }}</b>.', bouton: 'Das war ich nicht', note: 'Warst du es? Nichts zu tun.', pied: 'Du erhältst diese E-Mail zur Sicherheit deines VRM-Kontos: Sie kommt bei jeder Adressänderung.' } },
  { id: 'identity_linked', onglet: 'Identity linked', securite: true, lien: LIEN_SECURITE,
    sujet: { fr: 'Nouvelle connexion reliée à ton compte VRM', en: 'A new sign-in was linked to your VRM account', es: 'Nuevo acceso vinculado a tu cuenta VRM', it: 'Nuovo accesso collegato al tuo account VRM', de: 'Neue Anmeldung mit deinem VRM-Konto verknüpft' },
    fr: { apercu: 'Tu peux maintenant te connecter avec {{ .Provider }}.', titre: 'Nouvelle connexion reliée', texte: 'Ton compte VRM ({{ .Email }}) peut maintenant s’ouvrir avec <b>{{ .Provider }}</b>.', bouton: 'Ce n’est pas moi', note: 'C’est toi ? Rien à faire.', pied: 'Tu reçois cet e-mail pour la sécurité de ton compte VRM : il part chaque fois qu’un moyen de connexion est relié.' },
    en: { apercu: 'You can now sign in with {{ .Provider }}.', titre: 'New sign-in linked', texte: 'Your VRM account ({{ .Email }}) can now be opened with <b>{{ .Provider }}</b>.', bouton: 'This wasn’t me', note: 'Was it you? Nothing to do.', pied: 'You’re receiving this email for the security of your VRM account: it’s sent whenever a sign-in method is linked.' },
    es: { apercu: 'Ya puedes iniciar sesión con {{ .Provider }}.', titre: 'Nuevo acceso vinculado', texte: 'Tu cuenta VRM ({{ .Email }}) ya se puede abrir con <b>{{ .Provider }}</b>.', bouton: 'No he sido yo', note: '¿Has sido tú? No tienes que hacer nada.', pied: 'Recibes este correo por la seguridad de tu cuenta VRM: se envía cada vez que se vincula un método de acceso.' },
    it: { apercu: 'Ora puoi accedere con {{ .Provider }}.', titre: 'Nuovo accesso collegato', texte: 'Il tuo account VRM ({{ .Email }}) ora si può aprire con <b>{{ .Provider }}</b>.', bouton: 'Non sono stato io', note: 'Sei stato tu? Non devi fare nulla.', pied: 'Ricevi questa e-mail per la sicurezza del tuo account VRM: parte ogni volta che si collega un metodo di accesso.' },
    de: { apercu: 'Du kannst dich jetzt mit {{ .Provider }} anmelden.', titre: 'Neue Anmeldung verknüpft', texte: 'Dein VRM-Konto ({{ .Email }}) lässt sich jetzt mit <b>{{ .Provider }}</b> öffnen.', bouton: 'Das war ich nicht', note: 'Warst du es? Nichts zu tun.', pied: 'Du erhältst diese E-Mail zur Sicherheit deines VRM-Kontos: Sie kommt, wenn eine Anmeldemethode verknüpft wird.' } },
  { id: 'identity_unlinked', onglet: 'Identity unlinked', securite: true, lien: LIEN_SECURITE,
    sujet: { fr: 'Une connexion a été retirée de ton compte VRM', en: 'A sign-in was removed from your VRM account', es: 'Se ha quitado un acceso de tu cuenta VRM', it: 'Un accesso è stato rimosso dal tuo account VRM', de: 'Eine Anmeldung wurde von deinem VRM-Konto entfernt' },
    fr: { apercu: '{{ .Provider }} n’ouvre plus ton compte.', titre: 'Connexion retirée', texte: 'Ton compte VRM ({{ .Email }}) ne s’ouvre plus avec <b>{{ .Provider }}</b>.', bouton: 'Ce n’est pas moi', note: 'C’est toi ? Rien à faire.', pied: 'Tu reçois cet e-mail pour la sécurité de ton compte VRM : il part chaque fois qu’un moyen de connexion est retiré.' },
    en: { apercu: '{{ .Provider }} no longer opens your account.', titre: 'Sign-in removed', texte: 'Your VRM account ({{ .Email }}) can no longer be opened with <b>{{ .Provider }}</b>.', bouton: 'This wasn’t me', note: 'Was it you? Nothing to do.', pied: 'You’re receiving this email for the security of your VRM account: it’s sent whenever a sign-in method is removed.' },
    es: { apercu: '{{ .Provider }} ya no abre tu cuenta.', titre: 'Acceso quitado', texte: 'Tu cuenta VRM ({{ .Email }}) ya no se abre con <b>{{ .Provider }}</b>.', bouton: 'No he sido yo', note: '¿Has sido tú? No tienes que hacer nada.', pied: 'Recibes este correo por la seguridad de tu cuenta VRM: se envía cada vez que se quita un método de acceso.' },
    it: { apercu: '{{ .Provider }} non apre più il tuo account.', titre: 'Accesso rimosso', texte: 'Il tuo account VRM ({{ .Email }}) non si apre più con <b>{{ .Provider }}</b>.', bouton: 'Non sono stato io', note: 'Sei stato tu? Non devi fare nulla.', pied: 'Ricevi questa e-mail per la sicurezza del tuo account VRM: parte ogni volta che si rimuove un metodo di accesso.' },
    de: { apercu: '{{ .Provider }} öffnet dein Konto nicht mehr.', titre: 'Anmeldung entfernt', texte: 'Dein VRM-Konto ({{ .Email }}) lässt sich nicht mehr mit <b>{{ .Provider }}</b> öffnen.', bouton: 'Das war ich nicht', note: 'Warst du es? Nichts zu tun.', pied: 'Du erhältst diese E-Mail zur Sicherheit deines VRM-Kontos: Sie kommt, wenn eine Anmeldemethode entfernt wird.' } },
  { id: 'mfa_factor_enrolled', onglet: 'MFA method added', securite: true, lien: LIEN_SECURITE,
    sujet: { fr: 'Double vérification ajoutée à ton compte VRM', en: 'Two-step verification added to your VRM account', es: 'Verificación en dos pasos añadida a tu cuenta VRM', it: 'Verifica in due passaggi aggiunta al tuo account VRM', de: 'Zwei-Schritt-Bestätigung zu deinem VRM-Konto hinzugefügt' },
    fr: { apercu: 'Ton compte est mieux protégé.', titre: 'Double vérification ajoutée', texte: 'Une méthode de double vérification ({{ .FactorType }}) protège maintenant ton compte VRM ({{ .Email }}).', bouton: 'Ce n’est pas moi', note: 'C’est toi ? Rien à faire.', pied: 'Tu reçois cet e-mail pour la sécurité de ton compte VRM.' },
    en: { apercu: 'Your account is better protected.', titre: 'Two-step verification added', texte: 'A two-step verification method ({{ .FactorType }}) now protects your VRM account ({{ .Email }}).', bouton: 'This wasn’t me', note: 'Was it you? Nothing to do.', pied: 'You’re receiving this email for the security of your VRM account.' },
    es: { apercu: 'Tu cuenta está mejor protegida.', titre: 'Verificación en dos pasos añadida', texte: 'Un método de verificación en dos pasos ({{ .FactorType }}) protege ahora tu cuenta VRM ({{ .Email }}).', bouton: 'No he sido yo', note: '¿Has sido tú? No tienes que hacer nada.', pied: 'Recibes este correo por la seguridad de tu cuenta VRM.' },
    it: { apercu: 'Il tuo account è più protetto.', titre: 'Verifica in due passaggi aggiunta', texte: 'Un metodo di verifica in due passaggi ({{ .FactorType }}) ora protegge il tuo account VRM ({{ .Email }}).', bouton: 'Non sono stato io', note: 'Sei stato tu? Non devi fare nulla.', pied: 'Ricevi questa e-mail per la sicurezza del tuo account VRM.' },
    de: { apercu: 'Dein Konto ist besser geschützt.', titre: 'Zwei-Schritt-Bestätigung hinzugefügt', texte: 'Eine Methode zur Zwei-Schritt-Bestätigung ({{ .FactorType }}) schützt jetzt dein VRM-Konto ({{ .Email }}).', bouton: 'Das war ich nicht', note: 'Warst du es? Nichts zu tun.', pied: 'Du erhältst diese E-Mail zur Sicherheit deines VRM-Kontos.' } },
  { id: 'mfa_factor_unenrolled', onglet: 'MFA method removed', securite: true, lien: LIEN_SECURITE,
    sujet: { fr: 'Double vérification retirée de ton compte VRM', en: 'Two-step verification removed from your VRM account', es: 'Verificación en dos pasos quitada de tu cuenta VRM', it: 'Verifica in due passaggi rimossa dal tuo account VRM', de: 'Zwei-Schritt-Bestätigung von deinem VRM-Konto entfernt' },
    fr: { apercu: 'Si ce n’est pas toi, un toucher pour sécuriser ton compte.', titre: 'Double vérification retirée', texte: 'Une méthode de double vérification ({{ .FactorType }}) a été retirée de ton compte VRM ({{ .Email }}).', bouton: 'Ce n’est pas moi', note: 'C’est toi ? Rien à faire.', pied: 'Tu reçois cet e-mail pour la sécurité de ton compte VRM.' },
    en: { apercu: 'If this wasn’t you, one tap to secure your account.', titre: 'Two-step verification removed', texte: 'A two-step verification method ({{ .FactorType }}) was removed from your VRM account ({{ .Email }}).', bouton: 'This wasn’t me', note: 'Was it you? Nothing to do.', pied: 'You’re receiving this email for the security of your VRM account.' },
    es: { apercu: 'Si no has sido tú, un toque para proteger tu cuenta.', titre: 'Verificación en dos pasos quitada', texte: 'Se ha quitado un método de verificación en dos pasos ({{ .FactorType }}) de tu cuenta VRM ({{ .Email }}).', bouton: 'No he sido yo', note: '¿Has sido tú? No tienes que hacer nada.', pied: 'Recibes este correo por la seguridad de tu cuenta VRM.' },
    it: { apercu: 'Se non sei stato tu, un tocco per proteggere l’account.', titre: 'Verifica in due passaggi rimossa', texte: 'Un metodo di verifica in due passaggi ({{ .FactorType }}) è stato rimosso dal tuo account VRM ({{ .Email }}).', bouton: 'Non sono stato io', note: 'Sei stato tu? Non devi fare nulla.', pied: 'Ricevi questa e-mail per la sicurezza del tuo account VRM.' },
    de: { apercu: 'Warst du das nicht? Ein Tippen sichert dein Konto.', titre: 'Zwei-Schritt-Bestätigung entfernt', texte: 'Eine Methode zur Zwei-Schritt-Bestätigung ({{ .FactorType }}) wurde von deinem VRM-Konto ({{ .Email }}) entfernt.', bouton: 'Das war ich nicht', note: 'Warst du es? Nichts zu tun.', pied: 'Du erhältst diese E-Mail zur Sicherheit deines VRM-Kontos.' } },
];
for (const m of SECURITE) MODELES.push(m);

// (1er déc. soir, lot mails-neuf — « trop de texte », Julien a rejeté plusieurs versions pour ça) LES MOTS COURTS :
// une phrase de 10 mots au plus sous le titre, le code SEUL sur sa plaque (sans légende : la phrase dit déjà la durée),
// un pied d'une ou deux lignes (« Pas toi ? Ignore ce mail. Ne donne jamais ce code. »). Ils remplacent ceux d'avant.
const COURT = {
 "confirmation": {
  "fr": {
   "texte": "À saisir dans VRM. Valable 1 heure.",
   "pied": "Pas toi ? Ignore ce mail : rien ne sera activé."
  },
  "en": {
   "texte": "Enter it in VRM. Valid for 1 hour.",
   "pied": "Not you? Ignore this email: nothing will be activated."
  },
  "es": {
   "texte": "Introdúcelo en VRM. Válido 1 hora.",
   "pied": "¿No eres tú? Ignora este correo: nada se activará."
  },
  "it": {
   "texte": "Inseriscilo in VRM. Valido 1 ora.",
   "pied": "Non sei tu? Ignora questa e-mail: nulla verrà attivato."
  },
  "de": {
   "texte": "In VRM eingeben. 1 Stunde gültig.",
   "pied": "Nicht du? Ignoriere diese E-Mail: nichts wird aktiviert."
  }
 },
 "invite": {
  "fr": {
   "texte": "Rejoins VRM : ventes, colis et chiffres rangés.",
   "pied": "Pas attendu ? Ignore ce mail."
  },
  "en": {
   "texte": "Join VRM: sales, parcels and numbers in order.",
   "pied": "Not expected? Ignore this email."
  },
  "es": {
   "texte": "Únete a VRM: ventas, paquetes y cifras en orden.",
   "pied": "¿No lo esperabas? Ignora este correo."
  },
  "it": {
   "texte": "Unisciti a VRM: vendite, pacchi e numeri in ordine.",
   "pied": "Non te l’aspettavi? Ignora questa e-mail."
  },
  "de": {
   "texte": "Komm zu VRM: Verkäufe, Pakete, Zahlen geordnet.",
   "pied": "Nicht erwartet? Ignoriere diese E-Mail."
  }
 },
 "magic_link": {
  "fr": {
   "texte": "À saisir dans VRM. Valable 1 heure.",
   "pied": "Pas toi ? Ignore ce mail. Ne donne jamais ce code."
  },
  "en": {
   "texte": "Enter it in VRM. Valid for 1 hour.",
   "pied": "Not you? Ignore this email. Never share this code."
  },
  "es": {
   "texte": "Introdúcelo en VRM. Válido 1 hora.",
   "pied": "¿No eres tú? Ignora este correo. Nunca des este código."
  },
  "it": {
   "texte": "Inseriscilo in VRM. Valido 1 ora.",
   "pied": "Non sei tu? Ignora questa e-mail. Non dare mai questo codice."
  },
  "de": {
   "texte": "In VRM eingeben. 1 Stunde gültig.",
   "pied": "Nicht du? Ignoriere diese E-Mail. Gib den Code nie weiter."
  }
 },
 "email_change": {
  "fr": {
   "texte": "<b>{{ .Email }}</b> devient <b>{{ .NewEmail }}</b>.",
   "pied": "Pas toi ? Ignore ce mail et change ton mot de passe."
  },
  "en": {
   "texte": "<b>{{ .Email }}</b> becomes <b>{{ .NewEmail }}</b>.",
   "pied": "Not you? Ignore this email and change your password."
  },
  "es": {
   "texte": "<b>{{ .Email }}</b> pasa a ser <b>{{ .NewEmail }}</b>.",
   "pied": "¿No eres tú? Ignóralo y cambia tu contraseña."
  },
  "it": {
   "texte": "<b>{{ .Email }}</b> diventa <b>{{ .NewEmail }}</b>.",
   "pied": "Non sei tu? Ignorala e cambia la password."
  },
  "de": {
   "texte": "<b>{{ .Email }}</b> wird zu <b>{{ .NewEmail }}</b>.",
   "pied": "Nicht du? Ignorieren und Passwort ändern."
  }
 },
 "recovery": {
  "fr": {
   "texte": "Un toucher pour choisir un nouveau mot de passe.",
   "note": "Lien à usage unique : ouvre le plus récent.",
   "pied": "Pas toi ? Ignore ce mail : rien ne change."
  },
  "en": {
   "texte": "One tap to choose a new password.",
   "note": "Single-use link: open the latest one.",
   "pied": "Not you? Ignore this email: nothing changes."
  },
  "es": {
   "texte": "Un toque para elegir una contraseña nueva.",
   "note": "Enlace de un solo uso: abre el más reciente.",
   "pied": "¿No eres tú? Ignóralo: nada cambia."
  },
  "it": {
   "texte": "Un tocco per scegliere una nuova password.",
   "note": "Link monouso: apri il più recente.",
   "pied": "Non sei tu? Ignorala: nulla cambia."
  },
  "de": {
   "texte": "Ein Tipp für ein neues Passwort.",
   "note": "Einmal-Link: öffne den neuesten.",
   "pied": "Nicht du? Ignorieren: nichts ändert sich."
  }
 },
 "reauthentication": {
  "fr": {
   "texte": "À saisir dans VRM. Une seule fois.",
   "pied": "Pas toi ? Ne donne jamais ce code. Change ton mot de passe."
  },
  "en": {
   "texte": "Enter it in VRM. Single use.",
   "pied": "Not you? Never share this code. Change your password."
  },
  "es": {
   "texte": "Introdúcelo en VRM. Un solo uso.",
   "pied": "¿No eres tú? Nunca des este código. Cambia tu contraseña."
  },
  "it": {
   "texte": "Inseriscilo in VRM. Una sola volta.",
   "pied": "Non sei tu? Non dare mai il codice. Cambia la password."
  },
  "de": {
   "texte": "In VRM eingeben. Nur einmal.",
   "pied": "Nicht du? Code nie weitergeben. Passwort ändern."
  }
 },
 "password_changed": {
  "fr": {
   "texte": "Ton mot de passe VRM vient d’être changé.",
   "pied": "Alerte de sécurité de ton compte VRM."
  },
  "en": {
   "texte": "Your VRM password was just changed.",
   "pied": "Security alert for your VRM account."
  },
  "es": {
   "texte": "Tu contraseña de VRM acaba de cambiar.",
   "pied": "Alerta de seguridad de tu cuenta VRM."
  },
  "it": {
   "texte": "La tua password VRM è appena cambiata.",
   "pied": "Avviso di sicurezza del tuo account VRM."
  },
  "de": {
   "texte": "Dein VRM-Passwort wurde gerade geändert.",
   "pied": "Sicherheitshinweis zu deinem VRM-Konto."
  }
 },
 "email_changed": {
  "fr": {
   "texte": "<b>{{ .OldEmail }}</b> remplacée par <b>{{ .Email }}</b>.",
   "pied": "Alerte de sécurité de ton compte VRM."
  },
  "en": {
   "texte": "<b>{{ .OldEmail }}</b> replaced by <b>{{ .Email }}</b>.",
   "pied": "Security alert for your VRM account."
  },
  "es": {
   "texte": "<b>{{ .OldEmail }}</b> sustituida por <b>{{ .Email }}</b>.",
   "pied": "Alerta de seguridad de tu cuenta VRM."
  },
  "it": {
   "texte": "<b>{{ .OldEmail }}</b> sostituita da <b>{{ .Email }}</b>.",
   "pied": "Avviso di sicurezza del tuo account VRM."
  },
  "de": {
   "texte": "<b>{{ .OldEmail }}</b> ersetzt durch <b>{{ .Email }}</b>.",
   "pied": "Sicherheitshinweis zu deinem VRM-Konto."
  }
 },
 "identity_linked": {
  "fr": {
   "texte": "Ton compte s’ouvre maintenant avec <b>{{ .Provider }}</b>.",
   "pied": "Alerte de sécurité de ton compte VRM."
  },
  "en": {
   "texte": "Your account now opens with <b>{{ .Provider }}</b>.",
   "pied": "Security alert for your VRM account."
  },
  "es": {
   "texte": "Tu cuenta ahora se abre con <b>{{ .Provider }}</b>.",
   "pied": "Alerta de seguridad de tu cuenta VRM."
  },
  "it": {
   "texte": "Ora il tuo account si apre con <b>{{ .Provider }}</b>.",
   "pied": "Avviso di sicurezza del tuo account VRM."
  },
  "de": {
   "texte": "Dein Konto öffnet sich jetzt mit <b>{{ .Provider }}</b>.",
   "pied": "Sicherheitshinweis zu deinem VRM-Konto."
  }
 },
 "identity_unlinked": {
  "fr": {
   "texte": "<b>{{ .Provider }}</b> n’ouvre plus ton compte.",
   "pied": "Alerte de sécurité de ton compte VRM."
  },
  "en": {
   "texte": "<b>{{ .Provider }}</b> no longer opens your account.",
   "pied": "Security alert for your VRM account."
  },
  "es": {
   "texte": "<b>{{ .Provider }}</b> ya no abre tu cuenta.",
   "pied": "Alerta de seguridad de tu cuenta VRM."
  },
  "it": {
   "texte": "<b>{{ .Provider }}</b> non apre più il tuo account.",
   "pied": "Avviso di sicurezza del tuo account VRM."
  },
  "de": {
   "texte": "<b>{{ .Provider }}</b> öffnet dein Konto nicht mehr.",
   "pied": "Sicherheitshinweis zu deinem VRM-Konto."
  }
 },
 "mfa_factor_enrolled": {
  "fr": {
   "texte": "Double vérification ({{ .FactorType }}) activée sur ton compte.",
   "pied": "Alerte de sécurité de ton compte VRM."
  },
  "en": {
   "texte": "Two-step verification ({{ .FactorType }}) is on.",
   "pied": "Security alert for your VRM account."
  },
  "es": {
   "texte": "Verificación en dos pasos ({{ .FactorType }}) activada.",
   "pied": "Alerta de seguridad de tu cuenta VRM."
  },
  "it": {
   "texte": "Verifica in due passaggi ({{ .FactorType }}) attiva.",
   "pied": "Avviso di sicurezza del tuo account VRM."
  },
  "de": {
   "texte": "Zwei-Faktor-Prüfung ({{ .FactorType }}) aktiviert.",
   "pied": "Sicherheitshinweis zu deinem VRM-Konto."
  }
 },
 "mfa_factor_unenrolled": {
  "fr": {
   "texte": "Double vérification ({{ .FactorType }}) retirée de ton compte.",
   "pied": "Alerte de sécurité de ton compte VRM."
  },
  "en": {
   "texte": "Two-step verification ({{ .FactorType }}) removed.",
   "pied": "Security alert for your VRM account."
  },
  "es": {
   "texte": "Verificación en dos pasos ({{ .FactorType }}) quitada.",
   "pied": "Alerta de seguridad de tu cuenta VRM."
  },
  "it": {
   "texte": "Verifica in due passaggi ({{ .FactorType }}) rimossa.",
   "pied": "Avviso di sicurezza del tuo account VRM."
  },
  "de": {
   "texte": "Zwei-Faktor-Prüfung ({{ .FactorType }}) entfernt.",
   "pied": "Sicherheitshinweis zu deinem VRM-Konto."
  }
 }
};
for (const m of MODELES) for (const l of ['fr', 'en', 'es', 'it', 'de']) { Object.assign(m[l], COURT[m.id][l]); delete m[l].legende; delete m[l].ou; }

// (11 déc., lot emails-da-vrm — Julien : « améliore pour le code ») LES E-MAILS DE CODE : la phrase du haut dit seulement
// où le saisir ; la durée passe SOUS le code, en petit ; un libellé « Ton code » au-dessus. Le pré-en-tête commence par
// le code (« Ton code VRM : 123456 ») : il apparaît tôt, la saisie automatique d'iOS et d'Android peut le proposer.
const CODE_MOTS = {
  fr: { libelle: 'Ton code', apercu: 'Ton code VRM\u00A0: ', texte: 'À saisir dans VRM.' },
  en: { libelle: 'Your code', apercu: 'Your VRM code: ', texte: 'Enter it in VRM.' },
  es: { libelle: 'Tu código', apercu: 'Tu código VRM: ', texte: 'Introdúcelo en VRM.' },
  it: { libelle: 'Il tuo codice', apercu: 'Il tuo codice VRM: ', texte: 'Inseriscilo in VRM.' },
  de: { libelle: 'Dein Code', apercu: 'Dein VRM-Code: ', texte: 'In VRM eingeben.' },
};
const VALIDITE = {
  heure: { fr: 'Valable 1 heure', en: 'Valid for 1 hour', es: 'Válido 1 hora', it: 'Valido 1 ora', de: '1 Stunde gültig' },
  unique: { fr: 'Une seule fois', en: 'Single use', es: 'Un solo uso', it: 'Una sola volta', de: 'Nur einmal' },
};
for (const m of MODELES) if (m.code) for (const l of ['fr', 'en', 'es', 'it', 'de']) {
  const w = CODE_MOTS[l];
  Object.assign(m[l], { texte: w.texte, libelle: w.libelle, validite: VALIDITE[m.id === 'reauthentication' ? 'unique' : 'heure'][l], apercu: `${w.apercu}{{ .Token }}` });
}

// Les langues, dans l'ordre des blocs du modèle ; le français est le bloc `else` (défaut).
const LANGUES = ['en', 'es', 'it', 'de', 'fr'];
const TETE = '{{- $l := printf "%v" .Data.langue -}}';

// (15 nov., « Verre dépoli », Julien : « J'aime la 9 » ; « intègre les e-mails ») LA FORME vient
// d'api/_lib/mail-verre.js — la MÊME que les e-mails que VRM envoie (api/_lib/mail-gabarit.js) :
// fond bleu profond (couleur unie #174C88 + dégradé en image de fond), logo hébergé + « VRM » et
// le TITRE en blanc sur le bleu, carte blanche arrondie, code EN GRAND, UN plein d'encre, pied en
// clair. Un document entier par langue (`{{ if $en }}…{{ else }}…{{ end }}`) : le `lang` suit.
const { VERRE, teteVerre, phraseVerre, boutonVerre, codeVerre, piedCarteVerre, enveloppeVerre } = require('../api/_lib/mail-verre.js');
// (11 déc. nuit, « Fais un beau design ») Le SUR-TITRE de chaque modèle, en capitales au-dessus du titre ; le pied de la
// carte (« Ouvrir VRM ») et la signature sous la carte, comme les e-mails que VRM envoie.
const SURTITRES = {
  confirmation: ['Confirmation', 'Confirmation', 'Confirmación', 'Conferma', 'Bestätigung'],
  invite: ['Invitation', 'Invitation', 'Invitación', 'Invito', 'Einladung'],
  magic_link: ['Connexion', 'Sign-in', 'Inicio de sesión', 'Accesso', 'Anmeldung'],
  email_change: ['Adresse e-mail', 'Email address', 'Correo electrónico', 'Indirizzo e-mail', 'E-Mail-Adresse'],
  recovery: ['Mot de passe', 'Password', 'Contraseña', 'Password', 'Passwort'],
  reauthentication: ['Vérification', 'Verification', 'Verificación', 'Verifica', 'Bestätigung'],
};
const SURTITRE_SECURITE = ['Sécurité', 'Security', 'Seguridad', 'Sicurezza', 'Sicherheit'];
const ORDRE_L = ['fr', 'en', 'es', 'it', 'de'];
const surtitreDe = (m, l) => (SURTITRES[m.id] || SURTITRE_SECURITE)[ORDRE_L.indexOf(l)];
const OUVRIR = { fr: 'Ouvrir VRM', en: 'Open VRM', es: 'Abrir VRM', it: 'Apri VRM', de: 'VRM öffnen' };
const SIGNATURE = { fr: 'Envoyé par VRM', en: 'Sent by VRM', es: 'Enviado por VRM', it: 'Inviato da VRM', de: 'Gesendet von VRM' };
const SECOURS = { fr: 'Le bouton ne marche pas ? Copie ce lien dans ton navigateur :', en: 'Button not working? Copy this link into your browser:',
  es: '¿El botón no funciona? Copia este enlace en tu navegador:', it: 'Il pulsante non funziona? Copia questo link nel browser:', de: 'Der Button funktioniert nicht? Kopiere diesen Link in deinen Browser:' };
// (11 déc.) Le code s'écrit d'UN bloc, `{{ .Token }}` seul : aucun espace ni morceau (un appui long copie « 123456 »),
// l'écart entre les chiffres est dessiné par codeVerre (letter-spacing). Ne pas remettre « 482 913 » en deux morceaux.
const CODE = '{{ .Token }}';
// (7 déc., fix-mails-cycle) « Ton adresse a changé » : la victime n'a PLUS accès au compte (l'adresse et souvent le mot
// de passe sont à l'autre) — « Ce n'est pas moi » vers Réglages était une impasse. Le bouton ÉCRIT à VRM depuis l'ancienne
// adresse (celle qui reçoit cet e-mail), l'ancienne et la nouvelle dans le message. L'adresse : src/contact.js, la seule
// source ; vide ⇒ le bouton garde Réglages (jamais une adresse inventée, §2.3).
const CONTACT = (() => { try { const s = fs.readFileSync(path.join(__dirname, '..', 'src', 'contact.js'), 'utf8'); const m = /export const CONTACT_EMAIL = '([^'@\s]+@[^'\s]+\.[^'\s]+)'/.exec(s); return m ? m[1] : ''; } catch (_) { return ''; } })();
const SUJET_VOL = { fr: 'Mon adresse VRM a été changée sans moi', en: 'My VRM email was changed without me', es: 'Cambiaron mi dirección de VRM sin mí', it: 'Il mio indirizzo VRM è stato cambiato senza di me', de: 'Meine VRM-Adresse wurde ohne mich geändert' };
const NOTE_VOL = { fr: 'Pas toi ? Le bouton nous écrit depuis cette adresse. Garde cet e-mail.', en: 'Not you? The button writes to us from this address. Keep this email.', es: '¿No has sido tú? El botón nos escribe desde esta dirección. Guarda este correo.', it: 'Non sei stato tu? Il pulsante ci scrive da questo indirizzo. Conserva questa e-mail.', de: 'Warst du das nicht? Der Button schreibt uns von dieser Adresse. Behalte diese E-Mail.' };
const lienVol = (l) => `mailto:${CONTACT}?subject=${encodeURIComponent(SUJET_VOL[l])}&amp;body={{ .OldEmail }}%20-%3E%20{{ .Email }}`;   // les variables restent lisibles par le moteur de Supabase
const bloc = (m, l) => {
  // (11 déc., lot emails-da-vrm) LA FORME v4 de l'app (api/_lib/mail-verre.js), la même que les e-mails que VRM envoie :
  // le mot VRM, le titre, UNE phrase, le CODE en grand sur sa plaque (un e-mail de code), LE bouton plein, la note ; le
  // pied sous la carte. Aucun visuel, aucun chapitre : un e-mail de compte reste COURT.
  const t = m[l], P = VERRE.police;
  const rang = (html, pad) => `<tr><td class="vv-px" style="padding:${pad}">${html}</td></tr>`;
  // (7 déc., fix-mails-cycle) « Ton adresse a changé » : le bouton ÉCRIT à VRM depuis l'ancienne adresse (voir lienVol).
  const vol = m.id === 'email_changed' && CONTACT;
  if (vol) t.note = NOTE_VOL[l];
  const ins = (x) => x.replace(/ ([?!:;»])/g, '\u00A0$1');
  const haut = teteVerre({ titreHtml: t.titre, surtitreHtml: surtitreDe(m, l) })
    + phraseVerre(ins(t.texte))
    + (m.code ? rang(codeVerre({ codeHtml: CODE, libelleHtml: t.libelle, validiteHtml: t.validite }), '26px 32px 0') : '')
    // (7 déc., accueil-parfait) Le lien de récupération porte la langue de CE bloc (`l=`) : la page /recuperation.html
    // s'ouvre dans la langue de l'e-mail (public/recuperation.textes.js), même sur un appareil où VRM n'a jamais tourné.
    + (m.lien ? rang(boutonVerre({ urlHtml: m.id === 'recovery' ? `${m.lien}&amp;l=${l}` : vol ? lienVol(l) : m.lien, motHtml: t.bouton }), `${m.code ? '24px' : '26px'} 32px 0`) : '');
  const corps = t.note ? rang(`<p class="vv-gris" style="margin:0;font-family:${P};font-size:14px;line-height:20px;color:${VERRE.gris}">${ins(t.note)}</p>`, '20px 32px 0') : '';
  const piedCarte = piedCarteVerre({ raisonHtml: ins(t.pied), liens: [['https://vrm.center', OUVRIR[l]]] });
  const pied = `<p class="vv-pied" style="margin:0;font-family:${P};font-size:13px;line-height:19px;color:${VERRE.gris}">${SIGNATURE[l]} · <a href="https://vrm.center" style="color:${VERRE.gris};text-decoration:underline">vrm.center</a></p>`;
  return enveloppeVerre({ lang: l, titreDoc: 'VRM', apercuHtml: t.apercu, hautHtml: haut, corpsHtml: corps, piedCarteHtml: piedCarte, piedHtml: pied });
};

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
