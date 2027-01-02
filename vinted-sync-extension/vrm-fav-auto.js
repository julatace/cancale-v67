// ════════
//  LES MESSAGES AUTOMATIQUES AUX FAVORIS, VUS DU PANNEAU (31 déc. — Julien : « on sait toujours pas quand est-ce que ça part,
//  pourquoi est-ce que ça part pas » ; « reprend seul à 13:48, je sais pas pourquoi »). Fichier du panneau, chargé à l'ouverture
//  (<fichiers-panneau>) : rien de plus dans chaque page Vinted.
//   · `etat(ag, t)`   : l'état RÉEL de l'agent (lu par le fond, `agentFavorisPour`) en un mot, SA raison en mots simples et
//                       l'heure de reprise — jamais « tour fini » sans raison, jamais un code brut (<fav-auto-raison-regle>) ;
//   · `hero(ag)`      : la carte du haut de la page Favoris (état, raison, prochain envoi, envoyés · à venir · cette heure n/limite) ;
//   · `apres(el)`     : posé après chaque rendu du panneau — le style, et les interrupteurs qui basculent AU TOUCHER (<bascule-tout-de-suite>).
//  Aucune lecture, aucune écriture : ce que le panneau a déjà. Pas lu ⇒ « — ».
// ════════
(() => {
  if (globalThis.VRM_FAVAUTO) return;
  const U = globalThis.VRM_UI; if (!U || !U.MOTS) return;
  const L = ['fr', 'en', 'es', 'it', 'de'], M = {
    fz_auto: ['Automatique', 'Automatic', 'Automático', 'Automatico', 'Automatisch'],
    fz_pause: ['En pause', 'Paused', 'En pausa', 'In pausa', 'Pausiert'],
    fz_arret: ['Arrêté', 'Stopped', 'Detenido', 'Fermo', 'Gestoppt'],
    fz_eteint: ['Éteint', 'Off', 'Apagado', 'Spento', 'Aus'],
    fz_passu: ['État pas lu', 'State not read', 'Estado no leído', 'Stato non letto', 'Status nicht gelesen'],
    fz_reprend: ['Reprise à {h}', 'Back at {h}', 'Sigue a las {h}', 'Riprende alle {h}', 'Weiter um {h}'],
    fz_prochain: ['Prochain message à {h}', 'Next message at {h}', 'Próximo mensaje a las {h}', 'Prossimo messaggio alle {h}', 'Nächste Nachricht um {h}'],
    fz_envoyes: ['Envoyés aujourd’hui', 'Sent today', 'Enviados hoy', 'Inviati oggi', 'Heute gesendet'],
    fz_avenir: ['En file', 'Queued', 'En cola', 'In coda', 'In der Warteschlange'],
    fz_heure: ['Cette heure', 'This hour', 'Esta hora', 'Quest’ora', 'Diese Stunde'],
    fz_vu: ['Lu à {h}', 'Read at {h}', 'Leído a las {h}', 'Letto alle {h}', 'Gelesen um {h}'],
    // Les raisons, une par sens. {n} : la limite lue.
    fz_r_envoye: ['Un message vient de partir.', 'A message just went out.', 'Acaba de salir un mensaje.', 'Un messaggio è appena partito.', 'Eine Nachricht ist gerade raus.'],
    fz_r_part: ['Le prochain message part.', 'The next message is going out.', 'Sale el próximo mensaje.', 'Parte il prossimo messaggio.', 'Die nächste Nachricht geht raus.'],
    fz_r_veille: ['Aucun nouveau favori à écrire.', 'No new favourite to message.', 'Ningún favorito nuevo al que escribir.', 'Nessun nuovo preferito a cui scrivere.', 'Kein neuer Favorit zum Anschreiben.'],
    fz_r_attente_favori: ['Un nouveau favori attend 20 à 60 s.', 'A new favourite waits 20 to 60 s.', 'Un favorito nuevo espera 20 a 60 s.', 'Un nuovo preferito attende 20–60 s.', 'Ein neuer Favorit wartet 20–60 s.'],
    fz_r_espacement: ['Pause au hasard entre deux messages.', 'Random pause between two messages.', 'Pausa al azar entre dos mensajes.', 'Pausa casuale tra due messaggi.', 'Zufällige Pause zwischen zwei Nachrichten.'],
    fz_r_tri: ['VRM passe les favoris déjà en conversation.', 'VRM skips favourites already in a conversation.', 'VRM salta los favoritos ya en conversación.', 'VRM salta i preferiti già in conversazione.', 'VRM überspringt Favoriten mit Unterhaltung.'],
    fz_r_occupe: ['Une autre action est en cours.', 'Another action is running.', 'Otra acción está en curso.', 'Un’altra azione è in corso.', 'Eine andere Aktion läuft.'],
    fz_r_quota_heure: ['Limite de {n} messages cette heure.', 'Limit of {n} messages this hour.', 'Límite de {n} mensajes esta hora.', 'Limite di {n} messaggi quest’ora.', 'Limit von {n} Nachrichten diese Stunde.'],
    fz_r_quota_heure_0: ['Limite de messages de l’heure.', 'Hourly message limit.', 'Límite de mensajes por hora.', 'Limite di messaggi dell’ora.', 'Stündliches Nachrichtenlimit.'],
    fz_r_quota_jour: ['Limite de {n} messages sur 24 h.', 'Limit of {n} messages in 24 h.', 'Límite de {n} mensajes en 24 h.', 'Limite di {n} messaggi in 24 h.', 'Limit von {n} Nachrichten in 24 h.'],
    fz_r_actions_heure: ['Limite des actions de l’heure.', 'Hourly action limit.', 'Límite de acciones por hora.', 'Limite di azioni dell’ora.', 'Stündliches Aktionslimit.'],
    fz_r_actions_jour: ['Plafond d’actions du jour.', 'Daily action cap.', 'Tope de acciones del día.', 'Tetto di azioni del giorno.', 'Tageslimit für Aktionen.'],
    // 2 janv. (Julien : « pause de discrétion, reprend seul à 10h25 … je comprends pas trop ce que ça veut dire ») : plus jamais ces mots —
    //   ce qui se passe vraiment, et SEUL un vrai frein de Vinted s'appelle « Vinted a demandé de ralentir ».
    fz_r_ouverture: ['Vinted vient d’être ouvert.', 'Vinted was just opened.', 'Vinted acaba de abrirse.', 'Vinted è stato appena aperto.', 'Vinted wurde gerade geöffnet.'],
    fz_r_autre_compte: ['Un autre de tes comptes envoie en ce moment.', 'Another of your accounts is sending now.', 'Otra de tus cuentas envía ahora.', 'Un altro tuo account sta inviando.', 'Ein anderes deiner Konten sendet gerade.'],
    fz_r_rythme: ['Les messages partent espacés.', 'Messages go out spaced apart.', 'Los mensajes salen espaciados.', 'I messaggi partono distanziati.', 'Nachrichten gehen mit Abstand raus.'],
    fz_r_prudence: ['Vinted a demandé de ralentir.', 'Vinted asked to slow down.', 'Vinted ha pedido ir más lento.', 'Vinted ha chiesto di rallentare.', 'Vinted hat um langsameres Tempo gebeten.'],
    fz_r_horaires: ['Hors de tes horaires.', 'Outside your hours.', 'Fuera de tu horario.', 'Fuori dai tuoi orari.', 'Außerhalb deiner Zeiten.'],
    fz_r_ta_pause: ['Tu l’as mis en pause.', 'You paused it.', 'Lo pausaste tú.', 'L’hai messo in pausa.', 'Du hast pausiert.'],
    fz_r_onglet: ['Ouvre vinted.fr sur ce compte.', 'Open vinted.fr on this account.', 'Abre vinted.fr con esta cuenta.', 'Apri vinted.fr con questo account.', 'Öffne vinted.fr mit diesem Konto.'],
    fz_r_compte: ['L’onglet est sur un autre compte Vinted.', 'The tab is on another Vinted account.', 'La pestaña está en otra cuenta.', 'La scheda è su un altro account.', 'Der Tab ist auf einem anderen Konto.'],
    fz_r_session: ['Session Vinted expirée : reconnecte-toi.', 'Vinted session expired: sign in again.', 'Sesión de Vinted caducada: vuelve a entrar.', 'Sessione Vinted scaduta: riaccedi.', 'Vinted-Sitzung abgelaufen: neu anmelden.'],
    fz_r_verification: ['Vinted demande une vérification : fais-la.', 'Vinted asks for a check: do it.', 'Vinted pide una verificación: hazla.', 'Vinted chiede una verifica: falla.', 'Vinted verlangt eine Prüfung: mach sie.'],
    fz_r_message: ['Écris ton message une fois : ensuite tout part seul.', 'Write your message once: then everything goes by itself.', 'Escribe tu mensaje una vez: luego todo sale solo.', 'Scrivi il messaggio una volta: poi parte tutto da solo.', 'Schreib deine Nachricht einmal: dann geht alles allein.'],
    fz_r_cloche: ['Ouvre la cloche de Vinted une fois.', 'Open the Vinted bell once.', 'Abre la campana de Vinted una vez.', 'Apri la campanella di Vinted una volta.', 'Öffne einmal die Vinted-Glocke.'],
    fz_r_verifier: ['Un message est à vérifier sur Vinted.', 'A message needs checking on Vinted.', 'Hay un mensaje por comprobar en Vinted.', 'Un messaggio va verificato su Vinted.', 'Eine Nachricht ist auf Vinted zu prüfen.'],
    fz_r_extension: ['Recharge l’extension (⟳).', 'Reload the extension (⟳).', 'Recarga la extensión (⟳).', 'Ricarica l’estensione (⟳).', 'Lade die Erweiterung neu (⟳).'],
    fz_r_tout: ['« Tout arrêter » est posé : reprends-le.', '“Stop everything” is on: resume it.', '«Detener todo» está puesto: reanúdalo.', '«Ferma tutto» è attivo: riprendi.', '„Alles stoppen“ ist an: fortsetzen.'],
    fz_r_precieux: ['Compte précieux : envoie à la main.', 'Precious account: send by hand.', 'Cuenta valiosa: envía a mano.', 'Account prezioso: invia a mano.', 'Wertvolles Konto: von Hand senden.'],
    fz_r_vrm: ['VRM n’a pas répondu : réessai seul.', 'VRM did not answer: retrying by itself.', 'VRM no respondió: reintento solo.', 'VRM non ha risposto: riprova da solo.', 'VRM hat nicht geantwortet: neuer Versuch.'],
    fz_r_reseau: ['Pas de réseau.', 'No network.', 'Sin red.', 'Nessuna rete.', 'Kein Netz.'],
    fz_r_refuse: ['Le dernier n’est pas parti : sa raison est sur sa ligne.', 'The last one did not go: its reason is on its row.', 'El último no salió: el motivo está en su línea.', 'L’ultimo non è partito: il motivo è sulla sua riga.', 'Die letzte ging nicht raus: Grund in ihrer Zeile.'],
    fz_r_eteint: ['Allume-le : chaque nouveau favori reçoit ton message.', 'Turn it on: each new favourite gets your message.', 'Enciéndelo: cada favorito nuevo recibe tu mensaje.', 'Accendilo: ogni nuovo preferito riceve il messaggio.', 'Schalte ein: jeder neue Favorit bekommt deine Nachricht.'],
    fz_r_attente: ['Attente courte, sans rien à faire.', 'Short wait, nothing to do.', 'Espera corta, nada que hacer.', 'Breve attesa, niente da fare.', 'Kurze Wartezeit, nichts zu tun.'],
    fz_r_passu: ['L’agent n’a pas encore fait de tour.', 'The agent has not run yet.', 'El agente aún no ha dado una vuelta.', 'L’agente non ha ancora fatto un giro.', 'Der Agent lief noch nicht.'],
    fz_r_depart: ['Le premier message se prépare.', 'The first message is being prepared.', 'Se prepara el primer mensaje.', 'Si prepara il primo messaggio.', 'Die erste Nachricht wird vorbereitet.'],
    fz_bascule_ko: ['Pas enregistré : réessaie.', 'Not saved: try again.', 'No guardado: inténtalo de nuevo.', 'Non salvato: riprova.', 'Nicht gespeichert: erneut versuchen.'],
  };
  for (const [k, v] of Object.entries(M)) if (!U.MOTS[k]) U.MOTS[k] = Object.fromEntries(L.map((l, i) => [l, v[i]]));
  const T = (k, x) => U.T(k, x), esc = U.esc;
  const LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
  const hm = (t) => { try { return new Date(Number(t)).toLocaleTimeString(LOC[U.langue()] || 'fr-FR', { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
  const ent = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Math.floor(Number(n)) : 0);

  // <fav-auto-raison-regle> — LE DERNIER TOUR DU MOTEUR (`dernier` : etat, raison, quoi, limite, jusqua), en UN sens :
  //   [ genre (marche · pause · arret), clé de la raison ]. Chaque état que le fond (`piloteFavorisTick`) ou le serveur (`tourAuto`,
  //   `etatAuto`) peut rendre y est ; un état inconnu se dit « attente courte » s'il a une heure de reprise, sinon « marche ».
  const RAISONS = {
    envoye: ['marche', 'fz_r_envoye'], fait: ['marche', 'fz_r_envoye'], pret: ['marche', 'fz_r_part'], a_reserver: ['marche', 'fz_r_part'], libre: ['marche', 'fz_r_part'],
    veille: ['marche', 'fz_r_veille'], rien: ['marche', 'fz_r_veille'], '': ['marche', 'fz_r_veille'], capture_ancienne: ['marche', 'fz_r_cloche'],
    attente_favori: ['marche', 'fz_r_attente_favori'], espacement: ['marche', 'fz_r_espacement'], tri: ['marche', 'fz_r_tri'], occupe: ['marche', 'fz_r_occupe'], apres_repub: ['marche', 'av17_apres_repub'],
    en_vol: ['marche', 'fz_r_occupe'], refuse: ['marche', 'fz_r_refuse'], saute: ['marche', 'fz_r_refuse'], annule: ['marche', 'fz_r_veille'], attente_garde: ['pause', 'fz_r_attente'], attente: ['pause', 'fz_r_attente'],
    quota_heure: ['pause', 'fz_r_quota_heure'], quota_jour: ['pause', 'fz_r_quota_jour'], hors_horaires: ['pause', 'fz_r_horaires'],
    pause: ['pause', 'fz_r_prudence'], pause_vinted: ['pause', 'fz_r_prudence'], pause_agent: ['pause', 'fz_r_ta_pause'],
    onglet: ['arret', 'fz_r_onglet'], compte_vinted_different: ['arret', 'fz_r_compte'], compte_vinted_absent: ['arret', 'fz_r_onglet'],
    session_vinted: ['arret', 'fz_r_session'], session: ['arret', 'fz_r_session'], verification: ['arret', 'fz_r_verification'],
    reglages: ['arret', 'fz_r_message'], message_risque: ['arret', 'fz_r_message'], capture: ['arret', 'fz_r_cloche'], destinataire_non_prouve: ['arret', 'fz_r_cloche'],
    a_verifier: ['arret', 'fz_r_verifier'], extension: ['arret', 'fz_r_extension'], 'tout-arrete': ['arret', 'fz_r_tout'], precieux: ['arret', 'fz_r_precieux'],
    vrm: ['marche', 'fz_r_vrm'], lecture: ['marche', 'fz_r_vrm'], stockage: ['marche', 'fz_r_vrm'], reseau: ['marche', 'fz_r_reseau'], eteint: ['eteint', 'fz_r_eteint'],
  };
  // Une GARDE de l'extension (`quoi`) : la vraie limite, jamais « plafond ou pause » sans dire lequel.
  const GARDES = { sorte: 'fz_r_quota_heure', heure: 'fz_r_actions_heure', jour: 'fz_r_actions_jour', prudence: 'fz_r_prudence', 'file-pause': 'fz_r_ta_pause', ouverture: 'fz_r_ouverture', 'autre-compte': 'fz_r_autre_compte', serie: 'fz_r_autre_compte', calme: 'fz_r_rythme', espace: 'fz_r_rythme', rodage: 'fz_r_actions_heure' };
  const COURTES = ['fz_r_ouverture', 'fz_r_autre_compte', 'fz_r_rythme'];   // une attente voulue, pas une panne : l'agent marche
  // Quand le dernier tour est la lecture d'un ONGLET absent, la raison précise (`raison`) l'emporte.
  const ONGLET = { session_vinted: 'session_vinted', pause_vinted: 'pause_vinted', verification: 'verification', compte_vinted_different: 'compte_vinted_different' };
  function etat(ag, maintenant) {
    const t = Number(maintenant) || Date.now(), a = ag && typeof ag === 'object' ? ag : null;
    if (!a || a.actif === null || a.actif === undefined) return { genre: 'passu', cle: 'fz_r_passu', jusqua: 0, n: 0 };
    if (a.actif === false) return { genre: 'eteint', cle: 'fz_r_eteint', jusqua: 0, n: 0 };
    if (a.pause) return { genre: 'pause', cle: 'fz_r_ta_pause', jusqua: 0, n: 0 };
    const d = a.dernier && Number(a.dernier.at) > 0 ? a.dernier : null;
    if (!d || d.etat === 'eteint' || d.etat === 'depart') return { genre: 'marche', cle: 'fz_r_depart', jusqua: 0, n: 0 };   // 2 janv. : tout juste allumé, le premier message se prépare — jamais « éteint » ni « état pas lu »
    const e = String(d.etat || ''), r = String(d.raison || '');
    const jusqua = Number(d.jusqua) > t ? Number(d.jusqua) : 0, n = ent(d.limite);
    let x = RAISONS[(e === 'onglet' && ONGLET[r]) || e] || (r && RAISONS[r]) || null;
    if (e === 'garde') { const k = d.prudence ? 'fz_r_prudence' : GARDES[String(d.quoi || '')] || 'fz_r_rythme'; x = [COURTES.includes(k) ? 'marche' : 'pause', k]; }
    if (!x) x = jusqua ? ['pause', 'fz_r_attente'] : ['marche', 'fz_r_part'];
    let cle = x[1];
    if ((cle === 'fz_r_quota_heure' || cle === 'fz_r_quota_jour') && !n) cle = cle === 'fz_r_quota_heure' ? 'fz_r_quota_heure_0' : 'fz_r_quota_jour';
    // Une pause sans heure connue et sans geste à faire reste une « pause » ; une marche avec une heure dit le prochain envoi.
    return { genre: x[0], cle, jusqua, n, at: Number(d.at) };
  }
  // Ce que le fond range à chaque tour (`vrmFavorisDirect`) lu par la MÊME règle, pour la pastille du haut : { cle, genre, jusqua, n, vinted }.
  function direct(d, t) {
    const c = String((d && d.code) || ''), g = c.startsWith('garde_');
    const s = etat({ actif: d.etat !== 'eteint', pause: false, dernier: { etat: g ? 'garde' : c, quoi: g ? c.slice(6) : '', raison: d.raison || '', at: d.at, jusqua: d.jusqua } }, t);
    return Object.assign(s, { vinted: s.cle === 'fz_r_prudence' });
  }
  // L'heure qui suit : « Reprise à » après un vrai frein (ou ses horaires), « Prochain message à » pour tout le reste.
  const heureDite = (s) => T(s.cle === 'fz_r_prudence' || s.cle === 'fz_r_horaires' ? 'fz_reprend' : 'fz_prochain', { h: hm(s.jusqua) });
  // </fav-auto-raison-regle>
  const phrase = (s) => T(s.cle, { n: s.n || '' });

  // Les envoyés de la dernière heure (le journal de l'agent, relu) et SA limite de l'heure (lue chez VRM ; pas lue ⇒ « — »).
  function heure(ag, t) {
    const j = Array.isArray(ag && ag.journal) ? ag.journal : [];
    const n = j.filter((x) => x && x.etat === 'envoye' && t - Number(x.at) < 3600000 && t >= Number(x.at)).length;
    return { n, max: ent(ag && ag.parHeure) };
  }
  function hero(ag, opts) {
    const t = Date.now(), s = etat(ag, t), a = ag || {};
    const titre = { marche: 'fz_auto', pause: 'fz_pause', arret: 'fz_arret', eteint: 'fz_eteint', passu: 'fz_passu' }[s.genre];
    const av = a.avance && typeof a.avance === 'object' ? a.avance : null;
    const pa = av && av.prochain && Number(av.prochain.at) > t ? Number(av.prochain.at) : 0;
    const quand = s.jusqua ? heureDite(s) : s.genre === 'marche' && (pa || Number(a.prochain) > t) ? T('fz_prochain', { h: hm(pa || a.prochain) }) : '';
    const h = heure(a, t), avenir = av && av.avenir != null && Number.isFinite(Number(av.avenir)) ? ent(av.avenir) : null;
    const chiffre = (k, v, x) => `<div data-fz-c="${k}"${x || ''}><b>${esc(v)}</b><span>${esc(T('fz_' + k))}</span></div>`;
    const chiffres = s.genre === 'eteint' || s.genre === 'passu' || (a.envoyes == null && !av) ? '' : `<div class="fz-n">${chiffre('envoyes', String(ent(a.envoyes)))}${chiffre('avenir', avenir == null ? '—' : String(avenir))}${chiffre('heure', h.max ? `${h.n}/${h.max}` : String(h.n), h.max && h.n >= h.max ? ' data-fz-plein' : '')}</div>`;
    const lu = s.at ? `<small class="fz-lu">${esc(T('fz_vu', { h: hm(s.at) }))}</small>` : '';
    const fin = opts && opts.apres ? String(opts.apres) : '';
    // SON geste : « Pause » / « Reprendre » (le même bouton que l'agent, `data-ag7-geste`), à droite du titre.
    const geste = a.actif === true && !(opts && opts.dans) ? `<button type="button" class="vu-btn fz-b" data-ag7-geste="${a.pause ? 'reprendre' : 'pause'}"${opts && opts.vol ? ' disabled' : ''}>${esc(T(a.pause ? 'afv_reprendre' : 'afv_pause'))}</button>` : '';
    // <tableau-bord-regle> 2 janv. : l'état, la raison et l'heure sont dans le tableau de bord, en haut de la même page ; ici les nombres seuls.
    if (opts && opts.bord) return chiffres ? `<section class="fz fz-in" data-fz="${s.genre}" data-fz-bord>${chiffres}${fin}</section>` : fin;
    return `<section class="fz${opts && opts.dans ? ' fz-in' : ''}" data-fz="${s.genre}" data-fz-raison="${esc(s.cle)}"${s.jusqua ? ` data-fz-jusqua="${s.jusqua}"` : ''} role="status" aria-live="polite">`
      + `<div class="fz-t"><span class="fz-d" aria-hidden="true"></span><b>${esc(T(titre))}</b>${lu}${geste}</div>`
      + `<p class="fz-r">${esc(phrase(s))}</p>${quand ? `<p class="fz-q" data-fz-quand>${esc(quand)}</p>` : ''}${chiffres}${fin}</section>`;
  }
  // La même chose en UNE ligne (Accueil) : « Automatique · Prochain message vers 12:14 » / « En pause · Limite… · Reprend seul à 13:48 ».
  function ligne(ag) {
    const t = Date.now(), s = etat(ag, t); if (s.genre === 'passu' || s.genre === 'eteint') return '';
    const titre = { marche: 'fz_auto', pause: 'fz_pause', arret: 'fz_arret' }[s.genre];
    const av = ag && ag.avance, pa = av && av.prochain && Number(av.prochain.at) > t ? Number(av.prochain.at) : 0;
    const bouts = [T(titre), phrase(s).replace(/\.$/, '')];
    if (s.jusqua) bouts.push(heureDite(s)); else if (pa) bouts.push(T('fz_prochain', { h: hm(pa) }));
    return `<p class="fz-1" data-fz-ligne="${s.genre}"><span class="fz-d" aria-hidden="true"></span>${esc(bouts.join(' · '))}</p>`;
  }

  // ── <bascule-tout-de-suite> (31 déc. — Julien : « quand j'appuie pour désactiver, c'est pas immédiat ») ────────
  //   Un interrupteur (`role="switch"`) bascule DANS LA MÊME IMAGE que le toucher : l'état montré change tout de suite, l'écriture
  //   (le fond, VRM) suit en arrière-plan. Tant qu'elle n'a pas répondu, chaque rendu du panneau garde l'état voulu ; la réponse
  //   rend l'état RELU (le rendu le montre). Rien de relu au bout de 6 s : l'interrupteur revient à l'état relu, et UNE ligne
  //   le dit. L'envoi automatique des favoris a sa propre bascule (<auto-tout-de-suite>, vrm-badge.js).
  const VOL = new Map();   // clé → { voulu, avant, at }
  const cleSw = (b) => Array.from(b.attributes).filter((x) => /^data-/.test(x.name) && !/^data-(vf|vol)/.test(x.name)).map((x) => x.name + '=' + x.value.replace(/^(on|off|true|false)$/, '')).sort().join(',') + '|' + (b.getAttribute('aria-label') || '');
  const lit = (b) => (b.tagName === 'INPUT' ? !!b.checked : b.getAttribute('aria-checked') === 'true');
  function pose(b, v) {
    if (b.tagName === 'INPUT') b.checked = v; else { b.setAttribute('aria-checked', String(v)); if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', String(v)); }
    b.setAttribute('data-vf-vol', '');
  }
  function toucher(ev) {
    const b = ev.target && ev.target.closest ? ev.target.closest('[role="switch"]') : null;
    if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    const avant = lit(b), voulu = b.tagName === 'INPUT' ? b.checked : !avant;   // une case est déjà basculée par le navigateur
    if (b.matches('[data-ag-switch], [data-rf-auto]')) return;   // 2 janv. : l'envoi automatique tient SON état lui-même (<auto-tout-de-suite>, vrm-badge.js)
    VOL.set(cleSw(b), { voulu, avant: b.tagName === 'INPUT' ? !voulu : avant, at: Date.now() });
    if (b.tagName !== 'INPUT') pose(b, voulu); else b.setAttribute('data-vf-vol', '');
  }
  let ko = '';
  function apres(el, minuteur) {
    if (!el || !el.getRootNode) return;
    const r = el.getRootNode();
    if (r && !r.__vfBranche) {
      r.__vfBranche = true;
      try { r.addEventListener('click', toucher, true); } catch (_) {}
      try { const st = document.createElement('style'); st.setAttribute('data-vf', ''); st.textContent = CSS; (r.host ? r : document.head).appendChild(st); } catch (_) {}
    }
    if (!VOL.size) return;
    const t = Date.now();
    for (const b of el.querySelectorAll('[role="switch"]')) {
      const k = cleSw(b), v = VOL.get(k); if (!v) continue;
      const rendu = minuteur ? v.vrai : lit(b), age = t - v.at; if (!minuteur) v.vrai = rendu;
      if (rendu === v.voulu && rendu !== v.avant) { VOL.delete(k); b.removeAttribute('data-vf-vol'); continue; }   // relu : c'est fait
      // En vol (l'interrupteur est éteint par son code le temps de l'écriture), ou tout juste touché : l'état voulu reste montré.
      if (b.disabled) v.enVol = true;   // son code l'éteint le temps de l'écriture : rallumé ensuite = la réponse est là
      if ((b.disabled && age < 6000) || (age < 1500 && !v.enVol)) { pose(b, v.voulu); if (!v.minute) v.minute = setTimeout(() => { try { apres(el, true); } catch (_) {} }, 6100); continue; }
      // La réponse est arrivée sans le changer (refus : son code dit pourquoi), ou rien n'est relu en 6 s : l'état RELU revient.
      VOL.delete(k); b.removeAttribute('data-vf-vol'); if (lit(b) !== rendu) pose(b, rendu), b.removeAttribute('data-vf-vol');
      if (age >= 6000) { ko = T('fz_bascule_ko'); montrerKo(b); }
    }
  }
  function montrerKo(b) {
    if (!ko || !b || !b.parentElement) return;
    const p = document.createElement('p'); p.className = 'fz-ko'; p.setAttribute('role', 'alert'); p.setAttribute('data-vf-ko', ''); p.textContent = ko;
    b.parentElement.appendChild(p); ko = '';
    setTimeout(() => { try { p.remove(); } catch (_) {} }, 5000);
  }

  // Le dessin : un carré, le noir du panneau, l'accent sarcelle RARE (la pastille « Automatique » seule), aucun paragraphe.
  const CSS = `
  .fz { --fz-v: var(--vif, #5BC6CC); border: 1px solid color-mix(in srgb, var(--n-encre, #16181D) 12%, transparent); border-radius: 10px; padding: 16px; display: flex; flex-direction: column; gap: 6px; margin: 0 0 14px; background: var(--n-carte, transparent); }
  .fz.fz-in { border: 0; border-radius: 0; margin: 0; padding: 14px 16px 16px; background: transparent; border-top: 1px solid color-mix(in srgb, var(--n-encre, #16181D) 10%, transparent); }
  .fz :is(p, b) { margin: 0; } .fz-t { display: flex; align-items: center; gap: 10px; min-height: 28px; } .fz-t b { font: 650 22px/28px var(--n-police, system-ui); letter-spacing: -.01em; }
  .fz-b { flex: none; min-height: 44px; } .fz-lu { margin-left: auto; color: var(--n-gris, #8E8E95); font: 400 12.5px/16px var(--n-police, system-ui); }
  .fz-d { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--n-gris, #8E8E95); }
  .fz[data-fz="marche"] .fz-d, .fz-1[data-fz-ligne="marche"] .fz-d { background: var(--fz-v, #5BC6CC); box-shadow: 0 0 0 0 color-mix(in srgb, var(--fz-v, #5BC6CC) 55%, transparent); animation: fz-pouls 2.4s ease-out infinite; }
  .fz[data-fz="pause"] .fz-d, .fz-1[data-fz-ligne="pause"] .fz-d { background: transparent; box-shadow: inset 0 0 0 2px var(--n-encre, #16181D); }
  .fz[data-fz="arret"] .fz-d, .fz-1[data-fz-ligne="arret"] .fz-d { background: var(--n-encre, #16181D); border-radius: 2px; }
  @keyframes fz-pouls { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--fz-v, #5BC6CC) 55%, transparent); } 70% { box-shadow: 0 0 0 8px transparent; } 100% { box-shadow: 0 0 0 0 transparent; } }
  .fz-r { font: 500 15px/21px var(--n-police, system-ui); color: var(--n-encre, #16181D); } .fz[data-fz="arret"] .fz-r { font-weight: 650; }
  .fz-q { font: 400 14px/20px var(--n-police, system-ui); color: var(--n-gris, #8E8E95); font-variant-numeric: tabular-nums; }
  .fz-n { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin-top: 10px; border-top: 1px solid color-mix(in srgb, var(--n-encre, #16181D) 10%, transparent); }
  .fz-n > div { display: flex; flex-direction: column; gap: 2px; padding: 12px 0 0; min-width: 0; } .fz-n > div + div { padding-left: 14px; box-shadow: inset 1px 0 0 color-mix(in srgb, var(--n-encre, #16181D) 10%, transparent); }
  .fz-n b { font: 650 24px/28px var(--n-police, system-ui); font-variant-numeric: tabular-nums; } .fz-n span { font: 400 12.5px/16px var(--n-police, system-ui); color: var(--n-gris, #8E8E95); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .fz .fv8-faits { margin-top: 12px; padding-top: 12px; border-top: 1px solid color-mix(in srgb, var(--n-encre, #16181D) 10%, transparent); } .fz .fv8-faits ul { margin: 6px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; } .fz .fv8-faits li { font: 400 13.5px/19px var(--n-police, system-ui); } .fz .fv8-vide { margin-top: 10px; color: var(--n-gris, #8E8E95); font-size: 13.5px; }
  .fz-n [data-fz-plein] b { text-decoration: underline 2px; text-underline-offset: 4px; }
  .fz-1 { display: flex; align-items: center; gap: 8px; margin: 0; font: 500 14px/20px var(--n-police, system-ui); }
  [data-vf-vol] { transition: transform .12s ease-out; } [role="switch"][data-vf-vol]:active { filter: brightness(.93); }
  .fz-ko { margin: 6px 0 0; font: 600 13px/18px var(--n-police, system-ui); color: var(--n-encre, #16181D); }
  @media (prefers-reduced-motion: reduce) { .fz-d { animation: none !important; } [data-vf-vol] { transition: none; } }
  `;
  globalThis.VRM_FAVAUTO = Object.freeze({ etat, direct, hero, ligne, apres, RAISONS, CSS });
})();
