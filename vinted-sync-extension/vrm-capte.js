// vrm-capte.js — 5.594 (10 déc., `captevol`) — LE PETIT ROBOT VRM ET LES BANDEAUX, SUR VINTED, LEBONCOIN ET VESTIAIRE
//
// Julien, 10 déc. : « Quand je connecte l'extension à Vestiaire Collective, ça me dit “l'extension est allumée sur Vestiaire
// Collective et j'ai capté une vente” avec un petit pop-up. Et après on voit une animation qui envoie la vente vers le logo
// de VRM. » Puis : « Je veux un petit agent, un petit robot qui parle et qui dit “oh voilà, bravo, j'ai capté ça” […] des
// pop-up classe en noir qui arrivent et qui repartent comme ceux d'iPhone […] pour l'extension, mais pas pour l'application. »
//
// LA PORTE DE LA PAROLE <robot-parle-vrai> (26 déc., Julien : « il dit beaucoup de la merde quand même, le petit robot ») — il ne parle
//   que si : (a) la lecture est complète et fraîche ; (b) le fait est prouvé par identité ; (c) c'est un vrai événement (vente,
//   offre, bordereau, annulation, colis arrivé) ou UN geste à faire ; (d) ce n'est pas déjà dit ; (e) le chiffre est celui de
//   l'écran. UN message court, un seul geste. Tout le reste se lit en touchant le robot (« Maintenant », « Pourquoi ? », « Ce qu'il
//   a fait ») : allumé, dressing lu, pause qui reprend seule, compteurs, numéro relié, totaux Kops.
// LA RÈGLE (qui parle, quand) :
//   · LE ROBOT dit ce que l'extension a VU : bonjour à la première page d'un site (« Je suis allumé sur Vestiaire, compte X »),
//     ce qu'elle a capté (« Bravo, 1 vente captée ! » + la fiche, qui vole jusqu'à lui ⇒ « C'est dans VRM. »), ce qu'elle
//     garde faute de réseau (« Je la garde, je la renvoie dès que VRM répond. ») et ce qui reste à lire (« Il me reste tes
//     ventes à lire » + « Ouvrir »). Une phrase à la fois, ~4 s à l'écran (tenue tant que la souris est dessus), une fois par
//     événement, jamais par-dessus le site (hôte `pointer-events: none` : seuls la bulle et le robot se touchent).
//   · LES BANDEAUX (noirs, arrondis, qui descendent du haut et repartent seuls après 3 s, deux au plus) disent ce que
//     l'extension a FAIT : une action demandée par VRM finie ou refusée (avec sa raison).
//   · « C'est dans VRM » ne se dit QUE pour un lot du fond (`capteLot`), qui n'existe qu'après une écriture que la base a
//     ACCEPTÉE (`annoncerCapte`, 5.377) — jamais avant, jamais deviné.
//   · Réglage « Le robot parle : oui · seulement les ventes · non » (`vrmRobot`, Paramètres du panneau). Coupé ⇒ il se tait
//     (le point reste, discret) ; « Dire ce que l'extension capte » coupé (5.377) ⇒ aucun lot, il ne dit rien non plus.
//   · `prefers-reduced-motion` ⇒ aucun vol, aucun clignement : des fondus.
(() => {
  'use strict';
  if (window.top !== window || window.__vrmRobot) return;
  // (29 déc., lot kops-achats — Julien : « le chatbot fait que parler », « juste le petit logo de VRM ») SUR LA PAGE D'UN OUTIL
  //   D'ACHAT (Kops, Souk), LE ROBOT NE SE MONTRE PAS ET NE PARLE PAS : le seul signe de VRM y est le petit logo de
  //   vrm-bilan.js (un coin libre, jamais sur un bouton de la page), qui dit au plus « +1 achat » une fois après une écriture
  //   acceptée. Le reste se lit dans le panneau et dans VRM.
  if (/(^|\.)(kops\.gg|getkops\.com|souk\.to)$/i.test(String(location.hostname || ''))) { window.__vrmRobot = 'outil'; return; }
  window.__vrmRobot = true;
  const vivant = () => { try { return !!(chrome && chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  if (!vivant()) return;

  const MOTS = {
    allume: { fr: 'Allumé sur {s} · {c}', en: 'On for {s} · {c}', es: 'Encendido en {s} · {c}', it: 'Acceso su {s} · {c}', de: 'Aktiv auf {s} · {c}' },
    allume_sans: { fr: 'Allumé sur {s}.', en: 'On for {s}.', es: 'Encendido en {s}.', it: 'Acceso su {s}.', de: 'Aktiv auf {s}.' },
    pas_relie: { fr: 'Pas relié à VRM.', en: 'Not linked to VRM.', es: 'Sin vincular a VRM.', it: 'Non collegato a VRM.', de: 'Nicht mit VRM verbunden.' },
    // 5.619 (`robotrelie`) : « pas su » ⇒ il vérifie, jamais « Pas relié » ; le geste quand c'est PROUVÉ.
    verif: { fr: 'Je vérifie le lien avec VRM…', en: 'Checking the link with VRM…', es: 'Compruebo el vínculo con VRM…', it: 'Verifico il collegamento con VRM…', de: 'Ich prüfe die Verbindung zu VRM…' },
    connecter: { fr: 'Se connecter avec VRM', en: 'Sign in with VRM', es: 'Conectarse con VRM', it: 'Accedi con VRM', de: 'Mit VRM anmelden' },   // 5.691 : le mot du panneau (cx6_bouton)
    // 5.619 : ce que l'extension a ENVOYÉ à VRM (écriture acceptée), court, avec le N° de la pastille quand il est prouvé.
    vente_num: { fr: 'Vente lue · N° {num}', en: 'Sale read · No. {num}', es: 'Venta leída · N.º {num}', it: 'Vendita letta · N. {num}', de: 'Verkauf gelesen · Nr. {num}' },
    ventes_lues: { fr: ['Vente lue', '{n} ventes lues'], en: ['Sale read', '{n} sales read'], es: ['Venta leída', '{n} ventas leídas'], it: ['Vendita letta', '{n} vendite lette'], de: ['Verkauf gelesen', '{n} Verkäufe gelesen'] },
    bord_num: { fr: 'Bordereau envoyé à VRM · N° {num}', en: 'Label sent to VRM · No. {num}', es: 'Etiqueta enviada a VRM · N.º {num}', it: 'Etichetta inviata a VRM · N. {num}', de: 'Etikett an VRM gesendet · Nr. {num}' },
    bords: { fr: ['Bordereau envoyé à VRM', '{n} bordereaux envoyés à VRM'], en: ['Label sent to VRM', '{n} labels sent to VRM'], es: ['Etiqueta enviada a VRM', '{n} etiquetas enviadas a VRM'], it: ['Etichetta inviata a VRM', '{n} etichette inviate a VRM'], de: ['Etikett an VRM gesendet', '{n} Etiketten an VRM gesendet'] },
    bord_ko: { fr: 'Bordereau pas envoyé · réessaie', en: 'Label not sent · try again', es: 'Etiqueta no enviada · reinténtalo', it: 'Etichetta non inviata · riprova', de: 'Etikett nicht gesendet · erneut versuchen' },
    bord_ko_num: { fr: 'Bordereau pas envoyé · N° {num} · réessaie', en: 'Label not sent · No. {num} · try again', es: 'Etiqueta no enviada · N.º {num} · reinténtalo', it: 'Etichetta non inviata · N. {num} · riprova', de: 'Etikett nicht gesendet · Nr. {num} · erneut versuchen' },
    // 5.667 (`reconnurepub`) : la marque LUE désigne SON dossier ; l'ancienne annonce PROUVÉE encore en ligne (sinon rien).
    ancienne_en_ligne: { fr: 'N° {num} : l’ancienne annonce est encore en ligne — supprime-la', en: 'No. {num}: the old listing is still online — delete it', es: 'N.º {num}: el anuncio antiguo sigue en línea — elimínalo', it: 'N. {num}: il vecchio annuncio è ancora online — eliminalo', de: 'Nr. {num}: die alte Anzeige ist noch online — lösche sie' },
    fermer_b: { fr: 'Fermer', en: 'Close', es: 'Cerrar', it: 'Chiudi', de: 'Schließen' },
    // 5.667 (16 déc., <pourquoi-regle> de l'app, src/reconnu/pourquoi.js) : CE QUI A RELIÉ l'annonce de la page à son N° ; le conseil
    //    seulement quand il est vrai. Les mêmes mots que l'app (src/i18n/langues/*/atelierVente.js, rel.*).
    rel_filigrane: { fr: "N° {num} · relié par le filigrane de la photo", en: "No. {num} · linked by the photo watermark", es: "N.º {num} · vinculado por la marca de agua de la foto", it: "N. {num} · collegato dalla filigrana della foto", de: "Nr. {num} · verknüpft durch das Foto-Wasserzeichen" },
    rel_photo: { fr: "N° {num} · relié par la photo identique", en: "No. {num} · linked by the identical photo", es: "N.º {num} · vinculado por la foto idéntica", it: "N. {num} · collegato dalla foto identica", de: "Nr. {num} · verknüpft durch das gleiche Foto" },
    rel_annonce: { fr: "N° {num} · relié par l'annonce Vinted", en: "No. {num} · linked by the Vinted listing", es: "N.º {num} · vinculado por el anuncio de Vinted", it: "N. {num} · collegato dall'annuncio Vinted", de: "Nr. {num} · verknüpft durch die Vinted-Anzeige" },
    rel_reprise: { fr: "N° {num} · relié par la reprise du numéro", en: "No. {num} · linked by the number carried over", es: "N.º {num} · vinculado al conservar el número", it: "N. {num} · collegato riprendendo il numero", de: "Nr. {num} · verknüpft durch die übernommene Nummer" },
    rel_toi: { fr: "N° {num} · relié par toi", en: "No. {num} · linked by you", es: "N.º {num} · vinculado por ti", it: "N. {num} · collegato da te", de: "Nr. {num} · von dir verknüpft" },
    rel_email: { fr: "N° {num} · relié par l'e-mail de vente", en: "No. {num} · linked by the sale e-mail", es: "N.º {num} · vinculado por el correo de venta", it: "N. {num} · collegato dall'e-mail di vendita", de: "Nr. {num} · verknüpft durch die Verkaufs-E-Mail" },
    rel_reference: { fr: "N° {num} · relié par la référence VRM", en: "No. {num} · linked by the VRM reference", es: "N.º {num} · vinculado por la referencia VRM", it: "N. {num} · collegato dal riferimento VRM", de: "Nr. {num} · verknüpft durch die VRM-Referenz" },
    rel_ecrit: { fr: "N° {num} · relié par le N° écrit dans l'annonce", en: "No. {num} · linked by the No. written in the listing", es: "N.º {num} · vinculado por el N.º escrito en el anuncio", it: "N. {num} · collegato dal N. scritto nell'annuncio", de: "Nr. {num} · verknüpft durch die Nr. in der Anzeige" },
    rel_neuf: { fr: "N° {num} · nouveau numéro", en: "No. {num} · new number", es: "N.º {num} · número nuevo", it: "N. {num} · numero nuovo", de: "Nr. {num} · neue Nummer" },
    rel_numero: { fr: "N° {num}", en: "No. {num}", es: "N.º {num}", it: "N. {num}", de: "Nr. {num}" },
    rel_pasRelie: { fr: "N° pas encore relié", en: "No. not linked yet", es: "N.º aún no vinculado", it: "N. non ancora collegato", de: "Nr. noch nicht verknüpft" },
    rel_recharger: { fr: "Recharge la page pour confirmer", en: "Reload the page to confirm", es: "Recarga la página para confirmar", it: "Ricarica la pagina per confermare", de: "Lade die Seite neu, um zu bestätigen" },
    rel_maj: { fr: "Mets l'extension à jour", en: "Update the extension", es: "Actualiza la extensión", it: "Aggiorna l'estensione", de: "Aktualisiere die Erweiterung" },
    // 21 déc. (<lbc-tx-fond-regle> du fond) : une transaction Leboncoin relue seule, nommée (le titre reste dans ce navigateur).
    txlbc_vente: { fr: '1 nouvelle vente Leboncoin : {titre}, {e} €', en: '1 new Leboncoin sale: {titre}, €{e}', es: '1 venta nueva en Leboncoin: {titre}, {e} €', it: '1 nuova vendita Leboncoin: {titre}, {e} €', de: '1 neuer Leboncoin-Verkauf: {titre}, {e} €' },
    txlbc_vente_0: { fr: '1 nouvelle vente Leboncoin : {titre}', en: '1 new Leboncoin sale: {titre}', es: '1 venta nueva en Leboncoin: {titre}', it: '1 nuova vendita Leboncoin: {titre}', de: '1 neuer Leboncoin-Verkauf: {titre}' },
    txlbc_bordereau: { fr: 'Bordereau prêt : {titre}', en: 'Label ready: {titre}', es: 'Etiqueta lista: {titre}', it: 'Etichetta pronta: {titre}', de: 'Etikett bereit: {titre}' },
    txlbc_achat: { fr: 'Nouvel achat Leboncoin : {titre}', en: 'New Leboncoin purchase: {titre}', es: 'Compra nueva en Leboncoin: {titre}', it: 'Nuovo acquisto Leboncoin: {titre}', de: 'Neuer Leboncoin-Kauf: {titre}' },
    recharger_b: { fr: 'Recharger', en: 'Reload', es: 'Recargar', it: 'Ricarica', de: 'Neu laden' },
    ancienne_b: { fr: 'Voir l’ancienne', en: 'See the old one', es: 'Ver el antiguo', it: 'Vedi il vecchio', de: 'Alte ansehen' },
    k_ajoutes: { fr: ['1 achat ajouté', '{n} achats ajoutés'], en: ['1 purchase added', '{n} purchases added'], es: ['1 compra añadida', '{n} compras añadidas'], it: ['1 acquisto aggiunto', '{n} acquisti aggiunti'], de: ['1 Kauf hinzugefügt', '{n} Käufe hinzugefügt'] },
    k_prix: { fr: ['1 prix à vérifier', '{n} prix à vérifier'], en: ['1 price to check', '{n} prices to check'], es: ['1 precio por revisar', '{n} precios por revisar'], it: ['1 prezzo da verificare', '{n} prezzi da verificare'], de: ['1 Preis zu prüfen', '{n} Preise zu prüfen'] },
    tot_forme: { fr: '{o} : forme pas reconnue', en: '{o}: format not recognised', es: '{o}: formato no reconocido', it: '{o}: formato non riconosciuto', de: '{o}: Format nicht erkannt' },
    outil_garde: { fr: 'Pas encore dans VRM.', en: 'Not in VRM yet.', es: 'Aún no en VRM.', it: 'Non ancora in VRM.', de: 'Noch nicht in VRM.' },
    sorte_ventes: { fr: 'Vente', en: 'Sale', es: 'Venta', it: 'Vendita', de: 'Verkauf' },
    sorte_bordereaux: { fr: 'Bordereau', en: 'Label', es: 'Etiqueta', it: 'Etichetta', de: 'Etikett' },
    bord_capte: { fr: 'Bordereau capté', en: 'Label captured', es: 'Etiqueta capturada', it: 'Etichetta acquisita', de: 'Etikett erfasst' },
    bords_captes: { fr: '{n} bordereaux captés', en: '{n} labels captured', es: '{n} etiquetas capturadas', it: '{n} etichette acquisite', de: '{n} Etiketten erfasst' },
    sorte_achats: { fr: 'Achat', en: 'Purchase', es: 'Compra', it: 'Acquisto', de: 'Kauf' },
    // 29 déc. (<robot-bilan-regle>) : le bilan d'une lecture de Vinted, dit par le robot (plus de carte en bas à droite).
    bl_annonces: { fr: ['+{n} annonce', '+{n} annonces'], en: ['+{n} listing', '+{n} listings'], es: ['+{n} anuncio', '+{n} anuncios'], it: ['+{n} annuncio', '+{n} annunci'], de: ['+{n} Anzeige', '+{n} Anzeigen'] },
    bl_ventes: { fr: ['+{n} vente', '+{n} ventes'], en: ['+{n} sale', '+{n} sales'], es: ['+{n} venta', '+{n} ventas'], it: ['+{n} vendita', '+{n} vendite'], de: ['+{n} Verkauf', '+{n} Verkäufe'] },
    bl_achats: { fr: ['+{n} achat', '+{n} achats'], en: ['+{n} purchase', '+{n} purchases'], es: ['+{n} compra', '+{n} compras'], it: ['+{n} acquisto', '+{n} acquisti'], de: ['+{n} Kauf', '+{n} Käufe'] },
    bl_dans: { fr: '{x} dans VRM', en: '{x} in VRM', es: '{x} en VRM', it: '{x} in VRM', de: '{x} in VRM' },
    bl_voir: { fr: 'Voir dans VRM', en: 'View in VRM', es: 'Ver en VRM', it: 'Vedi in VRM', de: 'In VRM ansehen' },
    bravo: { fr: 'Bravo, {x} !', en: 'Nice, {x}!', es: '¡Bien, {x}!', it: 'Ottimo, {x}!', de: 'Super, {x}!' },
    envoie: { fr: 'Je l’envoie à VRM…', en: 'Sending it to VRM…', es: 'Lo envío a VRM…', it: 'Lo invio a VRM…', de: 'Ich sende es an VRM…' },
    // 5.700 (18 déc., `kopsrequetes`) : les TOTAUX dans VRM pour l'outil, après chaque écriture acceptée (« — » = pas su).
    tot_lu: { fr: 'Lu dans {o} : {c} comptes · {m} conversations · {a} achats', en: 'Read in {o}: {c} accounts · {m} conversations · {a} purchases', es: 'Leído en {o}: {c} cuentas · {m} conversaciones · {a} compras', it: 'Letto in {o}: {c} account · {m} conversazioni · {a} acquisti', de: 'In {o} gelesen: {c} Konten · {m} Unterhaltungen · {a} Käufe' },
    reste: { fr: 'À lire : {f}.', en: 'To read: {f}.', es: 'Por leer: {f}.', it: 'Da leggere: {f}.', de: 'Zu lesen: {f}.' },
    ouvrir: { fr: 'Ouvrir', en: 'Open', es: 'Abrir', it: 'Apri', de: 'Öffnen' },
    robot: { fr: 'Le robot VRM', en: 'The VRM robot', es: 'El robot de VRM', it: 'Il robot VRM', de: 'Der VRM-Roboter' },
    f_ventes: { fr: 'Ventes', en: 'Sales', es: 'Ventas', it: 'Vendite', de: 'Verkäufe' },
    f_achats: { fr: 'Achats', en: 'Purchases', es: 'Compras', it: 'Acquisti', de: 'Käufe' },
    f_messages: { fr: 'Messages', en: 'Messages', es: 'Mensajes', it: 'Messaggi', de: 'Nachrichten' },
    f_annonces: { fr: 'Annonces', en: 'Listings', es: 'Anuncios', it: 'Annunci', de: 'Anzeigen' },
    // Les sortes, au singulier et au pluriel (« 1 vente captée », « 3 ventes captées »).
    ventes: { fr: ['{n} vente captée', '{n} ventes captées'], en: ['{n} sale picked up', '{n} sales picked up'], es: ['{n} venta captada', '{n} ventas captadas'], it: ['{n} vendita rilevata', '{n} vendite rilevate'], de: ['{n} Verkauf erfasst', '{n} Verkäufe erfasst'] },
    achats: { fr: ['{n} achat capté', '{n} achats captés'], en: ['{n} purchase picked up', '{n} purchases picked up'], es: ['{n} compra captada', '{n} compras captadas'], it: ['{n} acquisto rilevato', '{n} acquisti rilevati'], de: ['{n} Kauf erfasst', '{n} Käufe erfasst'] },
    messages: { fr: ['{n} nouveau message', '{n} nouveaux messages'], en: ['{n} new message', '{n} new messages'], es: ['{n} mensaje nuevo', '{n} mensajes nuevos'], it: ['{n} nuovo messaggio', '{n} nuovi messaggi'], de: ['{n} neue Nachricht', '{n} neue Nachrichten'] },
    offres: { fr: ['{n} offre reçue', '{n} offres reçues'], en: ['{n} offer received', '{n} offers received'], es: ['{n} oferta recibida', '{n} ofertas recibidas'], it: ['{n} offerta ricevuta', '{n} offerte ricevute'], de: ['{n} Angebot erhalten', '{n} Angebote erhalten'] },
    annonces: { fr: ['{n} annonce lue', '{n} annonces lues'], en: ['{n} listing read', '{n} listings read'], es: ['{n} anuncio leído', '{n} anuncios leídos'], it: ['{n} annuncio letto', '{n} annunci letti'], de: ['{n} Anzeige gelesen', '{n} Anzeigen gelesen'] },
    bordereaux: { fr: ['{n} bordereau récupéré', '{n} bordereaux récupérés'], en: ['{n} label fetched', '{n} labels fetched'], es: ['{n} etiqueta obtenida', '{n} etiquetas obtenidas'], it: ['{n} etichetta recuperata', '{n} etichette recuperate'], de: ['{n} Etikett geholt', '{n} Etiketten geholt'] },
    codes: { fr: ['{n} code de retrait', '{n} codes de retrait'], en: ['{n} pickup code', '{n} pickup codes'], es: ['{n} código de recogida', '{n} códigos de recogida'], it: ['{n} codice di ritiro', '{n} codici di ritiro'], de: ['{n} Abholcode', '{n} Abholcodes'] },
    versements: { fr: ['{n} versement daté', '{n} versements datés'], en: ['{n} payout dated', '{n} payouts dated'], es: ['{n} pago fechado', '{n} pagos fechados'], it: ['{n} pagamento datato', '{n} pagamenti datati'], de: ['{n} Auszahlung datiert', '{n} Auszahlungen datiert'] },
    numerotes: { fr: ['{n} numéro donné', '{n} numéros donnés'], en: ['{n} number given', '{n} numbers given'], es: ['{n} número asignado', '{n} números asignados'], it: ['{n} numero assegnato', '{n} numeri assegnati'], de: ['{n} Nummer vergeben', '{n} Nummern vergeben'] },
    // 5.621 (`robotlu`) : CE QUE CHAQUE LECTURE A ÉCRIT dans VRM (les nombres de l'écriture ; « (+—) » = nouveaux pas sus).
    // 20 déc. (`robotdiff`) : rien n'a changé — dit au plus une fois par visite du compte (le fond en décide).
    lu_ventes: { fr: ['{n} vente', '{n} ventes'], en: ['{n} sale', '{n} sales'], es: ['{n} venta', '{n} ventas'], it: ['{n} vendita', '{n} vendite'], de: ['{n} Verkauf', '{n} Verkäufe'] },
    lu_achats: { fr: ['{n} achat', '{n} achats'], en: ['{n} purchase', '{n} purchases'], es: ['{n} compra', '{n} compras'], it: ['{n} acquisto', '{n} acquisti'], de: ['{n} Kauf', '{n} Käufe'] },
    lu_annonces: { fr: ['{n} annonce', '{n} annonces'], en: ['{n} listing', '{n} listings'], es: ['{n} anuncio', '{n} anuncios'], it: ['{n} annuncio', '{n} annunci'], de: ['{n} Anzeige', '{n} Anzeigen'] },
    lu_messages: { fr: ['{n} message', '{n} messages'], en: ['{n} message', '{n} messages'], es: ['{n} mensaje', '{n} mensajes'], it: ['{n} messaggio', '{n} messaggi'], de: ['{n} Nachricht', '{n} Nachrichten'] },
    lu_offres: { fr: ['{n} offre', '{n} offres'], en: ['{n} offer', '{n} offers'], es: ['{n} oferta', '{n} ofertas'], it: ['{n} offerta', '{n} offerte'], de: ['{n} Angebot', '{n} Angebote'] },
    // 20 déc. (Julien : « ça s'appelle pas des favoris, c'est des personnes intéressées ») : le mot de Vestiaire.
    lu_aimes: { fr: ['{n} personne intéressée', '{n} personnes intéressées'], en: ['{n} interested person', '{n} interested people'], es: ['{n} persona interesada', '{n} personas interesadas'], it: ['{n} persona interessata', '{n} persone interessate'], de: ['{n} interessierte Person', '{n} interessierte Personen'] },
    avis_cloche_reapprise: { fr: 'Vestiaire a changé sa cloche : adresse réapprise.', en: 'Vestiaire changed its notifications: address relearned.', es: 'Vestiaire cambió sus notificaciones: dirección reaprendida.', it: 'Vestiaire ha cambiato le notifiche: indirizzo riappreso.', de: 'Vestiaire hat die Mitteilungen geändert: Adresse neu gelernt.' },
    avis_cloche_illisible: { fr: 'Cloche Vestiaire illisible : ouvre-la une fois.', en: 'Vestiaire notifications unreadable: open them once.', es: 'Notificaciones de Vestiaire ilegibles: ábrelas una vez.', it: 'Notifiche Vestiaire illeggibili: aprile una volta.', de: 'Vestiaire-Mitteilungen unlesbar: einmal öffnen.' },
    lu_bordereaux: { fr: ['{n} bordereau', '{n} bordereaux'], en: ['{n} label', '{n} labels'], es: ['{n} etiqueta', '{n} etiquetas'], it: ['{n} etichetta', '{n} etichette'], de: ['{n} Etikett', '{n} Etiketten'] },
    lu_codes: { fr: ['{n} code de retrait', '{n} codes de retrait'], en: ['{n} pickup code', '{n} pickup codes'], es: ['{n} código de recogida', '{n} códigos de recogida'], it: ['{n} codice di ritiro', '{n} codici di ritiro'], de: ['{n} Abholcode', '{n} Abholcodes'] },
    lu_versements: { fr: ['{n} versement', '{n} versements'], en: ['{n} payout', '{n} payouts'], es: ['{n} pago', '{n} pagos'], it: ['{n} pagamento', '{n} pagamenti'], de: ['{n} Auszahlung', '{n} Auszahlungen'] },
    lu_numerotes: { fr: ['{n} numéro', '{n} numéros'], en: ['{n} number', '{n} numbers'], es: ['{n} número', '{n} números'], it: ['{n} numero', '{n} numeri'], de: ['{n} Nummer', '{n} Nummern'] },
    // 5.656 (`publierpret`) : le robot qui DEMANDE avant de publier ce qui a été préparé pour CE compte.
    pub_q: { fr: ['1 article attend ce compte. Je le publie ?', '{n} articles attendent ce compte. Je les publie ?'], en: ['1 item is waiting for this account. Shall I publish it?', '{n} items are waiting for this account. Shall I publish them?'], es: ['1 artículo espera esta cuenta. ¿Lo publico?', '{n} artículos esperan esta cuenta. ¿Los publico?'], it: ['1 articolo aspetta questo account. Lo pubblico?', '{n} articoli aspettano questo account. Li pubblico?'], de: ['1 Artikel wartet auf dieses Konto. Soll ich ihn veröffentlichen?', '{n} Artikel warten auf dieses Konto. Soll ich sie veröffentlichen?'] },
    pub_tard: { fr: 'Plus tard', en: 'Later', es: 'Más tarde', it: 'Più tardi', de: 'Später' },
    pub_voir: { fr: 'Voir', en: 'See', es: 'Ver', it: 'Vedi', de: 'Ansehen' },
    pub_replier: { fr: 'Replier', en: 'Hide', es: 'Ocultar', it: 'Chiudi', de: 'Einklappen' },
    pub_oui_tout: { fr: 'Publier tout', en: 'Publish all', es: 'Publicar todo', it: 'Pubblica tutto', de: 'Alle veröffentlichen' },   // (27 déc.) tous cochés
    pub_oui_n: { fr: 'Publier {k}', en: 'Publish {k}', es: 'Publicar {k}', it: 'Pubblica {k}', de: '{k} veröffentlichen' },
    pub_aucun: { fr: 'Coche au moins un article.', en: 'Tick at least one item.', es: 'Marca al menos un artículo.', it: 'Seleziona almeno un articolo.', de: 'Wähle mindestens einen Artikel.' },
    pub_reste: { fr: ['1 autre reste en attente.', '{n} autres restent en attente.'], en: ['1 more stays on hold.', '{n} more stay on hold.'], es: ['1 más queda en espera.', '{n} más quedan en espera.'], it: ['1 altro resta in attesa.', 'Altri {n} restano in attesa.'], de: ['1 weiterer bleibt wartend.', '{n} weitere bleiben wartend.'] },
    pub_liste: { fr: 'Articles prêts', en: 'Ready items', es: 'Artículos listos', it: 'Articoli pronti', de: 'Bereite Artikel' },
    pub_num: { fr: 'N° {num}', en: 'No. {num}', es: 'N.º {num}', it: 'N. {num}', de: 'Nr. {num}' },
    pub_tard_ok: { fr: 'D’accord. Je redemanderai à la prochaine ouverture.', en: 'OK. I’ll ask again next time you open it.', es: 'De acuerdo. Volveré a preguntar la próxima vez.', it: 'D’accordo. Lo richiederò alla prossima apertura.', de: 'Okay. Ich frage beim nächsten Öffnen wieder.' },
    pub_parti: { fr: ['C’est parti : je publie l’article.', 'C’est parti : je les publie un par un.'], en: ['Here we go: publishing it.', 'Here we go: one at a time.'], es: ['Vamos: lo publico.', 'Vamos: uno por uno.'], it: ['Si parte: lo pubblico.', 'Si parte: uno alla volta.'], de: ['Los geht’s: ich veröffentliche ihn.', 'Los geht’s: einer nach dem anderen.'] },
    pub_ko: { fr: 'Pas parti : VRM n’a pas répondu. Réessaie.', en: 'Not sent: VRM didn’t answer. Try again.', es: 'No enviado: VRM no respondió. Reinténtalo.', it: 'Non partito: VRM non ha risposto. Riprova.', de: 'Nicht gesendet: VRM hat nicht geantwortet. Erneut versuchen.' },
    pub_cours: { fr: 'Je publie N° {num}…', en: 'Publishing No. {num}…', es: 'Publico N.º {num}…', it: 'Pubblico N. {num}…', de: 'Ich veröffentliche Nr. {num}…' },
    pub_en_ligne: { fr: '{k}/{n} en ligne · N° {num}', en: '{k}/{n} online · No. {num}', es: '{k}/{n} en línea · N.º {num}', it: '{k}/{n} online · N. {num}', de: '{k}/{n} online · Nr. {num}' },
    pub_suivante: { fr: '{k}/{n} en ligne · prochain dans {m}\u00a0min', en: '{k}/{n} online · next in {m}\u00a0min', es: '{k}/{n} en línea · siguiente en {m}\u00a0min', it: '{k}/{n} online · prossimo tra {m}\u00a0min', de: '{k}/{n} online · nächster in {m}\u00a0Min.' },
    pub_pause: { fr: 'Pause', en: 'Pause', es: 'Pausa', it: 'Pausa', de: 'Pause' },
    pub_reprendre: { fr: 'Reprendre', en: 'Resume', es: 'Reanudar', it: 'Riprendi', de: 'Fortsetzen' },
    pub_arreter: { fr: 'Arrêter', en: 'Stop', es: 'Detener', it: 'Ferma', de: 'Stoppen' },
    pub_en_pause: { fr: '{k}/{n} en ligne · en pause.', en: '{k}/{n} online · paused.', es: '{k}/{n} en línea · en pausa.', it: '{k}/{n} online · in pausa.', de: '{k}/{n} online · pausiert.' },
    pub_arrete: { fr: ['Arrêté. 1 article attend ton accord.', 'Arrêté. {a} articles attendent ton accord.'], en: ['Stopped. 1 item awaits your OK.', 'Stopped. {a} items await your OK.'], es: ['Detenido. 1 artículo espera tu visto bueno.', 'Detenido. {a} artículos esperan tu visto bueno.'], it: ['Fermato. 1 articolo attende il tuo ok.', 'Fermato. {a} articoli attendono il tuo ok.'], de: ['Gestoppt. 1 Artikel wartet auf dein OK.', 'Gestoppt. {a} Artikel warten auf dein OK.'] },
    pub_arrete0: { fr: 'Arrêté. Rien d’autre ne part.', en: 'Stopped. Nothing else goes out.', es: 'Detenido. Nada más sale.', it: 'Fermato. Nient’altro parte.', de: 'Gestoppt. Nichts weiter geht raus.' },
    pub_attendent: { fr: ['1 autre attend un champ.', '{n} autres attendent un champ.'], en: ['1 more needs a field.', '{n} more need a field.'], es: ['1 más espera un campo.', '{n} más esperan un campo.'], it: ['1 altro attende un campo.', 'Altri {n} attendono un campo.'], de: ['1 weiterer braucht ein Feld.', '{n} weitere brauchen ein Feld.'] },
    pub_attendent0: { fr: '{n} articles attendent un champ.', en: '{n} items need a field.', es: '{n} artículos esperan un campo.', it: '{n} articoli attendono un campo.', de: '{n} Artikel brauchen ein Feld.' },
    pub_manque: { fr: 'N° {num} : il manque {l}.', en: 'No. {num}: {l} is missing.', es: 'N.º {num}: falta {l}.', it: 'N. {num}: manca {l}.', de: 'Nr. {num}: {l} fehlt.' },
    pub_completer: { fr: 'Compléter', en: 'Complete', es: 'Completar', it: 'Completa', de: 'Ergänzen' },
    pub_brouillon: { fr: 'N° {num} en brouillon · relis-le sur Vinted', en: 'No. {num} is a draft · check it on Vinted', es: 'N.º {num} en borrador · revísalo en Vinted', it: 'N. {num} in bozza · ricontrollala su Vinted', de: 'Nr. {num} als Entwurf · auf Vinted prüfen' },
    pub_relire: { fr: 'Relire', en: 'Check', es: 'Revisar', it: 'Rivedi', de: 'Prüfen' },
    pub_mettre: { fr: 'Mettre en ligne', en: 'Put online', es: 'Poner en línea', it: 'Metti online', de: 'Online stellen' },
    pub_mis: { fr: 'N° {num} en ligne, vu sur Vinted.', en: 'No. {num} online, seen on Vinted.', es: 'N.º {num} en línea, visto en Vinted.', it: 'N. {num} online, visto su Vinted.', de: 'Nr. {num} online, auf Vinted gesehen.' },
    pub_pas_mis: { fr: 'Pas mis en ligne : {r}', en: 'Not put online: {r}', es: 'No puesto en línea: {r}', it: 'Non messo online: {r}', de: 'Nicht online gestellt: {r}' },
    pub_arret: { fr: 'N° {num} pas publié : {r}', en: 'No. {num} not published: {r}', es: 'N.º {num} no publicado: {r}', it: 'N. {num} non pubblicato: {r}', de: 'Nr. {num} nicht veröffentlicht: {r}' },
    pub_arret_court: { fr: 'il reste un geste dans VRM', en: 'one step left in VRM', es: 'queda un paso en VRM', it: 'resta un gesto in VRM', de: 'ein Schritt in VRM offen' },
    pub_attend_court: { fr: 'N° {num} attend : regarde dans VRM.', en: 'No. {num} waits: check in VRM.', es: 'N.º {num} espera: mira en VRM.', it: 'N. {num} attende: guarda in VRM.', de: 'Nr. {num} wartet: sieh in VRM nach.' },
    r_relue: { fr: 'issue pas relue : regarde tes annonces', en: 'result not confirmed: check your listings', es: 'resultado no confirmado: mira tus anuncios', it: 'esito non verificato: guarda i tuoi annunci', de: 'Ergebnis nicht bestätigt: sieh deine Anzeigen an' },
    r_attente: { fr: 'l’article n’est plus en attente', en: 'the item is no longer waiting', es: 'el artículo ya no está en espera', it: 'l’articolo non è più in attesa', de: 'der Artikel wartet nicht mehr' },
    r_autre: { fr: 'un autre dépôt tournait, ça repartira', en: 'another posting was running, it will retry', es: 'otra publicación estaba en curso, se reintentará', it: 'un’altra pubblicazione era in corso, ripartirà', de: 'eine andere Veröffentlichung lief, es geht später weiter' },
    r_incomplete: { fr: 'article incomplet pour ce site', en: 'item incomplete for this site', es: 'artículo incompleto para este sitio', it: 'articolo incompleto per questo sito', de: 'Angaben für diese Seite unvollständig' },
    r_brouillon: { fr: 'déjà en brouillon sur Vinted', en: 'already a draft on Vinted', es: 'ya es un borrador en Vinted', it: 'già in bozza su Vinted', de: 'schon ein Entwurf auf Vinted' },
    r_chrome: { fr: 'Chrome a arrêté l’extension : regarde tes annonces', en: 'Chrome stopped the extension: check your listings', es: 'Chrome detuvo la extensión: mira tus anuncios', it: 'Chrome ha fermato l’estensione: guarda i tuoi annunci', de: 'Chrome hat die Erweiterung gestoppt: sieh deine Anzeigen an' },
    r_vendue: { fr: 'l’article est vendu', en: 'the item is sold', es: 'el artículo está vendido', it: 'l’articolo è venduto', de: 'der Artikel ist verkauft' },
    pub_attend: { fr: 'N° {num} attend : {r}', en: 'No. {num} waits: {r}', es: 'N.º {num} espera: {r}', it: 'N. {num} attende: {r}', de: 'Nr. {num} wartet: {r}' },
    pub_fini: { fr: ['Fini : {k} en ligne.', 'Fini : {k} sur {n} en ligne.'], en: ['Done: {k} online.', 'Done: {k} of {n} online.'], es: ['Listo: {k} en línea.', 'Listo: {k} de {n} en línea.'], it: ['Fatto: {k} online.', 'Fatto: {k} su {n} online.'], de: ['Fertig: {k} online.', 'Fertig: {k} von {n} online.'] },
    pub_fini_revoir: { fr: 'Fini : {k} sur {n} en ligne · {a} à revoir.', en: 'Done: {k} of {n} online · {a} to check.', es: 'Listo: {k} de {n} en línea · {a} por revisar.', it: 'Fatto: {k} su {n} online · {a} da rivedere.', de: 'Fertig: {k} von {n} online · {a} zu prüfen.' },
    pub_reprend: { fr: 'Je reprends : {k}/{n} en ligne.', en: 'Picking up: {k}/{n} online.', es: 'Sigo: {k}/{n} en línea.', it: 'Riprendo: {k}/{n} online.', de: 'Weiter: {k}/{n} online.' },
    pub_ouvrir_vrm: { fr: 'Ouvrir VRM', en: 'Open VRM', es: 'Abrir VRM', it: 'Apri VRM', de: 'VRM öffnen' },
    // Les bandeaux (ce que l'extension a FAIT).
    // 5.613 : l'extension plus ancienne que celle servie (installée à la main) — « Mettre à jour » + le pas à pas en 3 lignes.
    maj: { fr: 'Version {v} disponible.', en: 'Version {v} is out.', es: 'Versión {v} disponible.', it: 'Versione {v} disponibile.', de: 'Version {v} verfügbar.' },
    maj_depassee: { fr: 'Je suis dépassé : mets-moi à jour.', en: 'I’m out of date: update me.', es: 'Estoy desfasado: actualízame.', it: 'Sono superato: aggiornami.', de: 'Ich bin veraltet: aktualisiere mich.' },
    maj_b: { fr: 'Mettre à jour', en: 'Update', es: 'Actualizar', it: 'Aggiorna', de: 'Aktualisieren' },
    maj_c1: { fr: '1. Ouvre le fichier : il se dézippe.', en: '1. Open the file: it unzips.', es: '1. Abre el archivo: se descomprime.', it: '1. Apri il file: si decomprime.', de: '1. Öffne die Datei: sie wird entpackt.' },
    maj_c2: { fr: '2. Remplace l’ancien dossier VRM.', en: '2. Replace the old VRM folder.', es: '2. Sustituye la carpeta VRM antigua.', it: '2. Sostituisci la vecchia cartella VRM.', de: '2. Ersetze den alten VRM-Ordner.' },
    maj_c3: { fr: '3. chrome://extensions → ⟳ sur VRM.', en: '3. chrome://extensions → ⟳ on VRM.', es: '3. chrome://extensions → ⟳ en VRM.', it: '3. chrome://extensions → ⟳ su VRM.', de: '3. chrome://extensions → ⟳ bei VRM.' },
    maj_o1: { fr: '1. Touche « Mettre à jour ».', en: '1. Tap “Update”.', es: '1. Toca «Actualizar».', it: '1. Tocca «Aggiorna».', de: '1. Tippe auf „Aktualisieren“.' },
    maj_o2: { fr: '2. Fichiers : touche le zip, puis Orion → Extensions → + → le dossier VRM-Orion.', en: '2. Files: tap the zip, then Orion → Extensions → + → the VRM-Orion folder.', es: '2. Archivos: toca el zip, luego Orion → Extensiones → + → la carpeta VRM-Orion.', it: '2. File: tocca lo zip, poi Orion → Estensioni → + → la cartella VRM-Orion.', de: '2. Dateien: Tippe auf das ZIP, dann Orion → Erweiterungen → + → den Ordner VRM-Orion.' },
    maj_o3: { fr: '3. Recharge cette page.', en: '3. Reload this page.', es: '3. Recarga esta página.', it: '3. Ricarica questa pagina.', de: '3. Lade diese Seite neu.' },
    b_fait: { fr: 'Fait', en: 'Done', es: 'Hecho', it: 'Fatto', de: 'Erledigt' },
    b_fait_l: { fr: 'Action de VRM faite.', en: 'VRM action done.', es: 'Acción de VRM hecha.', it: 'Azione VRM fatta.', de: 'VRM-Aktion erledigt.' },
    b_pas_fait: { fr: 'Pas fait', en: 'Not done', es: 'No hecho', it: 'Non fatto', de: 'Nicht erledigt' },
    // (28 déc., Julien : « quand je clique sur la croix, ça ne veut pas s'enlever, et pareil sur Réessayer ») — le retour d'un échec.
    rc_encours: { fr: 'En cours…', en: 'In progress…', es: 'En curso…', it: 'In corso…', de: 'Läuft…' },
    rc_pas_relance: { fr: 'Pas relancé.', en: 'Not restarted.', es: 'No relanzado.', it: 'Non rilanciato.', de: 'Nicht neu gestartet.' },
    rc_encore: { fr: 'Relancé, encore refusé.', en: 'Restarted, refused again.', es: 'Relanzado, rechazado otra vez.', it: 'Rilanciato, rifiutato di nuovo.', de: 'Neu gestartet, erneut abgelehnt.' },
    b_pas_fait_l: { fr: 'Action de VRM pas partie.', en: 'VRM action not sent.', es: 'Acción de VRM no enviada.', it: 'Azione VRM non partita.', de: 'VRM-Aktion nicht gesendet.' },
  };
  const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay', kops: 'Kops', souk: 'Souk' };
  // « Le robot parle » : tout · essentiel (ventes, achats, messages, et ce qu'il range sur Kops — PAR DÉFAUT) · ventes · non.
  const REGLAGES = ['tout', 'essentiel', 'ventes', 'non'];
  const ESSENTIEL = new Set(['ventes', 'bordereaux', 'achats', 'messages']);   // 5.619 : les bordereaux envoyés à VRM aussi (Julien, 11 déc.)
  const ORDRE = ['ventes', 'achats', 'messages', 'offres', 'codes', 'bordereaux', 'versements', 'annonces', 'numerotes'];
  const langue = () => { try { const l = window.VRM_UI && window.VRM_UI.langue && window.VRM_UI.langue(); if (['fr', 'en', 'es', 'it', 'de'].includes(l)) return l; } catch (_) {} const l = String(navigator.language || 'fr').slice(0, 2); return ['fr', 'en', 'es', 'it', 'de'].includes(l) ? l : 'fr'; };
  const T = (k, v) => { const m = MOTS[k] || {}; let t = m[langue()] || m.fr || k; if (Array.isArray(t)) t = t[Number(v && v.n) > 1 ? 1 : 0]; for (const x of Object.keys(v || {})) t = t.split('{' + x + '}').join(String(v[x])); return t; };
  // 5.656 : la raison d'un arrêt vient du fond, en français. Dans une autre langue, on la DIT traduite (les raisons connues)
  //  ou pas du tout (la phrase courte de repli) — jamais du français au milieu d'une autre langue.
  const RAISONS = [[/pas pu être relue/i, 'r_relue'], [/plus « en attente »|n’est plus en attente/i, 'r_attente'], [/autre dépôt tournait/i, 'r_autre'], [/incompl|il manque/i, 'r_incomplete'],
    [/déjà son brouillon/i, 'r_brouillon'], [/Chrome a arrêté/i, 'r_chrome'], [/^vendue|vendue/i, 'r_vendue']];
  const raisonDite = (r, max) => { const t = String(r || '').replace(/\s*—.*$/, '').trim(); if (!t) return ''; if (langue() === 'fr') return t.slice(0, max); const k = RAISONS.find(([re]) => re.test(String(r))); return k ? T(k[1]) : ''; };
  const euros = (x) => { try { return Number(x).toLocaleString(({ fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' })[langue()], { style: 'currency', currency: 'EUR', maximumFractionDigits: Number(x) % 1 ? 2 : 0 }); } catch (_) { return x + ' €'; } };
  const reduit = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const envoyer = (action, extra) => new Promise((ok) => { try { chrome.runtime.sendMessage(Object.assign({ from: 'vrm-capte', action }, extra || {}), (r) => { void chrome.runtime.lastError; ok(r || null); }); } catch (_) { ok(null); } });

  // ── LE DESSIN (ombre fermée ; l'hôte ne prend aucun clic) ─────────────────────────────────────────────────────────────
  const hote = document.createElement('vrm-robot');
  hote.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483600;pointer-events:none;';
  const ombre = hote.attachShadow({ mode: 'closed' });
  const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
  ombre.innerHTML = `<style>
    :host{all:initial}
    [hidden]{display:none!important}
    *{box-sizing:border-box;font-family:Inter,-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
    .coin{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));display:flex;align-items:flex-end;gap:10px;pointer-events:none}
    .bot{pointer-events:auto;position:relative;width:30px;height:30px;background:transparent;cursor:pointer;border:0;padding:0;transition:width 320ms ${EASE},height 320ms ${EASE};flex:none;filter:drop-shadow(0 6px 14px rgba(0,0,0,.28))}
    .bot::before{content:"";position:absolute;inset:-8px}
    .tete{width:100%;height:100%;display:block;overflow:visible}
    .coin[data-parle] .bot,.coin[data-reveil] .bot{width:48px;height:48px}
    .yeux{transform-box:fill-box;transform-origin:50% 50%;transition:transform 260ms ${EASE},opacity 160ms ease}
    .oeil{transform-box:fill-box;transform-origin:50% 50%;animation:cligne 5.2s 1.4s infinite}
    @keyframes cligne{0%,94%,100%{transform:scaleY(1)}96.5%{transform:scaleY(.1)}}
    .joie{opacity:0;transition:opacity 160ms ease}
    .coin[data-humeur="regarde"] .yeux{transform:translate(2.5px,-1px)}
    .coin[data-humeur="content"] .yeux{opacity:0}
    .coin[data-humeur="content"] .joie{opacity:1}
    .coin[data-humeur="souci"] .yeux{transform:scaleY(.45)}.coin[data-humeur="souci"] .oeil{animation:none}
    .coin[data-humeur="doute"] .yeux{opacity:.38}.coin[data-humeur="doute"] .oeil{animation:none}
    .antenne{transform-box:fill-box;transform-origin:50% 100%}
    .bulle{pointer-events:auto;max-width:min(300px,calc(100vw - 150px));background:#0B0B0D;color:#F5F5F7;border-radius:20px 20px 20px 6px;padding:12px 14px;box-shadow:0 0 0 1px rgba(255,255,255,.10),0 12px 32px rgba(0,0,0,.30);opacity:0;transform:translateY(6px) scale(.97);transform-origin:0 100%;transition:opacity 220ms ease,transform 260ms ${EASE};visibility:hidden}
    .coin[data-parle] .bulle{opacity:1;transform:none;visibility:visible}
    .bulle{position:relative}.fermer{display:none;position:absolute;z-index:5;top:0;right:0;width:44px;height:44px;border:0;background:none;color:#8E8E95;font:400 22px/44px -apple-system,Helvetica,Arial,sans-serif;cursor:pointer;padding:0;border-radius:22px}
    .fermer:hover{color:#F5F5F7}.fermer:focus-visible{outline:2px solid #F5F5F7;outline-offset:-4px}
    /* 30 déc. <croix-bulle-regle> (Julien : « quand je clique sur la croix du robot, quand il parle, ça veut pas quitter son message »)
       — la « × » est sur CHAQUE bulle qui parle, 44 px, et elle ne bouge plus pendant qu'il tape (la phrase entière tient sa place
       dès la 1re lettre, la coche aussi) ; son toucher fait partir la bulle (fondu + glissé, 200 ms) et la même phrase ne revient pas. */
    .coin[data-parle] .fermer{display:block}.coin[data-parle] .bulle{padding-right:40px}
    .dit[data-reste]::after{content:attr(data-reste);color:transparent}
    .coin:not([data-parle]) .bulle{pointer-events:none}
    .coin[data-part] .bulle{opacity:0;transform:translateY(8px) scale(.97);pointer-events:none;transition:opacity 180ms ease,transform 200ms ${EASE}}
    @media (prefers-reduced-motion: reduce){.coin[data-part] .bulle{transform:none}}
    .dit{font-size:14px;line-height:1.4;font-weight:500;letter-spacing:-.005em;min-height:20px}
    .fiches{position:relative;margin-top:10px;padding-bottom:0}
    .fiches[data-pile="2"]{padding-bottom:6px}.fiches[data-pile="3"]{padding-bottom:12px}
    .fiche{position:relative;z-index:3;display:flex;align-items:center;gap:10px;padding:7px 10px 7px 7px;border-radius:16px;background:#17171A;box-shadow:0 0 0 1px rgba(255,255,255,.06)}
    .fiche.dessous{position:absolute;left:0;right:0;top:0;bottom:0;z-index:2;transform:translateY(6px) scale(.96);opacity:.7}
    .fiche.dessous>*{visibility:hidden}
    .fiche.dessous+.fiche.dessous{z-index:1;transform:translateY(12px) scale(.92);opacity:.45}
    .fiche img,.fiche .ph{width:46px;height:46px;border-radius:11px;object-fit:cover;background:#202024;flex:none}.fiche .ph{display:block;background:#202024 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 16c2-.3 4-1.6 5.3-3.6.6-1 1.9-1.3 2.9-.7l1.5 1c1.3.8 3 1.3 5 1.3 1 0 1.8.7 1.8 1.6V17H3z'/%3E%3Cpath d='M3 17v1.5h18V17'/%3E%3C/svg%3E") center/26px no-repeat}
    .fiche .txt{display:flex;flex-direction:column;min-width:0;gap:1px}
    .fiche .sur{display:flex;align-items:center;gap:5px;font-size:12px;color:#8E8E95;font-weight:500}
    .fiche .sur svg{width:12px;height:12px;display:block}
    .fiche .sur i{display:inline-grid;font-style:normal}
    .fiche .sur i[data-site="vinted"]{color:#2FB4BE}.fiche .sur i[data-site="leboncoin"]{color:#F5F5F7}.fiche .sur i[data-site="vestiaire"]{color:#F5F5F7}
    .fiche b{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:170px}
    .fiche small{font-size:14px;color:#F5F5F7;font-weight:600;font-variant-numeric:tabular-nums}
    .fiche .nb{position:absolute;top:-7px;right:-7px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#F5F5F7;color:#000;font-size:12px;font-weight:700;display:grid;place-items:center}
    .acts{display:flex;gap:8px;margin-top:10px}
    .act{min-height:44px;padding:0 16px;border:0;border-radius:12px;background:#F5F5F7;color:#000;font-size:14px;font-weight:600;cursor:pointer;transition:transform 160ms cubic-bezier(0.23,1,0.32,1)}
    .act:active{ filter: brightness(.94) }
    .gestes.rj{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}.gestes.rj .act{flex:1 1 120px}.gestes.rj p{flex:1 1 100%;margin:4px 0 0}.crc{display:flex;flex-direction:column;min-width:0;flex:1}
    .act.sec{background:#202024;color:#F5F5F7;box-shadow:0 0 0 1px rgba(255,255,255,.12)}
    .act:disabled{opacity:.55;cursor:default}
    .acts{flex-wrap:wrap}
    /* 29 déc. (<robot-bilan-regle>) : « Voir dans VRM », un LIEN discret dans la bulle (pas un bouton plein) ; 44 px au doigt. */
    .lien{display:inline-flex;align-items:center;gap:6px;min-height:44px;margin:-6px 0 -10px;padding:0;color:#F5F5F7;font-size:13px;font-weight:600;text-decoration:underline;text-decoration-color:rgba(245,245,247,.4);text-underline-offset:3px;cursor:pointer}
    .lien:hover{text-decoration-color:#F5F5F7}.lien:focus-visible{outline:2px solid #F5F5F7;outline-offset:2px;border-radius:4px}
    .lien svg{width:12px;height:12px;flex:none}
    /* 5.656 : la liste qui se déroule sur place (une case par article, toutes cochées ; il décoche ce qu'il ne veut pas). */
    .coin[data-liste] .bulle{max-width:min(380px,calc(100vw - 90px))}
    .fiches[data-ouvrable]{cursor:pointer}
    .liste{margin:10px -4px 0;padding:0 4px;max-height:min(330px,48vh);overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:6px;scrollbar-width:thin}
    .ligne{display:flex;align-items:center;gap:10px;min-height:60px;padding:7px 10px 7px 8px;border-radius:16px;background:#17171A;box-shadow:0 0 0 1px rgba(255,255,255,.06);cursor:pointer;transition:opacity 160ms ease}
    .ligne[data-coche="0"]{opacity:.55}
    .ligne input{appearance:none;-webkit-appearance:none;flex:none;width:22px;height:22px;margin:0;border-radius:7px;box-shadow:inset 0 0 0 1.5px #8E8E95;background:transparent;cursor:pointer;display:grid;place-items:center}
    .ligne input:checked{background:#F5F5F7 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E") center/14px no-repeat;box-shadow:none}
    .ligne input:focus-visible{outline:2px solid #F5F5F7;outline-offset:2px}
    .ligne img,.ligne .ph{width:46px;height:46px;border-radius:11px;object-fit:cover;flex:none;background:#202024}
    .ligne .ph{display:block;background:#202024 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 16c2-.3 4-1.6 5.3-3.6.6-1 1.9-1.3 2.9-.7l1.5 1c1.3.8 3 1.3 5 1.3 1 0 1.8.7 1.8 1.6V17H3z'/%3E%3Cpath d='M3 17v1.5h18V17'/%3E%3C/svg%3E") center/26px no-repeat}
    .ligne .txt{display:flex;flex-direction:column;min-width:0;gap:1px;flex:1}
    .ligne .sur{display:flex;align-items:center;gap:5px;font-size:12px;color:#8E8E95;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .ligne .sur svg{width:12px;height:12px;display:block}.ligne .sur i{display:inline-grid;font-style:normal}
    .ligne .sur i[data-site="vinted"]{color:#2FB4BE}.ligne .sur i[data-site="leboncoin"]{color:#F5F5F7}.ligne .sur i[data-site="vestiaire"]{color:#F5F5F7}
    .ligne b{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .ligne small{font-size:13px;color:#C9C9CF;font-weight:500;font-variant-numeric:tabular-nums}
    .note{margin-top:8px;font-size:13px;color:#C9C9CF}
    .ok{display:inline-grid;place-items:center;width:18px;height:18px;margin-right:6px;border-radius:50%;background:#9ED7B5;color:#000;vertical-align:-3px}
    .vol{position:fixed;left:0;top:0;pointer-events:none;z-index:2}
    .bandeaux{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);display:flex;flex-direction:column;gap:8px;width:min(380px,calc(100vw - 24px));pointer-events:none}
    .bandeau{pointer-events:auto;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:22px;background:rgba(11,11,13,.94);color:#F5F5F7;box-shadow:0 0 0 1px rgba(255,255,255,.10),0 14px 36px rgba(0,0,0,.32);-webkit-backdrop-filter:blur(20px) saturate(160%);backdrop-filter:blur(20px) saturate(160%);touch-action:pan-y;cursor:default}
    .bandeau .ico{width:30px;height:30px;border-radius:9px;background:#202024;display:grid;place-items:center;flex:none;font-size:12px;font-weight:800;letter-spacing:-.03em}
    .bandeau b{display:block;font-size:14px;font-weight:600}
    .bandeau small{display:block;font-size:13px;color:#C9C9CF;line-height:1.35}
    @media (prefers-reduced-motion: reduce){.bot,.bulle{transition:opacity 200ms ease}.coin[data-parle] .yeux i{animation:none}}
    /* 5.670 (\`robotjournal\`) : sa fiche — « Maintenant », puis « Pourquoi ? » (les chiffres, ce qu'il a fait). */
    .fiche-rj{pointer-events:auto;position:fixed;left:16px;bottom:calc(76px + env(safe-area-inset-bottom,0px));width:min(340px,calc(100vw - 32px));max-height:min(70vh,560px);display:flex;flex-direction:column;background:#0B0B0D;color:#F5F5F7;border-radius:12px;box-shadow:0 0 0 1px rgba(255,255,255,.10),0 12px 32px rgba(0,0,0,.30);padding:4px 16px 16px;opacity:1;transform:none;transition:opacity 200ms ease,transform 240ms ${EASE};transform-origin:0 100%}
    .fiche-rj[data-part]{opacity:0;transform:translateY(8px) scale(.97)}
    .fiche-rj .haut{display:flex;align-items:center;justify-content:space-between;min-height:44px}
    .fiche-rj .titre{font-size:12px;font-weight:600;color:#C9C9CF;letter-spacing:.01em}
    .fiche-rj .x{position:relative;display:grid;place-items:center;flex:none;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:transparent;color:#F5F5F7;cursor:pointer}
    .fiche-rj .haut .x{margin-right:-14px}.fiche-rj .x::before{content:"";position:absolute;inset:6px;border-radius:8px;background:transparent}.fiche-rj .x:hover::before{background:#202024}
    .fiche-rj .x svg{position:relative;width:16px;height:16px;display:block}
    .fiche-rj .lbl{display:block;font-size:12px;color:#8E8E95;font-weight:500;margin:0 10px 2px 0}
    /* 23 déc. (ext-design) : « Maintenant » porte la diode glacier de l'app (ce qui bouge seul) ; le logo Leboncoin est monochrome, les boutons en rayon 12, la coche « fait » en sauge. */
    .fiche-rj .lbl::before{content:"";display:inline-block;width:7px;height:7px;margin:0 7px 1px 0;border-radius:99px;background:#9BD1E1;vertical-align:middle}
    .fiche-rj .mtn{display:block;font-size:15px;line-height:1.35;font-weight:600;margin-right:10px}
    .fiche-rj .mtn{margin-bottom:6px}.fiche-rj .pq{align-self:stretch;justify-content:space-between;text-align:left;min-height:44px;margin-top:8px;padding:0 14px;border:1px solid #2C2C32;border-radius:8px;background:transparent;color:#F5F5F7;font:inherit;font-size:14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:transform 160ms cubic-bezier(0.23,1,0.32,1)}
    .fiche-rj .pq:active,.fiche-rj .x:active{ filter: brightness(.94) }
    .fiche-rj .pq svg{width:12px;height:12px;display:block}
    .fiche-rj button:focus-visible{outline:2px solid #F5F5F7;outline-offset:2px}
    .fiche-rj:focus{outline:none}
    .fiche-rj{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#3A3A40 transparent}.fiche-rj>*{flex:none}.fiche-rj .haut{position:sticky;top:-4px;z-index:1;background:#0B0B0D}.fiche-rj .plus{margin-top:10px;padding-right:10px;overscroll-behavior:contain}
    .fiche-rj ul{list-style:none;margin:0;padding:0}
    .fiche-rj .det li{font-size:13px;line-height:1.4;color:#C9C9CF;padding:3px 0;font-variant-numeric:tabular-nums}
    .fiche-rj h4{margin:12px 0 4px;font-size:12px;font-weight:600;color:#8E8E95}
    .fiche-rj .jr li{display:flex;gap:10px;align-items:baseline;padding:7px 0;border-top:1px solid rgba(255,255,255,.08);font-size:13px;line-height:1.35}
    .fiche-rj .jr li:first-child{border-top:0}
    .fiche-rj .jr time{flex:none;min-width:40px;color:#8E8E95;font-variant-numeric:tabular-nums;font-size:12px}
    .fiche-rj .jr .fois{flex:none;color:#8E8E95;font-size:12px;font-variant-numeric:tabular-nums}
    .fiche-rj .jr span{flex:1;min-width:0}
    .fiche-rj .rien{font-size:13px;color:#8E8E95;padding:4px 0}
    @media (prefers-reduced-motion: reduce){.fiche-rj,.fiche-rj .pq,.fiche-rj .x{transition:none}.fiche-rj[data-part]{transform:none}}
  </style>
  <div class="bandeaux" data-bandeaux></div>
  <section class="fiche-rj" data-rj role="dialog" aria-modal="false" hidden></section>
  <div class="coin" data-coin>
    <button class="bot" type="button" data-bot aria-label="${T('robot')}"><svg class="tete" viewBox="0 0 44 44" aria-hidden="true">
      <line x1="22" y1="7" x2="22" y2="2.6" stroke="#0B0B0D" stroke-width="2" stroke-linecap="round"/><circle class="antenne" cx="22" cy="2.4" r="2.2" fill="#0B0B0D" stroke="rgba(255,255,255,.28)" stroke-width="1"/>
      <rect class="crane" x="3" y="7" width="38" height="34" rx="14" fill="#0B0B0D" stroke="rgba(255,255,255,.16)" stroke-width="1"/>
      <g class="yeux"><rect class="oeil" x="13.5" y="18" width="5.5" height="9" rx="2.75" fill="#F5F5F7"/><rect class="oeil" x="25" y="18" width="5.5" height="9" rx="2.75" fill="#F5F5F7"/></g>
      <g class="joie" fill="none" stroke="#F5F5F7" stroke-width="2.4" stroke-linecap="round"><path d="M13 24.5q3-4.2 6 0"/><path d="M25 24.5q3-4.2 6 0"/><path d="M18.5 31q3.5 2.6 7 0"/></g>
    </svg></button>
    <div class="bulle" role="status" aria-live="polite" data-bulle><button type="button" class="fermer" data-fermer aria-label="×">×</button><div class="dit" data-dit></div><div class="fiches" data-fiches hidden></div><div class="liste" data-liste role="group" hidden></div><div class="note" data-note hidden></div><div class="acts" data-acts hidden></div></div>
  </div>`;
  const coin = ombre.querySelector('[data-coin]'), bot = ombre.querySelector('[data-bot]'), bulle = ombre.querySelector('[data-bulle]');
  const dit = ombre.querySelector('[data-dit]'), fiches = ombre.querySelector('[data-fiches]'), acts = ombre.querySelector('[data-acts]'), bandeaux = ombre.querySelector('[data-bandeaux]');
  const ficheRj = ombre.querySelector('[data-rj]');
  // 16 déc. (revue #2128) : l'anneau de focus seulement au clavier. Après un toucher (souris, doigt), le focus va à la fiche
  //    elle-même (sans anneau) ; au clavier (Entrée, Espace), il reste sur « Pourquoi ? » (anneau `:focus-visible`).
  let rjPointeur = false;
  ficheRj.tabIndex = -1;
  ficheRj.addEventListener('pointerdown', () => { rjPointeur = true; }, true);
  ficheRj.addEventListener('keydown', () => { rjPointeur = false; }, true);
  const focusRj = (parPointeur) => { try { if (parPointeur) ficheRj.focus({ preventScroll: true }); else ficheRj.querySelector('[data-rj-pourquoi]').focus({ preventScroll: true }); } catch (_) {} };
  const liste = ombre.querySelector('[data-liste]'), note = ombre.querySelector('[data-note]');
  // 31 déc. (<voile-continu-regle>) : sous le voile de l'onglet de travail (qui dit déjà la série, au-dessus de lui), le robot n'était qu'une
  //    tache floue, éteinte puis rallumée à chaque page. Il se tait là ; le voile rendu, il revient.
  const sousVoile = () => { const v = document.getElementById('vrm-travail') || document.getElementById('vrm-travail-gel'); const oui = !!v && !v.hidden && v.getAttribute('data-libre') !== '1', x = oui ? 'none' : 'block'; if (hote.style.display !== x) hote.style.display = x; };
  const poser = () => { sousVoile(); if (!hote.isConnected) (document.body || document.documentElement).appendChild(hote); };
  setInterval(sousVoile, 400);
  if (document.body) poser(); else document.addEventListener('DOMContentLoaded', poser, { once: true });

  // ── PARLER : une phrase à la fois, tapée vite ; la file ne se mélange jamais ─────────────────────────────────────────────
  // 5.621 (`robotlu`, Julien le 11 déc. : « que le robot annonce TOUT ce qu'il capte ») : sans choix posé, il dit TOUT ;
  //   « Ventes, achats, messages », « Seulement les ventes » et « Non » restent ses choix dans Paramètres du panneau.
  let file = Promise.resolve(), survol = false, reglage = 'tout';
  bulle.addEventListener('pointerenter', () => { survol = true; });
  bulle.addEventListener('pointerleave', () => { survol = false; });
  // (28 déc., v18-boutons) <clic-garde-regle> Au DOIGT, le survol finit au relâché, AVANT le clic : la bulle ne change ni ne se tait
  //    pendant l'appui, ni dans les 450 ms qui suivent (le clic d'un toucher arrive après le relâché) — sinon le bouton touché disparaît.
  let appuiBulle = 0;
  bulle.addEventListener('pointerdown', () => { appuiBulle = Infinity; }, true);
  for (const t of ['pointerup', 'pointercancel']) bulle.addEventListener(t, () => { appuiBulle = Date.now(); }, true);
  const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // 5.656 : une question dont il a DÉROULÉ la liste reste tant qu'il n'a pas répondu (`e.tenir`).
  // 5.667 (`reconnurepub`) : une bulle qui reste longtemps (l'ancienne encore en ligne) porte « × » : son toucher la ferme tout de
  //   suite (la page redevient utilisable dessous) et coupe la suite de CETTE phrase ; la suivante parle normalement.
  let coupe = false;
  async function tenir(ms, e) { const fin = Date.now() + ms; while ((Date.now() < fin || survol || Date.now() - appuiBulle < 450 || (e && e.tenir && e.tenir())) && !coupe) await attendre(120); }
  const COCHE = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  // <croix-bulle-regle> la phrase ENTIÈRE est posée dès la 1re lettre (le reste en transparent) : la bulle a sa taille finale, la « × »
  //   ne glisse plus sous le doigt pendant qu'il tape (avant : elle avançait de ~60 px, le clic tombait à côté).
  function taper(texte, coche) {
    coin.setAttribute('data-parle', '');
    const ok0 = () => { if (!coche) return null; const c = document.createElement('span'); c.className = 'ok'; c.innerHTML = COCHE; return c; };
    const poserTout = () => { const c = ok0(); dit.removeAttribute('data-reste'); dit.replaceChildren(...(c ? [c] : []), document.createTextNode(texte)); };
    if (!reduit() && bot.animate) bot.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-4px)' }, { transform: 'translateY(0)' }], { duration: 280, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    if (reduit()) { poserTout(); return attendre(10); }
    return new Promise((ok) => {
      const pas = Math.max(8, Math.min(18, 420 / Math.max(1, texte.length)));
      // le reste de la phrase en attribut (dessiné transparent par ::after) : la place est prise, le texte lu reste ce qui est tapé
      let i = 0; const c = ok0(); const vu = document.createTextNode(''); dit.replaceChildren(...(c ? [c] : []), vu); dit.setAttribute('data-reste', texte);
      const t = setInterval(() => { i += 2; if (coupe) i = texte.length; vu.data = texte.slice(0, i); dit.setAttribute('data-reste', texte.slice(i)); if (i >= texte.length) { clearInterval(t); poserTout(); ok(); } }, pas);
    });
  }
  function taire() { dit.removeAttribute('data-reste'); coin.removeAttribute('data-parle'); coin.removeAttribute('data-humeur'); coin.removeAttribute('data-fermable'); coin.removeAttribute('data-liste'); fiches.hidden = true; acts.hidden = true; fiches.replaceChildren(); acts.replaceChildren(); fiches.onclick = null; fiches.removeAttribute('data-ouvrable'); liste.hidden = true; liste.replaceChildren(); note.hidden = true; note.textContent = ''; }
  try { ombre.querySelector('[data-fermer]').setAttribute('aria-label', T('fermer_b')); } catch (_) {}
  // (28 déc., v18-panneau-ouv) <croix-robot-regle> la croix d'une phrase qui porte une clé (`ferme` : la phrase et SON objet) la ferme POUR
  //   DE BON : la même phrase sur la même annonce n'est plus redite pendant 24 h (`vrmRobotFermes`, chrome.storage : ni un rechargement,
  //   ni un autre onglet ne la ramènent) ; une autre phrase, ou la même sur une autre annonce, se dit.
  const ROBOT_FERMES = 'vrmRobotFermes', ROBOT_FERMES_MS = 24 * 3600000;
  let etapeDite = null;
  const robotFermes = () => new Promise((ok) => { try { chrome.storage.local.get(ROBOT_FERMES, (g) => { void chrome.runtime.lastError; const o = g && g[ROBOT_FERMES]; ok(o && typeof o === 'object' ? o : {}); }); } catch (_) { ok({}); } });
  const FERMES_ICI = new Set();   // <croix-bulle-regle> tenu aussi en mémoire : une phrase redite AVANT l'écriture du stockage reste fermée
  const robotFerme = async (cle) => !!cle && (FERMES_ICI.has(cle) || Date.now() - Number((await robotFermes())[cle]) < ROBOT_FERMES_MS);
  async function fermerRobotPourDeBon(cle) {
    if (!cle) return;
    FERMES_ICI.add(cle);
    try { const o = await robotFermes(), t = Date.now(); o[cle] = t; for (const k of Object.keys(o)) if (!(t - Number(o[k]) < ROBOT_FERMES_MS)) delete o[k]; chrome.storage.local.set({ [ROBOT_FERMES]: o }, () => { void chrome.runtime.lastError; }); } catch (_) {}
  }
  // <croix-bulle-regle> la clé d'une phrase : la sienne (`ferme`), sinon la phrase elle-même ; une QUESTION (`force` : SON accord)
  //   n'en a pas — fermée, rien ne part et elle se repose selon sa propre règle (20 min).
  const cleBulle = (e) => (e && e.ferme) || (e && !e.force && e.texte ? 'dit|' + String(e.texte).slice(0, 160) : '');
  // Partir : fondu + glissé (200 ms ; mouvement réduit ⇒ fondu), PUIS la bulle se vide — jamais vidée sous les yeux.
  let partEn = null;
  function partir() {
    if (partEn) return partEn;
    if (!coin.hasAttribute('data-parle')) { taire(); return Promise.resolve(); }
    coin.setAttribute('data-part', '');
    partEn = attendre(200).then(() => { taire(); coin.removeAttribute('data-part'); partEn = null; });
    return partEn;
  }
  ombre.querySelector('[data-fermer]').addEventListener('click', (x) => {
    x.stopPropagation(); const e = etapeDite; coupe = true; survol = false; appuiBulle = 0; partir();
    const cle = cleBulle(e); if (cle) { coin.setAttribute('data-robot-ferme', cle); fermerRobotPourDeBon(cle); }
  });
  function dire(etapes) {
    if (reglage === 'non' && !(etapes && etapes.some((e) => e && e.force))) return file;   // 5.656 : SA question (« Je les publie ? ») passe même muet
    file = file.then(async () => {
      coupe = false;
      for (const e of etapes) {
        if (coupe) break;
        if (await robotFerme(cleBulle(e))) continue;   // <croix-robot-regle> fermée pour de bon (<croix-bulle-regle> : toute phrase)
        etapeDite = e;
        if (e.fermable) coin.setAttribute('data-fermable', ''); else coin.removeAttribute('data-fermable');
        if (e.fiches) { poserFiches(e.fiches, e.site, e.total); if (e.surFiches) { fiches.setAttribute('data-ouvrable', ''); fiches.onclick = e.surFiches; } } else if (!e.garderFiches) { fiches.hidden = true; fiches.replaceChildren(); }
        if (e.humeur) coin.setAttribute('data-humeur', e.humeur); else coin.removeAttribute('data-humeur');
        if (e.actes) { acts.replaceChildren(...e.actes); acts.hidden = false; } else { acts.hidden = true; acts.replaceChildren(); }
        await taper(e.texte, e.coche);
        if (e.vol) { if (e.avantVol) await tenir(e.avantVol, e); await voler(); }
        // 5.656 : une QUESTION reste tant qu'il n'a pas répondu (au plus `ms`) ; sa réponse la ferme aussitôt.
        if (e.attente) await Promise.race([e.attente, tenir(e.ms || 1600, e)]); else await tenir(e.ms || 1600);
      }
      etapeDite = null;
      if (partEn) await partEn; else taire();
      await attendre(360);
    }).catch(() => { etapeDite = null; partEn = null; coin.removeAttribute('data-part'); taire(); });
    return file;
  }
  // La fiche RANGÉE (titre, prix, photo lus dans la base par le fond) : le logo du site, « Vente », puis la pile s'il y en a
  //   plusieurs (deux cartes dessous, décalées) et leur nombre.
  function poserFiches(l, site, total) {
    fiches.replaceChildren();
    const A = window.VRM_ACCUEIL;
    const vues = l.slice(0, 3);
    vues.forEach((f, i) => {
      const d = document.createElement('div'); d.className = 'fiche' + (i ? ' dessous' : ''); d.setAttribute('data-fiche', f.id || '');
      const vide = () => { const p = document.createElement('i'); p.className = 'ph'; p.setAttribute('data-ph-vide', ''); return p; };   // 5.656 : jamais l'icône d'image cassée
      if (f.photo) { const im = document.createElement('img'); im.alt = ''; im.referrerPolicy = 'no-referrer'; im.addEventListener('error', () => { try { im.replaceWith(vide()); } catch (_) {} }, { once: true }); im.src = f.photo; d.appendChild(im); } else d.appendChild(vide());
      const s = document.createElement('span'); s.className = 'txt';
      const sur = document.createElement('span'); sur.className = 'sur';
      const lg = document.createElement('i'); lg.setAttribute('data-site', site || ''); if (A && A.LOGOS && A.LOGOS[site]) lg.innerHTML = A.LOGOS[site];
      sur.append(lg, document.createTextNode([NOM_SITE[site] || '', f.numero ? T('pub_num', { num: f.numero }) : T('sorte_' + (f.sorte || 'ventes'))].filter(Boolean).join(' · ')));   // 5.656 : un article à publier dit SON N°
      const b = document.createElement('b'); b.textContent = f.titre || ''; const m = document.createElement('small'); m.textContent = f.prix != null ? euros(f.prix) : '';
      s.append(sur, b, m); d.appendChild(s);
      if (!i && total > 1) { const nb = document.createElement('span'); nb.className = 'nb'; nb.textContent = String(total); d.appendChild(nb); }
      fiches.appendChild(d);
    });
    // L'ordre du dessin : la première devant (les « dessous » sont posées après pour le z-index, et se cachent derrière).
    fiches.setAttribute('data-pile', String(Math.min(3, vues.length)));
    fiches.hidden = !vues.length;
  }
  // LE VOL : chaque fiche (ou la bulle entière s'il n'y en a pas) part vers le robot sur une courbe courte, rétrécit et s'efface ;
  // le robot fait un petit bond à l'arrivée. 520 ms, une fois par groupe ; mouvement réduit ⇒ un fondu.
  async function voler() {
    const cibles = Array.from(fiches.querySelectorAll('.fiche'));
    const depart = cibles.length ? cibles : [bulle];
    const rb = bot.getBoundingClientRect();
    if (reduit()) { for (const c of depart) { if (c.animate) c.animate([{ opacity: 1 }, { opacity: 0.3 }], { duration: 200, fill: 'forwards' }); } await attendre(220); return; }
    const rects = depart.map((c) => c.getBoundingClientRect());
    const clones = depart.map((c, i) => { const r = rects[i]; const clone = c.cloneNode(true); clone.classList.add('vol'); clone.classList.remove('dessous'); clone.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;z-index:${10 - i};`; ombre.appendChild(clone); return clone; });
    // La bulle se resserre aussitôt sur sa phrase (jamais un grand vide pendant le vol).
    if (cibles.length) { fiches.hidden = true; fiches.replaceChildren(); }
    coin.setAttribute('data-humeur', 'regarde');
    const vols = clones.map((clone, i) => {
      const r = rects[i];
      const dx = rb.left + rb.width / 2 - (r.left + r.width / 2), dy = rb.top + rb.height / 2 - (r.top + r.height / 2);
      const a = clone.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1, filter: 'blur(0px)' },
        { transform: `translate(${dx * 0.4}px,${dy * 0.4 - 56}px) scale(.6)`, opacity: 1, filter: 'blur(1.2px)', offset: 0.45 },
        { transform: `translate(${dx}px,${dy}px) scale(.1)`, opacity: 0, filter: 'blur(0px)' },
      ], { duration: 560, delay: i * 70, easing: EASE, fill: 'forwards' });
      return a.finished.then(() => clone.remove(), () => clone.remove());
    });
    await Promise.all(vols);
    coin.setAttribute('data-humeur', 'content');
    if (bot.animate) bot.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  }
  const LIENS_MAJ = ['https://vrm.center/VRM-extension.zip', 'https://vrm.center/VRM-Orion.xpi', 'https://vrm.center/VRM-Orion-dossier.zip'];
  // (28 déc., v18-panneau-ouv) <bouton-robot-regle> UN toucher = UN geste : un double clic n'ouvre pas deux onglets ; un geste qui attend le
  //   fond dit « En cours… » (`enCours`), ne se retouche pas, et revient à son mot si le fond n'a pas répondu (il se retente, jamais mort).
  const bouton = (texte, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'act'; b.textContent = texte; let dernier = 0; b.addEventListener('click', (ev) => { if (b.disabled || b.hasAttribute('data-encours') || Date.now() - dernier < 900) return; dernier = Date.now(); fn(ev); }); return b; };
  const enCours = (b, oui) => { if (oui) { b.setAttribute('data-mot', b.textContent); b.textContent = T('rc_encours'); b.setAttribute('data-encours', ''); b.setAttribute('aria-busy', 'true'); b.disabled = true; } else { if (b.hasAttribute('data-mot')) b.textContent = b.getAttribute('data-mot'); b.removeAttribute('data-encours'); b.removeAttribute('aria-busy'); b.disabled = false; } };

  // ── LES BANDEAUX (ce que l'extension a FAIT) : du haut, ressort ; 3 s ; deux au plus ; glisser vers le haut ⇒ il part ─────
  function bandeau(titre, ligne, icone) {
    while (bandeaux.children.length >= 2) bandeaux.firstElementChild.remove();
    const b = document.createElement('div'); b.className = 'bandeau'; b.setAttribute('role', 'status'); b.setAttribute('data-bandeau', '');
    const i = document.createElement('span'); i.className = 'ico'; i.textContent = icone || 'VRM';
    const t = document.createElement('span'); const bb = document.createElement('b'); bb.textContent = titre; const s = document.createElement('small'); s.textContent = ligne || ''; t.append(bb, s);
    b.append(i, t); bandeaux.appendChild(b);
    if (!reduit() && b.animate) b.animate([{ transform: 'translateY(-130%)', opacity: 0 }, { transform: 'translateY(4px)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    let y0 = null, tenu = false;
    const partir = () => { if (!b.isConnected) return; const a = !reduit() && b.animate ? b.animate([{ transform: getComputedStyle(b).transform === 'none' ? 'none' : getComputedStyle(b).transform, opacity: 1 }, { transform: 'translateY(-130%)', opacity: 0 }], { duration: 240, easing: 'ease-in', fill: 'forwards' }) : null; if (a) a.finished.then(() => b.remove(), () => b.remove()); else b.remove(); };
    b.addEventListener('pointerenter', () => { tenu = true; }); b.addEventListener('pointerleave', () => { tenu = false; });
    b.addEventListener('pointerdown', (e) => { y0 = e.clientY; try { b.setPointerCapture(e.pointerId); } catch (_) {} });
    b.addEventListener('pointermove', (e) => { if (y0 == null) return; const d = Math.min(0, e.clientY - y0); b.style.transform = `translateY(${d}px)`; });
    b.addEventListener('pointerup', (e) => { const d = y0 == null ? 0 : e.clientY - y0; y0 = null; if (d < -24) partir(); else b.style.transform = ''; });
    const fin = Date.now() + 3200;
    const t2 = setInterval(() => { if (!b.isConnected) { clearInterval(t2); return; } if (Date.now() > fin && !tenu) { clearInterval(t2); partir(); } }, 200);
    return b;
  }

  // ── CE QUE DIT LE FOND ─────────────────────────────────────────────────────────────────────────────────────────────────
  let gardeAvant = null, lotDit = '', ici = null;
  const DIT_NOMBRE = new Set(['ventes', 'bordereaux', 'offres', 'codes', 'aimes']);
  // 29 déc. (<robot-bilan-regle>) : les sortes dites à voix haute il y a moins de 20 s (lot, « Lu », changements nommés) — le bilan
  //   d'une lecture ne les redit pas (jamais deux fois le même fait, jamais deux bulles pour la même lecture).
  const SORTES_DITES = new Map();
  const noterDit = (sortes) => { const t = Date.now(); for (const x of sortes || []) if (x) SORTES_DITES.set(x, t); };
  const ditRecemment = (x) => Date.now() - Number(SORTES_DITES.get(x) || 0) < 20000;
  // Une chose dite UNE fois par `ms` (partagé par tous les onglets) ; stockage muet ⇒ rien n'est dit (jamais deux fois).
  async function uneFois(cle, ms) {
    try {
      const m = Object.assign({}, (await chrome.storage.local.get('vrmRobotUneFois')).vrmRobotUneFois || {}), t = Date.now();
      if (Number(m[cle]) > 0 && t - Number(m[cle]) < ms) return false;
      m[cle] = t;
      const garde = {}; for (const k of Object.keys(m).sort((a, b) => m[b] - m[a]).slice(0, 80)) garde[k] = m[k];
      await chrome.storage.local.set({ vrmRobotUneFois: garde });
      return true;
    } catch (_) { return false; }
  }
  const phraseLot = (n) => ORDRE.filter((s) => Number(n[s]) > 0).slice(0, 2).map((s) => T(s, { n: Number(n[s]) }));
  async function lireLot() {
    if (document.visibilityState !== 'visible') return;
    const r = await envoyer('capteLot');
    if (!r || r.ok === false) return;
    // Gardé ici (la base n'a pas pris l'écriture) puis reparti : dit une fois chacun.
    if (Number.isFinite(r.garde)) {
      // 26 déc. (<robot-parle-vrai>) : gardé puis renvoyé, ça se règle seul — dans la fiche (« Pas envoyé à VRM · … »), plus à voix haute.
      gardeAvant = r.garde;
    }
    const l = r.lot;
    if (!l || !l.lot || l.lot === lotDit) return;
    lotDit = l.lot;
    envoyer('capteVu', { lot: l.lot });
    const n = Object.assign({}, l.n || {});
    // 20 déc. (`robotdiff`) : ce que le lot NOMME (`ph`) est dit par les phrases du fond (`vrmRobotLus`, ci-dessus) — pas deux fois en nombres.
    for (const ph of Array.isArray(l.ph) ? l.ph : []) if (ph && ph.s) delete n[ph.s];
    if (reglage === 'ventes') for (const s of Object.keys(n)) { if (s !== 'ventes' && s !== 'bordereaux') delete n[s]; }
    if (reglage === 'essentiel') for (const s of Object.keys(n)) { if (!ESSENTIEL.has(s)) delete n[s]; }
    if (l.relie !== true) for (const s of Object.keys(n)) { if (!DIT_NOMBRE.has(s)) delete n[s]; }   // <robot-parle-vrai> : seulement ce qui compte
    const fiches = Array.isArray(l.details) ? l.details : [];
    const total = fiches.length ? Number((l.n || {})[fiches[0].sorte || 'ventes']) || fiches.length : 0;
    // 5.619 (`robotrelie`) : ventes et bordereaux d'abord, en phrases courtes (« Vente lue · N° 234 », « Bordereau envoyé à
    //   VRM · N° 234 », « 3 ventes lues ») — le N° est celui que le fond a lu par IDENTITÉ (`nums`), jamais deviné ; le reste
    //   du lot (achats, messages…) garde sa phrase. Tout ce lot n'existe qu'après une écriture que la base a ACCEPTÉE.
    const etapes = phrasesVentesBordereaux(n, l);
    const autres = Object.assign({}, n); delete autres.ventes; delete autres.bordereaux;
    const morceaux = phraseLot(autres);
    if (!etapes.length && !morceaux.length) return;
    noterDit(Object.keys(n).filter((x) => Number(n[x]) > 0));
    if (morceaux.length) etapes.push(T('bravo', { x: morceaux.join(', ') }));
    // « C'est dans VRM » est dit par la coche (le lot n'existe qu'après une écriture acceptée) : plus de « Je l'envoie… » après coup.
    dire(etapes.map((texte, i) => Object.assign({ texte, coche: true, humeur: 'content', ms: i ? 1600 : 1000 }, i ? {} : { fiches, site: l.p, total, vol: true, avantVol: fiches.length ? 1800 : 1200 })));
  }
  // « Vente lue · N° 234 » / « 3 ventes lues » ; « Bordereau envoyé à VRM · N° 234 » / « 2 bordereaux envoyés à VRM ».
  function phrasesVentesBordereaux(n, l) {
    const out = [];
    const nums = l && l.nums && typeof l.nums === 'object' ? l.nums : {};
    const numDe = (s) => { const ids = l && l.ids && Array.isArray(l.ids[s]) ? l.ids[s] : []; if (Number(n[s]) !== 1 || ids.length !== 1) return ''; const v = nums[String(ids[0])]; return /^[A-Za-z]{0,3}\d{1,7}$/.test(String(v || '')) ? String(v) : ''; };
    if (Number(n.ventes) > 0) { const num = numDe('ventes'); out.push(num ? T('vente_num', { num }) : T('ventes_lues', { n: Number(n.ventes) })); }
    // 21 déc. : un bordereau RANGÉ est dit par le fond (`robotBordereauCapte`, une fois par identité, avec son titre) — plus ici.
    if (Number(n.bordereaux) > 0) marquerBordsDits();
    return out;
  }
  // 5.619 (`robotrelie`) : LE LIEN AVEC VRM a trois états, ceux du fond (<robot-lien-regle>) : true · false (PROUVÉ : le
  //   serveur a refusé la session, ou aucune session ici) · null (pas su). « Pas relié » ne se dit QUE sur false, avec le geste
  //   « Me connecter » ; « pas su » ⇒ le robot redemande une fois après 5 s, puis se tait (ou « Je vérifie… » si on le touche).
  const allumeTexte = (r) => { const s = NOM_SITE[r.site]; return r.nom ? T('allume', { s, c: r.nom }) : T('allume_sans', { s }); };
  // 5.691 (`etatunique`, <lien-unique-regle> du fond) : « Se connecter avec VRM » du robot est LE MÊME geste que celui du
  //   panneau (`lierAvecVRM`) : la demande de liaison est posée, l'onglet VRM s'ouvre (ou passe devant) et rend SA session à
  //   l'extension, puis on revient sur CET onglet. Avant, il ouvrait vrm.center?tab=extension SANS demande : l'app, connectée au
  //   bon compte, ne rendait rien à une extension déconnectée par son geste — et le robot redisait « Pas relié ».
  const ouvrirVrm = () => { envoyer('lierAvecVRM').then((r) => { if (!(r && r.ok)) { try { window.open('https://vrm.center/?tab=extension', '_blank', 'noopener'); } catch (_) {} } }); };
  const etapeLien = (r, ms) => (r.relie === true ? { texte: allumeTexte(r), ms }
    : r.relie === false ? { texte: T('pas_relie'), actes: [bouton(T('connecter'), ouvrirVrm)], ms: ms + 1800 }
      : { texte: T('verif'), humeur: 'doute', ms });
  async function bonjour(essai = 0) {
    const r = await envoyer('capteIci', { essai });
    // 5.608 : le compte de l'onglet pas encore su (la page le dit après son chargement) ⇒ redemander, sans consommer le bonjour.
    if (r && r.ok && r.attendre === true && essai < 3) { setTimeout(() => bonjour(essai + 1), 2000); return; }
    if (!r || !r.ok || !r.site) return;
    ici = r;
    lireDits(null);
    lireLus(null);
    setTimeout(lireBords, 1300);
    setTimeout(direRelie, 2600);   // 5.667 : « N° 117 · relié par … » sur la page d'une annonce
    gardeAvant = Number.isFinite(r.garde) ? r.garde : null;
    if (r.coupe === true || !r.premier) { setTimeout(() => lireFavorisRobot(false), 1500); setTimeout(() => lirePublierRobot(true), 1200); return; }
    if (r.relie !== true && r.relie !== false) {
      // Pas su (jeton à renouveler, fond réveillé à froid) : on redemande UNE fois ; toujours pas su ⇒ rien n'est dit.
      await attendre(5000);
      const r2 = await envoyer('capteLien');
      if (r2 && r2.ok && (r2.relie === true || r2.relie === false)) { ici.relie = r2.relie; ici.lien = r2.lien; } else { lireFavorisRobot(true); return; }
    }
    // 26 déc. (<robot-parle-vrai>) : UN message au plus à l'arrivée, le plus utile — le lien à refaire ; un geste que VRM attend ; « Allumé
    //   sur … » la toute 1re fois du compte ; la nouvelle version (une fois par version) ; une liste jamais lue (une fois par jour).
    //   Une pause ou une limite reprend seule : elle se lit en touchant le robot, elle ne se dit plus.
    coin.setAttribute('data-reveil', '');
    let etapes = [];
    if (ici.relie === false) etapes = [etapeLien(ici, 2400)];
    if (!etapes.length && !ici.outil) {
      const e = await envoyer('robotEtat', { langue: langue() });
      if (e && e.ok && e.maintenant && e.maintenant.ton === 'geste' && e.maintenant.cle !== 'm_pas_relie' && e.maintenant.cle !== 'm_depassee' && e.maintenant.texte) {
        coin.setAttribute('data-rj-bonjour', e.maintenant.cle);
        etapes = [{ texte: e.maintenant.texte, humeur: humeurRj(e.maintenant.ton), ms: 3600 }];
      }
    }
    if (!etapes.length && ici.relie === true && await uneFois('allume:' + r.site + ':' + String(r.compte || ''), 3650 * 86400000)) etapes = [etapeLien(ici, 2400)];
    if (!etapes.length) {
      // 5.613 : plus ancienne que la version servie, ou dite trop ancienne par la configuration distante ⇒ « Mettre à jour » (le
      // paquet SERVI seulement, jamais une adresse reçue). Venue d'une boutique ⇒ rien. Les 3 lignes d'installation suivent.
      const mj = await envoyer('miseAJour');
      const depassee = !!(mj && Array.isArray(mj.depassees) && mj.depassees.length);
      if (mj && mj.ok && (mj.nouvelle === true || depassee) && mj.origine !== 'boutique' && LIENS_MAJ.includes(String(mj.lien || ''))) {
        const o = mj.paquet === 'orion' ? 'o' : 'c';   // 5.691 (`etatunique`) : le PAQUET, jamais « firefox » deviné
        coin.setAttribute('data-maj', String(mj.servie || ''));
        if (await uneFois('maj:' + String(mj.servie || '') + (depassee ? ':d' : ''), 7 * 86400000)) {
          etapes = [{ texte: depassee ? T('maj_depassee') : T('maj', { v: String(mj.servie || '') }), ms: 4200, actes: [bouton(T('maj_b'), () => { try { window.open(mj.lien, '_blank', 'noopener'); } catch (_) {} dire([1, 2, 3].map((i) => ({ texte: T('maj_' + o + i), ms: 2600 }))); })] }];   // les 3 lignes : après SON toucher
        }
      }
    }
    if (!etapes.length) {
      const a = await envoyer('accueilEtat');
      const m = a && Array.isArray(a.reste) ? a.reste.find((x) => x.site === r.site && x.etat === 'jamais') : null;
      if (m && await uneFois('reste:' + r.site + ':' + String(r.compte || '') + ':' + m.famille, 86400000)) etapes = [{ texte: T('reste', { f: T('f_' + m.famille) }), actes: [bouton(T('ouvrir'), () => { try { location.href = m.url; } catch (_) {} })], ms: 3800 }];
    }
    if (etapes.length) await dire(etapes);
    coin.removeAttribute('data-reveil');
    lireFavorisRobot(true);
    setTimeout(() => lireJournalRj(null), 400);
    setTimeout(() => lirePublierRobot(true), 400);   // 5.656 : ce qui attend SON accord, juste après le bonjour
  }
  // 5.667 (<pourquoi-regle> de l'app, `capteRelie` du fond) : sur la page d'UNE annonce du compte de l'onglet, « N° 117 · relié par
  //   le filigrane de la photo » (la raison ÉCRITE par l'app, jamais devinée ici), ou « N° pas encore relié » ; puis, seulement
  //   quand c'est vrai, « Recharge la page pour confirmer » (avec « Recharger ») ou « Mets l'extension à jour ». Une fois par
  //   annonce (le fond tient la liste) ; la page change sans se recharger (Vinted) : l'adresse est relue.
  let relieUrl = '';
  const cleMot = (x) => String(x || '').replace('.', '_');
  async function direRelie() {
    if (!ici || ici.site !== 'vinted' || ici.outil || reglage === 'non' || document.visibilityState !== 'visible') return;
    const u = location.href;
    if (u === relieUrl || !/\/items\/\d{4,15}(?:[-/?#]|$)/.test(location.pathname + '/')) return;
    relieUrl = u;
    const r = await envoyer('capteRelie');
    if (!r || !r.ok || !r.dire || !r.t0 || !MOTS[cleMot(r.t0)]) return;
    const num = /^[A-Za-z]{0,3}\d{1,7}$/.test(String(r.num || '')) ? String(r.num) : '';
    if (r.t0 !== 'rel.pasRelie' && !num) return;
    coin.setAttribute('data-relie', r.raison == null ? 'aucun' : (r.raison || 'avant'));
    if (r.t1) coin.setAttribute('data-relie-conseil', String(r.conseil || '')); else coin.removeAttribute('data-relie-conseil');
    // 26 déc. (<robot-parle-vrai>) : la pastille de l'annonce dit déjà le N° — le robot ne parle que s'il y a un geste à faire.
    if (!(r.t1 && MOTS[cleMot(r.t1)])) return;
    const etapes = [];
    const idAnnonce = (/\/items\/(\d{4,15})/.exec(location.pathname) || [])[1] || '';
    etapes.push({ texte: T(cleMot(r.t1)), humeur: 'doute', ms: 6000, fermable: true, ferme: 'relie|' + idAnnonce + '|' + String(r.t1),
      ...(r.conseil === 'recharger' ? { actes: [bouton(T('recharger_b'), () => { try { location.reload(); } catch (_) {} })] } : {}) });
    dire(etapes);
  }
  setInterval(() => { if (ici && ici.site === 'vinted' && location.href !== relieUrl) direRelie(); }, 1500);
  // Son toucher : le lien est RELU (jamais la réponse du bonjour, qui peut dater). 5.670 (`robotjournal`) : relié ⇒ SA FICHE
  //   (« Maintenant », « Pourquoi ? », ce qu'il a fait) ; pas relié ou pas su ⇒ il le dit, comme avant (le geste « Me connecter »).
  bot.addEventListener('click', async (ev) => {
    // (28 déc., v18-boutons) <double-envoi-regle> un double clic sur le robot = UN geste (il ouvrait sa fiche puis la refermait aussitôt).
    if (ev && ev.isTrusted && ev.detail >= 2) return;
    const parPointeur = !!(ev && ev.detail > 0);
    if (coin.hasAttribute('data-parle')) { coupe = true; survol = false; partir(); return; }   // 29 déc. : comme la ×, la file ne reste jamais bloquée
    if (!ficheRj.hidden) { fermerFicheRj(); return; }
    if (!(ici && ici.site)) return;
    const r = await envoyer('capteLien');
    if (r && r.ok) { ici.relie = r.relie; ici.lien = r.lien; } else ici.relie = null;
    if (ici.relie === true && !ici.outil) { ouvrirFicheRj(parPointeur); return; }
    dire([etapeLien(ici, 2200)]);
  });

  // 5.619 (`robotrelie`, <robot-dits-regle> du fond) : un bordereau envoyé (eBay) ou PAS envoyé (la base ne l'a pas pris) —
  //   dit une fois, dans l'onglet visible du même site et du même compte, s'il a moins de 2 min.
  const DITS_VUS = new Set();
  function lireDits(liste) {
    const faire = (l) => {
      if (document.visibilityState !== 'visible' || !Array.isArray(l) || !ici || !ici.site || reglage === 'non') return;
      for (const d of [...l.filter((x) => x && x.quoi !== 'reconnu' && x.quoi !== 'txlbc').slice(-3), ...l.filter((x) => x && x.quoi === 'txlbc').slice(-3), ...l.filter((x) => x && x.quoi === 'reconnu' && x.issue === 'ancienne').slice(-5), ...l.filter((x) => x && x.quoi === 'reconnu' && x.issue !== 'ancienne').slice(-3)]) {
        // 5.667 (`reconnurepub`) : « N° 12 reconnu » et « l'ancienne est encore en ligne » vivent 30 min (le fond les borne aussi).
        const reconnu = !!(d && d.quoi === 'reconnu' && d.p === 'vinted');
        const txlbc = !!(d && d.quoi === 'txlbc' && d.p === 'leboncoin');
        if (!d || !d.id || DITS_VUS.has(d.id) || !(d.quoi === 'bordereau' || reconnu || txlbc) || d.p !== ici.site || !(Date.now() - Number(d.at || 0) < (reconnu || txlbc ? 30 * 60000 : 120000))) continue;
        if (d.p !== 'ebay' && (txlbc ? cleCompteLu(d.compte) !== cleCompteLu(ici.compte) : String(d.compte || '') !== String(ici.compte || ''))) continue;
        DITS_VUS.add(d.id);
        if (txlbc) {
          // Dite ici : retirée de la file (aucun autre onglet ne la redit). « Seulement les ventes » ⇒ ventes et bordereaux.
          if (reglage === 'ventes' && d.issue === 'achat') continue;
          try { chrome.storage.local.get('vrmRobotDits', (g) => { void chrome.runtime.lastError; const x = g && Array.isArray(g.vrmRobotDits) ? g.vrmRobotDits : []; chrome.storage.local.set({ vrmRobotDits: x.filter((y) => !(y && y.id === d.id)) }, () => { void chrome.runtime.lastError; }); }); } catch (_) {}
          const titre = String(d.titre || '').slice(0, 60) || '—';
          const ct = Number(d.ct), e = Number.isSafeInteger(ct) && ct > 0 ? (ct % 100 ? (ct / 100).toFixed(2) : String(ct / 100)) : '';
          const cle = d.issue === 'vente' ? (e ? 'txlbc_vente' : 'txlbc_vente_0') : d.issue === 'bordereau' ? 'txlbc_bordereau' : 'txlbc_achat';
          coin.setAttribute('data-txlbc', d.issue + ':' + String(d.tx || ''));
          dire([{ texte: T(cle, { titre, e: langue() === 'en' ? e : e.replace('.', ',') }), coche: d.issue !== 'achat', humeur: 'content', ms: 4200 }]);
          continue;
        }
        const num = /^[A-Za-z]{0,3}\d{1,7}$/.test(String(d.num || '')) ? String(d.num) : '';
        if (reconnu) {
          if (!num) continue;
          // Dite ici : retirée de la file, pour qu'aucun autre onglet ne la redise (une fois par annonce).
          try { chrome.storage.local.get('vrmRobotDits', (g) => { void chrome.runtime.lastError; const x = g && Array.isArray(g.vrmRobotDits) ? g.vrmRobotDits : []; chrome.storage.local.set({ vrmRobotDits: x.filter((y) => !(y && y.id === d.id)) }, () => { void chrome.runtime.lastError; }); }); } catch (_) {}
          coin.setAttribute('data-reconnu', num);
          const etapes = [];   // « N° 12 reconnu » : la pastille le montre ; seule l'ancienne encore en ligne demande un geste
          const anc = /^\d{4,15}$/.test(String(d.ancien || '')) ? String(d.ancien) : '';
          // L'ancienne PROUVÉE encore en ligne : le bouton OUVRE son annonce (la supprimer reste SON clic, confirmé par Vinted).
          if (d.issue === 'ancienne' && anc) { coin.setAttribute('data-ancienne', anc); etapes.push({ texte: T('ancienne_en_ligne', { num }), humeur: 'souci', ms: 12000, fermable: true, ferme: 'ancienne|' + anc, actes: [bouton(T('ancienne_b'), () => { try { location.href = location.origin + '/items/' + anc; } catch (_) {} })] }); }
          if (etapes.length) dire(etapes);
          continue;
        }
        // 21 déc. (<robot-bordereau-capte-regle> du fond) : « Bordereau capté · N° 214 · Air Max 90 · compte », ou regroupé
        //   « 3 bordereaux captés » avec leurs fiches ; dit ici ⇒ retiré de la file (aucun autre onglet ne le redit) et la trace
        //   des bordereaux avance (`marquerBordsDits` : jamais redit en « Lu, dans VRM »).
        if (d.issue === 'ok' && Array.isArray(d.fiches) && d.fiches.length) {
          try { chrome.storage.local.get('vrmRobotDits', (g) => { void chrome.runtime.lastError; const x = g && Array.isArray(g.vrmRobotDits) ? g.vrmRobotDits : []; chrome.storage.local.set({ vrmRobotDits: x.filter((y) => !(y && y.id === d.id)) }, () => { void chrome.runtime.lastError; }); }); } catch (_) {}
          marquerBordsDits();
          const n = Math.max(d.fiches.length, Number(d.n) || 0), f0 = d.fiches[0];
          const num0 = /^[A-Za-z]{0,3}\d{1,7}$/.test(String(f0.numero || '')) ? String(f0.numero) : '';
          const nom = String(d.nom || '').slice(0, 40);
          const texte = n === 1 ? [T('bord_capte'), num0 ? 'N° ' + num0 : '', String(f0.titre || '').slice(0, 60), nom].filter(Boolean).join(' · ') : [T('bords_captes', { n }), nom].filter(Boolean).join(' · ');
          coin.setAttribute('data-bord-capte', String(n) + ':' + d.fiches.map((f) => f.id).join(','));
          const fichesB = n > 1 ? d.fiches.map((f) => ({ id: f.id, titre: f.titre || '', numero: f.numero || '', sorte: 'bordereaux' })) : null;
          dire([Object.assign({ texte, coche: true, humeur: 'content', ms: n > 1 ? 3600 : 2600 }, fichesB ? { fiches: fichesB, site: d.p, total: n } : {})]);
          continue;
        }
        if (d.issue === 'ok') dire([{ texte: num ? T('bord_num', { num }) : T('bords', { n: 1 }), coche: true, humeur: 'content', ms: 2200 }]);
        // (« garde » : renvoyé seul, dans la fiche — <robot-parle-vrai>)
        else if (d.issue === 'ko') dire([{ texte: num ? T('bord_ko_num', { num }) : T('bord_ko'), humeur: 'souci', ms: 3600 }]);
      }
    };
    if (liste) { faire(liste); return; }
    try { chrome.storage.local.get('vrmRobotDits', (g) => { void chrome.runtime.lastError; faire(g && g.vrmRobotDits); }); } catch (_) {}
  }
  // 5.621 (`robotlu`, <robot-lu-regle> du fond) : CE QUE CHAQUE LECTURE A ÉCRIT — « Lu : 12 annonces (+2), 3 j’aime (+—) ».
  //   Une entrée = une écriture ACCEPTÉE par la base (des nombres : `lus`, `nv` ; `nv: null` = nouveaux pas sus ⇒ « +— »).
  //   Dite une fois, onglet visible, même site, même compte, moins de 2 min ; les entrées arrivées ensemble (1,2 s) font UNE
  //   phrase ; la même lecture redite à l'identique sans rien de nouveau se tait 10 min (`LUS_REDIT`). Le réglage choisit
  //   les sortes (« Seulement les ventes » : ventes et bordereaux ; « Ventes, achats, messages » : ces sortes et les bordereaux).
  const LUS_VUS = new Set(), LUS_REDIT = new Map();
  const LUS_ORDRE = ['ventes', 'achats', 'bordereaux', 'messages', 'offres', 'aimes', 'annonces', 'codes', 'versements', 'numerotes'];
  const cleCompteLu = (c) => String(c == null ? '' : c).replace(/^lbc-account:/i, '');
  let lusAttente = null;
  // 20 déc. (`robotdiff`, <robot-changements-regle> du fond) : une entrée qui NOMME ses changements (`tx` : les phrases du fond,
  //   dans les cinq langues — « 1 nouvelle vente : Nike Air Max 90, 45 € ») est dite telle quelle, une phrase par bulle ; une
  //   entrée `calme` (rien n'a changé, la 1re fois de la visite) dit « Tout est à jour », court. Les nombres restent pour une
  //   lecture qui ne dit pas qui sont ses lignes (bordereaux, codes, Leboncoin et Vestiaire tant que leur capture ne les donne pas).
  let txAttente = null;
  function direChangements() {
    if (direChangements.t) return;
    direChangements.t = setTimeout(() => {
      direChangements.t = null;
      const a = txAttente; txAttente = null;
      if (!a) return;
      const textes = a.textes.slice(0, 2);   // <robot-parle-vrai> : deux au plus, le reste dans son journal
      if (textes.length) {
        coin.setAttribute('data-lu-change', a.sortes.join(','));
        noterDit(a.sortes);
        coin.setAttribute('data-lu-change-n', String(textes.length));
        dire(textes.map((texte, i) => ({ texte, coche: i === 0, humeur: 'content', ms: Math.min(5200, 1800 + texte.length * 35) })));
      }   // (« Tout est à jour » : retiré le 26 déc. — une liste d'un compte ne dit rien des autres)
    }, 1200);
  }
  function lireLus(liste) {
    if (!Array.isArray(liste)) { try { chrome.storage.local.get('vrmRobotLus', (g) => { void chrome.runtime.lastError; lireLus(g && Array.isArray(g.vrmRobotLus) ? g.vrmRobotLus : []); }); } catch (_) {} return; }
    if (document.visibilityState !== 'visible' || !ici || !ici.site || ici.outil || reglage === 'non') return;
    for (const x of liste.slice(-20)) {
      if (!x || !x.id || LUS_VUS.has(x.id) || x.p !== ici.site || cleCompteLu(x.c) !== cleCompteLu(ici.compte) || !(Date.now() - Number(x.at || 0) < 120000)) continue;
      LUS_VUS.add(x.id);
      // 20 déc. : un AVIS (adresse réapprise / illisible) — une ligne, dite une fois, même site, même compte.
      if (x.s === 'avis') { if (/^cloche_(reapprise|illisible)$/.test(String(x.a || ''))) { coin.setAttribute('data-avis', String(x.a)); if (x.a === 'cloche_illisible') dire([{ texte: T('avis_' + x.a), humeur: x.a === 'cloche_reapprise' ? 'content' : 'souci', ms: 4000 }]); } continue; }
      if (!(Number.isSafeInteger(x.lus) && x.lus > 0) || !LUS_ORDRE.includes(x.s)) continue;
      if (reglage === 'ventes' && x.s !== 'ventes' && x.s !== 'bordereaux') continue;
      if (reglage === 'essentiel' && !ESSENTIEL.has(x.s)) continue;
      if ((x.tx && typeof x.tx === 'object') || x.calme === true) {
        const l = x.tx && typeof x.tx === 'object' ? (Array.isArray(x.tx[langue()]) ? x.tx[langue()] : Array.isArray(x.tx.fr) ? x.tx.fr : []) : [];
        txAttente = txAttente || { textes: [], sortes: [], calme: false };
        for (const t of l) if (typeof t === 'string' && t && t.length <= 400 && !txAttente.textes.includes(t)) txAttente.textes.push(t);
        if (l.length && !txAttente.sortes.includes(x.s)) txAttente.sortes.push(x.s);
        if (x.calme === true) txAttente.calme = true;
        direChangements();
        continue;
      }
      const k = x.s + '|' + x.lus, avant = LUS_REDIT.get(x.s);
      if (!(x.nv > 0) && avant && avant.k === k && Date.now() - avant.t < 600000) continue;   // la même lecture, rien de neuf : déjà dite
      LUS_REDIT.set(x.s, { k, t: Date.now() });
      lusAttente = lusAttente || {};
      const a = lusAttente[x.s] || { lus: 0, nv: 0 };
      a.lus += x.lus; a.nv = a.nv == null || x.nv == null ? null : a.nv + x.nv;
      lusAttente[x.s] = a;
    }
    if (!lusAttente || lireLus.t) return;
    lireLus.t = setTimeout(() => {
      lireLus.t = null;
      const g = lusAttente; lusAttente = null;
      // 26 déc. : ce qui est NEUF seulement (« 2 bordereaux récupérés »), jamais le nombre de lignes relues ni « (+—) ».
      const morceaux = LUS_ORDRE.filter((s) => g && g[s] && g[s].nv > 0 && DIT_NOMBRE.has(s)).map((s) => T(s === 'aimes' ? 'lu_aimes' : s, { n: g[s].nv }));
      if (!morceaux.length) return;
      coin.setAttribute('data-lu', LUS_ORDRE.filter((s) => g[s]).map((s) => `${s}:${g[s].lus}:${g[s].nv == null ? '-' : g[s].nv}`).join(','));
      if (g.bordereaux && !g.bordereaux.trace) marquerBordsDits();
      // 29 déc. (<robot-bilan-regle>) : le bilan de la MÊME lecture, s'il attend, s'ajoute à CETTE ligne (une bulle, pas deux).
      const ditesLu = LUS_ORDRE.filter((x) => g && g[x] && g[x].nv > 0 && DIT_NOMBRE.has(x)).slice(0, 2);
      noterDit(ditesLu);
      const bl = prendreBilan();
      const texteLu = morceaux.slice(0, 2).join(', ');
      dire([Object.assign({ texte: bl ? texteLu + ' · ' + bl.texte : texteLu, coche: true, humeur: 'content', ms: bl ? 4200 : 3000 }, bl ? { actes: [bl.lien] } : {})]);
    }, 1200);
  }
  // 5.655 (15 déc., `minitel`, Julien : « et le robot doit aussi dire qu'il capte les bordereaux sur ordi ») — LES BORDEREAUX
  //   RANGÉS PENDANT QU'IL N'ÉTAIT PAS SUR LA PAGE. Le lot et `vrmRobotLus` ne vivent que 2 min et seulement dans l'onglet visible
  //   du même compte : un bordereau rangé pendant qu'il était ailleurs (VRM, un autre onglet, l'ordinateur en veille) n'était
  //   jamais dit. La trace du fond (`vrmDerniersLus`, <derniers-lus-regle> : écritures ACCEPTÉES seulement) les garde 48 h : à
  //   la page suivante du MÊME site et du MÊME compte, ceux de moins de 24 h pas encore dits le sont, UNE fois (marque partagée
  //   `vrmRobotBordsDits`, posée AVANT de parler : marque pas posée ⇒ rien n'est dit) — « Lu, dans VRM : 2 bordereaux ».
  //   Dit en direct (lot, `vrmRobotLus`) ⇒ la marque avance aussi (jamais deux fois). « Non » ou « dire ce que VRM capte »
  //   coupé ⇒ rien.
  const BORDS_DITS = 'vrmRobotBordsDits';
  let bordsEnVol = false;
  const cleBords = () => (ici && ici.site ? ici.site + ':' + cleCompteLu(ici.compte) : '');
  function marquerBordsDits() {
    const k = cleBords(); if (!k || !ici.compte) return;
    try { chrome.storage.local.get(BORDS_DITS, (g) => { void chrome.runtime.lastError; const m = Object.assign({}, (g && g[BORDS_DITS]) || {}); m[k] = Date.now(); const garde = {}; for (const c of Object.keys(m).slice(-20)) garde[c] = m[c]; try { chrome.storage.local.set({ [BORDS_DITS]: garde }); } catch (_) {} }); } catch (_) {}
  }
  async function lireBords() {
    if (bordsEnVol || !ici || !ici.site || !ici.compte || ici.outil || ici.coupe === true || reglage === 'non' || document.visibilityState !== 'visible') return;
    bordsEnVol = true;
    try {
      const k = cleBords();
      let g; try { g = await chrome.storage.local.get(['vrmDerniersLus', BORDS_DITS, 'vrmRobotLus']); } catch (_) { return; }
      const e = g && g.vrmDerniersLus && g.vrmDerniersLus.v === 1 && g.vrmDerniersLus.c ? g.vrmDerniersLus.c[k] : null;
      if (!e || !Array.isArray(e.b)) return;
      const m = Object.assign({}, g[BORDS_DITS] || {});
      const depuis = Number(m[k]) || 0, t = Date.now();
      // 29 déc. (revue) : la même écriture acceptée est AUSSI en direct (`vrmRobotLus`, 2 min) — dite par `lireLus`, jamais
      //   recomptée ici (un bordereau = « 1 bordereau », pas 2). La trace ne dit que ce qui est plus ancien que le direct.
      const direct = (Array.isArray(g.vrmRobotLus) ? g.vrmRobotLus : []).filter((x) => x && x.s === 'bordereaux' && x.p === ici.site && cleCompteLu(x.c) === cleCompteLu(ici.compte) && t - Number(x.at || 0) < 120000).map((x) => Number(x.at) || t);
      const borne = direct.length ? Math.min(...direct) - 5000 : Infinity;
      const recents = e.b.filter((x) => x && Number(x.at) > depuis && t - Number(x.at) < 24 * 3600000);
      if (!recents.length) return;
      const neufs = recents.filter((x) => Number(x.at) < borne);
      m[k] = Math.max(t, ...recents.map((x) => Number(x.at)));
      try { await chrome.storage.local.set({ [BORDS_DITS]: m }); } catch (_) { return; }   // marque pas posée ⇒ rien n'est dit
      if (!neufs.length) return;
      lusAttente = lusAttente || {};
      const a = lusAttente.bordereaux || { lus: 0, nv: 0 };
      a.lus += neufs.length; a.nv = a.nv == null ? null : a.nv + neufs.length; a.trace = true;
      lusAttente.bordereaux = a;
      coin.setAttribute('data-bords-trace', String(neufs.length));
      lireLus([]);
    } finally { bordsEnVol = false; }
  }
  // 15 déc. (`robotfavoris`, Julien : « le petit robot qui met, lorsque l'on se reconnecte, je vois que tu as des nouveaux
  //   favoris, je vais les envoyer… Si l'envoi des favoris a été fait… tout clair, net, précis ») — LA SÉRIE DE L'AGENT DES
  //   FAVORIS du compte de L'ONGLET (`capteFavoris` : le fond la tient, règle src/robotFavoris.js) : « Tu as 4 nouveaux
  //   favoris. J’envoie le premier maintenant, puis un toutes les 1 à 2 min. » → « 2/4 envoyés » → « Fait : 3 messages, dont 1 lot pour @x » ;
  //   un arrêt dit sa raison et le geste. Chaque version (id + n) est dite UNE fois, dans l'onglet visible (marque partagée
  //   `vrmRobotFavDits`, par compte) ; à la première page de Vinted (le retour), une série EN COURS se redit. Réglage
  //   « Seulement les ventes » ou « Non » ⇒ il se tait. Rien n'est deviné : pas de série lue ⇒ rien.
  const RF_DITS = 'vrmRobotFavDits';
  let rfEnVol = false;
  const rfHumeur = (etat, code) => (etat === 'fini' || etat === 'cours' ? 'content' : etat === 'annonce' ? 'regarde' : ['pause', 'eteint', 'horaires', 'onglet'].includes(code) ? 'doute' : 'souci');
  // Le geste de l'arrêt, dans le panneau (le lien de l'app, 5.410 : rien ne part, la page s'ouvre) : « Reprendre » de « Tout
  //   arrêter » (Paramètres), « Reprendre » de l'agent ou SON interrupteur (Automatisations → Favoris), un favori « à vérifier » (Favoris).
  const PAGE_GESTE_RF = { tout: 'parametres', pause: 'automatisations', eteint: 'automatisations', geste: 'favoris' };
  const ouvrirPanneauFav = (code) => { try { const u = new URL(location.href); u.searchParams.set('vrm', 'panneau'); u.searchParams.set('page', PAGE_GESTE_RF[code] || 'automatisations'); location.href = u.toString(); } catch (_) {} };
  async function lireFavorisRobot(retour) {
    if (rfEnVol || !ici || ici.site !== 'vinted' || ici.outil || reglage === 'non' || reglage === 'ventes' || document.visibilityState !== 'visible') return;
    rfEnVol = true;
    try {
      const r = await envoyer('capteFavoris');
      if (!r || !r.ok || !r.serie || !Array.isArray(r.phrases) || !r.phrases.length || String(r.compte || '') !== String(ici.compte || '')) return;
      const s = r.serie, cle = String(s.id) + ':' + String(s.n), active = s.etat !== 'fini';
      let m = {}; try { m = (await chrome.storage.local.get(RF_DITS))[RF_DITS] || {}; } catch (_) { return; }
      if (m[r.compte] === cle && !(retour && active)) return;
      m[r.compte] = cle;
      const garde = {}; for (const k of Object.keys(m).slice(-10)) garde[k] = m[k];
      try { await chrome.storage.local.set({ [RF_DITS]: garde }); } catch (_) { return; }   // marque pas posée ⇒ rien n'est dit (jamais deux fois)
      const UIx = window.VRM_UI;
      const textes = r.phrases.map((p) => { try { return UIx && UIx.rfTexte ? UIx.rfTexte(p) : ''; } catch (_) { return ''; } }).filter(Boolean);
      if (!textes.length) return;
      const geste = s.etat === 'arret' && Object.prototype.hasOwnProperty.call(PAGE_GESTE_RF, s.code);
      coin.setAttribute('data-rf', s.etat + (s.code ? ':' + s.code : '') + ':' + s.n);
      dire(textes.map((texte, i) => ({ texte, humeur: rfHumeur(s.etat, s.code), coche: s.etat === 'fini' && i === 0,
        ...(geste && i === 0 ? { actes: [bouton(UIx && UIx.T ? UIx.T('rf_ouvrir') : 'Ouvrir', () => ouvrirPanneauFav(s.code))] } : {}), ms: i === 0 ? (geste ? 5200 : 3400) : 2400 })));
    } finally { rfEnVol = false; }
  }
  // ══ 5.670 (16 déc., `robotjournal`, Julien : « on doit avoir beaucoup plus d'informations avec le robot. On doit tout comprendre
  //   parfaitement ») — SA FICHE ET CE QU'IL DIT À VOIX HAUTE ══════════════════════════════════════════════════════════════════
  //  · Son toucher (relié) ⇒ la fiche : « Maintenant » (UNE phrase : ce que VRM fait, attend, ou le geste qu'il attend de lui),
  //    « Pourquoi ? » ⇒ les chiffres (actions de l'heure, pause, dressing lu, dernier envoi, version) puis ce qu'il a fait (les 20
  //    derniers faits, avec leur heure). Tout vient du fond (`robotEtat`, règle src/robotJournal.js) : rien n'est recalculé ici,
  //    et ce qui n'est pas lu dit « pas su ». Échap ou la croix la ferme ; elle se met à jour seule pendant qu'elle est ouverte.
  //  · À VOIX HAUTE : seulement les arrêts et leurs levées (pause de Vinted, vérification, limite, « Tout arrêter »…), UNE fois
  //    par fait (marque partagée `vrmRobotJournalDits`, posée AVANT de parler : pas posée ⇒ rien n'est dit), onglet visible, même
  //    site et même compte, moins de 2 min ; « Non » ou « Seulement les ventes » ⇒ il se tait (la fiche reste).
  const RJ_DITS = 'vrmRobotJournalDits';
  const RJ_VUS_PAGE = new Set();
  const humeurRj = (ton) => (ton === 'geste' ? 'souci' : ton === 'attente' || ton === 'passu' ? 'doute' : ton === 'travail' ? 'regarde' : 'content');
  let rjOuverte = false, rjDeplie = false, rjCrDeplie = false, rjMinuteur = null, rjEtat = null;
  const CROIX_RJ = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  // 16 déc. (revue #2128) : une fiche redessinée (relecture toutes les 15 s, un fait neuf) GARDE le focus là où il était
  //    (« Pourquoi ? », la croix, la fiche) — jamais perdu en plein milieu d'une lecture au clavier.
  let rjDessin = '';   // 31 déc. (« des petits flashs ») : la même fiche n'est jamais redessinée (relue toutes les 15 s)
  let rjDit = null;    // la réponse à SON toucher (« VRM reprend… »), tenue jusqu'à ce que l'état relu la remplace
  function rendreFicheRj() {
    const e = rjEtat, d = e ? JSON.stringify([rjDeplie, rjCrDeplie, rjDit, e.maintenant, e.sante, e.comptesRendus, e.arret, e.horsLigne, rjDeplie ? [e.details, e.journal] : 0]) : '';
    if (d && d === rjDessin && ficheRj.firstChild) return;
    rjDessin = d;
    const a = ombre.activeElement;
    const sur = !a ? '' : a.hasAttribute('data-rj-pourquoi') ? '[data-rj-pourquoi]' : a.hasAttribute('data-rj-cr') ? '[data-rj-cr]' : a.hasAttribute('data-rj-fermer') ? '[data-rj-fermer]' : a === ficheRj ? 'fiche' : '';
    const haut0 = ficheRj.scrollTop; rendreFicheRjCorps(); if (haut0) ficheRj.scrollTop = haut0;
    if (sur) { try { (sur === 'fiche' ? ficheRj : ficheRj.querySelector(sur)).focus({ preventScroll: true }); } catch (_) {} }
  }
  function rendreFicheRjCorps() {
    const e = rjEtat; if (!e || !e.ok || !e.maintenant) return;
    const u = e.ui || {};
    ficheRj.textContent = '';
    ficheRj.setAttribute('aria-label', u.titre || ''); ficheRj.setAttribute('data-rj-ton', e.maintenant.ton || ''); ficheRj.setAttribute('data-rj-cle', e.maintenant.cle || '');
    const haut = document.createElement('div'); haut.className = 'haut';
    const ti = document.createElement('span'); ti.className = 'titre'; ti.textContent = u.titre || '';
    const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.innerHTML = CROIX_RJ; x.setAttribute('aria-label', u.fermer || ''); x.title = u.fermer || ''; x.setAttribute('data-rj-fermer', '');
    x.addEventListener('click', () => fermerFicheRj());
    haut.append(ti, x);
    const m = document.createElement('b'); m.className = 'mtn'; m.textContent = e.maintenant.texte; m.setAttribute('data-rj-maintenant', e.maintenant.cle || '');
    ficheRj.append(haut, m);
    // 31 déc. (photo de Julien : « Tout est arrêté : touche Reprendre », et aucun bouton) : le geste demandé est DANS la fenêtre.
    const hl = Array.isArray(e.horsLigne) ? e.horsLigne : [];
    if (rjDit) { m.textContent = rjDit.texte; m.setAttribute('role', 'status'); }
    if (e.arret || hl.length) {
      const g = document.createElement('div'); g.className = 'gestes rj'; g.setAttribute('data-rj-gestes', '');
      if (e.arret) {
        const br = document.createElement('button'); br.type = 'button'; br.className = 'act'; br.setAttribute('data-rj-reprendre', ''); br.textContent = u.reprendre || '';
        if (rjDit && rjDit.enVol) { br.disabled = true; br.textContent = u.repart || ''; }
        br.addEventListener('click', async () => {
          if (br.disabled) return;
          br.disabled = true; br.textContent = u.repart || '';   // vu tout de suite
          const r = await envoyer('toutReprendre');
          const ok = !!(r && r.ok); rjDit = { texte: ok ? u.repris : u.pasRepris };
          if (ok && rjEtat) rjEtat = Object.assign({}, rjEtat, { arret: false, horsLigne: [] });
          rjDessin = ''; rendreFicheRj();
          setTimeout(() => { rjDit = null; lireEtatRj().then(() => { if (rjOuverte) rendreFicheRj(); }); }, ok ? 6000 : 3000);
        });
        g.appendChild(br);
      }
      for (const x of hl.slice(0, 3)) {
        const p = document.createElement('p'); p.className = 'rien'; p.setAttribute('data-rj-hors-ligne', x.id); p.textContent = String(u.horsLigne || '{x}').replace(/ (?=:)/g, '\u00a0').replace('{x}', [x.num ? 'N° ' + x.num : '', x.titre || ''].filter(Boolean).join(' · ') || '—');
        const b = document.createElement('button'); b.type = 'button'; b.className = 'act sec'; b.setAttribute('data-rj-remettre', x.id); b.textContent = u.remettre || '';
        b.addEventListener('click', async () => { if (b.disabled) return; b.disabled = true; b.textContent = u.repart || ''; const r = await envoyer('remettreEnLigne', { id: x.id, confirme: true }); if (!(r && r.ok)) { b.disabled = false; b.textContent = u.remettre || ''; p.textContent = (r && r.raison) || u.pasRepris || ''; return; } setTimeout(() => lireEtatRj().then(() => { if (rjOuverte) rendreFicheRj(); }), 4000); });
        g.append(p, b);
      }
      ficheRj.appendChild(g);
    }
    // 23 déc. (5.774, `santejour`) : la ligne du bilan de santé du jour, tant qu'elle tient (rien quand tout va bien).
    if (e.sante && e.sante.texte) { const sa = document.createElement('p'); sa.className = 'rien'; sa.setAttribute('data-rj-sante', e.sante.k || ''); sa.textContent = e.sante.texte; ficheRj.appendChild(sa); }
    // 23 déc. (5.774, « Que s'est-il passé ? ») : chaque action ratée — quoi, parti ou non (prouvé, sinon « pas su »), le geste.
    //   Un toucher ouvre la liste ; aucune action ratée ⇒ aucun bouton (jamais une carte de reproche).
    if (Array.isArray(e.comptesRendus) && e.comptesRendus.length) {
      const bc = document.createElement('button'); bc.type = 'button'; bc.className = 'pq'; bc.setAttribute('data-rj-cr', String(e.comptesRendus.length)); bc.setAttribute('aria-expanded', rjCrDeplie ? 'true' : 'false');
      // « 1 message n’est pas parti · Voir » : ce qui s'est passé, dit ; sinon « N actions n’ont pas abouti · Voir ».
      const nC = e.comptesRendus.length, msgs = e.comptesRendus.every((x) => ['message', 'reponse', 'favori', 'lot', 'relance'].includes(x.s) && x.parti === 'non');
      bc.textContent = String((msgs ? (nC > 1 ? u.crMsgN : u.crMsg1) : (nC > 1 ? u.crN : u.cr1)) || '').replace('{x}', String(nC));
      bc.addEventListener('click', (ev) => { const parPointeur = rjPointeur || (ev && ev.detail > 0); rjCrDeplie = !rjCrDeplie; rendreFicheRj(); if (parPointeur) focusRj(true); });   // au clavier, le focus reste sur ce bouton
      ficheRj.appendChild(bc);
      if (rjCrDeplie) {
        const ul = document.createElement('ul'); ul.className = 'jr'; ul.setAttribute('data-rj-cr-liste', String(e.comptesRendus.length));
        for (const c of e.comptesRendus) {
          const li = document.createElement('li'); li.setAttribute('data-rj-cr-parti', c.parti || ''); li.setAttribute('data-rj-cr-geste', c.geste || '');
          const tm = document.createElement('time'); tm.dateTime = new Date(Number(c.at)).toISOString(); tm.textContent = c.heure || '';
          const t = document.createElement('span'); const b = document.createElement('b'); b.textContent = [c.quoi, c.titre].filter(Boolean).join(' · ');
          t.append(b, document.createElement('br'), document.createTextNode([c.raison, c.partiTexte, c.reessayer ? '' : c.gesteTexte].filter(Boolean).join(' · ')));
          // <cr-vrai-regle> SES gestes : « Réessayer » quand VRM sait le refaire sans doublon, « Ignorer » toujours (la ligne ne revient plus).
          const gs = document.createElement('span'); gs.className = 'gestes rj';
          const retirer = () => { rjEtat = Object.assign({}, rjEtat, { comptesRendus: (rjEtat.comptesRendus || []).filter((y) => y.id !== c.id) }); rendreFicheRj(); };
          if (c.reessayer) { const br = document.createElement('button'); br.type = 'button'; br.className = 'act'; br.setAttribute('data-rj-cr-reessayer', c.id); br.textContent = u.reessayer || '';
            br.addEventListener('click', async () => { if (br.disabled) return; br.disabled = true; br.textContent = u.repart || ''; const r = await envoyer('crGeste', { quoi: 'reessayer', id: c.id, confirme: true }); if (r && r.ok) { retirer(); return; } br.disabled = false; br.textContent = u.reessayer || ''; b.textContent = [c.quoi, c.titre].filter(Boolean).join(' · '); t.lastChild.textContent = (r && r.raison) || u.pasRepris || ''; });
            gs.appendChild(br); }
          const bi = document.createElement('button'); bi.type = 'button'; bi.className = 'act sec'; bi.setAttribute('data-rj-cr-ignorer', c.id); bi.textContent = u.ignorer || '';
          bi.addEventListener('click', async () => { bi.disabled = true; const r = await envoyer('crGeste', { quoi: 'ignorer', id: c.id }); if (r && r.ok) retirer(); else bi.disabled = false; });
          gs.appendChild(bi);
          const col = document.createElement('div'); col.className = 'crc'; col.append(t, gs);
          li.append(tm, col); ul.appendChild(li);
        }
        ficheRj.appendChild(ul);
      }
    }
    const pq = document.createElement('button'); pq.type = 'button'; pq.className = 'pq'; pq.setAttribute('data-rj-pourquoi', ''); pq.setAttribute('aria-expanded', rjDeplie ? 'true' : 'false');
    pq.textContent = u.pourquoi || '';
    pq.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${rjDeplie ? 'M3 7.5l3-3 3 3' : 'M3 4.5l3 3 3-3'}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
    pq.addEventListener('click', (ev) => { const parPointeur = rjPointeur || (ev && ev.detail > 0); rjDeplie = !rjDeplie; rendreFicheRj(); focusRj(parPointeur); });
    ficheRj.appendChild(pq);
    if (rjDeplie) {
      const plus = document.createElement('div'); plus.className = 'plus'; plus.setAttribute('data-rj-plus', '');
      const det = document.createElement('ul'); det.className = 'det';
      for (const d of e.details || []) { const li = document.createElement('li'); li.textContent = d.texte; li.setAttribute('data-rj-detail', d.cle || ''); det.appendChild(li); }
      const h = document.createElement('h4'); h.textContent = u.journal || '';
      plus.append(det, h);
      if (!Array.isArray(e.journal)) { const p = document.createElement('p'); p.className = 'rien'; p.textContent = u.journal0 || ''; p.setAttribute('data-rj-journal', 'passu'); plus.appendChild(p); }
      else if (!e.journal.length) { const p = document.createElement('p'); p.className = 'rien'; p.textContent = u.vide || ''; p.setAttribute('data-rj-journal', 'vide'); plus.appendChild(p); }
      else {
        const jr = document.createElement('ul'); jr.className = 'jr'; jr.setAttribute('data-rj-journal', String(e.journal.length));
        for (const j of e.journal) {
          const li = document.createElement('li'); li.setAttribute('data-rj-fait', j.k || '');
          const tm = document.createElement('time'); tm.dateTime = new Date(Number(j.at)).toISOString(); tm.textContent = j.heure || '';
          const t = document.createElement('span'); t.textContent = j.texte;
          li.append(tm, t);
          if (Number(j.x) > 1) { const f = document.createElement('span'); f.className = 'fois'; f.textContent = '×' + Number(j.x); li.appendChild(f); }
          jr.appendChild(li);
        }
        plus.appendChild(jr);
      }
      ficheRj.appendChild(plus);
    }
  }
  async function lireEtatRj() { const e = await envoyer('robotEtat', { langue: langue() }); if (e && e.ok && e.maintenant) rjEtat = e; return rjEtat; }
  async function ouvrirFicheRj(parPointeur) {
    if (!(await lireEtatRj())) return;
    rjOuverte = true; rendreFicheRj();
    ficheRj.hidden = false; coin.setAttribute('data-humeur', humeurRj(rjEtat.maintenant.ton));
    if (!reduit() && ficheRj.animate) ficheRj.animate([{ transform: 'translateY(10px) scale(.97)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    focusRj(parPointeur);
    clearInterval(rjMinuteur); rjMinuteur = setInterval(() => { if (rjOuverte && document.visibilityState === 'visible') lireEtatRj().then(() => { if (rjOuverte) rendreFicheRj(); }); }, 15000);
  }
  function fermerFicheRj() {
    rjOuverte = false; clearInterval(rjMinuteur); rjMinuteur = null;
    if (!coin.hasAttribute('data-parle')) coin.removeAttribute('data-humeur');
    const fin = () => { ficheRj.hidden = true; ficheRj.removeAttribute('data-part'); ficheRj.textContent = ''; rjDessin = ''; rjDit = null; };
    if (reduit()) { fin(); return; }
    ficheRj.setAttribute('data-part', ''); setTimeout(fin, 220);
    try { bot.focus({ preventScroll: true }); } catch (_) {}
  }
  ficheRj.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); fermerFicheRj(); } });
  // Les faits NOUVEAUX du journal (une identité jamais vue par cette page) ⇒ le fond dit lesquels sont à dire, et la fiche ouverte
  //   se met à jour. Rien de neuf ⇒ aucune question au fond.
  let rjEnVol = false, rjRelire = null;
  function lireJournalRj(liste) {
    if (Array.isArray(liste)) {
      let neuf = false;
      for (const x of liste.slice(0, 30)) if (x && x.id && !RJ_VUS_PAGE.has(x.id)) { RJ_VUS_PAGE.add(x.id); neuf = true; }
      if (!neuf && !rjOuverte) return;
    }
    clearTimeout(rjRelire);
    rjRelire = setTimeout(async () => {
      if (rjEnVol || !ici || !ici.site || ici.outil || document.visibilityState !== 'visible') return;
      rjEnVol = true;
      try {
        const e = await lireEtatRj();
        if (!e) return;
        if (rjOuverte) rendreFicheRj();
        for (const j of e.journal || []) RJ_VUS_PAGE.add(j.id);
        if (reglage === 'non' || reglage === 'ventes' || !Array.isArray(e.aDire) || !e.aDire.length) return;
        let m = []; try { const g = (await chrome.storage.local.get(RJ_DITS))[RJ_DITS]; m = Array.isArray(g) ? g : []; } catch (_) { return; }
        const a = e.aDire.filter((x) => x && x.id && !m.includes(x.id));
        if (!a.length) return;
        try { await chrome.storage.local.set({ [RJ_DITS]: m.concat(a.map((x) => x.id)).slice(-60) }); } catch (_) { return; }   // marque pas posée ⇒ rien n'est dit
        coin.setAttribute('data-rj-dit', a.map((x) => x.k).join(','));
        const ton = e.maintenant && e.maintenant.ton;
        dire(a.slice(-2).map((x, i) => ({ texte: x.texte, humeur: i === 0 ? humeurRj(ton === 'repos' || ton === 'travail' ? 'repos' : ton) : undefined, ms: 3400 })));
      } finally { rjEnVol = false; }
    }, 700);
  }
  // ══ 5.656 (`publierpret`, 15 déc. — Julien : « Dès qu'on allume l'extension, le robot demande pour publier et on publie »)
  //    LE ROBOT QUI DEMANDE ═══════════════════════════════════════════════════════════════════════════════════════════════
  //  Les articles préparés « pour plus tard » pour le compte de L'ONGLET (le fond les lit : `publierPrets`) : « 3 articles prêts
  //  à publier. Je les publie ? » + la pile (photo, N°, titre, prix) + [Publier] [Plus tard] [Voir]. Rien ne part sans SON
  //  « Publier ». Puis la série, une à la fois, par les chemins gardés du fond : « Je publie N° 12… » → « 1/3 en ligne · N° 12 »
  //  (seulement avec l'identifiant rendu par le site) → « La suivante vers 14:32. » → le bilan. Un arrêt dit SA raison et
  //  « Ouvrir VRM ». « Plus tard » : plus de question jusqu'à la prochaine ouverture du navigateur. Une question laissée sans
  //  réponse ne revient qu'après 20 min ou quand la liste change (jamais harcelé). Le réglage « Non » laisse passer CETTE
  //  question (c'est son travail préparé qui attend), rien d'autre.
  const PUB_DEMANDE = 'vrmRobotPubDemande', PUB_FIN = 'vrmRobotPubFin';
  let pubEnVol = false, pubMinute = null, pubSerieVue = null, pubRates = 0;
  const pubDits = new Set();
  const surTelephone = () => { try { return !!(globalThis.VRM_UI && globalThis.VRM_UI.telephone && globalThis.VRM_UI.telephone()); } catch (_) { return false; } };
  const ouvrirVrmPub = () => { try { window.open('https://vrm.center/?tab=annonces', '_blank', 'noopener'); } catch (_) {} };
  async function lirePublierRobot(retour) {
    if (pubEnVol || !ici || !['vinted', 'leboncoin', 'vestiaire'].includes(ici.site) || ici.outil || document.visibilityState !== 'visible') return;
    // <robot-ordinateur-regle> L'iPhone (paquet Orion) : le robot ne pose JAMAIS la question de publier (ordinateur seulement).
    if (surTelephone()) { coin.setAttribute('data-pub', 'telephone'); return; }
    // </robot-ordinateur-regle>
    pubEnVol = true;
    try {
      const r = await envoyer('publierPrets');
      if (!r || !r.ok || r.site !== ici.site) return;
      if (r.telephone) { coin.setAttribute('data-pub', 'telephone'); return; }
      if (r.serie && !r.serie.fini) { suivreSerie(r, retour); return; }
      if (r.serie && r.serie.fini && pubSerieVue !== r.serie.id) {   // finie pendant qu'il était sur une autre page : le bilan, une fois
        let fin = ''; try { fin = (await chrome.storage.local.get(PUB_FIN))[PUB_FIN] || ''; } catch (_) { fin = r.serie.id; }
        if (fin !== r.serie.id) { pubSerieVue = r.serie.id; for (const x of r.serie.enLigne) pubDits.add(r.serie.id + ':ok:' + x.numero); direSerie(r.serie); }
      }
      const prets = Array.isArray(r.prets) ? r.prets : [];
      coin.setAttribute('data-pub-prets', String(prets.length));
      coin.setAttribute('data-pub-attendent', String(Number(r.nAttendent) || 0));
      if (r.plusTard) return;
      // « Brouillon d'abord » : chaque brouillon rangé sur Vinted est dit UNE fois (par sa clé), avec [Relire] [Mettre en ligne].
      for (const b of Array.isArray(r.brouillons) ? r.brouillons : []) direBrouillon(b);
      const att = Array.isArray(r.attendent) ? r.attendent : [];
      if (!prets.length && !att.length) return;
      const sig = prets.map((p) => p.cle).join(',') + '|' + att.map((a) => a.numero + ':' + a.premier).join(',');
      let m = {}; try { m = (await chrome.storage.local.get(PUB_DEMANDE))[PUB_DEMANDE] || {}; } catch (_) { return; }
      const k = r.site + ':' + r.compte, d = m[k];
      if (d && d.sig === sig && Date.now() - Number(d.at || 0) < 20 * 60000) return;
      m[k] = { sig, at: Date.now() };
      try { await chrome.storage.local.set({ [PUB_DEMANDE]: m }); } catch (_) { return; }
      if (prets.length) demanderPublier(r, prets);
      else direAttendent(att, Number(r.nAttendent) || att.length, false);
    } finally { pubEnVol = false; }
  }
  const nomChamp = (k) => { try { const P = globalThis.VRM_PUBLIER; return P && P.MOTS['m_' + k] ? P.T('m_' + k) : k; } catch (_) { return k; } };
  // Les articles qui attendent un champ (« Fiche prête à 100 % ») : jamais proposés ; le premier est nommé, [Compléter]
  // ouvre le panneau SUR ce champ. `autres` : dit après la question (« 2 autres attendent un champ »).
  function direAttendent(att, n, autres) {
    if (!n || !att.length) return;
    const a = att[0];
    const ouvrirChamp = () => { try { const u = new URL(location.href); u.searchParams.set('vrm', 'panneau'); u.searchParams.set('page', 'publier'); u.searchParams.set('ids', a.id); if (a.premier) u.searchParams.set('champ', a.premier); location.href = u.toString(); } catch (_) {} };
    const b = bouton(T('pub_completer'), ouvrirChamp); b.setAttribute('data-pub-completer', a.premier || ''); b.className = 'act sec';
    dire([{ texte: autres ? T('pub_attendent', { n }) : n === 1 ? T('pub_manque', { num: a.numero, l: nomChamp(a.premier) }) : T('pub_attendent0', { n }), humeur: 'doute', actes: [b], ms: 5200, force: true }]);
  }
  function direBrouillon(b) {
    if (!b || !b.cle || pubDits.has('brouillon:' + b.cle)) return;
    pubDits.add('brouillon:' + b.cle);
    const relire = bouton(T('pub_relire'), () => { try { window.open(b.lien, '_blank', 'noopener'); } catch (_) {} }); relire.className = 'act sec'; relire.setAttribute('data-pub-relire', '');
    let parti = false;
    const mettre = bouton(T('pub_mettre'), async () => {
      if (parti) return; parti = true; enCours(mettre, true);
      const x = await envoyer('publierEnLigne', { cle: b.cle, confirme: true });
      if (!x) { parti = false; enCours(mettre, false); } else { enCours(mettre, false); mettre.disabled = true; }   // pas de réponse du fond : rien n'est parti, le bouton se retente
      coin.setAttribute('data-pub-brouillon', x && x.ok ? 'en-ligne' : 'ko');
      dire([x && x.ok ? { texte: T('pub_mis', { num: b.numero }), coche: true, humeur: 'content', ms: 3000, force: true } : { texte: T('pub_pas_mis', { r: raisonDite(x && x.raison, 120) || T('pub_ko') }), humeur: 'souci', ms: 5200, force: true }]);
    });
    mettre.setAttribute('data-pub-mettre', b.cle);
    coin.setAttribute('data-pub-brouillon', 'question');
    dire([{ texte: T('pub_brouillon', { num: b.numero }), humeur: 'regarde', actes: [relire, mettre], ms: 30000, force: true }]);
  }
  // 5.656 (15 déc., Julien : « je vais publier que 1. Je dois avoir la liste qui déroule, comme ça je dis lequel je veux
  //   publier ou pas ») : « Voir » (ou la carte) déroule SUR PLACE la liste de CHAQUE article prêt — vignette, site · compte,
  //   titre, N° · prix — une case par article, TOUTES cochées ; il décoche ce qu'il ne veut pas. Le bouton dit « Publier 3 »
  //   selon SA sélection ; 0 ⇒ éteint, et c'est dit. La série ne publie QUE les cochés ; les décochés restent en attente
  //   (rien d'annulé) et ne sont pas reproposés avant la prochaine ouverture du navigateur (`PR_ECARTES`, le fond).
  function demanderPublier(r, prets) {
    let repondre; const attente = new Promise((ok) => { repondre = ok; });
    let reponse = '', ouvert = false;
    const coches = new Set(prets.map((p) => p.cle));
    const motOui = (k) => (k > 1 && k === prets.length ? T('pub_oui_tout') : T('pub_oui_n', { k }));
    const choisir = (x) => () => {
      if (reponse || (x === 'oui' && !coches.size)) return;
      reponse = x; acts.querySelectorAll('button').forEach((b) => { b.disabled = true; }); liste.querySelectorAll('input').forEach((c) => { c.disabled = true; }); repondre();
    };
    const bOui = bouton(motOui(prets.length), choisir('oui')); bOui.setAttribute('data-pub-oui', '');
    const bTard = bouton(T('pub_tard'), choisir('tard')); bTard.setAttribute('data-pub-tard', ''); bTard.className = 'act sec';
    const bVoir = bouton(T('pub_voir'), () => basculer()); bVoir.setAttribute('data-pub-voir', ''); bVoir.className = 'act sec'; bVoir.setAttribute('aria-expanded', 'false');
    const majOui = () => {
      bOui.textContent = motOui(coches.size); bOui.disabled = !coches.size || !!reponse; bOui.setAttribute('data-pub-n', String(coches.size));
      note.textContent = coches.size ? '' : T('pub_aucun'); note.hidden = !!coches.size; coin.setAttribute('data-pub-coches', String(coches.size));
    };
    const ligne = (p) => {
      const l = document.createElement('label'); l.className = 'ligne'; l.setAttribute('data-pub-ligne', p.cle); l.setAttribute('data-coche', '1');
      const c = document.createElement('input'); c.type = 'checkbox'; c.checked = true; c.setAttribute('aria-label', T('pub_num', { num: p.numero }) + (p.titre ? ' · ' + p.titre : ''));
      c.addEventListener('change', () => { if (c.checked) coches.add(p.cle); else coches.delete(p.cle); l.setAttribute('data-coche', c.checked ? '1' : '0'); majOui(); });
      const vide = () => { const x = document.createElement('i'); x.className = 'ph'; x.setAttribute('data-ph-vide', ''); return x; };
      const photo = (src) => { const im = document.createElement('img'); im.alt = ''; im.referrerPolicy = 'no-referrer'; im.addEventListener('error', () => { try { im.replaceWith(vide()); } catch (_) {} }, { once: true }); im.src = src; return im; };
      let vg = p.photo ? photo(p.photo) : vide();
      if (!p.photo) envoyer('publierVignette', { numero: p.numero }).then((x) => { if (x && x.ok && x.photo && vg.isConnected) { const n = photo(x.photo); vg.replaceWith(n); vg = n; } });
      const t = document.createElement('span'); t.className = 'txt';
      const sur = document.createElement('span'); sur.className = 'sur';
      const A = window.VRM_ACCUEIL; const lg = document.createElement('i'); lg.setAttribute('data-site', r.site || ''); if (A && A.LOGOS && A.LOGOS[r.site]) lg.innerHTML = A.LOGOS[r.site];
      sur.append(lg, document.createTextNode([NOM_SITE[r.site] || '', r.nom || ''].filter(Boolean).join(' · ')));
      const b = document.createElement('b'); b.textContent = p.titre || T('pub_num', { num: p.numero });
      const m = document.createElement('small'); m.textContent = [T('pub_num', { num: p.numero }), p.prix != null ? euros(p.prix) : ''].filter(Boolean).join(' · ');
      t.append(sur, b, m); l.append(c, vg, t);
      return l;
    };
    const basculer = () => {
      if (reponse) return;
      ouvert = !ouvert;
      if (ouvert && !liste.childElementCount) { liste.setAttribute('aria-label', T('pub_liste')); liste.replaceChildren(...prets.map(ligne)); }
      liste.hidden = !ouvert; fiches.hidden = ouvert;
      if (ouvert) coin.setAttribute('data-liste', ''); else coin.removeAttribute('data-liste');
      bVoir.textContent = T(ouvert ? 'pub_replier' : 'pub_voir'); bVoir.setAttribute('aria-expanded', String(ouvert));
      coin.setAttribute('data-pub-liste', ouvert ? 'ouverte' : 'fermee');
      majOui();
    };
    coin.setAttribute('data-pub', 'question'); coin.removeAttribute('data-pub-liste'); coin.setAttribute('data-pub-coches', String(prets.length));
    const fichesP = prets.slice(0, 3).map((p) => ({ id: p.cle, numero: p.numero, titre: p.titre || '', prix: p.prix, photo: p.photo || '' }));
    const nAtt = Number(r.nAttendent) || 0;
    const q = { texte: T('pub_q', { n: prets.length }), fiches: fichesP, site: r.site, total: prets.length, humeur: 'regarde', actes: [bOui, bTard, bVoir], attente, ms: 90000, force: true, tenir: () => ouvert && !reponse, surFiches: () => { if (!ouvert) basculer(); } };   // la carte (la pile) déroule aussi
    dire([q]).then(async () => {
      coin.removeAttribute('data-pub'); coin.removeAttribute('data-pub-liste');
      if (nAtt) setTimeout(() => direAttendent(r.attendent || [], nAtt, true), 2600);
      if (reponse === 'tard') { await envoyer('publierPlusTard'); coin.setAttribute('data-pub', 'plus-tard'); dire([{ texte: T('pub_tard_ok'), humeur: 'content', ms: 2600, force: true }]); return; }
      if (reponse !== 'oui') return;   // pas de réponse : rien ne part (redemandé dans 20 min ou si la liste change)
      const cles = prets.filter((p) => coches.has(p.cle)).map((p) => p.cle), ecartes = prets.filter((p) => !coches.has(p.cle)).map((p) => p.cle);
      const x = await envoyer('publierOui', { cles, ecartes });
      if (!x || !x.ok) { coin.setAttribute('data-pub', 'ko'); dire([{ texte: T('pub_ko'), humeur: 'souci', ms: 3600, force: true }]); return; }
      pubSerieVue = x.id; coin.setAttribute('data-pub', 'serie'); coin.setAttribute('data-pub-parti', String(x.n));
      const et = [{ texte: T('pub_parti', { n: x.n }), humeur: 'content', actes: x.n > 1 ? gestesSerie(false) : [], ms: x.n > 1 ? 4200 : 2200, force: true }];
      if (ecartes.length) et.push({ texte: T('pub_reste', { n: ecartes.length }), humeur: 'content', ms: 2600, force: true });
      dire(et);
      clearInterval(pubMinute); pubMinute = setInterval(() => suivreUnPas(), 4000);
      setTimeout(() => suivreUnPas(), 1500);
    });
  }
  // SA pause, SA reprise, SON arrêt : deux boutons discrets sur les phrases de la série.
  function gestesSerie(enPause) {
    const b1 = bouton(T(enPause ? 'pub_reprendre' : 'pub_pause'), async () => { enCours(b1, true); const x = await envoyer(enPause ? 'publierReprendre' : 'publierPause'); if (!x || !x.ok) { enCours(b1, false); dire([{ texte: T('pub_ko'), humeur: 'souci', ms: 3600, force: true }]); return; } enCours(b1, false); b1.disabled = true; if (x && x.ok) { coin.setAttribute('data-pub', x.pause ? 'pause' : 'serie'); if (!x.pause) { pubDits.delete('pause'); setTimeout(() => suivreUnPas(), 800); } else suivreUnPas(); } });
    b1.className = 'act sec'; b1.setAttribute(enPause ? 'data-pub-reprendre' : 'data-pub-pause', '');
    const b2 = bouton(T('pub_arreter'), async () => {
      enCours(b2, true);
      const x = await envoyer('publierArreter');
      if (!x || !x.ok) { enCours(b2, false); dire([{ texte: T('pub_ko'), humeur: 'souci', ms: 3600, force: true }]); return; }
      enCours(b2, false); b2.disabled = true;   // fait : le geste ne se refait pas
      clearInterval(pubMinute); pubMinute = null; coin.setAttribute('data-pub', 'arrete');
      dire([{ texte: x.n ? T('pub_arrete', { n: x.n, a: x.n }) : T('pub_arrete0'), humeur: 'content', ms: 3400, force: true }]);
    });
    b2.className = 'act sec'; b2.setAttribute('data-pub-arreter', '');
    return [b1, b2];
  }
  // La série en cours : à la première page (retour), le robot reprend où elle en est ; ensuite il suit pas à pas.
  function suivreSerie(r, retour) {
    const s = r.serie;
    if (pubSerieVue !== s.id) {
      pubSerieVue = s.id;
      for (const x of s.enLigne) pubDits.add(s.id + ':ok:' + x.numero);
      if (retour) dire([{ texte: T('pub_reprend', { k: s.enLigne.length, n: s.n }), humeur: 'content', ms: 2400, force: true }]);
    }
    // 29 déc. (revue) : une série arrêtée ou finie ne se suit plus (plus de message au fond toutes les 4 s pour rien).
    if (s.arrete || s.fini) { clearInterval(pubMinute); pubMinute = null; coin.setAttribute('data-pub', s.arrete ? 'arrete' : 'fini'); return; }
    coin.setAttribute('data-pub', 'serie');
    if (!pubMinute) pubMinute = setInterval(() => suivreUnPas(), 4000);
  }
  async function suivreUnPas() {
    if (document.visibilityState !== 'visible') return;
    const r = await envoyer('publierSuivre');
    // 29 déc. (revue) : 5 réponses ratées de suite ⇒ on cesse de demander (la page suivante reprend si la série vit encore).
    if (!r || !r.ok) { pubRates += 1; if (pubRates >= 5) { clearInterval(pubMinute); pubMinute = null; pubRates = 0; } return; }
    pubRates = 0;
    if (!r.serie) { clearInterval(pubMinute); pubMinute = null; return; }
    direSerie(r.serie);
    if (r.serie.fini || r.serie.arrete) { clearInterval(pubMinute); pubMinute = null; }
  }
  // Chaque fait de la série est dit UNE fois (par N° et par sorte), dans l'ordre : en cours, en ligne, arrêt, la suivante, la fin.
  function direSerie(s) {
    const et = [];
    const une = (cle, e) => { if (pubDits.has(cle)) return; pubDits.add(cle); et.push(e); };
    for (const x of s.enCours) une(s.id + ':cours:' + x.numero, { texte: T('pub_cours', { num: x.numero }), humeur: 'regarde', ms: 2000, force: true });
    s.enLigne.forEach((x, i) => une(s.id + ':ok:' + x.numero, { texte: T('pub_en_ligne', { k: i + 1, n: s.n, num: x.numero }), coche: true, humeur: 'content', ms: 2400, force: true }));
    for (const x of s.enBrouillon || []) if (x.id) direBrouillon({ cle: 'vinted:' + x.numero, numero: x.numero, lien: x.lien });
    for (const x of s.arretes) une(s.id + ':arret:' + x.numero, { texte: T('pub_arret', { num: x.numero, r: raisonDite(x.raison, 90) || T('pub_arret_court') }), humeur: 'souci', actes: [bouton(T('pub_ouvrir_vrm'), ouvrirVrmPub)], ms: 5200, force: true });
    for (const x of s.attente) if (x.raison) une(s.id + ':attend:' + x.numero + ':' + x.raison, { texte: raisonDite(x.raison, 90) ? T('pub_attend', { num: x.numero, r: raisonDite(x.raison, 90) }) : T('pub_attend_court', { num: x.numero }), humeur: 'doute', ms: 3600, force: true });
    if (s.arrete) { clearInterval(pubMinute); pubMinute = null; coin.setAttribute('data-pub', 'arrete'); if (et.length) dire(et); return; }
    if (s.pause && !s.fini) { if (!pubDits.has('pause')) { pubDits.add('pause'); et.push({ texte: T('pub_en_pause', { k: s.enLigne.length, n: s.n }), humeur: 'content', actes: gestesSerie(true), ms: 30000, force: true }); } coin.setAttribute('data-pub', 'pause'); }
    else if (!s.fini && !s.enCours.length && s.attente.length && Number(s.prochain) > Date.now()) une(s.id + ':suite:' + s.prochain, { texte: T('pub_suivante', { k: s.enLigne.length, n: s.n, m: Math.max(1, Math.round((Number(s.prochain) - Date.now()) / 60000)) }), humeur: 'content', actes: gestesSerie(false), ms: 5200, force: true });
    if (s.fini) une(s.id + ':fini', { texte: s.arretes.length ? T('pub_fini_revoir', { k: s.enLigne.length, n: s.n, a: s.arretes.length }) : T('pub_fini', { k: s.enLigne.length, n: s.n }), coche: !s.arretes.length, humeur: s.arretes.length ? 'doute' : 'content', ...(s.arretes.length ? { actes: [bouton(T('pub_ouvrir_vrm'), ouvrirVrmPub)] } : {}), ms: s.arretes.length ? 5200 : 3000, force: true });
    if (s.fini) { coin.setAttribute('data-pub', s.arretes.length ? 'fini-revoir' : 'fini'); try { chrome.storage.local.set({ [PUB_FIN]: s.id }); } catch (_) {} }
    coin.setAttribute('data-pub-k', String(s.enLigne.length) + '/' + String(s.n));
    if (et.length) dire(et);
  }
  // Le réglage, puis le bonjour ; les lots et les bandeaux suivent le stockage (aucune minuterie qui tourne pour rien).
  const BANDEAUX_VUS = new Set();
  function lireBandeaux(liste) {
    if (document.visibilityState !== 'visible' || !Array.isArray(liste)) return;
    for (const x of liste.slice(-2)) {
      if (!x || !x.id || BANDEAUX_VUS.has(x.id) || !(Date.now() - Number(x.at || 0) < 30000)) continue;
      BANDEAUX_VUS.add(x.id);
      bandeau(x.ton === 'ok' ? T('b_fait') : T('b_pas_fait'), x.ligne || (x.ton === 'ok' ? T('b_fait_l') : T('b_pas_fait_l')), 'VRM');
    }
  }
  try {
    chrome.storage.local.get(['vrmRobot', 'vrmBandeaux'], (g) => {
      void chrome.runtime.lastError;
      reglage = g && REGLAGES.includes(g.vrmRobot) ? g.vrmRobot : 'tout';
      for (const x of (g && Array.isArray(g.vrmBandeaux) ? g.vrmBandeaux : [])) if (x && x.id) BANDEAUX_VUS.add(x.id);   // déjà dits ailleurs : pas à l'arrivée
      setTimeout(bonjour, 900);
    });
    chrome.storage.onChanged.addListener((ch, zone) => {
      if (zone !== 'local') return;
      if (ch.vrmRobot) { const v = ch.vrmRobot.newValue; reglage = REGLAGES.includes(v) ? v : 'tout'; if (reglage === 'non') { coupe = true; taire(); } }
      if (ch.vrmRobotLus) setTimeout(() => lireLus(ch.vrmRobotLus.newValue), 250);
      if (ch.vrmDerniersLus) setTimeout(lireBords, 2600);   // 5.655 : après le direct (1,2 s), la trace ne redit rien de déjà dit
      if (ch.vrmCapteLots || ch.vrmFileCaptures) setTimeout(lireLot, 300);
      if (ch.vrmBandeaux) lireBandeaux(ch.vrmBandeaux.newValue);
      if (ch.vrmRobotDits) lireDits(ch.vrmRobotDits.newValue);
      if (ch.vrmRobotFavoris) setTimeout(() => lireFavorisRobot(false), 400);
      if (ch.vrmRobotJournal) lireJournalRj(ch.vrmRobotJournal.newValue);   // 5.670 (`robotjournal`)
    });
  } catch (_) {}
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { setTimeout(lireLot, 600); setTimeout(() => lireDits(null), 700); setTimeout(() => lireLus(null), 800); setTimeout(lireBords, 850); setTimeout(() => lireFavorisRobot(false), 900); setTimeout(() => lireJournalRj(null), 1000); setTimeout(() => lirePublierRobot(false), 1050); } });
  // 26 déc. (<robot-parle-vrai>) : UNE phrase, ce qui est NEUF (« 3 achats ajoutés ») ; le détail par compte (5.619, `kopsbilan`)
  //  reste sur la carte et dans VRM. Un nombre « pas su » (null) n'est jamais dit ; rien d'écrit ⇒ rien.
  function phrasesOutil(b) {
    const ent = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0);
    const na = ent(b.nouveaux && b.nouveaux.achats), px = (Array.isArray(b.anomalies) ? b.anomalies : []).find((x) => x && x.code === 'prix-non-pose');
    return na ? [{ texte: T('k_ajoutes', { n: na }) + (px && ent(px.n) ? ' · ' + T('k_prix', { n: ent(px.n) }) : ''), coche: true, humeur: 'content', ms: 2600 }] : [];
  };
  // ══ 29 déc. (v18-bilanrobot, <robot-bilan-regle>) — LE BILAN D'UNE LECTURE DE VINTED, DIT PAR LE ROBOT ══════════════════════
  //  Julien (sur vinted.fr, la carte « VRM. · 1 nouvelle annonce dans VRM · Détails · Voir dans VRM » en bas à droite) : « vraiment
  //  trop moche, c'est horrible avec l'ancien logo… Ça devrait être le robot qui le dit quand tu captes. » La carte de vrm-bilan.js
  //  ne se pose plus sur un site ; le robot dit ce que la base a PRIS (`nouveaux`, envoyés par le fond APRÈS l'écriture) en UNE
  //  ligne courte — « +1 annonce dans VRM » — et le lien « Voir dans VRM ». Règles : un nombre seulement s'il est su (null ⇒ rien),
  //  rien de neuf ⇒ rien ; une fois par bilan ; onglet visible, même compte ; une sorte déjà dite (lot, « Lu ») il y a moins de 20 s
  //  n'est pas redite ; une ligne « Lu » de la même lecture la PREND (une bulle) ; « Non » ⇒ silence, « Seulement les ventes » ⇒
  //  les ventes seules. (Kops / Souk : le robot ne s'y monte pas — le petit logo de vrm-bilan.js seul.)
  const BILAN_SORTES = ['ventes', 'achats', 'annonces'];
  const BILAN_VUES = { ventes: 'ventes', achats: 'achats', annonces: 'annonces' };
  const BILANS_VUS = new Set();
  let bilanAttente = null;
  function lienVoir(vue) {
    const l = document.createElement('a'); l.className = 'lien'; l.href = 'https://vrm.center/?tab=' + encodeURIComponent(vue); l.target = '_blank'; l.rel = 'noopener';
    l.setAttribute('data-robot-bilan-voir', vue);
    l.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
    l.appendChild(document.createTextNode(T('bl_voir')));
    return l;
  }
  // Le bilan qui attend, prêt à dire (sortes déjà dites retirées) ; consommé. Rien à dire ⇒ null.
  function prendreBilan() {
    const a = bilanAttente; bilanAttente = null;
    if (!a || Date.now() - a.at > 8000) return null;
    const sortes = BILAN_SORTES.filter((x) => a.n[x] > 0 && !ditRecemment(x) && (reglage !== 'ventes' || x === 'ventes'));
    if (!sortes.length) return null;
    noterDit(sortes);
    coin.setAttribute('data-robot-bilan', sortes.map((x) => x + ':' + a.n[x]).join(','));
    return { texte: T('bl_dans', { x: sortes.map((x) => T('bl_' + x, { n: a.n[x] })).join(', ') }), lien: lienVoir(BILAN_VUES[sortes[0]]) };
  }
  try {
    chrome.runtime.onMessage.addListener((m, s) => {
      try {
        if (!m || m.from !== 'vrm-bilan-fond' || m.action !== 'bilan' || !s || s.id !== chrome.runtime.id || s.tab) return;
        const b = m.bilan || {};
        if (b.source !== 'vinted' || reglage === 'non' || document.visibilityState !== 'visible' || !ici || ici.site !== 'vinted') return;
        const qui = String(b.compte || '').toLowerCase();
        if (qui && ![ici.nom, ici.compte].some((c) => String(c || '').toLowerCase() === qui)) return;
        const cle = qui + '|' + String(b.at || '');
        if (BILANS_VUS.has(cle)) return;
        BILANS_VUS.add(cle);
        const nv = b.nouveaux && typeof b.nouveaux === 'object' ? b.nouveaux : {};
        const n = {}; for (const x of BILAN_SORTES) if (Number.isSafeInteger(nv[x]) && nv[x] > 0) n[x] = Math.min(nv[x], 99999);
        if (!Object.keys(n).length) return;   // rien de neuf, ou pas su : rien n'est dit
        if (bilanAttente) for (const x of Object.keys(bilanAttente.n)) n[x] = (n[x] || 0) + bilanAttente.n[x];   // deux lots de la même passe : une ligne
        bilanAttente = { n, at: Date.now() };
        clearTimeout(prendreBilan.t);
        // 1,6 s : une ligne « Lu » de la même lecture (1,2 s) le prend ; sinon il le dit seul.
        prendreBilan.t = setTimeout(() => { const bl = prendreBilan(); if (bl) dire([{ texte: bl.texte, coche: true, humeur: 'content', ms: 4200, actes: [bl.lien] }]); }, 1600);
      } catch (_) {}
    });
  } catch (_) {}
  // 5.594 : sur Kops, le bilan d'une lecture (le fond l'envoie APRÈS l'écriture : « nouveaux » = ce que la base a pris).
  try {
    chrome.runtime.onMessage.addListener((m, s) => {
      try {
        if (!m || m.from !== 'vrm-bilan-fond' || m.action !== 'bilan' || !s || s.id !== chrome.runtime.id || s.tab) return;
        const b = m.bilan || {};
        if (!['t1', 't2', 't3', 't4'].includes(b.source) || reglage === 'non' || reglage === 'ventes') return;
        const ratee = Array.isArray(b.anomalies) && b.anomalies.some((a) => a && (a.code === 'ecriture-ratee' || a.code === 'lecture-ratee'));
        if (ratee) { dire([{ texte: T('outil_garde'), ms: 2600 }]); return; }
        const etapes = phrasesOutil(b);
        if (etapes.length) dire(etapes);
      } catch (_) {}
    });
  } catch (_) {}
  // 5.700 (18 déc., Julien : « qu'on VOIE que ça capte ») : les TOTAUX dans VRM, envoyés par le fond APRÈS une écriture
  //  acceptée (« pas su » = « — », jamais 0). Dits au plus une fois toutes les 20 s, et la même phrase pas avant 3 min.
  let totDit = '', totAt = 0;
  try {
    chrome.runtime.onMessage.addListener((m, s) => {
      try {
        if (!m || m.from !== 'vrm-bilan-fond' || m.action !== 'totaux' || !s || s.id !== chrome.runtime.id || s.tab) return;
        if (!['t1', 't2', 't3', 't4'].includes(m.source) || reglage === 'non' || reglage === 'ventes') return;
        const t = m.totaux || {};
        const nb = (v) => (Number.isSafeInteger(v) && v >= 0 ? String(v) : '—');
        const nomO = NOM_SITE[m.source === 't4' ? 'souk' : 'kops'];
        // 5.753 (suite, `soukforme`) : les réponses de l'outil pas reconnues ⇒ « Souk : forme pas reconnue », jamais « 0 achat ».
        const texte = t.formeInconnue ? T('tot_forme', { o: nomO }) : T('tot_lu', { o: NOM_SITE[m.source === 't4' ? 'souk' : 'kops'], c: nb(t.comptes), m: nb(t.conversations), a: nb(t.achats) });
        const maintenant = Date.now();
        // 5.753 (« une fois, sans répétition ») : la MÊME phrase n'est jamais redite sur cette page (le fond ne
        // renvoie déjà plus les mêmes totaux) ; une phrase NOUVELLE est toujours dite (le fond ne l'enverra plus).
        if (texte === totDit) return;
        totDit = texte; totAt = maintenant;
        coin.setAttribute('data-totaux', [t.comptes, t.conversations, t.achats].map((v) => (Number.isSafeInteger(v) ? v : '-')).join('/'));
        // 26 déc. : les totaux restent posés (`data-totaux`, la carte) ; il ne parle que si l'outil n'est plus lisible.
        if (t.formeInconnue) dire([{ texte, humeur: 'doute', ms: 3200 }]);
      } catch (_) {}
    });
  } catch (_) {}
  // ══ 5.599 (`retourrassurant`, 11 déc. — Julien : « quand une action ne réussit pas […] un pop-up qui rassure »,
  //    « quand une action réussit, on reçoit le pop-up ou une info », « mets le petit robot », puis, en voyant la feuille :
  //    « Tu peux juste faire le robot qui parle ») — LE RETOUR D'UNE ACTION, DIT PAR LE ROBOT ════════════════════════════
  //  Le robot (le MÊME dessin, `bot`), dans son coin, et UNE bulle de parole compacte à côté de lui ; aucun voile, rien de
  //  couvert ni d'éteint sur le site (hôte `pointer-events: none` : seuls la bulle et ses boutons se touchent) :
  //   · RÉUSSI : `role="status"`, il sourit (« Prix passé à 49 € »), la bulle part seule après 4 s (tenue sous la souris) ;
  //   · ÉCHEC / PAS SU : `role="alert"`, ce qui n'a pas marché · l'état RÉEL d'après (prouvé par le fond, jamais un texte
  //     fixe) · le geste court (« Réessayer », « Reprendre », « Ouvrir Vinted ») + une croix (44 px) ; elle RESTE ;
  //   · plusieurs retours ⇒ UNE bulle qui dit le compte (« 3 retours ») et se déplie, jamais une pile ;
  //   · Échap la ferme ; `prefers-reduced-motion` ⇒ des fondus.
  //  Source : `vrmRetours` (le fond, <retour-action-regle>) ; un retour AUTOMATIQUE (`auto`, une règle) n'est jamais dit ici ;
  //  un retour est dit UNE fois (`retourVu`) dans l'onglet visible, seulement s'il a moins de 2 min.
  const hoteR = document.createElement('vrm-retour');
  hoteR.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;';
  const ombreR = hoteR.attachShadow({ mode: 'closed' });
  ombreR.innerHTML = `<style>
    :host{all:initial}
    [hidden]{display:none!important}
    *{box-sizing:border-box;font-family:Inter,-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
    .coin{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));display:flex;align-items:flex-end;gap:10px;pointer-events:none;max-width:calc(100vw - 32px)}
    .tete{flex:none;width:48px;height:48px;display:block;overflow:visible;filter:drop-shadow(0 6px 14px rgba(0,0,0,.28))}
    .bulle{pointer-events:auto;position:relative;width:min(340px,calc(100vw - 90px));background:#0B0B0D;color:#F5F5F7;border-radius:20px 20px 20px 6px;padding:4px 4px 12px 14px;box-shadow:0 0 0 1px rgba(255,255,255,.10),0 12px 32px rgba(0,0,0,.30);transition:opacity 200ms ease,transform 200ms ease}
    .coin[data-part] .bulle{opacity:0;transform:translateY(8px)}
    .haut{display:flex;align-items:center;justify-content:space-between;min-height:44px;margin-bottom:-8px}
    .coin[data-n="1"] .ligne[data-principale]{margin-top:-30px;padding-right:48px}
    .coin:not([data-n="1"]) .haut{margin-bottom:4px}
    .ligne{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding-right:10px}
    .ligne+.ligne{margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.12)}
    .ligne b{display:block;font-size:14px;line-height:1.35;font-weight:600}
    .ligne small{display:block;font-size:13px;line-height:1.4;color:#C9C9CF}
    .article{display:flex;align-items:center;gap:8px;min-width:0;max-width:100%;margin-bottom:4px;font-size:12px;font-weight:600;color:#F5F5F7}
    .article img{flex:none;width:32px;height:32px;border-radius:8px;object-fit:cover;background:#202024}
    .article span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .ligne small.seul{color:#F5F5F7;font-weight:600}
    .ligne small.serie{color:#9A9AA2;font-size:12px}
    button{font:inherit;cursor:pointer;transition:transform 160ms cubic-bezier(0.23,1,0.32,1)}
    button:active{ filter: brightness(.94) }
    button:focus-visible{outline:2px solid #F5F5F7;outline-offset:2px}
    .geste{position:relative;min-height:36px;margin-top:8px;padding:0 14px;border:0;border-radius:18px;background:#F5F5F7;color:#000;font-size:14px;font-weight:600}
    .geste::before{content:"";position:absolute;inset:-4px -2px}
    .croix{position:relative;display:grid;place-items:center;flex:none;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:transparent;color:#F5F5F7}
    .croix::before{content:"";position:absolute;inset:6px;border-radius:50%;background:#202024}
    .croix svg{position:relative;display:block;width:16px;height:16px}
    .compte{display:flex;align-items:center;gap:4px;min-height:44px;padding:0;border:0;background:none;color:#C9C9CF;font-size:12px;font-weight:600}
    .compte svg{width:12px;height:12px;display:block}
    .yeux{transform-box:fill-box;transform-origin:50% 50%;transition:transform 260ms cubic-bezier(0.32,0.72,0,1),opacity 160ms ease}
    .oeil{transform-box:fill-box;transform-origin:50% 50%;animation:cligne 5.2s 1.4s infinite}
    @keyframes cligne{0%,94%,100%{transform:scaleY(1)}96.5%{transform:scaleY(.1)}}
    .joie{opacity:0;transition:opacity 160ms ease}
    [data-humeur="content"] .yeux{opacity:0}[data-humeur="content"] .joie{opacity:1}
    [data-humeur="souci"] .yeux{transform:scaleY(.45)}[data-humeur="souci"] .oeil{animation:none}
    [data-humeur="doute"] .yeux{opacity:.38}[data-humeur="doute"] .oeil{animation:none}
    @media (prefers-reduced-motion: reduce){.oeil{animation:none}.yeux,.joie,button,.bulle{transition:none}button:active{transform:none}.coin[data-part] .bulle{transform:none}}
  </style><div class="coin" data-retours hidden></div>`;
  const coinR = ombreR.querySelector('[data-retours]');
  const poserR = () => { if (!hoteR.isConnected || hoteR.nextSibling) (document.documentElement || document.body).appendChild(hoteR); };
  const UI = () => window.VRM_UI || null;
  const RETOURS_DITS = new Set();
  let ITEMS = [], ouvertR = false, tenuR = false, minuteR = null;
  // <retour-carte-regle> (28 déc., Julien : « quand je clique sur la croix, ça ne veut pas s'enlever le message, et pareil sur
  //   Réessayer ») — la croix FERME pour de bon : la MÊME issue de la MÊME action sur la MÊME annonce (`cleFermee` : action, annonce,
  //   cause, phrase) n'est plus redite pendant 24 h, rangée dans `vrmRetoursFermes` (chrome.storage : un rechargement, un autre
  //   onglet, le panneau rouvert ne la ramènent pas) ; une AUTRE issue se dit, et l'issue d'un NOUVEAU toucher (`toucher`) aussi. « Réessayer » relance UNE fois par le fond
  //   (`retourGeste`, mêmes gardes), le bouton dit « En cours… » et ne se retouche pas (`EN_COURS_R`, gardé d'un rendu à l'autre) ;
  //   la réponse REMPLACE la carte : relancé ⇒ elle part (la série dira son issue, celle-là redite même si fermée) ; pas relancé ⇒
  //   « Pas relancé. » + la raison du fond, à la place du geste.
  const FERMES_CLE = 'vrmRetoursFermes', FERMES_MS = 24 * 3600000;
  const EN_COURS_R = new Set(), RESULTAT_R = new Map();
  const AVANT_ENVOI_R = ['rien', 'onglet', 'compte', 'lecture', 'confirmation', 'en-cours', 'geste'];   // codes du fond : rien n'est parti
  const cleFermee = (x) => [x.action || '', x.cible || x.id || '', x.cause || '', x.phrase || ''].join('|');
  const lireFermes = () => new Promise((ok) => { try { chrome.storage.local.get(FERMES_CLE, (g) => { void chrome.runtime.lastError; const o = g && g[FERMES_CLE]; ok(o && typeof o === 'object' ? o : {}); }); } catch (_) { ok({}); } });
  async function majFermes(fn) {
    try { const o = await lireFermes(); fn(o); const t = Date.now(); for (const k of Object.keys(o)) if (!(t - Number(o[k]) < FERMES_MS)) delete o[k]; await new Promise((ok) => { try { chrome.storage.local.set({ [FERMES_CLE]: o }, () => { void chrome.runtime.lastError; ok(); }); } catch (_) { ok(); } }); } catch (_) {}
  }
  const fermerPourDeBon = (xs) => majFermes((o) => { for (const x of xs) o[cleFermee(x)] = Date.now(); });
  // </retour-carte-regle>
  const CROIX = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  // Le robot du coin se tait pendant qu'il parle d'un retour (un seul robot à l'écran).
  // <croix-bulle-regle> (30 déc.) : la phrase qu'il disait SOUS la carte est coupée (avant : la « × » de la carte la faisait
  //   réapparaître, le message semblait refuser de partir) — une seule bulle à l'écran, et rien ne ressort après la fermeture.
  const robotDuCoin = (montre) => { try { if (!montre && coin.hasAttribute('data-parle')) { coupe = true; survol = false; taire(); } coin.hidden = !montre; } catch (_) {} };   // [hidden] : display none (sa bulle aussi)
  window.__vrmRobotCache = () => { try { const c = window.__vrmQuestion === true; if (c && coin.hasAttribute('data-parle')) { coupe = true; survol = false; taire(); } coin.style.opacity = c ? '0' : ''; coin.style.pointerEvents = c ? 'none' : ''; coin.inert = c; } catch (_) {} };
  window.__vrmRobotCache();
  function finirR(ids) {
    const l = ids || ITEMS.map((y) => y.x.id);
    ITEMS = ITEMS.filter((y) => !l.includes(y.x.id));
    if (ITEMS.length) { rendreR(); return; }
    clearInterval(minuteR); minuteR = null;
    const fin = () => { if (ITEMS.length) return;   // 29 déc. : une carte arrivée pendant la fermeture n'est jamais effacée
      coinR.hidden = true; coinR.removeAttribute('data-part'); coinR.textContent = ''; ouvertR = false; robotDuCoin(true); };
    if (reduit()) { fin(); return; }
    coinR.setAttribute('data-part', ''); setTimeout(fin, 220);
  }
  function ouvrirSite(x) {
    const site = (x.vars && x.vars.site) || 'vinted';
    const u = site === 'leboncoin' ? 'https://www.leboncoin.fr/compte/part/mes-annonces' : site === 'vestiaire' ? 'https://www.vestiairecollective.com/'
      : /^\d{1,20}$/.test(String(x.uid || '')) ? 'https://' + (/(^|\.)vinted\.[a-z.]+$/i.test(location.hostname) ? location.hostname : 'www.vinted.fr') + '/member/' + x.uid : 'https://www.vinted.fr/';
    try { if (new URL(u).hostname === location.hostname) location.href = u; else window.open(u, '_blank', 'noopener'); } catch (_) {}
  }
  function ligneR({ x, m }, principale) {
    const l = document.createElement('div'); l.className = 'ligne';
    l.setAttribute('data-retour', m.issue); if (m.etat) l.setAttribute('data-retour-etat', m.etat);
    l.setAttribute('data-retour-action', x.action); l.setAttribute('data-retour-phrase', x.phrase);
    if (principale) l.setAttribute('data-principale', '');
    // 30 déc. : l'article NOMMÉ d'abord (sa photo, « N°269 · son titre ») — « rien n'est parti » ne parle que de LUI.
    if (m.nom || m.photo) {
      const a0 = document.createElement('span'); a0.className = 'article'; a0.setAttribute('data-retour-article', '');
      if (m.photo) { const im = document.createElement('img'); im.src = m.photo; im.alt = ''; im.referrerPolicy = 'no-referrer'; im.decoding = 'async'; a0.appendChild(im); }
      if (m.nom) { const s0 = document.createElement('span'); s0.textContent = m.nom; a0.appendChild(s0); }
      l.appendChild(a0);
    }
    const l1 = document.createElement('b'); l1.textContent = m.quoi; l1.setAttribute('data-retour-quoi', ''); l.appendChild(l1);
    if (m.phrase) { const l2 = document.createElement('small'); l2.textContent = m.phrase; l2.setAttribute('data-retour-rassure', ''); l.appendChild(l2); }
    if (m.seul) { const l4 = document.createElement('small'); l4.className = 'seul'; l4.textContent = m.seul; l4.setAttribute('data-retour-seul', ''); l.appendChild(l4); }
    if (m.serie) { const l5 = document.createElement('small'); l5.className = 'serie'; l5.textContent = m.serie; l5.setAttribute('data-retour-serie', ''); l.appendChild(l5); }
    const res = RESULTAT_R.get(x.id);
    if (res) { const l3 = document.createElement('small'); l3.textContent = T(res.parti ? 'rc_encore' : 'rc_pas_relance') + (res.raison ? ' ' + res.raison : ''); l3.setAttribute('data-retour-resultat', res.parti ? 'encore-refuse' : 'pas-relance'); l.appendChild(l3); }
    else if (m.issue === 'echec' && m.geste) {
      const g = document.createElement('button'); g.type = 'button'; g.className = 'geste'; g.setAttribute('data-retour-geste', m.cleGeste);
      const enCours = EN_COURS_R.has(x.id);
      g.textContent = enCours ? T('rc_encours') : m.geste; g.disabled = enCours; if (enCours) { g.setAttribute('data-retour-encours', ''); g.setAttribute('aria-busy', 'true'); }
      g.addEventListener('click', () => {
        if (EN_COURS_R.has(x.id) || RESULTAT_R.has(x.id)) return;   // un seul envoi, même au double clic ou après un rendu
        g.disabled = true;
        if (m.cleGeste === 'ouvrir') { envoyer('retourVu', { id: x.id }); ouvrirSite(x); finirR([x.id]); return; }
        if (m.cleGeste === 'connecter') { envoyer('retourVu', { id: x.id }); ouvrirVrm(); finirR([x.id]); return; }   // 5.691 : le même geste que le panneau
        EN_COURS_R.add(x.id); g.textContent = T('rc_encours'); g.setAttribute('data-retour-encours', ''); g.setAttribute('aria-busy', 'true');
        // relancé par SON toucher : l'issue suivante de cette annonce se dit, même si une pareille avait été fermée
        majFermes((o) => { delete o[cleFermee(x)]; }).then(() => envoyer('retourGeste', { id: x.id, geste: m.cleGeste })).then((r) => {
          EN_COURS_R.delete(x.id);
          if (!ITEMS.some((y) => y.x.id === x.id)) return;            // fermée entre-temps : rien à redire
          if (r && r.ok !== false) { finirR([x.id]); return; }
          RESULTAT_R.set(x.id, { raison: String((r && r.raison) || '').slice(0, 200), parti: !!(r && r.code && !AVANT_ENVOI_R.includes(String(r.code))) }); rendreR();
        });
      });
      l.appendChild(g);
    }
    return l;
  }
  function rendreR() {
    const echec = ITEMS.some((y) => y.m.issue === 'echec');
    const n = ITEMS.length, p = ITEMS[0];
    coinR.textContent = ''; coinR.hidden = false; coinR.removeAttribute('data-part');
    coinR.setAttribute('data-n', String(n)); coinR.setAttribute('data-retour-issue', echec ? 'echec' : 'ok');
    const tete = document.createElement('span'); tete.className = 'tete'; tete.setAttribute('data-humeur', p.m.humeur); tete.setAttribute('aria-hidden', 'true'); tete.innerHTML = bot.innerHTML;
    const b = document.createElement('div'); b.className = 'bulle'; b.setAttribute('data-retour-bulle', '');
    b.setAttribute('role', echec ? 'alert' : 'status'); b.setAttribute('aria-live', echec ? 'assertive' : 'polite');
    const haut = document.createElement('div'); haut.className = 'haut';
    if (n > 1) {
      const c = document.createElement('button'); c.type = 'button'; c.className = 'compte'; c.setAttribute('data-retour-compte', ''); c.setAttribute('aria-expanded', ouvertR ? 'true' : 'false');
      const ui = UI(); c.textContent = ui && ui.T ? ui.T('rt_n_retours', { n }) : n + '';
      c.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${ouvertR ? 'M3 7.5l3-3 3 3' : 'M3 4.5l3 3 3-3'}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
      c.addEventListener('click', () => { ouvertR = !ouvertR; rendreR(); try { coinR.querySelector('[data-retour-compte]').focus({ preventScroll: true }); } catch (_) {} });
      haut.appendChild(c);
    } else haut.appendChild(document.createElement('span'));
    const f = document.createElement('button'); f.type = 'button'; f.className = 'croix'; f.innerHTML = CROIX; f.setAttribute('data-retour-fermer', '');
    f.setAttribute('aria-label', p.m.fermer); f.title = p.m.fermer; f.addEventListener('click', () => { const xs = ITEMS.map((y) => y.x); for (const x of xs) envoyer('retourVu', { id: x.id }); fermerPourDeBon(xs.filter((x) => x.issue !== 'ok')); finirR(); });   // 5.805 : fermé = vu (il revenait à la page suivante)
    haut.appendChild(f); b.appendChild(haut);
    b.appendChild(ligneR(p, true));
    if (n > 1 && ouvertR) for (const y of ITEMS.slice(1)) b.appendChild(ligneR(y, false));
    b.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); const xs = ITEMS.map((y) => y.x); for (const x of xs) envoyer('retourVu', { id: x.id }); fermerPourDeBon(xs.filter((x) => x.issue !== 'ok')); finirR(); } });
    b.addEventListener('pointerenter', () => { tenuR = true; }); b.addEventListener('pointerleave', () => { tenuR = false; });
    coinR.append(tete, b);
    robotDuCoin(false);
    clearInterval(minuteR); minuteR = null;
    if (!echec) { const fin = Date.now() + 4000; minuteR = setInterval(() => { if (Date.now() > fin && !tenuR) finirR(); }, 200); }
  }
  function carteRetour(x) {
    const ui = UI(); if (!ui || typeof ui.retour !== 'function') return null;
    const m = ui.retour(x); if (!m || (m.issue !== 'echec' && m.issue !== 'ok')) return null;
    poserR();
    ITEMS = ITEMS.filter((y) => y.x.id !== x.id); ITEMS.push({ x, m });
    // l'échec d'abord (il attend un geste), le plus récent d'abord dans chaque groupe
    ITEMS.sort((a, b) => (a.m.issue === 'echec' ? 0 : 1) - (b.m.issue === 'echec' ? 0 : 1) || Number(b.x.at || 0) - Number(a.x.at || 0));
    const neuf = coinR.hidden;
    rendreR();
    if (neuf && !reduit()) { const b = coinR.querySelector('.bulle'); if (b && b.animate) b.animate([{ transform: 'translateY(10px) scale(.97)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }); }
    return coinR;
  }
  // <repub-une-voix> 30 déc. : un retour de republication d'un article de la série n'est jamais une bulle : sa carte le dit (marqué vu).
  let SERIE = null;
  const serieDe = (a) => { const s = new Set(); if (a && Array.isArray(a.ids)) for (const id of a.ids) { s.add(String(id)); const p = a.paires && a.paires[id]; if (p && p.nouvelId) s.add(String(p.nouvelId)); } return s; };
  const lireSerie = () => new Promise((ok) => { try { chrome.storage.local.get('vrmAtelierRepub', (g) => { void chrome.runtime.lastError; SERIE = serieDe(g && g.vrmAtelierRepub); ok(SERIE); }); } catch (_) { ok(SERIE || new Set()); } });
  try { chrome.storage.onChanged.addListener((ch, zone) => { if (zone === 'local' && ch.vrmAtelierRepub) SERIE = serieDe(ch.vrmAtelierRepub.newValue); }); } catch (_) {}
  const deLaSerie = (x, s) => x && x.action === 'republier' && s && s.size > 0 && (!x.cible || s.has(String(x.cible)));
  async function lireRetoursPage(liste) {
    // 30 déc. : un échec RÉSOLU (l'article a abouti depuis) quitte la bulle — jamais « Réessayer » sur un article déjà fait.
    if (Array.isArray(liste) && ITEMS.length) { const res = new Set(liste.filter((x) => x && x.resolu).map((x) => x.id)); const avant = ITEMS.length; ITEMS = ITEMS.filter((y) => !res.has(y.x.id)); if (ITEMS.length !== avant) { if (ITEMS.length) rendreR(); else finirR(); } }
    if (document.visibilityState !== 'visible' || !Array.isArray(liste)) return;
    const neufs = liste.slice(-3).filter((x) => x && x.id && !x.vu && !x.resolu && !RETOURS_DITS.has(x.id) && x.origine !== 'auto' && x.issue !== 'cours' && Date.now() - Number(x.at || 0) < 120000);
    if (!neufs.length) return;
    const fermes = await lireFermes(), serie = SERIE || await lireSerie();
    for (const x of neufs) {
      if (RETOURS_DITS.has(x.id)) continue;
      RETOURS_DITS.add(x.id);
      if (deLaSerie(x, serie)) { envoyer('retourVu', { id: x.id }); continue; }
      if (x.issue !== 'ok' && x.toucher !== true && Date.now() - Number(fermes[cleFermee(x)]) < FERMES_MS) { envoyer('retourVu', { id: x.id }); continue; }   // <retour-carte-regle> fermée pour de bon
      if (carteRetour(x)) envoyer('retourVu', { id: x.id });
    }
  }
  try {
    chrome.storage.local.get('vrmRetours', (g) => { void chrome.runtime.lastError; setTimeout(() => lireRetoursPage(g && g.vrmRetours), 700); });
    chrome.storage.onChanged.addListener((ch, zone) => { if (zone === 'local' && ch.vrmRetours) lireRetoursPage(ch.vrmRetours.newValue); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') chrome.storage.local.get('vrmRetours', (g) => { void chrome.runtime.lastError; lireRetoursPage(g && g.vrmRetours); }); });
  } catch (_) {}
  // Pour les bancs : le même chemin que le stockage.
  window.addEventListener('vrm:robot-relire', () => { lireLot(); });
})();
