// ══════════════════════════════════════════════════════════════════════════════
// LES VENTES CONNUES PAR E-MAIL, DANS ANNONCES (18 déc.)
// ══════════════════════════════════════════════════════════════════════════════
// Julien, 18 déc. (iPhone, Orion) : « un pull vendu, arrivé par e-mail parce que l'extension ne l'a pas capté : c'est bon dans
// les Ventes, mais dans Annonces, dans les "vendus par e-mail", je ne vois pas cette vente, je n'y ai pas accès ».
// Récit et mesures : docs/passation/2026-12-18-ventes-email-annonces.md.
//
// Mesuré (lecture seule, 18 déc.) : Ventes montre la vente (`ventesEmailFraiches` : e-mail arrivé après la dernière lecture
// des ventes du compte). Annonces ne la montrait pas, pour deux raisons :
//   1. le groupe « Vendue · par e-mail » ne regardait que les annonces EN LIGNE ; le dressing du compte avait plus de 24 h
//      (l'extension ne passait plus) ⇒ l'annonce était « à confirmer », jamais reliée ;
//   2. une vente dont l'annonce n'est dans AUCUNE lecture (publiée après la dernière lecture du dressing) n'avait aucune
//      annonce où se poser ⇒ rien du tout.
//
// LA RÈGLE (une seule, la même liste que Ventes — §5 « un seul propriétaire ») :
//   · `fraiches` = les lignes de Ventes vues par e-mail (`ventesEmailFraiches`, publiées par la coque) — jamais recalculées ici ;
//   · une vente se pose sur SON annonce (en ligne OU à confirmer, même compte, lue avant l'e-mail, pas renumérotée après —
//     `annonceAdmise`) par IDENTITÉ seulement : la photo exacte (`venduesParMail`), ou son n° de transaction → l'annonce
//     que Vinted dit (`txnItem`). Jamais par le titre, la taille ou le prix ;
//   · une vente sans annonce reliée reste VISIBLE, seule (« seules ») : sa photo, son titre, son prix, sa date, son compte,
//     son N° s'il est connu par identité (n° de transaction → fiche, photo exacte → UNE fiche, marque lue par le serveur ;
//     deux N° différents ⇒ aucun). Rien n'est supprimé, rien n'est compté « en ligne ».
// Module PUR (audit : scripts/audit-ventes-email-annonces.cjs).

import { venduesParMail, annonceDeVente, annonceAdmise, cleImageVinted } from './venteMailAnnonce.js';

const str = (v) => String(v == null ? '' : v).trim();
export const ETATS_RELIABLES = ['enligne', 'aconfirmer'];

// Le N° d'une vente seule, par identité. Rend '' quand rien de sûr (aucun, ou deux N° qui se contredisent).
export function numeroVenteSeule(v, { txnItem = null, fiches = {}, cle = (x) => str(x).toUpperCase() } = {}) {
  const cands = new Map();
  const ajoute = (n) => { const s = str(n); if (s) cands.set(cle(s), s); };
  const F = fiches && typeof fiches === 'object' ? fiches : {};
  const tx = str(v && v.tx);
  if (tx && txnItem && txnItem[tx] != null) { const f = F[str(txnItem[tx])]; if (f) ajoute(f.numero); }
  const k = cleImageVinted(v && v.photo);
  if (k) {
    const memes = Object.values(F).filter((f) => f && (cleImageVinted(f.photo) === k || str(f.photoK).toLowerCase() === k));
    if (memes.length === 1) ajoute(memes[0].numero);
  }
  ajoute(v && v.numeroMarque);
  return cands.size === 1 ? [...cands.values()][0] : '';
}

// mails    : les e-mails de vente projetés (30 j) — ils relient aussi une annonce dont la vente est déjà relue ;
// fraiches : les lignes de Ventes vues par e-mail (`_venteEmail`) ; pas un tableau ⇒ aucune vente seule (pas su) ;
// annonces : les annonces lues (forme commune, src/articles/sources.js) ; txnItem : transaction → item_id ; fiches : N°.
// Rend { parMail: Map id d'annonce → { cle, tx, uid, t, via }, seules: [...] }.
export function ventesEmailAnnonces({ mails, fraiches, annonces, txnItem = null, fiches = {}, comptes = {}, cle } = {}) {
  const A = (Array.isArray(annonces) ? annonces : []).filter((x) => x && x.site === 'vinted' && x.id != null);
  const cand = A.filter((x) => ETATS_RELIABLES.includes(x.etat)).map((x) => ({ id: str(x.id), uid: str(x.compte), photo: x.photo, lu: x.lu }));
  const F = Array.isArray(fraiches) ? fraiches.filter((f) => f && f._venteEmail) : [];
  const parMail = venduesParMail({ ventes: [...(Array.isArray(mails) ? mails : []), ...F], annonces: cand, fiches });
  // Le n° de transaction → l'annonce (Vinted le dit) : une identité, sous la même garde que la photo.
  const parId = new Map(cand.map((a) => [a.id, a]));
  const prises = new Set([...parMail.values()].map((x) => x.cle));
  if (txnItem && typeof txnItem === 'object') {
    for (const f of F) {
      const tx = str(f._txMail); if (!tx || txnItem[tx] == null) continue;
      const id = str(txnItem[tx]); const a = parId.get(id);
      const n = { cle: str(f.transaction_id), tx, uid: str(f._acc && f._acc.vinted_user_id), t: Number(f._t) };
      if (!a || !n.cle || prises.has(n.cle) || !Number.isFinite(n.t)) continue;
      if (parMail.has(id)) continue;                                   // l'annonce a déjà SA vente : rien de choisi
      if (!annonceAdmise(a, n, fiches)) continue;
      parMail.set(id, { ...n, via: 'transaction' }); prises.add(n.cle);
    }
  }
  const reliees = annonceDeVente(parMail);
  // Une vente dont l'annonce est déjà « vendue » dans la liste (par identité) y est déjà montrée.
  const vendues = new Set(A.filter((x) => x.etat === 'vendue').map((x) => str(x.id)));
  const seules = [];
  for (const f of F) {
    const c = str(f.transaction_id); if (!c || reliees.has(c)) continue;
    const tx = str(f._txMail);
    if (tx && txnItem && txnItem[tx] != null && vendues.has(str(txnItem[tx]))) continue;
    const uid = str(f._acc && f._acc.vinted_user_id);
    const prix = f.price && typeof f.price === 'object' ? f.price.amount : f.price;
    const v = { cle: c, tx, uid, pseudo: str((comptes && comptes[uid]) || (f._acc && (f._acc.login || f._acc.username))), t: Number.isFinite(Number(f._t)) ? Number(f._t) : null,
      titre: str(f.title), photo: f.photo ? str(f.photo) : null, prix: prix == null || prix === '' || !Number.isFinite(Number(prix)) ? null : Number(prix), numeroMarque: str(f._numeroMarque) };
    v.numero = numeroVenteSeule(v, { txnItem, fiches, cle });
    delete v.numeroMarque;
    seules.push(v);
  }
  seules.sort((a, b) => (b.t || 0) - (a.t || 0));
  return { parMail, seules };
}
