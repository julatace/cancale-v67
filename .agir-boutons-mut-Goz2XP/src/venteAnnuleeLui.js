// ════════════════════════════════════════════════════════════════════════════
//  (17 déc. 2026, lot-annule) « VENTE ANNULÉE SUR VINTED ? » — SA DÉCISION, PAR TRANSACTION
// ════════════════════════════════════════════════════════════════════════════
// Julien (17 déc.) : un lot de 4 articles vendu 205 € sur shop_cancale, annulé par l'acheteur ; l'e-mail de Vinted ne
// nomme qu'UN article et la conversation n'est dans aucune liste relue (ventes de ce compte pas relues depuis le 21 nov.).
// « ça me propose de faire le colis du coup et ça compte dans le CA ».
//
// SON GESTE : sur une vente à envoyer, « ⋯ › Vente annulée sur Vinted ? », confirmé, range CETTE TRANSACTION (identité :
// le n° de transaction, jamais un titre) dans la clé synchronisée `vrm_ventes_annulees_lui` (un propriétaire : ce
// module ; écrite seulement sur SON toucher). Réversible : « Elle n'est pas annulée » retire la ligne.
//
// CE QUE ÇA FAIT : la commande prend l'état que Vinted écrit d'une vente annulée (« Commande annulée »,
// `transaction_user_status: 'failed'`) — comme l'e-mail d'annulation relié (api/_lib/annulation-email-regle.js) : toutes
// les règles existantes (`aExpedier`, bordereaux, `ventesFaites`, CA, Colis, widget) la voient revenue SANS changer. La
// transaction entière part (un lot = une transaction, chaque article avec elle). L'état lu reste sur
// `statut_avant_annulation_toi` ; une décision défaite rend la commande telle qu'elle était lue.
//
// L'ÉTAT LE PLUS FRAIS GAGNE (§5) : la liste des ventes relue APRÈS sa décision qui dit la vente PARTIE ou FINALISÉE (Vinted
// la dit vivante et avancée) ⇒ sa décision ne s'applique plus (contredite, elle reste dite là où il l'a posée) ; relue et
// « Commande annulée » ⇒ sa décision devient redondante, sans effet ni dommage.
//
// Module PUR, sans import : l'app (src/App.jsx) et le widget (api/widget.js) importent CE fichier (une seule règle).
// Contrôlé par scripts/audit-lot-annule.cjs.
// ════════════════════════════════════════════════════════════════════════════
export const CLE_ANNULEES_LUI = 'vrm_ventes_annulees_lui';
export const STATUT_ANNULEE_LUI = 'Commande annulée';
const str = (v) => String(v == null ? '' : v).trim();
const msDe = (v) => { if (Number.isFinite(v)) return v; const x = Date.parse(String(v || '')); return Number.isFinite(x) ? x : null; };
const TX_OK = /^\d{4,20}$/;
// Un état lu qui dit la vente déjà annulée / revenue (ce que `PAS_UNE_VENTE` de l'app reconnaît, en plus court).
const DEJA_REVENUE = /annul|cancel|rembours|refund|retour|suspend|[ée]chou/i;
// Un état lu qui dit la vente PARTIE ou FINALISÉE (Vinted la dit avancée : une annulation ne vaut plus).
const AVANCEE = /finalis|termin|completed|exp[ée]di|achemin|transit|livr[ée]|d[ée]pos[ée]|re[çc]u/i;

// La valeur rangée ⇒ Map tx → { at (ms), uid, titre }. Absente, illisible ⇒ Map vide (aucune décision ; jamais un faux).
export function indexDecisions(v) {
  const out = new Map();
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [tx, d] of Object.entries(v)) {
    const t = str(tx);
    if (!TX_OK.test(t) || !d || typeof d !== 'object') continue;
    const at = msDe(d.at);
    if (at == null) continue;
    out.set(t, { at, uid: str(d.uid), titre: str(d.titre).slice(0, 140) });
  }
  return out;
}

// SON toucher : la valeur suivante (jamais modifiée en place). Un n° illisible ⇒ la même valeur (rien n'est rangé).
export function poserDecision(v, { tx, uid = '', titre = '', maintenant = Date.now() } = {}) {
  const t = str(tx);
  const base = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  if (!TX_OK.test(t)) return base;
  return { ...base, [t]: { at: new Date(maintenant).toISOString(), uid: str(uid), titre: str(titre).slice(0, 140) } };
}
// « Elle n'est pas annulée » : la ligne retirée.
export function retirerDecision(v, tx) {
  const t = str(tx);
  const base = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  if (!(t in base)) return base;
  const out = { ...base }; delete out[t]; return out;
}

// La décision qui s'applique à une transaction (de ce compte, si le compte est connu des deux côtés), ou null.
export function decisionDe(index, tx, uid = '') {
  if (!(index instanceof Map) || tx == null) return null;
  const d = index.get(str(tx));
  if (!d) return null;
  if (d.uid && str(uid) && d.uid !== str(uid)) return null;   // un autre compte : l'identité est douteuse, rien
  return d;
}
export const annuleeParDecision = (index, tx, uid = '') => !!decisionDe(index, tx, uid);

// La liste des commandes d'une ligne de ventes ⇒ la même liste (même objet si rien ne change), ses décisions posées.
//   · `capturedAt` : la lecture de CETTE liste (null : une vente vue par e-mail, sans liste) ;
//   · une commande déjà transformée par une décision qui n'existe plus est RENDUE telle qu'elle était lue.
export function appliquerDecisions(commandes, index, uid = '', capturedAt = null) {
  if (!Array.isArray(commandes)) return commandes;
  const idx = index instanceof Map ? index : new Map();
  const cap = msDe(capturedAt);
  let change = false;
  const out = commandes.map((o) => {
    if (!o || o.transaction_id == null) return o;
    const d = decisionDe(idx, o.transaction_id, uid);
    if (o.annulee_par_toi) {
      if (d) return o;
      change = true;
      const { annulee_par_toi, statut_avant_annulation_toi, tus_avant_annulation_toi, ...reste } = o;
      return { ...reste, status: statut_avant_annulation_toi, transaction_user_status: tus_avant_annulation_toi };
    }
    if (!d || o.annulee_par_email) return o;
    const s = str(o.status);
    // Déjà annulée selon Vinted : la décision est redondante (rien à changer).
    if (DEJA_REVENUE.test(s) || str(o.transaction_user_status).toLowerCase() === 'failed') return o;
    // Relue APRÈS sa décision et Vinted la dit avancée (partie, finalisée) : la lecture la plus fraîche gagne.
    if (cap != null && cap > d.at && AVANCEE.test(s)) return o;
    change = true;
    return { ...o, status: STATUT_ANNULEE_LUI, transaction_user_status: 'failed', statut_avant_annulation_toi: o.status == null ? '' : o.status,
      tus_avant_annulation_toi: o.transaction_user_status == null ? '' : o.transaction_user_status, annulee_par_toi: new Date(d.at).toISOString() };
  });
  return change ? out : commandes;
}

// Les décisions « contredites » : posées par lui, mais la liste relue après les dit avancées — à lui montrer, jamais tues.
export function decisionsContredites(commandes, index, uid = '', capturedAt = null) {
  const cap = msDe(capturedAt);
  if (!Array.isArray(commandes) || !(index instanceof Map) || cap == null) return [];
  const out = [];
  for (const o of commandes) {
    if (!o || o.transaction_id == null || o.annulee_par_toi) continue;
    const d = decisionDe(index, o.transaction_id, uid);
    if (d && cap > d.at && AVANCEE.test(str(o.status)) && !DEJA_REVENUE.test(str(o.status))) out.push(str(o.transaction_id));
  }
  return out;
}
