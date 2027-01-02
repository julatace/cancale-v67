// ════════
//  LA PASTILLE D'ACTIVITÉ DU PANNEAU (31 déc., <pilule-regle>) — fichier du panneau ouvert (FICHIERS_PANNEAU).
//
//  Julien, 31 déc. (photo de « Republication 0 sur 7 » dans la liste) : « je voyais plutôt un pop-up à côté de DF35, à côté du nom
//  du compte, plutôt qu'en bas une file où on voit tout qui défile … Je veux juste voir les actions qui sont menées en temps réel
//  là-haut. » Donc : UNE pastille à côté de la puce du compte, sur chaque écran du panneau :
//    · rien ne tourne ⇒ « Rien en cours », discret, à la même place (2 janv. : la place ne saute plus) ;
//    · la série de republications (`listes.atelier`, LA voix commune `U.serieVoix`) : « Republie 2/7 · … » + « ≈ 50 min » ;
//      en pause : « Pause · reprend 13:02 » ; arrêtée : « Arrêté · 2/7 » (la carte et SON « Reprendre » dans le pop-up) ;
//    · les messages aux favoris (2 janv., Julien : « il faudrait qu'il y ait aussi les messages en favoris … on voit quand ça fait l'offre,
//      quand on envoie le message, quand on voit la conversation … on sait pas du tout quand est-ce que ça part ») : <pilule-favoris-regle>,
//      l'étape VRAIE publiée par le fond (`vrmFavorisEtape`, `vrmActionEnCours`), puis le compte à rebours du prochain (`vrmFavorisDirect`) ;
//      À CÔTÉ de la série quand les deux tournent ;
//    · un autre geste en cours (`vrmActionEnCours` : baisses, offres…).
//  Toucher la pastille ouvre un pop-up sous elle : le temps qui reste (<repub-eta-regle>, calculé par le fond), l'INTERVALLE pour les
//  suivants (<repub-intervalle-regle>, `atelierIntervalle`), la carte de la série (étapes, vignettes, Arrêter / Reprendre), « Voir
//  le détail ». Échap ou un toucher dehors le ferme. Cibles 44 px. Le temps est toujours ARRONDI (5 min sous 1 h, 10 min au-delà) et
//  dit « environ » : jamais une fausse précision. Avant « Lancer », la feuille de l'atelier dit la même estimation (`avant`).
//  Rien n'est décidé ici : le fond décide, ce fichier montre et transmet SES touchers.
// ════════
(() => {
  'use strict';
  if (globalThis.VRM_PILULE) return;
  const U = globalThis.VRM_UI;
  if (!U) return;
  const L = ['fr', 'en', 'es', 'it', 'de'], MP = {
    pl_republie: ['Republie {f}/{n}', 'Relisting {f}/{n}', 'Republicando {f}/{n}', 'Ripubblico {f}/{n}', 'Neu einstellen {f}/{n}'],
    pl_pause: ['Pause', 'Paused', 'Pausa', 'In pausa', 'Pause'],
    pl_reprend: ['reprend {h}', 'resumes {h}', 'sigue a las {h}', 'riprende alle {h}', 'weiter um {h}'],
    pl_arrete: ['Arrêté · {f}/{n}', 'Stopped · {f}/{n}', 'Detenido · {f}/{n}', 'Fermato · {f}/{n}', 'Gestoppt · {f}/{n}'],
    pl_fini: ['{n} en ligne', '{n} online', '{n} en línea', '{n} online', '{n} online'],
    pl_fav: ['Favoris {f}/{n}', 'Favourites {f}/{n}', 'Favoritos {f}/{n}', 'Preferiti {f}/{n}', 'Favoriten {f}/{n}'],
    pl_fav_part: ['message en cours', 'sending', 'enviando', 'invio in corso', 'wird gesendet'],
    pl_baisse: ['Baisse les prix {f}/{n}', 'Lowering prices {f}/{n}', 'Bajando precios {f}/{n}', 'Abbasso i prezzi {f}/{n}', 'Preise senken {f}/{n}'],
    pl_offres: ['Offres {f}/{n}', 'Offers {f}/{n}', 'Ofertas {f}/{n}', 'Offerte {f}/{n}', 'Angebote {f}/{n}'],
    pl_agit: ['VRM agit {f}/{n}', 'VRM at work {f}/{n}', 'VRM trabajando {f}/{n}', 'VRM al lavoro {f}/{n}', 'VRM arbeitet {f}/{n}'],
    pl_ouvrir: ['Ce que VRM fait maintenant', 'What VRM is doing now', 'Lo que VRM hace ahora', 'Cosa fa VRM adesso', 'Was VRM gerade tut'],
    pl_detail: ['Voir le détail', 'See details', 'Ver el detalle', 'Vedi i dettagli', 'Details ansehen'],
    pl_env: ['environ', 'about', 'aprox.', 'circa', 'etwa'],
    pl_fin_vers: ['fini vers {h}', 'done around {h}', 'termina hacia las {h}', 'finito verso le {h}', 'fertig gegen {h}'],
    pl_jour: ['{a} aujourd’hui, {b} demain', '{a} today, {b} tomorrow', '{a} hoy, {b} mañana', '{a} oggi, {b} domani', '{a} heute, {b} morgen'],
    pl_demain: ['tout demain (plafond du jour)', 'all tomorrow (daily limit)', 'todo mañana (límite diario)', 'tutto domani (limite giornaliero)', 'alles morgen (Tageslimit)'],
    pl_h: ['{h} h {m}', '{h} h {m}', '{h} h {m}', '{h} h {m}', '{h} Std. {m}'],
    pl_hh: ['{h} h', '{h} h', '{h} h', '{h} h', '{h} Std.'],
    pl_min: ['{m} min', '{m} min', '{m} min', '{m} min', '{m} Min.'],
    pl_iv: ['Intervalle', 'Interval', 'Intervalo', 'Intervallo', 'Abstand'],
    pl_iv_fixe: ['Fixe', 'Fixed', 'Fijo', 'Fisso', 'Fest'],
    pl_iv_hasard: ['Au hasard', 'Random', 'Al azar', 'Casuale', 'Zufällig'],
    pl_iv_suivants: ['pour les suivants', 'for the next ones', 'para los siguientes', 'per i prossimi', 'für die nächsten'],
    pl_iv_moins: ['Moins', 'Less', 'Menos', 'Meno', 'Weniger'],
    pl_iv_plus: ['Plus', 'More', 'Más', 'Più', 'Mehr'],
    pl_iv_q: ['Moins de 2 min entre deux articles ?', 'Under 2 min between items?', '¿Menos de 2 min entre artículos?', 'Meno di 2 min tra due articoli?', 'Unter 2 Min. zwischen Artikeln?'],
    pl_iv_oui: ['Oui, plus vite', 'Yes, faster', 'Sí, más rápido', 'Sì, più veloce', 'Ja, schneller'],
    pl_iv_non: ['Non', 'No', 'No', 'No', 'Nein'],
    pl_iv_ko: ['Pas changé : réessaie', 'Not changed: try again', 'Sin cambios: reinténtalo', 'Non cambiato: riprova', 'Nicht geändert: erneut versuchen'],
    pl_ecarte1: ['1 écarté : {l}', '1 left out: {l}', '1 excluido: {l}', '1 escluso: {l}', '1 ausgelassen: {l}'],
    pl_ecartes: ['{n} écartés : {l}', '{n} left out: {l}', '{n} excluidos: {l}', '{n} esclusi: {l}', '{n} ausgelassen: {l}'],
    pl_tous_ecartes: ['Rien à republier : {l}', 'Nothing to relist: {l}', 'Nada que republicar: {l}', 'Niente da ripubblicare: {l}', 'Nichts neu einzustellen: {l}'],
    pl_x_reserve: ['réservée', 'reserved', 'reservado', 'riservato', 'reserviert'],
    pl_x_vendu: ['vendue', 'sold', 'vendido', 'venduto', 'verkauft'],
    pl_x_ferme: ['fermée', 'closed', 'cerrado', 'chiuso', 'geschlossen'],
    pl_x_brouillon: ['brouillon', 'draft', 'borrador', 'bozza', 'Entwurf'],
    pl_x_masque: ['masquée', 'hidden', 'oculto', 'nascosto', 'verborgen'],
    pl_x_verification: ['en vérification', 'under review', 'en revisión', 'in verifica', 'in Prüfung'],
    pl_lancer_n: ['Republier {n} · {k} à corriger', 'Relist {n} · {k} to fix', 'Republicar {n} · {k} por corregir', 'Ripubblica {n} · {k} da correggere', '{n} neu einstellen · {k} zu korrigieren'],
    pl_bloque1: ['1 article à corriger : {t}', '1 item to fix: {t}', '1 artículo por corregir: {t}', '1 articolo da correggere: {t}', '1 Artikel zu korrigieren: {t}'],
    pl_bloquen: ['{n} articles à corriger : {t}', '{n} items to fix: {t}', '{n} artículos por corregir: {t}', '{n} articoli da correggere: {t}', '{n} Artikel zu korrigieren: {t}'],
    pl_sans_lui: ['les autres partent sans attendre', 'the others go without waiting', 'los demás salen sin esperar', 'gli altri partono senza aspettare', 'die anderen starten ohne zu warten'],
    pl_corriger: ['Corriger', 'Fix', 'Corregir', 'Correggi', 'Korrigieren'],
    pl_rien: ['Rien en cours', 'Nothing running', 'Nada en curso', 'Niente in corso', 'Nichts läuft'],
    pl_relit: ['Relit tes annonces', 'Re-reading your items', 'Relee tus anuncios', 'Rilegge i tuoi annunci', 'Liest deine Anzeigen'],
    // Les mêmes étapes en UN mot, là où la phrase ne tient pas (téléphone, panneau étroit) : jamais un simple anneau muet.
    pl_c_conversation: ['Ouvre', 'Opens', 'Abre', 'Apre', 'Öffnet'],
    pl_c_offre: ['Offre', 'Offer', 'Oferta', 'Offerta', 'Angebot'],
    pl_c_ecriture: ['Écrit', 'Writes', 'Escribe', 'Scrive', 'Schreibt'],
    pl_c_envoi: ['Envoie', 'Sends', 'Envía', 'Invia', 'Sendet'],
    pl_c_envoye: ['Envoyé', 'Sent', 'Enviado', 'Inviato', 'Gesendet'],
    pl_c_apres: ['Après', 'Next', 'Después', 'Dopo', 'Danach'],
    pl_f_titre: ['Messages aux favoris', 'Messages to favourites', 'Mensajes a favoritos', 'Messaggi ai preferiti', 'Nachrichten an Favoriten'],
    pl_f_depart: ['Prépare le premier message', 'Preparing the first message', 'Prepara el primer mensaje', 'Prepara il primo messaggio', 'Bereitet erste Nachricht vor'],
    pl_f_prepare: ['Prépare le prochain message', 'Preparing the next message', 'Prepara el próximo mensaje', 'Prepara il prossimo messaggio', 'Bereitet nächste Nachricht vor'],
    pl_f_conversation: ['Ouvre la conversation', 'Opens the conversation', 'Abre la conversación', 'Apre la conversazione', 'Öffnet die Unterhaltung'],
    pl_f_offre: ['Fait l’offre', 'Makes the offer', 'Hace la oferta', 'Fa l’offerta', 'Macht das Angebot'],
    pl_f_ecriture: ['Écrit le message', 'Writes the message', 'Escribe el mensaje', 'Scrive il messaggio', 'Schreibt die Nachricht'],
    pl_f_envoi: ['Envoie le message', 'Sends the message', 'Envía el mensaje', 'Invia il messaggio', 'Sendet die Nachricht'],
    pl_f_envoye: ['Envoyé à {p}', 'Sent to {p}', 'Enviado a {p}', 'Inviato a {p}', 'Gesendet an {p}'],
    pl_f_envoye_0: ['Message envoyé', 'Message sent', 'Mensaje enviado', 'Messaggio inviato', 'Nachricht gesendet'],
    pl_f_dans: ['Prochain message dans {d}', 'Next message in {d}', 'Próximo mensaje en {d}', 'Prossimo messaggio tra {d}', 'Nächste Nachricht in {d}'],
    pl_f_a: ['Prochain message à {h}', 'Next message at {h}', 'Próximo mensaje a las {h}', 'Prossimo messaggio alle {h}', 'Nächste Nachricht um {h}'],
    pl_f_vinted: ['Vinted ralentit · reprise {h}', 'Vinted slows down · back {h}', 'Vinted frena · sigue {h}', 'Vinted rallenta · riprende {h}', 'Vinted bremst · weiter {h}'],
    pl_f_vinted_0: ['Vinted demande de ralentir', 'Vinted asks to slow down', 'Vinted pide ir más lento', 'Vinted chiede di rallentare', 'Vinted bittet um Pause'],
    pl_f_pause: ['Favoris en pause', 'Favourites paused', 'Favoritos en pausa', 'Preferiti in pausa', 'Favoriten pausiert'],
    pl_f_arret: ['Favoris arrêtés', 'Favourites stopped', 'Favoritos detenidos', 'Preferiti fermi', 'Favoriten gestoppt'],
    pl_f_tri: ['Trie tes favoris', 'Sorting your favourites', 'Ordena tus favoritos', 'Ordina i tuoi preferiti', 'Sortiert deine Favoriten'],
    pl_f_veille: ['Favoris à jour', 'Favourites up to date', 'Favoritos al día', 'Preferiti aggiornati', 'Favoriten aktuell'],
    pl_f_attend: ['Favoris en attente', 'Favourites waiting', 'Favoritos en espera', 'Preferiti in attesa', 'Favoriten warten'],
    pl_f_auj: ['{n} envoyés aujourd’hui', '{n} sent today', '{n} enviados hoy', '{n} inviati oggi', '{n} heute gesendet'],
    pl_f_file: ['{n} en file', '{n} queued', '{n} en cola', '{n} in coda', '{n} in der Schlange'],
    pl_s: ['{s} s', '{s} s', '{s} s', '{s} s', '{s} s'],
    // <tableau-bord-regle> 2 janv. 2027 : le petit tableau de bord en haut d'Annonces et de Favoris.
    tb_repub: ['Republication', 'Relisting', 'Republicación', 'Ripubblicazione', 'Neu einstellen'],
    tb_fav: ['Favoris', 'Favourites', 'Favoritos', 'Preferiti', 'Favoriten'],
    tb_finie_a: ['Finie à {h}', 'Finished at {h}', 'Terminada a las {h}', 'Finita alle {h}', 'Fertig um {h}'],
    tb_rang: ['article {f} sur {n}', 'item {f} of {n}', 'artículo {f} de {n}', 'articolo {f} di {n}', 'Artikel {f} von {n}'],
    tb_enligne: ['{f} en ligne sur {n}', '{f} online of {n}', '{f} en línea de {n}', '{f} online su {n}', '{f} von {n} online'],
    tb_e_coffre: ['Garde une copie de l’annonce', 'Saves a copy of the listing', 'Guarda una copia del anuncio', 'Salva una copia dell’annuncio', 'Sichert eine Kopie der Anzeige'],
    tb_e_brouillon: ['Prépare la nouvelle annonce', 'Prepares the new listing', 'Prepara el anuncio nuevo', 'Prepara il nuovo annuncio', 'Bereitet die neue Anzeige vor'],
    tb_e_supprimee: ['Retire l’ancienne annonce', 'Removes the old listing', 'Retira el anuncio antiguo', 'Rimuove il vecchio annuncio', 'Entfernt die alte Anzeige'],
    tb_e_enligne: ['Met l’article en ligne', 'Puts the item online', 'Publica el artículo', 'Mette l’articolo online', 'Stellt den Artikel online'],
    tb_ensuite: ['Ensuite : {t}', 'Next: {t}', 'Después: {t}', 'Poi: {t}', 'Danach: {t}'],
    tb_dernier: ['C’est le dernier article', 'This is the last item', 'Es el último artículo', 'È l’ultimo articolo', 'Das ist der letzte Artikel'],
    tb_attendent: ['{n} articles attendent', '{n} items waiting', '{n} artículos esperan', '{n} articoli in attesa', '{n} Artikel warten'],
    tb_attend1: ['1 article attend', '1 item waiting', '1 artículo espera', '1 articolo in attesa', '1 Artikel wartet'],
    tb_cote1: ['1 à reprendre', '1 to resume', '1 por reanudar', '1 da riprendere', '1 fortzusetzen'],
    tb_coten: ['{n} à reprendre', '{n} to resume', '{n} por reanudar', '{n} da riprendere', '{n} fortzusetzen'],
    tb_arretee: ['Série arrêtée', 'Series stopped', 'Serie detenida', 'Serie fermata', 'Serie gestoppt'],
    tb_relancer: ['Relancer', 'Restart', 'Relanzar', 'Rilancia', 'Neu starten'],
    tb_auj1: ['1 envoyé aujourd’hui', '1 sent today', '1 enviado hoy', '1 inviato oggi', '1 heute gesendet'],
    tb_serie_finie1: ['Dernière série : 1 article en ligne', 'Last series: 1 item online', 'Última serie: 1 artículo en línea', 'Ultima serie: 1 articolo online', 'Letzte Serie: 1 Artikel online'],
    tb_serie_finien: ['Dernière série : {n} articles en ligne', 'Last series: {n} items online', 'Última serie: {n} artículos en línea', 'Ultima serie: {n} articoli online', 'Letzte Serie: {n} Artikel online'],
    tb_msg_fini: ['Dernier message : {p}', 'Last message: {p}', 'Último mensaje: {p}', 'Ultimo messaggio: {p}', 'Letzte Nachricht: {p}'],
    tb_vol: ['Un instant…', 'One moment…', 'Un momento…', 'Un attimo…', 'Einen Moment…'],
    tb_ko: ['Pas fait : réessaie', 'Not done: try again', 'No hecho: inténtalo', 'Non fatto: riprova', 'Nicht erledigt: erneut versuchen'],
    tb_repris: ['Repris : VRM continue', 'Resumed: VRM carries on', 'Reanudado: VRM sigue', 'Ripreso: VRM continua', 'Fortgesetzt: VRM macht weiter'],
  };
  if (U.MOTS) for (const [k, v] of Object.entries(MP)) if (!U.MOTS[k]) U.MOTS[k] = Object.fromEntries(L.map((l, i) => [l, v[i]]));
  const T = (k, p) => U.T(k, p), esc = U.esc;
  const LOC = () => (U.langue && U.langue()) || 'fr';
  const hm = (t) => { try { return new Date(Number(t)).toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
  // ARRONDI : 5 min sous 1 h (5 au moins), 10 min au-delà ; l'heure de fin, à 5 min.
  function duree(ms) {
    const m = Math.max(0, Number(ms) / 60000);
    if (m < 60) return T('pl_min', { m: Math.max(5, Math.round(m / 5) * 5) });
    const r = Math.round(m / 10) * 10, h = Math.floor(r / 60), mm = r % 60;
    return mm ? T('pl_h', { h, m: String(mm).padStart(2, '0') }) : T('pl_hh', { h });
  }
  const finArrondie = (t) => Math.round(Number(t) / 300000) * 300000;
  // « ≈ 1 h 20 · fini vers 14:05 » (+ « 8 aujourd’hui, 2 demain ») — `court` : « ≈ 50 min » seul (la pastille)
  function etaTexte(e, court) {
    if (!e || !(Number(e.n) >= 0)) return '';
    if (e.finLe == null) return e.demain ? T('pl_demain') : '';
    const d = '≈ ' + duree(e.resteMs);
    if (court) return d;
    return [d, T('pl_fin_vers', { h: hm(finArrondie(e.finLe)) }), e.demain ? T('pl_jour', { a: e.aujourdhui, b: e.demain }) : ''].filter(Boolean).join(' · ');
  }
  const photoOk = (u) => /^https:\/\/images\d*\.vinted\.net\/[^\s"'<>]{1,400}$/i.test(String(u || ''));
  let serieS = null, serieVide = false, tbRendu = 0, H = {};   // la série telle que le fond l'a rangée ; les crochets du panneau (`brancher`)
  let dernierL = null, dernierE = null, ouvert = '', direct = null, etapeF = null, action = null, ivVol = null, ivQ = null, ivKo = false, etaAvantCle = '', etaAvant = null, dernierA = null;
  const CLES_DIRECT = ['vrmActionEnCours', 'vrmFavorisDirect', 'vrmFavorisEtape', 'vrmAtelierRepub'];
  const prendre = (k, v) => { if (k === CLES_DIRECT[0]) action = v || null; else if (k === CLES_DIRECT[1]) direct = v || null; else if (k === CLES_DIRECT[3]) serieS = v || null; else etapeF = v || null; };
  try {
    chrome.storage.local.get(CLES_DIRECT, (r) => { void chrome.runtime.lastError; for (const k of CLES_DIRECT) prendre(k, r && r[k]); majAutres(); });
    chrome.storage.onChanged.addListener((c) => { let vu = false; for (const k of CLES_DIRECT) if (c && c[k]) { prendre(k, c[k].newValue); vu = true; } if (c && c[CLES_DIRECT[3]]) { serieVide = !serieS; const r = racine(); if (r && r.querySelector('.tb') && H.rendre) { clearTimeout(tbRendu); tbRendu = setTimeout(H.rendre, 30); } } if (vu) majAutres(); });   // la pastille de la série et le tableau changent ensemble
  } catch (_) {}
  // <tableau-bord-regle> LA SÉRIE DE CE COMPTE : celle que le fond a RANGÉE (le coffre local : toujours là, panneau rouvert, page rechargée, fond
  //    endormi, listes pas relues), sinon celle des listes. Une autre boutique, ou un compte pas su ⇒ celle des listes seulement (<un-compte-regle>).
  function serieDe(l, e) {
    const L1 = serieVide ? null : l && l.atelier, u = (e && e.plateforme === 'vinted' && e.site && e.site.id) || (l && l.plateforme === 'vinted' && l.compte && l.compte.id) || '';
    if (!serieS || serieS.v !== 1 || !Array.isArray(serieS.ids) || !serieS.ids.length || !u || String(serieS.uid) !== String(u)) return L1 || null;
    return L1 && L1.eta && serieS.etat === 'cours' && Number(L1.lanceLe) === Number(serieS.lanceLe) ? Object.assign({}, serieS, { eta: L1.eta }) : serieS;
  }
  const voix = (a) => (a && Array.isArray(a.ids) ? U.serieVoix(a, { raison: H.raison }) : null);
  // <pilule-favoris-regle> — CE QUE FAIT L'ENVOI AUX FAVORIS, de ce que le fond a posé (rien d'inventé, aucune lecture) :
  //   1. une étape VRAIE de moins de 90 s (l'envoi à la main : `vrmActionEnCours` ; l'automatique : `vrmFavorisEtape`) ; 2. « Envoyé à … » 4 s ;
  //   3. le compte à rebours du prochain message ; 4. sinon l'état de l'agent. Éteint, ou pas lu ⇒ null. Un autre compte ⇒ null.
  const ETAPES = { autorisation: 'conversation', verification: 'conversation', cloche: 'conversation', conversation: 'conversation', historique: 'conversation', attente_offre: 'offre', offre: 'offre', ecriture: 'ecriture', envoi: 'envoi', confirmation: 'envoi' };
  const ETAPE_MS = 90000, ENVOYE_MS = 4000;
  const dansTexte = (ms) => { const s = Math.max(1, Math.ceil(ms / 1000)); return s < 100 ? T('pl_s', { s }) : T('pl_min', { m: Math.ceil(s / 60) }); };
  const attend = (at, t) => (at - t > 3600000 ? { t: T('pl_f_a', { h: hm(at) }), c: hm(at) } : { t: T('pl_f_dans', { d: dansTexte(at - t) }), c: dansTexte(at - t) });
  const annonce = (id) => { const an = (dernierL && dernierL.annonces) || {}; return ((an.toutes || an.liste) || []).find((y) => String(y.id) === String(id)) || {}; };
  // L'agent des favoris : son dernier tour (`vrmFavorisDirect`) ; pas encore rangé ⇒ ce que le panneau a lu du fond. SON geste (interrupteur,
  //    Pause, Reprendre) l'emporte tant que l'agent n'a pas refait un tour : jamais « en cours » après qu'il l'a mis en pause.
  let tenu = null, allumeVu = 0;
  function agentDe(e, u, t) {
    let d = direct && direct[u] && typeof direct[u] === 'object' ? direct[u] : null;
    const a = H.auto ? H.auto() || {} : {}, ag = (e && e.site && e.site.favoris && e.site.favoris.agent) || null;
    if (a.vol === false) return null;
    if ((!d || !Number(d.at) || d.etat === 'eteint') && (a.on === true || a.vol === true)) {
      const x = ag && ag.actif !== false && ag.dernier && Number(ag.dernier.at) > 0 && !['eteint', 'depart'].includes(ag.dernier.etat) ? ag.dernier : null, av = (ag && ag.avance) || {}, F = globalThis.VRM_FAVAUTO;
      if (x) { const g = F ? F.etat(Object.assign({}, ag, { actif: true }), t).genre : 'marche';
        d = { at: Number(x.at), etat: g, code: x.etat === 'garde' ? 'garde_' + String(x.quoi || '') : String(x.etat || ''), raison: x.raison || '', jusqua: Number(x.jusqua) || (av.prochain && Number(av.prochain.at)) || 0, qui: av.prochain ? { pseudo: av.prochain.nom, titre: av.prochain.titre, itemId: av.prochain.itemId } : null, enFile: Number.isInteger(av.avenir) ? av.avenir : null, envoyesJour: Number(ag.envoyes) || 0, heure: { max: Number(ag.parHeure) || null } }; }
      else { if (!allumeVu) allumeVu = t; d = t - allumeVu < 120000 ? { at: t, etat: 'marche', code: 'depart', neuf: 1 } : { at: allumeVu, etat: 'pause', code: 'lecture' }; }
    } else allumeVu = 0;
    if (!d || d.etat === 'eteint') return d;
    if (e && e.toutArrete === true) return Object.assign({}, d, { etat: 'arret', code: 'tout-arrete', jusqua: 0 });
    if (tenu && (tenu.u !== u || Number(d.at) > tenu.at || t - tenu.at > 120000)) tenu = null;
    if (tenu ? tenu.pause : ag && ag.pause === true) return Object.assign({}, d, { etat: 'pause', code: 'pause_agent', jusqua: 0 });
    return tenu ? Object.assign({}, d, { at: t, etat: 'marche', code: 'depart', jusqua: 0, neuf: 1 }) : d;
  }
  function favorisDe(e, t) {
    const u = e && e.plateforme === 'vinted' && e.site && e.site.id ? String(e.site.id) : ''; if (!u) return null;
    const d = agentDe(e, u, t), main = action && String(action.uid) === u && action.sorte === 'favoris' && action.actif === true && t - Number(action.maj) < 180000 ? action : null;
    const nJ = d ? Number(d.envoyesJour) || 0 : 0, tot = main ? Number(main.total) || 0 : d && Number.isInteger(d.enFile) ? nJ + d.enFile : 0;
    const compte = (f) => (tot > 1 || (main && tot) ? `${Math.min(tot, f)}/${tot}` : '');
    const fait = main ? Number(main.fait) || 0 : nJ, base = { sorte: 'favoris', d, u };
    const pas = main ? (main.enCours ? { nom: main.etapeFav || 'autorisation', at: Number(main.etapeAt) || Number(main.maj), item: main.item, pseudo: main.item && main.item.pseudo, vus: [] } : null) : etapeF && String(etapeF.uid) === u ? etapeF : null;
    if (pas && ETAPES[pas.nom] && t - Number(pas.at) < ETAPE_MS) { const x = ETAPES[pas.nom]; return Object.assign(base, { k: 'cours', etape: x, vus: (pas.vus || []).map((v) => ETAPES[v]), t: T('pl_f_' + x), c: T('pl_c_' + x), n: compte(fait + 1), photo: pas.item && (pas.item.photo || annonce(pas.item.id).photo), titre: pas.item && pas.item.titre, pseudo: pas.pseudo }); }
    if (pas && pas.nom === 'envoye' && t - Number(pas.at) < ENVOYE_MS) return Object.assign(base, { k: 'fin', etape: 'envoye', c: T('pl_c_envoye'), vus: (pas.vus || []).map((v) => ETAPES[v]), t: pas.pseudo ? T('pl_f_envoye', { p: '@' + pas.pseudo }) : T('pl_f_envoye_0'), n: compte(fait), photo: pas.item && (pas.item.photo || annonce(pas.item.id).photo), titre: pas.item && pas.item.titre, pseudo: pas.pseudo, fugace: Number(pas.at) + ENVOYE_MS });
    if (main) {
      const at = Number(main.prochain) || 0, s0 = Array.isArray(main.suivants) ? main.suivants[0] : null, im = s0 && (s0.photo || annonce(s0.id).photo);
      if (main.attente === 'pause') return Object.assign(base, { k: 'pause', c: Number(main.pauseVintedJusqua) > t ? hm(main.pauseVintedJusqua) : '', t: Number(main.pauseVintedJusqua) > t ? T('pl_f_vinted', { h: hm(main.pauseVintedJusqua) }) : T('pl_f_vinted_0'), n: compte(fait), photo: im });
      if (main.verification) return Object.assign(base, { k: 'arret', t: T('pl_f_arret'), raison: 'fz_r_verification', n: compte(fait), photo: im });
      if (main.apresRepub && !main.attente) return Object.assign(base, { k: 'attend', t: T('av17_apres_repub'), c: T('pl_c_apres'), n: compte(fait), photo: im });
      if (at > t) return Object.assign(base, { k: 'attend', at, depuis: Number(main.maj) || t, n: compte(fait), photo: im, titre: s0 && s0.titre, pseudo: s0 && s0.pseudo }, attend(at, t));
      return Object.assign(base, { k: main.attente ? 'pause' : 'cours', t: T(main.attente ? 'pl_f_attend' : 'pl_f_prepare'), n: compte(fait), photo: im });
    }
    if (!d || d.etat === 'eteint' || !Number(d.at)) return null;
    if (d.neuf) return Object.assign(base, { k: 'cours', t: T('pl_f_depart') });   // tout juste allumé : aucun tour encore
    const q = d.qui || {}, suite = { n: compte(nJ), photo: q.photo || annonce(q.itemId).photo, titre: q.titre, pseudo: q.pseudo }, code = String(d.code || ''), j = Number(d.jusqua) > t ? Number(d.jusqua) : 0;
    const F = globalThis.VRM_FAVAUTO, v = F && F.direct ? F.direct(d, t) : null, raison = v ? v.cle : '';
    if (d.etat === 'arret') return Object.assign(base, suite, { k: 'arret', t: T('pl_f_arret'), raison });
    if (code === 'apres_repub') return Object.assign(base, suite, { k: 'attend', t: T('av17_apres_repub'), c: T('pl_c_apres') });   // <favoris-et-republier-regle>
    if (code === 'depart' && t - Number(d.at) < 120000) return Object.assign(base, suite, { k: 'cours', t: T('pl_f_depart') });
    if (v && v.vinted) return Object.assign(base, suite, { k: 'pause', c: j ? hm(j) : '', t: j ? T('pl_f_vinted', { h: hm(j) }) : T('pl_f_vinted_0'), raison });
    if (raison === 'fz_r_ta_pause') return Object.assign(base, suite, { k: 'pause', t: T('pl_f_pause'), raison });
    if (j) return Object.assign(base, suite, { k: 'attend', at: j, depuis: Number(d.at), raison }, code === 'tri' ? { t: T('pl_f_tri'), c: dansTexte(j - t) } : attend(j, t));
    if (t - Number(d.at) > 12 * 60000) return Object.assign(base, suite, { k: 'pause', t: T('pl_f_attend'), raison: 'fz_r_onglet' });   // plus de tour depuis 12 min : jamais « ça avance »
    if (['veille', 'rien', '', 'capture_ancienne', 'refuse'].includes(code)) return Object.assign(base, suite, { k: 'veille', t: T('pl_f_veille'), raison });
    if (d.etat === 'pause') return Object.assign(base, suite, { k: 'pause', t: T('pl_f_attend'), raison });
    return Object.assign(base, suite, { k: 'cours', t: T(code === 'tri' ? 'pl_f_tri' : 'pl_f_prepare'), raison });
  }
  // </pilule-favoris-regle>
  // Les étapes dans le pop-up : celles passées cochées, celle en cours en gras ; l'offre n'y est que si elle a eu lieu, ou peut encore venir.
  function etapesHtml(s) {
    if (!s.etape) return '';
    //   « Écrit le message » n'est pas une étape de plus : avant la conversation (premier contact) ou après l'offre, selon l'envoi.
    const o = ['conversation', 'offre', 'envoi'], V = s.vus || [], rang = (x) => (x === 'ecriture' ? -1 : o.indexOf(x));
    const i = s.etape === 'envoye' ? 3 : Math.max(0, rang(s.etape), ...V.map(rang));
    return `<ol class="pl-es">${o.filter((x, n) => n >= i || x !== 'offre' || V.includes('offre')).map((x) => { const n = o.indexOf(x), q = n < i ? 'fait' : n === i ? 'cours' : 'suite'; return `<li data-q="${q}"${q === 'cours' ? ' aria-current="step"' : ''}><i aria-hidden="true">${q === 'fait' ? '✓' : ''}</i>${esc(T('pl_f_' + x))}</li>`; }).join('')}</ol>`;
  }
  function popFavoris(s) {
    const qui = [s.pseudo ? '@' + s.pseudo : '', sien(s.titre)].filter(Boolean).join(' · '), d = s.d || {}, n = [d.at ? T('pl_f_auj', { n: Number(d.envoyesJour) || 0 }) : '', Number.isInteger(d.enFile) ? T('pl_f_file', { n: d.enFile }) : ''].filter(Boolean).join(' · ');
    const F = globalThis.VRM_FAVAUTO, v = F && F.direct && d.at ? F.direct(d, Date.now()) : null, r = s.raison && !s.etape ? T(s.raison, { n: (v && v.n) || (d.heure && d.heure.max) || '' }) : '';
    return `<p class="pl-eta">${esc(T('pl_f_titre'))}</p>${qui ? `<p class="pl-qui">${esc(qui)}</p>` : ''}${etapesHtml(s)}${r ? `<p class="pl-pr" data-pl-raison="${esc(s.raison)}">${esc(r)}</p>` : ''}${s.at ? `<p class="pl-pr">${esc(T('pl_f_a', { h: hm(s.at) }))}</p>` : ''}${n ? `<p class="pl-nb">${esc(n)}</p>` : ''}`;
  }
  // CE qui tourne, de la source qui le sait. Rend null si rien.
  function etatDe(listes, e) {
    const a = serieDe(listes, e), V = voix(a);
    if (V) {
      const id = V.idCours || V.idArret || V.idSuivant || a.ids[Math.min(a.ids.length - 1, Number(a.i) || 0)];
      const nom = ((a.noms || {})[id]) || {};
      const f = Math.min(V.n, V.f + (V.k === 'cours' ? 1 : 0)), now = Date.now();
      const court = String(V.phrase || '').split(/\s+[—·]\s+/)[0].replace(/\.$/, '');
      const pause = V.mot === 'pause' || (V.vivante && Number(a.pauseJusqua) > now);
      if (V.k === 'fin') return { k: 'fin', sorte: 'repub', t: T('pl_fini', { n: V.n }), photo: nom.photo, a, V };
      if (V.k === 'arret' || V.k === 'stop') return { k: 'arret', sorte: 'repub', t: T('pl_arrete', { f: V.f, n: V.n }), pourquoi: court, photo: nom.photo, a, V };
      // une pause au temps compté (429, plafond) dit SON heure ; sinon la phrase de la carte (« Recharge l'onglet… ») — jamais une heure
      //    qui n'est pas celle d'une reprise (l'heure prévue de mise en ligne n'en est pas une).
      const du = Number(a.pauseJusqua) > now ? a.pauseJusqua : 0;
      if (pause) return { k: 'pause', sorte: 'repub', t: T('pl_pause') + (du ? ' · ' + T('pl_reprend', { h: hm(du) }) : court ? ' · ' + court : ''), pourquoi: court, photo: nom.photo, a, V, eta: a.eta };
      // « en cours » : déjà dit par « Republie » (la phrase n'est ajoutée que pour « en ligne à » / « prochaine dans »)
      return { k: 'cours', sorte: 'repub', t: T('pl_republie', { f: V.k === 'cours' && a.ids.indexOf(id) >= 0 ? a.ids.indexOf(id) + 1 : Math.max(1, f), n: V.n }) + (court && V.mot !== 'cours' ? ' · ' + court : ''), pourquoi: court, photo: nom.photo, a, V, eta: a.eta };
    }
    return null;
  }
  // Un autre geste en cours (baisses, offres…), la relecture des annonces (dite par le fond), sinon le repos.
  function autreDe(listes, e) {
    // <un-compte-regle> (31 déc.) : seulement le geste du compte de L'ONGLET (son identifiant) ; un autre compte, ou pas su ⇒ rien.
    const x = action && e && e.plateforme === 'vinted' && e.site && e.site.id && String(action.uid) === String(e.site.id) ? action : null;
    if (x && x.actif === true && x.enCours === true && Number(x.maj) > Date.now() - 60000 && !/republi|favoris/.test(String(x.sorte || ''))) {
      const s = String(x.sorte || ''), cle = /baisse/.test(s) ? 'pl_baisse' : /offre/.test(s) ? 'pl_offres' : 'pl_agit';
      return { k: 'cours', sorte: 'geste', t: T(cle, { f: Math.min(Number(x.total) || 1, (Number(x.fait) || 0) + 1), n: Number(x.total) || 1 }) };
    }
    if (listes && listes.annonces && listes.annonces.relecture) return { k: 'cours', sorte: 'relecture', t: T('pl_relit') };
    return null;
  }
  function intervalleHtml(a) {
    if (!a || a.etat !== 'cours') return '';
    const e = Object.assign({ mode: 'fixe', min: 8, max: 8 }, a.espacement || {}, ivVol ? ivVol.espacement : {});
    const pas = (q, v, lo, hi) => `<span class="pl-pas" role="group" aria-label="${esc(T('pl_iv'))}"><button type="button" class="pl-r" data-pl-iv="${q}:-1"${v <= lo ? ' disabled' : ''} aria-label="${esc(T('pl_iv_moins'))}">−</button><b data-pl-iv-v="${q}">${esc(T('pl_min', { m: v }))}</b><button type="button" class="pl-r" data-pl-iv="${q}:1"${v >= hi ? ' disabled' : ''} aria-label="${esc(T('pl_iv_plus'))}">+</button></span>`;
    const al = e.mode === 'aleatoire';
    return `<div class="pl-iv" data-pl-intervalle="${esc(e.mode)}:${e.min}:${e.max}"${ivVol ? ' aria-busy="true"' : ''}><div class="pl-iv-h"><b>${esc(T('pl_iv'))}</b><small>${esc(T('pl_iv_suivants'))}</small></div>`
      + `<div class="pl-iv-l"><span class="pl-seg" role="radiogroup"><button type="button" role="radio" aria-checked="${!al}" data-pl-iv-mode="fixe">${esc(T('pl_iv_fixe'))}</button><button type="button" role="radio" aria-checked="${al}" data-pl-iv-mode="aleatoire">${esc(T('pl_iv_hasard'))}</button></span>`
      + pas('min', e.min, 1, al ? e.max - 1 : 120) + (al ? '<em>–</em>' + pas('max', e.max, e.min + 1, 120) : '') + '</div>'
      + (ivQ ? `<div class="pl-q" role="alertdialog" data-pl-iv-q><p>${esc(T('pl_iv_q'))}</p><span><button type="button" class="pl-l" data-pl-iv-non>${esc(T('pl_iv_non'))}</button><button type="button" class="pl-l pl-oui" data-pl-iv-oui>${esc(T('pl_iv_oui'))}</button></span></div>` : '')
      + (ivKo ? `<p class="pl-ko" role="status">${esc(T('pl_iv_ko'))}</p>` : '') + '</div>';
  }
  let rendreP = null;
  function html(listes, e, serie, rendre) {
    if (typeof rendre === 'function') rendreP = rendre;
    lier();
    dernierA = serieDe(listes, e); dernierL = listes || dernierL; dernierE = e || dernierE;
    let s = etatDe(listes, e);
    const carte = s && typeof serie === 'function' ? serie() : '';
    if (s && ((s.k === 'fin' && !carte) || fermee(s.a, s.V))) s = null;
    serieVue = !!s;
    const L2 = autres(); if (ouvert && ouvert !== 'repub' && !L2.some((x) => x.sorte === ouvert)) ouvert = ''; if (ouvert === 'repub' && !s) ouvert = '';
    return (s ? une(s, carte) : '') + L2.map((x) => une(x, '')).join('');
  }
  let serieVue = false;
  // Ce qui se montre à côté de la série : les favoris, sinon un autre geste ; seul, « Rien en cours » garde la place. Hors Vinted : rien de plus.
  function autres() {
    const e = dernierE, f = favorisDe(e, Date.now()), g = autreDe(dernierL, e);
    const l = [g && g.sorte === 'geste' ? g : null, f && !(serieVue && f.k === 'veille') ? f : null].filter(Boolean); if (!l.length && g) l.push(g);
    if (l.length || serieVue || !(e && e.plateforme === 'vinted' && e.site && e.site.id)) return l;
    return [{ k: 'rien', sorte: 'rien', t: T('pl_rien') }];
  }
  function dedans(s) {
    const eta = s.eta ? etaTexte(s.eta, true) : '';
    const ph = photoOk(s.photo) ? `<img class="pl-ph" src="${esc(s.photo)}" alt="" referrerpolicy="no-referrer" decoding="async">` : '';
    const anneau = s.k === 'cours' ? '<i class="pl-o" aria-hidden="true"></i>' : s.k === 'attend' ? `<i class="pl-m" aria-hidden="true" style="--p:${part(s)}"></i>` : `<i class="pl-d" data-k="${s.k}" aria-hidden="true">${s.k === 'fin' ? '✓' : s.k === 'arret' ? '!' : ''}</i>`;
    const c = s.c || (s.sorte === 'favoris' && s.k === 'cours' ? s.n : '');
    return `${anneau}${ph}<span class="pl-t" data-pl-t>${esc(s.t)}${s.sorte === 'repub' && s.k === 'arret' && s.pourquoi && !/^Arr[êe]t/i.test(s.pourquoi) && s.pourquoi !== s.t ? `<small class="pl-pq" data-pl-pourquoi>${esc(s.pourquoi)}</small>` : ''}</span>${c ? `<small class="pl-c" data-pl-c>${esc(c)}</small>` : ''}${eta || s.n ? `<small class="pl-eta-c"${eta ? ' data-pl-eta-c' : ' data-pl-n'}>${esc(eta || s.n)}</small>` : ''}`;
  }
  const part = (s) => { const d = Number(s.at) - Number(s.depuis); return d > 0 ? Math.max(0, Math.min(100, Math.round((Date.now() - Number(s.depuis)) / d * 100))) : 0; };
  const dit = (s) => { const eta = s.eta ? etaTexte(s.eta, true) : ''; return T('pl_ouvrir') + ' · ' + s.t + (s.n ? ' · ' + s.n : '') + (eta ? ' · ' + T('pl_env') + ' ' + eta.replace('≈ ', '') : ''); };
  const popDe = (s, carte) => (s.eta && etaTexte(s.eta) ? `<p class="pl-eta" data-pl-eta="${Math.round(Number(s.eta.resteMs) / 60000)}" title="${esc(T('pl_env'))}">${esc(etaTexte(s.eta))}</p>` : '')
    + (s.sorte === 'repub' ? intervalleHtml(s.a) : s.sorte === 'favoris' ? popFavoris(s) : `<p class="pl-eta">${esc(s.t)}</p>`)
    + `<div class="pl-carte">${carte}</div>` + (carte ? `<button type="button" class="pl-l pl-det" data-pl-detail>${esc(T('pl_detail'))}</button>` : '');
  // Ce qui change l'image (pas la seconde qui passe) : sert à ne toucher que le texte entre deux états.
  const cleDe = (s) => [s.k, s.sorte, s.etape || '', s.photo || '', s.n || '', s.at || '', s.k === 'attend' && s.at ? '' : s.t, s.raison || ''].join('|');
  function une(s, carte) {
    if (s.sorte !== 'repub') armer();
    const o = ouvert === s.sorte;
    return `<span class="pl" data-pl="${s.k}" data-pl-sorte="${s.sorte}" data-pl-cle="${esc(cleDe(s))}"><style>${CSS}</style><button type="button" class="pl-b" data-pl-b aria-haspopup="dialog" aria-expanded="${o}" aria-label="${esc(dit(s))}" title="${esc(s.pourquoi || s.t)}">${dedans(s)}</button>${s.sorte === 'repub' && s.k === 'arret' && /data-atelier-reprendre|data-sr30-repartir/.test(carte) ? `<button type="button" class="pl-rep" data-pl-reprendre>${esc(T('g6_reprendre'))}</button>` : ''}`
      + `<div class="pl-pop" role="dialog" aria-label="${esc(T('pl_ouvrir'))}" data-pl-pop${o ? '' : ' hidden'}>${popDe(s, carte)}</div></span>`;
  }
  // EN DIRECT : le fond écrit l'étape, la pastille change SUR PLACE (jamais un rendu du panneau) ; la seconde ne change que le texte.
  let battement = 0;
  function armer() { if (!battement && typeof setInterval === 'function') battement = setInterval(() => { const r = racine(); if (!r || !r.querySelector('.pl, .tb')) { clearInterval(battement); battement = 0; return; } if (!document.hidden) majAutres(); }, 1000); }
  function majAutres() {
    const r = racine(); if (!r || !dernierE) return;
    majTableau(r);
    const la = [...r.querySelectorAll('.pl')]; if (!la.length) return;
    const ils = la.filter((x) => x.getAttribute('data-pl-sorte') !== 'repub'), L2 = autres();
    L2.forEach((s, i) => {
      const n = ils[i], k = cleDe(s);
      if (!n) { const t = document.createElement('template'); t.innerHTML = une(s, ''); const d = ils[i - 1] || la[la.length - 1]; if (t.content.firstElementChild) { ils[i] = t.content.firstElementChild; d.after(ils[i]); } return; }
      const b = n.querySelector('[data-pl-b]');
      if (n.getAttribute('data-pl-cle') === k) {
        if (s.k !== 'attend' || !s.at) return;
        const tx = b.querySelector('[data-pl-t]'), c = b.querySelector('[data-pl-c]'), m = b.querySelector('.pl-m');
        if (tx && tx.textContent !== s.t) { tx.textContent = s.t; b.title = s.t; } if (c && c.textContent !== s.c) c.textContent = s.c; if (m) m.style.setProperty('--p', part(s));
        return;
      }
      n.setAttribute('data-pl', s.k); n.setAttribute('data-pl-sorte', s.sorte); n.setAttribute('data-pl-cle', k);
      b.innerHTML = dedans(s); b.setAttribute('aria-label', dit(s)); b.title = s.t;
      const p = n.querySelector('[data-pl-pop]'); if (p) p.innerHTML = popDe(s, '');
    });
    ils.slice(L2.length).forEach((x) => x.remove());
  }
  // ── Les touchers : délégués à la racine du panneau (le panneau se redessine, eux restent) ──
  const racine = () => { const h = document.getElementById('vrm-badge'); return h && h.shadowRoot; };
  let lie = null;
  // Le panneau ne redessine pas toujours l'en-tête : la pastille se tient à jour ELLE-MÊME (ouvert / fermé par l'attribut, l'intervalle
  //    refait sur place) — la carte du pop-up garde ses touchers.
  function redessiner() {
    const r = racine(); if (!r) return;
    const iv = r.querySelector('.pl-iv');
    if (iv && dernierA) { const t = document.createElement('template'); t.innerHTML = intervalleHtml(dernierA); if (t.content.firstElementChild) iv.replaceWith(t.content.firstElementChild); }
    const e = r.querySelector('[data-pl-eta]'); if (e && dernierA && dernierA.eta) e.textContent = etaTexte(dernierA.eta);
    const c = r.querySelector('[data-pl-eta-c]'); if (c && dernierA && dernierA.eta) c.textContent = etaTexte(dernierA.eta, true);
  }
  function basculer(v, sorte) {
    ouvert = v ? sorte || 'repub' : ''; const r = racine(); if (!r) return;
    for (const n of r.querySelectorAll('.pl')) { const o = !!ouvert && n.getAttribute('data-pl-sorte') === ouvert;
      const b = n.querySelector('[data-pl-b]'); if (b) b.setAttribute('aria-expanded', String(o));
      const p = n.querySelector('[data-pl-pop]'); if (p) p.hidden = !o; }
  }
  function envoyerIv(esp, confirme) {
    ivVol = { espacement: esp }; ivKo = false; redessiner();
    try {
      chrome.runtime.sendMessage({ from: 'vrm-badge', action: 'atelierIntervalle', espacement: esp, ...(confirme ? { confirme: true } : {}), lanceLe: dernierA && dernierA.lanceLe }, (r) => {
        void chrome.runtime.lastError; ivVol = null;
        if (r && r.code === 'confirmer') ivQ = esp; else { ivQ = null; ivKo = !(r && r.ok); }
        if (r && r.ok && r.atelier && dernierA && Number(dernierA.lanceLe) === Number(r.atelier.lanceLe)) Object.assign(dernierA, r.atelier);   // l'écart et l'estimation neufs, tout de suite
        redessiner();
      });
    } catch (_) { ivVol = null; ivKo = true; redessiner(); }
  }
  let ivMinuterie = 0;
  function lier() {
    const r = racine(); if (!r || lie === r) return; lie = r;
    r.addEventListener('click', (ev) => {
      const t = ev.target && ev.target.closest ? ev.target : null; if (!t) return;
      const tb = t.closest('[data-tb-g]'); if (tb) { ev.preventDefault(); ev.stopPropagation(); gesteTableau(tb); return; }
      if (t.closest('[data-pl-b]')) { ev.stopPropagation(); const q = t.closest('.pl').getAttribute('data-pl-sorte'); basculer(ouvert !== q, q); return; }
      // (2 janv., Julien : « je n'ai pas de bouton pour relancer, aucune information ») « Reprendre » À CÔTÉ de la pastille : le même geste que dans sa carte.
      const rp = t.closest('[data-pl-reprendre]');
      if (rp) { ev.stopPropagation(); if (rp.disabled) return; const b = r.querySelector('[data-pl-pop] [data-sr30-repartir], [data-pl-pop] [data-atelier-reprendre]'); if (b && !b.disabled) { rp.disabled = true; rp.setAttribute('aria-busy', 'true'); b.click(); } return; }
      if (t.closest('[data-pl-detail]')) { const d = r.querySelector('[data-pl-pop] details'); if (d) { d.open = true; d.scrollIntoView({ block: 'nearest' }); } return; }
      const m = t.closest('[data-pl-iv-mode]');
      const a = dernierA, e0 = Object.assign({ mode: 'fixe', min: 8, max: 8 }, (a && a.espacement) || {}, ivVol ? ivVol.espacement : {});
      if (m) { const mode = m.getAttribute('data-pl-iv-mode'); if (mode === e0.mode) return; envoyerIv(mode === 'aleatoire' ? { mode, min: e0.min, max: Math.min(120, e0.min + 3) } : { mode: 'fixe', min: e0.min, max: e0.min }, false); return; }
      const p = t.closest('[data-pl-iv]');
      if (p && !p.disabled) {
        const [q, d] = p.getAttribute('data-pl-iv').split(':'); const esp = Object.assign({}, e0);
        esp[q] = Math.max(1, Math.min(120, Number(esp[q]) + Number(d))); if (esp.mode !== 'aleatoire') esp.max = esp.min;
        ivVol = { espacement: esp }; redessiner();
        clearTimeout(ivMinuterie); ivMinuterie = setTimeout(() => envoyerIv(esp, false), 500);   // tapé plusieurs fois : UNE demande
        return;
      }
      const cg = t.closest('[data-pl-corriger]');
      if (cg) { const id = cg.getAttribute('data-pl-corriger'); const ligne = r.querySelector(`[data-atelier-paire="${String(id).replace(/[^\d]/g, '')}"]`); if (ligne) { ligne.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); const c = ligne.querySelector('select, button, input'); if (c) c.focus(); } return; }
      if (t.closest('[data-pl-iv-oui]')) { const q = ivQ; ivQ = null; if (q) envoyerIv(q, true); return; }
      if (t.closest('[data-pl-iv-non]')) { ivQ = null; redessiner(); return; }
      if (ouvert && !t.closest('.pl')) basculer(false);
    }, true);
    document.addEventListener('click', (ev) => { if (!ouvert) return; const ch = ev.composedPath ? ev.composedPath() : []; if (!ch.some((n) => n && n.classList && n.classList.contains('pl'))) basculer(false); }, true);   // un toucher hors du panneau
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && ouvert) { ev.stopPropagation(); const q = ouvert; basculer(false); const b = r.querySelector(`.pl[data-pl-sorte="${q}"] [data-pl-b]`); if (b) b.focus(); } }, true);
  }
  // Avant « Lancer » : la même estimation, demandée au fond (SES articles, SON écart, SON délai, SON compte).
  function avant(g) {
    if (!g || !Array.isArray(g.ids) || !g.ids.length) return '';
    const o = g.opt || {}, esp = { mode: g.mode, min: g.min, max: g.mode === 'aleatoire' ? g.max : g.min };
    const at = g.quand === 'programmer' ? Number(g.at) || 0 : 0;
    const cle = JSON.stringify([partants(g).length, esp, o.publier !== false, o.delai, at]);
    if (cle !== etaAvantCle) {
      etaAvantCle = cle; etaAvant = null;
      try { chrome.runtime.sendMessage({ from: 'vrm-badge', action: 'atelierEstimer', n: partants(g).length, espacement: esp, publier: o.publier !== false, delai: o.delai, at }, (r) => { void chrome.runtime.lastError; if (cle !== etaAvantCle) return; etaAvant = r && r.ok ? r.eta : false; const R = racine(); const el = R && R.querySelector('[data-pl-eta-avant]'); if (el) { el.textContent = etaTexte(etaAvant) || ''; el.hidden = !el.textContent; } }); } catch (_) {}
    }
    const txt = etaAvant ? etaTexte(etaAvant) : '';
    return (ecartesTexte && g.ids.join(',') === ecartesCle ? `<p class="pl-avant pl-ecartes" role="status" data-pl-ecartes>${esc(ecartesTexte)}</p>` : '') + `<p class="pl-avant" role="status" data-pl-eta-avant title="${esc(T('pl_env'))}"${txt ? '' : ' hidden'}>${esc(txt)}</p>`;
  }
  // <repub-en-ligne-regle> 31 déc. (audit #3) : l'atelier ne prend QUE des articles en ligne (« en vente », ou « à confirmer » : le
  //    fond la relit avant tout geste). Réservé, vendu, fermé, brouillon, masqué, en vérification : écartés et DITS (« 2 écartés :
  //    réservée, vendue »). Un article « En retour » / « Vente annulée » revenu (<revenues-annonces-regle>, `revenue`) reste permis.
  //    Le fond refuse aussi au dernier moment (`indispoRepub`, relu juste avant) : cette porte-ci n'est que la première.
  const ECARTE = ['reserve', 'vendu', 'ferme', 'brouillon', 'masque', 'verification'];
  let ecartesTexte = '', ecartesCle = '';
  function trier(ids, listes, direTout) {
    const an = (listes && listes.annonces) || {}, par = new Map(((an.toutes || an.liste) || []).map((x) => [String(x.id), x]));
    const garde = [], quoi = {};
    for (const id of ids) { const x = par.get(String(id)); const st = x && String(x.statut || ''); if (x && !x.revenue && ECARTE.includes(st)) quoi[st] = (quoi[st] || 0) + 1; else garde.push(id); }
    const n = Object.values(quoi).reduce((s, v) => s + v, 0), l = Object.keys(quoi).map((k) => T('pl_x_' + k)).join(', ');
    ecartesTexte = !n ? '' : T(n === 1 ? 'pl_ecarte1' : 'pl_ecartes', { n, l });
    ecartesCle = garde.slice(0, 50).join(',');
    if (n && !garde.length && typeof direTout === 'function') direTout(T('pl_tous_ecartes', { l }));
    return garde;
  }
  // <atelier-bloque-regle> 31 déc. (audit #4) : l'atelier ne cache plus ce qui le bloque. Les articles « à corriger » (la vérification
  //    avant « Lancer ») sont DITS au-dessus du bouton, avec un toucher qui mène à l'article ; le bouton dit « Republier 9 · 1 à corriger »
  //    et part SANS eux (ils restent sélectionnables, rien n'est perdu) — le fond revérifie les partants (`lancerPermis`).
  const aCorriger = (g) => (g && Array.isArray(g.ids) && g.verif && g.verif.paires ? g.ids.filter((id) => g.verif.paires[id] && g.verif.paires[id].etat === 'a-corriger') : []);
  function partants(g) { const b = new Set(aCorriger(g)); return g.ids.filter((id) => !b.has(id)); }
  function libelle(g, L) {
    const b = aCorriger(g), n = (Array.isArray(L) ? L.length : g.ids.length) - b.length;
    return b.length && n > 0 ? T('pl_lancer_n', { n, k: b.length }) : T('rq8_titre_n', { n: (Array.isArray(L) && L.length) || g.ids.length });
  }
  // En haut de l'atelier : ce qui bloque, puis (à 390) l'ordre liste → problèmes → réglages → bas de feuille — la liste et la
  //    question ne tombent plus sous 1 000 px de réglages photo.
  const CSS_ATELIER = '<style>.rq9-carte>.rq9-etat{padding-right:44px}.pl-bloque button{min-height:44px;padding:0 16px;border-radius:22px;border:0;background:#5EC8CF;color:#0B0B0D;font:600 15px/1 -apple-system,Inter,system-ui,sans-serif;cursor:pointer}.pl-bloque{display:flex;align-items:center;gap:12px;margin:8px 0 0;padding:10px 12px;border-radius:12px;background:var(--n-carte,#17171A);border:1px solid #5EC8CF}.pl-bloque p{flex:1;margin:0;font:600 14px/20px -apple-system,Inter,system-ui,sans-serif}.pl-bloque small{display:block;font-weight:400;color:var(--n-encre-2,#A1A1AA)}@media (max-width:560px){.rq9-carte{display:flex;flex-direction:column}.rq9-carte>*{order:5}.rq9-carte>.rqv-x,.rq9-carte>.rq9-sur,.rq9-carte>.rq9-etat{order:1}.rq9-carte>.pl-bloque{order:2}.rq9-carte>.rq9-liste{order:3}.rq9-carte>.rqv{order:6}.rq9-carte>.rq9-pq{order:7}.rq9-carte>.pl-avant,.rq9-carte>[data-pl-ecartes],.rq9-carte>.rq9-pied{order:9}}</style>';
  function haut(g) { return CSS_ATELIER + bloqueHtml(g); }
  function bloqueHtml(g) {
    const b = aCorriger(g); if (!b.length) return '';
    const P = g.verif.paires, nom = (id) => { const an = (dernierL && dernierL.annonces) || {}; const x = ((an.toutes || an.liste) || []).find((y) => String(y.id) === String(id)) || {}; return x.num ? 'N° ' + x.num : String(x.titre || '').slice(0, 30); };
    const quoi = b.slice(0, 3).map((id) => [nom(id), (P[id].manque || [])[0] || ((P[id].corrections || [])[0] || {}).nom || ''].filter(Boolean).join(' — ')).filter(Boolean).join(' · ');
    return `<div class="pl-bloque" role="alert" data-pl-bloque="${b.length}"><p>${esc(T(b.length === 1 ? 'pl_bloque1' : 'pl_bloquen', { n: b.length, t: quoi || T('g6_v_a_corriger') }))}<small>${esc(T('pl_sans_lui'))}</small></p><button type="button" class="pl-l pl-oui" data-pl-corriger="${esc(b[0])}">${esc(T('pl_corriger'))}</button></div>`;
  }
  // ══ <tableau-bord-regle> (2 janv. 2027, Julien : « il faut quand même avoir le petit tableau de bord qui explique ce que VRM est en train de
  //    faire, c'est important » ; « quand les republications ont coupé, il était plus là et on pouvait plus reprendre ») ══
  //  En haut d'Annonces et de Favoris, toujours : UNE ligne par travail (la republication, les messages aux favoris), la même règle que la
  //  pastille (`serieVoix`, `favorisDe`) — ce que VRM fait, sur quoi, l'avancée, la suite et quand, pourquoi ça attend, et LE geste.
  //  Une série coupée, arrêtée ou muette y RESTE, avec sa cause et « Reprendre », jusqu'à sa reprise, sa fin, ou SON « Fermer ».
  //  Rien ne tourne ⇒ une ligne calme, avec le dernier travail fini s'il est connu. Jamais la file de vignettes (refusée le 31 déc.).
  //  Chaque état a la même hauteur ; la seconde qui passe ne change qu'un texte. Banc : scripts/bancs/ext-tableau-bord.cjs.
  const brancher = (h) => { H = h || {}; };
  const FINI_MS = 12 * 3600000, GESTE_MAX = 130000;
  let tbPage = '', tbVol = null, tbDit = null, tbApres = 0;   // le geste en vol { s, g, at } ; sa réponse { s, t, at }
  const cleFermee = (a, V) => `${Number(a.lanceLe) || 0}:${V.n}:${V.k}:${Number(a.finLe) || 0}`;
  function fermee(a, V) { return !!(a && V && !V.vivante && ((H.ferme && H.ferme() === cleFermee(a, V)) || (V.k === 'fin' && H.finVue && H.finVue() === `${Number(a.lanceLe) || Number(a.finLe) || ''}:${V.n}`))); }
  // Le titre d'un article (SES mots) est un morceau à part : lui seul se coupe (« … »), jamais les mots de VRM.
  const sien = (x) => (x ? '\u0001' + x + '\u0002' : ''), brut = (x) => esc(x).replace(/\u0001/g, '<span>').replace(/\u0003/g, '<span class="tb-e">').replace(/[\u0002\u0004]/g, '</span>');
  const nomDe = (a, id) => { const x = Object.assign({}, annonce(id), Object.fromEntries(Object.entries((a.noms || {})[id] || {}).filter(([, v]) => v))); return { t: [x.num ? 'N° ' + x.num : '', sien(x.titre)].filter(Boolean).join(' · ') || T('ar_article'), num: x.num || '', photo: x.photo }; };
  const bt = (g, k, plein) => ({ g, k, plein });
  function ligneSerie(t) {
    const a = serieDe(dernierL, dernierE), V = voix(a); if (!V || fermee(a, V) || (V.k === 'fin' && t - Number(a.finLe || 0) > FINI_MS)) return null;
    const P = (id) => (a.paires && a.paires[id]) || {}, rangs = a.ids.map((id) => V.etatDe(id)), id = V.id || V.idSuivant || '', p = P(id), attente = a.ids.filter((x) => V.etatDe(x) !== 'fait' && V.etatDe(x) !== 'verif' && x !== id && P(x).etape !== 'arret' && P(x).etape !== 'planifiee').length;
    const cote = a.ids.filter((x) => P(x).etape === 'arret' && !P(x).reprise && x !== id).length, cachee = a.ids.some((x) => P(x).cachee === true && P(x).etape !== 'fait') || (a.arretPar === 'tout' && a.ids.some((x) => P(x).etape === 'planifiee'));
    const fin = a.eta && a.eta.finLe ? T('pl_fin_vers', { h: hm(finArrondie(a.eta.finLe)) }) : '', suiv = V.idSuivant && V.idSuivant !== id ? V.idSuivant : a.ids.find((x) => V.etatDe(x) === 'attente' && x !== id) || '';
    const reprises = cote ? T(cote === 1 ? 'tb_cote1' : 'tb_coten', { n: cote }) : '', restent = attente ? T(attente === 1 ? 'tb_attend1' : 'tb_attendent', { n: attente }) : '';
    const l = { s: 'repub', k: 'cours', titre: T('tb_repub'), rang: T('tb_enligne', { f: V.f, n: V.n }), fait: V.phrase, quoi: id ? nomDe(a, id).t : '', photo: id ? nomDe(a, id).photo : '', suite: '', seg: rangs, g: [] };
    const arreter = bt('arreter', 'g6_arreter'), reprendre = bt('repartir', 'g6_reprendre', 1), vinted = bt('vinted', 'f6_ouvrir_vinted', 1);
    if (V.k === 'cours' || V.k === 'verif') l.rang = T('tb_rang', { f: Math.max(1, a.ids.indexOf(id) + 1), n: V.n });
    if (V.k === 'stop') { l.fait = V.phrase.split(/\.\s/)[0]; l.photo = nomDe(a, id).photo; }   // une phrase : la cause
    if (V.k === 'fin') return Object.assign(l, { k: 'fin', quoi: Number(a.finLe) ? T('tb_finie_a', { h: hm(a.finLe) }) : '', photo: nomDe(a, a.ids[a.ids.length - 1]).photo, suite: reprises, g: [bt('fermer:' + cleFermee(a, V), 'm3_fermer')] });
    if (V.muette) return Object.assign(l, { k: 'arret', suite: [restent, reprises].filter(Boolean).join(' · '), g: [bt('repartir', 'tb_relancer', 1), arreter] });
    if (V.session) return Object.assign(l, { k: 'pause', suite: restent, g: p.sessionToi === true ? [vinted, arreter] : [arreter] });
    if (V.k === 'verif24') return Object.assign(l, { k: 'pause', suite: restent, g: [bt('verif', 'g6_reprendre', 1), arreter] });
    if (V.vivante) {
      l.k = V.mot === 'pause' ? 'pause' : V.mot === 'cours' ? 'cours' : 'attend'; if (Number(a.pauseJusqua) > t && V.mot !== 'prevue') l.k = 'pause';
      if (V.mot === 'cours' && l.k === 'cours') { const m = action && action.sorte === 'republier' && action.modif && String(action.modif.id) === String(id) && String(action.uid) === String(a.uid) ? action : null;
        const r = U.etapeRepub ? U.etapeRepub({ preuves: Object.assign({}, p.preuves, m && m.modif.preuves), modif: !!m, repub: m && m.repub, id }) : { k: 'coffre' }; l.fait = T('tb_e_' + (r.k || 'enligne')); }
      if (l.k === 'pause' && V.du && Number(P(id).du) === V.du) l.suite = T('sr_reprend_seul', { h: hm(V.du), d: dansTexte(V.du - t) });
      else { const ap = suiv ? T('tb_ensuite', { t: nomDe(a, suiv).t }) : V.mot === 'cours' && !attente ? T('tb_dernier') : '', tete = [fin, reprises].filter(Boolean).join(' · '); l.suite = tete && ap ? tete + '\u0003 · ' + ap + '\u0004' : tete || ap; }   // très étroit : la fin et ce qui reste à reprendre d'abord
      // Arrêtée par lui pendant qu'un article attend sa mise en ligne : elle est dite, et la suite reste à portée.
      return Object.assign(l, a.etat === 'cours' ? { g: [arreter] } : !attente && !cote ? { g: [] } : { rang: T('tb_arretee'), suite: [restent, reprises].filter(Boolean).join(' · '), g: attente ? [reprendre] : [] });
    }
    // Arrêtée, coupée : la cause, ce qui attend, « Reprendre » — et « Fermer » si aucune annonce n'est restée hors ligne.
    const prevue = a.ids.find((x) => P(x).etape === 'planifiee' && Number(P(x).du) > t), robot = /^(verification|secu-robot|captcha|robot)$/.test(String(p.code || '')) || p.cause === 'captcha';
    l.k = 'arret'; l.suite = [V.k === 'arret' ? (cachee ? T('rs_cachee') : ['supprimee', 'enligne'].includes(p.derniere) ? '' : T('sr_intacte')) : '', prevue && a.arretPar !== 'tout' ? (nomDe(a, prevue).num ? 'N° ' + nomDe(a, prevue).num + ' · ' : '') + T('sr_enligne_a', { h: hm(P(prevue).du), d: dansTexte(P(prevue).du - t) }) : '', restent, reprises].filter(Boolean).slice(0, 2).join(' · ');
    if (V.k === 'stop') { const r1 = attente + (id ? 1 : 0); l.quoi = r1 ? T(r1 === 1 ? 'tb_attend1' : 'tb_attendent', { n: r1 }) : reprises; if (!prevue) l.suite = id ? T('tb_ensuite', { t: nomDe(a, id).t }) : ''; }
    const peut = V.k === 'arret' || (a.etat === 'arretee' && Number(a.i) < a.ids.length);
    l.g = [peut ? (V.k === 'arret' ? bt('reprendre:' + V.idArret, 'g6_reprendre', 1) : reprendre) : null, robot ? bt('vinted', 'f6_ouvrir_vinted') : null, cachee ? null : bt('fermer:' + cleFermee(a, V), 'm3_fermer')].filter(Boolean);
    return l;
  }
  const OUVRE = ['fz_r_onglet', 'fz_r_session', 'fz_r_verification', 'fz_r_cloche', 'fz_r_verifier'];
  function ligneFavoris(t) {
    const s = favorisDe(dernierE, t); if (!s) return null;
    const d = s.d || {}, F = globalThis.VRM_FAVAUTO, v = F && F.direct && Number(d.at) && !d.neuf ? F.direct(d, t) : null, main = !!(action && String(action.uid) === s.u && action.sorte === 'favoris' && action.actif === true && t - Number(action.maj) < 180000);
    const n = Number(d.envoyesJour) || 0, raison = s.raison && !s.etape ? T(s.raison, { n: (v && v.n) || (d.heure && d.heure.max) || '' }).replace(/\.$/, '') : '', m = /^(\d+)\/(\d+)$/.exec(s.n || '');
    const compte = Number(d.at) && !d.neuf ? (n === 1 ? T('tb_auj1') : T('pl_f_auj', { n })) : '', file = Number.isInteger(d.enFile) ? T('pl_f_file', { n: d.enFile }) : '';
    const qui = [s.pseudo ? '@' + s.pseudo : '', sien(s.titre)].filter(Boolean).join(' · '), muet = s.k === 'pause' && s.raison === 'fz_r_onglet' && t - Number(d.at) > 12 * 60000;
    const g = [], r = String(s.raison || ''), pauseLui = r === 'fz_r_ta_pause';
    if (main) { if (r === 'fz_r_verification' || action.verification) g.push(bt('vinted', 'f6_ouvrir_vinted', 1)); g.push(bt('favarret', 'g6_arreter')); }
    else if (r === 'fz_r_tout') g.push(bt('tout', 'g6_reprendre', 1));
    else if (pauseLui) g.push(bt('agent:reprendre', 'g6_reprendre', 1));
    else if (muet) g.push(bt('agent:reprendre', 'tb_relancer', 1));
    else if (r === 'fz_r_message') g.push(bt('ecrire', 'fh_ecrire', 1));
    else if (s.k === 'arret') { if (OUVRE.includes(r)) g.push(bt('vinted', 'f6_ouvrir_vinted', 1)); }
    else g.push(bt('agent:pause', 'afv_pause'));
    // arrêté ou en pause : la cause en grand ; sinon ce que VRM fait, la raison (s'il attend) en petit.
    const grand = (s.k === 'arret' || pauseLui) && raison ? raison : s.t, petit = raison && grand !== raison && !['fz_r_part', 'fz_r_envoye', 'fz_r_espacement', 'fz_r_depart'].includes(r) ? raison : '';
    return { s: 'favoris', k: s.k, titre: T('tb_fav'), rang: compte, fait: grand, quoi: petit ? petit : qui, photo: s.photo, suite: petit ? qui : file, part: m ? Number(m[1]) / Math.max(1, Number(m[2])) : n && Number.isInteger(d.enFile) ? n / (n + d.enFile) : 0, at: s.at, depuis: s.depuis, g };
  }
  function ligneCalme(t) {
    const a = serieDe(dernierL, dernierE), V = voix(a), u = String((dernierE && dernierE.site && dernierE.site.id) || ''), e = etapeF && etapeF.nom === 'envoye' && String(etapeF.uid) === u ? etapeF : null;
    const S = V && V.k === 'fin' && Number(a.finLe) ? { at: Number(a.finLe), t: T(V.n === 1 ? 'tb_serie_finie1' : 'tb_serie_finien', { n: V.n }) } : null, M = e && e.pseudo ? { at: Number(e.at), t: T('tb_msg_fini', { p: '@' + e.pseudo }) } : null;
    const x = S && M ? (S.at > M.at ? S : M) : S || M, jour = (q) => { try { return new Date(q).toDateString() === new Date(t).toDateString() ? hm(q) : new Date(q).toLocaleDateString(LOC(), { day: 'numeric', month: 'short' }) + ' ' + hm(q); } catch (_) { return ''; } };
    return { s: 'rien', k: 'rien', titre: '', fait: T('pl_rien'), quoi: x ? x.t + ' · ' + jour(x.at) : '', g: [] };
  }
  const ICO = { repub: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 10.500A7.500 7.500 0 0 1 18 7.500M19.500 13.500A7.500 7.500 0 0 1 6 16.500M18 3.500v4h-4M6 20.500v-4h4"/></svg>', favoris: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.500 5 12.700a4.400 4.400 0 0 1 6.200-6.200l.8.800.8-.8a4.400 4.400 0 0 1 6.200 6.200z"/></svg>' };
  function ligneHtml(l) {
    const vol = tbVol && tbVol.s === l.s ? tbVol : null, dit1 = tbDit && tbDit.s === l.s && Date.now() - tbDit.at < 60000 ? tbDit.t : '';
    const signe = l.k === 'cours' ? '<i class="pl-o" aria-hidden="true"></i>' : l.k === 'attend' ? `<i class="pl-m" aria-hidden="true" style="--p:${part(l)}"></i>` : `<i class="pl-d" data-k="${l.k}" aria-hidden="true">${l.k === 'fin' ? '✓' : l.k === 'arret' ? '!' : ''}</i>`;
    const b = (x) => { const c = x.g.startsWith('fermer:'), ici = vol && vol.g === x.g; return `<button type="button" class="tb-b${x.plein ? ' tb-plein' : ''}${c ? ' tb-x' : ''}" data-tb-g="${esc(x.g)}"${vol ? ' disabled' : ''}${ici ? ' aria-busy="true"' : ''}${c ? ` aria-label="${esc(T(x.k))}" title="${esc(T(x.k))}"` : ''}>${c ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>' : esc(ici ? T('tb_vol') : T(x.k))}</button>`; };
    const barre = l.s === 'rien' ? '' : l.seg ? `<div class="tb-p" role="progressbar" aria-valuemin="0" aria-valuemax="${l.seg.length}" aria-valuenow="${l.seg.filter((q) => q === 'fait' || q === 'verif').length}" aria-label="${esc(l.titre)}">${l.seg.map((q) => `<i data-q="${q}"></i>`).join('')}</div>` : `<div class="tb-p" aria-hidden="true"><i data-q="part" style="--f:${Math.round((l.part || 0) * 100)}%"></i></div>`;
    return `<div class="tb-l" data-tb-l="${l.s}" data-tb-k="${l.k}">${l.s === 'rien' ? '' : photoOk(l.photo) ? `<img class="tb-i" src="${esc(l.photo)}" alt="" referrerpolicy="no-referrer" decoding="async">` : `<span class="tb-i">${ICO[l.s]}</span>`}`
      + `<div class="tb-t">${l.titre ? `<p class="tb-s"><b>${esc(l.titre)}</b>${l.rang ? ` · <span data-tb-rang>${esc(l.rang)}</span>` : ''}</p>` : ''}<p class="tb-f">${signe}<span data-tb-fait>${esc(l.fait)}</span></p></div>`
      + `<div class="tb-q"><p data-tb-quoi>${brut(l.quoi)}</p>${l.s === 'rien' ? '' : `<p data-tb-suite${dit1 ? ' data-tb-dit' : ''}>${brut(dit1 || l.suite)}</p>`}</div>${l.g.length ? `<div class="tb-g">${l.g.map(b).join('')}</div>` : ''}${barre}</div>`;
  }
  function lignesTableau() {
    const t = Date.now(), l = [ligneSerie(t), ligneFavoris(t)].filter(Boolean);
    return l.length ? l : [ligneCalme(t)];
  }
  function tableau(listes, e, page) {
    if (!e || e.plateforme !== 'vinted' || !(e.site && e.site.id)) return '';
    dernierL = listes || dernierL; dernierE = e; tbPage = page; lier(); armer();
    return `<section class="tb" data-tb="${esc(page)}" role="status" aria-live="off" aria-label="${esc(T('pl_ouvrir'))}"><style>${CSS}${CSS_TB}</style>${lignesTableau().map(ligneHtml).join('')}</section>`;
  }
  // La ligne change SUR PLACE : les textes seuls si rien d'autre n'a bougé (le bouton sous son doigt reste le même).
  function majTableau(r) {
    const s = r.querySelector('.tb'); if (!s) return;
    const L1 = lignesTableau(), la = [...s.querySelectorAll('.tb-l')];
    L1.forEach((l, i) => {
      const t = document.createElement('template'); t.innerHTML = ligneHtml(l); const n = t.content.firstElementChild, v = la[i];
      if (!v) { s.append(n); return; }
      const nu = (x) => { const c = x.cloneNode(true); for (const q of c.querySelectorAll('[data-tb-fait],[data-tb-quoi],[data-tb-suite],[data-tb-rang]')) q.textContent = ''; for (const q of c.querySelectorAll('.pl-m')) q.removeAttribute('style'); return c.outerHTML; };
      if (nu(v) !== nu(n)) { const f = r.activeElement && v.contains(r.activeElement); v.replaceWith(n); if (f) { const b = n.querySelector('button:not([disabled])'); if (b) b.focus({ preventScroll: true }); } return; }
      const A = v.querySelectorAll('[data-tb-fait],[data-tb-quoi],[data-tb-suite],[data-tb-rang],.pl-m'); n.querySelectorAll('[data-tb-fait],[data-tb-quoi],[data-tb-suite],[data-tb-rang],.pl-m').forEach((q, j) => { if (q.className === 'pl-m') A[j].setAttribute('style', q.getAttribute('style')); else if (A[j].innerHTML !== q.innerHTML) A[j].innerHTML = q.innerHTML; });
    });
    la.slice(L1.length).forEach((x) => x.remove());
  }
  // SON toucher : la ligne répond tout de suite, le fond fait, l'écran montre la suite — ou dit pourquoi pas.
  function gesteTableau(b) {
    const g = b.getAttribute('data-tb-g'), l = b.closest('.tb-l'), s = l ? l.getAttribute('data-tb-l') : ''; if (b.disabled || tbVol || Date.now() < tbApres) return;
    const [q, x] = [g.split(':')[0], g.slice(g.indexOf(':') + 1)], u = String((dernierE && dernierE.site && dernierE.site.id) || '');
    if (q === 'fermer') { if (H.fermer) H.fermer(x); return; }
    if (q === 'ecrire') { if (H.ecrire) H.ecrire(); return; }
    const M = { arreter: { action: 'atelierArreter' }, reprendre: { action: 'atelierReprendre', id: x, confirme: true }, repartir: { action: 'serieRepartir', confirme: true }, verif: { action: 'atelierVerifReprendre', confirme: true }, vinted: { action: 'montrerVinted' }, tout: { action: 'toutArreter', on: false }, favarret: { action: 'favorisCarte', quoi: 'arreter', uid: u }, agent: { action: 'agentFavoris', quoi: x } }[q]; if (!M) return;
    const vol = tbVol = { s, g, at: Date.now() }; tbDit = null; majAutres();
    const finir = (r) => {
      if (tbVol !== vol) return; tbVol = null; clearTimeout(delai); tbApres = Date.now() + 500;   // un double toucher ne fait pas l'inverse
      const ok = !!(r && (r.ok || Number(r.attente) > 0));
      if (r && r.atelier && r.atelier.v === 1) serieS = r.atelier;
      if (ok && q === 'agent') tenu = { u, at: vol.at, pause: x === 'pause' };
      if (ok && q === 'tout' && dernierE) { dernierE.toutArrete = false; dernierE.arretTout = null; tenu = { u, at: Date.now(), pause: false }; }
      if (ok && q === 'vinted' && H.fermerPanneau) { H.fermerPanneau(); return; }   // l'onglet Vinted est derrière le panneau
      if (!ok) tbDit = { s, at: Date.now(), t: (H.raison && H.raison(r)) || T('tb_ko') }; else if (['repartir', 'verif'].includes(q)) tbDit = { s, at: Date.now() - 50000, t: T('tb_repris') };
      majAutres(); if (H.recharger) H.recharger();
    };
    const delai = setTimeout(() => finir(null), GESTE_MAX);
    try { chrome.runtime.sendMessage(Object.assign({ from: 'vrm-badge' }, M), (r) => { void chrome.runtime.lastError; finir(r || null); }); } catch (_) { finir(null); }
  }
  const CSS_TB = '.tb{margin:12px 16px 18px;border:1px solid var(--n-trait,#2A2A2F);border-radius:12px;container-type:inline-size;background:var(--n-carte,#17171A);color:var(--n-encre,#F4F4F5);font:500 14px/20px var(--n-police,system-ui);overflow:hidden}.tb p{margin:0}'
    + '.tb-l{position:relative;display:grid;grid-template-columns:44px minmax(0,1.4fr) minmax(0,1fr) auto;align-items:center;gap:0 14px;min-height:76px;box-sizing:border-box;padding:12px 16px 14px}.tb-l+.tb-l{border-top:1px solid var(--n-trait,#2A2A2F)}'
    + '.tb-i{width:44px;height:44px;border-radius:10px;object-fit:cover;display:grid;place-items:center;background:color-mix(in srgb,var(--n-encre,#F4F4F5) 7%,transparent)}.tb-i svg{width:22px;height:22px;fill:none;stroke:var(--n-encre-2,#A1A1AA);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}'
    + '.tb-t,.tb-q{min-width:0}.tb p{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}.tb-s{font-size:13px;line-height:18px;color:var(--n-encre-2,#A1A1AA)}.tb-s b{font-weight:600}.tb .tb-f{display:flex;align-items:center;gap:8px;min-height:24px;font-size:15px;line-height:22px;font-weight:650}.tb-f span{min-width:0;overflow:hidden;text-overflow:ellipsis}'
    + '.tb-q p:first-child{min-height:20px}.tb-q p+p{min-height:18px;font-size:13px;line-height:18px;color:var(--n-encre-2,#A1A1AA)}.tb-q [data-tb-dit]{color:var(--n-encre,#F4F4F5);font-weight:600}'
    + '.tb-g{display:flex;gap:8px}.tb-b{appearance:none;min-width:44px;min-height:44px;margin:0;padding:0 16px;border-radius:10px;border:1px solid var(--n-trait,#2A2A2F);background:transparent;color:var(--n-encre,#F4F4F5);font:600 14px/18px var(--n-police,system-ui);white-space:nowrap;cursor:pointer}.tb-b:hover{border-color:var(--n-encre-2,#A1A1AA)}.tb-b:focus-visible{outline:2px solid #5EC8CF;outline-offset:2px}.tb-b:disabled{opacity:.55;cursor:default}.tb-plein{border-color:transparent;background:#5EC8CF;color:#0B0B0D}.tb-x{padding:0;border-color:transparent}.tb-x svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;vertical-align:middle}'
    + '.tb-p{position:absolute;left:0;right:0;bottom:0;display:flex;gap:2px;height:3px}.tb-p i{flex:1;background:color-mix(in srgb,var(--n-encre,#F4F4F5) 14%,transparent)}.tb-p :is([data-q=fait],[data-q=verif]){background:#5EC8CF}.tb-p :is([data-q=cours],[data-q=prevue]){background:color-mix(in srgb,#5EC8CF 50%,transparent)}.tb-p [data-q=arret]{background:var(--n-encre,#F4F4F5)}.tb-p [data-q=part]{background:linear-gradient(90deg,#5EC8CF var(--f),color-mix(in srgb,var(--n-encre,#F4F4F5) 14%,transparent) 0)}'
    + '.tb-l[data-tb-l=rien]{align-content:center;grid-template-columns:minmax(0,auto) minmax(0,1fr)}.tb-l[data-tb-l=rien] .tb-f{font-weight:500}.tb-l[data-tb-l=rien] .tb-q{color:var(--n-encre-2,#A1A1AA);font-size:14px}.tb[data-tb=annonces] .tb-l[data-tb-l=rien]{min-height:48px;padding:6px 16px}'
    + '@media (max-width:820px){.tb{margin:12px}}@container (max-width:380px){.tb-e{display:none}.tb .tb-q p+p{font-size:12px}.tb-b{padding:0 10px}}@container (max-width:880px){.tb-l{grid-template-columns:44px minmax(0,1fr) auto;gap:4px 12px;min-height:132px;padding:10px 12px 13px}.tb-t{grid-column:2/4;min-height:58px;display:flex;flex-direction:column;justify-content:center}.tb-l:has(.tb-x) .tb-t{padding-right:40px}.tb .tb-f{line-height:20px;min-height:20px}.tb .tb-f span{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.tb-q{grid-column:1/3;grid-row:2;min-height:44px;display:flex;flex-direction:column;justify-content:center}.tb-g{grid-column:3;grid-row:2}.tb-b{padding:0 12px}.tb-x{position:absolute;top:4px;right:4px}.tb-l[data-tb-l=rien]{grid-template-columns:minmax(0,1fr)}.tb-l[data-tb-l=rien] :is(.tb-t,.tb-q){grid-column:1;min-height:0}}';
  const CSS = '.pl{position:relative;display:inline-flex;align-items:center;margin-left:6px;min-width:0}'
    + '.pl-b{appearance:none;display:inline-flex;align-items:center;gap:8px;min-height:44px;max-width:min(360px,46vw);padding:0 14px 0 8px;border-radius:22px;border:1px solid var(--n-trait,#2A2A2F);background:var(--n-carte,#17171A);color:var(--n-encre,#F4F4F5);font:600 13px/1.2 -apple-system,Inter,system-ui,sans-serif;cursor:pointer;transition:background-color .2s,border-color .2s}'
    + '.pl-b:hover{border-color:color-mix(in srgb,#5EC8CF 45%,transparent)}.pl-b:focus-visible{outline:2px solid #5EC8CF;outline-offset:2px}'
    + '.pl-t{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;transition:opacity .2s}.pl-eta-c{flex:none;color:var(--n-encre-2,#A1A1AA);font-weight:500}'
    + '.pl-pq{display:block;margin-top:2px;overflow:hidden;text-overflow:ellipsis;font-weight:500;font-size:12px;color:var(--n-encre-2,#A1A1AA)}'
    + '.pl-rep{appearance:none;flex:none;min-height:44px;margin-left:8px;padding:0 16px;border:0;border-radius:22px;background:#5EC8CF;color:#0B0B0D;font:600 13px/1 -apple-system,Inter,system-ui,sans-serif;cursor:pointer}.pl-rep:disabled{opacity:.5;cursor:default}.pl-rep:focus-visible{outline:2px solid #5EC8CF;outline-offset:2px}'
    + '.pl-ph{flex:none;width:26px;height:26px;border-radius:7px;object-fit:cover}'
    + '.pl-o{flex:none;width:16px;height:16px;border-radius:50%;border:2px solid color-mix(in srgb,#5EC8CF 30%,transparent);border-top-color:#5EC8CF;animation:plTourne 1s linear infinite}'
    + '.pl-d{flex:none;display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;font:700 11px/1 system-ui;font-style:normal;background:var(--n-trait,#2A2A2F);color:var(--n-encre,#F4F4F5)}.pl-d[data-k=fin]{background:#5EC8CF;color:#0B0B0D}.pl-d[data-k=pause]::before{content:"";width:6px;height:8px;border-left:2px solid currentColor;border-right:2px solid currentColor}'
    + '.pl-m{flex:none;width:18px;height:18px;border-radius:50%;background:conic-gradient(#5EC8CF calc(var(--p,0)*1%),color-mix(in srgb,#5EC8CF 26%,transparent) 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 2.5px));mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 2.5px))}'
    + '.pl-t,.pl-c,.pl-eta-c{font-variant-numeric:tabular-nums}.pl-c{display:none;flex:none;font:600 13px/1.2 system-ui}'
    + '.pl[data-pl=rien] .pl-b,.pl[data-pl=veille] .pl-b{border-color:transparent;background:transparent;color:var(--n-encre-2,#A1A1AA);font-weight:500}.pl-d[data-k=rien],.pl-d[data-k=veille]{width:8px;height:8px;margin:0 5px;background:var(--n-encre-2,#A1A1AA);opacity:.6}.pl-d[data-k=veille]{background:#5EC8CF;opacity:1}'
    + '.pl-qui{margin:-4px 4px 10px;color:var(--n-encre-2,#A1A1AA);font:500 14px/20px system-ui;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pl-pr,.pl-nb{margin:0 4px 8px;font:500 14px/20px system-ui}.pl-nb{color:var(--n-encre-2,#A1A1AA);font-variant-numeric:tabular-nums}'
    + '.pl-es{list-style:none;margin:0 4px 10px;padding:0;display:grid;gap:8px}.pl-es li{display:flex;align-items:center;gap:10px;font:500 14px/20px system-ui;color:var(--n-encre-2,#A1A1AA)}.pl-es i{flex:none;display:grid;place-items:center;width:18px;height:18px;box-sizing:border-box;border-radius:50%;border:2px solid var(--n-trait,#2A2A2F);font:700 11px/1 system-ui}.pl-es [data-q=cours]{color:var(--n-encre,#F4F4F5);font-weight:650}.pl-es [data-q=cours] i{border-color:#5EC8CF}.pl-es [data-q=fait] i{background:#5EC8CF;border-color:#5EC8CF;color:#0B0B0D}'
    + '.pl:not([data-pl-sorte=repub]) .pl-pop{width:min(340px,92vw)}'
    + '@keyframes plTourne{to{transform:rotate(360deg)}}'
    + '.pl-pop{position:absolute;top:calc(100% + 8px);left:0;z-index:60;width:min(580px,92vw);max-height:min(72vh,640px);overflow:auto;padding:12px;border-radius:16px;border:1px solid var(--n-trait,#2A2A2F);background:var(--n-fond,#0B0B0D);box-shadow:0 18px 48px rgba(0,0,0,.45);animation:plOuvre .16s ease-out both}'
    + '@keyframes plOuvre{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}'
    + '.pl-eta{margin:2px 4px 10px;font:600 15px/20px -apple-system,Inter,system-ui,sans-serif;color:var(--n-encre,#F4F4F5)}'
    + '.pl-iv{margin:0 0 10px;padding:10px;border-radius:12px;background:var(--n-carte,#17171A)}.pl-iv[aria-busy=true]{opacity:.75}.pl-iv-h{display:flex;gap:8px;align-items:baseline;margin:0 2px 8px}.pl-iv-h small{color:var(--n-encre-2,#A1A1AA)}'
    + '.pl-iv-l{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.pl-iv-l em{font-style:normal;color:var(--n-encre-2,#A1A1AA)}'
    + '.pl-seg{display:inline-flex;border-radius:12px;background:var(--n-trait,#2A2A2F);padding:2px}.pl-seg button{appearance:none;min-height:40px;min-width:44px;padding:0 12px;border:0;border-radius:10px;background:none;color:inherit;font:600 13px system-ui;cursor:pointer}.pl-seg button[aria-checked=true]{background:var(--n-carte-2,#26262B);box-shadow:inset 0 0 0 1px #5EC8CF}'
    + '.pl-pas{display:inline-flex;align-items:center;gap:4px}.pl-pas b{min-width:56px;text-align:center;font:600 14px system-ui}'
    + '.pl-r{appearance:none;width:44px;height:44px;border-radius:22px;border:1px solid var(--n-trait,#2A2A2F);background:none;color:inherit;font:600 18px/1 system-ui;cursor:pointer}.pl-r:disabled{opacity:.35;cursor:default}'
    + '.pl-q{margin-top:8px}.pl-q p{margin:0 0 6px}.pl-q span{display:flex;gap:8px}.pl-ko{margin:8px 2px 0;color:var(--n-encre-2,#A1A1AA)}'
    + '.pl-l{appearance:none;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid var(--n-trait,#2A2A2F);background:none;color:inherit;font:600 13px system-ui;cursor:pointer}.pl-oui{border-color:#5EC8CF}.pl-det{width:100%;margin-top:8px}'
    + '.pl-carte:empty{display:none}.pl-carte>section{margin:0;border:0!important;box-shadow:none!important;background:transparent!important;padding-left:2px;padding-right:2px}'
    + '.pl-avant{margin:8px 0 0;font:600 14px/20px -apple-system,Inter,system-ui,sans-serif;color:var(--n-encre-2,#A1A1AA);text-align:right}'
    + '@media (max-width:940px){.pl[data-pl-sorte=favoris] .pl-c{display:inline}}@media (max-width:560px){.pl[data-pl=attend] .pl-ph{display:none}.pl-b{max-width:44vw;padding-right:10px}.pl-eta-c,.pl-b .pl-pq,.pl-rep{display:none}}@media (max-width:760px){.pl-pop{position:fixed;left:8px;right:8px;top:64px;width:auto}}'
    + '.pl:has(~.pl) .pl-b,.pl~.pl .pl-b{max-width:min(240px,40vw)}@media (max-width:560px){.pl:has(~.pl) .pl-b img,.pl~.pl .pl-b img{display:none}}'   // deux pastilles : la tête garde ses boutons sur une ligne
    + '@media (prefers-reduced-motion:reduce){.pl-o{animation:none;border-color:#5EC8CF}.pl-pop{animation:none}.pl-b,.pl-t{transition:none}}';
  globalThis.VRM_PILULE = Object.freeze({ html, tableau, brancher, serieDe, cleFermee, avant, trier, libelle, partants, haut, etaTexte, duree, ouvert: () => !!ouvert, basculer, favorisDe: (e, t, x) => { if (x) { action = x.action || null; direct = x.direct || null; etapeF = x.etape || null; } return favorisDe(e, t); } });
})();
