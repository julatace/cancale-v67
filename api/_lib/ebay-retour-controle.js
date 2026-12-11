// ── eBAY : LE RETOUR CONTRÔLÉ À L'ARRIVÉE (9 déc., lot ebay-retour-video) ───────────────────────
// Deux actions de api/ebay.js (aucune fonction nouvelle, toujours 12) :
//   · `retourcontrole` (LECTURE) : le retour relu chez eBay (Post-Order `GET /return/{id}`), les gestes
//     qu'eBay laisse au vendeur (`sellerAvailableOptions`), la retenue proposée ou pas (règle de
//     src/ebay/retourControle.js : son SITE, puis son COMPTE), et l'annonce (Trading `GetItem`) pour son
//     SKU (« VRM-{n°} » : l'IDENTITÉ qui relie à SA fiche, §5) et ses photos (i.ebayimg.com seulement) ;
//   · `rembourserpartiel` (ÉCRITURE) : rembourser le retour en GARDANT la retenue QU'IL A SAISIE.
//     `confirme:true` exigé AVANT le jeton ; le montant prévu VU doit être celui qu'eBay annonce ENCORE
//     (centimes et devise) ; la retenue est relue (site + compte) sur la lecture FRAÎCHE ; plafond 50 % ;
//     déjà remboursé ⇒ rien ne repart ; coupure / 5xx ⇒ « incertain » ; signé pour un vendeur de l'UE.
// Le remboursement ENTIER reste `rembourserretour` (api/_lib/ebay-apres-vente.js), inchangé.
// ⚠️ NON MESURÉ (rien envoyé à eBay) : formes de la documentation Post-Order v2 (`summary`,
//   `sellerAvailableOptions`, `issue_refund` + `itemizedRefundDetail`) ; l'API de Media est à part
//   (api/_lib/ebay-video.js).
import { retoursEbay, RETOUR_FERME } from './ebay-apres-vente.js';
import { entetesSignes } from './ebay-signature.js';
import { lireXmlEbay } from './ebay-gestion.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { optionsVendeur, retenuePermise, remboursementAvecRetenue, enCentimes, RETENUE_PART_MAX } from '../../src/ebay/retourControle.js';

const liste = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const texte = (v) => (v == null ? '' : typeof v === 'object' ? String(v['#text'] ?? '') : String(v));
const idRetour = (v) => /^[0-9]{1,24}$/.test(String(v || ''));
const idItem = (v) => /^\d{1,19}$/.test(String(v || ''));
const devise = (v) => /^[A-Z]{3}$/.test(String(v || ''));
const echec = (error, status = 400, reason) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}) } });
const succes = (body) => ({ status: 200, body: { ok: true, ...body } });
const PHOTO_EBAY = /^https:\/\/i\.ebayimg\.com\/[^\s<>"']{4,400}$/;

// L'annonce lue (GetItem) : son SKU et ses photos — rien d'autre n'est rendu à l'écran.
export function annonceRetour(root) {
  const it = root && root.Item;
  if (!it || !idItem(texte(it.ItemID))) return null;
  const photos = liste(it.PictureDetails && it.PictureDetails.PictureURL).map(texte).map((u) => u.trim()).filter((u) => PHOTO_EBAY.test(u)).slice(0, 12);
  return { itemId: texte(it.ItemID), sku: texte(it.SKU).trim().slice(0, 50), titre: texte(it.Title).slice(0, 120), photos };
}

export function creerControleRetourEbay({ accessToken, tradingCall, apiOrigin, fetcher = (...a) => fetchAvecDelai(...a), marketplace: marche = 'EBAY_FR', signe = () => null }) {
  const mk = () => (typeof marche === 'function' ? marche() : marche);
  const jeton = async (ctx) => { const r = await accessToken(ctx); return r && r.ok && r.token ? r : { ko: echec((r && r.error) || 'Compte eBay indisponible.', (r && r.status) || 502, r && r.reason) }; };
  async function json(url, token, { method = 'GET', body, signer = false } = {}) {
    try {
      const corps = body !== undefined ? JSON.stringify(body) : undefined;
      const sig = signer ? entetesSignes(signe(), { methode: method, url, corps }) : {};
      const r = await fetcher(url, { method, headers: { Authorization: 'IAF ' + token, Accept: 'application/json', 'Content-Type': 'application/json', 'X-EBAY-C-MARKETPLACE-ID': mk(), ...sig }, ...(corps !== undefined ? { body: corps } : {}) });
      const txt = await r.text().catch(() => ''); let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (_) {}
      return { status: r.status, ok: r.status >= 200 && r.status < 300, data };
    } catch (_) { return { status: 0, ok: false, data: null, coupure: true }; }
  }
  const PO = `${apiOrigin}/post-order/v2`;
  const lectureRatee = (r) => (r.status === 401 || r.status === 403
    ? echec('eBay n’a pas autorisé VRM à lire ce retour. Reconnecte ton compte eBay.', 200, 'scope')
    : echec('eBay n’a pas rendu ce retour.', r.status >= 400 ? r.status : 502, 'pas-su'));
  // Le retour relu, ses options, la retenue. `{ ko }` sinon.
  async function relire(id, token) {
    const r = await json(`${PO}/return/${encodeURIComponent(id)}`, token);
    if (!r.ok || !r.data || typeof r.data !== 'object') return { ko: lectureRatee(r) };
    const s = r.data.summary || r.data;
    const l = retoursEbay({ members: [s] });
    if (!l || !l[0] || l[0].returnId !== String(id)) return { ko: echec('Ce retour n’est plus lisible chez eBay.', 409, 'illisible') };
    const options = optionsVendeur(s) || optionsVendeur(r.data);
    return { retour: l[0], options, retenue: retenuePermise({ marketplace: mk(), options }) };
  }

  async function retourControle(b, ctx) {
    if (!idRetour(b.returnId)) return echec('Retour invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const v = await relire(b.returnId, a.token); if (v.ko) return v.ko;
    // L'annonce : son SKU (l'identité qui relie à la fiche) et ses photos. Une lecture ratée ⇒ `annonce: null`
    // (« pas lue »), jamais une annonce vide.
    let annonce = null;
    if (idItem(v.retour.itemId) && tradingCall) {
      const g = await tradingCall(a.token, 'GetItem', `<ItemID>${v.retour.itemId}</ItemID><DetailLevel>ReturnAll</DetailLevel>`);
      annonce = g && g.ok ? annonceRetour(lireXmlEbay(g.xml, 'GetItem')) : null;
    }
    return succes({ retour: v.retour, options: v.options, retenue: { ...v.retenue, partMax: RETENUE_PART_MAX }, marche: mk(), annonce });
  }

  async function rembourserPartiel(b, ctx) {
    if (b.confirme !== true) return echec('Confirme le remboursement : rien n’a été envoyé.', 400, 'confirmation');
    if (!idRetour(b.returnId) || !devise(b.devise) || !Number.isFinite(enCentimes(b.montantVu))) return echec('Montant ou retour invalide.');
    // La retenue vient de SA saisie, jamais d'ailleurs : sans elle, rien ne part (le remboursement entier
    // a son action à part).
    const calc = remboursementAvecRetenue(b.montantVu, b.retenue);
    if (!calc.ok) return echec(calc.raison === 'retenue-max' ? `La retenue dépasse ${Math.round(RETENUE_PART_MAX * 100)} % du remboursement — eBay ne l’accepte pas. Rien n’a été envoyé.` : 'Retenue invalide — rien n’a été envoyé.', 400, calc.raison);
    if (enCentimes(b.montantAttendu) !== enCentimes(calc.montant)) return echec('Le montant confirmé ne correspond pas à ta retenue — rien n’a été envoyé.', 400, 'montant-confirme');
    const motif = String(b.motif || '').trim().slice(0, 500);
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const v = await relire(b.returnId, a.token); if (v.ko) return v.ko;
    if (v.retour.rembourse) return succes({ deja: true, montant: v.retour.rembourse });
    if (RETOUR_FERME.test(v.retour.etat)) return echec('Ce retour est déjà clos chez eBay.', 409, 'close');
    if (v.retenue.etat !== 'oui') return echec(v.retenue.raison === 'site' ? 'Pas proposé par eBay pour ton site : rembourse en entier, ou réponds sur eBay. Rien n’a été envoyé.' : v.retenue.raison === 'compte' ? 'Pas proposé par eBay pour ton compte : rembourse en entier, ou réponds sur eBay. Rien n’a été envoyé.' : 'eBay n’a pas dit si une retenue est possible pour ce retour — rien n’a été envoyé.', 409, 'retenue-' + (v.retenue.raison || 'pas-su'));
    const m = v.retour.remboursementPrevu;
    if (!m) return echec('eBay n’annonce pas de montant à rembourser pour ce retour — rien n’a été envoyé.', 409, 'montant-inconnu');
    if (enCentimes(m.value) !== enCentimes(b.montantVu) || m.currency !== b.devise) return echec(`Le montant a changé chez eBay (${m.value} ${m.currency}). Relis-le avant de rembourser.`, 409, 'montant-change');
    const montant = { value: calc.montant, currency: m.currency };
    const commentaire = `Remboursement du retour, retenue de ${calc.retenue} ${m.currency} pour perte de valeur${motif ? ' : ' + motif : ''}`.slice(0, 1000);
    const r = await json(`${PO}/return/${encodeURIComponent(b.returnId)}/issue_refund`, a.token, { method: 'POST', signer: true,
      body: { refundDetail: { itemizedRefundDetail: [{ refundAmount: montant, refundFeeType: 'PURCHASE_PRICE' }], totalAmount: montant }, comments: { content: commentaire } } });
    if (!r.ok) {
      if (r.coupure || r.status >= 500) return echec('eBay n’a pas répondu — je ne sais pas si le remboursement est parti. Regarde sur eBay avant de recommencer.', 504, 'incertain');
      return echec('eBay a refusé ce remboursement avec retenue. Rembourse en entier ou réponds sur eBay.', r.status >= 400 ? r.status : 502, 'refus');
    }
    return succes({ montant, retenue: { value: calc.retenue, currency: m.currency } });
  }
  return { retourControle, rembourserPartiel };
}
