// ════════════════════════════════════════════════════════════════════════════
// eBAY · LES GESTES EN LOT ET LA SECTION DROPSHIPPING, CÔTÉ SERVEUR (22 déc. 2026, chantier `dropshipping-22dec`)
// ════════════════════════════════════════════════════════════════════════════
// Actions de la route /api/ebay (api/ebay.js) :
//   · `stocklot`  — ÉCRITURE, SON toucher confirmé : des quantités DISPONIBLES posées chez eBay (Trading
//                   ReviseInventoryStatus, 4 annonces ou variantes par appel, la limite d'eBay pour cet appel). Une
//                   quantité 0 seulement si l'option « en rupture de stock » du compte est LUE activée à l'instant (sinon
//                   eBay TERMINERAIT l'annonce : refusée, et dite). AUCUN plafond posé par VRM : un budget de temps par
//                   requête (`BUDGET_MS`) ; ce qui n'a pas été envoyé est rendu dans `reste`, l'app relance la suite.
//   · `coutslire` / `coutsecrire` — le coût, le port, le stock du fournisseur PAR ARTICLE (ligne `ebay_couts` du compte),
//                   SAISIS ou importés par lui ; lus par page côté serveur (`depuis`, `n`, `cherche`).
//   · `dslire` / `dsecrire` — la section Dropshipping (ligne `ebay_dropship` du vendeur, commune à ses comptes) :
//                   fournisseurs, article ↔ fournisseur (SON toucher), « commandé » (SON toucher, après SA commande chez le
//                   fournisseur : VRM n'achète JAMAIS), le n° de suivi du fournisseur, le réglage et l'avertissement.
//   · le JOURNAL des n° de suivi envoyés (`ebay_suivis_envoyes` du compte) : `suivispris` le lit ; `gardeSuivi` refuse un
//     n° déjà envoyé pour UNE AUTRE commande, `noterSuivi` le range après l'envoi (enveloppe de l'action `expedier`).
// Lire-fusionner-réécrire par `modifierDonnee` (comparer-et-échanger) : une lecture ratée n'écrit RIEN (§5).
// Les dépendances (jeton, appel Trading, lecture et écriture des lignes) viennent de la route : ce module ne lit rien seul.
// ════════════════════════════════════════════════════════════════════════════
import { ficheFournisseur, ID_FOURNISSEUR, cleLigne } from '../../src/ebay/dropshipping.js';
import { normaliserSuivi } from '../../src/ebay/suivisLot.js';
import { lireRupture, XML_PREFERENCES_RUPTURE } from './ebay-pause.js';

export const BUDGET_MS = 40000;
export const PAR_APPEL = 4;
export const CLE_ARTICLE = /^(s:[^\u0000-\u001f]{1,80}|i:\d{9,19})$/;
const ID_ANNONCE = /^\d{9,19}$/;
const ID_COMMANDE = /^[A-Za-z0-9-]{1,64}$/;
const echec = (status, reason, error, plus = {}) => ({ status, body: { ok: false, reason, error, ...plus } });
const xml = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fini = (x) => typeof x === 'number' && Number.isFinite(x);
const montant = (v) => (v === null ? null : fini(v) && v >= 0 && v < 1e7 ? Math.round(v * 100) / 100 : undefined);

// Les InventoryStatus rendus par eBay : [{ itemId, sku, quantite }].
export function statutsRendus(x) {
  const out = []; const re = /<InventoryStatus>([\s\S]*?)<\/InventoryStatus>/g; let m;
  while ((m = re.exec(String(x || '')))) {
    const b = m[1]; const g = (t) => ((new RegExp('<' + t + '>([\\s\\S]*?)</' + t + '>').exec(b) || [])[1] || '').trim();
    out.push({ itemId: g('ItemID'), sku: g('SKU'), quantite: g('Quantity') === '' ? null : Number(g('Quantity')) });
  }
  return out;
}
export function xmlStock(lot) {
  return lot.map((l) => `<InventoryStatus><ItemID>${l.itemId}</ItemID>${l.sku ? `<SKU>${xml(l.sku)}</SKU>` : ''}<Quantity>${l.quantite}</Quantity></InventoryStatus>`).join('');
}
// Une ligne de stock envoyable : { itemId, sku|null, quantite entier ≥ 0 } — aucun plafond.
export function ligneStock(l) {
  if (!l || !ID_ANNONCE.test(String(l.itemId || ''))) return null;
  const q = l.quantite;
  if (!Number.isSafeInteger(q) || q < 0) return null;
  const sku = l.sku == null || l.sku === '' ? null : String(l.sku).trim();
  if (sku != null && (sku.length > 80 || /[\u0000-\u001f]/.test(sku))) return null;
  return { itemId: String(l.itemId), sku, quantite: q };
}

export function creerLotsEbay({ jetonDe, tradingCall, lireDonnee, modifierDonnee, ligneDe, maintenant = () => Date.now() }) {
  // ── STOCK EN LOT ─────────────────────────────────────────────────────────
  async function stocklot(b, ctx) {
    if (b.confirme !== true) return echec(400, 'confirmation', "Confirme les quantités : rien n'a été envoyé à eBay.");
    const brutes = Array.isArray(b.lignes) ? b.lignes : null;
    if (!brutes || !brutes.length) return echec(400, 'lignes', "Aucune quantité à envoyer.");
    const lignes = brutes.map(ligneStock);
    if (lignes.some((l) => !l)) return echec(400, 'lignes', "Une ligne est mal formée (annonce, SKU ou quantité) : rien n'a été envoyé.");
    const at = await jetonDe(ctx);
    if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
    const t0 = maintenant();
    let rupture = null;
    if (lignes.some((l) => l.quantite === 0)) rupture = lireRupture(await tradingCall(at.token, 'GetUserPreferences', XML_PREFERENCES_RUPTURE));
    const faits = [], refuses = [];
    const aEnvoyer = [];
    for (const l of lignes) {
      if (l.quantite === 0 && rupture !== true) refuses.push({ ...l, raison: rupture === false ? 'rupture-eteinte' : 'rupture-pas-su' });
      else aEnvoyer.push(l);
    }
    let i = 0;
    for (; i < aEnvoyer.length; i += PAR_APPEL) {
      if (maintenant() - t0 > BUDGET_MS) break;
      const lot = aEnvoyer.slice(i, i + PAR_APPEL);
      const r = await tradingCall(at.token, 'ReviseInventoryStatus', xmlStock(lot));
      if (!r || r.status === 0 || !r.ack) {
        // eBay n'a pas répondu clairement : ce lot est INCERTAIN, la suite n'est pas envoyée (on relit avant de recommencer).
        return { status: 200, body: { ok: false, reason: 'incertain', error: "eBay n'a pas répondu clairement — relis tes annonces avant de recommencer.", faits, refuses, incertains: lot, reste: aEnvoyer.slice(i + PAR_APPEL) } };
      }
      const rendus = statutsRendus(r.xml);
      for (const l of lot) {
        const v = rendus.find((x) => x.itemId === l.itemId && (!l.sku || x.sku === l.sku));
        if (v && v.quantite === l.quantite) faits.push(l);
        else if (r.ok && !rendus.length) faits.push({ ...l, nonRelu: true });
        else refuses.push({ ...l, raison: 'refus', message: String(r.err || '').slice(0, 200) });
      }
    }
    return { status: 200, body: { ok: true, faits, refuses, reste: aEnvoyer.slice(i), rupture } };
  }

  // ── COÛTS PAR ARTICLE ────────────────────────────────────────────────────
  async function coutslire(b, ctx) {
    const d = await lireDonnee(ligneDe('ebay_couts', ctx), ctx.owner);
    if (d === undefined) return echec(503, 'pas-su', "Tes coûts n'ont pas pu être lus.");
    const articles = (d && d.articles && typeof d.articles === 'object') ? d.articles : {};
    if (b.tout === true) return { status: 200, body: { ok: true, articles, total: Object.keys(articles).length } };
    const cherche = String(b.cherche || '').trim().toLowerCase().slice(0, 80);
    let cles = Object.keys(articles).sort();
    if (cherche) cles = cles.filter((k) => k.toLowerCase().includes(cherche));
    const depuis = Number.isSafeInteger(b.depuis) && b.depuis >= 0 ? b.depuis : 0;
    const n = Number.isSafeInteger(b.n) && b.n > 0 && b.n <= 500 ? b.n : 100;
    const page = cles.slice(depuis, depuis + n);
    return { status: 200, body: { ok: true, articles: Object.fromEntries(page.map((k) => [k, articles[k]])), total: cles.length, suite: depuis + n < cles.length ? depuis + n : null } };
  }
  // `modifs` : { [cle]: { cout?, port?, stock? } | null } ; null efface l'article ; un champ `null` l'efface ; absent ne change rien.
  async function coutsecrire(b, ctx) {
    const modifs = b.modifs && typeof b.modifs === 'object' && !Array.isArray(b.modifs) ? b.modifs : null;
    if (!modifs || !Object.keys(modifs).length) return echec(400, 'modifs', 'Aucun coût à ranger.');
    const propre = {};
    for (const [k, v] of Object.entries(modifs)) {
      if (!CLE_ARTICLE.test(k)) return echec(400, 'cle', "Un article est mal désigné (SKU ou n° d'annonce) : rien n'a été rangé.");
      if (v === null) { propre[k] = null; continue; }
      if (!v || typeof v !== 'object') return echec(400, 'valeur', "Une valeur est illisible : rien n'a été rangé.");
      const e = {};
      for (const ch of ['cout', 'port']) if (ch in v) { const m = montant(v[ch]); if (m === undefined) return echec(400, 'valeur', "Un montant est illisible : rien n'a été rangé."); e[ch] = m; }
      if ('stock' in v) { if (v.stock !== null && !(Number.isSafeInteger(v.stock) && v.stock >= 0)) return echec(400, 'valeur', "Un stock est illisible : rien n'a été rangé."); e.stock = v.stock; e.stockLe = maintenant(); }
      propre[k] = e;
    }
    const w = await modifierDonnee(ligneDe('ebay_couts', ctx), ctx.owner, (d) => {
      const articles = { ...((d && d.articles) || {}) };
      for (const [k, e] of Object.entries(propre)) {
        if (e === null) { delete articles[k]; continue; }
        const x = { ...(articles[k] || {}) };
        for (const [ch, v] of Object.entries(e)) { if (v === null) delete x[ch]; else x[ch] = v; }
        if (Object.keys(x).length) articles[k] = x; else delete articles[k];
      }
      return { ...(d || {}), articles, majLe: maintenant() };
    });
    if (w === null) return echec(503, 'pas-su', "Tes coûts n'ont pas pu être relus : rien n'a été rangé.");
    if (w !== true) return echec(409, 'devance', "Une autre modification est passée en même temps : réessaie.");
    return { status: 200, body: { ok: true, n: Object.keys(propre).length } };
  }

  // ── SECTION DROPSHIPPING ─────────────────────────────────────────────────
  const LIGNE_DS = 'ebay_dropship';
  async function dslire(b, ctx) {
    const d = await lireDonnee(LIGNE_DS, ctx.owner);
    if (d === undefined) return echec(503, 'pas-su', "Ta section Dropshipping n'a pas pu être lue.");
    const x = d || {};
    return { status: 200, body: { ok: true, actif: x.actif === true, avertiLe: fini(x.avertiLe) ? x.avertiLe : null, fournisseurs: Array.isArray(x.fournisseurs) ? x.fournisseurs : [], articles: x.articles && typeof x.articles === 'object' ? x.articles : {}, commandes: x.commandes && typeof x.commandes === 'object' ? x.commandes : {} } };
  }
  // `op` : 'actif' { actif, avertiVu } · 'fournisseur' { fiche } · 'retirerFournisseur' { id } · 'lier' { articles: { [cle]: { f, ref } | null } }
  //        · 'commandee' { cle, refF } · 'suivi' { cle, suivi } · 'annulerCommandee' { cle }.
  async function dsecrire(b, ctx) {
    const op = String(b.op || '');
    let modif;
    if (op === 'actif') {
      if (typeof b.actif !== 'boolean') return echec(400, 'valeur', 'Réglage illisible.');
      // L'avertissement sur la règle d'eBay est dit UNE fois, à l'allumage : allumer sans l'avoir vu est refusé.
      if (b.actif === true && b.avertiVu !== true) return echec(400, 'avertissement', "Lis l'avertissement sur la règle d'eBay avant d'allumer la section.");
      modif = (d) => ({ ...d, actif: b.actif, ...(b.actif && !fini(d.avertiLe) ? { avertiLe: maintenant() } : {}) });
    } else if (op === 'fournisseur') {
      const f = ficheFournisseur(b.fiche);
      if (!f || !f.id) return echec(400, 'fiche', 'Fiche fournisseur incomplète (un nom au moins).');
      if (b.avertiVu !== true) return echec(400, 'avertissement', "Lis l'avertissement sur la règle d'eBay avant d'ajouter un fournisseur.");
      modif = (d) => { const l = Array.isArray(d.fournisseurs) ? d.fournisseurs.filter((x) => x && x.id !== f.id) : []; return { ...d, fournisseurs: [...l, f], ...(!fini(d.avertiLe) ? { avertiLe: maintenant() } : {}) }; };
    } else if (op === 'retirerFournisseur') {
      const id = String(b.id || '');
      if (!ID_FOURNISSEUR.test(id)) return echec(400, 'id', 'Fournisseur mal désigné.');
      // Ses articles se délient ; les commandes passées restent (leur histoire ne s'efface pas).
      modif = (d) => ({ ...d, fournisseurs: (d.fournisseurs || []).filter((x) => x && x.id !== id), articles: Object.fromEntries(Object.entries(d.articles || {}).filter(([, a]) => a && a.f !== id)) });
    } else if (op === 'lier') {
      const arts = b.articles && typeof b.articles === 'object' && !Array.isArray(b.articles) ? b.articles : null;
      if (!arts || !Object.keys(arts).length) return echec(400, 'articles', 'Aucun article à relier.');
      for (const [k, a] of Object.entries(arts)) {
        if (!CLE_ARTICLE.test(k)) return echec(400, 'cle', "Un article est mal désigné : rien n'a été relié.");
        if (a !== null && (!a || !ID_FOURNISSEUR.test(String(a.f || '')))) return echec(400, 'fournisseur', "Un fournisseur est mal désigné : rien n'a été relié.");
      }
      modif = (d) => {
        const ids = new Set((d.fournisseurs || []).map((f) => f && f.id));
        const articles = { ...(d.articles || {}) };
        for (const [k, a] of Object.entries(arts)) {
          if (a === null) { delete articles[k]; continue; }
          if (!ids.has(a.f)) continue;   // un fournisseur supprimé entre-temps : rien n'est relié à lui
          articles[k] = { f: a.f, ref: String(a.ref || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 80) };
        }
        return { ...d, articles };
      };
    } else if (op === 'commandee' || op === 'suivi' || op === 'annulerCommandee') {
      const cle = String(b.cle || '');
      const [o, li] = cle.split('|');
      if (!ID_COMMANDE.test(o || '') || !/^\d{1,24}$/.test(li || '') || cle !== cleLigne(o, li)) return echec(400, 'cle', 'Commande mal désignée.');
      if (op === 'commandee' && b.confirme !== true) return echec(400, 'confirmation', "Confirme que tu as passé la commande chez ton fournisseur.");
      const suivi = op === 'suivi' ? normaliserSuivi(b.suivi) : '';
      if (op === 'suivi' && !/^[A-Z0-9]{4,100}$/.test(suivi)) return echec(400, 'suivi', 'N° de suivi illisible.');
      modif = (d) => {
        const commandes = { ...(d.commandes || {}) };
        const avant = commandes[cle] || null;
        // UNE vente = UNE commande fournisseur : « commandé » deux fois ne crée rien de plus (la première date reste).
        if (op === 'commandee') commandes[cle] = avant && avant.etat === 'passee' ? avant : { etat: 'passee', le: maintenant(), refF: String(b.refF || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 80) };
        else if (op === 'suivi') commandes[cle] = { ...(avant || { etat: 'passee', le: maintenant() }), suivi, suiviLe: maintenant() };
        else delete commandes[cle];
        return { ...d, commandes };
      };
    } else return echec(400, 'op', 'Geste inconnu.');
    const w = await modifierDonnee(LIGNE_DS, ctx.owner, (d) => modif({ ...(d || {}) }));
    if (w === null) return echec(503, 'pas-su', "Ta section Dropshipping n'a pas pu être relue : rien n'a été rangé.");
    if (w !== true) return echec(409, 'devance', 'Une autre modification est passée en même temps : réessaie.');
    return dslire(b, ctx);
  }

  // ── LE JOURNAL DES N° DE SUIVI ENVOYÉS ───────────────────────────────────
  const LIGNE_SUIVIS = 'ebay_suivis_envoyes';
  async function suivispris(b, ctx) {
    const d = await lireDonnee(ligneDe(LIGNE_SUIVIS, ctx), ctx.owner);
    if (d === undefined) return echec(503, 'pas-su', "Le journal des n° de suivi n'a pas pu être lu.");
    return { status: 200, body: { ok: true, n: (d && d.n && typeof d.n === 'object') ? d.n : {} } };
  }
  // Avant `expedier` : un n° déjà envoyé pour UNE AUTRE commande est refusé. Journal illisible ⇒ refus (pas su ≠ libre).
  async function gardeSuivi(b, ctx) {
    const num = normaliserSuivi(b.trackingNumber);
    if (!num) return null;
    const d = await lireDonnee(ligneDe(LIGNE_SUIVIS, ctx), ctx.owner);
    if (d === undefined) return echec(503, 'journal-pas-su', "Le journal des n° de suivi n'a pas pu être lu : rien n'a été envoyé.");
    const autre = d && d.n && d.n[num];
    if (autre && autre !== String(b.orderId)) return echec(409, 'deja-pris', `Ce n° de suivi a déjà été envoyé pour la commande ${autre} : rien n'a été envoyé.`, { autre });
    return null;
  }
  async function noterSuivi(b, ctx) {
    const num = normaliserSuivi(b.trackingNumber);
    if (!num || !ID_COMMANDE.test(String(b.orderId || ''))) return false;
    const w = await modifierDonnee(ligneDe(LIGNE_SUIVIS, ctx), ctx.owner, (d) => ({ ...(d || {}), n: { ...((d && d.n) || {}), [num]: String(b.orderId) } }));
    return w === true;
  }
  return { stocklot, coutslire, coutsecrire, dslire, dsecrire, suivispris, gardeSuivi, noterSuivi };
}
