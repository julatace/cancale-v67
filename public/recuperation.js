// Page « nouveau mot de passe ». Les jetons vivent uniquement en mémoire :
// aucun jeton de récupération dans le stockage, les logs, une URL de
// redirection ou un chargement externe. Seule la session OUVERTE avec le
// nouveau mot de passe est rangée (`vrm_session`, la clé de l'app), pour que
// « Ouvrir VRM » arrive connecté.
//
// (8 nov.) Toutes les formes qu'un lien Supabase peut amener ici :
//   #token_hash=…&type=recovery      notre modèle d'e-mail (vérifié par la page)
//   ?token_hash=… / ?token=…         la même chose en paramètre, ou collée
//   #access_token=…&type=recovery    le modèle PAR DÉFAUT (flux implicite)
//   ?code=…                          flux PKCE (échangé avec le vérificateur
//                                    rangé sur CET appareil, sinon dit)
//   #error=…&error_code=otp_expired  lien expiré / déjà servi ⇒ dit + renvoi
// Les textes de la page « nouveau mot de passe » (/recuperation.html) dans les CINQ langues de VRM
// (7 déc., accueil-parfait). Avant, la page n'existait qu'en français : un vendeur espagnol, italien,
// allemand ou anglais recevait l'e-mail dans SA langue (supabase/templates/recovery.html) et tombait sur
// une page française. La langue : celle du lien de l'e-mail (`l=`, la langue du compte), sinon celle
// choisie dans VRM sur cet appareil (`vrm_langue`), sinon celle notée au premier lancement
// (`vrm_langue_detectee`), sinon celle du navigateur parmi les cinq, sinon le français — la même suite
// que l'app (src/i18n/index.js, `langueDepart`).
// ⚠️ Le français est la source ; les quatre autres ont EXACTEMENT les mêmes clés
// (scripts/tests/recuperation-langues.test.mjs le vérifie). Dans CE fichier (aucun
// fichier de plus : la page n'a qu'un script, le service worker et les bancs ne servent que lui).
// (28 déc.) Ce que la session garde du compte : la même liste que l'app (src/utilisateurSession.js, vérifié par audit-v18-demarrage).
export const utilisateur = (u, email) => { const m = (u && u.user_metadata) || {}, g = {}; for (const k of ['prenom', 'pays', 'parrain', 'parrain_montrer', 'partenaire', 'groupe']) if (m[k] !== undefined && m[k] !== null && m[k] !== '') g[k] = m[k]; return { id: u.id, email: u.email || email, ...(u.created_at ? { created_at: u.created_at } : {}), ...(Object.keys(g).length ? { user_metadata: g } : {}) }; };
export const LANGUES_PAGE = ['fr', 'en', 'es', 'it', 'de'];

export const TEXTES_PAGE = {
  fr: {
    titreDoc: 'Nouveau mot de passe · VRM',
    logo: 'VRM — ouvrir l’app',
    accroche: 'Ton compte VRM.',
    accroche2: 'Un nouveau mot de passe en une minute.',
    choisir: 'Choisis un nouveau mot de passe',
    ouverture: 'Ouverture de ton lien…',
    adresseCompte: 'L’adresse e-mail de ton compte',
    continuer: 'Continuer',
    code6: 'Code à 6 chiffres',
    nouveau: 'Nouveau mot de passe',
    afficher: 'Afficher',
    masquer: 'Masquer',
    afficherAria: 'Afficher le mot de passe',
    masquerAria: 'Masquer le mot de passe',
    confirmeLe: 'Confirme-le',
    conditions: 'Conditions du mot de passe',
    huit: '10 caractères minimum',
    melange: 'Des lettres et des chiffres',
    enregistrer: 'Enregistrer',
    ouvrirVrm: 'Ouvrir VRM',
    reessayer: 'Réessayer',
    tonAdresse: 'Ton adresse e-mail',
    envoyerNouveau: 'M’envoyer un nouvel e-mail',
    renvoyer: 'Renvoyer l’e-mail',
    renvoyerDans: 'Renvoyer dans {n} s',
    envoi: 'Envoi…',
    plusRecent: 'J’ai un e-mail plus récent',
    colle: 'Colle le lien de son bouton',
    collePlaceholder: 'Appui long sur le bouton de l’e-mail → Copier le lien',
    utiliser: 'Utiliser ce lien',
    retour: 'Retour à la connexion',
    oublie: 'Mot de passe oublié',
    autreAppareilTitre: 'Ouvre le lien sur ton autre appareil',
    neMarchePlus: 'Ce lien ne marche plus',
    remplacera: 'Il remplacera l’ancien sur tous tes appareils.',
    codeTitre: 'Le code de ton appareil',
    autreCompteTitre: 'Ce lien ouvre un autre compte',
    tonCompteTitre: 'C’est bien ton compte ?',
    ecrisAdresse: 'Écris l’adresse e-mail de ton compte VRM.',
    regardeBoite: 'Regarde ta boîte mail',
    envoyeA: 'On t’a envoyé un e-mail à {email}. Ouvre-le sur cet appareil.',
    dejaParti: 'Un e-mail vient déjà de partir. Regarde ta boîte (et les indésirables) ; tu pourras en redemander un dans un instant.',
    depuisConnexion: 'Redemande l’e-mail depuis l’écran de connexion de VRM.',
    oublieDansVrm: 'Mot de passe oublié dans VRM',
    envoiPasConfirme: 'L’envoi n’est pas confirmé. Réessaie dans quelques minutes.',
    envoiCoupe: 'L’envoi n’est pas confirmé. Vérifie ta connexion, puis réessaie.',
    huitLettresChiffres: 'Choisis au moins 10 caractères, avec des lettres et des chiffres.',
    mdpRefuse: 'Ce mot de passe est trop connu ou contient ton adresse : choisis-en un autre.',
    pasLesMemes: 'Les deux mots de passe ne sont pas les mêmes.',
    enregistrement: 'Enregistrement…',
    autresPasDeconnectes: ' Tes autres appareils n’ont peut-être pas été déconnectés : la fermeture des anciennes sessions n’a pas été confirmée.',
    fait: 'C’est fait',
    changeConnecte: 'Ton mot de passe est changé. Tu es connecté.',
    changeSeConnecter: 'Ton mot de passe est changé. Connecte-toi avec lui.',
    seConnecter: 'Se connecter',
    coupe: 'La connexion a été coupée : l’enregistrement n’est pas confirmé. Essaie de te connecter avec ton nouveau mot de passe avant de recommencer.',
    enregistrementPasConfirme: 'L’enregistrement n’est pas confirmé. Essaie de te connecter avec ton nouveau mot de passe avant de recommencer.',
    refuse: 'Ce mot de passe a été refusé. Essaie-en un autre, plus long.',
    expire: 'Ce lien a expiré ou a déjà servi. Redemande un e-mail ci-dessous, puis ouvre le plus récent.',
    invalide: 'Ce lien ne marche pas. Redemande un e-mail ci-dessous, puis ouvre le plus récent.',
    quota: 'Trop d’essais rapprochés. Attends une minute, puis réessaie.',
    panne: 'Le service ne répond pas pour l’instant. Réessaie dans un instant avec ce même lien.',
    appareil: 'Ce lien doit s’ouvrir sur l’appareil où tu as demandé l’e-mail. Ouvre-le là-bas, ou redemande un e-mail ici.',
    autre_compte: 'Ce lien ouvre un autre compte VRM que celui connecté ici : rien n’a changé. Si c’est aussi le tien, déconnecte-toi d’abord dans VRM.',
    confirmer: 'Ce lien n’a pas été demandé dans ce navigateur. Écris l’adresse e-mail de ton compte VRM pour continuer.',
    pas_le_tien: 'Ce n’est pas l’adresse du compte de ce lien : ne choisis aucun mot de passe ici. Si tu n’as rien demandé, ferme cette page.',
    code: 'Ton compte a la double vérification. Écris le code à 6 chiffres de ton appli d’authentification.',
    code_faux: 'Ce code ne marche pas. Écris le code affiché maintenant dans ton appli d’authentification.',
    aal: 'Ton compte a la double vérification : le code de ton appli est demandé avant le mot de passe. Rouvre le lien de l’e-mail.',
    vide: 'Pour changer ton mot de passe, demande un e-mail : son bouton ouvre cette page.',
  },
  en: {
    titreDoc: 'New password · VRM',
    logo: 'VRM — open the app',
    accroche: 'Your VRM account.',
    accroche2: 'A new password in one minute.',
    choisir: 'Choose a new password',
    ouverture: 'Opening your link…',
    adresseCompte: 'Your account’s email address',
    continuer: 'Continue',
    code6: '6-digit code',
    nouveau: 'New password',
    afficher: 'Show',
    masquer: 'Hide',
    afficherAria: 'Show password',
    masquerAria: 'Hide password',
    confirmeLe: 'Confirm it',
    conditions: 'Password requirements',
    huit: 'At least 10 characters',
    melange: 'Letters and numbers',
    enregistrer: 'Save',
    ouvrirVrm: 'Open VRM',
    reessayer: 'Try again',
    tonAdresse: 'Your email address',
    envoyerNouveau: 'Send me a new email',
    renvoyer: 'Resend the email',
    renvoyerDans: 'Resend in {n} s',
    envoi: 'Sending…',
    plusRecent: 'I have a more recent email',
    colle: 'Paste the link from its button',
    collePlaceholder: 'Long-press the email’s button → Copy link',
    utiliser: 'Use this link',
    retour: 'Back to sign-in',
    oublie: 'Forgot password',
    autreAppareilTitre: 'Open the link on your other device',
    neMarchePlus: 'This link no longer works',
    remplacera: 'It will replace the old one on all your devices.',
    codeTitre: 'Your device’s code',
    autreCompteTitre: 'This link opens another account',
    tonCompteTitre: 'Is this your account?',
    ecrisAdresse: 'Enter your VRM account’s email address.',
    regardeBoite: 'Check your inbox',
    envoyeA: 'We sent an email to {email}. Open it on this device.',
    dejaParti: 'An email was just sent. Check your inbox (and spam); you can request another one in a moment.',
    depuisConnexion: 'Request the email again from the VRM sign-in screen.',
    oublieDansVrm: 'Forgot password in VRM',
    envoiPasConfirme: 'Sending isn’t confirmed. Try again in a few minutes.',
    envoiCoupe: 'Sending isn’t confirmed. Check your connection, then try again.',
    huitLettresChiffres: 'Use at least 10 characters, with letters and numbers.',
    mdpRefuse: 'This password is too common or contains your email: choose another one.',
    pasLesMemes: 'The two passwords don’t match.',
    enregistrement: 'Saving…',
    autresPasDeconnectes: ' Your other devices may not have been signed out: closing old sessions wasn’t confirmed.',
    fait: 'Done',
    changeConnecte: 'Your password is changed. You’re signed in.',
    changeSeConnecter: 'Your password is changed. Sign in with it.',
    seConnecter: 'Sign in',
    coupe: 'The connection dropped: saving isn’t confirmed. Try signing in with your new password before starting again.',
    enregistrementPasConfirme: 'Saving isn’t confirmed. Try signing in with your new password before starting again.',
    refuse: 'This password was refused. Try another, longer one.',
    expire: 'This link has expired or was already used. Request a new email below, then open the most recent one.',
    invalide: 'This link doesn’t work. Request a new email below, then open the most recent one.',
    quota: 'Too many tries in a row. Wait a minute, then try again.',
    panne: 'The service isn’t responding right now. Try again in a moment with this same link.',
    appareil: 'This link must be opened on the device where you requested the email. Open it there, or request a new email here.',
    autre_compte: 'This link opens a different VRM account from the one signed in here: nothing changed. If it’s also yours, sign out in VRM first.',
    confirmer: 'This link wasn’t requested in this browser. Enter your VRM account’s email address to continue.',
    pas_le_tien: 'That’s not the address of this link’s account: don’t choose a password here. If you didn’t request anything, close this page.',
    code: 'Your account has two-step verification. Enter the 6-digit code from your authenticator app.',
    code_faux: 'This code doesn’t work. Enter the code shown right now in your authenticator app.',
    aal: 'Your account has two-step verification: your app’s code is required before the password. Reopen the link in the email.',
    vide: 'To change your password, request an email: its button opens this page.',
  },
  es: {
    titreDoc: 'Nueva contraseña · VRM',
    logo: 'VRM — abrir la app',
    accroche: 'Tu cuenta VRM.',
    accroche2: 'Una contraseña nueva en un minuto.',
    choisir: 'Elige una contraseña nueva',
    ouverture: 'Abriendo tu enlace…',
    adresseCompte: 'La dirección de correo de tu cuenta',
    continuer: 'Continuar',
    code6: 'Código de 6 cifras',
    nouveau: 'Contraseña nueva',
    afficher: 'Mostrar',
    masquer: 'Ocultar',
    afficherAria: 'Mostrar la contraseña',
    masquerAria: 'Ocultar la contraseña',
    confirmeLe: 'Confírmala',
    conditions: 'Requisitos de la contraseña',
    huit: '10 caracteres como mínimo',
    melange: 'Letras y números',
    enregistrer: 'Guardar',
    ouvrirVrm: 'Abrir VRM',
    reessayer: 'Reintentar',
    tonAdresse: 'Tu dirección de correo',
    envoyerNouveau: 'Enviarme un correo nuevo',
    renvoyer: 'Reenviar el correo',
    renvoyerDans: 'Reenviar en {n} s',
    envoi: 'Enviando…',
    plusRecent: 'Tengo un correo más reciente',
    colle: 'Pega el enlace de su botón',
    collePlaceholder: 'Mantén pulsado el botón del correo → Copiar enlace',
    utiliser: 'Usar este enlace',
    retour: 'Volver a iniciar sesión',
    oublie: 'Contraseña olvidada',
    autreAppareilTitre: 'Abre el enlace en tu otro dispositivo',
    neMarchePlus: 'Este enlace ya no funciona',
    remplacera: 'Sustituirá a la anterior en todos tus dispositivos.',
    codeTitre: 'El código de tu dispositivo',
    autreCompteTitre: 'Este enlace abre otra cuenta',
    tonCompteTitre: '¿Es tu cuenta?',
    ecrisAdresse: 'Escribe la dirección de correo de tu cuenta VRM.',
    regardeBoite: 'Mira tu correo',
    envoyeA: 'Te hemos enviado un correo a {email}. Ábrelo en este dispositivo.',
    dejaParti: 'Ya se ha enviado un correo. Mira tu bandeja (y el spam); podrás pedir otro dentro de un momento.',
    depuisConnexion: 'Vuelve a pedir el correo desde la pantalla de inicio de sesión de VRM.',
    oublieDansVrm: 'Contraseña olvidada en VRM',
    envoiPasConfirme: 'El envío no está confirmado. Vuelve a intentarlo dentro de unos minutos.',
    envoiCoupe: 'El envío no está confirmado. Comprueba tu conexión y vuelve a intentarlo.',
    huitLettresChiffres: 'Elige al menos 10 caracteres, con letras y números.',
    mdpRefuse: 'Esta contraseña es demasiado conocida o contiene tu correo: elige otra.',
    pasLesMemes: 'Las dos contraseñas no coinciden.',
    enregistrement: 'Guardando…',
    autresPasDeconnectes: ' Puede que tus otros dispositivos no se hayan desconectado: el cierre de las sesiones antiguas no está confirmado.',
    fait: 'Hecho',
    changeConnecte: 'Tu contraseña ha cambiado. Has iniciado sesión.',
    changeSeConnecter: 'Tu contraseña ha cambiado. Inicia sesión con ella.',
    seConnecter: 'Iniciar sesión',
    coupe: 'Se ha cortado la conexión: el guardado no está confirmado. Prueba a iniciar sesión con tu nueva contraseña antes de volver a empezar.',
    enregistrementPasConfirme: 'El guardado no está confirmado. Prueba a iniciar sesión con tu nueva contraseña antes de volver a empezar.',
    refuse: 'Esta contraseña ha sido rechazada. Prueba otra, más larga.',
    expire: 'Este enlace ha caducado o ya se ha usado. Pide un correo nuevo abajo y abre el más reciente.',
    invalide: 'Este enlace no funciona. Pide un correo nuevo abajo y abre el más reciente.',
    quota: 'Demasiados intentos seguidos. Espera un minuto y vuelve a intentarlo.',
    panne: 'El servicio no responde ahora mismo. Vuelve a intentarlo dentro de un momento con este mismo enlace.',
    appareil: 'Este enlace debe abrirse en el dispositivo donde pediste el correo. Ábrelo allí o pide un correo nuevo aquí.',
    autre_compte: 'Este enlace abre otra cuenta VRM distinta de la conectada aquí: no ha cambiado nada. Si también es tuya, cierra antes la sesión en VRM.',
    confirmer: 'Este enlace no se pidió en este navegador. Escribe la dirección de correo de tu cuenta VRM para continuar.',
    pas_le_tien: 'No es la dirección de la cuenta de este enlace: no elijas ninguna contraseña aquí. Si no has pedido nada, cierra esta página.',
    code: 'Tu cuenta tiene verificación en dos pasos. Escribe el código de 6 cifras de tu app de autenticación.',
    code_faux: 'Este código no funciona. Escribe el código que muestra ahora tu app de autenticación.',
    aal: 'Tu cuenta tiene verificación en dos pasos: se pide el código de tu app antes de la contraseña. Vuelve a abrir el enlace del correo.',
    vide: 'Para cambiar tu contraseña, pide un correo: su botón abre esta página.',
  },
  it: {
    titreDoc: 'Nuova password · VRM',
    logo: 'VRM — apri l’app',
    accroche: 'Il tuo account VRM.',
    accroche2: 'Una nuova password in un minuto.',
    choisir: 'Scegli una nuova password',
    ouverture: 'Apertura del tuo link…',
    adresseCompte: 'L’indirizzo e-mail del tuo account',
    continuer: 'Continua',
    code6: 'Codice a 6 cifre',
    nouveau: 'Nuova password',
    afficher: 'Mostra',
    masquer: 'Nascondi',
    afficherAria: 'Mostra la password',
    masquerAria: 'Nascondi la password',
    confirmeLe: 'Confermala',
    conditions: 'Requisiti della password',
    huit: 'Almeno 10 caratteri',
    melange: 'Lettere e numeri',
    enregistrer: 'Salva',
    ouvrirVrm: 'Apri VRM',
    reessayer: 'Riprova',
    tonAdresse: 'Il tuo indirizzo e-mail',
    envoyerNouveau: 'Inviami una nuova e-mail',
    renvoyer: 'Invia di nuovo l’e-mail',
    renvoyerDans: 'Invia di nuovo tra {n} s',
    envoi: 'Invio…',
    plusRecent: 'Ho un’e-mail più recente',
    colle: 'Incolla il link del suo pulsante',
    collePlaceholder: 'Tieni premuto il pulsante dell’e-mail → Copia link',
    utiliser: 'Usa questo link',
    retour: 'Torna all’accesso',
    oublie: 'Password dimenticata',
    autreAppareilTitre: 'Apri il link sull’altro dispositivo',
    neMarchePlus: 'Questo link non funziona più',
    remplacera: 'Sostituirà quella vecchia su tutti i tuoi dispositivi.',
    codeTitre: 'Il codice del tuo dispositivo',
    autreCompteTitre: 'Questo link apre un altro account',
    tonCompteTitre: 'È il tuo account?',
    ecrisAdresse: 'Scrivi l’indirizzo e-mail del tuo account VRM.',
    regardeBoite: 'Controlla la posta',
    envoyeA: 'Ti abbiamo inviato un’e-mail a {email}. Aprila su questo dispositivo.',
    dejaParti: 'È appena partita un’e-mail. Controlla la posta (anche lo spam); potrai chiederne un’altra tra un attimo.',
    depuisConnexion: 'Richiedi di nuovo l’e-mail dalla schermata di accesso di VRM.',
    oublieDansVrm: 'Password dimenticata in VRM',
    envoiPasConfirme: 'L’invio non è confermato. Riprova tra qualche minuto.',
    envoiCoupe: 'L’invio non è confermato. Controlla la connessione, poi riprova.',
    huitLettresChiffres: 'Scegli almeno 10 caratteri, con lettere e numeri.',
    mdpRefuse: 'Questa password è troppo comune o contiene la tua e-mail: scegline un’altra.',
    pasLesMemes: 'Le due password non coincidono.',
    enregistrement: 'Salvataggio…',
    autresPasDeconnectes: ' Gli altri dispositivi potrebbero non essere stati disconnessi: la chiusura delle vecchie sessioni non è confermata.',
    fait: 'Fatto',
    changeConnecte: 'La password è cambiata. Hai effettuato l’accesso.',
    changeSeConnecter: 'La password è cambiata. Accedi con la nuova.',
    seConnecter: 'Accedi',
    coupe: 'La connessione si è interrotta: il salvataggio non è confermato. Prova ad accedere con la nuova password prima di ricominciare.',
    enregistrementPasConfirme: 'Il salvataggio non è confermato. Prova ad accedere con la nuova password prima di ricominciare.',
    refuse: 'Questa password è stata rifiutata. Provane un’altra, più lunga.',
    expire: 'Questo link è scaduto o è già stato usato. Richiedi una nuova e-mail qui sotto, poi apri la più recente.',
    invalide: 'Questo link non funziona. Richiedi una nuova e-mail qui sotto, poi apri la più recente.',
    quota: 'Troppi tentativi ravvicinati. Aspetta un minuto, poi riprova.',
    panne: 'Il servizio non risponde in questo momento. Riprova tra un attimo con questo stesso link.',
    appareil: 'Questo link va aperto sul dispositivo da cui hai chiesto l’e-mail. Aprilo lì, oppure richiedi una nuova e-mail qui.',
    autre_compte: 'Questo link apre un account VRM diverso da quello connesso qui: non è cambiato nulla. Se è anche tuo, esci prima da VRM.',
    confirmer: 'Questo link non è stato richiesto in questo browser. Scrivi l’indirizzo e-mail del tuo account VRM per continuare.',
    pas_le_tien: 'Non è l’indirizzo dell’account di questo link: non scegliere nessuna password qui. Se non hai chiesto nulla, chiudi questa pagina.',
    code: 'Il tuo account ha la verifica in due passaggi. Scrivi il codice a 6 cifre della tua app di autenticazione.',
    code_faux: 'Questo codice non funziona. Scrivi il codice mostrato adesso nella tua app di autenticazione.',
    aal: 'Il tuo account ha la verifica in due passaggi: il codice dell’app è richiesto prima della password. Riapri il link dell’e-mail.',
    vide: 'Per cambiare la password, richiedi un’e-mail: il suo pulsante apre questa pagina.',
  },
  de: {
    titreDoc: 'Neues Passwort · VRM',
    logo: 'VRM — App öffnen',
    accroche: 'Dein VRM-Konto.',
    accroche2: 'Ein neues Passwort in einer Minute.',
    choisir: 'Wähle ein neues Passwort',
    ouverture: 'Dein Link wird geöffnet…',
    adresseCompte: 'Die E-Mail-Adresse deines Kontos',
    continuer: 'Weiter',
    code6: '6-stelliger Code',
    nouveau: 'Neues Passwort',
    afficher: 'Zeigen',
    masquer: 'Verbergen',
    afficherAria: 'Passwort zeigen',
    masquerAria: 'Passwort verbergen',
    confirmeLe: 'Bestätige es',
    conditions: 'Anforderungen an das Passwort',
    huit: 'Mindestens 10 Zeichen',
    melange: 'Buchstaben und Zahlen',
    enregistrer: 'Speichern',
    ouvrirVrm: 'VRM öffnen',
    reessayer: 'Nochmal',
    tonAdresse: 'Deine E-Mail-Adresse',
    envoyerNouveau: 'Neue E-Mail senden',
    renvoyer: 'E-Mail erneut senden',
    renvoyerDans: 'Erneut senden in {n} s',
    envoi: 'Wird gesendet…',
    plusRecent: 'Ich habe eine neuere E-Mail',
    colle: 'Füge den Link ihres Buttons ein',
    collePlaceholder: 'Button der E-Mail lange drücken → Link kopieren',
    utiliser: 'Diesen Link verwenden',
    retour: 'Zurück zur Anmeldung',
    oublie: 'Passwort vergessen',
    autreAppareilTitre: 'Öffne den Link auf deinem anderen Gerät',
    neMarchePlus: 'Dieser Link funktioniert nicht mehr',
    remplacera: 'Es ersetzt das alte auf all deinen Geräten.',
    codeTitre: 'Der Code deines Geräts',
    autreCompteTitre: 'Dieser Link öffnet ein anderes Konto',
    tonCompteTitre: 'Ist das dein Konto?',
    ecrisAdresse: 'Gib die E-Mail-Adresse deines VRM-Kontos ein.',
    regardeBoite: 'Schau in dein Postfach',
    envoyeA: 'Wir haben eine E-Mail an {email} geschickt. Öffne sie auf diesem Gerät.',
    dejaParti: 'Gerade ist schon eine E-Mail rausgegangen. Schau in dein Postfach (und den Spam); gleich kannst du eine neue anfordern.',
    depuisConnexion: 'Fordere die E-Mail erneut über den Anmeldebildschirm von VRM an.',
    oublieDansVrm: 'Passwort vergessen in VRM',
    envoiPasConfirme: 'Der Versand ist nicht bestätigt. Versuch es in ein paar Minuten erneut.',
    envoiCoupe: 'Der Versand ist nicht bestätigt. Prüfe deine Verbindung und versuch es erneut.',
    huitLettresChiffres: 'Wähle mindestens 10 Zeichen, mit Buchstaben und Zahlen.',
    mdpRefuse: 'Dieses Passwort ist zu verbreitet oder enthält deine E-Mail: wähle ein anderes.',
    pasLesMemes: 'Die beiden Passwörter stimmen nicht überein.',
    enregistrement: 'Wird gespeichert…',
    autresPasDeconnectes: ' Deine anderen Geräte wurden vielleicht nicht abgemeldet: Das Schließen der alten Sitzungen ist nicht bestätigt.',
    fait: 'Erledigt',
    changeConnecte: 'Dein Passwort ist geändert. Du bist angemeldet.',
    changeSeConnecter: 'Dein Passwort ist geändert. Melde dich damit an.',
    seConnecter: 'Anmelden',
    coupe: 'Die Verbindung wurde unterbrochen: Das Speichern ist nicht bestätigt. Versuch dich mit deinem neuen Passwort anzumelden, bevor du neu anfängst.',
    enregistrementPasConfirme: 'Das Speichern ist nicht bestätigt. Versuch dich mit deinem neuen Passwort anzumelden, bevor du neu anfängst.',
    refuse: 'Dieses Passwort wurde abgelehnt. Versuch ein anderes, längeres.',
    expire: 'Dieser Link ist abgelaufen oder wurde schon benutzt. Fordere unten eine neue E-Mail an und öffne die neueste.',
    invalide: 'Dieser Link funktioniert nicht. Fordere unten eine neue E-Mail an und öffne die neueste.',
    quota: 'Zu viele Versuche kurz hintereinander. Warte eine Minute und versuch es dann erneut.',
    panne: 'Der Dienst antwortet gerade nicht. Versuch es gleich noch einmal mit demselben Link.',
    appareil: 'Dieser Link muss auf dem Gerät geöffnet werden, auf dem du die E-Mail angefordert hast. Öffne ihn dort oder fordere hier eine neue E-Mail an.',
    autre_compte: 'Dieser Link öffnet ein anderes VRM-Konto als das hier angemeldete: Nichts wurde geändert. Wenn es auch deins ist, melde dich zuerst in VRM ab.',
    confirmer: 'Dieser Link wurde nicht in diesem Browser angefordert. Gib die E-Mail-Adresse deines VRM-Kontos ein, um fortzufahren.',
    pas_le_tien: 'Das ist nicht die Adresse des Kontos dieses Links: Wähle hier kein Passwort. Wenn du nichts angefordert hast, schließ diese Seite.',
    code: 'Dein Konto hat die Zwei-Schritt-Bestätigung. Gib den 6-stelligen Code aus deiner Authentifizierungs-App ein.',
    code_faux: 'Dieser Code funktioniert nicht. Gib den Code ein, den deine Authentifizierungs-App gerade anzeigt.',
    aal: 'Dein Konto hat die Zwei-Schritt-Bestätigung: Der Code deiner App wird vor dem Passwort verlangt. Öffne den Link aus der E-Mail erneut.',
    vide: 'Um dein Passwort zu ändern, fordere eine E-Mail an: Ihr Button öffnet diese Seite.',
  },
};

const estLangue = (l) => LANGUES_PAGE.includes(l);
// La langue de la page. `lien` : l'adresse COMPLÈTE de la page (le `l=` posé par l'e-mail, dans le
// fragment ou la requête) ; `stockage` : localStorage (lecture seule, rien n'est écrit) ; `nav` : navigator.
export function langueRecuperation({ lien = '', stockage = null, nav = null } = {}) {
  try {
    const u = new URL(String(lien || ''), 'https://vrm.center');
    const l = new URLSearchParams(u.hash.slice(1)).get('l') || u.searchParams.get('l');
    if (estLangue(l)) return l;
  } catch (_) {}
  try {
    let v = stockage && stockage.getItem('vrm_langue');
    if (v != null) { try { v = JSON.parse(v); } catch (_) {} if (estLangue(v)) return v; }
  } catch (_) {}
  try {
    const d = JSON.parse((stockage && stockage.getItem('vrm_langue_detectee')) || 'null');
    if (d && estLangue(d.l)) return d.l;
  } catch (_) {}
  const liste = [];
  try { if (nav && Array.isArray(nav.languages)) liste.push(...nav.languages); } catch (_) {}
  try { if (nav && nav.language) liste.push(nav.language); } catch (_) {}
  for (const x of liste) { const l = String(x || '').toLowerCase().split(/[-_]/)[0]; if (estLangue(l)) return l; }
  return 'fr';
}
// Un texte, ses `{n}` / `{email}` remplis ; une clé absente dans la langue ⇒ le français.
export function texte(langue, cle, vars) {
  const d = TEXTES_PAGE[langue] || TEXTES_PAGE.fr;
  let t = d[cle] != null ? d[cle] : TEXTES_PAGE.fr[cle];
  if (t == null) return cle;
  if (vars) for (const [k, v] of Object.entries(vars)) t = t.split('{' + k + '}').join(String(v));
  return t;
}

export function preuveRecuperation(raw,base='https://vrm.center'){
 try{const u=new URL(String(raw||'').trim(),base);if(!/^https?:$/.test(u.protocol))return null;
  const q=new URLSearchParams(u.hash.slice(1)),s=u.searchParams,lire=k=>q.get(k)??s.get(k);
  const code_erreur=lire('error_code'),erreur=lire('error');
  if(code_erreur||erreur)return{erreur:String(code_erreur||erreur).slice(0,64),description:String(lire('error_description')||'').slice(0,300)};
  const type=lire('type');
  const c=s.get('code')||q.get('code');
  if(c&&(!type||type==='recovery')&&/^[A-Za-z0-9_-]{8,512}$/.test(c))return{code:c};
  if(type!=='recovery')return null;
  const at=q.get('access_token');
  if(at&&at.split('.').length===3&&at.length<=8192)return{access_token:at,refresh_token:q.get('refresh_token')||''};
  const h=lire('token_hash')||s.get('token');
  if(h&&/^[A-Za-z0-9_-]{20,1024}$/.test(h))return{token_hash:h};
 }catch(_){}return null;
}
// Le genre d'échec, jamais deviné : une panne ou un quota ne prouve pas
// qu'un lien à usage unique a expiré.
export function genreErreur(r){
 if(r?.status===429)return 'quota';
 if(!r?.status||r.status>=500||r.ok)return 'panne';
 const j=r.json||{},texte=j.error_description||j.msg||j.message||j.description||'';
 if(['otp_expired','token_expired','flow_state_expired','flow_state_not_found'].includes(j.error_code||j.code||j.erreur)||/expired|invalid.*(?:token|otp|code)|(?:token|otp|code).*invalid|not found/i.test(texte))return 'expire';
 return 'invalide';
}
// (7 déc., accueil-parfait) Les phrases vivent dans recuperation.textes.js, en CINQ langues ; TEXTES = le français
// (la source, lue par les tests).
export const TEXTES=TEXTES_PAGE.fr;
export function erreurRecuperation(r,phase='verification',T=TEXTES){
 const g=genreErreur(r);
 if(phase==='enregistrement'){
  if(g==='quota')return T.quota;
  // (7 déc.) GoTrue : session aal1 sur un compte à double vérification. Ce n'est PAS le mot de passe.
  if((r?.json?.error_code||r?.json?.code)==='insufficient_aal'||/aal2/i.test(String(r?.json?.msg||r?.json?.message||'')))return T.aal;
  if(g==='panne')return T.enregistrementPasConfirme;
  return T.refuse;
 }
 return T[g];
}
// « only request this after N seconds » (Supabase, renvoi trop tôt).
export const attenteDemande=(r)=>{const m=/after\s+(\d{1,4})\s*seconds?/i.exec(String(r?.json?.msg||r?.json?.message||r?.json?.error_description||''));const n=m?Number(m[1]):0;return n>0&&n<=3600?n:(r?.status===429?60:0);};
// AbortSignal.timeout n'existe pas sur certains Safari : même protection de
// délai via AbortController.
export async function requeteRecuperation(url,options={},fetcher=fetch,delai=15000){
 const controle=new AbortController(),timer=setTimeout(()=>controle.abort(),delai);
 try{const r=await fetcher(url,{...options,signal:controle.signal});return {ok:r.ok,status:r.status,json:await r.json().catch(()=>({}))};}
 finally{clearTimeout(timer);}
}
// Le vérificateur PKCE rangé sur CET appareil (app VRM ou client supabase-js).
export function verificateurPkce(stockages){
 for(const st of stockages){try{
  for(let i=0;i<st.length;i++){const k=st.key(i);if(!k)continue;
   if(k==='vrm_pkce'){const v=st.getItem(k);try{const o=JSON.parse(v);if(typeof o?.v==='string')return{cle:k,st,v:o.v};}catch(_){}if(v)return{cle:k,st,v};}
   if(/^sb-.*-code-verifier$/.test(k)){let v=st.getItem(k);try{v=JSON.parse(v);}catch(_){}if(typeof v==='string'&&v)return{cle:k,st,v:v.split('/')[0]};}
  }
 }catch(_){}}
 return null;
}
// (16 nov., revue de sécurité du 11 nov.) UN LIEN QUI N'A PAS ÉTÉ DEMANDÉ ICI N'OUVRE RIEN TOUT
// SEUL. Un tiers peut fabriquer un lien de récupération de SON propre compte : la page l'ouvrait,
// la victime y tapait son mot de passe habituel (donné au tiers) et repartait connectée à SON
// compte (l'extension suivait). Même règle que les liens de connexion de l'app (src/lienEmail.js) :
//   · le compte connecté ici est un AUTRE ⇒ rien (on ne change jamais de compte tout seul) ;
//   · demandé dans CE navigateur (marque `vrm_lien_demande`, < 48 h), ou le même compte est déjà
//     connecté, ou PKCE (le vérificateur vit ici) ⇒ le formulaire ;
//   · sinon (lien demandé sur un autre appareil, ou lien fabriqué) ⇒ il faut ÉCRIRE l'adresse
//     e-mail du compte du lien : la personne la connaît, la victime d'un lien piégé ne la connaît
//     pas (aucun indice affiché).
export const CLE_LIEN_DEMANDE='vrm_lien_demande',LIEN_DEMANDE_MS=48*3600*1000;
export function lienDemandeIci(st,maintenant=Date.now()){let v=NaN;try{v=Number(st.getItem(CLE_LIEN_DEMANDE));}catch(_){return false;}if(!Number.isFinite(v)||v<=0)return false;const age=maintenant-v;return age>=0&&age<=LIEN_DEMANDE_MS;}
export function sessionIci(st){try{const s=JSON.parse(st.getItem('vrm_session')||'null');return s&&s.user&&typeof s.user.id==='string'?s.user.id:'';}catch(_){return '';}}
export function decisionLien({demandeIci,sessionId,compteId}){
 const ici=String(sessionId||''),lien=String(compteId||'');
 if(!lien)return 'pas_su';
 if(ici&&ici!==lien)return 'autre_session';
 if(ici===lien||demandeIci)return 'oui';
 return 'confirmer';
}
// (7 déc., lot connexion) DOUBLE VÉRIFICATION. GoTrue refuse `PUT /user {password}` d'une session
// aal1 quand le compte a un facteur TOTP vérifié (401 `insufficient_aal`). Le jeton du lien est
// aal1 : on demande le code de SON appareil (challenge + verify, chaque appareil essayé comme
// `mfaVerifierCodeParmi` de l'app) et le PUT part avec le jeton aal2 rendu.
export const facteursTotp=u=>(Array.isArray(u?.factors)?u.factors:[]).filter(f=>f&&f.factor_type==='totp'&&f.status==='verified'&&typeof f.id==='string'&&f.id).map(f=>f.id);
export async function jetonDoubleVerification({appel,jeton,ids,code}){
 const c=String(code||'').replace(/\D/g,'');
 if(c.length!==6)return{ok:false,genre:'faux'};
 let panne=false;
 for(const id of Array.from(new Set(ids||[]))){
  const p=`factors/${encodeURIComponent(id)}`;
  const d=await appel(`${p}/challenge`,{},'POST',jeton);
  if(d?.status===429)return{ok:false,genre:'quota'};
  if(!d?.ok||!d.json?.id){if(!d?.status||d.status>=500)panne=true;continue;}
  const v=await appel(`${p}/verify`,{challenge_id:d.json.id,code:c},'POST',jeton);
  if(v?.status===429)return{ok:false,genre:'quota'};
  if(v?.ok&&typeof v.json?.access_token==='string'&&v.json.access_token)return{ok:true,jeton:v.json.access_token};
  if(!v?.status||v.status>=500)panne=true;
 }
 return{ok:false,genre:panne?'panne':'faux'};
}
export const memeAdresse=(a,b)=>{const n=x=>String(x||'').trim().toLowerCase();return !!n(a)&&n(a)===n(b);};
// ⟦copie de src/auth/regleMotDePasse.js — 16 déc., securite-connexion ; audit-securite-connexion.cjs la compare⟧
export const MDP_MIN = 10;
// bcrypt (Supabase) ne lit que 72 octets ; au-delà, GoTrue refuse.
export const MDP_MAX = 72;

// Les plus fréquents parmi ceux qui passeraient « 10 signes, lettres et
// chiffres » (listes publiques de mots de passe fuités, version courte) : en
// minuscules, comparés sans casse. Pas une protection complète (c'est le rôle
// de la protection « mots de passe divulgués » de Supabase, offre Pro), juste
// les pires.
const TROP_COURANTS = new Set([
  'azerty1234', 'azertyuiop1', 'azerty12345', 'azerty123456', 'qwerty1234', 'qwertyuiop1', 'qwerty12345', 'qwerty123456',
  'password12', 'password123', 'password1234', 'motdepasse1', 'motdepasse12', 'motdepasse123',
  'abcdef1234', 'abcd123456', 'abc1234567', 'a123456789', '1234567890a', '123456789a', 'a1234567890',
  'iloveyou12', 'iloveyou123', 'soleil1234', 'bonjour123', 'bonjour1234', 'doudou1234', 'chouchou12',
  'vinted1234', 'vinted12345', 'vrmcenter1', 'vrm1234567', 'sneakers12', 'sneakers123', 'nike123456',
  'jordan1234', 'jordan12345', 'football12', 'football123', 'marseille13', 'loulou1234', 'nicolas123',
]);

const minuscules = (s) => String(s || '').toLowerCase();

// `null` si le mot de passe convient, sinon la raison (une clé stable) :
// 'court' · 'long' · 'melange' (lettres ET chiffres) · 'courant' · 'adresse'.
export function raisonMotDePasse(p, email = '') {
  if (typeof p !== 'string') return 'court';
  if (p.length < MDP_MIN) return 'court';
  if (new TextEncoder().encode(p).length > MDP_MAX) return 'long';
  if (!/[\p{L}]/u.test(p) || !/[\p{N}]/u.test(p)) return 'melange';
  const m = minuscules(p);
  if (TROP_COURANTS.has(m)) return 'courant';
  // Un seul signe répété (« aaaaaaaaa1 ») ou une suite simple ne protège rien.
  if (/^(.)\1+\d*$/.test(m) || /^\d*(.)\1+$/.test(m)) return 'courant';
  const local = minuscules(String(email || '').split('@')[0]).replace(/[^\p{L}\p{N}]/gu, '');
  if (local.length >= 4 && m.replace(/[^\p{L}\p{N}]/gu, '').includes(local)) return 'adresse';
  return null;
}

export const motDePasseValideRegle = (p, email = '') => raisonMotDePasse(p, email) === null;
// ⟦fin de la copie⟧
export const motDePasseValide=(p,email='')=>motDePasseValideRegle(p,email);

if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);
 const msg=(t,etat='')=>{const m=$('message');m.textContent=t;m.toggleAttribute('data-erreur',etat==='erreur');m.toggleAttribute('data-fait',etat==='fait');};
 const titre=t=>{$('titre').textContent=t;};
 const montrer=(...ids)=>{for(const id of ['nouveau','confirmer','code','fait','reessayer','renvoi','autre'])$(id).hidden=!ids.includes(id);};
 let config=null,jeton='',compte=null,occupe=false,dernier='',finAttente=0,minuterie=0;
 const brut=window.location.href;
 // (7 déc., accueil-parfait) La page parle la langue du lien de l'e-mail (`l=`), sinon celle de VRM sur cet appareil.
 const L=langueRecuperation({lien:brut,stockage:(()=>{try{return localStorage;}catch(_){return null;}})(),nav:navigator}),T=TEXTES_PAGE[L],t=(k,v)=>texte(L,k,v);
 try{document.documentElement.lang=L;document.title=T.titreDoc;
  for(const e of document.querySelectorAll('[data-t]'))e.textContent=T[e.dataset.t];
  for(const e of document.querySelectorAll('[data-t-aria]'))e.setAttribute('aria-label',T[e.dataset.tAria]);
  for(const e of document.querySelectorAll('[data-t-placeholder]'))e.setAttribute('placeholder',T[e.dataset.tPlaceholder]);
 }catch(_){}
 try{history.replaceState({},'',window.location.pathname);}catch(_){}
 const chargerConfig=async()=>{if(config)return config;const r=await requeteRecuperation('/api/compte?mode=configuration-auth',{cache:'no-store',referrerPolicy:'no-referrer'});if(!r.ok||!r.json.ok)throw Error('config');config=r.json;return config;};
 const appel=async(path,body,method='POST',token='')=>{
  await chargerConfig();
  return requeteRecuperation(`${config.url}/auth/v1/${path}`,{method,cache:'no-store',referrerPolicy:'no-referrer',headers:{apikey:config.cle,...(token?{Authorization:`Bearer ${token}`}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 };
 // Échec du lien : la phrase dit quoi faire, le renvoi est là, et la voie
 // « coller un lien » n'existe qu'ici (repliée).
 const echec=(genre)=>{
  jeton='';
  if(genre==='panne'||genre==='quota'){titre(T.choisir);msg(T[genre],'erreur');montrer('reessayer');return;}
  titre(genre==='vide'?T.oublie:genre==='appareil'?T.autreAppareilTitre:T.neMarchePlus);
  msg(T[genre],genre==='vide'?'':'erreur');montrer('renvoi','autre');
 };
 const formulaireMotDePasse=()=>{titre(T.choisir);msg(T.remplacera);montrer('nouveau');$('password').focus();};
 // GoTrue range les facteurs dans la fiche du compte (`factors`, absent s'il n'y en a aucun) ;
 // si la fiche les a manqués, le refus `insufficient_aal` du PUT est dit (TEXTES.aal).
 function apresCompte(){
  if(facteursTotp(compte).length){titre(T.codeTitre);msg(T.code);montrer('code');$('totp').focus();return;}
  formulaireMotDePasse();
 }
 async function ouvrir(raw){
  dernier=raw;const p=preuveRecuperation(raw);
  if(!p)return echec('vide');
  if(p.erreur)return echec(/expired|denied|invalid/i.test(p.erreur+' '+p.description)?'expire':'invalide');
  try{
   if(p.token_hash){const r=await appel('verify',{type:'recovery',token_hash:p.token_hash});if(!r.ok||!r.json.access_token)return echec(genreErreur(r));jeton=r.json.access_token;compte=r.json.user||null;}
   else if(p.code){
    const v=verificateurPkce([sessionStorage,localStorage]);if(!v)return echec('appareil');
    const r=await appel('token?grant_type=pkce',{auth_code:p.code,code_verifier:v.v});
    if(r.ok&&r.json.access_token){try{v.st.removeItem(v.cle);}catch(_){}}
    if(!r.ok||!r.json.access_token)return echec(genreErreur(r));jeton=r.json.access_token;compte=r.json.user||null;}
   else{const r=await appel('user',null,'GET',p.access_token);if(!r.ok||!r.json.id)return echec(genreErreur(r));jeton=p.access_token;compte=r.json;}
   if(!compte||!compte.id){const u=await appel('user',null,'GET',jeton);if(!u.ok||!u.json.id){jeton='';return echec(genreErreur(u));}compte=u.json;}
   const verdict=decisionLien({demandeIci:!!p.code||lienDemandeIci(localStorage),sessionId:sessionIci(localStorage),compteId:compte.id});
   if(verdict==='autre_session'){jeton='';compte=null;titre(T.autreCompteTitre);msg(T.autre_compte,'erreur');montrer();return;}
   if(verdict!=='oui'){titre(T.tonCompteTitre);msg(T.confirmer);montrer('confirmer');$('adresse').focus();return;}
   $('lien').value='';apresCompte();
  }catch(_){echec('panne');}
 }
 async function verifier(raw){
  if(occupe)return;occupe=true;msg(T.ouverture);
  try{await ouvrir(raw);}finally{occupe=false;}
 }
 const regles=()=>{const p=$('password').value;$('r-longueur').dataset.valide=String(p.length>=MDP_MIN);$('r-melange').dataset.valide=String(/[\p{L}]/u.test(p)&&/[\p{N}]/u.test(p));};
 $('password').addEventListener('input',regles);
 $('voir').onclick=()=>{const voir=$('password').type==='password';for(const id of ['password','confirmation'])$(id).type=voir?'text':'password';$('voir').textContent=voir?T.masquer:T.afficher;$('voir').setAttribute('aria-label',voir?T.masquerAria:T.afficherAria);$('voir').setAttribute('aria-pressed',String(voir));};
 $('reessayer').onclick=()=>verifier(dernier);
 $('confirmer').onsubmit=e=>{e.preventDefault();if(!jeton||!compte)return;
  if(!memeAdresse($('adresse').value,compte.email)){msg(T.pas_le_tien,'erreur');$('adresse').select();return;}
  apresCompte();};
 $('code').onsubmit=async e=>{e.preventDefault();if(occupe||!jeton||!compte)return;
  occupe=true;const b=$('code').querySelector('[type=submit]');b.disabled=true;$('code').setAttribute('aria-busy','true');
  try{const r=await jetonDoubleVerification({appel,jeton,ids:facteursTotp(compte),code:$('totp').value});
   if(!r.ok){msg(r.genre==='faux'?T.code_faux:T[r.genre],'erreur');$('totp').select();return;}
   jeton=r.jeton;$('totp').value='';formulaireMotDePasse();
  }catch(_){msg(T.panne,'erreur');}
  finally{occupe=false;b.disabled=false;$('code').removeAttribute('aria-busy');}
 };
 $('secours').onsubmit=e=>{e.preventDefault();const v=$('lien').value.trim();if(!v){$('lien').focus();return;}verifier(v);};
 // Renvoi : même route que l'écran « Mot de passe oublié » de l'app, même
 // réponse que le compte existe ou non, et l'intervalle de Supabase respecté.
 const bouton=()=>$('renvoi').querySelector('[type=submit]');
 const tic=()=>{const reste=Math.ceil((finAttente-Date.now())/1000),b=bouton();
  if(reste>0){b.disabled=true;b.textContent=t('renvoyerDans',{n:reste});minuterie=setTimeout(tic,1000);}
  else{b.disabled=false;b.textContent=b.dataset.envoye?T.renvoyer:T.envoyerNouveau;}};
 const attendre=n=>{finAttente=Date.now()+n*1000;clearTimeout(minuterie);tic();};
 $('renvoi').onsubmit=async e=>{e.preventDefault();if(occupe||finAttente>Date.now())return;
  const email=$('email').value.trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){msg(T.ecrisAdresse,'erreur');$('email').focus();return;}
  occupe=true;const b=bouton();b.disabled=true;b.textContent=T.envoi;$('renvoi').setAttribute('aria-busy','true');
  try{const retour=encodeURIComponent(window.location.origin+'/recuperation.html');
   const r=await appel(`recover?redirect_to=${retour}`,{email});
   const n=attenteDemande(r);
   if(r.ok){try{localStorage.setItem(CLE_LIEN_DEMANDE,String(Date.now()));}catch(_){}b.dataset.envoye='1';titre(T.regardeBoite);msg(t('envoyeA',{email}),'fait');$('autre').hidden=true;attendre(60);}
   else if(n){msg(T.dejaParti,'erreur');attendre(n);}
   else if(/captcha/i.test(JSON.stringify(r.json||{}))){msg(T.depuisConnexion,'erreur');$('connexion').href='/?mot-de-passe-oublie';$('connexion').textContent=T.oublieDansVrm;}
   else msg(T.envoiPasConfirme,'erreur');
  }catch(_){msg(T.envoiCoupe,'erreur');}
  finally{occupe=false;$('renvoi').removeAttribute('aria-busy');if(!(finAttente>Date.now()))tic();}
 };
 $('nouveau').onsubmit=async e=>{e.preventDefault();if(occupe||!jeton)return;const p=$('password').value;
  {const r=raisonMotDePasse(p,compte&&compte.email);if(r){msg(r==='courant'||r==='adresse'?T.mdpRefuse:T.huitLettresChiffres,'erreur');$('password').focus();return;}}
  if(p!==$('confirmation').value){msg(T.pasLesMemes,'erreur');$('confirmation').focus();return;}
  occupe=true;const b=$('nouveau').querySelector('[type=submit]'),texte=b.textContent;b.disabled=true;b.textContent=T.enregistrement;$('nouveau').setAttribute('aria-busy','true');msg(T.enregistrement);
  try{const r=await appel('user',{password:p},'PUT',jeton);if(!r.ok||!r.json.id){msg(erreurRecuperation(r,'enregistrement',T),'erreur');return;}
   const email=r.json.email||'';
   $('password').value='';$('confirmation').value='';regles();
   // Les autres appareils (et un éventuel intrus) sont déconnectés, puis CET
   // appareil se connecte avec le nouveau mot de passe.
   const fermeture=await appel('logout?scope=global',null,'POST',jeton).catch(()=>null);jeton='';compte=null;
   try{localStorage.removeItem(CLE_LIEN_DEMANDE);}catch(_){}
   let session=null;
   if(email){const c=await appel('token?grant_type=password',{email,password:p}).catch(()=>null);
    if(c?.ok&&typeof c.json?.access_token==='string'&&c.json.user?.id){session={access_token:c.json.access_token,refresh_token:c.json.refresh_token||'',expires_at:Date.now()+(Number(c.json.expires_in)||3600)*1000,user:utilisateur(c.json.user,email)};
     try{localStorage.setItem('vrm_session',JSON.stringify(session));}catch(_){session=null;}}}
   const autres=fermeture?.ok?'':T.autresPasDeconnectes;
   titre(T.fait);montrer('fait');$('connexion').hidden=true;
   if(session){msg(T.changeConnecte+autres,'fait');$('ouvrir').textContent=T.ouvrirVrm;$('ouvrir').href='/';}
   else{msg(T.changeSeConnecter+autres,'fait');$('ouvrir').textContent=T.seConnecter;$('ouvrir').href='/?connexion';}
   $('ouvrir').focus();
  }catch(_){msg(T.coupe,'erreur');}
  finally{occupe=false;b.disabled=false;b.textContent=texte;$('nouveau').removeAttribute('aria-busy');}
 };
 verifier(brut);
}
