// ════════════════════════════════════════════════════════════════════════════
//  (30 nov., lot S5 du diagnostic `2026-11-30-structure-donnees.md`) LE STOCKAGE DE L'APPAREIL LU UNE FOIS, EN MÉMOIRE.
//
//  Mesuré à l'ouverture (390 px, ×4, base inventée `_base-volume`) : `load()` faisait `getItem` + `JSON.parse` à
//  CHAQUE appel — `vinted_account_labels` lu ~26 000 fois (`nomCompte` par ligne, à chaque rendu),
//  `vinted_annonce_numeros` (les fiches, des centaines de Ko chez lui) re-parsé ~53 fois.
//
//  Ici, par clé : le TEXTE rangé (`brut`, `null` = absente) et, une fois parsée, la VALEUR. La mémoire d'une clé est
//  oubliée à CHAQUE écriture, quel que soit l'écrivain :
//    · dans cet onglet : `Storage.prototype.setItem / removeItem / clear` sont enveloppés (sur `localStorage`
//      seulement) — `save()`, `ecrireCopieLocale`, la fusion du nuage, et les ~180 écritures directes des modules
//      passent TOUTES par là, sans qu'aucune ait à y penser (une écriture future aussi) ;
//    · dans un autre onglet (ou un cadre) : l'évènement `storage` (clé `null` = tout vidé ⇒ tout oublié).
//  Et `getItem` lui-même est servi par cette mémoire (le TEXTE, immuable) : les ~200 lectures directes du stockage hors de
//  `load` (session, comptes supprimés, file d'envoi…) n'ont plus à aller au stockage.
//  (L'extension ne fait que LIRE le stockage de vrm.center — bridge.js, oauth-retour.js ; vérifié le 30 nov.)
//
//  ⚠️ UN APPELANT QUI MODIFIE CE QU'IL A LU ne doit pas abîmer la mémoire : `lireValeur` rend une COPIE DE SURFACE
//  (liste : `slice`, objet : `{...}`). Mesuré (scripts/audit-memoire-locale.cjs + banc `lectures-locales`, `GELER=1`) :
//  les appelants qui modifient le font au premier niveau (`t[id] = …`, `delete cur[k]`, `push`) — couvert par la copie ;
//  aucun ne modifie un niveau plus bas. `GELER=1` (banc) gèle la valeur gardée en profondeur : une modification
//  profonde lève une erreur visible au banc, au lieu de passer en silence.
//  ⚠️ Une lecture qui ÉCHOUE (stockage refusé) n'est PAS gardée : l'appelant retrouve l'exception d'aujourd'hui
//  (`load` ⇒ la valeur par défaut). Un texte illisible (JSON abîmé) est gardé comme tel : `lireValeur` relève la même
//  erreur à chaque appel, `load` garde son comportement (défaut + avertissement).
// ════════════════════════════════════════════════════════════════════════════

const _memo = new Map();   // clé → { brut: string|null, lu?: true, val?, err? }
// ⚠️ Le stockage est RELU à chaque appel (`window.localStorage`) : le mode exemple (src/modeExemple.js) le remplace par
// un stockage en mémoire qui n'est pas un `Storage` (ses écritures ne passent pas par l'enveloppe) — celui-là n'est
// jamais gardé en mémoire ici (`_garde` faux : chaque lecture va au stockage, comme avant). Un stockage qui change
// d'identité vide la mémoire.
let _ls = null, _garde = false, _get = null;
const Stockage = () => (typeof globalThis !== 'undefined' ? globalThis.Storage : undefined);   // le constructeur `Storage` du navigateur
const stockage = () => {
  let ls = null;
  try { ls = typeof window !== 'undefined' ? window.localStorage : null; } catch (_) { ls = null; }
  if (ls !== _ls) { _memo.clear(); _ls = ls; _garde = !!ls && typeof Stockage() === 'function' && ls instanceof Stockage(); }
  return ls;
};
const stats = { brut: 0, getItem: 0, parse: 0, oublis: 0 };

const oublier = (k) => { stats.oublis++; if (k == null) _memo.clear(); else _memo.delete(String(k)); };

// L'enveloppe des écritures — posée une fois, sur le prototype (un `localStorage.setItem = …` poserait une CLÉ).
const poserEnveloppe = () => {
  if (typeof Stockage() !== 'function') return;
  const P = Stockage().prototype;
  if (P.__vrmMemoire) return;
  const set = P.setItem, rem = P.removeItem, clr = P.clear;
  _get = P.getItem;
  try {
    Object.defineProperty(P, '__vrmMemoire', { value: true });
    // Les LECTURES directes (`localStorage.getItem`, ~200 endroits hors de `load`) servies par la même mémoire : un texte
    // est immuable, aucun appelant ne peut l'abîmer. Un autre stockage (sessionStorage, mode exemple) va au stockage.
    // ⚠️ Seulement si personne n'enveloppe encore `getItem` (src/versionDonnees.js, posé APRÈS : src/main.jsx importe ce module
    //    en premier) : une enveloppe posée avant la nôtre ne verrait pas les lectures servies par la mémoire.
    if (!P.__vrmVersion) P.getItem = function (k) { if (this === stockage() && _garde) return lireBrut(k); return _get.call(this, k); };
    // Le MÊME texte réécrit (une publication refaite à l'identique) : la mémoire reste juste, la valeur parsée est gardée.
    P.setItem = function (k, v) { try { return set.call(this, k, v); } finally { if (this === _ls) { const m = _memo.get(String(k)); if (!(m && m.brut === String(v))) oublier(k); } } };
    P.removeItem = function (k) { try { return rem.call(this, k); } finally { if (this === _ls) oublier(k); } };
    P.clear = function () { try { return clr.call(this); } finally { if (this === _ls) oublier(null); } };
  } catch (_) {}
};
poserEnveloppe();
try {
  // En CAPTURE : sur la fenêtre, avant les écouteurs `storage` de l'app (qui relisent aussitôt la clé).
  if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { try { if (!e || (e.storageArea && e.storageArea !== _ls)) return; oublier(e.key); } catch (_) {} }, true);
} catch (_) {}

// Le TEXTE rangé sous `k` (comme `localStorage.getItem`) — lu une fois, puis en mémoire. Un échec lève (rien gardé).
export const lireBrut = (k) => {
  k = String(k);
  stats.brut++;
  const ls = stockage();
  if (!ls) throw new Error('stockage absent');
  const m = _garde ? _memo.get(k) : null;
  if (m) return m.brut;
  stats.getItem++;
  const b = _garde && _get ? _get.call(ls, k) : ls.getItem(k), brut = b == null ? null : b;
  if (_garde) _memo.set(k, { brut });
  return brut;
};

const geler = (v) => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const x of Object.values(v)) geler(x); } return v; };
const copieSurface = (v) => (Array.isArray(v) ? v.slice() : (v && typeof v === 'object' ? { ...v } : v));

// La VALEUR parsée de `k` (copie de surface), `undefined` si la clé est absente ou vide. Un JSON abîmé lève
// (la même erreur que `JSON.parse`, à chaque appel).
export const lireValeur = (k) => {
  const brut = lireBrut(k);
  if (!brut) return undefined;
  const m = _garde ? _memo.get(String(k)) : null;
  if (m && m.brut === brut && m.lu) { if (m.err) throw m.err; return copieSurface(m.val); }
  stats.parse++;
  let val, err = null;
  try { val = JSON.parse(brut); } catch (e) { err = e; }
  try { if (!err && globalThis.__vrmMemoireGelee) geler(val); } catch (_) {}
  if (m && m.brut === brut) { m.lu = true; m.val = val; m.err = err; }
  if (err) throw err;
  return copieSurface(val);
};

// Pour les bancs et le panneau « Sécurité des données » : combien de lectures servies, combien parties au stockage.
export const statsMemoireLocale = () => ({ ...stats, cles: _memo.size });
export const oublierMemoireLocale = oublier;
try { if (typeof window !== 'undefined') window.__vrmMemoireLocale = { stats: statsMemoireLocale, lire: (k) => { try { return lireValeur(k); } catch (_) { return undefined; } } }; } catch (_) {}
