// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE WEBHOOK STRIPE : CHAQUE ÉVÉNEMENT TRAITÉ EST DANS LA LISTE À COCHER
//        node scripts/audit-webhook-evenements.cjs [--mutation]
//  (18 déc., revue de lancement n°4) Le code traitait 12 événements ; l'écran « Ouvrir les paiements », le guide de
//  Julien et docs/ouvrir-aux-clients.md n'en demandaient que 5 (ou 4). Julien suivait le guide ⇒ ni e-mail « paiement
//  refusé », ni annulation de commission après un remboursement, et l'écran restait vert.
//   W1 chaque `type === '…'` du VRAI webhook() d'api/compte.js, chaque `customer.subscription.*` qu'il range, et
//      chaque événement d'EVENEMENTS_ANNULATION est dans EVENEMENTS_WEBHOOK (api/_lib/ouverture-paiements.js) ;
//   W2 une seule source : api/compte.js IMPORTE EVENEMENTS_ANNULATION, il ne la recopie pas ;
//   W3 l'écran : un point Stripe qui n'a que les 5 anciens événements est « manque » et NOMME les autres
//      (lireWebhooksStripe exécutée) ; le texte de l'app ne fige aucun nombre (« 5 événements ») ;
//   W4 docs/ouvrir-aux-clients.md et le guide de Julien recopient la liste EN ENTIER entre leurs balises
//      `<!-- evenements-webhook -->`, rien de plus, et ne disent plus « les invoice.* sont ignorés ».
//  --mutation : chaque règle rougit sur une copie affaiblie (rien n'est écrit dans le dépôt).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const lire = (rel) => { try { return fs.readFileSync(path.join(R, rel), 'utf8'); } catch (_) { return ''; } };
const GUIDE = 'docs/passation/2026-11-12-guide-paiement-julien.md';
const ANCIENS = ['checkout.session.completed', 'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted', 'invoice.paid'];

function etat() {
  return {
    ouverture: lire('api/_lib/ouverture-paiements.js'),
    compte: lire('api/compte.js'),
    app: lire('src/ouverturePaiements.js'),
    doc: lire('docs/ouvrir-aux-clients.md'),
    guide: lire(GUIDE),
  };
}

let n = 0;
async function charger(src) {
  // Le module n'importe rien : une copie dans un dossier jetable se charge telle quelle (affaiblie ou non).
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-webhook-ev-'));
  const f = path.join(d, `ouverture-${n++}.mjs`);
  fs.writeFileSync(f, src);
  try { return await import('file://' + f); } finally { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} }
}

const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

function traitesParWebhook(compte, annulation) {
  const c = sansCommentaires(compte);
  const i = c.indexOf('async function webhook(');
  if (i < 0) return null;
  const corps = c.slice(i, c.indexOf('\n}\n', i));
  const t = new Set([...corps.matchAll(/\btype\s*===\s*'([a-z_.]+)'/g)].map((m) => m[1]));
  if (/type\.startsWith\('customer\.subscription\.'\)/.test(corps)) ['customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted'].forEach((x) => t.add(x));
  if (/EVENEMENTS_ANNULATION\.includes\(type\)/.test(corps)) (annulation || []).forEach((x) => t.add(x));
  return [...t];
}

function listeDoc(md) {
  const a = md.indexOf('<!-- evenements-webhook'), b = md.indexOf('<!-- /evenements-webhook -->');
  if (a < 0 || b < a) return null;
  return [...md.slice(a, b).replace(/^<!--[^\n]*-->/, '').matchAll(/`([a-z_]+\.[a-z_.]+)`/g)].map((m) => m[1]);
}

async function juger(x, bavard = true) {
  let ko = 0;
  const dit = (bon, quoi, detail) => { if (!bon) ko++; if (bavard) console.log(`  ${bon ? '✅' : '❌'} ${quoi}${!bon && detail ? ' — ' + detail : ''}`); };
  let M = null;
  try { M = await charger(x.ouverture); } catch (e) { dit(false, 'api/_lib/ouverture-paiements.js se charge', e.message); return ko; }
  const liste = Array.isArray(M.EVENEMENTS_WEBHOOK) ? M.EVENEMENTS_WEBHOOK.map(String) : [];
  const annulation = Array.isArray(M.EVENEMENTS_ANNULATION) ? M.EVENEMENTS_ANNULATION.map(String) : null;
  dit(annulation && annulation.length > 0, 'EVENEMENTS_ANNULATION vit dans api/_lib/ouverture-paiements.js (la source)');

  // W1
  const traites = traitesParWebhook(x.compte, annulation);
  dit(Array.isArray(traites) && traites.length >= 10, `W1 webhook() d'api/compte.js lu : ${traites ? traites.length : 0} événements traités`, traites ? traites.join(', ') : 'fonction introuvable');
  const absents = (traites || []).filter((e) => !liste.includes(e));
  dit(!absents.length, 'W1 chaque événement traité est dans EVENEMENTS_WEBHOOK (la liste à cocher chez Stripe)', 'manquent : ' + absents.join(', '));

  // W2
  const c = sansCommentaires(x.compte);
  dit(!/(?:const|let|var)\s+EVENEMENTS_ANNULATION\s*=/.test(c) && /import\s*\{[^}]*\bEVENEMENTS_ANNULATION\b[^}]*\}\s*from\s*'\.\/_lib\/ouverture-paiements\.js'/.test(c),
    'W2 api/compte.js importe EVENEMENTS_ANNULATION (aucune copie à part)');

  // W3 — exécuté : le point « des 5 anciens » chez Stripe.
  let lu = null;
  try {
    lu = await M.lireWebhooksStripe(async () => ({ ok: true, data: { data: [{ id: 'we_x', url: 'https://vrm.center/api/stripe-webhook', status: 'enabled', enabled_events: ANCIENS }] } }));
  } catch (e) { lu = { erreur: e.message }; }
  const doitManquer = liste.filter((e) => !ANCIENS.includes(e));
  dit(lu && lu.etat === 'manque' && Array.isArray(lu.manquants) && doitManquer.length > 0 && doitManquer.every((e) => lu.manquants.includes(e)),
    'W3 un webhook réglé avec les 5 anciens événements est « manque », et chaque oublié est NOMMÉ', JSON.stringify(lu));
  let complet = null;
  try { complet = await M.lireWebhooksStripe(async () => ({ ok: true, data: { data: [{ id: 'we_y', url: 'https://vrm.center/api/stripe-webhook', status: 'enabled', enabled_events: traites || [] }] } })); } catch (_) {}
  dit(complet && complet.etat === 'ok', 'W3 un webhook réglé avec exactement les événements traités est ✓', JSON.stringify(complet));
  const app = sansCommentaires(x.app);
  dit(!/\d+\s+événements/.test(app) && /s\.webhook\.evenements/.test(app), 'W3 l’app ne fige aucun nombre d’événements : elle lit la liste du serveur');

  // W4
  for (const [nom, md] of [['docs/ouvrir-aux-clients.md', x.doc], [GUIDE, x.guide]]) {
    const d = listeDoc(md);
    const manque = d ? liste.filter((e) => !d.includes(e)) : liste;
    const deTrop = d ? d.filter((e) => !liste.includes(e)) : [];
    dit(d && !manque.length && !deTrop.length, `W4 ${nom} recopie la liste entière`, d ? `manquent : ${manque.join(', ') || '—'} ; de trop : ${deTrop.join(', ') || '—'}` : 'balises <!-- evenements-webhook --> absentes');
    dit(!/invoice\.\*`?\s+sont\s+acquitt/.test(md) && !/exactement ces 5/.test(md), `W4 ${nom} ne dit plus « invoice.* ignorés » ni « ces 5 »`);
  }
  return ko;
}

const MUTATIONS = {
  'invoice.payment_failed oublié': (x) => { x.ouverture = x.ouverture.replace("  'invoice.payment_failed',\n", ''); },
  'annulations hors liste': (x) => { x.ouverture = x.ouverture.replace('  ...EVENEMENTS_ANNULATION,\n', ''); },
  'copie à part dans compte.js': (x) => { x.compte = x.compte.replace('export { EVENEMENTS_ANNULATION };', "export const EVENEMENTS_ANNULATION = ['charge.refunded'];").replace('lireWebhooksStripe, EVENEMENTS_ANNULATION }', 'lireWebhooksStripe }'); },
  'tout événement suffit': (x) => { x.ouverture = x.ouverture.replace('return EVENEMENTS_WEBHOOK.filter((e) => !ev.includes(e));', 'return [];'); },
  'nombre figé dans l’app': (x) => { x.app = x.app.replace("`, ${evts.length} événements`", "', 5 événements'"); },
  'doc à 4 événements': (x) => { x.doc = x.doc.replace(/<!-- evenements-webhook[\s\S]*?<!-- \/evenements-webhook -->/, '<!-- evenements-webhook -->\n`checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`\n<!-- /evenements-webhook -->'); },
  'guide sans les remboursements': (x) => { x.guide = x.guide.replace('`charge.refunded`, ', ''); },
  'nouvel événement traité, liste oubliée': (x) => { x.compte = x.compte.replace("} else if (type === 'invoice.created') {", "} else if (type === 'invoice.finalized') { return repondre(res, 200, {});\n  } else if (type === 'invoice.created') {"); },
};

(async () => {
  console.log('── audit-webhook-evenements');
  const ko = await juger(etat());
  console.log(ko ? `❌ audit-webhook-evenements : ${ko} rouge(s)` : '✅ audit-webhook-evenements : tout est vert');
  if (process.argv.includes('--mutation')) {
    let vues = 0;
    for (const [nom, f] of Object.entries(MUTATIONS)) {
      const x = etat(); const avant = JSON.stringify(x); f(x);
      const change = JSON.stringify(x) !== avant;
      const k = change ? await juger(x, false) : 0;
      console.log(`  ${k ? '✅' : '❌'} mutation « ${nom} » ⇒ ${change ? k + ' rouge(s)' : 'la mutation ne s’applique pas'}`);
      if (k) vues++;
    }
    const toutes = vues === Object.keys(MUTATIONS).length;
    console.log(toutes ? '✅ chaque mutation est vue' : '❌ une mutation passe inaperçue');
    process.exit(ko || !toutes ? 1 : 0);
  }
  process.exit(ko ? 1 : 0);
})();
