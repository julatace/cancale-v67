// ════════════════════════════════════════════════════════════════════════════
//  « E-MAILS » — L'ONGLET DU PANNEAU (26 déc. — Julien : « à partir de 9,99, je veux quand même qu'on puisse avoir le tri des mails,
//  que l'on puisse relier ses mails à l'application » ; « on est principalement dans l'extension à 9,99 »)
// ════════════════════════════════════════════════════════════════════════════
//  Deux vues, une seule fonction de montage (`VRM_MAILS.creer`) :
//   · RELIER SA BOÎTE : une étape par écran, l'adresse VRM copiée d'un toucher, le lien vers la bonne page de SA messagerie, le code de
//     confirmation et l'e-mail d'essai guettés en direct. Aucune connexion à une messagerie, aucun mot de passe, aucune permission ;
//   · LA BOÎTE TRIÉE : À retirer · Ventes · Bordereaux · Colis en route · Offres et messages · Remboursements et litiges · Autres.
//  Les RÈGLES (ce qu'un e-mail veut dire, son rang, ses liens par IDENTITÉ, les étapes) sont celles de l'app : vrm-mails-regles.js, copie
//  refabriquée par scripts/recopier-mails-extension.cjs. Rien n'est décidé ici, rien n'est gardé ici (ni e-mail, ni code).
//  ⚠️ Trois états : `undefined` en cours · `null` PAS LU, avec sa raison · valeur lue. Jamais « aucun e-mail » sur une panne.
//  ⚠️ Le HTML d'un e-mail, déjà assaini par le serveur, ne vit QUE dans un cadre isolé : aucun script, aucune origine (la page du site ne
//     peut pas le lire), images distantes seulement sur SON toucher. Ailleurs, du texte échappé.
//  La vue vit dans sa propre racine d'ombre : le dessin du panneau ne la déforme pas, et elle survit à un nouveau rendu du panneau.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_MAILS) return;
  const U = globalThis.VRM_UI, M = globalThis.__vrmMailsRegles;
  if (!U || !M) return;
  const esc = U.esc, E = M.enClair;
  // Un guillemet ou un « : » ne part jamais seul à la ligne.
  const tr = (k, v) => M.tr(k, v).replace(/« /g, '«\u00a0').replace(/ ([»:;?!])/g, '\u00a0$1');
  // Les mots de CET onglet (ceux des règles viennent de l'app, avec la copie).
  const MOTS = {
    tout: ['Tout', 'All', 'Todo', 'Tutto', 'Alle'], retirer: ['À retirer', 'To pick up', 'Por recoger', 'Da ritirare', 'Abholbereit'], ventes: ['Ventes', 'Sales', 'Ventas', 'Vendite', 'Verkäufe'],
    bordereaux: ['Bordereaux', 'Labels', 'Etiquetas', 'Etichette', 'Versandscheine'], route: ['Colis en route', 'On the way', 'En camino', 'In viaggio', 'Unterwegs'],
    echanges: ['Offres et messages', 'Offers and messages', 'Ofertas y mensajes', 'Offerte e messaggi', 'Angebote und Nachrichten'],
    litiges: ['Remboursements et litiges', 'Refunds and disputes', 'Reembolsos y disputas', 'Rimborsi e contestazioni', 'Erstattungen und Streitfälle'], autres: ['Autres', 'Other', 'Otros', 'Altro', 'Sonstige'],
    nonlus: ['Non lus', 'Unread', 'No leídos', 'Non lette', 'Ungelesen'], comptes: ['Tous les comptes', 'All accounts', 'Todas las cuentas', 'Tutti gli account', 'Alle Konten'],
    chercher: ['Article, code, n° de suivi…', 'Item, code, tracking no.…', 'Artículo, código, n.º de envío…', 'Articolo, codice, n. di tracking…', 'Artikel, Code, Sendungsnr.…'],
    relire: ['Relire', 'Refresh', 'Actualizar', 'Aggiorna', 'Neu laden'], reessayer: ['Réessayer', 'Try again', 'Reintentar', 'Riprova', 'Erneut versuchen'],
    paslu: ['Tes e-mails n’ont pas été lus', 'Your emails could not be read', 'No se han leído tus correos', 'Le tue e-mail non sono state lette', 'Deine E-Mails wurden nicht gelesen'],
    pasluUn: ['Cet e-mail n’a pas été lu', 'This email could not be read', 'No se ha leído este correo', 'Questa e-mail non è stata letta', 'Diese E-Mail wurde nicht gelesen'],
    pasLuAdresse: ['Ton adresse VRM n’a pas été lue', 'Your VRM address could not be read', 'No se ha leído tu dirección VRM', 'Il tuo indirizzo VRM non è stato letto', 'Deine VRM-Adresse wurde nicht gelesen'],
    lecture: ['Lecture de tes e-mails…', 'Reading your emails…', 'Leyendo tus correos…', 'Lettura delle tue e-mail…', 'Deine E-Mails werden gelesen…'],
    vide: ['Rien ici pour l’instant', 'Nothing here for now', 'Nada por ahora', 'Niente per ora', 'Hier ist gerade nichts'], choisir: ['Choisis un e-mail', 'Choose an email', 'Elige un correo', 'Scegli un’e-mail', 'Wähle eine E-Mail'],
    choisirSous: ['Il s’ouvre ici, en entier.', 'It opens here, in full.', 'Se abre aquí, completo.', 'Si apre qui, per intero.', 'Sie öffnet sich hier, vollständig.'],
    relier: ['Relier ma boîte', 'Connect my mailbox', 'Conectar mi buzón', 'Collega la mia casella', 'Mein Postfach verbinden'], retourBoite: ['Mes e-mails', 'My emails', 'Mis correos', 'Le mie e-mail', 'Meine E-Mails'],
    aRelier: ['À relier', 'Not linked', 'Sin vincular', 'Da collegare', 'Nicht zugeordnet'],
    aRelierSous: ['Aucun numéro lu dans cet e-mail : VRM ne devine pas.', 'No number found in this email: VRM does not guess.', 'Ningún número leído en este correo: VRM no adivina.', 'Nessun numero letto in questa e-mail: VRM non indovina.', 'Keine Nummer in dieser E-Mail gefunden: VRM rät nicht.'],
    pasIci: ['Pas dans ce qui a été lu pour ce compte.', 'Not in what was read for this account.', 'No está en lo leído para esta cuenta.', 'Non è tra i dati letti per questo account.', 'Nicht in den gelesenen Daten dieses Kontos.'],
    nonlu: ['Marquer non lu', 'Mark as unread', 'Marcar como no leído', 'Segna come non letta', 'Als ungelesen markieren'], pasRange: ['Pas enregistré. Réessaie.', 'Not saved. Try again.', 'No guardado. Reinténtalo.', 'Non salvato. Riprova.', 'Nicht gespeichert. Versuch es erneut.'],
    texte: ['Texte seul', 'Text only', 'Solo texto', 'Solo testo', 'Nur Text'], page: ['Mise en page', 'Original layout', 'Formato original', 'Formato originale', 'Originalansicht'],
    suite: ['Afficher la suite', 'Show more', 'Mostrar más', 'Mostra altro', 'Mehr anzeigen'], suiteKo: ['La suite n’a pas été lue', 'The rest could not be read', 'No se ha leído el resto', 'Il resto non è stato letto', 'Der Rest wurde nicht gelesen'],
    offreTitre: ['Tes e-mails, reliés et triés', 'Your emails, connected and sorted', 'Tus correos, conectados y ordenados', 'Le tue e-mail, collegate e ordinate', 'Deine E-Mails, verbunden und sortiert'],
    offreSous: ['Codes de retrait, ventes, bordereaux et colis rangés seuls, dès l’offre Starter.', 'Pickup codes, sales, labels and parcels sorted for you, from the Starter plan.', 'Códigos de recogida, ventas, etiquetas y envíos ordenados solos, desde el plan Starter.', 'Codici di ritiro, vendite, etichette e pacchi ordinati da soli, dal piano Starter.', 'Abholcodes, Verkäufe, Versandscheine und Pakete automatisch sortiert, ab dem Starter-Tarif.'],
    offres: ['Voir les offres', 'See plans', 'Ver planes', 'Vedi i piani', 'Tarife ansehen'], connecte: ['Connecte-toi à VRM pour lire tes e-mails.', 'Sign in to VRM to read your emails.', 'Conéctate a VRM para leer tus correos.', 'Accedi a VRM per leggere le tue e-mail.', 'Melde dich bei VRM an, um deine E-Mails zu lesen.'],
    achatPro: ['Relier à ton achat : offre Pro', 'Link to your purchase: Pro plan', 'Vincular a tu compra: plan Pro', 'Collega al tuo acquisto: piano Pro', 'Mit deinem Kauf verknüpfen: Pro-Tarif'],
    guette: ['VRM le guette en direct', 'VRM is watching for it live', 'VRM lo espera en directo', 'VRM lo sta aspettando in diretta', 'VRM wartet live darauf'], sansMdp: ['VRM ne demande jamais le mot de passe de ta messagerie.', 'VRM never asks for your email password.', 'VRM nunca pide la contraseña de tu correo.', 'VRM non chiede mai la password della tua e-mail.', 'VRM fragt nie nach deinem E-Mail-Passwort.'],
    aLire: ['{n} e-mails à lire', '{n} emails to read', '{n} correos por leer', '{n} e-mail da leggere', '{n} E-Mails zu lesen'], aLire1: ['1 e-mail à lire', '1 email to read', '1 correo por leer', '1 e-mail da leggere', '1 E-Mail zu lesen'],
    toutLu: ['Tout est lu', 'All read', 'Todo leído', 'Tutto letto', 'Alles gelesen'], luA: ['Lu à {h}', 'Read at {h}', 'Leído a las {h}', 'Letto alle {h}', 'Gelesen um {h}'],
    essaiSujet: ['Le même objet, à la lettre.', 'Use this exact subject.', 'Exactamente este asunto.', 'Esattamente questo oggetto.', 'Genau dieser Betreff.'],
  };
  const RL = { fr: 0, en: 1, es: 2, it: 3, de: 4 }, LOC = ['fr-FR', 'en-GB', 'es-ES', 'it-IT', 'de-DE'];
  const li = () => RL[U.langue()] || 0, T = (k) => (MOTS[k] ? MOTS[k][li()] || MOTS[k][0] : k);
  const I = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = { plus: I('<path d="M12 5.500v13M5.500 12h13"/>'), copier: I('<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 5.500a2 2 0 0 0-2-2h-7a3 3 0 0 0-3 3v7a2 2 0 0 0 2 2"/>'), coche: I('<path d="m5 12.500 4.500 4.500L19 7.500"/>'), relire: I('<path d="M20 12a8 8 0 1 1-2.300-5.600M20 4v5h-5"/>'), retour: I('<path d="m14.500 6-6 6 6 6"/>'),
    dehors: I('<path d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4"/>'), mail: I('<rect x="3.500" y="5.500" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>'), lieu: I('<path d="M12 20.500s6.500-5.700 6.500-11a6.500 6.500 0 0 0-13 0c0 5.300 6.500 11 6.500 11Z"/><circle cx="12" cy="9.500" r="2.300"/>'), heure: I('<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>'), verrou: I('<rect x="5" y="10.500" width="14" height="9" rx="2"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>') };
  const CSS = `
  :host { display: block; all: initial; --f: color-mix(in srgb, var(--n-encre) 12%, transparent); --f2: color-mix(in srgb, var(--n-encre) 22%, transparent); --s1: color-mix(in srgb, var(--n-encre) 4%, transparent); --s2: color-mix(in srgb, var(--n-encre) 8%, transparent); --p: var(--n-police, -apple-system, BlinkMacSystemFont, Inter, system-ui, sans-serif); }
  * { box-sizing: border-box; } [hidden] { display: none !important; } p, h2, h3, ul, ol, dl, dd { margin: 0; padding: 0; } ul, ol { list-style: none; } button, input, select { font: inherit; color: inherit; }
  .x { container-type: inline-size; display: flex; flex-direction: column; gap: 12px; padding: 14px 16px 16px; height: var(--exm-h, 760px); min-height: 420px; font: 400 14px/20px var(--p); color: var(--n-encre); }
  button { cursor: pointer; -webkit-tap-highlight-color: transparent; } :is(button, a, summary):active { outline: 2px solid var(--vif); outline-offset: -2px; } :is(button, a, input, select, summary):focus-visible { outline: 2px solid var(--vif); outline-offset: -2px; }
  .bt { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 0 16px; border: 1px solid var(--f2); border-radius: 6px; background: transparent; color: var(--n-encre); font: 500 14px/20px var(--p); text-decoration: none; text-align: center; } .bt:hover { background: var(--s2); } .bt[disabled] { opacity: .5; cursor: default; }
  .pl { background: var(--n-encre); border-color: var(--n-encre); color: var(--n-fond); font-weight: 600; } .pl:hover { background: var(--n-encre); opacity: .92; } .ic { width: 44px; padding: 0; } .li { border-color: transparent; padding: 0 10px; color: var(--n-encre-2); } .li:hover { color: var(--n-encre); }
  .g { color: var(--n-encre-2); } .vif { color: var(--vif); }
  .te31 { display: flex; flex-direction: column; gap: 2px; padding: 4px 2px 2px; flex: none; } .te31 strong { font: 700 22px/28px var(--p); letter-spacing: -.01em; } .te31 span { font: 400 13px/18px var(--p); color: var(--n-encre-2); } .te31 span:empty { display: none; }
  .on { display: flex; gap: 2px; overflow-x: auto; scrollbar-width: none; border-bottom: 1px solid var(--f); flex: none; } .on::-webkit-scrollbar { display: none; }
  .on button { flex: none; min-height: 44px; padding: 0 12px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--n-encre-2); font: 500 14px/20px var(--p); white-space: nowrap; } .on button:hover { color: var(--n-encre); } .on button[aria-pressed="true"] { color: var(--vif); border-bottom-color: var(--vif); } .on b { margin-left: 6px; font: 500 12px/16px var(--p); font-variant-numeric: tabular-nums; opacity: .8; }
  .on { gap: 6px; border-bottom: 0; padding: 2px 0; } .on button { min-height: 44px; margin: 2px 0; border: 1px solid var(--f2); border-radius: 8px; transition: background-color .15s ease, border-color .15s ease; } .on button:hover { background: var(--s1); } .on button[aria-pressed="true"] { color: var(--vif); border-color: color-mix(in srgb, var(--vif) 55%, transparent); background: color-mix(in srgb, var(--vif) 12%, transparent); }
  .ou { display: flex; gap: 8px; align-items: center; flex: none; flex-wrap: wrap; } .ou input { flex: 1 1 200px; min-width: 0; min-height: 44px; padding: 0 14px; border: 1px solid var(--f2); border-radius: 6px; background: var(--s1); color: var(--n-encre); font-size: 14px; } .ou input::placeholder { color: var(--n-encre-2); opacity: 1; } .ou select { min-height: 44px; max-width: 220px; padding: 0 12px; border: 1px solid var(--f2); border-radius: 6px; background: var(--n-carte); color: var(--n-encre); font-size: 14px; }
  .ou .bt > svg:has(+ .lb) { display: none; }
  .ou [aria-pressed="true"] { border-color: var(--vif); color: var(--vif); }
  .on[hidden] { display: none; }
  .de[data-exm-seul]:not([data-ouvert]) { grid-template-columns: minmax(0, 1fr); } .de[data-exm-seul]:not([data-ouvert]) .dr { display: none; }
  .de { flex: 1 1 0; min-height: 0; display: grid; grid-template-columns: minmax(300px, 400px) minmax(0, 1fr); border: 1px solid var(--f); border-radius: 8px; overflow: hidden; background: var(--n-fond); }
  .ga { min-height: 0; overflow-y: auto; overscroll-behavior: contain; border-right: 1px solid var(--f); } .dr { min-height: 0; min-width: 0; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; }
  .jo { position: sticky; top: 0; z-index: 1; padding: 10px 16px 6px; background: var(--n-fond); color: var(--n-encre-2); font: 500 12.5px/16px var(--p); }
  .ra { position: relative; display: grid; grid-template-columns: 38px minmax(0, 1fr); gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--f); cursor: pointer; } .ra:hover { background: var(--s1); } .ra[data-ouvert] { background: var(--s2); box-shadow: inset 2px 0 0 var(--vif); }
  .ra > button.vo { position: absolute; inset: 0; border: 0; background: transparent; z-index: 0; } .av { width: 38px; height: 38px; display: flex; align-items: center; justify-content: center; border: 1px solid var(--f2); border-radius: 6px; color: var(--n-encre-2); font: 600 13px/1 var(--p); } .av[data-logo] { color: var(--n-encre); } .av.lo { border: 0; overflow: hidden; } .av.lo > * { display: block; }
  .l1 { display: flex; gap: 8px; align-items: baseline; } .ti { flex: 1; min-width: 0; font: 500 14.5px/20px var(--p); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .he { flex: none; color: var(--n-encre-2); font: 400 12.5px/16px var(--p); font-variant-numeric: tabular-nums; } .l2 { color: var(--n-encre-2); font: 400 13.5px/19px var(--p); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ra[data-lu="0"] .ti { font-weight: 700; } .ra[data-lu="0"] .l2 { color: var(--n-encre); } .pt { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--vif); align-self: center; }
  .l3 { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; align-items: center; } .co { position: relative; z-index: 1; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; margin: -6px 0; padding: 0; border: 0; background: transparent; } .co span { display: inline-flex; align-items: center; gap: 8px; min-height: 30px; padding: 0 10px; border: 1px solid var(--vif); border-radius: 6px; color: var(--vif); font: 600 14px/18px var(--p); font-variant-numeric: tabular-nums; letter-spacing: .02em; } .co svg { width: 15px; height: 15px; }
  .pu { padding: 3px 8px; border: 1px solid var(--f2); border-radius: 4px; color: var(--n-encre-2); font: 500 12.5px/16px var(--p); } .pu[data-fort] { color: var(--n-encre); font-weight: 600; border-color: var(--n-encre); }
  .et { margin: auto; padding: 40px 24px; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; max-width: 440px; } .et b { font: 600 16px/22px var(--p); } .et .bt { margin-top: 8px; } .et > svg { width: 28px; height: 28px; color: var(--n-encre-2); }
  .sq { padding: 14px 16px; display: grid; grid-template-columns: 38px 1fr; gap: 12px; border-bottom: 1px solid var(--f); } .sq i { display: block; border-radius: 4px; background: var(--s2); height: 12px; } .sq i:first-child { height: 38px; } .sq div { display: grid; gap: 8px; align-content: center; }
  .te { display: flex; align-items: flex-start; gap: 12px; padding: 16px 20px; border-bottom: 1px solid var(--f); } .te div { flex: 1; min-width: 0; } .te h2 { font: 600 17px/23px var(--p); overflow-wrap: anywhere; } .te p { color: var(--n-encre-2); font: 400 13px/18px var(--p); overflow-wrap: anywhere; } .te .re { display: none; margin: -8px 0 -8px -12px; }
  .cp { margin: 16px 20px 0; border: 1px solid var(--f); border-radius: 8px; } .cp > * + * { border-top: 1px solid var(--f); } .cp-t { padding: 14px 16px; display: grid; gap: 2px; } .cp-t b { font: 600 15.5px/21px var(--p); } .cp-c { display: flex; align-items: center; gap: 16px; padding: 14px 16px; flex-wrap: wrap; } .cp-c strong { flex: 1; font: 600 30px/36px var(--p); letter-spacing: .06em; font-variant-numeric: tabular-nums; color: var(--vif); white-space: nowrap; }
  .fa { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); } .fa > div { padding: 12px 16px; display: grid; gap: 2px; align-content: start; } .fa dt { display: flex; align-items: center; gap: 6px; color: var(--n-encre-2); font: 400 12.5px/17px var(--p); } .fa dt svg { width: 15px; height: 15px; } .fa dd { font: 600 14.5px/20px var(--p); } .fa small { display: block; color: var(--n-encre-2); font: 400 13px/18px var(--p); }
  .gs { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 16px; align-items: center; }
  .ms { flex: 1 0 auto; display: flex; flex-direction: column; margin: 16px 20px 20px; border: 1px solid var(--f); border-radius: 8px; overflow: hidden; min-height: 380px; } .ms-b { display: flex; align-items: center; gap: 8px; min-height: 45px; padding: 0 6px 0 14px; border-bottom: 1px solid var(--f); color: var(--n-encre-2); font: 400 13px/18px var(--p); } .ms-b span { flex: 1; } iframe { flex: 1; display: block; width: 100%; min-height: 420px; border: 0; background: #fff; }
  .tx { padding: 16px; display: grid; gap: 10px; font: 400 14.5px/22px var(--p); overflow-wrap: anywhere; } .tx .eq { color: var(--n-encre-2); font: 500 12.5px/16px var(--p); margin-top: 6px; } .tx a { color: var(--n-encre); text-underline-offset: 3px; } .tx li { list-style: disc; margin-left: 18px; } .tx small { color: var(--n-encre-2); font: 400 12.5px/18px var(--p); }
  .rl { flex: 1 1 0; min-height: 0; overflow-y: auto; border: 1px solid var(--f); border-radius: 8px; } .rl-i { max-width: 620px; margin: 0 auto; padding: 28px 24px 32px; display: flex; flex-direction: column; gap: 18px; } .rl h2 { font: 600 24px/30px var(--p); letter-spacing: -.01em; } .rl .ph { color: var(--n-encre-2); font: 400 15.5px/23px var(--p); margin-top: 6px; } .rl-n { display: flex; align-items: center; gap: 12px; color: var(--n-encre-2); font: 500 13px/18px var(--p); } .rl-n i { flex: 1; height: 2px; background: var(--f); } .rl-n i u { display: block; height: 100%; background: var(--vif); transition: width .25s; }
  .tu { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid var(--f); border-radius: 8px; overflow: hidden; gap: 1px; background: var(--f); } .tu button { display: flex; align-items: center; gap: 14px; min-height: 76px; padding: 0 18px; border: 0; background: var(--n-fond); text-align: left; font: 600 15.5px/21px var(--p); } .tu button:hover { background: var(--n-carte); } .tu button[aria-checked="true"] { box-shadow: inset 0 0 0 1px var(--vif); }
  .ad { border: 1px solid var(--vif); border-radius: 8px; padding: 18px; display: grid; gap: 14px; } .ad output { font: 600 17px/24px var(--p); overflow-wrap: anywhere; } .ad output span { color: var(--n-encre-2); font-weight: 400; } .cd { text-align: center; } .cd output { font: 600 40px/48px var(--p); letter-spacing: .08em; font-variant-numeric: tabular-nums; color: var(--vif); }
  .at { display: flex; align-items: center; gap: 12px; padding: 16px; border: 1px solid var(--f); border-radius: 8px; } .at b { display: block; font-weight: 600; } .at span span { color: var(--n-encre-2); font: 400 13px/18px var(--p); } .pq { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--vif); animation: pq 1.6s ease-in-out infinite; } @keyframes pq { 50% { opacity: .25; } }
  .sc { border: 1px solid var(--f); border-radius: 8px; overflow: hidden; } .sc > p { padding: 9px 14px; border-bottom: 1px solid var(--f); color: var(--n-encre-2); font: 400 12.5px/16px var(--p); } .sc > div { padding: 16px; display: grid; gap: 8px; } .sc span { padding: 9px 12px; border: 1px solid var(--f); border-radius: 6px; color: var(--n-encre-2); font: 400 13.5px/18px var(--p); } .sc [data-la] { border-color: var(--vif); color: var(--n-encre); font-weight: 600; } .sc .bo { justify-self: end; } .sc .ca { display: flex; gap: 6px; border: 0; padding: 0; } .sc .ca i { flex: 0 0 34px; height: 40px; border: 1px solid var(--vif); border-radius: 6px; }
  .rg { border: 1px solid var(--f); border-radius: 8px; } .rg li { display: flex; align-items: center; gap: 8px; min-height: 56px; padding: 0 8px 0 14px; } .rg li + li { border-top: 1px solid var(--f); } .rg label { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; min-height: 44px; cursor: pointer; font: 500 14.5px/20px var(--p); } .rg input { appearance: none; flex: none; width: 20px; height: 20px; margin: 0; border: 1.5px solid var(--n-encre-2); border-radius: 4px; cursor: pointer; } .rg input:checked { border-color: var(--vif); background: var(--vif); box-shadow: inset 0 0 0 3px var(--n-fond); } .pi { display: flex; gap: 10px; justify-content: space-between; margin-top: 4px; } .pi [data-r="suivant"] { flex: 1; } .no { color: var(--n-encre-2); font: 400 13px/19px var(--p); display: flex; gap: 8px; align-items: center; } .no svg { width: 16px; height: 16px; flex: none; }
  .av2 { flex: none; } .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  @container (max-width: 820px) { .de { grid-template-columns: minmax(0, 1fr); } .ga { border-right: 0; } .de[data-ouvert] .ga, .de:not([data-ouvert]) .dr { display: none; } .te .re { display: inline-flex; } }
  @container (max-width: 820px) { .x:has(.de[data-ouvert]) > :is(.on, .ou) { display: none; } }
  @container (max-width: 520px) { .ou .lb { display: inline; } .ou .bt > svg:has(+ .lb) { display: block; } .ou [data-exm-relier] { width: 44px; padding: 0; } .ou input { flex-basis: 100%; } .ou > span { flex: 1; } .ou > span select { width: 100%; } .te { padding: 12px 16px; flex-wrap: wrap; } .te .nl { width: 100%; } .cp, .ms { margin-left: 12px; margin-right: 12px; } .tu { grid-template-columns: 1fr; } .tu button { min-height: 60px; } .rl-i { padding: 20px 16px 24px; } .cp-c strong { font-size: 26px; } .ou select { max-width: none; } }
  @media (max-width: 600px) { .x { padding: 10px 10px 12px; } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }`;
  const heure = (v) => { const t = Date.parse(v || ''); return Number.isFinite(t) ? new Date(t).toLocaleTimeString(LOC[li()], { hour: '2-digit', minute: '2-digit' }) : ''; };
  const quandLong = (v) => { const t = Date.parse(v || ''); return Number.isFinite(t) ? new Date(t).toLocaleString(LOC[li()], { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : tr('mail.dateNonLue'); };
  const raison = (r) => tr(!r || r.code === 'reseau' ? 'mail.panne.connexion' : r.code === 'delai' ? 'mail.panne.delai' : r.code === 'session' ? 'mail.panne.session' : 'mail.panne.lecture');
  const RANGS_A_RELIER = ['retirer', 'ventes', 'bordereaux', 'route'];

  //  demander(message, cb) : le fond · offres(plan) : la feuille des offres du panneau · aller({ k, tx, suivi }) : ouvre la vente ou le
  //  colis du panneau PAR SON NUMÉRO, `false` s'il n'est pas dans ce qui a été lu · hauteur() : la place sous la barre du panneau.
  // LA MARQUE de l'expéditeur : celle de l'app — le logo du transporteur (vrm-ui.js, copie), celui du site à l'encre, sinon deux lettres.
  const TRANSP = { 'Mondial Relay': 'mondialrelay', Chronopost: 'chronopost', 'La Poste': 'colissimo', 'Relais Colis': 'relaiscolis', 'Vinted Go': 'vintedgo' };   // le nom lu (`expediteurLisible`) ⇒ la clé du logo
  function marqueHtml(from) {
    const site = M.siteExpediteur(from), nom = M.expediteurLisible(from), tp = TRANSP[nom] || '', logo = tp && U.logoTransp ? U.logoTransp(tp, 38) : '';
    if (logo) return `<span class="av lo" data-logo="${esc(tp)}" aria-hidden="true">${logo}</span>`;
    const m = site && M.marque(site); if (!m) return `<span class="av" aria-hidden="true">${esc(M.monogramme(nom))}</span>`;
    const h = Math.min(20 * m.echelle, (26 * m.vb[3]) / m.vb[2]);
    return `<span class="av" data-logo="${site}" aria-hidden="true"><svg viewBox="${m.vb.join(' ')}" height="${h.toFixed(1)}" width="${((h * m.vb[2]) / m.vb[3]).toFixed(1)}">${m.elements.map((x) => (x.trait ? `<path d="${x.d}" fill="${x.plein ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${x.trait}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${x.d}" fill="currentColor"/>`)).join('')}</svg></span>`;
  }
  function creer({ demander, offres, aller }) {
    let hote = null, S = null, garage = null, vue = '', rang = 'tout', adresse = '', cherche = '', nonlus = false, gen = 0;
    let pages, panne = null, enVol = false, suiteKo = false, adresses = [], comptes = {}, luLe = '', ouvert = '', lu, luPanne = null, lus = new Map(), avis = '', images = false, texteSeul = false, porte = '';
    const dem = (action, m, cb) => demander(Object.assign({ from: 'vrm-badge', action }, m), cb);
    const q = (s) => (S ? S.querySelector(s) : null), qq = (s) => (S ? Array.from(S.querySelectorAll(s)) : []);
    const montree = () => !!(hote && hote.isConnected && !(garage && garage.contains(hote)) && document.visibilityState === 'visible');
    const refus = (r) => { porte = r && r.code === 'pas-connecte' ? 'connexion' : r && r.code === 'offre' ? 'offre' : ''; return !!porte; };

    // ── LECTURE ─────────────────────────────────────────────────────────────
    function lire(page) {
      const g = ++gen; enVol = true; suiteKo = false; if (!page) { pages = undefined; panne = null; }
      peindreListe();
      dem('mailsLire', { tri: rang, compte: adresse, cherche, nonlus, page: page || 0 }, (r) => {
        if (g !== gen) return; enVol = false;
        if (refus(r)) { vue = ''; return peindre(); }
        if (!r || r.ok !== true || !Array.isArray(r.emails)) { if (page) suiteKo = true; else { pages = null; panne = r; } return peindreListe(); }
        pages = page && pages ? Object.assign({}, r, { compteurs: pages.compteurs, emails: pages.emails.concat(r.emails.filter((x) => !pages.emails.some((y) => y.id === x.id))) }) : r;
        if (Array.isArray(r.adresses)) adresses = r.adresses.filter((a) => a && a.adresse);
        if (!page && r.compteurs && !(cherche || nonlus)) comptes = r.compteurs;
        if (!page) luLe = new Date().toISOString();
        // Rien n'est jamais arrivé, et aucun filtre n'explique ce vide : sa boîte n'est pas encore reliée.
        if (vue === 'boite' && !page && r.compteurs && r.compteurs.sur === 0 && !adresse && !cherche && !nonlus) { vue = 'relier'; return peindre(); }
        peindreOnglets(); peindreComptes(); peindreListe();
      });
    }
    const estLu = (e) => (lus.has(e.id) ? lus.get(e.id) : e.lu);
    function marquer(e, v) {
      const avant = estLu(e); lus.set(e.id, v); peindreRang(e);
      dem('mailsLus', { gestes: [{ k: v ? 'lu' : 'nonlu', id: e.id, at: e.at }] }, (r) => { if (r && r.ok) return; lus.set(e.id, avant); avis = T('pasRange'); peindreRang(e); peindreAvis(); });
    }
    function ouvrir(id) {
      const avant = ouvert; ouvert = id; lu = undefined; luPanne = null; images = false; texteSeul = false; avis = '';
      for (const x of [avant, id]) { const n = q(`[data-exm-email="${x}"]`); if (n) n.toggleAttribute('data-ouvert', x === id); }
      peindreLecture(); if (!id) { const n = q(`[data-exm-email="${avant}"] .vo`); if (n) n.focus({ preventScroll: true }); return; }
      const e = pages && pages.emails.find((x) => x.id === id); if (e && estLu(e) === false) marquer(e, true);
      dem('mailsOuvrir', { id }, (r) => { if (ouvert !== id) return; if (r && r.ok && r.id === id && r.email) lu = r.email; else { lu = null; luPanne = r; } peindreLecture(); });
    }

    // ── LA BOÎTE ────────────────────────────────────────────────────────────
    function peindreBoite() {
      // 31 déc. (refonte « carré ») l'en-tête d'état : les non-lus COMPTÉS par la boîte (« — » jamais inventé : pas su ⇒ « Mes e-mails »), l'heure de la lecture.
      S.querySelector('.x').innerHTML = `<header class="te31" data-exm-tete><strong></strong><span></span></header><div class="on" role="group" aria-label="${esc(T('retourBoite'))}" data-exm-rangs></div>
        <div class="ou"><input type="search" data-exm-cherche placeholder="${esc(T('chercher'))}" aria-label="${esc(tr('emails.chercherEMail'))}" value="${esc(cherche)}" enterkeyhint="search"><span data-exm-comptes hidden></span>
          <button type="button" class="bt" data-exm-nonlus aria-pressed="${nonlus}">${esc(T('nonlus'))}</button><button type="button" class="bt ic" data-exm-relire title="${esc(T('relire'))}" aria-label="${esc(T('relire'))}">${IC.relire}</button><button type="button" class="bt" data-exm-relier aria-label="${esc(T('relier'))}" title="${esc(T('relier'))}">${IC.plus}<span class="lb">${esc(T('relier'))}</span></button></div>
        <div class="de" data-exm-de><div class="ga" data-exm-liste></div><div class="dr" data-exm-lecture aria-live="off"></div></div>`;
      let t = 0; const c = q('[data-exm-cherche]');
      c.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { const v = c.value.trim(); const n = v.length >= 2 ? v : ''; if (n !== cherche) { cherche = n; ouvrirRien(); lire(0); } }, 350); });
      q('[data-exm-nonlus]').addEventListener('click', (ev) => { nonlus = !nonlus; ev.currentTarget.setAttribute('aria-pressed', String(nonlus)); ouvrirRien(); lire(0); });
      q('[data-exm-relire]').addEventListener('click', () => lire(0));
      q('[data-exm-relier]').addEventListener('click', () => { vue = 'relier'; peindre(); });
      const l = q('[data-exm-liste]');
      l.addEventListener('click', (ev) => {
        const x = ev.target.closest('[data-exm-code]'); if (x) { ev.stopPropagation(); return copier(x.getAttribute('data-exm-code'), x); }
        if (ev.target.closest('[data-exm-reessayer]')) return lire(0); if (ev.target.closest('[data-exm-suite]')) return lire((pages && pages.page || 0) + 1);
        const r = ev.target.closest('[data-exm-email]'); if (r) ouvrir(r.getAttribute('data-exm-email'));
      });
      l.addEventListener('keydown', (ev) => { if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return; const b = qq('.ra .vo'), i = b.indexOf(S.activeElement), n = b[i + (ev.key === 'ArrowDown' ? 1 : -1)]; if (i < 0 || !n) return; ev.preventDefault(); n.focus(); n.closest('.ra').scrollIntoView({ block: 'nearest' }); });
      peindreOnglets(); peindreComptes(); peindreListe(); peindreLecture();
    }
    const ouvrirRien = () => { ouvert = ''; lu = undefined; peindreLecture(); };
    function peindreTete() {
      const h = q('[data-exm-tete]'); if (!h) return; const n = comptes && Number.isFinite(comptes.nonLus) ? comptes.nonLus : null;
      h.setAttribute('data-exm-a-lire', n == null ? '' : String(n));
      h.firstChild.textContent = n == null ? T('retourBoite') : n === 0 ? T('toutLu') : n === 1 ? T('aLire1') : T('aLire').replace('{n}', n.toLocaleString(LOC[li()]));
      h.lastChild.textContent = luLe ? T('luA').replace('{h}', heure(luLe)) : '';
    }
    function peindreOnglets() {
      peindreTete(); const z = q('[data-exm-rangs]'); if (!z) return; const p = comptes.parRang || null, plus = comptes.plus ? '+' : '';
      // (29 déc., revue #18) rien de lu : pas huit onglets vides — ils arrivent avec le premier e-mail compté.
      z.hidden = !(Number(comptes.sur) > 0) && rang === 'tout';
      z.innerHTML = ['tout', ...M.RANGS_TRI].map((k) => { const n = k === 'tout' ? comptes.sur : p && p[k]; return `<button type="button" data-exm-rang="${k}" aria-pressed="${rang === k}">${esc(T(k))}${Number(n) > 0 ? `<b>${Number(n)}${plus}</b>` : ''}</button>`; }).join('');
      z.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { rang = b.getAttribute('data-exm-rang'); peindreOnglets(); ouvrirRien(); lire(0); const n = q(`[data-exm-rang="${rang}"]`); if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }));
    }
    function peindreComptes() {
      const z = q('[data-exm-comptes]'); if (!z || (S.activeElement && z.contains(S.activeElement))) return; z.hidden = adresses.length < 2; if (z.hidden) return;
      z.innerHTML = `<select data-exm-compte aria-label="${esc(T('comptes'))}"><option value="">${esc(T('comptes'))}</option>${adresses.map((a) => `<option value="${esc(a.adresse)}"${a.adresse === adresse ? ' selected' : ''}>${esc(a.nom || a.adresse)}</option>`).join('')}</select>`;
      z.firstChild.addEventListener('change', (ev) => { adresse = ev.target.value; ouvrirRien(); lire(0); });
    }
    function rangeeHtml(e) {
      const l = M.ligneEmail(e), code = M.codeSurLigne(e), v = estLu(e), lieu = e.resume && e.resume.lieu, propre = (x) => { const y = x === lieu ? M.lieuLisible(lieu) : null; return y ? [y.nom, y.adresse].filter(Boolean).join(', ') : E(x); }, art = l.essentiel.filter((x) => !(code && /^code /.test(x))).map(propre);
      const sous = art.length ? art.join(' · ') : e.subject || tr('emails.eMailSans');
      const p = []; if (code) p.push(`<button type="button" class="co" data-exm-code="${esc(code)}" aria-label="${esc(tr('mail.copierCode'))} ${esc(code)}"><span>${esc(code)}${IC.copier}</span></button>`);
      if (l.geste) p.push(`<span class="pu"${l.geste.proche ? ' data-fort' : ''}>${esc(E(l.geste.mot))}</span>`);
      if (e.compte && e.compte.nom && adresses.length > 1) p.push(`<span class="g he">${esc(e.compte.nom)}</span>`);
      return `<button type="button" class="vo" aria-label="${esc(`${v === false ? T('nonlus') + '. ' : ''}${E(l.titre)}. ${sous}`)}"></button>${marqueHtml(e.from)}<div><div class="l1">${v === false ? '<i class="pt"></i>' : ''}<span class="ti">${esc(E(l.titre))}</span><time class="he">${esc(heure(M.dateEmail(e)))}</time></div><p class="l2">${esc(sous)}</p>${p.length ? `<div class="l3">${p.join('')}</div>` : ''}</div>`;
    }
    const attrs = (e) => { const v = estLu(e); return `data-exm-email="${esc(e.id)}" data-lu="${v === false ? 0 : v === true ? 1 : ''}"${ouvert === e.id ? ' data-ouvert' : ''}`; };
    function peindreRang(e) { const n = q(`[data-exm-email="${e.id}"]`); if (n) { const v = estLu(e); n.setAttribute('data-lu', v === false ? 0 : v === true ? 1 : ''); const f = n.contains(S.activeElement); n.innerHTML = rangeeHtml(e); if (f) n.querySelector('.vo').focus({ preventScroll: true }); } }
    const etat = (icone, titre, sous, bouton, k) => `<div class="et" data-exm-etat="${k}"${k === 'panne' ? ' role="alert"' : ''}>${icone}<b>${esc(titre)}</b>${sous ? `<span class="g">${esc(sous)}</span>` : ''}${bouton || ''}</div>`;
    function peindreListe() {
      const z = q('[data-exm-liste]'); if (!z) return; const b = q('[data-exm-relire]'); if (b) b.disabled = enVol;
      // (29 déc., revue #16) boîte en panne ou vide : pas de volet « Choisis un e-mail » à côté d'une liste sans e-mail.
      { const d = q('[data-exm-de]'); if (d) d.toggleAttribute('data-exm-seul', pages === null || !!(pages && !pages.emails.length)); }
      if (pages === undefined) { z.innerHTML = `<p class="sr" role="status">${esc(T('lecture'))}</p>` + '<div class="sq" aria-hidden="true"><i></i><div><i style="width:60%"></i><i style="width:85%"></i></div></div>'.repeat(6); return; }
      if (pages === null) { z.innerHTML = etat(IC.mail, T('paslu'), `${raison(panne)} ${tr('mail.rienPerdu')}`, `<button type="button" class="bt" data-exm-reessayer>${esc(T('reessayer'))}</button>`, 'panne'); return; }
      if (!pages.emails.length) { z.innerHTML = etat(IC.mail, T('vide'), cherche ? tr('mail.vide.rechercheDetail') : '', '', 'vide'); return; }
      z.innerHTML = M.groupesParJour(pages.emails).map((g) => `<section><h3 class="jo">${esc(E(g.mot))}</h3><ul>${g.emails.map((e) => `<li class="ra" ${attrs(e)}>${rangeeHtml(e)}</li>`).join('')}</ul></section>`).join('')
        + (pages.suite ? `<div class="et" style="padding:16px">${suiteKo ? `<span role="alert">${esc(T('suiteKo'))}</span>` : ''}<button type="button" class="bt" data-exm-suite${enVol ? ' disabled' : ''}>${esc(T(suiteKo ? 'reessayer' : 'suite'))}</button></div>` : '');
    }

    // ── UN E-MAIL ───────────────────────────────────────────────────────────
    function gestesDe(e) {
      const D = (pages && pages.droits) || {}, out = [];
      for (const g of M.gestesEmail(e)) {
        if (g.k === 'num') continue; else if (g.k === 'achat' || g.k === 'achatkops') out.push(D.achats === false ? { k: 'pro', mot: T('achatPro') } : g);   // (29 déc.) « Achat via Kops » : le même droit
        else out.push(g);
      }
      return out;
    }
    function comprisHtml(e) {
      const h = M.carteHeros(e), t = M.titreSimple(e), gs = gestesDe(e), num = (pages && pages.droits && pages.droits.numeros === false) ? '' : h.num || '', relie = !!num || gs.some((g) => g.ident), f = [];
      if (num) f.push(`<div data-exm-num><dt>N°</dt><dd>${esc(num)}</dd></div>`);
      if (h.montant) f.push(`<div><dt>${esc(h.montantMot && li() === 0 ? h.montantMot[0].toUpperCase() + h.montantMot.slice(1) : tr('mail.montant'))}</dt><dd>${esc(h.montant)}</dd></div>`);
      if (h.lieu) f.push(`<div data-exm-lieu><dt>${IC.lieu}${esc(tr('mail.point'))}</dt><dd>${esc(h.lieu.nom)}${h.lieu.adresse ? `<small>${esc(h.lieu.adresse)}</small>` : ''}</dd></div>`);
      if (h.limite) f.push(`<div data-exm-limite="${h.limite.jours == null ? '' : h.limite.jours}"><dt>${IC.heure}${esc(h.genre === 'retrait' ? tr('mail.retirerAvant') : tr('emails.envoyerAvant'))}</dt><dd>${esc(h.limite.date)}${h.limite.mot && (li() === 0 || E(h.limite.mot) !== h.limite.mot) ? `<small>${esc(E(h.limite.mot))}</small>` : ''}</dd></div>`);
      const code = h.genre === 'retrait' ? (h.code ? `<div class="cp-c"><strong data-exm-code-grand>${esc(h.code)}</strong><button type="button" class="bt" data-exm-code="${esc(h.code)}">${IC.copier}<span>${esc(tr('mail.copierCode'))}</span></button></div>` : `<p class="gs g">${esc(tr('mail.codeAbsent'))}</p>`) : '';
      const det = h.article || t.details.filter((x) => !/^code |avant le |€$/.test(x) && !(h.lieu && x === (e.resume && e.resume.lieu))).map(E).join(' · ');
      const aRelier = !relie && RANGS_A_RELIER.includes(M.rangEmail(e));
      const gestes = gs.length || aRelier ? `<div class="gs">${gs.map((g, i) => `<button type="button" class="bt${i || g.k === 'pro' ? '' : ' pl'}" data-exm-geste="${i}" data-k="${g.k}">${esc(E(g.mot))}</button>`).join('')}${aRelier ? `<span class="pu" data-exm-a-relier>${esc(T('aRelier'))}</span><span class="g">${esc(T('aRelierSous'))}</span>` : ''}<span class="g" role="status" data-exm-geste-dit></span></div>` : '';
      return `<section class="cp" data-exm-compris="${esc(h.genre)}"><div class="cp-t"><b>${esc(E(t.titre))}</b>${det ? `<span class="g">${esc(det)}</span>` : ''}</div>${code}${f.length ? `<dl class="fa">${f.join('')}</dl>` : ''}${gestes}</section>`;
    }
    function texteHtml(e) {
      const c = typeof e.texte === 'string' ? M.lireCorps(e.texte) : null;
      if (!c || !c.blocs.length) return `<div class="tx" data-exm-corps="absent"><p class="g">${esc(tr('emails.texteGardeDans'))}</p></div>`;
      const p = (b) => b.parts.map((x) => { const t = x.lien ? `<a href="${esc(x.lien)}" target="_blank" rel="noopener noreferrer nofollow">${esc(x.t)}</a>` : esc(x.t); return x.gras ? `<b>${t}</b>` : t; }).join('');
      return `<div class="tx" data-exm-corps="texte">${c.blocs.map((b) => (b.k === 'li' ? `<li>${p(b)}</li>` : `<p${b.k === 'etiquette' ? ' class="eq"' : b.k === 'note' ? ' class="g"' : ''}>${p(b)}</p>`)).join('')}${e.texteCoupe ? `<small>${esc(tr('emails.extraitVrmGarde'))}</small>` : ''}${c.pied ? `<small>${esc(c.pied)}</small>` : ''}</div>`;
    }
    function messageHtml(e) {
      const o = e.origine, page = o && o.etat === 'garde' && typeof o.html === 'string' && !texteSeul, n = page ? Number(o.images) || 0 : 0;
      const dit = page ? (n && !images ? (n > 1 ? tr('emails.imagesBloquees', { images: n }) : tr('emails.1ImageBloquee')) : '') : o === null ? tr('mail.origine.pasLue') : o && o.etat === 'garde' ? '' : '';
      const bascule = o && o.etat === 'garde' ? `<button type="button" class="bt li" data-exm-bascule>${esc(T(texteSeul ? 'page' : 'texte'))}</button>` : '';
      return `<section class="ms" data-exm-message="${page ? 'page' : 'texte'}">${dit || bascule || page ? `<div class="ms-b"><span>${esc(dit)}</span>${n && !images ? `<button type="button" class="bt li" data-exm-images>${esc(tr('emails.afficherImages'))}</button>` : ''}${bascule}</div>` : ''}${page ? '' : texteHtml(e)}</section>`;
    }
    function peindreLecture() {
      const z = q('[data-exm-lecture]'); if (!z) return; const d = q('[data-exm-de]'); d.toggleAttribute('data-ouvert', !!ouvert); z.scrollTop = 0;
      if (!ouvert) { z.innerHTML = etat(IC.mail, T('choisir'), T('choisirSous'), '', 'choisir'); return; }
      const retour = `<button type="button" class="bt ic li re" data-exm-fermer aria-label="${esc(T('retourBoite'))}">${IC.retour}</button>`;
      if (lu === undefined) { z.innerHTML = `<div class="te">${retour}<div><p role="status">${esc(T('lecture'))}</p></div></div>`; brancherLecture(z, null); return; }
      if (lu === null) { z.innerHTML = `<div class="te">${retour}<div></div></div>${etat(IC.mail, T('pasluUn'), raison(luPanne), `<button type="button" class="bt" data-exm-relire-un>${esc(T('reessayer'))}</button>`, 'panne')}`; brancherLecture(z, null); return; }
      const e = lu;
      z.innerHTML = `<header class="te">${retour}<div><h2>${esc(e.subject || tr('emails.eMailSans'))}</h2><p>${esc(M.expediteurLisible(e.from))}${M.adresseLisible(e.from) ? ` · ${esc(M.adresseLisible(e.from))}` : ''}</p><p>${esc(quandLong(M.dateEmail(e)))}${e.compte && e.compte.nom ? ` · ${esc(e.compte.nom)}` : ''}</p><p role="status" data-exm-avis>${esc(avis)}</p></div><button type="button" class="bt nl" data-exm-nonlu>${esc(T('nonlu'))}</button></header>${comprisHtml(e)}${messageHtml(e)}`;
      brancherLecture(z, e);
    }
    function peindreAvis() { const z = q('[data-exm-avis]'); if (z) z.textContent = avis; }
    function brancherLecture(z, e) {
      const on = (s, f) => { const b = z.querySelector(s); if (b) b.addEventListener('click', () => f(b)); };
      on('[data-exm-fermer]', () => ouvrir('')); on('[data-exm-relire-un]', () => ouvrir(ouvert)); if (!e) return;
      on('[data-exm-nonlu]', () => { const x = (pages && pages.emails.find((y) => y.id === e.id)) || e; ouvrirRien(); qq('[data-ouvert].ra').forEach((n) => n.removeAttribute('data-ouvert')); marquer(x, false); });
      on('[data-exm-code]', (b) => copier(b.getAttribute('data-exm-code'), b.querySelector('span')));
      on('[data-exm-bascule]', () => { texteSeul = !texteSeul; peindreLecture(); }); on('[data-exm-images]', () => { images = true; peindreLecture(); });
      const gs = gestesDe(e);
      z.querySelectorAll('[data-exm-geste]').forEach((b) => b.addEventListener('click', () => { const g = gs[Number(b.getAttribute('data-exm-geste'))]; if (g.k === 'pro') return offres('pro'); const r = e.resume || {}; if (aller({ k: g.k === 'achatkops' ? 'achat' : g.k, tx: String(g.k === 'achatkops' ? g.tx : r.tx || ''), suivi: String(g.k === 'achatkops' ? '' : r.s || ''), url: g.url || '', num: g.num || '' }) === false) z.querySelector('[data-exm-geste-dit]').textContent = T('pasIci'); }));
      const m = z.querySelector('[data-exm-message="page"]');
      if (m) {
        // AUCUNE origine : ni script, ni formulaire, ni navigation de la page ; ses liens s'ouvrent dans un nouvel onglet.
        const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-popups allow-popups-to-escape-sandbox'); f.setAttribute('referrerpolicy', 'no-referrer'); f.setAttribute('title', tr('mail.cadreTitre', { sujet: e.subject || tr('emails.eMailSans') }));
        f.srcdoc = M.documentCadre(e.origine.html, { images, defile: true }); m.appendChild(f);
      }
    }
    function copier(texte, n) {
      const v = /^[\d\s]+$/.test(texte) ? texte.replace(/\s+/g, '') : texte, garde = n.innerHTML;
      const dit = (ok) => { n.textContent = tr(ok ? 'relier.copie' : 'relier.copieKo'); n.setAttribute('role', 'status'); setTimeout(() => { if (n.isConnected) { n.innerHTML = garde; n.removeAttribute('role'); } }, 1600); };
      try { navigator.clipboard.writeText(v).then(() => dit(true), () => dit(false)); } catch (_) { dit(false); }
    }

    // ── RELIER SA BOÎTE ─────────────────────────────────────────────────────
    let A, aPanne = null, messagerie = '', voulu = 'messagerie', autres = false, essai = null, regles = [], minut = 0, repris = false, dessine = '';
    const REPRISE = 'vrmRelierBoite';
    const garder = () => { try { chrome.storage.local.set({ [REPRISE]: { adresse: A && A.adresse, messagerie, ecran: voulu, essai, regles } }); } catch (_) {} };
    function lireAdresse(cb) {
      dem('mailsAdresse', {}, (r) => {
        if (refus(r)) { vue = ''; return peindre(); }
        if (r && r.ok) { A = r; aPanne = null; } else if (!A) { A = null; aPanne = r; } else aPanne = r;
        if (A && A.pret && !repris) { repris = true; try { chrome.storage.local.get(REPRISE, (g) => { const x = g && g[REPRISE], y = M.repriseLue(x, A.adresse); if (y) { regles = M.reglesLues(x.regles); messagerie = y.messagerie; voulu = y.ecran; const s = x.essai; if (s && /^[A-Z2-9]{4}$/.test(s.code || '')) essai = s; } peindreRelier(); }); return; } catch (_) {} }
        if (cb) cb(); peindreRelier();
      });
    }
    const sceneHtml = (s, nom) => {
      if (!s) return ''; const it = s.items || [], la = (i) => (i === s.surligne ? ' data-la' : ''); let c = '';
      if (s.k === 'menu') c = it.map((k, i) => `<span${la(i)}>${esc(tr(k))}</span>`).join('');
      else if (s.k === 'champ') c = `<span>${esc(tr(it[0]))}</span><span data-la>${esc(s.mot || tr('relier.sc.tonAdresse'))}</span><span class="bo">${esc(tr(it[1]))}</span>`;
      else if (s.k === 'code') c = `<span>${esc(tr(it[0]))}</span><span class="ca">${'<i></i>'.repeat(6)}</span><span class="bo">${esc(tr(it[1]))}</span>`;
      else if (s.k === 'coche') c = (s.sansBouton ? it : it.slice(0, -1)).map((k, i) => `<span${la(i)}>${i === s.surligne ? '● ' : '○ '}${esc(tr(k))}</span>`).join('') + (s.sansBouton ? '' : `<span class="bo">${esc(tr(it[it.length - 1]))}</span>`);
      else if (s.k === 'regle') c = `<span>${esc(tr(it[0]))} ${esc(tr(it[1]))}</span><span data-la>${esc(s.mot || 'vinted')}</span>`;
      return `<figure class="sc" style="margin:0" aria-hidden="true"><p>${esc(tr('relier.sc.exemple', { nom }))}</p><div>${c}</div></figure>`;
    };
    function peindreRelier() {
      if (vue !== 'relier' || !S) return; clearTimeout(minut);
      let z = q('[data-exm-relier-vue]');
      if (!z) { S.querySelector('.x').innerHTML = `<div class="ou"><button type="button" class="bt" data-exm-boite>${IC.retour}<span>${esc(T('retourBoite'))}</span></button></div><div class="rl"><div class="rl-i" data-exm-relier-vue></div></div>`; z = q('[data-exm-relier-vue]'); dessine = ''; q('[data-exm-boite]').addEventListener('click', () => { vue = 'boite'; peindre(); if (!pages) lire(0); }); }
      q('[data-exm-boite]').parentNode.hidden = !(comptes.sur > 0);
      const pose = (h) => { if (h === dessine) return false; dessine = h; z.innerHTML = h; return true; };
      if (A === undefined) { pose(`<p role="status" class="g">${esc(tr('relier.lecture'))}</p>`); return; }
      if (A === null) { if (pose(etat(IC.mail, T('pasLuAdresse'), raison(aPanne), `<button type="button" class="bt" data-r="relire">${esc(T('reessayer'))}</button>`, 'panne'))) q('[data-r="relire"]').addEventListener('click', () => { A = undefined; peindreRelier(); lireAdresse(); }); return; }
      if (!A.pret) { pose(etat(IC.mail, tr('relier.ferme.titre'), tr('relier.ferme.phrase'), '', 'ferme')); return; }
      const filtre = M.etatFiltre(A), e = M.etatEssai(A, essai), recu = e.etat === 'recu', fil = M.filDuParcours(messagerie), i = M.ecranCourant({ fil, voulu, recu }), x = fil[i], pas = M.compteEtapes(fil, i), nom = M.NOM_MESSAGERIE[messagerie] || tr('relier.taMessagerie');
      const code = M.codeAMontrer(A) ? A.code : null, bouton = (r, t, c = '', ic = '') => `<button type="button" class="bt ${c}" data-r="${r}">${ic}<span>${esc(t)}</span></button>`, tete = (k, v) => `<div><h2 tabindex="-1">${esc(tr(k + '.titre', v))}</h2><p class="ph">${esc(tr(k + '.phrase', v))}</p></div>`;
      const adr = () => { const n = A.adresse.indexOf('@'); return `<div class="ad"><output data-exm-adresse>${esc(A.adresse.slice(0, n))}<span>${esc(A.adresse.slice(n))}</span></output>${bouton('copier', tr('relier.copierAdresse'), 'pl', IC.copier)}</div>`; };
      const pied = (suiv, ok = true) => `<div class="pi">${i > 0 ? bouton('retour', tr('relier.retour')) : ''}${suiv ? `<button type="button" class="bt${h.includes('bt pl') ? '' : ' pl'}" data-r="suivant"${ok ? '' : ' disabled'}>${esc(suiv)}</button>` : ''}</div>`;
      let h = x.k === 'recu' || i === 0 ? '' : `<div class="rl-n"><span>${esc(tr('relier.etape', pas))}</span><i><u style="width:${Math.round((pas.n / pas.total) * 100)}%"></u></i></div>`;
      if (x.k === 'messagerie') {
        const l = autres ? M.AUTRES : M.TUILES;
        h += tete(autres ? 'relier.autres' : 'relier.messagerie') + `<div class="tu" role="radiogroup" aria-label="${esc(tr('relier.messagerie.titre'))}">${l.map((id) => `<button type="button" role="radio" aria-checked="${id === messagerie}" data-messagerie="${id}"><span class="av" aria-hidden="true">${esc(id === 'autre' || id === 'inconnue' ? '@' : M.NOM_MESSAGERIE[id][0])}</span>${esc(id === 'autre' ? tr('relier.autre') : id === 'inconnue' ? tr('relier.inconnue') : M.NOM_MESSAGERIE[id])}</button>`).join('')}</div>${autres ? `<div class="pi">${bouton('tuiles', tr('relier.retour'))}</div>` : ''}<p class="no">${IC.verrou}${esc(T('sansMdp'))}</p>`;
      } else if (x.k === 'adresse') { h += tete('relier.adresse', { nom: nom[0].toUpperCase() + nom.slice(1) }) + adr() + (A.actif === false ? `<p class="g" role="status">${esc(tr('relier.adresse.off'))}</p>` : ''); h += pied(tr('relier.suivant')); }
      else if (x.k === 'messagerie-etape') {
        h += tete(x.cle) + (x.geste === 'ouvrir' && x.lien ? `<a class="bt pl" href="${esc(x.lien)}" target="_blank" rel="noopener noreferrer" data-exm-lien>${esc(tr('relier.ouvrir', { nom }))}${IC.dehors}</a>` : x.geste === 'copier' ? adr() : x.geste === 'filtre' ? `<div class="ad"><output data-exm-filtre style="font-size:14px;line-height:21px" translate="no">${esc(M.FILTRE_VENTE)}</output>${bouton('filtre', tr('relier.copierFiltre'), 'pl', IC.copier)}</div>` : x.geste === 'vinted' ? `<div class="ad"><output>vinted</output>${bouton('vinted', tr('relier.copierVinted'), 'pl', IC.copier)}</div>` : x.geste === 'mots' ? adr() + `<p class="g" role="status" data-exm-regles="${regles.length}">${esc(tr('relier.regles.faites', { n: regles.length, total: M.REGLES_A_POSER.length }))}</p><ul class="rg">${M.REGLES_A_POSER.map((m) => `<li><label><input type="checkbox" data-regle="${esc(m)}"${regles.includes(m) ? ' checked' : ''}><span translate="no">${esc(m)}</span></label><button type="button" class="bt" data-mot="${esc(m)}" aria-label="${esc(tr('relier.mots.copier', { mot: m }))}">${IC.copier}<span>${esc(tr('relier.copier'))}</span></button></li>`).join('')}</ul><p class="no">${IC.heure}${esc(tr('relier.regles.delai'))}</p>` : '');
        if (x.geste === 'code') {
          const lien = code ? M.lienConfirmationSur(code) : '';
          h += code ? `<div class="ad cd" data-exm-confirmation="recu" role="status">${code.code ? `<output>${esc(String(code.code).replace(/(\d{3})(?=\d)/g, '$1 '))}</output>${bouton('code', tr('relier.code.copier'), 'pl', IC.copier)}` : ''}${lien ? `<a class="bt" href="${esc(lien)}" target="_blank" rel="noopener noreferrer">${esc(tr('relier.code.confirmer', { nom: M.NOM_FOURNISSEUR[code.fournisseur] || nom }))}${IC.dehors}</a>` : ''}${code.source ? `<p class="g">${esc(tr('relier.code.pour', { source: code.source }))}</p>` : ''}</div>`
            : `<div class="at" data-exm-confirmation="attente" role="status"><i class="pq"></i><span><b>${esc(tr('relier.code.attente'))}</b><span>${esc(aPanne ? raison(aPanne) : T('guette'))}</span></span></div>`;
        } else h += sceneHtml(x.scene, nom);
        if (x.variante) h += bouton('variante', tr(x.variante === 'gmailtout' ? 'relier.variante.tout' : 'relier.variante.filtre'), 'li');
        h += pied(tr(x.geste === 'ouvrir' ? 'relier.suivant' : 'relier.cestFait'));
      } else if (x.k === 'essai') {
        const c = essai && essai.code, sujet = c ? M.sujetEssai(c) : '';
        h += tete('relier.essai') + `<div class="ad"><span class="g">${esc(tr('relier.essai.objet'))} · ${esc(T('essaiSujet'))}</span><output data-exm-sujet>${esc(sujet)}</output>${bouton('sujet', tr('relier.essai.copierObjet'), '', IC.copier)}<a class="bt pl" href="${esc(M.lienEssai(A.adresse, c))}" target="_blank" rel="noopener" data-exm-essai>${esc(tr('relier.essai.envoyer'))}${IC.dehors}</a></div>`
          + (e.etat === 'trop-long' ? `<div class="at" role="status" data-exm-essai-etat="long"><span><b>${esc(tr('relier.essai.long'))}</b><span>${esc(tr('relier.essai.longPhrase'))}</span></span></div>${bouton('nouveau', tr('relier.essai.nouveau'))}` : `<div class="at" role="status" data-exm-essai-etat="attente"><i class="pq"></i><span><b>${esc(tr('relier.essai.attente'))}</b><span>${esc(aPanne || e.etat === 'passu' ? raison(aPanne) : T('guette'))}</span></span></div>`) + pied('');
      } else h += `<div class="et" data-exm-recu><h2 tabindex="-1">${esc(tr('relier.recu.titre'))}</h2><p class="ph">${esc(tr('relier.recu.phrase'))}</p><p class="no" role="status" data-exm-filtre-etat="${filtre}">${filtre === 'verifie' ? `<span class="vif">${IC.coche}</span>` : '<i class="pq"></i>'}${esc(tr(`relier.${M.parFiltre(messagerie) || !messagerie ? 'filtre' : 'transfert'}.${filtre}`))}</p>${bouton('voir', tr('relier.recu.voir'), 'pl')}${bouton('autre', tr('relier.recu.autre'), 'li')}</div>`;
      if (pose(h)) {
        const suis = (id) => { voulu = id; autres = false; if (id === 'essai' && !essai) essai = { code: M.nouveauCodeEssai(), depuis: Date.now() }; garder(); peindreRelier(); const t = q('h2'); if (t) t.focus({ preventScroll: true }); const r = q('.rl'); if (r) r.scrollTop = 0; };
        const on = (r, f) => { const b = z.querySelector(`[data-r="${r}"]`); if (b) b.addEventListener('click', () => f(b.querySelector('span') || b)); };
        z.querySelectorAll('[data-messagerie]').forEach((b) => b.addEventListener('click', () => { const id = b.getAttribute('data-messagerie'); if (id === 'autre') { autres = true; return peindreRelier(); } messagerie = id; suis('adresse'); }));
        z.querySelectorAll('[data-regle]').forEach((c) => c.addEventListener('change', () => { const m = c.getAttribute('data-regle'), y = q('.rl').scrollTop; regles = M.basculerRegle(regles, m); garder(); peindreRelier(); q('.rl').scrollTop = y; const n = q(`[data-regle="${m}"]`); if (n) n.focus({ preventScroll: true }); }));
        z.querySelectorAll('[data-mot]').forEach((b) => b.addEventListener('click', () => copier(b.getAttribute('data-mot'), b.querySelector('span'))));
        on('tuiles', () => { autres = false; peindreRelier(); }); on('copier', (n) => copier(A.adresse, n)); on('vinted', (n) => copier('vinted', n)); on('filtre', (n) => copier(M.FILTRE_VENTE, n)); on('variante', () => { const v = M.varianteDe(x); messagerie = v.messagerie; suis(v.ecran); }); on('code', (n) => copier(String(code.code), n)); on('sujet', (n) => copier(M.sujetEssai(essai.code), n));
        on('retour', () => suis(fil[i - 1].id)); on('suivant', () => suis(fil[i + 1].id)); on('nouveau', () => { essai = { code: M.nouveauCodeEssai(), depuis: Date.now() }; garder(); peindreRelier(); });
        on('voir', () => { essai = null; voulu = 'messagerie'; garder(); vue = 'boite'; peindre(); lire(0); }); on('autre', () => { essai = null; messagerie = ''; suis('messagerie'); });
      }
      // En direct : l'essai et le code se relisent seuls toutes les 5 s, onglet visible et page montrée ; rien ailleurs.
      if (!recu && (x.k === 'essai' || x.geste === 'code')) minut = setTimeout(function relire() { if (vue !== 'relier') return; if (montree()) lireAdresse(); else minut = setTimeout(relire, 5000); }, 5000);
      else if (recu && filtre !== 'verifie') minut = setTimeout(function relire() { if (vue !== 'relier') return; if (montree()) lireAdresse(); else minut = setTimeout(relire, 15000); }, 15000);
    }

    // ── LE MONTAGE ──────────────────────────────────────────────────────────
    function peindre() {
      if (!S) return; clearTimeout(minut);
      const x = S.querySelector('.x');
      if (porte) {
        x.innerHTML = porte === 'offre' ? etat(IC.mail, T('offreTitre'), T('offreSous'), `<button type="button" class="bt pl" data-exm-offres>${esc(T('offres'))}</button>`, 'offre') : etat(IC.mail, T('connecte'), '', '', 'connexion');
        const b = q('[data-exm-offres]'); if (b) b.addEventListener('click', () => offres('extension')); return;
      }
      if (vue === 'relier') { x.innerHTML = ''; dessine = ''; peindreRelier(); lireAdresse(); } else peindreBoite();
    }
    function commencer() { hote = document.createElement('div'); hote.setAttribute('data-exm', ''); S = hote.attachShadow({ mode: 'closed' }); S.innerHTML = `<style>${CSS}</style><div class="x"></div>`; vue = 'boite'; peindre(); lire(0); }
    // Le panneau se redessine souvent : la vue est garée dans sa racine le temps du rendu (`moveBefore` : le cadre d'un e-mail ouvert n'est
    // ni rechargé ni remonté en haut), puis reposée dans son ancre. Sans `moveBefore`, elle est simplement reposée.
    function html() {
      try { if (hote && hote.isConnected && garage && typeof garage.moveBefore === 'function' && !garage.contains(hote)) { garage.style.width = hote.offsetWidth + 'px'; garage.moveBefore(hote, null); } } catch (_) {}
      return '<div data-exm-ancre></div>';
    }
    function lier(R) {
      const a = R.querySelector('[data-exm-ancre]'); if (!a || a.firstChild) return;
      if (!hote) commencer(); else if (porte && !hote.isConnected) { porte = ''; vue = 'boite'; peindre(); lire(0); }   // revenu sur l'onglet : l'offre ou la connexion a pu changer
      const r = a.getRootNode();
      if (!garage || garage.getRootNode() !== r) { garage = document.createElement('div'); garage.style.cssText = 'position:absolute;left:-99999px;top:0;height:900px;overflow:hidden;visibility:hidden;'; garage.setAttribute('aria-hidden', 'true'); (r.appendChild ? r : document.body).appendChild(garage); }
      const mesurer = () => { try {
        const n = hote.parentNode; if (!n || !n.hasAttribute('data-exm-ancre')) return;
        const d = n.closest('.corps6'), bas = d ? d.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(d).paddingBottom) || 0) : window.innerHeight;
        const haut = n.getBoundingClientRect().top + (d ? d.scrollTop : 0);
        hote.style.setProperty('--exm-h', Math.max(420, Math.round(Math.min(bas, window.innerHeight) - haut)) + 'px');
      } catch (_) {} };
      try { if (hote.isConnected && typeof a.moveBefore === 'function') a.moveBefore(hote, null); else throw 0; } catch (_) { a.appendChild(hote); }
      mesurer(); if (!lier.pose) { lier.pose = true; window.addEventListener('resize', mesurer); }
    }
    return { html, lier };
  }
  globalThis.VRM_MAILS = Object.freeze({ creer });
})();
