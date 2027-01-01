// ════════════════════════════════════════════════════════════════════════════
//  UNE LECTURE IDENTIQUE NE PART QU'UNE FOIS (16 octobre, « app plus rapide »)
// ════════════════════════════════════════════════════════════════════════════
//  Mesuré au banc `scripts/bancs/vitesse.cjs` (base inventée au volume de la
//  sienne, aller-retour simulé à 150 ms) : ouvrir Ma journée faisait 72 à 77
//  lectures de NOTRE base, dont 16 à 21 STRICTEMENT IDENTIQUES (même adresse,
//  même session, même page `Range`) — `lbc_ventes` ×5, `ebay_orders` ×5,
//  `vinted_lbc_posted` ×4, `ebay_listings` ×4, la liste des transactions ×2
//  (deux pages chacune)… Ventes, Colis et Messages en faisaient 31 à 45. Chaque
//  écran, chaque passage du centre de notifications relit à sa façon : les
//  corriger un par un, c'était trente endroits et autant de conflits.
//  ⇒ Une seule règle, au niveau de `fetch` : une lecture GET de NOTRE base
//  (`{base}/rest/v1/…`) identique à une lecture EN COURS, ou finie il y a moins
//  de `FENETRE_MS`, reçoit la MÊME réponse (une copie : chaque appelant lit son
//  propre corps). Rien d'autre ne change : mêmes adresses, mêmes réponses.
//
//  ⚠️ CE QUI N'EST JAMAIS PARTAGÉ — et c'est ce qui garde les règles du dossier :
//   · un ÉCHEC (statut ≠ 2xx, réseau coupé) n'est pas gardé une fois revenu :
//     la lecture suivante réessaie. « Pas su » reste « pas su » pour chacun
//     (§4.1 retourné, « rien lu ne vaut pas rien »), jamais figé ;
//   · toute ÉCRITURE vers notre base (POST, PATCH, DELETE…) vide tout, à son
//     départ ET à son retour : une lecture faite après une écriture voit
//     l'écriture ;
//   · un signal de l'extension (`vrm:ext` — « ventes rangées », « bordereau
//     rangé »…) vide tout : l'extension écrit en base sans passer par l'app, et
//     son signal est justement ce qui fait relire ;
//   · une lecture avec `signal` (annulable) ou un `Request` passe telle quelle ;
//     une ÉCRITURE Request invalide quand même les lectures, sans lire son corps ;
//   · une lecture EN COURS ne se partage que `VOL_MAX_MS` (22 oct., revue) :
//     une requête perdue (réseau qui change, iPhone qui se réveille) ne répond
//     jamais, et elle captait toutes les lectures identiques jusqu'à une
//     écriture — « ↻ Actualiser » sur l'écran Leboncoin ne relançait plus
//     rien. Passé ce délai, la lecture suivante repart sur le réseau ;
//   · les requêtes à Vinted ne passent JAMAIS par ici (l'app ne les fait pas, et
//     §3 interdit de les regrouper ou paralléliser) : seule l'adresse de notre
//     base est concernée.
//  La clé porte l'adresse ET les en-têtes qui changent la réponse (session,
//  `Range`, `Prefer`, `Accept`) : deux vendeurs, deux pages, deux formes de
//  réponse ne se mélangent jamais.
// ════════════════════════════════════════════════════════════════════════════

export const FENETRE_MS = 2000;
// Plus court que l'attente de `lireReceptionLeboncoin` (12 s) : un « Actualiser »
// fait après une lecture pendue part sur le réseau au lieu de la rejoindre.
export const VOL_MAX_MS = 8000;
export const MAX_ENTREES = 256;
// (4 déc., audit-vitesse) Une lecture `no-store` ne rejoint qu'une lecture identique partie il y a au plus ce délai.
export const JOINT_STRICT_MS = 100;
// (31 oct., banc vitesse) Un passage de FOND — la cloche, l'agent eBay — n'est
// pas un geste : il recalcule ce qu'il y a à faire, une réponse de quelques
// secondes lui va aussi bien qu'une neuve. Il le DÉCLARE (`vrmFond: true`) et
// reçoit alors une réponse réussie de moins de `FENETRE_FOND_MS` — jamais
// d'avant une écriture de la ligne ni d'avant un signal de l'extension, qui
// vident le partage comme pour tout le monde. Mesuré au téléphone (processeur
// ×4) : la cloche arrivait 2 à 4 s après Ma journée et relisait `lbc_ventes`,
// `vinted_lbc_posted`, `ebay_orders`, `ebay_listings`, `ebay_programmees`. Une
// lecture sans le drapeau (un écran, « ↻ Actualiser ») garde la fenêtre courte.
export const FENETRE_FOND_MS = 15000;
// (5 déc., vitesse-ouverture) JAMAIS DEUX LECTURES IDENTIQUES EN VOL. Une écriture (ou un signal) retire du partage la
// lecture EN COURS : la lecture identique demandée APRÈS ne peut pas la rejoindre (elle pourrait rendre la ligne d'avant
// l'écriture) et partait aussitôt — deux requêtes identiques sur le réseau en même temps (banc charge-navigateur, « coupe » :
// `ebay_programmees` ×2 à l'ouverture de Ventes, le passage de la cloche relancé pendant sa lecture). Elle attend maintenant
// que la lecture retirée ait fini (au plus `ATTENTE_VOL_MS`, et jamais une lecture pendue au-delà de `VOL_MAX_MS`), puis part :
// une réponse NEUVE, partie après l'écriture — rien n'est servi d'avant, une requête de moins en vol.
export const ATTENTE_VOL_MS = 1500;
// (27 déc., Julien : « beaucoup trop longue à charger, remettre la priorité ») UN MOTEUR MONTÉ EN COULISSES NE RELIT PAS TOUT. Mesuré (copie
// de ses données, Achats) : les outils de retrait, montés cachés 7 à 10 s après l'écran, refaisaient TOUTES ses lectures — une
// centaine d'adresses identiques, hors des 2 s. `fondPendant(ms)` (posé par `MoteurCache`, App.jsx, juste avant de monter) : pendant ce
// court moment, une lecture identique réussie il y a moins de `FENETRE_MOTEUR_MS` sert. Tout le reste tient : un échec n'est jamais
// gardé, une écriture ou un signal de l'extension vide, `no-store` et `signal` passent. SON toucher y met fin aussitôt (`finFond`) :
// « ↻ Actualiser » relit toujours.
export const FENETRE_MOTEUR_MS = 30000;
// (28 déc., Julien : « l'application doit être beaucoup plus rapide » ; la base tombée le 27 déc.) L'OUVERTURE DE L'APP EST UN MONTAGE EN
// COULISSES. Mesuré (banc reseau-onglets, base au volume réel, 1512 px) : 176 lectures à l'ouverture, dont 17 STRICTEMENT IDENTIQUES — chaque
// module (comptes, liste noire, sites, transactions 220 Ko ×2, bordereaux…) relisait la même adresse plus de 2 s après le précédent.
// `ouverturePendant(ms)` (posé à l'installation) : pendant l'ouverture, au plus `OUVERTURE_MAX_MS`, une lecture identique RÉUSSIE de moins de
// `FENETRE_MOTEUR_MS` sert, comme pour un moteur monté en coulisses. Tout le reste tient : un échec n'est jamais gardé, une écriture ou un
// signal de l'extension vide, la veille qui voit une ligne écrite retire les lectures qui la portent (`neuf`), `no-store` et `signal` passent,
// et SON premier toucher y met fin (`finFond`).
export const OUVERTURE_MAX_MS = 40000;
// (27 déc., panne de la base) LES E-MAILS NE SONT ÉCRITS QUE PAR LE SERVEUR (`email_*`, `vente_email_*`, `depart_*`) : 712 lectures en 12 minutes,
// relues à chaque mot de l'extension — qui n'écrit jamais ces lignes. Une lecture identique réussie leur sert `FENETRE_SERVEUR_MS`, et un
// signal de l'extension ne la périme plus. Ce qui la périme : la veille qui voit UNE de ces lignes écrite (`vrm:neuf`), toute écriture de
// l'app ou d'une route, et SON toucher (une lecture demandée après un geste repart, comme avant).
export const FENETRE_SERVEUR_MS = 90000;
const RE_LIGNE_SERVEUR = /^(email|vente\\?_email|depart)\\?_/;
export function ligneDuServeur(chemin) {
  const c = String(chemin || ''), q = c.indexOf('?');
  if ((q < 0 ? c : c.slice(0, q)) !== 'app_data') return false;
  const r = q < 0 ? '' : c.slice(q + 1), m = r.match(/(?:^|&)id=(?:eq|like)\.[^&]*/g);
  // (un `or=` sur `meta` ne change pas la famille ; un `or=` sur `id`, si)
  return !!(m && m.length === 1 && !/[(,]id\./.test(r) && RE_LIGNE_SERVEUR.test(m[0].replace(/^&?id=(eq|like)\./, '')));
}
const ENTETES_CLE = ['authorization', 'apikey', 'range', 'range-unit', 'prefer', 'accept', 'accept-profile', 'x-vrm-equipe'];

const lireEntete = (h, nom) => {
  if (!h) return '';
  try {
    if (typeof Headers !== 'undefined' && h instanceof Headers) return h.get(nom) || '';
    if (Array.isArray(h)) { const p = h.find((x) => x && String(x[0]).toLowerCase() === nom); return p ? String(p[1]) : ''; }
    for (const k of Object.keys(h)) if (k.toLowerCase() === nom) return String(h[k]);
  } catch (_) {}
  return '';
};

// ── QUELLES LIGNES UNE ÉCRITURE TOUCHE-T-ELLE ? (31 oct.) ───────────────────
// `chemin` : ce qui suit `/rest/v1/`. Rend la liste des `id` écrits dans
// `app_data`, ou `null` quand on ne sait pas le dire (autre table, `rpc/`,
// filtre `like`, corps illisible, aucun id, la ligne `main`) ⇒ tout est vidé.
const PAS_PRECIS = new Set(['main']);
function filtresId(requete) {
  const out = [];
  for (const morceau of String(requete || '').split('&')) {
    const i = morceau.indexOf('=');
    if (i < 0) continue;
    let k, v;
    try { k = decodeURIComponent(morceau.slice(0, i)); v = decodeURIComponent(morceau.slice(i + 1)); } catch (_) { return null; }
    if (k === 'or' || k === 'and' || k === 'not.or' || k === 'not.and') return null;
    if (k === 'id') out.push(v);
  }
  return out;
}
export function idsEcrits(chemin, methode, corps, avecMain = false) {
  const c = String(chemin || '');
  const q = c.indexOf('?');
  const table = q < 0 ? c : c.slice(0, q);
  if (table !== 'app_data') return null;
  let ids = [];
  if (methode === 'POST') {
    if (typeof corps !== 'string') return null;
    let j; try { j = JSON.parse(corps); } catch (_) { return null; }
    const lignes = Array.isArray(j) ? j : [j];
    for (const l of lignes) { if (!l || typeof l !== 'object' || typeof l.id !== 'string' || !l.id) return null; ids.push(l.id); }
  } else if (methode === 'PATCH' || methode === 'DELETE') {
    const f = filtresId(q < 0 ? '' : c.slice(q + 1));
    if (!f || f.length !== 1) return null;
    const v = f[0];
    if (v.startsWith('eq.')) ids = [v.slice(3)];
    else if (/^in\.\(.*\)$/.test(v)) ids = v.slice(4, -1).split(',').map((x) => x.replace(/^"|"$/g, ''));
    else return null;
  } else return null;
  if (!ids.length || ids.some((x) => !x || (!avecMain && PAS_PRECIS.has(x)))) return null;
  return ids;
}
// Une lecture `GET {chemin}` peut-elle porter l'une de ces lignes ? Dans le
// doute : oui (elle est retirée du partage).
export function lecturePeutPorter(chemin, ids) {
  const c = String(chemin || '');
  const q = c.indexOf('?');
  const table = q < 0 ? c : c.slice(0, q);
  if (table !== 'app_data') return table.startsWith('rpc/');
  const f = filtresId(q < 0 ? '' : c.slice(q + 1));
  if (!f || !f.length) return true;
  return f.every((v) => {
    if (v.startsWith('eq.')) return ids.includes(v.slice(3));
    if (/^in\.\(.*\)$/.test(v)) { const l = v.slice(4, -1).split(',').map((x) => x.replace(/^"|"$/g, '')); return ids.some((x) => l.includes(x)); }
    if (v.startsWith('like.')) {
      const motif = v.slice(5);
      // (1er nov.) `\` échappe le caractère suivant (motif `harvest\_35\_*`).
      let src = '^';
      for (let i = 0; i < motif.length; i++) {
        const ch = motif[i];
        if (ch === '\\' && i + 1 < motif.length) { src += motif[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); continue; }
        src += (ch === '*' || ch === '%') ? '.*' : ch === '_' ? '.' : ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }
      const re = new RegExp(src + '$');
      return ids.some((x) => re.test(x));
    }
    return true;
  });
}

// (intégration g1, budget Messages) Une lecture `GET {chemin}` peut-elle porter une ligne dont l'id
// COMMENCE par l'un de ces préfixes ? Même prudence que `lecturePeutPorter` (dans le doute : oui) ;
// sert aux routes de l'app qui DÉCLARENT les seules lignes qu'elles écrivent (`vrmEcritLignes`).
export function lecturePeutPorterPrefixes(chemin, prefixes) {
  const P = (prefixes || []).map(String).filter(Boolean);
  if (!P.length) return true;
  const c = String(chemin || '');
  const q = c.indexOf('?');
  const table = q < 0 ? c : c.slice(0, q);
  if (table !== 'app_data') return table.startsWith('rpc/');
  const f = filtresId(q < 0 ? '' : c.slice(q + 1));
  if (!f || !f.length) return true;
  const commence = (x) => P.some((p) => String(x).startsWith(p));
  return f.every((v) => {
    if (v.startsWith('eq.')) return commence(v.slice(3));
    if (/^in\.\(.*\)$/.test(v)) return v.slice(4, -1).split(',').map((x) => x.replace(/^"|"$/g, '')).some(commence);
    if (v.startsWith('like.')) {
      // La partie fixe du motif (avant le premier joker) : elle et un préfixe se recouvrent ⇒ oui.
      let fixe = ''; const m = v.slice(5);
      for (let i = 0; i < m.length; i++) { const ch = m[i]; if (ch === '\\' && i + 1 < m.length) { fixe += m[++i]; continue; } if (ch === '*' || ch === '%' || ch === '_') break; fixe += ch; }
      return P.some((p) => fixe.startsWith(p) || p.startsWith(fixe));
    }
    return true;
  });
}
// Les préfixes déclarés par l'appelant d'une route (`init.vrmEcritLignes`), ou null.
export const prefixesDeclares = (init) => (init && Array.isArray(init.vrmEcritLignes) && init.vrmEcritLignes.length && init.vrmEcritLignes.every((x) => typeof x === 'string' && x.length >= 4) ? init.vrmEcritLignes : null);

// (22 nov., Julien : « je veux que tout soit beaucoup plus fluide ») LES LIGNES DES SITES — les annonces et commandes eBay,
// Vestiaire, Leboncoin, et la liste des transactions — se relisaient à la chaîne à l'ouverture de Ma journée : mesuré au banc
// fluidite-generale (390 tactile, CPU ×4, 4G, base au volume de la sienne), 219 lectures dont `ebay_listings` ×11 IDENTIQUES,
// `lbc_ventes` (select=data, lourde) ×10, `vc_listings` ×9, `ebay_orders` ×8, `vinted_lbc_posted` ×7, `lbc_accounts` ×6 :
// chaque écran, la cloche, le widget, l'agent les lisent chacun à son tour, plus de 2 s après le précédent. Ces lignes ne
// changent que par une écriture (vidée ici, au départ et au retour) ou par l'extension (son signal `vrm:ext` vide tout) :
// une lecture IDENTIQUE réussie leur sert donc `FENETRE_FOND_MS`, comme aux passages de fond. Le reste garde 2 s.
const RE_LIGNE_SITE = /^(ebay_(listings|orders|programmees)(_[0-9a-f]{16})?|vc_(listings|ventes)|lbc_(ventes|accounts|listings|a_retirer)|vinted_lbc_posted)$/;
export function ligneDeSite(chemin) {
  const c = String(chemin || '');
  const q = c.indexOf('?');
  if ((q < 0 ? c : c.slice(0, q)) !== 'app_data') return false;
  const f = filtresId(q < 0 ? '' : c.slice(q + 1));
  if (!f || f.length !== 1) return false;
  const v = f[0];
  if (v.startsWith('eq.')) return RE_LIGNE_SITE.test(v.slice(3));
  return v === 'like.harvest_%_txn_%' || v === 'like.harvest\\_%\\_txn\\_%';
}

// `fetchOrig` : la vraie fonction (injectable pour l'audit). Rend la fonction
// qui la remplace, et `invalider`.
export function creerLecturesPartagees(fetchOrig, base, opts = {}) {
  const fenetre = opts.fenetre != null ? opts.fenetre : FENETRE_MS;
  const fenetreFond = Math.max(fenetre, opts.fenetreFond != null ? opts.fenetreFond : FENETRE_FOND_MS);
  const volMax = opts.volMax != null ? opts.volMax : VOL_MAX_MS;
  const maxEntrees = Number.isInteger(opts.maxEntrees) && opts.maxEntrees > 0 ? Math.min(opts.maxEntrees, MAX_ENTREES) : MAX_ENTREES;
  const maintenant = opts.maintenant || (() => Date.now());
  const prefixe = String(base).replace(/\/+$/, '') + '/rest/v1/';
  const cache = new Map();   // clé -> { gen, p, debut, fin }
  let gen = 0, genServeur = 0, dernierGeste = -Infinity;   // `genServeur` : ce qui périme les lignes du serveur (pas l'extension)
  const geste = () => { dernierGeste = maintenant(); };
  let fondJusqua = 0;
  const fondPendant = (ms) => { fondJusqua = maintenant() + Math.max(0, Math.min(10000, Number(ms) || 0)); };
  const finFond = () => { fondJusqua = 0; };
  const ouverturePendant = (ms) => { fondJusqua = Math.max(fondJusqua, maintenant() + Math.max(0, Math.min(OUVERTURE_MAX_MS, Number(ms) || 0))); };
  const garde = Math.max(fenetreFond, opts.fenetreMoteur != null ? opts.fenetreMoteur : FENETRE_MOTEUR_MS);
  // Les lectures EN COURS retirées du partage (écriture, signal) : clé -> { p, debut }. Une lecture identique attend leur fin.
  const retirees = new Map();
  const attenteVol = opts.attenteVol != null ? opts.attenteVol : ATTENTE_VOL_MS;
  const retirer = (k) => {
    const e = cache.get(k);
    if (e && e.fin == null) { const r = { p: e.p, debut: e.debut }; retirees.set(k, r); const fin = () => { if (retirees.get(k) === r) retirees.delete(k); }; e.p.then(fin, fin); }
    cache.delete(k);
  };
  const stats = { partagees: 0, parties: 0, get retenues() { return cache.size; } };
  // (20 nov., lectures-legeres) Ceux qui gardent une réponse plus longtemps (src/memoCourt.js) sont
  // PRÉVENUS de chaque vidage — écriture vers la base ou une route, signal de l'extension. `abonner(chemin, f)` :
  // `f()` est appelé quand une lecture de `chemin` (ce qui suit `/rest/v1/`) serait retirée du partage ; dans le
  // doute (tout vidé), toujours.
  const abonnes = new Set();
  // (30 nov., magasin-local) `info` : `{ ids }` quand on sait QUELLES lignes ont été écrites (même la ligne `main`, que le
  // partage vide « tout » par prudence) — le magasin (src/magasin/servir.js) ne périme que les groupes qui les portent.
  // Absent ⇒ on ne sait pas (route de l'app, signal de l'extension, corps illisible) : tout abonné est prévenu, comme avant.
  const prevenir = (touche, info) => { for (const a of abonnes) { try { if (!touche || touche(a.chemin)) a.f(info || null); } catch (_) { try { a.f(null); } catch (_e) {} } } };
  const abonner = (chemin, f) => { if (typeof f !== 'function') return () => {}; const a = { chemin: String(chemin || ''), f }; abonnes.add(a); return () => abonnes.delete(a); };
  const duServeur = (k) => ligneDuServeur(k.slice(0, k.indexOf('\n')).slice(prefixe.length));
  // `ext` : un signal de l'extension — les lignes que seul le serveur écrit restent.
  const invalider = (info) => { gen++; const ext = !!(info && info.ext === true); if (!ext) genServeur++; for (const k of [...cache.keys()]) if (!ext || !duServeur(k)) retirer(k); 
    // (1er janv. 2027) Les lignes écrites sont CONNUES (la ligne `main`, que le partage vide « tout » par prudence) : seuls ceux qui gardent une
    // lecture pouvant les porter sont prévenus. Chaque enregistrement de l'app faisait relire la liste des transactions et les litiges.
    const ids = info && Array.isArray(info.ids) && info.ids.length ? info.ids : null;
    prevenir(ids ? (c) => lecturePeutPorter(c, ids) : null, ids ? { ids } : null); };
  // Ne retire que les lectures qui peuvent porter l'une de ces lignes (une
  // lecture EN COURS retirée n'est plus resservie : `cache.get(cle) !== ent`).
  const invaliderLignes = (ids) => { for (const k of [...cache.keys()]) if (lecturePeutPorter(k.slice(0, k.indexOf('\n')).slice(prefixe.length), ids)) retirer(k); prevenir((c) => lecturePeutPorter(c, ids), { ids }); };
  // La veille a vu CES lignes écrites : TOUTE lecture gardée qui peut les porter repart (28 déc. : plus seulement les lignes du serveur —
  // une ligne écrite par l'extension d'un AUTRE appareil n'envoie aucun `vrm:ext` ici ; sans ce retrait, l'écran réveillé par la veille
  // pouvait relire la copie gardée d'avant, dans la fenêtre des sites ou d'un montage). Ceux qui gardent plus longtemps (magasin, mémoire
  // courte) sont prévenus des mêmes lignes, comme pour une écriture.
  const neuf = (ids) => { const l = (Array.isArray(ids) ? ids : []).map(String).filter(Boolean); if (!l.length) return; for (const k of [...cache.keys()]) if (lecturePeutPorter(k.slice(0, k.indexOf('\n')).slice(prefixe.length), l)) retirer(k); prevenir((c) => lecturePeutPorter(c, l), { ids: l }); };
  const origine = opts.origine != null ? opts.origine : (typeof location !== 'undefined' && location.origin ? location.origin : '');
  const estRouteApp = (u) => u.indexOf('/api/') === 0 || (!!origine && u.indexOf(origine + '/api/') === 0);
  const f = function (input, init) {
    // Seules les adresses en chaîne (ou URL) sont regardées ; un `Request`
    // passe tel quel (ses en-têtes et son corps vivent dans l'objet).
    const requete = typeof Request !== 'undefined' && input instanceof Request;
    const url = requete ? input.url : typeof input === 'string' ? input : (typeof URL !== 'undefined' && input instanceof URL ? input.href : null);
    const methode = String((init && init.method) || (requete ? input.method : 'GET')).toUpperCase();
    // ⚠️ NOS ROUTES SERVEUR ÉCRIVENT AUSSI EN BASE (16 octobre, banc revendeurs) :
    //    `POST /api/ebay` (« Lire davantage de commandes », synchro, règle d'offre…)
    //    range la ligne `ebay_orders` côté serveur, puis l'écran la relit — dans
    //    les 2 s, la lecture partagée rendait la ligne d'AVANT (`complet:false`),
    //    et « Lire davantage » restait affiché sous « Lecture terminée ». Un appel
    //    qui n'est pas une lecture vers `/api/` de l'app vaut une écriture : il
    //    vide tout, à son départ et à son retour.
    const versBase = url != null && url.indexOf(prefixe) === 0;
    const versRoute = url != null && methode !== 'GET' && methode !== 'HEAD' && estRouteApp(url);
    if (!versBase && !versRoute) return fetchOrig(input, init);
    if (methode !== 'GET') {
      if (methode === 'HEAD') return fetchOrig(input, init);
      // (31 oct., banc vitesse) UNE seule exception, DÉCLARÉE par l'appelant et
      // limitée aux routes de l'app : `vrmInvalideSiChange: true` dit « ce
      // passage n'écrit que ses propres lignes, et c'est MOI qui vide les
      // lectures quand il rend un changement » (`relireTransporteursSiVieux`,
      // lignes `transp_*`). Depuis ea0b573 un `Request` ne suffisait plus à le
      // dire : le passage du démarrage refaisait toutes les lectures en vol
      // (+8 lectures par écran, les ventes au 3ᵉ aller-retour). Une écriture
      // vers la BASE vide toujours, drapeau ou pas.
      if (versRoute && init && init.vrmInvalideSiChange === true) return fetchOrig(input, init);
      // (intégration g1, budget Messages) Une route qui DÉCLARE les seules lignes qu'elle écrit
      // (`vrmEcritLignes` : des préfixes d'id, ex. « Lire mes messages eBay » ⇒ `ebay_messages`) ne
      // vide que les lectures qui peuvent les porter, au départ et au retour. Mesuré : la page 1 des
      // messages eBay (Messages · Tous) vidait TOUT et ebay_orders, ebay_listings, lbc_ventes,
      // harvest_*_orders_sold repartaient une seconde après.
      const pref = versRoute ? prefixesDeclares(init) : null;
      if (pref) {
        const viderP = () => { for (const k of [...cache.keys()]) if (lecturePeutPorterPrefixes(k.slice(0, k.indexOf('\n')).slice(prefixe.length), pref)) retirer(k); prevenir((c) => lecturePeutPorterPrefixes(c, pref)); };
        viderP();
        const p = fetchOrig(input, init);
        Promise.resolve(p).then(viderP, viderP);
        return p;
      }
      // (31 oct., banc vitesse) Une écriture de LIGNES NOMMÉES de `app_data`
      // (upsert dont le corps porte les `id`, ou PATCH/DELETE `id=eq.`/`in.`)
      // ne vide que les lectures qui peuvent porter ces lignes — elle seule.
      // Mesuré : la publication de `widget_stats` et de `lbc_a_retirer` au
      // démarrage vidait TOUT, et `lbc_ventes`, `ebay_orders`, `ebay_listings`…
      // repartaient sur le réseau une seconde plus tard. Aucun déclencheur de la
      // base n'écrit une AUTRE ligne (004 : `meta` de la même ligne ; 013/017 :
      // des gardes qui refusent). Tout ce qui n'est pas sûr vide tout, comme avant.
      const ids = versBase && !requete ? idsEcrits(url.slice(prefixe.length), methode, init && init.body) : null;
      const bruts = !ids && versBase && !requete ? idsEcrits(url.slice(prefixe.length), methode, init && init.body, true) : null;
      const vider = ids ? () => invaliderLignes(ids) : () => invalider(bruts ? { ids: bruts } : null);
      vider();
      const p = fetchOrig(input, init);
      Promise.resolve(p).then(vider, vider);
      return p;
    }
    // (22 nov.) Le signal posé par la borne des lectures (src/lectureBornee.js, `vrmBorne`) n'est pas celui d'un appelant : partagé.
    // (4 déc., audit-vitesse) `cache: 'no-store'` veut dire « une réponse NEUVE, jamais une gardée » (relecture d'un
    // comparer-et-échanger, preuve du parcours…) : elle ne reçoit JAMAIS une réponse finie. Mais deux lectures identiques
    // parties au MÊME moment (deux montages du même crochet) lisent la même chose : la seconde rejoint la première tant
    // qu'elle est EN COURS, partie depuis moins de `JOINT_STRICT_MS`, et sans écriture entre les deux (`gen`). Mesuré au
    // banc budget-vitesse : les compteurs du parcours d'arrivée partaient deux fois, à la même milliseconde.
    const strict = !!(init && init.cache === 'no-store');
    if (requete || init && ((init.signal && init.vrmBorne !== true) || init.body != null || (init.cache && init.cache !== 'default' && !strict))) return fetchOrig(input, init);
    // Une requête pendue ne doit pas retenir sa réponse et ses en-têtes à vie.
    const date = maintenant();
    for (const [k, v] of cache)
      if (v.fin == null ? date - v.debut >= volMax : date - v.fin >= (v.serveur ? Math.max(garde, FENETRE_SERVEUR_MS) : garde)) cache.delete(k);
    const h = init && init.headers;
    const cle = url + '\n' + ENTETES_CLE.map((n) => lireEntete(h, n)).join('\n');
    const e = cache.get(cle);
    const accepte = date < fondJusqua ? garde : (init && init.vrmFond === true) || ligneDeSite(url.slice(prefixe.length)) ? fenetreFond : fenetre;
    const servi = ligneDuServeur(url.slice(prefixe.length));
    if (servi && !strict && e && e.serveur && e.fin != null && e.gs === genServeur && e.debut > dernierGeste && maintenant() - e.fin < FENETRE_SERVEUR_MS) { stats.partagees++; return e.p.then((r) => r.clone()); }
    if (e && (servi ? e.gs === genServeur : e.gen === gen) && (strict ? e.fin == null && maintenant() - e.debut <= JOINT_STRICT_MS : e.fin == null ? maintenant() - e.debut < volMax : maintenant() - e.fin < accepte)) {
      stats.partagees++;
      return e.p.then((r) => r.clone());
    }
    const monGen = gen, monGs = genServeur;
    for (const [k, v] of retirees) if (date - v.debut >= volMax) retirees.delete(k);
    // (une lecture `no-store` part telle quelle, comme avant : la relecture d'un comparer-et-échanger n'attend personne)
    const avant = strict ? null : retirees.get(cle);
    const p = avant
      ? Promise.race([avant.p.then(() => {}, () => {}), new Promise((ok) => setTimeout(ok, attenteVol))]).then(() => fetchOrig(input, init))
      : Promise.resolve(fetchOrig(input, init));
    const ent = { gen: monGen, gs: monGs, serveur: servi, p, debut: maintenant(), fin: null };
    cache.delete(cle);
    while (cache.size >= maxEntrees) cache.delete(cache.keys().next().value);
    cache.set(cle, ent);
    stats.parties++;
    p.then((r) => {
      if (cache.get(cle) !== ent) return;
      // Un échec n'est JAMAIS gardé : la lecture suivante réessaie.
      if (!r || !r.ok || (servi ? monGs !== genServeur : monGen !== gen)) { cache.delete(cle); return; }
      ent.fin = maintenant();
      setTimeout(() => { if (cache.get(cle) === ent) cache.delete(cle); }, (servi ? Math.max(garde, FENETRE_SERVEUR_MS) : garde) + 50);
    }, () => { if (cache.get(cle) === ent) cache.delete(cle); });
    return p.then((r) => r.clone());
  };
  return { fetch: f, invalider, neuf, geste, stats, abonner, fondPendant, finFond, ouverturePendant };
}

// Installe la règle sur `window.fetch`, une fois.
export function installerLecturesPartagees(base) {
  try {
    if (typeof window === 'undefined' || typeof window.fetch !== 'function') return null;
    if (window.__vrmLecturesPartagees) return window.__vrmLecturesPartagees;
    const lp = creerLecturesPartagees(window.fetch.bind(window), base);
    window.fetch = lp.fetch;
    // Une étape de recréation (`maj · repub`, la barre de progression) ne change
    // aucune donnée lue : elle ne vide pas le partage.
    window.addEventListener('vrm:ext', (e) => { const d = e && e.detail; if (d && d.type === 'maj' && d.quoi === 'repub') return; lp.invalider({ ext: true }); });
    window.addEventListener('vrm:neuf', (e) => { const d = e && e.detail; if (d) lp.neuf(d.ids); });
    window.__vrmLecturesPartagees = lp;
    lp.ouverturePendant(OUVERTURE_MAX_MS);   // l'ouverture de l'app : un montage en coulisses (jusqu'au premier toucher)
    for (const g of ['pointerdown', 'keydown']) window.addEventListener(g, () => { lp.finFond(); lp.geste(); }, { capture: true, passive: true });
    return lp;
  } catch (_) { return null; }
}
