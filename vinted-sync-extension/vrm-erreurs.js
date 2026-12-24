// ── LES ERREURS DES SCRIPTS DE PAGE DE L'EXTENSION (5.799 ; écrit le 22 déc. en 5.748, jamais servie) ──────────
// Chargé en PREMIER dans chaque script de page (monde isolé) : une erreur non
// attrapée levée par NOTRE fichier (chrome-extension://<id>/…) est confiée au
// service worker (`vrm_erreur_page`), qui la nettoie, la range dans sa file et
// l'envoie au journal du propriétaire (api/_lib/journal-erreurs.js). Une erreur
// de la page (Vinted, Leboncoin…) ou d'une autre extension n'est PAS la nôtre :
// elle est ignorée. Rien d'autre : ni adresse de la page, ni contenu, ni pseudo.
(function () {
  try {
    if (globalThis.__vrmErreursPose) return;
    globalThis.__vrmErreursPose = true;
    const racine = chrome.runtime.getURL('');
    let n = 0;
    const ecran = () => { try { const h = String(location.hostname || ''); return /vinted\./.test(h) ? 'vinted' : /leboncoin\./.test(h) ? 'leboncoin' : /vestiairecollective\./.test(h) ? 'vestiaire' : /ebay\./.test(h) ? 'ebay' : /vrm\.center|localhost/.test(h) ? 'vrm' : 'autre'; } catch (_) { return 'autre'; } };
    const confier = (err, fichier) => {
      try {
        const pile = String((err && err.stack) || '');
        const aNous = String(fichier || '').startsWith(racine) || pile.split('\n').slice(0, 3).some((l) => l.indexOf(racine) >= 0);
        if (!aNous || n >= 10) return;          // au plus 10 par page ouverte
        n++;
        chrome.runtime.sendMessage({ type: 'vrm_erreur_page', message: String((err && err.message) || err || '').slice(0, 600), pile: pile.slice(0, 2000), ecran: ecran() }, () => { try { void chrome.runtime.lastError; } catch (_) {} });
      } catch (_) {}
    };
    addEventListener('error', (e) => { if (e && (e.error || e.message)) confier(e.error || { message: e.message }, e.filename); });
    addEventListener('unhandledrejection', (e) => { const r = e && e.reason; if (r instanceof Error) confier(r, ''); });
  } catch (_) {}
})();
