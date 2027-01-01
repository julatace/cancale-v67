// ════════════════════════════════════════════════════════════════════════════
//  CHARGER SEULEMENT CE QUE L'ÉCRAN MONTRÉ MONTRE (10 déc. 2026, lot chargement-rapide)
// ════════════════════════════════════════════════════════════════════════════
//  Julien (10 déc.) : « ça doit être beaucoup plus rapide de chargement. Ne cherche pas forcément toutes les pages : tu
//  cherches seulement les informations qu'on voit, et au fur et à mesure ça doit charger. »
//
//  Mesuré avant ce lot (banc lectures-ouverture, base au volume, 390) : à l'ouverture de N'IMPORTE QUEL écran, les mêmes
//  ~120 lectures partaient, dont celles que seul un AUTRE écran montre (la cloche « À faire » d'Aujourd'hui et toutes ses
//  lectures de sites, les têtes d'Aujourd'hui…). Elles se disputaient le réseau et le fil avec les lectures de l'écran ouvert.
//
//  La règle : chaque LOT DE LECTURES se déclare ici, avec les écrans qui le MONTRENT dès leur ouverture (`LECTURES_ECRAN`).
//  Ouvert sur un de ces écrans, le lot part tout de suite (rien ne change). Ouvert ailleurs, il attend que l'écran montré
//  soit PRÊT (son `AttenteEcran` conclu : `noterEcranPret`), puis un moment de repos du navigateur (`requestIdleCallback`) ;
//  passer sur un écran qui le montre le libère aussitôt. Au plus `PLAFOND_MS` dans tous les cas : un écran qui ne se dit
//  jamais prêt ne retient rien au-delà.
//
//  Ce que ça NE change PAS (et ce qui le garde) :
//   · aucune lecture n'est retirée ni changée : mêmes adresses, mêmes projections, mêmes réponses ; un lot retenu part plus
//     tard, une fois, tel quel. Une lecture ratée reste « pas su » (null) pour son appelant, comme avant ;
//   · un lot inconnu d'ici n'est jamais retenu (`apresEcran` d'un nom absent part tout de suite) ;
//   · les lectures qui décident d'un NUMÉRO (dressings, commandes, `main`, numéros) ne sont pas ici : leur ordre d'arrivée
//     compte (§5) — elles partent comme avant ;
//   · rien n'est lu avant la session : ce module ne fait que retarder des lectures que leurs appelants lancent déjà après elle.
// ════════════════════════════════════════════════════════════════════════════

// Les lots, et les écrans (onglets `tab`) qui les montrent dès leur ouverture.
//  · `cloche` : le passage « À faire » (centre de notifications, src/App.jsx) — Aujourd'hui le montre en tête ; ailleurs ce
//    n'est qu'une pastille, calculée une fois l'écran montré.
//  · `tetesJournee` : les lectures de tête d'Aujourd'hui parties avec les commandes (`prechargerDemarrage`) — colis Mondial
//    Relay, suivis, bordereaux reçus par e-mail ; Ventes montre aussi les bordereaux, Achats les suivis.
export const LECTURES_ECRAN = {
  cloche: ['journee'],
  // (11 déc., train A) Annonces lit AUSSI les bordereaux reçus par e-mail (Comptabilite, `curSub === 'annonces'`) : retenu là,
  //   le préchargement repartait après l'écran prêt (~7 s à la 2ᵉ ouverture), une fois le premier lu oublié par `onCloudReady`
  //   ⇒ les mêmes bordereaux lus DEUX fois (banc budget-vitesse, Annonces 2ᵉ ouverture). Ici, ils partent ensemble, une fois.
  tetesJournee: ['journee', 'ventes', 'achats', 'cat_bord', 'annonces'],
};
// (27 déc., vitesse) Un moteur caché (`MoteurCache`, src/App.jsx) n'est montré par AUCUN écran : il attend toujours « prêt ».
LECTURES_ECRAN['moteurCache:achats'] = [];
export const PLAFOND_MS = 8000;
export const REPOS_MS = 1500;   // le délai que `requestIdleCallback` accorde au plus après « prêt »

const etat = { courant: '', pret: false, depuis: 0 };
const attentes = new Set();   // { lot, ok }

const maintenant = () => Date.now();
// Le journal des bancs (`window.__vrmJournalLecturesEcran`, un tableau posé par le banc) : chaque onglet, chaque « montré »,
// chaque lot libéré, daté par `performance.now()`. Rien n'est noté sans lui.
const noter = (quoi, x) => { try { const j = typeof window !== 'undefined' && window.__vrmJournalLecturesEcran; if (Array.isArray(j) && j.length < 500) j.push({ quoi, x, t: Math.round(performance.now()) }); } catch (_) {} };
const mutation = () => { try { return typeof window !== 'undefined' && window.__vrmMutationLecturesEcran === 'tout'; } catch (_) { return false; } };

export function ecranMontre(lot, ecran = etat.courant) {
  const l = LECTURES_ECRAN[lot];
  return !l || l.includes(String(ecran || ''));
}

function liberer(pred) {
  for (const a of [...attentes]) if (pred(a)) { attentes.delete(a); noter('libere', a.lot); try { a.ok(); } catch (_) {} }
}

// L'onglet affiché (appelé par la coque à chaque rendu : seul un CHANGEMENT compte).
export function noterEcran(ecran) {
  const e = String(ecran || '');
  if (e === etat.courant) return;
  etat.courant = e; etat.pret = false; etat.depuis = maintenant();
  noter('ecran', e);
  liberer((a) => ecranMontre(a.lot, e));
}

// L'écran montré est prêt (son attente est conclue) : ce qui attendait part au prochain repos du navigateur.
export function noterEcranPret(ecran) {
  const e = String(ecran || '');
  if (e && e !== etat.courant) return;
  if (etat.pret) return;
  etat.pret = true;
  noter('pret', e || etat.courant);
  // (19 déc., ventes-rapide) Les lectures apprises pour la prochaine ouverture s'arrêtent ici (src/lecturesAvance.js).
  try { if (typeof window !== 'undefined' && window.__vrmLecturesAvance) window.__vrmLecturesAvance.ecranPret(); } catch (_) {}
  const go = () => { liberer(() => true); premierMontre(); };
  try { if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') { window.requestIdleCallback(go, { timeout: REPOS_MS }); return; } } catch (_) {}
  setTimeout(go, 0);
}

// (1er janv. 2027, première ouverture) LE PREMIER ÉCRAN DE LA PAGE EST MONTRÉ (une fois pour toutes) : ce que la coque monte sans rien montrer (les
// portes « compte relié », « VRM a décidé », factures, la fête d'une vente, les écoutes) téléchargeait son code AVANT lui. Il part juste après, au
// même repos que les lectures retenues ; `PLAFOND_MS` au plus si aucun écran ne se dit prêt (base en panne).
let _premier = false, _premierT = 0; const _premierAttend = new Set();
function premierMontre() { if (_premier) return; _premier = true; clearTimeout(_premierT); noter('premier', etat.courant); for (const f of [..._premierAttend]) { try { f(); } catch (_) {} } _premierAttend.clear(); }
export const premierEcranEstMontre = () => _premier;
export function apresPremierEcran(f) {
  if (_premier) { f(); return () => {}; }
  if (!_premierT) _premierT = setTimeout(premierMontre, PLAFOND_MS);
  _premierAttend.add(f); return () => { _premierAttend.delete(f); };
}

// Une promesse qui se tient quand le lot peut partir. Un lot que l'écran montré montre (ou un lot inconnu) : tout de suite.
export function apresEcran(lot, opts = {}) {   // opts.plafondMs : borne propre à l'appelant
  // Coque pas encore montée (le préchargement du démarrage part avant elle) : on attend qu'elle dise son onglet (ou le plafond).
  if (mutation() || !LECTURES_ECRAN[lot] || (etat.courant && (ecranMontre(lot) || etat.pret))) { noter('direct', lot); return Promise.resolve(); }
  noter('retenu', lot);
  return new Promise((ok) => {
    const a = { lot, ok: () => { clearTimeout(a.t); ok(); } };
    a.t = setTimeout(() => { attentes.delete(a); noter('plafond', lot); ok(); }, opts.plafondMs != null ? opts.plafondMs : PLAFOND_MS);
    attentes.add(a);
  });
}

// Pour les audits : l'état (lecture seule) et une remise à zéro.
export const etatLecturesEcran = () => ({ ...etat, enAttente: attentes.size });
export function _reinitialiser() { etat.courant = ''; etat.pret = false; etat.depuis = 0; _premier = false; clearTimeout(_premierT); _premierT = 0; _premierAttend.clear(); for (const a of attentes) clearTimeout(a.t); attentes.clear(); }

// ── LA PORTE, POSÉE SUR `fetch` (comme les autres gardes) ──────────────────────
// Certaines lignes ne sont lues QUE pour un écran (ou une feuille) précis, par plusieurs appelants dispersés : plutôt que
// de retenir chacun, leurs adresses se déclarent ici (`RETENUES` : le lot, et le motif de l'`id` lu). Une LECTURE (GET) de
// notre base dont le filtre d'`id` (un seul, `eq.` ou `like.`) correspond attend `apresEcran(lot)` — puis part telle quelle
// (même adresse, mêmes en-têtes, même réponse). Une écriture, une route, une autre table, un `Request` : jamais retenus.
export const RETENUES = [
  // La pastille et le journal de la cloche (src/App.jsx `compterNonLuesNotifs`) : sa feuille s'ouvre d'un geste.
  { lot: 'cloche', id: /^push_journal(_lu)?$/ },
  // La veille des chiffres et les contrôles de nuit : la carte d'Aujourd'hui (`VeilleJournee`) et Fiabilité (Réglages).
  { lot: 'veille', id: /^vrm_(veille_chiffres|controle_nuit|controle_installation)$/ },
  // Les relances de Ventes (`RelancesVentes`).
  { lot: 'relances', id: /^vrm_relances_/ },
  // « Depuis ta dernière visite » (src/capteNotif/FeuilleArrivee.jsx) : une FEUILLE posée par-dessus l'écran ouvert, lue une
  // fois l'écran montré. Aujourd'hui le montre aussi dans sa carte « Sur tes annonces aujourd'hui » (src/aujourdhui/) : là, tout de suite.
  { lot: 'arrivee', id: /^capte_journal_/ },
];
LECTURES_ECRAN.veille = ['journee', 'settings'];
LECTURES_ECRAN.relances = ['ventes'];
LECTURES_ECRAN.arrivee = ['journee'];

// Le filtre d'id d'une adresse `app_data?…` (ce qui suit `/rest/v1/`) : la valeur du SEUL paramètre `id`
// (`eq.x` ⇒ x ; `like.x_*` ⇒ x_*). Plusieurs filtres, `or=`, `in.(…)` : null (jamais retenu).
export function idLu(chemin) {
  const c = String(chemin || '');
  const q = c.indexOf('?');
  if (q < 0 || c.slice(0, q) !== 'app_data') return null;
  let id = null;
  for (const morceau of c.slice(q + 1).split('&')) {
    const i = morceau.indexOf('=');
    const k = i < 0 ? morceau : morceau.slice(0, i);
    if (k === 'or' || k === 'and') return null;
    if (k !== 'id') continue;
    if (id != null) return null;
    let v = morceau.slice(i + 1);
    try { v = decodeURIComponent(v); } catch (_) { return null; }
    const m = /^(eq|like)\.(.+)$/.exec(v);
    if (!m) return null;
    id = m[2].replace(/\\/g, '');
  }
  return id;
}
export function lotRetenu(chemin) {
  const id = idLu(chemin);
  if (id == null) return null;
  const r = RETENUES.find((x) => x.id.test(id));
  return r ? r.lot : null;
}

export function creerPorteEcran(fetchOrig, base) {
  const prefixe = String(base || '').replace(/\/+$/, '') + '/rest/v1/';
  return function (input, init) {
    try {
      const url = typeof input === 'string' ? input : (typeof URL !== 'undefined' && input instanceof URL ? input.href : null);
      const methode = String((init && init.method) || 'GET').toUpperCase();
      if (url && methode === 'GET' && url.indexOf(prefixe) === 0) {
        const lot = lotRetenu(url.slice(prefixe.length));
        if (lot) return apresEcran(lot).then(() => fetchOrig(input, init));
      }
    } catch (_) {}
    return fetchOrig(input, init);
  };
}
export function installerPorteEcran(base) {
  try {
    if (typeof window === 'undefined' || window.__vrmPorteEcran || typeof window.fetch !== 'function') return;
    window.fetch = creerPorteEcran(window.fetch.bind(window), base);
    window.__vrmPorteEcran = true;
  } catch (_) {}
}
