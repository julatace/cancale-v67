// autoriser.js — la carte « Autoriser … ? » (23 déc., train 17 pour eBay ; train 18, 5.793, pour Leboncoin et Vestiaire).
// Julien : « l'extension ne va pas dans eBay, c'est l'application ». L'extension s'installe SANS droit sur eBay, Leboncoin ni
// Vestiaire (`optional_host_permissions`) ; l'app (ou « Autoriser » de l'Accueil) ouvre CETTE carte : `?site=ebay` (commande
// `autoriserEbay`), `?site=sites` (Leboncoin et Vestiaire ensemble), `?site=leboncoin`, `?site=vestiaire` (commande
// `autoriserSites`). Chrome ne laisse demander un droit d'hôte FACULTATIF que depuis une page de l'extension, dans un vrai
// geste : le bouton le demande, rien d'autre. Refusé ⇒ rien n'est lu ni fait sur ces sites ; l'app le dit à côté du geste.
// Accordé (Leboncoin, Vestiaire) ⇒ le fond enregistre leurs scripts (`sitesAccorder`, sur `permissions.onAdded`).
(() => {
  'use strict';
  const U = globalThis.VRM_UI;
  const T = (k, v) => (U ? U.T(k, v) : k);
  try { document.documentElement.lang = U ? U.langue() : 'fr'; } catch (_) {}
  const LBC = 'https://*.leboncoin.fr/*', VC = 'https://*.vestiairecollective.com/*';
  // (29 déc.) Les bordereaux PDF de Vestiaire sont sur un stockage S3 : cet accès n'est plus obligatoire, il part AVEC Vestiaire
  //  (background.js `SITES_FACULTATIFS.vestiaire`, mêmes origines : la demande et la vérification disent la même chose).
  const S3 = 'https://*.amazonaws.com/*';
  // (24 déc.) eBay.de, eBay.it, eBay.es demandés avec eBay.fr et eBay.com, dans le même toucher : l'étiquette déjà payée
  // d'une vente sur ces sites (background.js `ORIGINES_EBAY_PAYS`).
  const CARTES = {
    ebay: { origines: ['https://*.ebay.fr/*', 'https://*.ebay.com/*', 'https://i.ebayimg.com/*', 'https://*.ebay.de/*', 'https://*.ebay.it/*', 'https://*.ebay.es/*'], lettre: 'e', titre: 'ae_titre', texte: 'ae_texte', lignes: ['ae_preparer', 'ae_etiquette', 'ae_photos'], bouton: 'ae_autoriser', ok: 'ae_ok', refus: 'ae_refus' },
    sites: { origines: [LBC, VC, S3], lettre: 'L·V', titre: 'as_titre', texte: 'as_texte', lignes: ['as_lire', 'as_gestes', 'as_rien'], bouton: 'as_autoriser', ok: 'as_ok', refus: 'as_refus' },
    leboncoin: { origines: [LBC], lettre: 'L', titre: 'as_titre_lbc', texte: 'as_texte', lignes: ['as_lire', 'as_gestes', 'as_rien'], bouton: 'as_autoriser_lbc', ok: 'as_ok', refus: 'as_refus' },
    vestiaire: { origines: [VC, S3], lettre: 'V', titre: 'as_titre_vc', texte: 'as_texte', lignes: ['as_lire', 'as_gestes', 'as_rien'], bouton: 'as_autoriser_vc', ok: 'as_ok', refus: 'as_refus' },
  };
  // (1er janv. 2027) Une carte n'est proposée que si CE paquet déclare ses accès (le paquet de la boutique n'a ni Leboncoin ni Vestiaire :
  // Chrome refuserait la demande). Manifeste illisible ⇒ comme avant.
  const declares = (() => { try { const m = chrome.runtime.getManifest(); return [].concat(m.optional_host_permissions || [], m.host_permissions || [], m.optional_permissions || [], m.permissions || []); } catch (_) { return null; } })();
  const offerte = (s) => !declares || CARTES[s].origines.every((o) => declares.includes(o));
  let site = 'ebay';
  try { const s = new URLSearchParams(location.search).get('site'); if (s && CARTES[s] && offerte(s)) site = s; } catch (_) {}
  const C = CARTES[site];
  const $ = (id) => document.getElementById(id);
  try { document.body.setAttribute('data-autoriser-carte', site); } catch (_) {}
  const lettre = document.querySelector('.tete .outil'); if (lettre) lettre.textContent = C.lettre;
  $('titre').textContent = T(C.titre);
  $('texte').textContent = T(C.texte);
  ['l_preparer', 'l_etiquette', 'l_photos'].forEach((id, i) => { const e = $(id); if (e) e.textContent = T(C.lignes[i]); });
  $('autoriser').textContent = T(C.bouton);
  $('fermer').textContent = T('tt2_plus_tard');
  const dire = (code) => {
    const e = $('etat');
    e.hidden = false; e.setAttribute('data-autoriser-etat', code);
    e.textContent = T(code === 'ok' ? C.ok : code === 'sait-pas' ? 'tt_sait_pas' : C.refus);
    if (code === 'ok') { const a = $('autoriser'); if (a) a.remove(); $('fermer').textContent = T('tt_p_fermer'); setTimeout(() => { try { window.close(); } catch (_) {} }, 2600); }
  };
  const sait = (() => { try { return !!(chrome.permissions && typeof chrome.permissions.request === 'function'); } catch (_) { return false; } })();
  if (!sait) { dire('sait-pas'); $('autoriser').remove(); }
  $('autoriser') && $('autoriser').addEventListener('click', () => {
    let fini = false;
    const suite = (accorde) => { if (fini) return; fini = true; dire(accorde === true ? 'ok' : 'refuse'); };
    try {
      // DANS le geste : la demande part avant toute autre attente.
      const r = chrome.permissions.request({ origins: C.origines }, (v) => { try { void chrome.runtime.lastError; } catch (_) {} suite(v); });
      if (r && typeof r.then === 'function') r.then(suite, () => suite(false));
    } catch (_) { suite(false); }
  });
  $('fermer').addEventListener('click', () => { try { window.close(); } catch (_) {} });
})();
