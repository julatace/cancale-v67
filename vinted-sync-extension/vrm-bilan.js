// vrm-bilan.js — 5.584 (8 déc., `bilanlecture`) — « AJOUTÉ À VRM » et la LECTURE VUE, sur la page lue (Kops, vinted.fr)
//
// Julien (8 déc.) : « on doit voir en pop up les informations ajoutées à VRM afin de voir s'il y a des anomalies » et
// « sur l'extension dans Kops on doit voir une animation qui prend toutes les infos de Kops et qui vont dans l'extension ».
//   · Le fond (background.js <bilan-lecture>) envoie, après CHAQUE écriture d'une passe, le bilan et ses `lignes` : les
//     identités lues (n° de transaction, n° d'article, photo EXACTE) et leur sort (nouveau, mis à jour, identique, écarté).
//     Rien d'autre ne pilote l'écran : pas de lignes ⇒ pas d'animation ; aucune fausse progression.
//   · Chaque rangée de la page qui porte CETTE identité (lien, texte exact, image au même fichier — jamais une ressemblance)
//     reçoit un contour ardoise et une coche, l'une après l'autre ; un jeton (la photo, sinon un point) glisse d'elle vers
//     la pastille VRM en bas à droite, dont le compteur monte. Écartée ⇒ une marque neutre « écarté », la raison au survol
//     ou au toucher ; aucun rouge.
//   · À la fin, la pastille devient la carte « Ajouté à VRM » : le compte, les nouveaux, les mis à jour, les comptes, les
//     écartés, une ligne par anomalie, « Voir dans VRM ». Elle se ferme seule (ou sur son toucher).
//   · Ombre FERMÉE, hôte `pointer-events: none` : rien ne bloque un clic de la page ; seules la pastille et la carte se
//     touchent. `prefers-reduced-motion` ⇒ aucun mouvement : les contours et le compteur seulement.
(() => {
  'use strict';
  if (window.__vrmBilanLecture) return; window.__vrmBilanLecture = true;
  const vivant = () => { try { return !!(chrome && chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  if (!vivant()) return;

  // ── LES MOTS (fr, en, es, it, de) ──
  const MOTS = {
    dp: { fr: ' : ', en: ': ', es: ': ', it: ': ', de: ': ' },
    titre: { fr: 'Ajouté à VRM', en: 'Added to VRM', es: 'Añadido a VRM', it: 'Aggiunto a VRM', de: 'Zu VRM hinzugefügt' },
    n_achats: { fr: '{n} achats', en: '{n} purchases', es: '{n} compras', it: '{n} acquisti', de: '{n} Käufe' },
    n_comptes: { fr: '{n} comptes', en: '{n} accounts', es: '{n} cuentas', it: '{n} account', de: '{n} Konten' },
    n_commandes: { fr: '{n} commandes', en: '{n} orders', es: '{n} pedidos', it: '{n} ordini', de: '{n} Bestellungen' },
    n_annonces: { fr: '{n} annonces', en: '{n} listings', es: '{n} anuncios', it: '{n} annunci', de: '{n} Anzeigen' },
    nouv_achats: { fr: 'Nouveaux achats', en: 'New purchases', es: 'Compras nuevas', it: 'Nuovi acquisti', de: 'Neue Käufe' },
    nouv_ventes: { fr: 'Nouvelles ventes', en: 'New sales', es: 'Ventas nuevas', it: 'Nuove vendite', de: 'Neue Verkäufe' },
    nouv_annonces: { fr: 'Nouvelles annonces', en: 'New listings', es: 'Anuncios nuevos', it: 'Nuovi annunci', de: 'Neue Anzeigen' },
    // 5.817 : la carte dit UN chiffre et son mot ; « 1 » a le sien (jamais « 1 nouveaux », « 1 listes »).
    g_achats: { fr: 'nouveaux achats dans VRM', en: 'new purchases in VRM', es: 'compras nuevas en VRM', it: 'nuovi acquisti in VRM', de: 'neue Käufe in VRM' },
    'g_achats-1': { fr: 'nouvel achat dans VRM', en: 'new purchase in VRM', es: 'compra nueva en VRM', it: 'nuovo acquisto in VRM', de: 'neuer Kauf in VRM' },
    g_ventes: { fr: 'nouvelles ventes dans VRM', en: 'new sales in VRM', es: 'ventas nuevas en VRM', it: 'nuove vendite in VRM', de: 'neue Verkäufe in VRM' },
    'g_ventes-1': { fr: 'nouvelle vente dans VRM', en: 'new sale in VRM', es: 'venta nueva en VRM', it: 'nuova vendita in VRM', de: 'neuer Verkauf in VRM' },
    g_annonces: { fr: 'nouvelles annonces dans VRM', en: 'new listings in VRM', es: 'anuncios nuevos en VRM', it: 'nuovi annunci in VRM', de: 'neue Anzeigen in VRM' },
    'g_annonces-1': { fr: 'nouvelle annonce dans VRM', en: 'new listing in VRM', es: 'anuncio nuevo en VRM', it: 'nuovo annuncio in VRM', de: 'neue Anzeige in VRM' },
    g_ajour: { fr: 'Tout est à jour', en: 'All up to date', es: 'Todo al día', it: 'Tutto aggiornato', de: 'Alles aktuell' },
    // 29 déc. (Julien : « cette fiche de merde ») des points à regarder ⇒ le titre le DIT ; jamais « Tout est à jour » au-dessus d'eux.
    g_regarder: { fr: 'points à regarder', en: 'points to check', es: 'puntos por revisar', it: 'punti da guardare', de: 'Punkte zu prüfen' },
    'g_regarder-1': { fr: 'point à regarder', en: 'point to check', es: 'punto por revisar', it: 'punto da guardare', de: 'Punkt zu prüfen' },
    l_reste: { fr: 'Le reste est à jour', en: 'Everything else is up to date', es: 'El resto está al día', it: 'Il resto è aggiornato', de: 'Der Rest ist aktuell' },
    g_pas_su: { fr: 'Pas encore dans VRM', en: 'Not in VRM yet', es: 'Aún no está en VRM', it: 'Non ancora in VRM', de: 'Noch nicht in VRM' },
    g_lu: { fr: 'Lu dans VRM', en: 'Read into VRM', es: 'Leído en VRM', it: 'Letto in VRM', de: 'In VRM gelesen' },
    l_maj: { fr: '{n} mis à jour', en: '{n} updated', es: '{n} actualizados', it: '{n} aggiornati', de: '{n} aktualisiert' },
    l_comptes: { fr: '{n} comptes', en: '{n} accounts', es: '{n} cuentas', it: '{n} account', de: '{n} Konten' },
    'l_comptes-1': { fr: '1 compte', en: '1 account', es: '1 cuenta', it: '1 account', de: '1 Konto' },
    l_complet: { fr: 'Lu jusqu’au bout', en: 'Read to the end', es: 'Leído hasta el final', it: 'Letto fino in fondo', de: 'Bis zum Ende gelesen' },
    l_regarder: { fr: '{n} points à regarder', en: '{n} points to check', es: '{n} puntos por revisar', it: '{n} punti da guardare', de: '{n} Punkte zu prüfen' },
    'l_regarder-1': { fr: '1 point à regarder', en: '1 point to check', es: '1 punto por revisar', it: '1 punto da guardare', de: '1 Punkt zu prüfen' },
    details: { fr: 'Détails', en: 'Details', es: 'Detalles', it: 'Dettagli', de: 'Details' },
    maj: { fr: 'Mis à jour', en: 'Updated', es: 'Actualizados', it: 'Aggiornati', de: 'Aktualisiert' },
    comptes: { fr: 'Comptes trouvés', en: 'Accounts found', es: 'Cuentas encontradas', it: 'Account trovati', de: 'Gefundene Konten' },
    // 5.785 (`botstout`) : la lecture couvre-t-elle tout ? les comptes lus en partie ; déjà lus ailleurs ; prix pas lu.
    lecture: { fr: 'Lecture', en: 'Read', es: 'Lectura', it: 'Lettura', de: 'Abfrage' },
    lecture_complete: { fr: 'jusqu’à la dernière page', en: 'to the last page', es: 'hasta la última página', it: 'fino all’ultima pagina', de: 'bis zur letzten Seite' },
    lecture_partielle: { fr: 'partielle, rien conclu', en: 'partial, nothing concluded', es: 'parcial, nada concluido', it: 'parziale, nulla concluso', de: 'teilweise, nichts gefolgert' },
    lus_en_partie: { fr: 'Lus en partie', en: 'Partly read', es: 'Leídas en parte', it: 'Letti in parte', de: 'Teilweise gelesen' },
    compte_partiel: { fr: '{nom} : {lus} lus sur {att}', en: '{nom}: {lus} read of {att}', es: '{nom}: {lus} leídas de {att}', it: '{nom}: {lus} letti su {att}', de: '{nom}: {lus} von {att} gelesen' },
    'a-prix-pas-lu': { fr: '{n} prix pas lus : « — » dans VRM', en: '{n} prices not read: “—” in VRM', es: '{n} precios no leídos: «—» en VRM', it: '{n} prezzi non letti: «—» in VRM', de: '{n} Preise nicht gelesen: „—“ in VRM' },
    'a-lecture-partielle': { fr: '{n} listes pas lues jusqu’au bout', en: '{n} lists not read to the end', es: '{n} listas no leídas hasta el final', it: '{n} elenchi non letti fino in fondo', de: '{n} Listen nicht bis zum Ende gelesen' },
    'a-prix-pas-lu-1': { fr: '1 prix pas lu : « — » dans VRM', en: '1 price not read: “—” in VRM', es: '1 precio no leído: «—» en VRM', it: '1 prezzo non letto: «—» in VRM', de: '1 Preis nicht gelesen: „—“ in VRM' },
    'a-lecture-partielle-1': { fr: '1 liste pas lue jusqu’au bout', en: '1 list not read to the end', es: '1 lista no leída hasta el final', it: '1 elenco non letto fino in fondo', de: '1 Liste nicht bis zum Ende gelesen' },
    'a-compte-partiel-1': { fr: '1 compte lu en partie', en: '1 account partly read', es: '1 cuenta leída en parte', it: '1 account letto in parte', de: '1 Konto teilweise gelesen' },
    'a-compte-partiel': { fr: '{n} comptes lus en partie', en: '{n} accounts partly read', es: '{n} cuentas leídas en parte', it: '{n} account letti in parte', de: '{n} Konten teilweise gelesen' },
    'a-deja-ailleurs': { fr: '{n} déjà lus dans un autre outil : comptés une fois', en: '{n} already read in another tool: counted once', es: '{n} ya leídas en otra herramienta: contadas una vez', it: '{n} già letti in un altro strumento: contati una volta', de: '{n} schon in einem anderen Tool gelesen: einmal gezählt' },
    comptes_zero: { fr: '{n} · {z} sans achat', en: '{n} · {z} without purchase', es: '{n} · {z} sin compra', it: '{n} · {z} senza acquisti', de: '{n} · {z} ohne Kauf' },
    ecartes: { fr: 'Écartés', en: 'Set aside', es: 'Apartados', it: 'Scartati', de: 'Ausgelassen' },
    ecarte: { fr: 'écarté', en: 'set aside', es: 'apartado', it: 'scartato', de: 'ausgelassen' },
    pas_su: { fr: '— ({r})', en: '— ({r})', es: '— ({r})', it: '— ({r})', de: '— ({r})' },
    voir: { fr: 'Voir dans VRM', en: 'View in VRM', es: 'Ver en VRM', it: 'Vedi in VRM', de: 'In VRM ansehen' },
    fermer: { fr: 'Fermer', en: 'Close', es: 'Cerrar', it: 'Chiudi', de: 'Schließen' },
    // (29 déc., lot kops-achats) le petit logo des pages d'outil d'achat : son nom au lecteur d'écran, et la seule ligne qu'il dit.
    logo_aria: { fr: 'VRM : voir ce qui a été ajouté', en: 'VRM: see what was added', es: 'VRM: ver lo añadido', it: 'VRM: vedi cosa è stato aggiunto', de: 'VRM: Hinzugefügtes ansehen' },
    ar_achats: { fr: '{n} nouveaux achats', en: '{n} new purchases', es: '{n} compras nuevas', it: '{n} nuovi acquisti', de: '{n} neue Käufe' },
    'ar_achats-1': { fr: '1 nouvel achat', en: '1 new purchase', es: '1 compra nueva', it: '1 nuovo acquisto', de: '1 neuer Kauf' },
    ar_colis: { fr: '{n} colis arrivés', en: '{n} parcels arrived', es: '{n} paquetes han llegado', it: '{n} pacchi arrivati', de: '{n} Pakete angekommen' },
    'ar_colis-1': { fr: '1 colis arrivé', en: '1 parcel arrived', es: '1 paquete ha llegado', it: '1 pacco arrivato', de: '1 Paket angekommen' },
    // 5.826 (<kops-range-ou-dit>) : rien n'est rangé (ou tout est arrêté) ⇒ la vraie raison, le compte VRM relié, le geste.
    ra_offre: { fr: '{o} n’est pas rangé dans VRM', en: '{o} is not saved in VRM', es: '{o} no se guarda en VRM', it: '{o} non viene salvato in VRM', de: '{o} wird nicht in VRM gespeichert' },
    ra_offre2: { fr: 'Ce compte VRM n’a pas l’offre Tout VRM.', en: 'This VRM account does not have the All of VRM plan.', es: 'Esta cuenta VRM no tiene el plan Todo VRM.', it: 'Questo account VRM non ha il piano Tutto VRM.', de: 'Dieses VRM-Konto hat nicht das Angebot Ganz VRM.' },
    ra_session: { fr: '{o} n’est pas rangé dans VRM', en: '{o} is not saved in VRM', es: '{o} no se guarda en VRM', it: '{o} non viene salvato in VRM', de: '{o} wird nicht in VRM gespeichert' },
    ra_session2: { fr: 'L’extension n’est reliée à aucun compte VRM.', en: 'The extension is not linked to any VRM account.', es: 'La extensión no está vinculada a ninguna cuenta VRM.', it: 'L’estensione non è collegata a nessun account VRM.', de: 'Die Erweiterung ist mit keinem VRM-Konto verbunden.' },
    ra_attente: { fr: 'Lu, pas encore dans VRM', en: 'Read, not in VRM yet', es: 'Leído, aún no está en VRM', it: 'Letto, non ancora in VRM', de: 'Gelesen, noch nicht in VRM' },
    ra_attente2: { fr: 'VRM ne répond pas. Tout est gardé ici et partira seul.', en: 'VRM is not responding. Everything is kept here and will be sent on its own.', es: 'VRM no responde. Todo se guarda aquí y se enviará solo.', it: 'VRM non risponde. Tutto resta qui e partirà da solo.', de: 'VRM antwortet nicht. Alles bleibt hier und wird von selbst gesendet.' },
    ra_refus: { fr: 'Lu, pas encore dans VRM', en: 'Read, not in VRM yet', es: 'Leído, aún no está en VRM', it: 'Letto, non ancora in VRM', de: 'Gelesen, noch nicht in VRM' },
    ra_refus2: { fr: 'VRM a refusé l’envoi. Tout est gardé ici, nouvel essai dans 30 min.', en: 'VRM refused the upload. Everything is kept here, next try in 30 min.', es: 'VRM ha rechazado el envío. Todo se guarda aquí, nuevo intento en 30 min.', it: 'VRM ha rifiutato l’invio. Tutto resta qui, nuovo tentativo tra 30 min.', de: 'VRM hat die Übertragung abgelehnt. Alles bleibt hier, neuer Versuch in 30 Min.' },
    ra_arret: { fr: 'Tout est arrêté depuis {d}', en: 'Everything has been stopped for {d}', es: 'Todo está parado desde hace {d}', it: 'Tutto è fermo da {d}', de: 'Alles ist seit {d} angehalten' },
    ra_arret2: { fr: '{o} est quand même lu et rangé.', en: '{o} is still read and saved.', es: '{o} se sigue leyendo y guardando.', it: '{o} viene comunque letto e salvato.', de: '{o} wird trotzdem gelesen und gespeichert.' },
    ra_compte: { fr: 'Compte VRM : {c}', en: 'VRM account: {c}', es: 'Cuenta VRM: {c}', it: 'Account VRM: {c}', de: 'VRM-Konto: {c}' },
    ra_b_relier: { fr: 'Relier à VRM', en: 'Link to VRM', es: 'Vincular a VRM', it: 'Collega a VRM', de: 'Mit VRM verbinden' },
    ra_b_changer: { fr: 'Changer de compte', en: 'Switch account', es: 'Cambiar de cuenta', it: 'Cambia account', de: 'Konto wechseln' },
    ra_b_offres: { fr: 'Voir les offres', en: 'See plans', es: 'Ver los planes', it: 'Vedi i piani', de: 'Angebote ansehen' },
    ra_b_reprendre: { fr: 'Reprendre', en: 'Resume', es: 'Reanudar', it: 'Riprendi', de: 'Fortsetzen' },
    ra_jours: { fr: '{n} jours', en: '{n} days', es: '{n} días', it: '{n} giorni', de: '{n} Tagen' },
    ar_premier: { fr: '{n} achats dans VRM', en: '{n} purchases in VRM', es: '{n} compras en VRM', it: '{n} acquisti in VRM', de: '{n} Käufe in VRM' },
    'ar_premier-1': { fr: '1 achat dans VRM', en: '1 purchase in VRM', es: '1 compra en VRM', it: '1 acquisto in VRM', de: '1 Kauf in VRM' },
    ar_deco: { fr: 'Session {o} expirée', en: '{o} session expired', es: 'Sesión de {o} caducada', it: 'Sessione {o} scaduta', de: '{o}-Sitzung abgelaufen' },
    ar_deco2: { fr: 'Reconnecte-toi, VRM reprend seul', en: 'Sign in again, VRM resumes by itself', es: 'Vuelve a entrar, VRM sigue solo', it: 'Riaccedi, VRM riprende da solo', de: 'Melde dich neu an, VRM macht weiter' },
    rien: { fr: 'Rien de nouveau, tout est à jour', en: 'Nothing new, all up to date', es: 'Nada nuevo, todo al día', it: 'Niente di nuovo, tutto aggiornato', de: 'Nichts Neues, alles aktuell' },
    'r-vente': { fr: 'une vente, pas un achat', en: 'a sale, not a purchase', es: 'una venta, no una compra', it: 'una vendita, non un acquisto', de: 'ein Verkauf, kein Kauf' },
    'r-pas-un-achat': { fr: 'pas un achat', en: 'not a purchase', es: 'no es una compra', it: 'non è un acquisto', de: 'kein Kauf' },
    'r-autre-devise': { fr: 'autre devise que l’euro', en: 'currency other than euro', es: 'otra moneda distinta del euro', it: 'valuta diversa dall’euro', de: 'andere Währung als Euro' },
    'r-sans-identite': { fr: 'sans n° de transaction ni d’article', en: 'no transaction or item number', es: 'sin n.º de transacción ni de artículo', it: 'senza n. di transazione né di articolo', de: 'ohne Transaktions- oder Artikelnummer' },
    'a-ecartes': { fr: '{n} écartés : {r}', en: '{n} set aside: {r}', es: '{n} apartados: {r}', it: '{n} scartati: {r}', de: '{n} ausgelassen: {r}' },
    'a-plus-petite': { fr: 'Lecture plus courte que la précédente : rien effacé', en: 'Shorter read than the last one: nothing erased', es: 'Lectura más corta que la anterior: nada borrado', it: 'Lettura più corta della precedente: niente cancellato', de: 'Kürzer gelesen als zuletzt: nichts gelöscht' },
    'a-lecture-404': { fr: 'Vinted a répondu 404 à une lecture', en: 'Vinted answered 404 to a read', es: 'Vinted respondió 404 a una lectura', it: 'Vinted ha risposto 404 a una lettura', de: 'Vinted antwortete 404 auf eine Abfrage' },
    'a-lecture-403': { fr: 'Vinted a refusé une lecture (403) : pause', en: 'Vinted refused a read (403): paused', es: 'Vinted rechazó una lectura (403): pausa', it: 'Vinted ha rifiutato una lettura (403): pausa', de: 'Vinted hat eine Abfrage abgelehnt (403): Pause' },
    'a-lecture-autre': { fr: 'Une lecture n’a pas répondu', en: 'A read did not answer', es: 'Una lectura no respondió', it: 'Una lettura non ha risposto', de: 'Eine Abfrage kam nicht an' },
    'a-forme-inconnue': { fr: 'Forme jamais vue : notée, rien conclu', en: 'Never-seen shape: noted, nothing concluded', es: 'Forma nunca vista: anotada, nada concluido', it: 'Forma mai vista: annotata, nulla concluso', de: 'Unbekanntes Format: notiert, nichts gefolgert' },
    'a-a-verifier': { fr: '{n} états à vérifier', en: '{n} statuses to check', es: '{n} estados por verificar', it: '{n} stati da verificare', de: '{n} Status zu prüfen' },
    'a-a-verifier-1': { fr: '1 état à vérifier', en: '1 status to check', es: '1 estado por verificar', it: '1 stato da verificare', de: '1 Status zu prüfen' },
    'a-limite-atteinte-1': { fr: '1 achat pas rangé : limite atteinte', en: '1 purchase not saved: limit reached', es: '1 compra no guardada: límite alcanzado', it: '1 acquisto non salvato: limite raggiunto', de: '1 Kauf nicht gespeichert: Grenze erreicht' },
    'a-prix-non-pose-1': { fr: '1 prix vu, pas posé (incertain)', en: '1 price seen, not set (uncertain)', es: '1 precio visto, no puesto (incierto)', it: '1 prezzo visto, non inserito (incerto)', de: '1 Preis gesehen, nicht gesetzt (unsicher)' },
    'a-deja-ailleurs-1': { fr: '1 déjà lu dans un autre outil : compté une fois', en: '1 already read in another tool: counted once', es: '1 ya leída en otra herramienta: contada una vez', it: '1 già letto in un altro strumento: contato una volta', de: '1 schon in einem anderen Tool gelesen: einmal gezählt' },
    'n_achats-1': { fr: '1 achat', en: '1 purchase', es: '1 compra', it: '1 acquisto', de: '1 Kauf' },
    'n_comptes-1': { fr: '1 compte', en: '1 account', es: '1 cuenta', it: '1 account', de: '1 Konto' },
    'n_commandes-1': { fr: '1 commande', en: '1 order', es: '1 pedido', it: '1 ordine', de: '1 Bestellung' },
    'n_annonces-1': { fr: '1 annonce', en: '1 listing', es: '1 anuncio', it: '1 annuncio', de: '1 Anzeige' },
    'a-limite-atteinte': { fr: '{n} achats pas rangés : limite atteinte', en: '{n} purchases not saved: limit reached', es: '{n} compras no guardadas: límite alcanzado', it: '{n} acquisti non salvati: limite raggiunto', de: '{n} Käufe nicht gespeichert: Grenze erreicht' },
    'a-prix-non-pose': { fr: '{n} prix vus, pas posés (incertains)', en: '{n} prices seen, not set (uncertain)', es: '{n} precios vistos, no puestos (inciertos)', it: '{n} prezzi visti, non inseriti (incerti)', de: '{n} Preise gesehen, nicht gesetzt (unsicher)' },
    // 5.802 (24 déc., <tiers-lignes-regle>) un compte Vinted lu chez l'outil est déjà relié à un AUTRE compte VRM : rien de lui n'est rangé.
    'a-compte-autre': { fr: '{n} compte(s) Vinted déjà relié(s) à un autre compte VRM : rien d’eux n’est rangé ici. Écris au support si c’est le tien.', en: '{n} Vinted account(s) already linked to another VRM account: nothing from them is stored here. Contact support if it is yours.', es: '{n} cuenta(s) de Vinted ya vinculada(s) a otra cuenta VRM: no se guarda nada de ellas aquí. Escribe al soporte si es tuya.', it: '{n} account Vinted già collegato/i a un altro account VRM: nulla viene salvato qui. Scrivi al supporto se è tuo.', de: '{n} Vinted-Konto/-Konten bereits mit einem anderen VRM-Konto verknüpft: davon wird hier nichts gespeichert. Schreib dem Support, wenn es deins ist.' },
    'a-ecriture-ratee': { fr: 'La base a refusé l’écriture : rien d’ajouté', en: 'The database refused the write: nothing added', es: 'La base rechazó la escritura: nada añadido', it: 'La base ha rifiutato la scrittura: niente aggiunto', de: 'Die Datenbank hat das Schreiben abgelehnt: nichts hinzugefügt' },
    'a-lecture-ratee': { fr: 'La base n’a pas répondu : pas encore dans VRM', en: 'The database did not answer: not in VRM yet', es: 'La base no respondió: aún no está en VRM', it: 'La base non ha risposto: non ancora in VRM', de: 'Die Datenbank antwortete nicht: noch nicht in VRM' },
    'p-ecriture-ratee': { fr: 'pas écrit', en: 'not written', es: 'no escrito', it: 'non scritto', de: 'nicht geschrieben' },
    'p-premiere': { fr: 'première lecture ici', en: 'first read here', es: 'primera lectura aquí', it: 'prima lettura qui', de: 'erste Abfrage hier' },
    'p-lecture-ratee': { fr: 'base muette', en: 'database silent', es: 'base sin respuesta', it: 'base muta', de: 'Datenbank stumm' },
    ventes: { fr: 'ventes', en: 'sales', es: 'ventas', it: 'vendite', de: 'Verkäufe' },
    achats: { fr: 'achats', en: 'purchases', es: 'compras', it: 'acquisti', de: 'Käufe' },
    annonces: { fr: 'annonces', en: 'listings', es: 'anuncios', it: 'annunci', de: 'Anzeigen' },
  };
  const LANGUE = (() => { let l = ''; try { l = chrome.i18n.getUILanguage(); } catch (_) {} l = String(l || navigator.language || 'fr').slice(0, 2).toLowerCase(); return ['fr', 'en', 'es', 'it', 'de'].includes(l) ? l : 'fr'; })();
  const T = (k, v) => { const m = MOTS[k] || {}; let t = m[LANGUE] || m.fr || k; for (const x of Object.keys(v || {})) t = t.split('{' + x + '}').join(String(v[x])); return t; };
  const N = (k, n) => T(Number(n) === 1 && MOTS[k + '-1'] ? k + '-1' : k, { n });   // le singulier
  const NOMS = { vinted: 'Vinted', t1: 'Kops', t3: 'Kops', t4: 'Souk' };   // 5.785 : + Souk (avant : « t4 » à l'écran)
  const VUES = { achats: 'achats', ventes: 'ventes', comptes: 'vintedaccounts', annonces: 'annonces' };
  // ⚠️ (29 déc., lot kops-achats — un testeur sur Kops : la grande carte « 1 nouvel achat dans VRM · Détails · Voir dans VRM » était posée
  //   À CÔTÉ du bouton « Valider » de Kops et le gênait ; Julien : « moche, ça sert à rien », « juste le petit logo de VRM ») SUR LA PAGE
  //   D'UN OUTIL D'ACHAT (Kops, Souk) : ni contour, ni jeton, ni carte d'office. UN petit logo VRM (la marque de l'app,
  //   public/vrm-marque.svg), rond, 40 px, dans un COIN LIBRE : avant de se poser et tant qu'il est là, il vérifie par
  //   `elementFromPoint` qu'aucun bouton, lien ou champ de la page n'est dessous ; sinon il change de coin (le coin le moins gênant
  //   en dernier recours, jamais la place d'une action trouvée). Une pastille dit le nombre de NOUVEAUX achats de cette page ; une
  //   seule ligne courte (« +1 achat ») après une écriture acceptée qui en apporte, 2,6 s, jamais redite. Le toucher ouvre le détail
  //   (la même carte, à côté du logo) ; « × » le retire pour l'onglet (sessionStorage). Position fixe, hôte `pointer-events: none` :
  //   la page ne bouge jamais d'un pixel.
  const SUR_OUTIL = /(^|\.)(kops\.gg|getkops\.com|souk\.to)$/i.test(String(location.hostname || ''));
  const RAPIDE = (() => { try { return !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return true; } })();

  // ── L'HÔTE : ombre fermée, rien ne capte la souris sauf la pastille et la carte ──
  let hote = null, ombre = null;
  const CSS = `
    :host { all: initial; }
    .racine { position: fixed; inset: 0; pointer-events: none; z-index: 2147483000; font: 500 13px/1.35 -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
      /* 23 déc. (ext-design) : le noir de VRM (« Ma journée ») par défaut, comme l'app ; le clair si l'appareil est clair. Le bouton
         plein est blanc (texte noir) ; les touches de l'app : une rangée LUE et ajoutée = sauge (fait), le jeton qui vole vers VRM =
         glacier (bouge seul), une anomalie = sable (à regarder) — en contour, point ou jeton, jamais un aplat. */
      --ar: #F5F5F7; --sur-ar: #000000; --fond: #17171A; --texte: #F5F5F7; --doux: #8E8E95; --ligne: #26262B; --neutre: #8E8E95; --ombre: 0 0 0 1px rgba(255,255,255,.08), 0 18px 40px rgba(0,0,0,.45);
      --pol: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif; --teal: #6ED6D6; --sauge: #6ED6D6; --glacier: #6ED6D6; --doux-m: cubic-bezier(.23, 1, .32, 1); }
    @media (prefers-color-scheme: light) { .racine { --ar: #16181D; --sur-ar: #FFFFFF; --fond: #FFFFFF; --texte: #16181D; --doux: #6B6B73; --ligne: #E6E6EA; --neutre: #6B6B73; --ombre: 0 1px 2px rgba(22,24,29,.06), 0 14px 34px rgba(22,24,29,.16);
      --sauge: #0D6A6B; --glacier: #0D6A6B; } }
    .contour { position: fixed; z-index: 1; border: 2px solid var(--sauge); border-radius: 12px; box-sizing: border-box; opacity: 0; transition: opacity 220ms var(--doux-m); }
    .contour.on { opacity: 1; }
    .contour .coche { position: absolute; top: -9px; right: -9px; width: 18px; height: 18px; border-radius: 50%; background: var(--sauge); color: #000; font: 700 11px/18px sans-serif; text-align: center; }
    .contour.ecarte { border: 2px dashed var(--neutre); }
    .marque { position: absolute; top: -10px; right: 8px; pointer-events: auto; cursor: help; background: var(--fond); color: var(--doux); border: 1px solid var(--ligne);
      border-radius: 8px; padding: 1px 8px; font: 600 11px/16px var(--pol); white-space: nowrap; }
    .marque[data-ouvert] { white-space: normal; max-width: 240px; }
    .jeton { position: fixed; z-index: 3; width: 26px; height: 26px; margin: -13px 0 0 -13px; border-radius: 8px; background: var(--glacier) center/cover no-repeat; box-shadow: 0 2px 8px rgba(0,0,0,.25);
      transition: transform .5s cubic-bezier(.4,.0,.2,1), opacity .5s var(--doux-m); }
    .jeton.point { width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; }
    .boite { position: fixed; z-index: 2; right: 16px; bottom: 16px; pointer-events: auto; background: var(--fond); color: var(--texte); border: 1px solid var(--ligne); box-shadow: var(--ombre);
      border-radius: 16px; padding: 8px 14px 8px 10px; display: flex; align-items: center; gap: 8px; max-width: calc(100vw - 32px); box-sizing: border-box;
      transition: border-radius 260ms var(--doux-m), transform 200ms var(--doux-m); }
    .boite.pouls { transform: scale(1.06); }
    .logo { width: 30px; height: 22px; border-radius: 6px; background: var(--ar); color: var(--sur-ar); font: 800 9px/22px sans-serif; letter-spacing: .02em; text-align: center; flex: none; }
    .compteur { font-variant-numeric: tabular-nums; white-space: nowrap; }
    /* 5.817 (Julien : « elle n'a pas l'identité VRM ») LA CARTE : noire, carrée, encadrée de teal, la marque VRM, UN grand chiffre, deux lignes ; le reste sous « Détails ». */
    .boite { border-radius: 6px; } .logo svg { display: block; width: 100%; height: 100%; } .logo { width: 44px; height: 20px; background: none; color: var(--texte); border-radius: 0; }
    .boite.carte { display: flex; flex-direction: column; align-items: stretch; width: 320px; padding: 0; border-radius: 6px; background: #0B0B0D; color: #F5F5F7; border: 1px solid var(--teal); box-shadow: 0 0 24px -8px var(--teal), 0 18px 40px rgba(0,0,0,.5); --ligne: #26262B; --doux: #A1A1A8; --texte: #F5F5F7; overflow: hidden; animation: vrm-carte 260ms var(--doux-m); }
    @keyframes vrm-carte { from { opacity: 0; transform: translateY(8px); } }
    .tete { display: flex; align-items: center; gap: 12px; padding: 0 4px 0 16px; min-height: 52px; border-bottom: 1px solid var(--ligne); }
    .tete .logo { width: 52px; height: 22px; } .qui { flex: 1; color: var(--doux); font-size: 13px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .x { all: unset; box-sizing: border-box; cursor: pointer; flex: none; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 8px; color: var(--doux); transition: background-color 150ms var(--doux-m), color 150ms var(--doux-m); }
    .x svg { width: 18px; height: 18px; display: block; } @media (hover: hover) { .x:hover { background: rgba(255,255,255,.08); color: var(--texte); } } .x:active { background: rgba(255,255,255,.12); }
    .x:focus-visible, .voir:focus-visible, .det:focus-visible { outline: 2px solid var(--teal); outline-offset: -3px; } .x:focus-visible { outline-offset: 0; }
    .gros { padding: 18px 16px 14px; } .gros b { display: block; font: 700 52px/1 var(--pol); letter-spacing: -.03em; font-variant-numeric: tabular-nums; color: var(--teal); } .gros b.mot { font-size: 30px; letter-spacing: -.02em; line-height: 1.15; }
    .gros h2 { all: unset; display: block; margin-top: 6px; font: 600 16px/1.3 var(--pol); color: var(--texte); } .gros p { margin: 6px 0 0; font-size: 13px; line-height: 18px; color: var(--doux); }
    .pied { display: flex; border-top: 1px solid var(--ligne); } .pied > * + * { border-left: 1px solid var(--ligne) !important; }
    .det { all: unset; cursor: pointer; flex: 1; min-height: 48px; text-align: center; color: var(--texte); font-size: 14px; }
    .voir { all: unset; cursor: pointer; flex: 1.4; min-height: 48px; display: flex; align-items: center; justify-content: center; gap: 8px; background: #F5F5F7; color: #0B0B0D; font-weight: 650; font-size: 14px; }
    .voir svg { width: 16px; height: 16px; flex: none; }
    .tout { padding: 0 16px 12px; max-height: 46vh; overflow: auto; flex: 0 1 auto; min-height: 0; } .tete, .gros, .pied { flex: none; } .tout[hidden] { display: none; }
    .ligne { display: flex; justify-content: space-between; gap: 12px; padding: 7px 0; border-top: 1px solid var(--ligne); } .ligne .v { font-weight: 650; font-variant-numeric: tabular-nums; text-align: right; }
    .anom { padding: 6px 0 0; border-top: 1px solid var(--ligne); } .anom div { padding: 3px 0 3px 14px; position: relative; font-size: 12.5px; } .anom div::before { content: ''; position: absolute; left: 2px; top: 9px; width: 6px; height: 6px; background: var(--teal); }
    .det[aria-expanded="true"] { background: rgba(255,255,255,.06); }
    .lo { position: fixed; z-index: 4; width: 40px; height: 40px; border-radius: 50%; pointer-events: auto; cursor: pointer; box-sizing: border-box; padding: 0; margin: 0;
      background: #0B0B0D; color: #F5F5F7; border: 1px solid rgba(255,255,255,.14); box-shadow: 0 4px 14px rgba(0,0,0,.28); display: flex; align-items: center; justify-content: center;
      opacity: 0; transform: scale(.9); transition: opacity 200ms var(--doux-m), transform 200ms var(--doux-m); -webkit-appearance: none; appearance: none; font: inherit; }
    .lo.on { opacity: 1; transform: none; } .lo:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
    .lo .logo { width: 30px; height: 30px; color: #F5F5F7; }
    .logo img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: 7px; } .lo .logo img { border-radius: 50%; } .logo-mot { display: block; font: 800 10px/1 var(--pol); letter-spacing: -.02em; text-align: center; line-height: inherit; }
    .tete .logo { width: 30px; height: 30px; }
    .lo-n { position: absolute; top: -4px; right: -4px; min-width: 16px; height: 16px; padding: 0 4px; box-sizing: border-box; border-radius: 8px; background: #6ED6D6; color: #0B0B0D;
      font: 700 10px/16px var(--pol); text-align: center; font-variant-numeric: tabular-nums; }
    /* 5.826 (1er janv., Julien : « on a quand même les animations pour montrer ce qui est arrivé ») CE QUI VIENT D'ARRIVER : une petite carte
       à côté du logo, les photos puis deux lignes ; 6 s, jamais deux fois ; elle ne se touche pas (un clic passe à la page). */
    /* 5.826 (<kops-range-ou-dit>) LA RAISON : même carte noire, avec son geste ; elle reste jusqu'à ce qu'il la ferme ou que ce soit réglé. */
    .ra { position: fixed; z-index: 5; pointer-events: auto; box-sizing: border-box; width: min(316px, calc(100vw - 24px)); padding: 14px 16px; background: #0B0B0D; color: #F5F5F7; border: 1px solid rgba(255,255,255,.14); border-radius: 16px;
      box-shadow: 0 12px 32px -8px rgba(0,0,0,.5); font: 400 14px/20px var(--pol); opacity: 0; transform: translateY(6px); transition: opacity 200ms var(--doux-m), transform 200ms var(--doux-m); } .ra.on { opacity: 1; transform: none; }
    .ra b { display: block; font-weight: 650; font-size: 15px; padding-right: 32px; } .ra p { margin: 4px 0 0; color: #C2C2C9; } .ra p.q { font-size: 13px; overflow-wrap: anywhere; }
    .ra .x { position: absolute; top: 2px; right: 2px; } .ra-b { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .ra-b button { all: unset; cursor: pointer; box-sizing: border-box; flex: 1 1 auto; min-height: 44px; padding: 0 14px; border-radius: 12px; text-align: center; font-weight: 650; white-space: nowrap; color: #F5F5F7; background: rgba(255,255,255,.1); }
    .ra-b button:first-child { background: #F5F5F7; color: #0B0B0D; } .ra-b button:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; } .ra-b button[aria-disabled="true"] { opacity: .5; cursor: default; }
    .ar { position: fixed; z-index: 4; pointer-events: none; box-sizing: border-box; display: flex; align-items: center; gap: 12px; height: 52px; max-width: min(300px, calc(100vw - 88px)); padding: 0 16px 0 7px;
      background: #0B0B0D; color: #F5F5F7; border: 1px solid rgba(255,255,255,.14); border-radius: 14px; box-shadow: 0 8px 24px -6px rgba(0,0,0,.4); font: 600 14px/18px var(--pol);
      opacity: 0; transform: translateX(var(--d, -8px)); transition: opacity 180ms var(--doux-m), transform 180ms var(--doux-m); }
    .ar.on { opacity: 1; transform: none; transition-duration: 260ms; }
    .ar-ph { display: flex; flex: none; } .ar-ph img { display: block; width: 36px; height: 36px; border-radius: 8px; object-fit: cover; background: #26262B; border: 2px solid #0B0B0D; box-sizing: border-box; margin-left: -14px;
      opacity: 0; transform: scale(.85); transition: opacity 220ms var(--doux-m), transform 220ms var(--doux-m); } .ar-ph img:first-child { margin-left: 0; }
    .ar.on .ar-ph img { opacity: 1; transform: none; } .ar.on .ar-ph img:nth-child(2) { transition-delay: 70ms; } .ar.on .ar-ph img:nth-child(3) { transition-delay: 140ms; }
    .ar-t { min-width: 0; } .ar-t > div { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .ar-t > div + div { font-weight: 400; font-size: 13px; color: #C2C2C9; } .ar-sans { padding-left: 16px; }
    @media (prefers-reduced-motion: reduce) { .voir, .boite, .contour, .x, .lo, .ra, .ar, .ar.on, .ar-ph img { transition: none !important; transform: none; animation: none !important; } }
    @media (max-width: 480px) { .boite.carte { width: auto; left: 16px; } }
  `;
  function monter() {
    if (hote && hote.isConnected) return;
    hote = document.createElement('vrm-bilan');
    hote.setAttribute('data-vrm-bilan', '');
    hote.style.cssText = 'all: initial; position: fixed; inset: 0; pointer-events: none; z-index: 2147483000;';
    ombre = hote.attachShadow({ mode: 'closed' });
    const st = document.createElement('style'); st.textContent = CSS; ombre.appendChild(st);
    const r = document.createElement('div'); r.className = 'racine'; ombre.appendChild(r);
    (document.body || document.documentElement).appendChild(hote);
  }
  const racine = () => { monter(); return ombre.querySelector('.racine'); };
  // L'ombre est fermée : ce qui se passe est recopié sur l'hôte (data-*), pour les bancs et le diagnostic — jamais une valeur
  // lue chez l'outil, seulement des compteurs et l'état.
  const cpt = { contours: 0, ecartes: 0, jetons: 0 };
  const etat = (k, v) => { try { monter(); hote.setAttribute('data-vrm-bilan-' + k, String(v)); } catch (_) {} };
  const compter = (k) => { cpt[k]++; etat(k, cpt[k]); };
  // Une icône au trait (aucun innerHTML : une page à Trusted Types le refuserait).
  const icone = (d) => { const NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); g.setAttribute('viewBox', '0 0 24 24'); g.setAttribute('fill', 'none'); g.setAttribute('stroke', 'currentColor'); g.setAttribute('stroke-width', '2'); g.setAttribute('stroke-linecap', 'round'); g.setAttribute('stroke-linejoin', 'round'); g.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); g.appendChild(p); return g; };
  // 29 déc. (v18-bilanrobot — Julien : « horrible avec l'ancien logo ») : plus jamais l'ancien mot « VRM. » dessiné ici. La marque est
  //   CELLE DU PANNEAU (logo-vrm-96.png, l'image de l'en-tête « VRM » du panneau) ; image pas chargée ⇒ « VRM », en texte, sans point.
  const marque = () => { const d = el('div', 'logo'), im = document.createElement('img'); im.alt = 'VRM'; im.decoding = 'async'; im.width = 96; im.height = 96;
    im.addEventListener('error', () => { try { im.replaceWith(el('span', 'logo-mot', 'VRM')); } catch (_) {} }, { once: true });
    try { im.src = chrome.runtime.getURL('logo-vrm-96.png'); } catch (_) { return d.appendChild(el('span', 'logo-mot', 'VRM')) && d; }
    d.appendChild(im); return d; };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  // ── TROUVER LA RANGÉE D'UNE IDENTITÉ (exacte : lien, texte, image au même fichier) ──
  const reIdent = (id) => new RegExp('(^|\\D)' + id + '(\\D|$)');
  function noeudDe(l) {
    if (l.photo) { for (const im of document.images) { if (im.currentSrc === l.photo || im.src === l.photo || im.getAttribute('src') === l.photo) return im; } }
    for (const id of [l.tx].concat(l.items || []).filter(Boolean)) {
      const re = reIdent(id);
      for (const a of document.querySelectorAll('a[href]')) { if (re.test(a.getAttribute('href') || '')) return a; }
      const w = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
      let n, k = 0;
      while ((n = w.nextNode()) && k++ < 40000) { if (n.nodeValue && n.nodeValue.indexOf(id) >= 0 && re.test(n.nodeValue) && n.parentElement && !(hote && hote.contains(n.parentElement))) return n.parentElement; }
    }
    return null;
  }
  function rangeeDe(n) {
    let x = n, meilleur = n, k = 0;
    const vw = innerWidth;
    while (x && x !== document.body && k++ < 9) {
      if (/^(TR|LI|ARTICLE)$/.test(x.tagName) || /^(row|listitem|article)$/.test(x.getAttribute && (x.getAttribute('role') || ''))) return x;
      const r = x.getBoundingClientRect();
      if (r.width >= vw * 0.4 && r.height >= 32 && r.height <= 260) meilleur = x;
      if (r.height > 260) break;
      x = x.parentElement;
    }
    return meilleur;
  }
  const visible = (r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;

  // ── LA PASSE EN COURS (une par source et compte ; les lots qui arrivent pendant s'additionnent) ──
  let passe = null, minFermer = 0;
  const cleDe = (b) => b.source + ':' + b.compte;
  function additionner(a, b) {
    if (!a) return JSON.parse(JSON.stringify(b));
    const o = JSON.parse(JSON.stringify(b));
    for (const k of Object.keys(Object.assign({}, a.nouveaux, b.nouveaux))) { const x = a.nouveaux[k], y = b.nouveaux[k]; o.nouveaux[k] = x === null || y === null ? null : (x || 0) + (y || 0); }
    o.maj = a.maj === null || b.maj === null ? null : (a.maj || 0) + (b.maj || 0);
    o.lus = (a.lus || 0) + (b.lus || 0);
    o.ecartes = Object.assign({}, a.ecartes); for (const [k, v] of Object.entries(b.ecartes || {})) o.ecartes[k] = Math.max(o.ecartes[k] || 0, v);
    // 5.817 : « lu en partie » se dit de la DERNIÈRE lecture seulement — un début de lecture restait affiché une fois tout lu (« jusqu’à la dernière page » et « pas lues jusqu’au bout » sur la même carte).
    const DERNIERE = ['lecture-partielle', 'compte-partiel'];
    o.anomalies = (a.anomalies || []).filter((x) => !DERNIERE.includes(x.code)); for (const x of b.anomalies || []) if (!o.anomalies.some((y) => y.code === x.code && y.type === x.type)) o.anomalies.push(x);
    o.montrer = !!(a.montrer || b.montrer); o.premier = !!(a.premier || b.premier); o.pasSu = a.pasSu || b.pasSu;
    return o;
  }
  function compteurTexte(b, n) {
    if (b.source === 'vinted') return N(b.vue === 'annonces' ? 'n_annonces' : 'n_commandes', n);
    return N('n_achats', n) + (b.comptes != null ? ' · ' + N('n_comptes', b.comptes) : '');
  }
  function pastille() {
    const r = racine();
    let p = r.querySelector('.boite');
    if (!p) {
      p = el('div', 'boite'); p.setAttribute('data-bilan-pastille', ''); p.setAttribute('role', 'status'); p.setAttribute('aria-live', 'polite');
      p.append(marque(), el('span', 'compteur'));
      p.addEventListener('mouseenter', () => { minFermer = Date.now() + 60000; });
      p.addEventListener('mouseleave', () => { minFermer = Date.now() + 4000; });
      r.appendChild(p);
    }
    return p;
  }
  function poserCompteur(n) {
    const p = pastille(); if (p.classList.contains('carte')) return;
    p.setAttribute('data-bilan-n', String(n)); etat('n', n); etat('etat', 'lecture');
    p.querySelector('.compteur').textContent = compteurTexte(passe.b, n);
    if (RAPIDE) { p.classList.add('pouls'); setTimeout(() => p.classList.remove('pouls'), 160); }
  }
  async function jouer(lignes) {
    const r = racine();
    const cible = () => { const q = pastille().getBoundingClientRect(); return { x: q.left + 20, y: q.top + q.height / 2 }; };
    for (const l of lignes.slice(0, 60)) {
      if (!passe) return;
      const n = noeudDe(l);
      const rg = n ? rangeeDe(n) : null;
      const rect = rg ? rg.getBoundingClientRect() : null;
      if (rect && visible(rect)) {
        const c = el('div', 'contour' + (l.v === 'ecarte' ? ' ecarte' : ''));
        c.setAttribute('data-bilan-rangee', l.v);
        Object.assign(c.style, { left: rect.left - 3 + 'px', top: rect.top - 3 + 'px', width: rect.width + 6 + 'px', height: rect.height + 6 + 'px' });
        if (l.v === 'ecarte') {
          const m = el('button', 'marque', T('ecarte')); m.type = 'button'; m.title = T('r-' + (l.raison || 'sans-identite'));
          m.addEventListener('click', () => { if (m.hasAttribute('data-ouvert')) { m.removeAttribute('data-ouvert'); m.textContent = T('ecarte'); } else { m.setAttribute('data-ouvert', ''); m.textContent = m.title; } });
          c.appendChild(m);
        } else c.appendChild(el('span', 'coche', '✓'));
        r.appendChild(c); compter(l.v === 'ecarte' ? 'ecartes' : 'contours');
        requestAnimationFrame(() => c.classList.add('on'));
        setTimeout(() => { c.classList.remove('on'); setTimeout(() => c.remove(), 300); }, l.v === 'ecarte' ? 6000 : 1600);
        if (RAPIDE && l.v !== 'ecarte') {
          const j = el('div', 'jeton' + (l.photo ? '' : ' point'));
          if (l.photo) j.style.backgroundImage = 'url("' + l.photo.replace(/["\\\n]/g, '') + '")';
          const x0 = rect.left + Math.min(rect.width, 60) / 2 + 8, y0 = rect.top + rect.height / 2;
          Object.assign(j.style, { left: x0 + 'px', top: y0 + 'px' });
          r.appendChild(j); compter('jetons');
          const t = cible();
          requestAnimationFrame(() => requestAnimationFrame(() => { j.style.transform = `translate(${t.x - x0}px, ${t.y - y0}px) scale(.55)`; j.style.opacity = '.2'; }));
          setTimeout(() => j.remove(), 560);
          await new Promise((ok) => setTimeout(ok, 480));
        } else await new Promise((ok) => setTimeout(ok, RAPIDE ? 140 : 0));
      }
      if (l.v !== 'ecarte' && passe) { passe.vus++; poserCompteur(passe.vus); }
    }
  }

  // ── LA CARTE « AJOUTÉ À VRM » ──
  const valeur = (v, b) => (v === null || v === undefined ? T('pas_su', { r: T('p-' + (b.pasSu || 'lecture-ratee')) }) : String(v));
  function anomalieTexte(a, b, seule = false) {
    if (a.code === 'ecartes') {
      const rs = Object.keys(b.ecartes || {}).map((k) => T('r-' + k)).join(', ');
      // Le nombre est déjà sur la ligne « Écartés » : la puce ne dit plus que les raisons (§7, un nombre une fois).
      if (!seule && Object.values(b.ecartes || {}).reduce((s, v) => s + v, 0) > 0) return rs || '—';
      return T('a-ecartes', { n: a.n || Object.values(b.ecartes || {}).reduce((s, v) => s + v, 0), r: rs || '—' });
    }
    const t = T('a-' + a.code + (Number(a.n) === 1 && MOTS['a-' + a.code + '-1'] ? '-1' : ''), { n: a.n || 0 });
    return a.type ? t + ' · ' + T(a.type) : t;
  }
  function carte(b) {
    const p = pastille();
    p.classList.add('carte'); p.setAttribute('data-bilan-carte', b.source); p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', T('titre'));
    p.setAttribute('data-bilan-anomalies', String((b.anomalies || []).length));
    p.replaceChildren();
    const nv = b.nouveaux || {}, nA = (b.anomalies || []).length;
    const tete = el('div', 'tete');
    const x = el('button', 'x'); x.appendChild(icone('M6 6l12 12M18 6L6 18')); x.type = 'button'; x.setAttribute('aria-label', T('fermer')); x.setAttribute('data-bilan-fermer', ''); x.addEventListener('click', () => { fermer(); if (SUR_OUTIL) masquerLogo(); });
    tete.append(marque(), el('div', 'qui', [NOMS[b.source] || b.source, b.compte].filter(Boolean).join(' · ')), x);
    // UN grand chiffre : les nouveaux de la vue lue (sinon ceux qu'il y a). Pas su ⇒ dit, jamais 0. Rien de neuf ⇒ « Tout est à jour ».
    const cles = ['achats', 'ventes', 'annonces'].filter((k) => k in nv), kG = cles.includes(b.vue) && nv[b.vue] !== 0 ? b.vue : cles.find((k) => nv[k] > 0) || (cles.includes(b.vue) ? b.vue : cles[0]);
    const g = el('div', 'gros'), v0 = kG ? nv[kG] : null, rate = v0 == null;
    // Rien de neuf MAIS des points à regarder ⇒ le grand chiffre est le leur (« 2 points à regarder »), « Le reste est à jour » dessous.
    const regarder = !rate && !(v0 > 0) && nA > 0;
    const mot = rate ? (b.pasSu === 'premiere' ? 'g_lu' : 'g_pas_su') : v0 > 0 || regarder ? '' : 'g_ajour';
    if (mot) g.append(el('b', 'mot', T(mot)));
    else if (regarder) g.append(el('b', '', nA.toLocaleString(LANGUE)), el('h2', '', N('g_regarder', nA)));
    else g.append(el('b', '', v0.toLocaleString(LANGUE)), el('h2', '', N('g_' + kG, v0)));
    g.setAttribute('data-bilan-gros', mot || (regarder ? 'regarder' : String(v0)));
    // Deux lignes au plus : ce qui a changé et les comptes, puis ce qu'il y a à regarder (sinon : lu jusqu'au bout).
    const autres = cles.filter((k) => k !== kG && nv[k] > 0).map((k) => T('nouv_' + k) + T('dp') + nv[k]);
    const l1 = [...autres, b.maj > 0 ? T('l_maj', { n: b.maj }) : '', b.comptes ? N('l_comptes', b.comptes) : ''].filter(Boolean).join(' · ');
    const l2 = nA === 1 ? anomalieTexte(b.anomalies[0], b, true) : nA && !regarder ? N('l_regarder', nA) : regarder ? T('l_reste') : b.complet === true ? T('l_complet') : '';
    for (const t of regarder ? [l2, l1] : [l1, l2]) if (t) { const q = el('p', '', t); q.setAttribute('data-bilan-phrase', ''); g.appendChild(q); }
    p.append(tete, g);
    const tout = el('div', 'tout'); tout.hidden = true; tout.setAttribute('data-bilan-details', '');
    const ligne = (lab, v, attr) => { const d = el('div', 'ligne'); d.setAttribute('data-bilan-ligne', attr); d.append(el('span', '', lab), el('span', 'v', v)); tout.appendChild(d); };
    for (const k of ['achats', 'ventes', 'annonces']) if (k in nv) ligne(T('nouv_' + k), valeur(nv[k], b), 'nouv-' + k);
    ligne(T('maj'), valeur(b.maj, b), 'maj');
    if (b.comptes != null) ligne(T('comptes'), b.comptesZero ? T('comptes_zero', { n: b.comptes, z: b.comptesZero }) : String(b.comptes), 'comptes');
    // 5.785 (`botstout`) : « Lecture : jusqu'à la dernière page » seulement quand le bot l'a DIT ; partielle ⇒ dit ; pas su ⇒ rien.
    if (b.complet === true || b.complet === false) ligne(T('lecture'), T(b.complet ? 'lecture_complete' : 'lecture_partielle'), 'lecture-' + (b.complet ? 'complete' : 'partielle'));
    for (const c of (b.comptesPartiels || []).slice(0, 3)) ligne(T('lus_en_partie'), T('compte_partiel', { nom: c.nom || '—', lus: c.lus, att: c.attendus }), 'compte-partiel');
    const ne = Object.values(b.ecartes || {}).reduce((s, v) => s + v, 0);
    if (ne) ligne(T('ecartes'), String(ne), 'ecartes');
    const ch = Object.values(nv).some((v) => v > 0) || b.maj > 0;
    if (!ch && !(b.anomalies || []).length && !b.premier) tout.appendChild(el('div', 'rien', T('rien')));
    if ((b.anomalies || []).length) {
      const a = el('div', 'anom'); a.setAttribute('data-bilan-anomalie-liste', '');
      for (const x of b.anomalies) { const d = el('div', '', anomalieTexte(x, b)); d.setAttribute('data-bilan-anomalie', x.code); a.appendChild(d); }
      tout.appendChild(a);
    }
    const v = el('button', 'voir'); v.appendChild(icone('M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5')); v.appendChild(el('span', '', T('voir'))); v.type = 'button'; v.setAttribute('data-bilan-voir', VUES[b.vue] || 'achats');
    v.addEventListener('click', () => { try { window.open('https://vrm.center/?tab=' + encodeURIComponent(VUES[b.vue] || 'achats'), '_blank', 'noopener'); } catch (_) {} fermer(); });
    const pied = el('div', 'pied'), det = el('button', 'det', T('details')); det.type = 'button'; det.setAttribute('aria-expanded', 'false'); det.setAttribute('data-bilan-details-ouvrir', '');
    det.addEventListener('click', () => { tout.hidden = !tout.hidden; det.setAttribute('aria-expanded', String(!tout.hidden)); minFermer = Date.now() + 60000; situer(); });
    if (tout.childElementCount) pied.append(det); pied.append(v);
    p.append(tout, pied);
    if (SUR_OUTIL) placerCarte(p);
    minFermer = Math.max(minFermer, Date.now() + ((b.anomalies || []).length ? 20000 : 12000));
    etat('etat', 'carte'); etat('anomalies', (b.anomalies || []).length); etat('vue', VUES[b.vue] || 'achats');
    const situer = () => requestAnimationFrame(() => { try { const q = v.getBoundingClientRect(), z = x.getBoundingClientRect(); etat('voir', [q.left, q.top, q.width, q.height].map(Math.round).join(',')); etat('fermer', [z.left, z.top, z.width, z.height].map(Math.round).join(',')); } catch (_) {} });
    situer(); attendreFermer(); placer(); clearInterval(tPlacer); tPlacer = setInterval(placer, 600);
  }
  // 29 déc. (la photo de Julien : « À regarder 2 » collé sous la carte, le logo VRM dessus) LA CARTE NE SE POSE SUR RIEN DE VRM : le
  // bloc des tâches (#vrm-taches) et le logo (#vrm-badge) qui tiennent le bas à droite la repoussent au-dessus d'eux, bord droit
  // aligné sur le leur, 8 px d'écart — une colonne, jamais deux cartes l'une sur l'autre. Rien d'autre ne bouge.
  let tPlacer = 0;
  function placer() {
    try {
      const p = ombre && ombre.querySelector('.boite.carte'); if (!p) { clearInterval(tPlacer); return; }
      const etroit = innerWidth <= 480;   // le téléphone : la carte tient toute la largeur, seul son bas se pousse
      let bas = 16, droite = 16;
      for (const id of ['vrm-taches', 'vrm-badge']) {
        const e = document.getElementById(id); if (!e || getComputedStyle(e).display === 'none') continue;
        let q = e.getBoundingClientRect();
        if (id === 'vrm-badge') { const sr = e.shadowRoot, k = sr && sr.querySelector('.btn'); if (k) q = k.getBoundingClientRect(); else if (q.width > 160 || q.height > 160) continue; }
        if (!q.width || !q.height || q.top < innerHeight / 2 || q.left < innerWidth - (etroit ? 120 : 480)) continue;   // seulement ce qui tient le coin bas à droite
        bas = Math.max(bas, Math.round(innerHeight - q.top + 8));
        if (id === 'vrm-taches' && !etroit) droite = Math.max(8, Math.round(innerWidth - q.right));
      }
      bas = Math.min(bas, Math.max(16, innerHeight - 200));
      p.style.bottom = bas + 'px'; p.style.right = etroit ? '' : droite + 'px'; p.style.maxHeight = (innerHeight - bas - 16) + 'px';
      etat('bas', bas);
    } catch (_) {}
  }
  let tFermer = 0;
  function attendreFermer() { clearTimeout(tFermer); tFermer = setTimeout(() => { if (Date.now() < minFermer) attendreFermer(); else fermer(); }, 1000); }
  function fermer() {
    clearTimeout(tFermer); clearInterval(tPlacer); passe = null;
    try { const p = ombre && ombre.querySelector('.boite'); if (p) p.remove(); } catch (_) {}
    etat('etat', 'ferme');
  }

  // ── LE PETIT LOGO DES PAGES D'OUTIL ──
  const CLE_MASQUE = 'vrmBilanLogoMasque';
  const masque = () => { try { return sessionStorage.getItem(CLE_MASQUE) === '1'; } catch (_) { return false; } };
  let outilB = null, outilCle = '', logo = null, coin = '', tVeille = 0;
  // Ce qui se touche sur une page : un bouton, un lien, un champ, une étiquette de champ, un rôle d'action, un curseur « main ».
  const SEL_ACTION = 'a[href],button,input,select,textarea,label,summary,[role="button"],[role="link"],[role="tab"],[role="menuitem"],[role="checkbox"],[role="switch"],[contenteditable="true"],[onclick]';
  const actionSous = (x, y) => {
    let e = null; try { e = document.elementFromPoint(x, y); } catch (_) {}
    if (!e || e === hote || (hote && hote.contains(e)) || e === document.documentElement || e === document.body) return false;
    if (e.closest && e.closest(SEL_ACTION)) return true;
    try { return getComputedStyle(e).cursor === 'pointer'; } catch (_) { return false; }
  };
  const TAILLE = 40, MARGE = 16;
  const COINS = ['bg', 'hg', 'bd', 'hd', 'mg', 'md'];   // bas-gauche d'abord (les actions d'une page vivent à droite et en bas à droite)
  const rectCoin = (c) => {
    const w = innerWidth, h = innerHeight, gx = MARGE, dx = w - MARGE - TAILLE, hy = MARGE + 56, by = h - MARGE - TAILLE, my = Math.round(h / 2 - TAILLE / 2);
    const x = c[1] === 'g' ? gx : dx, y = c[0] === 'h' ? hy : c[0] === 'b' ? by : my;
    return { x, y, w: TAILLE, h: TAILLE };
  };
  // Les points testés : le rectangle du logo ET sa marge de 8 px (un doigt qui vise le logo ne doit pas tomber sur un bouton voisin).
  function genes(c) {
    const r = rectCoin(c); let n = 0;
    for (const fx of [-8, 0, 0.5, 1, 8]) for (const fy of [-8, 0, 0.5, 1, 8]) {
      const x = fx === -8 ? r.x - 8 : fx === 8 ? r.x + r.w + 8 : r.x + fx * (r.w - 1), y = fy === -8 ? r.y - 8 : fy === 8 ? r.y + r.h + 8 : r.y + fy * (r.h - 1);
      if (x >= 0 && y >= 0 && x < innerWidth && y < innerHeight && actionSous(x, y)) n++;
    }
    return n;
  }
  function choisirCoin() {
    if (!logo) return '';
    const v = logo.style.visibility; logo.style.visibility = 'hidden';
    const d = ombre.querySelector('.ar'); if (d) d.style.visibility = 'hidden';
    const b = ombre.querySelector('.boite'); const bv = b ? b.style.visibility : ''; if (b) b.style.visibility = 'hidden';
    let meilleur = '', min = Infinity;
    const essai = coin ? [coin, ...COINS.filter((c) => c !== coin)] : COINS;
    for (const c of essai) { const g = genes(c); if (g < min) { min = g; meilleur = c; } if (g === 0) break; }
    logo.style.visibility = v; if (d) d.style.visibility = ''; if (b) b.style.visibility = bv;
    etat('gene', min);
    return meilleur;
  }
  function poserCoin(c) {
    if (!logo || !c) return;
    coin = c; const r = rectCoin(c);
    Object.assign(logo.style, { left: r.x + 'px', top: r.y + 'px' });
    logo.setAttribute('data-coin', c); etat('coin', c); etat('logo', [r.x, r.y, r.w, r.h].join(','));
    const d = ombre.querySelector('.ar.on'); if (d) d.remove();   // un bouton est venu là : la carte s'efface, le logo change de coin
    const b = ombre.querySelector('.boite.carte'); if (b) placerCarte(b);
  }
  function veiller() {
    clearTimeout(tVeille);
    if (!logo || !logo.isConnected) return;
    const c = choisirCoin(); if (c && c !== coin) poserCoin(c);
    tVeille = setTimeout(veiller, 1500);
  }
  let tRe = 0; const reVeiller = () => { clearTimeout(tRe); tRe = setTimeout(() => { if (logo) veiller(); }, 200); };
  addEventListener('scroll', reVeiller, { passive: true, capture: true }); addEventListener('resize', reVeiller, { passive: true });
  function placerCarte(p) {
    const r = rectCoin(coin || 'bg'), c = coin || 'bg';
    Object.assign(p.style, { left: '', right: '', top: '', bottom: '' });
    if (c[1] === 'd') p.style.right = MARGE + 'px'; else p.style.left = MARGE + 'px';
    if (c[0] === 'h') p.style.top = r.y + r.h + 8 + 'px';
    else if (c[0] === 'b') p.style.bottom = innerHeight - r.y + 8 + 'px';
    else p.style.top = Math.max(MARGE, r.y - 120) + 'px';
  }
  function masquerLogo() {
    try { sessionStorage.setItem(CLE_MASQUE, '1'); } catch (_) {}
    clearTimeout(tVeille);
    if (logo) logo.remove(); logo = null;
    const d = ombre && ombre.querySelector('.ar'); if (d) d.remove(); if (ombre) for (const e of ombre.querySelectorAll('.ra')) e.remove();
    etat('etat', 'masque');
  }
  function montrerLogo(b) {
    const r = racine();
    if (!logo || !logo.isConnected) {
      logo = el('button', 'lo'); logo.type = 'button'; logo.setAttribute('data-bilan-logo', ''); logo.setAttribute('aria-label', T('logo_aria'));
      logo.appendChild(marque());
      logo.addEventListener('click', () => { if (raisonIci && !ombre.querySelector('.ra')) { montrerRaison(raisonIci); return; } if (ombre.querySelector('.boite.carte')) { fermer(); return; } passe = { cle: outilCle, b: outilB, lignes: [], vus: 0, joue: false }; carte(outilB); etat('details', 'ouvert'); });
      r.appendChild(logo);
      poserCoin(choisirCoin() || 'bg');
      requestAnimationFrame(() => logo && logo.classList.add('on'));
      veiller();
    }
    const n = Number.isSafeInteger(b && b.nouveaux && b.nouveaux.achats) && b.nouveaux.achats > 0 ? b.nouveaux.achats : 0;
    let pn = logo.querySelector('.lo-n');
    if (n) { if (!pn) { pn = el('span', 'lo-n'); pn.setAttribute('aria-hidden', 'true'); logo.appendChild(pn); } pn.textContent = n > 99 ? '99+' : String(n); }
    else if (pn) pn.remove();
    logo.setAttribute('data-bilan-n', String(n)); etat('n', n); etat('etat', 'logo');
  }
  // ── CE QUI VIENT D'ARRIVER (<kops-direct>, 5.826) — remplace la ligne « +n achat » (dite par page, jamais deux fois le même nombre) ──
  // Le fond envoie des achats nouveaux et des colis arrivés ÉCRITS dans VRM, par identité ; ici on les réunit (une lecture arrive en
  // plusieurs paquets), on attend que la page soit à l'écran, on montre UNE carte, puis on dit au fond ce qui a été montré.
  const arr = new Map(), montres = new Set(); let tArr = 0, t0Arr = 0, arrEnCours = false;
  const demanderFond = (m, cb) => { try { chrome.runtime.sendMessage({ from: 'vrm-tiers', ...m }, (x) => { try { void chrome.runtime.lastError; } catch (_) {} if (cb) cb(x); }); } catch (_) {} };
  function recevoirArrivees(l) {
    if (masque()) return;
    for (const x of Array.isArray(l) ? l.slice(0, 200) : []) if (x && typeof x.k === 'string' && ['achat', 'colis', 'premier', 'deco'].includes(x.sorte) && !montres.has(x.k)) arr.set(x.k, x);
    if (arr.size && carteArr) { completerArrivees(); return; }   // la même lecture continue : LA carte se complète, pas une deuxième
    if (!arr.size || arrEnCours) return;
    if (!t0Arr) t0Arr = Date.now();
    clearTimeout(tArr); tArr = setTimeout(montrerArrivees, Math.max(0, Math.min(2500, t0Arr + 9000 - Date.now())));
  }
  function texteArrivees(l) {
    const a = l.filter((x) => x.sorte === 'achat'), c = l.filter((x) => x.sorte === 'colis'), p = l.find((x) => x.sorte === 'premier'), d = l.find((x) => x.sorte === 'deco');
    if (d) return [T('ar_deco', { o: /souk/i.test(location.hostname) ? 'Souk' : 'Kops' }), T('ar_deco2')];
    const lignes = [];
    if (p && Number.isSafeInteger(p.n) && p.n > 0) lignes.push(N('ar_premier', p.n));
    if (a.length) lignes.push(N('ar_achats', a.length));
    if (c.length) lignes.push(N('ar_colis', c.length));
    if (lignes.length === 1 && p && vrmNom) lignes.push(vrmNom);   // 5.826 : où c'est rangé
    if (lignes.length === 1 && a.length + c.length === 1 && (a[0] || c[0]).titre) lignes.push(String((a[0] || c[0]).titre).slice(0, 80));
    if (lignes.length === 1 && vrmNom) lignes.push(vrmNom);
    return lignes.slice(0, 2);
  }
  // La place de la carte : à côté du logo, son rectangle et 8 px autour sans RIEN qui se touche (« jamais sur Valider ») ; sinon un autre coin.
  function placeArrivee(e) {
    const w = e.offsetWidth, h = e.offsetHeight;
    const cache = [logo, e, ombre.querySelector('.boite')].filter(Boolean), v = cache.map((x) => x.style.visibility); cache.forEach((x) => { x.style.visibility = 'hidden'; });
    let trouve = null;
    for (const c of coin ? [coin, ...COINS.filter((x) => x !== coin)] : COINS) {
      const r = rectCoin(c), x = c[1] === 'd' ? r.x - 8 - w : r.x + r.w + 8, y = r.y + (r.h - h) / 2;
      if (x < 8 || x + w > innerWidth - 8 || genes(c)) continue;
      let n = 0;
      for (let px = x - 8; px <= x + w + 8 && !n; px += 12) for (const py of [y - 8, y + 4, y + h / 2, y + h - 4, y + h + 8]) if (px >= 0 && py >= 0 && px < innerWidth && py < innerHeight && actionSous(px, py)) { n = 1; break; }
      if (!n) { trouve = { c, x, y }; break; }
    }
    cache.forEach((x, i) => { x.style.visibility = v[i]; });
    return trouve;
  }
  // ── LA RAISON (<kops-range-ou-dit>) : le fond la dit ; ici on l'écrit, avec le compte VRM relié, dans l'ombre fermée seulement ──
  let raisonIci = null, vrmNom = '', relierTouche = false;
  const OUTIL_ICI = /souk/i.test(location.hostname) ? 'Souk' : 'Kops';
  const dureeDe = (at) => { const h = Math.floor((Date.now() - Number(at)) / 3600000); return h < 48 ? h + ' h' : T('ra_jours', { n: Math.floor(h / 24) }); };
  function oterRaison() { raisonIci = null; etat('raison', ''); const e = ombre && ombre.querySelector('.ra'); if (e) e.remove(); }
  function recevoirRaison(r) {
    if (masque() || !r || !['offre', 'session', 'attente', 'refus', 'arret'].includes(r.code)) return;
    if (raisonIci && raisonIci.code === r.code) return;
    raisonIci = r; if (r.vrm) vrmNom = r.vrm;
    montrerLogo(outilB || { nouveaux: { achats: 0 } }); etat('raison', r.code);
    if (!r.tue) montrerRaison(r);   // fermée par lui il y a moins de 6 h : le logo la rouvre, rien ne revient seul
  }
  function montrerRaison(r) {
    const R0 = racine(); for (const x of R0.querySelectorAll('.ra')) x.remove();
    const e = el('div', 'ra'); e.setAttribute('role', 'status'); e.setAttribute('data-bilan-raison', r.code);
    e.append(el('b', '', T('ra_' + r.code, { o: OUTIL_ICI, d: r.depuis ? dureeDe(r.depuis) : '' })), el('p', '', T('ra_' + r.code + '2', { o: OUTIL_ICI })));
    if (r.vrm) e.appendChild(el('p', 'q', T('ra_compte', { c: r.vrm })));
    const x = el('button', 'x'); x.type = 'button'; x.setAttribute('aria-label', T('fermer')); x.appendChild(icone('M6 6l12 12M18 6L6 18'));
    x.addEventListener('click', () => { e.remove(); demanderFond({ action: 'raison-vue', code: r.code }); }); e.appendChild(x);
    const gestes = { offre: [['relier', 'ra_b_changer'], ['offres', 'ra_b_offres']], session: [['relier', 'ra_b_relier']], arret: [['reprendre', 'ra_b_reprendre']] }[r.code] || [];
    if (gestes.length) { const b = el('div', 'ra-b'); for (const [quoi, mot] of gestes) { const k = el('button', '', T(mot)); k.type = 'button'; k.setAttribute('data-bilan-geste', quoi);
      k.addEventListener('click', (ev) => { if (!ev.isTrusted || k.getAttribute('aria-disabled') === 'true') return; k.setAttribute('aria-disabled', 'true'); if (quoi === 'relier') relierTouche = true; demanderFond({ action: 'raison-geste', code: r.code, quoi }, (z) => { k.removeAttribute('aria-disabled'); if (z && z.ok && quoi === 'reprendre') oterRaison(); }); }); b.appendChild(k); } e.appendChild(b); }
    R0.appendChild(e);
    // Un coin où rien ne se touche dessous (« jamais sur Valider ») ; aucun ⇒ au-dessus ou en dessous du logo, dans le coin le plus libre.
    const w = e.offsetWidth, h = e.offsetHeight, cach = [logo, e, R0.querySelector('.ar')].filter(Boolean), v = cach.map((y) => y.style.visibility); cach.forEach((y) => { y.style.visibility = 'hidden'; });
    let mieux = null;
    for (const c of coin ? [coin, ...COINS.filter((y) => y !== coin)] : COINS) {
      const q = rectCoin(c), haut = q.y > innerHeight / 2, X = Math.max(8, Math.min(innerWidth - 8 - w, c[1] === 'd' ? q.x + q.w - w : q.x)), Y = Math.max(8, Math.min(innerHeight - 8 - h, haut ? q.y - 10 - h : q.y + q.h + 10)); let n = 0;
      for (let px = X; px <= X + w; px += 16) for (let py = Y; py <= Y + h; py += 16) if (actionSous(px, py)) n++;
      if (!mieux || n < mieux.n) mieux = { n, c, X, Y }; if (!n) break;
    }
    cach.forEach((y, i) => { y.style.visibility = v[i]; });
    if (mieux.c !== coin) poserCoin(mieux.c);
    Object.assign(e.style, { left: mieux.X + 'px', top: mieux.Y + 'px' });
    requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('on')));
  }
  let carteArr = null;   // la carte à l'écran : { e, lot, t, t0, fin }
  function remplirArrivee(e, lot, lignes) {
    e.textContent = '';
    const ph = lot.filter((x) => typeof x.photo === 'string' && /^https:\/\//i.test(x.photo)).slice(0, 3);
    if (ph.length) { const b = el('div', 'ar-ph'); for (const x of ph) { const im = document.createElement('img'); im.alt = ''; im.decoding = 'async'; im.referrerPolicy = 'no-referrer'; im.addEventListener('error', () => { im.remove(); if (!b.children.length) { b.remove(); e.classList.add('ar-sans'); } }, { once: true }); im.src = x.photo; b.appendChild(im); } e.appendChild(b); } else e.classList.add('ar-sans');
    const t = el('div', 'ar-t'); for (const x of lignes) t.appendChild(el('div', '', x)); e.appendChild(t);
  }
  function completerArrivees() {
    const c = carteArr, plus = [...arr.values()].filter((x) => x.sorte === 'achat' || x.sorte === 'colis');
    if (!plus.length || c.lot.some((x) => x.sorte === 'deco' || x.sorte === 'premier') || Date.now() - c.t0 > 20000) return;   // dite à la carte suivante
    const lot = [...c.lot, ...plus], avant = texteArrivees(c.lot), lignes = texteArrivees(lot);
    remplirArrivee(c.e, lot, lignes);
    const pl = placeArrivee(c.e);
    if (!pl || pl.c !== coin) { remplirArrivee(c.e, c.lot, avant); return; }   // plus grande, elle toucherait un bouton : dite à la carte suivante
    for (const x of plus) { arr.delete(x.k); montres.add(x.k); }
    demanderFond({ action: 'arrivees-vues', cles: plus.map((x) => x.k) });
    c.lot = lot; etat('arrivees', lignes.filter((x) => x !== vrmNom).join(' | '));
    Object.assign(c.e.style, { left: pl.x + 'px', top: pl.y + 'px' });
    clearTimeout(c.t); c.t = setTimeout(c.fin, 6000);
  }
  function montrerArrivees() {
    if (!arr.size || arrEnCours || masque()) return;
    if (document.visibilityState === 'hidden') return;   // montré au retour sur l'onglet (visibilitychange)
    const l = [...arr.values()], deco = l.find((x) => x.sorte === 'deco'), lot = deco ? [deco] : l, lignes = texteArrivees(lot);
    for (const x of lot) { arr.delete(x.k); montres.add(x.k); }
    t0Arr = 0;
    demanderFond({ action: 'arrivees-vues', cles: lot.map((x) => x.k) });
    if (!lignes.length) return;
    arrEnCours = true;
    montrerLogo(outilB || { nouveaux: { achats: lot.filter((x) => x.sorte === 'achat').length } });
    const r = racine(); let e = r.querySelector('.ar'); if (e) e.remove();
    e = el('div', 'ar'); e.setAttribute('data-bilan-arrivees', ''); e.setAttribute('role', 'status');
    remplirArrivee(e, lot, lignes);
    r.appendChild(e);
    const fin = () => { arrEnCours = false; if (arr.size) recevoirArrivees([]); };
    const pl = placeArrivee(e);
    etat('arrivees', lignes.filter((x) => x !== vrmNom).join(' | ')); compter('cartes');
    if (!pl) { e.remove(); etat('arrivees-place', 'aucune'); fin(); return; }   // aucune place libre : le logo et son nombre suffisent
    if (pl.c !== coin) poserCoin(pl.c);
    Object.assign(e.style, { left: pl.x + 'px', top: pl.y + 'px' }); e.style.setProperty('--d', pl.c[1] === 'd' ? '8px' : '-8px');
    etat('arrivees-place', [Math.round(pl.x), Math.round(pl.y), e.offsetWidth, e.offsetHeight].join(','));
    requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('on')));
    const retirer = () => { carteArr = null; e.classList.remove('on'); setTimeout(() => { e.remove(); etat('arrivees-place', ''); fin(); }, RAPIDE ? 220 : 0); };
    carteArr = { e, lot, t0: Date.now(), fin: retirer, t: setTimeout(retirer, 6000) };
  }
  cpt.cartes = 0;
  if (SUR_OUTIL) {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'hidden' && arr.size) recevoirArrivees([]); });
    setTimeout(() => demanderFond({ action: 'arrivees' }, (x) => { if (x && x.ok) { if (x.vrm) vrmNom = String(x.vrm); recevoirArrivees(x.liste); } }), 1500);
    setTimeout(() => demanderFond({ action: 'raison' }, (x) => { if (x && x.ok && x.raison) recevoirRaison(x.raison); }), 1200);   // 5.826 (<kops-range-ou-dit>)   // arrivé pendant qu'aucune page de l'outil n'était à l'écran
  }
  if (SUR_OUTIL) addEventListener('keydown', (e) => { if (e.key === 'Escape' && ombre && ombre.querySelector('.boite.carte')) fermer(); }, true);
  function recevoirOutil(b) {
    if (masque()) { etat('etat', 'masque'); return; }
    const cle = cleDe(b);
    outilB = outilB && outilCle === cle ? additionner(outilB, b) : additionner(null, b); outilCle = cle;
    const nLot = Number.isSafeInteger(b.nouveaux && b.nouveaux.achats) && b.nouveaux.achats > 0 ? b.nouveaux.achats : 0;
    const aDire = nLot > 0 || (b.anomalies || []).length > 0 || !!b.montrer;
    if (!aDire && !logo) return;   // rien de neuf, rien à regarder : rien ne s'affiche
    montrerLogo(outilB);
    const c = ombre.querySelector('.boite.carte'); if (c) carte(outilB);
  }

  async function recevoir(b, lignes) {
    if (SUR_OUTIL) { recevoirOutil(b); return; }
    // 29 déc. (v18-bilanrobot — Julien, sur vinted.fr : « vraiment trop moche […] Ça devrait être le robot qui le dit quand tu
    //   captes ») : sur un site (Vinted), PLUS DE CARTE en bas à droite, ni pastille, ni contour, ni jeton. Le robot (vrm-capte.js,
    //   <robot-bilan-regle>) dit le même bilan en UNE ligne (« +1 annonce dans VRM ») avec le lien « Voir dans VRM ». Rien n'est monté ici.
    return;
    const cle = cleDe(b);
    if (passe && passe.cle === cle) { passe.b = additionner(passe.b, b); passe.lignes.push(...lignes); }
    else { if (passe) fermer(); passe = { cle, b: additionner(null, b), lignes: lignes.slice(), vus: 0, joue: false }; }
    const ici = passe;
    if (ici.joue) return;   // la boucle en cours prendra les nouvelles lignes
    ici.joue = true;
    if (ici.lignes.length) poserCompteur(0);
    while (ici.lignes.length && passe === ici) { const lot = ici.lignes.splice(0, ici.lignes.length); await jouer(lot); }
    if (passe !== ici) return;
    ici.joue = false;
    await new Promise((ok) => setTimeout(ok, 700));   // un autre lot de la même passe peut arriver
    if (passe !== ici || ici.joue || ici.lignes.length) return;
    if (ici.b.montrer) carte(ici.b);
    else if (ombre && ombre.querySelector('.boite')) { minFermer = Date.now() + 2500; attendreFermer(); }
  }

  chrome.runtime.onMessage.addListener((m, s) => {
    try {
      if (SUR_OUTIL && m && m.from === 'vrm-bilan-fond' && m.action === 'arrivees' && s && s.id === chrome.runtime.id && !s.tab) { if (m.vrm) vrmNom = String(m.vrm); recevoirArrivees(m.liste); return; }
      if (SUR_OUTIL && m && m.from === 'vrm-bilan-fond' && m.action === 'raison' && s && s.id === chrome.runtime.id && !s.tab) { if (m.compte) { const avait = raisonIci; oterRaison(); if (m.raison) recevoirRaison(m.raison); else if (avait && relierTouche) location.reload(); return; }   // SON geste « Changer de compte » a abouti : la page est relue pour ce compte
        if (m.rangee) { if (raisonIci && raisonIci.code !== 'arret') oterRaison(); } else recevoirRaison(m.raison); return; }
      if (!m || m.from !== 'vrm-bilan-fond' || m.action !== 'bilan' || !s || s.id !== chrome.runtime.id || s.tab) return;
      const b = m.bilan; if (!b || typeof b !== 'object' || typeof b.source !== 'string') return;
      recevoir(b, Array.isArray(m.lignes) ? m.lignes : []).catch(() => {});
    } catch (_) {}
  });
})();
