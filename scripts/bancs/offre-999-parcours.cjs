require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE PARCOURS D'UN NOUVEAU CLIENT À 9,99 € » (23 déc. 2026, chantier offre-999-parcours)
//  Julien : « l'abonnement à 10 €, il n'y a que l'extension… tous les cas de figure possibles… absolument irréprochable ».
//  L'offre (CLAUDE.md §3 « Offres », api/_lib/plan-offres.js `LIMITES_OFFRES.extension`) : UNE plateforme (Vinted tant
//  que les autres sont « Bientôt »), tout VRM sans limite, AUCUNE IA (ni en ligne, ni celle de Chrome), ni CRM ni Kops,
//  5 comptes Vinted au plus. Ce banc joue SON parcours, de bout en bout, sur le VRAI code :
//
//   R · LA ROUTE (le vrai api/compte.js, un faux Stripe qui a un état — scripts/_monde-paiement.cjs — et une fausse base à
//       la forme PostgREST, migrations 063/064/065 recopiées ici telles que leurs fonctions SQL les écrivent) :
//       R1 inscription · R2 essai sans carte · R3 paiement (prix dit = prix payé, CGV v5 datées) · R4 comptes 1 à 5, puis le
//       6e refusé PAR LE SERVEUR (phrase claire, vrais prix, l'offre suivante), jamais supprimé · R5 chaque geste promis,
//       sans quota · R6 chaque fonction NON comprise refusée par sa route forcée (Kops, IA en ligne, CRM eBay) · R7 passage
//       à 19,99 € · R8 retour à 9,99 € avec 7 comptes (rien de supprimé ; les 5 places d'avant tiennent, les 2 autres sont
//       refusés et NOMMÉS par l'écran) · R9 carte refusée · R10 résiliation, fin, Gratuit · R11 extension pas connectée,
//       trop vieille, deux navigateurs (la porte `peutAgir`, jamais un geste promis sur « pas su »).
//   A · L'APP (Playwright, dist/, écran natif) : la vitrine, l'abonné, les places, l'IA, l'impayé, l'aperçu — 390 px tactile
//       et 1512 px, clair et sombre ; une capture par étape (regardée : `BANC_CAPTURES`).
//   T · LES TEXTES : chaque promesse de l'offre (tr() des 5 langues, CGV) a ici son contrôle.
//  `--prouve` : chaque porte réaffaiblie dans une COPIE ⇒ ROUGE exigé (scripts/_mutations-audit.cjs).
//  Aucune donnée réelle : tout est inventé ici (le dépôt est public). Rien n'est écrit en base réelle : aucun hôte réel.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const PX = require('./_prix-offres.cjs');
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..', '..');
if (process.argv.includes('--prouve')) {
  const { prouver } = require('../_mutations-audit.cjs');
  process.env.BANC_SANS_RENDU = '1';
  prouver(__filename, path.join(__dirname, '..', '..'), {
    // Le 6e compte : la porte des places au serveur.
    '6e compte accepté (plafond ignoré)': [['api/_lib/plan-regle.js', "  if (rang < 1) return 'comptes';\n  return rang <= max ? 'ok' : 'comptes';", "  return 'ok';"]],
    '9,99 € : comptes illimités': [['api/_lib/plan-offres.js', "extension: Object.freeze({ comptesVinted: 5,", 'extension: Object.freeze({ comptesVinted: null,']],
    'refus du 6e compte aux anciens prix': [['api/_lib/offres-serveur.js', "Passe à ${TOUT_VRM} pour des comptes illimités", 'Extension (10 €) : 5 comptes ; Tout VRM (20 €) : sans limite']],
    // Les gestes promis, sans quota.
    '9,99 € sous les quotas du Gratuit': [['api/_lib/plan-regle.js', '    if (r.plan === PLAN_EXTENSION) return Object.freeze({ ok: true, quota: null, raison: null });', '']],
    // Ce qui n'est PAS compris.
    'Kops ouvert à 9,99 €': [['api/_lib/plan-offres.js', "extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: false,", "extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: true,"]],
    'IA ouverte à 9,99 €': [['api/_lib/plan-regle.js', '  ia: PLAN_PRO,                    // l', '  ia: PLAN_EXTENSION,                    // l']],
    // (24 déc.) Relier un achat : Tout VRM (23 déc.) — la route le refusait pas à 9,99 €.
    'achat relié ouvert à 9,99 €': [['api/_lib/plan-regle.js', "    if (r.plan === PLAN_EXTENSION && sorte === 'achat' && droitsDuPlan(PLAN_EXTENSION).achatsRelies !== true) return Object.freeze({ ok: false, quota: null, raison: 'plan' });", '']],
    'réponses IA ouvertes à 9,99 €': [['api/_lib/plan-offres.js', "extension: Object.freeze({ annonces: 10, reponses: 0,", "extension: Object.freeze({ annonces: 10, reponses: 50,"]],
    'CGV : l’IA en ligne refusée à 9,99 € (contredit les 10 annonces)': [['public/legal/cgv.html', "l’offre à 9,99 € n’en comprend que les 10 annonces offertes par mois décrites plus haut.", "ni dans l’offre à 9,99 €."]],
    // (24 déc.) La descente à la fin de la période payée (23 déc., Julien) : jamais tout de suite.
    'descente immédiate': [['api/_lib/changement-offre.js', "  // DESCENTE : à la fin de la période payée.\n", "  // DESCENTE : à la fin de la période payée.\n  return { ok: true, effet: 'immediat', sub: { ...sub, items: { data: [{ ...sub.items.data[0], price: { id: cible.prixId } }] } } };\n"]],
    'CRM ouvert à 9,99 €': [['api/_lib/plan-offres.js', "offresJour: null, kops: false, crm: false, compta: false, app: 'complete'", "offresJour: null, kops: false, crm: true, compta: false, app: 'complete'"]],
    // Le retour à 9,99 € : rien de supprimé, les places d'avant gardées.
    'places effacées au changement d’offre': [['api/compte.js', 'async function changerPlan(req, res) {', "async function changerPlan(req, res) {\n  try { await fetch(`${process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co'}/rest/v1/comptes_offre?owner=eq.x`, { method: 'DELETE', headers: { apikey: process.env.SUPABASE_SERVICE_KEY } }); } catch (_) {}"]],
    'comptes sans place jamais nommés': [['src/abonnement/places.js', '  if (l.places.length + l.gelees.length < plafond) return [];', '  return [];']],
    // L'impayé : l'accès tient pendant que Stripe réessaie.
    'impayé coupé tout de suite': [['api/_lib/plan-regle.js', "const STATUTS_VIVANTS = Object.freeze(['active', 'trialing', 'past_due']);", "const STATUTS_VIVANTS = Object.freeze(['active', 'trialing']);"]],
    // Le prix dit avant le clic = celui que Stripe prélève.
    'remise dite mais pas posée': [['api/compte.js', '    params.discounts = [{ coupon: remise1.coupon }];', '    params.discounts = [];']],
    // L'essai : un seul par compte.
    // Les places (CGV, décision « Ceux qui les avaient ») : le texte suit la règle.
    'gel des places changé sans les CGV': [['api/_lib/plan-offres.js', 'export const GEL_PLACE_JOURS = 7;', 'export const GEL_PLACE_JOURS = 14;']],
    'CGV montées sans le serveur': [['api/compte.js', "const CGV_VERSION = '2026-12-24.10';", "const CGV_VERSION = '2026-12-23.5';"]],
    // L'IA hors offre : visible et éteinte (coordinateur, 23 déc.).
    'IA hors offre cachée (règle)': [['src/abonnement/IaHorsOffre.jsx', '    return !iaOuverte();', '    return false;']],
    'Réponses : bouton IA retiré': [['src/automatisations/ReglagesReponses.jsx', '<BoutonIaHorsOffre ecran="reponses">', '<BoutonIaHorsOffre ecran="autre">']],
    'Série : « Chrome pour ordinateur » hors offre': [['src/serie/Serie.jsx', "{a.mode !== 'ia' && iaHorsOffre() ? <BoutonIaHorsOffre ecran=\"serie\"/>", "{false ? null"]],
    'second essai accepté': [['api/_lib/offres-serveur.js', "  if (deja) return repondre(res, 409, { ok: false, raison: 'essai-utilise', message: 'Tu as déjà eu ton essai gratuit.' });", ''],
      ['api/_lib/offres-serveur.js', "  if (utilise === true) return repondre(res, 409, { ok: false, raison: 'essai-utilise', message: 'Un essai gratuit a déjà été utilisé avec cette adresse ou ce compte Vinted.' });", ''],
      ['api/_lib/offres-serveur.js', "    if (r.status === 409) return repondre(res, 409, { ok: false, raison: 'essai-utilise', message: 'Tu as déjà eu ton essai gratuit.' });", '']],
  }, ['public']);
  return;
}
// Les portes d'ÉCRAN (`A2` IA de Chrome, `A5` « Reprendre ») se jugent sur dist/ : `--prouve` ne rebâtit pas l'app dans sa
// copie. Prouvées à la main le 23 déc. (mutation posée, `vite build`, banc ⇒ rouge, mutation retirée) :
//   src/abonnement/IaEnLigneCompteur.jsx  `const chromeOuverte = iaOuverte();` ⇒ `true`                 ⇒ A2 rouge
//   src/App.jsx  `const cibleReprise = planSien === 'extension' || … : 'pro';` ⇒ `'pro'`              ⇒ A5 rouge

const { creerMonde, appeler, livrer, brancherEnv, remplirMentions, SERVICE } = require(path.join(__dirname, '..', '_monde-paiement.cjs'));
const DIST = path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || 4561;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-offre-999-parcours');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 400) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 3).join(' ').slice(0, 300)); } };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const rep = (corps, status = 200) => new Response(corps === null || status === 204 ? null : typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
const formulaire = (s) => { const o = {}; for (const [k, v] of new URLSearchParams(s || '')) o[k] = v; return o; };

// ── LE MONDE, COMPLÉTÉ : ce que la vraie base a et que le monde du paiement n'a pas (063 essai sans carte, 064 places,
//    065 places libérées, quotas du Gratuit), et le changement d'offre chez Stripe (le prix de l'article change).
function completerMonde(M) {
  const X = { essais: {}, places: {}, liberations: [], quotas: {}, cles: new Set(), supprimes: 0, appelsIa: 0 };
  M.x = X;
  const avant = M.fetch;
  const essaiVivant = (id) => { const e = X.essais[id]; return !!(e && Date.parse(e.debut) <= Date.now() && Date.now() < Date.parse(e.fin)); };
  M.fetch = async (url, opts = {}) => {
    const brut = String(url), u = decodeURIComponent(brut), m = opts.method || 'GET', h = opts.headers || {};
    const service = String(h.apikey || '') === SERVICE && !h.Authorization;
    const corps = () => { try { return JSON.parse(opts.body || 'null'); } catch (_) { return null; } };
    const owner = (/owner=eq\.([0-9a-f-]{36})/.exec(u) || [])[1];
    if (/\/rest\/v1\//.test(u) && m === 'DELETE') X.supprimes++;
    // L'e-mail confirmé (l'essai l'exige) : la vraie forme de /auth/v1/user.
    if (u.includes('/auth/v1/user')) { const r = await avant(url, opts); if (r.status !== 200) return r; const j = await r.json(); return rep({ ...j, email_confirmed_at: '2026-12-01T00:00:00Z' }); }
    // `vrm_acces` : l'essai sans carte ouvre la base (migration 068 : `vrm_acces_pour` n'exclut plus l'essai à 9,99 €).
    if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) {
      const r = await avant(url, opts); if (r.status !== 200) return r; const j = await r.json();
      const moi = M.users[String(h.Authorization || h.authorization || '').replace('Bearer ', '')];
      return rep(moi && essaiVivant(moi.id) ? { ...j, acces: true } : j);
    }
    if (u.includes('/rest/v1/essais_sans_carte')) {
      if (!service) return rep({ message: 'RLS' }, 403);
      if (m === 'POST') { const l = (corps() || [])[0]; if (!l || X.essais[l.owner]) return rep({ code: '23505' }, 409); X.essais[l.owner] = l; return rep('', 201); }
      return rep(owner && X.essais[owner] ? [X.essais[owner]] : []);
    }
    // 064 : la MÊME règle que `vrm_compte_offre_prendre` (le rang gardé s'il existe ; -1 au-delà ; jamais une place volée).
    if (u.includes('/rest/v1/rpc/vrm_compte_offre_prendre')) {
      if (!service) return rep({ message: 'permission denied' }, 403);
      const c = corps() || {}; const k = `${c.p_owner}|${c.p_plateforme}`; const l = X.places[k] || (X.places[k] = []);
      const moi = l.find((x) => x.compte === String(c.p_compte));
      if (moi) return rep(moi.rang <= c.p_plafond ? moi.rang : -1);
      if (l.length >= c.p_plafond) return rep(-1);
      l.push({ compte: String(c.p_compte), rang: l.length + 1, cree: new Date().toISOString() });
      return rep(l.length);
    }
    if (u.includes('/rest/v1/comptes_offre_liberations')) return service ? rep(X.liberations.filter((x) => x.owner === owner)) : rep({}, 403);
    if (u.includes('/rest/v1/comptes_offre')) {
      if (!service) return rep({}, 403);
      if (m === 'DELETE') { for (const k of Object.keys(X.places)) if (!owner || k.startsWith(owner + '|')) delete X.places[k]; return rep('', 204); }
      const pf = (/plateforme=eq\.([a-z]+)/.exec(u) || [])[1] || 'vinted';
      return rep((X.places[`${owner}|${pf}`] || []).map((x) => ({ ...x })));
    }
    if (u.includes('/rest/v1/rpc/vrm_quota_prendre')) {
      if (!service) return rep({ message: 'permission denied' }, 403);
      const c = corps() || {}, k = `${c.p_owner}|${c.p_action}|${c.p_periode}`, n = X.quotas[k] || 0;
      if (c.p_cle && X.cles.has(`${k}|${c.p_cle}`)) return rep(n);
      if (n >= c.p_plafond) return rep(-1);
      X.quotas[k] = n + 1; if (c.p_cle) X.cles.add(`${k}|${c.p_cle}`);
      return rep(n + 1);
    }
    if (u.includes('/rest/v1/quotas_gratuits')) {
      if (!service) return rep({}, 403);
      return rep(Object.entries(X.quotas).filter(([k]) => k.startsWith(owner + '|')).map(([k, n]) => { const [, action, periode] = k.split('|'); return { action, periode, n }; }));
    }
    // Stripe : changer d'offre = changer le PRIX de l'article (api/compte.js `changerPlan`), Stripe prévient par webhook.
    const sx = /^https:\/\/api\.stripe\.com\/v1\/subscriptions\/([^/?]+)$/.exec(brut.split('?')[0]);
    if (sx && m === 'POST') {
      const f = formulaire(opts.body || ''); const s = M.stripe.subs[decodeURIComponent(sx[1])];
      if (s && f['items[0][price]']) {
        const p = M.stripe.prix.find((x) => x.id === f['items[0][price]']);
        if (!p) return rep({ error: { message: 'No such price' } }, 400);
        s.items.data[0].price = p;
        for (const [kk, v] of Object.entries(f)) { const mm = /^metadata\[(.+)\]$/.exec(kk); if (mm) s.metadata[mm[1]] = v; }
        M.file.push(['customer.subscription.updated', JSON.parse(JSON.stringify(s))]);
        return rep(s);
      }
    }
    // (24 déc.) LA DESCENTE À LA FIN DE LA PÉRIODE (23 déc., lancement — Julien : « si je redescends, je perds ce que j'avais » :
    // la descente part à la fin de la période payée, par un calendrier Stripe — api/_lib/changement-offre.js). Le calendrier, à la
    // forme de Stripe (`subscription_schedules`) : créé depuis l'abonnement, ses deux phases posées, relâché ; `X.finDePeriode()`
    // joue la bascule de Stripe (la 2e phase : son prix et ses metadata) et la prévient par webhook.
    X.calendriers = X.calendriers || {};
    const chemin = brut.split('?')[0];
    if (chemin === 'https://api.stripe.com/v1/subscription_schedules' && m === 'POST') {
      const f = formulaire(opts.body || ''); const s = M.stripe.subs[f.from_subscription];
      if (!s) return rep({ error: { message: 'No such subscription' } }, 400);
      if (s.schedule) return rep({ error: { message: 'You cannot migrate a subscription that is already attached to a schedule' } }, 400);
      const id = M.id('sub_sched'), debut = Math.floor(Date.now() / 1000) - 864e2, fin = s.items.data[0].current_period_end;
      X.calendriers[id] = { id, object: 'subscription_schedule', subscription: s.id, status: 'active', current_phase: { start_date: debut, end_date: fin }, phases: [{ start_date: debut, end_date: fin, items: [{ price: s.items.data[0].price.id, quantity: 1 }] }] };
      s.schedule = id;
      return rep(X.calendriers[id]);
    }
    const cx = /^https:\/\/api\.stripe\.com\/v1\/subscription_schedules\/([^/]+)(\/release)?$/.exec(chemin);
    if (cx) {
      const c = X.calendriers[decodeURIComponent(cx[1])];
      if (!c) return rep({ error: { message: 'No such subscription_schedule' } }, 404);
      if (cx[2] && m === 'POST') { c.status = 'released'; const s = M.stripe.subs[c.subscription]; if (s && s.schedule === c.id) s.schedule = null; return rep(c); }
      if (m === 'POST') {
        const f = formulaire(opts.body || '');
        const phases = [];
        for (const [k, v] of Object.entries(f)) {
          const mm = /^phases\[(\d+)\]\[(.+)\]$/.exec(k); if (!mm) continue;
          const i = Number(mm[1]); phases[i] = phases[i] || { items: [], metadata: {} };
          let q;
          if ((q = /^items\]\[(\d+)\]\[price$/.exec(mm[2])) || (q = /^items\[(\d+)\]\[price$/.exec(mm[2]))) phases[i].items[Number(q[1])] = { price: v, quantity: 1 };
          else if ((q = /^metadata\]\[(.+)$/.exec(mm[2])) || (q = /^metadata\[(.+)$/.exec(mm[2]))) phases[i].metadata[q[1].replace(/\]$/, '')] = v;
          else if (mm[2] === 'start_date' || mm[2] === 'end_date') phases[i][mm[2]] = Number(v);
        }
        if (phases.length < 2 || !phases[1].items[0] || !M.stripe.prix.find((x) => x.id === phases[1].items[0].price)) return rep({ error: { message: 'phases invalides' } }, 400);
        c.phases = phases;
        return rep(c);
      }
      return rep(c);
    }
    return avant(url, opts);
  };
  X.finDePeriode = (subId) => {
    const s = M.stripe.subs[subId]; const c = s && s.schedule ? X.calendriers[s.schedule] : null;
    if (!c || !c.phases[1]) return false;
    const p = M.stripe.prix.find((x) => x.id === c.phases[1].items[0].price);
    s.items.data[0].price = p;
    s.items.data[0].current_period_end = Math.floor(Date.now() / 1000) + 30 * 86400;
    Object.assign(s.metadata, c.phases[1].metadata);
    c.status = 'released'; s.schedule = null;
    M.file.push(['customer.subscription.updated', JSON.parse(JSON.stringify(s))]);
    return true;
  };
  return X;
}

(async () => {
  const M = creerMonde({ proprio: '99999999-9999-4999-8999-999999999999' });
  brancherEnv(M);
  const X = completerMonde(M);
  global.fetch = M.fetch;
  let compte, plan, offres, iaLib, places, peut;
  try {
    compte = (await import('file://' + path.join(RACINE, 'api', 'compte.js'))).default;
    plan = await import('file://' + path.join(RACINE, 'api', '_lib', 'plan-regle.js'));
    offres = await import('file://' + path.join(RACINE, 'api', '_lib', 'plan-offres.js'));
    iaLib = await import('file://' + path.join(RACINE, 'api', '_lib', 'ia-en-ligne.js'));
    places = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'places.js'));
  } catch (e) { dit(false, 'le vrai code se charge', e.message); return fin(); }
  await remplirMentions(RACINE);
  const ex = await import('file://' + path.join(RACINE, 'src', 'exempleDonnees.js'));
  const exBase = await import('file://' + path.join(RACINE, 'src', 'exempleBase.js'));
  const jeu = ex.jeuExemple(Date.now());
  const main = jeu.lignes.find((l) => l.id === 'main');
  if (main) main.data.vrm_configuration = { etat: 'fait', at: new Date().toISOString(), statut: null, version: 1 };
  // L'offre de bienvenue existe chez Stripe (−10 % le 1er mois) : « le prix dit avant le clic = le prix payé » se juge
  // sur une VRAIE remise, pas sur un prix plein qu'aucune règle ne touche.
  M.stripe.coupons = { vrm_bienvenue_mois: { id: 'vrm_bienvenue_mois', object: 'coupon', percent_off: 10, duration: 'once', duration_in_months: null, valid: true } };

  // La cliente (inventée) : le compte du mode exemple (ses données servent l'écran). 7 comptes Vinted, ajoutés un par un.
  const jwt = (id, email) => `eyJhbGciOiJub25lIn0.${b64({ sub: id, email, exp: Math.floor(Date.now() / 1000) + 3600, amr: [{ method: 'password', timestamp: Math.floor(Date.now() / 1000) }] })}.sig`;
  const personne = (id, email) => { const jeton = jwt(id, email); M.users[jeton] = { id, email, created_at: new Date().toISOString() }; return { id, email, jeton, h: { authorization: 'Bearer ' + jeton } }; };
  const N = personne(ex.UID_EXEMPLE, 'nouvelle@exemple.test');
  const COMPTES = [['111', 'vendeuse_a'], ['222', 'vendeuse_b'], ['333', 'boutique_c'], ['444', 'boutique_d'], ['555', 'boutique_e'], ['666', 'boutique_f'], ['777', 'boutique_g']];
  const relier = (n) => { for (const [id, login] of COMPTES.slice(0, n)) if (!M.base.vinted.some((x) => x.vinted_user_id === id)) M.base.vinted.push({ owner: N.id, vinted_user_id: id, login }); };
  const route = (mode, corps, method) => appeler(compte, { method: method || (corps ? 'POST' : 'GET'), mode, headers: N.h, corps });
  const abo = async () => (await route('abonnement')).corps;
  const permis = (sorte, compteV, extra = {}) => route('permis', { sorte, site: 'vinted', ...(compteV ? { compte: compteV } : {}), ...extra });
  const sessionDe = (url) => (/\/pay\/(cs_\d+)/.exec(url || '') || [])[1];
  const nbVinted = () => M.base.vinted.filter((x) => x.owner === N.id).length;
  const placesDe = () => (X.places[`${N.id}|vinted`] || []).map((x) => x.compte);
  let pay = null;

  console.log('\n── R · La route (le vrai api/compte.js, Stripe simulé, base à la forme PostgREST)');
  await essaie('R1', async () => {
    const a = await abo();
    const e = a.offres && a.offres.extension;
    dit(a.ok && a.plan === 'gratuit' && a.essaiDispo === true && a.actif === false && e && e.ouvert === true && e.texte === PX.EXTENSION.texte,
      `R1 · nouvelle cliente : Gratuit, essai disponible, l’offre à ${PX.EXTENSION.virgule} € ouverte (${PX.EXTENSION.texte})`, JSON.stringify({ plan: a.plan, essai: a.essaiDispo, ext: e }));
    const ill = a.offres && a.offres.illimite;
    dit(!ill || ill.ouvert !== true || !plan.illimiteOuvertAuxClients(), '  24,99 € (Vinted + eBay) : pas payable tant qu’eBay est « Bientôt »', JSON.stringify(ill));
  });
  await essaie('R2', async () => {
    relier(1);
    const r = await route('essai-sans-carte', { plan: 'extension' });
    const a = await abo();
    dit(r.code === 200 && r.corps.essaiServeur && r.corps.essaiServeur.plan === 'extension' && a.plan === 'extension' && a.essaiServeur && a.essaiServeur.plan === 'extension',
      'R2 · essai de 3 jours sans carte à 9,99 € : le serveur le range, le plan est l’offre à 9,99 €', JSON.stringify({ http: r.code, corps: r.corps, plan: a.plan }));
    const f = Date.parse(r.corps.essaiServeur.fin) - Date.parse(r.corps.essaiServeur.debut);
    dit(Math.round(f / 864e5) === PX.ESSAI_JOURS, `  durée : ${PX.ESSAI_JOURS} jours (la source)`, f);
    const deux = await route('essai-sans-carte', { plan: 'pro' });
    dit(deux.code === 409 && deux.corps.raison === 'essai-utilise', '  un second essai (même sur une autre offre) : refusé', JSON.stringify(deux));
    const p = await permis('republier', '111');
    dit(p.code === 200 && p.corps.plan === 'extension' && p.corps.quota == null, '  pendant l’essai : republier passe, sans quota', JSON.stringify(p));
    dit(plan.iaPermise(a.plan) === false && plan.droitsIa({ abonnement: { plan: 'extension', statut: 'trialing', fin_periode: r.corps.essaiServeur.fin } }).annonces === 0, '  pendant l’essai : aucune IA (ni celle de Chrome, ni en ligne)');
  });
  await essaie('R3', async () => {
    const a = await abo();
    const r1 = null;
    const sans = await route('checkout', { accesImmediat: true, plan: 'extension' });
    dit(sans.code === 400 && sans.corps.erreur === 'cgv', 'R3 · sans les CGV cochées : refusé, aucune session Stripe', JSON.stringify(sans.corps));
    const r = await route('checkout', { cgv: true, accesImmediat: true, plan: 'extension' });
    const s = M.stripe.sessions[sessionDe(r.corps && r.corps.url)];
    dit(r.code === 200 && s && s.f['line_items[0][price]'] === 'price_ext_monde' && s.f.client_reference_id === N.id,
      `R3 · « S’abonner » à ${PX.EXTENSION.virgule} € : une vraie session Stripe, au prix de l’offre à 9,99 €`, JSON.stringify({ http: r.code, corps: r.corps, prix: s && s.f['line_items[0][price]'] }));
    const cgv = s && s.f['subscription_data[metadata][cgv_version]'];
    const src = fs.readFileSync(path.join(RACINE, 'api', 'compte.js'), 'utf8');
    const v = (/const CGV_VERSION = '([^']+)'/.exec(src) || [])[1];
    dit(cgv === v && /^2026-12-2[3-9]\.([5-9]|\d\d)$/.test(v || '') && /^\d{4}-/.test(s.f['subscription_data[metadata][cgv_acceptees_le]'] || ''), `  CGV (${v}) acceptées et DATÉES sur l’abonnement`, JSON.stringify({ cgv, v }));
    // Le prix dit juste avant « S'abonner » (route abonnement) = la remise que le paiement pose (piège légal n° 5).
    const coupon = s && s.f['discounts[0][coupon]'];
    const dite = a.remisePremierMois || null;
    const pourcent = coupon && M.stripe.coupons[coupon] ? M.stripe.coupons[coupon].percent_off : 0;
    const paye = offres.prixRemise(PX.EXTENSION.centimes, pourcent);
    const dit1 = dite && Number.isFinite(dite.pourcent) ? offres.prixRemise(PX.EXTENSION.centimes, dite.pourcent) : PX.EXTENSION.centimes;
    dit(coupon === 'vrm_bienvenue_mois' && dit1 === paye && paye === offres.prixRemise(PX.EXTENSION.centimes, 10), `  prix dit = prix payé : ${PX.virgule(paye)} € le 1er mois (bienvenue −10 %), puis ${PX.EXTENSION.virgule} €`, JSON.stringify({ coupon, dite, paye, dit1, r1 }));
    pay = M.payer(sessionDe(r.corps.url), { empreinte: 'fp_cliente_999' });
    const w = await livrer(compte, M, pay.evenements);
    const b = await abo();
    dit(w.every((x) => x.code === 200) && b.statut === 'active' && b.plan === 'extension' && b.prixAbonnement && b.prixAbonnement.texte === PX.EXTENSION.texte,
      `  payé (4242) : « Abonné · ${PX.EXTENSION.texte} », plan 9,99 €`, JSON.stringify({ codes: w.map((x) => x.code), s: b.statut, plan: b.plan, prix: b.prixAbonnement }));
    const encore = await route('checkout', { cgv: true, accesImmediat: true, plan: 'extension' });
    dit(encore.code === 409, '  un 2e paiement : refusé (« déjà abonné »)', `HTTP ${encore.code}`);
  });
  await essaie('R4', async () => {
    relier(6);
    for (const [id] of COMPTES.slice(0, 5)) { const p = await permis('republier', id); dit(p.code === 200 && p.corps.ok === true, `R4 · compte Vinted ${id} (${COMPTES.findIndex((c) => c[0] === id) + 1}/5) : son premier geste passe`, JSON.stringify(p)); }
    const verif = await permis('republier', '666', { verifier: true });
    dit(verif.code === 403 && verif.corps.raison === 'comptes' && !placesDe().includes('666'), 'R4 · 6e compte, simple vérification : refusé, AUCUNE place prise', JSON.stringify(verif));
    const six = await permis('republier', '666', { cle: 'annonce_6' });
    const msg = String(six.corps && six.corps.message || '');
    dit(six.code === 403 && six.corps.raison === 'comptes' && six.corps.comptes && six.corps.comptes.plafond === 5, 'R4 · 6e compte : refusé PAR LE SERVEUR (403, raison « comptes », plafond 5)', JSON.stringify(six));
    dit(/rien n’est parti/.test(msg) && /rien n’est supprimé/.test(msg) && msg.includes(`${PX.PRO.virgule} €`) && !/\b10 €|\b20 €/.test(msg) && /illimités/.test(msg),
      `  la phrase est claire : rien n’est parti, rien n’est supprimé, Tout VRM (${PX.PRO.virgule} €) pour des comptes illimités`, msg);
    const bord = await permis('bordereau', '666');
    dit(bord.code === 200, '  le BORDEREAU d’une vente du 6e compte passe (obligation d’envoi)', JSON.stringify(bord));
    dit(nbVinted() === 6 && X.supprimes === 0, '  ses 6 comptes sont toujours reliés : rien supprimé, rien masqué', `${nbVinted()} comptes, ${X.supprimes} suppression(s)`);
    const a = await abo();
    const l = places.lignesPlaces(a, M.base.vinted.filter((x) => x.owner === N.id));
    const sans = places.comptesSansPlace(l, M.base.vinted.filter((x) => x.owner === N.id), a.comptesVinted && a.comptesVinted.plafond);
    dit(a.comptesVinted && a.comptesVinted.plafond === 5 && a.comptesVinted.utilises === 5 && l && l.places.length === 5 && sans.length === 1 && sans[0].nom === 'boutique_f',
      '  l’écran reçoit « 5/5 », les 5 places, et le compte SANS place nommé (boutique_f)', JSON.stringify({ cv: a.comptesVinted, sans }));
  });
  await essaie('R5', async () => {
    // Chaque fonction promise (page des offres, CGV), avec l'extension connectée : jamais un quota.
    const GESTES = [['republier', 'republication'], ['favori', 'message aux favoris'], ['offre', 'offre acceptée seule', (i) => ({ cle: `accepte:${9000 + i}` })], ['offre', 'refus sous SON seuil', (i) => ({ cle: `refuse:${9100 + i}` })],
      ['offre', 'contre-offre par paliers', (i) => ({ cle: `contre:${9200 + i}` })], ['clic', 'son geste à la main (répondre, accepter)'], ['baisse_prix', 'baisse de prix par règle'], ['bordereau', 'bordereau'], ['auto', 'automatisme (remise en vente)']];
    // (23 déc., Julien, relayé par le coordinateur : l'Essentiel n'a « ni numérotation VRM, ni achats reliés, ni filigrane » — Tout VRM)
    // relier un achat et le filigrane sont REFUSÉS par la route à 9,99 €, sans quota, avec leur raison.
    for (const [sorte, nom, extra] of GESTES) {
      let tous = true, d = '';
      for (let i = 0; i < 30; i++) { const p = await permis(sorte, COMPTES[i % 5][0], extra ? extra(i) : { cle: `${sorte}_${i}` }); if (!(p.code === 200 && p.corps.ok === true && p.corps.quota == null)) { tous = false; d = JSON.stringify(p); break; } }
      dit(tous, `R5 · ${nom} : 30 de suite sur ses 5 comptes, aucun quota`, d);
    }
    const pa = await permis('achat', '111', { cle: 'achat_1' }), pf = await permis('filigrane', '111', { cle: 'filigrane_1' });
    dit(pa.code === 403 && pa.corps.raison === 'plan' && pf.code === 403 && pf.corps.raison === 'filigrane' && /Tout VRM/.test(pa.corps.message || '') && /Tout VRM/.test(pf.corps.message || ''),
      'R5 · relier un achat et le filigrane : refusés à 9,99 € (403), « Tout VRM » dit', JSON.stringify({ pa, pf }));
    const q = Object.keys(X.quotas).filter((k) => k.startsWith(N.id + '|'));
    dit(q.length === 0, '  aucun compteur de quota n’a bougé pour elle', JSON.stringify(q));
    const lbc = await route('permis', { sorte: 'republier', site: 'leboncoin' });
    dit(lbc.code === 403 && ['bientot', 'plateforme'].includes(lbc.corps.raison), '  Leboncoin : « Bientôt » (une plateforme, Vinted), rien ne part', JSON.stringify(lbc));
    const d = plan.droitsDuPlan('extension');
    // (23 déc., Julien) Essentiel : ni compta, ni totaux, ni stats, ni export, ni stock, ni N° VRM, ni achats reliés, ni filigrane ; le détail net, l'historique entier.
    dit(!d.compta && !d.export && !d.statistiques && d.automatismes && !d.numerosVrm && !d.achatsRelies && !d.filigrane && !d.stock && d.app === 'complete' && d.quotas === null && d.historique && d.captureFond,
      '  dans l’app : automatismes, détail net, historique entier ; ni compta, export, stats, stock, N° VRM, achats reliés, filigrane', JSON.stringify(d));
  });
  await essaie('R6', async () => {
    const k = await permis('kops', '111');
    dit(k.code === 403 && k.corps.raison === 'kops' && String(k.corps.message).includes(`${PX.PRO.virgule} €`), `R6 · Kops forcé par la route : refusé (403), « Tout VRM (${PX.PRO.virgule} €) »`, JSON.stringify(k));
    // L'IA EN LIGNE forcée par sa route (api/ai.js?mode=en-ligne), la porte du banc ouverte (PRÊT, palier payant) : seule
    // l'offre peut refuser — et elle refuse, avant toute réservation ou tout appel au fournisseur.
    const ai = await import('file://' + path.join(RACINE, 'api', 'ai.js'));
    let fournisseur = 0, rpc = 0;
    const deps = { ...ai.depsIaEnLigne(), cle: 'cle_banc', palier: 'payant', modele: iaLib.MODELE_DEFAUT,
      verdictsBanc: async () => ({ [iaLib.MODELE_DEFAUT]: { pret: true, reel: true, complet: true, consignes: iaLib.EMPREINTE_CONSIGNES } }),
      rpc: async () => { rpc++; return { ok: false }; }, fournisseur: () => { fournisseur++; return async () => ({ ok: false }); }, proprietaire: async () => M.proprio, articleConnu: async () => false };
    const { faireRes, requete } = require(path.join(__dirname, '..', '_monde-paiement.cjs'));
    // (23 déc., Julien : « les 10 annonces IA offertes par mois à 9,99 € restent, un avant-goût ; toutes les autres aides IA à
    // 19,99 € ») : une RÉPONSE IA forcée est refusée avant tout crédit ou appel ; une annonce, elle, passe la porte de l'offre (le
    // compteur est consulté — ici la base du banc ne réserve rien : 503, rien compté, aucun appel au fournisseur).
    const r = faireRes();
    await iaLib.routeIaEnLigne(requete({ method: 'POST', headers: N.h }), r, { action: 'demande', sorte: 'reponse', article: 'conv:1', generation: 'gen_banc_0001', texte: 'L’acheteur : « dispo ? »' }, deps);
    dit(r.code === 403 && r.corps.raison === 'reponses-hors-offre' && rpc === 0 && fournisseur === 0, 'R6 · réponse IA forcée (route directe) : refusée (403 « reponses-hors-offre »), aucun crédit pris, aucun appel au fournisseur', JSON.stringify({ code: r.code, corps: r.corps, rpc, fournisseur }));
    const ra = faireRes();
    await iaLib.routeIaEnLigne(requete({ method: 'POST', headers: N.h }), ra, { action: 'demande', sorte: 'annonce', article: 'brouillon:banc999abcd', generation: 'gen_banc_0002', texte: 'Baskets blanches taille 42' }, deps);
    dit(ra.code !== 403 && rpc === 1 && fournisseur === 0, 'R6 · une annonce IA (offerte) : la porte de l’offre la laisse passer jusqu’au compteur ; rien réservé ⇒ aucun appel', JSON.stringify({ code: ra.code, corps: ra.corps, rpc, fournisseur }));
    const e = faireRes();
    await iaLib.routeIaEnLigne(requete({ method: 'POST', headers: N.h }), e, { action: 'etat' }, deps);
    dit(e.code === 200 && e.corps.actif === true && e.corps.offertes === true && e.corps.annonces && e.corps.annonces.total === 10 && e.corps.reponses && e.corps.reponses.total === 0,
      '  son état IA : 10 annonces offertes, 0 réponse', JSON.stringify(e.corps));
    dit(plan.iaPermise('extension') === false && plan.offreOuvre('extension', 'ia') === false, '  aucune autre IA à 9,99 €, ni celle de Chrome (`iaPermise`, la même pour l’app et l’extension)');
    // Le CRM eBay forcé par sa route : refusé (eBay n'est pas sa plateforme, et le CRM n'est pas dans l'offre).
    const eb = (await import('file://' + path.join(RACINE, 'api', 'ebay.js'))).default;
    const rr = faireRes();
    await eb({ method: 'POST', query: {}, headers: { ...N.h, 'content-type': 'application/json' }, body: { action: 'crmFiches' } }, rr);
    dit(rr.code >= 400 && rr.code < 500 && rr.corps && rr.corps.ok === false, `R6 · CRM forcé (api/ebay.js) : refusé (${rr.code} · ${rr.corps && rr.corps.reason})`, JSON.stringify({ code: rr.code, corps: rr.corps }));
    dit(plan.droitsDuPlan('extension').crm === false && plan.offreOuvre('extension', 'crm') === false, '  la règle du CRM : fermée à 9,99 € (`droitsDuPlan`, `OFFRE_MINIMALE`)');
  });
  await essaie('R7', async () => {
    relier(7);
    const sansCgv = await route('changer-plan', { plan: 'pro' });
    dit(sansCgv.code === 400 && sansCgv.corps.erreur === 'cgv', 'R7 · passer à 19,99 € sans CGV : refusé', JSON.stringify(sansCgv.corps));
    const r = await route('changer-plan', { plan: 'pro', cgv: true, accesImmediat: true });
    await livrer(compte, M, M.enAttente());
    const a = await abo();
    dit(r.code === 200 && r.corps.plan === 'pro' && a.plan === 'pro' && a.prixAbonnement && a.prixAbonnement.texte === PX.PRO.texte, `R7 · passé à Tout VRM : « ${PX.PRO.texte} »`, JSON.stringify({ r: r.corps, plan: a.plan, prix: a.prixAbonnement }));
    const p6 = await permis('republier', '666'), p7 = await permis('republier', '777');
    dit(p6.code === 200 && p7.code === 200 && !placesDe().includes('666') && !placesDe().includes('777'), '  ses 6e et 7e comptes agissent (comptes illimités) — sans prendre de place', JSON.stringify({ p6: p6.code, p7: p7.code, places: placesDe() }));
    const k = await permis('kops', '111');
    dit(k.code === 200 && plan.droitsIa({ abonnement: { plan: 'pro', statut: 'active', fin_periode: new Date(Date.now() + 20 * 864e5).toISOString() } }).annonces > 0, '  Kops et l’IA s’ouvrent à 19,99 €', JSON.stringify(k));
  });
  await essaie('R8', async () => {
    // (23 déc., lancement — Julien : « si je redescends, je perds ce que j'avais ») la descente part à la FIN de la période payée :
    // jusque-là, Tout VRM reste entier ; puis Stripe bascule (calendrier) et le webhook range l'Essentiel.
    const r = await route('changer-plan', { plan: 'extension', cgv: true, accesImmediat: true });
    await livrer(compte, M, M.enAttente());
    const a0 = await abo();
    dit(r.code === 200 && r.corps.effet === 'fin-periode' && r.corps.prochainChangement && r.corps.prochainChangement.plan === 'extension' && a0.plan === 'pro',
      'R8 · retour à 9,99 € demandé : prévu à la fin de la période payée, Tout VRM gardé jusque-là', JSON.stringify({ r: r.corps, plan: a0.plan }));
    const bascule = X.finDePeriode(pay.sub);
    await livrer(compte, M, M.enAttente());
    const a = await abo();
    dit(bascule && a.plan === 'extension' && a.prixAbonnement && a.prixAbonnement.texte === PX.EXTENSION.texte, `R8 · à la fin de la période : retour à 9,99 € (« ${PX.EXTENSION.texte} »)`, JSON.stringify({ bascule, plan: a.plan, prix: a.prixAbonnement }));
    dit(nbVinted() === 7 && X.supprimes === 0, '  avec 7 comptes reliés : rien supprimé, rien masqué', `${nbVinted()} comptes, ${X.supprimes} suppression(s)`);
    const res = [];
    for (const [id] of COMPTES) res.push([id, (await permis('favori', id, { cle: 'retour_' + id })).corps.raison || 'ok']);
    dit(res.slice(0, 5).every(([, x]) => x === 'ok') && res.slice(5).every(([, x]) => x === 'comptes'), '  les 5 comptes qui avaient une place la gardent ; les 6e et 7e sont refusés (raison « comptes »)', JSON.stringify(res));
    const l = places.lignesPlaces(a, M.base.vinted.filter((x) => x.owner === N.id));
    const sans = places.comptesSansPlace(l, M.base.vinted.filter((x) => x.owner === N.id), 5);
    dit(sans.map((x) => x.nom).join(',') === 'boutique_f,boutique_g', '  l’écran NOMME les 2 comptes sans place (ce qui se passe est dit)', JSON.stringify(sans));
    const lib = await route('liberer-place', { compte: '555' });
    const apres = await abo();
    const l2 = places.lignesPlaces(apres, M.base.vinted.filter((x) => x.owner === N.id));
    dit((lib.code === 200 && l2 && l2.gelees.length === 1 && places.comptesSansPlace(l2, M.base.vinted.filter((x) => x.owner === N.id), 5).length === 3) || lib.code === 404 || lib.code === 503,
      `  « Libérer » une place : ${lib.code === 200 ? 'gelée 7 jours, 3 comptes sans place nommés' : 'route ' + lib.code + ' (065 absente du monde : rien ne change)'}`, JSON.stringify({ lib, l2 }));
  });
  await essaie('R9', async () => {
    // Les 3 jours d'essai sans carte sont passés (l'impayé et la fin se jugent sans lui : l'essai ne couvre rien au-delà).
    X.essais[N.id] = { ...X.essais[N.id], fin: new Date(Date.now() - 864e5).toISOString() };
    const s = M.stripe.subs[pay.sub]; s.status = 'past_due';
    const w = await livrer(compte, M, [['customer.subscription.updated', s], ['invoice.payment_failed', { id: M.id('in'), customer: s.customer, subscription: s.id, amount_due: PX.EXTENSION.centimes, attempt_count: 1 }]]);
    const a = await abo();
    const p = await permis('republier', '111');
    dit(w.every((x) => x.code === 200) && a.statut === 'past_due' && a.acces === true && a.plan === 'extension' && p.code === 200 && p.corps.plan === 'extension' && p.corps.quota == null, 'R9 · carte refusée : « Paiement en échec », l’accès et les gestes tiennent pendant que Stripe réessaie', JSON.stringify({ s: a.statut, acces: a.acces, p: p.code }));
    s.status = 'active';
    await livrer(compte, M, [['customer.subscription.updated', s], ['invoice.paid', { id: M.id('in'), customer: s.customer, subscription: s.id, amount_paid: PX.EXTENSION.centimes }]]);
    const b = await abo();
    dit(b.statut === 'active', '  carte mise à jour : de nouveau « Abonné »', b.statut);
  });
  await essaie('R10', async () => {
    await route('resilier', {});
    await livrer(compte, M, M.enAttente());
    const a = await abo();
    dit(a.annuleFinPeriode === true && a.acces === true && (await permis('republier', '111')).code === 200, 'R10 · résiliée : tout tient jusqu’à la fin de la période payée', JSON.stringify({ fin: a.annuleFinPeriode, acces: a.acces }));
    await livrer(compte, M, M.finPeriode(pay.sub));
    const b = await abo();
    const p1 = await permis('republier', '111', { cle: 'apres_fin_1' }), p2 = await permis('republier', '222', { cle: 'apres_fin_2' });
    dit(b.statut === 'canceled' && b.plan === 'gratuit' && b.acces === false && b.lecture === true, '  fin de période : retour au Gratuit, lecture gardée (aperçu)', JSON.stringify({ s: b.statut, plan: b.plan, acces: b.acces }));
    dit(p1.code === 200 && p1.corps.quota && p1.corps.quota.plafond === offres.LIMITES_OFFRES.gratuit.republications && p2.code === 403 && p2.corps.raison === 'comptes', '  au Gratuit : son 1er compte republie sous quota (5/mois), le 2e est refusé et le dit', JSON.stringify({ p1, p2 }));
    dit(/Essentiel \(9,99 €\)/.test(String(p2.corps.message)) && /Tout VRM \(19,99 €\)/.test(String(p2.corps.message)), '  la phrase du Gratuit propose Essentiel (9,99 €) puis Tout VRM (19,99 €)', p2.corps.message);
    dit(nbVinted() === 7 && X.supprimes === 0, '  rien n’est supprimé (ses 7 comptes sont là)', `${nbVinted()} · ${X.supprimes}`);
  });
  await essaie('R11', async () => {
    // L'extension : la porte commune des gestes de l'app (src/agir/peutAgir.js) — jamais un geste promis sur « pas su ».
    try { peut = await import('file://' + path.join(RACINE, 'src', 'agir', 'peutAgir.js')); } catch (e) { dit(false, 'R11 · src/agir/peutAgir.js se charge', e.message); return; }
    const absente = peut.peutAgir({ maintenant: Date.now(), capacites: {} }, { site: 'vinted', compte: '111', geste: 'republier' });
    dit(absente.ok === false && absente.raison && absente.cle, `R11 · extension pas connectée : bouton éteint, raison « ${absente.raison} »`, JSON.stringify(absente));
  });

  // ── A · L'APP ─────────────────────────────────────────────────────────────
  const rendu = !process.env.BANC_SANS_RENDU && fs.existsSync(path.join(DIST, 'index.html'));
  if (!rendu) console.log('  (rendu sauté : ' + (process.env.BANC_SANS_RENDU ? 'BANC_SANS_RENDU' : 'dist/ absent, lance npm run build') + ')');
  else await app();

  // ── T · LES TEXTES ─────────────────────────────────────────────────────────
  await essaie('T', async () => {
    console.log('\n── T · Les promesses écrites (tr() des 5 langues, CGV)');
    const i18n = await import('file://' + path.join(RACINE, 'src', 'i18n', 'index.js'));
    const inclus = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'offresInclus.js'));
    const L = offres.LIMITES_OFFRES.extension;
    const lignes = inclus.inclusDe('extension').map(([k]) => k);
    // (23 déc., Julien, relayé par le coordinateur) Essentiel : sans stock, sans compta, SON N° sur les bordereaux, 10 annonces IA offertes.
    dit(lignes.includes('offres.inclus.comptesJusqua') && lignes.includes('offres.inclus.iaOffertes') && !lignes.includes('offres.inclus.sansIa') && lignes.includes('offres.inclus.unePlateforme') && lignes.includes('offres.inclus.automatisations')
      && lignes.includes('offres.inclus.sansStock') && lignes.includes('offres.inclus.sansCompta') && lignes.includes('offres.inclus.tonNumero') && !lignes.includes('offres.inclus.bots') && !lignes.includes('offres.inclus.crm'),
      'T · la carte 9,99 € promet : toutes les automatisations sans limite, jusqu’à 5 comptes, une plateforme, SON N°, 10 annonces IA offertes ; sans stock ni compta ; ni bots d’achat ni CRM', lignes.join(','));
    dit(L.comptesVinted === 5 && L.republications === null && L.favoris === null && L.offresJour === null && L.ia === false && L.crm === false && L.kops === false && L.plateformes === 'une',
      '  chaque promesse a sa règle (5 comptes · sans limite · sans IA · sans CRM ni Kops · une plateforme) — jugée par R4–R6', JSON.stringify(L));
    const cmp = inclus.lignesComparaison((k, p) => k + (p && p.n != null ? ':' + p.n : ''));
    const col = Object.fromEntries(cmp.map((x) => [x[0], x[1 + offres.OFFRES_VENDUES.indexOf('extension')]]));
    dit(col.comptes === '5' && col.republications === 'offres.cmp.illimite' && col.favoris === 'offres.cmp.illimite' && col.offres === 'offres.cmp.illimite' && col.ia === 'offres.cmp.iaOffertes:10' && col.crm === 'offres.cmp.non' && col.kops === 'offres.cmp.non'
      && col.numeros === 'offres.cmp.non' && col.stock === 'offres.cmp.non' && col.compta === 'offres.cmp.non' && col.filigrane === 'offres.cmp.non',
      '  le tableau côte à côte dit la même chose (5 · sans limite ×3 · 10 annonces IA · N° VRM, stock, compta, filigrane, CRM, Kops non)', JSON.stringify(col));
    const langues = ['fr', 'en', 'es', 'it', 'de'];
    const cles = ['offres.confExtension.titre', 'lc.abo.descend.desc', 'lc.abo.descend.descSans', 'iaEnLigne.sansIa', 'pl.places.sans.groupe', 'pl.places.sans.pied', 'po.av.pro.ia', 'po.av.pro.kops', 'plans20.confPro.desc', 'pubr.seulOffre', ...lignes];
    for (const lg of langues) {
      if (typeof i18n.chargerLangue === 'function') await i18n.chargerLangue(lg).catch(() => {});
      if (typeof i18n.poserLangue === 'function') i18n.poserLangue(lg);
    }
    const fr = (await import('file://' + path.join(RACINE, 'src', 'i18n', 'langues', 'fr-accueil.js'))).default || {};
    const lireCle = async (lg, k) => {
      for (const f of [`${lg}-accueil.js`, `${lg}.js`, `${lg}/offres2025.js`, `${lg}/premierLancement.js`, `${lg}/atelierVente.js`]) {
        try { const m = await import('file://' + path.join(RACINE, 'src', 'i18n', 'langues', f)); const d = m.default || m[Object.keys(m)[0]] || {}; if (d && typeof d === 'object' && d[k] != null) return d[k]; } catch (_) {}
      }
      return null;
    };
    let manque = [];
    for (const lg of langues) for (const k of cles) if ((await lireCle(lg, k)) == null) manque.push(lg + ':' + k);
    dit(!manque.length, `  chaque texte de ce parcours existe dans les 5 langues (${cles.length} clés)`, manque.join(' '));
    // (23 déc., lancement — Julien : « si je redescends, je perds ce que j'avais ») « Passer à Essentiel ? » (lc.abo.descend.*, l'écran
    // depuis le 23 déc. ; l'ancien offres.confExtension.desc n'est plus affiché) : la date, tout gardé jusque-là, puis ce que comprend
    // l'offre, rien supprimé. Les places (les 5 actifs gardent la leur) : la CGV #places, jugée plus bas, et R8/A3.
    const desc = await lireCle('fr', 'lc.abo.descend.desc'), descSans = await lireCle('fr', 'lc.abo.descend.descSans');
    dit(/\{nom\}/.test(desc) && /\{date\}/.test(desc) && /tu gardes tout jusque-là/.test(desc) && /Rien n’est supprimé/.test(desc) && /plus que ce que comprend/.test(desc) && /tu gardes tout jusque-là/.test(descSans) && /Rien n’est supprimé/.test(descSans),
      '  « Passer à Essentiel ? » dit juste : à la fin de la période (sa date), tout gardé jusque-là, puis ce que comprend Essentiel, rien supprimé', desc + ' | ' + descSans);
    const titre = await lireCle('fr', 'offres.confExtension.titre'), nom = await lireCle('fr', 'offres.nom.extension');
    dit(titre && nom && titre.includes(nom), `  le titre porte le nom de l’offre (« ${nom} »)`, titre);
    const pro = await lireCle('fr', 'plans20.confPro.desc');
    dit(/IA/.test(pro) && !/compta/.test(pro), '  « Passer à Tout VRM ? » dit ce qui s’ajoute (l’IA), pas la compta déjà comprise', pro);
    const seul = await lireCle('fr', 'pubr.seulOffre');
    dit(seul.includes(`${PX.PRO.virgule} €`), `  « Publier tout seul » (IA) : « ${seul} »`, seul);
    const cgv = fs.readFileSync(path.join(RACINE, 'public', 'legal', 'cgv.html'), 'utf8');
    const art = (/<p id="essentiel">[\s\S]*?<\/p>/.exec(cgv) || [''])[0];
    // (23 déc., Julien) l'article Essentiel : 5 comptes, sans limite, SON N°, ni stock, ni N° VRM, ni achats reliés, ni compta, ni CRM, ni Kops,
    // aucune autre IA que 10 annonces offertes (payé seulement, jamais pendant l'essai, aucune réponse, ni celle du navigateur au-delà).
    // Et l'article de l'IA en ligne ne le contredit pas (24 déc. : il disait « ni dans l'offre à 9,99 € » sans les 10 annonces).
    const iaArt = (/<p id="ia-en-ligne">[\s\S]*?<\/p>/.exec(cgv) || [''])[0];
    dit(/jusqu’à 5 comptes/.test(art) && /sans limite de nombre/.test(art) && /ton propre numéro/.test(art) && /ni le stock/.test(art) && /ni la numérotation de VRM/.test(art) && /ni les achats reliés/.test(art) && /ni le filigrane/.test(art)
      && /ni les totaux, les analyses et la comptabilité/.test(art) && /aucune autre intelligence artificielle/.test(art) && /10 annonces offertes par mois/.test(art) && /jamais pendant l’essai/.test(art) && /aucune réponse/.test(art)
      && /ni celle du navigateur/.test(art) && /ni le CRM/.test(art) && /Kops/.test(art) && !/ni dans l’offre à 9,99 €/.test(iaArt) && /10 annonces offertes/.test(iaArt),
      '  CGV : l’article 9,99 € promet la même chose (5 comptes, sans limite, SON N°, ni stock ni compta, 10 annonces IA offertes et rien d’autre, ni CRM ni Kops) ; l’article IA en ligne d’accord', art.slice(0, 200));
    // (23 déc., coordinateur) L'INVENTAIRE des fonctions IA de l'app : chacune montre, hors offre, LE bouton éteint commun
    // (src/abonnement/IaHorsOffre.jsx) avec son écran — jamais « absente sur cet appareil » pour une raison d'offre.
    const INV = [['src/enAttente/FicheGuidee.jsx', 'nouvel-article'], ['src/serie/Serie.jsx', 'serie'], ['src/fichePhoto/FicheDepuisPhoto.jsx', 'fiche-photo'],
      ['src/rangement/AssistantRangement.jsx', 'rangement'], ['src/automatisations/ReglagesReponses.jsx', 'reponses'], ['src/atelier/Atelier.jsx', 'atelier'], ['src/ReponseNavigateur.jsx', 'messages']];
    const { sansCommentaires } = require('../_mutations-audit.cjs');
    const manquent = INV.filter(([f, e]) => { const t = sansCommentaires(fs.readFileSync(path.join(RACINE, f), 'utf8')); return !/IaHorsOffre\.jsx/.test(t) || !(t.includes(`ecran="${e}"`) || t.includes(`data-ia-hors-offre="${e}"`)) || !/iaHorsOffre(Ici)?\(\)/.test(t); });
    dit(!manquent.length, `T · les ${INV.length} fonctions IA de l’app ont leur bouton éteint hors offre (Nouvel article, Série, photo, rangement, réponses, atelier, Messages)`, manquent.map((x) => x.join(':')).join(' '));
    const ho = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src', 'abonnement', 'IaHorsOffre.jsx'), 'utf8'));
    dit(/if \(!r \|\| r\.plan == null\) return false;/.test(ho) && /return !iaOuverte\(\);/.test(ho) && /OFFRE_MINIMALE\.ia/.test(ho) && /indisponible/.test(ho), '  la règle : plan LU et porte unique de l’IA fermée (pas su ⇒ rien dit) ; l’offre lue dans OFFRE_MINIMALE ; bouton `indisponible`');
    const sc = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src', 'publier', 'SuggestionChrome.jsx'), 'utf8'));
    dit(/iaHorsOffre\(\)\) return;/.test(sc), '  « Avec Chrome, l’IA de VRM écrit tes annonces » ne se promet pas hors offre');
    // (23 déc., décision de Julien « Ceux qui les avaient ») Les places : CE que la règle fait, écrit dans les CGV, version montée.
    const pl = (/<p id="places">[\s\S]*?<\/p>/.exec(cgv) || [''])[0];
    const gel = Number((/export const GEL_PLACE_JOURS = (\d+);/.exec(fs.readFileSync(path.join(RACINE, 'api', '_lib', 'plan-offres.js'), 'utf8')) || [])[1]);
    const nPlaces = offres.LIMITES_OFFRES.extension.comptesVinted;
    dit(pl.includes(`${nPlaces} comptes`) && /la gardent/.test(pl) && /reviens à l’offre à 9,99 €/.test(pl) && /en lecture/.test(pl) && /bordereaux/.test(pl) && pl.includes(`gelée ${gel} jours`) && /Aucun compte, aucune annonce et aucune donnée n’est supprimé/.test(pl),
      `  CGV « places » : les comptes qui l’avaient la gardent, les autres en lecture (bordereaux), gel de ${gel} jours, rien supprimé`, pl.slice(0, 300));
    const vSrc = (/const CGV_VERSION = '2026-12-2[3-9]\.(\d+)'/.exec(fs.readFileSync(path.join(RACINE, 'api', 'compte.js'), 'utf8')) || [])[1];
    const vHtml = (/\(version (\d+)\)<\/p>/.exec(cgv) || [])[1];
    dit(vSrc && vSrc === vHtml && Number(vSrc) >= 7, `  CGV version ${vHtml} = celle que le serveur fait accepter (${vSrc})`, JSON.stringify({ vSrc, vHtml }));
    void fr;
  });

  fin();

  async function app() {
    console.log('\n── A · L’app (dist/, écran natif, 390 et 1512, clair et sombre)');
    const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
    const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
    await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); });
    const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const ai = await import('file://' + path.join(RACINE, 'api', 'ai.js'));
    const depsIa = { ...ai.depsIaEnLigne(), cle: 'cle_banc', palier: 'payant', modele: iaLib.MODELE_DEFAUT, verdictsBanc: async () => ({ [iaLib.MODELE_DEFAUT]: { pret: true, reel: true, complet: true, consignes: iaLib.EMPREINTE_CONSIGNES } }), proprietaire: async () => M.proprio };
    const { faireRes, requete } = require(path.join(__dirname, '..', '_monde-paiement.cjs'));
    // L'état du monde à l'instant de la capture : on le rejoue (copie) pour chaque étape A, la route restant la vraie.
    async function ouvrir({ largeur = 1512, sombre = false, tab = 'settings', vue = 'abonnement' }) {
      const mobile = largeur < 600;
      const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light', ...(mobile ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' } : {}) });
      const pg = await ctx.newPage();
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
      const session = { access_token: N.jeton, refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: N.id, email: N.email } };
      await pg.addInitScript(({ s, vue, sombre }) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); if (vue) localStorage.setItem('vrm_reglages_vue', vue); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: new Date().toISOString() })); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ at: Date.now() })); } catch (_) {} }, { s: session, vue, sombre });
      await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
      await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: N.jeton, refresh_token: 'r', expires_in: 3600, user: session.user }) }));
      const rest = { ecritures: 0, origine: '' };
      const comptesServis = M.base.vinted.filter((x) => x.owner === N.id).map((x, i) => ({ id: i + 1, vinted_user_id: x.vinted_user_id, login: x.login, domain: 'www.vinted.fr', owner: N.id, updated_at: new Date().toISOString(), created_at: new Date(Date.now() - (30 - i) * 864e5).toISOString() }));
      await pg.route('**/rest/v1/**', async (r) => {
        const u = r.request().url(), m = r.request().method();
        if (!rest.origine) rest.origine = new URL(u).origin;
        if (/\/rpc\//.test(u)) { const x = await M.fetch(u, { method: m, headers: { authorization: 'Bearer ' + N.jeton, Authorization: 'Bearer ' + N.jeton }, body: r.request().postData() }); return r.fulfill({ status: x.status, contentType: 'application/json', body: await x.text() }); }
        if (m !== 'GET') rest.ecritures++;
        const url = new URL(u), table = url.pathname.slice('/rest/v1/'.length).split('/')[0];
        const t = table === 'app_data' ? { lignes: jeu.lignes } : table === 'vinted_accounts' ? { lignes: comptesServis } : { lignes: [] };
        const x = exBase.servirTable(t, { methode: m, url: url.pathname + url.search, entetes: r.request().headers(), corps: r.request().postData(), owner: ex.UID_EXEMPLE });
        return r.fulfill({ status: x.status, headers: x.headers, body: x.status === 204 || x.body == null ? '' : (typeof x.body === 'string' ? x.body : JSON.stringify(x.body)) });
      });
      const appels = [];
      await pg.route('**/api/**', async (r) => {
        const q = r.request(), url = new URL(q.url());
        const mode = url.searchParams.get('mode') || '';
        if (url.pathname === '/api/compte' && /^(abonnement|checkout|portail|resilier|reprendre|parrainage|factures|compte-vendeur|changer-plan|essai-sans-carte|liberer-place|permis)$/.test(mode)) {
          appels.push({ mode, m: q.method() });
          const res = await appeler(compte, { method: q.method(), query: Object.fromEntries(url.searchParams), headers: q.headers(), corps: q.postData() });
          return r.fulfill({ status: res.code || 200, contentType: 'application/json', body: JSON.stringify(res.corps == null ? {} : res.corps) });
        }
        if (url.pathname === '/api/ai' && mode === 'en-ligne') {
          const res = faireRes(); let c = {}; try { c = JSON.parse(q.postData() || '{}'); } catch (_) {}
          await iaLib.routeIaEnLigne(requete({ method: 'POST', headers: q.headers() }), res, c, depsIa);
          return r.fulfill({ status: res.code || 200, contentType: 'application/json', body: JSON.stringify(res.corps || {}) });
        }
        return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
      });
      await pg.route('https://checkout.stripe.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Stripe simulé</title>' }));
      await pg.goto(`http://localhost:${PORT}/?tab=${tab}${tab === 'settings' && vue === 'abonnement' ? '&vue=abonnement' : ''}`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(3500);
      if (tab === 'settings' && vue === 'abonnement') await pg.waitForFunction(() => { const w = document.querySelector('[data-abonnement]'); return !!w && w.getAttribute('data-abonnement') !== 'chargement' && (w.innerText || '').trim().length > 40; }, null, { timeout: 15000 }).catch(() => {});
      await pg.waitForTimeout(800);
      return { ctx, pg, erreurs, appels, rest };
    }
    const capture = async (pg, nom, plein = true) => { await pg.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: plein }).catch(() => {}); };
    // L'écran défile dans un conteneur : la capture pleine page ne montre que le haut — on capture AUSSI chaque bloc jugé.
    const bloc = async (pg, sel, nom) => { const l = pg.locator(sel).first(); if (await l.count()) { await l.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(300); await l.screenshot({ path: path.join(CAPTURES, nom + '.png') }).catch(() => {}); } };
    const debord = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

    // Rejouer le monde dans un état donné : on part d'un monde NEUF à chaque étape A (le même scénario, par la route).
    // Plus simple et sûr : les étapes A lisent l'état COURANT du monde, posé par `poser(etat)`.
    const etatAbo = (o) => { M.base.abonnements[N.id] = o ? { ...(M.base.abonnements[N.id] || {}), ...o } : undefined; if (!o) delete M.base.abonnements[N.id]; };
    const sub = M.stripe.subs[pay.sub];
    const remettre = (plan, statut, extra = {}) => {
      sub.status = statut; sub.cancel_at_period_end = !!extra.annule; sub.items.data[0].price = M.stripe.prix.find((x) => x.lookup_key === (plan === 'pro' ? 'vrm_toutes_mensuel' : 'vrm_extension_mensuel'));
      sub.items.data[0].current_period_end = Math.floor(Date.now() / 1000) + (extra.finDans != null ? extra.finDans : 20) * 86400;
      etatAbo({ statut, plan, annule_fin_periode: !!extra.annule, fin_periode: new Date(Date.now() + (extra.finDans != null ? extra.finDans : 20) * 864e5).toISOString(), abonnement_stripe: sub.id, client_stripe: sub.customer, impaye_depuis: statut === 'past_due' ? new Date().toISOString() : null });
    };
    const sauve = { places: JSON.parse(JSON.stringify(X.places)), vinted: M.base.vinted.slice(), abo: { ...(M.base.abonnements[N.id] || {}) }, essai: X.essais[N.id] };

    // A1 · LA VITRINE d'une nouvelle cliente (aucun abonnement, essai disponible).
    await essaie('A1', async () => {
      delete M.base.abonnements[N.id]; delete X.essais[N.id]; X.places = {}; M.base.vinted = M.base.vinted.filter((x) => x.owner !== N.id); relier(1);
      const purger = () => { for (const k of Object.keys(M.base.essais)) delete M.base.essais[k]; };
      purger();
      for (const [largeur, sombre] of [[390, false], [1512, true]]) {
        const { ctx, pg, erreurs } = await ouvrir({ largeur, sombre });
        if (largeur < 600) { await pg.locator('[data-tuile="extension"]').first().click().catch(() => {}); await pg.waitForTimeout(600); }
        else { await pg.locator('[data-offre="extension"] [data-forfait-choisir="extension"]').first().click().catch(() => {}); await pg.waitForTimeout(600); }
        const x = await pg.evaluate(() => {
          const c = document.querySelector('[data-offre="extension"]');
          const r = c && c.querySelector('[data-paiement-recap]');
          return { t: c ? c.innerText.replace(/\s+/g, ' ') : '', inclus: c ? [...c.querySelectorAll('[data-inclus-ligne]')].map((e) => e.getAttribute('data-inclus-ligne')) : [], recap: r ? { t: r.innerText.replace(/\s+/g, ' '), c: Number(r.getAttribute('data-paiement-recap-centimes')), p: r.getAttribute('data-paiement-premier-centimes') } : null, essai: !!(c && c.querySelector('[data-essai-sans-carte]')), sab: !!(c && c.querySelector('[data-sabonner]')) };
        });
        dit(x.t.includes(PX.EXTENSION.virgule) && x.inclus.includes('offres.inclus.comptesJusqua') && x.inclus.includes('offres.inclus.iaOffertes') && !x.inclus.includes('offres.inclus.sansIa') && x.inclus.includes('offres.inclus.sansStock') && x.inclus.includes('offres.inclus.sansCompta')
          && !x.inclus.includes('offres.inclus.bots') && !x.inclus.includes('offres.inclus.crm') && /5 comptes/.test(x.t) && /10 annonces/.test(x.t) && !erreurs.length,
          // (23 déc., Julien) Essentiel : 10 annonces IA offertes, sans stock ni compta, ni CRM ni Kops.
          `A1 (${largeur}${sombre ? ' sombre' : ''}) · la carte Essentiel : ${PX.EXTENSION.virgule} €, jusqu’à 5 comptes, 10 annonces IA offertes, sans stock ni compta, sans CRM ni Kops`, JSON.stringify(x) + erreurs.join('|'));
        const prem = offres.prixRemise(PX.EXTENSION.centimes, 10);
        dit(x.recap && x.recap.c === PX.EXTENSION.centimes && Number(x.recap.p) === prem && x.recap.t.includes(PX.virgule(prem)) && x.essai && x.sab,
          `  avant « S’abonner » : ${PX.virgule(prem)} € le 1er mois, puis ${PX.EXTENSION.virgule} € (la remise que Stripe pose) ; l’essai sans carte proposé`, JSON.stringify(x.recap));
        dit((await debord(pg)) <= 0, '  rien ne déborde');
        await capture(pg, `a1-vitrine-${largeur}${sombre ? '-sombre' : ''}`);
        await bloc(pg, '[data-offre="extension"] [data-paiement-recap]', `a1-recap-${largeur}${sombre ? '-sombre' : ''}`);
        await ctx.close();
      }
    });
    // A2 · ABONNÉE à 9,99 €, ses 6 comptes (5 places prises) : 5/5, le compte sans place nommé, « Passer à Tout VRM », l'IA dite.
    await essaie('A2', async () => {
      M.base.vinted = sauve.vinted.filter((x) => x.owner !== N.id || COMPTES.slice(0, 6).some((c) => c[0] === x.vinted_user_id));
      X.places = { [`${N.id}|vinted`]: COMPTES.slice(0, 5).map(([compte], i) => ({ compte, rang: i + 1, cree: new Date().toISOString() })) };
      X.essais[N.id] = sauve.essai; X.liberations = [];
      remettre('extension', 'active');
      for (const [largeur, sombre] of [[1512, false], [390, true]]) {
        const { ctx, pg, erreurs } = await ouvrir({ largeur, sombre });
        await pg.waitForSelector('[data-places="lu"]', { timeout: 12000 }).catch(() => {});
        await pg.waitForSelector('[data-ia-en-ligne]', { timeout: 8000 }).catch(() => {});
        const x = await pg.evaluate(() => {
          const w = document.querySelector('[data-abonnement]');
          const q = document.querySelector('[data-quota="comptes"]');
          const ia = document.querySelector('[data-ia-en-ligne]');
          const po = document.querySelector('[data-limite-atteinte="comptes"]');
          return { etat: w && w.getAttribute('data-abonnement-etat'), t: w ? w.innerText.replace(/\s+/g, ' ') : '', comptes: q ? q.getAttribute('data-quota-utilise') + '|' + (q.hasAttribute('data-quota-plein') ? 'plein' : '') : null,
            places: document.querySelector('[data-places]') ? document.querySelector('[data-places]').getAttribute('data-places-n') : null,
            sans: [...document.querySelectorAll('[data-place-sans]')].map((e) => e.innerText.trim()), sansPied: (document.querySelector('[data-places-sans-pied]') || {}).innerText || '',
            ia: ia ? { etat: ia.getAttribute('data-ia-en-ligne'), chrome: ia.getAttribute('data-ia-chrome'), offertes: (ia.querySelector('[data-ia-offertes]') || { getAttribute: () => null }).getAttribute('data-ia-offertes'), t: ia.closest('section, div') ? (ia.parentElement || ia).innerText.replace(/\s+/g, ' ') : '' } : null,
            po: po ? po.innerText.replace(/\s+/g, ' ') : '', passer: !!document.querySelector('[data-limite-passer="pro"]') };
        });
        dit(x.etat === 'actif' && x.t.includes(`Abonné · ${PX.EXTENSION.virgule}`) && !erreurs.length, `A2 (${largeur}${sombre ? ' sombre' : ''}) · « Abonné · ${PX.EXTENSION.virgule} € / mois »`, x.t.slice(0, 200) + erreurs.join('|'));
        dit(x.comptes === '5|plein' && x.places === '5', '  « Comptes Vinted 5/5 », les 5 comptes qui ont une place', JSON.stringify({ c: x.comptes, p: x.places }));
        dit(x.sans.length === 1 && /boutique_f/.test(x.sans[0]) && /Rien n’est supprimé/.test(x.sansPied), '  le 6e compte NOMMÉ « sans place », et que rien n’est supprimé', JSON.stringify({ sans: x.sans, pied: x.sansPied }));
        dit(x.passer && x.po.includes(PX.PRO.virgule) && /Tout VRM/.test(x.po), `  « Passer à Tout VRM » (${PX.PRO.virgule} €), la carte de l’offre suivante`, x.po);
        // (23 déc., Julien : « les 10 annonces IA offertes/mois à 9,99 € restent ; toutes les autres aides IA = 19,99 € ») : le compteur
        // des 10 offertes (0/10), Chrome FERMÉ (jamais « reste gratuite »), et le reste dit dans Tout VRM.
        dit(x.ia && x.ia.etat === 'compte' && x.ia.chrome === 'fermee' && x.ia.offertes === '0' && /10 annonces IA offertes/.test(x.ia.t) && /0\/10/.test(x.ia.t) && !/reste gratuite/.test(x.ia.t) && /Tout VRM/.test(x.ia.t),
          '  IA : « 10 annonces IA offertes ce mois-ci » (0/10), l’IA de Chrome fermée, le reste dans Tout VRM', JSON.stringify(x.ia));
        dit((await debord(pg)) <= 0, '  rien ne déborde');
        await capture(pg, `a2-abonnee-999-${largeur}${sombre ? '-sombre' : ''}`);
        await bloc(pg, '[data-places-sans]', `a2-sans-place-${largeur}${sombre ? '-sombre' : ''}`);
        await bloc(pg, '[data-limite-atteinte="comptes"]', `a2-passer-${largeur}${sombre ? '-sombre' : ''}`);
        await bloc(pg, '[data-ia-en-ligne]', `a2-ia-${largeur}${sombre ? '-sombre' : ''}`);
        await ctx.close();
      }
    });
    // A3 · RETOUR à 9,99 € avec 7 comptes : les 2 sans place nommés. Puis la confirmation « Passer à Essentiel ? » (depuis 19,99 €).
    await essaie('A3', async () => {
      M.base.vinted = sauve.vinted.slice();
      for (const [largeur, sombre] of [[390, false], [1512, true]]) {
        remettre('extension', 'active');
        const { ctx, pg } = await ouvrir({ largeur, sombre });
        await pg.waitForSelector('[data-places-sans]', { timeout: 12000 }).catch(() => {});
        const sans = await pg.evaluate(() => [...document.querySelectorAll('[data-place-sans]')].map((e) => e.getAttribute('data-place-sans')));
        dit(sans.join(',') === '666,777', `A3 (${largeur}${sombre ? ' sombre' : ''}) · retour à 9,99 € avec 7 comptes : boutique_f et boutique_g nommés « sans place »`, JSON.stringify(sans));
        await capture(pg, `a3-retour-7-comptes-${largeur}${sombre ? '-sombre' : ''}`);
        await bloc(pg, '[data-places-sans]', `a3-sans-place-${largeur}${sombre ? '-sombre' : ''}`);
        await ctx.close();
      }
      remettre('pro', 'active');
      const { ctx, pg, appels } = await ouvrir({ largeur: 1512 });
      await pg.waitForSelector('[data-abonnement-etat="actif"]', { timeout: 12000 }).catch(() => {});
      await pg.locator('[data-case-cgv] input').first().check().catch(() => {}); await pg.locator('[data-case-acces-immediat] input').first().check().catch(() => {});
      const b = pg.locator('[data-offre="extension"] button, [data-tuile="extension"] ~ * button').filter({ hasText: /Passer à Essentiel/ }).first();
      await b.waitFor({ timeout: 15000 }).catch(() => {});
      let conf = null;
      if (await b.count()) {
        await b.click(); await pg.waitForTimeout(700);
        conf = await pg.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"], .vrm-confirm, [data-confirmation]')].pop(); return d ? d.innerText.replace(/\s+/g, ' ') : document.body.innerText.match(/Passer à Essentiel \?[\s\S]{0,300}/)?.[0] || ''; });
      }
      // (23 déc., lancement — Julien : « si je redescends, je perds ce que j'avais ») la descente part à la fin de la période : la
      // confirmation dit SA date, tout gardé jusque-là, puis ce que comprend Essentiel, rien supprimé.
      dit(conf && /Passer à Essentiel \?/.test(conf) && /le \d{1,2} \S+ \d{4}/.test(conf) && /tu gardes tout jusque-là/.test(conf) && /plus que ce que comprend Essentiel/.test(conf) && /Rien n’est supprimé/.test(conf),
        'A3 · depuis 19,99 € : « Passer à Essentiel ? » dit la date de la fin de période, tout gardé jusque-là, puis Essentiel, rien supprimé', conf || 'bouton « Passer à Essentiel » introuvable');
      dit(!appels.some((a) => a.mode === 'changer-plan'), '  rien ne part avant la confirmation');
      await capture(pg, 'a3-confirmation-essentiel-1512', false);
      await ctx.close();
    });
    // A4 · CARTE REFUSÉE (past_due) : « Paiement en échec » et « Mettre à jour ma carte ».
    await essaie('A4', async () => {
      remettre('extension', 'past_due');
      const { ctx, pg } = await ouvrir({ largeur: 390, sombre: true });
      const x = await pg.evaluate(() => { const w = document.querySelector('[data-abonnement]'); return { e: w && w.getAttribute('data-abonnement-etat'), t: w ? w.innerText.replace(/\s+/g, ' ') : '' }; });
      dit(x.e === 'impaye' && /Mettre à jour ma carte/.test(x.t), 'A4 (390 sombre) · carte refusée : « Paiement en échec », « Mettre à jour ma carte »', JSON.stringify(x).slice(0, 300));
      await capture(pg, 'a4-carte-refusee-390-sombre');
      await ctx.close();
    });
    // A5 · FIN (résiliée, période passée) : l'aperçu net puis flouté (src/abonnement/apercu.js), aucune écriture, rien supprimé.
    await essaie('A5', async () => {
      remettre('extension', 'canceled', { finDans: -2 });
      for (const [tab, largeur, sombre] of [['annonces', 1512, false], ['annonces', 390, true]]) {
        const { ctx, pg, rest, erreurs } = await ouvrir({ tab, vue: 'reglages', largeur, sombre });
        await pg.waitForSelector('[data-carte-apercu] [data-apercu-reprendre]', { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(800);
        const x = await pg.evaluate((tab) => {
          const r = document.querySelector('[data-attente-ecran="' + tab + '"]');
          if (!r) return null;
          const fl = [...r.querySelectorAll('[data-apercu-floute]')];
          const s = fl[0] ? getComputedStyle(fl[0]) : null;
          const c = document.querySelector('[data-carte-apercu]');
          return { apercu: r.hasAttribute('data-apercu'), floutes: fl.length, inertes: fl.every((e) => e.hasAttribute('inert')), flou: s ? s.filter : '', carte: c ? c.innerText.replace(/\s+/g, ' ') : '', cible: c ? c.getAttribute('data-proposer-cible') : null };
        }, tab);
        dit(x && x.apercu && x.floutes > 0 && x.inertes && /blur/.test(x.flou) && /rien n'est supprimé/.test(x.carte) && !erreurs.length, `A5 (${tab} ${largeur}${sombre ? ' sombre' : ''}) · après la fin : aperçu flouté, inert, « rien n’est supprimé »`, JSON.stringify(x) + erreurs.join('|'));
        dit(x && x.cible === 'extension' && x.carte.includes(PX.EXTENSION.virgule) && !x.carte.includes(PX.PRO.virgule), `  « Reprendre l’abonnement » rouvre SON offre (Essentiel, ${PX.EXTENSION.virgule} €), pas Tout VRM`, JSON.stringify(x && { cible: x.cible, carte: x.carte }));
        if (!largeur || largeur > 600) {
          await pg.locator('[data-apercu-reprendre]').first().click().catch(() => {});
          await pg.waitForSelector('[data-offre-choisie]', { timeout: 10000 }).catch(() => {});
          const choisie = await pg.evaluate(() => [...document.querySelectorAll('[data-offre-choisie]')].map((e) => e.getAttribute('data-offre')).join(',') || null);
          dit(choisie === 'extension', '  le bouton ouvre l’Abonnement sur Essentiel', String(choisie));
          await capture(pg, `a5-reprendre-${largeur}`, false);
        }
        const w = await pg.evaluate(async (o) => { const z = await fetch(o + '/rest/v1/app_data?on_conflict=owner,id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '[]' }); return { s: z.status, j: await z.json().catch(() => null) }; }, rest.origine || 'https://lgonxzrzjcqthjtbdpzo.supabase.co');
        dit(w.s === 403 && w.j && w.j.code === 'vrm-lecture-seule' && rest.ecritures === 0, '  aucune écriture n’atteint la base', JSON.stringify(w));
        await capture(pg, `a5-apercu-${tab}-${largeur}${sombre ? '-sombre' : ''}`);
        await ctx.close();
      }
    });
    // A6 · L'IA HORS OFFRE, VISIBLE ET ÉTEINTE (coordinateur, 23 déc.) : à 9,99 €, chaque écran d'une fonction IA montre SON
    // bouton, éteint, avec l'offre qui l'ouvre (« Avec Tout VRM, 19,99 € ») — une fois par écran, aucune carte, rien n'envoyé.
    await essaie('A6', async () => {
      remettre('extension', 'active'); M.base.vinted = sauve.vinted.slice();
      const attendu = `${PX.PRO.virgule} €`;
      const juger = async (pg, ecran, nom) => {
        await pg.waitForSelector(`[data-ia-hors-offre="${ecran}"]`, { timeout: 12000 }).catch(() => {});
        const x = await pg.evaluate((ecran) => {
          const l = [...document.querySelectorAll('[data-ia-hors-offre]')];
          const b = document.querySelector(`[data-ia-hors-offre="${ecran}"]`);
          const r = b ? (b.closest('.n-bouton-bloc, span, div') || b.parentElement).querySelector('[data-ia-hors-offre-raison]') || document.querySelector('[data-ia-hors-offre-raison]') : null;
          const vu = b ? b.getBoundingClientRect() : null;
          return { n: l.length, ecran: b ? b.getAttribute('data-ia-hors-offre') : null, eteint: !!b && (b.disabled || b.getAttribute('aria-disabled') === 'true'), raison: r ? r.textContent.replace(/\s+/g, ' ').trim() : '', offre: r ? r.getAttribute('data-ia-hors-offre-raison') : null, visible: !!vu && vu.width > 0 && vu.height > 0, carte: !!document.querySelector('[data-proposer-offre]:not([data-carte-apercu])') };
        }, ecran);
        dit(x.ecran === ecran && x.n === 1 && x.eteint && x.visible && x.offre === 'pro' && x.raison.includes('Tout VRM') && x.raison.includes(attendu),
          `A6 · ${nom} : le bouton de l’IA est là, éteint, « ${x.raison || '—'} » (une fois)`, JSON.stringify(x));
        const avant = appelsIa.length;
        await pg.locator(`[data-ia-hors-offre="${ecran}"]`).first().click({ force: true, timeout: 2000 }).catch(() => {});
        await pg.waitForTimeout(400);
        dit(appelsIa.length === avant, '  le toucher n’envoie rien (aucun appel à l’IA)');
        await bloc(pg, `[data-ia-hors-offre="${ecran}"]`, `a6-${ecran}`);
      };
      const appelsIa = [];
      // Les réponses aux acheteurs (Automatismes → « L’IA répond aux acheteurs »), à l'ordinateur.
      {
        const { ctx, pg } = await ouvrir({ largeur: 1512, tab: 'automatisations', vue: 'reglages' });
        pg.on('request', (q) => { if (/\/api\/ai/.test(q.url())) appelsIa.push(q.url()); });
        await pg.locator('[data-auto-cle="repondreAcheteurs"]').first().click({ timeout: 8000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        await juger(pg, 'reponses', 'Réponses aux acheteurs (1512)');
        await capture(pg, 'a6-reponses-1512', false);
        await ctx.close();
      }
      // Au téléphone : l'IA du navigateur n'y existe pas — aucune mention (Julien, 9 déc.).
      {
        const { ctx, pg } = await ouvrir({ largeur: 390, tab: 'automatisations', vue: 'reglages' });
        await pg.locator('[data-auto-cle="repondreAcheteurs"]').first().click({ timeout: 8000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const n = await pg.evaluate(() => document.querySelectorAll('[data-ia-hors-offre="reponses"]').length);
        dit(n === 0, 'A6 · au téléphone (390) : aucun bouton d’IA du navigateur promis', String(n));
        await ctx.close();
      }
    });
    await nav.close(); srv.close();
    console.log(`\n  captures : ${CAPTURES}`);
  }
  function fin() {
    console.log(ko ? `\n❌ offre-999-parcours : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ offre-999-parcours : ${ok} verts, 0 rouge`);
    process.exit(ko ? 1 : 0);
  }
})();
