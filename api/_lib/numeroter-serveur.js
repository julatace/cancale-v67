// ════════════════════════════════════════════════════════════════════════════
//  LE N° DÈS LA CAPTURE, SANS OUVRIR L'APP (27 déc. 2026) — `POST /api/compte?mode=numeroter` { uid }
//
//  Julien : « J'ai encore des annonces captées qui n'ont pas de numéro. » Les N° étaient donnés par l'APP seule,
//  quand un écran qui porte la numérotation avait fini TOUTES ses lectures : app fermée, ou base lente ⇒ aucun N°.
//  L'extension prévient ici après avoir RANGÉ un dressing ; le serveur relit tout au nom du vendeur et donne le N°.
//
//  · LA RÈGLE est celle de l'app, texte pour texte (numerotation-passage.js, refabriqué par script) : identités
//    d'abord, puis le plus haut + 1 — jamais un trou, jamais un N° servi, jamais « B… ». Dans le doute (photos pas
//    encore lues, « republiée ? », conflit), rien n'est posé : l'app décide comme avant.
//  · LA COUVERTURE des nouvelles annonces, lue par l'extension (`couvertures` : { [id]: { marque, hex } }), lève l'attente :
//    la même règle que l'app (src/enAttente/lectureCouverture.js `verdictCouverture`, 27 déc.) — elle ne fait qu'ÉCARTER.
//  · « Pas su » n'écrit RIEN : une seule lecture ratée ⇒ 503, aucun N°.
//  · JAMAIS DEUX FOIS : le N° neuf est d'abord RÉSERVÉ pour CETTE annonce (`panel_num_reserves`, comparer-et-échanger
//    sur `rev`, la ligne que l'app et l'extension lisent), puis `main` n'est réécrite que si personne ne l'a écrite
//    depuis notre lecture (`data.rev`). Devancé ⇒ tout est relu et rejugé.
//  · Seules les fiches des annonces SANS N° et le pool changent ; tout le reste de `main` repart tel que lu.
//  · Tout passe par le jeton du vendeur : la RLS et le garde-fou des numéros (migration 013/017) s'appliquent.
// ════════════════════════════════════════════════════════════════════════════
import { reglesNumerotation } from './numerotation-passage.js';
import { enLigneDuCompte, dateLectureDressing } from './enligne-regle.js';
import { masqueesDuCompte } from './masquees-regle.js';
import { attributionPermise } from '../../src/abonnement/numerosOffre.js';
import { marquesVintedDe, annoncesSansMarqueDe } from '../../src/enAttente/marquesRegle.js';
import { fichesOuvertes, CLE_FICHES } from '../../src/enAttente.js';
import { verdictCouverture } from '../../src/enAttente/lectureCouverture.js';
import { empreinteValide } from '../../src/photoEmpreinte.js';
import { prendreDebit, refuserTropVite } from './debit-vendeur.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { CLE_ACCORD_NUM, carteePropositions } from '../../src/numerosAccord.js';   // (30 déc.) VRM propose le N° neuf ; SON accord le donne
import { entetesVendeur, URL_SUPABASE_SESSION as BASE } from './session.js';

export const DEBIT_NUMEROTER = Object.freeze({ parMinute: 6, parHeure: 60 });
export const ESSAIS = 4;
const JOUR = 24 * 3600e3;
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const revDe = (d) => (d && Number.isSafeInteger(d.rev) && d.rev >= 0 ? d.rev : null);
const aNumero = (e) => !!(e && String(e.numero == null ? '' : e.numero).trim());

// Le dressing tel que la règle « en ligne » le montre (la même que l'app et l'extension), en annonces de l'app.
export function dressingDe({ uid, ligne, pub, supprimees, regles, maintenant = Date.now() }) {
  const payload = objet(ligne && ligne.payload);
  if (!payload || !Array.isArray(payload.items)) return null;
  const ts = dateLectureDressing({ cap: ligne.cap });
  const res = enLigneDuCompte({ items: payload.items, cap: ts }, pub ? { complet: pub.complet, ids: pub.ids, items: pub.items, cap: Date.parse(pub.cap || '') } : null, supprimees || {}, maintenant);
  const t = Number((payload.pagination || {}).total_entries), dit = (payload.pagination || {}).total_entries;
  const entier = dit != null && dit !== '' && Number.isFinite(t) && payload.items.length >= t;
  const complet = Number.isFinite(res.lu) && (res.source === 'public' || (res.source === 'dressing' && entier));
  const acc = { vinted_user_id: String(uid) };
  const vers = (l) => (l || []).map((it) => ({ ...regles.mapWardrobeItem(it), _acc: acc }));
  const vendues = payload.items.filter((it) => it && it.is_closed && /sold/i.test(String(it.item_closing_action || ''))).map((it) => String(it.id));
  return { vendues, listings: { items: vers(res.enLigne), aConfirmer: vers(res.aConfirmer), brouillons: vers(payload.items.filter((x) => x && x.is_draft && !x.is_closed)),
    masquees: vers(masqueesDuCompte(res.fermees, supprimees || {}, ts)).map((it) => ({ ...it, _vrmMasquee: true, _vrmVueMasqueeLe: Number.isFinite(ts) ? ts : null, _vrmMasqueeComplete: entier })),
    complets: complet ? { [String(uid)]: true } : {}, lues: Number.isFinite(res.lu) ? { [String(uid)]: res.lu } : {}, ko: [] } };
}

// Une raison de ne rien faire AVANT toute lecture lourde, tirée de `main`. '' = on peut numéroter.
export function refusMain(main, uid, regles) {
  if (!objet(main)) return 'pas-su';
  if (main.vinted_autonum === false) return 'eteint';
  if (regles.numeroEcritActif()) return 'moi';
  if (objet(main.vrm_annonces_retirees) && String(uid) in main.vrm_annonces_retirees) return 'compte-retire';
  if (!Array.isArray(main.vinted_accounts) || !main.vinted_accounts.some((a) => a && String(a.vinted_user_id) === String(uid))) return 'compte-inconnu';
  return '';
}

export const sansNumero = (dressing, fiches, regles) => regles.annoncesANumeroter(dressing.listings.items, dressing.listings.masquees).filter((it) => !aNumero((fiches || {})[it.id]));

// Ce que l'extension a lu sur la couverture de chaque annonce ⇒ ce que l'app en dirait. Une forme inconnue ne dit rien.
export function couverturesLues(brut, fiches) {
  const out = {}, ouvertes = fichesOuvertes(fiches || {});
  for (const [id, x] of Object.entries(objet(brut) || {}).slice(0, 150)) {
    if (!/^\d{4,15}$/.test(id) || !objet(x)) continue;
    const hex = empreinteValide(x.hex) ? x.hex : null, e = objet(x.marque) ? x.marque.etat : null;
    const marque = e === 'lu' && Number.isInteger(x.marque.id) && x.marque.id > 0 ? { etat: 'lu', id: x.marque.id } : e === 'rien' ? { etat: 'rien' } : null;
    const v = verdictCouverture({ marque, hex, fiches: ouvertes });
    if (v.etat !== 'pas-su' || hex) out[id] = { ...v, ...(hex ? { hex } : {}) };
  }
  return out;
}

// LA DÉCISION, pure. `lu` : { main, uid, dressing, reserves, brouillons, coffres, txns, ventes, marques, empreintes }.
// Rend { fiches: { [id]: fiche }, neufs: [{ id, numero }], pool } — rien que des annonces qui n'avaient AUCUN N°.
export function deciderNumeros(lu) {
  const { main, uid, dressing } = lu;
  const charger = (k, d) => (main[k] === undefined || main[k] === null ? d : JSON.parse(JSON.stringify(main[k])));
  const regles = reglesNumerotation(charger);
  const fiches = charger('vinted_annonce_numeros', {}), saleOv = charger('vinted_sale_overrides', {});
  // Les annonces des AUTRES comptes ne sont pas relues ici : tout N° qu'une de leurs fiches porte est tenu pour présent
  // chez lui — une reprise par identité qui le voudrait attend l'app, qui voit tous les comptes.
  const ailleurs = Object.keys(fiches).filter((id) => aNumero(fiches[id]) && String(fiches[id].accountId ?? '') !== String(uid)).map((id) => ({ id, _acc: { vinted_user_id: String(fiches[id].accountId ?? '') } }));
  const listings = { ...dressing.listings, aConfirmer: [...dressing.listings.aConfirmer, ...ailleurs] };
  const txnItem = {}; for (const t of lu.txns || []) if (t && t.tx && t.item) txnItem[String(t.tx)] = String(t.item);
  // Une vente connue par sa transaction seule (détail lu) compte aussi : l'identité vente → annonce.
  const ventes = [...(lu.ventes || [])]; const vues = new Set(ventes.map((o) => String(o && o.transaction_id)));
  for (const tx of Object.keys(txnItem)) if (!vues.has(tx)) ventes.push({ transaction_id: tx });
  const r = regles.passage({ listings, listingDates: objet(lu.dates) || {}, reservesNum: regles.numerosReserves(lu.reserves), recreesNum: regles.tableRecrees(lu.brouillons || [], lu.coffres || []),
    txnItem, sales: { items: ventes }, eaMarques: marquesVintedDe(lu.marques || []) || {}, eaMarquesSans: annoncesSansMarqueDe(lu.marques || []) || new Set(), eaCouv: couverturesLues(lu.couvertures, charger(CLE_FICHES, {})),
    empreintesVinted: { [`vinted:${uid}`]: objet(lu.empreintes) || {} }, venduesVinted: new Set(dressing.vendues), numeros: fiches, usedNumeros: charger('vinted_used_numeros', []), saleOv,
    pairsLost: charger('vinted_pairs_lost', {}), repubMain: charger('vrm_repub_main', {}), prefNum: String(charger('vrm_num_prefixe', '') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3),
    garageGrid: charger('vinted_garage_grid', {}), extSait: () => 'ok' });
  const cle = regles.cleNum, at = new Date().toISOString();
  const neufsIds = new Set(r.nouveaux.map((x) => String(x.id)));
  const servis = new Set(r.prisAvant.cles); for (const n of r.prisAvant.nums) servis.add(String(n));
  for (const x of charger('vinted_used_numeros', [])) servis.add(cle(x));
  const out = {}, neufs = [], donnes = new Map();
  for (const it of sansNumero(dressing, fiches, regles)) {
    const id = String(it.id), f = r.fiches[id];
    if (!aNumero(f)) continue;
    const k = cle(f.numero);
    // LE DERNIER VERROU, indépendant du passage : un N° neuf n'a jamais servi, et un N° ne va qu'à UNE annonce.
    if (neufsIds.has(id) && servis.has(k)) return { conflit: `servi:${id}` };
    if (donnes.has(k)) return { conflit: `deux:${id}` };
    donnes.set(k, id);
    out[id] = { ...f, poseParServeur: at };
    if (neufsIds.has(id)) neufs.push({ id, numero: String(f.numero) });
  }
  const propositions = carteePropositions(r.propositions);   // (30 déc.) les N° neufs PROPOSÉS : rien d'écrit pour eux
  if (!Object.keys(out).length) return { fiches: out, neufs, pool: null, attente: r.attente, propositions };
  const pool = charger('vinted_used_numeros', []).slice(), vusP = new Set(pool.map(cle));
  for (const f of Object.values(out)) { const e = regles.entreePool(f.numero); if (e != null && !vusP.has(cle(e))) { vusP.add(cle(e)); pool.push(e); } }
  return { fiches: out, neufs, pool: pool.sort(regles.triPool), attente: r.attente, propositions };
}

// La ligne des N° réservés avec ces N° LIÉS à leur annonce (la forme de l'extension). `null` = un de ces N° vient d'être
// réservé pour autre chose : il faut relire et rejuger.
export function reserverPour(data, neufs, uid, cle, at = new Date().toISOString()) {
  const d = objet(data) || {}, items = { ...(objet(d.items) || {}) }, attente = objet(d.attente) || {};
  for (const { id, numero } of neufs) {
    const k = cle(numero);
    if (Object.keys(attente).some((n) => cle(n) === k)) return null;
    if (Object.entries(items).some(([i, v]) => i !== String(id) && v && cle(v.numero) === k)) return null;
    items[String(id)] = { ...(objet(items[String(id)]) || {}), numero: String(numero), at, uid: String(uid), par: 'serveur' };
  }
  return { ...d, items };
}

// ── LES LECTURES ET LES ÉCRITURES, au nom du vendeur. Une lecture ratée rend `undefined` (« pas su »).
export function acces(req, owner) {
  const o = `owner=eq.${encodeURIComponent(owner)}`, H = entetesVendeur(req);
  const lire = async (q) => { try { const r = await fetchAvecDelai(`${BASE}/rest/v1/app_data?${o}&${q}`, { headers: H }, 20000); if (!r.ok) return undefined; const j = await r.json(); return Array.isArray(j) && j.length < 1000 ? j : undefined; } catch (_) { return undefined; } };
  // true : écrit · false : devancé · undefined : pas su.
  const echanger = async (id, rev, data) => {
    try {
      const cond = rev == null ? 'data->>rev=is.null' : `data->>rev=eq.${rev}`;
      const r = await fetchAvecDelai(`${BASE}/rest/v1/app_data?${o}&id=eq.${id}&${cond}&select=id`, { method: 'PATCH', headers: { ...H, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: new Date().toISOString() }) }, 30000);
      if (!r.ok) return undefined; const j = await r.json(); return Array.isArray(j) ? j.length > 0 : undefined;
    } catch (_) { return undefined; }
  };
  const inserer = async (id, data) => {
    try { const r = await fetchAvecDelai(`${BASE}/rest/v1/app_data?select=id`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify([{ owner, id, data }]) }, 15000);
      return r.ok ? true : r.status === 409 ? false : undefined; } catch (_) { return undefined; }
  };
  return { lire, echanger, inserer };
}

export async function numeroterCompte(base, uid, { maintenant = () => Date.now(), couvertures = null } = {}) {
  const pasSu = (quoi) => ({ ok: false, status: 503, raison: 'pas-su', quoi });
  // UNE fois : ce qui ne dépend pas de `main`.
  const L = await base.lire(`id=in.(harvest_${uid}_listings,harvest_${uid}_enligne,harvest_${uid}_supprimees)&select=id,payload:data->payload,cap:data->>capturedAt,complet:data->complet,ids:data->ids,items:data->items`);
  if (!L) return pasSu('dressing');
  const de = (s) => L.find((x) => x && x.id === `harvest_${uid}_${s}`) || null;
  if (!de('listings')) return { ok: true, status: 200, raison: 'aucun-dressing', numeros: {} };
  for (let n = 0; n < ESSAIS; n++) {
    const lm = await base.lire('id=eq.main&select=data');
    if (!lm || !lm[0] || !objet(lm[0].data)) return pasSu('main');
    const main = lm[0].data, rev = revDe(main);
    // (30 déc., src/numerosAccord.js) SON accord (« Toujours accepter », SES acceptations) : la ligne `vrm_reglages_auto` gagne sur
    // `main` (le panneau la range là). Pas lue ⇒ pas su, rien n'est donné. La décision lit `lu` ; `main` repart tel que lu.
    const ra = await base.lire(`id=eq.vrm_reglages_auto&select=a:data->cles->${CLE_ACCORD_NUM}`);
    if (!ra) return pasSu('reglages');
    const lu = ra[0] && ra[0].a != null ? { ...main, [CLE_ACCORD_NUM]: ra[0].a } : main;
    const regles = reglesNumerotation((k, d) => (lu[k] == null ? d : lu[k]));
    const refus = refusMain(main, uid, regles);
    if (refus) return { ok: true, status: 200, raison: refus, numeros: {} };
    const dressing = dressingDe({ uid, ligne: de('listings'), pub: de('enligne'), supprimees: objet((de('supprimees') || {}).ids), regles, maintenant: maintenant() });
    if (!dressing) return pasSu('dressing');
    const reste = sansNumero(dressing, main.vinted_annonce_numeros, regles);
    if (!reste.length) return { ok: true, status: 200, raison: 'complet', numeros: {} };
    // Ce qui peut dire QUI est chaque annonce sans N°. Chaque lecture est exigée.
    const ids = reste.map((x) => String(x.id)).filter((x) => /^\d{4,15}$/.test(x)).slice(0, 150);
    const vieille = reste.some((x) => { const t = Number(x.createdTs) * 1000; return !(t > maintenant() - JOUR); });
    const [res, br, co, tx, ma, em, da, ve] = await Promise.all([
      base.lire('id=eq.panel_num_reserves&select=data'),
      base.lire(`id=like.vinted_brouillon_*&data->>itemId=in.(${ids.join(',')})&select=id,anc:data->>ancienId,item:data->>itemId`),
      base.lire(`id=in.(${ids.map((i) => `coffre_${uid}_${i}`).join(',')})&meta->>recreeDe=not.is.null&select=id,r:meta->>recreeDe`),
      base.lire(`id=like.harvest_${uid}_txn_*&meta->>item_id=in.(${ids.join(',')})&select=tx:meta->>id,item:meta->>item_id`),
      base.lire(`id=eq.photo_marque_${uid}&select=id,m:data->payload->marques,s:data->payload->sans`),
      base.lire(`id=eq.photo_emprunte_${uid}&select=a:data->payload->annonces`),
      base.lire(`id=eq.vinted_listing_dates&select=${ids.map((i) => `d${i}:data->"${i}"`).join(',')}`),
      // La même photo qu'une vente (annonce remise en ligne après une annulation) : seulement si une annonce n'est pas du jour.
      vieille ? base.lire(`id=eq.harvest_${uid}_orders_sold&select=o:data->payload->my_orders`) : [],
    ]);
    if (![res, br, co, tx, ma, em, da, ve].every(Array.isArray)) return pasSu('identites');
    const dates = {}; for (const [k, v] of Object.entries(da[0] || {})) if (v) dates[k.slice(1)] = v;
    const d = deciderNumeros({ main: lu, uid, dressing, reserves: res[0] ? res[0].data : null, brouillons: br, coffres: co, txns: tx, marques: ma, empreintes: em[0] && em[0].a, dates, ventes: (ve[0] && Array.isArray(ve[0].o)) ? ve[0].o : [], couvertures });
    if (d.conflit) return { ok: false, status: 409, raison: 'conflit', quoi: d.conflit };
    if (!Object.keys(d.fiches).length) return { ok: true, status: 200, raison: Object.keys(d.propositions || {}).length ? 'propose' : 'attente', attente: ids.length, numeros: {}, propositions: d.propositions || {} };
    if (d.neufs.length) {
      const avant = res[0] ? res[0].data : null;
      const prop = reserverPour(avant, d.neufs, uid, regles.cleNum);
      if (!prop) continue;
      const nd = { ...prop, rev: (revDe(avant) || 0) + 1 };
      const e = res[0] ? await base.echanger('panel_num_reserves', revDe(avant), nd) : await base.inserer('panel_num_reserves', nd);
      if (e === undefined) return pasSu('reserve');
      if (e === false) continue;   // quelqu'un vient de réserver : on relit tout
    }
    const data = { ...main, vinted_annonce_numeros: { ...(main.vinted_annonce_numeros || {}), ...d.fiches }, vinted_used_numeros: d.pool, rev: (rev == null ? 0 : rev) + 1 };
    const e = await base.echanger('main', rev, data);
    if (e === undefined) return pasSu('ecriture');
    if (e === true) return { ok: true, status: 200, raison: 'fait', numeros: Object.fromEntries(Object.entries(d.fiches).map(([id, f]) => [id, String(f.numero)])), attente: ids.length - Object.keys(d.fiches).length, propositions: d.propositions || {} };
  }
  return { ok: false, status: 409, raison: 'devance' };
}

export async function routeNumeroter(req, res, corps, deps) {
  const rendre = (code, c) => res.status(code).json(c);
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return rendre(503, { ok: false, raison: 'pas-su' });
  if (!u) return rendre(401, { ok: false, raison: 'session' });
  const uid = String((corps && corps.uid) || '');
  if (!/^[1-9]\d{0,14}$/.test(uid)) return rendre(400, { ok: false, raison: 'demande' });
  const deb = prendreDebit('numeroter', u.id, { regles: { numeroter: DEBIT_NUMEROTER } });
  if (!deb.ok) return refuserTropVite(res, deb);
  const acc = await deps.accesDe(req);
  if (acc === undefined) return rendre(503, { ok: false, raison: 'pas-su' });
  const p = await deps.planDe(u.id, acc);
  // (1er janv. 2027, offres) Un plan `null` n'est « pas su » que si rien n'a été LU : abonnement pas exigé, ou ancien abonné au plan sans nom
  // (sa ligne est lue) ⇒ tout est ouvert (`numerosVrmPermis(null)`), comme dans l'app. Avant : 503 sans fin, même à un Pro.
  if (!p || p.pasSu || (p.plan == null && acc.obligatoire !== false && !(p.ligne && typeof p.ligne === 'object'))) return rendre(503, { ok: false, raison: 'pas-su' });
  // La numérotation VRM selon l'offre (plan-regle.js `numerosVrm`) : Gratuit et 9,99 € n'en reçoivent aucun.
  if (acc.obligatoire === true && acc.proprietaire !== true && acc.acces !== true) return rendre(403, { ok: false, raison: 'offre' });
  if (!attributionPermise(p.plan)) return rendre(403, { ok: false, raison: 'offre' });
  const { status, ...r } = await numeroterCompte((deps.base || acces)(req, u.id), uid, { couvertures: objet(corps.couvertures) });
  return rendre(status, r);
}
