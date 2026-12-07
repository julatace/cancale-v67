export function instantVinted(v) {
  if (v == null || v === "") return null;
  const n =
    typeof v === "number" || /^\d{10,13}$/.test(String(v)) ? Number(v) : NaN;
  const t = Number.isFinite(n) ? (n < 1e12 ? n * 1000 : n) : Date.parse(v);
  return Number.isFinite(t) && t > 0 && Number.isFinite(new Date(t).getTime())
    ? t
    : null;
}
export function auteurDernierConfirme(c, r) {
  if (
    !r ||
    r.der == null ||
    r.opp == null ||
    c.opposite_user?.id == null ||
    String(r.opp) !== String(c.opposite_user.id)
  )
    return null;
  const a = instantVinted(r.derTs),
    b = instantVinted(c.updated_at);
  const secondes =
    typeof r.derTs === "number"
      ? r.derTs < 1e12
      : /^\d{10}$/.test(String(r.derTs));
  if (
    a == null ||
    b == null ||
    (secondes ? Math.floor(a / 1000) !== Math.floor(b / 1000) : a !== b)
  )
    return null;
  return String(r.der) === String(r.opp)
    ? "eux"
    : c._acc?.vinted_user_id != null &&
        String(r.der) === String(c._acc.vinted_user_id)
      ? "toi"
      : null;
}
// (4 déc., audit-site-3 — Julien, Messages : « Prix accepté · Paiement pas encore confirmé » sur une vente LIVRÉE au point
// relais) L'état d'une négociation n'est dit que s'il n'existe AUCUNE preuve plus récente de la vente. Une preuve plus
// récente, par ordre de fraîcheur :
//   1. le statut de la VENTE dans la liste des ventes pour CETTE transaction (identité : `venteFraiche`, donné par
//      l'appelant ; la liste est la source la plus fraîche — src/relancesAcheteurs.js, <preuve-vente-regle>) ;
//   2. un message d'état de Vinted (`status_message` / `action_message`) DATÉ APRÈS la dernière offre — ses mots à lui
//      (« Ton colis est arrivé ! — Le colis est arrivé au point relais ») ;
//   3. le statut natif de la transaction de la conversation (`status_title`, code payé ou au-delà).
// Une offre sans date face à un message d'état daté : on ne sait pas lequel est le plus récent ⇒ rien (jamais une
// phrase fausse). Banc `messages-etat-frais`, tests scripts/tests/messages-etat-frais.test.mjs.
const ETATS_VINTED = new Set(["status_message", "action_message"]);
const sansHtml = (t) =>
  String(t == null ? "" : t)
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
const codeTechnique = (t) => /^[a-z]+(?:_[a-z]+)+$/.test(t);
// Le message d'état de Vinted le plus récent après `apres` (ms) — `apres` null : n'importe lequel (pour savoir s'il y en a).
export function etatVintedApres(c, apres) {
  let meilleur = null,
    tMeilleur = null;
  for (const m of c?.messages || []) {
    if (!m || !ETATS_VINTED.has(m.entity_type) || !m.entity) continue;
    const t = instantVinted(
      m.created_at_ts ?? m.created_at ?? m.entity.created_at_ts ?? m.entity.created_at,
    );
    if (t == null || (apres != null && !(t > apres))) continue;
    const titre = sansHtml(m.entity.title),
      sous = sansHtml(m.entity.subtitle ?? m.entity.body);
    const lib = titre && !codeTechnique(titre) ? titre : sous && !codeTechnique(sous) ? sous : "";
    if (!lib) continue;
    if (tMeilleur == null || t > tMeilleur) {
      tMeilleur = t;
      meilleur = { libelle: lib, detail: lib === titre && sous && !codeTechnique(sous) ? sous : "", t, source: "vinted" };
    }
  }
  return meilleur;
}
const RE_ATTENTE_PAIEMENT =
  /^(?:en attente (?:du|de) paiement|paiement (?:en attente|attendu)|awaiting payment|pending payment|payment pending)(?: de l[’']acheteur)?[.!]?$/i;
export function suiviNegociationVinted(c, uid, etatOffre, venteFraiche = null) {
  const s = suiviNegociationBrut(c, uid, etatOffre);
  if (!s || s.libelle === "Paiement attendu") return s;
  // Une preuve plus récente que la dernière offre ?
  const vf = venteFraiche && typeof venteFraiche === "object" && String(venteFraiche.libelle || "").trim();
  if (vf) return { libelle: vf, detail: String(venteFraiche.detail || ""), source: "vente" };
  const apres = s._t;
  const vinted = apres != null ? etatVintedApres(c, apres) : null;
  if (vinted) return { libelle: vinted.libelle, detail: vinted.detail, source: "vinted" };
  if (apres == null && etatVintedApres(c, null)) return null;
  const natif = String(c?.transaction?.status_title || "").trim(),
    code = Number(c?.transaction?.status);
  if (natif && !codeTechnique(natif) && !RE_ATTENTE_PAIEMENT.test(natif) && (code === 230 || code >= 300))
    return { libelle: natif, detail: "", source: "transaction" };
  if (code === 230 || code >= 300) return null;   // payée ou au-delà, sans mots : rien plutôt qu'« en attente »
  const { _t, ...rendu } = s;
  return rendu;
}
function suiviNegociationBrut(c, uid, etatOffre) {
  const natif = String(c?.transaction?.status_title || "").trim(),
    code = Number(c?.transaction?.status);
  if (
    code !== 220 &&
    code !== 230 &&
    !(code >= 430) &&
    /^(?:en attente (?:du|de) paiement|paiement (?:en attente|attendu)|awaiting payment|pending payment|payment pending)(?: de l[’']acheteur)?[.!]?$/i.test(
      natif,
    )
  )
    return { libelle: "Paiement attendu", detail: natif };
  const uniques = new Map();
  for (const [i, m] of (c?.messages || []).entries()) {
    if (m?.entity_type !== "offer_request_message" || !m.entity) continue;
    const e = m.entity;
    if (
      c.transaction?.id != null &&
      e.transaction_id != null &&
      String(c.transaction.id) !== String(e.transaction_id)
    )
      continue;
    const k =
        e.transaction_id != null && e.offer_request_id != null
          ? e.transaction_id + ":" + e.offer_request_id
          : "position:" + i,
      avant = uniques.get(k);
    if (
      avant &&
      ["acceptee", "refusee", "terminee", "precedente"].includes(
        etatOffre(avant.entity).etat,
      ) &&
      etatOffre(e).etat === "attente"
    )
      continue;
    uniques.set(k, m);
  }
  const offres = [...uniques.values()]
    .filter((m) => m?.entity_type === "offer_request_message" && m.entity)
    .map((m) => ({
      e: m.entity,
      t: instantVinted(
        m.created_at_ts ??
          m.created_at ??
          m.entity.created_at_ts ??
          m.entity.created_at,
      ),
    }));
  if (!offres.length) return null;
  if (offres.length > 1 && offres.some((x) => x.t == null)) return null;
  offres.sort((a, b) => (a.t || 0) - (b.t || 0));
  const derniere = offres.at(-1);
  if (offres.length > 1 && offres.at(-2).t === derniere.t) return null;
  const etat = etatOffre(derniere.e);
  const _t = derniere.t;
  if (etat.etat === "acceptee")
    return {
      libelle: "Prix accepté",
      detail:
        "Le prix est accepté. Le paiement n’est pas confirmé par cette acceptation.",
      _t,
    };
  if (["inconnu", "precedente"].includes(etat.etat)) return null;
  if (etat.etat !== "attente") return { libelle: etat.libelle, detail: "", _t };
  const opp = c?.opposite_user?.id;
  if (opp == null || derniere.e.user_id == null) return null;
  if (String(derniere.e.user_id) === String(opp))
    return { libelle: "Offre reçue", detail: "Une offre attend ta réponse.", _t };
  if (uid != null && String(derniere.e.user_id) === String(uid)) {
    const avant = offres
      .slice(0, -1)
      .some((x) => x.e.user_id != null && String(x.e.user_id) === String(opp));
    return {
      libelle: avant ? "Contre-offre envoyée" : "Offre envoyée",
      detail: "En attente d’une réponse.",
      _t,
    };
  }
  return null;
}

export function reponseAttendueVinted(c, r, captureTraitee) {
  if ((c.transaction?.current_user_side || r?.side) !== "seller") return false;
  if (auteurDernierConfirme(c, r) !== "eux") return false;
  const traitee = instantVinted(captureTraitee),
    actuelle = instantVinted(c.updated_at);
  return traitee == null || actuelle > traitee;
}
