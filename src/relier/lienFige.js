// ════════════════════════════════════════════════════════════════════════════
//  UN LIEN RELIÉ EST FIGÉ (26 déc. 2026, lot ro-relier) — module PUR, aucune écriture
// ════════════════════════════════════════════════════════════════════════════
// Julien : « quand on relie un achat, une vente, une annonce, ensemble, vraiment tout, que ça soit parfait, figé dans le temps. »
//
// Avant : le lien ne vivait que sur la fiche de l'annonce (`vinted_annonce_numeros[id].buyFromId`) OU sur la ligne de la vente
// (`vinted_sale_overrides[tx].buyFromId`). La fiche perdue, l'annonce republiée sous un autre identifiant, la vente annulée puis
// l'article revendu sous un autre n° : le lien ne suivait pas, et rien ne gardait les trois moments ensemble.
//
// Ici : UN REGISTRE, en plus des anciens (toujours lus, jamais effacés). Une entrée par article relié :
//   { a: { tx, at, title, date, photo, price, … }      l'ACHAT, copie figée au moment du lien (l'instantané `buyFrom`)
//     p: { 'a:<annonce>' | 'v:<vente>' | 's:<site:id>' | 'f:<fiche>': { at, titre, photo, prix, compte, num, date } }
//     e: { 'v:<vente>': { v: 'ok'|'annulee'|'retour', at } }   l'ÉTAT d'une vente change, le lien non
//     px: { v, at }                                    le prix d'achat posé (celui du lien, ou sa saisie)
//     r, d }                                           relié le (ms) · délié le (ms) — seul un geste du vendeur pose `d`
// Règles :
//   · APPEND-ONLY : aucune entrée, aucun moment n'est jamais retiré ; délier pose une date, « Annuler » en pose une plus récente ;
//   · FIGÉ : un champ déjà connu ne change plus ; un champ vide se remplit (relecture plus riche) ;
//   · DEUX APPAREILS : `fusionLiens` est une union commutative et idempotente — l'ordre et le nombre des envois ne changent rien,
//     et une copie périmée ou vide ne retire rien ;
//   · IDENTITÉ (§5) : une clé est un identifiant (n° de transaction, id d'annonce) ; aucun titre, aucune ressemblance.
// Exécuté tel quel par scripts/audit-lien-fige.cjs (avec mutations).

export const CLE_LIENS_FIGES = 'vrm_liens_figes';
// Les anciens registres d'où vient un lien, et la lettre de leur porteur.
export const PORTEURS = Object.freeze({ vinted_annonce_numeros: 'a', vinted_sale_overrides: 'v', vrm_articles_sites: 's', vrm_fiches_neuves: 'f' });

const obj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const plein = (v) => v !== undefined && v !== null && !(typeof v === 'string' && v.trim() === '');
const txDe = (e) => (obj(e) && plein(e.buyFromId) ? String(e.buyFromId).trim() : '');
const nb = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const stable = (v) => (obj(v) ? '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}' : JSON.stringify(v === undefined ? null : v));

export const registreVide = () => ({ v: 1, l: {} });
export const lireRegistre = (r) => (obj(r) && obj(r.l) ? r : registreVide());
export const estActif = (x) => obj(x) && nb(x.r) > nb(x.d);

// ── L'union ──────────────────────────────────────────────────────────────────
// Un groupe figé (l'achat, un moment) : le plus ANCIEN écrit gagne champ par champ, l'autre comble ses vides.
const fige = (x, y) => {
  if (!obj(x)) return y; if (!obj(y)) return x; if (x === y) return x;
  const [p, s] = nb(x.at) < nb(y.at) || (nb(x.at) === nb(y.at) && stable(x) <= stable(y)) ? [x, y] : [y, x];
  let out = p;
  for (const k of Object.keys(s)) if (!plein(p[k]) && plein(s[k])) { if (out === p) out = { ...p }; out[k] = s[k]; }
  return out;
};
// Une valeur qui bouge (l'état d'une vente, le prix) : la plus récente.
const recente = (x, y) => {
  if (!obj(x)) return y; if (!obj(y)) return x;
  return nb(y.at) > nb(x.at) || (nb(y.at) === nb(x.at) && stable(y) > stable(x)) ? y : x;
};
const parCle = (f) => (x, y) => {
  if (!obj(x)) return y; if (!obj(y)) return x;
  const out = { ...x };
  for (const k of Object.keys(y)) out[k] = f(x[k], y[k]);
  return out;
};
const unirEntree = (x, y) => {
  if (!obj(x)) return y; if (!obj(y)) return x;
  const out = { a: fige(x.a, y.a), p: parCle(fige)(x.p, y.p) || {}, r: Math.max(nb(x.r), nb(y.r)), d: Math.max(nb(x.d), nb(y.d)) };
  const e = parCle(recente)(x.e, y.e); if (e) out.e = e;
  const px = recente(x.px, y.px); if (px) out.px = px;
  return out;
};
export function fusionLiens(x, y) {
  const a = lireRegistre(x), b = lireRegistre(y);
  return { v: 1, l: parCle(unirEntree)(a.l, b.l) };
}
export const memeRegistre = (x, y) => stable(lireRegistre(x).l) === stable(lireRegistre(y).l);

// ── Chercher ─────────────────────────────────────────────────────────────────
// L'entrée ACTIVE d'un porteur ('a:123'), la plus récemment reliée s'il y en a deux. `tx` : seulement celle de cet achat.
export function entreeDe(reg, porteur, tx = '') {
  let mieux = null;
  for (const [cle, x] of Object.entries(lireRegistre(reg).l)) {
    if (!estActif(x) || !obj(x.p) || !(porteur in x.p) || (tx && String(x.a && x.a.tx) !== String(tx))) continue;
    if (!mieux || nb(x.r) > nb(mieux.x.r)) mieux = { cle, x };
  }
  return mieux;
}
const entreeQuelconque = (l, porteur, tx) => { for (const [cle, x] of Object.entries(l)) if (obj(x) && obj(x.p) && porteur in x.p && String(x.a && x.a.tx) === tx) return cle; return ''; };

// ── Noter ────────────────────────────────────────────────────────────────────
const copieAchat = (tx, e, at) => { const b = obj(e.buyFrom) ? e.buyFrom : {}; const out = { tx, at }; for (const [k, v] of Object.entries(b)) if (plein(v)) out[k] = v; return out; };
const copieMoment = (e, at) => {
  const out = { at }; const prix = obj(e.price) ? e.price.amount : e.price;
  if (plein(e.title)) out.titre = String(e.title);
  if (typeof e.photo === 'string' && plein(e.photo)) out.photo = e.photo;
  if (plein(prix)) out.prix = String(prix);
  if (plein(e.accountId)) out.compte = String(e.accountId);
  if (plein(e.numero)) out.num = String(e.numero);
  return out;
};
const poser = (l, cle, x) => ({ ...l, [cle]: unirEntree(l[cle], x) });

// Ce qu'une écriture d'un ancien registre change aux liens : `avant` et `apres` = la carte entière, avant et après. Un lien posé
// entre ; un lien retiré d'une ligne est un geste du vendeur (une carte périmée est déjà arrêtée par src/gardeLiens.js) : il est
// DÉLIÉ — sauf si une autre fiche a repris celle-ci avec le même achat (republication). `amorce` : ne fait qu'AJOUTER ce qui manque
// (les liens d'avant ce registre), ne ranime jamais un lien délié. Rend le registre (le même objet si rien ne change).
export function noterCarte(reg, cleCarte, avant, apres, { at = Date.now(), amorce = false } = {}) {
  const lettre = PORTEURS[cleCarte]; const base = lireRegistre(reg);
  if (!lettre || !obj(apres)) return base;
  const av = obj(avant) ? avant : {}; let l = base.l;
  for (const [id, e] of Object.entries(apres)) {
    const tx = txDe(e); if (!tx) continue;
    const porteur = lettre + ':' + id; const prixChange = !av[id] || String(av[id].buyPrice ?? '') !== String(e.buyPrice ?? '');
    if (txDe(av[id]) === tx && !prixChange && !amorce) continue;
    const cle = entreeQuelconque(l, porteur, tx) || entreeReprise(l, apres, id, tx, lettre) || `${tx}|${porteur}`;
    if (amorce && l[cle] && obj(l[cle].p) && porteur in l[cle].p) continue;
    const x = { a: copieAchat(tx, e, at), p: { [porteur]: copieMoment(e, at) }, r: at, d: 0 };
    if (amorce && l[cle]) x.r = nb(l[cle].r);
    // « Annuler » dans la même milliseconde, ou une horloge en retard : relier l'emporte toujours sur le délier qu'il connaît.
    else if (!amorce && l[cle] && txDe(av[id]) !== tx) x.r = Math.max(at, nb(l[cle].d) + 1);
    else if (l[cle] && txDe(av[id]) === tx) x.r = nb(l[cle].r);
    if (plein(e.buyPrice)) x.px = { v: String(e.buyPrice), at };
    l = poser(l, cle, x);
  }
  if (!amorce) for (const [id, e] of Object.entries(av)) {
    const tx = txDe(e); if (!tx || txDe(apres[id]) === tx) continue;
    if (Object.values(apres).some((f) => obj(f) && txDe(f) === tx && (String(f.recreeDe || '') === id || String(f.repriseDe || '') === id))) continue;
    const porteur = lettre + ':' + id;
    for (const [cle, x] of Object.entries(l)) if (estActif(x) && obj(x.p) && porteur in x.p && String(x.a && x.a.tx) === tx) l = poser(l, cle, { ...x, d: Math.max(at, nb(x.r)) });
  }
  return l === base.l ? base : { v: 1, l };
}
// Une fiche republiée (`recreeDe`, identité posée par la reprise) prolonge l'entrée de l'ancienne annonce.
const entreeReprise = (l, carte, id, tx, lettre) => {
  if (lettre !== 'a') return '';
  let anc = id;
  for (let i = 0; i < 20; i++) { const f = carte[anc]; const s = obj(f) ? String(f.recreeDe || f.repriseDe || '') : ''; if (!s || s === anc) return ''; const c = entreeQuelconque(l, 'a:' + s, tx); if (c) return c; anc = s; }
  return '';
};

// ── Compléter la chaîne (identité certaine seulement) ────────────────────────
// ventes : [{ tx, idf, etat, titre, photo, prix, date, compte }] — `idf` = l'annonce que VINTED donne à cette vente (transaction →
// item_id), jamais un titre. annonces : { id: { titre, photo, prix, compte, date } } lues. reprises : { nouvelle: ancienne }.
// Une lecture partielle n'enlève rien : on n'ajoute que ce qui est là. Rend le registre (le même objet si rien ne change).
export function completerChaines(reg, { ventes = [], annonces = {}, reprises = {}, at = Date.now() } = {}) {
  const base = lireRegistre(reg); let l = base.l;
  const parAnnonce = new Map(), parTx = new Map();
  for (const v of Array.isArray(ventes) ? ventes : []) { if (!v || !plein(v.tx)) continue; parTx.set(String(v.tx), v); if (plein(v.idf)) { const k = String(v.idf); if (!parAnnonce.has(k)) parAnnonce.set(k, []); parAnnonce.get(k).push(v); } }
  const suites = new Map(); for (const [n, a] of Object.entries(obj(reprises) ? reprises : {})) { const k = String(a); if (!suites.has(k)) suites.set(k, []); suites.get(k).push(String(n)); }
  for (const [cle, x0] of Object.entries(base.l)) {
    if (!estActif(x0) || !obj(x0.p)) continue;
    let x = x0;
    const moment = (porteur, d) => {
      const copie = { at }; for (const c of ['titre', 'photo', 'prix', 'date', 'compte', 'num', 'transporteur']) if (plein(d && d[c])) copie[c] = String(d[c]);
      const cur = x.p[porteur];
      if (cur && Object.keys(copie).every((c) => c === 'at' || plein(cur[c]))) return;
      x = { ...x, p: { ...x.p, [porteur]: fige(cur, copie) } };
    };
    for (let tour = 0, n = -1; tour < 20 && n !== Object.keys(x.p).length; tour++) {
      n = Object.keys(x.p).length;
      for (const porteur of Object.keys(x.p)) {
        const id = porteur.slice(2);
        if (porteur[0] === 'v') { const v = parTx.get(id); if (v) { moment(porteur, v); if (plein(v.idf)) moment('a:' + v.idf, annonces[v.idf] || null); } }
        else if (porteur[0] === 'a') {
          if (annonces[id]) moment(porteur, annonces[id]);
          for (const v of parAnnonce.get(id) || []) moment('v:' + v.tx, v);
          // Deux annonces neuves pour la même ancienne : on ne devine pas laquelle est l'article.
          const s = suites.get(id) || []; if (s.length === 1) moment('a:' + s[0], annonces[s[0]] || null);
        }
      }
    }
    for (const porteur of Object.keys(x.p)) { const v = porteur[0] === 'v' ? parTx.get(porteur.slice(2)) : null; if (!v || !plein(v.etat)) continue;
      const cur = x.e && x.e[porteur]; if (!cur || cur.v !== v.etat) x = { ...x, e: { ...(x.e || {}), [porteur]: { v: String(v.etat), at } } }; }
    if (x !== x0) l = { ...l, [cle]: x };
  }
  return l === base.l ? base : { v: 1, l };
}

// ── Lire une chaîne ──────────────────────────────────────────────────────────
// Les trois moments d'une entrée : l'achat, l'annonce (la dernière mise en ligne), LA vente (la seule encore bonne ; une vente
// annulée puis l'article revendu ⇒ la nouvelle ; plusieurs bonnes ⇒ `plusieurs`, aucune choisie).
export function chaineDe(x) {
  if (!obj(x)) return null;
  const p = obj(x.p) ? x.p : {}; const etat = (k) => (x.e && x.e[k] && x.e[k].v) || '';
  const parDate = (a, b) => nb(Date.parse(a.date || '')) - nb(Date.parse(b.date || '')) || nb(a.at) - nb(b.at);
  const de = (l) => Object.keys(p).filter((k) => k[0] === l).map((k) => ({ cle: k, id: k.slice(2), ...p[k], etat: etat(k) })).sort(parDate);
  const annonces = de('a'), ventes = de('v'), bonnes = ventes.filter((v) => v.etat !== 'annulee' && v.etat !== 'retour');
  return { achat: x.a || null, prix: x.px ? x.px.v : (x.a && plein(x.a.price) ? String(x.a.price) : ''), annonce: annonces[annonces.length - 1] || de('s').pop() || de('f').pop() || null, annonces, ventes,
    vente: bonnes.length === 1 ? bonnes[0] : null, plusieurs: bonnes.length > 1, annulee: !bonnes.length && ventes.length ? ventes[ventes.length - 1] : null, actif: estActif(x) };
}
// L'écriture d'un lien dans un ancien registre, refaite depuis la copie figée.
export function champsDuLien(x) {
  if (!obj(x) || !obj(x.a) || !plein(x.a.tx)) return null;
  const { tx, at: _at, ...buyFrom } = x.a;
  return { buyFromId: String(tx), buyFrom, buyPrice: x.px && plein(x.px.v) ? x.px.v : (plein(x.a.price) ? String(x.a.price) : '') };
}

// ── Le lien suit l'article ───────────────────────────────────────────────────
// Une fiche ou une ligne de vente qui a PERDU son lien (la clé `buyFromId` n'existe plus : un « Délier » la laisse à null), et la
// vente qui remplace une vente annulée : le lien y est remis depuis la copie figée. Jamais sur une ligne qui porte un prix saisi,
// un autre achat ou un « Délier » ; jamais sur une fiche qui n'existe pas (aucun numéro n'est créé).
// Rend [{ k, id, champs, raison: 'perdu'|'revendu' }]. `ventes` : comme `completerChaines` ; `sur` : (cle, x) → l'entrée est
// confirmée par la base (deux lectures) — sans elle, rien n'est « perdu ».
export function liensAReposer(reg, { fiches = null, ventesOv = null, sur = () => false } = {}) {
  const out = []; if (!obj(fiches) || !obj(ventesOv)) return out;
  const libre = (e) => !obj(e) || (e.buyFromId === undefined && !plein(e.buyPrice) && !(obj(e.buyGros) && plein(e.buyGros.id)));
  const tenu = (x) => Object.keys(x.p).some((k) => (k[0] === 'a' ? txDe(fiches[k.slice(2)]) : k[0] === 'v' ? txDe(ventesOv[k.slice(2)]) : 'autre') === String(x.a.tx)) || Object.keys(x.p).some((k) => k[0] === 's' || k[0] === 'f');
  for (const [cle, x] of Object.entries(lireRegistre(reg).l)) {
    if (!estActif(x) || !obj(x.p) || !obj(x.a)) continue;
    const champs = champsDuLien(x), c = chaineDe(x); if (!champs) continue;
    const porte = tenu(x);
    if (!porte) {
      if (!sur(cle, x)) continue;
      const a = [...c.annonces].reverse().find((k) => obj(fiches[k.id]) && libre(fiches[k.id]));
      const v = !a && c.vente && libre(ventesOv[c.vente.id]) ? c.vente : null;
      if (a) out.push({ k: 'vinted_annonce_numeros', id: a.id, champs, raison: 'perdu' });
      else if (v && !c.annonces.some((k) => obj(fiches[k.id]))) out.push({ k: 'vinted_sale_overrides', id: v.id, champs, raison: 'perdu' });
      continue;
    }
    // Revendu : le lien est resté sur la ligne d'une vente ANNULÉE ; l'article a une seule bonne vente, sans lien ni prix.
    if (c.vente && c.ventes.length > 1 && !txDe(ventesOv[c.vente.id]) && libre(ventesOv[c.vente.id]) && !c.annonces.some((k) => txDe(fiches[k.id]) === String(x.a.tx)))
      out.push({ k: 'vinted_sale_overrides', id: c.vente.id, champs, raison: 'revendu' });
  }
  return out;
}

// ── Un article, un porteur ───────────────────────────────────────────────────
// Le même article porte parfois son lien à deux endroits (l'ancienne annonce et celle qui la remplace ; la vente annulée et la
// nouvelle). Pour compter les articles d'un achat et pour délier, ce sont les MÊMES. Rend les autres porteurs de CE lien :
// [{ k, id, e }] — à délier dans le même geste.
export function autresPorteurs(reg, { k, id }, { fiches = {}, ventesOv = {} } = {}) {
  const e = k === 'vinted_sale_overrides' ? ventesOv[id] : fiches[id]; const tx = txDe(e); if (!tx) return [];
  const out = new Map(); const ajouter = (kk, i) => { const x = kk === 'vinted_sale_overrides' ? ventesOv[i] : fiches[i]; if (txDe(x) === tx && !(kk === k && String(i) === String(id))) out.set(kk + i, { k: kk, id: String(i), e: x }); };
  for (const x of Object.values(lireRegistre(reg).l)) { if (!obj(x) || !obj(x.p) || String(x.a && x.a.tx) !== tx || !((PORTEURS[k] + ':' + id) in x.p)) continue;
    for (const q of Object.keys(x.p)) { if (q[0] === 'a') ajouter('vinted_annonce_numeros', q.slice(2)); else if (q[0] === 'v') ajouter('vinted_sale_overrides', q.slice(2)); } }
  if (k === 'vinted_annonce_numeros') for (const i of lignee(fiches, id)) ajouter('vinted_annonce_numeros', i);
  return [...out.values()];
}
const lignee = (fiches, id) => { const out = new Set([String(id)]); let n = 0;
  while (n !== out.size) { n = out.size; for (const [i, f] of Object.entries(fiches)) { if (!obj(f)) continue; for (const c of ['recreeDe', 'repriseDe']) { const s = plein(f[c]) ? String(f[c]) : ''; if (!s) continue; if (out.has(i)) out.add(s); else if (out.has(s)) out.add(i); } } }
  out.delete(String(id)); return out; };

// Les annonces que PLUSIEURS ventes finalisées se partagent par d'anciens verrous (`vinted_txn_link` : vente → annonce, posés par
// titre en août) : une annonce ne se vend qu'une fois, ces verrous-là ne désignent rien. Rend un Set d'ids d'annonce.
export function verrousDouteux(verrous) {
  const n = new Map(); for (const a of Object.values(obj(verrous) ? verrous : {})) { const k = String(a || ''); if (k) n.set(k, (n.get(k) || 0) + 1); }
  return new Set([...n].filter(([, x]) => x > 1).map(([k]) => k));
}
