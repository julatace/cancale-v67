// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LE LIEN DES E-MAILS N'OUVRE PLUS LE PORTAIL STRIPE PENDANT 45 JOURS »
//  (17 déc., lot securite-serveur, S3-1 de l'audit serveur du 17 déc.)
//
//  Le lien signé des e-mails de cycle (`/api/compte?mode=stripe-lien&j=…`) ouvre
//  SANS session une page Stripe. Pour « portail » (carte, résiliation, factures du
//  client), c'était un jeton au porteur valable 45 jours.
//
//  L1. Un lien « portail » neuf mène au portail dans les 72 h, plus après (page
//      Abonnement de l'app : la session y fait le reste).
//  L2. Un lien « portail » à 45 jours, bien signé (fabriqué comme avant le 17 déc.),
//      n'est plus servi.
//  L3. « facture » et « payer » : la page de facture Stripe (45 jours) ; leur repli
//      (Stripe injoignable, facture d'un autre client) mène à la page Abonnement,
//      jamais au portail.
//  Exécute api/_lib/cycle-mails.js (import réel), Stripe doublé.
//  Mutation : --mutation=duree  la durée du portail revient à 45 jours ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };

async function charger() {
  const src = path.join(RACINE, 'api/_lib/cycle-mails.js');
  if (MUT !== 'duree') return import(pathToFileURL(src).href);
  // La mutation : une copie du module, à côté (mêmes imports relatifs), durée du portail à 45 jours.
  const t = fs.readFileSync(src, 'utf8');
  const m = 'export const VALIDITE_PORTAIL_HEURES = 72;';
  if (!t.includes(m)) { console.error('mutation : texte introuvable'); process.exit(2); }
  const copie = path.join(RACINE, 'api/_lib', `.mut-cycle-${process.pid}.mjs`);
  fs.writeFileSync(copie, t.replace(m, 'export const VALIDITE_PORTAIL_HEURES = 45 * 24;'));
  try { return await import(pathToFileURL(copie).href); } finally { fs.unlinkSync(copie); }
}

(async () => {
  const CY = await charger();
  const SERVICE = 'cle-de-service-banc';
  const A = '11111111-2222-3333-4444-555555555555';
  const T0 = Date.UTC(2026, 11, 17, 10), H = 3600e3, J = 24 * H;
  const lire = async () => ({ client_stripe: 'cus_a' });
  const appels = [];
  const stripe = (ok = true) => async (m, chemin) => {
    appels.push(chemin);
    if (!ok) return { ok: false, status: 503, data: {} };
    if (/^billing_portal/.test(chemin)) return { ok: true, data: { url: 'https://billing.stripe.com/p/session/cus_a' } };
    if (/^invoices\//.test(chemin)) return { ok: true, data: { customer: 'cus_autre', hosted_invoice_url: 'https://invoice.stripe.com/i/x' } };
    if (chemin === 'invoices') return { ok: false, data: {} };
    return { ok: false, data: {} };
  };
  const go = (jeton, maintenant, ok = true) => CY.routeStripeLien({ jeton, maintenant, service: SERVICE, lireLigne: lire, stripe: stripe(ok), pret: true });
  const ABO = /tab=settings|abonnement/i;

  console.log('── L1. « portail » : 72 h, puis la page Abonnement');
  const j = CY.jetonStripe(A, 'portail', { maintenant: T0, service: SERVICE });
  dit(!!j, 'jeton fabriqué');
  const r1 = await go(j, T0 + 2 * H);
  dit(/^https:\/\/billing\.stripe\.com\//.test(r1.location), 'dans les 72 h : le portail Stripe de CE client', r1.location);
  const r2 = await go(j, T0 + 73 * H);
  dit(!/stripe\.com/.test(r2.location) && ABO.test(r2.location), 'après 72 h : la page Abonnement (session exigée), plus le portail', r2.location);
  const r3 = await go(j, T0 + 10 * J);
  dit(!/stripe\.com/.test(r3.location), 'après 10 jours : jamais le portail', r3.location);

  console.log('── L2. Un lien « portail » à 45 jours (d\'avant le 17 déc.) n\'est plus servi');
  // Fabriqué exactement comme le faisait le module (même clé dérivée, même signature), expiration à +45 jours.
  const k = crypto.createHmac('sha256', SERVICE).update('vrm-lien-stripe-v1').digest();
  const exp = Math.floor((T0 + 45 * J) / 1000).toString(36);
  const corps = `${A}.portail.-.${exp}`;
  const sig = crypto.createHmac('sha256', k).update(corps).digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, 32);
  const ancien = `${corps}.${sig}`;
  const lu = CY.lireJetonStripe(ancien, { maintenant: T0 + J, service: SERVICE });
  dit(lu && lu.expire === true, 'signature juste mais durée de 45 jours ⇒ périmé', JSON.stringify(lu));
  const r4 = await go(ancien, T0 + J);
  dit(!/stripe\.com/.test(r4.location), 'servi : la page Abonnement, pas le portail', r4.location);

  console.log('── L3. « facture » / « payer » : jamais de repli vers le portail');
  const jf = CY.jetonStripe(A, 'facture', { ref: 'in_abcdef123', maintenant: T0, service: SERVICE });
  appels.length = 0;
  const r5 = await go(jf, T0 + 20 * J);
  dit(!/billing\.stripe\.com/.test(r5.location) && !appels.some((c) => /billing_portal/.test(c)), 'facture d\'un autre client : pas de portail ouvert', `${r5.location} · ${appels.join(',')}`);
  const jp = CY.jetonStripe(A, 'payer', { maintenant: T0, service: SERVICE });
  appels.length = 0;
  const r6 = await go(jp, T0 + 20 * J, false);
  dit(!/billing\.stripe\.com/.test(r6.location) && !appels.some((c) => /billing_portal/.test(c)), 'Stripe injoignable : la page Abonnement, pas de portail', `${r6.location} · ${appels.join(',')}`);
  dit(CY.lireJetonStripe(jf, { maintenant: T0 + 44 * J, service: SERVICE }) && !CY.lireJetonStripe(jf, { maintenant: T0 + 44 * J, service: SERVICE }).expire, 'un lien de facture reste valable 45 jours (page hébergée par Stripe)');

  console.log(`\n${ko ? '❌' : '✅'} ${n - ko}/${n}${MUT ? ` (mutation ${MUT})` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
