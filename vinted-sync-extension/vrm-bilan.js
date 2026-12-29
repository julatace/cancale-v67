// vrm-bilan.js — 5.584 (8 déc., `bilanlecture`) — « AJOUTÉ À VRM » et la LECTURE VUE, sur la page lue (Kops, V-tools, vinted.fr)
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
  const NOMS = { vinted: 'Vinted', t1: 'Kops', t2: 'V-Tools', t3: 'Kops', t4: 'Souk' };   // 5.785 : + Souk (avant : « t4 » à l'écran)
  const VUES = { achats: 'achats', ventes: 'ventes', comptes: 'vintedaccounts', annonces: 'annonces' };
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
    @media (prefers-reduced-motion: reduce) { .voir, .boite, .contour, .x { transition: none; animation: none !important; } }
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
  // La marque VRM (public/vrm-marque.svg), dessinée ici : la page de l'outil n'a rien à charger.
  const marque = () => { const d = el('div', 'logo'), NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'svg'), q = document.createElementNS(NS, 'path'), c = document.createElementNS(NS, 'circle'); g.setAttribute('viewBox', '0 -3 66 26'); g.setAttribute('role', 'img'); g.setAttribute('aria-label', 'VRM');
    q.setAttribute('d', 'M2 2 8 18 14 2M21.6 18V2h6.3a4.75 4.75 0 0 1 0 9.5h-6.3M27.4 11.5 33 18M40.4 18V2l7.3 10.3L55 2v16'); q.setAttribute('fill', 'none'); q.setAttribute('stroke', 'currentColor'); q.setAttribute('stroke-width', '3.6'); c.setAttribute('cx', '62.6'); c.setAttribute('cy', '16.2'); c.setAttribute('r', '2.3'); c.setAttribute('fill', 'currentColor'); g.append(q, c); d.appendChild(g); return d; };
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
    const x = el('button', 'x'); x.appendChild(icone('M6 6l12 12M18 6L6 18')); x.type = 'button'; x.setAttribute('aria-label', T('fermer')); x.setAttribute('data-bilan-fermer', ''); x.addEventListener('click', fermer);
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

  async function recevoir(b, lignes) {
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
      if (!m || m.from !== 'vrm-bilan-fond' || m.action !== 'bilan' || !s || s.id !== chrome.runtime.id || s.tab) return;
      const b = m.bilan; if (!b || typeof b !== 'object' || typeof b.source !== 'string') return;
      recevoir(b, Array.isArray(m.lignes) ? m.lignes : []).catch(() => {});
    } catch (_) {}
  });
})();
