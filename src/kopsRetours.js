// ── src/kopsRetours.js — LITIGES, RETOURS ET BORDEREAUX DE RETOUR LUS SUR KOPS / V-TOOLS (21 déc., ext. `kopsretours`) ─────
// Julien (captures de la messagerie de Kops) : la conversation d'un achat dit « Problème après la livraison », « Retourne la
// commande avant le 28 déc. », le transporteur du retour et « Télécharger » le bordereau ; « ça télécharge les bordereaux de
// retour pour le compte » — VRM fait pareil. L'extension range (vinted-sync-extension/background.js `tiersRangerDetails`) :
//   · `harvest_{compte VRM}_retours_tiers_{t3|t2}` = { retours: { [tx]: { tx, conv, compte, statut, litige, limite, lien,
//     transporteur, point, page, maj } }, convs: { [conv]: { tx, statut, litige, compte, maj } } } ;
//   · `harvest_{compte VRM}_bordretour_tiers_{tx}` : le PDF que la page a téléchargé (scalaires lus par `meta`, PDF par son id).
// Pur (aucune lecture ici). Identité : le n° de transaction (un retour), le n° de conversation (un litige) — jamais un titre.
// Trois états : `undefined` en cours · `null` pas su · valeur lue.
export const MOTIF_RETOURS_TIERS = 'harvest_*_retours_tiers_*';
// Projeté : deux petites colonnes (jamais `select=data`, §4.4).
export const SELECT_RETOURS_TIERS = 'id,retours:data->retours,convs:data->convs';
export const MOTIF_BORDRETOUR_TIERS = 'harvest_*_bordretour_tiers_*';
// La ligne du PDF est LOURDE : ses scalaires seulement (`meta`, migration 004 ; `_pdf` = elle porte un PDF), jamais `data`.
export const SELECT_BORDRETOUR_TIERS = 'id,transaction:meta->>transaction,pdf:meta->>_pdf,receivedAt:meta->>receivedAt';

const str = (v) => String(v == null ? '' : v);
// (24 déc., litiges-sites) t4 = Souk (souk.to, ext. 5.753 `VIA_OUTIL`) : ses retours rangés par la même règle de l'extension étaient
// écartés ici sans un mot (`via` vide) — un bordereau de retour jamais montré. Inconnu ⇒ toujours écarté (jamais deviné).
const viaDe = (id) => (/_tiers_t2$/.test(str(id)) ? 'vtools' : /_tiers_t[13]$/.test(str(id)) ? 'kops' : /_tiers_t4$/.test(str(id)) ? 'souk' : '');
const RE_HTTPS = /^https:\/\/[^\s"'<>]{4,600}$/i;
const RE_JOUR = /^\d{4}-\d{2}-\d{2}$/;
// La fin du jour limite à Paris (23 h 59, heure d'hiver comme d'été au plus tard) — le jour LU, jamais une heure inventée plus tôt.
export const limiteIsoDuJour = (j) => (RE_JOUR.test(str(j)) && Number.isFinite(Date.parse(`${j}T12:00:00Z`)) ? `${j}T22:59:00.000Z` : '');

// Les PDF rangés, par n° de transaction : Map tx → id de la ligne ; `null` = pas su.
export function pdfsParTx(lignesPdf) {
  if (!Array.isArray(lignesPdf)) return null;
  const m = new Map();
  for (const l of lignesPdf) {
    const id = str(l && l.id); const mt = /_bordretour_tiers_(\d{5,20})$/.exec(id);
    const tx = mt ? mt[1] : '';
    const pdf = !!l && l.pdf != null && l.pdf !== '' && l.pdf !== false && l.pdf !== 'false';   // la même règle que `email_bordretour_*` (App.jsx)
    if (tx && pdf && str(l.transaction || tx) === tx) m.set(tx, id);
  }
  return m;
}

// Les retours à faire lus sur l'outil, dans la forme des bordereaux de retour (src/retoursAchat.js `bords`) :
// { tx, transaction, dateLimite, dateLimiteIso, transporteurPdf, account, at, pdf, ligne, via, lienOutil, point, litige,
//   statutOutil, pdfPasSu }. `lignesRetours` null ⇒ null (pas su) ; un retour sans date limite ni bordereau n'en est pas un.
export function bordsDeKops(lignesRetours, lignesPdf) {
  if (!Array.isArray(lignesRetours)) return lignesRetours === undefined ? undefined : null;
  const pdfs = pdfsParTx(lignesPdf);
  const out = []; const vus = new Set();
  for (const l of lignesRetours) {
    const via = viaDe(l && l.id); if (!via) continue;
    const rs = l.retours && typeof l.retours === 'object' && !Array.isArray(l.retours) ? l.retours : {};
    for (const [k, r] of Object.entries(rs)) {
      if (!r || typeof r !== 'object') continue;
      const tx = str(r.tx || k); if (!/^\d{5,20}$/.test(tx) || tx !== k || vus.has(tx)) continue;
      const limite = RE_JOUR.test(str(r.limite)) ? str(r.limite) : '';
      const lien = RE_HTTPS.test(str(r.lien)) ? str(r.lien) : '';
      if (!limite && !lien) continue;
      vus.add(tx);
      const ligne = pdfs ? pdfs.get(tx) || '' : '';
      const page = RE_HTTPS.test(str(r.page)) ? str(r.page) : '';
      out.push({
        tx, transaction: tx, dateLimite: limite, dateLimiteIso: limiteIsoDuJour(limite), transporteurPdf: str(r.transporteur).slice(0, 40),
        account: /^[\p{L}\p{N}._-]{2,40}$/u.test(str(r.compte)) ? str(r.compte) : '', at: str(r.maj), receivedAt: str(r.maj),
        pdf: !!ligne, ligne, via, lienOutil: lien || page, point: str(r.point).slice(0, 80), litige: r.litige === true,
        statutOutil: str(r.statut).slice(0, 80), pdfPasSu: pdfs === null,
      });
    }
  }
  return out;
}

// L'état d'une conversation de l'outil (litige, statut), par SON n° : Map « via:conv » → { tx, statut, litige } ; null pas su.
export function etatsConvsOutil(lignesRetours) {
  if (!Array.isArray(lignesRetours)) return lignesRetours === undefined ? undefined : null;
  const m = new Map();
  for (const l of lignesRetours) {
    const via = viaDe(l && l.id); if (!via) continue;
    const cs = l.convs && typeof l.convs === 'object' && !Array.isArray(l.convs) ? l.convs : {};
    for (const [conv, c] of Object.entries(cs)) {
      if (!/^\d{5,20}$/.test(conv) || !c || typeof c !== 'object') continue;
      const o = { conv, via }; if (/^\d{5,20}$/.test(str(c.tx))) o.tx = str(c.tx);
      const st = str(c.statut).slice(0, 80); if (st) o.statut = st; if (c.litige === true) o.litige = true;
      m.set(via + ':' + conv, o);
    }
  }
  return m;
}

// Le litige d'un ACHAT, par SON n° de transaction (la conversation de l'outil qui le nomme) : Map tx → { statut, litige, via }.
export function litigesParTx(lignesRetours) {
  const e = etatsConvsOutil(lignesRetours);
  if (!(e instanceof Map)) return e;
  const m = new Map();
  for (const o of e.values()) if (o.tx && (o.litige || o.statut)) { const p = m.get(o.tx); if (!p || (o.litige && !p.litige)) m.set(o.tx, { statut: o.statut || '', litige: !!o.litige, via: o.via, conv: o.conv }); }
  return m;
}

// Les catégories de conversation de l'outil (son `stage`), dans l'ordre que Kops montre ; une inconnue garde son nom.
export const CATEGORIES_CONV = ['negotiation', 'pre_purchase', 'post_purchase', 'dispute', 'other'];
export function categoriesDe(conversations) {
  const n = new Map();
  for (const c of Array.isArray(conversations) ? conversations : []) { if (!c || c.masquee) continue; const k = /^[a-z_]{2,30}$/.test(str(c.etape)) ? str(c.etape) : 'other'; n.set(k, (n.get(k) || 0) + 1); }
  const ordre = [...CATEGORIES_CONV.filter((k) => n.has(k)), ...[...n.keys()].filter((k) => !CATEGORIES_CONV.includes(k)).sort()];
  return ordre.map((k) => ({ cle: k, n: n.get(k) }));
}
