// ════════════════════════════════════════════════════════════════════════════
// « OUVRIR LES PAIEMENTS » — CE QUI MANQUE POUR QU'UN CLIENT PUISSE PAYER
// (12 nov., lot agent2-ouverture-clients, validé par Julien : « indispensable »)
// ════════════════════════════════════════════════════════════════════════════
// Le propriétaire de l'installation (et lui SEUL) voit dans Paramètres une liste
// ✓ / ✗ de chaque prérequis, avec le geste exact. Chaque ✓ est LU, jamais deviné :
//   · la clé Stripe (`STRIPE_SECRET_KEY`) et son mode (test / réel), lus sur Vercel ;
//   · le secret du webhook (`STRIPE_WEBHOOK_SECRET`), lu sur Vercel ;
//   · le webhook CHEZ STRIPE : la liste `webhook_endpoints` relue avec la clé —
//     l'adresse de vrm.center, activé, et TOUS les événements que la route traite (EVENEMENTS_WEBHOOK) ;
//   · les prix Solo (20,00 €) et Pro (25,00 €, 19 déc.) : relus chez Stripe et comparés aux
//     CGV par les règles d'api/compte.js (`prixConforme`, `offrePro`) — passés ici ;
//   · les mentions légales (public/legal/editeur.js) : `mentionsManquantes` ;
//   · l'adresse de contact (src/contact.js) ET la même dans editeur.js.
// Trois états partout : 'ok' · 'manque' · 'pas-su' (Stripe muet, fichier
// illisible). « Pas su » n'est jamais un ✓.
// Pur, sauf `lireWebhooksStripe` (une lecture Stripe, jamais une écriture).
// ════════════════════════════════════════════════════════════════════════════

// ── L'INTERRUPTEUR DE LA CAISSE (1er janv. 2027) ────────────────────────────
// Julien : le paiement reste FERMÉ tant qu'il n'a pas écrit « ouvre les paiements ». La clé Stripe réelle, les mentions et les
// prix sont posés depuis : sans cet interrupteur, un visiteur pouvait payer (`ACCES_OFFERT` dit seulement que rien n'est bloqué).
// UN seul réglage, sur Vercel : `VRM_PAIEMENTS_OUVERTS=1`. Absent, vide, « true », « 0 »… ⇒ FERMÉ.
// Lu AVANT tout appel à Stripe par tout ce qui VEND : les offres, le paiement, l'essai sans carte et l'essai du dessus (un essai
// ouvert maintenant brûlerait le seul essai du client), le changement d'offre, la remise de lancement, les e-mails qui vendent.
// Ne ferme JAMAIS ce dont un abonné a besoin : portail (carte, factures, résilier), résiliation, rétractation, pause, webhook,
// remboursement. Tenu par scripts/audit-interrupteur-paiements.cjs.
export const VARIABLE_PAIEMENTS = 'VRM_PAIEMENTS_OUVERTS';
export const paiementsOuverts = (env = process.env) => String((env && env[VARIABLE_PAIEMENTS]) || '').trim() === '1';
export const MESSAGE_PAIEMENTS_FERMES = "Le paiement n'est pas encore ouvert : VRM reste gratuit pour l'instant, rien n'a été prélevé.";
// Le refus, le même partout (`erreur` : l'app le traduit par son code, src/abonnement/messageServeur.js).
export const REFUS_PAIEMENTS_FERMES = Object.freeze({ ok: false, erreur: 'ferme', raison: 'ferme', message: MESSAGE_PAIEMENTS_FERMES });
// L'offre telle que l'écran la lit quand la caisse est fermée.
export const OFFRE_FERMEE = Object.freeze({ ouvert: false, raison: 'ferme', texte: null });
// Les e-mails qui promettent l'essai ou poussent à payer (modèles d'api/_lib/cycle-mails.js) : aucun ne part caisse fermée, ni
// au passage, ni depuis la file. Un abonné garde les siens (reçu, rappel, impayé, carte, résiliation…).
export const MAILS_QUI_VENDENT = Object.freeze(new Set(['ins-j3', 'ins-j7', 'ins-j30', 'bvn-j2', 'bvn-j2r', 'essai-fini', 'essai-fini-j3', 'essai-fini-j10', 'parti-j30']));
export const mailPermis = (type, env = process.env) => !MAILS_QUI_VENDENT.has(String(type || '')) || paiementsOuverts(env);

// (18 déc., revue de lancement n°4) LA SEULE LISTE des événements que `webhook()` d'api/compte.js traite (les autres
// sont acquittés sans effet). api/compte.js l'importe (EVENEMENTS_ANNULATION), l'écran « Ouvrir les paiements » la reçoit
// telle quelle, et docs/ouvrir-aux-clients.md + le guide de Julien doivent la recopier en entier :
// scripts/audit-webhook-evenements.cjs lit les `type === '…'` du VRAI webhook() et rougit si l'un manque ici ou là.
// Un événement absent chez Stripe ⇒ son effet n'arrive jamais : abonnement payé jamais rangé, e-mail « paiement refusé »
// jamais parti, gains de parrainage jamais déduits, commission jamais annulée après un remboursement.
// Remboursement, litige ou avoir : la commission partenaire et le gain de parrainage de la facture sont annulés.
export const EVENEMENTS_ANNULATION = ['charge.refunded', 'refund.created', 'charge.refund.updated', 'charge.dispute.created', 'credit_note.created'];
export const EVENEMENTS_WEBHOOK = [
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.paid',
  'invoice.payment_failed',
  'invoice.created',
  ...EVENEMENTS_ANNULATION,
];
// Les deux adresses qui mènent à la route (vercel.json réécrit la première).
export const URL_WEBHOOK = 'https://vrm.center/api/stripe-webhook';
const URLS_ACCEPTEES = [URL_WEBHOOK, 'https://vrm.center/api/compte?mode=webhook'];
const normUrl = (u) => String(u || '').trim().replace(/\/+$/, '').toLowerCase();

// Un point de terminaison Stripe convient-il ? Rend la liste des événements
// manquants ([] = complet), ou null si ce n'est pas notre adresse.
export function evenementsManquants(ep) {
  if (!ep || !URLS_ACCEPTEES.map(normUrl).includes(normUrl(ep.url))) return null;
  const ev = Array.isArray(ep.enabled_events) ? ep.enabled_events.map(String) : [];
  if (ev.includes('*')) return [];
  return EVENEMENTS_WEBHOOK.filter((e) => !ev.includes(e));
}

// Lit les webhooks déclarés chez Stripe (avec la clé du serveur : ceux du MÊME
// mode que la clé). Rend { etat, url, manquants, desactive }.
export async function lireWebhooksStripe(stripeApi) {
  let r;
  try { r = await stripeApi('GET', 'webhook_endpoints', { limit: 100 }); } catch (_) { r = null; }
  if (!r || !r.ok || !r.data || !Array.isArray(r.data.data)) return { etat: 'pas-su', url: URL_WEBHOOK, manquants: null, desactive: false };
  const nos = r.data.data.map((ep) => ({ ep, manque: evenementsManquants(ep) })).filter((x) => x.manque !== null);
  if (!nos.length) return { etat: 'manque', url: URL_WEBHOOK, manquants: EVENEMENTS_WEBHOOK.slice(), desactive: false, absent: true };
  // Le meilleur : activé et complet d'abord.
  nos.sort((a, b) => (a.ep.status === 'enabled' ? 0 : 1) - (b.ep.status === 'enabled' ? 0 : 1) || a.manque.length - b.manque.length);
  const best = nos[0];
  const desactive = best.ep.status !== 'enabled';
  return { etat: !desactive && best.manque.length === 0 ? 'ok' : 'manque', url: URL_WEBHOOK, manquants: best.manque, desactive };
}

// Ce que la route `abonnement` rend au PROPRIÉTAIRE (`ouverture`). Toutes les
// entrées sont des LECTURES faites par l'appelant.
//   caisse      : l'interrupteur (`paiementsOuverts`) ; absent de l'appel ⇒ fermé
//   cle         : STRIPE_SECRET_KEY bien formée (stripePret)
//   modeTest    : true · false · null (pas de clé)
//   secret      : STRIPE_WEBHOOK_SECRET posé (whsec_…)
//   webhook     : résultat de lireWebhooksStripe, ou null (pas de clé ⇒ pas lu)
//   soloConforme: true · false · null (prixConforme du prix `vrm_solo_mensuel`)
//   soloTexte   : le prix tel que Stripe le dit (s'il diffère)
//   pro         : { ouvert, raison, texteStripe } (offrePro)
//   extension   : { ouvert, raison, texteStripe } (offreExtension, 20 déc. : 10,00 € / mois, `vrm_extension_mensuel`)
//   manque      : mentionsManquantes (null = pas su)
//   contact     : contactEmail() de src/contact.js ('' = vide)
//   editeurEmail: le champ `email` d'editeur.js (null = pas su)
//   cleSolo     : la clé de recherche du prix Solo (STRIPE_PRICE_LOOKUP)
// (21 déc., décision finale) Plus d'offre à 15 € : les prix vendus font la porte. (22 déc., grille) + 25 € (`illimite`).
export function etatOuverture({ caisse = false, cle, modeTest, secret, webhook, pro, extension = null, illimite = null, manque, contact, editeurEmail }) {
  const e = (ok, pasSu = false) => (pasSu ? 'pas-su' : ok ? 'ok' : 'manque');
  const contactOk = !!contact && typeof editeurEmail === 'string' && editeurEmail.trim().toLowerCase() === String(contact).trim().toLowerCase();
  const etapes = {
    mentions: { etat: manque === null || manque === undefined ? 'pas-su' : e(manque.length === 0), manquants: Array.isArray(manque) ? manque.map((x) => x.libelle || x) : null },
    contact: { etat: editeurEmail === null || editeurEmail === undefined ? (contact ? 'pas-su' : 'manque') : e(contactOk), differents: !!contact && !!editeurEmail && !contactOk },
    cle: { etat: e(!!cle), mode: cle ? (modeTest ? 'test' : 'reel') : null },
    prixPro: { etat: !cle ? 'manque' : pro && pro.ouvert ? 'ok' : pro && pro.raison === 'prix-illisible' ? 'manque' : pro ? 'manque' : 'pas-su', raison: pro ? pro.raison || null : null, texteStripe: pro && pro.texteStripe ? pro.texteStripe : null },
    prixExtension: { etat: !cle ? 'manque' : extension && extension.ouvert ? 'ok' : extension ? 'manque' : 'pas-su', raison: extension ? extension.raison || null : null, texteStripe: extension && extension.texteStripe ? extension.texteStripe : null },
    // (22 déc., grille 10 / 20 / 25 €) Le prix à 25 € (`vrm_illimite_mensuel`).
    prixIllimite: { etat: !cle ? 'manque' : illimite && illimite.ouvert ? 'ok' : illimite ? 'manque' : 'pas-su', raison: illimite ? illimite.raison || null : null, texteStripe: illimite && illimite.texteStripe ? illimite.texteStripe : null },
    secret: { etat: e(!!secret) },
    webhook: { etat: !cle ? 'manque' : webhook ? webhook.etat : 'pas-su', manquants: webhook ? webhook.manquants : null, desactive: !!(webhook && webhook.desactive), absent: !!(webhook && webhook.absent), url: URL_WEBHOOK, evenements: EVENEMENTS_WEBHOOK },
    modeReel: { etat: !cle ? 'manque' : e(modeTest === false) },
    // (1er janv. 2027) LA CAISSE : tout peut être prêt et rester fermé, jusqu'au mot de Julien.
    caisse: { etat: e(caisse === true), variable: VARIABLE_PAIEMENTS },
  };
  // Ce qui suffit pour qu'un paiement s'ouvre (en test comme en réel) : la même
  // porte que `checkout` (clé, prix Solo conforme, mentions) + de quoi RECEVOIR
  // le paiement (secret et webhook) — sans eux, un client paie et VRM ne le voit pas.
  // (22 déc., grille) Les trois prix vendus (10, 20, 25 €) font la porte.
  const porte = ['mentions', 'contact', 'cle', 'prixPro', 'prixExtension', 'prixIllimite', 'secret', 'webhook', 'caisse'];
  const ouvertTest = porte.every((k) => etapes[k].etat === 'ok');
  return { etapes, ouvertTest, ouvertClients: ouvertTest && etapes.modeReel.etat === 'ok' };
}
