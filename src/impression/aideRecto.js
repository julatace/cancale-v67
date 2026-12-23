// ════════════════════════════════════════════════════════════════════════════
//  L'AIDE « RECTO VERSO », UNE SEULE FOIS (22 déc.)
//  Julien : « quand j'imprime, ça met recto verso d'office […] Je veux pas de recto verso. »
//  Le PDF DEMANDE une seule face (src/impression/uneFace.js) ; ce qu'aucun PDF ne peut forcer (pilote réglé en
//  recto-verso, imprimante changée dans la fenêtre, iPhone) se règle UNE fois dans la fenêtre d'impression, et Chrome
//  retient ce choix pour l'imprimante. ⇒ au PREMIER « Imprimer » de cet appareil, la carte du geste (AideRecto.jsx)
//  s'ouvre avant la fenêtre d'impression ; « Imprimer » continue. Jamais une question oui/non, jamais deux fois.
//  Revoir : Réglages → Imprimante (« Revoir l'aide »).
//  Le « vu » est rangé sur CET appareil (le réglage de Chrome l'est aussi) : une commodité, pas une donnée.
// ════════════════════════════════════════════════════════════════════════════
// ⚠️⚠️ (23 déc., 15 h 43, Julien : « je sais pas pourquoi ça me demande impression recto verso quand j'imprime un bordereau. Ça,
// tu me le dégages. Je veux jamais que ça me demande ça ; il faut jamais que ce soit recto verso. ») La carte ne s'ouvre PLUS
// JAMAIS d'elle-même : « Imprimer » ouvre directement la fenêtre d'impression (`avantImpression` lance `suite` tout de suite,
// `aideRectoDue` vaut toujours faux). Restent, sans rien demander : le PDF une seule face (`/Duplex /Simplex`,
// src/impression/uneFace.js), une feuille par bordereau, `posePrefsImpression`. « Revoir l'aide » (Réglages → Imprimante)
// reste une explication qu'on ouvre soi-même. Remplace la décision du 22 déc. ci-dessus (audit-une-face R).
export const CLE_AIDE_RECTO = 'vrm_aide_recto_vue';

const ecoutes = new Set();
let ouverte = null;   // { suite, revoir } tant que la carte est montrée

export const aideRectoDue = () => false;
export const marquerAideRectoVue = () => { try { localStorage.setItem(CLE_AIDE_RECTO, String(Date.now())); } catch (_) {} };

const poser = (v) => { ouverte = v; for (const f of ecoutes) { try { f(v); } catch (_) {} } };
export const ecouterAideRecto = (f) => { ecoutes.add(f); f(ouverte); return () => ecoutes.delete(f); };

// Avant d'imprimer : la première fois, la carte (marquée vue dès qu'elle s'ouvre), puis `suite` sur « Imprimer » ;
// sinon `suite` tout de suite. Personne pour la montrer (aucune coque montée) ⇒ `suite` tout de suite.
export const avantImpression = (suite) => { if (typeof suite === 'function') suite(); };   // (23 déc.) jamais de carte : imprimer, tout de suite
// Depuis les Réglages : la même carte, sans impression derrière.
export const revoirAideRecto = () => poser({ suite: null, revoir: true });
export const fermerAideRecto = (continuer) => {
  const v = ouverte; poser(null);
  if (continuer && v && typeof v.suite === 'function') { try { v.suite(); } catch (_) {} }
};
export const aideRectoOuverte = () => !!ouverte;
// La suite en attente (pour la lancer APRÈS que la carte a quitté l'écran : AideRecto.jsx, flushSync).
export const suiteAideRecto = () => (ouverte && typeof ouverte.suite === 'function' ? ouverte.suite : null);
