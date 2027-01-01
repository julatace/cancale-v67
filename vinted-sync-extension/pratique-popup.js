// pratique-popup.js — la fenêtre de l'icône (5.775, 23 déc., « l'extension pratique ») :
//   « Prête ✓ » (l'auto-test, chaque point vert ou le geste à faire), ce qu'il reste pour l'heure, un autre outil repéré
//   (dit une fois), et « Envoyer le diagnostic » (aperçu d'abord, puis l'envoi de CET aperçu).
// Le fond ne rend que des CODES et des nombres (background.js, `pratiqueMessage`) : les phrases sont ici, en 5 langues.
// « Pas su » s'écrit « — », jamais un feu vert.
(function () {
  'use strict';
  const MOTS = {
    titre_ok: { fr: 'Prête ✓', en: 'Ready ✓', es: 'Lista ✓', it: 'Pronta ✓', de: 'Bereit ✓' },
    titre_geste: { fr: 'Presque prête · {n} à faire', en: 'Almost ready · {n} to do', es: 'Casi lista · {n} por hacer', it: 'Quasi pronta · {n} da fare', de: 'Fast bereit · {n} zu tun' },
    titre_passu: { fr: 'Vérification…', en: 'Checking…', es: 'Comprobando…', it: 'Verifica…', de: 'Prüfung…' },
    p_vrm: { fr: 'Connexion à VRM', en: 'Connection to VRM', es: 'Conexión con VRM', it: 'Connessione a VRM', de: 'Verbindung mit VRM' },
    p_onglet: { fr: 'Onglet vinted.fr', en: 'vinted.fr tab', es: 'Pestaña vinted.fr', it: 'Scheda vinted.fr', de: 'vinted.fr-Tab' },
    p_compte: { fr: 'Compte Vinted reconnu', en: 'Vinted account recognised', es: 'Cuenta de Vinted reconocida', it: 'Account Vinted riconosciuto', de: 'Vinted-Konto erkannt' },
    p_version: { fr: 'Version à jour', en: 'Up-to-date version', es: 'Versión al día', it: 'Versione aggiornata', de: 'Aktuelle Version' },
    p_navigateur: { fr: 'Navigateur', en: 'Browser', es: 'Navegador', it: 'Browser', de: 'Browser' },
    n_titre: { fr: 'Ce qui marche dans ce navigateur', en: 'What works in this browser', es: 'Qué funciona en este navegador', it: 'Cosa funziona in questo browser', de: 'Was in diesem Browser funktioniert' },
    p_seule: { fr: 'Une seule extension VRM', en: 'Only one VRM extension', es: 'Una sola extensión VRM', it: 'Una sola estensione VRM', de: 'Nur eine VRM-Erweiterung' },
    g_vrm: { fr: 'Touche « Se connecter avec VRM » plus haut.', en: 'Tap “Sign in with VRM” above.', es: 'Toca «Conectarse con VRM» arriba.', it: 'Tocca «Accedi con VRM» qui sopra.', de: 'Tippe oben auf „Mit VRM verbinden“.' },
    g_onglet: { fr: 'Ouvre vinted.fr dans un onglet.', en: 'Open vinted.fr in a tab.', es: 'Abre vinted.fr en una pestaña.', it: 'Apri vinted.fr in una scheda.', de: 'Öffne vinted.fr in einem Tab.' },
    g_compte_connexion: { fr: 'Connecte-toi à ton compte sur vinted.fr.', en: 'Log in to your account on vinted.fr.', es: 'Inicia sesión en tu cuenta en vinted.fr.', it: 'Accedi al tuo account su vinted.fr.', de: 'Melde dich auf vinted.fr an.' },
    g_compte_recharger: { fr: 'Recharge l’onglet vinted.fr : VRM relie ce compte.', en: 'Reload the vinted.fr tab: VRM links this account.', es: 'Recarga la pestaña vinted.fr: VRM vincula esta cuenta.', it: 'Ricarica la scheda vinted.fr: VRM collega questo account.', de: 'Lade den vinted.fr-Tab neu: VRM verknüpft dieses Konto.' },
    g_version_boutique: { fr: 'Chrome la met à jour seul (Chrome Web Store).', en: 'Chrome updates it on its own (Chrome Web Store).', es: 'Chrome la actualiza solo (Chrome Web Store).', it: 'Chrome la aggiorna da solo (Chrome Web Store).', de: 'Chrome aktualisiert sie selbst (Chrome Web Store).' },
    g_version_main: { fr: 'Installe la {v} : vrm.center/VRM-extension.zip, puis ⟳ dans chrome://extensions.', en: 'Install {v}: vrm.center/VRM-extension.zip, then ⟳ in chrome://extensions.', es: 'Instala la {v}: vrm.center/VRM-extension.zip y luego ⟳ en chrome://extensions.', it: 'Installa la {v}: vrm.center/VRM-extension.zip, poi ⟳ in chrome://extensions.', de: 'Installiere {v}: vrm.center/VRM-extension.zip, dann ⟳ in chrome://extensions.' },
    g_seule: { fr: 'Une autre VRM ({o}, {v}) agit ici : celle-ci ne fait rien. Supprime l’une des deux dans chrome://extensions.', en: 'Another VRM ({o}, {v}) acts here: this one does nothing. Remove one of them in chrome://extensions.', es: 'Otra VRM ({o}, {v}) actúa aquí: esta no hace nada. Elimina una de las dos en chrome://extensions.', it: 'Un’altra VRM ({o}, {v}) agisce qui: questa non fa nulla. Rimuovine una in chrome://extensions.', de: 'Eine andere VRM ({o}, {v}) arbeitet hier: Diese tut nichts. Entferne eine der beiden in chrome://extensions.' },
    g_seule_agit: { fr: 'L’autre VRM ({o}, {v}) est en pause. Retire-la.', en: 'The other VRM ({o}, {v}) is paused. Remove it.', es: 'La otra VRM ({o}, {v}) está en pausa. Quítala.', it: 'L’altra VRM ({o}, {v}) è in pausa. Rimuovila.', de: 'Die andere VRM ({o}, {v}) pausiert. Entferne sie.' },
    g_seule_b: { fr: 'Ouvrir les extensions', en: 'Open extensions', es: 'Abrir las extensiones', it: 'Apri le estensioni', de: 'Erweiterungen öffnen' },
    o_boutique: { fr: 'Chrome Web Store', en: 'Chrome Web Store', es: 'Chrome Web Store', it: 'Chrome Web Store', de: 'Chrome Web Store' },
    o_main: { fr: 'installée à la main', en: 'installed by hand', es: 'instalada a mano', it: 'installata a mano', de: 'manuell installiert' },
    // Le navigateur : ce qui marche, d'après ce qui a été MESURÉ.
    n_lecture: { fr: 'Lire tes comptes', en: 'Read your accounts', es: 'Leer tus cuentas', it: 'Leggere i tuoi account', de: 'Deine Konten lesen' },
    n_vinted: { fr: 'Vinted arrive dans VRM', en: 'Vinted reaches VRM', es: 'Vinted llega a VRM', it: 'Vinted arriva in VRM', de: 'Vinted kommt in VRM an' },
    n_contenu: { fr: 'VRM tourne sur la page', en: 'VRM runs on the page', es: 'VRM funciona en la página', it: 'VRM funziona sulla pagina', de: 'VRM läuft auf der Seite' },
    n_pages: { fr: 'Agir sur la page', en: 'Act on the page', es: 'Actuar en la página', it: 'Agire sulla pagina', de: 'Auf der Seite handeln' },
    n_bordereaux: { fr: 'Télécharger les bordereaux', en: 'Download labels', es: 'Descargar etiquetas', it: 'Scaricare le etichette', de: 'Etiketten herunterladen' },
    n_app: { fr: 'Lien direct avec l’app', en: 'Direct link with the app', es: 'Enlace directo con la app', it: 'Collegamento diretto con l’app', de: 'Direkte Verbindung zur App' },
    n_fond: { fr: 'Travail en arrière-plan', en: 'Background work', es: 'Trabajo en segundo plano', it: 'Lavoro in background', de: 'Arbeit im Hintergrund' },
    n_ia: { fr: 'IA intégrée au navigateur', en: 'Browser built-in AI', es: 'IA integrada del navegador', it: 'IA integrata nel browser', de: 'Im Browser integrierte KI' },
    e_ok: { fr: 'marche', en: 'works', es: 'funciona', it: 'funziona', de: 'geht' },
    e_non: { fr: 'ne marche pas', en: 'doesn’t work', es: 'no funciona', it: 'non funziona', de: 'geht nicht' },
    e_partiel: { fr: 'en partie', en: 'partly', es: 'en parte', it: 'in parte', de: 'teilweise' },
    e_passu: { fr: '—', en: '—', es: '—', it: '—', de: '—' },
    c_iphone: { fr: 'Sur iPhone (Orion), VRM lit tes comptes ; les séries partent de l’ordinateur.', en: 'On iPhone (Orion), VRM reads your accounts; series run from the computer.', es: 'En iPhone (Orion), VRM lee tus cuentas; las series salen del ordenador.', it: 'Su iPhone (Orion), VRM legge i tuoi account; le serie partono dal computer.', de: 'Auf dem iPhone (Orion) liest VRM deine Konten; Serien laufen am Computer.' },
    c_brave: { fr: 'Les boucliers de Brave bloquent VRM : touche le lion dans la barre d’adresse sur vinted.fr, baisse le bouclier, puis recharge l’onglet.', en: 'Brave Shields block VRM: tap the lion in the address bar on vinted.fr, turn the shield down, then reload the tab.', es: 'Los escudos de Brave bloquean VRM: toca el león en la barra de direcciones en vinted.fr, baja el escudo y recarga la pestaña.', it: 'Gli scudi di Brave bloccano VRM: tocca il leone nella barra degli indirizzi su vinted.fr, abbassa lo scudo e ricarica la scheda.', de: 'Brave Shields blockieren VRM: Tippe auf vinted.fr auf den Löwen in der Adressleiste, senke den Schild und lade den Tab neu.' },
    c_bloqueur: { fr: 'Un bloqueur de pub empêche VRM de lire vinted.fr : mets vinted.fr en exception dans ton bloqueur, puis recharge l’onglet.', en: 'An ad blocker stops VRM reading vinted.fr: add vinted.fr as an exception in your blocker, then reload the tab.', es: 'Un bloqueador de anuncios impide a VRM leer vinted.fr: añade vinted.fr como excepción y recarga la pestaña.', it: 'Un blocco pubblicità impedisce a VRM di leggere vinted.fr: aggiungi vinted.fr alle eccezioni e ricarica la scheda.', de: 'Ein Werbeblocker hindert VRM am Lesen von vinted.fr: Setze vinted.fr als Ausnahme und lade den Tab neu.' },
    c_recharger: { fr: 'Recharge l’onglet vinted.fr. Si ça continue, un bloqueur de pub empêche VRM : mets vinted.fr en exception.', en: 'Reload the vinted.fr tab. If it continues, an ad blocker stops VRM: add vinted.fr as an exception.', es: 'Recarga la pestaña vinted.fr. Si sigue, un bloqueador de anuncios impide VRM: añade vinted.fr como excepción.', it: 'Ricarica la scheda vinted.fr. Se continua, un blocco pubblicità ferma VRM: aggiungi vinted.fr alle eccezioni.', de: 'Lade den vinted.fr-Tab neu. Wenn es weitergeht, blockiert ein Werbeblocker VRM: Setze vinted.fr als Ausnahme.' },
    c_vieux: { fr: 'Ton navigateur ({n}) est trop ancien : mets-le à jour (Menu → Aide → À propos).', en: 'Your browser ({n}) is too old: update it (Menu → Help → About).', es: 'Tu navegador ({n}) es demasiado antiguo: actualízalo (Menú → Ayuda → Acerca de).', it: 'Il tuo browser ({n}) è troppo vecchio: aggiornalo (Menu → Guida → Informazioni).', de: 'Dein Browser ({n}) ist zu alt: Aktualisiere ihn (Menü → Hilfe → Über).' },
    c_firefox: { fr: 'Sur Firefox, une partie seulement marche : prends Chrome ou Edge pour tout.', en: 'On Firefox, only part works: use Chrome or Edge for everything.', es: 'En Firefox solo funciona una parte: usa Chrome o Edge para todo.', it: 'Su Firefox funziona solo una parte: usa Chrome o Edge per tutto.', de: 'In Firefox geht nur ein Teil: Nimm Chrome oder Edge für alles.' },
    c_autre: { fr: 'Ce navigateur ne permet pas tout : Chrome ou Edge à jour font tout.', en: 'This browser can’t do everything: an up-to-date Chrome or Edge does it all.', es: 'Este navegador no lo permite todo: Chrome o Edge al día lo hacen todo.', it: 'Questo browser non permette tutto: Chrome o Edge aggiornati fanno tutto.', de: 'Dieser Browser kann nicht alles: Ein aktuelles Chrome oder Edge kann alles.' },
    // Ce qu'il reste pour l'heure.
    h_reste: { fr: 'Encore {n} actions cette heure', en: '{n} more actions this hour', es: '{n} acciones más esta hora', it: 'Ancora {n} azioni quest’ora', de: 'Noch {n} Aktionen in dieser Stunde' },
    h_reste_passu: { fr: 'Encore — actions cette heure', en: '— more actions this hour', es: '— acciones más esta hora', it: 'Ancora — azioni quest’ora', de: 'Noch — Aktionen in dieser Stunde' },
    h_file: { fr: '{m} en file', en: '{m} queued', es: '{m} en cola', it: '{m} in coda', de: '{m} in der Warteschlange' },
    h_file_passu: { fr: '— en file', en: '— queued', es: '— en cola', it: '— in coda', de: '— in der Warteschlange' },
    h_prochaine: { fr: 'prochaine vers {h}', en: 'next around {h}', es: 'la próxima hacia las {h}', it: 'prossima verso le {h}', de: 'nächste gegen {h}' },
    h_reserve: { fr: 'dont {z} gardées pour tes gestes · limite {m}/h', en: 'incl. {z} kept for your own taps · limit {m}/h', es: 'de ellas {z} reservadas para tus gestos · límite {m}/h', it: 'di cui {z} tenute per i tuoi gesti · limite {m}/h', de: 'davon {z} für deine Klicks reserviert · Limit {m}/h' },
    h_jour: { fr: 'Plafond du jour atteint : VRM reprend demain.', en: 'Daily cap reached: VRM resumes tomorrow.', es: 'Límite diario alcanzado: VRM retoma mañana.', it: 'Limite giornaliero raggiunto: VRM riprende domani.', de: 'Tageslimit erreicht: VRM macht morgen weiter.' },
    // Un autre outil.
    a_titre: { fr: 'Un autre outil agit peut-être', en: 'Another tool may be acting', es: 'Puede que otra herramienta actúe', it: 'Forse agisce un altro strumento', de: 'Vielleicht arbeitet ein anderes Tool' },
    a_texte: { fr: '{n} annonces ont été republiées sans VRM sur ce compte. Deux outils ensemble doublent les actions et Vinted peut bloquer. C’est toi qui choisis.', en: '{n} listings were reposted without VRM on this account. Two tools together double the actions and Vinted may block. Your choice.', es: '{n} anuncios se republicaron sin VRM en esta cuenta. Dos herramientas juntas duplican las acciones y Vinted puede bloquear. Tú eliges.', it: '{n} annunci sono stati ripubblicati senza VRM su questo account. Due strumenti insieme raddoppiano le azioni e Vinted può bloccare. Scegli tu.', de: '{n} Artikel wurden ohne VRM auf diesem Konto neu eingestellt. Zwei Tools zusammen verdoppeln die Aktionen und Vinted kann sperren. Du entscheidest.' },
    a_ok: { fr: 'J’ai compris', en: 'Got it', es: 'Entendido', it: 'Ho capito', de: 'Verstanden' },
    // Le diagnostic.
    d_bouton: { fr: 'Envoyer le diagnostic', en: 'Send diagnostics', es: 'Enviar el diagnóstico', it: 'Invia la diagnostica', de: 'Diagnose senden' },
    d_intro: { fr: 'Voici tout ce qui part, sans donnée personnelle (aucun nom, message, adresse ni montant) :', en: 'Here is everything that will be sent, with no personal data (no name, message, address or amount):', es: 'Esto es todo lo que se envía, sin datos personales (ni nombre, mensaje, dirección ni importe):', it: 'Ecco tutto ciò che parte, senza dati personali (nessun nome, messaggio, indirizzo o importo):', de: 'Das wird gesendet, ohne persönliche Daten (kein Name, keine Nachricht, Adresse oder Betrag):' },
    d_envoyer: { fr: 'Envoyer à l’assistance', en: 'Send to support', es: 'Enviar al soporte', it: 'Invia all’assistenza', de: 'An den Support senden' },
    d_fait: { fr: 'Envoyé ✓ L’assistance le voit.', en: 'Sent ✓ Support can see it.', es: 'Enviado ✓ El soporte lo ve.', it: 'Inviato ✓ L’assistenza lo vede.', de: 'Gesendet ✓ Der Support sieht es.' },
    d_trop: { fr: 'Déjà plusieurs envois cette heure : réessaie plus tard.', en: 'Several already sent this hour: try again later.', es: 'Ya varios envíos esta hora: inténtalo más tarde.', it: 'Già diversi invii quest’ora: riprova più tardi.', de: 'Diese Stunde schon mehrmals gesendet: Versuch es später.' },
    d_ko: { fr: 'Pas envoyé. Vérifie ta connexion à VRM, puis réessaie.', en: 'Not sent. Check your VRM connection, then try again.', es: 'No enviado. Comprueba tu conexión con VRM y vuelve a intentarlo.', it: 'Non inviato. Controlla la connessione a VRM e riprova.', de: 'Nicht gesendet. Prüfe die Verbindung mit VRM und versuche es erneut.' },
  };
  const LANGUE = (() => { try { const l = globalThis.VRM_UI && globalThis.VRM_UI.langue(); if (['fr', 'en', 'es', 'it', 'de'].includes(l)) return l; } catch (_) {} return 'fr'; })();
  const T = (cle, v) => { const m = MOTS[cle] || {}; let t = m[LANGUE] || m.fr || cle; for (const k of Object.keys(v || {})) t = t.split('{' + k + '}').join(String(v[k])); return t; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const heure = (ms) => { try { return new Date(ms).toLocaleTimeString(LANGUE === 'en' ? 'en-GB' : LANGUE, { hour: '2-digit', minute: '2-digit' }); } catch (_) { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); } };
  function demander(action, extra, ms) {
    return new Promise((res) => {
      let fini = false; const fin = (v) => { if (!fini) { fini = true; res(v); } };
      const t = setTimeout(() => fin(null), ms || 8000);
      try { chrome.runtime.sendMessage(Object.assign({ from: 'vrm-pratique', action }, extra || {}), (r) => { clearTimeout(t); let e = null; try { e = chrome.runtime.lastError; } catch (_) {} fin(e ? null : (r === undefined ? null : r)); }); } catch (_) { clearTimeout(t); fin(null); }
    });
  }
  // Pure (jugée par le banc) : la phrase du geste d'un point, ou ''.
  function gestePoint(p) {
    const v = (p && p.v) || {};
    if (!p || p.e !== 'geste') return '';
    if (p.k === 'vrm') return T('g_vrm');
    if (p.k === 'onglet') return T('g_onglet');
    if (p.k === 'compte') return v.quoi === 'connexion' ? T('g_compte_connexion') : T('g_compte_recharger');
    if (p.k === 'version') return v.origine === 'boutique' ? T('g_version_boutique') : T('g_version_main', { v: v.servie || '' });
    if (p.k === 'navigateur') return conseilNavigateur(v);
    if (p.k === 'seule') return T(v.agit ? 'g_seule_agit' : 'g_seule', { o: T(v.origine === 'boutique' ? 'o_boutique' : 'o_main'), v: v.version || '' });
    return '';
  }
  function conseilNavigateur(nc) {
    if (!nc || !nc.conseil) return '';
    return T('c_' + nc.conseil, { n: nc.nom + (nc.majeure ? ' ' + nc.majeure : '') });
  }
  function rendrePrete(r) {
    const box = document.getElementById('pratique-prete'); if (!box) return;
    if (!r || !Array.isArray(r.points)) { box.setAttribute('data-prete', 'passu'); box.innerHTML = `<h2 class="pr-t">${esc(T('titre_passu'))}</h2>`; return; }
    const gestes = r.points.filter((p) => p.e === 'geste');
    const etat = r.pret ? 'ok' : gestes.length ? 'geste' : 'passu';
    box.setAttribute('data-prete', etat);
    const titre = etat === 'ok' ? T('titre_ok') : etat === 'geste' ? T('titre_geste', { n: gestes.length }) : T('titre_passu');
    const lignes = r.points.map((p) => {
      const nom = p.k === 'compte' && p.e === 'ok' && p.v && p.v.nom ? `${T('p_compte')} · ${p.v.nom}` : p.k === 'navigateur' && p.v && p.v.nom ? `${T('p_navigateur')} · ${p.v.nom}${p.v.majeure ? ' ' + p.v.majeure : ''}` : T('p_' + p.k);
      const g = gestePoint(p);
      const marque = p.e === 'ok' ? '✓' : p.e === 'geste' ? '!' : '—';
      const nav = p.k === 'navigateur' && p.v && Array.isArray(p.v.items) ? `<details class="pr-nav"><summary>${esc(T('n_titre'))}</summary><ul>${p.v.items.map((x) => `<li data-nav-item="${esc(x.k)}" data-nav-etat="${esc(x.e)}"><span>${esc(T('n_' + x.k))}</span><b>${esc(T('e_' + x.e))}</b></li>`).join('')}</ul></details>` : '';
      return `<li class="pr-p" data-point="${esc(p.k)}" data-point-etat="${esc(p.e)}"><span class="pr-m" aria-hidden="true">${marque}</span><span class="pr-x"><span>${esc(nom)}</span>${g ? `<small data-point-geste>${esc(g)}</small>${p.k === 'seule' ? `<button type="button" class="contour" data-copie-ouvrir>${esc(T('g_seule_b'))}</button>` : ''}` : ''}${nav}</span></li>`;
    }).join('');
    box.innerHTML = `<h2 class="pr-t" data-prete-titre>${esc(titre)}</h2><ul class="pr-l">${lignes}</ul>`;
    const bc = box.querySelector('[data-copie-ouvrir]');
    if (bc) bc.addEventListener('click', () => { try { chrome.runtime.sendMessage({ from: 'vrm-copie', action: 'extensions' }, () => { void chrome.runtime.lastError; }); } catch (_) {} });
  }
  function phraseHeure(h) {
    if (!h || h.aucun) return '';
    if (h.jour) return T('h_jour');
    const a = h.reste == null ? T('h_reste_passu') : T('h_reste', { n: h.reste });
    const b = h.file == null ? T('h_file_passu') : T('h_file', { m: h.file });
    const c = h.file && h.prochaine ? ', ' + T('h_prochaine', { h: heure(h.prochaine) }) : h.reste === 0 && h.libre ? ', ' + T('h_prochaine', { h: heure(h.libre) }) : '';
    return `${a} · ${b}${c}`;
  }
  function rendreHeure(h) {
    const box = document.getElementById('pratique-heure'); if (!box) return;
    const ph = phraseHeure(h);
    box.hidden = !ph;
    if (!ph) return;
    const sous = h.max != null && !h.jour ? T('h_reserve', { z: h.reserve, m: h.max }) : '';
    box.innerHTML = `<b data-heure-phrase>${esc(ph)}</b>${sous ? `<small data-heure-sous>${esc(sous)}</small>` : ''}`;
    box.setAttribute('data-heure-reste', h.reste == null ? '' : String(h.reste));
    box.setAttribute('data-heure-file', h.file == null ? '' : String(h.file));
  }
  function rendreAutreOutil(r) {
    const box = document.getElementById('pratique-outil'); if (!box) return;
    const s = r && r.signe;
    box.hidden = !s;
    if (!s) return;
    box.innerHTML = `<b>${esc(T('a_titre'))}</b><p>${esc(T('a_texte', { n: s.n }))}</p><button type="button" class="contour" data-outil-vu>${esc(T('a_ok'))}</button>`;
    box.setAttribute('data-outil-n', String(s.n));
    const b = box.querySelector('[data-outil-vu]');
    if (b) b.addEventListener('click', async () => { b.disabled = true; await demander('autreOutilVu', { uid: s.uid }); box.hidden = true; });
  }
  function brancherDiagnostic() {
    const box = document.getElementById('pratique-diag'); if (!box || box.getAttribute('data-branche')) return;
    box.setAttribute('data-branche', '1');
    box.innerHTML = `<button type="button" class="contour" data-diag-apercu>${esc(T('d_bouton'))}</button><div data-diag-zone hidden><p>${esc(T('d_intro'))}</p><pre data-diag-corps tabindex="0"></pre><button type="button" class="plein" data-diag-envoyer>${esc(T('d_envoyer'))}</button></div><p data-diag-etat role="status"></p>`;
    const zone = box.querySelector('[data-diag-zone]'), corps = box.querySelector('[data-diag-corps]'), etat = box.querySelector('[data-diag-etat]');
    box.querySelector('[data-diag-apercu]').addEventListener('click', async (ev) => {
      const b = ev.currentTarget; b.disabled = true;   // `currentTarget` vaut null après un `await` : gardé avant
      const r = await demander('diagApercu', null, 10000);
      b.disabled = false;
      if (!r || !r.ok) { etat.textContent = T('d_ko'); return; }
      corps.textContent = JSON.stringify(r.corps, null, 2);
      zone.hidden = false; etat.textContent = '';
    });
    box.querySelector('[data-diag-envoyer]').addEventListener('click', async (ev) => {
      const b = ev.currentTarget; b.disabled = true;
      const r = await demander('diagEnvoyer', null, 15000);
      b.disabled = false;
      etat.textContent = r && r.ok ? T('d_fait') : r && r.code === 'trop' ? T('d_trop') : T('d_ko');
      etat.setAttribute('data-diag-issue', r && r.ok ? 'ok' : (r && r.code) || 'ko');
      if (r && r.ok) zone.hidden = true;
    });
  }
  async function charger() {
    const [p, h, a] = await Promise.all([demander('prete', null, 12000), demander('resteHeure', null, 8000), demander('autreOutil', null, 4000)]);
    rendrePrete(p); rendreHeure(h); rendreAutreOutil(a); brancherDiagnostic();
  }
  globalThis.VRM_PRATIQUE = { gestePoint, conseilNavigateur, phraseHeure, T, MOTS };
  // La carte du logo (`mode=carte`), la réparation et le paquet Kops seul gardent leur fenêtre telle quelle.
  let horsFenetre = false; try { horsFenetre = /[?&]mode=(carte|reparer)\b/.test(String(location.search || '')) || !!globalThis.VRM_KOPS_SEUL; } catch (_) {}
  if (horsFenetre) { try { const s0 = document.getElementById('pratique'); if (s0) s0.hidden = true; } catch (_) {} }
  if (!horsFenetre && typeof document !== 'undefined' && document.getElementById('pratique')) { charger(); setInterval(() => { if (!document.hidden) charger(); }, 30000); }
})();
