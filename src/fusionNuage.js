// ══════════════════════════════════════════════════════════════════════════════
//  LA LIGNE `main` SE FUSIONNE CLÉ PAR CLÉ — elle ne se réécrit plus en entier
//  (1er novembre 2026, audit « conditions difficiles », points 1 et 2)
// ══════════════════════════════════════════════════════════════════════════════
// Mesuré au banc (deux navigateurs sur la même base) : l'appareil resté ouvert
// depuis le matin renvoyait TOUTE la ligne `main` depuis son navigateur au
// moindre réglage touché — le prénom, le prix d'achat, le colis coché, le mois
// URSSAF déclaré saisis entre-temps sur l'autre appareil repartaient à
// l'ancienne valeur, sans un mot.
//
// La règle, une seule, pour l'envoi, le retour au premier plan et l'autre onglet
// (fusion à TROIS voies) : `base` = ce que CET appareil savait du nuage la
// dernière fois qu'ils se sont accordés · `local` = ce que l'appareil porte
// maintenant · `nuage` = ce que la base porte maintenant.
//   · une clé que l'appareil n'a pas touchée (local = base) prend le nuage ;
//   · une clé que le nuage n'a pas touchée (nuage = base) prend l'appareil ;
//   · touchée des deux côtés : un objet se fusionne SOUS-CLÉ par sous-clé (le
//     prix du N°5 d'un côté, celui du N°6 de l'autre : les deux restent), une
//     liste par élément (ajouté ici, retiré là) ; une valeur simple changée des
//     deux côtés : celle de l'appareil qui envoie (le geste le plus récent).
//
// ⚠️⚠️ LES NUMÉROS NE SE DEVINENT JAMAIS (§5). Le pool (`vinted_used_numeros`)
//    est une UNION (append-only, jamais un numéro retiré). Les fiches et les
//    ventes se fusionnent champ par champ, MAIS la fusion refuse (`conflit`) dès
//    qu'elle produirait ce qu'aucun des deux côtés n'avait :
//      · la même fiche numérotée différemment des deux côtés ;
//      · deux paires sous le même numéro alors qu'aucun côté ne les y mettait
//        (deux appareils qui ont chacun donné « 12 » à une paire différente) ;
//      · un numéro neuf donné ici ET là-bas, à deux paires différentes.
//    Un conflit n'écrit RIEN : l'appelant ouvre le bloc « Recharger » (les
//    saisies sont gardées, les numéros de cet écran ne sont pas rejoués) — le
//    même chemin que le refus de la base (migration 013/017).
// ⚠️ `vrm_numerotation` est ÉCRIT PAR LE SERVEUR SEUL : le nuage gagne toujours.
//
// Module PUR (aucun accès au navigateur) : exécuté tel quel par
// `scripts/audit-fusion-nuage.cjs` et rejoué par le banc `deux-appareils.cjs`.

// Une égalité qui ne dépend pas de l'ordre des clés (une carte réécrite par
// `{ ...prev, x }` garde le même contenu dans un autre ordre).
export const jsonStable = (v) => {
  if (v === undefined) return 'null';
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(jsonStable).join(',') + ']';
  return '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ':' + jsonStable(v[k])).join(',') + '}';
};
export const egal = (a, b) => jsonStable(a) === jsonStable(b);
const estObjet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// Une liste : ce que l'appareil a ajouté ou retiré depuis `base`, appliqué à la
// liste du nuage (dont l'ordre est gardé). L'identité d'un élément = son contenu.
const fusionListe = (b, l, n) => {
  const bs = new Set((Array.isArray(b) ? b : []).map(jsonStable));
  const ls = new Set(l.map(jsonStable));
  const retires = new Set([...bs].filter((x) => !ls.has(x)));
  const out = n.filter((x) => !retires.has(jsonStable(x)));
  const deja = new Set(out.map(jsonStable));
  for (const x of l) { const c = jsonStable(x); if (!bs.has(c) && !deja.has(c)) { deja.add(c); out.push(x); } }
  return out;
};

// La fusion générique à trois voies. `undefined` = clé absente.
export const fusion3 = (b, l, n, profondeur = 4) => {
  if (egal(l, b)) return n;
  if (egal(n, b)) return l;
  if (egal(l, n)) return l;
  if (estObjet(l) && estObjet(n) && (b === undefined || b === null || estObjet(b)) && profondeur > 0) {
    const bo = estObjet(b) ? b : {};
    const out = {};
    for (const k of new Set([...Object.keys(n), ...Object.keys(l), ...Object.keys(bo)])) {
      const v = fusion3(bo[k], l[k], n[k], profondeur - 1);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  if (Array.isArray(l) && Array.isArray(n) && (b === undefined || b === null || Array.isArray(b))) {
    const bl = Array.isArray(b) ? b : [];
    if (profondeur > 0 && listeParId(l) && listeParId(n) && listeParId(bl)) return fusionParId(bl, l, n, profondeur);
    return fusionListe(b, l, n);
  }
  return l;
};
// (11 nov., robustesse des données) Une liste d'OBJETS À `id` (dépenses, meubles
// de la pièce, pièces…) se fusionne par `id` : un élément corrigé des deux côtés
// n'apparaît plus deux fois (l'identité « contenu entier » gardait l'ancienne
// version du nuage ET la nouvelle de l'appareil), et chaque élément se fusionne
// lui-même champ par champ. Ordre : celui du nuage, puis les nouveaux de l'appareil.
const idDe = (x) => (estObjet(x) && (typeof x.id === 'string' || typeof x.id === 'number') && String(x.id) !== '' ? String(x.id) : null);
const listeParId = (a) => { const vus = new Set(); for (const x of a) { const k = idDe(x); if (k == null || vus.has(k)) return false; vus.add(k); } return true; };
const fusionParId = (b, l, n, profondeur) => {
  const carte = (a) => { const m = new Map(); for (const x of a) m.set(idDe(x), x); return m; };
  const bm = carte(b), lm = carte(l), nm = carte(n);
  const ordre = [...n.map(idDe), ...l.map(idDe).filter((k) => !nm.has(k))];
  const out = [];
  for (const k of ordre) { const v = fusion3(bm.get(k), lm.get(k), nm.get(k), profondeur - 1); if (v !== undefined) out.push(v); }
  return out;
};

// ── Les numéros ──────────────────────────────────────────────────────────────
const numDe = (e, cleNum) => (estObjet(e) && e.numero != null && String(e.numero).trim() !== '' ? cleNum(e.numero) : '');
// Les numéros portés par PLUSIEURS fiches d'une carte : { num: [ids triés] }.
const doublons = (carte, cleNum) => {
  const par = new Map();
  for (const [id, e] of Object.entries(estObjet(carte) ? carte : {})) { const c = numDe(e, cleNum); if (!c) continue; if (!par.has(c)) par.set(c, []); par.get(c).push(id); }
  const out = new Map();
  for (const [c, ids] of par) if (ids.length > 1) out.set(c, ids.sort().join(','));
  return out;
};
// Fiches (`vinted_annonce_numeros`) ou ventes (`vinted_sale_overrides`) : la
// fusion champ par champ, et les trois refus. Rend { val } ou { conflit }.
export const fusionFichesNumeros = (cle, b, l, n, cleNum, pools = {}) => {
  const bo = estObjet(b) ? b : {}, lo = estObjet(l) ? l : {}, no = estObjet(n) ? n : {};
  // 1. La même fiche renumérotée des deux côtés, différemment.
  for (const id of new Set([...Object.keys(lo), ...Object.keys(no)])) {
    const nb = numDe(bo[id], cleNum), nl = numDe(lo[id], cleNum), nn = numDe(no[id], cleNum);
    if (nl !== nb && nn !== nb && nl !== nn) return { conflit: `${cle}:${id}:deux-numeros` };
  }
  const val = fusion3(b, l, n);
  if (cle !== 'vinted_annonce_numeros') return { val };
  // 2. Deux paires sous un numéro, que ni l'appareil ni le nuage n'y mettaient.
  const dv = doublons(val, cleNum), dl = doublons(l, cleNum), dn = doublons(n, cleNum);
  for (const [c, ids] of dv) if (dl.get(c) !== ids && dn.get(c) !== ids) return { conflit: `${cle}:${c}:deux-paires` };
  // 3. Le même numéro NEUF donné des deux côtés (pool), à deux paires différentes.
  const pb = new Set((Array.isArray(pools.base) ? pools.base : []).map(cleNum));
  const neufsL = new Set((Array.isArray(pools.local) ? pools.local : []).map(cleNum).filter((c) => c && !pb.has(c)));
  const neufsN = (Array.isArray(pools.nuage) ? pools.nuage : []).map(cleNum).filter((c) => c && !pb.has(c) && neufsL.has(c));
  if (neufsN.length) {
    const porteur = (carte, c) => Object.keys(estObjet(carte) ? carte : {}).filter((id) => numDe(carte[id], cleNum) === c).sort().join(',');
    for (const c of neufsN) if (porteur(lo, c) !== porteur(no, c)) return { conflit: `${cle}:${c}:numero-neuf-des-deux-cotes` };
  }
  return { val };
};
// (5 novembre) UNE FICHE NUMÉROTÉE DU NUAGE NE DISPARAÎT JAMAIS PAR LA FUSION.
// C'est la règle de la base (`vrm_fiche_perdue`, migrations 013/017) : une
// fiche qui porte un N° ne sort de `main` que remplacée par une reprise
// (`repriseDe`). Mesuré le 5 nov. (journaux Postgres, 12:13 UTC) : un appareil
// ouvert depuis la veille a envoyé une fusion sans une fiche numérotée ; la base
// a refusé et l'écran s'est couvert du bloc « Recharger ». On applique la règle
// AVANT d'écrire : la fiche du nuage est remise telle quelle (rien n'est
// renuméroté, aucun numéro deviné).
export const garderFichesNumerotees = (val, nuage, cleNum) => {
  const no = estObjet(nuage) ? nuage : {};
  const out = estObjet(val) ? { ...val } : {};
  const repris = new Set(Object.values(out).map((e) => (estObjet(e) && e.repriseDe != null ? String(e.repriseDe) : '')).filter(Boolean));
  for (const [id, e] of Object.entries(no)) {
    if (!numDe(e, cleNum) || id in out || repris.has(String(id))) continue;
    out[id] = e;
  }
  return out;
};
// Le pool : l'union, dans l'ordre du nuage, puis ce que l'appareil a de plus.
export const unionPool = (l, n, cleNum) => {
  const nn = Array.isArray(n) ? n : [], ll = Array.isArray(l) ? l : [];
  const vus = new Set(nn.map(cleNum).filter(Boolean));
  const out = nn.slice();
  for (const x of ll) { const c = cleNum(x); if (c && !vus.has(c)) { vus.add(c); out.push(x); } }
  return out;
};

// Les clés qui ne se fusionnent pas comme les autres.
export const CLE_POOL = 'vinted_used_numeros';
// (2 nov., soir) + les N° donnés aux annonces Vestiaire : la même annonce
// numérotée différemment des deux côtés est un conflit (rien n'est écrit).
export const CLES_FICHES = ['vinted_annonce_numeros', 'vinted_sale_overrides', 'vrm_vc_numeros'];
export const CLE_SERVEUR = 'vrm_numerotation';
// (8 déc., onglets v3) L'APPARENCE de l'appareil : aucun geste ne la retire (src/apparence.js, `ecrituresApparence` écrit
// toujours une valeur). Une ligne du nuage SANS elle n'est donc pas « retirée ailleurs » mais « jamais écrite » (une
// relecture d'avant l'envoi, une sauvegarde rechargée) : elle ne l'efface pas ici — sinon le thème déjà peint basculait
// APRÈS la peinture (« clair » rendu sombre). Une valeur du nuage, elle, passe comme avant.
export const CLES_APPARENCE = ['vinted_dark', 'vrm_apparence'];

// Toute la ligne : `cles` = les clés synchronisées. Rend { data, conflit } :
// `data` ne porte que les clés présentes (une clé retirée par l'appareil et
// pas touchée ailleurs reste retirée), jamais `rev` (posé par l'écrivain).
// (2 nov., file d'envoi — src/fileEnvoi.js) `nuageGagne` : les clés dont le
// nuage a été écrit APRÈS le dernier geste pas encore envoyé de l'appareil ; sur
// une valeur changée des deux côtés, celle du nuage reste (la fusion est la même,
// les deux côtés échangés — ajouts et retraits de chacun gardés pareil).
// (27 déc.) LE SERVEUR NUMÉROTE AUSSI, dès la capture (api/_lib/numeroter-serveur.js, `poseParServeur`). Cet appareil a pu donner,
// au même moment et sans l'avoir encore envoyé, un N° AUTOMATIQUE à la même annonce, ou le même N° à une autre : la base a déjà
// tranché (comparer-et-échanger), l'appareil CÈDE — sa fiche neuve prend le N° du serveur, ou reste sans N° et la numérotation
// repasse avec le suivant. Son N° à lui reste brûlé (le pool ne rétrécit jamais). Jamais une fiche déjà connue de la base, jamais
// un N° posé à la main, relié ou vérifié sur le carton : là, c'est un conflit, comme avant.
export const cederAuServeur = (base, local, nuage, cleNum) => {
  const B = estObjet(base) ? base : {}, L = estObjet(local) ? local : {}, N = estObjet(nuage) ? nuage : {};
  const neuveIci = (id) => { const e = L[id]; return numDe(e, cleNum) && !numDe(B[id], cleNum) && e.auto === true && !e.manuelAt && !e.cartonVerifie && !e.enAttente && !e.recreeDe; };
  const serveur = Object.keys(N).filter((id) => estObjet(N[id]) && N[id].poseParServeur && numDe(N[id], cleNum) && !numDe(B[id], cleNum));
  if (!serveur.length) return local;
  const pris = new Map(serveur.map((id) => [numDe(N[id], cleNum), id]));
  let out = null;
  for (const id of Object.keys(L)) {
    if (!neuveIci(id)) continue;
    const n = numDe(L[id], cleNum), meme = serveur.includes(id);
    if (meme ? numDe(N[id], cleNum) === n : !(pris.has(n) && !numDe(N[id], cleNum))) continue;
    out = out || { ...L };
    if (meme) out[id] = N[id]; else if (B[id] === undefined) delete out[id]; else out[id] = B[id];
  }
  if (!out) return local;
  // Les fiches du serveur entrent avec : le N° cédé a désormais UN porteur, le même des deux côtés.
  for (const id of serveur) if (!numDe(out[id], cleNum)) out[id] = N[id];
  return out;
};

export const fusionnerLigne = ({ cles, base, local, nuage, cleNum, localGagne = [], nuageGagne = [] }) => {
  const B = estObjet(base) ? base : {}, L = estObjet(local) ? local : {}, N = estObjet(nuage) ? nuage : {};
  const data = {};
  for (const k of cles) {
    let v;
    const inverse = nuageGagne.includes(k);
    if (k === CLE_SERVEUR) v = N[k] !== undefined ? N[k] : L[k];
    else if (localGagne.includes(k)) v = L[k] !== undefined ? L[k] : N[k];
    else if (CLES_APPARENCE.includes(k) && (N[k] === undefined || N[k] === null) && L[k] !== undefined && L[k] !== null) v = L[k];
    else if (k === CLE_POOL) v = (L[k] === undefined && N[k] === undefined) ? undefined : unionPool(L[k], N[k], cleNum);
    else if (CLES_FICHES.includes(k)) {
      const Lk = k === 'vinted_annonce_numeros' ? cederAuServeur(B[k], L[k], N[k], cleNum) : L[k];
      const r = inverse
        ? fusionFichesNumeros(k, B[k], N[k], Lk, cleNum, { base: B[CLE_POOL], local: N[CLE_POOL], nuage: L[CLE_POOL] })
        : fusionFichesNumeros(k, B[k], Lk, N[k], cleNum, { base: B[CLE_POOL], local: L[CLE_POOL], nuage: N[CLE_POOL] });
      if (r.conflit) return { conflit: r.conflit };
      v = r.val;
      if (k === 'vinted_annonce_numeros') v = garderFichesNumerotees(v, N[k], cleNum);
    } else v = inverse ? fusion3(B[k], N[k], L[k]) : fusion3(B[k], L[k], N[k]);
    if (v !== undefined && v !== null) data[k] = v;
    else if (v === null && (L[k] === null || N[k] === null)) data[k] = null;
  }
  return { data };
};
