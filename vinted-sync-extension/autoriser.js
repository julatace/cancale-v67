// autoriser.js — la carte « Autoriser eBay ? » (23 déc., train 17).
// Julien : « l'extension ne va pas dans eBay, c'est l'application ». L'extension s'installe SANS droit sur eBay
// (`optional_host_permissions`) ; la première fois qu'il lance depuis l'app un geste eBay (Préparer sur eBay, l'étiquette
// déjà payée, les photos eBay), l'app ouvre CETTE carte (commande `autoriserEbay` du fond). Chrome ne laisse demander un
// droit d'hôte FACULTATIF que depuis une page de l'extension, dans un vrai geste : le bouton le demande, rien d'autre.
// Refusé ⇒ rien n'est lu ni fait sur eBay ; l'app le dit à côté du geste.
(() => {
  'use strict';
  const U = globalThis.VRM_UI;
  const T = (k, v) => (U ? U.T(k, v) : k);
  try { document.documentElement.lang = U ? U.langue() : 'fr'; } catch (_) {}
  const ORIGINES = ['https://*.ebay.fr/*', 'https://*.ebay.com/*', 'https://i.ebayimg.com/*'];
  const $ = (id) => document.getElementById(id);
  $('titre').textContent = T('ae_titre');
  $('texte').textContent = T('ae_texte');
  $('l_preparer').textContent = T('ae_preparer');
  $('l_etiquette').textContent = T('ae_etiquette');
  $('l_photos').textContent = T('ae_photos');
  $('autoriser').textContent = T('ae_autoriser');
  $('fermer').textContent = T('tt2_plus_tard');
  const dire = (code) => {
    const e = $('etat');
    e.hidden = false; e.setAttribute('data-autoriser-etat', code);
    e.textContent = T(code === 'ok' ? 'ae_ok' : code === 'sait-pas' ? 'tt_sait_pas' : 'ae_refus');
    if (code === 'ok') { const a = $('autoriser'); if (a) a.remove(); $('fermer').textContent = T('tt_p_fermer'); setTimeout(() => { try { window.close(); } catch (_) {} }, 2200); }
  };
  const sait = (() => { try { return !!(chrome.permissions && typeof chrome.permissions.request === 'function'); } catch (_) { return false; } })();
  if (!sait) { dire('sait-pas'); $('autoriser').remove(); }
  $('autoriser') && $('autoriser').addEventListener('click', () => {
    let fini = false;
    const suite = (accorde) => { if (fini) return; fini = true; dire(accorde === true ? 'ok' : 'refuse'); };
    try {
      // DANS le geste : la demande part avant toute autre attente.
      const r = chrome.permissions.request({ origins: ORIGINES }, (v) => { try { void chrome.runtime.lastError; } catch (_) {} suite(v); });
      if (r && typeof r.then === 'function') r.then(suite, () => suite(false));
    } catch (_) { suite(false); }
  });
  $('fermer').addEventListener('click', () => { try { window.close(); } catch (_) {} });
})();
