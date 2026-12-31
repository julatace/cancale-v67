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
    dp: { fr: ' : ', en: ': ', es: ': ', it: ': ', de: ': ' },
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
    // (27 déc., publications) « Publications en attente » : la liste de VRM, le compte visé de chaque article, ses gestes.
    fa_titre: { fr: "Publications en attente", en: "Scheduled listings", es: "Publicaciones en espera", it: "Pubblicazioni in attesa", de: "Wartende Veröffentlichungen" },
    fa_ici1: { fr: "1 article attend ce compte", en: "1 item is waiting for this account", es: "1 artículo espera esta cuenta", it: "1 articolo aspetta questo account", de: "1 Artikel wartet auf dieses Konto" },
    fa_iciN: { fr: "{n} articles attendent ce compte", en: "{n} items are waiting for this account", es: "{n} artículos esperan esta cuenta", it: "{n} articoli aspettano questo account", de: "{n} Artikel warten auf dieses Konto" },
    fa_tout: { fr: "Publier tout", en: "Publish all", es: "Publicar todo", it: "Pubblica tutto", de: "Alle veröffentlichen" },
    fa_un: { fr: "Publier", en: "Publish", es: "Publicar", it: "Pubblica", de: "Veröffentlichen" },
    fa_voir: { fr: "Voir", en: "See", es: "Ver", it: "Vedi", de: "Ansehen" },
    fa_ouvert: { fr: "Compte ouvert : {c}", en: "Open account: {c}", es: "Cuenta abierta: {c}", it: "Account aperto: {c}", de: "Offenes Konto: {c}" },
    fa_aucun: { fr: "Aucun compte ouvert ici", en: "No account open here", es: "Ninguna cuenta abierta aquí", it: "Nessun account aperto qui", de: "Hier ist kein Konto offen" },
    fa_select: { fr: "Sélectionner", en: "Select", es: "Seleccionar", it: "Seleziona", de: "Auswählen" },
    fa_fini: { fr: "Terminé", en: "Done", es: "Listo", it: "Fine", de: "Fertig" },
    fa_nSel: { fr: "{n} sélectionnés", en: "{n} selected", es: "{n} seleccionados", it: "{n} selezionati", de: "{n} ausgewählt" },
    fa_toutSel: { fr: "Tout", en: "All", es: "Todo", it: "Tutto", de: "Alle" },
    fa_gestes: { fr: "Modifier cette publication : {t}", en: "Edit this listing: {t}", es: "Editar esta publicación: {t}", it: "Modifica questa pubblicazione: {t}", de: "Diese Veröffentlichung ändern: {t}" },
    fa_g_compte: { fr: "Compte", en: "Account", es: "Cuenta", it: "Account", de: "Konto" },
    fa_g_heure: { fr: "Heure", en: "Time", es: "Hora", it: "Ora", de: "Uhrzeit" },
    fa_g_programmer: { fr: "Valider l’heure", en: "Set the time", es: "Fijar la hora", it: "Imposta l’ora", de: "Uhrzeit setzen" },
    fa_g_ouverture: { fr: "Dès que le compte est ouvert", en: "As soon as the account is open", es: "En cuanto se abra la cuenta", it: "Appena l’account è aperto", de: "Sobald das Konto offen ist" },
    fa_g_maintenant: { fr: "Publier maintenant", en: "Publish now", es: "Publicar ahora", it: "Pubblica ora", de: "Jetzt veröffentlichen" },
    fa_g_pause: { fr: "Pause", en: "Pause", es: "Pausar", it: "Pausa", de: "Pause" },
    fa_g_reprendre: { fr: "Reprendre", en: "Resume", es: "Reanudar", it: "Riprendi", de: "Fortsetzen" },
    fa_g_monter: { fr: "Monter", en: "Move up", es: "Subir", it: "Su", de: "Nach oben" },
    fa_g_descendre: { fr: "Descendre", en: "Move down", es: "Bajar", it: "Giù", de: "Nach unten" },
    fa_g_retirer: { fr: "Retirer", en: "Remove", es: "Quitar", it: "Rimuovi", de: "Entfernen" },
    fa_g_modifier: { fr: "Modifier l’annonce", en: "Edit the listing", es: "Editar el anuncio", it: "Modifica l’annuncio", de: "Anzeige bearbeiten" },
    fa_e_attend: { fr: "Attend le compte {c}", en: "Waiting for account {c}", es: "Espera la cuenta {c}", it: "Aspetta l’account {c}", de: "Wartet auf Konto {c}" },
    fa_e_attendSite: { fr: "Attend {s}", en: "Waiting for {s}", es: "Espera {s}", it: "Aspetta {s}", de: "Wartet auf {s}" },
    fa_e_accord: { fr: "Prêt : à toi de dire « Publier »", en: "Ready: tap “Publish”", es: "Listo: toca «Publicar»", it: "Pronto: tocca «Pubblica»", de: "Bereit: tippe „Veröffentlichen“" },
    fa_e_part: { fr: "Part bientôt", en: "Going out soon", es: "Sale pronto", it: "Parte a breve", de: "Geht gleich raus" },
    fa_e_heure: { fr: "Part à {h}", en: "Goes out at {h}", es: "Sale a las {h}", it: "Parte alle {h}", de: "Geht raus um {h}" },
    fa_e_jour: { fr: "Part {h}", en: "Goes out {h}", es: "Sale {h}", it: "Parte {h}", de: "Geht raus {h}" },
    fa_e_plage: { fr: "Heure passée : choisis-en une autre", en: "Time passed: choose another", es: "Hora pasada: elige otra", it: "Ora passata: scegline un’altra", de: "Zeit vorbei: wähle eine andere" },
    fa_e_pause: { fr: "En pause", en: "Paused", es: "En pausa", it: "In pausa", de: "Pausiert" },
    fa_e_compte: { fr: "Choisis le compte", en: "Choose the account", es: "Elige la cuenta", it: "Scegli l’account", de: "Konto wählen" },
    fa_e_completer: { fr: "À compléter : {l}", en: "To complete: {l}", es: "Por completar: {l}", it: "Da completare: {l}", de: "Zu ergänzen: {l}" },
    fa_e_complete: { fr: "Complété : relance-le", en: "Completed: start it again", es: "Completado: relánzalo", it: "Completato: rilancialo", de: "Ergänzt: neu starten" },
    fa_e_cours: { fr: "En cours…", en: "In progress…", es: "En curso…", it: "In corso…", de: "Läuft…" },
    fa_e_brouillon: { fr: "En brouillon : relis-le", en: "Draft: check it", es: "Borrador: revísalo", it: "Bozza: rivedila", de: "Entwurf: prüfen" },
    fa_e_ligne: { fr: "En ligne", en: "Online", es: "En línea", it: "Online", de: "Online" },
    fa_e_ecart: { fr: "En ligne, à vérifier", en: "Online, to check", es: "En línea, por revisar", it: "Online, da verificare", de: "Online, prüfen" },
    "fa_e_pas-su": { fr: "Pas sûr : regarde sur {s}", en: "Not sure: check on {s}", es: "No seguro: mira en {s}", it: "Non sicuro: guarda su {s}", de: "Unsicher: auf {s} prüfen" },
    fa_e_vendue: { fr: "Vendu entre-temps : annulée", en: "Sold meanwhile: cancelled", es: "Vendido entretanto: cancelada", it: "Venduto nel frattempo: annullata", de: "Inzwischen verkauft: abgebrochen" },
    fa_e_arret: { fr: "Pas publié", en: "Not published", es: "No publicado", it: "Non pubblicato", de: "Nicht veröffentlicht" },
    fa_ko: { fr: "Pas enregistré. Réessaie.", en: "Not saved. Try again.", es: "No guardado. Reinténtalo.", it: "Non salvato. Riprova.", de: "Nicht gespeichert. Erneut versuchen." },
    fa_tard: { fr: "Trop tard : elle est déjà partie.", en: "Too late: it already went out.", es: "Demasiado tarde: ya salió.", it: "Troppo tardi: è già partita.", de: "Zu spät: schon unterwegs." },
    fa_heureKo: { fr: "Choisis une heure à venir, sous 7 jours.", en: "Choose a future time, within 7 days.", es: "Elige una hora futura, en 7 días.", it: "Scegli un’ora futura, entro 7 giorni.", de: "Wähle eine Zeit in den nächsten 7 Tagen." },
    fa_telephone: { fr: "Publier se fait à l’ordinateur.", en: "Publishing is done on the computer.", es: "Se publica desde el ordenador.", it: "Si pubblica dal computer.", de: "Veröffentlichen geht am Computer." },
    fa_fait: { fr: "C’est noté.", en: "Done.", es: "Hecho.", it: "Fatto.", de: "Erledigt." },
    fa_faitN: { fr: "{n} modifiés, {r} déjà partis.", en: "{n} changed, {r} already out.", es: "{n} cambiados, {r} ya salieron.", it: "{n} modificati, {r} già partiti.", de: "{n} geändert, {r} schon unterwegs." },
    fa_seule: { fr: "Tout part seul à l’ouverture (réglage dans VRM).", en: "Everything goes out by itself (setting in VRM).", es: "Todo sale solo al abrir (ajuste en VRM).", it: "Tutto parte da solo (impostazione in VRM).", de: "Alles geht von selbst raus (Einstellung in VRM)." },
    fa_pleine: { fr: "File pleine : 200 articles attendent déjà.", en: "Queue full: 200 items already waiting.", es: "Cola llena: ya esperan 200 artículos.", it: "Coda piena: 200 articoli già in attesa.", de: "Warteschlange voll: schon 200 Artikel." },
    fa_choisir: { fr: "Choisir…", en: "Choose…", es: "Elegir…", it: "Scegli…", de: "Wählen…" },
    // 29 déc. (revue ext-panneau) : les choix d'état et de couleur dans la langue de l'écran ; la VALEUR reste le libellé
    //   français que le dépôt de Vinted reconnaît (ETATS, COULEURS).
    'Neuf avec étiquette': { fr: 'Neuf avec étiquette', en: 'New with tags', es: 'Nuevo con etiquetas', it: 'Nuovo con cartellino', de: 'Neu mit Etikett' },
    'Neuf sans étiquette': { fr: 'Neuf sans étiquette', en: 'New without tags', es: 'Nuevo sin etiquetas', it: 'Nuovo senza cartellino', de: 'Neu ohne Etikett' },
    'Très bon état': { fr: 'Très bon état', en: 'Very good', es: 'Muy bueno', it: 'Ottime condizioni', de: 'Sehr gut' },
    'Bon état': { fr: 'Bon état', en: 'Good', es: 'Bueno', it: 'Buone condizioni', de: 'Gut' },
    'Satisfaisant': { fr: 'Satisfaisant', en: 'Satisfactory', es: 'Satisfactorio', it: 'Discrete condizioni', de: 'Zufriedenstellend' },
    'Blanc': { fr: 'Blanc', en: 'White', es: 'Blanco', it: 'Bianco', de: 'Weiß' },
    'Noir': { fr: 'Noir', en: 'Black', es: 'Negro', it: 'Nero', de: 'Schwarz' },
    'Gris': { fr: 'Gris', en: 'Grey', es: 'Gris', it: 'Grigio', de: 'Grau' },
    'Beige': { fr: 'Beige', en: 'Beige', es: 'Beige', it: 'Beige', de: 'Beige' },
    'Bleu': { fr: 'Bleu', en: 'Blue', es: 'Azul', it: 'Blu', de: 'Blau' },
    'Rouge': { fr: 'Rouge', en: 'Red', es: 'Rojo', it: 'Rosso', de: 'Rot' },
    'Vert': { fr: 'Vert', en: 'Green', es: 'Verde', it: 'Verde', de: 'Grün' },
    'Rose': { fr: 'Rose', en: 'Pink', es: 'Rosa', it: 'Rosa', de: 'Rosa' },
    'Marron': { fr: 'Marron', en: 'Brown', es: 'Marrón', it: 'Marrone', de: 'Braun' },
    'Multicolore': { fr: 'Multicolore', en: 'Multicolour', es: 'Multicolor', it: 'Multicolore', de: 'Mehrfarbig' },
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

  /* (27 déc., publications) la liste « Publications en attente » : des rangées encadrées, un seul bouton plein. */
  .fa.fa { margin: 12px 16px; padding: 0; overflow: hidden; border: 1px solid var(--vu-filet) !important; border-radius: 8px !important; box-shadow: none !important; }
  @media (max-width: 760px) { .fa.fa { margin: 8px 12px 12px; } }
  .fa-qui { display: inline-flex; align-items: center; gap: 6px; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .fa-av { flex: none; width: 18px; height: 18px; border-radius: 50%; object-fit: cover; background: var(--vu-teinte); display: grid; place-items: center; font: 600 10px/1 inherit; font-style: normal; color: var(--vu-encre); }
  .fa-ici { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; padding: 12px 14px; border-top: .5px solid var(--vu-filet); }
  .fa-ici b { flex: 1 1 180px; font-weight: 650; font-size: 15px; }
  .carte .fa .fa-ici .vu-btn.vu-btn, .carte .fa .fa-barre .vu-btn.vu-btn { flex: none; width: auto; padding: 0 16px; }
  .fa-ici .vu-btn, .fa-pan .vu-btn, .fa-barre .vu-btn { min-height: 44px; border-radius: 8px !important; }
  .fa-barre { display: flex; align-items: center; gap: 8px; min-height: 52px; padding: 4px 14px; border-top: .5px solid var(--vu-filet); color: var(--vu-muet); font-size: 13px; }
  .fa-barre span { flex: 1; min-width: 0; }
  .fa-dit { margin: 0; padding: 10px 14px; border-top: .5px solid var(--vu-filet); font-size: 13px; font-weight: 600; }
  .fa-l { border-top: .5px solid var(--vu-filet); }
  .fa-r { display: flex; align-items: center; gap: 12px; min-height: 68px; padding: 8px 4px 8px 14px; }
  .fa-r .pb-ph { width: 48px; height: 48px; border-radius: 8px; }
  .fa-r .pb-txt { cursor: default; }
  .fa-r .pb-txt small { display: flex; align-items: center; gap: 5px; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .fa-r[data-fini] { opacity: .72; }
  .fa-prix { flex: none; font-weight: 600; font-variant-numeric: tabular-nums; }
  .fa-plus { flex: none; width: 44px; height: 44px; border: 0; border-radius: 8px; background: transparent; color: var(--vu-muet); font: inherit; font-size: 18px; cursor: pointer; }
  .fa-plus[aria-expanded="true"] { background: var(--vu-teinte); color: var(--vu-encre); }
  .fa-plus:focus-visible { outline: none; box-shadow: var(--vu-anneau); }
  .fa-case { flex: none; display: grid; place-items: center; width: 44px; height: 44px; margin-left: -12px; }
  .fa-case input { width: 20px; height: 20px; accent-color: var(--vu-encre); }
  .fa-pan { display: grid; gap: 8px; padding: 4px 14px 14px; }
  .fa-pan label { display: grid; grid-template-columns: 72px 1fr; align-items: center; gap: 10px; font-size: 13px; color: var(--vu-muet); }
  .fa-pan select, .fa-pan input { width: 100%; min-width: 0; min-height: 44px; box-sizing: border-box; border: 1px solid var(--vu-filet); border-radius: 8px; background: var(--vu-teinte); color: var(--vu-encre); font: inherit; font-size: 14px; padding: 8px 10px; }
  .fa-pan select:focus-visible, .fa-pan input:focus-visible { outline: none; box-shadow: var(--vu-anneau); }
  .carte .fa .fa-pan select.fa-ch.fa-ch, .carte .fa .fa-pan input.fa-ch.fa-ch { border: 1px solid var(--vu-filet) !important; border-radius: 8px !important; background-color: transparent !important; min-height: 44px; padding: 8px 10px !important; color-scheme: light dark; }
  .carte .fa .vu-btn.vu-sec.vu-sec { border: 1px solid var(--vu-filet) !important; border-radius: 8px !important; background: transparent !important; box-shadow: none !important; }
  .carte .fa .vu-btn.vu-plein.vu-plein { border-radius: 8px !important; }
  @media (max-width: 760px) { .fa[data-fa="ferme"] .fa-ici b { flex: 1 1 100%; } .carte .fa[data-fa="ferme"] .fa-ici .vu-btn.vu-btn { flex: 1 1 0; } }
  .fa-r > .fa-prix:last-child { padding-right: 10px; }
  .fa-pan .pb-btns { display: grid; grid-template-columns: repeat(auto-fit, minmax(132px, 1fr)); gap: 8px; }
  @media (prefers-reduced-motion: reduce) { .pb-bilan, .pb-frise li i { animation: none !important; } }`;

  function creer({ demander, rendre }) {
    let reps = {};
    const qualPhotos = {};   // 5.782 : N° ⇒ undefined (pas demandé) · 'vol' · null (pas su) · { aRevoir, mesurees, n }
    let articles, site = '', compte = '', erreur = false, ouvert = false, choisi = '', enVol = false, statut = null, arbre = null, envoi = false, focusChamp = '';
    const art = () => (Array.isArray(articles) ? articles.find((a) => a.id === choisi) : null) || null;
    // ══ (27 déc., publications — Julien : « je veux voir en liste d'attente ce que j'ai, et après je peux modifier sur quel compte
    //    publier ») LA LISTE : celle de VRM (le fond : `pubListe`), chaque article avec SON compte et son état ; ses gestes (`pubGeste`).
    let file, fileEnVol = false, fileOuverte = false, fileOccupe = false, filePan = '', fileSel = null, fileDit = null, fileHeure = '';
    function chargerFile(force) {
      if (fileEnVol || (!force && file !== undefined)) return;
      fileEnVol = true;
      demander({ from: 'vrm-badge', action: 'pubListe' }, (r) => { fileEnVol = false; if (r && r.ok && Array.isArray(r.liste)) file = r; else if (file === undefined) file = null; rendre(); });   // 30 déc. : sans liste (fond d'une autre version) ⇒ « pas su », jamais une erreur
    }
    const nomSite = (s) => NOM_SITE[s] || s;
    const heureDe = (ms) => { const d = new Date(ms), n = new Date(); const h = d.toLocaleTimeString(LANGUE, { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === n.toDateString() ? h : d.toLocaleDateString(LANGUE, { weekday: 'short', day: 'numeric' }) + ' · ' + h; };
    const champHeure = (ms) => { const d = new Date(ms); const p = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
    const FORTS = ['compte', 'completer', 'complete', 'plage', 'accord', 'arret', 'pas-su', 'ecart', 'brouillon'];
    function etatFile(x) {
      const e = x.etat || {}, c = e.code;
      if (c === 'attend') return x.nom ? T('fa_e_attend', { c: x.nom }) : T('fa_e_attendSite', { s: nomSite(x.site) });
      if (c === 'heure') return T(new Date(e.a).toDateString() === new Date().toDateString() ? 'fa_e_heure' : 'fa_e_jour', { h: heureDe(e.a) });
      if (c === 'completer') return T('fa_e_completer', { l: MOTS['m_' + e.champ] ? T('m_' + e.champ) : e.champ });
      if (c === 'arret') return T('fa_e_arret') + (LANGUE === 'fr' && e.raison ? ' : ' + e.raison : '');   // la raison du fond est en français
      if (c === 'pas-su') return T('fa_e_pas-su', { s: nomSite(x.site) });
      return MOTS['fa_e_' + c] ? T('fa_e_' + c) : '';
    }
    // Les gestes d'une rangée, ou de la sélection (`x` null : ceux que toutes peuvent faire).
    function panHtml(cles, x) {
      const l = file.liste.filter((y) => cles.includes(y.cle));
      const peut = (g) => l.length > 0 && l.every((y) => y.gestes.includes(g));
      const un = l.length === 1 ? l[0] : null, vinted = l.some((y) => y.site === 'vinted');
      const memes = l.length && l.every((y) => y.compte === l[0].compte) ? l[0].compte : '';
      const b = (g, t, cls = 'vu-sec', off = false) => `<button type="button" class="vu-btn ${cls}" data-fa-geste="${g}"${off || fileOccupe ? ' disabled' : ''}>${esc(t)}</button>`;
      return `<div class="fa-pan" data-fa-pan="${esc(cles.join(' '))}">`
        + (peut('compte') && vinted && Array.isArray(file.comptes) ? `<label><span>${esc(T('fa_g_compte'))}</span><select class="fa-ch" data-fa-compte aria-label="${esc(T('fa_g_compte'))}"${fileOccupe ? ' disabled' : ''}>${memes && file.comptes.some((c) => c.uid === memes) ? '' : `<option value="">${esc(T('fa_choisir'))}</option>`}${file.comptes.map((c) => `<option value="${esc(c.uid)}"${c.uid === memes ? ' selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></label>` : '')
        + (peut('heure') ? `<label><span>${esc(T('fa_g_heure'))}</span><input class="fa-ch" type="datetime-local" data-fa-heure value="${fileHeure || champHeure(un && un.a > Date.now() ? un.a : Date.now() + 3600000)}" aria-label="${esc(T('fa_g_heure'))}"></label>` : '')
        + '<div class="pb-btns">' + (peut('heure') ? b('heure', T('fa_g_programmer')) : '') + (l.some((y) => y.gestes.includes('ouverture')) && peut('heure') ? b('ouverture', T('fa_g_ouverture')) : '')
        + (peut('maintenant') && !file.telephone ? b('maintenant', T('fa_g_maintenant')) : '')
        + (peut('pause') ? b('pause', T('fa_g_pause')) : peut('reprendre') ? b('reprendre', T('fa_g_reprendre')) : '')
        + (un && un.bouger && (un.bouger.monter || un.bouger.descendre) ? b('monter', '↑ ' + T('fa_g_monter'), 'vu-sec', !un.bouger.monter) + b('descendre', '↓ ' + T('fa_g_descendre'), 'vu-sec', !un.bouger.descendre) : '')
        + (un && un.gestes.length && Array.isArray(articles) && articles.some((a) => a.id === un.fiche) ? b('modifier', T('fa_g_modifier')) : '')
        + (peut('retirer') ? b('retirer', T('fa_g_retirer')) : '') + '</div>'
        + '</div>';
    }
    function rangeeFile(x) {
      const sel = fileSel && x.gestes.length;
      return `<li class="fa-l" data-fa-l="${esc(x.cle)}" data-fa-etat="${esc(x.etat.code)}" data-fa-ici="${x.ici ? '1' : '0'}"><div class="fa-r"${x.fini ? ' data-fini' : ''}>`
        + (sel ? `<label class="fa-case"><input type="checkbox" data-fa-coche="${esc(x.cle)}"${fileSel.has(x.cle) ? ' checked' : ''} aria-label="${esc(x.titre || x.numero)}"></label>` : '')
        + (x.photo ? `<img class="pb-ph" src="${esc(x.photo)}" alt="" loading="lazy">` : '<i class="pb-ph" aria-hidden="true"></i>')
        + `<span class="pb-txt"><b>${esc(x.titre || 'N° ' + x.numero)}</b><small data-fa-compte-nom>${x.nom ? `<span class="fa-qui">${x.avatar ? `<img class="fa-av" src="${esc(x.avatar)}" alt="" referrerpolicy="no-referrer">` : `<i class="fa-av" aria-hidden="true">${esc(String(x.nom).replace(/^n°\s*/, '').charAt(0).toUpperCase())}</i>`}${esc(x.nom)}</span> · ` : ''}${esc(nomSite(x.site))}</small><small${FORTS.includes(x.etat.code) ? ' data-fort' : ''} data-fa-dit-etat>${esc(etatFile(x))}</small></span>`
        + (x.prix != null ? `<span class="fa-prix">${esc(euros(x.prix))}</span>` : '')
        + (fileSel ? '' : x.gestes.length ? `<button type="button" class="fa-plus" data-fa-plus="${esc(x.cle)}" aria-expanded="${filePan === x.cle ? 'true' : 'false'}" aria-label="${esc(T('fa_gestes', { t: x.titre || 'N° ' + x.numero }))}">⋯</button>` : x.lien ? `<a class="fa-plus" style="display:grid;place-items:center;text-decoration:none" href="${esc(x.lien)}" target="_blank" rel="noopener" aria-label="${esc(T('fa_voir') + T('dp') + (x.titre || x.numero))}">›</a>` : '<span style="width:12px"></span>')
        + '</div>' + (!fileSel && filePan === x.cle ? panHtml([x.cle], x) : '') + '</li>';
    }
    function fileHtml() {
      if (!file || !file.ok || !file.liste.length) return '';
      const ici = file.liste.filter((x) => x.ici && x.etat.code === 'accord');
      const tete = `<button type="button" class="pb-tete" data-fa-tete aria-expanded="${fileOuverte ? 'true' : 'false'}"><b>${esc(T('fa_titre'))}</b><span class="pb-sous" data-fa-n="${file.n}">${file.n}</span><span class="pb-chev" aria-hidden="true">${fileOuverte ? '⌃' : '›'}</span></button>`;
      const carte = ici.length && !file.telephone ? `<div class="fa-ici" data-fa-carte="${ici.length}"><b>${esc(T(ici.length === 1 ? 'fa_ici1' : 'fa_iciN', { n: ici.length }))}</b>${fileOuverte ? '' : `<button type="button" class="vu-btn vu-sec" data-fa-voir>${esc(T('fa_voir'))}</button>`}<button type="button" class="vu-btn vu-plein" data-fa-tout${fileOccupe ? ' disabled' : ''}>${esc(T(ici.length === 1 ? 'fa_un' : 'fa_tout'))}</button></div>` : '';
      const dit = fileDit ? `<p class="fa-dit" role="status" data-fa-dit="${esc(fileDit.k)}">${esc(fileDit.t)}</p>` : '';
      if (!fileOuverte) return `<section class="fa vu-plaque" data-fa="ferme">${tete}${carte}${dit}</section>`;
      const libres = file.liste.filter((x) => x.gestes.length);
      const barre = `<div class="fa-barre"><span data-fa-ouvert>${esc(fileSel ? T('fa_nSel', { n: fileSel.size }) : file.compte ? T('fa_ouvert', { c: file.nom }) : T('fa_aucun'))}</span>${fileSel ? `<button type="button" class="vu-btn vu-sec" data-fa-tout-sel>${esc(T('fa_toutSel'))}</button>` : ''}${libres.length > 1 ? `<button type="button" class="vu-btn vu-sec" data-fa-select aria-pressed="${fileSel ? 'true' : 'false'}">${esc(T(fileSel ? 'fa_fini' : 'fa_select'))}</button>` : ''}</div>`;
      return `<section class="fa vu-plaque" data-fa="liste">${tete}${carte}${dit}${barre}${fileSel && fileSel.size ? panHtml([...fileSel], null) : ''}<ul class="pb-liste">${file.liste.map(rangeeFile).join('')}</ul>`
        + (file.telephone ? `<p class="pb-vide">${esc(T('fa_telephone'))}</p>` : file.ouverture === 'seule' ? `<p class="pb-vide">${esc(T('fa_seule'))}</p>` : '') + '</section>';
    }
    function gesteFile(geste, cles, o = {}) {
      if (fileOccupe || !cles.length) return;
      fileOccupe = true; fileDit = null; rendre();
      demander(Object.assign({ from: 'vrm-badge', action: 'pubGeste', geste, cles }, o), (r) => {
        fileOccupe = false;
        const c = String((r && r.code) || '');
        fileDit = r && r.ok ? { k: 'ok', t: r.refuses ? T('fa_faitN', { n: r.n, r: r.refuses }) : T('fa_fait') } : { k: 'ko', t: c === 'trop-tard' ? T('fa_tard') : c === 'heure' ? T('fa_heureKo') : c === 'compte' ? T('fa_e_compte') : c === 'telephone' ? T('fa_telephone') : T('fa_ko') };
        if (r && r.ok && geste !== 'monter' && geste !== 'descendre') { filePan = ''; fileHeure = ''; if (fileSel) fileSel = null; }
        chargerFile(true); rendre();
      });
    }
    function lierFile(R) {
      const q = (s) => R.querySelector(s), tous = (s, f) => R.querySelectorAll(s).forEach(f);
      const t = q('[data-fa-tete]'); if (t) t.addEventListener('click', () => { fileOuverte = !fileOuverte; filePan = ''; fileSel = null; fileDit = null; if (fileOuverte) chargerFile(true); rendre(); });
      const v = q('[data-fa-voir]'); if (v) v.addEventListener('click', () => { fileOuverte = true; chargerFile(true); rendre(); });
      const pt = q('[data-fa-tout]'); if (pt) pt.addEventListener('click', () => gesteFile('maintenant', file.liste.filter((x) => x.ici && x.etat.code === 'accord').map((x) => x.cle)));
      const s = q('[data-fa-select]'); if (s) s.addEventListener('click', () => { fileSel = fileSel ? null : new Set(); filePan = ''; rendre(); });
      const ts = q('[data-fa-tout-sel]'); if (ts) ts.addEventListener('click', () => { const l = file.liste.filter((x) => x.gestes.length).map((x) => x.cle); fileSel = fileSel.size === l.length ? new Set() : new Set(l); rendre(); });
      tous('[data-fa-coche]', (c) => c.addEventListener('change', () => { const k = c.getAttribute('data-fa-coche'); if (c.checked) fileSel.add(k); else fileSel.delete(k); rendre(); }));
      tous('[data-fa-plus]', (b) => b.addEventListener('click', () => { const k = b.getAttribute('data-fa-plus'); if (k) { filePan = filePan === k ? '' : k; fileHeure = ''; fileDit = null; rendre(); } }));
      const pan = q('[data-fa-pan]'); if (!pan) { fileHeure = ''; return; }
      const ch = pan.querySelector('[data-fa-heure]'); if (ch) ch.addEventListener('input', () => { fileHeure = ch.value; });   // un nouveau rendu garde SA saisie
      const cles = pan.getAttribute('data-fa-pan').split(' ').filter(Boolean);
      const cs = pan.querySelector('[data-fa-compte]'); if (cs) cs.addEventListener('change', () => { if (cs.value) gesteFile('compte', cles, { compte: cs.value }); });
      pan.querySelectorAll('[data-fa-geste]').forEach((b) => b.addEventListener('click', () => {
        const g = b.getAttribute('data-fa-geste');
        if (g === 'modifier') { const x = file.liste.find((y) => y.cle === cles[0]); if (x) { ouvert = true; choisi = x.fiche; focusChamp = x.etat.code === 'completer' ? x.etat.champ : ''; arbre = null; statut = null; fileOuverte = false; rendre(); } return; }
        if (g === 'heure') { const h = pan.querySelector('[data-fa-heure]'); const a = h ? new Date(h.value).getTime() : NaN; if (!(a > Date.now() + 60000)) { fileDit = { k: 'ko', t: T('fa_heureKo') }; rendre(); return; } gesteFile('heure', cles, { a }); return; }
        gesteFile(g, cles);
      }));
    }
    function charger(force) {
      chargerFile(force);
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
      const opt = (l, v, vide) => `${vide ? `<option value="">${esc(T('choisir'))}</option>` : ''}${l.map((x) => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(MOTS[x] ? T(x) : x)}</option>`).join('')}${v && !l.includes(v) ? `<option selected>${esc(v)}</option>` : ''}`;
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
      const st = `<style data-vrm-publier-css>${CSS}</style>` + fileHtml();
      // (27 déc.) Un article déjà dans « Publications en attente » n'est pas écrit deux fois : ici, ceux qui n'y sont pas encore.
      const dansFile = new Set(file && file.ok ? file.liste.filter((x) => !x.fini).map((x) => x.fiche) : []);
      const reste = Array.isArray(articles) ? articles.filter((a) => !dansFile.has(a.id)) : [];
      const n = reste.length;
      const sous = articles === undefined ? T('lecture') : articles === null ? T('pasSu') : n === 0 ? T('sous0') : T(n === 1 ? 'sous1' : 'sousN', { n });
      const tete = `<button type="button" class="pb-tete" data-pret-tete aria-expanded="${ouvert ? 'true' : 'false'}"><b>${esc(T('titre'))}</b><span class="pb-sous">${esc(sous)}</span><span class="pb-chev" aria-hidden="true">${ouvert ? '⌃' : '›'}</span></button>`;
      // (29 déc., revue #19) rien à publier, bande fermée : pas de bande « À publier · Rien en attente » avant la liste (« Créer une annonce » reste).
      if (!ouvert && !n && Array.isArray(articles)) return st;
      if (!ouvert) return `${st}<section class="pb vu-plaque" data-pret="ferme" data-pret-n="${n}">${tete}</section>`;
      if (articles === undefined) return `${st}<section class="pb vu-plaque" data-pret="lecture" role="status">${tete}</section>`;
      if (articles === null || erreur && !n) return `${st}<section class="pb vu-plaque" data-pret="pas-su">${tete}<p class="pb-err">${esc(T('pasSu'))} <button type="button" class="vu-btn vu-sec" data-pret-reessayer>${esc(T('reessayer'))}</button></p></section>`;
      const a = art();
      if (a) return `${st}<section class="pb vu-plaque" data-pret="fiche">${ficheHtml(a)}</section>`;
      if (!n && dansFile.size) return st;
      if (!n) return `${st}<section class="pb vu-plaque" data-pret="vide">${tete}<p class="pb-vide">${esc(T('vide'))}</p></section>`;
      return `${st}<section class="pb vu-plaque" data-pret="liste" data-pret-n="${n}">${tete}<ul class="pb-liste">${reste.map(ligne).join('')}</ul></section>`;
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
      racine = R; lierFile(R);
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
          else poserStatut('ko', r && r.code === 'file-pleine' ? T('fa_pleine') : r && r.code === 'deja' ? T('deja') : r && r.code === 'compte' ? T('compte') : T('ko'), true);
          charger(true); rendre();
        });
      }));
    }
    // Le nombre du menu : `null` tant qu'il n'est pas lu (jamais un 0 inventé) ; lu une fois à l'ouverture du panneau.
    const nombre = () => { if (file === undefined) chargerFile(false); return file && file.ok ? file.n : null; };
    return { html, lier, ouvrir, charger, nombre };
  }
  globalThis.VRM_PUBLIER = Object.freeze({ creer, MOTS, CSS, T });
})();
