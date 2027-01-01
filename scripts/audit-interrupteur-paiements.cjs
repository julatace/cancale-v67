// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'INTERRUPTEUR DE LA CAISSE (1er janv. 2027)      node scripts/audit-interrupteur-paiements.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Julien : le paiement reste fermé tant qu'il n'a pas écrit « ouvre les paiements ». Tout le reste est PRÊT dans ce monde (clé
// Stripe réelle, mentions, prix conformes) : c'est l'état mesuré en production, où un visiteur pouvait payer.
//   I1 la règle : seul '1' ouvre ;            I2 fermé, un visiteur et un client : aucun appel à Stripe, rien écrit, rien promis ;
//   I3 ouvert : tout repart comme avant ;      I4 refermé avec un ABONNÉ : portail, résilier, reprendre, factures, webhook marchent ;
//   I5 les e-mails qui vendent (passage et file) ne partent pas, ceux d'un abonné partent ;
//   I6 le propriétaire voit que c'est CET interrupteur, et le geste ; I7 l'app et l'extension publiée suivent.
// Le VRAI api/compte.js, dans un monde simulé. Aucune donnée réelle, aucun appel réel.
'use strict';
const path = require('path'), fs = require('fs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const C = 'api/compte.js', G = 'if (!paiementsOuverts()) return repondre(res, 503, REFUS_PAIEMENTS_FERMES);';
if (process.argv.includes('--prouve')) {
  const { prouver } = require('./_mutations-audit.cjs');
  const offre = (nom) => [[C, `async function ${nom}({ brut = false } = {}) {\n  if (!brut && !paiementsOuverts()) return OFFRE_FERMEE;`, `async function ${nom}({ brut = false } = {}) {`]];
  prouver(__filename, path.join(__dirname, '..'), {
    'ouvert par défaut': [['api/_lib/ouverture-paiements.js', "|| '').trim() === '1';", "|| '1').trim() === '1';"]],
    'toute valeur ouvre': [['api/_lib/ouverture-paiements.js', "|| '').trim() === '1';", "|| '').trim() !== '';"]],
    'le paiement oublie l’interrupteur': [[C, `  ${G}\n  // (21 déc.) Une offre`, '  // (21 déc.) Une offre']],
    'l’offre Starter reste ouverte': offre('offreExtension'), 'l’offre Pro reste ouverte': offre('offrePro'), 'l’offre Elite reste ouverte': offre('offreIllimite'),
    'l’annuel reste ouvert': [[C, 'async function offreAnnuelle(plan, { brut = false } = {}) {\n  if (!brut && !paiementsOuverts()) return OFFRE_FERMEE;', 'async function offreAnnuelle(plan, { brut = false } = {}) {']],
    'la page publique dit « ouvert »': [[C, 'if (!paiementsOuverts() || !stripePret()) return false;', 'return true;']],
    'la remise de lancement reste annoncée (public)': [[C, 'const l = paiementsOuverts() && stripePret()', 'const l = stripePret()']],
    'la remise de lancement reste annoncée (app)': [[C, 'const lancement = caisse && stripePret()', 'const lancement = stripePret()']],
    'le prix de l’offre encore lu': [[C, 'caisse || acc.proprietaire ? lirePrix() : null', 'lirePrix()']],
    'l’essai encore annoncé': [[C, 'const essaiDispo = !caisse ? false : acc.voirComme', 'const essaiDispo = acc.voirComme']],
    'l’essai sans carte s’ouvre': [['api/_lib/offres-serveur.js', `  ${G}\n`, '']],
    'l’essai du dessus s’ouvre': [['api/_lib/montee-offre.js', `  ${G}`, '  ']],
    'le changement d’offre prélève': [[C, `if (!garder && !paiementsOuverts())`, 'if (false)']],
    '« Garder mon offre » bloqué': [[C, `if (!garder && !paiementsOuverts())`, 'if (!paiementsOuverts())']],
    'le portail propose encore les offres': [[C, "  if (!paiementsOuverts()) return assurerConfigurationPortail({ sansOffres: true,", "  if (false) return assurerConfigurationPortail({ sansOffres: true,"]],
    'le portail fermé aussi': [[C, "  if (!stripePret()) return repondre(res, 503, { erreur: 'stripe', message: \"Le paiement n'est pas encore branché.\" });\n  const ligne = await ligneDe(req);", `  ${G}\n  const ligne = await ligneDe(req);`]],
    'les e-mails promettent l’essai': [['api/_lib/inscrits-mails.js', '  if (!paiementsOuverts()) return false;', '  ']],
    'un e-mail qui vend part au passage': [['api/_lib/cycle-mails.js', "  if (!mailPermis(type)) return 'paiements fermés';", '  ']],
    'un e-mail qui vend part de la file': [['api/_lib/mails-file.js', '!mailPermis(x.nature, env) || ', '']],
    'le reçu d’un abonné bloqué': [['api/_lib/ouverture-paiements.js', "new Set(['ins-j3',", "new Set(['recu', 'ins-j3',"]],
    'l’extension publiée croit la caisse ouverte': [[C, 'prixConforme: caisse ? conforme : false,', 'prixConforme: conforme,']],
    'le propriétaire ne voit pas l’interrupteur': [['api/_lib/ouverture-paiements.js', "caisse: { etat: e(caisse === true), variable: VARIABLE_PAIEMENTS },", "caisse: { etat: 'ok', variable: VARIABLE_PAIEMENTS },"]],
    '« prêt » malgré la caisse': [['api/_lib/ouverture-paiements.js', "'secret', 'webhook', 'caisse'];", "'secret', 'webhook'];"]],
    'serveur muet = ouvert': [['src/ouverturePaiements.js', "etat: e('caisse'),", "etat: 'ok',"]],
    'la carte Mon compte accuse l’offre Pro': [['src/ecrans/Reglages.jsx', "caisseFermee ? { k: 'caisse',", "false ? { k: 'caisse',"]],
    'le refus sans traduction': [['src/abonnement/messageServeur.js', "'bientot', 'ferme']", "'bientot']"]],
  }, ['public/legal', 'public/llms.txt', 'vinted-sync-extension/background.js']);
  return;
}
const { creerMonde, appeler, livrer, brancherEnv, remplirMentions } = require('./_monde-paiement.cjs');
const { completerMonde } = require('./_monde-offres.cjs');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')); } };
const imp = (f) => import('file://' + path.join(R, f));
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const V = 'VRM_PAIEMENTS_OUVERTS';
const MESSAGE = "Le paiement n'est pas encore ouvert : VRM reste gratuit pour l'instant, rien n'a été prélevé.";

(async () => {
  const M = creerMonde({ obligatoire: false }); completerMonde(M);
  brancherEnv(M, { STRIPE_SECRET_KEY: 'sk_live_monde' });
  // La production mesurée : les coupons du lancement existent aussi.
  M.stripe.coupons = Object.fromEntries([['vrm_premiers_vie', 30, 'forever'], ['vrm_lancement_vie', 10, 'forever'], ['vrm_bienvenue_mois', 10, 'once']].map(([id, p, d]) => [id, { id, object: 'coupon', valid: true, percent_off: p, amount_off: null, duration: d, duration_in_months: null }]));
  for (const [k, c, iv] of [['vrm_extension_annuel', 9999], ['vrm_toutes_annuel', 19999], ['vrm_illimite_annuel', 24999]].map(([a, b]) => [a, b, 'year'])) M.stripe.prix.push({ id: 'price_' + k, object: 'price', active: true, lookup_key: k, unit_amount: c, currency: 'eur', recurring: { interval: iv, interval_count: 1 } });
  const ecrits = [];
  global.fetch = (u, o = {}) => { const m = o.method || 'GET'; if (/\/rest\/v1\/(?!rpc\/vrm_acces)/.test(String(u)) && m !== 'GET') ecrits.push(m + ' ' + String(u).split('/rest/v1/')[1]);
    if (/\/rest\/v1\/offre_lancement/.test(String(u))) return Promise.resolve(new Response('[]', { status: 200, headers: { 'content-type': 'application/json', 'content-range': '*/0' } }));
    return M.fetch(u, o); };
  const restaurer = await remplirMentions(R);
  let compte, regle;
  try { compte = (await imp('api/compte.js')).default; regle = await imp('api/_lib/ouverture-paiements.js'); } catch (e) { dit(false, 'le serveur se charge', e.message); return fin(); }
  const P = M.ajouterUtilisateur(9, 'proprio@exemple.test'), A = M.ajouterUtilisateur(1, 'visiteuse@exemple.test'), B = M.ajouterUtilisateur(2, 'abonne@exemple.test');
  const debit = await imp('api/_lib/debit-vendeur.js');   // le plafond de débit d'un compte n'est pas le sujet
  const ouvrir = (v) => { if (v === undefined) delete process.env[V]; else process.env[V] = v; };
  const stripe = () => M.appels.filter((x) => x.u.startsWith('https://api.stripe.com/')).map((x) => x.m + ' ' + x.u.slice(26, 90));
  const jouer = async (mode, { qui = A, method = 'POST', corps = null, query = {} } = {}) => { M.appels.length = 0; ecrits.length = 0; debit._viderDebits();
    const r = await appeler(compte, { method, mode, corps, query, headers: qui ? { authorization: 'Bearer ' + qui.jeton } : {} }); return { code: r.code, j: r.corps || {}, stripe: stripe(), ecrits: [...ecrits] }; };
  const payer = { cgv: true, accesImmediat: true, risques: true, plateforme: 'vinted' };

  console.log('── I1 · la règle');
  await essaie('I1', async () => {
    dit(regle.paiementsOuverts({}) === false && regle.paiementsOuverts({ [V]: '' }) === false, 'absent ou vide ⇒ fermé');
    dit(['0', 'true', 'oui', '11', 'non'].every((v) => regle.paiementsOuverts({ [V]: v }) === false), 'toute autre valeur ⇒ fermé');
    dit(regle.paiementsOuverts({ [V]: '1' }) === true, "'1' ⇒ ouvert");
  });

  for (const v of [undefined, 'true']) {
    ouvrir(v); const q = v === undefined ? 'absent' : `= « ${v} »`;
    console.log(`── I2 · interrupteur ${q} : rien ne se vend`);
    await essaie('I2', async () => {
      let r = await jouer('places-lancement', { qui: null, method: 'GET' });
      dit(r.j.paiementOuvert === false && r.j.lancement === null, 'page publique : `paiementOuvert: false`, aucune remise annoncée', r.j);
      dit(!r.stripe.length, '  aucun appel à Stripe', r.stripe);
      r = await jouer('abonnement', { method: 'GET' });
      const o = r.j.offres || {};
      dit(r.code === 200 && ['extension', 'pro', 'illimite'].every((k) => o[k] && o[k].ouvert === false && o[k].texte === null && (!o[k].annuel || o[k].annuel.ouvert !== true)), 'client : aucune offre ouverte, ni au mois ni à l’année', o);
      dit(r.j.paiementsOuverts === false && r.j.prixConforme === false && r.j.essaiDispo === false && r.j.lancement === null && r.j.remisePremierMois === null && r.j.prixGarantiNouveau === null, '  ni essai, ni remise, ni garantie annoncés', { p: r.j.prixConforme, e: r.j.essaiDispo, l: r.j.lancement, r: r.j.remisePremierMois, g: r.j.prixGarantiNouveau });
      dit(!r.stripe.length, '  aucun appel à Stripe', r.stripe);
      for (const plan of ['extension', 'pro', 'illimite']) for (const intervalle of ['mensuel', 'annuel']) {
        r = await jouer('checkout', { corps: { ...payer, plan, intervalle } });
        dit(r.code === 503 && r.j.erreur === 'ferme' && r.j.message === MESSAGE && !r.stripe.length && !r.ecrits.length, `payer ${plan} (${intervalle}) : refusé, dit, aucun appel à Stripe, rien écrit`, r);
      }
      r = await jouer('essai-sans-carte', { corps: { plan: 'pro', plateforme: 'vinted' } });
      dit(r.code === 503 && r.j.raison === 'ferme' && r.j.message === MESSAGE && !r.ecrits.length && !Object.keys(M.x.essais).length && !Object.keys(M.base.essais).length, 'essai sans carte : refusé, son seul essai n’est pas brûlé', r);
      r = await jouer('essai-dessus', { corps: { plan: 'pro' } });
      dit(r.code === 503 && r.j.raison === 'ferme' && !r.ecrits.length, 'essai du dessus : refusé, rien écrit', r);
      r = await jouer('changer-plan', { corps: { ...payer, plan: 'illimite' } });
      dit(r.code === 503 && r.j.erreur === 'ferme' && !r.stripe.length, 'changer d’offre : refusé, aucun appel à Stripe', r);
      dit(!Object.keys(M.stripe.sessions).length && !Object.keys(M.stripe.clients).length, 'aucune session de paiement, aucun client créé chez Stripe');
    });
  }

  console.log("── I3 · interrupteur = '1' : comme avant");
  ouvrir('1'); let subId = '';
  await essaie('I3', async () => {
    let r = await jouer('places-lancement', { qui: null, method: 'GET' });
    dit(r.j.paiementOuvert === true && r.j.lancement && r.j.lancement.premiers.restantes === 20, 'page publique : ouvert, les places du lancement dites', r.j);
    r = await jouer('abonnement', { method: 'GET' });
    dit(r.j.offres.extension.ouvert && r.j.offres.pro.ouvert && r.j.offres.pro.annuel.ouvert === true && r.j.prixConforme === true && r.j.paiementsOuverts === true && r.j.essaiDispo === true && r.j.lancement, 'client : offres, année, essai et remise reviennent', { o: r.j.offres, e: r.j.essaiDispo });
    r = await jouer('essai-sans-carte', { corps: { plan: 'pro', plateforme: 'vinted' } });
    dit(r.code === 200 && M.x.essais[A.id] && M.x.essais[A.id].plan === 'pro', 'essai sans carte : commencé (il n’avait pas été brûlé)', r.j);
    r = await jouer('checkout', { qui: B, corps: { ...payer, plan: 'extension' } });
    const sid = Object.keys(M.stripe.sessions)[0];
    dit(r.code === 200 && /^https:\/\/checkout\.stripe\.com\//.test(r.j.url || '') && !!sid, 'payer : la page de Stripe s’ouvre', r.j);
    const p = M.payer(sid); subId = p.sub; await livrer(compte, M, p.evenements);
    dit(M.base.abonnements[B.id] && M.base.abonnements[B.id].statut === 'active', '  payé : l’abonnement est rangé');
  });

  console.log('── I4 · refermé, avec un abonné');
  ouvrir(undefined);
  await essaie('I4', async () => {
    let r = await jouer('abonnement', { qui: B, method: 'GET' });
    dit(r.code === 200 && r.j.actif === true && r.j.statut === 'active' && r.j.peutGerer === true && !!r.j.prixAbonnement, 'son abonnement est toujours lu, avec SON prix', { a: r.j.actif, p: r.j.prixAbonnement });
    dit(r.stripe.every((x) => !/prices|coupons/.test(x)), '  aucun prix à vendre n’est lu', r.stripe);
    r = await jouer('checkout', { qui: B, corps: { ...payer, plan: 'pro' } });
    dit(r.code === 409 && r.j.erreur === 'deja', '  payer encore : « déjà abonné », pas « fermé »', r.j);
    const configs = [];
    const f0 = global.fetch;
    global.fetch = (u, o = {}) => { if (/billing_portal\/configurations/.test(String(u))) { if ((o.method || 'GET') === 'GET') return Promise.resolve(new Response('{"data":[]}', { status: 200, headers: { 'content-type': 'application/json' } })); configs.push(new URLSearchParams(o.body)); return Promise.resolve(new Response('{"id":"bpc_monde"}', { status: 200, headers: { 'content-type': 'application/json' } })); } return f0(u, o); };
    r = await jouer('portail', { qui: B }); global.fetch = f0;
    dit(r.code === 200 && /^https:\/\/billing\.stripe\.com\//.test(r.j.url || ''), 'portail : ouvert (carte, factures, résilier)', r.j);
    const c = configs[0];
    dit(!!c && c.get('features[subscription_update][enabled]') === 'false' && c.get('features[subscription_cancel][enabled]') === 'true' && c.get('features[payment_method_update][enabled]') === 'true' && c.get('features[invoice_history][enabled]') === 'true', '  sans changement d’offre, avec le reste', c && c.toString());
    r = await jouer('changer-plan', { qui: B, corps: { ...payer, plan: 'pro' } });
    dit(r.code === 503 && r.j.erreur === 'ferme' && !r.stripe.some((x) => x.startsWith('POST')), 'monter d’offre : refusé, rien n’est prélevé', r);
    r = await jouer('changer-plan', { qui: B, corps: { plan: 'extension', garder: true } });
    dit(r.code === 200 && r.j.ok === true, '« Garder mon offre » : permis', r.j);
    r = await jouer('factures', { qui: B, method: 'GET' }); dit(r.code === 200, 'factures : lues', r.j);
    r = await jouer('resilier', { qui: B }); dit(r.code === 200 && M.stripe.subs[subId].cancel_at_period_end === true, 'résilier : fait', r.j);
    r = await jouer('resilier', { qui: B, corps: { reprendre: true }, query: { reprendre: '1' } });
    const w = await livrer(compte, M, M.finPeriode(subId));
    dit(w.every((x) => x.code === 200) && M.base.abonnements[B.id].statut === 'canceled', 'webhook : la fin de l’abonnement est rangée', M.base.abonnements[B.id] && M.base.abonnements[B.id].statut);
    const src = lire('api/compte.js');
    for (const [mode, f] of [['pause', 'api/_lib/pause-abonnement.js'], ['retractation', 'api/_lib/retractation.js']]) dit(new RegExp(`mode === '${mode}'`).test(src) && (!fs.existsSync(path.join(R, f)) || !/paiementsOuverts/.test(lire(f))), `${mode} : ne dépend pas de l’interrupteur`);
  });

  console.log('── I5 · les e-mails');
  await essaie('I5', async () => {
    const ins = await imp('api/_lib/inscrits-mails.js'), cyc = await imp('api/_lib/cycle-mails.js'), file = await imp('api/_lib/mails-file.js');
    M.appels.length = 0;
    dit((await ins.offreOuverteReelle()) === false && !stripe().length, 'inscrits : « offre ouverte » = non, sans appel à Stripe');
    const poses = []; const deps = { cfg: { pret: true }, service: 'sb_secret_monde_de_banc', lireChoix: async () => ({}), adresse: async () => ({ etat: 'ok', email: 'a@exemple.test', langue: 'fr' }), lireEnvois: async () => ({}),
      enfiler: async (o, x) => { poses.push('file ' + x.nature); return 'en file'; }, reserver: async () => { poses.push('reserve'); return { reserve: true }; }, conclure: async () => {}, envoyer: async () => { poses.push('part'); return { issue: 'envoye' }; } };
    const vars = { date: Date.now(), montant: 999, offre: 'Starter', ref: 'in_monde123456', semaine: { ventes: 3 } };
    for (const t of regle.MAILS_QUI_VENDENT) { const i = await cyc.envoyerCycle({ owner: A.id, type: t, cle: t + ':1', vars, deps }); dit(i === 'paiements fermés' && !poses.length, `« ${t} » : ne part pas, rien réservé`, { i, poses }); poses.length = 0; }
    // Aucun modèle qui mène aux offres ou à l'essai n'échappe à la liste (les mots du bouton le disent).
    const src = lire('api/_lib/cycle-mails.js');
    const vendeurs = [...src.matchAll(/^ {2}'?([a-z0-9-]+)'?: \{ k: '[^']+', bouton: '(c\.essai|c\.offres|c\.reprendre)'/gm)].map((x) => x[1]);
    dit(vendeurs.length >= 7 && vendeurs.every((t) => regle.MAILS_QUI_VENDENT.has(t)), 'chaque modèle au bouton « essai / offres / reprendre » est dans la liste', vendeurs.filter((t) => !regle.MAILS_QUI_VENDENT.has(t)));
    const i = await cyc.envoyerCycle({ owner: A.id, type: 'recu', cle: 'paye:in_1', vars, deps });
    dit(i === 'envoye', 'le reçu d’un abonné part toujours', i);
    const envoyes = []; let restes = null;
    const it = (cle, nature) => ({ cle, nature, sujet: nature, texte: nature, html: nature, desinscription: 'https://vrm.center/x', depuis: Date.now() });
    const dF = { cfg: { pret: true }, listerFiles: async () => [{ owner: A.id }], lireFile: async () => ({ items: [it('a', 'ins-j7'), it('b', 'ins-j14')] }), lireChoix: async () => ({}), adresse: async () => ({ etat: 'ok', email: 'a@exemple.test', langue: 'fr' }),
      modifier: async (id, dec) => { const d = /^mails_file_/.test(id) ? { items: [it('a', 'ins-j7'), it('b', 'ins-j14')] } : null; const x = dec(d); if (/^mails_file_/.test(id) && x && x.data) restes = (x.data.items || []).map((y) => y.cle); return { valeur: x && x.valeur !== undefined ? x.valeur : { ok: true } }; },
      reserverRegistre: async () => ({ reserve: true }), conclureRegistre: async () => {}, desinscription: () => 'https://vrm.center/x', envoyer: async (m) => { envoyes.push(m.texte + ' ' + m.sujet); return { issue: 'envoye' }; } };
    await file.passageFile({ deps: dF, toutesHeures: true });
    dit(envoyes.length === 1 && /ins-j14/.test(envoyes[0]) && !/ins-j7/.test(envoyes[0]), 'la file : un e-mail entré avant la fermeture et qui vend ne part plus, l’autre part', envoyes);
    dit(Array.isArray(restes) && !restes.includes('a'), '  il est retiré de la file', restes);
    ouvrir('1'); poses.length = 0;
    const o = await cyc.envoyerCycle({ owner: A.id, type: 'ins-j7', cle: 'ins-j7:1', vars, deps }); dit(o === 'en-file', "  '1' ⇒ il part de nouveau", o);
    dit((await ins.offreOuverteReelle()) === true, "  '1' ⇒ « offre ouverte » = oui"); ouvrir(undefined);
  });

  console.log('── I6 · le propriétaire');
  await essaie('I6', async () => {
    const r = await jouer('abonnement', { qui: P, method: 'GET' }); const e = r.j.ouverture && r.j.ouverture.etapes;
    dit(e && e.caisse.etat === 'manque' && e.caisse.variable === V && ['mentions', 'cle', 'prixPro', 'prixExtension', 'prixIllimite', 'secret', 'webhook', 'modeReel'].every((k) => e[k].etat === 'ok'), 'tout est prêt, et c’est l’interrupteur qui ferme', e);
    dit(r.j.ouverture.ouvertTest === false && r.j.ouverture.ouvertClients === false, '  ni « prêt », ni « ouvert »');
    const app = await imp('src/ouverturePaiements.js'), cgv = lire('public/legal/cgv.html');
    const a = app.etapesPaiement({ serveur: r.j.ouverture, cgv, proAccueil: true }), x = a.liste.find((y) => y.cle === 'caisse');
    dit(a.ouvertClients === false && a.ok === a.total - 1 && x && x.etat === 'manque' && /ouvre les paiements/.test(x.geste) && x.ou.includes(V) && /Vercel/.test(x.ou) && /valeur 1/.test(x.ou) && /Redeploy/.test(x.ou), 'Administration : une seule ligne « à faire », avec le geste exact', x);
    const s = JSON.parse(JSON.stringify(r.j.ouverture)); delete s.etapes.caisse; s.ouvertClients = true;
    dit(app.etapesPaiement({ serveur: s, cgv, proAccueil: true }).liste.find((y) => y.cle === 'caisse').etat === 'pas-su', '  un serveur qui ne le dit pas ⇒ « pas su », jamais ✓');
    ouvrir('1'); const o = await jouer('abonnement', { qui: P, method: 'GET' }); ouvrir(undefined);
    dit(o.j.ouverture.etapes.caisse.etat === 'ok' && o.j.ouverture.ouvertClients === true, "  '1' ⇒ ✓ et « ouvert aux clients »", o.j.ouverture);
    const reg = lire('src/ecrans/Reglages.jsx');
    dit(/caisseFermee \? \{ k: 'caisse', l: <>\{tr\('plateformes\.proprio\.caisse'\)\}[^\n]*tr\('op\.caisse\.geste'\)[^\n]* : e\.offres/.test(reg) && /data-caisse-fermee/.test(reg), 'carte « Mon compte » : l’étape est la caisse, pas « Ouvrir l’offre Pro »');
  });

  console.log('── I7 · l’app et l’extension publiée');
  await essaie('I7', async () => {
    const r = await jouer('abonnement', { method: 'GET' });
    const bg = lire('vinted-sync-extension/background.js'), m = /paiementOuvert: (j\.configure[^\n]*?),\n/.exec(bg);
    dit(!!m && new Function('j', 'return ' + m[1])(r.j) === false, 'panneau de l’extension (sa propre règle, sur la vraie réponse) : paiement fermé', m && m[1]);
    dit(/'ferme'/.test((/CODES_TRADUITS = [\s\S]*?\]\)/.exec(lire('src/abonnement/messageServeur.js')) || [''])[0]), 'le refus est traduit par son code');
    for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = ['abonnementRevue29', 'plateformes', 'offres2025'].map((f) => lire(`src/i18n/langues/${l}/${f}.js`)).join('\n');
      dit(['ab29.err.ferme', 'plateformes.proprio.caisse', 'plateformes.proprio.caisseFermee', 'op.caisse.titre', 'op.caisse.geste', 'op.caisse.ou'].every((k) => t.includes(`"${k}": "`)), `textes présents en ${l}`); }
    dit(!/Essai gratuit, sans engagement/.test(lire('public/llms.txt')), '/llms.txt ne promet pas l’essai comme déjà disponible');
  });
  restaurer(); fin();
  function fin() { console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0); }
})();
