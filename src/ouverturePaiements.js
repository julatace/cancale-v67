// ═══════════════════════════════════════════════════════════════════════════
// « OUVRIR LES PAIEMENTS » — LA LISTE ✓ / ✗ DU PROPRIÉTAIRE (12 nov.)
// ═══════════════════════════════════════════════════════════════════════════
// Pur. Entrées, toutes LUES :
//   · `serveur` : `ouverture` rendu par /api/compte?mode=abonnement au seul
//     propriétaire (api/_lib/ouverture-paiements.js : Vercel, Stripe, editeur.js,
//     contact.js) ; `undefined` en cours, `null` pas su ;
//   · `cgv` : le texte de /legal/cgv.html relu par l'app (null = pas su) ;
//   · `proAccueil` : PRO_OUVERT de src/accueil-reglages.js (la page d'accueil).
// Sortie : une étape par prérequis { cle, titre, etat, geste, ou, detail }.
// `etat` : 'ok' · 'manque' · 'pas-su' — « pas su » n'est JAMAIS un ✓.
// Le guide pas à pas : docs/passation/2026-11-12-guide-paiement-julien.md.
// ═══════════════════════════════════════════════════════════════════════════
import { PRIX_EXTENSION_MOIS, PRIX_PRO_MOIS, PRIX_ILLIMITE_MOIS } from './accueil-reglages.js';
import { trOu } from './i18n/index.js';

// Les CGV relues : les deux prix et les articles que les offres exigent. (21 déc., décision finale : Extension 10 € et
// Tout VRM 20 € ; plus d'offre à 15 €. Les montants viennent d'api/_lib/plan-offres.js par src/accueil-reglages.js.)
// (22 déc., 19 h 45) le prix ENTIER : « 9,99 € » ne se lit pas dans « 19,99 € » ni « 249,99 € ».
const motifPrix = (p) => new RegExp('(?:^|[^\\d,])' + p + '\\s*€');
export const CGV_ATTENDU = [
  // (22 déc., grille 10 / 20 / 25 €)
  { cle: 'extension', motif: motifPrix(PRIX_EXTENSION_MOIS), get dit() { return trOu('op.cgv.extension', 'le prix Starter ({p} €)', { p: PRIX_EXTENSION_MOIS }); } },
  { cle: 'pro', motif: motifPrix(PRIX_PRO_MOIS), get dit() { return trOu('op.cgv.pro', 'le prix Pro ({p} €)', { p: PRIX_PRO_MOIS }); } },
  { cle: 'illimite', motif: motifPrix(PRIX_ILLIMITE_MOIS), get dit() { return trOu('op.cgv.illimite', 'le prix Vinted et eBay ({p} €)', { p: PRIX_ILLIMITE_MOIS }); } },
  { cle: 'gratuit', motif: /offre Gratuit/, get dit() { return trOu('op.cgv.gratuit', 'l’offre Gratuit et ses quotas'); } },
  { cle: 'parrainage', motif: /parrain/i, dit: 'le parrainage' },
  { cle: 'retractation', motif: /r[ée]tractation/i, dit: 'la rétractation' },
  { cle: 'essai', motif: /essai gratuit/i, dit: 'l’essai gratuit' },
];
export function cgvManquants(texte) {
  if (typeof texte !== 'string' || texte.length < 200) return null;
  return CGV_ATTENDU.filter((c) => !c.motif.test(texte)).map((c) => c.dit);
}

const ETAT = (x) => (x === 'ok' || x === 'manque' ? x : 'pas-su');

// `proprio` : ces consignes d'administrateur (Stripe, Vercel) ne s'écrivent qu'au propriétaire de l'installation
// (l'écran est monté sous `proprioInst` dans Réglages ; audit-vendeur-neutre B).
export function etapesPaiement({ serveur, cgv = null, proAccueil = false, proprio = true } = {}) {
  if (serveur === undefined) return undefined;
  const s = serveur && serveur.etapes ? serveur.etapes : null;
  const e = (k) => (s && s[k] ? ETAT(s[k].etat) : 'pas-su');
  // (18 déc.) La liste COMPLÈTE des événements à cocher vient du serveur (EVENEMENTS_WEBHOOK, api/_lib/ouverture-paiements.js).
  const evts = s && s.webhook && Array.isArray(s.webhook.evenements) ? s.webhook.evenements.map(String) : [];
  const cgvM = cgvManquants(cgv);
  const liste = [
    { cle: 'mentions', titre: 'Mentions légales', etat: e('mentions'),
      geste: s && s.mentions && s.mentions.manquants && s.mentions.manquants.length ? `À remplir : ${s.mentions.manquants.join(', ')}.` : 'Remplis les 10 champs de l’éditeur.',
      ou: 'Fichier public/legal/editeur.js (envoie les valeurs à Claude).' },
    { cle: 'contact', titre: 'Adresse de contact', etat: e('contact'),
      geste: s && s.contact && s.contact.differents ? 'Mets la même adresse aux deux endroits.' : 'Une adresse qui reçoit les e-mails des clients.',
      ou: 'src/contact.js et le champ email de public/legal/editeur.js.' },
    { cle: 'cgv', titre: 'Conditions de vente', etat: cgvM === null ? 'pas-su' : cgvM.length ? 'manque' : 'ok',
      geste: cgvM && cgvM.length ? `Il manque : ${cgvM.join(', ')}.` : 'Fais-les relire par un juriste avant le mode réel.',
      ou: 'vrm.center/legal/cgv.html et /legal/retractation.html.' },
    { cle: 'cle', titre: 'Clé secrète Stripe', etat: e('cle'),
      geste: 'Colle la clé sk_… dans Vercel, puis redéploie.',
      ou: proprio ? 'Stripe → Développeurs → Clés API ; Vercel → Settings → Environment Variables → STRIPE_SECRET_KEY.' : '',
      detail: s && s.cle && s.cle.mode ? (s.cle.mode === 'test' ? 'Clé de test' : 'Clé réelle') : null },
    // (22 déc., grille 10 / 20 / 25 €) 20 € = `vrm_toutes_mensuel` (une plateforme, tout VRM) ; 25 € = `vrm_illimite_mensuel`.
    { cle: 'prixPro', titre: `Prix Pro ${PRIX_PRO_MOIS} € / mois`, etat: e('prixPro'),
      geste: s && s.prixPro && s.prixPro.raison === 'prix-different' ? `Stripe dit ${s.prixPro.texteStripe || 'un autre montant'} : recrée le prix.`
        : s && s.prixPro && s.prixPro.raison === 'prix-illisible' ? 'Le price_… posé est introuvable chez Stripe.'
        : 'Crée le prix mensuel, clé de recherche vrm_toutes_mensuel.',
      ou: 'Stripe → Catalogue de produits → VRM Tout VRM, une plateforme → clé « vrm_toutes_mensuel ».' },
    { cle: 'prixIllimite', titre: `Prix Elite ${PRIX_ILLIMITE_MOIS} € / mois`, etat: e('prixIllimite'),
      geste: s && s.prixIllimite && s.prixIllimite.raison === 'prix-different' ? `Stripe dit ${s.prixIllimite.texteStripe || 'un autre montant'} : recrée le prix.`
        : 'Crée le prix mensuel, clé de recherche vrm_illimite_mensuel.',
      ou: 'Stripe → Catalogue de produits → VRM Toutes les plateformes → clé « vrm_illimite_mensuel ».' },
    { cle: 'prixExtension', titre: trOu('op.prix.extension', 'Prix Starter {p} € / mois', { p: PRIX_EXTENSION_MOIS }), etat: e('prixExtension'),
      geste: s && s.prixExtension && s.prixExtension.raison === 'prix-different' ? `Stripe dit ${s.prixExtension.texteStripe || 'un autre montant'} : recrée le prix.`
        : 'Crée le prix mensuel, clé de recherche vrm_extension_mensuel.',
      ou: 'Stripe → Catalogue de produits → VRM Extension → clé « vrm_extension_mensuel ».' },
    { cle: 'secret', titre: 'Secret du webhook', etat: e('secret'),
      geste: 'Colle le secret whsec_… dans Vercel, puis redéploie.',
      ou: 'Stripe → Webhooks → ton point → Secret de signature ; Vercel → STRIPE_WEBHOOK_SECRET.' },
    { cle: 'webhook', titre: 'Webhook chez Stripe', etat: e('webhook'),
      geste: s && s.webhook && s.webhook.desactive ? 'Le webhook est désactivé : réactive-le.'
        : s && s.webhook && s.webhook.absent ? `Ajoute le point vrm.center/api/stripe-webhook${evts.length ? ` avec : ${evts.join(', ')}` : ''}.`
        : s && s.webhook && Array.isArray(s.webhook.manquants) && s.webhook.manquants.length ? `Ajoute : ${s.webhook.manquants.join(', ')}.`
        : `Adresse vrm.center/api/stripe-webhook${evts.length ? `, ${evts.length} événements` : ''}.`,
      ou: 'Stripe → Développeurs → Webhooks.' },
    { cle: 'proAccueil', titre: 'Offre Pro sur l’accueil', etat: proAccueil === true ? 'ok' : 'manque',
      geste: 'Prix Pro ✓ ? Dis à Claude : « ouvre Pro sur l’accueil ».',
      ou: 'src/accueil-reglages.js (PRO_OUVERT).' },
    { cle: 'modeReel', titre: 'Mode réel', etat: e('modeReel'),
      geste: 'Refais prix, webhook et clés en mode réel.',
      ou: 'Stripe : interrupteur « Mode test » en haut, puis Vercel.' },
    // (1er janv. 2027) EN DERNIER : l'interrupteur de la caisse (api/_lib/ouverture-paiements.js `paiementsOuverts`). Un serveur
    // d'avant qui ne le dit pas ⇒ « pas su », jamais « ouvert ».
    { cle: 'caisse', titre: trOu('op.caisse.titre', 'Ouverture de la caisse'), etat: e('caisse'),
      geste: trOu('op.caisse.geste', 'Tout peut être prêt : la caisse reste fermée jusqu’à ton mot. Écris à Claude : « ouvre les paiements ».'),
      ou: trOu('op.caisse.ou', 'Ou toi-même : Vercel → le projet VRM → Settings → Environment Variables → ajoute {v} avec la valeur 1 (Production) → Save, puis Deployments → Redeploy. Pour refermer : supprime-la et redéploie.', { v: (s && s.caisse && s.caisse.variable) || 'VRM_PAIEMENTS_OUVERTS' }) },
  ];
  const ok = liste.filter((x) => x.etat === 'ok').length;
  return {
    liste, ok, total: liste.length,
    ouvertTest: !!(serveur && serveur.ouvertTest) && liste.find((x) => x.cle === 'cgv').etat === 'ok',
    ouvertClients: !!(serveur && serveur.ouvertClients) && liste.every((x) => x.etat === 'ok' || x.cle === 'proAccueil'),
    pasSu: serveur === null,
  };
}
