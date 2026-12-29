// (24 déc., Chrome Web Store) Les textes de la page de désinstallation (5 langues, celle du navigateur) et le lien
// « Envoyer par e-mail » : un mailto vers l'adresse de contact (/legal/editeur.js), le texte qu'IL a écrit + la version
// de l'extension lue dans l'adresse (`?v=`). Aucun envoi réseau, aucune lecture, rien rangé.
(function () {
  var T = {
    fr: { titre: 'L’extension VRM est retirée', donnees: 'Tes données restent dans VRM : rien n’est effacé.', reinstaller: 'Réinstaller l’extension', pourquoi: 'Pourquoi tu pars ?', facultatif: '(facultatif)', envoyer: 'Envoyer par e-mail', note: 'Rien ne part tout seul : ton e-mail s’ouvre, tu choisis d’envoyer.', sujet: 'Extension VRM retirée', version: 'Version de l’extension', doc: 'Extension VRM retirée · VRM' },
    en: { titre: 'The VRM extension was removed', donnees: 'Your data stays in VRM: nothing is deleted.', reinstaller: 'Reinstall the extension', pourquoi: 'Why are you leaving?', facultatif: '(optional)', envoyer: 'Send by email', note: 'Nothing is sent on its own: your email app opens, you choose to send.', sujet: 'VRM extension removed', version: 'Extension version', doc: 'VRM extension removed · VRM' },
    es: { titre: 'La extensión VRM se ha quitado', donnees: 'Tus datos siguen en VRM: no se borra nada.', reinstaller: 'Reinstalar la extensión', pourquoi: '¿Por qué te vas?', facultatif: '(opcional)', envoyer: 'Enviar por correo', note: 'Nada se envía solo: se abre tu correo y tú decides enviarlo.', sujet: 'Extensión VRM quitada', version: 'Versión de la extensión', doc: 'Extensión VRM quitada · VRM' },
    it: { titre: 'L’estensione VRM è stata rimossa', donnees: 'I tuoi dati restano in VRM: non viene cancellato nulla.', reinstaller: 'Reinstalla l’estensione', pourquoi: 'Perché te ne vai?', facultatif: '(facoltativo)', envoyer: 'Invia per e-mail', note: 'Nulla parte da solo: si apre la tua e-mail e scegli tu se inviare.', sujet: 'Estensione VRM rimossa', version: 'Versione dell’estensione', doc: 'Estensione VRM rimossa · VRM' },
    de: { titre: 'Die VRM-Erweiterung wurde entfernt', donnees: 'Deine Daten bleiben in VRM: Nichts wird gelöscht.', reinstaller: 'Erweiterung neu installieren', pourquoi: 'Warum gehst du?', facultatif: '(optional)', envoyer: 'Per E-Mail senden', note: 'Nichts wird automatisch gesendet: Dein E-Mail-Programm öffnet sich, du entscheidest.', sujet: 'VRM-Erweiterung entfernt', version: 'Version der Erweiterung', doc: 'VRM-Erweiterung entfernt · VRM' }
  };
  var langue = 'fr';
  try {
    var l = String((navigator.languages && navigator.languages[0]) || navigator.language || 'fr').slice(0, 2).toLowerCase();
    if (T[l]) langue = l;
  } catch (_) {}
  var t = T[langue];
  document.documentElement.lang = langue;
  document.title = t.doc;
  var noeuds = document.querySelectorAll('[data-t]');
  for (var i = 0; i < noeuds.length; i++) { var k = noeuds[i].getAttribute('data-t'); if (t[k]) noeuds[i].textContent = t[k]; }
  var version = '';
  try { var v = new URLSearchParams(location.search).get('v') || ''; if (/^\d+(?:\.\d+){0,3}$/.test(v)) version = v; } catch (_) {}
  // 29 déc. : « Réinstaller » mène à la fiche de l'extension sur le Chrome Web Store, jamais à un zip ; pas de fiche ⇒ pas de bouton.
  var store = '';
  try { var sid = new URLSearchParams(location.search).get('store') || ''; if (/^[a-p]{32}$/.test(sid)) store = sid; } catch (_) {}
  var re = document.getElementById('reinstaller');
  if (re) { if (store) re.setAttribute('href', 'https://chromewebstore.google.com/detail/' + store); else re.hidden = true; }
  var ed = (window.VRM_EDITEUR || {});
  var email = /^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']+$/.test(String(ed.email || '').trim()) ? String(ed.email).trim() : '';
  var zone = document.getElementById('pourquoi');
  var bouton = document.getElementById('envoyer');
  document.body.setAttribute('data-desinstallee', email ? 'mailto' : 'sans-adresse');
  function maj() {
    var texte = String(zone.value || '').trim();
    if (!email || !texte) { bouton.setAttribute('aria-disabled', 'true'); bouton.setAttribute('href', '#'); return; }
    var corps = texte + (version ? '\n\n' + t.version + ' : ' + version : '');
    bouton.setAttribute('aria-disabled', 'false');
    bouton.setAttribute('href', 'mailto:' + email + '?subject=' + encodeURIComponent(t.sujet) + '&body=' + encodeURIComponent(corps));
  }
  zone.addEventListener('input', maj);
  bouton.addEventListener('click', function (e) { if (bouton.getAttribute('aria-disabled') === 'true') e.preventDefault(); });
  if (!email) { var cacher = [bouton, zone, document.querySelector('label[for="pourquoi"]'), document.querySelector('[data-t="note"]')]; for (var j = 0; j < cacher.length; j++) if (cacher[j]) cacher[j].hidden = true; }
  maj();
})();
