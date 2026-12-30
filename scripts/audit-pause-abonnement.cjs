#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LA PAUSE D'ABONNEMENT ET LE PRIX GELÉ, EXÉCUTÉS (23 déc.)
//   node scripts/audit-pause-abonnement.cjs            (les contrôles)
//   node scripts/audit-pause-abonnement.cjs --prouve   (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : pause « Oui, 1 à 3 mois » (proposée en résiliant, rien prélevé, données intactes, VRM comme sans
// abonnement, reprise seule à la date dite, rappel 3 jours avant, « Reprendre maintenant » toujours possible) ; prix gelé
// « Oui » (« ton prix est gelé tant que tu restes abonné », vrai techniquement).
// Exécute le VRAI api/compte.js (`pause`, `reprendre-pause`, `abonnement`, `webhook`, `permis`, `changer-plan`,
// `essai-sans-carte`, `resilier`), api/_lib/pause-abonnement.js (`passagePauses`) et api/_lib/pause-regle.js sur le monde
// simulé de scripts/_monde-paiement.cjs (faux Stripe À ÉTAT, fausse base PostgREST) complété ici de `pause_collection`,
// des métadonnées, de `billing_cycle_anchor` et des remises développées. Aucune vraie clé, aucune donnée réelle.
//   R  la règle pure : dates (31 janv. ⇒ 28 févr.), statut `en_pause` dans la fenêtre seulement, une pause posée à la main
//      chez Stripe n'est pas une pause VRM, montant de la reprise (−30 % à vie gardé, « once » consommé), refus (essai,
//      impayé, annuel, déjà, 6 mois) ;
//   P  la route `pause` : UNE écriture chez Stripe (void, reprise, métadonnées, résiliation prévue annulée) sans article, sans
//      prix, sans remise ; la ligne garde l'accès jusqu'à la fin du mois payé ; une 2e pause, le changement d'offre, 4 mois,
//      sans session, l'abonnement d'un autre : refusés ;
//   W  le webhook du renouvellement range `en_pause` : la base n'ouvre plus (006), le serveur traite en Gratuit (permis 403),
//      aucun essai gratuit, les données d'avant la pause restent nettes (`finAncien` = début) ; à la reprise : `active` ;
//   Q  « Reprendre maintenant » (pendant : la période repart d'aujourd'hui, la pause compte dans les 6 mois) ; « Annuler la
//      pause » (prévue : rien facturé, ne compte pas) ; résilier pendant la pause ;
//   M  le passage du matin rattrape le début et la fin d'une pause (comparer-et-échanger, une lecture ratée n'écrit rien) ;
//   Z  le prix gelé : Julien transfère la clé de recherche à un nouveau prix plus cher — l'abonné garde SON prix (écran,
//      reprise), SON offre (vrm_plan), et aucun geste de VRM (pause, reprise, résiliation, webhook) n'envoie d'article ni de prix.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const RACINE_DEPOT = path.resolve(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : RACINE_DEPOT;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 400) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); } };

const MUTATIONS = [
  ['pause sans fenêtre (en_pause dès la demande)', 'api/_lib/pause-regle.js', '  return Number.isFinite(d) && Number.isFinite(r) && d <= maintenant && maintenant < r;', '  return Number.isFinite(r) && maintenant < r;'],
  ['pause du tableau de bord prise pour une pause VRM', 'api/_lib/pause-regle.js', '  const debut = entier(meta[META_DEBUT]);', '  const debut = entier(meta[META_DEBUT]) || 1;', '  if (!debut || !reprise || reprise <= debut || !PAUSE_MOIS.includes(mois)) return null;', '  if (!reprise) return null;'],
  ['factures gardées (keep_as_draft)', 'api/_lib/pause-regle.js', "    pause_collection: { behavior: 'void', resumes_at: String(plan.reprise) },", "    pause_collection: { behavior: 'keep_as_draft', resumes_at: String(plan.reprise) },"],
  ['reprise le jour du prélèvement (après lui)', 'api/_lib/pause-regle.js', '  const reprise = prelevement - MARGE_REPRISE_MS / 1000;', '  const reprise = prelevement + 3600;'],
  ['jour du mois non ramené (31 janv. ⇒ 3 mars)', 'api/_lib/pause-regle.js', 'Math.min(jourAncre, dernier)', 'jourAncre'],
  ['pause qui commence tout de suite (mois payé perdu)', 'api/_lib/pause-regle.js', '  const debut = finPeriodeSec(sub);\n  if (!debut) return null;\n  const ancre', '  const debut = Math.floor(Date.now() / 1000);\n  if (!debut) return null;\n  const ancre'],
  ['règle des 6 mois retirée', 'api/_lib/pause-regle.js', "  if (der && maintenant < der * 1000 + PAUSE_INTERVALLE_JOURS * JOUR_MS) return", "  if (false) return"],
  ['pause pendant l’essai', 'api/_lib/pause-regle.js', "  if (sub.status === 'trialing') return Object.freeze({ ok: false, raison: 'essai', prochaine: null });", ''],
  ['pause d’une formule annuelle', 'api/_lib/pause-regle.js', "  if (r.intervalle !== 'month' || r.n !== 1) return", "  if (false) return"],
  ['remise à vie oubliée dans le montant', 'api/_lib/pause-regle.js', "    if (Number(c.percent_off) > 0) { const pct", "    if (false) { const pct"],
  ['résiliation prévue gardée', 'api/_lib/pause-regle.js', "    cancel_at_period_end: 'false',\n", ''],
  ['remise envoyée avec la pause', 'api/_lib/pause-regle.js', "    cancel_at_period_end: 'false',\n", "    cancel_at_period_end: 'false', discounts: '',\n"],
  ['reprise sans facture (accès gratuit jusqu’au renouvellement)', 'api/_lib/pause-regle.js', "...(enCours ? { billing_cycle_anchor: 'now', proration_behavior: 'none' } : {})", '...({})'],
  ['annuler une pause prévue la compte dans les 6 mois', 'api/_lib/pause-regle.js', '  if (!enCours) meta[META_DERNIERE] = \'\';', ''],
  ['statut de Stripe rangé tel quel', 'api/compte.js', '  statut: statutVrm(sub, maintenant),', "  statut: String(sub.status || 'incomplete'),"],
  ['abonnement d’un autre accepté', 'api/_lib/pause-abonnement.js', "  if (lu.data.customer !== ligne.client_stripe) return { erreur: [403, { erreur: 'pas-a-toi' }] };", ''],
  ['changement d’offre sous une pause', 'api/compte.js', "  if (pauseDe(sub)) return repondre(res, 409, { erreur: 'pause',", "  if (false) return repondre(res, 409, { erreur: 'pause',"],
  ['essai gratuit pendant la pause', 'api/_lib/offres-serveur.js', "['active', 'trialing', 'past_due', 'en_pause'].includes(String(ligne.statut || ''))) return repondre(res, 409, { ok: false, raison: 'deja',", "['active', 'trialing', 'past_due'].includes(String(ligne.statut || ''))) return repondre(res, 409, { ok: false, raison: 'deja',"],
  ['données d’après la pause nettes (finAncien = fin_periode)', 'api/_lib/offres-serveur.js', "  if (Number.isFinite(pz)) dates.push(pz);\n  else if", '  if (false) dates.push(pz);\n  else if'],
  ['passage : écrit sans comparer-et-échanger', 'api/_lib/pause-abonnement.js', '&maj=eq.${encodeURIComponent(a.maj)}&statut=eq.${encodeURIComponent(a.statut)}&select=owner', '&select=owner'],
  ['passage : abonnement résilié touché', 'api/_lib/pause-abonnement.js', '/rest/v1/abonnements?statut=in.(active,${STATUT_EN_PAUSE})&comptes', '/rest/v1/abonnements?comptes', "    if (!a || !a.owner || !p || !a.maj || ![STATUT_EN_PAUSE, 'active'].includes(a.statut)) {", '    if (!a || !a.owner || !p || !a.maj) {'],
  ['prix gelé : offre perdue au transfert de la clé', 'api/_lib/plan-regle.js', "  if (!plan && !String(p.lookup_key || '') && PLANS_META.includes(String(m.vrm_plan || ''))) plan = String(m.vrm_plan);", ''],
  ['prix gelé : souscription sans vrm_plan', 'api/compte.js', '        vrm_plan: veutExt ? PLAN_EXTENSION : (veutIll ? PLAN_ILLIMITE : PLAN_PRO),\n', ''],
  ['prix gelé : la reprise remet le prix du moment', 'api/_lib/pause-regle.js', "  const params = { pause_collection: '', metadata: meta,", "  const params = { pause_collection: '', metadata: meta, items: [{ id: (sub.items.data[0] || {}).id, price: 'vrm_extension_mensuel' }],"],
  ['suppression du compte : abonnement en pause oublié', 'api/_lib/suppression-differee.js', "(actif(ligne.statut) || ligne.statut === 'en_pause')", 'actif(ligne.statut)'],
  ['app : la pause lue comme un abonnement actif', 'src/abonnement/etatAbonnement.js', "  if (statut === 'en_pause') return { ...base, etat: 'pause',", "  if (statut === 'en_pause') return { ...base, etat: 'actif',"],
];
if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  const copier = (dest) => {
    for (const d of ['api', 'scripts', 'src', path.join('public', 'legal')]) fs.cpSync(path.join(RACINE_DEPOT, d), path.join(dest, d), { recursive: true });
    fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(dest, 'package.json'));
    try { fs.symlinkSync(fs.realpathSync(path.join(RACINE_DEPOT, 'node_modules')), path.join(dest, 'node_modules')); } catch (_) {}
  };
  const lancer = (dest) => { try { execFileSync(process.execPath, [path.join(RACINE_DEPOT, 'scripts', 'audit-pause-abonnement.cjs')], { env: { ...process.env, AUDIT_RACINE: dest }, stdio: 'pipe', timeout: 180000 }); return 0; } catch (e) { return String(e.stdout || '').split('\n').filter((l) => l.startsWith('❌')); } };
  const temoin = fs.mkdtempSync(path.join(os.tmpdir(), 'pause-temoin-'));
  copier(temoin);
  const t = lancer(temoin);
  console.log((t === 0 ? '✅' : '❌') + ' témoin : la copie non mutée est verte' + (t === 0 ? '' : '\n      ' + t.slice(0, 3).join('\n      ')));
  fs.rmSync(temoin, { recursive: true, force: true });
  for (const [nom, fichier, ...paires] of MUTATIONS) {
    const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'pause-mut-'));
    copier(dest);
    const f = path.join(dest, fichier);
    let src = fs.readFileSync(f, 'utf8'), manque = false;
    for (let i = 0; i < paires.length; i += 2) { if (!src.includes(paires[i])) { manque = true; break; } src = src.replace(paires[i], paires[i + 1]); }
    if (manque) { console.log(`❌ mutation « ${nom} » : texte visé introuvable`); fs.rmSync(dest, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, src);
    const r = lancer(dest);
    if (r !== 0) { attrapees++; console.log(`✅ mutation « ${nom} » → ${r.length} rouge(s)\n      ${r[0] || ''}`); }
    else console.log(`❌ mutation « ${nom} » : l'audit reste VERT`);
    fs.rmSync(dest, { recursive: true, force: true });
  }
  console.log(`\n${attrapees}/${MUTATIONS.length} mutations attrapées.`);
  process.exit(t === 0 && attrapees === MUTATIONS.length ? 0 : 1);
}

const { creerMonde, appeler, livrer, brancherEnv, remplirMentions, SERVICE } = require(path.join(RACINE, 'scripts', '_monde-paiement.cjs'));
const JOUR = 86400000;
const S_ = (ms) => Math.floor(ms / 1000);
const form = (s) => { const o = {}; for (const [k, v] of new URLSearchParams(s || '')) o[k] = v; return o; };

(async () => {
  let R, compte, PA, ET;
  try {
    R = await import('file://' + path.join(RACINE, 'api', '_lib', 'pause-regle.js'));
    PA = await import('file://' + path.join(RACINE, 'api', '_lib', 'pause-abonnement.js'));
    ET = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'etatAbonnement.js'));
  } catch (e) { dit(false, 'les modules de la pause se chargent', e.message); console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(1); }

  // ── R · la règle pure ──────────────────────────────────────────────────────
  console.log('── R · la règle');
  const mensuel = (extra = {}) => ({ id: 'sub_r', status: 'active', customer: 'cus_r', metadata: {}, billing_cycle_anchor: S_(Date.UTC(2026, 9, 31, 5)),
    current_period_end: S_(Date.UTC(2027, 0, 31, 5)), items: { data: [{ id: 'si_r', quantity: 1, price: { id: 'price_x', unit_amount: 999, currency: 'eur', recurring: { interval: 'month', interval_count: 1 } } }] }, ...extra });
  await essaie('R', async () => {
    const p1 = R.planPause(mensuel(), 1), p3 = R.planPause(mensuel(), 3);
    dit(p1 && new Date(p1.debut * 1000).toISOString() === '2027-01-31T05:00:00.000Z' && new Date(p1.prelevement * 1000).toISOString() === '2027-02-28T05:00:00.000Z' && p1.prelevement - p1.reprise === 12 * 3600,
      'R1 la pause commence à la FIN du mois payé (31 janv.) ; 1 mois ⇒ prélèvement le 28 févr. (jour ramené), reprise 12 h avant', JSON.stringify(p1));
    dit(p3 && new Date(p3.prelevement * 1000).toISOString() === '2027-04-30T05:00:00.000Z' && R.planPause(mensuel(), 4) === null && R.planPause(mensuel(), 0) === null, 'R2 3 mois ⇒ 30 avril ; 0 ou 4 mois : refusés', JSON.stringify(p3));
    const t0 = Date.UTC(2027, 0, 10), meta = { vrm_pause_debut: String(p1.debut), vrm_pause_mois: '1' };
    const enP = mensuel({ pause_collection: { behavior: 'void', resumes_at: p1.reprise }, metadata: meta });
    dit(R.statutVrm(enP, t0) === 'active' && R.statutVrm(enP, p1.debut * 1000 + 1000) === 'en_pause' && R.statutVrm(enP, p1.reprise * 1000) === 'active',
      'R3 `en_pause` seulement dans la fenêtre [fin du mois payé, reprise[ : avant, l’accès payé continue ; à la reprise, il revient');
    dit(R.statutVrm(mensuel({ pause_collection: { behavior: 'void', resumes_at: p1.reprise } }), p1.debut * 1000 + 1000) === 'active' && R.pauseDe(mensuel({ pause_collection: { behavior: 'void' } })) === null,
      'R4 une pause posée À LA MAIN chez Stripe (sans les métadonnées de VRM, ou sans fin) n’est pas une pause VRM : l’accès reste');
    const vie = (pct, extra = {}) => mensuel({ discounts: [{ coupon: { id: 'vrm_premiers_vie', percent_off: pct, duration: 'forever' }, ...extra }] });
    const m30 = R.montantReprise(vie(30), '2027-03-01T00:00:00Z'), m10 = R.montantReprise(vie(10), '2027-03-01T00:00:00Z');
    const mOnce = R.montantReprise(mensuel({ discounts: [{ coupon: { id: 'vrm_bienvenue', percent_off: 10, duration: 'once' } }] }), '2027-03-01T00:00:00Z');
    const mFini = R.montantReprise(mensuel({ discounts: [{ coupon: { id: 'x', percent_off: 50, duration: 'repeating' }, end: S_(Date.UTC(2027, 1, 1)) }] }), '2027-03-01T00:00:00Z');
    const mBrut = R.montantReprise(mensuel({ discounts: ['di_pas_developpe'] }), '2027-03-01T00:00:00Z');
    dit(m30 && m30.centimes === 699 && m30.remise === 30 && m10.centimes === 899 && mOnce.centimes === 999 && mFini.centimes === 999 && mBrut === null,
      'R5 le montant de la reprise : −30 % à vie gardé (6,99 €), −10 % (8,99 €), « once » déjà consommé, « repeating » fini avant ⇒ 9,99 € ; remise pas développée ⇒ pas su', JSON.stringify([m30, m10, mOnce, mFini, mBrut]));
    const raisons = [R.pausePossible(mensuel({ status: 'trialing' })).raison, R.pausePossible(mensuel({ status: 'past_due' })).raison,
      R.pausePossible(mensuel({ items: { data: [{ price: { unit_amount: 9999, currency: 'eur', recurring: { interval: 'year', interval_count: 1 } } }] } })).raison,
      R.pausePossible(enP).raison, R.pausePossible(mensuel()).ok];
    dit(raisons.join(',') === 'essai,impaye,annuel,deja,true', 'R6 refus : essai, impayé, annuel (déjà payé), pause déjà là ; un abonnement mensuel actif : permis', raisons.join(','));
    const der = S_(t0 - 100 * JOUR);
    const six = R.pausePossible(mensuel(), { client: { metadata: { vrm_pause_derniere: String(der) } }, maintenant: t0 });
    const apres = R.pausePossible(mensuel(), { client: { metadata: { vrm_pause_derniere: String(der) } }, maintenant: t0 + 84 * JOUR });
    dit(six.ok === false && six.raison === 'six-mois' && six.prochaine === new Date(der * 1000 + 183 * JOUR).toISOString() && apres.ok === true,
      'R7 une pause par 6 mois : 100 jours après le début de la précédente ⇒ refusée, la date dite ; 184 jours ⇒ permise (compté sur le CLIENT)', JSON.stringify([six, apres.ok]));
    const pr = R.parametresPause(p1);
    dit(pr.pause_collection.behavior === 'void' && pr.pause_collection.resumes_at === String(p1.reprise) && pr.cancel_at_period_end === 'false' && !('items' in pr) && !('discounts' in pr) && !('price' in pr),
      'R8 l’écriture : factures ANNULÉES (void), reprise datée, résiliation prévue annulée ; ni article, ni prix, ni remise', JSON.stringify(pr));
    const e1 = ET.etatAbonnement({ statut: 'en_pause', acces: false, lecture: true, pause: { debut: '2027-01-31T05:00:00Z', reprise: '2027-02-27T17:00:00Z', prelevement: '2027-02-28T05:00:00Z', mois: 1, enCours: true, montant: { centimes: 699, devise: 'eur', remise: 30 } } });
    dit(e1.etat === 'pause' && e1.lectureSeule === true && e1.pause && e1.pause.montant.centimes === 699 && e1.pause.montant.devise === 'EUR', 'R9 l’app : « en pause », en aperçu (lecture seule), la reprise et son montant lus du serveur', JSON.stringify(e1));
  });

  // ── Le monde ───────────────────────────────────────────────────────────────
  const M = creerMonde();
  brancherEnv(M);
  const rendre = await remplirMentions(RACINE);
  const ecritures = [];   // [chemin, corps décodé]
  const fetchMonde = M.fetch;
  const clientsMeta = {};
  let panneStripe = false;
  global.fetch = async (url, o = {}) => {
    const u = String(url), m = o.method || 'GET';
    if (u.startsWith('https://api.stripe.com/v1/')) {
      const chemin = u.slice('https://api.stripe.com/v1/'.length).split('?')[0];
      if (panneStripe) return new Response('{"error":{"message":"panne"}}', { status: 500, headers: { 'content-type': 'application/json' } });
      const xs = /^subscriptions\/([^/]+)$/.exec(chemin);
      if (xs && m === 'POST') {
        const s = M.stripe.subs[decodeURIComponent(xs[1])];
        const f = form(o.body);
        ecritures.push([chemin, f]);
        if (s) {
          if ('pause_collection' in f && f.pause_collection === '') s.pause_collection = null;
          if (f['pause_collection[behavior]']) s.pause_collection = { behavior: f['pause_collection[behavior]'], resumes_at: f['pause_collection[resumes_at]'] ? Number(f['pause_collection[resumes_at]']) : null };
          for (const [k, v] of Object.entries(f)) { const mm = /^metadata\[(.+)\]$/.exec(k); if (mm) { if (v === '') delete s.metadata[mm[1]]; else s.metadata[mm[1]] = v; } }
          if ('cancel_at_period_end' in f) s.cancel_at_period_end = f.cancel_at_period_end === 'true';
          if (f.billing_cycle_anchor === 'now') { const it = s.items.data[0]; it.current_period_end = S_(Date.now() + 30 * JOUR); s.billing_cycle_anchor = S_(Date.now()); (M.stripe.factures = M.stripe.factures || []).push({ customer: s.customer, montant: R.montantReprise(s, new Date().toISOString()), prix: it.price.id }); }
          if (Object.keys(f).some((k) => /^items|^price/.test(k))) s.items.data[0].price = M.stripe.prix.find((p) => p.id === f['items[0][price]'] || p.lookup_key === f['items[0][price]']) || s.items.data[0].price;
          return new Response(JSON.stringify(s), { status: 200, headers: { 'content-type': 'application/json' } });
        }
      }
      const xc = /^customers\/([^/]+)$/.exec(chemin);
      if (xc) {
        const id = decodeURIComponent(xc[1]);
        if (m === 'POST') { const f = form(o.body); ecritures.push([chemin, f]); for (const [k, v] of Object.entries(f)) { const mm = /^metadata\[(.+)\]$/.exec(k); if (mm) { clientsMeta[id] = clientsMeta[id] || {}; if (v === '') delete clientsMeta[id][mm[1]]; else clientsMeta[id][mm[1]] = v; } } }
        return new Response(JSON.stringify({ id, metadata: clientsMeta[id] || {}, invoice_settings: { default_payment_method: null } }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      if (chemin === 'invoices/create_preview') return new Response('{"amount_due":699,"currency":"eur"}', { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return fetchMonde(url, o);
  };
  try { compte = (await import('file://' + path.join(RACINE, 'api', 'compte.js'))).default; }
  catch (e) { dit(false, 'api/compte.js se charge', e.message); console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(1); }

  const PRIX_EXT = M.stripe.prix.find((p) => p.lookup_key === 'vrm_extension_mensuel');
  let n = 10;
  // Un abonné au mois, mois payé jusqu'à `finDans`, remise −30 % à vie.
  const abonne = ({ statut = 'active', finDans = 10 * JOUR, intervalle = 'month', remise = 30, autreClient = false } = {}) => {
    const U = M.ajouterUtilisateur(++n, `abonne${n}@exemple.test`);
    const sid = `sub_p${n}`, cid = `cus_p${n}`, fin = S_(Date.now() + finDans);
    const prix = intervalle === 'month' ? PRIX_EXT : { ...PRIX_EXT, id: 'price_ext_an', lookup_key: 'vrm_extension_annuel', unit_amount: 9999, recurring: { interval: 'year', interval_count: 1 } };
    M.stripe.subs[sid] = { id: sid, object: 'subscription', status: statut, customer: autreClient ? 'cus_autre' : cid, cancel_at_period_end: false, livemode: false, billing_cycle_anchor: fin - 30 * 86400,
      metadata: { owner: U.id, app: 'vrm', cgv_version: '2026-12-23.7', vrm_plan: 'extension' }, discounts: remise ? [{ coupon: { id: 'vrm_premiers_vie', percent_off: remise, duration: 'forever' } }] : [],
      items: { data: [{ id: `si_p${n}`, quantity: 1, price: prix, current_period_end: fin }] } };
    M.base.abonnements[U.id] = { owner: U.id, statut, client_stripe: cid, abonnement_stripe: sid, fin_periode: new Date(fin * 1000).toISOString(), annule_fin_periode: false, mode_test: true, plan: 'extension', maj: '2026-12-23T00:00:00.000Z', evenement_ts: 1 };
    return { ...U, sid, cid };
  };
  const auth = (U) => ({ authorization: 'Bearer ' + U.jeton });
  const post = (U, mode, corps = {}) => appeler(compte, { method: 'POST', mode, headers: auth(U), corps });
  const lire = (U) => appeler(compte, { method: 'GET', mode: 'abonnement', headers: auth(U) });
  const ecrituresDe = (sid) => ecritures.filter(([c]) => c === 'subscriptions/' + sid).map(([, f]) => f);
  const sansPrix = (f) => !Object.keys(f).some((k) => /^(items|price|discounts|coupon|promotion_code)/.test(k));

  // ── P · la route `pause` ───────────────────────────────────────────────────
  console.log('── P · la route pause');
  let A;
  await essaie('P', async () => {
    A = abonne();
    const r = await post(A, 'pause', { mois: 2 });
    const s = M.stripe.subs[A.sid], w = ecrituresDe(A.sid);
    const plan = R.planPause({ ...s, pause_collection: null, metadata: {} }, 2);
    dit(r.code === 200 && r.corps.ok === true && r.corps.pause && r.corps.pause.mois === 2, 'P1 pause de 2 mois : acceptée', JSON.stringify([r.code, r.corps]));
    dit(w.length === 1 && w[0]['pause_collection[behavior]'] === 'void' && Number(w[0]['pause_collection[resumes_at]']) === plan.reprise && w[0]['metadata[vrm_pause_debut]'] === String(s.items.data[0].current_period_end) && w[0].cancel_at_period_end === 'false',
      'P2 UNE écriture chez Stripe : factures annulées (void), reprise datée, début = fin du mois payé, résiliation prévue annulée', JSON.stringify(w));
    dit(w.every(sansPrix) && s.items.data[0].price.id === PRIX_EXT.id && s.discounts.length === 1 && s.discounts[0].coupon.id === 'vrm_premiers_vie', 'P3 ni article, ni prix, ni remise envoyés : SON prix et SA remise à vie restent', JSON.stringify(w));
    const l = M.base.abonnements[A.id];
    dit(l.statut === 'active' && l.comptes_vendeurs && l.comptes_vendeurs.pause && l.comptes_vendeurs.pause.mois === 2 && M.accesDe(A.id).acces === true, 'P4 la ligne : toujours `active` (le mois payé continue), la pause prévue rangée', JSON.stringify(l));
    const a = await lire(A);
    dit(a.corps && a.corps.pause && a.corps.pause.enCours === false && a.corps.pause.montant && a.corps.pause.montant.centimes === 699 && a.corps.pausePossible && a.corps.pausePossible.ok === false && a.corps.pausePossible.raison === 'deja',
      'P5 l’écran lit la pause prévue, le montant de la reprise (6,99 €, −30 % à vie gardé), « déjà en pause »', JSON.stringify(a.corps && { pause: a.corps.pause, pp: a.corps.pausePossible }));
    const r2 = await post(A, 'pause', { mois: 1 });
    dit(r2.code === 409 && r2.corps.raison === 'deja' && ecrituresDe(A.sid).length === 1, 'P6 une 2e pause : refusée, rien écrit');
    const cp = await post(A, 'changer-plan', { plan: 'pro', cgv: true, accesImmediat: true });
    dit(cp.code === 409 && cp.corps.erreur === 'pause' && ecrituresDe(A.sid).length === 1, 'P7 changer d’offre sous une pause : refusé (« reprends-le d’abord »)', JSON.stringify([cp.code, cp.corps]));
    const B = abonne();
    const quatre = await post(B, 'pause', { mois: 4 }), sans = await appeler(compte, { method: 'POST', mode: 'pause', corps: { mois: 1 } });
    dit(quatre.code === 400 && sans.code === 401 && !ecrituresDe(B.sid).length, 'P8 4 mois : 400 ; sans session : 401 ; rien écrit');
    const C = abonne({ statut: 'trialing' }), D = abonne({ intervalle: 'year' }), E = abonne({ statut: 'past_due' }), F = abonne({ autreClient: true });
    const rc = await post(C, 'pause', { mois: 1 }), rd = await post(D, 'pause', { mois: 1 }), re = await post(E, 'pause', { mois: 1 }), rf = await post(F, 'pause', { mois: 1 });
    dit(rc.code === 409 && rc.corps.raison === 'essai' && rd.corps.raison === 'annuel' && re.corps.raison === 'impaye' && rf.code === 403 && ![C, D, E, F].some((x) => ecrituresDe(x.sid).length),
      'P9 essai, formule annuelle, impayé : refusés avec leur raison ; l’abonnement d’un AUTRE client : 403 ; rien écrit', JSON.stringify([rc.corps.raison, rd.corps.raison, re.corps.raison, rf.code]));
    const G = abonne(); clientsMeta[G.cid] = { vrm_pause_derniere: String(S_(Date.now() - 100 * JOUR)) };
    const rg = await post(G, 'pause', { mois: 1 });
    dit(rg.code === 409 && rg.corps.raison === 'six-mois' && typeof rg.corps.prochaine === 'string' && !ecrituresDe(G.sid).length, 'P10 une pause il y a 100 jours (sur le CLIENT) : refusée, la prochaine date dite', JSON.stringify(rg.corps));
    panneStripe = true; const H = abonne(); const rh = await post(H, 'pause', { mois: 1 }); panneStripe = false;
    dit(rh.code === 502 && M.base.abonnements[H.id].statut === 'active' && !(M.base.abonnements[H.id].comptes_vendeurs || {}).pause, 'P11 Stripe muet : 502, « rien n’a changé », la ligne intacte');
  });

  // ── W · le webhook range `en_pause` ────────────────────────────────────────
  console.log('── W · le webhook');
  await essaie('W', async () => {
    const s = M.stripe.subs[A.sid];
    // Le renouvellement : la période payée est finie (la facture du mois est ANNULÉE par la pause), Stripe envoie l'abonnement.
    const debut = S_(Date.now() - JOUR), reprise = S_(Date.now() + 40 * JOUR);
    s.metadata.vrm_pause_debut = String(debut); s.pause_collection.resumes_at = reprise; s.items.data[0].current_period_end = S_(Date.now() + 29 * JOUR);
    const [w] = await livrer(compte, M, [['customer.subscription.updated', s]]);
    const l = M.base.abonnements[A.id];
    dit(w.code === 200 && l.statut === 'en_pause' && l.comptes_vendeurs.pause && l.comptes_vendeurs.pause.debut === new Date(debut * 1000).toISOString(), 'W1 le webhook signé range `en_pause` (Stripe dit `active`)', JSON.stringify([w.code, l]));
    dit(M.accesDe(A.id).acces === false && M.accesDe(A.id).lecture === true, 'W2 la base (règle 006) n’ouvre plus : aperçu, aucune écriture ; rien supprimé');
    const p = await appeler(compte, { method: 'POST', mode: 'permis', headers: auth(A), corps: { sorte: 'auto', site: 'vinted', compte: '7001' } });
    dit(p.code === 403 && p.corps.plan === 'gratuit', 'W3 la porte serveur (`permis`) : un automatisme refusé, plan Gratuit — « en pause » = pas abonné', JSON.stringify([p.code, p.corps]));
    const a = await lire(A);
    dit(a.corps.statut === 'en_pause' && a.corps.pause.enCours === true && a.corps.finAncien === new Date(debut * 1000).toISOString() && a.corps.pause.montant.centimes === 699,
      'W4 l’écran : en pause, les données d’AVANT la pause restent nettes (coupure = début), la reprise à 6,99 €', JSON.stringify({ s: a.corps.statut, p: a.corps.pause, f: a.corps.finAncien }));
    M.users[A.jeton].email_confirmed_at = '2026-12-01T00:00:00Z';
    const es = await post(A, 'essai-sans-carte', { plan: 'pro', plateforme: 'vinted' });
    dit(es.code === 409 && es.corps.raison === 'deja', 'W5 pas d’essai gratuit pendant une pause (toujours abonné)', JSON.stringify([es.code, es.corps]));
    // Fermer son compte pendant la pause : l'abonnement est résilié (sinon il reprendrait — et prélèverait — après l'effacement).
    const SD = await import('file://' + path.join(RACINE, 'api', '_lib', 'suppression-differee.js'));
    const appelsSd = [];
    const fauxStripe = async (m, c, p) => { appelsSd.push([m, c, p]); return { ok: true, status: 200, data: m === 'GET' ? { ...M.stripe.subs[A.sid] } : { id: A.sid } }; };
    const sd = await SD.arreterAbonnement({ ligne: M.base.abonnements[A.id], owner: A.id, stripe: fauxStripe, pret: () => true });
    dit(sd.ok === true && sd.etape === 'resilie' && appelsSd.some(([m, , p]) => m === 'POST' && p && p.cancel_at_period_end === 'true'), 'W7 fermer son compte pendant la pause : l’abonnement est résilié (il ne reprendra pas)', JSON.stringify([sd, appelsSd.map((x) => x[0])]));
    const e = ET.etatAbonnement(a.corps);
    dit(e.etat === 'pause' && e.pause.enCours === true, 'W6 l’app lit l’état « pause »', JSON.stringify(e));
  });

  // ── Q · reprendre, annuler, résilier ───────────────────────────────────────
  console.log('── Q · reprendre, annuler, résilier');
  await essaie('Q', async () => {
    const avant = ecrituresDe(A.sid).length;
    const r = await post(A, 'reprendre-pause');
    const w = ecrituresDe(A.sid).slice(avant), s = M.stripe.subs[A.sid];
    dit(r.code === 200 && r.corps.enCours === true && w.length === 1 && w[0].pause_collection === '' && w[0].billing_cycle_anchor === 'now' && w[0].proration_behavior === 'none' && w.every(sansPrix),
      'Q1 « Reprendre maintenant » pendant la pause : UN appel (pause retirée, la période repart d’aujourd’hui, sans prorata), sans prix ni remise', JSON.stringify(w));
    const f = (M.stripe.factures || []).filter((x) => x.customer === s.customer);
    dit(f.length === 1 && f[0].montant.centimes === 699 && f[0].prix === PRIX_EXT.id && M.base.abonnements[A.id].statut === 'active' && !(M.base.abonnements[A.id].comptes_vendeurs || {}).pause,
      'Q2 facturé aujourd’hui à SON prix gelé, remise à vie comprise (6,99 €) ; la ligne revient `active`', JSON.stringify([f, M.base.abonnements[A.id].statut]));
    dit(s.metadata.vrm_pause_derniere && !s.metadata.vrm_pause_debut, 'Q3 la pause commencée compte dans les 6 mois ; ses dates sont retirées');
    const r2 = await post(A, 'pause', { mois: 1 });
    dit(r2.code === 409 && r2.corps.raison === 'six-mois', 'Q4 une nouvelle pause juste après : refusée (6 mois)', JSON.stringify(r2.corps));
    const B = abonne();
    await post(B, 'pause', { mois: 3 });
    const n0 = ecrituresDe(B.sid).length;
    const rb = await post(B, 'reprendre-pause');
    const wb = ecrituresDe(B.sid).slice(n0);
    dit(rb.code === 200 && rb.corps.enCours === false && wb.length === 1 && wb[0].pause_collection === '' && !('billing_cycle_anchor' in wb[0]) && wb[0]['metadata[vrm_pause_derniere]'] === '' && !(M.stripe.factures || []).some((x) => x.customer === B.cid),
      'Q5 « Annuler la pause » avant qu’elle commence : rien facturé, et elle ne compte pas dans les 6 mois', JSON.stringify(wb));
    dit((await post(B, 'pause', { mois: 1 })).code === 200, 'Q6 … une pause reste donc possible aussitôt');
    const C = abonne();
    dit((await post(C, 'reprendre-pause')).code === 409, 'Q7 « reprendre » sans pause : 409, rien écrit');
    // Résilier pendant la pause : l'abonnement s'arrête au lieu de reprendre, aucun prélèvement.
    const D = abonne(); await post(D, 'pause', { mois: 1 });
    const sd = M.stripe.subs[D.sid]; sd.metadata.vrm_pause_debut = String(S_(Date.now() - JOUR)); sd.pause_collection.resumes_at = S_(Date.now() + 20 * JOUR);
    await livrer(compte, M, [['customer.subscription.updated', sd]]);
    const rs = await post(D, 'resilier');
    dit(M.base.abonnements[D.id].statut === 'en_pause' && rs.code === 200 && sd.cancel_at_period_end === true && ecrituresDe(D.sid).every(sansPrix), 'Q8 résilier pendant la pause : accepté (fin de période, rien prélevé)', JSON.stringify([rs.code, rs.corps]));
  });

  // ── M · le passage du matin ────────────────────────────────────────────────
  console.log('── M · le passage du matin');
  await essaie('M', async () => {
    const lignes = {};
    const t = Date.now();
    const pz = (d, r) => ({ debut: new Date(t + d).toISOString(), reprise: new Date(t + r).toISOString(), prelevement: new Date(t + r + 12 * 3600e3).toISOString(), mois: 1 });
    lignes.a = { owner: 'a', statut: 'active', maj: 'm1', comptes_vendeurs: { plateforme: 'vinted', pause: pz(-JOUR, 20 * JOUR) } };   // commencée : ⇒ en_pause
    lignes.b = { owner: 'b', statut: 'en_pause', maj: 'm2', comptes_vendeurs: { pause: pz(-40 * JOUR, -JOUR) } };                 // finie : ⇒ active, pause retirée
    lignes.c = { owner: 'c', statut: 'active', maj: 'm3', comptes_vendeurs: { pause: pz(5 * JOUR, 35 * JOUR) } };                 // prévue : rien
    lignes.d = { owner: 'd', statut: 'canceled', maj: 'm4', comptes_vendeurs: { pause: pz(-JOUR, 20 * JOUR) } };                  // résilié : jamais touché
    lignes.e = { owner: 'e', statut: 'active', maj: 'm5', comptes_vendeurs: { pause: pz(-JOUR, 20 * JOUR) } };                    // un webhook passe entre-temps
    const patchs = [];
    const fetcher = async (url, o = {}) => {
      const u = decodeURIComponent(String(url));
      if ((o.headers || {}).apikey !== SERVICE) return new Response('[]', { status: 401 });
      if ((o.method || 'GET') === 'GET') return new Response(JSON.stringify(Object.values(lignes).filter((l) => /statut=in\.\(active,en_pause\)/.test(u) ? ['active', 'en_pause'].includes(l.statut) : true)), { status: 200 });
      const owner = /owner=eq\.([a-z])/.exec(u)[1], maj = (/maj=eq\.([^&]+)/.exec(u) || [])[1], st = (/statut=eq\.([^&]+)/.exec(u) || [])[1];
      patchs.push(owner);
      if (owner === 'e') lignes.e.maj = 'webhook';
      const l = lignes[owner];
      if (!l || (maj !== undefined && l.maj !== maj) || (st !== undefined && l.statut !== st)) return new Response('[]', { status: 200 });
      Object.assign(l, JSON.parse(o.body));
      return new Response(JSON.stringify([{ owner }]), { status: 200 });
    };
    const r = await PA.passagePauses({ url: 'https://base.exemple.test', service: SERVICE, fetcher, maintenant: t });
    dit(lignes.a.statut === 'en_pause' && lignes.a.comptes_vendeurs.plateforme === 'vinted' && lignes.b.statut === 'active' && !lignes.b.comptes_vendeurs.pause && lignes.c.statut === 'active' && !patchs.includes('c'),
      'M1 une pause commencée passe `en_pause`, une pause finie revient `active` (pause retirée, le reste gardé), une pause prévue : rien', JSON.stringify(lignes));
    dit(lignes.d.statut === 'canceled' && !patchs.includes('d') && lignes.e.statut === 'active' && r.fait && r.ecrits === 2 && r.ignores.devance === 1,
      'M2 un abonnement résilié n’est jamais touché ; un webhook arrivé entre-temps gagne (comparer-et-échanger)', JSON.stringify(r));
    const r2 = await PA.passagePauses({ url: 'https://base.exemple.test', service: SERVICE, fetcher: async () => new Response('<html>522</html>', { status: 522 }), maintenant: t });
    dit(r2.fait === false && /illisibles/.test(r2.arret), 'M3 base muette : rien écrit, dit', JSON.stringify(r2));
  });

  // ── Z · le prix gelé ───────────────────────────────────────────────────────
  console.log('── Z · le prix gelé');
  await essaie('Z', async () => {
    const Z = abonne();
    // Julien augmente l'offre : NOUVEAU prix 12,99 €, la clé de recherche TRANSFÉRÉE (l'ancien prix la perd, reste actif).
    const ancien = M.stripe.prix.find((p) => p.id === PRIX_EXT.id);
    ancien.lookup_key = null; M.stripe.subs[Z.sid].items.data[0].price = ancien;
    M.stripe.prix.push({ id: 'price_ext_2027', object: 'price', active: true, lookup_key: 'vrm_extension_mensuel', unit_amount: 1299, currency: 'eur', recurring: { interval: 'month', interval_count: 1 } });
    const a = await lire(Z);
    // (29 déc., revue abonnement) Le prix dit est celui qui sera PRÉLEVÉ sur SON abonnement : son prix (9,99 €, pas 12,99 €) MOINS
    // sa remise à vie (−30 %) = 6,99 € — la même somme que la reprise (Z2), jamais le prix de liste.
    dit(a.corps.prixAbonnement && a.corps.prixAbonnement.montant === Math.round(PRIX_EXT.unit_amount * 0.7) / 100 && a.corps.plan === 'extension',
      'Z1 l’écran de l’abonné dit SON prix prélevé (9,99 € − 30 % à vie = 6,99 €, pas 12,99 €) et SON offre, relue de `vrm_plan`', JSON.stringify({ p: a.corps.prixAbonnement, plan: a.corps.plan, raison: a.corps.planRaison }));
    const pp = a.corps.pausePossible && a.corps.pausePossible.propositions;
    dit(Array.isArray(pp) && pp.length === 3 && pp.every((q) => q.montant && q.montant.centimes === 699), 'Z2 les trois propositions de pause annoncent la reprise à SON prix gelé (6,99 € = 9,99 € − 30 % à vie)', JSON.stringify(pp));
    await post(Z, 'pause', { mois: 1 });
    const s = M.stripe.subs[Z.sid]; s.metadata.vrm_pause_debut = String(S_(Date.now() - JOUR)); s.pause_collection.resumes_at = S_(Date.now() + 20 * JOUR);
    await livrer(compte, M, [['customer.subscription.updated', s]]);
    await post(Z, 'reprendre-pause');
    await post(Z, 'resilier'); await post(Z, 'reprendre');
    const w = ecrituresDe(Z.sid), f = (M.stripe.factures || []).filter((x) => x.customer === s.customer);
    dit(w.length >= 4 && w.every(sansPrix) && s.items.data[0].price.id === PRIX_EXT.id && f.length === 1 && f[0].montant.centimes === 699,
      'Z3 pause, reprise, résiliation, reprise de la résiliation : aucun article ni prix envoyé ; reprise facturée à 6,99 € (jamais 12,99 €)', JSON.stringify({ w, f }));
    dit(M.base.abonnements[Z.id].plan === 'extension', 'Z4 le webhook range toujours l’offre « extension » (pas « prix inconnu »)', JSON.stringify(M.base.abonnements[Z.id]));
    // La souscription range `vrm_plan` (le serveur, jamais le client) : un nouvel abonné le porte.
    const src = fs.readFileSync(path.join(RACINE, 'api', 'compte.js'), 'utf8').replace(/\/\/.*$/gm, '');
    const sd = /subscription_data:\s*\{\s*metadata:\s*\{([\s\S]*?)\}\s*,/.exec(src);
    dit(!!sd && /vrm_plan:\s*veutExt/.test(sd[1]), 'Z5 la page de paiement range `vrm_plan` sur l’abonnement (l’offre achetée)');
    // Le seul geste qui change l’ARTICLE est le changement d’offre demandé par l’abonné.
    // Chaque appel `POST subscriptions/…` des fichiers du serveur, jusqu'à sa fin d'instruction : celui qui porte `items`.
    const avecArticle = [];
    for (const fic of ['compte.js', ...fs.readdirSync(path.join(RACINE, 'api', '_lib')).filter((x) => x.endsWith('.js')).map((x) => path.join('_lib', x))]) {
      const t = fs.readFileSync(path.join(RACINE, 'api', fic), 'utf8').replace(/\/\/.*$/gm, '');
      for (const m of t.matchAll(/\('POST', `subscriptions\/[\s\S]*?\);/g)) if (/\bitems\s*:|\.\.\.parametresMontee/.test(m[0])) avecArticle.push(fic + ' ' + m[0].slice(0, 80));
    }
    // (23 déc., lancement) Le changement d'offre confirmé vit dans api/_lib/changement-offre.js (`appliquerChangement`,
    // appelé par la route `changer-plan`) : c'est LUI, et lui seul, qui change l'article.
    const srcCh = fs.readFileSync(path.join(RACINE, 'api', '_lib', 'changement-offre.js'), 'utf8').replace(/\/\/.*$/gm, '');
    dit(avecArticle.length === 1 && /^_lib\/changement-offre\.js/.test(avecArticle[0]) && /parametresMontee\(\{ articleId: actuel\.articleId, prixId: cible\.prixId/.test(srcCh)
      && /appliquerChangement\(\{/.test(src),
      'Z6 un seul appel du serveur change l’article d’un abonnement : le changement d’offre qu’il a confirmé', JSON.stringify(avecArticle));
  });

  rendre();
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ le banc a levé : ' + (e && e.stack || e)); process.exit(1); });
