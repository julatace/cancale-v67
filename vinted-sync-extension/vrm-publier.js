// ════════════════════════════════════════════════════════════════════════════
//  « À PUBLIER » — PRÉPARER UN ARTICLE DANS LE PANNEAU, LA MÊME FICHE QUE VRM (ext. 5.666.0, 15 déc. — `publierpret`)
//
//  Julien (15 déc.) : « On doit pouvoir mettre en ligne un article qu'on a juste pris en photo et que VRM m'a attribué un
//  numéro. On doit pouvoir sélectionner la catégorie, le prix, absolument tout dans l'extension et dans VRM. Comme ça […] on
//  peut préparer ça à l'avance. Dès qu'on allume l'extension, le robot demande pour publier et on publie. »
//
//  Ce fichier est la VUE (rien n'écrit d'ici) : la liste des articles « En attente » (photos et N° déjà là) lue par le fond
//  (`pretListe` : la fiche VUE partout — `prFicheEffective`, src/publier/pretRobot.js), la fiche (titre, catégorie dans
//  l'ARBRE SERVI PAR VINTED, prix, prix mini, marque, taille, état, couleurs, matière, colis, description) enregistrée champ
//  par champ (`pretModifier` : la ligne `vrm_fiches_modifs`, comparer-et-échanger ; VRM la replie dans SA fiche), puis
//  « Publier maintenant » (SON toucher, l'extension allumée) ou « Plus tard » (le robot demandera). Le fond refait toutes
//  les gardes (compte de l'onglet, une tâche par site et par N°, 50/h, une requête à la fois…).
//  Composants communs (`VRM_UI` : vu-plaque, vu-btn, vu-seg, vu-n) ; jetons `--vu-*` seulement ; textes en 5 langues.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_PUBLIER) return;
  const UI = globalThis.VRM_UI || null;
  const esc = UI ? UI.esc : (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LANGUE = UI ? UI.langue() : 'fr';
  const MOTS = {
    // 5.782 (23 déc., `photosavant`) : « Tes photos » — mesurées sans IA (sombre, floue, petite), un conseil, jamais bloquant.
    ph_titre: { fr: "Tes photos", en: "Your photos", es: "Tus fotos", it: "Le tue foto", de: "Deine Fotos" },
    ph_calcul: { fr: "Je regarde tes photos…", en: "Checking your photos…", es: "Revisando tus fotos…", it: "Controllo le tue foto…", de: "Fotos werden geprüft…" },
    ph_ok: { fr: "Nettes, claires, bonne taille.", en: "Sharp, bright, good size.", es: "Nítidas, claras, buen tamaño.", it: "Nitide, chiare, buona misura.", de: "Scharf, hell, gute Größe." },
    ph_revoir1: { fr: "1 photo à revoir, si tu veux.", en: "1 photo to check, if you like.", es: "1 foto por revisar, si quieres.", it: "1 foto da rivedere, se vuoi.", de: "1 Foto prüfen, wenn du willst." },
    ph_revoirN: { fr: "{n} photos à revoir, si tu veux.", en: "{n} photos to check, if you like.", es: "{n} fotos por revisar, si quieres.", it: "{n} foto da rivedere, se vuoi.", de: "{n} Fotos prüfen, wenn du willst." },
    ph_photo: { fr: "Photo {n}", en: "Photo {n}", es: "Foto {n}", it: "Foto {n}", de: "Foto {n}" },
    ph_sombre: { fr: "trop sombre", en: "too dark", es: "demasiado oscura", it: "troppo scura", de: "zu dunkel" },
    ph_floue: { fr: "floue", en: "blurry", es: "borrosa", it: "sfocata", de: "unscharf" },
    ph_petite: { fr: "petite · {w} × {h} px", en: "small · {w} × {h} px", es: "pequeña · {w} × {h} px", it: "piccola · {w} × {h} px", de: "klein · {w} × {h} px" },
    titre: { fr: 'À publier', en: 'To publish', es: 'Por publicar', it: 'Da pubblicare', de: 'Zu veröffentlichen' },
    sous0: { fr: 'Rien en attente', en: 'Nothing waiting', es: 'Nada pendiente', it: 'Niente in attesa', de: 'Nichts wartet' },
    sous1: { fr: '1 article numéroté', en: '1 numbered item', es: '1 artículo numerado', it: '1 articolo numerato', de: '1 nummerierter Artikel' },
    sousN: { fr: '{n} articles numérotés', en: '{n} numbered items', es: '{n} artículos numerados', it: '{n} articoli numerati', de: '{n} nummerierte Artikel' },
    lecture: { fr: 'Je lis tes articles…', en: 'Reading your items…', es: 'Leyendo tus artículos…', it: 'Leggo i tuoi articoli…', de: 'Artikel werden gelesen…' },
    pasSu: { fr: 'Pas su lire tes articles. Réessaie.', en: 'Couldn’t read your items. Try again.', es: 'No se pudieron leer. Reinténtalo.', it: 'Lettura non riuscita. Riprova.', de: 'Nicht gelesen. Erneut versuchen.' },
    reessayer: { fr: 'Réessayer', en: 'Try again', es: 'Reintentar', it: 'Riprova', de: 'Erneut' },
    vide: { fr: 'Prends un article en photo dans VRM : il arrive ici avec son N°.', en: 'Photograph an item in VRM: it arrives here with its No.', es: 'Fotografía un artículo en VRM: llega aquí con su N.º.', it: 'Fotografa un articolo in VRM: arriva qui con il suo N.', de: 'Fotografiere einen Artikel in VRM: er kommt hier mit seiner Nr. an.' },
    pret: { fr: 'Prête', en: 'Ready', es: 'Lista', it: 'Pronta', de: 'Bereit' },
    manque: { fr: 'Il manque : {l}', en: 'Missing: {l}', es: 'Falta: {l}', it: 'Manca: {l}', de: 'Fehlt: {l}' },
    photosVrm: { fr: 'Les photos se prennent dans VRM.', en: 'Photos are taken in VRM.', es: 'Las fotos se hacen en VRM.', it: 'Le foto si scattano in VRM.', de: 'Fotos werden in VRM gemacht.' },
    eBrouillon: { fr: 'En brouillon · relis-le sur Vinted', en: 'Draft · check it on Vinted', es: 'Borrador · revísalo en Vinted', it: 'Bozza · ricontrollala su Vinted', de: 'Entwurf · auf Vinted prüfen' },
    relire: { fr: 'Relire sur Vinted', en: 'Check on Vinted', es: 'Revisar en Vinted', it: 'Rivedi su Vinted', de: 'Auf Vinted prüfen' },
    enLigne: { fr: 'Mettre en ligne', en: 'Put online', es: 'Poner en línea', it: 'Metti online', de: 'Online stellen' },
    enLigneOk: { fr: 'En ligne, vu sur Vinted.', en: 'Online, seen on Vinted.', es: 'En línea, visto en Vinted.', it: 'Online, visto su Vinted.', de: 'Online, auf Vinted gesehen.' },
    enLigneKo: { fr: 'Pas mis en ligne : {r}', en: 'Not put online: {r}', es: 'No puesto en línea: {r}', it: 'Non messo online: {r}', de: 'Nicht online gestellt: {r}' },
    eRobot: { fr: 'Prêt · le robot demandera', en: 'Ready · the robot will ask', es: 'Listo · el robot preguntará', it: 'Pronto · il robot chiederà', de: 'Bereit · der Roboter fragt' },
    eAccord: { fr: 'Accord donné · part à son tour', en: 'OK given · goes out in turn', es: 'Visto bueno · sale por turno', it: 'Ok dato · parte a turno', de: 'OK gegeben · geht der Reihe nach raus' },
    eFile: { fr: 'En file · part dès que l’onglet est ouvert', en: 'Queued · goes out once the tab is open', es: 'En cola · sale con la pestaña abierta', it: 'In coda · parte con la scheda aperta', de: 'In der Warteschlange · geht raus, sobald der Tab offen ist' },
    eCours: { fr: 'Publication en cours…', en: 'Publishing…', es: 'Publicando…', it: 'Pubblicazione…', de: 'Wird veröffentlicht…' },
    eChoisir: { fr: 'Un champ à choisir', en: 'A field to choose', es: 'Un campo por elegir', it: 'Un campo da scegliere', de: 'Ein Feld zu wählen' },
    eArret: { fr: 'Pas publié · à revoir', en: 'Not published · to check', es: 'No publicado · por revisar', it: 'Non pubblicato · da rivedere', de: 'Nicht veröffentlicht · prüfen' },
    retour: { fr: 'Retour', en: 'Back', es: 'Volver', it: 'Indietro', de: 'Zurück' },
    tailleSans: { fr: 'Pas de taille pour cette catégorie', en: 'No size for this category', es: 'Sin talla para esta categoría', it: 'Nessuna taglia per questa categoria', de: 'Keine Größe für diese Kategorie' },
    tailleCat: { fr: 'Choisis d’abord la catégorie', en: 'Choose the category first', es: 'Elige primero la categoría', it: 'Scegli prima la categoria', de: 'Wähle zuerst die Kategorie' },
    taillePasLue: { fr: 'Tailles de Vinted pas encore lues', en: 'Vinted sizes not read yet', es: 'Tallas de Vinted aún sin leer', it: 'Taglie di Vinted non ancora lette', de: 'Vinted-Größen noch nicht gelesen' },
    tailleLire: { fr: 'Lire les tailles', en: 'Read the sizes', es: 'Leer las tallas', it: 'Leggi le taglie', de: 'Größen lesen' },
    tailleLireKo: { fr: 'Tailles pas lues : réessaie.', en: 'Sizes not read: try again.', es: 'Tallas sin leer: reinténtalo.', it: 'Taglie non lette: riprova.', de: 'Größen nicht gelesen: erneut versuchen.' },
    c_titre: { fr: 'Titre', en: 'Title', es: 'Título', it: 'Titolo', de: 'Titel' },
    c_categorie: { fr: 'Catégorie', en: 'Category', es: 'Categoría', it: 'Categoria', de: 'Kategorie' },
    c_prix: { fr: 'Prix', en: 'Price', es: 'Precio', it: 'Prezzo', de: 'Preis' },
    c_min: { fr: 'Prix mini', en: 'Minimum price', es: 'Precio mínimo', it: 'Prezzo minimo', de: 'Mindestpreis' },
    c_marque: { fr: 'Marque', en: 'Brand', es: 'Marca', it: 'Marca', de: 'Marke' },
    c_taille: { fr: 'Taille', en: 'Size', es: 'Talla', it: 'Taglia', de: 'Größe' },
    c_etat: { fr: 'État', en: 'Condition', es: 'Estado', it: 'Condizioni', de: 'Zustand' },
    c_couleur: { fr: 'Couleur', en: 'Colour', es: 'Color', it: 'Colore', de: 'Farbe' },
    c_couleur2: { fr: '2ᵉ couleur', en: '2nd colour', es: '2.º color', it: '2º colore', de: '2. Farbe' },
    c_matiere: { fr: 'Matière', en: 'Material', es: 'Material', it: 'Materiale', de: 'Material' },
    c_colis: { fr: 'Colis', en: 'Parcel', es: 'Paquete', it: 'Pacco', de: 'Paket' },
    c_description: { fr: 'Description', en: 'Description', es: 'Descripción', it: 'Descrizione', de: 'Beschreibung' },
    m_photos: { fr: 'les photos', en: 'photos', es: 'las fotos', it: 'le foto', de: 'Fotos' }, m_titre: { fr: 'le titre', en: 'title', es: 'el título', it: 'il titolo', de: 'Titel' },
    m_description: { fr: 'la description', en: 'description', es: 'la descripción', it: 'la descrizione', de: 'Beschreibung' }, m_categorie: { fr: 'la catégorie', en: 'category', es: 'la categoría', it: 'la categoria', de: 'Kategorie' },
    m_marque: { fr: 'la marque', en: 'brand', es: 'la marca', it: 'la marca', de: 'Marke' }, m_taille: { fr: 'la taille', en: 'size', es: 'la talla', it: 'la taglia', de: 'Größe' },
    m_etat: { fr: 'l’état', en: 'condition', es: 'el estado', it: 'le condizioni', de: 'Zustand' }, m_couleurs: { fr: 'la couleur', en: 'colour', es: 'el color', it: 'il colore', de: 'Farbe' },
    m_colis: { fr: 'le colis', en: 'parcel', es: 'el paquete', it: 'il pacco', de: 'Paket' }, m_prix: { fr: 'le prix', en: 'price', es: 'el precio', it: 'il prezzo', de: 'Preis' },
    qTitre: { fr: 'À choisir pour {site}', en: 'To choose for {site}', es: 'Por elegir para {site}', it: 'Da scegliere per {site}', de: 'Für {site} zu wählen' },
    qChoisir: { fr: 'Choisis…', en: 'Choose…', es: 'Elige…', it: 'Scegli…', de: 'Wählen…' },
    qManque: { fr: 'Choisis d’abord ce que {site} demande.', en: 'First choose what {site} asks for.', es: 'Elige primero lo que pide {site}.', it: 'Scegli prima ciò che chiede {site}.', de: 'Wähle zuerst, was {site} verlangt.' },
    choisir: { fr: 'Choisir', en: 'Choose', es: 'Elegir', it: 'Scegli', de: 'Wählen' },
    chercher: { fr: 'Chercher une catégorie', en: 'Search a category', es: 'Buscar una categoría', it: 'Cerca una categoria', de: 'Kategorie suchen' },
    tout: { fr: 'Toutes', en: 'All', es: 'Todas', it: 'Tutte', de: 'Alle' },
    catPasLu: { fr: 'L’arbre de Vinted n’est pas encore lu : ouvre une page « Vendre » sur Vinted.', en: 'Vinted’s tree isn’t read yet: open a “Sell” page on Vinted.', es: 'El árbol de Vinted aún no se ha leído: abre «Vender» en Vinted.', it: 'L’albero di Vinted non è ancora letto: apri «Vendi» su Vinted.', de: 'Der Vinted-Baum ist noch nicht gelesen: öffne „Verkaufen“ auf Vinted.' },
    catRien: { fr: 'Aucune catégorie trouvée.', en: 'No category found.', es: 'Ninguna categoría.', it: 'Nessuna categoria.', de: 'Keine Kategorie gefunden.' },
    enregistre: { fr: 'Enregistré dans VRM', en: 'Saved in VRM', es: 'Guardado en VRM', it: 'Salvato in VRM', de: 'In VRM gespeichert' },
    enregistrement: { fr: 'J’enregistre…', en: 'Saving…', es: 'Guardando…', it: 'Salvo…', de: 'Speichere…' },
    pasEnregistre: { fr: 'Pas enregistré. Réessaie.', en: 'Not saved. Try again.', es: 'No guardado. Reinténtalo.', it: 'Non salvato. Riprova.', de: 'Nicht gespeichert. Erneut versuchen.' },
    champRefuse: { fr: 'Valeur refusée : {c}', en: 'Value refused: {c}', es: 'Valor rechazado: {c}', it: 'Valore rifiutato: {c}', de: 'Wert abgelehnt: {c}' },
    publier: { fr: 'Publier maintenant', en: 'Publish now', es: 'Publicar ahora', it: 'Pubblica ora', de: 'Jetzt veröffentlichen' },
    plusTard: { fr: 'Plus tard', en: 'Later', es: 'Más tarde', it: 'Più tardi', de: 'Später' },
    pourquoi: { fr: 'Pourquoi ?', en: 'Why?', es: '¿Por qué?', it: 'Perché?', de: 'Warum?' },
    pourquoiTxt: { fr: '« Publier maintenant » part dans cet onglet, au nom de ce compte, dans tes plafonds. « Plus tard » garde l’article prêt : le robot te demandera à la prochaine ouverture. Rien ne part sans toi.', en: '“Publish now” goes out in this tab, for this account, within your limits. “Later” keeps it ready: the robot will ask you next time. Nothing goes out without you.', es: '«Publicar ahora» sale en esta pestaña, con esta cuenta, dentro de tus límites. «Más tarde» lo deja listo: el robot te preguntará la próxima vez. Nada sale sin ti.', it: '«Pubblica ora» parte in questa scheda, con questo account, nei tuoi limiti. «Più tardi» lo tiene pronto: il robot te lo chiederà la prossima volta. Nulla parte senza di te.', de: '„Jetzt veröffentlichen“ geht in diesem Tab für dieses Konto raus, in deinen Grenzen. „Später“ hält ihn bereit: Der Roboter fragt dich beim nächsten Mal. Nichts geht ohne dich raus.' },
    manqueAvant: { fr: 'Complète d’abord : {l}', en: 'First complete: {l}', es: 'Completa primero: {l}', it: 'Completa prima: {l}', de: 'Zuerst ergänzen: {l}' },
    parti: { fr: 'C’est parti : suis-le dans cet onglet.', en: 'On its way: follow it in this tab.', es: 'En marcha: síguelo en esta pestaña.', it: 'Partito: seguilo in questa scheda.', de: 'Unterwegs: verfolge es in diesem Tab.' },
    garde: { fr: 'Prêt. Le robot te demandera à l’ouverture.', en: 'Ready. The robot will ask you when you open it.', es: 'Listo. El robot te preguntará al abrir.', it: 'Pronto. Il robot te lo chiederà all’apertura.', de: 'Bereit. Der Roboter fragt dich beim Öffnen.' },
    deja: { fr: 'Déjà en route sur ce site.', en: 'Already on its way on this site.', es: 'Ya en camino en este sitio.', it: 'Già in corso su questo sito.', de: 'Auf dieser Seite schon unterwegs.' },
    compte: { fr: 'Le compte de cet onglet n’est pas lu : recharge la page.', en: 'This tab’s account isn’t read: reload the page.', es: 'La cuenta de esta pestaña no se ha leído: recarga.', it: 'L’account di questa scheda non è letto: ricarica.', de: 'Das Konto dieses Tabs ist nicht gelesen: Seite neu laden.' },
    ko: { fr: 'Pas parti : VRM n’a pas répondu. Réessaie.', en: 'Not sent: VRM didn’t answer. Try again.', es: 'No enviado: VRM no respondió.', it: 'Non partito: VRM non ha risposto.', de: 'Nicht gesendet: VRM hat nicht geantwortet.' },
    photo1: { fr: '1 photo', en: '1 photo', es: '1 foto', it: '1 foto', de: '1 Foto' }, photoN: { fr: '{n} photos', en: '{n} photos', es: '{n} fotos', it: '{n} foto', de: '{n} Fotos' },
    colis_petit: { fr: 'Petit', en: 'Small', es: 'Pequeño', it: 'Piccolo', de: 'Klein' }, colis_moyen: { fr: 'Moyen', en: 'Medium', es: 'Mediano', it: 'Medio', de: 'Mittel' }, colis_grand: { fr: 'Grand', en: 'Large', es: 'Grande', it: 'Grande', de: 'Groß' },
    // 5.750 (`publierfrise`) : ce que VRM a rempli, marqué ; la frise d'une publication en cours (les preuves du fond).
    m_vrm: { fr: 'Rempli par VRM', en: 'Filled by VRM', es: 'Rellenado por VRM', it: 'Compilato da VRM', de: 'Von VRM ausgefüllt' },
    m_verifier: { fr: 'À vérifier', en: 'To check', es: 'Por revisar', it: 'Da verificare', de: 'Zu prüfen' },
    bilan: { fr: '{n} champs remplis par VRM · {v} à vérifier', en: '{n} fields filled by VRM · {v} to check', es: '{n} campos rellenados por VRM · {v} por revisar', it: '{n} campi compilati da VRM · {v} da verificare', de: '{n} Felder von VRM ausgefüllt · {v} zu prüfen' },
    p_envoi: { fr: 'Envoi', en: 'Sending', es: 'Envío', it: 'Invio', de: 'Senden' },
    p_photos: { fr: 'Photos', en: 'Photos', es: 'Fotos', it: 'Foto', de: 'Fotos' },
    p_brouillon: { fr: 'Brouillon', en: 'Draft', es: 'Borrador', it: 'Bozza', de: 'Entwurf' },
    p_enligne: { fr: 'En ligne', en: 'Live', es: 'En línea', it: 'Online', de: 'Online' },
    p_titre: { fr: 'Avancement', en: 'Progress', es: 'Progreso', it: 'Avanzamento', de: 'Fortschritt' },
    // 5.801 (`redigeria`, 24 déc.) : « Rédiger avec l'IA » — l'IA de Chrome écrit le titre et la description VIDES ; la place est
    //   prise au serveur (le même compteur que l'app : 10 annonces par mois à 9,99 €, sans compteur dès 19,99 €).
    ia_btn: { fr: 'Rédiger avec l’IA', en: 'Write with AI', es: 'Redactar con IA', it: 'Scrivi con l’IA', de: 'Mit KI schreiben' },
    ia_cours: { fr: 'L’IA écrit…', en: 'AI is writing…', es: 'La IA escribe…', it: 'L’IA scrive…', de: 'Die KI schreibt…' },
    ia_ok: { fr: 'Écrit par l’IA · relis-le', en: 'Written by AI · check it', es: 'Escrito por la IA · revísalo', it: 'Scritto dall’IA · ricontrollalo', de: 'Von der KI geschrieben · prüfe es' },
    ia_okCompte: { fr: 'Écrit par l’IA · {u}/{t} ce mois', en: 'Written by AI · {u}/{t} this month', es: 'Escrito por la IA · {u}/{t} este mes', it: 'Scritto dall’IA · {u}/{t} questo mese', de: 'Von der KI geschrieben · {u}/{t} diesen Monat' },
    ia_chrome: { fr: 'L’IA de Chrome n’est pas prête ici.', en: 'Chrome’s AI isn’t ready here.', es: 'La IA de Chrome no está lista aquí.', it: 'L’IA di Chrome non è pronta qui.', de: 'Chromes KI ist hier nicht bereit.' },
    ia_chromeDl: { fr: 'Télécharge l’IA dans VRM, Automatismes.', en: 'Download the AI in VRM, Automations.', es: 'Descarga la IA en VRM, Automatismos.', it: 'Scarica l’IA in VRM, Automatismi.', de: 'Lade die KI in VRM herunter, Automatiken.' },
    ia_plus: { fr: 'Passer à l’offre au-dessus', en: 'Move up a plan', es: 'Pasar a la oferta superior', it: 'Passa all’offerta superiore', de: 'Zum höheren Tarif wechseln' },
    ia_epuise: { fr: 'Tes annonces IA du mois sont faites.', en: 'This month’s AI listings are used.', es: 'Tus anuncios IA del mes están usados.', it: 'I tuoi annunci IA del mese sono finiti.', de: 'Deine KI-Anzeigen des Monats sind verbraucht.' },   // l'offre au-dessus dépend de la sienne : le bouton l'ouvre
    ia_horsOffre: { fr: 'L’IA n’est pas dans ton offre.', en: 'AI isn’t in your plan.', es: 'La IA no está en tu plan.', it: 'L’IA non è nel tuo piano.', de: 'KI ist nicht in deinem Abo.' },
    ia_pasSu: { fr: 'Pas su vérifier ton offre. Réessaie.', en: 'Couldn’t check your plan. Try again.', es: 'No se pudo comprobar tu plan.', it: 'Piano non verificato. Riprova.', de: 'Abo nicht geprüft. Erneut versuchen.' },
    ia_vite: { fr: 'Trop vite. Réessaie dans une minute.', en: 'Too fast. Try again in a minute.', es: 'Demasiado rápido. Espera un minuto.', it: 'Troppo veloce. Riprova tra un minuto.', de: 'Zu schnell. In einer Minute erneut.' },
    ia_refusee: { fr: 'L’IA n’a rien écrit de sûr. Réessaie.', en: 'The AI wrote nothing safe. Try again.', es: 'La IA no escribió nada seguro.', it: 'L’IA non ha scritto nulla di sicuro.', de: 'Die KI schrieb nichts Sicheres.' },
    ia_faits: { fr: 'Choisis d’abord la marque ou la catégorie.', en: 'First choose the brand or category.', es: 'Elige primero la marca o la categoría.', it: 'Scegli prima la marca o la categoria.', de: 'Wähle zuerst Marke oder Kategorie.' },
    ia_deja: { fr: 'Titre et description déjà écrits.', en: 'Title and description already written.', es: 'Título y descripción ya escritos.', it: 'Titolo e descrizione già scritti.', de: 'Titel und Beschreibung schon geschrieben.' },
    ouvrir: { fr: 'Préparer N° {n}', en: 'Prepare No. {n}', es: 'Preparar N.º {n}', it: 'Prepara N. {n}', de: 'Nr. {n} vorbereiten' },
  };
  // Les valeurs que le dépôt de Vinted reconnaît au libellé exact (src/depot/regles.js : ETATS_DEPOT, COLIS_DEPOT).
  const ETATS = ['Neuf avec étiquette', 'Neuf sans étiquette', 'Très bon état', 'Bon état', 'Satisfaisant'];
  // Les couleurs de la fiche de VRM (src/atelier/Atelier.jsx, COULEURS) : la même liste, rangée par le dépôt.
  const COULEURS = ['Blanc', 'Noir', 'Gris', 'Beige', 'Bleu', 'Rouge', 'Vert', 'Rose', 'Marron', 'Multicolore'];
  const COLIS = ['petit', 'moyen', 'grand'];
  const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective' };
  const T = (cle, vars) => { const m = MOTS[cle]; const s = m ? (m[LANGUE] || m.fr) : String(cle); return vars ? String(s).replace(/\{(\w+)\}/g, (x, k) => (k in vars ? String(vars[k]) : x)) : s; };
  const euros = (n) => { const x = Number(n); if (!(x > 0)) return ''; const c = Math.round(x * 100); return (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100)) + ' €'; };
  const etiquette = (n) => (UI && UI.etiquette ? UI.etiquette(n) : `<span class="vu-n"><small>N°</small>${esc(n)}</span>`);
  const CSS = `
  .pb { margin: 0 0 12px; padding: 4px 0; }
  .pb-tete { display: flex; align-items: center; gap: 10px; min-height: 52px; padding: 4px 14px; width: 100%; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  .pb-tete b { font-weight: 650; }
  .pb-tete .pb-sous { flex: 1; min-width: 0; color: var(--vu-muet); font-size: 13px; text-align: right; }
  .pb-liste { list-style: none; margin: 0; padding: 0; }
  .pb-r { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 64px; padding: 8px 14px; border: 0; border-top: .5px solid var(--vu-filet); background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  .pb-r:active { background: var(--vu-teinte); }
  .pb-ph { width: 44px; height: 44px; border-radius: 10px; object-fit: cover; background: var(--vu-plaque-2); flex: none; display: block; }
  .pb-txt { flex: 1; min-width: 0; display: grid; gap: 2px; }
  .pb-txt b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pb-txt small { color: var(--vu-muet); font-size: 13px; }
  .pb-txt small[data-fort] { color: var(--vu-encre); font-weight: 600; }
  .pb-chev { color: var(--vu-muet); flex: none; }
  .pb-vide, .pb-err { margin: 0; padding: 10px 14px 14px; color: var(--vu-muet); font-size: 13px; line-height: 1.45; }
  .pb-fiche { display: grid; gap: 0; }
  .pb-haut { display: flex; align-items: center; gap: 10px; padding: 6px 10px 10px; }
  .pb-haut .pb-ph { width: 56px; height: 56px; border-radius: 12px; }
  i.pb-ph { background: var(--vu-plaque-2) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 16c2-.3 4-1.6 5.3-3.6.6-1 1.9-1.3 2.9-.7l1.5 1c1.3.8 3 1.3 5 1.3 1 0 1.8.7 1.8 1.6V17H3z'/%3E%3Cpath d='M3 17v1.5h18V17'/%3E%3C/svg%3E") center / 55% no-repeat; }
  .pb .vu-btn, .pb-fiche .vu-btn, .carte[data-grand].carte .tete6 .pb-fiche .vu-btn:not(.vu-plein), .carte[data-grand].carte .ext6 .pb-fiche .vu-btn:not(.vu-plein), .carte[data-grand].carte .tete6 .pb .vu-btn:not(.vu-plein), .carte[data-grand].carte .ext6 .pb .vu-btn:not(.vu-plein) { border-radius: 12px !important; }   /* 5.750 : aucune pilule dans le panneau « À publier » */
  .pb-retour { min-width: 44px; min-height: 44px; border: 0; border-radius: 12px; background: var(--vu-teinte); color: var(--vu-encre); font: inherit; font-weight: 600; padding: 0 14px; cursor: pointer; }
  .pb-champ { display: grid; grid-template-columns: 104px 1fr; align-items: center; gap: 10px; min-height: 52px; padding: 6px 14px; border-top: .5px solid var(--vu-filet); }
  .pb-champ > span { color: var(--vu-muet); font-size: 13px; }
  .pb-champ[data-manque] > span { color: var(--vu-encre); font-weight: 650; }
  .pb-champ input, .pb-champ select, .pb-champ textarea { width: 100%; min-width: 0; min-height: 40px; box-sizing: border-box; border: 0; border-radius: 10px; background: var(--vu-teinte); color: var(--vu-encre); font: inherit; font-size: 14px; padding: 8px 10px; }
  .pb-champ textarea { min-height: 96px; resize: vertical; line-height: 1.4; }
  .pb-champ input:focus-visible, .pb-champ select:focus-visible, .pb-champ textarea:focus-visible { outline: none; box-shadow: var(--vu-anneau); }
  .pb-cat { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .pb-cat output { flex: 1; min-width: 0; font-size: 13px; line-height: 1.35; overflow-wrap: anywhere; }
  .pb-seg { display: flex; gap: 6px; flex-wrap: wrap; }
  .pb-seg button { min-height: 44px; padding: 0 14px; border: 0; border-radius: 10px; background: var(--vu-teinte); color: var(--vu-encre); font: inherit; font-size: 14px; cursor: pointer; }
  .pb-seg button[aria-pressed="true"] { background: var(--vu-teinte); box-shadow: inset 0 0 0 1.5px var(--vu-encre); color: var(--vu-encre); font-weight: 650; }
  .pb-seg button:focus-visible, .pb-retour:focus-visible { outline: none; box-shadow: var(--vu-anneau); }
  .pb-arbre { padding: 6px 14px 10px; border-top: .5px solid var(--vu-filet); display: grid; gap: 8px; }
  .pb-arbre input[type=search] { width: 100%; min-height: 44px; box-sizing: border-box; border: 0; border-radius: 10px; background: var(--vu-teinte); color: var(--vu-encre); font: inherit; font-size: 14px; padding: 8px 10px; }
  .pb-arbre input[type=search]:focus-visible { outline: none; box-shadow: var(--vu-anneau); }
  .pb-fil { display: flex; flex-wrap: wrap; gap: 4px; font-size: 13px; }
  .pb-fil button { min-height: 32px; border: 0; background: transparent; color: var(--vu-lien); font: inherit; text-decoration: underline; cursor: pointer; padding: 0 4px; }
  .pb-noeuds { list-style: none; margin: 0; padding: 0; max-height: 280px; overflow: auto; border-radius: 12px; background: var(--vu-plaque-2); }
  .pb-noeuds button { display: flex; justify-content: space-between; align-items: center; gap: 8px; width: 100%; min-height: 44px; padding: 6px 12px; border: 0; border-bottom: .5px solid var(--vu-filet); background: transparent; color: var(--vu-encre); font: inherit; font-size: 14px; text-align: left; cursor: pointer; }
  .pb-noeuds li:last-child button { border-bottom: 0; }
  .pb-noeuds small { color: var(--vu-muet); font-size: 12px; }
  .pb-q { border-top: .5px solid var(--vu-filet); }
  .pb-q-t { margin: 0; padding: 10px 14px 2px; font-size: 13px; font-weight: 650; }
  .pb-pied { display: grid; gap: 8px; padding: 12px 14px 6px; border-top: .5px solid var(--vu-filet); }
  .pb-pied .pb-btns { display: flex; gap: 8px; flex-wrap: wrap; }
  .pb-pied .pb-btns .vu-btn { flex: 1 1 140px; min-height: 44px; }
  .pb-note { color: var(--vu-muet); font-size: 13px; }
  .pb-etat { margin: 0; font-size: 13px; color: var(--vu-muet); min-height: 18px; }
  .pb-etat[data-ton="fort"] { color: var(--vu-encre); font-weight: 600; }
  .pb-pq summary { min-height: 32px; display: inline-flex; align-items: center; color: var(--vu-muet); font-size: 13px; cursor: pointer; }
  .pb-pq p { margin: 4px 0 0; color: var(--vu-muet); font-size: 13px; line-height: 1.45; }
  /* 5.750 (publierfrise) : les marques (« Rempli par VRM », « À vérifier » : une barre à gauche, jamais une pilule) et la frise. */
  .pb-champ { position: relative; }
  .pb-champ[data-pret-marque="verifier"]::before { content: ''; position: absolute; left: 0; top: 8px; bottom: 8px; width: 3px; border-radius: 0 2px 2px 0; background: var(--vu-encre); }
  .pb-champ > span:first-child { display: grid; gap: 3px; }
  .pb-marque { display: block; font-size: 11px; font-weight: 600; color: var(--vu-muet); }
  .pb-champ[data-pret-marque="verifier"] .pb-marque { color: var(--vu-encre); }
  .pb-bilan { margin: 0; padding: 0 14px 10px; font-size: 13px; color: var(--vu-encre); font-weight: 600; font-variant-numeric: tabular-nums; animation: pb-entre 220ms cubic-bezier(.23, 1, .32, 1) both; }
  .pb-frise { list-style: none; margin: 0; padding: 4px 14px 12px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
  .pb-frise li { display: grid; gap: 5px; font-size: 12px; color: var(--vu-muet); min-width: 0; }
  .pb-frise li i { height: 4px; border-radius: 2px; background: var(--vu-filet); display: block; }
  .pb-frise li[data-pas-etat="fait"] { color: var(--vu-encre); }
  .pb-frise li[data-pas-etat="fait"] i { background: var(--vu-encre); }
  .pb-frise li[data-pas-etat="cours"] { color: var(--vu-encre); font-weight: 600; }
  .pb-frise li[data-pas-etat="cours"] i { background: linear-gradient(90deg, var(--vu-encre) 0 40%, var(--vu-filet) 40% 100%); background-size: 250% 100%; animation: pb-avance 1400ms cubic-bezier(.65, 0, .35, 1) infinite alternate; }
  .pb-frise li[data-pas-etat="erreur"] { color: var(--vu-encre); font-weight: 650; }
  .pb-frise li[data-pas-etat="erreur"] i { background: repeating-linear-gradient(90deg, var(--vu-encre) 0 4px, transparent 4px 7px); }
  @keyframes pb-entre { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
  @keyframes pb-avance { from { background-position: 100% 0; } to { background-position: 0 0; } }
  .pb-qph { margin: 0 14px 10px; padding: 8px 12px; border-radius: 12px; background: var(--vu-carte-2, rgba(127,127,127,.08)); display: grid; gap: 4px; }
  .pb-qph b { font-size: 14px; font-weight: 600; color: var(--vu-encre); }
  .pb-qph small { font-size: 13px; color: var(--vu-encre-2, var(--vu-encre)); }
  .pb-qph li { list-style: none; font-size: 13px; color: var(--vu-encre); font-weight: 600; min-height: 22px; }
  .pb-qph ul { margin: 0; padding: 0; }
  @media (prefers-reduced-motion: reduce) { .pb-bilan, .pb-frise li i { animation: none !important; } }`;

  function creer({ demander, rendre }) {
    let reps = {};
    const qualPhotos = {};   // 5.782 : N° ⇒ undefined (pas demandé) · 'vol' · null (pas su) · { aRevoir, mesurees, n }
    let articles, site = '', compte = '', erreur = false, ouvert = false, choisi = '', enVol = false, statut = null, arbre = null, envoi = false, focusChamp = '';
    const art = () => (Array.isArray(articles) ? articles.find((a) => a.id === choisi) : null) || null;
    function charger(force) {
      if (enVol || (!force && articles !== undefined)) return;
      enVol = true;
      demander({ from: 'vrm-badge', action: 'pretListe' }, (r) => {
        enVol = false;
        if (r && r.ok) { articles = r.articles || []; site = r.site || ''; compte = r.compte || ''; erreur = false; }
        else { if (articles === undefined) articles = null; erreur = true; }
        rendre();
      });
    }
    function ouvrir(id, champ) { ouvert = true; if (id && /^[\w-]{1,40}$/.test(String(id))) choisi = String(id); if (champ && /^[a-z]{2,20}$/.test(String(champ))) focusChamp = String(champ); charger(true); }
    function etatLigne(a) {
      const t = (a.taches && (a.taches[site] || a.taches.vinted || Object.values(a.taches)[0])) || null;
      // « Fiche prête à 100 % » (src/publier/pretRobot.js `prEtat`, la même règle que VRM) : le PREMIER champ qui manque, nommé.
      const e = a.etat || { prete: !a.manque.length, premier: a.manque[0] || '' };
      const manque = () => ({ t: T('manque', { l: T('m_' + e.premier) }), fort: true, champ: e.premier });
      if (t && t.etat === 'en-cours') return { t: T('eCours'), fort: false };
      // Gardée pour le robot mais pas prête : le robot ne la proposera pas — on dit ce qui manque, pas « le robot demandera ».
      if (t && t.etat === 'attente' && t.attendre && !t.confirme && !e.prete) return manque();
      if (t && t.etat === 'attente') return { t: t.attendre && !t.confirme ? T('eRobot') : t.attendre ? T('eAccord') : T('eFile'), fort: false };
      if (t && t.etat === 'a-choisir') return { t: T('eChoisir'), fort: true };
      if (t && t.etat === 'brouillon') return { t: T('eBrouillon'), fort: true };
      if (t && (t.etat === 'arrete' || t.etat === 'pas-su')) return { t: T('eArret'), fort: true };
      return e.prete ? { t: T('pret'), fort: false } : manque();
    }
    function ligne(a) {
      const e = etatLigne(a);
      return `<li><button type="button" class="pb-r" data-pret-ouvrir="${esc(a.id)}"${e.champ ? ` data-pret-focus="${esc(e.champ)}"` : ''} data-pret-pret="${e.champ ? '0' : '1'}" aria-label="${esc(T('ouvrir', { n: a.numero }))}">`
        + (a.photo ? `<img class="pb-ph" src="${esc(a.photo)}" alt="" loading="lazy">` : '<i class="pb-ph" aria-hidden="true"></i>')
        + etiquette(a.numero)
        + `<span class="pb-txt"><b>${esc(a.champs.titre || '—')}</b><small>${esc([T(a.nPhotos === 1 ? 'photo1' : 'photoN', { n: a.nPhotos }), euros(a.champs.prix)].filter(Boolean).join(' · '))}</small><small${e.fort ? ' data-fort' : ''} data-pret-etat>${esc(e.t)}</small></span>`
        + '<span class="pb-chev" aria-hidden="true">›</span></button></li>';
    }
    const champTexte = (k, v, attrs = '') => `<input type="text" data-pret-champ="${k}" value="${esc(v)}" aria-label="${esc(T('c_' + k))}"${attrs}>`;
    // La frise d'une publication (la même règle que l'app, src/atelier/publier.js `friseSite`) : « En ligne » n'est JAMAIS
    //   posé ici — seulement « publiée » ⇒ en cours ; la page relit le dressing (la tâche disparaît de cette liste une fois faite).
    function friseHtml(t) {
      if (!t || !['attente', 'en-cours', 'brouillon', 'arrete', 'pas-su', 'a-choisir'].includes(t.etat)) return '';
      const et = t.etapes || {};
      const o = { envoi: 'attente', photos: 'attente', brouillon: 'attente', enligne: 'attente' };
      const P = ['envoi', 'photos', 'brouillon', 'enligne'];
      const jusqua = (k, v) => { for (const p of P) { if (p === k) { o[p] = v; break; } o[p] = 'fait'; } };
      if (t.etat === 'attente') o.envoi = 'cours';
      else if (t.etat === 'en-cours') jusqua(et.brouillon ? 'enligne' : et.photos ? 'brouillon' : 'photos', 'cours');
      else if (t.etat === 'brouillon') jusqua('enligne', 'attente');
      else if (t.etat === 'a-choisir') jusqua('envoi', 'erreur');
      else jusqua(et.brouillon ? 'enligne' : et.photos ? 'brouillon' : 'photos', 'erreur');
      return `<ol class="pb-frise" aria-label="${esc(T('p_titre'))}" data-pret-frise="${P.map((p) => o[p]).join(',')}">${P.map((p) => `<li data-pas="${p}" data-pas-etat="${o[p]}"><i aria-hidden="true"></i><span>${esc(T('p_' + p))}</span></li>`).join('')}</ol>`;
    }
    // 5.782 (`photosavant`) : « Tes photos » — le fond mesure les photos du dossier studio du N° (la règle de l'app, GARDES_APP :
    //   sombre, floue, petite) ; un conseil NOMMÉ par photo, jamais bloquant (aucun bouton éteint). Pas su ⇒ rien n'est dit.
    function qualPhotosHtml(a) {
      const k = String(a.numero || ''); if (!k) return '';
      const q = qualPhotos[k];
      if (q === undefined) { qualPhotos[k] = 'vol'; demander({ from: 'vrm-badge', action: 'pretQualitePhotos', numero: k }, (r) => { qualPhotos[k] = r && r.ok ? r : null; rendre(); }); }
      if (q === undefined || q === 'vol') return `<div class="pb-qph" data-pret-photos="calcul" role="status"><b>${esc(T('ph_titre'))}</b><small>${esc(T('ph_calcul'))}</small></div>`;
      if (!q || !(q.mesurees > 0)) return '';
      const n = q.aRevoir.length;
      const mot = (m, p) => (m === 'petite' && p.w && p.h ? T('ph_petite', { w: p.w, h: p.h }) : T('ph_' + m));
      return `<div class="pb-qph" data-pret-photos="${n ? 'revoir' : 'ok'}" data-pret-photos-n="${n}" role="status"><b>${esc(T('ph_titre'))}</b><small>${esc(n ? T(n === 1 ? 'ph_revoir1' : 'ph_revoirN', { n }) : T('ph_ok'))}</small>`
        + (n ? `<ul>${q.aRevoir.map((p) => `<li data-pret-photo="${p.i + 1}" data-pret-photo-mots="${esc(p.mots.join(' '))}">${esc(T('ph_photo', { n: p.i + 1 }))} · ${esc(p.mots.map((m) => mot(m, p)).join(' · '))}</li>`).join('')}</ul>` : '') + '</div>';
    }
    // 5.801 (`redigeria`) : le bouton n'existe que s'il a quelque chose à écrire (titre ou description VIDE) ; SA saisie n'est
    //   jamais réécrite. Tout le reste (offre, compteur, Chrome prêt) est jugé par le fond, qui dit la raison.
    let iaEnVol = false, moteurs18, moteurs18At = 0; const IC = UI && UI.iaClair;
    function bandeIa18() {   // 5.818 (`iaclair`) : ce que l'IA va faire, avec les mots partagés
      if (!IC) return ''; if (Date.now() - moteurs18At > 60000) { moteurs18At = Date.now(); demander({ from: 'vrm-badge', action: 'iaVue' }, (r) => { moteurs18 = r && r.ok ? r : moteurs18 || null; rendre(); }); }
      const v = moteurs18; const hors = !!v && v.porte === 'non' && !(v.etat && v.etat.offertes);   // ici, l'IA de Chrome seule écrit (`pretIaRediger`)
      return IC.bande({ lieu: 'texte', mode: 'propose', moteur: !v ? { k: 'passu' } : !hors && v.chrome !== 'disponible' ? { k: 'absente' } : IC.moteur({ lieu: 'texte', chrome: v.chrome, etat: v.etat, hors }) });
    }
    function iaHtml(a, enRoute) {
      const c = a.champs;
      if (enRoute || (String(c.titre || '').trim() && String(c.description || '').trim())) return '';
      return `${bandeIa18()}<div class="pb-btns" data-pret-ia-ligne><button type="button" class="vu-btn vu-sec" data-pret-ia${iaEnVol || envoi ? ' disabled' : ''}>${esc(T(iaEnVol ? 'ia_cours' : 'ia_btn'))}</button></div>`;
    }
    function ficheHtml(a) {
      const c = a.champs, mq = new Set(a.manque);
      const rp = a.remplis && typeof a.remplis === 'object' ? a.remplis : {};
      const cleRp = { couleur: 'couleur', couleur2: 'couleur2', matiere: 'matiere' };
      const marque = (k) => { const v = rp[cleRp[k] || k]; return v === 'sur' ? 'vrm' : v === 'verifier' ? 'verifier' : ''; };
      const marqueHtml = (k) => { const m = marque(k); return m ? `<small class="pb-marque" data-pret-marque-txt="${m}">${esc(T(m === 'vrm' ? 'm_vrm' : 'm_verifier'))}</small>` : ''; };
      const row = (k, lib, inner, manqueK) => `<label class="pb-champ" data-pret-ligne="${k}"${mq.has(manqueK || k) ? ' data-manque' : ''}${marque(k) ? ` data-pret-marque="${marque(k)}"` : ''}><span>${esc(lib)}${marqueHtml(k)}</span>${inner}</label>`;
      const nRp = Object.keys(rp).length, vRp = Object.values(rp).filter((x) => x === 'verifier').length;
      const opt = (l, v, vide) => `${vide ? `<option value="">${esc(T('choisir'))}</option>` : ''}${l.map((x) => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}${v && !l.includes(v) ? `<option selected>${esc(v)}</option>` : ''}`;
      const col = Array.isArray(c.couleurs) ? c.couleurs : [];
      const arbreH = arbre ? arbreHtml() : '';
      const s = statut;
      const pret = !a.manque.length;
      const t = a.taches && a.taches[site];
      const enRoute = t && ['attente', 'en-cours'].includes(t.etat) && !(t.attendre && !t.confirme);
      return `<div class="pb-fiche" data-pret-fiche="${esc(a.id)}" data-pret-manque="${esc(a.manque.join(' '))}">`
        + `<div class="pb-haut"><button type="button" class="pb-retour" data-pret-retour aria-label="${esc(T('retour'))}">‹</button>${a.photo ? `<img class="pb-ph" src="${esc(a.photo)}" alt="">` : '<i class="pb-ph" aria-hidden="true"></i>'}${etiquette(a.numero)}<span class="pb-txt"><b>${esc(c.titre || '—')}</b><small data-pret-etat${etatLigne(a).fort ? ' data-fort' : ''}>${esc(etatLigne(a).t)}</small></span></div>`
        + (nRp ? `<p class="pb-bilan" role="status" data-pret-bilan="${nRp}/${vRp}">${esc(T('bilan', { n: nRp, v: vRp }))}</p>` : '')
        + qualPhotosHtml(a)
        + friseHtml(t)
        + iaHtml(a, enRoute || (t && t.etat === 'brouillon'))
        + row('titre', T('c_titre'), champTexte('titre', c.titre, ' maxlength="200"'))
        + `<div class="pb-champ" data-pret-ligne="categorie"${mq.has('categorie') ? ' data-manque' : ''}${marque('categorie') ? ` data-pret-marque="${marque('categorie')}"` : ''}><span>${esc(T('c_categorie'))}${marqueHtml('categorie')}</span><span class="pb-cat"><output data-pret-cat>${esc(c.categorie || '—')}</output><button type="button" class="vu-btn vu-sec" data-pret-cat-choisir aria-expanded="${arbre ? 'true' : 'false'}">${esc(T('choisir'))}</button></span></div>`
        + arbreH
        + row('prix', T('c_prix'), `<input type="text" inputmode="decimal" data-pret-champ="prix" value="${esc(c.prix != null ? String(c.prix).replace('.', ',') : '')}" placeholder="0,00 €" aria-label="${esc(T('c_prix'))}">`)
        + row('min', T('c_min'), `<input type="text" inputmode="decimal" data-pret-champ="min" value="${esc(c.min ? String(c.min).replace('.', ',') : '')}" placeholder="—" aria-label="${esc(T('c_min'))}">`)
        + row('marque', T('c_marque'), champTexte('marque', c.marque, ' maxlength="60"'))
        + tailleHtml(a, row, opt, { attr: marque('taille') ? ` data-pret-marque="${marque('taille')}"` : '', html: marqueHtml('taille') })
        + row('etat', T('c_etat'), `<select data-pret-champ="etat" aria-label="${esc(T('c_etat'))}">${opt(ETATS, c.etat, true)}</select>`)
        + row('couleur', T('c_couleur'), `<select data-pret-couleur="0" aria-label="${esc(T('c_couleur'))}">${opt(COULEURS, col[0] || '', true)}</select>`, 'couleurs')
        + row('couleur2', T('c_couleur2'), `<select data-pret-couleur="1" aria-label="${esc(T('c_couleur2'))}">${opt(COULEURS, col[1] || '', true)}</select>`, '-')
        + row('matiere', T('c_matiere'), `<input type="text" data-pret-champ="matieres" value="${esc((c.matieres || [])[0] || '')}" maxlength="30" aria-label="${esc(T('c_matiere'))}">`, '-')
        + `<div class="pb-champ" data-pret-ligne="colis"${mq.has('colis') ? ' data-manque' : ''}><span>${esc(T('c_colis'))}</span><span class="pb-seg" role="group" aria-label="${esc(T('c_colis'))}">${COLIS.map((x) => `<button type="button" data-pret-colis="${x}" aria-pressed="${c.colis === x ? 'true' : 'false'}">${esc(T('colis_' + x))}</button>`).join('')}</span></div>`
        + questionsHtml(t)
        + row('description', T('c_description'), `<textarea data-pret-champ="description" maxlength="5000" aria-label="${esc(T('c_description'))}">${esc(c.description)}</textarea>`)
        + `<div class="pb-pied"><p class="pb-etat" role="status" aria-live="polite" data-pret-statut="${esc(s ? s.k : '')}"${s && s.fort ? ' data-ton="fort"' : ''}>${esc(s ? s.t : (pret ? '' : T('manqueAvant', { l: a.manque.map((k) => T('m_' + k)).join(', ') })))}</p>`
        + (s && s.offre ? `<div class="pb-btns"><button type="button" class="vu-btn vu-plein" data-offres-ouvrir="suivante">${esc(T('ia_plus'))}</button></div>` : '')   // 5.806 : la limite atteinte propose l'offre au-dessus (la feuille des offres du panneau)
        + (t && t.etat === 'brouillon' ? `<div class="pb-btns" data-pret-brouillon>${t.lien ? `<a class="vu-btn vu-sec" href="${esc(t.lien)}" target="_blank" rel="noopener" data-pret-relire>${esc(T('relire'))}</a>` : ''}<button type="button" class="vu-btn vu-plein" data-pret-enligne="${esc(t.cle || '')}"${envoi || !compte ? ' disabled' : ''}>${esc(T('enLigne'))}</button></div>` : '')
        + (enRoute || (t && t.etat === 'brouillon') ? '' : `<div class="pb-btns"><button type="button" class="vu-btn vu-plein" data-pret-publier="maintenant"${!pret || envoi || !compte ? ' disabled' : ''}>${esc(T('publier'))}</button><button type="button" class="vu-btn vu-sec" data-pret-publier="robot"${envoi || !compte || (t && t.attendre && !t.confirme) ? ' disabled' : ''}>${esc(T('plusTard'))}</button></div>`)
        + `<details class="pb-pq"><summary>${esc(T('pourquoi'))}</summary><p>${esc(T('pourquoiTxt'))}</p></details></div></div>`;
    }
    // 5.656 (« toutes les catégories, jamais deviné ») : la taille vient de la GRILLE servie par Vinted pour SA catégorie —
    //   lue : un menu de SES tailles ; lue sans taille (un objet) : dit, rien à choisir ; pas encore lue : SON toucher
    //   « Lire les tailles » la fait lire par la page « Vendre » (une lecture) ; pas de catégorie : la choisir d'abord.
    let grilleEnVol = false;
    function tailleHtml(a, row, opt, mk = { attr: '', html: '' }) {
      const g = a.grille || { etat: 'pas-lue', tailles: [] };
      const c = a.champs;
      if (g.etat === 'lue') return row('taille', T('c_taille'), `<select data-pret-champ="taille" data-pret-taille="lue" aria-label="${esc(T('c_taille'))}">${opt(g.tailles || [], c.taille, true)}</select>`);
      if (g.etat === 'sans') return `<div class="pb-champ" data-pret-ligne="taille" data-pret-taille="sans"><span>${esc(T('c_taille'))}</span><span class="pb-note">${esc(T('tailleSans'))}</span></div>`;
      if (g.etat === 'categorie') return `<div class="pb-champ" data-pret-ligne="taille" data-pret-taille="categorie"${a.manque.includes('taille') ? ' data-manque' : ''}${mk.attr}><span>${esc(T('c_taille'))}${mk.html}</span><span class="pb-note">${esc(T('tailleCat'))}</span></div>`;
      return `<div class="pb-champ" data-pret-ligne="taille" data-pret-taille="pas-lue"${a.manque.includes('taille') ? ' data-manque' : ''}${mk.attr}><span>${esc(T('c_taille'))}${mk.html}</span><span class="pb-cat"><output>${esc(c.taille || T('taillePasLue'))}</output><button type="button" class="vu-btn vu-sec" data-pret-grille-lire${grilleEnVol || !compte ? ' disabled' : ''}>${esc(T('tailleLire'))}</button></span></div>`;
    }
    // « Un champ à choisir » : ce que le SITE demande (sa liste, servie par lui) ; la réponse part avec « Publier ».
    function questionsHtml(t) {
      const qs = t && t.etat === 'a-choisir' && Array.isArray(t.questions) ? t.questions : [];
      if (!qs.length) return '';
      return `<div class="pb-q" data-pret-questions="${qs.length}"><p class="pb-q-t">${esc(T('qTitre', { site: NOM_SITE[site] || site }))}</p>`
        + qs.map((q) => `<label class="pb-champ" data-manque data-pret-question="${esc(q.cle)}"><span>${esc(MOTS['c_' + q.champ] ? T('c_' + q.champ) : q.champ)}</span><select data-pret-rep="${esc(q.cle)}" aria-label="${esc(q.champ)}"><option value="">${esc(T('qChoisir'))}</option>${q.choix.map((c) => `<option${reps[q.cle] === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`).join('') + '</div>';
    }
    function arbreHtml() {
      const a = arbre;
      const fil = `<div class="pb-fil"><button type="button" data-pret-fil="-1">${esc(T('tout'))}</button>${(a.chemin || []).map((x, i) => `<span aria-hidden="true">›</span><button type="button" data-pret-fil="${i}">${esc(x)}</button>`).join('')}</div>`;
      const corps = a.etat === 'lecture' ? `<p class="pb-etat">${esc(T('lecture'))}</p>` : a.etat === 'absent' ? `<p class="pb-etat" data-ton="fort" data-pret-cat-absent>${esc(T('catPasLu'))}</p>`
        : a.feuilles ? (a.feuilles.length ? `<ul class="pb-noeuds" data-pret-feuilles="${a.feuilles.length}">${a.feuilles.map((f) => `<li><button type="button" data-pret-feuille="${esc(f.chemin)}"><span>${esc(f.chemin)}</span></button></li>`).join('')}</ul>` : `<p class="pb-etat">${esc(T('catRien'))}</p>`)
          : `<ul class="pb-noeuds" data-pret-noeuds="${(a.noeuds || []).length}">${(a.noeuds || []).map((n) => `<li><button type="button" data-pret-noeud="${esc(n.titre)}" data-feuille="${n.feuille ? '1' : '0'}"><span>${esc(n.titre)}</span><small aria-hidden="true">${n.feuille ? '' : '›'}</small></button></li>`).join('')}</ul>`;
      return `<div class="pb-arbre" data-pret-arbre><input type="search" data-pret-cat-q placeholder="${esc(T('chercher'))}" aria-label="${esc(T('chercher'))}" value="${esc(a.q || '')}">${a.q ? '' : fil}${corps}</div>`;
    }
    function html() {
      const st = `<style data-vrm-publier-css>${CSS}</style>`;
      const n = Array.isArray(articles) ? articles.length : 0;
      const sous = articles === undefined ? T('lecture') : articles === null ? T('pasSu') : n === 0 ? T('sous0') : T(n === 1 ? 'sous1' : 'sousN', { n });
      const tete = `<button type="button" class="pb-tete" data-pret-tete aria-expanded="${ouvert ? 'true' : 'false'}"><b>${esc(T('titre'))}</b><span class="pb-sous">${esc(sous)}</span><span class="pb-chev" aria-hidden="true">${ouvert ? '⌃' : '›'}</span></button>`;
      if (!ouvert) return `${st}<section class="pb vu-plaque" data-pret="ferme" data-pret-n="${n}">${tete}</section>`;
      if (articles === undefined) return `${st}<section class="pb vu-plaque" data-pret="lecture" role="status">${tete}</section>`;
      if (articles === null || erreur && !n) return `${st}<section class="pb vu-plaque" data-pret="pas-su">${tete}<p class="pb-err">${esc(T('pasSu'))} <button type="button" class="vu-btn vu-sec" data-pret-reessayer>${esc(T('reessayer'))}</button></p></section>`;
      const a = art();
      if (a) return `${st}<section class="pb vu-plaque" data-pret="fiche">${ficheHtml(a)}</section>`;
      if (!n) return `${st}<section class="pb vu-plaque" data-pret="vide">${tete}<p class="pb-vide">${esc(T('vide'))}</p></section>`;
      return `${st}<section class="pb vu-plaque" data-pret="liste" data-pret-n="${n}">${tete}<ul class="pb-liste">${articles.map(ligne).join('')}</ul></section>`;
    }
    function poserStatut(k, t, fort) { statut = { k, t, fort: !!fort }; }
    function enregistrer(champs) {
      const a = art(); if (!a) return;
      poserStatut('cours', T('enregistrement'));
      rendrePied();
      demander({ from: 'vrm-badge', action: 'pretModifier', id: a.id, champs }, (r) => {
        if (r && r.ok) {
          Object.assign(a.champs, champs); poserStatut('ok', '✓ ' + T('enregistre'));
          // SA catégorie choisie ⇒ ses tailles sont lues aussitôt chez Vinted (déjà connues : rien n'est relu) — jamais devinées.
          if (champs.categorie && !grilleEnVol) { grilleEnVol = true; demander({ from: 'vrm-badge', action: 'pretGrille', categorie: champs.categorie, lire: true }, () => { grilleEnVol = false; charger(true); }); return; }
          charger(true); return;
        }
        const c = String((r && r.code) || '');
        poserStatut('ko', c.startsWith('champ:') ? T('champRefuse', { c: T('c_' + (c.slice(6) === 'matieres' ? 'matiere' : c.slice(6) === 'couleurs' ? 'couleur' : c.slice(6))) }) : T('pasEnregistre'), true);
        rendre();
      });
    }
    let racine = null;
    function rendrePied() { try { const p = racine && racine.querySelector('[data-pret-statut]'); if (p && statut) { p.textContent = statut.t; p.setAttribute('data-pret-statut', statut.k); if (statut.fort) p.setAttribute('data-ton', 'fort'); else p.removeAttribute('data-ton'); } } catch (_) {} }
    let arbreTour = 0;
    function chargerArbre(chemin, q) {
      const tour = ++arbreTour;   // une réponse plus ancienne (arrivée après) n'écrase jamais la dernière demande
      arbre = { etat: 'lecture', chemin: chemin || [], q: q || '' };
      rendre();
      demander({ from: 'vrm-badge', action: 'pretCategories', chemin: chemin || [], q: q || '' }, (r) => {
        if (!arbre || tour !== arbreTour) return;
        if (!r || !r.ok) { arbre = { etat: 'absent', chemin: [], q: '' }; rendre(); return; }
        arbre = r.feuilles ? { etat: 'ok', q: r.q, feuilles: r.feuilles, chemin: [] } : { etat: 'ok', chemin: r.chemin || [], noeuds: r.noeuds || [], q: '' };
        rendre();
      });
    }
    function lier(R) {
      racine = R;
      // Une photo absente ou qui ne charge pas : l'emplacement neutre (fond + silhouette), jamais l'icône cassée.
      const videPh = (im) => { const i = document.createElement('i'); i.className = im.className; i.setAttribute('aria-hidden', 'true'); i.setAttribute('data-ph-vide', ''); try { im.replaceWith(i); } catch (_) {} };
      R.querySelectorAll('img.pb-ph').forEach((im) => { if (im.complete && im.naturalWidth === 0 && im.getAttribute('src')) videPh(im); else im.addEventListener('error', () => videPh(im), { once: true }); });
      const q = (s) => R.querySelector(s);
      const t = q('[data-pret-tete]'); if (t) t.addEventListener('click', () => { ouvert = !ouvert; choisi = ''; arbre = null; statut = null; if (ouvert) charger(true); rendre(); });
      const re = q('[data-pret-reessayer]'); if (re) re.addEventListener('click', () => { articles = undefined; charger(true); rendre(); });
      R.querySelectorAll('[data-pret-ouvrir]').forEach((b) => b.addEventListener('click', () => { choisi = b.getAttribute('data-pret-ouvrir'); focusChamp = b.getAttribute('data-pret-focus') || ''; arbre = null; statut = null; reps = {}; rendre(); }));
      // « Il manque : la taille » touché ⇒ la fiche s'ouvre SUR ce champ (les photos : elles se prennent dans VRM, dit).
      if (focusChamp && q('[data-pret-fiche]')) {
        const k = focusChamp; focusChamp = '';
        const l = R.querySelector(`[data-pret-ligne="${k === 'couleurs' ? 'couleur' : k}"]`);
        const c = l && l.querySelector('input, select, textarea, button');
        if (k === 'photos') { poserStatut('photos', T('photosVrm'), true); rendrePied(); }
        if (l) { try { l.scrollIntoView({ block: 'center' }); } catch (_) {} }
        if (c) { try { c.focus({ preventScroll: true }); } catch (_) {} if (k === 'categorie' && c.matches('[data-pret-cat-choisir]') && !arbre) chargerArbre([], ''); }
      }
      const bl = q('[data-pret-enligne]'); if (bl) bl.addEventListener('click', () => {
        if (envoi) return; envoi = true; rendre();
        demander({ from: 'vrm-badge', action: 'pretEnLigne', cle: bl.getAttribute('data-pret-enligne'), confirme: true }, (r) => {
          envoi = false;
          if (r && r.ok) poserStatut('enligne', '✓ ' + T('enLigneOk'));
          else poserStatut('ko', T('enLigneKo', { r: LANGUE === 'fr' && r && r.raison ? String(r.raison).slice(0, 160) : T('ko') })   /* la raison du fond est en français : ailleurs, la phrase traduite */, true);
          charger(true); rendre();
        });
      });
      const bia = q('[data-pret-ia]'); if (bia) bia.addEventListener('click', () => {
        const a = art(); if (!a || iaEnVol || envoi) return;
        iaEnVol = true; poserStatut('ia', T('ia_cours')); rendre();
        demander({ from: 'vrm-badge', action: 'pretIaRediger', id: a.id, langue: LANGUE }, (r) => {
          iaEnVol = false;
          const code = String((r && r.code) || '');
          if (r && r.ok) poserStatut('ia-ok', '✓ ' + (Number.isInteger(r.utilise) && Number.isInteger(r.total) ? T('ia_okCompte', { u: r.utilise, t: r.total }) : T('ia_ok')));
          else poserStatut('ia-ko', code === 'chrome' ? T('ia_chrome') + (r.etat === 'downloadable' || r.etat === 'downloading' ? ' ' + T('ia_chromeDl') : '')
            : code === 'epuise' ? T('ia_epuise') : code === 'hors-offre' ? T('ia_horsOffre') : code === 'trop-vite' ? T('ia_vite')
              : code === 'ia-refusee' || code === 'ia-muette' ? T('ia_refusee') : code === 'faits' ? T('ia_faits') : code === 'deja-ecrit' ? T('ia_deja')
                : code === 'ecriture' || code.startsWith('champ') ? T('pasEnregistre') : T('ia_pasSu'), true);
          if (code === 'epuise' && statut) statut.offre = true;
          charger(true); rendre();
        });
      });
      const rt = q('[data-pret-retour]'); if (rt) rt.addEventListener('click', () => { choisi = ''; arbre = null; statut = null; rendre(); });
      R.querySelectorAll('[data-pret-champ]').forEach((c) => c.addEventListener('change', () => {
        const k = c.getAttribute('data-pret-champ');
        const v = k === 'matieres' ? (c.value.trim() ? [c.value.trim()] : []) : c.value;
        enregistrer({ [k]: v });
      }));
      R.querySelectorAll('[data-pret-couleur]').forEach((c) => c.addEventListener('change', () => {
        const a = art(); if (!a) return;
        const l = (Array.isArray(a.champs.couleurs) ? a.champs.couleurs : []).slice(0, 2);
        l[Number(c.getAttribute('data-pret-couleur'))] = c.value;
        enregistrer({ couleurs: l.filter(Boolean) });
      }));
      R.querySelectorAll('[data-pret-rep]').forEach((c) => c.addEventListener('change', () => { reps[c.getAttribute('data-pret-rep')] = c.value; statut = null; }));
      const gl = q('[data-pret-grille-lire]'); if (gl) gl.addEventListener('click', () => {
        const a = art(); if (!a || grilleEnVol) return;
        grilleEnVol = true; poserStatut('grille', T('lecture')); rendre();
        demander({ from: 'vrm-badge', action: 'pretGrille', categorie: a.champs.categorie, lire: true }, (r) => {
          grilleEnVol = false;
          if (r && r.ok && r.grille) { statut = null; charger(true); return; }
          poserStatut('ko', T('tailleLireKo'), true); rendre();
        });
      });
      R.querySelectorAll('[data-pret-colis]').forEach((b) => b.addEventListener('click', () => enregistrer({ colis: b.getAttribute('data-pret-colis') })));
      const cc = q('[data-pret-cat-choisir]'); if (cc) cc.addEventListener('click', () => { if (arbre) { arbre = null; rendre(); } else chargerArbre([], ''); });
      R.querySelectorAll('[data-pret-noeud]').forEach((b) => b.addEventListener('click', () => {
        const ch = [...(arbre && arbre.chemin) || [], b.getAttribute('data-pret-noeud')];
        if (b.getAttribute('data-feuille') === '1') { arbre = null; enregistrer({ categorie: ch.join(' > ') }); rendre(); } else chargerArbre(ch, '');
      }));
      R.querySelectorAll('[data-pret-feuille]').forEach((b) => b.addEventListener('click', () => { const v = b.getAttribute('data-pret-feuille'); arbre = null; enregistrer({ categorie: v }); rendre(); }));
      R.querySelectorAll('[data-pret-fil]').forEach((b) => b.addEventListener('click', () => { const i = Number(b.getAttribute('data-pret-fil')); chargerArbre(i < 0 ? [] : (arbre.chemin || []).slice(0, i + 1), ''); }));
      const cq = q('[data-pret-cat-q]'); if (cq) { let tm = null; cq.addEventListener('input', () => { clearTimeout(tm); const v = cq.value; tm = setTimeout(() => { if (v.trim().length >= 2) chargerArbre([], v.trim()); else if (!v.trim()) chargerArbre([], ''); }, 280); }); }
      R.querySelectorAll('[data-pret-publier]').forEach((b) => b.addEventListener('click', () => {
        const a = art(); if (!a || envoi) return;
        const quand = b.getAttribute('data-pret-publier');
        const tq = a.taches && a.taches[site]; const qs = tq && tq.etat === 'a-choisir' && Array.isArray(tq.questions) ? tq.questions : [];
        if (quand === 'maintenant' && qs.some((q) => !reps[q.cle])) { poserStatut('question', T('qManque', { site: NOM_SITE[site] || site }), true); rendre(); return; }
        if (quand === 'maintenant' && a.manque.length) { poserStatut('manque', T('manqueAvant', { l: a.manque.map((k) => T('m_' + k)).join(', ') }), true); rendre(); return; }
        envoi = true; rendre();
        demander({ from: 'vrm-badge', action: 'pretPublier', id: a.id, quand, confirme: true, reponses: Object.assign({}, reps) }, (r) => {
          envoi = false;
          if (r && r.ok) poserStatut(quand === 'maintenant' ? 'parti' : 'garde', '✓ ' + T(quand === 'maintenant' ? 'parti' : 'garde'));
          else poserStatut('ko', r && r.code === 'deja' ? T('deja') : r && r.code === 'compte' ? T('compte') : T('ko'), true);
          charger(true); rendre();
        });
      }));
    }
    return { html, lier, ouvrir, charger };
  }
  globalThis.VRM_PUBLIER = Object.freeze({ creer, MOTS, CSS, T });
})();
