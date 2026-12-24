// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER À LA MAIN, SANS EXTENSION — L'ORDRE, LA SUPPRESSION, L'IDENTITÉ (1er déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
// Julien (1er déc.) : « Je veux pouvoir republier à la main depuis mes annonces, même quand l'extension n'est pas
// connectée. Je supprime l'annonce moi-même, ou VRM le fait la prochaine fois que j'ouvre et que l'extension est
// connectée. Ensuite ça modifie mes photos avec les réglages prédéfinis (ceux de Republier), et ça envoie les photos
// dans la galerie pour que je publie moi-même sur Vinted. Je veux aussi pouvoir republier d'un compte à l'autre. »
// Puis : « le filigrane est OBLIGATOIRE sur les photos préparées » (reconnaître l'article sans risque, même avec 50
// paires identiques).
//
// Le suivi vit dans la clé EXISTANTE `vrm_repub_main` ({ [ancienId]: suivi }, synchronisée) ; ce module y ajoute :
//   · `dest`      — l'uid Vinted du compte où il republie (le même par défaut, ou un autre de SES comptes) ;
//   · `marqueId`  — l'identifiant OPAQUE de la marque à clé (src/enAttente/filigraneCle.js, 20 bits au hasard, jamais
//                   le N°, jamais celui d'un autre suivi ni d'une fiche « En attente ») posée sur CHAQUE photo préparée ;
//   · `photosAt`  — ses photos ENREGISTRÉES chez lui (le partage a réussi, ou le téléchargement est parti) ;
//     `photosOuiAt` — SA confirmation explicite « j'ai déjà mes photos » ;
//   · `supp`      — SA demande de suppression de l'ancienne : { voie: 'ext' | 'differe' | 'moi', cmd, at }.
// L'ORDRE (CLAUDE.md §3, jamais inversé) : photos et textes préparés et ENREGISTRÉS chez lui AVANT toute suppression.
// Une suppression ne part que sur SON clic, confirmée « sans retour », par la file « À distance » (`cmd_dist_*`, geste
// `supprimer`, exécuté par l'extension au nom du compte de l'onglet, sous ses gardes) — jamais automatique.
// L'IDENTITÉ (§5) : la nouvelle annonce est reliée à l'ancienne par la marque LUE sur ses photos (« k »+marqueId, écrite
// par l'extension dans `photo_marque_{uid}`), sur le compte de destination, UNE seule annonce — sinon rien (« pas su »),
// et SON clic relie (suggestion permise). Jamais par titre ni par ressemblance.
// Module PUR (aucun DOM, aucune requête) : l'app et scripts/audit-republier-main.cjs exécutent les MÊMES fonctions.

const str = (v) => String(v == null ? '' : v).trim();
const idMarqueOk = (id) => Number.isInteger(id) && id > 0 && id < (1 << 20);
const idAnnonceOk = (x) => /^\d{4,15}$/.test(str(x));
const uidOk = (x) => /^\d{1,15}$/.test(str(x));

// ── L'IDENTIFIANT DE MARQUE ─────────────────────────────────────────────────
// Tous les identifiants déjà donnés : aux fiches « En attente » (`vrm_fiches_neuves[*].marqueId`) ET aux suivis.
export function idsMarquePris({ fiches, suivis } = {}) {
  const s = new Set();
  for (const f of Object.values(fiches && typeof fiches === 'object' ? fiches : {})) { const n = Number(f && f.marqueId); if (idMarqueOk(n)) s.add(n); }
  for (const x of Object.values(suivis && typeof suivis === 'object' ? suivis : {})) { const n = Number(x && x.marqueId); if (idMarqueOk(n)) s.add(n); }
  return s;
}
export function marqueDe(s) { const n = Number(s && s.marqueId); return idMarqueOk(n) ? n : null; }

// ── L'ORDRE : RIEN NE SE SUPPRIME AVANT LES PHOTOS ──────────────────────────
// Ses photos sont chez lui : enregistrées (partage réussi / téléchargées) ou SA confirmation explicite.
export function photosChezLui(s) { return !!(s && (str(s.photosAt) || str(s.photosOuiAt))); }
// Rend { ok } · { ok: false, raison: 'photos' | 'deja' | 'annulee' | 'suivi' }.
export function peutSupprimer(s) {
  if (!s || typeof s !== 'object') return { ok: false, raison: 'suivi' };
  if (s.annulee) return { ok: false, raison: 'annulee' };              // vente annulée : rien à supprimer chez Vinted
  if (!photosChezLui(s)) return { ok: false, raison: 'photos' };
  if (s.supp && ['ext', 'differe', 'moi'].includes(s.supp.voie) && s.supp.etat !== 'refaire') return { ok: false, raison: 'deja' };
  return { ok: true };
}
// La voie : l'extension connectée à CE compte (la porte `peutAgir` dit oui) ⇒ tout de suite ; sinon différée (la file
// attend que CE compte soit ouvert dans un Chrome avec l'extension). `porte` : le verdict de `agirMaintenant`.
export function voieSuppression(porte) { return porte && porte.ok === true ? 'ext' : 'differe'; }
// Le patch à écrire sur SON clic (confirmé « sans retour » pour 'ext' et 'differe'). null ⇒ rien n'est écrit.
export function demandeSuppression(s, { voie, cmd = '', at = new Date().toISOString(), confirme = false } = {}) {
  if (!peutSupprimer(s).ok || !['ext', 'differe', 'moi'].includes(voie)) return null;
  if (voie !== 'moi' && (confirme !== true || !/^cmd_dist_[a-z0-9]{8,40}$/.test(str(cmd)))) return null;
  return { supp: { voie, ...(voie !== 'moi' ? { cmd: str(cmd) } : {}), at } };
}
// Où en est la suppression. `vue` : la commande relue (`vueCommandeDistance` : attente · pris · fait · refuse ·
// incertain · perimee · annulee), undefined (en lecture) ou null (pas su). `ancienne` : 'partie' (lecture COMPLÈTE de
// CE compte) · 'en-ligne' · undefined (pas su).
//   'a-faire' · 'attente' · 'faite' · 'refusee' · 'perimee' · 'pas-su' · 'moi'
export function etatSuppression(s, { vue, ancienne } = {}) {
  const sp = s && s.supp;
  if (ancienne === 'partie') return 'faite';                           // la lecture le prouve, quelle que soit la voie
  if (!sp || !sp.voie || sp.etat === 'refaire') return 'a-faire';
  if (sp.voie === 'moi') return 'moi';
  if (vue === undefined) return 'attente';
  if (vue === null || typeof vue !== 'object') return 'pas-su';
  const e = str(vue.etat);
  if (e === 'fait') return 'faite';
  if (e === 'attente' || e === 'pris') return 'attente';
  if (e === 'perimee') return 'perimee';
  if (e === 'refuse' || e === 'annulee') return 'refusee';
  return 'pas-su';                                                     // incertain : « peut-être », jamais « faite »
}

// ── L'IDENTITÉ : LA MARQUE LUE SUR LA NOUVELLE ANNONCE ──────────────────────
// `marques` : { [idAnnonce]: code } lu par l'extension (src/enAttente/marquesLues.js) — null = pas su ⇒ rien.
// `compteDe(idAnnonce)` : l'uid du compte qui porte l'annonce (sa lecture du dressing), '' inconnu.
// `fiches` : `vrm_fiches_neuves` (une marque partagée avec une fiche ⇒ jamais reliée seule).
// Rend { [ancienId]: { nouvelId } | { doute: 'deux' | 'collision' } }.
export function liensParMarque(suivis, { marques, compteDe, fiches } = {}) {
  const out = {};
  if (!suivis || typeof suivis !== 'object' || !marques || typeof marques !== 'object') return out;
  const qui = typeof compteDe === 'function' ? compteDe : () => '';
  // Combien de fois chaque identifiant est donné (suivis + fiches) : deux fois ⇒ aucune identité.
  // (15 déc., numeros-filigrane) Un suivi CLOS (sa nouvelle désignée et écrite) ne compte plus : l'identifiant de marque suit
  // l'ARTICLE d'une republication à l'autre (`marqueDeLaSource`) — le suivi d'avant, clos, ne le dispute plus au suivant.
  const nb = new Map();
  for (const x of Object.values(suivis)) { const m = marqueDe(x); if (m != null && !str(x && x.nouvelId)) nb.set(m, (nb.get(m) || 0) + 1); }
  for (const f of Object.values(fiches && typeof fiches === 'object' ? fiches : {})) { const m = Number(f && f.marqueId); if (idMarqueOk(m)) nb.set(m, (nb.get(m) || 0) + 1); }
  // Les annonces par code lu.
  const parCode = new Map();
  for (const [id, code] of Object.entries(marques)) { if (!idAnnonceOk(id)) continue; const c = str(code); if (!/^k\d{1,7}$/.test(c)) continue; (parCode.get(c) || parCode.set(c, []).get(c)).push(String(id)); }
  for (const [anc, s] of Object.entries(suivis)) {
    const m = marqueDe(s);
    if (m == null || !s.marquees || !idAnnonceOk(anc)) continue;
    if ((nb.get(m) || 0) > 1) { out[anc] = { doute: 'collision' }; continue; }
    const dest = uidOk(s.dest) ? str(s.dest) : str(s.uid);
    const ids = (parCode.get('k' + m) || []).filter((id) => id !== String(anc) && uidOk(dest) && str(qui(id)) === dest);
    if (ids.length === 1) out[anc] = { nouvelId: ids[0] };
    else if (ids.length > 1) out[anc] = { doute: 'deux' };
  }
  return out;
}
// Les suivis tels que la reprise du N° les lit : un lien par marque REMPLIT `nouvelId` (par: 'marque') d'un suivi qui
// n'en a pas ; un lien posé par SON clic reste le sien. Rien n'est écrit : c'est une lecture dérivée.
export function suivisAvecMarques(suivis, liens) {
  if (!suivis || typeof suivis !== 'object') return suivis;
  const l = liens && typeof liens === 'object' ? liens : {};
  let change = false; const out = { ...suivis };
  for (const [anc, x] of Object.entries(l)) {
    const s = suivis[anc];
    if (!s || s.nouvelId || !x || !x.nouvelId || String(s.marqueRefusee || '') === x.nouvelId) continue;   // SON « ce n'est pas elle » gagne
    // Une annonce déjà désignée pour une AUTRE ancienne n'est jamais prise deux fois.
    if (Object.entries(suivis).some(([k, y]) => k !== anc && y && String(y.nouvelId || '') === x.nouvelId)) continue;
    out[anc] = { ...s, nouvelId: x.nouvelId, par: 'marque' }; change = true;
  }
  return change ? out : suivis;
}
// Le compte où chercher la nouvelle (les candidats de SON clic) : la destination, sinon le compte d'origine.
export function compteDestination(s, uidOrigine) { return s && uidOk(s.dest) ? str(s.dest) : str(uidOrigine); }

// ── (15 déc., numeros-filigrane) LE N° NE SE PERD JAMAIS ENTRE L'ANCIENNE ET LA NOUVELLE ─────────────────────────────
// Julien (15 déc.) : « tu dois être sûr à 100 % que l'application et l'extension vont reconnaître parfaitement les
// numéros associés à chaque article que je vais republier ou que je vais publier à l'aide du filigrane ».
//
// 1. L'IDENTIFIANT DE MARQUE SUIT L'ARTICLE. Une annonce déjà republiée à la main (ou publiée depuis l'atelier) porte
//    déjà SA marque « kX » sur ses photos. La republier encore avec un identifiant NEUF posait une seconde marque par-dessus :
//    deux marques ⇒ « pas su » (mesuré : la nouvelle annonce n'était plus jamais reconnue, et la relecture bloquait
//    l'enregistrement des photos). L'identifiant LU sur l'annonce de départ (`codeSource`, lu par l'extension avec SA clé)
//    est donc REPRIS : la même marque, renforcée. Porté par plusieurs suivis ouverts ou fiches ⇒ null (rien de deviné).
export function marqueDeLaSource({ codeSource, suivis, fiches, ancienId } = {}) {
  const m = /^k(\d{1,7})$/.exec(str(codeSource)); const x = m ? Number(m[1]) : null;
  if (!idMarqueOk(x)) return null;
  let n = 0;
  for (const [anc, s] of Object.entries(suivis && typeof suivis === 'object' ? suivis : {})) if (anc !== str(ancienId) && marqueDe(s) === x && !str(s && s.nouvelId)) n++;
  for (const f of Object.values(fiches && typeof fiches === 'object' ? fiches : {})) if (Number(f && f.marqueId) === x) n++;
  return n > 1 ? null : x;
}
// Le suivi d'AVANT dont l'identifiant est repris : sa nouvelle annonce EST l'annonce de départ d'aujourd'hui (c'est la marque
// lue qui le prouve). Rend { [ancienId]: patch } à écrire (nouvelId posé, par: 'marque') — jamais un lien déjà posé changé.
export function cloreSuiviPrecedent({ x, suivis, ancienId } = {}) {
  const out = {};
  if (!idMarqueOk(Number(x)) || !idAnnonceOk(ancienId)) return out;
  for (const [anc, s] of Object.entries(suivis && typeof suivis === 'object' ? suivis : {})) {
    if (anc === str(ancienId) || marqueDe(s) !== Number(x) || str(s && s.nouvelId)) continue;
    out[anc] = { nouvelId: str(ancienId), par: 'marque', lieAt: new Date().toISOString() };
  }
  return out;
}
// 2. AUCUN N° NEUF POUR LA NOUVELLE TANT QUE LE LIEN N'EST PAS FAIT. La numérotation (Comptabilité, <numerotation-passage>)
//    demande, avant de donner un N° NEUF à une annonce sans identité :
//      · elle porte la marque d'un suivi OUVERT (aucune nouvelle désignée, ou CELLE-CI) de CE compte, qui a un N° à remettre, ⇒ 'attendre' : c'est l'article republié,
//        la reprise lui remet SON N° dès que l'ancienne est partie (deux annonces présentes ne portent jamais un N°) ;
//      · ses photos PAS ENCORE LUES alors qu'un suivi ouvert de CE compte a ses photos marquées prêtes depuis avant sa mise en
//        ligne (72 h au plus) ⇒ 'attendre' : une photo pas lue ne vaut pas « article neuf » ;
//      · lue EN ENTIER sans marque (`sans`) ⇒ null : un NOUVEL article, son N° neuf (20 déc. ; avant : la question « N° 212
//        republiée ? », retirée — décision du 17 déc., src/sansFiligrane.js).
//    Sinon null (la suite d'avant décide). Comme toute attente d'identité (14 déc., numeros-partout) : 24 h au plus (`echuQ`),
//    puis un N° neuf que la reprise remplace dès que le lien est fait (le N° neuf reste brûlé, §5). Pure : la numérotation et scripts/audit-numeros-filigrane.cjs l'exécutent.
export const FENETRE_REPUB_MAIN_MS = 72 * 3600e3;
export const AVANCE_REPUB_MAIN_MS = 3600e3;
const msDe = (v) => { if (v == null || v === '') return null; const n = typeof v === 'number' ? v : Date.parse(v); return Number.isFinite(n) ? (n < 1e12 ? n * 1000 : n) : null; };
// ⚠️ (24 déc., etiquetage-depart — Julien : « il faut qu'il y ait un numéro dans tous les cas ») Mesuré sur sa base : 9 articles
//    en ligne sans N° (publiés du 21 au 22 déc., un seul compte) — trois suivis de CE compte restaient « ouverts » pour toujours :
//    deux de plus de 8 jours (jamais republiés) et un dont la reprise était FAITE (N° 267 remis le 21 déc.) sans `nouvelId`
//    écrit. Chaque nouvelle annonce du compte attendait alors une marque illisible jusqu'à 72 h. Désormais :
//      · un suivi dont l'ancienne est déjà REMPLACÉE (`remplacees` : la table de reprise, nouvelle → ancienne) ne retient plus rien ;
//      · une annonce publiée plus de 72 h APRÈS que les photos du suivi étaient prêtes n'est pas « sa » nouvelle (photos pas lues) :
//        elle reçoit son N° tout de suite. La marque lue reste une identité (code « k… ») et la reprise tardive reste proposée
//        (`marqueTardive`, SON toucher) : rien n'est deviné, aucun N° n'est réattribué.
export function attenteRepubMain({ itemId, uid, creeMs, code, sans = false, suivis, reponse = null, remplacees = null, maintenant = Date.now() } = {}) {
  const u = str(uid), c = str(code);
  const faits = remplacees instanceof Set ? remplacees : new Set(Array.isArray(remplacees) ? remplacees.map(String) : []);
  const ouverts = Object.entries(suivis && typeof suivis === 'object' ? suivis : {})
    .filter(([anc, s]) => s && anc !== str(itemId) && !faits.has(String(anc)) && (!str(s.nouvelId) || str(s.nouvelId) === str(itemId)) && str(s.num) && !s.annulee && s.marquees && marqueDe(s) != null && uidOk(u) && compteDestination(s, s.uid) === u);
  const k = /^k(\d{1,7})$/.exec(c);
  if (k) {
    return ouverts.some(([, s]) => marqueDe(s) === Number(k[1])) ? 'attendre' : null;
  }
  if (c) return null;                                   // l'ancienne marque (un N°) : la suite d'avant
  const t = msDe(creeMs);
  if (t == null || maintenant - t > FENETRE_REPUB_MAIN_MS) return null;
  const refus = new Set(reponse && reponse.choix === 'non' && Array.isArray(reponse.anciens) ? reponse.anciens.map(String) : []);
  const prets = ouverts.filter(([anc, s]) => { const p = msDe(s.marqueesAt) ?? msDe(s.photosAt) ?? msDe(s.at); return !refus.has(anc) && p != null && t >= p - AVANCE_REPUB_MAIN_MS && t - p <= FENETRE_REPUB_MAIN_MS; });
  if (!prets.length) return null;
  // ⚠️ 20 déc. (lot repub-reconnu-20dec ; règle de Julien du 11 déc., src/atelier/reconnaissance.js, et sa décision du 17 déc.,
  // src/sansFiligrane.js « N° posé tout seul ») : lue EN ENTIER sans marque ⇒ un NOUVEL article — null, la suite donne son N° neuf.
  // Plus de question « N° 212 republiée ? » (jamais un N° deviné : aucune identité, aucune proposition).
  if (sans) return null;
  return 'attendre';
}

// ── (22 déc., filigrane-reconnu) LE N° NEUF POSÉ AVANT LA LECTURE DU FILIGRANE ─────────────────────────────────────────
// Julien (22 déc.) : « elle reconnaît bien les filigranes, mais j'ai posté une annonce sur Vinted et elle n'a pas dit "c'est
// l'annonce que tu as republiée" : elle a attribué d'office un nouveau numéro. » Mesuré sur son cas (lecture seule) : publiée
// avec les photos filigranées, l'extension installée ne savait pas encore lire la marque d'une NOUVELLE annonce sans onglet
// (`marquesrelevees`, 5.735) ; 24 h plus tard l'attente a pris fin et un N° neuf a été posé ; la marque a été lue 3 h après.
//
// 1. L'ATTENTE NE FINIT PAS TANT QUE LA LECTURE EST IMPOSSIBLE. `lecturePossible` : l'extension de CE navigateur sait lire la
//    marque d'une nouvelle annonce (`extSait('marquesrelevees') === 'ok'`). Possible ⇒ 24 h au plus (la règle des questions,
//    src/numeroPartout.js) ; impossible ou pas su (téléphone, extension en retard) ⇒ jusqu'à la fenêtre du suivi (72 h) : « pas su »
//    ne vaut pas « lu sans marque ». Sans date de mise en ligne ⇒ échue (la règle d'avant : aucune annonce n'attend sans borne).
export function attenteRepubEchue({ creeMs, lecturePossible = true, maintenant = Date.now() } = {}) {
  const t = msDe(creeMs);
  if (t == null) return true;
  return maintenant - t >= (lecturePossible ? 24 * 3600e3 : FENETRE_REPUB_MAIN_MS);
}
// 2. LA MARQUE LUE APRÈS UN N° NEUF : VRM LE DIT, SON TOUCHER DÉCIDE. Une annonce qui porte déjà un N° posé TOUT SEUL (jamais à la
//    main, pas pris d'une vente) et dont la marque lue est celle d'UN suivi ouvert de CE compte, au N° différent : « Cette annonce
//    est la N° X republiée. Remettre le N° X ? » — rien ne change tout seul. Rend { ancien, numero, titre } ou null.
//    Garde-fous : jamais deux annonces présentes sous un N° (l'ancienne encore là, ou le N° porté par une autre annonce présente ⇒
//    rien) ; deux suivis à la même marque ⇒ rien ; SON « Non » (vrm_republie_reponses) est gardé ; `cle` = cleNum.
//    Vaut aussi pour une fiche déjà marquée « reprise » (`recreeDe` = l'ancienne) dont le N° n'est plus celui de l'ancienne.
export function marqueTardive({ itemId, uid, cur, code, suivis, numeros = {}, reponse = null, presente = () => false, numeroPresentAilleurs = () => false, vendu = () => false, reprenable = (n) => !!str(n), cle = (v) => str(v).toUpperCase() } = {}) {
  const id = str(itemId), u = str(uid);
  if (!cur || typeof cur !== 'object' || !str(cur.numero)) return null;
  if (cur.auto === false || str(cur.manuelAt) || cur.enAttente) return null;
  if (vendu(cle(cur.numero))) return null;
  const k = /^k(\d{1,7})$/.exec(str(code)); if (!k) return null;
  const m = Number(k[1]);
  const memes = Object.entries(suivis && typeof suivis === 'object' ? suivis : {})
    .filter(([anc, s]) => s && anc !== id && marqueDe(s) === m && s.marquees && !s.annulee && (!str(s.nouvelId) || str(s.nouvelId) === id));
  if (memes.length !== 1) return null;
  const [anc, s] = memes[0];
  if (!uidOk(u) || compteDestination(s, s.uid) !== u) return null;
  const num = str(s.num) || str(numeros[anc] && numeros[anc].numero);
  if (!num || !reprenable(num) || cle(num) === cle(cur.numero)) return null;
  if (str(cur.recreeDe) && str(cur.recreeDe) !== anc) return null;      // reprise d'une AUTRE annonce : jamais
  if (presente(anc) || numeroPresentAilleurs(cle(num)) || vendu(cle(num))) return null;   // son N° pris par une vente : jamais
  if (reponse && reponse.choix === 'non' && Array.isArray(reponse.anciens) && reponse.anciens.map(String).includes(anc)) return null;
  return { ancien: anc, numero: num, titre: str(s.titre) };
}
// 3. LA REPRISE AUTOMATIQUE NE TOUCHE PLUS UN N° DÉJÀ POSÉ PAR LA SEULE MARQUE. La table de reprise mêle les identités prouvées
//    (l'extension : brouillon `ancienId`, coffre `recreeDe` ; SON clic : `nouvelId` rangé dans le suivi) et les liens DÉRIVÉS de la
//    marque (`suivisAvecMarques`). Une nouvelle qui porte DÉJÀ un N° et dont le lien n'est que dérivé sort de la table : c'est la
//    question du point 2 qui la reprend, sur SON toucher. Une nouvelle sans N° garde la reprise automatique (le cas normal).
export function reprisesSansToucher(recrees, { suivisBruts = {}, recreesExt = {}, numeros = {} } = {}) {
  if (!recrees || typeof recrees !== 'object') return recrees;
  const ext = recreesExt && typeof recreesExt === 'object' ? recreesExt : {};
  const out = {}; let change = false;
  for (const [nid, anc] of Object.entries(recrees)) {
    const f = numeros && numeros[nid];
    const porte = !!(f && str(f.numero));
    const prouve = str(ext[nid]) === str(anc) || str(suivisBruts && suivisBruts[str(anc)] && suivisBruts[str(anc)].nouvelId) === str(nid);
    if (porte && !prouve) { change = true; continue; }
    out[nid] = anc;
  }
  return change ? out : recrees;
}
