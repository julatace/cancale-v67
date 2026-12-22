// ══════════════════════════════════════════════════════════════════════════
//  LES OFFRES REÇUES RESTÉES SANS RÉPONSE (22 nov. 2026, Julien — choix n° 33)
//  docs/passation/2026-11-22-offres-photos-resume.md
// ══════════════════════════════════════════════════════════════════════════
// « Offres reçues restées sans réponse » : la liste des offres REÇUES encore EN ATTENTE auxquelles il n'a ni répondu
// ni réagi, de la plus ancienne à la plus récente (« il y a 2 h », « hier »), avec la paire, le prix proposé face au
// prix de l'annonce et au plancher, la note de l'acheteur si elle est lue. Un toucher ouvre la conversation dans le
// PANNEAU de l'extension (les gestes d'offre se font là, CLAUDE.md §3) — rien n'est accepté, refusé ni écrit ici.
//
// ⚠️ UNE SEULE SOURCE PAR SITE (§5 « une seule règle par notion ») — ce module ne JUGE aucune offre :
//   · Vinted : `offreVintedEnAttente` (src/offresVinted.js), LA règle du fil — l'offre courante de l'ACHETEUR, statut
//     10 PROUVÉ (jamais déduit d'une absence), son identité (transaction + offre) ; l'app la lit déjà pour Messages
//     (`fetchOffresConversations`). Puis les règles qui la font sortir, celles de Messages : une offre confirmée
//     acceptée / refusée (`confirmees`), une annonce PROUVÉE plus en vente (`offreOuverte`). Une contre-offre de sa
//     part rend l'offre « précédente » (plus courante) : elle sort par la règle du fil, pas ici ;
//   · Vestiaire : `offresVestiaire(ligne).aTrancher` (src/offresVestiaire.js) — l'offre « à toi », ouverte, dernier
//     geste de l'acheteur, pas expirée (une expirée ne se tranche plus).
// ⚠️ « NI RÉPONDU NI RÉAGI » (Vinted) : un message de LUI dans le fil, daté APRÈS l'offre, la fait sortir (il a
//    réagi, l'offre l'attend dans le fil). Date de l'offre ou des messages pas lue ⇒ on ne sait pas qu'il a répondu ⇒
//    l'offre RESTE (une offre cachée à tort fait rater une vente ; « pas su » ne vaut pas « oui »).
// ⚠️ eBay : aucune offre n'est rangée dans la base (lue en direct sur son écran) — NOMMÉ dans `nonLus`, jamais compté « 0 ».
// ⚠️ (22 déc., lbc-vc-niveau) Leboncoin : les offres que l'extension a captées dans les fils (`lbc_fil_{conv}.offres`, 5.435) ;
//    LA règle du fil `offreLbcEnAttente` (src/offreLbc.js, la même que Messages · Leboncoin et le panneau de l'extension) : la
//    DERNIÈRE offre du fil, de l'acheteur, en attente, montant lu. Source pas fournie ⇒ Leboncoin reste nommé dans `nonLus`.
// Trois états : `undefined` en cours · `null` pas su · objet lu. Module PUR : scripts/audit-offres-sans-reponse.cjs
// l'exécute (avec les vraies règles des deux sites).

import { offreLbcEnAttente } from './offreLbc.js';   // (22 déc., lbc-vc-niveau) LA règle de l'offre d'un fil Leboncoin

const arr = (a) => (Array.isArray(a) ? a : []);
const nb = (v) => (v == null || v === '' ? NaN : Number(v));
const tsDe = (m) => {
  const e = (m && m.entity) || {};
  const brut = m && m.created_at_ts != null ? m.created_at_ts : e.created_at_ts != null ? e.created_at_ts : m && m.created_at != null ? m.created_at : e.created_at;
  if (brut == null || brut === '') return null;
  const n = Number(brut);
  if (Number.isFinite(n)) return n < 1e12 ? n * 1000 : n;
  const p = Date.parse(brut);
  return Number.isFinite(p) ? p : null;
};

// A-t-il écrit dans le fil APRÈS l'offre ? true · false · null (pas su : date de l'offre absente, ou un message de
// lui sans date). `opp` = l'acheteur (opposite_user.id). Les messages de Vinted (sans auteur) ne comptent pas.
export function aReponduApres(messages, opp, tsOffre) {
  if (opp == null) return null;
  const t0 = nb(tsOffre);
  let pasSu = !Number.isFinite(t0);
  for (const m of arr(messages)) {
    if (!m || m.entity_type === 'offer_request_message') continue;
    const e = m.entity || {};
    if (e.user_id == null || String(e.user_id) === String(opp)) continue;   // l'acheteur, ou un message de Vinted
    const t = tsDe(m);
    if (t == null || !Number.isFinite(t0)) { pasSu = true; continue; }
    if (t > t0) return true;
  }
  return pasSu ? null : false;
}

// « il y a 2 h », « hier »… : rend { cle, n } pour `tr('osr.age.' + cle, { n })` (le texte vit dans src/i18n).
export function ageOffre(ts, maintenant = Date.now()) {
  const t = nb(ts);
  if (!Number.isFinite(t)) return { cle: 'inconnu', n: 0 };
  const d = Math.max(0, Number(maintenant) - t);
  const min = Math.floor(d / 60000);
  if (min < 60) return { cle: 'minutes', n: Math.max(1, min) };
  const h = Math.floor(min / 60);
  const debut = new Date(maintenant); debut.setHours(0, 0, 0, 0);
  const hier = debut.getTime() - 86400000;
  if (t >= debut.getTime()) return { cle: 'heures', n: h };
  if (t >= hier) return { cle: 'hier', n: 1 };
  return { cle: 'jours', n: Math.max(2, Math.round((debut.getTime() - new Date(t).setHours(0, 0, 0, 0)) / 86400000)) };
}

// L'entrée :
//   vinted   : Map `${uid}_${conv}` → { prix, tx, oid, ts, titre, item, side, msgs?, opp?, note? }  (fetchOffresConversations)
//              · undefined (en cours) · null (pas su)
//   confirmees : Set des clés `uid:tx:oid` dont l'acceptation / le refus est confirmé (Messages)
//   ouverte  : (off, uid) → off | null — la règle de Messages (`offreOuverte`) : null = annonce prouvée partie
//   vestiaire : `offresVestiaire(ligne)` (etat 'lu' | 'passu' | 'encours' | 'jamais')
//   comptes  : Set des uid de SES comptes vendeurs retenus (un compte écarté n'entre pas) ; null = tous
//   ficheDe(uid, item) → { prix, mini, plancher } | null — le prix de l'annonce, SON prix mini, le plancher (lus par
//              l'app : la fiche par IDENTITÉ de l'annonce, jamais le titre)
// Rend { etat, lignes, n, nonLus } — `lignes` de la plus ancienne à la plus récente (date pas lue : à la fin).
//   leboncoin : undefined (pas fournie : nommé dans `nonLus`) · null (pas su) · { etat: 'lu', fils: [{ conv, compte, annonce, offres }] }
export function offresSansReponse({ vinted, confirmees = null, ouverte = (o) => o, vestiaire = null, leboncoin = undefined, comptes = null, ficheDe = () => null, maintenant = Date.now() } = {}) {
  const nonLus = ['ebay', 'leboncoin'];
  if (vinted === undefined && (!vestiaire || vestiaire.etat === 'encours')) return { etat: 'encours', lignes: [], n: 0, nonLus };
  const lignes = [];
  let pasSu = false, unLu = false;
  if (vinted instanceof Map) {
    unLu = true;
    for (const [cle, off0] of vinted) {
      const m = /^(\d+)_(\d+)$/.exec(String(cle));
      if (!m || !off0) continue;
      const [, uid, conv] = m;
      if (comptes && typeof comptes.has === 'function' && !comptes.has(uid)) continue;
      if (off0.side === 'buyer') continue;                                     // une contre-offre d'un vendeur à qui IL achète
      if (confirmees && typeof confirmees.has === 'function' && confirmees.has(`${uid}:${off0.tx}:${off0.oid}`)) continue;
      const off = ouverte(off0, uid);
      if (!off) continue;                                                       // l'annonce est prouvée partie
      if (off0.msgs !== undefined && aReponduApres(off0.msgs, off0.opp, off0.ts) === true) continue;
      const f = ficheDe(uid, off0.item) || null;
      lignes.push({ site: 'vinted', cle: `v:${uid}:${off0.tx}:${off0.oid}`, uid, conv, id: conv, tx: String(off0.tx), oid: String(off0.oid),
        offre: Number(off0.prix), titre: String(off0.titre || ''), item: off0.item != null ? String(off0.item) : '',
        prix: f && Number.isFinite(f.prix) ? f.prix : null, mini: f && Number.isFinite(f.mini) ? f.mini : null, plancher: f && Number.isFinite(f.plancher) ? f.plancher : null,
        numero: f && f.numero ? String(f.numero) : '', photo: f && f.photo ? f.photo : null,
        ts: Number.isFinite(nb(off0.ts)) ? nb(off0.ts) : null, note: off0.note || null, age: ageOffre(off0.ts, maintenant) });
    }
  } else if (vinted === null) { pasSu = true; nonLus.unshift('vinted'); }
  if (vestiaire && vestiaire.etat === 'lu') {
    unLu = true;
    for (const o of arr(vestiaire.aTrancher)) {
      if (!o || !o.id) continue;
      const ts = Number.isFinite(o.dernierAt) ? o.dernierAt : null;
      lignes.push({ site: 'vestiaire', cle: `vc:${o.id}`, uid: String(o.compte || ''), conv: '', id: String(o.id), tx: '', oid: String(o.id),
        offre: Number.isFinite(o.offre) ? o.offre / 100 : null, titre: String(o.titre || ''), item: String(o.produit || ''),
        prix: Number.isFinite(o.initial) ? o.initial / 100 : null, mini: Number.isFinite(o.min) ? o.min / 100 : null, plancher: null, numero: '', photo: o.photo || null,
        ts, note: null, expire: Number.isFinite(o.expire) ? o.expire : null, age: ageOffre(ts, maintenant) });
    }
  } else if (vestiaire && vestiaire.etat === 'passu') { pasSu = true; nonLus.push('vestiaire'); }
  // (22 déc., lbc-vc-niveau) Leboncoin : une ligne par fil dont l'offre attend SA réponse (identité : la conversation + l'offre).
  if (leboncoin && leboncoin.etat === 'lu') {
    unLu = true;
    nonLus.splice(nonLus.indexOf('leboncoin'), 1);
    const vus = new Set();
    for (const f of arr(leboncoin.fils)) {
      const conv = String((f && f.conv) || '');
      if (!/^[\w-]{3,80}$/.test(conv) || vus.has(conv)) continue;
      const a = offreLbcEnAttente(f.offres);
      if (!a) continue;
      vus.add(conv);
      const t = Date.parse(a.at);
      const ts = Number.isFinite(t) ? t : null;
      const annonce = /^\d{6,12}$/.test(String(f.annonce || '')) ? String(f.annonce) : '';
      // Titre, photo, prix : l'annonce DU FIL (son id exact, `leboncoin.annonces[id]`), jamais une ressemblance ; pas lue ⇒ vide.
      const an = annonce && leboncoin.annonces && typeof leboncoin.annonces === 'object' && Object.prototype.hasOwnProperty.call(leboncoin.annonces, annonce) ? leboncoin.annonces[annonce] : null;
      const src = an && typeof an === 'object' ? an : f;
      lignes.push({ site: 'leboncoin', cle: `lbc:${conv}:${a.id}`, uid: String(f.compte || ''), conv, id: conv, tx: '', oid: a.id,
        offre: a.c / 100, titre: String(src.titre || ''), item: annonce, prix: Number.isFinite(src.prix) ? src.prix : null, mini: null, plancher: null, numero: '', photo: src.photo || null,
        ts, note: null, age: ageOffre(ts, maintenant) });
    }
  } else if (leboncoin === null) pasSu = true;
  lignes.sort((a, b) => (a.ts == null ? Infinity : a.ts) - (b.ts == null ? Infinity : b.ts) || String(a.cle).localeCompare(String(b.cle)));
  if (!unLu) return { etat: pasSu ? 'passu' : 'encours', lignes: [], n: 0, nonLus };
  return { etat: 'lu', lignes, n: lignes.length, nonLus, partiel: pasSu };
}

// L'offre face au prix et au plancher : 'sous' (sous le prix mini ou le plancher) · 'ok' · null (rien à comparer).
export function offreFace(l) {
  if (!l || !Number.isFinite(l.offre)) return null;
  const bas = [l.mini, l.plancher].filter((x) => Number.isFinite(x));
  if (!bas.length) return null;
  return l.offre < Math.max(...bas) ? 'sous' : 'ok';
}

// Ce que l'écran publie pour Aujourd'hui (un propriétaire, §11) : le compte et la plus ancienne, sur CET appareil.
export const CLE_PUB_OSR = 'vrm_offres_sans_reponse';
export const EVT_OSR = 'vrm:offres-sans-reponse';
export function publierOffresSansReponse(res, { owner = '', maintenant = Date.now() } = {}) {
  if (!res || res.etat !== 'lu') return false;
  // (19 déc., onglets-sites) + `parSite` : le nombre de CHAQUE site lu (Vinted, Vestiaire) pour l'onglet d'un site ; un site nommé dans
  // `nonLus` vaut null (pas su), jamais 0.
  const parSite = {};
  for (const site of ['vinted', 'vestiaire', 'leboncoin']) parSite[site] = (res.nonLus || []).includes(site) ? null : res.lignes.filter((l) => l && l.site === site).length;
  const p = { owner: String(owner || ''), n: res.n, plusAncienne: res.lignes[0] ? res.lignes[0].ts : null, partiel: !!res.partiel, parSite, at: maintenant };
  try {
    const avant = JSON.parse(localStorage.getItem(CLE_PUB_OSR) || 'null');
    if (avant && JSON.stringify({ ...avant, at: 0 }) === JSON.stringify({ ...p, at: 0 })) return false;
    localStorage.setItem(CLE_PUB_OSR, JSON.stringify(p));
  } catch (_) { return false; }
  try { window.dispatchEvent(new CustomEvent(EVT_OSR, { detail: p })); } catch (_) {}
  return true;
}

// (22 déc., lbc-vc-niveau) L'annonce de chaque fil Leboncoin, PAR SON ID (jamais par ressemblance) : une lecture PROJETÉE de
// `lbc_listings` (§4.4 — titre, photo, prix de ces seules annonces, jamais tout `data`). 40 annonces au plus par lecture.
const ID_LBC = /^\d{6,12}$/;
export function idsAnnoncesLbc(fils) {
  const out = [];
  for (const f of Array.isArray(fils) ? fils : []) { const id = String((f && f.annonce) || ''); if (ID_LBC.test(id) && !out.includes(id)) out.push(id); if (out.length >= 40) break; }
  return out;
}
export function requeteAnnoncesLbc(ids) {
  const l = (Array.isArray(ids) ? ids : []).filter((id) => ID_LBC.test(String(id))).slice(0, 40);
  if (!l.length) return '';
  return 'id=eq.lbc_listings&select=' + l.map((id, i) => `t${i}:data->items->"${id}"->>subject,f${i}:data->items->"${id}"->>photo,p${i}:data->items->"${id}"->price`).join(',');
}
// Ligne lue (ou rien) ⇒ { id: { titre, photo, prix } } pour les annonces trouvées ; lecture ratée (non tableau) ⇒ null.
export function annoncesLbcDeLigne(rows, ids) {
  if (!Array.isArray(rows)) return null;
  const r = rows[0] && typeof rows[0] === 'object' ? rows[0] : {};
  const l = (Array.isArray(ids) ? ids : []).filter((id) => ID_LBC.test(String(id))).slice(0, 40);
  const out = {};
  l.forEach((id, i) => {
    const titre = typeof r['t' + i] === 'string' ? r['t' + i].trim().slice(0, 200) : '';
    const photo = typeof r['f' + i] === 'string' && /^https:\/\//.test(r['f' + i]) ? r['f' + i] : null;
    const p0 = Array.isArray(r['p' + i]) ? r['p' + i][0] : r['p' + i];
    const pn = Number(p0);
    const prix = p0 != null && p0 !== '' && Number.isFinite(pn) && pn > 0 ? pn : null;
    if (titre || photo || prix != null) out[id] = { titre, photo, prix };
  });
  return out;
}
