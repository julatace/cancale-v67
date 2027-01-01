// ════════════════════════════════════════════════════════════════════════════
//  CHAQUE ROUTE DU SERVEUR, OFFRE PAR OFFRE (1er janv. 2027, v21-offres-serveur)
//  Le tableau lisible : docs/passation/2027-01-01-offres-serveur.md.
// ════════════════════════════════════════════════════════════════════════════
//  La règle est api/_lib/plan-regle.js. `audit-acces-matrice.cjs` joue les gestes (`permis`), eBay, l'IA en ligne et le widget ; ICI, ce
//  que les 27-31 déc. ont ajouté ou que personne n'avait relu : liens partagés, calendrier, compta, N°, e-mails, notifications, passages de
//  fond. Le VRAI code est EXÉCUTÉ (api/compte.js, ebay.js, widget.js, email-rattacher.js, ship-reminders.js) contre une base en mémoire qui
//  lit les filtres PostgREST ; aucun réseau (un appel inconnu est refusé et compté), aucune donnée réelle.
//  Deux mondes : abonnement EXIGÉ (`abonnement_obligatoire` = 1) et PAS EXIGÉ (0 : tout est ouvert, à tout le monde).
//    node scripts/audit-offres-routes.cjs [--tableau | --mutation]
'use strict';
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouverMutations } = require('./_banc-abonnements.cjs');
const PROP = '99999999-9999-4999-8999-999999999999', NEUTRE = '00000000-0000-0000-0000-000000000000';
const JOUR = 864e5, dans = (j) => new Date(Date.now() + j * JOUR).toISOString();

// o = ouvert · - = fermé · ? = « pas su, réessaie » (rien ne part). Les colonnes : SITUATIONS, dans l'ordre.
const SITUATIONS = ['gratuit', 'starter-vinted', 'starter-ebay', 'pro-vinted', 'pro-ebay', 'elite', 'ancien', 'resilie', 'impaye', 'impaye-15j', 'essai-pro', 'essai-starter', 'essai-fini', 'pas-su', 'proprietaire'];
const ATTENDU = {
  //                              gra sv  se  pv  pe  el  anc res imp i15 eP  eS  eF  ?   prop
  'stock partagé : créer':       '-   -   -   o   o   o   o   -   o   -   o   -   -   o   o',
  'stock partagé : lire le lien': '-   -   -   o   o   o   o   -   o   -   o   -   -   o   o',
  'stock partagé : couper':      'o   o   o   o   o   o   o   o   o   o   o   o   o   o   o',
  'calendrier : URSSAF':         '-   -   -   o   o   o   o   -   o   -   o   -   -   o   o',
  'calendrier : colis':          '-   o   o   o   o   o   o   -   o   -   o   o   -   o   o',
  'lien du comptable : créer':   '-   -   -   o   o   o   o   -   o   -   o   -   -   o   o',
  'lien du comptable : couper':  'o   o   o   o   o   o   o   o   o   o   o   o   o   o   o',
  'N° VRM dès la capture':       '-   -   -   o   o   o   o   -   o   -   o   -   -   ?   o',
  'facture neuve':               '-   -   -   o   o   o   o   -   o   -   o   -   -   o   o',
  'widget : colis':              '-   -   o   o   o   o   o   -   o   -   o   -   -   o   o',
  'widget : sommes':             '-   -   -   o   o   o   o   -   o   -   o   -   -   o   o',
  'e-mails : lus (extension)':   '-   o   o   o   o   o   o   -   o   -   o   o   -   ?   o',
  'e-mails : N° VRM et Kops':    '-   -   -   o   o   o   o   -   o   -   o   -   -   o   o',
  'rappel URSSAF':               'x   -   -   o   o   o   o   x   o   x   o   -   x   o   o',   // x : la notification est arrêtée par l'accès (push.js)
  'prix d’achat demandé':        'x   -   -   o   o   o   o   x   o   x   o   -   x   o   o',
  'eBay : alertes d’achat (fond)': '-   -   o   -   o   o   o   -   -   -   -   -   -   o   o',
  'eBay : bénéfice des promotions': '-   -   -   -   o   o   o   -   -   -   -   -   -   ?   o',
  'Vinted → eBay (fond)':        'x   -   -   -   -   o   o   x   -   x   -   -   x   o   o',
  'IA sur les e-mails':          '-   -   -   o   o   o   -   -   -   -   -   -   -   -   -',   // abonné PAYÉ seulement ; une ligne pas lue ⇒ aucun appel
};
// Abonnement PAS exigé : tout est ouvert, à tout le monde ; l'IA (qui coûte) suit toujours l'offre PAYÉE.
const TOUJOURS_PAYE = new Set(['IA sur les e-mails']);

// ── CHAQUE MODE EST RANGÉ : une route neuve absente d'ici rend l'audit rouge (« rangée nulle part »). ───────────────────────
const T = 'toutes les offres', CLASSEMENT = {
  // l'offre décide
  aidant: 'stock', comptable: 'compta', 'facture-pro': 'compta (neuve)', 'facture-autre': 'compta (neuve)', agenda: 'URSSAF : compta ; le reste : abonné', numeroter: 'numerosVrm', permis: 'decisionGeste',
  automatismes: 'porteeApp', 'commande-etat': 'FAMILLES_PLAN', 'lignes-geste': 'FAMILLES_PLAN', 'lignes-tiers': 'bots', 'lecture-ponctuelle': 'fenêtre du Gratuit', favoris: 'decisionGeste (quota du Gratuit)',
  'bilan-mois': 'compta (cron)', 'bilan-semaine-mail': 'compta (cron)', claude: 'porteeApp + calculs (lecture)', abonnement: T,
  // l'abonnement décide, aucune offre écrite (voir « À trancher »)
  catalogue: 'abonné', superpdp: 'abonné', operations: 'abonné', equipe: 'abonné (pas ouvert)', communaute: 'abonné', 'lien-aide': 'abonné', commandes: 'base (RLS)',
};
for (const m of ['annonce', 'asset-absent', 'alertes', 'aide', 'affiliation', 'appareils', 'avatar-public', 'avis', 'canal', 'changer-plan', 'checkout', 'commandes-lire', 'compte-vendeur', 'compteur-public', 'confidentialite', 'config-extension', 'configuration-auth',
  'demarrage', 'discord', 'discord-attente', 'discord-debut', 'discord-deja', 'drapeaux', 'entreprise', 'erreurs', 'essai-dessus', 'essai-sans-carte', 'facture-lien', 'factures', 'fermer', 'formateur', 'idees', 'journal', 'lettre', 'liberer-place', 'mail-essai',
  'mes-donnees', 'mesures', 'oauth-sans-compte', 'parcours', 'parrainage', 'partenaire', 'partenaires', 'passage-calculs-vu', 'pause', 'photo', 'pilotage', 'places-lancement', 'portail', 'profil-avatar', 'prolonger-essai', 'proprietaire', 'qr-connexion',
  'rapport-extension', 'relances', 'reprendre', 'reprendre-pause', 'resilier', 'retractation', 'risques', 'sante', 'session-extension', 'signalement', 'statut-abonnement', 'statut-desabonner', 'stripe-lien', 'supprimer', 'supprimer-annuler', 'suppression-prevue',
  'usage', 'vinted-pris', 'visite', 'webhook']) CLASSEMENT[m] = T;
const CLASSE_PUSH = { retrait: T, suivi: T, retour: T, comptes: T, moderation: T, comptebloque: T, avis: T, verification: T, auto: T, 'achats-outil': 'bots (aucune ligne captée sans eux)', arret: T, veille: T, essouffle: T, baisse: T, dort: T, distance: '9,99 € et +', enligne: T, retraits: T,
  prixachat: 'achatsRelies', capte: T, serveur: T, subscribe: T, unsubscribe: T, test: T, renouveler: T };
const CLASSE_MOMENTS = { '': 'par vendeur', matin: 'par vendeur', soir: 'par vendeur', reveil: 'par vendeur', sondes: 'propriétaire', sauvegarde: 'tous', colis: 'abonné', factures: 'compta', groupe: 'abonné', alertes: 'eBay', ebayauto: 'eBay, automatismes', ebayveille: 'eBay', ebayprevues: 'eBay', mcp: 'porteeApp + calculs' };
const CLASSE_EMAILS = { preuves: T, journal: 'droitsEmails', lus: 'droitsEmails', 'adresse-unique': 'droitsEmails (extension)', 'preuve-demander': T, 'preuve-confirmer': T, reception: T, incoherences: T, incoherence: T, liste: 'propriétaire', reclasser: T, 'reclasser-journal': T };

// ── LA BASE EN MÉMOIRE (forme PostgREST) ───────────────────────────────────────────────────────────────────────────────
const rep = (c, status = 200, h = {}) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status, headers: { 'content-type': 'application/json', ...h } });
const lireChemin = (l, ch) => { let v = l; for (const k of ch.split(/->>?/)) v = v == null ? null : v[k.replace(/"/g, '')]; if (v === undefined) v = null; return /->>[^>]*$/.test(ch) && v != null && typeof v === 'object' ? JSON.stringify(v) : /->>[^>]*$/.test(ch) && v != null ? String(v) : v; };
const couper = (s) => { const o = []; let p = 0, c = '', q = false; for (const x of s) { if (x === '"') q = !q; if (!q && /[([{]/.test(x)) p++; if (!q && /[)\]}]/.test(x)) p--; if (x === ',' && !p && !q) { o.push(c); c = ''; } else c += x; } if (c) o.push(c); return o; };
const contient = (a, b) => (Array.isArray(b) ? Array.isArray(a) && b.every((x) => a.some((y) => contient(y, x))) : b && typeof b === 'object' ? !!a && typeof a === 'object' && Object.entries(b).every(([k, v]) => contient(a[k], v)) : a === b);
function juge(v, e) {
  if (e.startsWith('not.')) return !juge(v, e.slice(4));
  const i = e.indexOf('.'), o = e.slice(0, i), a = e.slice(i + 1);
  if (o === 'is') return a === 'null' ? v == null : String(v) === a;
  if (v == null) return false;
  if (o === 'eq') return String(v) === a.replace(/^"|"$/g, ''); if (o === 'neq') return String(v) !== a;
  if (o === 'in') return couper(a.slice(1, -1)).map((x) => x.replace(/^"|"$/g, '')).includes(String(v));
  if (o === 'cs') return contient(v, JSON.parse(a));
  if (/^i?like$/.test(o)) return new RegExp('^' + a.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/[*%]/g, '.*') + '$', o === 'ilike' ? 'i' : '').test(String(v));
  return { gt: String(v) > a, gte: String(v) >= a, lt: String(v) < a, lte: String(v) <= a }[o] || false;
}
const terme = (l, t) => { const m = /^(or|and)\((.*)\)$/s.exec(t); if (m) { const r = couper(m[2]).map((x) => terme(l, x)); return m[1] === 'or' ? r.some(Boolean) : r.every(Boolean); } const k = /^(.*?[^.])\.((?:not\.)?(?:is|eq|neq|gte?|lte?|in|cs|i?like)\..*)$/s.exec(t); return k ? juge(lireChemin(l, k[1]), k[2]) : false; };
const M = { app: [], abos: {}, essais: {}, obligatoire: true, jetons: {}, ligneKO: new Set(), ebay: 0, inconnus: new Set() };
const acces = (id) => {
  if (!M.obligatoire || id === PROP) return true;
  const e = M.essais[id], a = M.abos[id];
  if (e && Date.parse(e.fin) > Date.now()) return true;
  return !!a && (['active', 'trialing'].includes(a.statut) || (a.statut === 'past_due' && Date.now() - Date.parse(a.impaye_depuis || dans(0)) < 14 * JOUR));
};
let IP = 0;
M.fetch = async (url, o = {}) => {
  const u = new URL(String(url)), q = u.searchParams, meth = String(o.method || 'GET').toUpperCase(), corps = () => { try { return JSON.parse(o.body); } catch (_) { return {}; } };
  const qui = M.jetons[String((o.headers || {}).Authorization || (o.headers || {}).authorization || '').replace('Bearer ', '')];
  const p = u.pathname, owner = (q.get('owner') || '').replace(/^eq\./, '');
  if (/(^|\.)ebay\.com$/.test(u.hostname)) { M.ebay++; return rep(p.includes('oauth2/token') ? { access_token: 'banc', expires_in: 7200 } : { itemSummaries: [], total: 0 }); }
  if (!/supabase\.co$/.test(u.hostname)) { M.inconnus.add(u.hostname); return rep({}, 404); }
  if (p.endsWith('/auth/v1/user')) return qui ? rep({ id: qui, email: 'client@exemple.test', email_confirmed_at: dans(-30) }) : rep({}, 401);
  if (p.includes('/auth/v1/')) return rep({}, 404);
  if (p.endsWith('/rpc/vrm_acces_pour')) return rep(acces(corps().u));
  if (p.endsWith('/rpc/vrm_acces')) return qui ? rep({ obligatoire: M.obligatoire, proprietaire: qui === PROP, acces: acces(qui), lecture: true }) : rep({}, 401);
  if (p.includes('/rpc/')) return rep({ message: 'absente' }, 404);
  const table = p.split('/').pop();
  if (table === 'vrm_reglages') return rep(/proprietaire/.test(q.get('cle') || '') ? [{ valeur: PROP }] : [{ valeur: M.obligatoire ? '1' : '0' }]);
  if (table === 'abonnements') { if (M.ligneKO.has(owner)) return rep('<html>522</html>', 522); return rep(M.abos[owner] ? [{ owner, ...M.abos[owner] }] : []); }
  if (table === 'essais_sans_carte') return rep(M.essais[owner] ? [M.essais[owner]] : []);
  if (table !== 'app_data' && table !== 'vinted_accounts') return rep([]);
  if (table === 'vinted_accounts') return rep([]);
  const filtre = (l) => { for (const [k, v] of q) { if (['select', 'order', 'limit', 'offset', 'on_conflict'].includes(k)) continue; if (k === 'or' || k === 'and') { if (!terme(l, `${k}${v}`)) return false; } else if (!juge(lireChemin(l, k), v)) return false; } return true; };
  if (meth === 'POST') { for (const l of [].concat(corps())) { const d = M.app.find((x) => x.owner === l.owner && x.id === l.id); if (d) d.data = l.data; else M.app.push({ meta: {}, ...l }); } return rep([].concat(corps()), 201); }
  const r = M.app.filter(filtre);
  if (meth === 'PATCH') { for (const l of r) Object.assign(l, corps()); return rep(r.map((l) => ({ id: l.id, owner: l.owner }))); }
  if (meth === 'DELETE') { M.app = M.app.filter((l) => !r.includes(l)); return rep([]); }
  const sel = q.get('select');
  const out = r.slice(0, Number(q.get('limit')) || 1000).map((l) => (!sel || sel === '*' ? l : Object.fromEntries(couper(sel).map((c) => { const m = /^([A-Za-z0-9_]+):(.*)$/.exec(c); return [m ? m[1] : c.split(/->>?/).pop(), lireChemin(l, m ? m[2] : c)]; }))));
  return rep(out, 200, { 'content-range': `0-${Math.max(0, out.length - 1)}/${out.length}` });
};

// ── LES CLIENTS ─────────────────────────────────────────────────────────────────────────────────────────────────
let N = 0;
const abo = (plan, plateforme, plus = {}) => ({ statut: 'active', plan, comptes_vendeurs: plateforme ? { plateforme } : {}, fin_periode: dans(20), ...plus });
function client(s) {
  const n = ++N, id = s === 'proprietaire' ? PROP : `${String(n).padStart(8, '0')}-1111-4111-8111-111111111111`, j = `a.b.${n}`;
  const essai = (plan, pf, debut, fin) => { M.essais[id] = { plan, plateforme: pf, debut: dans(debut), fin: dans(fin) }; };
  M.jetons[j] = id;
  const A = { 'starter-vinted': abo('extension', 'vinted'), 'starter-ebay': abo('extension', 'ebay'), 'pro-vinted': abo('pro', 'vinted'), 'pro-ebay': abo('pro', 'ebay'), elite: abo('illimite', ''), ancien: abo(null, ''),
    resilie: abo('pro', 'vinted', { statut: 'canceled', fin_periode: dans(-5) }), impaye: abo('pro', 'vinted', { statut: 'past_due', impaye_depuis: dans(-2) }), 'impaye-15j': abo('pro', 'vinted', { statut: 'past_due', impaye_depuis: dans(-15) }), 'pas-su': abo('pro', 'vinted') }[s];
  if (A) M.abos[id] = A;
  if (s === 'pas-su') M.ligneKO.add(id);
  if (s === 'essai-pro') essai('pro', 'vinted', -1, 2); if (s === 'essai-starter') essai('extension', 'vinted', -1, 2); if (s === 'essai-fini') essai('pro', 'vinted', -9, -6);
  const cle = `cle${n}`.padEnd(28, 'x');
  const demain = new Date(Date.now() + JOUR).toISOString().slice(0, 10);
  const poser = (idL, data, meta = {}) => M.app.push({ owner: id, id: idL, data, meta, updated_at: dans(0) });
  poser('main', { vrm_widget_token: cle, vinted_regime: 'micro', vinted_urssaf_freq: 'mensuel', vrm_agenda_envoi: { at: Date.now(), colis: [['12', demain, '10:00', Date.now() + JOUR]] }, vinted_accounts: [] });
  poser('widget_stats', { ym: new Date().toISOString().slice(0, 7), updatedAt: new Date().toISOString(), caMois: 777, ventesMois: 3, enAttente: 778, disponible: 779, aVenir: 776, luDepuis: '2020-01-01' });
  poser('email_reception_' + 'ab'.repeat(16), { recuLe: new Date().toISOString(), at: new Date().toISOString(), etat: 'integre', type: 'suivi', sujet: 'Colis', de: 'x@exemple.test', adresse: 'a@exemple.test', resume: { t: 'suivi', tr: 'chronopost', st: 'transit', s: '31234567', n: '142', a: 'Article inventé' } });
  poser('kops_index', { i: { x900001: 'route|900001', s31234567: 'route|900001' } });
  poser('vrm_operations_v1', { veilles: [{ id: 'v1', nom: 'Recherche', recherche: 'baskets inventées', alerte: true, criteres: { q: 'baskets inventées', mots: 'baskets inventées' } }] });
  return { s, id, j, n, cle, H: { authorization: 'Bearer ' + j } };
}
const res = () => { const r = { code: 200, corps: null, h: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (c) => { r.corps = c; return r; }; r.setHeader = (k, v) => { r.h[k] = v; }; r.end = (c) => { if (c != null) r.corps = Buffer.isBuffer(c) ? c.toString() : c; r.code = r.statusCode || r.code; return r; }; r.send = r.end; return r; };
const requete = (x) => { const b = x.corps == null ? null : Buffer.from(JSON.stringify(x.corps)); return { method: x.method || 'GET', query: x.query || {}, headers: x.headers || {}, ...(x.body ? { body: x.body } : {}), async *[Symbol.asyncIterator]() { if (b) yield b; } }; };
const importer = (f) => import('file://' + path.join(RACINE, f));

(async () => {
  if (process.argv.includes('--mutation') || process.argv.includes('--prouve')) return muter();
  Object.assign(process.env, { SUPABASE_SERVICE_KEY: 'cle-service-de-banc', VRM_OWNER_UID: PROP, CRON_SECRET: 'cron-de-banc', EBAY_APP_ID: 'app-de-banc', EBAY_CERT_ID: 'secret-de-banc' });
  delete process.env.VAPID_PRIVATE_KEY; delete process.env.STRIPE_SECRET_KEY;
  global.fetch = M.fetch; console.warn = () => {};
  const compte = (await importer('api/compte.js')).default, ebay = (await importer('api/ebay.js')).default, widget = (await importer('api/widget.js')).default, emails = (await importer('api/email-rattacher.js')).default, ship = await importer('api/ship-reminders.js');
  const pv = await importer('api/_lib/plan-vendeur.js'), ab = await importer('api/_lib/abonnement.js'), os = await importer('api/_lib/offres-serveur.js'), ow = await importer('api/_lib/owner.js'), pa = await importer('api/_lib/prix-achat-demande.js'), ia = await importer('api/_lib/email-ia-secours.js'), auto = await importer('api/_lib/ebay-automatismes.js');
  const en = await importer('api/_lib/ia-en-ligne.js');
  const neuf = () => { pv.oublierPlans(); ab.oublierAcces(); os.oublierAccesBase(); };
  const appel = async (f, x) => { neuf(); const r = res(); await f(requete(x), r); return r; };
  const C = (c, mode, method, corps, query = {}) => appel(compte, { method, query: { mode, ...query }, headers: c ? c.H : { 'x-forwarded-for': `10.0.${IP >> 8}.${IP++ % 256}` }, corps });
  const oui = (x) => (x ? 'o' : '-');

  const jouer = async (c) => {
    const R = {}, vue = { items: [{ num: '12', lieu: 'Étagère 1', titre: 'Article inventé', photo: '' }] };
    // Le stock partagé : créer, puis ouvrir le lien SANS session (créé par un Pro : on pose la ligne et l'index comme lui), puis couper.
    { const r = await C(c, 'aidant', 'POST', { action: 'creer', vue }); R['stock partagé : créer'] = oui(r.code === 200);
      if (r.code !== 200 && ![402, 403].includes(r.code)) R['stock partagé : créer'] = '!' + r.code;
      const mem = { ...M.abos[c.id] }, e = M.essais[c.id], ob = M.obligatoire; M.obligatoire = false;   // le temps de créer le lien : tout est ouvert
      const cr = await C(c, 'aidant', 'POST', { action: 'creer', vue }); M.obligatoire = ob; if (M.abos[c.id]) M.abos[c.id] = mem; if (e) M.essais[c.id] = e;
      const jeton = String(((cr.corps || {}).liens || [{}])[0].url || '').split('/a/')[1];
      const l = await C(null, 'aidant', 'GET', null, { j: jeton }); R['stock partagé : lire le lien'] = oui(l.code === 200 && l.corps.vue.items.length === 1);
      const lienId = ((cr.corps || {}).liens || [{}])[0].id; const k = await C(c, 'aidant', 'POST', { action: 'couper', id: lienId }); R['stock partagé : couper'] = oui(k.code === 200); }
    { const cr = await C(c, 'agenda', 'POST', { action: 'creer' }); const f = String((cr.corps || {}).url || '').split('/agenda/')[1];
      const r = await C(null, 'agenda', 'GET', null, { f }); const t = String(r.corps || '');
      R['calendrier : URSSAF'] = oui(/SUMMARY:D.claration URSSAF/.test(t)); R['calendrier : colis'] = oui(/Colis N°12/.test(t)); }
    { const r = await C(c, 'comptable', 'POST', { action: 'creer', jours: 30, compta: {} }); R['lien du comptable : créer'] = r.code === 200 ? 'o' : [402, 403].includes(r.code) ? '-' : '!' + r.code;
      const k = await C(c, 'comptable', 'POST', { action: 'couper' }); R['lien du comptable : couper'] = k.code === 200 && k.corps.actif === false ? 'o' : '-'; }
    { const r = await C(c, 'numeroter', 'POST', { uid: '123456' }); R['N° VRM dès la capture'] = r.code === 403 ? '-' : r.code === 503 && (r.corps || {}).raison === 'pas-su' && !(r.corps || {}).quoi ? '?' : 'o'; }
    // Une facture neuve : l'accès (402 « abonnement ») ou l'offre (402 « offre ») ; passée ⇒ la vente inventée n'est pas prouvée (409).
    { const r = await C(c, 'facture-pro', 'POST', { action: 'emettre', tx: '900001', confirme: true }); R['facture neuve'] = r.code === 402 ? '-' : 'o'; }
    { const r = await appel(widget, { method: 'GET', query: { k: c.cle } }); const t = JSON.stringify(r.corps || {});
      R['widget : colis'] = oui(r.code === 200 && r.corps.ship && Number.isInteger(r.corps.ship.total)); R['widget : sommes'] = oui(['776', '777', '778', '779'].every((x) => t.includes(x)));
      if (R['widget : sommes'] === '-' && /77[6-9]/.test(t)) R['widget : sommes'] = 'fuite'; }
    { const ext = await appel(emails, { method: 'GET', query: { mode: 'journal', par: 'extension' }, headers: c.H }); R['e-mails : lus (extension)'] = ext.code === 200 ? 'o' : ext.code === 503 ? '?' : '-';
      const r = await appel(emails, { method: 'GET', query: { mode: 'journal' }, headers: c.H }), e = ((r.corps || {}).emails || [])[0] || {};
      const num = !!(e.resume && e.resume.n), kops = !!e.achatOutil; R['e-mails : N° VRM et Kops'] = num && kops ? 'o' : !num && !kops ? (r.code === 200 && e.id ? '-' : '!' + r.code) : num ? 'n° seul' : 'kops seul'; }
    { neuf(); const r = await ow.contexteVendeur.run({ owner: c.id }, () => ship._banc.traiterVendeurApresRelecture()); const ferme = (x) => /offre sans compta/.test(String(x));
      R['rappel URSSAF'] = ferme(r.urssaf) && ferme(r.fiscal) ? '-' : ferme(r.urssaf) !== ferme(r.fiscal) ? 'moitié' : 'o'; }
    { neuf(); process.env.VRM_NOTIF_HORLOGE = '2027-01-15T12:00:00Z'; const r = await ow.contexteVendeur.run({ owner: c.id }, () => pa.notifierPrixAchat({ ventes: [{ tx: '900001', uid: '123456', num: '12', eur: 20 }] })); delete process.env.VRM_NOTIF_HORLOGE; R['prix d’achat demandé'] = oui(r.raison !== 'hors de l’offre'); }
    { const avant = M.app; M.app = M.app.filter((l) => l.owner === c.id || l.owner === NEUTRE); M.ebay = 0; const r = await appel(ship.default, { method: 'GET', query: { moment: 'alertes' }, headers: { authorization: 'Bearer cron-de-banc' } }); M.app = [...avant.filter((l) => !M.app.includes(l)), ...M.app.filter((l) => l.owner !== NEUTRE)];
      R['eBay : alertes d’achat (fond)'] = r.code === 200 ? oui(r.corps.traites === 1) : '!' + r.code; }
    { const r = await appel(ebay, { method: 'POST', headers: c.H, body: { action: 'promorentable' } }); const x = String((r.corps || {}).reason || ''); R['eBay : bénéfice des promotions'] = x === 'pas-su' ? '?' : oui(!['abonnement', 'offre', 'offre-plateforme', 'offre-compta', 'bientot'].includes(x)); }
    { neuf(); R['Vinted → eBay (fond)'] = oui(await pv.deuxSitesOuverts(c.id)); }
    { const r = await ia.lireParIa({ owner: c.id, from: 'no-reply@vinted.fr', subject: 'Votre colis est disponible : code de retrait', texte: 'Bonjour, votre colis est disponible au relais. Le code est quelque part dans ce texte inventé.'.repeat(2) }, { allumee: true, cle: 'k', palier: 'payant', modele: 'm', choixVendeur: async () => true, verdictsBanc: async () => ({ m: { pret: true, reel: true, complet: true, consignes: en.EMPREINTE_CONSIGNES } }), lireAbonnement: async (o) => (M.ligneKO.has(o) ? undefined : M.abos[o] || null), prendrePlafond: async () => ({ ok: false, raison: 'arrivé-au-plafond' }) });
      R['IA sur les e-mails'] = r.raison === 'arrivé-au-plafond' ? 'o' : ['pas-abonne', 'pas-su'].includes(r.raison) ? '-' : '!' + r.raison; }
    return R;
  };

  let ok = 0, ko = 0;
  const dit = (b, t, d = '') => { if (b) ok++; else ko++; if (!b || !process.env.AUDIT_SILENCE) console.log(`${b ? '✅' : '❌'} ${t}${!b && d ? ' — ' + d : ''}`); };
  const lu = { 1: {}, 0: {} };
  for (const ob of [1, 0]) for (const s of SITUATIONS) { M.app = []; M.abos = {}; M.essais = {}; M.ligneKO = new Set(); M.obligatoire = ob === 1; lu[ob][s] = await jouer(client(s)); }
  if (process.argv.includes('--tableau')) for (const ob of [1, 0]) { console.log(`\nabonnement_obligatoire = ${ob}\n| | ${SITUATIONS.join(' | ')} |\n|---|${SITUATIONS.map(() => '---').join('|')}|`); for (const k of Object.keys(ATTENDU)) console.log(`| ${k} | ${SITUATIONS.map((s) => lu[ob][s][k]).join(' | ')} |`); }
  for (const [k, l] of Object.entries(ATTENDU)) {
    const att = l.trim().split(/\s+/);
    for (const ob of [1, 0]) {
      const ec = SITUATIONS.map((s, i) => { const a = ob === 1 ? att[i] : TOUJOURS_PAYE.has(k) ? att[i] : 'o'; return a === 'x' || lu[ob][s][k] === a ? null : `${s} : attendu ${a}, lu ${lu[ob][s][k]}`; }).filter(Boolean);
      dit(att.length === SITUATIONS.length && !ec.length, `${ob === 1 ? 'abonnement exigé' : 'pas exigé     '} · ${k}`, ec.join(' · '));
    }
  }
  // ── RANGÉ QUELQUE PART ──
  const src = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
  const manque = (lus, table, quoi) => dit(lus.size > 3 && [...lus].every((m) => Object.prototype.hasOwnProperty.call(table, m)) && Object.keys(table).every((m) => lus.has(m)), quoi, `pas rangés : ${[...lus].filter((m) => !(m in table)).join(', ') || '—'} · disparus : ${Object.keys(table).filter((m) => !lus.has(m)).join(', ') || '—'}`);
  const cpt = src('api/compte.js');
  manque(new Set([...cpt.slice(cpt.indexOf('export default async function handler')).matchAll(/mode\s*===\s*'([a-z-]+)'/g)].map((m) => m[1])), CLASSEMENT, 'chaque mode de /api/compte a son offre écrite');
  manque(new Set([...src('api/push.js').matchAll(/\.action === '([a-z-]+)'/g)].map((m) => m[1])), CLASSE_PUSH, 'chaque action de /api/push a son offre écrite');
  manque(new Set([...src('api/email-rattacher.js').matchAll(/mode === '([a-z-]+)'/g)].map((m) => m[1])), CLASSE_EMAILS, 'chaque mode de /api/email-rattacher a son offre écrite');
  manque(new Set(ship.MOMENTS_CONNUS), CLASSE_MOMENTS, 'chaque passage planifié a son offre écrite');
  // Toute SOMME du widget passe par la liste fermée : un champ neuf lu du porte-monnaie ou d'un « à venir » y est aussi.
  const regle = await importer('api/_lib/plan-regle.js');
  // (le solde et « à venir » sont retirés par api/widget.js lui-même : la ligne « widget : sommes » ci-dessus le juge sur la VRAIE réponse)
  dit(['moneyMonth', 'received', 'pending'].every((k) => regle.CHAMPS_CALCULS_WIDGET.includes(k)) && /available: soldeOuvert &&[^\n]*[\s\S]{0,200}aVenir: soldeOuvert &&/.test(src('api/widget.js')), 'le solde et « à venir » du widget sont des sommes');
  // Starter : le nombre de ventes d'un essai, jamais la somme, dans un e-mail.
  const cy = await importer('api/_lib/cycle-mails.js'), ch = { debut: Date.now() - 3 * JOUR, comptes: 1, ventes: { etat: 'su', n: 4, eur: 321.5 } };
  dit(/321/.test(JSON.stringify(cy.lignesChiffres(ch, 'fr'))) && !/321/.test(JSON.stringify(cy.lignesChiffres(ch, 'fr', { sansMontants: true }))) && /4/.test(JSON.stringify(cy.lignesChiffres(ch, 'fr', { sansMontants: true })[0])), 'e-mails de l’essai : à 9,99 €, le nombre de ventes sans la somme');
  const rp = await importer('api/_lib/rappel-prelevement.js'), t = (plan) => rp.texteRappel({ essai: true, plan, centimes: 999, date: dans(3), owner: PROP, chiffres: ch });
  dit(!/321/.test(t('extension').texte) && /321/.test(t('pro').texte), 'rappel de fin d’essai : la somme des ventes dès 19,99 € seulement');
  // Le moteur Vinted → eBay demande l'offre des deux sites AVANT de publier (le moteur entier est joué par audit-vinted-vers-ebay).
  dit(typeof auto.passerUnCompte === 'function' && /k\.deuxSites === false\) await saute\('vinted', '', '', 'offre'\);\s*else if \(R\.vinted\.actif/.test(src('api/_lib/ebay-automatismes.js')), 'le moteur de fond Vinted → eBay se tait hors d’Elite, et le dit');
  dit(M.inconnus.size === 0, 'aucun appel vers un autre site', [...M.inconnus].join(', '));
  console.log(`\naudit-offres-routes : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ audit-offres-routes a planté :', e); process.exit(1); });

function muter() {
  const r = (a, b) => (s) => (s.includes(a) ? s.replace(a, b) : s);
  const restees = prouverMutations(__filename, RACINE, [
    ['stock partagé sans offre', 'api/compte.js', r("horsOffre: (o) => fonctionFermee(o, 'stock'), ", '')],
    ['stock partagé : le lien survit à la descente', 'api/_lib/aidant-lien.js', r("(await deps.horsOffre(owner)) === true", 'false')],
    ['lien du comptable créé sans abonnement', 'api/compte.js', r("if (req.method === 'POST' && (await accesVendeur(user.id)) === false) return", 'if (false) return')],
    ['lien du comptable impossible à couper', 'api/compte.js', r("if (user && !(corps && corps.action === 'couper')) {", 'if (user) {')],
    ['URSSAF au calendrier de tous', 'api/compte.js', r("horsOffre: (o) => fonctionFermee(o, 'compta'), ", '')],
    ['widget : solde et à venir', 'api/widget.js', r("const soldeOuvert = !regle", 'const soldeOuvert = true || !regle')],
    ['rappel URSSAF pour tous', 'api/ship-reminders.js', r("if (sansCompta) urssaf = 'offre sans compta — rien envoyé';\n      else if", 'if')],
    ['rappel fiscal pour tous', 'api/ship-reminders.js', r('const n = sansCompta ? {', 'const n = false ? {')],
    ['prix d’achat demandé à tous', 'api/_lib/prix-achat-demande.js', (s) => s.split("if (await fonctionFermee(proprietaireCourant(), 'achatsRelies')) return HORS_OFFRE;").join('')],
    ['alertes eBay sans accès ni offre', 'api/ship-reminders.js', r("((await accesVendeur(o)) === false ? false : moteurEbayOuvert(o, 'alertes'))", 'true')],
    ['bénéfice des promotions ouvert', 'api/ebay.js', r(" || action === 'promorentable') {", ') {')],
    ['Vinted → eBay avec une offre à un site', 'api/_lib/plan-vendeur.js', r("deuxPlateformesDansOffre(r, 'vinted', 'ebay')", 'true')],
    ['moteur Vinted → eBay sans porte', 'api/_lib/ebay-automatismes.js', r('if (R.vinted.actif && k.deuxSites === false)', 'if (false)')],
    ['IA des e-mails à 9,99 €', 'api/_lib/email-ia-secours.js', r(' || !iaPermise(dia.plan)', '')],
    ['Kops dans les e-mails à 9,99 €', 'api/_lib/emails-offre.js', r('droits.achats !== false || ', 'true || ')],
    ['N° refusé quand rien n’est exigé', 'api/_lib/numeroter-serveur.js', r('p.plan == null && acc.obligatoire !== false && !(', 'p.plan == null && !(')],
    ['N° refusé à l’ancien abonné', 'api/_lib/numeroter-serveur.js', r("p.plan == null && acc.obligatoire !== false && !(p.ligne && typeof p.ligne === 'object')", 'p.plan == null && acc.obligatoire !== false')],
    ['somme dans l’e-mail d’essai', 'api/_lib/rappel-prelevement.js', r('sansMontants: !!plan && !calculsOuverts(plan)', 'sansMontants: false')],
    ['une route neuve rangée nulle part', 'api/compte.js', r("  if (mode === 'drapeaux')", "  if (mode === 'route-neuve') return repondre(res, 200, {});\n  if (mode === 'drapeaux')")],
    ['comptaFermee toujours faux', 'api/_lib/plan-vendeur.js', r("[droit] === false);", '[droit] === null);')],
  ]);
  console.log(restees.length ? `\n❌ pas vues : ${restees.join(' · ')}` : '\n✅ toutes les mutations sont vues');
  process.exit(restees.length ? 1 : 0);
}
