// ════════════════════════════════════════════════════════════════════════════
//  LA FIN D'UN COLIS À RETIRER, PROUVÉE PAR SES AUTRES IDENTITÉS (5 nov.)
//  Julien : « ça me met que j'ai 33 colis à retirer j'en ai à peine 10 ». Mesuré
//  sur sa base : des colis que le TRANSPORTEUR dit retirés restaient « à retirer »
//  parce que la ligne comptée n'était pas celle qui porte le n° de suivi :
//   · l'e-mail Vinted « ton achat t'attend » (relié à SA commande par la
//     conversation) alors que la commande porte le n° de suivi que Mondial Relay
//     dit « livré au destinataire » — 2 colis ;
//   · l'e-mail Vinted gardé « Ta commande t'attend ici … Utilise le code B12345 »
//     alors que la consigne Vinted Go au MÊME code de retrait est « retirée ».
//  Un code de retrait n'existe que pour UN colis (§5, 4 oct.) ; le n° de suivi de
//  la commande reliée est une identité (§5). Rien ici ne relie par le titre, le
//  lieu ou la date : le DOUTE (même point, mêmes jours) vit dans
//  api/_lib/achat-arrive-relais.js (`regrouperArrivees`) et ne fait que retirer
//  du compte — jamais déclarer « retiré ».
//  Règle unique (§11) : l'écran Achats, Colis → À retirer, Ma journée, la photo
//  hors ligne et la publication `vrm_colis_retirer` (widget, rappel du matin)
//  lisent `pickupUnion`, qui l'appelle.
// ════════════════════════════════════════════════════════════════════════════

const ajouter = (m, k, v) => { if (!k || !v) return; if (!m.has(k)) m.set(k, new Set()); m.get(k).add(v); };

// code de retrait → n° de suivi des colis qui le portent : les lignes de suivi
// (e-mail, transporteur) ET les commandes Vinted (le code lu dans la conversation,
// les n° de suivi relevés par l'extension).
export function indexCodesSuivis(lignes, { codeDe, suiviDe, achats = [], codeAchat = () => '', suivisDeAchat = () => [] } = {}) {
  const m = new Map();
  for (const t of lignes || []) { if (!t) continue; ajouter(m, codeDe(t), suiviDe(t)); }
  for (const o of achats || []) { const c = codeAchat(o); if (!c) continue; for (const s of suivisDeAchat(o) || []) ajouter(m, c, s); }
  return m;
}

// Les AUTRES n° de suivi d'un colis : ceux de sa commande reliée par identité, et
// ceux des lignes au même code de retrait. Son propre n° n'y est pas (il est jugé
// avant, par `sortiParSuivi`).
export function suivisLiesDuColis(t, { codeDe, suiviDe, commande = null, suivisDeAchat = () => [], codes = new Map() } = {}) {
  const propre = suiviDe(t);
  const out = new Set();
  if (commande) for (const s of suivisDeAchat(commande) || []) if (s) out.add(s);
  const c = codeDe(t);
  if (c && codes.has(c)) for (const s of codes.get(c)) out.add(s);
  if (propre) out.delete(propre);
  return [...out];
}

// 'retire' · 'reparti' · 'a_verifier' · null — la règle des fins par n° de suivi
// (`sortiParSuivis`, api/_lib/suivi-colis.js) appliquée à ces autres n°.
export function finParIdentite(t, opts = {}) {
  const { fins, sortiParSuivis } = opts;
  if (!fins || typeof sortiParSuivis !== 'function') return null;
  const ks = suivisLiesDuColis(t, opts);
  return ks.length ? sortiParSuivis(ks, fins, null) : null;
}

// Une ligne SANS n° de suivi au même code de retrait qu'une ligne qui en a un :
// le même colis, une seule ligne (la plus complète garde la place ; le lieu, le
// code, la limite de l'autre la complètent). Deux lignes au même code et à deux
// n° différents : rien n'est fusionné (on ne choisit pas).
// (19 déc.) `numerosDuMemeColis(a, b)` : deux lignes au même code et à deux n° DIFFÉRENTS sont le même colis quand une
// AUTRE identité le prouve pour chaque paire (`memeColisDeuxNumeros` : le même point chez le même transporteur, lu pour
// CHACUN des deux n°). Sans elle, rien ne change : deux n° ⇒ on ne choisit pas.
export function fusionnerParCode(liste, { codeDe, suiviDe, score = () => 0, fusion = (m, s) => ({ ...s, ...m }), numerosDuMemeColis = null } = {}) {
  const parCode = new Map();
  for (const t of liste || []) { const c = codeDe(t); if (!c) continue; if (!parCode.has(c)) parCode.set(c, []); parCode.get(c).push(t); }
  const remplace = new Map(), retire = new Set();
  for (const [, ts] of parCode) {
    if (ts.length < 2) continue;
    const ns = new Set(ts.map(suiviDe).filter(Boolean));
    if (ns.size > 1) {
      if (typeof numerosDuMemeColis !== 'function') continue;
      const avec = ts.filter((t) => suiviDe(t));
      let ok = true;
      for (let i = 0; i < avec.length && ok; i++) for (let j = i + 1; j < avec.length && ok; j++) if (suiviDe(avec[i]) !== suiviDe(avec[j]) && !numerosDuMemeColis(avec[i], avec[j])) ok = false;
      if (!ok) continue;
    }
    const [m, ...autres] = [...ts].sort((a, b) => (suiviDe(b) ? 1 : 0) - (suiviDe(a) ? 1 : 0) || score(b) - score(a));
    let f = m; for (const s of autres) { f = fusion(f, s); retire.add(s); }
    remplace.set(m, f);
  }
  if (!retire.size) return liste;
  return (liste || []).filter((t) => !retire.has(t)).map((t) => remplace.get(t) || t);
}

// ── (19 déc.) DEUX N° POUR UN COLIS VINTED GO, PROUVÉS PAR LE POINT DU TRANSPORTEUR ─────────────────────────────────
// Julien : le même casier Vinted Go en deux cartes, sous deux noms, « c'est les mêmes codes de retrait ». Mesuré (lecture seule) : Vinted Go écrit DEUX e-mails pour un colis, chacun sous SON
// n° — la consigne (VGS…) et Vinted (« <article> a été livré », le n° Vinted de 16 chiffres) —, au
// MÊME code de retrait, et le suivi Vinted Go de CHACUN des deux n° donne le MÊME identifiant de point (`pointId`). Deux n°
// différents ⇒ `fusionnerParCode` ne choisissait pas : deux colis, deux cartes (le lieu de chaque e-mail s'écrit autrement).
// LA RÈGLE (identités seulement) : le même code (vérifié par l'appelant) ET le même transporteur ET le même identifiant de
// point lu chez lui pour CHACUN des deux n° ⇒ un colis. Un identifiant manquant d'un côté, deux identifiants, deux
// transporteurs ou deux comptes ⇒ non (deux colis, comme avant). Jamais le titre, le nom du point ni la date.
// `a`, `b` : les lignes ; `carrierDe(t)`, `pointIdDe(t)` (l'identifiant lu chez le transporteur pour SON n°), `compteDe(t)`.
export function memeColisDeuxNumeros(a, b, { carrierDe = (t) => (t && t.carrier) || '', pointIdDe = () => '', compteDe = (t) => (t && t.account) || '', vendeurDe = (t) => (t && t.owner) || '' } = {}) {
  if (!a || !b) return false;
  // Deux vendeurs (le propriétaire de la ligne) : jamais le même colis, quoi qu'il arrive.
  { const va = String(vendeurDe(a) || '').trim(), vb = String(vendeurDe(b) || '').trim(); if (va && vb && va !== vb) return false; }
  const ca = String(carrierDe(a) || '').trim(), cb = String(carrierDe(b) || '').trim();
  if (!ca || ca !== cb || ca === 'autre') return false;
  const pa = String(pointIdDe(a) || '').trim(), pb = String(pointIdDe(b) || '').trim();
  if (!pa || pa !== pb) return false;
  const ka = String(compteDe(a) || '').trim().toLowerCase(), kb = String(compteDe(b) || '').trim().toLowerCase();
  if (ka && kb && ka !== kb) return false;
  return true;
}

// Le LIEU du colis réuni (19 déc.) : ses deux e-mails décrivent le MÊME endroit (le colis est prouvé un), chacun à moitié —
// la consigne « Consigne Vinted Go, <Enseigne>, <lieu-dit> » (le nom, sans code postal) et Vinted « <lieu-dit>, <Ville>,
// <CP> » (l'adresse, sans nom). Ils se complètent quand la ligne d'adresse est ÉCRITE pareil des deux côtés (le lieu-dit) :
// « Consigne Vinted Go, <Enseigne>, <lieu-dit>, <CP> <Ville> ». Sinon null (le lieu de la ligne qui fait foi reste).
// Chaînes brutes ; aucune ressemblance de nom : seule la ligne d'adresse commune, et un colis déjà prouvé le même.
const morceauxLieu = (s) => String(s || '').replace(/[*_]+/g, ' ').split(',').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
const normMorceau = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
export function lieuReuni(la, lb) {
  const essai = (A, B) => {
    const a = morceauxLieu(A), b = morceauxLieu(B);
    if (a.length < 2 || b.length < 2 || /\b\d{5}\b/.test(A) || !/\b\d{5}\b/.test(B)) return null;
    if (!/^(?:consigne|locker|casier|relais|point)\b/i.test(a[0])) return null;   // le nom n'est sûr qu'après le type écrit
    if (normMorceau(a[a.length - 1]) !== normMorceau(b[0]) || !normMorceau(b[0])) return null;
    const reste = b.slice(1).join(' ');
    const cps = [...new Set(reste.match(/\b\d{5}\b/g) || [])];
    if (cps.length !== 1) return null;
    const ville = reste.replace(/\b\d{5}\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (!ville || /\d/.test(ville)) return null;
    return `${a.join(', ')}, ${cps[0]} ${ville}`;
  };
  return essai(la, lb) || essai(lb, la);
}

// ── (6 nov., statut des colis) « PEUT-ÊTRE EN DOUBLE », EXPLIQUÉ UNE FOIS ──────────
// Mesuré sur sa base : 19 moitiés Vinted (« Ton achat t'attend… ») au point où des colis du
// transporteur sont arrivés les mêmes jours, sans AUCUNE identité commune (ni n° de suivi, ni
// code, ni commande relue : 18 arrivent sur une adresse qu'aucun compte relié ne porte). La
// section ne disait que « À relier » sur chaque ligne. La phrase dit le fait, pourquoi ils ne
// comptent pas, et le geste — une fois, en tête de section (§7). `n` : le nombre de lignes.
export function explicationEnDouble(n) {
  if (!Number.isFinite(n) || n <= 0) return '';
  const un = n === 1;
  return `${un ? 'Vinted annonce ce colis' : `Vinted annonce ces ${n} colis`} à un point où un colis du transporteur est arrivé à 3 jours près, sans rien qui les relie (ni n° de suivi, ni code, ni achat relu). `
    + `${un ? 'C’est sans doute le même carton vu deux fois : il ne compte pas.' : 'Ce sont sans doute les mêmes cartons vus deux fois : ils ne comptent pas.'} `
    + 'Pour les relier : relis sur Vinted le compte de l’achat, ou relie l’adresse qui reçoit ces e-mails (E-mails → Relier ma boîte).';
}

// ── (27 nov.) DEUX MOITIÉS DU MÊME COLIS, UNE COMPTÉE ET UNE « À VÉRIFIER » : UN COLIS, PAR IDENTITÉ ─────────
// Julien (capture iPhone, Achats, point « Joubert Peintures ») : la MÊME paire au MÊME code 978 216, deux fois —
// « Au point · 20 nov. » comptée, puis sous « Pas compté dans à retirer » « Au point · 19 nov. », son QR et « Date limite
// dépassée ». Mesuré (passation du 23 nov.) : le colis Vinted Go est `email_track_vinted_{n°}`, code 978 216, au point
// le 19, limite LUE le 25 ; le rappel du 22 est tombé sur la MÊME ligne (son n°). La 2e ligne est l'e-mail de Vinted
// « ton achat t'attend » (`source: 'vinted-commande'`, relié à SA commande par la conversation, SANS code écrit, sans
// limite). Jusqu'au 25, `regrouperArrivees` les fusionnait (même commande). Le 25 passé, l'e-mail Vinted Go est sorti
// « à vérifier » AVANT ce regroupement ; la moitié Vinted est restée seule, comptée (aucune limite lue ⇒ rien de
// dépassé). La règle du 26 nov. (`absorberAVerifierParCode`) ne regardait que le code ÉCRIT sur chaque ligne
// (`t.code`) : la moitié Vinted n'en a pas — son code est celui de la conversation de SA commande.
// LA RÈGLE (§5, une seule) : deux lignes qui partagent UNE identité — le code de retrait (le sien OU celui lu dans la
// conversation de sa commande), le n° de suivi, la transaction — sont UN colis, sauf preuve du contraire : deux n° de
// suivi différents sans la même transaction (on ne choisit pas), ou deux transactions différentes. Jamais le titre, le
// lieu ni la date. Le colis réuni porte les identités des deux ; la ligne qui fait foi est celle du TRANSPORTEUR (sa date
// d'arrivée lue, `fiable`), la moitié Vinted ne fait que compléter (une date Vinted n'est qu'une estimation) ; la limite
// est celle qui a été LUE ; puis il est JUGÉ À NOUVEAU (`juger`) : limite lue et passée ⇒ « à vérifier », sinon compté.
// Un INCIDENT du transporteur reste à part ; un « peut-être en double » qui partage une identité est CE colis, sans elle il reste seul.
const ensemble = (v) => new Set((Array.isArray(v) ? v : [v]).map((x) => String(x == null ? '' : x).trim()).filter(Boolean));
const croise = (a, b) => { for (const x of a) if (b.has(x)) return true; return false; };
const unir = (a, b) => ({ codes: new Set([...a.codes, ...b.codes]), suivis: new Set([...a.suivis, ...b.suivis]), txs: new Set([...a.txs, ...b.txs]) });

// Les identités d'une ligne : { codes, suivis, txs } (des ensembles de chaînes déjà normalisées par l'appelant).
export function identitesColis(t, { codesDe = () => [], suiviDe = () => '', txDe = () => '' } = {}) {
  return { codes: ensemble(codesDe(t)), suivis: ensemble(suiviDe(t)), txs: ensemble(txDe(t)) };
}

// Le même colis ? Une identité partagée ET aucune preuve contraire.
export function memeColisParIdentite(a, b) {
  if (!a || !b) return false;
  const tx = croise(a.txs, b.txs), su = croise(a.suivis, b.suivis), co = croise(a.codes, b.codes);
  if (!(tx || su || co)) return false;
  if (a.txs.size && b.txs.size && !tx) return false;                       // deux commandes : deux colis
  if (a.suivis.size && b.suivis.size && !su && !tx) return false;          // deux n° de suivi : on ne choisit pas
  return true;
}

// Les groupes de lignes qui sont le MÊME colis (indices dans `items`) : chaque ligne rejoint le premier groupe dont
// l'identité réunie la reconnaît sans contradiction, sinon ouvre le sien.
// (10 déc., revue de logique) Une ligne qui porte DEUX identités (le code ET le n°) peut relier deux groupes déjà
// ouverts (l'un par le code, l'autre par le n°) : ils sont alors réunis — un colis — si le groupe agrandi les reconnaît
// sans contradiction (`memeColisParIdentite` : deux n° différents ou deux commandes ⇒ jamais). Avant, le second groupe
// restait à part et le même colis était compté deux fois, selon l'ordre des lignes.
export function grouperParIdentite(items, opts = {}) {
  const groupes = [];
  (items || []).forEach((t, i) => {
    const id = identitesColis(t, opts);
    const g = (id.codes.size || id.suivis.size || id.txs.size) ? groupes.find((x) => memeColisParIdentite(x.id, id)) : null;
    if (!g) { groupes.push({ ids: [i], id }); return; }
    g.ids.push(i); g.id = unir(g.id, id);
    for (let k = groupes.length - 1; k >= 0; k--) {
      const autre = groupes[k];
      if (autre === g || !memeColisParIdentite(autre.id, id) || !memeColisParIdentite(g.id, autre.id)) continue;
      g.ids.push(...autre.ids); g.id = unir(g.id, autre.id);
      groupes.splice(k, 1);
    }
  });
  return groupes.map((g) => g.ids.sort((a, b) => a - b));
}

// `liste` : les colis comptés « à retirer » ; `aVerifier` : `{ kind, t, e, o }`. Rend `{ liste, aVerifier, fusions }`
// (les MÊMES tableaux si rien ne bouge). `fusions` : `[{ t, de: [lignes réunies], o }]` (l'appelant y reporte la commande).
// Options : `codesDe`, `suiviDe`, `txDe` (identités) · `score` (ligne la plus complète) · `fiable` (ligne du transporteur /
// de l'e-mail du transporteur : sa date fait foi) · `fusion(m, s)` · `juger(t)` → l'état « à vérifier » ou null · `cle(t)`.
export function reunirParIdentite(liste, aVerifier, { codesDe = () => [], suiviDe = () => '', txDe = () => '', score = () => 0, fiable = () => true, fusion = (m, s) => ({ ...s, ...m }), juger = () => null, cle = () => '' } = {}) {
  const items = [];
  (liste || []).forEach((t, i) => { if (t) items.push({ t, compte: true, i }); });
  (aVerifier || []).forEach((x, i) => {
    if (!x || x.kind !== 'email' || !x.t) return;
    const et = x.e && x.e.etat;
    // Un incident du transporteur est un fait à part. Un « peut-être en double » (`doute_meme_relais`) n'entre que s'il PARTAGE
    // une identité (mesuré au banc du 27 nov. : la moitié Vinted sans code ÉCRIT, dont SA commande porte le code 978216, était
    // jugée « sans identité » par le seul code de sa ligne) ; sans identité commune, `grouperParIdentite` le laisse seul.
    if (et === 'transporteur') return;
    items.push({ t: x.t, compte: false, i, x });
  });
  const groupes = grouperParIdentite(items.map((it) => it.t), { codesDe, suiviDe, txDe })
    .map((ids) => ids.map((k) => items[k]))
    .filter((g) => g.length > 1 && g.some((it) => !it.compte));         // deux comptés : les règles d'avant (n°, code, commande)
  if (!groupes.length) return { liste, aVerifier, fusions: [] };
  const L = [...(liste || [])], V = [...(aVerifier || [])];
  const retirerL = new Set(), retirerV = new Set(), fusions = [];
  for (const g of groupes) {
    // La ligne qui fait foi : celle du transporteur d'abord (sa date est lue), puis la plus complète.
    const ordre = [...g].sort((a, b) => (fiable(b.t) ? 1 : 0) - (fiable(a.t) ? 1 : 0) || score(b.t) - score(a.t));
    let f = ordre[0].t; for (const s of ordre.slice(1)) f = fusion(f, s.t);
    const suivi = ordre.map((it) => suiviDe(it.t)).find(Boolean);
    const cles = [...new Set(g.flatMap((it) => (Array.isArray(it.t.clesMoities) && it.t.clesMoities.length ? it.t.clesMoities : [cle(it.t)])).filter(Boolean))];
    f = { ...f, ...(suivi && !f.suivi ? { suivi } : {}), ...(cles.length ? { clesMoities: cles } : {}) };
    // (4 déc.) La ligne qui fait foi peut être un e-mail SANS arrivée (« disponible » sans n° : `status:'info'`, aucun
    // `arriveLe`) : le colis réuni perdait l'arrivée de l'autre moitié, la garde du transporteur n'était plus jugée et un
    // colis gardé trop longtemps revenait « à retirer ». Il garde la PREMIÈRE arrivée connue du groupe et, si une moitié
    // est arrivée, le statut « disponible ». Une limite LUE garde la priorité (`etatRetrait`).
    if (!Number.isFinite(Date.parse(f.arriveLe || ''))) {
      const arrs = g.map((it) => it.t.arriveLe).filter((v) => Number.isFinite(Date.parse(v || ''))).sort((a, b) => Date.parse(a) - Date.parse(b));
      if (arrs.length) f = { ...f, arriveLe: arrs[0] };
    }
    if (f.status === 'info' && g.some((it) => it.t.status === 'available')) f = { ...f, status: 'available' };
    const o = (g.find((it) => !it.compte && it.x.o) || {}).x?.o || null;
    fusions.push({ t: f, de: g.map((it) => it.t), o });
    const e = juger(f);
    const premierL = g.filter((it) => it.compte).map((it) => it.i).sort((a, b) => a - b)[0];
    const premierV = g.filter((it) => !it.compte).map((it) => it.i).sort((a, b) => a - b)[0];
    for (const it of g) (it.compte ? retirerL : retirerV).add(it.i);
    if (e) { V[premierV] = { kind: 'email', t: f, e, o }; retirerV.delete(premierV); }
    else if (premierL !== undefined) { L[premierL] = f; retirerL.delete(premierL); }
    else { L.push(f); }
  }
  return { liste: L.filter((_, i) => !retirerL.has(i)), aVerifier: V.filter((_, i) => !retirerV.has(i)), fusions };
}

// (27 déc., audit des colis) LE NOM ÉCRIT DANS UN AUTRE E-MAIL DU MÊME CODE. Le rappel Vinted Go (n°, code) ne nomme pas l'article ; l'e-mail
// « <titre> a été livré dans un autre point relais », au MÊME code de retrait (une identité), le nomme. Un seul nom lu pour ce code, à moins de
// 21 jours : la ligne le porte (`artTitle`, un libellé). Aucun achat n'est relié ici ; deux noms ⇒ aucun.
export function nommerParCode(lignes, { codeDe, dateDe = (t) => Date.parse((t && (t.emailAt || t.receivedAt)) || ''), fenetreJ = 21 } = {}) {
  const noms = new Map();
  for (const t of lignes || []) { const c = t && t.artTitle ? codeDe(t) : ''; if (!c) continue; if (!noms.has(c)) noms.set(c, []); noms.get(c).push(t); }
  if (!noms.size) return lignes;
  return lignes.map((t) => {
    if (!t || t.artTitle) return t;
    const c = codeDe(t), d = dateDe(t); if (!c || !noms.has(c) || !Number.isFinite(d)) return t;
    const l = [...new Set(noms.get(c).filter((x) => Math.abs(dateDe(x) - d) <= fenetreJ * 864e5).map((x) => String(x.artTitle).trim()))];
    return l.length === 1 ? { ...t, artTitle: l[0] } : t;
  });
}
