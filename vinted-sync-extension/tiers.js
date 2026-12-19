// tiers.js — la carte « Lire Kops dans VRM ? » (5.486, refaite le 18 déc. en 5.700).
// Julien (18 déc.) : « il faut accepter dans Vinted et pas dans Kops […] c'est vraiment pas ouf ». Cette carte s'ouvre LÀ
// OÙ IL EST : le fond pose, sur l'onglet kops.gg / v-tools.com qui n'a pas le droit, un badge sur l'icône VRM et CETTE page
// comme fenêtre de l'icône (`?outil=kops|vtools`). Chrome ne laisse demander un droit d'hôte FACULTATIF que depuis une page
// de l'extension, dans un vrai geste : le bouton le demande (domaines des outils seulement), puis le fond allume la lecture
// (`tiersAllumer` revérifie le droit) et pose aussitôt le robot sur les onglets déjà ouverts — sans recharger.
// Refusé ⇒ rien n'est lu, rien n'est enregistré.
(() => {
  'use strict';
  const U = globalThis.VRM_UI;
  const T = (k, v) => (U ? U.T(k, v) : k);
  try { document.documentElement.lang = U ? U.langue() : 'fr'; } catch (_) {}
  const ORIGINES = ['https://getkops.com/*', 'https://*.getkops.com/*', 'https://v-tools.com/*', 'https://*.v-tools.com/*', 'https://kops.gg/*', 'https://*.kops.gg/*'];
  const $ = (id) => document.getElementById(id);
  let outil = 'kops'; try { outil = new URLSearchParams(location.search).get('outil') === 'vtools' ? 'vtools' : 'kops'; } catch (_) {}
  const NOM = outil === 'vtools' ? 'V-Tools' : 'Kops';
  document.body.setAttribute('data-tiers-outil', outil);
  $('initiale').textContent = outil === 'vtools' ? 'V' : 'K';
  $('titre').textContent = T('tt2_titre', { o: NOM });
  $('texte').textContent = T('tt2_texte', { o: NOM });
  $('l_comptes').textContent = T('tt2_comptes');
  $('l_achats').textContent = T('tt2_achats');
  $('l_messages').textContent = T('tt2_messages');
  $('autoriser').textContent = T('tt_p_autoriser');
  $('fermer').textContent = T('tt2_plus_tard');
  const dire = (code) => {
    const e = $('etat');
    e.hidden = false; e.setAttribute('data-tiers-etat', code);
    e.textContent = code === 'ok' ? T('tt2_ok', { o: NOM }) : T(code === 'sait-pas' ? 'tt_sait_pas' : 'tt_p_refus');
    if (code === 'ok') { const a = $('autoriser'); if (a) a.remove(); $('fermer').textContent = T('tt_p_fermer'); setTimeout(() => { try { window.close(); } catch (_) {} }, 2200); }
  };
  const sait = (() => { try { return !!(chrome.permissions && typeof chrome.permissions.request === 'function'); } catch (_) { return false; } })();
  if (!sait) { dire('sait-pas'); $('autoriser').remove(); }
  $('autoriser') && $('autoriser').addEventListener('click', () => {
    let fini = false;
    const suite = (accorde) => {
      if (fini) return; fini = true;
      if (accorde !== true) { dire('refuse'); return; }
      try { chrome.runtime.sendMessage({ from: 'vrm-tiers-page', action: 'activer' }, (r) => { try { void chrome.runtime.lastError; } catch (_) {} dire(r && r.ok ? 'ok' : (r && r.code) || 'refuse'); }); } catch (_) { dire('refuse'); }
    };
    try {
      // DANS le geste : la demande part avant toute autre attente.
      const r = chrome.permissions.request({ origins: ORIGINES }, (v) => { try { void chrome.runtime.lastError; } catch (_) {} suite(v); });
      if (r && typeof r.then === 'function') r.then(suite, () => suite(false));
    } catch (_) { suite(false); }
  });
  $('fermer').addEventListener('click', () => { try { window.close(); } catch (_) {} });
})();
