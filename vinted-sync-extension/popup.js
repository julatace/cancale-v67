// 5.406 : la feuille COMMUNE de l'extension (vrm-ui.js, chargé avant) sur la fenêtre
// (la carte du logo et la liste des comptes, qui chargent vrm-badge.js ici, s'en servent).
try { if (globalThis.VRM_UI) { globalThis.VRM_UI.monter(document.head); document.documentElement.classList.add('vu-racine'); } } catch (_) {}
// 5.594 (`accueiletat`) : la feuille de l'état en un coup d'œil (vrm-accueil.js, chargé avant).
try { if (globalThis.VRM_ACCUEIL) { const st = document.createElement('style'); st.textContent = globalThis.VRM_ACCUEIL.CSS; document.head.appendChild(st); } } catch (_) {}
// ════════════════════════════════════════════════════════════════════════════
//  popup.js — LA CONNEXION DE L'EXTENSION À VRM (refaite le 21 nov., 5.415.0)
//
//  Julien : « même l'extension, au moment de la connexion, ça doit s'améliorer,
//  ce n'est vraiment pas bien, le code est pourri ». Mesuré sur la 5.410.8 par
//  `scripts/bancs/connexion-extension.cjs` (vrai Chromium, vraie extension) :
//  deux champs et six choix à l'ouverture, aucun état lisible, « un instant »
//  affiché sans fin quand VRM ne répond pas, « Se déconnecter » défait en douce
//  par VRM ouvert, on restait sur VRM après la liaison, la fenêtre du menu
//  renvoyait sur VRM sans jamais dire quel compte était relié.
//
//  ⇒ UNE phrase d'état, UN bouton plein. Tout l'état vient d'UNE source :
//    `etatConnexion` du service worker (background.js), lui-même lu dans
//    `chrome.storage.local` (§4.9 : rien ne vit dans une variable de module) :
//      connecte · renouvellement · pause · attente · expiree · deconnecte.
//  Pas reliée : les DEUX chemins à égalité (Julien, 21 nov. : « on peut faire les deux ») :
//    1. ICI (le plein) : e-mail + mot de passe VRM — il part UNE fois au service
//       worker (`authLogin`), jamais gardé — ou Google / Discord (PKCE, `oauthDepart`) ;
//    2. « Relier par vrm.center » (contour, juste dessous) : la liaison existante,
//       sûre : VRM s'ouvre avec `lier-extension=<id>` ; l'app (connectée, ou après SA
//       connexion) demande un nonce à CETTE extension, fait fabriquer une session à elle
//       par le serveur et la lui ADRESSE (`externally_connectable`, ou le pont sur
//       Orion). Aucun jeton dans une adresse. Une fois reliée, on REVIENT sur l'onglet
//       du site d'où l'on est parti.
//
//  Trois façons d'arriver ici, le MÊME code :
//    · Orion (iPhone) : l'icône ouvre cette fenêtre (pas de menu) ;
//    · Chrome : clic droit sur l'icône → « État de l'extension » (`?mode=onglet&vue=etat&depuis=<onglet>`), connecté
//      seulement (5.460.1 : « Connexion à VRM » retirée ; pas connecté ⇒ le panneau, `versLePanneauOuCharger`) ;
//    · la carte du logo (`?mode=carte`, vrm-badge.js dans un cadre) et la
//      réparation d'un code périmé (`?mode=reparer`) — inchangées.
// ════════════════════════════════════════════════════════════════════════════
const Q = location.search || '';
const CARTE = /[?&]mode=carte\b/.test(Q);
const REPARER = /[?&]mode=reparer\b/.test(Q);
const FORCE = REPARER && /[?&]force=1\b/.test(Q);   // 5.371 : « Réparer » sur une extension muette
const ONGLET = /[?&]mode=onglet\b/.test(Q);
const VUE_ETAT = /[?&]vue=etat\b/.test(Q);
const DEPUIS = (() => { const m = /[?&]depuis=(\d{1,15})\b/.exec(Q); const n = m ? Number(m[1]) : NaN; return Number.isSafeInteger(n) ? n : null; })();
const APP = 'https://vrm.center';
if (CARTE) { document.body.classList.add('carte'); document.documentElement.classList.add('carte'); }
if (ONGLET) document.body.classList.add('onglet');

// 5.351 : la teinte CHOISIE dans VRM (recopiée par le pont dans `vrmApparence`) passe avant le système.
function poserTeinte(m) {
  let t = '';
  if (m === 'sombre' || m === 'clair') t = m;
  else if (m === 'soir') { const h = new Date().getHours(); t = h >= 19 || h < 7 ? 'sombre' : 'clair'; }
  if (t) document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
}
try { chrome.storage.local.get('vrmApparence', (g) => { try { if (chrome.runtime.lastError) return; } catch (_) { return; } poserTeinte(g && g.vrmApparence); }); } catch (_) {}

// Un texte saisi n'entre jamais dans du HTML sans être échappé ; nos gabarits passent par DOMParser.
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 28 déc. (v18-stable, <rendu-garde-regle> de vrm-badge.js, même code) : chaque rendu de la fenêtre REMPLAÇAIT tous ses éléments
//    (à chaque lot capté, l'accueil était recréé : le bouton sous le doigt aussi). Le nouveau rendu est RÉCONCILIÉ avec l'ancien :
//    un élément de même place ou de même identité est gardé (attributs, texte et valeur de champ du nouveau rendu ; ses écouteurs
//    et ses marques retirés, comme un élément neuf — le code qui suit le rendu les repose).
const SUIVI = globalThis.__vrmEcouteurs || (globalThis.__vrmEcouteurs = (() => {
  const w = new WeakMap(), P = EventTarget.prototype, aj = P.addEventListener, re = P.removeEventListener;
  const capt = (o) => !!(o === true || (o && typeof o === 'object' && o.capture));
  P.addEventListener = function (t, f, o) { try { if (f && this instanceof Element) { let l = w.get(this); if (!l) w.set(this, l = []); l.push([t, f, o]); } } catch (_) {} return aj.call(this, t, f, o); };
  P.removeEventListener = function (t, f, o) { try { const l = this instanceof Element ? w.get(this) : null; if (l) { const i = l.findIndex((x) => x[0] === t && x[1] === f && capt(x[2]) === capt(o)); if (i >= 0) l.splice(i, 1); } } catch (_) {} return re.call(this, t, f, o); };
  return { vider(el) { const l = w.get(el); if (l) { w.delete(el); for (const [t, f, o] of l) { try { re.call(el, t, f, o); } catch (_) {} } } for (const k of Object.keys(el)) { try { delete el[k]; } catch (_) {} } } };
})());
const CLES_RENDU = ['id', 'data-corps-page', 'data-annonce', 'data-vente', 'data-conv', 'data-conv-b', 'data-fiche', 'data-fiche-b', 'data-onglet-b', 'data-notif', 'data-auto-choix', 'data-auto-carte', 'data-achat', 'data-tx', 'data-item', 'data-cle', 'data-k'];
const cleRendu = (n) => {
  if (n.nodeType !== 1) return '';
  for (const a of CLES_RENDU) { const v = n.getAttribute(a); if (v != null && v !== '') return n.nodeName + '|' + a + '=' + v; }
  return '';
};
const sorteRendu = (n) => n.nodeType === 1 ? n.nodeName + '|' + (n.namespaceURI || '') : '#' + n.nodeType;
function attributsRendu(a, b) {
  for (const x of Array.from(a.attributes)) if (!(x.namespaceURI ? b.hasAttributeNS(x.namespaceURI, x.localName) : b.hasAttribute(x.name))) { if (x.namespaceURI) a.removeAttributeNS(x.namespaceURI, x.localName); else a.removeAttribute(x.name); }
  for (const x of Array.from(b.attributes)) {
    const v = x.namespaceURI ? a.getAttributeNS(x.namespaceURI, x.localName) : a.getAttribute(x.name);
    if (v !== x.value) { if (x.namespaceURI) a.setAttributeNS(x.namespaceURI, x.name, x.value); else a.setAttribute(x.name, x.value); }
  }
}
function noeudRendu(a, b, neufs) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  SUIVI.vider(a);   // comme un élément neuf : le code du rendu repose ses écouteurs
  attributsRendu(a, b);
  if (a.nodeName === 'TEXTAREA') { const t = b.textContent; if (a.textContent !== t) a.textContent = t; if (a.value !== t) a.value = t; return; }
  enfantsRendu(a, b, neufs);
  // La valeur d'un champ gardé est celle du rendu (comme un champ neuf) : jamais une valeur d'un rendu précédent.
  if (a.nodeName === 'INPUT') {
    const ty = String(a.type || '').toLowerCase();
    if (ty === 'checkbox' || ty === 'radio') { const c = a.hasAttribute('checked'); if (a.checked !== c) a.checked = c; }
    else if (ty !== 'file') { const v = a.getAttribute('value') || ''; if (a.value !== v) a.value = v; }
  } else if (a.nodeName === 'SELECT') {
    const o = Array.from(a.options);
    if (a.multiple) for (const x of o) { const c = x.hasAttribute('selected'); if (x.selected !== c) x.selected = c; }
    else { let i = -1; o.forEach((x, k) => { if (x.hasAttribute('selected')) i = k; }); if (i < 0 && o.length && !(a.size > 1)) i = 0; if (a.selectedIndex !== i) a.selectedIndex = i; }
  }
}
function enfantsRendu(a, b, neufs) {
  const parCle = new Map(), libres = new Map();
  const range = (m, k, n) => { const l = m.get(k); if (l) l.push(n); else m.set(k, [n]); };
  for (const n of Array.from(a.childNodes)) { const k = cleRendu(n); if (k) range(parCle, k, n); else range(libres, sorteRendu(n), n); }
  const voulu = [];
  for (const n of Array.from(b.childNodes)) {
    const k = cleRendu(n), l = k ? parCle.get(k) : libres.get(sorteRendu(n));
    const m = l && l.length ? l.shift() : null;
    if (m) { noeudRendu(m, n, neufs); voulu.push(m); } else { voulu.push(n); neufs.push(n); }
  }
  for (let i = 0; i < voulu.length; i++) { const c = a.childNodes[i]; if (c !== voulu[i]) a.insertBefore(voulu[i], c || null); }
  while (a.childNodes.length > voulu.length) a.removeChild(a.lastChild);
}
const poserHtml = (el, html) => { const d = new DOMParser().parseFromString('<body>' + String(html) + '</body>', 'text/html'); enfantsRendu(el, d.body, []); };
// (28 déc., v18-boutons) <clic-garde-regle> Une relecture venue d'ailleurs (une capture de Vinted, la session) redessine la fenêtre ;
//    tombée entre l'appui et le relâché, elle faisait disparaître le bouton enfoncé et le clic était perdu. Elle attend le relâché
//    (1,5 s au plus) ; un clic, lui, rend tout de suite.
let appuiF = false, appuiFMinut = null; const apresAppuiF = [];
const relacherF = () => { if (!appuiF) return; appuiF = false; clearTimeout(appuiFMinut); setTimeout(() => { while (apresAppuiF.length && !appuiF) { try { apresAppuiF.shift()(); } catch (_) {} } }, 0); };
try {
  document.addEventListener('pointerdown', (ev) => { if (ev.button > 0) return; const c = ev.target && ev.target.closest ? ev.target.closest('button, a[href], summary, label, [role=button], input[type=checkbox], input[type=radio]') : null; if (!c) return; appuiF = true; clearTimeout(appuiFMinut); appuiFMinut = setTimeout(relacherF, 1500); }, true);
  for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, relacherF, true);
  window.addEventListener('blur', relacherF);
} catch (_) {}
// (28 déc., v18-boutons) <double-envoi-regle> UN double clic = UN geste : le second clic (`detail` ≥ 2) est arrêté avant
//    tout gestionnaire (il retombait sur le bouton redessiné : « Se connecter », « Réessayer » partaient deux fois). Cases et champs libres.
function vrmDoubleEnvoiF(ev) { if (!ev || !(ev.detail >= 2) || !ev.isTrusted) return false; const t = ev.target && ev.target.closest ? ev.target : null; return !!(t && !t.closest('[data-repete], input, select, textarea, label')); }
try { document.addEventListener('click', (ev) => { if (!vrmDoubleEnvoiF(ev)) return; ev.stopImmediatePropagation(); ev.preventDefault(); }, true); } catch (_) {}
const quandRelache = (fn) => { if (!appuiF) { fn(); return; } if (!apresAppuiF.includes(fn)) apresAppuiF.push(fn); };

// ── LES MOTS (fr, en, es, it, de — la langue du navigateur, comme vrm-ui.js) ──
// 7 déc. (« fait une intermediaire ») : la PETITE (« VRM Kops », paquet-kops.js posé avant ce script par
// scripts/zip-extension.cjs) — la MÊME fenêtre de connexion ; connectée, la carte de la lecture de ses comptes d'achat
// (qui lit, le mode, « Tout lire ») au lieu du panneau Vinted, qu'elle n'a pas.
const PETITE = !!globalThis.VRM_KOPS_SEUL;
const MOTS = {
  // (29 déc.) L'autorisation des sites des transporteurs (avant : en français seul, au moment où il faut comprendre ce qu'on accorde).
  tp_texte: { fr: 'Pour lire le suivi de tes colis sur les sites des transporteurs (Mondial Relay, Chronopost, Vinted Go), ce navigateur doit d’abord l’autoriser. VRM n’y lit que le statut des colis que tu attends.', en: 'To read your parcels’ tracking on the carriers’ sites (Mondial Relay, Chronopost, Vinted Go), this browser must allow it first. VRM only reads the status of the parcels you are expecting.', es: 'Para leer el seguimiento de tus paquetes en las webs de los transportistas (Mondial Relay, Chronopost, Vinted Go), este navegador debe autorizarlo primero. VRM solo lee el estado de los paquetes que esperas.', it: 'Per leggere il tracciamento dei tuoi pacchi sui siti dei corrieri (Mondial Relay, Chronopost, Vinted Go), questo browser deve prima autorizzarlo. VRM legge solo lo stato dei pacchi che aspetti.', de: 'Um die Sendungsverfolgung deiner Pakete auf den Seiten der Versanddienste (Mondial Relay, Chronopost, Vinted Go) zu lesen, muss dieser Browser es zuerst erlauben. VRM liest dort nur den Status der Pakete, die du erwartest.' },
  tp_bouton: { fr: 'Autoriser VRM à lire le suivi des transporteurs', en: 'Allow VRM to read carrier tracking', es: 'Permitir a VRM leer el seguimiento de los transportistas', it: 'Consenti a VRM di leggere il tracciamento dei corrieri', de: 'VRM erlauben, die Sendungsverfolgung zu lesen' },
  tp_ok: { fr: 'C’est autorisé : l’extension peut maintenant lire le suivi de tes colis sur ces sites.', en: 'Allowed: the extension can now read your parcels’ tracking on these sites.', es: 'Autorizado: la extensión ya puede leer el seguimiento de tus paquetes en estas webs.', it: 'Autorizzato: l’estensione ora può leggere il tracciamento dei tuoi pacchi su questi siti.', de: 'Erlaubt: Die Erweiterung kann jetzt die Sendungsverfolgung deiner Pakete auf diesen Seiten lesen.' },
  tp_refus: { fr: 'Ce n’est pas autorisé : rien n’est lu sur ces sites depuis ce navigateur. VRM lit ce qu’il peut de son côté.', en: 'Not allowed: nothing is read on these sites from this browser. VRM reads what it can on its side.', es: 'No autorizado: no se lee nada en estas webs desde este navegador. VRM lee lo que puede por su parte.', it: 'Non autorizzato: da questo browser non viene letto nulla su questi siti. VRM legge ciò che può dal suo lato.', de: 'Nicht erlaubt: Von diesem Browser wird auf diesen Seiten nichts gelesen. VRM liest, was es selbst kann.' },
  // 5.584 (`bilanlecture`) : le dernier « Ajouté à VRM » par source (lecture seule).
  bl_titre: { fr: 'Ajouté à VRM', en: 'Added to VRM', es: 'Añadido a VRM', it: 'Aggiunto a VRM', de: 'Zu VRM hinzugefügt' },
  bl_ligne: { fr: '{n} nouveaux · {m} mis à jour', en: '{n} new · {m} updated', es: '{n} nuevos · {m} actualizados', it: '{n} nuovi · {m} aggiornati', de: '{n} neu · {m} aktualisiert' },
  bl_anom: { fr: '{n} anomalies', en: '{n} anomalies', es: '{n} anomalías', it: '{n} anomalie', de: '{n} Auffälligkeiten' },
  bl_anom1: { fr: '1 anomalie', en: '1 anomaly', es: '1 anomalía', it: '1 anomalia', de: '1 Auffälligkeit' },
  bl_premiere: { fr: '— première lecture ici', en: '— first read here', es: '— primera lectura aquí', it: '— prima lettura qui', de: '— erste Abfrage hier' },
  bl_pas_su: { fr: '— rien d’écrit', en: '— nothing written', es: '— nada escrito', it: '— niente scritto', de: '— nichts geschrieben' },
  kp_titre: { fr: 'Tes comptes d’achat', en: 'Your buying accounts', es: 'Tus cuentas de compra', it: 'I tuoi account di acquisto', de: 'Deine Einkaufskonten' },
  kp_moi: { fr: 'Cette extension lit', en: 'This extension is reading', es: 'Esta extensión lee', it: 'Questa estensione legge', de: 'Diese Erweiterung liest' },
  kp_autre: { fr: 'L’autre extension VRM lit · celle-ci attend', en: 'The other VRM extension is reading · this one waits', es: 'La otra extensión VRM lee · esta espera', it: 'L’altra estensione VRM legge · questa attende', de: 'Die andere VRM-Erweiterung liest · diese wartet' },
  kp_personne: { fr: 'Personne ne lit pour l’instant', en: 'Nobody is reading right now', es: 'Nadie lee por ahora', it: 'Nessuno legge per ora', de: 'Gerade liest niemand' },
  kp_n: { fr: '{a} achat(s) · {c} compte(s)', en: '{a} purchase(s) · {c} account(s)', es: '{a} compra(s) · {c} cuenta(s)', it: '{a} acquisto/i · {c} account', de: '{a} Kauf/Käufe · {c} Konto/Konten' },
  kp_lecture: { fr: 'Lecture en cours · {l} commande(s)', en: 'Reading · {l} order(s)', es: 'Leyendo · {l} pedido(s)', it: 'Lettura in corso · {l} ordine/i', de: 'Liest gerade · {l} Bestellung(en)' },
  kp_deco: { fr: 'Déconnecté de l’outil : reconnecte-toi', en: 'Signed out of the tool: sign in again', es: 'Sesión cerrada en la herramienta: vuelve a entrar', it: 'Disconnesso dallo strumento: riaccedi', de: 'Im Tool abgemeldet: melde dich wieder an' },
  kp_tout: { fr: 'Tout lire', en: 'Read everything', es: 'Leer todo', it: 'Leggi tutto', de: 'Alles lesen' },
  kp_auto: { fr: 'Automatique', en: 'Automatic', es: 'Automática', it: 'Automatica', de: 'Automatisch' },
  kp_ouverture: { fr: 'Quand je l’ouvre', en: 'When I open it', es: 'Cuando la abro', it: 'Quando lo apro', de: 'Wenn ich es öffne' },
  kp_eteint: { fr: 'Éteint', en: 'Off', es: 'Apagado', it: 'Spento', de: 'Aus' },
  kp_pas_su: { fr: 'État pas lu : rouvre cette fenêtre', en: 'State not read: reopen this window', es: 'Estado no leído: vuelve a abrir esta ventana', it: 'Stato non letto: riapri questa finestra', de: 'Status nicht gelesen: öffne dieses Fenster erneut' },
  // 5.453 (25 nov., Julien : « améliore la page de connexion ») : pas encore reliée = UNE ligne courte sous « Connecte VRM ».
  p_deconnecte: { fr: 'Ton compte VRM, pas Vinted.', en: 'Your VRM account, not Vinted.', es: 'Tu cuenta VRM, no Vinted.', it: 'Il tuo account VRM, non Vinted.', de: 'Dein VRM-Konto, nicht Vinted.' },
  // 5.594 (10 déc., « Extension magnifique ») : la page de connexion dit en UNE phrase à quoi sert l'extension, UN bouton.
  cx6_phrase: { fr: "Connecte l’extension à ton compte VRM.", en: 'Connect the extension to your VRM account.', es: 'Conecta la extensión a tu cuenta VRM.', it: 'Collega l’estensione al tuo account VRM.', de: 'Verbinde die Erweiterung mit deinem VRM-Konto.' },
  // 29 déc. (revue) : le diagnostic des favoris (popup.html, parcours-popup.js) dans les 5 langues.
  pd_details: { fr: 'Détails', en: 'Details', es: 'Detalles', it: 'Dettagli', de: 'Details' },
  pd_titre: { fr: 'Diagnostic des favoris', en: 'Favourites diagnostic', es: 'Diagnóstico de favoritos', it: 'Diagnostica dei preferiti', de: 'Favoriten-Diagnose' },
  pd_p1: { fr: 'Enregistre ton parcours : cloche → notification → conversation. Aucun clic automatique, aucune saisie ni contenu de message enregistré.', en: 'Record your path: bell → notification → conversation. No automatic click, no typing and no message content recorded.', es: 'Graba tu recorrido: campana → notificación → conversación. Ningún clic automático, ni texto escrito ni contenido de mensaje grabado.', it: 'Registra il tuo percorso: campanella → notifica → conversazione. Nessun clic automatico, nessuna digitazione né contenuto dei messaggi registrato.', de: 'Zeichne deinen Weg auf: Glocke → Benachrichtigung → Unterhaltung. Kein automatischer Klick, keine Eingabe und kein Nachrichteninhalt wird gespeichert.' },
  pd_p2: { fr: 'Un seul onglet Vinted, trois minutes maximum. Rapport local, effaçable, sans envoi à VRM. Le rapport expire 30 minutes après le démarrage, à la prochaine consultation.', en: 'One Vinted tab only, three minutes at most. Local report, erasable, never sent to VRM. The report expires 30 minutes after the start, at the next look.', es: 'Una sola pestaña de Vinted, tres minutos como máximo. Informe local, borrable, sin envío a VRM. El informe caduca 30 minutos después del inicio, en la siguiente consulta.', it: 'Una sola scheda Vinted, tre minuti al massimo. Rapporto locale, cancellabile, mai inviato a VRM. Il rapporto scade 30 minuti dopo l’avvio, alla consultazione successiva.', de: 'Nur ein Vinted-Tab, höchstens drei Minuten. Lokaler, löschbarer Bericht, nie an VRM gesendet. Der Bericht verfällt 30 Minuten nach dem Start, beim nächsten Aufruf.' },
  pd_demarrer: { fr: 'Enregistrer le parcours', en: 'Record the path', es: 'Grabar el recorrido', it: 'Registra il percorso', de: 'Weg aufzeichnen' },
  pd_arreter: { fr: 'Arrêter et voir le rapport', en: 'Stop and see the report', es: 'Detener y ver el informe', it: 'Ferma e vedi il rapporto', de: 'Stoppen und Bericht ansehen' },
  pd_label: { fr: 'Rapport à consulter avant partage', en: 'Report to read before sharing', es: 'Informe para leer antes de compartir', it: 'Rapporto da leggere prima di condividerlo', de: 'Bericht vor dem Teilen lesen' },
  pd_aria: { fr: 'Rapport du parcours Vinted', en: 'Vinted path report', es: 'Informe del recorrido de Vinted', it: 'Rapporto del percorso Vinted', de: 'Bericht des Vinted-Wegs' },
  pd_copier: { fr: 'Copier le rapport', en: 'Copy the report', es: 'Copiar el informe', it: 'Copia il rapporto', de: 'Bericht kopieren' },
  pd_effacer: { fr: 'Effacer le rapport', en: 'Erase the report', es: 'Borrar el informe', it: 'Cancella il rapporto', de: 'Bericht löschen' },
  pd_en_cours: { fr: 'Enregistrement en cours. Ferme cette fenêtre et ouvre la cloche puis le favori sur Vinted.', en: 'Recording. Close this window, then open the bell and the favourite on Vinted.', es: 'Grabación en curso. Cierra esta ventana y abre la campana y luego el favorito en Vinted.', it: 'Registrazione in corso. Chiudi questa finestra e apri la campanella, poi il preferito su Vinted.', de: 'Aufzeichnung läuft. Schließe dieses Fenster und öffne auf Vinted die Glocke, dann den Favoriten.' },
  pd_arrete: { fr: 'Enregistrement arrêté · {n} étapes. Lis le rapport avant de le copier.', en: 'Recording stopped · {n} steps. Read the report before copying it.', es: 'Grabación detenida · {n} pasos. Lee el informe antes de copiarlo.', it: 'Registrazione fermata · {n} passaggi. Leggi il rapporto prima di copiarlo.', de: 'Aufzeichnung gestoppt · {n} Schritte. Lies den Bericht, bevor du ihn kopierst.' },
  pd_ouvre: { fr: 'Ouvre Vinted dans l’onglet actif, puis démarre.', en: 'Open Vinted in the active tab, then start.', es: 'Abre Vinted en la pestaña activa y luego empieza.', it: 'Apri Vinted nella scheda attiva, poi avvia.', de: 'Öffne Vinted im aktiven Tab und starte dann.' },
  pd_muet: { fr: 'L’extension n’a pas répondu. Aucun démarrage confirmé.', en: 'The extension did not answer. No start confirmed.', es: 'La extensión no respondió. Ningún inicio confirmado.', it: 'L’estensione non ha risposto. Nessun avvio confermato.', de: 'Die Erweiterung hat nicht geantwortet. Kein Start bestätigt.' },
  pd_indispo: { fr: 'Le rapport local est indisponible.', en: 'The local report is unavailable.', es: 'El informe local no está disponible.', it: 'Il rapporto locale non è disponibile.', de: 'Der lokale Bericht ist nicht verfügbar.' },
  pd_navigateur: { fr: 'Ce navigateur ne permet pas cette commande.', en: 'This browser does not allow this command.', es: 'Este navegador no permite este comando.', it: 'Questo browser non consente questo comando.', de: 'Dieser Browser erlaubt diesen Befehl nicht.' },
  pd_verif: { fr: 'Vérification…', en: 'Checking…', es: 'Comprobando…', it: 'Verifica…', de: 'Wird geprüft…' },
  pd_pas_confirme: { fr: 'Le rapport local n’a pas pu être confirmé.', en: 'The local report could not be confirmed.', es: 'No se pudo confirmar el informe local.', it: 'Non è stato possibile confermare il rapporto locale.', de: 'Der lokale Bericht konnte nicht bestätigt werden.' },
  pd_copie: { fr: 'Rapport copié. Tu peux le partager avec l’assistance VRM.', en: 'Report copied. You can share it with VRM support.', es: 'Informe copiado. Puedes compartirlo con el soporte de VRM.', it: 'Rapporto copiato. Puoi condividerlo con l’assistenza VRM.', de: 'Bericht kopiert. Du kannst ihn mit dem VRM-Support teilen.' },
  pd_selectionne: { fr: 'Sélectionne puis copie le rapport ci-dessous.', en: 'Select, then copy the report below.', es: 'Selecciona y copia el informe de abajo.', it: 'Seleziona e copia il rapporto qui sotto.', de: 'Markiere den Bericht unten und kopiere ihn.' },
  cx6_bouton: { fr: 'Se connecter avec VRM', en: 'Sign in with VRM', es: 'Conectarse con VRM', it: 'Accedi con VRM', de: 'Mit VRM anmelden' },
  cx6_email: { fr: 'Me connecter avec mon e-mail', en: 'Sign in with my e-mail', es: 'Conectarme con mi correo', it: 'Accedi con la mia e-mail', de: 'Mit meiner E-Mail anmelden' },
  cx6_pas_connecte: { fr: 'Pas connecté', en: 'Not connected', es: 'No conectado', it: 'Non connesso', de: 'Nicht verbunden' },
  cx6_attente: { fr: 'En attente de VRM…', en: 'Waiting for VRM…', es: 'Esperando a VRM…', it: 'In attesa di VRM…', de: 'Warte auf VRM…' },
  cx6_connecte: { fr: 'Connecté', en: 'Connected', es: 'Conectado', it: 'Connesso', de: 'Verbunden' },
  cx_titre: { fr: 'Connecte VRM', en: 'Connect VRM', es: 'Conecta VRM', it: 'Collega VRM', de: 'VRM verbinden' },   // 12 déc. : le même titre que le panneau
  cx_sert: { fr: 'Envoie tes ventes, achats et messages à VRM.', en: 'Sends your sales, purchases and messages to VRM.', es: 'Envía tus ventas, compras y mensajes a VRM.', it: 'Invia vendite, acquisti e messaggi a VRM.', de: 'Sendet Verkäufe, Käufe und Nachrichten an VRM.' },
  cx_bouton: { fr: 'Se connecter avec VRM', en: 'Sign in with VRM', es: 'Conectarse con VRM', it: 'Accedi con VRM', de: 'Mit VRM anmelden' },
  cx_pied: { fr: 'VRM s’ouvre dans un onglet.', en: 'VRM opens in a tab.', es: 'VRM se abre en una pestaña.', it: 'VRM si apre in una scheda.', de: 'VRM öffnet sich in einem Tab.' },
  cx_autre: { fr: 'Me connecter ici avec mon e-mail', en: 'Sign in here with my e-mail', es: 'Conectarme aquí con mi correo', it: 'Accedi qui con la mia e-mail', de: 'Hier mit meiner E-Mail anmelden' },
  cx_attente_t: { fr: 'Connexion en cours…', en: 'Signing in…', es: 'Conectando…', it: 'Accesso in corso…', de: 'Anmeldung läuft…' },
  cx_reussi: { fr: 'C’est relié', en: 'Linked', es: 'Vinculado', it: 'Collegato', de: 'Verbunden' },
  cx_reussi_s: { fr: 'Tes données partent vers VRM.', en: 'Your data now goes to VRM.', es: 'Tus datos van a VRM.', it: 'I tuoi dati vanno a VRM.', de: 'Deine Daten gehen an VRM.' },
  cx_echec: { fr: 'Pas abouti : réessaie.', en: 'Did not go through: try again.', es: 'No se completó: reinténtalo.', it: 'Non riuscito: riprova.', de: 'Nicht geklappt: erneut versuchen.' },
  t_connecte: { fr: 'Connecte VRM', en: 'Connect VRM', es: 'Conecta VRM', it: 'Collega VRM', de: 'VRM verbinden' },
  sep_ou: { fr: 'ou', en: 'or', es: 'o', it: 'oppure', de: 'oder' },
  b_voir: { fr: 'Afficher le mot de passe', en: 'Show password', es: 'Mostrar la contraseña', it: 'Mostra la password', de: 'Passwort anzeigen' },
  b_cacher: { fr: 'Masquer le mot de passe', en: 'Hide password', es: 'Ocultar la contraseña', it: 'Nascondi la password', de: 'Passwort verbergen' },
  p_voulue: { fr: 'Tu as déconnecté l’extension de VRM.', en: 'You disconnected the extension from VRM.', es: 'Has desconectado la extensión de VRM.', it: 'Hai scollegato l’estensione da VRM.', de: 'Du hast die Erweiterung von VRM getrennt.' },
  p_avorte: { fr: 'La connexion n’a pas abouti.', en: 'The connection did not go through.', es: 'La conexión no se completó.', it: 'La connessione non è andata a buon fine.', de: 'Die Verbindung kam nicht zustande.' },
  b_connecter: { fr: 'Se connecter', en: 'Sign in', es: 'Conectarse', it: 'Accedi', de: 'Anmelden' },
  p_expiree: { fr: 'Ta session VRM a expiré.', en: 'Your VRM session has expired.', es: 'Tu sesión de VRM ha caducado.', it: 'La tua sessione VRM è scaduta.', de: 'Deine VRM-Sitzung ist abgelaufen.' },
  p_attente: { fr: 'VRM est ouvert : connecte-toi dans l’onglet VRM, l’extension se relie toute seule.', en: 'VRM is open: sign in in the VRM tab, the extension links itself.', es: 'VRM está abierto: inicia sesión en la pestaña de VRM, la extensión se vincula sola.', it: 'VRM è aperto: accedi nella scheda VRM, l’estensione si collega da sola.', de: 'VRM ist geöffnet: melde dich im VRM-Tab an, die Erweiterung verbindet sich selbst.' },
  pied_attente: { fr: 'J’attends jusqu’à {h}.', en: 'Waiting until {h}.', es: 'Espero hasta las {h}.', it: 'Attendo fino alle {h}.', de: 'Ich warte bis {h}.' },
  b_rouvrir: { fr: 'Revenir sur VRM', en: 'Back to VRM', es: 'Volver a VRM', it: 'Torna su VRM', de: 'Zurück zu VRM' },
  l_annuler: { fr: 'Annuler', en: 'Cancel', es: 'Cancelar', it: 'Annulla', de: 'Abbrechen' },
  p_connecte: { fr: 'Connecté à VRM', en: 'Connected to VRM', es: 'Conectado a VRM', it: 'Connesso a VRM', de: 'Mit VRM verbunden' },
  r_compte: { fr: 'Compte VRM', en: 'VRM account', es: 'Cuenta VRM', it: 'Account VRM', de: 'VRM-Konto' },
  r_vinted: { fr: 'Vinted', en: 'Vinted', es: 'Vinted', it: 'Vinted', de: 'Vinted' },
  v_vinted_aucun: { fr: 'pas connecté ici', en: 'not signed in here', es: 'sin sesión aquí', it: 'non connesso qui', de: 'hier nicht angemeldet' },
  v_vinted_sans_nom: { fr: 'compte n° {n}', en: 'account no. {n}', es: 'cuenta n.º {n}', it: 'account n. {n}', de: 'Konto Nr. {n}' },
  b_ouvrir: { fr: 'Ouvrir VRM', en: 'Open VRM', es: 'Abrir VRM', it: 'Apri VRM', de: 'VRM öffnen' },
  l_deconnecter: { fr: 'Se déconnecter', en: 'Sign out', es: 'Cerrar sesión', it: 'Esci', de: 'Abmelden' },
  p_renouv: { fr: 'Connecté à VRM · session en cours de renouvellement…', en: 'Connected to VRM · renewing the session…', es: 'Conectado a VRM · renovando la sesión…', it: 'Connesso a VRM · rinnovo della sessione…', de: 'Mit VRM verbunden · Sitzung wird erneuert…' },
  p_pause: { fr: 'VRM ne répond pas pour l’instant. L’extension réessaie toute seule à {h} ; rien n’est perdu.', en: 'VRM is not responding right now. The extension retries by itself at {h}; nothing is lost.', es: 'VRM no responde por ahora. La extensión lo reintenta sola a las {h}; no se pierde nada.', it: 'VRM non risponde al momento. L’estensione riprova da sola alle {h}; non si perde nulla.', de: 'VRM antwortet gerade nicht. Die Erweiterung versucht es um {h} selbst erneut; nichts geht verloren.' },
  p_pause_sans: { fr: 'VRM ne répond pas pour l’instant. L’extension réessaie toute seule ; rien n’est perdu.', en: 'VRM is not responding right now. The extension retries by itself; nothing is lost.', es: 'VRM no responde por ahora. La extensión lo reintenta sola; no se pierde nada.', it: 'VRM non risponde al momento. L’estensione riprova da sola; non si perde nulla.', de: 'VRM antwortet gerade nicht. Die Erweiterung versucht es selbst erneut; nichts geht verloren.' },
  b_reessayer: { fr: 'Réessayer maintenant', en: 'Try again now', es: 'Reintentar ahora', it: 'Riprova ora', de: 'Jetzt erneut versuchen' },
  p_ouvre: { fr: 'J’ouvre VRM…', en: 'Opening VRM…', es: 'Abriendo VRM…', it: 'Apro VRM…', de: 'VRM wird geöffnet…' },
  p_muet: { fr: 'L’extension ne répond pas : ouvre chrome://extensions, clique ⟳ sur VRM, puis rouvre cette fenêtre.', en: 'The extension is not responding: open chrome://extensions, click ⟳ on VRM, then reopen this window.', es: 'La extensión no responde: abre chrome://extensions, pulsa ⟳ en VRM y vuelve a abrir esta ventana.', it: 'L’estensione non risponde: apri chrome://extensions, clicca ⟳ su VRM e riapri questa finestra.', de: 'Die Erweiterung antwortet nicht: öffne chrome://extensions, klicke bei VRM auf ⟳ und öffne dieses Fenster erneut.' },
  p_pays_hors: { fr: '{pays} n’est pas pris en charge (autre monnaie que l’euro) : rien n’est lu ici.', en: '{pays} isn’t supported (a currency other than the euro): nothing is read here.', es: '{pays} no es compatible (otra moneda que el euro): aquí no se lee nada.', it: '{pays} non è supportato (una valuta diversa dall’euro): qui non si legge nulla.', de: '{pays} wird nicht unterstützt (andere Währung als der Euro): hier wird nichts gelesen.' },
  p_ancien: { fr: 'L’extension de ce navigateur tourne encore sur son ancien code : ouvre chrome://extensions et clique ⟳ sur VRM.', en: 'The extension in this browser still runs its old code: open chrome://extensions and click ⟳ on VRM.', es: 'La extensión de este navegador aún ejecuta su código antiguo: abre chrome://extensions y pulsa ⟳ en VRM.', it: 'L’estensione di questo browser usa ancora il vecchio codice: apri chrome://extensions e clicca ⟳ su VRM.', de: 'Die Erweiterung in diesem Browser läuft noch mit altem Code: öffne chrome://extensions und klicke bei VRM auf ⟳.' },
  l_mdp: { fr: 'Me connecter ici, sans ouvrir VRM', en: 'Sign in here, without opening VRM', es: 'Conectarme aquí, sin abrir VRM', it: 'Accedi qui, senza aprire VRM', de: 'Hier anmelden, ohne VRM zu öffnen' },
  b_fourn: { fr: 'Continuer avec {f}', en: 'Continue with {f}', es: 'Continuar con {f}', it: 'Continua con {f}', de: 'Weiter mit {f}' },
  p_fourn: { fr: '{f} s’ouvre dans un nouvel onglet. Connecte-toi : l’onglet se ferme tout seul et l’extension est reliée.', en: '{f} opens in a new tab. Sign in: the tab closes by itself and the extension is linked.', es: '{f} se abre en una pestaña nueva. Inicia sesión: la pestaña se cierra sola y la extensión queda vinculada.', it: '{f} si apre in una nuova scheda. Accedi: la scheda si chiude da sola e l’estensione è collegata.', de: '{f} öffnet sich in einem neuen Tab. Melde dich an: Der Tab schließt sich selbst und die Erweiterung ist verbunden.' },
  e_fourn: { fr: 'La connexion n’a pas pu démarrer. Réessaie, ou touche « Se connecter avec VRM ».', en: 'The sign-in could not start. Try again, or tap “Sign in with VRM”.', es: 'No se pudo iniciar la conexión. Reinténtalo, o toca «Conectarse con VRM».', it: 'Impossibile avviare l’accesso. Riprova, oppure tocca «Accedi con VRM».', de: 'Die Anmeldung konnte nicht starten. Versuche es erneut oder tippe auf „Mit VRM anmelden“.' },
  ou: { fr: 'Ou ici, avec :', en: 'Or here, with:', es: 'O aquí, con:', it: 'Oppure qui, con:', de: 'Oder hier, mit:' },
  g_mdp: { fr: 'Ton compte VRM, pas Vinted.', en: 'Your VRM account, not Vinted.', es: 'Tu cuenta VRM, no Vinted.', it: 'Il tuo account VRM, non Vinted.', de: 'Dein VRM-Konto, nicht Vinted.' },
  ph_mail: { fr: 'E-mail du compte VRM', en: 'VRM account e-mail', es: 'Correo de la cuenta VRM', it: 'E-mail dell’account VRM', de: 'E-Mail des VRM-Kontos' },
  ph_pw: { fr: 'Mot de passe VRM', en: 'VRM password', es: 'Contraseña de VRM', it: 'Password VRM', de: 'VRM-Passwort' },
  b_me_connecter: { fr: 'Me connecter', en: 'Sign me in', es: 'Iniciar sesión', it: 'Accedi', de: 'Anmelden' },
  b_connexion_cours: { fr: 'Connexion…', en: 'Signing in…', es: 'Conectando…', it: 'Accesso…', de: 'Anmeldung…' },
  l_oubli: { fr: 'Mot de passe oublié ?', en: 'Forgot password?', es: '¿Olvidaste la contraseña?', it: 'Password dimenticata?', de: 'Passwort vergessen?' },
  b_panneau: { fr: 'Ouvrir le panneau', en: 'Open the panel', es: 'Abrir el panel', it: 'Apri il pannello', de: 'Panel öffnen' },
  b_relier: { fr: 'Relier par vrm.center', en: 'Link through vrm.center', es: 'Vincular con vrm.center', it: 'Collega tramite vrm.center', de: 'Über vrm.center verbinden' },
  pied_relier: { fr: 'Déjà connecté sur vrm.center ? VRM s’ouvre, l’extension se relie seule et tu reviens sur Vinted.', en: 'Already signed in on vrm.center? VRM opens, the extension links itself and you come back to Vinted.', es: '¿Ya conectado en vrm.center? VRM se abre, la extensión se vincula sola y vuelves a Vinted.', it: 'Già connesso su vrm.center? Si apre VRM, l’estensione si collega da sola e torni su Vinted.', de: 'Schon auf vrm.center angemeldet? VRM öffnet sich, die Erweiterung verbindet sich selbst und du kehrst zu Vinted zurück.' },
  e_vides: { fr: 'Tape l’e-mail et le mot de passe de ton compte VRM.', en: 'Type the e-mail and password of your VRM account.', es: 'Escribe el correo y la contraseña de tu cuenta VRM.', it: 'Scrivi l’e-mail e la password del tuo account VRM.', de: 'Gib E-Mail und Passwort deines VRM-Kontos ein.' },
  e_mail: { fr: 'Tape l’e-mail de ton compte VRM.', en: 'Type the e-mail of your VRM account.', es: 'Escribe el correo de tu cuenta VRM.', it: 'Scrivi l’e-mail del tuo account VRM.', de: 'Gib die E-Mail deines VRM-Kontos ein.' },
  e_pw: { fr: 'Tape ton mot de passe VRM.', en: 'Type your VRM password.', es: 'Escribe tu contraseña de VRM.', it: 'Scrivi la tua password VRM.', de: 'Gib dein VRM-Passwort ein.' },
  e_forme: { fr: 'Cet e-mail n’a pas la bonne forme (exemple : prenom@exemple.fr).', en: 'This e-mail is not valid (example: name@example.com).', es: 'Este correo no es válido (ejemplo: nombre@ejemplo.es).', it: 'Questa e-mail non è valida (esempio: nome@esempio.it).', de: 'Diese E-Mail ist ungültig (Beispiel: name@beispiel.de).' },
  e_muet: { fr: 'L’extension n’a pas répondu. Réessaie dans un instant, ou touche « Se connecter avec VRM ».', en: 'The extension did not answer. Try again in a moment, or tap “Sign in with VRM”.', es: 'La extensión no respondió. Reinténtalo en un momento, o toca «Conectarse con VRM».', it: 'L’estensione non ha risposto. Riprova tra poco, oppure tocca «Accedi con VRM».', de: 'Die Erweiterung hat nicht geantwortet. Versuche es gleich noch einmal oder tippe auf „Mit VRM anmelden“.' },
  mfa_titre: { fr: 'Double vérification', en: 'Two-step verification', es: 'Verificación en dos pasos', it: 'Verifica in due passaggi', de: 'Zwei-Schritt-Bestätigung' },
  mfa_texte: { fr: 'Tape les 6 chiffres de ton application d’authentification.', en: 'Type the 6 digits from your authenticator app.', es: 'Escribe las 6 cifras de tu aplicación de autenticación.', it: 'Digita le 6 cifre della tua app di autenticazione.', de: 'Gib die 6 Ziffern aus deiner Authenticator-App ein.' },
  mfa_valider: { fr: 'Valider le code', en: 'Confirm the code', es: 'Validar el código', it: 'Conferma il codice', de: 'Code bestätigen' },
  mfa_faux: { fr: 'Ce code n’est pas le bon. Tape le code affiché maintenant.', en: 'That code is wrong. Type the code shown now.', es: 'Ese código no es correcto. Escribe el que se muestra ahora.', it: 'Il codice non è giusto. Digita quello mostrato ora.', de: 'Der Code ist falsch. Gib den jetzt angezeigten Code ein.' },
  mfa_pas_su: { fr: 'Double vérification pas vérifiable : rien n’est enregistré. Réessaie.', en: 'Two-step check could not be read: nothing was saved. Try again.', es: 'No se pudo comprobar la verificación en dos pasos: no se guardó nada. Inténtalo de nuevo.', it: 'Impossibile controllare la verifica in due passaggi: niente è stato salvato. Riprova.', de: 'Zwei-Schritt-Prüfung nicht lesbar: nichts gespeichert. Versuche es erneut.' },
  mfa_expire: { fr: 'La demande a expiré : reconnecte-toi.', en: 'The request expired: sign in again.', es: 'La solicitud ha caducado: vuelve a conectarte.', it: 'La richiesta è scaduta: accedi di nuovo.', de: 'Die Anfrage ist abgelaufen: melde dich erneut an.' },
  mfa_annuler: { fr: 'Annuler', en: 'Cancel', es: 'Cancelar', it: 'Annulla', de: 'Abbrechen' },
  e_non_confirme: { fr: 'Adresse pas encore confirmée. Ouvre l’e-mail de VRM : touche son lien, puis « Relier par vrm.center ».', en: 'Address not confirmed yet. Open the VRM e-mail: tap its link, then “Link through vrm.center”.', es: 'Dirección aún sin confirmar. Abre el correo de VRM: toca su enlace y luego «Vincular con vrm.center».', it: 'Indirizzo non ancora confermato. Apri l’e-mail di VRM: tocca il link, poi «Collega tramite vrm.center».', de: 'Adresse noch nicht bestätigt. Öffne die VRM-E-Mail: tippe auf den Link, dann „Über vrm.center verbinden“.' },
  e_refus: { fr: 'Connexion refusée.', en: 'Sign-in refused.', es: 'Conexión rechazada.', it: 'Accesso rifiutato.', de: 'Anmeldung abgelehnt.' },
  v_attente: { fr: 'Vérification anti-robot…', en: 'Anti-robot check…', es: 'Verificación antirobot…', it: 'Verifica anti-robot…', de: 'Anti-Roboter-Prüfung…' },
  v_case: { fr: 'Coche la case de la vérification, puis réessaie.', en: 'Tick the check box, then try again.', es: 'Marca la casilla de la verificación y vuelve a intentarlo.', it: 'Spunta la casella della verifica, poi riprova.', de: 'Setze das Häkchen der Prüfung und versuche es erneut.' },
  v_titre: { fr: 'Vérification anti-robot', en: 'Anti-robot check', es: 'Verificación antirobot', it: 'Verifica anti-robot', de: 'Anti-Roboter-Prüfung' },
  maj_rouvre: { fr: 'Rouvre cette fenêtre.', en: 'Reopen this window.', es: 'Vuelve a abrir esta ventana.', it: 'Riapri questa finestra.', de: 'Öffne dieses Fenster erneut.' },
  e_captcha: { fr: 'La vérification anti-robot ne se charge pas : désactive un bloqueur pour vrm.center, ou touche « Relier par vrm.center ».', en: 'VRM asks for a check this window cannot show: tap “Link through vrm.center”.', es: 'VRM pide una verificación que esta ventana no puede mostrar: toca «Vincular con vrm.center».', it: 'VRM chiede una verifica che questa finestra non può mostrare: tocca «Collega tramite vrm.center».', de: 'VRM verlangt eine Prüfung, die dieses Fenster nicht anzeigen kann: tippe auf „Über vrm.center verbinden“.' },
};
const LANGUE = (() => { try { const l = globalThis.VRM_UI && globalThis.VRM_UI.langue(); if (['fr', 'en', 'es', 'it', 'de'].includes(l)) return l; } catch (_) {} return 'fr'; })();
try { document.documentElement.lang = LANGUE; } catch (_) {}   // (29 déc.) lue dans SA langue par un lecteur d'écran
const T = (cle, v) => { const m = MOTS[cle] || {}; let t = m[LANGUE] || m.fr || cle; for (const k of Object.keys(v || {})) t = t.split('{' + k + '}').join(String(v[k])); return t; };
const heure = (ms) => { try { return new Date(ms).toLocaleTimeString(LANGUE === 'en' ? 'en-GB' : LANGUE, { hour: '2-digit', minute: '2-digit' }); } catch (_) { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); } };

// Une question au service worker : sa réponse, ou `null` (pas de réponse, erreur, délai).
function demander(action, extra, ms) {
  return new Promise((res) => {
    let fini = false;
    const fin = (v) => { if (!fini) { fini = true; res(v); } };
    const t = setTimeout(() => fin(null), ms || 6000);
    try {
      chrome.runtime.sendMessage(Object.assign({ from: 'cancale-popup', action }, extra || {}), (r) => {
        clearTimeout(t);
        let e = null; try { e = chrome.runtime.lastError; } catch (_) { e = null; }
        fin(e ? null : (r === undefined ? null : r));
      });
    } catch (_) { clearTimeout(t); fin(null); }
  });
}
// L'état (UNE source : `etatConnexion`). Un service worker d'avant la 5.415 (code
// périmé, ⟳ pas encore cliqué) ne le connaît pas : on lit son `authEtat`, ramené
// aux mêmes états. Rien du tout ⇒ `muet` (jamais « connecté » ni « déconnecté »).
async function lireEtat() {
  const r = await demander('etatConnexion', null, 7000);
  if (r && r.ok && typeof r.etat === 'string') return r;
  const a = await demander('authEtat', null, 5000);
  if (!a || typeof a !== 'object') return { etat: 'muet' };
  const etat = a.connecte === true ? 'connecte' : (a.incertain && !a.mort && (a.email || a.user_id)) ? 'renouvellement' : (a.mort || a.expiree) ? 'expiree' : 'deconnecte';
  return { ok: true, etat, email: a.email || '', ancien: true };
}

// ── LE RENDU : une phrase d'état, UN plein ──────────────────────────────────
let etatCourant = null, renouvDepuis = 0, minuterie = null;
const auth = () => document.getElementById('auth');
const phrase = (texte, point) => `<div class="rangee"><span class="point ${point || ''}"></span><span data-etat-phrase>${esc(texte)}</span></div>`;
const rangee = (lab, val, attr) => `<div class="rangee"><span class="lab">${esc(lab)}</span><span class="val" ${attr}>${esc(val)}</span></div>`;
function nomVinted(v) {
  if (!v || !v.uid) return T('v_vinted_aucun');
  return v.login ? v.login : T('v_vinted_sans_nom', { n: v.uid });
}
// Les trois sites que l'extension lit (les logos de l'app, vrm-accueil.js) ; eBay n'y est pas : il se relie dans VRM.
function logosSites() {
  const A = globalThis.VRM_ACCUEIL; if (!A || !A.LOGOS) return '';
  return `<div class="cx-sites" aria-hidden="true">${['vinted', 'leboncoin', 'vestiaire'].filter((s) => !(globalThis.VRM_UI && typeof globalThis.VRM_UI.plateformeCachee === 'function' && globalThis.VRM_UI.plateformeCachee(s))).map((s) => `<span class="cx-site"><i class="ac-logo" data-site="${s}">${A.LOGOS[s]}</i><small>${esc(A.SITES[s] === 'Vestiaire Collective' ? 'Vestiaire' : A.SITES[s])}</small></span>`).join('')}</div>`;
}
let etatAvant = '';
function rendre(e) {
  const reussi = !!e && e.etat === 'connecte' && !!etatAvant && !['connecte', 'renouvellement', 'muet'].includes(etatAvant);
  etatAvant = e ? e.etat : '';
  etatCourant = e;
  const box = auth(); if (!box) return;
  let etat = e.etat;
  // « En cours de renouvellement » ne s'affiche jamais plus de 12 s : au-delà, c'est
  // une panne passagère, dite comme telle (le service worker réessaie seul).
  if (etat === 'renouvellement') { if (!renouvDepuis) renouvDepuis = Date.now(); if (Date.now() - renouvDepuis > 12000) etat = 'pause'; }
  else renouvDepuis = 0;
  document.body.setAttribute('data-connexion', etat);
  const diag = document.getElementById('details-diag');
  if (diag) diag.hidden = etat !== 'connecte';
  // Le formulaire n'est jamais redessiné par une relecture du même état (le texte tapé serait
  // perdu) : seule la phrase change.
  if ((etat === 'deconnecte' || etat === 'expiree') && box.getAttribute('data-rendu') === etat && document.getElementById('mdpForm')) {
    // 29 déc. (revue) : la MÊME ligne que le rendu complet (texte, `fort`, `data-cx-etat3`), jamais une autre phrase pour le même état.
    const ph = box.querySelector('[data-etat-phrase]');
    if (ph) { const echec = !!e.attenteExpiree && !e.voulue && etat === 'deconnecte'; ph.textContent = echec ? T('cx_echec') : etat === 'expiree' ? phraseDeconnecte(e) : T('cx6_pas_connecte'); ph.classList.toggle('fort', etat === 'expiree' || echec); ph.setAttribute('data-cx-etat3', etat === 'expiree' ? 'expiree' : 'pas-connecte'); }
    clearTimeout(minuterie);
    return;
  }
  // 29 déc. (revue) : connectée sans session Vinted, la relecture des 4 s ne redessine RIEN si rien n'a changé (le bouton
  //    « Autoriser VRM à lire le suivi… » et sa réponse restent, aucun message en plus au fond) ; elle continue de guetter.
  const sigRendu = etat === 'connecte' ? JSON.stringify([e.email || '', e.vinted || null, e.message || '', reussi]) : '';
  if (sigRendu && box.getAttribute('data-rendu') === 'connecte' && box.__sigRendu === sigRendu) {
    clearTimeout(minuterie);
    if (!PETITE && !(e.vinted && e.vinted.login)) minuterie = setTimeout(() => charger(), 4000);
    return;
  }
  box.__sigRendu = sigRendu;
  box.setAttribute('data-rendu', etat);
  const compte = (e.email ? rangee(T('cx6_connecte'), e.email, 'data-compte-vrm') : '') + (PETITE ? '' : rangee(T('r_vinted'), nomVinted(e.vinted), 'data-compte-vinted'));
  let html = '';
  if (etat === 'connecte' && PETITE) {
    html = `<div class="groupe">${phrase(T('p_connecte'), 'ok')}${compte}</div>
      <div id="kopsBox" data-kops-carte></div>
      <div id="bilanBox" data-bilan-liste></div>
      <button class="contour" id="vrmBtn" type="button" data-ouvrir-vrm>${esc(T('b_ouvrir'))}</button>
      <div class="actions"><button class="lien" id="outBtn" data-se-deconnecter>${esc(T('l_deconnecter'))}</button></div>`;
  } else if (etat === 'connecte') {
    // 5.594 (`accueiletat`) : connectée, la fenêtre montre l'état en un coup d'œil (vrm-accueil.js, le même dessin que l'Accueil
    //    du panneau) : le lien avec VRM, les sites et leur compte, ce qui est arrivé, ce qui reste à capter.
    html = `${reussi ? `<div class="cx-ok" data-cx-reussi role="status"><span class="cx-coche" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><b>${esc(T('cx_reussi'))}</b><small>${esc(T('cx_reussi_s'))}</small></div>` : ''}
      <div class="groupe"${globalThis.VRM_ACCUEIL ? ' hidden' : ''} data-connexion-ok>${phrase(T('p_connecte'), 'ok')}${compte}</div>
      <div id="accueilBox" data-accueil-fenetre>${accueilFenetreHtml()}</div>
      <div id="transpBox" hidden></div>
      <div id="bilanBox" data-bilan-liste></div>
      <button class="plein" id="panneauBtn" data-ouvrir-panneau>${esc(T('b_panneau'))}</button>
      <button class="lien" id="vrmBtn" type="button" data-ouvrir-vrm>${esc(T('b_ouvrir'))}</button>
      <div class="actions"><button class="lien" id="outBtn" data-se-deconnecter>${esc(T('l_deconnecter'))}</button></div>`;
  } else if (etat === 'renouvellement') {
    html = `<div class="groupe">${phrase(T('p_renouv'), 'ok')}${compte}</div>
      <button class="plein" id="vrmBtn" data-ouvrir-vrm>${esc(T('b_ouvrir'))}</button>`;
  } else if (etat === 'pause') {
    html = `<div class="groupe">${phrase(e.pauseJusqua ? T('p_pause', { h: heure(e.pauseJusqua) }) : T('p_pause_sans'), 'geste')}${compte}</div>
      <button class="plein" data-reessayer>${esc(T('b_reessayer'))}</button>
      <div class="actions"><button class="lien" id="vrmBtn" data-ouvrir-vrm>${esc(T('b_ouvrir'))}</button></div>`;
  } else if (etat === 'attente' || etat === 'deconnecte' || etat === 'expiree') {
    // 5.622 (12 déc., Julien : « la connexion : UNE surface ») : la MÊME surface pour « pas connecté », « session expirée »
    //    et « en attente de VRM » : UNE phrase, UNE ligne d'état parmi trois, UN bouton plein « Se connecter avec VRM »,
    //    le formulaire e-mail derrière UN lien. Hauteur fixe (`.cx6`) : rien ne bouge d'un état à l'autre.
    const ph = etat === 'attente' ? '' : phraseDeconnecte(e);
    const echec = !!e.attenteExpiree && !e.voulue && etat === 'deconnecte';
    const etat3 = etat === 'attente' ? 'attente' : etat === 'expiree' ? 'expiree' : 'pas-connecte';
    const ligne = etat === 'attente' ? T('cx6_attente') : echec ? T('cx_echec') : etat === 'expiree' ? ph : T('cx6_pas_connecte');
    html = `<div class="cx6" data-cx6><div class="cx" data-cx="${echec ? 'echec' : etat}"><img class="cx-logo" src="logo-vrm-96.png" alt="" width="64" height="64"><h2 class="cx-t">${esc(T('cx_titre'))}</h2>
      <p class="cx-p" data-cx-sert>${esc(T('cx6_phrase'))}</p></div>
      <p class="cx-etat${etat === 'expiree' || echec ? ' fort' : ''}" role="status" data-etat-phrase data-cx-etat3="${etat3}">${etat === 'attente' ? '<span class="cx-rond" aria-hidden="true"></span>' : ''}${esc(ligne)}</p>
      ${PETITE ? '' : etat === 'attente'
        ? `<button class="plein" type="button" data-rouvrir>${esc(T('cx6_bouton'))}</button>`
        : `<button class="plein" id="lierBtn" type="button" data-se-connecter>${esc(T('cx6_bouton'))}</button>`}
      ${etat === 'attente'
        ? `<div class="actions"><button class="lien" data-annuler>${esc(T('l_annuler'))}</button><button class="lien" data-autre-moyen>${esc(T('cx6_email'))}</button></div>`
        : `<details class="cx-autre"${PETITE ? ' open' : ''}><summary>${esc(T('cx6_email'))}</summary>${htmlFormulaire(e)}</details>`}</div>`;
  } else if (etat === 'muet') {
    html = `<div class="groupe">${phrase(T('p_muet'), 'geste')}</div>
      <button class="plein" id="lierBtn" data-se-connecter>${esc(T('b_connecter'))}</button>`;
  }
  if (e.message) html += `<p class="err" role="alert">${esc(e.message)}</p>`;
  poserHtml(box, html);
  brancher(box);
  if (box.querySelector('#mdpForm')) brancherFormulaire(box);
  if (etat === 'connecte' && !PETITE) lirePermisTransp(rendreTranspPermis);
  if (etat === 'connecte' && PETITE) rendreKops();
  if (etat === 'connecte') rendreBilans();
  if (etat === 'connecte' && !PETITE) lireAccueilFenetre();
  if (etat === 'connecte' && !PETITE && !CARTE && !REPARER) chargerVisite();
  // Tant qu'un état peut changer tout seul, on relit (la fenêtre reste ouverte).
  clearTimeout(minuterie);
  if (['renouvellement', 'pause', 'attente', 'muet'].includes(etat) || (etat === 'connecte' && !PETITE && !(e.vinted && e.vinted.login))) minuterie = setTimeout(() => charger(), etat === 'renouvellement' ? 2000 : 4000);
}
// (20 déc., Julien : « faire ça aussi dans l'extension pour mieux expliquer ») : la visite du robot, la première fois
//    connectée (vrm-visite.js, chargé à la demande par l'adresse de l'extension ; il ne lit que son repère `vrmVisiteExt`).
function chargerVisite() {
  if (globalThis.VRM_VISITE) { globalThis.VRM_VISITE.peutEtre(); return; }
  try {
    if (!globalThis.chrome || !chrome.runtime || typeof chrome.runtime.getURL !== 'function' || document.getElementById('vv-script')) return;
    const s = document.createElement('script'); s.id = 'vv-script'; s.src = chrome.runtime.getURL('vrm-visite.js');
    s.onload = () => { if (globalThis.VRM_VISITE) globalThis.VRM_VISITE.peutEtre(); };
    document.head.appendChild(s);
  } catch (_) {}
}
function brancher(box) {
  const sur = (sel, fn) => box.querySelectorAll(sel).forEach((b) => b.addEventListener('click', fn));
  sur('[data-se-connecter], [data-rouvrir]', seConnecter);
  sur('[data-ouvrir-vrm]', ouvrirVRM);
  sur('[data-ouvrir-panneau]', () => { ouvrirPanneauPuisFermer(); });
  sur('[data-se-deconnecter]', async () => { await demander('authLogout', null, 6000); charger(); });
  sur('[data-annuler]', async () => { const r = await demander('annulerLiaison', null, 6000); r && r.ok ? rendre(r) : charger(); });
  // Pendant l'attente, « Me connecter ici » arrête l'attente et montre le formulaire.
  sur('[data-autre-moyen]', async () => { const r = await demander('annulerLiaison', null, 6000); rendre(r && r.ok ? r : { ok: true, etat: 'deconnecte' }); const d = document.querySelector('details.cx-autre'); if (d) d.open = true; });   // 5.594 : le formulaire, déplié
  sur('[data-reessayer]', async (ev) => {
    const b = ev.currentTarget; b.disabled = true;
    const r = await demander('renouvelerMaintenant', null, 12000);
    renouvDepuis = 0;
    if (r && r.ok && r.etat) rendre(r); else charger();
  });
}
async function charger() {
  const e = await lireEtat();
  if (e.etat === 'muet') {
    // Un service worker muet : la réparation d'un code périmé (le ⟳), UNE fois par version.
    const rep = await reparerSiPerime();
    try { document.body.setAttribute('data-lier-secours', rep); } catch (_) {}
    if (rep === 'recharge') return;
  }
  rendre(e);
}
try {
  chrome.storage.onChanged.addListener((ch, zone) => {
    if (zone !== 'local' || !ch) return;
    if (ch.vrmApparence) poserTeinte(ch.vrmApparence.newValue);
    if (ch.vrmCapteJournal || ch.vrmFlux || ch.vrmFileCaptures || ch.vrmLbcCompte || ch.vrmVcCapte) relireAccueilBientot();   // 5.594
    const o = ch.vrmOAuthEtat && ch.vrmOAuthEtat.newValue;
    if (o && o.etat === 'mfa') { oauthEnCours = ''; const b = document.getElementById('auth'); if (b && b.querySelector('#mdpForm') && !b.querySelector('[data-mfa]')) poserMfa(b); }   // 5.460
    if (o && o.etat === 'erreur' && oauthEnCours) { oauthEnCours = ''; const err = document.getElementById('authErr'); if (err) { err.textContent = o.message || T('e_fourn'); err.hidden = false; err.classList.remove('info'); } }
    if (REPARER || CARTE) return;
    if (ch.vrmSession || ch.vrmLiaison || ch.vrmRenouv || ch.vrmDeconnexionVoulue) { clearTimeout(minuterie); minuterie = setTimeout(() => quandRelache(charger), 150); }
  });
} catch (_) {}

// 23 déc. (« pays en euros ») : l'onglet sous l'icône est sur un Vinted dans une autre monnaie (Pologne, Royaume-Uni, Tchéquie,
//    Hongrie, Roumanie, Suède, Danemark) ⇒ UNE phrase le dit en haut de la fenêtre ; la liste est celle du fond (`paysOnglet`).
async function direPaysOnglet() {
  const p = document.getElementById('paysHorsEuro'); if (!p || ONGLET) return;
  const o = await ongletDeDepart();
  const r = await demander('paysOnglet', { url: (o && o.url) || '' }, 3000);
  if (r && r.ok && r.pays && r.pris === false) { p.textContent = T('p_pays_hors', { pays: 'vinted.' + r.pays }); p.hidden = false; p.setAttribute('data-pays-hors-euro', r.pays); }
  else { p.hidden = true; p.removeAttribute('data-pays-hors-euro'); }
}
try { direPaysOnglet(); } catch (_) {}
// ── « SE CONNECTER » : la liaison par VRM, en UN geste ──────────────────────
// L'onglet où revenir : celui du menu (`depuis`), sinon l'onglet actif sous l'icône.
function ongletDeDepart() {
  if (DEPUIS != null) return Promise.resolve({ id: DEPUIS, url: '' });
  if (ONGLET) return Promise.resolve(null);
  return new Promise((res) => {
    try { chrome.tabs.query({ active: true, currentWindow: true }, (t) => { try { void chrome.runtime.lastError; } catch (_) {} res(t && t[0] ? { id: t[0].id, url: t[0].url || '' } : null); }); }
    catch (_) { res(null); }
  });
}
function ongletVRM(url) {
  const u = String(url || '');
  const p = /leboncoin\.fr/i.test(u) ? 'plat_leboncoin' : /ebay\.(fr|com)/i.test(u) ? 'plat_ebay' : /vestiairecollective\./i.test(u) ? 'plat_vestiaire' : 'plat_vinted';
  return APP + '/?tab=' + p;
}
// Navigateur sans API `tabs` utilisable (Orion : la fenêtre est une feuille) : comme une page.
function ouvrirSansTabs(url) {
  try { const w = window.open(url, '_blank'); if (w) return true; } catch (_) {}
  try { window.location.href = url; return true; } catch (_) {}
  return false;
}
let lierEnVol = false;
async function seConnecter() {
  if (lierEnVol) return;
  lierEnVol = true;
  const box = auth();
  const b = box && box.querySelector('[data-se-connecter], [data-rouvrir]'); if (b) { b.disabled = true; b.textContent = T('p_ouvre'); }
  const depart = await ongletDeDepart();
  const r = await demander('lierAvecVRM', { urlActive: (depart && depart.url) || '', retourTab: depart && Number.isInteger(depart.id) ? depart.id : null }, 5000);
  lierEnVol = false;
  if (r && r.ok) {
    // Fenêtre de l'icône (Chrome) : elle se ferme d'elle-même au changement d'onglet. Onglet du
    // menu, feuille d'Orion : elle reste et DIT qu'elle attend (relue par le stockage).
    if (!ONGLET && !globalThis.__vrmOrionCompat) { try { window.close(); } catch (_) {} }
    charger();
    return;
  }
  // ⚠️ Revue du 11 octobre, toujours vraie : un code PÉRIMÉ (dossier remplacé, ⟳ pas
  //    cliqué) ne connaît pas `lierAvecVRM`. Cette page, lue depuis le disque, ouvre VRM
  //    elle-même avec l'identifiant de CETTE extension, puis répare le code (⟳).
  let id = ''; try { id = String(chrome.runtime.id || ''); } catch (_) {}
  const cible = ongletVRM(depart && depart.url) + (id ? '&lier-extension=' + encodeURIComponent(id) : '');
  try { chrome.tabs.create({ url: cible }, () => { try { void chrome.runtime.lastError; } catch (_) {} }); } catch (_) { ouvrirSansTabs(cible); }
  const rep = await reparerSiPerime();
  try { document.body.setAttribute('data-lier-secours', rep); } catch (_) {}
  if (rep === 'recharge') return;
  rendre(Object.assign({}, etatCourant || { etat: 'deconnecte' }, { etat: etatCourant && etatCourant.etat !== 'muet' ? etatCourant.etat : 'deconnecte', message: T('p_ancien') }));
}

// ── LE RECOURS : e-mail et mot de passe VRM ────────────────────────────────
// ⚠️ QUEL MOT DE PASSE ? On arrive souvent ici depuis Vinted : le groupe le dit
//    (« Ton compte VRM (pas Vinted) »), les champs aussi.
function phraseDeconnecte(e) {
  return e.etat === 'expiree' ? T('p_expiree') : e.voulue ? T('p_voulue') : e.attenteExpiree ? T('p_avorte') : T('p_deconnecte');
}
// Le formulaire (chemin 1) et, juste dessous, « Relier par vrm.center » (chemin 2).
const OEIL = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="barre" d="M4 4l16 16"/></svg>';
function htmlFormulaire(e) {
  // 5.453 : les champs (e-mail, mot de passe + l'œil), « Me connecter » (le plein) et SA phrase juste dessous (l'attente,
  //    puis l'erreur), « ou », « Relier par vrm.center » (contour ; l'explication en bulle), « Mot de passe oublié ? ».
  return `<div id="mdpForm">
      <div class="groupe">
        <input class="champ" id="mail" type="email" inputmode="email" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="${esc(T('ph_mail'))}" placeholder="${esc(T('ph_mail'))}" autocomplete="username email" value="${esc(e.etat === 'expiree' && e.email ? e.email : '')}">
        <div class="champ-mdp"><input class="champ" id="pw" type="password" aria-label="${esc(T('ph_pw'))}" placeholder="${esc(T('ph_pw'))}" autocomplete="current-password" enterkeyhint="go">
          <button class="oeil" id="oeilBtn" type="button" aria-pressed="false" aria-controls="pw" aria-label="${esc(T('b_voir'))}" title="${esc(T('b_voir'))}">${OEIL}</button></div>
      </div>
      <div id="verifBox" data-verif></div>
      <button class="${PETITE ? 'plein' : 'contour'}" id="inBtn" data-me-connecter>${esc(T('b_me_connecter'))}</button>
      <p class="err" id="authErr" role="alert" hidden></p>
      ${PETITE ? '' : `<div id="oauthBox" hidden></div>`}
      <div class="actions"><a class="lien discret" id="oubliLien" href="${APP}/?connexion&mot-de-passe-oublie" target="_blank" rel="noreferrer">${esc(T('l_oubli'))}</a></div>
    </div>`;
}
// 5.453 (Julien : « la connexion à l'extension doit ouvrir le panneau ») : le service worker ouvre le panneau sur son accueil
//    (le lien de l'app, `?vrm=panneau`) dans l'onglet Vinted de départ, puis la petite fenêtre se ferme. Refusé ⇒ elle reste.
// La carte de la petite : qui lit (elle, l'autre extension VRM, personne), le mode, « Tout lire » ; relue toutes les 5 s.
// 5.584 (`bilanlecture`) : le dernier bilan « Ajouté à VRM » de chaque source et compte — ce que le fond a ÉCRIT, rien d'autre.
// 5.594 : l'état en un coup d'œil dans la fenêtre — lu au fond (`accueilEtat`), relu quand une capture, un envoi ou la session
//    change ; la visite d'avant est déplacée UNE fois par ouverture (`accueilVu`).
let accueilF, accueilFAvant = null, accueilFVu = false, accueilFMinut = null;
function accueilFenetreHtml() {
  const A = globalThis.VRM_ACCUEIL; if (!A) return '';
  if (!accueilF) { if (accueilFAvant) return A.html(accueilFAvant, accueilFAvant); const c = etatCourant || {}; return A.lien ? A.lien({ t: Date.now(), lien: c.etat ? { etat: c.etat, email: c.email || '', envoiPasSu: true } : null }) : ''; }
  const h = A.html(accueilF, accueilFAvant || accueilF); accueilFAvant = accueilF; return h;
}
async function lireAccueilFenetre() {
  const r = await demander('accueilEtat', null, 6000);
  // Le fond n'a pas répondu (code d'avant la 5.594, worker endormi) : le lien garde l'état de connexion CONNU, l'envoi « pas su ».
  const c = etatCourant || {};
  accueilF = r && r.ok ? r : { t: Date.now(), lien: c.etat ? { etat: c.etat, email: c.email || '', envoiPasSu: true } : null, sites: [], depuis: null, reste: null };
  if (!accueilFVu && r && r.ok) { accueilFVu = true; demander('accueilVu', null, 3000); }
  const b = document.getElementById('accueilBox'); if (!b) return;
  poserHtml(b, accueilFenetreHtml());
  try { globalThis.VRM_ACCUEIL.apres(b); } catch (_) {}
  b.querySelectorAll('[data-ac-reessayer]').forEach((x) => x.addEventListener('click', async () => { x.disabled = true; await demander('renouvelerMaintenant', null, 12000); charger(); }));
  b.querySelectorAll('[data-ac-connecter]').forEach((x) => x.addEventListener('click', seConnecter));
}
// (relu par l'écouteur UNIQUE du stockage, plus bas : une capture, un envoi, un compte de site ⇒ l'Accueil se relit)
function relireAccueilBientot() { clearTimeout(accueilFMinut); accueilFMinut = setTimeout(() => quandRelache(relireAccueilF), 400); }
function relireAccueilF() { if (document.getElementById('accueilBox')) lireAccueilFenetre(); }
const NOMS_BILAN = { vinted: 'Vinted', t1: 'Kops', t3: 'Kops', t4: 'Souk' };
async function rendreBilans() {
  const b = document.getElementById('bilanBox'); if (!b) return;
  const r = await demander('bilanListe', null, 5000);
  if (!r || !r.ok || !Array.isArray(r.bilans) || !r.bilans.length) { b.replaceChildren(); return; }
  const somme = (o) => Object.values(o || {}).reduce((s, v) => (s === null || v === null ? null : s + (Number(v) || 0)), 0);
  const lignes = r.bilans.slice(0, 4).map((x) => {
    const n = somme(x.nouveaux);
    const val = n === null || x.maj === null ? T(x.pasSu === 'premiere' ? 'bl_premiere' : 'bl_pas_su') : T('bl_ligne', { n, m: x.maj || 0 });
    const an = Array.isArray(x.anomalies) && x.anomalies.length ? ' · ' + (x.anomalies.length === 1 ? T('bl_anom1') : T('bl_anom', { n: x.anomalies.length })) : '';
    // Deux lignes : la source et l'heure, puis la phrase entière (jamais coupée par « … »).
    return `<div data-bilan-source="${esc(x.source)}" data-bilan-anomalies="${Array.isArray(x.anomalies) ? x.anomalies.length : 0}">${rangee([NOMS_BILAN[x.source] || x.source, x.compte].filter(Boolean).join(' · '), quandBilan(Number(x.at)), 'data-bilan-heure')}${phrase(val + an, '')}</div>`;
  }).join('');
  poserHtml(b, `<div class="groupe"><div class="rangee"><span class="lab fort">${esc(T('bl_titre'))}</span></div>${lignes}</div>`);
}
// 29 déc. (revue) : un bilan d'un autre jour (heure de Paris) porte sa date — jamais « 14:32 » pour une lecture d'il y a 3 jours ;
//    sans date, « — » (jamais « maintenant »).
function quandBilan(t) {
  if (!(t > 0)) return '—';
  const jour = (x) => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(x)); } catch (_) { return new Date(x).toDateString(); } };
  if (jour(t) === jour(Date.now())) return heure(t);
  let d = ''; try { d = new Date(t).toLocaleDateString(LANGUE === 'en' ? 'en-GB' : LANGUE, { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { d = jour(t); }
  return d + ' · ' + heure(t);
}
let kopsMinut = null;
// 29 déc. (revue) <rendu-garde-regle> : la carte Kops se relit toutes les 5 s par le rendu qui garde les boutons (poserHtml),
//    après le relâché (quandRelache) ; les clics passent par la carte (un seul gestionnaire, jamais un bouton remplacé sous le doigt).
const rendreKopsTic = () => rendreKops();
async function rendreKops(quoi, extra) {
  const b = document.getElementById('kopsBox'); if (!b) return;
  const r = quoi === 'lancer' ? (await demander('tiersParcours', { quoi: 'lancer' }, 8000), await demander('tiers', { quoi: 'etat' }, 6000)) : await demander('tiers', Object.assign({ quoi: quoi || 'etat' }, extra || {}), 6000);
  clearTimeout(kopsMinut); kopsMinut = setTimeout(() => quandRelache(rendreKopsTic), 5000);
  if (!b.onclick) b.onclick = (ev) => { const x = ev.target && ev.target.closest ? ev.target.closest('[data-kops-mode], [data-kops-tout]') : null; if (!x || x.disabled) return; if (x.hasAttribute('data-kops-tout')) { x.disabled = true; rendreKops('lancer'); } else rendreKops('mode', { mode: x.getAttribute('data-kops-mode') }); };
  if (!r || !r.ok) { poserHtml(b, `<div class="groupe">${phrase(T('kp_pas_su'), 'geste')}</div>`); return; }
  const lit = r.lecteur === 'moi' ? phrase(T('kp_moi'), 'ok') : r.lecteur === 'autre' ? phrase(T('kp_autre'), '') : phrase(T('kp_personne'), 'geste');
  const pc = r.parcours && r.parcours.etat === 'marche' ? rangee(T('kp_titre'), T('kp_lecture', { l: r.parcours.lus || 0 }), 'data-kops-lecture') : '';
  const n = rangee(T('kp_titre'), T('kp_n', { a: Number(r.achats) || 0, c: Number(r.comptes) || 0 }), 'data-kops-n');
  const mode = ['auto', 'ouverture', 'eteint'].map((m) => `<button class="lien${r.mode === m ? ' fort' : ''}" type="button" data-kops-mode="${m}" aria-pressed="${r.mode === m ? 'true' : 'false'}">${esc(T('kp_' + m))}</button>`).join('');
  poserHtml(b, `<div class="groupe" data-kops-lecteur="${esc(r.lecteur || '')}">${lit}${r.deco ? phrase(T('kp_deco'), 'geste') : ''}${pc || n}</div>
    ${r.lecteur === 'moi' && r.mode !== 'eteint' && !(r.parcours && r.parcours.etat === 'marche') ? `<button class="plein" type="button" data-kops-tout>${esc(T('kp_tout'))}</button>` : ''}
    <div class="actions">${mode}</div>`);
}
async function ouvrirPanneauPuisFermer() {
  const t = await ongletDeDepart().catch(() => null);
  const r = await demander('ouvrirPanneauAccueil', t && Number.isInteger(t.id) ? { tab: t.id } : null, 8000);
  if (r && r.ok) { if (!ONGLET) { try { window.close(); } catch (_) {} } return true; }
  charger(); return false;
}
// ══ 5.460 — LA VÉRIFICATION ANTI-ROBOT (mesuré le 27 nov. : sans jeton Turnstile, Supabase refuse TOUT mot de passe,
//    400 `captcha_failed`) : la petite page de VRM (`verif-extension.html`, clé de site de vrm.center) en cadre ; elle rend
//    le jeton à CETTE page seulement (origine + nonce). Rien d'autre ne va vers ce cadre (ni e-mail ni mot de passe).
const URL_VERIF = 'https://vrm.center/verif-extension.html';
let verifEl = null, verifN = '', verifJeton = '', verifEtat = '', verifSuite = null, verifMinut = null, verifVu = false, verifMuet = null;
function poserVerif(box) {
  const b = box.querySelector('#verifBox'); if (!b) return;
  try { const a = new Uint8Array(12); crypto.getRandomValues(a); verifN = Array.from(a, (x) => x.toString(16).padStart(2, '0')).join(''); } catch (_) { verifN = String(Date.now()) + Math.random().toString(36).slice(2, 10); }
  verifJeton = ''; verifEtat = 'charge';
  const sombre = document.documentElement.getAttribute('data-theme') === 'sombre' || (document.documentElement.getAttribute('data-theme') !== 'clair' && (() => { try { return matchMedia('(prefers-color-scheme: dark)').matches; } catch (_) { return false; } })());
  const f = document.createElement('iframe');
  f.src = URL_VERIF + '?parent=' + encodeURIComponent(location.origin) + '&n=' + verifN + '&theme=' + (sombre ? 'sombre' : 'clair');
  f.title = T('v_titre'); f.setAttribute('data-verif-cadre', '');
  f.style.cssText = 'display:block;width:100%;height:0;border:0;margin:12px 0 0;background:transparent;color-scheme:normal;overflow:hidden;';
  // Un cadre muet 3 s après son chargement (refusé, bloqué) = en panne : la demande part sans l'attendre.
  verifVu = false; clearTimeout(verifMuet);
  f.addEventListener('load', () => { clearTimeout(verifMuet); verifMuet = setTimeout(() => { if (verifEl === f && !verifVu) { verifEtat = 'erreur'; if (verifSuite) verifSuite(); } }, 3000); });
  b.replaceChildren(f); verifEl = f;
}
function remettreVerif() { verifJeton = ''; verifEtat = 'charge'; try { if (verifEl && verifEl.contentWindow) verifEl.contentWindow.postMessage({ __vrmVerif: 'reset', n: verifN }, 'https://vrm.center'); } catch (_) {} }
function prendreJeton(suite, annuler) {
  const prendre = () => { const j = verifJeton; if (j) remettreVerif(); return j; };
  if (verifJeton || !verifEl || verifEtat === 'erreur') { suite(prendre()); return; }
  if (verifEtat === 'interactif') { annuler(T('v_case')); return; }
  clearTimeout(verifMinut);
  verifSuite = () => { clearTimeout(verifMinut); verifSuite = null; suite(prendre()); };
  verifMinut = setTimeout(() => { if (verifSuite) verifSuite(); }, 12000);
}
try {
  window.addEventListener('message', (ev) => {
    if (ev.origin !== 'https://vrm.center') return;
    if (!verifEl || ev.source !== verifEl.contentWindow) return;   // 5.460 (revue) : NOTRE cadre seulement
    const d = ev.data;
    if (!d || typeof d !== 'object' || typeof d.__vrmVerif !== 'string' || !verifN || d.n !== verifN) return;
    verifVu = true;
    if (d.__vrmVerif === 'jeton' && typeof d.jeton === 'string' && d.jeton.length >= 20 && d.jeton.length <= 4096) { verifJeton = d.jeton; verifEtat = 'pret'; if (verifSuite) verifSuite(); }
    else if (d.__vrmVerif === 'etat' && ['charge', 'interactif', 'expire', 'erreur'].includes(d.etat)) { verifEtat = d.etat === 'expire' ? 'charge' : d.etat; verifJeton = ''; if (d.etat === 'erreur' && verifSuite) verifSuite(); }
    else if (d.__vrmVerif === 'hauteur' && verifEl) verifEl.style.height = Math.max(0, Math.min(140, Math.ceil(Number(d.h) || 0))) + 'px';
  });
} catch (_) {}
// ══ 5.460 (revue du 29 nov.) : LA DOUBLE VÉRIFICATION — le compte a une application d'authentification : rien n'est
//    rangé tant que ses 6 chiffres ne sont pas passés (background.js `porteMfa`, `authMfaVerif`).
function poserMfa(box) {
  const f = box.querySelector('#mdpForm') || box;
  f.innerHTML = `<div class="groupe" data-mfa><p><b>${esc(T('mfa_titre'))}</b></p><p>${esc(T('mfa_texte'))}</p>
      <input class="champ" id="mfaCode" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="one-time-code" aria-label="${esc(T('mfa_titre'))}" enterkeyhint="go"></div>
    <button class="plein" id="mfaBtn" type="button" data-mfa-valider>${esc(T('mfa_valider'))}</button>
    <p class="err" id="authErr" role="alert" hidden></p>
    <div class="actions"><button class="lien discret" id="mfaAnnuler" type="button">${esc(T('mfa_annuler'))}</button></div>`;
  const c = f.querySelector('#mfaCode'), b = f.querySelector('#mfaBtn'), err = f.querySelector('#authErr');
  const dire = (t) => { err.textContent = t; err.hidden = false; };
  let enVol = false;
  const go = () => {
    if (enVol) return;
    const code = String(c.value || '').replace(/\D+/g, '');
    if (!/^\d{6}$/.test(code)) { dire(T('mfa_texte')); return; }
    enVol = true; b.disabled = true; err.hidden = true;
    demander('authMfaVerif', { code }, 20000).then((r) => {
      enVol = false; b.disabled = false; c.value = '';
      if (r && r.ok) { rendre({ ok: true, etat: 'connecte', email: r.email || '' }); if (!PETITE) ouvrirPanneauPuisFermer(); return; }
      if (r && r.mfaFini) { charger(); return; }
      dire(!r ? T('e_muet') : r.mfaPasSu ? T('mfa_pas_su') : r.faux ? T('mfa_faux') : (r.error || T('e_refus')));
    });
  };
  b.addEventListener('click', go);
  c.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') go(); });
  f.querySelector('#mfaAnnuler').addEventListener('click', () => { demander('authMfaAnnuler', null, 8000).then(() => charger()); });
  try { c.focus(); } catch (_) {}
}
function brancherFormulaire(box) {
  // 5.460 : une double vérification en route (Google / Discord revenu, fenêtre rouverte) ⇒ les 6 chiffres d'abord.
  demander('authMfaEtat', null, 3000).then((r) => { if (r && r.enCours && box.querySelector('#mdpForm') && !box.querySelector('[data-mfa]')) poserMfa(box); });
  lireFournisseurs(rendreFournisseurs);
  poserVerif(box);
  box.querySelector('#oubliLien').addEventListener('click', (ev) => {
    ev.preventDefault();
    const url = ev.currentTarget.href;
    try { chrome.tabs.create({ url }, () => { try { void chrome.runtime.lastError; } catch (_) {} if (!ONGLET) { try { window.close(); } catch (_) {} } }); } catch (_) { ouvrirSansTabs(url); }
  });
  const mail = box.querySelector('#mail'), pw = box.querySelector('#pw'), btn = box.querySelector('#inBtn'), err = box.querySelector('#authErr');
  // 5.453 : l'œil — voir / masquer le mot de passe (rien n'est gardé ; le champ reste le même).
  const oeil = box.querySelector('#oeilBtn');
  if (oeil) oeil.addEventListener('click', () => { const voir = pw.type === 'password'; pw.type = voir ? 'text' : 'password'; oeil.setAttribute('aria-pressed', voir ? 'true' : 'false'); const l = T(voir ? 'b_cacher' : 'b_voir'); oeil.setAttribute('aria-label', l); oeil.title = l; try { pw.focus(); } catch (_) {} });
  // Pas de focus d'office : sur iPhone le clavier couvrirait les deux chemins.
  const dire = (t) => { err.textContent = t; err.hidden = false; };
  // Une connexion à la fois : Entrée répétée ouvrait plusieurs sessions (mesuré : 4 × Entrée ⇒ 2 à 3).
  let enVol = false;
  const go = () => {
    if (enVol) return;
    const email = String(mail.value || '').trim(), password = pw.value;
    if (!email || !password) { dire(!email && !password ? T('e_vides') : !email ? T('e_mail') : T('e_pw')); try { (!email ? mail : pw).focus(); } catch (_) {} return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { dire(T('e_forme')); return; }
    enVol = true; btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = T('b_connexion_cours'); err.classList.add('info'); err.textContent = T('b_connexion_cours'); err.hidden = true;
    let fini = false;
    const finir = (r, muet) => {
      if (fini) return; fini = true; clearTimeout(attente);
      enVol = false; btn.disabled = false; btn.removeAttribute('aria-busy'); btn.textContent = T('b_me_connecter'); err.classList.remove('info');
      if (r && r.ok) { rendre({ ok: true, etat: 'connecte', email: r.email || email }); if (!PETITE) ouvrirPanneauPuisFermer(); return; }   // 5.453 : le panneau s'ouvre sur son accueil
      if (r && r.mfa) { poserMfa(box); return; }   // 5.460 : la double vérification
      if (r && r.mfaPasSu) { dire(T('mfa_pas_su')); return; }
      if (r && r.nonConfirme) { dire(T('e_non_confirme')); return; }
      if (r && (r.captcha || /captcha/i.test(String(r.error || '')))) { dire(verifEtat === 'erreur' || !verifEl ? T('e_captcha') : (r.error || T('v_case'))); return; }
      dire(muet ? T('e_muet') : ((r && r.error) || T('e_refus')));
    };
    // iOS peut suspendre le service worker en route : jamais un bouton figé.
    let attente = null;
    // 5.460 : le jeton anti-robot d'abord (Supabase refuse le mot de passe sans lui — mesuré le 27 nov.).
    prendreJeton((captcha) => {
      attente = setTimeout(() => finir(null, true), 20000);
      try {
        chrome.runtime.sendMessage({ from: 'cancale-popup', action: 'authLogin', email, password, captcha, ouvrir: false }, (r) => {
          let e2 = null; try { e2 = chrome.runtime.lastError; } catch (_) { e2 = null; }
          finir(e2 ? null : r, !!e2 || r === undefined);
        });
      } catch (_) { finir(null, true); }
    }, (texte) => { fini = true; enVol = false; btn.disabled = false; btn.removeAttribute('aria-busy'); btn.textContent = T('b_me_connecter'); err.classList.remove('info'); dire(texte); });
  };
  btn.addEventListener('click', go);
  pw.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') go(); });
  mail.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); if (!pw.value) pw.focus(); else go(); } });
}

// ── 5.325 / 5.328 : « CONTINUER AVEC GOOGLE / DISCORD », DANS L'EXTENSION ──
// Julien (8 nov.) : « mets directement l'endroit de connexion avec le mot de passe, le
// Google, Discord ». Sous le mot de passe, seulement les fournisseurs que Supabase dit
// ACTIVÉS (`fournisseursConnexion`, lu par le service worker) ; pas su ⇒ aucun bouton.
// Le clic : `oauthDepart` (PKCE, vérificateur dans chrome.storage, 10 min, une fois) ;
// le code revient par `oauth-retour.js` ; aucun jeton dans une adresse. La réussite se
// voit par la session (le stockage relance `charger`), l'échec par `vrmOAuthEtat`.
const FOURNISSEURS = [
  { id: 'google', nom: 'Google', logo: '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.7-2 5-4.4 6.6v5.5h7.1c4.1-3.8 6.6-9.4 6.6-16.1z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.4l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7C8.1 41.1 15.5 46 24 46z"/><path fill="#FBBC05" d="M11.8 28.2c-.4-1.3-.7-2.7-.7-4.2s.2-2.9.7-4.2v-5.7H4.5C3 17 2.1 20.4 2.1 24s.9 7 2.4 9.9l7.3-5.7z"/><path fill="#EA4335" d="M24 10.8c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.2 29.9 2 24 2 15.5 2 8.1 6.9 4.5 14.1l7.3 5.7c1.7-5.2 6.5-9 12.2-9z"/></svg>' },
  { id: 'discord', nom: 'Discord', logo: '<svg width="18" height="18" viewBox="0 0 24 24" fill="#5865F2" aria-hidden="true" focusable="false"><path d="M19.3 5.3A16.9 16.9 0 0 0 15.1 4l-.2.4a15.7 15.7 0 0 1 3.7 1.2 13.1 13.1 0 0 0-11.2 0A15.6 15.6 0 0 1 11.1 4.4L10.9 4a16.9 16.9 0 0 0-4.2 1.3C4 9.3 3.3 13.2 3.7 17a17 17 0 0 0 5.1 2.6l1-1.7a11 11 0 0 1-1.7-.8l.4-.3a12.1 12.1 0 0 0 10.4 0l.4.3a11 11 0 0 1-1.7.8l1 1.7a17 17 0 0 0 5.1-2.6c.5-4.4-.6-8.3-2.4-11.7ZM9.7 14.7c-1 0-1.8-.9-1.8-2.1 0-1.1.8-2.1 1.8-2.1s1.9 1 1.8 2.1c0 1.2-.8 2.1-1.8 2.1Zm4.6 0c-1 0-1.8-.9-1.8-2.1 0-1.1.8-2.1 1.8-2.1s1.9 1 1.8 2.1c0 1.2-.8 2.1-1.8 2.1Z"/></svg>' },
];
function lireFournisseurs(cb) { demander('fournisseursConnexion', null, 3000).then((r) => cb(r && r.ok === true ? r : null)); }
let oauthEnCours = '';
function rendreFournisseurs(r) {
  const box = document.getElementById('oauthBox');
  if (!box) return;
  const actifs = r ? FOURNISSEURS.filter((f) => r[f.id] === true) : [];
  try { document.body.setAttribute('data-fournisseurs', r ? (actifs.map((f) => f.id).join(',') || 'aucun') : 'pas-su'); } catch (_) {}
  if (!actifs.length) { box.hidden = true; return; }
  poserHtml(box, `<p class="ou">${esc(T('ou'))}</p>` + actifs.map((f) => `<button class="fourn" type="button" id="oauth-${f.id}" data-fournisseur="${f.id}">${f.logo}<span>${esc(T('b_fourn', { f: f.nom }))}</span></button>`).join(''));
  for (const f of actifs) box.querySelector('#oauth-' + f.id).addEventListener('click', () => connexionFournisseur(f));
  box.hidden = false;
}
async function connexionFournisseur(f) {
  if (oauthEnCours) return;
  oauthEnCours = f.id;
  const err = document.getElementById('authErr');
  const dire = (t, erreur) => { if (!err) return; err.textContent = t; err.hidden = !t; err.classList.toggle('info', !erreur); };
  dire(T('p_fourn', { f: f.nom }), false);
  const r = await demander('oauthDepart', { fournisseur: f.id }, 6000);
  if (!r || !r.ok) { oauthEnCours = ''; dire((r && r.message) || T('e_fourn'), true); return; }
  if (r.ouvrirIci && r.url) ouvrirSansTabs(r.url);
  if (!ONGLET && !globalThis.__vrmOrionCompat) { try { window.close(); } catch (_) {} }
}

// ── OUVRIR VRM (connecté) ──────────────────────────────────────────────────
function ouvrirVRM() {
  const aller = (url) => {
    const cible = ongletVRM(url);
    const fermer = () => { if (!ONGLET && !globalThis.__vrmOrionCompat) { try { window.close(); } catch (_) {} } };
    try {
      chrome.tabs.query({ url: APP + '/*' }, (ouverts) => {
        const t = (ouverts || [])[0];
        if (t) chrome.tabs.update(t.id, { url: cible, active: true }, () => { try { chrome.windows.update(t.windowId, { focused: true }); } catch (_) {} fermer(); });
        else chrome.tabs.create({ url: cible }, fermer);
      });
    } catch (_) { ouvrirSansTabs(cible); }
  };
  ongletDeDepart().then((d) => {
    if (d && d.url) return aller(d.url);
    if (d && Number.isInteger(d.id)) { try { chrome.tabs.get(d.id, (t) => { try { void chrome.runtime.lastError; } catch (_) {} aller(t && t.url); }); return; } catch (_) {} }
    aller('');
  });
}

// ── LA RÉPARATION D'UN CODE PÉRIMÉ (11 octobre) ───────────────────────────
// ⚠️⚠️ MESURÉ : après le remplacement du dossier, Chrome garde l'ANCIEN service
//    worker tant qu'on n'a pas cliqué ⟳ dans chrome://extensions — et seulement
//    dans le Chrome où on le clique. Une page de l'extension, elle, est lue depuis
//    le disque : elle peut faire ce ⟳ (`chrome.runtime.reload()`). Elle ne CROIT
//    personne sur parole : elle redemande la version du code au service worker, et
//    ne recharge que si elle n'est pas celle du manifeste — UNE fois par version
//    (garde dans `chrome.storage.local`, une boucle de rechargements est impossible).
const REPARATION_STORE = 'vrmReparation';
async function reparerSiPerime() {
  let manif = ''; try { manif = String(chrome.runtime.getManifest().version || ''); } catch (_) { return 'manifeste'; }
  if (!/^\d+\.\d+\.\d+$/.test(manif)) return 'manifeste';
  const code = await new Promise((res) => {
    const t = setTimeout(() => res(undefined), 6000);
    try {
      chrome.runtime.sendMessage({ from: 'cancale-popup', action: 'codeVersion' }, (r) => {
        clearTimeout(t);
        const e = chrome.runtime.lastError;
        res(e ? null : ((r && r.code) || null));
      });
    } catch (_) { clearTimeout(t); res(null); }
  });
  if (code === manif) return 'a-jour';
  // 5.371 : « Réparer » touché sur la carte alors que le service worker NE RÉPOND
  //    PLUS (6 s sans rien) : on le relance — jamais si une republication a posé son
  //    témoin il y a moins de 10 min, une fois par 10 min au plus.
  if (code === undefined && typeof FORCE !== 'undefined' && FORCE === true) {   // (la fonction est aussi exécutée seule par audit-robustesse J4)
    let g = {};
    try { g = await chrome.storage.local.get(['vrmRepubVivante', 'vrmReparationForcee']); } catch (_) { return 'stockage'; }
    const t = Date.now();
    if (Number(g.vrmRepubVivante) > 0 && t - Number(g.vrmRepubVivante) < 10 * 60000) return 'republication';
    if (Number(g.vrmReparationForcee) > 0 && t - Number(g.vrmReparationForcee) < 10 * 60000) return 'deja';
    try { await chrome.storage.local.set({ vrmReparationForcee: t }); } catch (_) { return 'stockage'; }
    try { chrome.runtime.reload(); } catch (_) { return 'echec'; }
    return 'recharge';
  }
  // ⚠️ 5.356 : un service worker LENT (réveil, republication en cours) ne répondait pas
  //    en 6 s ⇒ rechargement : l'opération était coupée. On ne recharge que sur une
  //    version REÇUE et différente — sans réponse, rien (« pas su » ne vaut pas « périmé »).
  if (typeof code !== 'string' || !/^\d+\.\d+\.\d+$/.test(code)) return 'pas-su';
  let deja = null;
  try { deja = (await chrome.storage.local.get(REPARATION_STORE))[REPARATION_STORE] || null; } catch (_) { return 'stockage'; }
  if (deja && deja.cle === manif && Date.now() - Number(deja.at || 0) < 24 * 3600e3) return 'deja';
  try { await chrome.storage.local.set({ [REPARATION_STORE]: { cle: manif, at: Date.now(), vu: code == null ? '' : String(code) } }); } catch (_) { return 'stockage'; }
  try { chrome.runtime.reload(); } catch (_) { return 'echec'; }
  return 'recharge';
}

// ── LE SUIVI DES TRANSPORTEURS (5.290) ─────────────────────────────────────
// Firefox peut laisser NON accordés les sites des transporteurs (permissions d'hôte
// MV3) : le bouton ne s'affiche QUE dans ce cas, et seulement si ce navigateur sait
// les demander. `chrome.permissions.request` doit partir DANS le geste.
function lirePermisTransp(cb) {
  let fini = false;
  const fin = (v) => { if (fini) return; fini = true; cb(v); };
  setTimeout(() => fin(null), 1500);
  try { chrome.runtime.sendMessage({ from: 'cancale-popup', action: 'transpPermis' }, (r) => { try { void chrome.runtime.lastError; } catch (_) {} fin(r && r.ok ? r : null); }); } catch (_) { fin(null); }
}
const peutDemanderPermis = () => { try { return !!(chrome.permissions && typeof chrome.permissions.request === 'function'); } catch (_) { return false; } };
const PERMIS_MANQUE = (t) => !!(t && t.permis === false && Array.isArray(t.origines) && t.origines.length && peutDemanderPermis());
function rendreTranspPermis(t) {
  const box = document.getElementById('transpBox');
  if (!box) return;
  if (!PERMIS_MANQUE(t)) { box.hidden = true; return; }
  box.hidden = false;
  box.setAttribute('data-transp-permis', 'manque');
  const escT = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  poserHtml(box, `<p class="pied">${escT(T('tp_texte'))}</p>
    <div class="actions"><button class="lien" id="transpPermisBtn">${escT(T('tp_bouton'))}</button></div>
    <p class="pied" id="transpPermisEtat" hidden></p>`);
  const origines = t.origines.slice();
  document.getElementById('transpPermisBtn').addEventListener('click', () => {
    const btn = document.getElementById('transpPermisBtn');
    const etat = document.getElementById('transpPermisEtat');
    const dire = (ok) => {
      box.setAttribute('data-transp-permis', ok ? 'accorde' : 'refuse');
      if (etat) { etat.hidden = false; etat.textContent = T(ok ? 'tp_ok' : 'tp_refus'); }
      if (btn && ok) btn.remove();
    };
    let fini = false;
    const fin = (v) => { if (fini) return; fini = true; dire(v === true); };
    try {
      const r = chrome.permissions.request({ origins: origines }, (v) => { try { void chrome.runtime.lastError; } catch (_) {} fin(v); });
      if (r && typeof r.then === 'function') r.then(fin, () => fin(false));
    } catch (_) { fin(false); }
  });
}

// ── 5.460.1 (29 nov., Julien : « lorsque on appuie et que on est pas co sur l'extension ça ouvre le panneau au lieu d'un
//    petit onglet ») — CETTE PAGE DANS UN ONGLET, PAS CONNECTÉ ⇒ LE PANNEAU. Le menu de l'icône ne l'ouvre plus qu'une fois
//    connecté ; un ancien lien (menu d'une version d'avant, onglet rouvert) l'ouvrirait encore sur le formulaire. On demande
//    au service worker d'ouvrir le panneau (l'onglet `depuis`, sinon un onglet vinted.fr), puis l'onglet se ferme. Le service
//    worker muet ou un refus ⇒ la page comme avant (jamais un écran vide). Seulement au premier affichage : après « Se
//    déconnecter » ici, la page reste.
async function versLePanneauOuCharger() {
  const e = await lireEtat();
  if (e && (e.etat === 'deconnecte' || e.etat === 'expiree')) {
    try { document.body.setAttribute('data-vers-panneau', 'demande'); } catch (_) {}
    const r = await demander('ouvrirPanneauConnexion', { tab: DEPUIS }, 5000);
    if (r && r.ok) {
      try { document.body.setAttribute('data-vers-panneau', 'ouvert'); } catch (_) {}
      try { chrome.tabs.getCurrent((t) => { try { void chrome.runtime.lastError; } catch (_) {} if (t && Number.isInteger(t.id)) { try { chrome.tabs.remove(t.id, () => { try { void chrome.runtime.lastError; } catch (_) {} }); } catch (_) {} } else { try { window.close(); } catch (_) {} } }); } catch (_) { try { window.close(); } catch (_) {} }
      return;
    }
    try { document.body.setAttribute('data-vers-panneau', 'repli'); } catch (_) {}
  }
  if (e && e.etat === 'muet') charger(); else rendre(e);
  montrerMiseAJour(); if (VUE_ETAT) lancerListes();
}

// ── LA CARTE DU LOGO ET LA LISTE DES COMPTES : vrm-badge.js, inchangé ────────
// 5.332 : dans la carte d'un site, cette page charge le formulaire de la carte
// (vrm-badge.js en mode « cadre ») à l'origine de l'extension.
function lancerCadre() {
  try { document.body.replaceChildren(); } catch (_) {}
  globalThis.__vrmCadre = true;
  chargerBadge();
}
// 31 déc. (`badgecss`) Les feuilles du panneau ouvert (vrm-badge-css.js) d'abord, puis vrm-badge.js — dans cet ordre (`async = false`).
function chargerBadge() {
  const poser = (s) => { s.async = false; (document.head || document.documentElement).appendChild(s); };
  const css = document.createElement('script'); css.src = 'vrm-badge-css.js'; poser(css);
  const badge = document.createElement('script'); badge.src = 'vrm-badge.js'; poser(badge);
}
// 5.377 : « État de l'extension » (clic droit sur l'icône) montre aussi Favoris · Annonces ·
// Ventes du compte Vinted de ce navigateur (vrm-badge.js en mode « listes », lecture seule).
// 5.415 : seulement là (`vue=etat`) — « Connexion à VRM » ne montre que la connexion.
function lancerListes() {
  try {
    globalThis.__vrmListes = true;
    chargerBadge();
  } catch (_) {}
}
// ⚠️ 5.362 (revue, moyenne 68) — QUI PEUT M'ENCADRER. `popup.html` est accessible aux
//    pages de vinted, leboncoin, ebay, vestiaire et vrm.center : la carte et la
//    réparation ne s'affichent que posées par la PAGE PRINCIPALE (`parent === top`,
//    un seul ancêtre) d'un de ces sites — sinon rien.
const HOTES_CADRE = /^https:\/\/(?:vrm\.center|(?:[a-z0-9-]+\.)*(?:vinted\.(?:fr|com|it|de|be|nl|es|pt|at|lu|ie|fi|sk|lt|gr|hr)|leboncoin\.fr|ebay\.(?:fr|com|de|it|es)|vestiairecollective\.com))$/;   // (29 déc.) eBay.de/.it/.es : le manifeste leur ouvre popup.html
function cadreAutorise() {
  try {
    if (window.parent === window) return true;                 // pas encadré
    if (window.parent !== window.top) return false;             // un cadre DANS un cadre
    const anc = location.ancestorOrigins;
    if (anc && typeof anc.length === 'number') return anc.length === 1 && HOTES_CADRE.test(String(anc[0]));
    // Firefox : pas d'`ancestorOrigins` ; le référent dit qui nous a posés.
    let o = ''; try { o = new URL(document.referrer).origin; } catch (_) { o = ''; }
    return HOTES_CADRE.test(o);
  } catch (_) { return false; }
}

// ── 5.371 : « NOUVELLE VERSION DISPONIBLE » DANS LA FENÊTRE ───────────────────
// Installée À LA MAIN et plus ancienne que celle que sert vrm.center ⇒ « Télécharger »
// + 3 étapes ; venue d'une BOUTIQUE ⇒ rien (elle se met à jour seule).
const LIENS_PAQUET_FENETRE = ['https://vrm.center/VRM-extension.zip', 'https://vrm.center/VRM-Orion.xpi', 'https://vrm.center/VRM-Orion-dossier.zip'];
function montrerMiseAJour() {
  try {
    chrome.runtime.sendMessage({ from: 'cancale-popup', action: 'miseAJour' }, (m) => {
      try { void chrome.runtime.lastError; } catch (_) {}
      // 5.613 : aussi quand la configuration distante dit CETTE version trop ancienne pour une capacité (`depassees`).
      const depassee = Array.isArray(m && m.depassees) && m.depassees.length > 0;
      if (!m || !m.ok || !(m.nouvelle === true || depassee) || m.origine === 'boutique' || !(LIENS_PAQUET_FENETRE.includes(String(m.lien || '')) || /^https:\/\/vrm\.center\/versions\/VRM-extension-\d+\.\d+\.\d+\.zip$/.test(String(m.lien || '')))) return;
      const orion = m.paquet === 'orion';   // 5.691 (`etatunique`) : le PAQUET dit par le fond — un ordinateur n'a jamais le pas à pas d'Orion
      const bloc = document.createElement('section');
      bloc.className = 'maj';
      bloc.setAttribute('data-maj', String(m.servie || ''));
      if (depassee) bloc.setAttribute('data-maj-depassee', m.depassees.join(','));
      // (28 déc., relecture Web Store) les textes du panneau (vrm-ui.js `c_maj*`), dans SA langue : plus de français en dur.
      const TU = (k, v) => { try { return globalThis.VRM_UI.T(k, v); } catch (_) { return ''; } };
      const t = document.createElement('div'); t.style.fontWeight = '600'; t.textContent = depassee ? TU('c_maj_depassee') + (m.servie ? ' · ' + String(m.servie) : '') : TU('c_maj', { v: String(m.servie || '') }).trim();
      const a = document.createElement('a');
      a.href = m.lien; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('download', ''); a.setAttribute('data-maj-telecharger', '');
      a.textContent = TU('c_maj_b');   // 5.613 : le mot du bouton (il télécharge le paquet servi)
      const ol = document.createElement('ol');
      for (const x of (orion ? [TU('c_maj_orion1'), TU('c_maj_orion2'), T('maj_rouvre')] : [TU('c_maj_chrome1'), TU('c_maj_chrome2'), TU('c_maj_chrome3')])) { const li = document.createElement('li'); li.textContent = x; ol.appendChild(li); }
      bloc.append(t, a, ol);
      const tete = document.getElementById('tete');
      if (tete && tete.parentNode) tete.parentNode.insertBefore(bloc, tete.nextSibling); else document.body.prepend(bloc);
    });
  } catch (_) {}
}

// 18 déc. (Chrome Web Store) : partager ou non la session Vinted avec VRM — le
// même accord que la carte du logo sur vinted.fr (`accordJetons`, background.js).
// Pas répondu ⇒ aucun jeton ne part ; « Refuser » ⇒ fonctions du serveur éteintes.
async function montrerAccordJetons() {
  const r = await demander('accordJetons', { lire: true }, 5000);
  if (!r || !r.ok || r.connecte === false) { const b0 = document.getElementById('accord-jetons'); if (b0) b0.remove(); return; }   // pas su, ou pas connecté à VRM (l'accord est celui d'un compte VRM) ⇒ rien d'affiché
  const choix = r.choix === 'oui' || r.choix === 'non' ? r.choix : null;
  let bloc = document.getElementById('accord-jetons');
  if (!bloc) {
    bloc = document.createElement('section');
    bloc.id = 'accord-jetons';
    bloc.className = 'maj';
    const auth = document.getElementById('auth');
    if (auth && auth.parentNode) auth.parentNode.insertBefore(bloc, auth.nextSibling); else document.body.appendChild(bloc);
  }
  bloc.setAttribute('data-accord-jetons', choix || 'aucun'); if (choix === 'non') bloc.setAttribute('data-jetons-efface', r.efface === true ? 'oui' : 'non'); else bloc.removeAttribute('data-jetons-efface');
  const t = document.createElement('div'); t.style.fontWeight = '600';
  const TJ = (k) => { try { return globalThis.VRM_UI.T(k); } catch (_) { return ''; } };   // (27 déc.) les mêmes textes que le panneau, dans SA langue
  t.textContent = TJ(choix === 'oui' ? 'jt_partagee' : choix === 'non' ? 'jt_gardee' : 'jt_titre');
  const d = document.createElement('div'); d.className = 'gris';
  // (24 déc., Chrome Web Store) dire CE qui part, OÙ, POURQUOI, avant l'accord ; le lien vers la page de confidentialité.
  // (24 déc., banc extension-sobre S4) une phrase courte visible ; CE qui part, OÙ et POURQUOI sous « Pourquoi ? » (§7, ≤ 8 mots).
  d.textContent = TJ(choix === 'non' ? (r.efface === true ? 'jt_efface' : 'jt_pas_efface') : choix === 'oui' ? 'jt_d_oui' : 'jt_d_rien');
  d.setAttribute('data-jetons-quoi', '');
  if (choix !== 'non') {
    const pq = document.createElement('details'); pq.setAttribute('data-jetons-pourquoi', '');
    const sm = document.createElement('summary'); sm.textContent = TJ('jt_pourquoi'); sm.style.minHeight = '44px'; sm.style.cursor = 'pointer';
    const tx = document.createElement('div');
    tx.textContent = TJ(choix === 'oui' ? 'jt_p_oui' : 'jt_p_non') + ' ';
    const a = document.createElement('a'); a.href = 'https://vrm.center/legal/extension.html'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = TJ('jt_conf'); tx.appendChild(a);
    pq.append(sm, tx); d.appendChild(pq);
  }
  const boutons = [];
  const bouton = (texte, val) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'lien'; b.textContent = texte; b.setAttribute('data-accord-jetons-choix', val);
    b.addEventListener('click', async () => {
      boutons.forEach((x) => { x.disabled = true; });
      const ok = await demander('accordJetons', { choix: val }, 20000);
      if (!ok || !ok.ok) { d.textContent = TJ('jt_ko'); boutons.forEach((x) => { x.disabled = false; }); return; }
      montrerAccordJetons();
    });
    boutons.push(b); return b;
  };
  if (choix !== 'oui') bouton(TJ('jt_oui'), 'oui');
  if (choix !== 'non') bouton(TJ(choix === 'oui' ? 'jt_retirer' : 'jt_non'), 'non');
  bloc.replaceChildren(t, d, ...boutons);
}

// (29 déc., revue sécurité) LA FENÊTRE COMPLÈTE N'EST JAMAIS ENCADRÉE : seules la carte et la réparation se posent dans une page
//    (et seulement chez un site permis, `cadreAutorise`). Encadrée sans `?mode=carte|reparer` (ou `?mode=onglet`), une page
//    pouvait cacher « Autoriser » (accord des jetons), « Se déconnecter » ou un réglage sous un faux bouton : la page est vidée.
const ENCADREE = (() => { try { return window.top !== window; } catch (_) { return true; } })();
if (ENCADREE && !(REPARER || CARTE)) { try { document.body.setAttribute('data-cadre', 'refuse'); document.body.replaceChildren(); } catch (_) {} }
else if ((REPARER || CARTE) && !cadreAutorise()) { try { document.body.setAttribute('data-cadre', 'refuse'); document.body.replaceChildren(); } catch (_) {} }
else if (REPARER) reparerSiPerime().then((r) => { try { document.body.setAttribute('data-reparation', r); } catch (_) {} });
else if (CARTE) lancerCadre();
else if (ONGLET && !globalThis.__vrmOrionCompat) versLePanneauOuCharger();
else { charger(); montrerMiseAJour(); montrerAccordJetons(); if (VUE_ETAT) lancerListes(); }
