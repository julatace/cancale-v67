// tiers.js — 5.486 (1er déc.) — la page « Achats d'un autre outil Vinted ».
// Chrome ne laisse demander un droit d'hôte FACULTATIF que depuis une page de l'extension, dans un vrai geste :
// ce bouton le demande (domaines des outils tiers seulement), puis le fond allume la lecture de la FORME
// (`tiersAllumer` : il revérifie que le droit est accordé). Refusé ⇒ rien n'est lu, rien n'est enregistré.
(() => {
  'use strict';
  const U = globalThis.VRM_UI;
  const T = (k, v) => (U ? U.T(k, v) : k);
  try { document.documentElement.lang = U ? U.langue() : 'fr'; } catch (_) {}
  // 5.515 : + kops.gg (son domaine actuel) et les deux adresses de l'autre outil nommées en clair (déjà couvertes par *.v-tools.com).
  const ORIGINES = ['https://getkops.com/*', 'https://*.getkops.com/*', 'https://v-tools.com/*', 'https://*.v-tools.com/*', 'https://kops.gg/*', 'https://*.kops.gg/*', 'https://dashboard.v-tools.com/*', 'https://custom.v-tools.com/*'];
  const $ = (id) => document.getElementById(id);
  $('titre').textContent = T('tt_p_titre');
  $('texte').textContent = T('tt_p_texte');
  $('pied').textContent = T('tt_p_pied');
  $('autoriser').textContent = T('tt_p_autoriser');
  $('fermer').textContent = T('tt_p_fermer');
  const dire = (code) => {
    const e = $('etat');
    e.hidden = false; e.setAttribute('data-tiers-etat', code);
    e.textContent = T(code === 'ok' ? 'tt_p_ok' : code === 'sait-pas' ? 'tt_sait_pas' : 'tt_p_refus');
    if (code === 'ok') $('autoriser').remove();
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
