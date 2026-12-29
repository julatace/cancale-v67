// ═══════════════════════════════════════════════════════════════════════════
// LE PARRAINAGE À 20 % — LECTURES, ÉCRITURES, RÈGLEMENTS (25 nov. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// La règle (pure) : api/_lib/parrainage-regle.js. Les tables :
// supabase/migrations/049-parrainage-20.sql (clé de service seule, RLS fermée).
// Portes, toutes dans api/compte.js (aucune fonction `api/` de plus) :
//   · webhook `invoice.paid` d'un filleul ⇒ un gain de 20 % (`gainFacturePayee`) ;
//   · webhook remboursement / litige / avoir ⇒ annulé ou réduit (`annulerGains`) ;
//   · webhook `invoice.created` (une heure avant la facture d'un abonné), la route
//     `mode=parrainage` (à l'ouverture de l'écran) ⇒ les gains DUS d'un parrain en
//     mode crédit partent sur son solde Stripe (`reglerGains`) ;
//   · `mode=parrainage` POST `choix` ; `mode=partenaires` (Julien seul) :
//     « Parrains à verser » et « Versé » (jamais au-delà du reste dû : `noterVerseParrain`).
// Tables absentes (049 pas passée) ⇒ « pas installé » : le webhook acquitte sans
// rien écrire, l'écran le dit, le reste de VRM ne change pas.
// « Pas su » ne vaut jamais « oui » : une lecture ratée ⇒ { ok:false } (503, Stripe rejoue).
// ⚠️ (22 déc., Julien : « je demanderai à la personne de me contacter et on échangera »)
//    PLUS D'IBAN : VRM ne le demande plus, ne l'écrit plus, ne le lit plus à l'affichage.
//    La table `parrainage_iban` (049) reste, vide ; seul l'export RGPD la relit (ce qu'on
//    détiendrait encore serait rendu, masqué).
// ═══════════════════════════════════════════════════════════════════════════
import { createHash } from 'node:crypto';
import { sbCle } from './cle.js';
import { stripeApi, stripePret } from './stripe.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { parrainageOuvert, crediter, clientDe, emailDe, nomDe, nomAffichable, pseudosVintedDe } from './parrainage.js';
import { paiementsDeFacture, annulationDeLEvenement, remboursementDe } from './partenaires-regle.js';
import {
  decisionGain, chiffresParrain, vueFilleuls, rangsInscription, gainsACrediter, gainsAAnnulerAntiAbus, modeActuel, aVerserAdmin,
  gainNet as gainNetDe, facturesReglees, basculeVirement, estAbonne, decisionVersement, referenceVirement, versementRecent, MODES_REGLEMENT, COUPON_FILLEUL, POURCENT_PARRAIN,
  REMISE_FILLEUL_POURCENT, SEUIL_VIREMENT_CENTIMES, DELAI_DUE_JOURS,
  etatsGains,
} from './parrainage-regle.js';
import { offreDuFilleul, prochainGain, prochainsGains, courbeCagnotte, cagnotte, PRIX_MOIS } from './parrainage-stats.js';
import { cleFilleul, lireJournal, suivreOffre, annoncerDisponibles } from './parrainage-suivi.js';
import { moisParis } from './partenaires-regle.js';

const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const service = () => process.env.SUPABASE_SERVICE_KEY || '';
const h = () => ({ ...sbCle(service()), 'Content-Type': 'application/json' });
const enc = encodeURIComponent;
const ABSENT = /PGRST205|PGRST204|42P01|42703|does not exist|schema cache/i;

async function lireT(chemin) {
  if (!service()) return { ok: false, absent: false };
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { headers: sbCle(service()) });
    if (!r.ok) { const t = await r.text().catch(() => ''); return { ok: false, absent: r.status === 404 || (r.status === 400 && ABSENT.test(t)) }; }
    const j = await r.json().catch(() => null);
    return Array.isArray(j) ? { ok: true, lignes: j } : { ok: false, absent: false };
  } catch (_) { return { ok: false, absent: false }; }
}
// (29 déc., revue api) Supabase rend 1 000 lignes au plus sans le dire (§4.5) : gains, choix, versements et filleuls se
// lisent TOUS, par pages, dans un ordre stable ; trop de pages ⇒ « pas su », jamais un total tronqué présenté complet.
async function lireTout(chemin, ordre) {
  const tout = [];
  for (let page = 0; page < 200; page++) {
    const r = await lireT(`${chemin}&order=${ordre}&limit=1000&offset=${page * 1000}`);
    if (!r.ok) return r;
    tout.push(...r.lignes);
    if (r.lignes.length < 1000) return { ok: true, lignes: tout };
  }
  return { ok: false, absent: false };
}
async function ecrire(methode, chemin, corps, prefer) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { method: methode, headers: { ...h(), Prefer: prefer || 'return=minimal' }, body: JSON.stringify(corps) });
    const t = await r.text().catch(() => '');
    let j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {}
    return { ok: r.ok, status: r.status, texte: t, json: j, absent: r.status === 404 || ABSENT.test(t) };
  } catch (_) { return { ok: false, status: 0, texte: '', json: null, absent: false }; }
}
const CHAMPS_GAIN = 'facture,parrain,filleul,montant_centimes,facture_centimes,paye_le,mois,due_le,charge,payment_intent,annulee_le,annulee_raison,rembourse_centimes,credite_le,credit_centimes';
// (29 nov.) Le parrain a-t-il un abonnement en cours ? true · false (aucun, ou arrêté) · undefined pas su.
async function abonneDe(owner) {
  const r = await lireT(`abonnements?owner=eq.${enc(owner)}&select=statut&limit=1`);
  if (!r.ok) return undefined;
  return estAbonne(r.lignes[0] ? r.lignes[0].statut : null);
}
// (29 nov.) Les factures dont le gain est DÉJÀ réglé (crédité, ou couvert par un versement noté) · null pas su.
async function regleesDe(parrain) {
  const [g, c, ve, v, ab] = await Promise.all([
    lireTout(`parrainage_gains?parrain=eq.${enc(parrain)}&annulee_le=is.null&select=${CHAMPS_GAIN}`, 'facture.asc'),
    lireTout(`parrainage_choix?parrain=eq.${enc(parrain)}&select=mode,le`, 'le.asc'),
    lireTout(`parrainage_versements?parrain=eq.${enc(parrain)}&select=montant_centimes`, 'verse_le.asc,cree.asc'),
    verificationsDe(parrain), abonneDe(parrain),
  ]);
  if (!g.ok || !c.ok || !ve.ok || !v || ab === undefined) return null;
  return facturesReglees({ gains: g.lignes, choix: c.lignes, verifies: v.verifies, versements: ve.lignes, abonne: ab });
}

// La ligne de parrainage d'un filleul (avec `refus` si la 037 est passée).
async function ligneFilleul(owner) {
  const a = await lireT(`parrainages?filleul=eq.${enc(owner)}&select=filleul,parrain,inscrit,refus&limit=1`);
  if (a.ok) return a;
  const b = await lireT(`parrainages?filleul=eq.${enc(owner)}&select=filleul,parrain,inscrit&limit=1`);
  return b;
}
// Les filleuls d'un parrain prouvés « pas soi-même » (semaine créditée, aucun refus) et les refusés.
async function verificationsDe(parrain) {
  let r = await lireTout(`parrainages?parrain=eq.${enc(parrain)}&select=filleul,credit_filleul_le,refus`, 'filleul.asc');
  if (!r.ok) r = await lireTout(`parrainages?parrain=eq.${enc(parrain)}&select=filleul,credit_filleul_le`, 'filleul.asc');
  if (!r.ok) return null;
  const verifies = new Set(), refuses = new Set();
  for (const x of r.lignes) {
    if (x.refus) refuses.add(String(x.filleul));
    else if (x.credit_filleul_le) verifies.add(String(x.filleul));
  }
  return { verifies, refuses };
}
const lireSignaux = (cles) => lireT(`parrainage_annulations?cle=in.(${cles.filter(Boolean).map((c) => '%22' + enc(c) + '%22').join(',')})&select=cle,signal,raison,centimes,le`);

// ── LE WEBHOOK : UNE FACTURE PAYÉE D'UN FILLEUL ⇒ 20 % AU PARRAIN ───────────
export async function gainFacturePayee(owner, facture, maintenant = Date.now()) {
  if (!service() || !UUID.test(String(owner || ''))) return { ok: true, rien: 'sans-config' };
  // D'abord : ce client est-il filleul ? (La plupart ne le sont pas : rien d'autre n'est lu.)
  const l = await ligneFilleul(owner);
  if (!l.ok) return l.absent ? { ok: true, rien: 'non-installe' } : { ok: false };
  const parrainage = l.lignes[0] || null;
  if (!parrainage) return { ok: true, rien: 'pas-parraine' };
  const ouvert = await parrainageOuvert();
  if (ouvert === null) return { ok: false };
  if (!ouvert) return { ok: true, rien: 'ferme' };
  // (29 nov.) 049 pas passée ALORS QUE ce client est filleul et le programme ouvert : la facture
  // donne 20 % au parrain et rien ne peut la ranger. L'acquitter la PERDRAIT (Stripe ne rejoue pas
  // un 200) : on la refuse (503), Stripe la rejoue 3 jours et la garde, renvoyable, dans son tableau.
  const ex = await lireT(`parrainage_gains?filleul=eq.${enc(owner)}&select=facture`);
  if (!ex.ok) return ex.absent ? { ok: false, raison: 'non-installe' } : { ok: false };
  let fac = facture;
  const p0 = paiementsDeFacture(facture);
  if (!p0.charge && !p0.payment_intent && stripePret() && facture && /^in_/.test(String(facture.id || ''))) {
    const r = await stripeApi('GET', 'invoice_payments', { invoice: facture.id, limit: 10 });
    if (r.ok && r.data && Array.isArray(r.data.data)) fac = { ...facture, payments: { data: r.data.data } };
  }
  const p = paiementsDeFacture(fac);
  const sg = await lireSignaux([facture && facture.id, p.charge, p.payment_intent]);
  if (!sg.ok && !sg.absent) return { ok: false };
  const d = decisionGain({ facture: fac, parrainage, existantes: ex.lignes, signaux: sg.ok ? sg.lignes : [] });
  if (!d.creer) return { ok: true, rien: d.rien };
  const w = await ecrire('POST', 'parrainage_gains?on_conflict=facture', [d.creer], 'resolution=ignore-duplicates,return=minimal');
  if (w.ok) return { ok: true, cree: d.creer };
  return { ok: false, raison: w.absent ? 'non-installe' : 'ecriture' };
}

// ── LE WEBHOOK : REMBOURSEMENT, LITIGE, AVOIR ⇒ ANNULÉ OU RÉDUIT ────────────
// La même règle que les partenaires (`remboursementDe`), sur les signaux de SA table.
export async function annulerGains(type, obj, maintenant = Date.now()) {
  const a = annulationDeLEvenement(type, obj);
  if (!a || !service()) return { ok: true, rien: 'sans-objet' };
  const le = new Date(maintenant).toISOString();
  const cles = Object.values(a.cles).filter(Boolean);
  const m = await ecrire('POST', 'parrainage_annulations?on_conflict=cle,signal', cles.map((cle) => ({ cle, signal: a.signal, raison: a.raison, centimes: a.centimes, le })), 'resolution=ignore-duplicates,return=minimal');
  if (!m.ok && !m.absent) return { ok: false };
  if (!m.ok) {
    // (29 nov.) 049 pas passée : sans filleul ni programme ouvert, rien à perdre (acquitté). Dès qu'un
    // filleul existe, ce remboursement peut toucher une facture refusée plus haut et rejouée APRÈS la 049 :
    // l'acquitter la laisserait naître « due ». Refusé (503) : Stripe le rejoue avec elle.
    const [ouvert, un] = await Promise.all([parrainageOuvert(), lireT('parrainages?select=filleul&limit=1')]);
    if (ouvert === false || (un.ok && !un.lignes.length) || (!un.ok && un.absent)) return { ok: true, rien: 'non-installe' };
    return { ok: false, raison: 'non-installe' };
  }
  const touches = new Map();
  for (const [col, val] of Object.entries(a.cles)) {
    if (!val) continue;
    const r = await lireT(`parrainage_gains?${col}=eq.${enc(val)}&annulee_le=is.null&credite_le=is.null&select=facture,parrain,facture_centimes,rembourse_centimes,charge,payment_intent`);
    if (!r.ok) return { ok: false };
    for (const g of r.lignes) if (g && g.facture) touches.set(g.facture, g);
  }
  // (29 nov., Julien) Un gain déjà crédité ou versé n'est jamais repris : seul ce qui n'est pas réglé est annulé ou réduit.
  const reglees = new Map();
  for (const g of touches.values()) {
    const k = String(g.parrain);
    if (!reglees.has(k)) { const r = await regleesDe(k); if (!r) return { ok: false }; reglees.set(k, r); }
  }
  let annules = 0, reduits = 0;
  for (const g of touches.values()) {
    if (reglees.get(String(g.parrain)).has(String(g.facture))) continue;
    const sg = await lireSignaux([g.facture, g.charge, g.payment_intent]);
    if (!sg.ok) return { ok: false };
    const rb = remboursementDe(sg.lignes, g.facture_centimes);
    if (rb.total) {
      const w = await ecrire('PATCH', `parrainage_gains?facture=eq.${enc(g.facture)}&annulee_le=is.null&credite_le=is.null`, { annulee_le: le, annulee_raison: rb.raison }, 'return=representation');
      if (!w.ok) return { ok: false };
      annules += Array.isArray(w.json) ? w.json.length : 0;
    } else if (rb.centimes > (Number(g.rembourse_centimes) || 0)) {
      const w = await ecrire('PATCH', `parrainage_gains?facture=eq.${enc(g.facture)}&annulee_le=is.null&credite_le=is.null&rembourse_centimes=lt.${rb.centimes}`, { rembourse_centimes: rb.centimes }, 'return=representation');
      if (!w.ok) return { ok: false };
      reduits += Array.isArray(w.json) ? w.json.length : 0;
    }
  }
  return { ok: true, annules, reduits };
}

// ── LE RÈGLEMENT : LES GAINS DUS D'UN PARRAIN EN MODE CRÉDIT ⇒ SOLDE STRIPE ──
// Chaque gain : un crédit marqué `vrm_parrainage = gain:<facture>` (relu avant d'en créer un,
// plus une clé d'idempotence), puis `credite_le` noté. Jamais deux fois le même gain.
export async function reglerGains(parrain, maintenant = Date.now()) {
  if (!service() || !UUID.test(String(parrain || ''))) return { ok: true, rien: 'sans-config' };
  const [g, c, v, ve, abonne] = await Promise.all([
    lireTout(`parrainage_gains?parrain=eq.${enc(parrain)}&annulee_le=is.null&credite_le=is.null&select=${CHAMPS_GAIN}`, 'facture.asc'),
    lireTout(`parrainage_choix?parrain=eq.${enc(parrain)}&select=mode,le`, 'le.asc'),
    verificationsDe(parrain),
    lireTout(`parrainage_versements?parrain=eq.${enc(parrain)}&select=montant_centimes`, 'verse_le.asc,cree.asc'),
    abonneDe(parrain),
  ]);
  if (!g.ok) return g.absent ? { ok: true, rien: 'non-installe' } : { ok: false };
  if (!c.ok || !v || !ve.ok || abonne === undefined) return { ok: false };
  let annules = 0, credites = 0, ok = true;
  // (29 nov., Julien) Plus abonné, encore en « crédit » : ses gains passent en virement (le choix lui est ajouté, l'écran le dit).
  const bascule = basculeVirement({ gains: g.lignes, choix: c.lignes, abonne, maintenant });
  if (bascule) {
    const w = await ecrire('POST', 'parrainage_choix', [{ parrain, mode: 'virement', le: bascule.le }]);
    if (w.ok) c.lignes.push({ mode: 'virement', le: bascule.le }); else ok = false;
  }
  // La règle anti-abus a refusé ce filleul : ses gains NON réglés sont annulés (gardés, dits) ; un versé reste versé.
  const reglees = facturesReglees({ gains: g.lignes, choix: c.lignes, verifies: v.verifies, versements: ve.lignes, abonne, maintenant });
  for (const x of gainsAAnnulerAntiAbus(g.lignes, v.refuses, reglees)) {
    const w = await ecrire('PATCH', `parrainage_gains?facture=eq.${enc(x.facture)}&annulee_le=is.null`, { annulee_le: new Date(maintenant).toISOString(), annulee_raison: 'anti-abus' }, 'return=representation');
    if (w.ok) annules++; else ok = false;
  }
  const vivants = g.lignes.filter((x) => !v.refuses.has(String(x.filleul)));
  const aCrediter = gainsACrediter({ gains: vivants, choix: c.lignes, verifies: v.verifies, versements: ve.lignes, maintenant, abonne });
  if (!aCrediter.length || !stripePret()) return { ok, annules, credites };
  const client = await clientDe(parrain);
  if (client === undefined) return { ok: false };
  if (!client) return { ok, annules, credites, attente: 'sans-client' };
  for (const x of aCrediter) {
    if (!(await crediter(client, `gain:${x.facture}`, x.net, `VRM — parrainage : ${POURCENT_PARRAIN} % d'un abonnement payé`))) { ok = false; continue; }
    const w = await ecrire('PATCH', `parrainage_gains?facture=eq.${enc(x.facture)}&credite_le=is.null`, { credite_le: new Date(maintenant).toISOString(), credit_centimes: x.net }, 'return=minimal');
    if (w.ok) credites++; else ok = false;   // crédit fait mais pas noté : le rejeu le retrouve par sa marque
  }
  return { ok, annules, credites };
}
// Le parrain d'un filleul (pour régler ce qui le concerne) · '' aucun · undefined pas su.
export async function parrainDe(filleul) {
  const r = await lireT(`parrainages?filleul=eq.${enc(filleul)}&select=parrain&limit=1`);
  if (!r.ok) return r.absent ? '' : undefined;
  return (r.lignes[0] && r.lignes[0].parrain) || '';
}

// ── CE QUE VOIT LE PARRAIN (des nombres, jamais qui) ────────────────────────
async function abonnementsVivants(owners) {
  const vivants = new Set();
  for (let i = 0; i < owners.length; i += 100) {
    const lot = owners.slice(i, i + 100);
    const r = await lireT(`abonnements?owner=in.(${lot.map(enc).join(',')})&select=owner,statut`);
    if (!r.ok) return null;
    for (const x of r.lignes) if (x && ['active', 'past_due'].includes(String(x.statut))) vivants.add(String(x.owner));
  }
  return vivants;
}
export const regleAffichee = () => ({ pourcent: POURCENT_PARRAIN, remise: REMISE_FILLEUL_POURCENT, seuilCentimes: SEUIL_VIREMENT_CENTIMES, delaiJours: DELAI_DUE_JOURS });
// { installe:false } · { installe:true, mode, iban, titulaire?, chiffres } · undefined pas su.
// Les abonnements de ces comptes : Map owner → { statut, plan, fin_periode } · null pas su.
async function abonnementsDe(owners) {
  const m = new Map();
  for (let i = 0; i < owners.length; i += 100) {
    const lot = owners.slice(i, i + 100);
    const r = await lireT(`abonnements?owner=in.(${lot.map(enc).join(',')})&select=owner,statut,plan,fin_periode,annule_fin_periode`);
    if (!r.ok) return null;
    for (const x of r.lignes) if (x && x.owner) m.set(String(x.owner), { statut: x.statut, plan: x.plan, fin_periode: x.fin_periode, annule_fin_periode: !!x.annule_fin_periode });
  }
  return m;
}
// Les parrainages d'un parrain (avec `refus` si la 037 est passée) · null pas su.
async function lignesParrain(parrain) {
  let r = await lireTout(`parrainages?parrain=eq.${enc(parrain)}&select=filleul,inscrit,refus,credit_filleul_le`, 'filleul.asc');
  if (!r.ok) r = await lireTout(`parrainages?parrain=eq.${enc(parrain)}&select=filleul,inscrit,credit_filleul_le`, 'filleul.asc');
  return r.ok ? r.lignes : null;
}

// ── LE PRÉNOM QU'UN FILLEUL MONTRE À SON PARRAIN (25 nov.) ──────────────────
// PAR DÉFAUT RIEN (« Filleul 1 »). Seul le FILLEUL l'active (à l'inscription par lien, ou sur
// son écran), et le retire quand il veut. Rangé par la route (`app_data.vrm_parrainage_montrer`)
// et REVALIDÉ à chaque lecture (`nomAffichable` : jamais un e-mail, un pseudo Vinted, un lien, un
// numéro). Une lecture ratée ⇒ aucun nom (jamais une identité « au cas où »).
export const MONTRER_ID = 'vrm_parrainage_montrer';
export async function nomsMontres(filleuls) {
  const noms = new Map();
  const ids = [...new Set(filleuls.map(String).filter((x) => UUID.test(x)))];
  for (let i = 0; i < ids.length; i += 100) {
    const lot = ids.slice(i, i + 100).map(enc).join(',');
    const [a, v] = await Promise.all([
      lireT(`app_data?owner=in.(${lot})&id=eq.${MONTRER_ID}&select=owner,montrer:data->>montrer,nom:data->>nom`),
      lireT(`vinted_accounts?owner=in.(${lot})&select=owner,login`),
    ]);
    if (!a.ok || !v.ok) return new Map();
    for (const x of a.lignes) {
      if (!x || String(x.montrer) !== 'true' || !x.nom) continue;
      const pseudos = v.lignes.filter((y) => String(y.owner) === String(x.owner)).map((y) => y.login).filter(Boolean);
      const ok = nomAffichable(x.nom, pseudos);
      if (ok.ok) noms.set(String(x.owner), ok.nom);
    }
  }
  return noms;
}
// Le choix du filleul lui-même : { montrer, nom } · undefined pas su.
export async function lireMontrer(owner) {
  if (!service() || !UUID.test(String(owner || ''))) return undefined;
  const r = await lireT(`app_data?owner=eq.${enc(owner)}&id=eq.${MONTRER_ID}&select=montrer:data->>montrer,nom:data->>nom&limit=1`);
  if (!r.ok) return undefined;
  const x = r.lignes[0];
  return { montrer: !!(x && String(x.montrer) === 'true' && x.nom), nom: (x && x.nom) || null };
}
// Poser le choix (montrer / retirer). Rend { ok, http, montrer, nom?, raison?, message? }.
export async function poserMontrer(owner, montrer, brut, maintenant = Date.now()) {
  if (!service() || !UUID.test(String(owner || ''))) return { ok: false, http: 503, raison: 'pas-su' };
  let nom = null;
  if (montrer === true) {
    const pseudos = await pseudosVintedDe(owner);
    if (!pseudos) return { ok: false, http: 503, raison: 'pas-su', message: 'Pas enregistré. Réessaie dans un instant.' };
    const v = nomAffichable(brut, pseudos);
    if (!v.ok) return { ok: false, http: 400, raison: v.raison, message: v.message };
    nom = v.nom;
  }
  const at = new Date(maintenant).toISOString();
  const w = await ecrire('POST', 'app_data?on_conflict=owner,id', [{ owner, id: MONTRER_ID, data: { montrer: montrer === true, nom, le: at }, updated_at: at }], 'resolution=merge-duplicates,return=minimal');
  return w.ok ? { ok: true, http: 200, montrer: montrer === true, nom } : { ok: false, http: 503, raison: 'ecriture', message: 'Pas enregistré. Réessaie dans un instant.' };
}

// { installe:false } · { installe:true, mode, chiffres, filleuls, potentiel } · undefined pas su.
// `prix` = { solo, pro } en centimes : les prix des CGV (passés par la route, jamais en dur ici).
// `identites` (Julien seul) : Map filleul → libellé (son e-mail) à la place du prénom consenti.
export async function vueGains(owner, maintenant = Date.now(), prix = {}, identites = null, code = null) {
  if (!service() || !UUID.test(String(owner || ''))) return undefined;
  const [g, c, ve, v, lignes, abonne, jr] = await Promise.all([
    lireTout(`parrainage_gains?parrain=eq.${enc(owner)}&select=${CHAMPS_GAIN}`, 'facture.asc'),
    lireTout(`parrainage_choix?parrain=eq.${enc(owner)}&select=mode,le`, 'le.asc'),
    lireTout(`parrainage_versements?parrain=eq.${enc(owner)}&select=montant_centimes,verse_le,cree`, 'verse_le.asc'),
    verificationsDe(owner),
    lignesParrain(owner),
    abonneDe(owner),
    lireJournal(owner),
  ]);
  if ([g, c, ve].some((x) => !x.ok && x.absent)) return { installe: false };
  if (!g.ok || !c.ok || !ve.ok || !v || !lignes) return undefined;
  const owners = [...new Set([...g.lignes.map((x) => x.filleul), ...lignes.map((x) => x.filleul)].filter((x) => UUID.test(String(x || ''))).map(String))];
  const abos = owners.length ? await abonnementsDe(owners) : new Map();
  const actifs = abos ? new Set([...abos].filter(([, a]) => ['active', 'past_due'].includes(String(a.statut))).map(([o]) => o)) : null;
  const noms = identites instanceof Map ? identites : await nomsMontres(lignes.map((x) => x.filleul));
  const ab = abonne === undefined ? null : abonne;
  // (22 déc.) L'OFFRE de chaque filleul (Gratuit, Extension, Une plateforme, Toutes ; au mois ou à l'année) :
  // l'abonnement lu, la dernière offre notée par le webhook (journal), sinon ses paiements.
  const journal = jr ? jr.journal : null;
  const offres = new Map();
  for (const f of owners) {
    const ses = g.lignes.filter((x) => String(x.filleul) === f);
    offres.set(f, offreDuFilleul(abos ? (abos.get(f) || null) : undefined, journal ? journal.offres[cleFilleul(f)] || null : null, ses));
  }
  const prixOffres = { solo: prix.solo, pro: prix.pro, extension: prix.extension != null ? prix.extension : PRIX_MOIS.extension };
  const vf = vueFilleuls({ lignes, abonnements: abos, gains: g.lignes, choix: c.lignes, verifies: v.verifies, versements: ve.lignes, prix: prixOffres, noms, maintenant, abonne: ab, offres });
  const chiffres = chiffresParrain({ gains: g.lignes, choix: c.lignes, verifies: v.verifies, versements: ve.lignes, actifs, maintenant, rangs: rangsInscription(lignes), abonne: ab });
  const etats = etatsGains({ gains: g.lignes, choix: c.lignes, verifies: v.verifies, versements: ve.lignes, maintenant, abonne: ab });
  // Les prochains gains (ESTIMATIONS) : un par filleul abonné ou en essai, à la date de sa prochaine facture.
  const rangDe = rangsInscription(lignes);
  const uuidDuRang = new Map([...rangDe].map(([f, n]) => [n, f]));
  const refus = new Map(lignes.map((x) => [String(x.filleul), x.refus || null]));
  const lignesProchains = vf.filleuls.map((x) => {
    const f = uuidDuRang.get(x.rang);
    const offre = offres.get(f) || null;
    const prochain = prochainGain({ abo: abos ? (abos.get(f) || null) : undefined, offre, gains: g.lignes.filter((y) => String(y.filleul) === f), refus: refus.get(f), maintenant });
    return { rang: x.rang, nom: x.nom, offre, prochain };
  });
  const filleuls = vf.filleuls.map((x, i) => ({ ...x, offre: lignesProchains[i].offre ? { plan: lignesProchains[i].offre.plan, intervalle: lignesProchains[i].offre.intervalle, partCentimes: lignesProchains[i].offre.partCentimes } : null, prochain: lignesProchains[i].prochain }));
  // L'historique des offres (journal) : le rang à la place de l'empreinte (jamais qui).
  const rangDeCle = new Map([...rangDe].map(([f, n]) => [cleFilleul(f), n]));
  const evenements = journal ? journal.evenements.filter((e) => rangDeCle.has(e.filleul)).map((e) => ({ rang: rangDeCle.get(e.filleul), le: String(e.le || '').slice(0, 10), sens: e.sens, de: e.de || null, vers: e.vers || null, deltaCentimes: Number(e.deltaFactureCentimes) || 0 })).reverse() : null;
  // Les virements, avec la référence que Julien a écrite (même règle que sa liste « à verser »).
  const versements = ve.lignes.map((x, i) => ({ le: String(x.verse_le || '').slice(0, 10), centimes: Number(x.montant_centimes) || 0, reference: referenceVirement(code || '', i, owner) })).reverse();
  return {
    // (29 nov.) `abonne` : false ⇒ « plus abonné : tes gains passent en virement » (dit par l'écran).
    installe: true, mode: ab === false ? 'virement' : modeActuel(c.lignes, maintenant), abonne: ab,
    chiffres,
    cagnotte: cagnotte(chiffres),
    courbe: courbeCagnotte(etats, moisParis(maintenant)),
    prochains: prochainsGains(lignesProchains),
    evenements, versements,
    filleuls,
    // ⚠️ DES ESTIMATIONS, jamais additionnées au gagné (§5) : l'écran les dit « estimé ».
    potentiel: { estimation: true, moisCentimes: vf.potentielMoisCentimes, siTousCentimes: vf.siTousCentimes, nPayants: vf.nPayants, nPossibles: vf.nPossibles },
  };
}
// (22 déc.) Les états des gains d'un parrain (pour « disponible ») · null pas su.
export async function etatsDuParrain(parrain, maintenant = Date.now()) {
  const [g, c, ve, v, abonne] = await Promise.all([
    lireTout(`parrainage_gains?parrain=eq.${enc(parrain)}&select=${CHAMPS_GAIN}`, 'facture.asc'),
    lireTout(`parrainage_choix?parrain=eq.${enc(parrain)}&select=mode,le`, 'le.asc'),
    lireTout(`parrainage_versements?parrain=eq.${enc(parrain)}&select=montant_centimes,verse_le`, 'verse_le.asc,cree.asc'),
    verificationsDe(parrain), abonneDe(parrain),
  ]);
  if (!g.ok || !c.ok || !ve.ok || !v || abonne === undefined) return null;
  return etatsGains({ gains: g.lignes, choix: c.lignes, verifies: v.verifies, versements: ve.lignes, maintenant, abonne });
}
// (22 déc.) Le passage quotidien : « Gain disponible » aux parrains dont un gain est devenu dû (14 jours) — une
// fois par facture (journal). Rend { parrains, annonces }.
export async function passageDisponibles({ maintenant = Date.now(), envoyer = null } = {}) {
  if (!service()) return { pret: false };
  const depuis = new Date(maintenant - 3 * 86400000).toISOString(), jusqua = new Date(maintenant).toISOString();
  const r = await lireTout(`parrainage_gains?due_le=gte.${enc(depuis)}&due_le=lte.${enc(jusqua)}&annulee_le=is.null&select=parrain`, 'facture.asc');
  if (!r.ok) return { pret: true, parrains: 0, annonces: 0, arret: r.absent ? 'non-installe' : 'pas-su' };
  const parrains = [...new Set(r.lignes.map((x) => String(x.parrain)).filter((x) => UUID.test(x)))];
  let annonces = 0;
  for (const p of parrains) {
    const etats = await etatsDuParrain(p, maintenant);
    if (!etats) continue;
    const a = await annoncerDisponibles(p, etats, { maintenant, envoyer });
    annonces += a.annonces || 0;
  }
  return { pret: true, parrains: parrains.length, annonces };
}
// (22 déc.) Le webhook d'abonnement d'un FILLEUL : son offre notée chez son parrain (hausse ⇒ une notification).
// `plan` = celui que le webhook a rangé (`planDeLAbonnement`). Ne lève jamais ; ne change jamais la réponse à Stripe.
export async function suivreOffreDuFilleul(owner, sub, plan, cle = '', { envoyer = null } = {}) {
  try {
    if (!service() || !UUID.test(String(owner || '')) || !sub) return { note: false };
    const l = await ligneFilleul(owner);
    const ligne = l.ok ? l.lignes[0] : null;
    if (!ligne || !ligne.parrain || ligne.refus) return { note: false, raison: 'pas-filleul' };
    const statut = String(sub.status || '');
    const fini = ['canceled', 'unpaid', 'incomplete_expired'].includes(statut);
    const it = sub.items && Array.isArray(sub.items.data) && sub.items.data[0] && sub.items.data[0].price ? sub.items.data[0].price : (sub.plan || null);
    const iv = it && it.recurring ? it.recurring.interval : (it && it.interval) || null;
    const offre = fini ? { plan: 'gratuit', intervalle: null, resilie: false } : { plan: plan || 'solo', intervalle: iv === 'year' ? 'annuel' : iv === 'month' ? 'mensuel' : null, resilie: !!(sub.cancel_at_period_end || sub.cancel_at) };
    if (statut === 'incomplete') return { note: false, raison: 'incomplet' };
    const lignes = await lignesParrain(ligne.parrain);
    const rang = lignes ? rangsInscription(lignes).get(String(owner)) || null : null;
    const noms = await nomsMontres([owner]).catch(() => new Map());
    return await suivreOffre({ parrain: ligne.parrain, filleul: owner, offre, cle, rang, nom: noms instanceof Map ? noms.get(String(owner)) || null : null }, { envoyer });
  } catch (_) { return { note: false, raison: 'erreur' }; }
}
// Julien : la même vue pour un parrain, avec l'identité de chaque filleul (son e-mail).
export async function vueParrainAdmin(parrain, prix = {}, maintenant = Date.now()) {
  if (!UUID.test(String(parrain || ''))) return { http: 400, corps: { ok: false, raison: 'parrain' } };
  const lignes = await lignesParrain(parrain);
  if (!lignes) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  const identites = new Map();
  for (const l of lignes) { const e = await emailDe(l.filleul); identites.set(String(l.filleul), e || null); }
  const [vue, email, nom] = await Promise.all([vueGains(parrain, maintenant, prix, identites), emailDe(parrain), nomDe(parrain)]);
  if (vue === undefined) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  return { http: 200, corps: { ok: true, parrain, email: email || null, nom: nom || null, vue } };
}

// ── LE CHOIX DU PARRAIN (crédit / virement) ─────────────────────────────────
// Le choix est AJOUTÉ (jamais réécrit) : l'historique dit le mode de chaque gain à son échéance.
export async function poserChoix(owner, mode, maintenant = Date.now()) {
  if (!MODES_REGLEMENT.includes(mode)) return { ok: false, http: 400, raison: 'mode' };
  if (!service() || !UUID.test(String(owner || ''))) return { ok: false, http: 503, raison: 'pas-su' };
  const c = await lireTout(`parrainage_choix?parrain=eq.${enc(owner)}&select=mode,le`, 'le.asc');
  if (!c.ok) return c.absent ? { ok: false, http: 409, raison: 'non-installe' } : { ok: false, http: 503, raison: 'pas-su' };
  // (29 nov.) Sans abonnement en cours, rien ne peut être crédité : le crédit est refusé (dit), le virement reste.
  if (mode === 'credit') {
    const ab = await abonneDe(owner);
    if (ab === undefined) return { ok: false, http: 503, raison: 'pas-su' };
    if (ab === false) return { ok: false, http: 409, raison: 'pas-abonne', message: 'Sans abonnement en cours, tes gains partent par virement.' };
  }
  if (modeActuel(c.lignes, maintenant) === mode && c.lignes.length) return { ok: true, http: 200, mode };
  const w = await ecrire('POST', 'parrainage_choix', [{ parrain: owner, mode, le: new Date(maintenant).toISOString() }]);
  return w.ok ? { ok: true, http: 200, mode } : { ok: false, http: w.absent ? 409 : 503, raison: w.absent ? 'non-installe' : 'ecriture' };
}
// (22 déc.) L'IBAN n'est plus demandé : la route répond « retiré » (410), rien n'est écrit.
export async function poserIban() {
  return { ok: false, http: 410, raison: 'retire', message: 'Plus besoin d’IBAN : VRM te contacte pour le virement.' };
}

// ── L'ADMINISTRATION (Julien seul) : « Parrains à verser » et « Versé » ──────
export async function listeAVerser(maintenant = Date.now()) {
  const [g, c, ve, pr] = await Promise.all([
    lireTout(`parrainage_gains?facture=not.is.null&select=${CHAMPS_GAIN}`, 'facture.asc'),
    lireTout('parrainage_choix?parrain=not.is.null&select=parrain,mode,le', 'le.asc'),
    lireTout('parrainage_versements?parrain=not.is.null&select=parrain,montant_centimes,verse_le,cree', 'verse_le.asc'),
    lireTout('parrainages?filleul=not.is.null&select=filleul,parrain,credit_filleul_le,refus', 'filleul.asc'),
  ]);
  if ([g, c, ve].some((x) => !x.ok && x.absent)) return { http: 200, corps: { ok: true, installe: false } };
  if (!g.ok || !c.ok || !ve.ok || !pr.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  const par = new Map();
  const de = (p) => { const k = String(p); if (!par.has(k)) par.set(k, { parrain: k, gains: [], choix: [], versements: [], verifies: new Set() }); return par.get(k); };
  for (const x of g.lignes) de(x.parrain).gains.push(x);
  for (const x of c.lignes) de(x.parrain).choix.push(x);
  for (const x of ve.lignes) de(x.parrain).versements.push(x);
  for (const x of pr.lignes) if (x.credit_filleul_le && !x.refus) de(x.parrain).verifies.add(String(x.filleul));
  // (29 nov.) Un parrain sans abonnement en cours : ses gains « crédit » passent en virement (dès le seuil).
  const abos = par.size ? await abonnementsDe([...par.keys()]) : new Map();
  if (!abos) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  for (const [k, p] of par) p.abonne = estAbonne(abos.has(k) ? abos.get(k).statut : null);
  const a = aVerserAdmin([...par.values()], maintenant);
  // (22 déc.) Chaque parrain à verser porte la RÉFÉRENCE du virement (à copier dans son libellé),
  // le nombre de versements déjà notés et la date d'un versement du MÊME montant il y a < 30 jours.
  const codes = a.parrains.length ? await codesDe(a.parrains.map((x) => x.parrain)) : new Map();
  const lignes = [];
  for (const x of a.parrains) {
    const [email, nom] = await Promise.all([emailDe(x.parrain), nomDe(x.parrain)]);
    const vs = (par.get(String(x.parrain)) || { versements: [] }).versements;
    lignes.push({ ...x, email: email || null, nom: nom || null, versements: vs.length,
      reference: referenceVirement(codes ? codes.get(String(x.parrain)) : '', vs.length, x.parrain),
      recentMemeMontant: versementRecent(vs, x.centimes, maintenant) });
  }
  // (22 déc.) Tout ce qui est dû par virement, même sous le seuil (la tuile « Dû aux parrains »).
  const duCentimes = a.parrains.reduce((s, x) => s + x.centimes, 0);
  // (25 nov.) TOUS les parrains (Julien voit tout) : filleuls, payants, gagné — le détail par `vueParrainAdmin`.
  const tous = [];
  const parP = new Map();
  for (const x of pr.lignes) { const k = String(x.parrain); if (!parP.has(k)) parP.set(k, []); parP.get(k).push(x); }
  // (22 déc., Julien) Le CLASSEMENT : filleuls payants (abonnement vivant), gains générés, dû, et la répartition par
  // OFFRE (Gratuit, Extension, Une plateforme, Toutes ; essai à part). `parOffre` null si les abonnements sont illisibles.
  const tousFilleuls = [...new Set(pr.lignes.map((x) => String(x.filleul)).filter((x) => UUID.test(x)))];
  const abosF = tousFilleuls.length ? await abonnementsDe(tousFilleuls) : new Map();
  const duDe = new Map(a.parrains.map((x) => [String(x.parrain), x.centimes]));
  for (const [k, fs] of parP) {
    const gs = (par.get(k) || { gains: [] }).gains.filter((y) => !y.annulee_le);
    const deja = lignes.find((y) => y.parrain === k);
    const [email, nom] = deja ? [deja.email, deja.nom] : await Promise.all([emailDe(k), nomDe(k)]);
    let parOffre = null, payantsActifs = null;
    if (abosF) {
      parOffre = { gratuit: 0, essai: 0, extension: 0, solo: 0, pro: 0 };
      payantsActifs = 0;
      for (const f of fs) {
        const ab = abosF.get(String(f.filleul));
        const st = ab ? String(ab.statut || '') : '';
        if (st === 'trialing') parOffre.essai++;
        else if (['active', 'past_due'].includes(st)) { const pl = ['extension', 'pro'].includes(ab.plan) ? ab.plan : 'solo'; parOffre[pl]++; if (!f.refus) payantsActifs++; }
        else parOffre.gratuit++;
      }
    }
    tous.push({ parrain: k, email: email || null, nom: nom || null, filleuls: fs.length, payants: new Set(gs.map((y) => String(y.filleul))).size, payantsActifs, parOffre,
      gagneCentimes: gs.reduce((s, y) => s + gainNetDe(y), 0), duCentimes: duDe.get(k) || 0 });
  }
  tous.sort((a, b) => b.gagneCentimes - a.gagneCentimes || (b.payantsActifs || 0) - (a.payantsActifs || 0) || b.filleuls - a.filleuls);
  return { http: 200, corps: { ok: true, installe: true, totalCentimes: a.totalCentimes, duCentimes, nPrets: lignes.filter((x) => x.pret).length, seuilCentimes: a.seuilCentimes, parrains: lignes, tous } };
}
const jourValide = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && Number.isFinite(Date.parse(d + 'T12:00:00Z')) ? String(d) : '');
export async function noterVerseParrain(corps, maintenant = Date.now()) {
  const parrain = String(corps && corps.parrain || ''), le = jourValide(corps && corps.le), cts = Number(corps && corps.centimes);
  if (!UUID.test(parrain)) return { http: 400, corps: { ok: false, raison: 'parrain' } };
  if (!le || Date.parse(le + 'T00:00:00Z') > maintenant + 86400000) return { http: 400, corps: { ok: false, raison: 'date' } };
  if (!Number.isInteger(cts) || cts <= 0 || cts > 10000000) return { http: 400, corps: { ok: false, raison: 'montant' } };
  // (22 déc., Julien : « pour éviter que je fasse 2 fois le même virement ») Le reste dû de CE parrain,
  // relu JUSTE AVANT d'écrire, par la même règle que la liste : un « Versé » rejoué (2e clic, autre
  // appareil, onglet resté ouvert) ou plus grand que le dû est REFUSÉ (409). Pas su ⇒ rien n'est écrit.
  const reste = await resteDu(parrain, maintenant);
  if (reste === null) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  if (reste.absent) return { http: 409, corps: { ok: false, raison: 'non-installe' } };
  const d = decisionVersement({ resteCentimes: reste.centimes, centimes: cts });
  if (!d.ok) return { http: 409, corps: { ok: false, raison: d.refus, resteCentimes: reste.centimes } };
  // ATOMIQUE sans migration : l'`id` (clé primaire de la 049) est DÉTERMINÉ par (parrain, n° du versement =
  // versements déjà notés + 1). Deux « Payé » simultanés calculent le même id : la base garde le premier et
  // refuse le second (23505 ⇒ 409 deja-verse). Insertion simple, jamais `on_conflict` (rien n'est fusionné).
  const n = reste.nVersements + 1;
  const w = await ecrire('POST', 'parrainage_versements', [{ id: idVersement(parrain, n), parrain, montant_centimes: cts, verse_le: le, cree: new Date(maintenant).toISOString() }]);
  if (w.ok) return { http: 200, corps: { ok: true, numero: n } };
  if (w.status === 409 || /23505|duplicate key/i.test(w.texte || '')) return { http: 409, corps: { ok: false, raison: 'deja-verse' } };
  return { http: w.absent ? 409 : 503, corps: { ok: false, raison: w.absent ? 'non-installe' : 'ecriture' } };
}

// Le reste dû par virement à UN parrain (la règle de `listeAVerser`, pour lui seul) · null pas su.
async function resteDu(parrain, maintenant = Date.now()) {
  const [g, c, ve, pr, ab] = await Promise.all([
    lireT(`parrainage_gains?parrain=eq.${enc(parrain)}&select=${CHAMPS_GAIN}&limit=5000`),
    lireTout(`parrainage_choix?parrain=eq.${enc(parrain)}&select=mode,le`, 'le.asc'),
    lireTout(`parrainage_versements?parrain=eq.${enc(parrain)}&select=montant_centimes,verse_le`, 'verse_le.asc,cree.asc'),
    verificationsDe(parrain), abonneDe(parrain),
  ]);
  if ([g, c, ve].some((x) => !x.ok && x.absent)) return { absent: true };
  if (!g.ok || !c.ok || !ve.ok || !pr || ab === undefined) return null;
  const ch = chiffresParrain({ gains: g.lignes, choix: c.lignes, verifies: pr.verifies, versements: ve.lignes, maintenant, abonne: ab });
  return { centimes: ch.aVerserCentimes, nVersements: ve.lignes.length };
}
// L'identifiant (uuid) du n-ième versement d'un parrain : le même pour deux requêtes concurrentes.
export function idVersement(parrain, n) {
  const h = createHash('sha256').update(`vrm-parrainage-versement:${String(parrain).toLowerCase()}:${Number(n)}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
// Les codes de parrainage (pour la référence du virement) · null pas su (la référence prend alors l'identifiant).
async function codesDe(owners) {
  const ids = owners.filter((x) => UUID.test(String(x || ''))).map(String);
  if (!ids.length) return new Map();
  const r = await lireT(`parrainage_codes?owner=in.(${ids.map(enc).join(',')})&select=owner,code&limit=${ids.length}`);
  return r.ok ? new Map(r.lignes.map((x) => [String(x.owner), String(x.code || '')])) : null;
}

// ── LE PAIEMENT : −10 % SUR LE 1er MOIS DU FILLEUL ──────────────────────────
// Rend l'id du coupon · '' rien (pas filleul, refusé, fermé, 049/027 pas passées) · undefined pas su.
// Jamais avec un code partenaire (l'appelant ne le demande que sans coupon partenaire, et un compte
// n'est rattaché qu'à l'un OU l'autre).
export async function remiseFilleul(owner) {
  if (!service() || !UUID.test(String(owner || '')) || !stripePret()) return '';
  // D'abord : ce compte est-il filleul ? (Pas filleul, ou 027 pas passée ⇒ rien, sans rien bloquer.)
  const l = await ligneFilleul(owner);
  if (!l.ok) return l.absent ? '' : undefined;
  const x = l.lignes[0];
  if (!x || x.refus) return '';
  const ouvert = await parrainageOuvert();
  if (ouvert === null) return undefined;
  if (!ouvert) return '';
  const lu = await stripeApi('GET', `coupons/${enc(COUPON_FILLEUL.id)}`);
  if (lu.ok && lu.data && lu.data.id === COUPON_FILLEUL.id) {
    const d = lu.data;
    const conforme = Number(d.percent_off) === COUPON_FILLEUL.percent_off && d.duration === COUPON_FILLEUL.duration && Number(d.duration_in_months) === COUPON_FILLEUL.duration_in_months && d.valid !== false;
    if (!conforme) { console.warn('[stripe] coupon', COUPON_FILLEUL.id, 'non conforme (attendu −10 % sur 1 mois) : aucune remise posée'); return undefined; }
    return COUPON_FILLEUL.id;
  }
  if (lu.status !== 404) return undefined;
  const cree = await stripeApi('POST', 'coupons', { ...COUPON_FILLEUL }, `vrm-coupon-${COUPON_FILLEUL.id}`);
  return cree.ok && cree.data && cree.data.id === COUPON_FILLEUL.id ? COUPON_FILLEUL.id : undefined;
}

// ── L'EXPORT RGPD DU PARRAIN : ses gains (nombres) et son choix ─────────────
export async function donneesRgpd(owner) {
  const v = await vueGains(owner);
  if (v === undefined) return { lu: false };
  if (!v.installe) return { lu: true, installe: false };
  const c = v.chiffres;
  return { lu: true, installe: true, mode: v.mode, totalCentimes: c.totalCentimes, attenteCentimes: c.attenteCentimes, crediteCentimes: c.crediteCentimes, verseCentimes: c.verseCentimes, aVerserCentimes: c.aVerserCentimes, gains: c.historique };
}
