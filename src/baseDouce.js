// ══════════════════════════════════════════════════════════════════════════════
//  LA BASE N'EST PAS INFINIE (27 déc., panne de 20:27 UTC — un vendeur, un ordinateur, un iPhone, 10 000 requêtes en 12 min)
// ══════════════════════════════════════════════════════════════════════════════
//  Posée UNE fois sur `window.fetch`, la PREMIÈRE (src/main.jsx : sous toutes les autres gardes), pour les seules requêtes de
//  NOTRE base (`<base>/rest/v1/…`). Ce que les autres gardes et les écrans demandent ne change pas ; ici se décide COMMENT ça part :
//   · les motifs `id=like.harvest_35_conv_*` et `photo_marque_*` partent échappés (`_` est un joker : toutes les lignes `harvest…`,
//     toutes les empreintes de photos étaient parcourues) ; le reste (mesuré : aucun gain) ne change pas ;
//   · « la place 0, la place 1… » d'une liste part en UNE liste (src/tranches.js) ;
//   · au plus `VOL_MAX` lectures en même temps, `VOL_PEINE` dès que la base peine ; le reste attend son tour, `ATTENTE_MAX` au
//     plus — au-delà la lecture échoue comme une coupure (« pas su », jamais « rien ») ;
//   · la base répond mal (5xx, 408, 429, coupée, ou plus de `LENTE_MS`) `ECHECS_AVANT_PAUSE` fois de suite ⇒ les lectures se
//     taisent le temps d'une pause qui double (4 s → 2 min, ± 30 % au hasard, pour que mille navigateurs ne reviennent pas
//     ensemble), puis UNE lecture d'essai rouvre tout. SON toucher (moins de `GESTE_MS`) passe toujours, une écriture aussi ;
//   · l'app le dit UNE fois (`vrm:base-lente`, un mot court dans src/App.jsx) et garde ce qu'elle montrait.
//  Une écriture n'est ni retenue, ni rejouée ici : la file existante s'en charge.
// ══════════════════════════════════════════════════════════════════════════════
import { decouperTranches, recomposerTranches } from './tranches.js';

export const VOL_MAX = 12, VOL_PEINE = 3, ATTENTE_MAX = 150;
export const LENTE_MS = 5000, ECHECS_AVANT_PAUSE = 3, PAUSE_MIN_MS = 4000, PAUSE_MAX_MS = 120000, GESTE_MS = 4000, ESSAI_MAX_MS = 17000;
// (1er janv. 2027) LE TOUR DE PAROLE. Une file servie dans l'ordre d'arrivée : à l'ouverture de Ventes (~100 lectures), celles dont dépendent TOUS les
// chiffres de vente (annulations par e-mail, comptes Pro, état des transactions, e-mails de vente) attendaient derrière une soixantaine de
// lectures secondaires (empreintes de photos, SMS, salons…) : ventes reçues à 3,5 s, chiffres à 10,7 s, la copie inerte entre-temps (base à 1 s par
// réponse). Elles passent DEVANT dans la file, dans leur ordre d'arrivée ; ni une lecture de plus, ni une de plus à la fois (`VOL_MAX`).
const D_ABORD = /[?&]id=(eq\.(main|vinted_lbc_posted|panel_accounts_off|ebay_orders|ebay_comptes)(&|$)|in\.\((lbc_|harvest_\d+_(orders_|listings))|like\.(vente_annulee_email_|email_sale_\*&meta->>type=eq\.vente|harvest_[%*]_litige_|harvest_[%*]_conv_|harvest_[*]_profile&|harvest_\d+_(txn|releve)_[*]&|harvest_[%*]_txn_[%*]&(select=id&limit=1|or=\(updated_at)))/;
export function lectureDAbord(url) { let u = String(url); try { u = decodeURIComponent(u); } catch (_) {} return D_ABORD.test(u.replace(/\\_/g, '_')); }
export const EVT_BASE_LENTE = 'vrm:base-lente';

// La même règle que `motifIdExact` de l'extension (scripts/audit-v18-base.cjs les compare).
export function motifIdExact(url) {
  const u = String(url).replace(/([?&(,]id(?:=|\.)like\.)([^&,)]*)/g, (tout, tete, motif) => (/^(harvest_\d+_|photo_marque_)/.test(motif) ? tete + motif.replace(/(^|[^\\])_/g, '$1\\_').replace(/(^|[^\\])_/g, '$1\\_') : tout));
  // <bornes-like-regle> (28 déc., charge) Sous la RLS, `like` n'est pas « étanche » (leakproof) : PostgreSQL ne s'en sert JAMAIS
  //   pour l'index, et chaque lecture par famille relisait TOUTES les lignes du vendeur (mesuré en production : 60 % du temps de la
  //   base, 3 088 blocs par lecture). `>=` et `<` sur du texte le sont : la même lecture part avec ses bornes, prises sur la partie
  //   FIXE du motif (jusqu'au premier joker `*`, `%`, `_` non échappé) ; `like` reste le filtre, la réponse est la même.
  //   Borne haute : le préfixe suivi de U+FFFF (le poids le plus haut de la collation ICU de la base). Une seule famille par
  //   requête, hors `or=(…)`, jamais si des bornes sont déjà là. Préfixe de moins de 3 lettres ⇒ rien d'ajouté.
  const m = /[?&]id=like\.([^&]*)/.exec(u);
  if (!m || !/(^|\/)app_data\?/.test(u) || /[?&]id=(gte|gt|lt|lte)\./.test(u)) return u;
  let brut = m[1]; try { brut = decodeURIComponent(brut); } catch (_) { brut = brut.split('%')[0]; }
  let p = '';
  for (let i = 0; i < brut.length; i++) {
    const c = brut[i];
    if (c === '\\') { if (i + 1 < brut.length) { p += brut[++i]; continue; } break; }
    if (c === '*' || c === '%' || c === '_') break;
    p += c;
  }
  if (p.length < 3 || /[\uD800-\uDFFF\uFFFF]/.test(p)) return u;
  return `${u}&id=gte.${encodeURIComponent(p)}&id=lt.${encodeURIComponent(p)}%EF%BF%BF`;
}

export function creerBaseDouce(fetchOrig, base, opts = {}) {
  const prefixe = String(base || '').replace(/\/+$/, '') + '/rest/v1/';
  const maintenant = opts.maintenant || (() => Date.now()), alea = opts.alea || Math.random, dire = opts.dire || (() => {});
  const e = { actifs: 0, attente: [], dAbord: [], echecs: 0, palier: 0, jusqua: 0, essai: 0, geste: -1e12, stats: { parties: 0, retenues: 0, tranches: 0 } };
  const permis = () => (e.echecs > 0 || e.palier ? VOL_PEINE : VOL_MAX);
  const servir = () => { while ((e.dAbord.length || e.attente.length) && e.actifs < permis()) { e.actifs++; (e.dAbord.shift() || e.attente.shift())(); } };
  const place = (devant) => { if (e.actifs < permis()) { e.actifs++; return null; } if (e.attente.length + e.dAbord.length >= ATTENTE_MAX) return Promise.reject(new TypeError('vrm_base_occupee')); return new Promise((ok) => (devant ? e.dAbord : e.attente).push(ok)); };
  const rendre = () => { e.actifs = Math.max(0, e.actifs - 1); servir(); };
  const noter = (bien) => {
    if (bien) { const etait = e.palier; e.echecs = 0; e.palier = 0; e.jusqua = 0; if (etait) dire(false); return; }
    e.echecs++;
    if (e.echecs < ECHECS_AVANT_PAUSE || maintenant() < e.jusqua) return;
    const premier = !e.palier; e.palier = Math.min(e.palier + 1, 8);
    e.jusqua = maintenant() + Math.round(Math.min(PAUSE_MAX_MS, PAUSE_MIN_MS * 2 ** (e.palier - 1)) * (0.7 + alea() * 0.6));
    if (premier) dire(true);
  };
  const fermee = () => {
    const t = maintenant();
    if (!e.palier || t - e.geste < GESTE_MS) return false;
    if (t < e.jusqua || (e.essai && t - e.essai < ESSAI_MAX_MS)) return true;
    e.essai = t; return false;
  };
  const envoyer = (url, init, lecture) => {
    const t = maintenant(); e.stats.parties++;
    let p; try { p = Promise.resolve(fetchOrig(url, init)); } catch (x) { p = Promise.reject(x); }
    return p.then((r) => { const st = Number(r && r.status) || 0; noter(!(st >= 500 || st === 408 || st === 429) && maintenant() - t < LENTE_MS); e.essai = 0; return r; },
      // Une lecture annulée par SON appelant (changement d'écran) ne dit rien de la base ; la borne des 15 s (`vrmBorne`), si.
      (x) => { const annulee = x && x.name === 'AbortError' && !(init && init.vrmBorne); if (!annulee && !(typeof navigator !== 'undefined' && navigator.onLine === false)) noter(false); e.essai = 0; throw x; })
      .finally(() => { if (lecture) rendre(); });
  };
  const f = function (input, init) {
    const url0 = typeof input === 'string' ? input : (typeof URL !== 'undefined' && input instanceof URL ? input.href : null);
    if (!base || url0 == null || url0.indexOf(prefixe) !== 0) return fetchOrig(input, init);
    const m = String((init && init.method) || 'GET').toUpperCase(), url = motifIdExact(url0);
    if (m !== 'GET' && m !== 'HEAD') return envoyer(url, init, false);
    // (1er janv.) La question « la base répond-elle ? » (`REQUETE_SONDE_BASE`, src/PorteConfidentialite.jsx) part toujours, sans tour
    // d'attente : retenue ici, elle revenait « coupée » — un simple 429 passait pour une base morte, VRM se disait hors ligne, puis
    // en sortait 15 s plus tard en effaçant l'heure du début de la panne.
    if (url.indexOf('id=eq.__sonde__') > 0) return envoyer(url, init, false);
    if (fermee()) { e.stats.retenues++; return Promise.reject(new TypeError('vrm_base_lente')); }
    const d = m === 'GET' ? decouperTranches(url) : null;
    if (d) e.stats.tranches++;
    // Annulée pendant qu'elle attendait son tour : elle ne part pas, et ne dit rien de la base.
    const part = () => { if (init && init.signal && init.signal.aborted) { rendre(); return Promise.reject(new DOMException('annulée', 'AbortError')); } return envoyer(d ? d.avec(d.autres.concat(d.listes)) : url, init, true); };
    let attente; try { attente = place(lectureDAbord(url)); } catch (x) { return Promise.reject(x); }
    const p = attente ? attente.then(part) : part();
    if (!d) return p;
    return p.then(async (r) => {
      if (!r || !r.ok) return r;
      const j = await r.json(), h = {};
      for (const k of ['content-type', 'content-range']) { const v = r.headers && r.headers.get ? r.headers.get(k) : null; if (v) h[k] = v; }
      return new Response(JSON.stringify(Array.isArray(j) ? j.map((x) => recomposerTranches(x, d)) : j), { status: r.status, headers: h });
    });
  };
  return { fetch: f, geste: () => { e.geste = maintenant(); }, etat: () => ({ ...e, attente: e.attente.length + e.dAbord.length, dAbord: e.dAbord.length, lente: !!e.palier }) };
}

// Installe la règle, une fois. Le dernier état reste lisible (`window.__vrmBaseDouce.etat()`) pour un écran monté après.
export function installerBaseDouce(base) {
  try {
    if (typeof window === 'undefined' || typeof window.fetch !== 'function' || window.__vrmBaseDouce) return null;
    const b = creerBaseDouce(window.fetch.bind(window), base, { dire: (lente) => { try { window.dispatchEvent(new CustomEvent(EVT_BASE_LENTE, { detail: { lente } })); } catch (_) {} } });
    window.fetch = b.fetch; window.__vrmBaseDouce = b;
    for (const g of ['pointerdown', 'keydown']) window.addEventListener(g, b.geste, { capture: true, passive: true });
    return b;
  } catch (_) { return null; }
}
