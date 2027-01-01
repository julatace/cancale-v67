// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LA FORMULE ANNUELLE « 2 MOIS OFFERTS » (1er déc. 2026, lot formule-annuelle)
//         node scripts/audit-formule-annuelle.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Julien (validé le 1er déc.) : les offres payantes annuelles = 10 × le mensuel (21 déc. : Extension et Tout VRM, plus de Solo) ; choix Mensuel/Annuel à l'abonnement et dans
// Paramètres ; passage de l'un à l'autre par le portail Stripe ; sans prix Stripe annuel, l'option reste CACHÉE.
// EXÉCUTE le vrai api/compte.js (faux Stripe, fausse base — tout inventé ici) :
//   A1 sans prix annuel chez Stripe : offre annuelle fermée, la raison au propriétaire seul ;
//   A2 prix = 10 × le mois (100,00 € / 200,00 € par an) : ouverte, montant lu chez Stripe ;
//   A3 prix ≠ 10 × le mois (ou par mois) : fermée, le propriétaire voit le prix de Stripe ;
//   A4 paiement « annuel » : le prix ANNUEL part chez Stripe, sans aucun coupon (ni partenaire ni filleul) ;
//   A5 annuel fermé ⇒ 503, aucune session ; jamais un mensuel à la place ; formule inconnue ⇒ 400 ;
//   A6 la règle des plans : `vrm_extension_annuel` ⇒ Extension, `vrm_toutes_annuel` ⇒ Tout VRM (`vrm_solo_annuel` ⇒ l'ancien Solo) ;
//   A7 changer d'offre en annuel reste en annuel ; le supplément mensuel refusé sur une offre annuelle ;
//   A8 la page de gestion s'ouvre sur le changement d'offre (`flow_data`), repli sur la page ordinaire ;
//   A9 l'app : le choix n'existe que si le serveur l'a ouvert ; le paiement envoie `intervalle: 'annuel'` ;
//      textes en 5 langues ; CGV : les deux prix annuels écrits = 10 × les prix du mois.
// `--prouve` : chaque mutation (appliquée aux fichiers, puis remise) doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const ENFANT = process.env.AUDIT_FA_ENFANT === '1';
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!ENFANT || process.env.BAVARD) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 240) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };

const A = '11111111-1111-4111-8111-111111111111', PROP = '99999999-9999-4999-8999-999999999999';
const JETONS = { 'aa.bb.A': { id: A, email: 'a@exemple.test' }, 'aa.bb.P': { id: PROP, email: 'p@exemple.test' } };
const prixS = (id, cle, cent, iv) => ({ id, lookup_key: cle, unit_amount: cent, currency: 'eur', active: true, recurring: { interval: iv, interval_count: 1 } });

async function serveur() {
  let abo, stripe, sub, annuels, portailFlux, mensuelCent, partenaire, extMensuel;
  const reset = () => {
    abo = null; stripe = []; portailFlux = true; mensuelCent = 1999; partenaire = false;
    annuels = { vrm_solo_annuel: null, vrm_toutes_annuel: null, vrm_extension_annuel: null }; extMensuel = null;
    sub = { id: 'sub_A', status: 'active', customer: 'cus_A', metadata: { owner: A, cgv_version: '2026-12-21' }, items: { data: [{ id: 'si_A', quantity: 1, price: prixS('price_ext', 'vrm_extension_mensuel', 1000, 'month') }] } };
  };
  const rep = (o, s = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  global.fetch = async (url, o = {}) => {
    const u = String(url), m = o.method || 'GET', h = o.headers || {};
    const qui = JETONS[String(h.Authorization || '').replace('Bearer ', '')];
    if (u.includes('/auth/v1/user')) return qui ? rep(qui) : rep({}, 401);
    if (u.includes('/rest/v1/rpc/vrm_acces')) return qui ? rep({ obligatoire: false, proprietaire: qui.id === PROP, acces: true, lecture: true }) : rep({}, 401);
    if (u.includes('/rest/v1/abonnements')) return rep(qui && abo && qui.id === A ? [abo] : []);
    if (u.includes('/rest/v1/vinted_accounts')) return rep([{ vinted_user_id: '1007' }, { vinted_user_id: '1008' }]);
    if (u.includes('/rest/v1/essais_gratuits')) return rep([]);
    // Un filleul de PARTENAIRE (coupon « PART10 ») : le mensuel le reçoit, l'annuel jamais.
    if (u.includes('/rest/v1/partenaire_filleuls')) return rep(partenaire ? [{ partenaire: '22222222-2222-4222-8222-222222222222' }] : []);
    if (u.includes('/rest/v1/partenaires')) return rep(partenaire ? [{ id: '22222222-2222-4222-8222-222222222222', coupon: 'PART10', pause_le: null }] : []);
    if (u.includes('/rest/v1/')) return rep([]);
    if (u.startsWith('https://api.stripe.com/v1/')) {
      const chemin = u.slice('https://api.stripe.com/v1/'.length).split('?')[0];
      const q = new URLSearchParams(u.split('?')[1] || ''), corps = new URLSearchParams(String(o.body || ''));
      stripe.push({ m, chemin, corps, q });
      if (chemin === 'prices') {
        const cle = q.get('lookup_keys[]');
        if (cle === 'vrm_extension_mensuel') return rep({ data: extMensuel ? [extMensuel] : [] });
        if (cle in annuels) return rep({ data: annuels[cle] ? [annuels[cle]] : [] });
        return rep({ data: [] });
      }
      if (chemin === 'prices/price_pro') return rep(prixS('price_pro', null, mensuelCent, 'month'));
      // (23 déc., partenaires) Les coupons sont RELUS chez Stripe avant la session (pourcentage, durée) : le coupon du
      // partenaire (−20 %, une fois) et la remise « venu par un code » (−10 % le premier mois) ; la MEILLEURE part, seule.
      if (m === 'GET' && chemin === 'coupons/PART10') return rep({ id: 'PART10', percent_off: 20, duration: 'once', valid: true });
      if (m === 'GET' && chemin === 'coupons/VRM_PARRAINAGE_10') return rep({ id: 'VRM_PARRAINAGE_10', percent_off: 10, duration: 'repeating', duration_in_months: 1, valid: true });
      if (chemin === 'subscriptions/sub_A') {
        if (m === 'POST') { const p = corps.get('items[0][price]'); const an = Object.values(annuels).find((x) => x && x.id === p); if (an) sub.items.data[0].price = an; }
        // Comme Stripe : les métadonnées envoyées se FUSIONNENT dans celles de l'abonnement (la version des CGV acceptées comprise).
        if (m === 'POST') { sub.metadata = { ...(sub.metadata || {}) }; for (const [k, v] of corps.entries()) { const mm = /^metadata\[(.+)\]$/.exec(k); if (mm) sub.metadata[mm[1]] = v; } }
        return rep(sub);
      }
      // (6 déc., #1189 H19) Stripe est RELU avant d'ouvrir une session : ni abonnement ni session récente chez ce client.
      if (m === 'GET' && (chemin === 'checkout/sessions' || chemin === 'subscriptions')) return rep({ data: [] });
      if (chemin === 'checkout/sessions') return rep({ id: 'cs', url: 'https://checkout.stripe.com/c/pay/cs' });
      if (chemin === 'billing_portal/sessions') return corps.get('flow_data[type]') && !portailFlux ? rep({ error: { message: 'no config' } }, 400) : rep({ url: 'https://billing.stripe.com/p/session/x' });
      return rep({ error: {} }, 404);
    }
    return rep({}, 404);
  };
  process.env.STRIPE_SECRET_KEY = 'sk_test_banc'; process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc'; process.env.STRIPE_PRIX_PRO = 'price_pro';
  try { await import('file://' + path.join(R, 'public', 'legal', 'editeur.js')); } catch (_) {}
  if (globalThis.VRM_EDITEUR) for (const k of Object.keys(globalThis.VRM_EDITEUR)) globalThis.VRM_EDITEUR[k] = 'valeur d’essai ' + k;
  let compte;
  try { compte = (await import('file://' + path.join(R, 'api', 'compte.js'))).default; } catch (e) { dit(false, 'api/compte.js se charge', e.message); return; }
  { const __D = await import('file://' + path.join(R, 'api', '_lib', 'debit-vendeur.js')); const __c = compte; if (typeof __c === 'function') compte = (...a) => { if (__D._viderDebits) __D._viderDebits(); return __c(...a); }; }   // (train app 7, frein par vendeur de charge-24dec) le banc rejoue la route des dizaines de fois : le frein vidé avant chaque appel.
  const appel = async ({ method = 'GET', mode, jeton = 'aa.bb.A', corps = null, query = {} }) => {
    const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (x) => { r.corps = x; return r; }; r.setHeader = () => {}; r.end = () => r;
    const buf = corps == null ? null : Buffer.from(JSON.stringify(corps));
    await compte({ method, query: { mode, ...query }, headers: { authorization: 'Bearer ' + jeton }, async *[Symbol.asyncIterator]() { if (buf) yield buf; } }, r);
    return r;
  };
  const sessions = () => stripe.filter((x) => x.chemin === 'checkout/sessions' && x.m === 'POST');

  await essaie('A1-A3 offre', async () => {
    reset();
    let r = await appel({ mode: 'abonnement' });
    const an = (x, p) => x && x.offres && x.offres[p] && x.offres[p].annuel;
    dit(r.code === 200 && an(r.corps, 'pro') && an(r.corps, 'pro').ouvert === false && an(r.corps, 'extension').ouvert === false && an(r.corps, 'pro').raison === undefined && !r.corps.offres.solo,
      'A1 sans prix annuel chez Stripe : formule annuelle fermée (cachée), aucune raison au vendeur', JSON.stringify(r.corps && r.corps.offres));
    r = await appel({ mode: 'abonnement', jeton: 'aa.bb.P' });
    dit(an(r.corps, 'pro') && an(r.corps, 'pro').raison === 'sans-prix-stripe', 'A1b le propriétaire lit le geste (« sans-prix-stripe »)', JSON.stringify(an(r.corps, 'pro')));
    annuels.vrm_toutes_annuel = prixS('price_pa', 'vrm_toutes_annuel', 19999, 'year');
    r = await appel({ mode: 'abonnement' });
    dit(an(r.corps, 'pro').ouvert === true && an(r.corps, 'pro').texte === '199,99 € / an' && an(r.corps, 'pro').moisOfferts === 2,
      'A2 (22 déc., 19 h 45) prix annuel des CGV : Tout VRM 199,99 € / an, « 2 mois offerts »', JSON.stringify(r.corps.offres));
    // (20 déc.) L'offre Extension : 10,00 € / mois et 100,00 € / an (= 10 mois), lus chez Stripe par leurs clés neuves.
    extMensuel = prixS('price_em', 'vrm_extension_mensuel', 999, 'month');
    annuels.vrm_extension_annuel = prixS('price_ea', 'vrm_extension_annuel', 9999, 'year');
    r = await appel({ mode: 'abonnement' });
    dit(r.corps.offres && r.corps.offres.extension && r.corps.offres.extension.ouvert === true && r.corps.offres.extension.texte === '9,99 € / mois' && an(r.corps, 'extension') && an(r.corps, 'extension').ouvert === true && an(r.corps, 'extension').texte === '99,99 € / an',
      'A2e Extension : 9,99 € / mois et 99,99 € / an, ouvertes', JSON.stringify(r.corps.offres && r.corps.offres.extension));
    annuels.vrm_extension_annuel = prixS('price_ea', 'vrm_extension_annuel', 12000, 'year');
    r = await appel({ mode: 'abonnement' });
    dit(an(r.corps, 'extension') && an(r.corps, 'extension').ouvert === false, 'A2f Extension annuelle à 120,00 € (≠ CGV 99,99 €) : fermée', JSON.stringify(an(r.corps, 'extension')));
    extMensuel = prixS('price_em', 'vrm_extension_mensuel', 1000, 'month');
    r = await appel({ mode: 'abonnement' });
    dit(r.corps.offres.extension.ouvert === false, 'A2g Extension mensuelle à 10,00 € (l’ancien prix, ≠ CGV 9,99 €) : fermée', JSON.stringify(r.corps.offres.extension));
    extMensuel = null; annuels.vrm_extension_annuel = null;
    annuels.vrm_toutes_annuel = prixS('price_pa', 'vrm_toutes_annuel', 24000, 'year');
    r = await appel({ mode: 'abonnement', jeton: 'aa.bb.P' });
    dit(an(r.corps, 'pro').ouvert === false && an(r.corps, 'pro').raison === 'prix-different' && /240,00/.test(an(r.corps, 'pro').texteStripe || ''),
      'A3 prix ≠ CGV (240,00 € ici) : fermée, le propriétaire voit le prix de Stripe', JSON.stringify(r.corps.offres));
    const rv = await appel({ mode: 'abonnement' });
    dit(an(rv.corps, 'pro').texteStripe === undefined && an(rv.corps, 'pro').texte === null, 'A3b … et le vendeur n’en lit rien');
    annuels.vrm_toutes_annuel = prixS('price_pa', 'vrm_toutes_annuel', 19999, 'month');
    r = await appel({ mode: 'abonnement' });
    dit(an(r.corps, 'pro').ouvert === false, 'A3d un prix « annuel » facturé par mois : fermée', JSON.stringify(an(r.corps, 'pro')));
    annuels.vrm_toutes_annuel = prixS('price_pa', 'vrm_toutes_annuel', 19999, 'year'); mensuelCent = 2000;
    r = await appel({ mode: 'abonnement' });
    dit(an(r.corps, 'pro').ouvert === false && r.corps.offres.pro.ouvert === false, 'A3c le mensuel fermé (prix ≠ CGV) ⇒ l’année n’est pas vendue non plus', JSON.stringify(r.corps.offres.pro));
    mensuelCent = 1999;
  });

  await essaie('A4-A5 paiement', async () => {
    reset(); partenaire = true;
    let r = await appel({ method: 'POST', mode: 'checkout', corps: { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true, intervalle: 'annuel' } });
    dit(r.code === 503 && r.corps.erreur === 'annuel-ferme' && sessions().length === 0, 'A5 annuel demandé mais fermé : 503, AUCUNE session (jamais un mensuel à la place)', `HTTP ${r.code} · ${r.corps && r.corps.erreur}`);
    r = await appel({ method: 'POST', mode: 'checkout', corps: { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true, intervalle: 'trimestre' } });
    dit(r.code === 400 && sessions().length === 0, 'A5b formule inconnue : 400, rien chez Stripe', `HTTP ${r.code}`);
    annuels.vrm_toutes_annuel = prixS('price_pa', 'vrm_toutes_annuel', 19999, 'year');
    extMensuel = prixS('price_em', 'vrm_extension_mensuel', 999, 'month');
    annuels.vrm_extension_annuel = prixS('price_ea', 'vrm_extension_annuel', 9999, 'year');
    r = await appel({ method: 'POST', mode: 'checkout', corps: { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true, intervalle: 'annuel' } });
    let s = sessions().pop();
    dit(r.code === 200 && s && s.corps.get('line_items[0][price]') === 'price_pa' && !s.corps.get('discounts[0][coupon]') && s.corps.get('subscription_data[metadata][vrm_formule]') === 'annuel',
      'A4 paiement annuel sans offre nommée ⇒ Tout VRM : le prix ANNUEL part chez Stripe, sans coupon, marqué « annuel »', s ? s.corps.toString().slice(0, 200) : `HTTP ${r.code}`);
    r = await appel({ method: 'POST', mode: 'checkout', corps: { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true, intervalle: 'annuel', plan: 'extension' } });
    s = sessions().pop();
    dit(r.code === 200 && s && s.corps.get('line_items[0][price]') === 'price_ea', 'A4b paiement annuel Extension : le prix annuel Extension', s ? s.corps.get('line_items[0][price]') : `HTTP ${r.code}`);
    r = await appel({ method: 'POST', mode: 'checkout', corps: { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true } });
    s = sessions().pop();
    dit(r.code === 200 && s && s.corps.get('line_items[0][price]') === 'price_pro' && s.corps.get('discounts[0][coupon]') === 'PART10', 'A4c sans formule : le mensuel, comme avant (avec le coupon du partenaire)', `HTTP ${r.code} ${JSON.stringify(r.corps).slice(0,200)} ` + (s ? s.corps.toString().slice(0, 200) : ""));
  });

  await essaie('A7 changer', async () => {
    reset();
    abo = { statut: 'active', client_stripe: 'cus_A', abonnement_stripe: 'sub_A', fin_periode: null, annule_fin_periode: false };
    sub.items.data[0].price = prixS('price_ea', 'vrm_extension_annuel', 9999, 'year');
    let r = await appel({ method: 'POST', mode: 'changer-plan', corps: { plan: 'pro', cgv: true, plateforme: 'vinted' } });
    const posts = () => stripe.filter((x) => x.m === 'POST' && x.chemin === 'subscriptions/sub_A');
    dit(r.code === 503 && r.corps.erreur === 'annuel-ferme' && posts().length === 0, 'A7 Extension annuelle → Tout VRM sans Tout VRM annuel : refusé, rien changé (jamais basculé en mensuel)', `HTTP ${r.code} · ${r.corps && r.corps.erreur}`);
    annuels.vrm_toutes_annuel = prixS('price_pa', 'vrm_toutes_annuel', 19999, 'year');
    r = await appel({ method: 'POST', mode: 'changer-plan', corps: { plan: 'pro', cgv: true, plateforme: 'vinted' } });
    const p = posts().find((x) => x.corps.get('items[0][price]'));   // (23 déc., lancement) le prix, puis les métadonnées (2e écriture)
    dit(r.code === 200 && p && p.corps.get('items[0][price]') === 'price_pa' && r.corps.plan === 'pro', 'A7b Extension annuelle → Tout VRM : le prix annuel Tout VRM, au prorata', p ? p.corps.toString().slice(0, 160) : `HTTP ${r.code}`);
    sub.items.data[0].price = prixS('price_ea', 'vrm_extension_annuel', 9999, 'year');
    // (19 déc., offres 20/25) le supplément par compte est RETIRÉ : rien à mêler à un Solo annuel, rien prélevé.
    const nPosts = posts().length;
    r = await appel({ method: 'POST', mode: 'compte-vendeur', corps: { action: 'ajouter-sup', uid: '1008', cgv: true, plateforme: 'vinted' } });
    dit(r.code === 410 && posts().length === nPosts, 'A7c aucun supplément mensuel mêlé à une offre annuelle (le supplément n’existe plus : 410, rien chez Stripe)', `HTTP ${r.code} · ${r.corps && r.corps.erreur}`);
    r = await appel({ mode: 'abonnement' });
    dit(r.corps.plan === 'extension' && r.corps.prixAbonnement && r.corps.prixAbonnement.intervalle === 'year', 'A6 un abonnement au prix `vrm_extension_annuel` est lu Extension (à l’année)', JSON.stringify({ plan: r.corps.plan, p: r.corps.prixAbonnement }));
  });

  await essaie('A8 portail', async () => {
    reset();
    abo = { statut: 'active', client_stripe: 'cus_A', abonnement_stripe: 'sub_A', fin_periode: null, annule_fin_periode: false };
    let r = await appel({ method: 'POST', mode: 'portail', corps: { flux: 'formule' } });
    let p = stripe.filter((x) => x.chemin === 'billing_portal/sessions').pop();
    dit(r.code === 200 && p && p.corps.get('flow_data[type]') === 'subscription_update' && p.corps.get('flow_data[subscription_update][subscription]') === 'sub_A' && p.corps.get('customer') === 'cus_A',
      'A8 « Changer de formule » : la page de gestion de SON abonnement, ouverte sur le changement d’offre', p ? p.corps.toString() : `HTTP ${r.code}`);
    portailFlux = false; stripe.length = 0;
    r = await appel({ method: 'POST', mode: 'portail', corps: { flux: 'formule' } });
    const ps = stripe.filter((x) => x.chemin === 'billing_portal/sessions');
    dit(r.code === 200 && ps.length === 2 && !ps[1].corps.get('flow_data[type]'), 'A8b portail sans changement d’offre réglé : repli sur la page ordinaire (jamais une panne)', `${ps.length} appel(s), HTTP ${r.code}`);
    stripe.length = 0;
    r = await appel({ method: 'POST', mode: 'portail', corps: {} });
    p = stripe.filter((x) => x.chemin === 'billing_portal/sessions').pop();
    dit(r.code === 200 && p && !p.corps.get('flow_data[type]'), 'A8c sans `flux` : la page ordinaire, comme avant');
  });
}

async function regleEtApp() {
  const P = await import('file://' + path.join(R, 'api', '_lib', 'plan-regle.js') + '?t=' + Date.now());
  dit(P.planDuPrix({ lookup_key: 'vrm_extension_annuel' }) === 'extension' && P.planDuPrix({ lookup_key: 'vrm_toutes_annuel' }) === 'pro' && P.planDuPrix({ lookup_key: 'vrm_solo_annuel' }) === 'solo' && P.planDuPrix({ lookup_key: 'vrm_autre_annuel' }) === null,
    'A6b la règle des plans : `vrm_extension_annuel` ⇒ Extension, `vrm_toutes_annuel` ⇒ Tout VRM, l’ancien `vrm_solo_annuel` ⇒ Solo, autre ⇒ pas su');
  dit(P.MOIS_PAYES_ANNUEL === 10, 'A6c l’année = 10 mois payés (2 offerts)', String(P.MOIS_PAYES_ANNUEL));
  const PS = lire('src/abonnement/PlansSoloPro.jsx'), RG = lire('src/ecrans/Reglages.jsx');
  dit(/a && a\.ouvert === true && typeof a\.texte === 'string' && a\.texte/.test(PS) && /const a = annuelDe\(x, plan\);\s*if \(!a\) return null;/.test(PS), 'A9 le choix Mensuel / Annuel n’existe que si le serveur a OUVERT l’annuel (jamais un bouton mort)');
  dit(/intervalle: 'annuel'/.test(RG) && /formule === 'annuel' && !!annuelDe\(e, (?:'solo'|offre)\)/.test(RG) && /ouvrirStripe\('portail', \{ flux: 'formule' \}\)/.test(RG), 'A9b l’app envoie `intervalle: annuel` au paiement, et ouvre la page de gestion sur le changement d’offre');
  dit(/data-rangee-formule="mensuel"/.test(RG) && /intervalleAbo === 'month' && anPlan/.test(RG) && /data-rangee-formule="annuel"/.test(RG), 'A9c abonné au mois : « Passer à l’année » seulement si l’annuel de SON plan est ouvert ; à l’année : « Changer de formule »');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/formuleAnnuelle.js`);
    const manque = ['formule.libelle', 'formule.mensuel', 'formule.annuel', 'formule.prixAn', 'formule.remiseMensuel', 'formule.passerAnnuel', 'formule.passerAnnuelDetail', 'formule.titre', 'formule.annuelleActuelle', 'formule.changer', 'formule.changerDetail'].filter((k) => !t.includes(`"${k}"`));
    dit(!manque.length && /ecran_formule_annuelle/.test(lire(`src/i18n/langues/${l}.js`)), `A9d textes ${l}`, manque.join(', '));
  }
  const cgv = lire('public/legal/cgv.html');
  dit(/99,99 € par an pour l’offre à 9,99 €, 199,99 € par an pour l’offre à 19,99 €, 249,99 € par an pour l’offre à 24,99 €/.test(cgv) && !/au prix de 10 mois/.test(cgv) && !/150,00 €/.test(cgv), 'A9e CGV (22 déc., 19 h 45) : 99,99 €, 199,99 € et 249,99 € par an, plus « au prix de 10 mois » (faux à un centime près), plus de 150,00 €');
  const cpt = lire('api/compte.js');
  dit(/PRIX_PRO_ANNUEL_CGV = \{ centimes: PRIX_ANNUEL_CENTIMES\.pro,/.test(cpt) && /PRIX_EXTENSION_ANNUEL_CGV = \{ centimes: PRIX_ANNUEL_CENTIMES\.extension,/.test(cpt) && /PRIX_ILLIMITE_ANNUEL_CGV = \{ centimes: PRIX_ANNUEL_CENTIMES\.illimite,/.test(cpt) && /centimes: PRIX_PRO_CENTIMES,/.test(cpt) && /centimes: PRIX_EXTENSION_CENTIMES,/.test(cpt) && /PRIX_PRO_CENTIMES = 1999;/.test(lire('api/_lib/plan-offres.js')) && /PRIX_EXTENSION_CENTIMES = 999;/.test(lire('api/_lib/plan-offres.js')) && /PRIX_PRO_ANNUEL_CENTIMES = 19999;/.test(lire('api/_lib/plan-offres.js')) && !/PRIX_SOLO_CENTIMES|PRIX_SOLO_ANNUEL_CGV/.test(cpt),
    'A9f une seule valeur par prix, dans api/_lib/plan-offres.js (9,99 € et 99,99 € ; 19,99 € et 199,99 €), comme dans les CGV');
}

const MUT = [
  ['douze mois payés', 'api/_lib/plan-offres.js', 'export const PRIX_PRO_ANNUEL_CENTIMES = 19999;', 'export const PRIX_PRO_ANNUEL_CENTIMES = 23988;'],
  ['annuel mensuel accepté', 'api/compte.js', "&& p.intervalle === c.intervalle\n", '\n'],
  ['repli sur le mensuel', 'api/compte.js', `    if (!annuel.ouvert) return repondre(res, 503, { erreur: 'annuel-ferme', message: "La formule annuelle n'est pas encore ouverte : rien n'a été prélevé." });\n`, ''],
  ['coupon sur l’année', 'api/compte.js', '  if (!(ligne && ligne.client_stripe) && !veutAnnuel) {', '  if (!(ligne && ligne.client_stripe)) {'],
  ['annuel montré mensuel fermé', 'api/compte.js', 'const ouvert = !!(o && o.ouvert && mensuelOuvert);', 'const ouvert = !!(o && o.ouvert);'],
  ['changer en annuel bascule au mois', 'api/compte.js', "  if (actuel && actuel.intervalle === 'year') {", '  if (false) {'],
  ['choix sans ouverture', 'src/abonnement/PlansSoloPro.jsx', "return a && a.ouvert === true && typeof a.texte === 'string' && a.texte ?", 'return a ?'],
  ['flux portail oublié', 'api/compte.js', "    if (sub && sub.id) sessionPortail.flow_data = { type: 'subscription_update', subscription_update: { subscription: sub.id } };", ''],
];

(async () => {
  if (PROUVE && !ENFANT) {
    let rouges = 0;
    for (const [nom, f, a, b] of MUT) {
      const p = path.join(R, f), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(a)) { console.log('❌ mutation impossible (motif absent) : ' + nom); process.exit(2); }
      fs.writeFileSync(p, t.replace(a, b));
      let rouge = false;
      try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_FA_ENFANT: '1' }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      finally { fs.writeFileSync(p, t); }
      console.log((rouge ? '  ✅ rouge : ' : '  ❌ RESTE VERT : ') + nom); if (rouge) rouges++;
    }
    console.log(rouges === MUT.length ? `✅ --prouve : ${rouges}/${MUT.length} mutations rougissent` : `❌ --prouve : ${MUT.length - rouges} mutation(s) restent vertes`);
    process.exit(rouges === MUT.length ? 0 : 1);
  }
  console.log('── Le serveur (api/compte.js exécuté, faux Stripe)'); await serveur();
  console.log('── La règle et l’app'); await essaie('règle et app', regleEtApp);
  console.log(ko ? `❌ audit-formule-annuelle : ${ok} verts, ${ko} rouge(s)` : `✅ audit-formule-annuelle : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
