// tiers.js — la carte « Lire Kops dans VRM ? » (5.486, refaite le 18 déc. en 5.700 ; 5.753 : + Souk, et l'offre).
// Julien (18 déc.) : « il faut accepter dans Vinted et pas dans Kops […] c'est vraiment pas ouf ». Cette carte s'ouvre LÀ
// OÙ IL EST : le fond pose, sur l'onglet kops.gg / v-tools.com / souk.to qui n'a pas le droit, un badge sur l'icône VRM et
// CETTE page comme fenêtre de l'icône (`?outil=kops|vtools|souk`). Chrome ne laisse demander un droit d'hôte FACULTATIF que
// depuis une page de l'extension, dans un vrai geste : le bouton le demande (les domaines de CET outil seulement — 5.753 :
// le droit est par outil), puis le fond allume la lecture (`tiersAllumer` revérifie le droit) et pose aussitôt le robot sur
// les onglets déjà ouverts — sans recharger. Refusé ⇒ rien n'est lu, rien n'est enregistré.
// 5.753 (21 déc., `vtoolssouk` — Julien : « ça demande l'autorisation pour lire (abonnement à 20 €) ») : `&offre=non` ⇒ la
// carte dit que lire V-Tools / Souk est dans l'offre Toutes les plateformes (20 €) ; AUCUN droit n'est demandé, rien n'est lu,
// le seul geste ouvre les offres dans VRM.
(() => {
  'use strict';
  const U = globalThis.VRM_UI;
  const T = (k, v) => (U ? U.T(k, v) : k);
  try { document.documentElement.lang = U ? U.langue() : 'fr'; } catch (_) {}
  const OUTILS = {
    kops: { nom: 'Kops', initiale: 'K', origines: ['https://getkops.com/*', 'https://*.getkops.com/*', 'https://kops.gg/*', 'https://*.kops.gg/*'] },
    vtools: { nom: 'V-Tools', initiale: 'V', origines: ['https://v-tools.com/*', 'https://*.v-tools.com/*'] },
    souk: { nom: 'Souk', initiale: 'S', origines: ['https://souk.to/*', 'https://*.souk.to/*'] },
  };
  const $ = (id) => document.getElementById(id);
  let outil = 'kops', horsOffre = false;
  try { const q = new URLSearchParams(location.search); const o = q.get('outil'); if (OUTILS[o]) outil = o; horsOffre = q.get('offre') === 'non'; /* 5.753 (suite) : Kops aussi (Tout VRM seul) */ } catch (_) {}
  const NOM = OUTILS[outil].nom;
  const ORIGINES = OUTILS[outil].origines;
  document.body.setAttribute('data-tiers-outil', outil);
  if (horsOffre) document.body.setAttribute('data-tiers-offre', 'non');
  $('initiale').textContent = OUTILS[outil].initiale;
  $('titre').textContent = T(horsOffre ? 'tt3_offre_titre' : 'tt2_titre', { o: NOM });
  $('texte').textContent = horsOffre ? T('tt3_offre_texte') : T('tt2_texte', { o: NOM });
  $('l_comptes').textContent = T('tt2_comptes');
  $('l_achats').textContent = T('tt2_achats');
  $('l_messages').textContent = T('tt2_messages');
  $('autoriser').textContent = T(horsOffre ? 'tt3_offre_voir' : 'tt_p_autoriser');
  $('fermer').textContent = T('tt2_plus_tard');
  const dire = (code) => {
    const e = $('etat');
    e.hidden = false; e.setAttribute('data-tiers-etat', code);
    e.textContent = code === 'ok' ? T('tt2_ok', { o: NOM }) : T(code === 'sait-pas' ? 'tt_sait_pas' : code === 'refuse' ? 'tt_p_refus' : 'tt_p_echec');   // (29 déc.) accordé puis raté côté fond ⇒ le geste, pas « refusé »
    if (code === 'ok') { const a = $('autoriser'); if (a) a.remove(); $('fermer').textContent = T('tt_p_fermer'); setTimeout(() => { try { window.close(); } catch (_) {} }, 2200); }
  };
  if (horsOffre) {
    // Hors offre : jamais de demande de droit ; le bouton ouvre les offres de VRM (Paramètres → Abonnement).
    $('autoriser').addEventListener('click', () => {
      try { chrome.tabs.create({ url: 'https://vrm.center/?tab=settings&section=abonnement', active: true }); } catch (_) {}
      try { window.close(); } catch (_) {}
    });
    $('fermer').addEventListener('click', () => { try { window.close(); } catch (_) {} });
    return;
  }
  const sait = (() => { try { return !!(chrome.permissions && typeof chrome.permissions.request === 'function'); } catch (_) { return false; } })();
  if (!sait) { dire('sait-pas'); $('autoriser').remove(); }
  $('autoriser') && $('autoriser').addEventListener('click', () => {
    let fini = false;
    const suite = (accorde) => {
      if (fini) return; fini = true;
      if (accorde !== true) { dire('refuse'); return; }
      try { chrome.runtime.sendMessage({ from: 'vrm-tiers-page', action: 'activer' }, (r) => { try { void chrome.runtime.lastError; } catch (_) {} dire(r && r.ok ? 'ok' : (r && r.code) || 'echec'); }); } catch (_) { dire('echec'); }
    };
    try {
      // DANS le geste : la demande part avant toute autre attente.
      const r = chrome.permissions.request({ origins: ORIGINES }, (v) => { try { void chrome.runtime.lastError; } catch (_) {} suite(v); });
      if (r && typeof r.then === 'function') r.then(suite, () => suite(false));
    } catch (_) { suite(false); }
  });
  $('fermer').addEventListener('click', () => { try { window.close(); } catch (_) {} });
})();
