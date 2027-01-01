#!/usr/bin/env node
require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-retractation — PAYER, C'EST DEMANDER L'ACCÈS IMMÉDIAT ; ENSUITE, RÉSILIER SANS REMBOURSEMENT (24 déc.)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Julien (24 déc.) : « on ne fait pas de remboursement ; on peut juste résilier l'abonnement, et il s'arrête à la fin de la
//  période » ; « tu fais comme eux ». Pour un ABONNEMENT, le droit de rétractation ne se perd pas (L221-28 1° : service
//  PLEINEMENT exécuté seulement) : accès immédiat demandé ⇒ dans les 14 jours, seule la part NON écoulée est remboursée
//  (L221-25) ; ensuite, la résiliation arrête l'abonnement en fin de période, SANS remboursement. Aucune case « je renonce ».
//  EXÉCUTE le vrai api/compte.js (faux Stripe, fausse base, rien de réel) :
//   A. la case de Stripe est EXIGÉE (`consent_collection[terms_of_service]=required`) à chaque ouverture de paiement,
//      dans les 5 langues, et son texte (le message ENVOYÉ, lien compris, ≤ 1 200 caractères, limite de Stripe) porte les
//      trois éléments : accès immédiat · part non écoulée dans les 14 jours · résiliation, fin de période, sans
//      remboursement ; jamais « je renonce / je perds mon droit » ;
//   B. la phrase au-dessus du bouton de Stripe dit « sans remboursement de la période en cours » (5 langues) ;
//   C. le REPLI : Stripe refuse d'afficher sa case ⇒ AUCUN paiement (503), aucune session créée sans la case ;
//      aucune autre création de session de paiement dans api/ ; l'extension paie par CETTE route ;
//   D. la PREUVE : métadonnées (version des CGV, date, langue, texte de la case) ; le webhook
//      `checkout.session.completed` range { case acceptée, version, langue, date } sur SA ligne d'abonnement ;
//   E. le SUPPORT DURABLE : le reçu du PREMIER paiement redit l'accord (5 langues) ;
//   F. AUCUNE promesse de remboursement : chaque phrase qui parle de remboursement dans les textes de l'abonnement
//      (CGV, formulaire, tarifs, case, e-mails) le borne (part non écoulée) ou le refuse (sans remboursement) — seul le
//      refus d'un pays pas encore ouvert (Royaume-Uni) rembourse, c'est VRM qui annule ;
//   G. les CGV : version montée (= date de mise à jour = CGV_VERSION), article 5 « Rétractation et résiliation »,
//      formulaire toujours là, essai de 3 jours sur les trois offres et sans paiement.
//  --prouve : chaque garde affaiblie (en place, restaurée ensuite) ⇒ au moins un rouge.
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const R = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
// (28 déc., decoupe) App.jsx découpé (src/ecrans/*.jsx) : « src/App.jsx » se lit en entier, chaque morceau recollé à sa place (tel qu'écrit).
const lire = (f) => { try { return f === 'src/App.jsx' ? require('./_source-app.cjs').sourceAppCode(R) : fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return null; } };
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + String(d).slice(0, 400) : ''}`); };
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

// Les trois éléments, et l'interdit, par langue (le SENS, sur le texte envoyé).
const ELEMENTS = {
  fr: { acces: /accès immédiat/i, prorata: /14 jours[^.]*part non écoulée[^.]*rembours/i, fin: /résilier à tout moment[^.]*fin de la période payée[^.]*sans remboursement/i },
  en: { acces: /immediate access/i, prorata: /14 days[^.]*unused part[^.]*refund/i, fin: /cancel at any time[^.]*end of the paid period[^.]*no refund/i },
  es: { acces: /acceso inmediato/i, prorata: /14 días[^.]*parte no transcurrida/i, fin: /cancelar en cualquier momento[^.]*final del período pagado[^.]*sin reembolso/i },
  it: { acces: /accesso immediato/i, prorata: /14 giorni[^.]*parte non goduta/i, fin: /disdire in qualsiasi momento[^.]*fine del periodo pagato[^.]*senza rimborso/i },
  de: { acces: /sofortigen Zugang/i, prorata: /14 Tagen[^.]*nicht genutzte Teil[^.]*erstattet/i, fin: /jederzeit kündigen[^.]*Ende des bezahlten Zeitraums[^.]*ohne Erstattung/i },
};
const RENONCE = /renonc|perdre mon droit|perds ton droit|reconnais perdre|waive|lose my right|renuncio|perder mi derecho|rinunci|perdere il mio diritto|verzicht|verliere/i;
const SANS_REMB_PERIODE = { fr: /sans remboursement de la période en cours/, en: /no refund for the current period/, es: /sin reembolso del período en curso/, it: /senza rimborso del periodo in corso/, de: /ohne Erstattung des laufenden Zeitraums/ };

// ── Le faux monde ────────────────────────────────────────────────────────────────────────────────────────────────────
const appels = [];            // { chemin, methode, corps }
const base = { patchs: [] };  // écritures de la fausse base
let refusCase = false;
const OWNER = '11111111-1111-4111-8111-111111111111';
const rep = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
global.fetch = async (url, o = {}) => {
  const u = String(url), h = o.headers || {}, methode = String(o.method || 'GET').toUpperCase();
  if (u.includes('/auth/v1/user')) return /aa\.bb\.A/.test(h.Authorization || h.authorization || '') ? rep({ id: OWNER, email: 'a@exemple.test' }) : rep({}, 401);
  if (u.includes('/rest/v1/rpc/vrm_acces')) return rep({ obligatoire: false, proprietaire: false, acces: true });
  if (u.includes('/rest/v1/abonnements')) {
    if (methode === 'GET') return rep([]);
    base.patchs.push({ methode, url: u, corps: String(o.body || '') });
    return methode === 'PATCH' ? new Response(null, { status: 204 }) : rep([{}], 201);
  }
  if (u.includes('/rest/v1/')) return methode === 'GET' ? rep([]) : rep([{}], 201);
  if (u.startsWith('https://api.stripe.com/v1/')) {
    const chemin = u.slice('https://api.stripe.com/v1/'.length).split('?')[0];
    if ((chemin === 'checkout/sessions' || chemin === 'subscriptions') && methode === 'GET') return rep({ object: 'list', data: [] });
    const corps = decodeURIComponent(String(o.body || '')).replace(/\+/g, ' ');
    appels.push({ chemin, methode, corps });
    if (chemin === 'prices') { const k = decodeURIComponent((/lookup_keys(?:%5B%5D|\[\])=([^&]+)/.exec(u.split('?')[1] || '') || [])[1] || ''); return rep({ data: [{ id: 'price_banc', unit_amount: k === 'vrm_extension_mensuel' ? 999 : k === 'vrm_illimite_mensuel' ? 2499 : 1999, currency: 'eur', recurring: { interval: 'month' }, lookup_key: k }] }); }
    if (chemin === 'checkout/sessions') return (refusCase && /consent_collection/.test(corps))
      ? rep({ error: { message: 'You cannot collect consent to your terms of service unless a URL is set in the Stripe Dashboard.' } }, 400)
      : rep({ id: 'cs_banc', url: 'https://checkout.stripe.com/c/pay/cs_banc' });
    if (/^subscriptions\/sub_/.test(chemin) && methode === 'GET') return rep({ id: 'sub_banc', object: 'subscription', status: 'active', customer: 'cus_banc', livemode: false, metadata: { owner: OWNER, cgv_version: 'x' }, items: { data: [{ id: 'si', quantity: 1, current_period_end: 1893456000, price: { id: 'price_banc', unit_amount: 1999, currency: 'eur', recurring: { interval: 'month' }, lookup_key: 'vrm_mensuel' } }] } });
    return rep({});
  }
  return rep({}, 404);
};
process.env.STRIPE_SECRET_KEY = 'sk_test_banc';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_banc';
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'service-banc';

const champ = (corps, nom) => { const m = new RegExp('(?:^|&)' + nom.replace(/[[\]]/g, '\\$&') + '=([^&]*)').exec(corps); return m ? m[1] : null; };

const PROUVE = process.argv.includes('--prouve');
(PROUVE ? prouver : async () => {
  const mod = await import('file://' + path.join(R, 'api', 'compte.js'));
  const compte = mod.default;
  // (train app 7, frein par vendeur de charge-24dec) le banc rejoue la même route des dizaines de fois : le frein vidé avant chaque appel.
  const DEB = await import('file://' + path.join(R, 'api', '_lib', 'debit-vendeur.js'));
  try { await import('file://' + path.join(R, 'public', 'legal', 'editeur.js')); } catch (_) {}
  if (globalThis.VRM_EDITEUR) for (const k of Object.keys(globalThis.VRM_EDITEUR)) globalThis.VRM_EDITEUR[k] = 'valeur d’essai ' + k;
  const faire = async (body, mode = 'checkout', extra = {}) => { if (DEB._viderDebits) DEB._viderDebits(); const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (x) => { r.corps = x; return r; }; r.setHeader = () => {}; r.send = (x) => { r.corps = x; return r; }; r.end = () => r; const req = { method: 'POST', query: { mode }, headers: { authorization: 'Bearer aa.bb.A', ...(extra.headers || {}) }, async *[Symbol.asyncIterator]() { if (extra.brut) yield Buffer.from(extra.brut); } }; if (body) req.body = body; await compte(req, r); return r; };

  // ── A · la case exigée et son texte, dans les 5 langues ───────────────────────────────────────────────────────────
  console.log('── A · La case de Stripe : exigée, trois éléments, 5 langues');
  const sessions = {};
  for (const l of LANGUES) {
    appels.length = 0;
    // (train app 7) eBay ouvert (ebay-ouvert) : une offre à UNE plateforme exige le site choisi avant de payer (offres-par-site).
    const r = await faire({ cgv: true, accesImmediat: true, risques: true, plan: 'pro', plateforme: 'vinted', langue: l });
    const s = appels.find((x) => x.chemin === 'checkout/sessions' && x.methode === 'POST');
    sessions[l] = s ? s.corps : '';
    const c = sessions[l];
    const msg = champ(c, 'custom_text[terms_of_service_acceptance][message]') || '';
    const E = ELEMENTS[l];
    dit(r.code === 200 && /(?:^|&)consent_collection\[terms_of_service\]=required(?:&|$)/.test(c), `A1 ${l} : la case est EXIGÉE (consent_collection = required)`, `HTTP ${r.code} · ${c.slice(0, 120)}`);
    dit(E.acces.test(msg), `A2 ${l} : la case demande l’ACCÈS IMMÉDIAT`, msg);
    dit(E.prorata.test(msg), `A3 ${l} : rétractation dans les 14 jours ⇒ seule la part NON écoulée remboursée`, msg);
    dit(E.fin.test(msg), `A4 ${l} : ensuite, résiliation à tout moment, fin de la période payée, SANS remboursement`, msg);
    dit(!RENONCE.test(msg), `A5 ${l} : aucune « renonciation » au droit de rétractation (inopérante pour un abonnement)`, msg);
    dit(msg.length > 0 && msg.length <= 1200 && /\]\(https:\/\/vrm\.center\/legal\/cgv\.html\)/.test(msg), `A6 ${l} : ≤ 1 200 caractères (limite de Stripe), lien vers NOS CGV — ${msg.length} car.`, msg.length);
    const sub = champ(c, 'custom_text[submit][message]') || '';
    dit(SANS_REMB_PERIODE[l].test(sub), `B1 ${l} : au-dessus du bouton, « sans remboursement de la période en cours »`, sub);
  }

  // ── C · le repli : jamais de paiement sans la case ─────────────────────────────────────────────────────────────────
  console.log('── C · Le repli : sans la case de Stripe, aucun paiement');
  refusCase = true; appels.length = 0;
  const rr = await faire({ cgv: true, accesImmediat: true, risques: true, plan: 'pro', plateforme: 'vinted', langue: 'fr' });
  refusCase = false;
  const posts = appels.filter((x) => x.chemin === 'checkout/sessions' && x.methode === 'POST');
  dit(rr.code >= 400 && !(rr.corps && rr.corps.url), 'C1 Stripe ne sait pas afficher sa case ⇒ le paiement est REFUSÉ (aucune adresse de paiement rendue)', `HTTP ${rr.code} · ${JSON.stringify(rr.corps)}`);
  dit(posts.length >= 1 && posts.every((p) => /consent_collection\[terms_of_service\]=required/.test(p.corps)), `C2 aucune session de paiement n’est demandée SANS la case (${posts.length} demande(s), toutes avec la case)`, posts.map((p) => p.corps.slice(0, 80)).join(' | '));
  // Aucune autre création de session de paiement dans api/.
  const fichiers = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? fichiers(path.join(d, e.name)) : (/\.js$/.test(e.name) ? [path.join(d, e.name)] : []));
  const creations = [];
  for (const f of fichiers(path.join(R, 'api'))) { const t = fs.readFileSync(f, 'utf8'); for (const m of t.matchAll(/'POST',\s*'checkout\/sessions'/g)) creations.push(path.relative(R, f) + ':' + t.slice(0, m.index).split('\n').length); }
  dit(creations.length === 1 && /^api\/compte\.js:/.test(creations[0]), 'C3 une SEULE création de session de paiement dans api/ (celle qui exige la case)', creations.join(', '));
  const bg = lire('vinted-sync-extension/background.js') || '';
  dit(/routeCompteVrm\('checkout', 'POST', \{[^}]*cgv: true, accesImmediat: true, risques: true[^}]*langue: langueCompte\(\)/.test(bg) && !/checkout\.stripe\.com\/c\/pay|api\.stripe\.com/.test(bg.replace(/RE_CHECKOUT_STRIPE[^\n]*/g, '')), 'C4 l’extension paie par CETTE route (mode=checkout, sa langue) : même case, même texte', 'background.js');
  // Sans les cases de VRM, rien ne part non plus.
  appels.length = 0;
  const sansAcces = await faire({ cgv: true, plan: 'pro', plateforme: 'vinted', langue: 'fr' });
  dit(sansAcces.code === 400 && !appels.some((x) => x.chemin === 'checkout/sessions'), 'C5 sans la case « accès immédiat » de VRM : 400, rien chez Stripe', `HTTP ${sansAcces.code}`);

  // ── D · la preuve du consentement ──────────────────────────────────────────────────────────────────────────────────
  console.log('── D · La preuve : métadonnées, puis la ligne d’abonnement');
  const cfr = sessions.fr || '', cde = sessions.de || '';
  const vSrc = (/const CGV_VERSION = '([^']+)'/.exec(lire('api/compte.js') || '') || [])[1];
  const okMeta = (c, l) => ['metadata', 'subscription_data[metadata]'].every((p) => champ(c, `${p}[cgv_version]`) === vSrc && /^\d{4}-\d{2}-\d{2}T/.test(champ(c, `${p}[cgv_acceptees_le]`) || '') && /^\d{4}-\d{2}-\d{2}T/.test(champ(c, `${p}[acces_immediat_demande_le]`) || '') && champ(c, `${p}[cgv_langue]`) === l && /^case-\d{4}-\d{2}-\d{2}$/.test(champ(c, `${p}[cgv_case]`) || ''));
  dit(okMeta(cfr, 'fr') && okMeta(cde, 'de'), `D1 la session ET l’abonnement portent version des CGV (${vSrc}), date, accès immédiat daté, LANGUE et texte de la case`, cfr.slice(0, 300));
  const P = mod.preuveConsentement;
  const sess = { id: 'cs_banc', object: 'checkout.session', mode: 'subscription', subscription: 'sub_banc', client_reference_id: OWNER, created: 1798000000, locale: 'de', consent: { terms_of_service: 'accepted' }, customer: 'cus_banc', customer_details: { address: { country: 'FR' } }, metadata: { owner: OWNER, cgv_version: vSrc, cgv_acceptees_le: '2026-12-24T10:00:00.000Z', acces_immediat_demande_le: '2026-12-24T10:00:00.000Z', cgv_langue: 'de', cgv_case: 'case-2026-12-24' } };
  const p1 = typeof P === 'function' ? P(sess) : null;
  dit(!!p1 && p1.case === 'acceptee' && p1.cgv_version === vSrc && p1.langue === 'de' && p1.le === '2026-12-24T10:00:00.000Z' && p1.acces_immediat_le === '2026-12-24T10:00:00.000Z' && p1.texte === 'case-2026-12-24', 'D2 la preuve lue de la session : case acceptée, version, langue, date, accès immédiat, texte', JSON.stringify(p1));
  const p2 = typeof P === 'function' ? P({ ...sess, consent: null }) : null;
  dit(!!p2 && p2.case === 'absente', 'D3 une session sans case acceptée n’est JAMAIS notée « acceptée »', JSON.stringify(p2));
  // Le vrai webhook, signé.
  base.patchs.length = 0;
  const brut = JSON.stringify({ id: 'evt_banc', type: 'checkout.session.completed', created: Math.floor(Date.now() / 1000), livemode: false, data: { object: sess } });
  const t = Math.floor(Date.now() / 1000);
  const sig = crypto.createHmac('sha256', 'whsec_banc').update(`${t}.${brut}`).digest('hex');
  const w = await faire(null, 'webhook', { brut, headers: { 'stripe-signature': `t=${t},v1=${sig}` } });
  const rangee = base.patchs.map((x) => { try { return JSON.parse(x.corps); } catch (_) { return null; } }).find((x) => x && x.consentement_paiement);
  dit(w.code === 200 && !!rangee && rangee.consentement_paiement.case === 'acceptee' && rangee.consentement_paiement.cgv_version === vSrc && rangee.consentement_paiement.langue === 'de' && base.patchs.some((x) => x.url.includes(`owner=eq.${OWNER}`) && /consentement_paiement/.test(x.corps)),
    'D4 le webhook checkout.session.completed range la preuve sur SA ligne d’abonnement (owner = la session)', `HTTP ${w.code} · ${JSON.stringify(w.corps)} · ${base.patchs.map((x) => x.corps.slice(0, 80)).join(' | ')}`);
  const mig = fs.readdirSync(path.join(R, 'supabase', 'migrations')).find((f) => /consentement-paiement\.sql$/.test(f));
  dit(!!mig && /add column if not exists consentement_paiement jsonb/.test(lire(`supabase/migrations/${mig}`) || ''), 'D5 la colonne a son fichier de migration (écrit, à appliquer par Julien)', mig || 'absent');

  // ── E · le support durable : le reçu du premier paiement ───────────────────────────────────────────────────────────
  console.log('── E · Le support durable : le reçu du premier paiement');
  const cm = await import('file://' + path.join(R, 'api', '_lib', 'cycle-mails.js'));
  const MAIL = { fr: [/accès immédiat/, /part non écoulée/, /sans remboursement/], en: [/immediate access/, /unused part/, /no refund/], es: [/acceso inmediato/, /parte no transcurrida/, /sin reembolso/], it: [/accesso immediato/, /parte non goduta/, /senza rimborso/], de: [/sofortigen Zugang/, /nicht genutzte Teil/, /ohne Erstattung/] };
  for (const l of LANGUES) {
    const m = cm.mailCycle ? cm.mailCycle('recu-premier', { langue: l, montant: 1999, date: Date.parse('2026-12-24T10:00:00Z'), offre: 'VRM', lien: 'https://vrm.center/api/compte?mode=stripe-lien&j=x' }) : null;
    const tx = m ? m.texte : '';
    dit(!!m && MAIL[l].every((re) => re.test(tx)) && !RENONCE.test(tx), `E1 ${l} : le reçu du premier paiement redit l’accès immédiat, la part non écoulée, la fin sans remboursement`, tx.slice(0, 300));
  }
  const cms = (lire('api/_lib/cycle-mails.js') || '').replace(/^\s*\/\/.*$/gm, '');
  dit(/const premier = String\(obj\.billing_reason \|\| ''\) === 'subscription_create';/.test(cms) && /\(premier \? 'recu-premier' : 'recu'\)/.test(cms), 'E2 le premier paiement d’un abonnement (subscription_create) reçoit CE reçu, les suivants le reçu simple');

  // ── F · aucune promesse de remboursement ───────────────────────────────────────────────────────────────────────────
  console.log('── F · Aucune promesse de remboursement');
  const MOT = /rembours|refund|reembols|rimbors|erstatt/i;
  const BORNE = /non écoulée|prorata|sans remboursement|aucun remboursement|unused|pro rata|no refund|no transcurrida|proporcional|sin reembolso|non goduta|in proporzione|senza rimborso|nicht genutzt|anteilig|ohne Erstattung/i;
  const textes = [];
  const sansBalises = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
  for (const f of ['public/legal/cgv.html', 'public/legal/retractation.html']) textes.push([f, sansBalises(lire(f) || '')]);
  for (const f of fs.readdirSync(path.join(R, 'public', 'aide')).filter((x) => /\.html$/.test(x))) { const t = sansBalises(lire(`public/aide/${f}`) || ''); if (/abonnement|résili/i.test(t)) textes.push([`public/aide/${f}`, t.split(/(?<=[.!?])\s/).filter((p) => /abonnement|résili|rétract/i.test(p)).join(' ')]); }
  for (const l of LANGUES) {
    for (const f of [`src/i18n/langues/${l}/tarifs.js`, `src/i18n/langues/${l}/offres2025.js`]) textes.push([f, (lire(f) || '').split('\n').filter((x) => /"(tarifs\.|abo\.|forfait\.)/.test(x)).join('\n')]);
  }
  const api = lire('api/compte.js') || '';
  textes.push(['api/compte.js (case et phrase de Stripe)', ((/export const CASE_CGV_STRIPE = \{[\s\S]*?\n\};/.exec(api) || [''])[0]) + ((/export const MESSAGE_PAIEMENT_STRIPE = \{[\s\S]*?\n\};/.exec(api) || [''])[0])]);
  textes.push(['api/_lib/mail-textes-cycle.js', (lire('api/_lib/mail-textes-cycle.js') || '').split('\n').filter((x) => /'(re|rs|ok|r3|rp3|e3|s1|a3|a1)\./.test(x)).join('\n')]);
  const promesses = [];
  // Une unité = une ligne (fichiers de mots : la CLÉ reste avec sa phrase), sinon une phrase. Deux remboursements qui ne
  // sont PAS une promesse au client qui part : le refus d'un pays pas encore ouvert (VRM annule, `abo.refusPays`,
  // « Royaume-Uni ») et la commission d'un parrain annulée quand la facture du filleul est remboursée.
  const HORS = /Royaume-Uni|refusPays|parrain|filleul|commission|\bgain/i;
  for (const [f, t] of textes) for (const phrase of (/\.js/.test(f) ? t.split('\n') : t.split(/(?<=[.!?])\s+/))) if (MOT.test(phrase) && !BORNE.test(phrase) && !HORS.test(phrase)) promesses.push(`${f} : « ${phrase.trim().slice(0, 140)} »`);
  dit(!promesses.length, `F1 chaque phrase sur le remboursement le BORNE (part non écoulée) ou le REFUSE (sans remboursement) — ${textes.length} textes lus`, promesses.join(' ‖ '));
  const ANCIENNES = [/Tu es remboursé dans les 14 jours/, /tu es remboursé dans les 14 jours/, /you are refunded within 14 days/, /se te reembolsa en 14 días/, /sei rimborsato entro 14 giorni/, /wirst du binnen 14 Tagen erstattet/];
  const restes = textes.filter(([, t]) => ANCIENNES.some((re) => re.test(t))).map(([f]) => f);
  dit(!restes.length, 'F2 plus aucune promesse de remboursement ENTIER (« remboursé dans les 14 jours »)', restes.join(', '));
  const renonce = textes.filter(([, t]) => /je renonce|tu renonces|reconnais perdre|perds ton droit de rétractation|waive your right/i.test(t)).map(([f]) => f);
  dit(!renonce.length, 'F3 nulle part « je renonce à mon droit de rétractation » (inopérant pour un abonnement)', renonce.join(', '));
  const app = lire('src/App.jsx') || '';
  dit(/tr\('abo\.case\.acces'\)/.test(app) && /href="\/legal\/retractation\.html"/.test(app) && LANGUES.every((l) => { const s = lire(`src/i18n/langues/${l}/offres2025.js`) || ''; const v = (/"abo\.case\.acces": "([^"]+)"/.exec(s) || [])[1] || ''; return ELEMENTS[l].acces.test(v) && /14/.test(v) && new RegExp(MAIL[l][1].source).test(v) && new RegExp(MAIL[l][2].source).test(v); }),
    'F4 la case « accès immédiat » de VRM (app) dit la même chose, par tr(), dans les 5 langues');

  // ── G · les CGV ────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('── G · Les CGV');
  const cgv = lire('public/legal/cgv.html') || '';
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const maj = /Dernière mise à jour : (\d{1,2}) (\S+) (\d{4}) \(version (\d+)\)/.exec(cgv);
  const majIso = maj ? `${maj[3]}-${String(MOIS.indexOf(maj[2]) + 1).padStart(2, '0')}-${String(maj[1]).padStart(2, '0')}` : '?';
  dit(!!maj && vSrc === `${majIso}.${maj[4]}` && vSrc >= '2026-12-24', `G1 version des CGV montée : ${vSrc} = « Dernière mise à jour » (${majIso}, version ${maj && maj[4]})`, JSON.stringify({ vSrc, majIso }));
  const art5 = sansBalises((/<h2 id="retractation">[\s\S]*?(?=<h2)/.exec(cgv) || [''])[0]);
  dit(/Rétractation et résiliation/.test(art5) && /accès immédiat/.test(art5) && /L221-25/.test(art5) && /non écoulée/.test(art5) && /aucun remboursement/.test(art5) && /formulaire de rétractation/.test(art5) && /L221-18/.test(art5), 'G2 article 5 « Rétractation et résiliation » : accès immédiat, part non écoulée (L221-25), puis aucun remboursement, formulaire');
  dit(fs.existsSync(path.join(R, 'public', 'legal', 'retractation.html')) && /Modèle de formulaire/.test(lire('public/legal/retractation.html') || '') && /part de la période non écoulée/.test(lire('public/legal/retractation.html') || ''), 'G3 le formulaire de rétractation reste disponible, et dit la part non écoulée');
  dit(/Chaque offre payante \(9,99 €, 19,99 € et 24,99 €\) peut être essayée gratuitement pendant 3 jours/.test(cgv) && !/24,99 € n’a pas d’essai/.test(cgv) && /Pendant l’essai, rien n’est payé/.test(cgv), 'G4 l’essai de 3 jours : les trois offres, rien de payé, la rétractation porte sur l’abonnement payant');

  // (24 déc., même version 10) la clause « Prix garanti à vie pour les abonnés du lancement » (claude/prix-garanti-24dec), juste après le prix gelé.
  const pg = (/<p id="prix-gele">[\s\S]*?<\/p>\s*<p id="prix-garanti">([\s\S]*?)<\/p>/.exec(cgv) || [])[1] || '';
  dit(/Prix garanti à vie pour les abonnés du lancement/.test(pg) && /sans interruption/.test(pg) && /ne bénéficie pas\s+de cette garantie/.test(pg) && /Royaume-Uni/.test((/<p id="prix-gele">[\s\S]*?<\/p>/.exec(cgv) || [''])[0]), 'G5 article 2 : « Prix garanti à vie pour les abonnés du lancement » après le prix gelé (dont la fin — facturation, Royaume-Uni — reste)');

  console.log(`\n${ko ? '❌' : '✅'} audit-retractation : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ audit-retractation : ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); process.exit(1); });


// ── --prouve : chaque garde affaiblie (dans le fichier, puis restaurée) ⇒ au moins un rouge ──────────────────────────
async function prouver() {
  const OLD_REPLI = "    const sansCase = { ...params };\n    delete sansCase.consent_collection;\n    sansCase.custom_text = { submit: params.custom_text.submit };\n    r = await stripeApi('POST', 'checkout/sessions', sansCase, cle + '-vrm');\n  }\n  if (!r.ok || !r.data.url) return repondre(res, 502";
  const MUT = {
    'repli rouvert (l’ancien paiement sans case)': ['api/compte.js', "    return repondre(res, 503, { erreur: 'case-cgv-stripe', message: \"Le paiement n'est pas encore ouvert : rien n'a été prélevé. Réessaie plus tard.\" });\n  }\n  if (!r.ok || !r.data.url) return repondre(res, 502", OLD_REPLI],
    'case plus exigée': ['api/compte.js', "    consent_collection: { terms_of_service: 'required' },", "    consent_collection: { terms_of_service: 'none' },"],
    'fr : « sans remboursement » retiré': ['api/compte.js', "l'abonnement s'arrête à la fin de la période payée, sans remboursement.`,", "l'abonnement s'arrête à la fin de la période payée.`,"],
    'de : la part non écoulée oubliée': ['api/compte.js', "wird mir nur der nicht genutzte Teil erstattet", "wird mir der Betrag erstattet"],
    'es : accès immédiat retiré': ['api/compte.js', " y solicito el acceso inmediato.", "."],
    'it : renonciation ajoutée': ['api/compte.js', "e chiedo l'accesso immediato.", "e chiedo l'accesso immediato e rinuncio al mio diritto di recesso."],
    'en : phrase du bouton sans « no refund »': ['api/compte.js', ", with no refund for the current period)", ")"],
    'CGV : remboursement entier remis': ['public/legal/cgv.html', "seule la part de la période <b>non écoulée</b> t’est remboursée, dans les 14 jours qui suivent ta demande", "tu es remboursé dans les 14 jours qui suivent ta demande"],
    'formulaire : remboursement entier remis': ['public/legal/retractation.html', "<p>Tu es remboursé de la part de la période non écoulée, dans les 14 jours", "<p>Tu es remboursé dans les 14 jours"],
    'tarifs en : ancienne promesse': ['src/i18n/langues/en/tarifs.js', "\"Consumers: 14 days to withdraw, refunded pro rata for the unused part. After that, cancelling ends the subscription at the end of the period, with no refund.\"", "\"If you are a consumer, you are refunded within 14 days, by the same payment method.\""],
    'reçu : le premier paiement oublié': ['api/_lib/cycle-mails.js', "(premier ? 'recu-premier' : 'recu')", "'recu'"],
    'preuve : toujours « acceptée »': ['api/compte.js', "case: c === 'accepted' ? 'acceptee' : 'absente',", "case: 'acceptee',"],
    'preuve : jamais rangée': ['api/compte.js', "  if (type === 'checkout.session.completed' && !ecrit.ignore) await rangerPreuveConsentement(owner, preuveConsentement(obj));\n", ''],
    'métadonnées sans la langue': ['api/compte.js', "acces_immediat_demande_le: accepteLe, cgv_langue: langueStripe, cgv_case: CASE_CGV_TEXTE },", "acces_immediat_demande_le: accepteLe },"],
    'CGV pas montées': ['public/legal/cgv.html', 'Dernière mise à jour : 24 décembre 2026 (version 10)', 'Dernière mise à jour : 23 décembre 2026 (version 9)'],
    'CGV : l’essai 24,99 retiré': ['public/legal/cgv.html', 'Chaque offre payante (9,99 €, 19,99 € et 24,99 €) peut être essayée gratuitement pendant 3 jours', 'Les offres à 9,99 € et à 19,99 € peuvent être essayées gratuitement pendant 3 jours (l’offre à 24,99 € n’a pas d’essai)'],
    'CGV : prix garanti absent': ['public/legal/cgv.html', '<p id="prix-garanti">', '<p id="autre">'],
    'case de l’app : sans la fin sans remboursement': ['src/i18n/langues/fr/offres2025.js', " ; ensuite, une résiliation arrête l’abonnement à la fin de la période payée, sans remboursement\"", "\""],
  };
  let rouges = 0, n = 0;
  for (const [nom, [f, a, b]] of Object.entries(MUT)) {
    n++;
    const p = path.join(R, f), s0 = fs.readFileSync(p, 'utf8');
    if (!s0.includes(a)) { console.log(`❌ ${nom} : motif introuvable dans ${f}`); continue; }
    fs.writeFileSync(p, s0.replace(a, b));
    let r;
    try { r = cp.spawnSync(process.execPath, [__filename], { encoding: 'utf8', timeout: 240000, env: process.env }); }
    finally { fs.writeFileSync(p, s0); }
    const rouge = r.status !== 0; if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}${rouge ? '  — ' + ((r.stdout.match(/❌ [^\n]*/) || [''])[0]).slice(0, 150) : ''}`);
  }
  console.log(`\n${rouges === n ? '✅' : '❌'} ${rouges}/${n} mutations rouges`);
  process.exit(rouges === n ? 0 : 1);
}
