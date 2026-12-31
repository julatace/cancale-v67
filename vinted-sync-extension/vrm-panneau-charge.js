// ═════════════════════════════════════════════════════════════════════════════
//  LE PANNEAU À LA DEMANDE (28 déc., `panneaudemande`) — le petit chargeur, injecté dans chaque page.
//
//  Mesuré le 27 déc. (audit du panneau) : 4,2 Mo de scripts injectés dans CHAQUE page Vinted, panneau ouvert ou non.
//  Les fichiers qui ne servent QU'AU panneau ouvert (Gestion, E-mails, Parrainage, photos en vrac, formulaire,
//  dépôt, cloud, pages Mon compte / Abonnement, tuto) ne sont plus dans le manifeste : la liste est
//  `FICHIERS_PANNEAU` (background.js, <fichiers-panneau>). Le fond les injecte dans CET onglet
//  (`chrome.scripting.executeScript`, fichiers DU paquet, jamais de code distant) au premier besoin :
//  le logo survolé ou touché, le panneau qui s'ouvre (au toucher, repris après un rechargement, lien de l'app).
//  Ils restent ensuite dans la page (leur monde isolé) : la deuxième ouverture ne recharge rien.
//  Orion, Firefox, Safari : ces fichiers restent DÉCLARÉS dans leur manifeste (scripts/zip-extension.cjs
//  `avecPanneauDeclare`) ⇒ `pret()` est vrai d'emblée et rien n'est demandé.
//  Ce fichier ne lit rien chez Vinted et n'écrit rien : il demande au fond, et dit si le panneau est complet.
//    VRM_PANNEAU_CHARGE.pret()     → true si les fichiers du panneau sont là
//    VRM_PANNEAU_CHARGE.charger()  → Promise<bool> (une seule demande à la fois ; false = refusée ou muette)
//  Règle tenue par scripts/audit-panneau-demande.cjs et le banc scripts/bancs/panneau-a-la-demande.cjs.
// ═════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_PANNEAU_CHARGE) return;
  // <panneau-modules> Ce que posent les fichiers de FICHIERS_PANNEAU : tous là ⇒ le panneau est complet.
  const PRESENTS = () => !!(globalThis.VRM_DEPOT && globalThis.VRM_VRAC_REGLES && globalThis.VRM_FORMULAIRE && globalThis.VRM_VRAC
    && globalThis.VRM_PARRAINAGE && globalThis.__vrmMailsRegles && globalThis.VRM_MAILS && globalThis.VRM_PAGES && globalThis.VRM_FAVAUTO
    && globalThis.__vrmGestionRegles && globalThis.VRM_GESTION && globalThis.VRM_CLOUD && globalThis.vrmTuto && globalThis.VRM_RELIER
    && globalThis.VRM_BADGE_CSS && globalThis.VRM_PILULE);
  // </panneau-modules>
  let fait = false, vol = null;
  const pret = () => fait || PRESENTS();
  function charger() {
    if (pret()) return Promise.resolve(true);
    if (vol) return vol;
    vol = new Promise((ok) => {
      let fini = false;
      const finir = (v) => { if (fini) return; fini = true; ok(v); };
      const t = setTimeout(() => finir(pret()), 8000);   // un fond muet ne laisse jamais le panneau caché
      try {
        chrome.runtime.sendMessage({ from: 'vrm-badge', action: 'chargerPanneau' }, (r) => {
          try { void chrome.runtime.lastError; } catch (_) {}
          clearTimeout(t);
          if (r && r.ok === true) fait = true;
          finir(pret());
        });
      } catch (_) { clearTimeout(t); finir(false); }
    }).then((v) => { vol = null; return v; });
    return vol;
  }
  globalThis.VRM_PANNEAU_CHARGE = Object.freeze({ pret, charger });
})();
