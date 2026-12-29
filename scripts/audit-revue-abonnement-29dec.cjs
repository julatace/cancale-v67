#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// audit-revue-abonnement-29dec — la revue de l'écran Abonnement du 29 déc. (lecture seule ; EXÉCUTE les règles et la route).
//  T  les textes de la résiliation (L215-1-1), des en-têtes d'état, des factures et de la carte de l'aperçu passent par tr() :
//     aucune des phrases françaises d'avant ne reste dans MonAbonnement, FacturesAbonnement, jusquA, ApercuSansAbonnement ;
//     chaque clé `ab29.*` utilisée existe dans les 5 langues ; un statut de facture inconnu n'affiche jamais le code de Stripe ;
//     le message d'une route de paiement n'est montré tel quel qu'en français (`messageServeur`, son code traduit sinon).
//  J  `joursAvant` compte les jours du CALENDRIER DE PARIS : le dernier jour d'essai vaut 0 (« Dernier jour »), la veille 1.
//  P  le prix dit à l'abonné est celui qui sera PRÉLEVÉ (remise à vie déduite) ; une remise illisible ⇒ aucun montant ;
//     la reprise d'une pause sans montant lu ne retombe jamais sur le prix de liste ; le récapitulatif avant paiement dit
//     le coupon de lancement à vie dès le premier paiement.
//  V  pendant « Voir comme », les routes d'argent (checkout, essai sans carte, changer d'offre, pause, résilier…) répondent
//     409 `voir-comme` et n'écrivent RIEN (ni base, ni Stripe), même avec une clé Stripe posée.
//  C  coutures : l'aperçu vise les trois offres payantes ; /tarifs connecté garde l'offre touchée ; le sujet capté de
//     l'adresse repart avec l'offre ; la porte suit chaque relecture ; l'attente du webhook survit à une lecture ratée.
//  D  design : une seule rangée vers la page de Stripe (plus « Changer de carte » + « Gérer chez Stripe »).
// `--prouve` : mutations (chaque règle réaffaiblie ⇒ rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
let parser;
try { parser = require(path.join(__dirname, '..', 'node_modules', '@babel', 'parser')); } catch (_) { parser = require('@babel/parser'); }
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); } };
const lire = (r, f) => fs.readFileSync(path.join(r, f), 'utf8');

// Le texte d'une fonction (déclaration ou `const nom =`) dans un fichier, commentaires retirés.
function corps(src, nom) {
  const ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  let n = null;
  for (const s of ast.program.body) {
    const d = s.type === 'ExportNamedDeclaration' && s.declaration ? s.declaration : s;
    if (d.type === 'FunctionDeclaration' && d.id && d.id.name === nom) n = d;
    if (d.type === 'VariableDeclaration') for (const v of d.declarations) if (v.id && v.id.name === nom) n = v;
  }
  if (!n) return '';
  return src.slice(n.start, n.end).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}
const ANCIENS = ['Résilier ton essai ?', 'Résilier ton abonnement ?', 'Garder mon abonnement', "ok: 'Résilier'", "jusqu'au ${", 'Tu gardes VRM ${',
  'Essai gratuit', 'Essai en cours', "Dernier jour d'essai", "jours d'essai", 'Essai résilié', 'Abonnement résilié', 'Prochain prélèvement le', 'Sans engagement, résiliable',
  'Paiement en échec', 'Abonnement terminé', "Ton prélèvement n'est pas passé", 'Ton abonnement a pris fin', 'Mettre à jour ma carte', 'Reprendre mon abonnement',
  "'Un instant…'", "'Ouverture…'", 'Gérer chez Stripe', 'Factures, moyen de paiement', 'Paiement sécurisé par Stripe', "'Je regarde…'",
  'Factures pas lues chez Stripe', "Aucune facture pour l'instant", 'Coche d’abord les conditions de vente', "Le paiement n'est pas encore ouvert",
  'Bienvenue sur VRM', 'Abonne-toi pour tout voir', "Voir l'offre", "Reprendre l'abonnement", "\"S'abonner\"", 'Effet à la fin de la période payée', "Pendant l'essai : rien",
  'Ensuite, sans abonnement', 'Tes données restent intactes', 'mode test</b>', "Carte d'essai 4242", "? 'PDF' : 'Voir'", ' · n° ${'];

async function verifier(R, { silencieux = false } = {}) {
  const avant = { ok, ko };
  const reg = lire(R, 'src/ecrans/Reglages.jsx'), app = lire(R, 'src/App.jsx');
  // ── T
  const abo = corps(reg, 'MonAbonnement'), fac = corps(reg, 'FacturesAbonnement'), jq = corps(reg, 'jusquA'), ap = corps(app, 'ApercuSansAbonnement');
  // le bloc du SEUL propriétaire (Julien, francophone : réglages techniques) n'est pas jugé ici
  const aboClient = abo.replace(/if \(e\.proprietaire\) \{[\s\S]*?\n  \}\n/, '');
  const restes = ANCIENS.filter((t) => [aboClient, fac, jq, ap].some((c) => c.includes(t)));
  dit(abo && fac && jq && ap && restes.length === 0, 'T1 Abonnement, factures, résiliation et carte de l’aperçu : plus aucune phrase française en dur', restes);
  dit(/STATUT_FACTURE\[f\.statut\] \|\| tr\(/.test(fac), 'T2 un statut de facture inconnu passe par une clé (jamais le code brut de Stripe)', (fac.match(/STATUT_FACTURE\[[^\n]*/) || [''])[0]);
  const cles = new Set([...(reg + app).matchAll(/tr\(\s*'(ab29\.[a-zA-Z0-9.]*[a-zA-Z0-9])'/g)].map((m) => m[1]));
  for (const m of (reg + app).matchAll(/'ab29\.([a-zA-Z]+\.)'\s*\+/g)) cles.add('prefixe:' + m[1]);
  const langues = {};
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { try { langues[l] = (await import(pathToFileURL(path.join(R, `src/i18n/langues/${l}/abonnementRevue29.js`)).href)).default; } catch (_) { langues[l] = null; } }
  const manque = [];
  for (const c of cles) for (const l of Object.keys(langues)) {
    const d = langues[l];
    if (!d) { manque.push(l + ':module'); continue; }
    if (c.startsWith('prefixe:')) { if (!Object.keys(d).some((k) => k.startsWith('ab29.' + c.slice(8)))) manque.push(l + ':' + c); }
    else if (!(c in d)) manque.push(l + ':' + c);
  }
  dit(cles.size > 30 && manque.length === 0, `T3 les ${cles.size} clés ab29.* de l’écran existent dans les 5 langues`, manque.slice(0, 8));
  dit(langues.fr && typeof langues.fr['ab29.essai.reste'] === 'object' && ['en', 'es', 'it', 'de'].every((l) => langues[l] && typeof langues[l]['ab29.essai.reste'] === 'object'), 'T4 « Encore {n} jours d’essai » : un pluriel (one/other) dans chaque langue');
  try {
    const M = await import(pathToFileURL(path.join(R, 'src/abonnement/messageServeur.js')).href + '?v=' + Math.random());
    const j = { erreur: 'stripe', message: "Stripe n'a pas répondu." };
    const en = M.messageServeur(j, 'cx.reseau.lent', 'en'), fr = M.messageServeur(j, 'cx.reseau.lent', 'fr');
    const inconnu = M.messageServeur({ erreur: 'zzz', message: 'Phrase française.' }, 'cx.reseau.lent', 'de');
    dit(fr === "Stripe n'a pas répondu." && en !== fr && !/Phrase française/.test(inconnu), 'T5 le message d’une route n’est montré tel quel qu’en français (sinon son code traduit, ou le repli)', { fr, en, inconnu });
  } catch (err) { dit(false, 'T5 messageServeur importable', String(err && err.message)); }
  dit(/messageServeur\(j, 'cx\.reseau\.lent'\)/.test(corps(app, 'ouvrirStripe')), 'T6 ouvrirStripe (paiement, portail) passe le refus du serveur par messageServeur');
  // ── J
  try {
    const E = await import(pathToFileURL(path.join(R, 'src/abonnement/etatAbonnement.js')).href + '?v=' + Math.random());
    const T = Date.parse('2027-01-14T08:00:00Z');   // 9 h à Paris
    const ceSoir = '2027-01-14T21:00:00Z', demainMatin = '2027-01-15T06:00:00Z', dans3 = '2027-01-17T20:00:00Z';
    dit(E.joursAvant(ceSoir, T) === 0 && E.joursAvant(demainMatin, T) === 1 && E.joursAvant(dans3, T) === 3 && E.joursAvant('2027-01-13T00:00:00Z', T) === 0 && E.joursAvant('', T) === null,
      'J1 joursAvant : la fin ce soir = 0 (dernier jour), demain matin = 1, sur le calendrier de Paris', [E.joursAvant(ceSoir, T), E.joursAvant(demainMatin, T), E.joursAvant(dans3, T)]);
    const e = E.etatAbonnement({ ok: true, configure: true, statut: 'trialing', acces: true, finPeriode: ceSoir }, T);
    dit(e.jours === 0, 'J2 l’état d’écran d’un essai qui finit ce soir porte 0 jour (« Dernier jour d’essai »)', e.jours);
  } catch (err) { dit(false, 'J etatAbonnement importable', String(err && err.message)); }
  // ── P
  const mr = (abo.match(/const montantReprise = [^\n]*/) || [''])[0];
  dit(mr && !/prixAbonnement/.test(mr), 'P1 la reprise d’une pause sans montant lu ne retombe pas sur le prix de liste', mr);
  try {
    const C = await import(pathToFileURL(path.join(R, 'api/compte.js')).href + '?v=' + Math.random());
    const sub = (discounts, status = 'active') => ({ status, items: { data: [{ quantity: 1, price: { unit_amount: 1999, currency: 'eur', recurring: { interval: 'month', interval_count: 1 } } }] }, discounts });
    const f = C.prixPreleveDe;
    const vie = f && f(sub([{ coupon: { id: 'vrm_premiers_vie', percent_off: 30, duration: 'forever' } }]), '2027-02-01T00:00:00Z');
    const brut = f && f(sub(['di_pas_developpe']), '2027-02-01T00:00:00Z');
    const sans = f && f(sub([]), '2027-02-01T00:00:00Z');
    dit(typeof f === 'function' && vie && vie.montant === 13.99 && /13,99/.test(vie.texte) && brut && brut.montant === null && brut.texte === null && brut.intervalle === 'month' && sans && sans.montant === 19.99,
      'P2 « Abonné · … » : le montant prélevé (19,99 − 30 % = 13,99), remise illisible ⇒ aucun montant (le rythme gardé), sans remise ⇒ le prix', { vie, brut, sans });
    const src = lire(R, 'api/compte.js');
    dit(/const prixAbo = prixPreleveDe\(sub, /.test(src), 'P3 la route `abonnement` rend ce montant prélevé (pas le prix de liste)');
  } catch (err) { dit(false, 'P2 api/compte.js importable', String(err && err.message)); }
  try {
    const RP = await import(pathToFileURL(path.join(R, 'src/abonnement/recapPaiement.js')).href + '?v=' + Math.random());
    const x = { remisePremierMois: { source: 'premiers', pourcent: 30, premierMoisSeul: false }, lancement: { premiers: { restantes: 5, pourcent: 30, places: 20 } } };
    const r = RP.recapPaiement('pro', false, RP.remisesDe(x, false));
    dit(r && r.premier && r.premier.pourcent === 30 && Number.isInteger(r.premier.centimes) && r.premier.centimes < r.centimes && !r.vie, 'P4 récapitulatif : le coupon à vie retenu se dit dès le 1er paiement (prix remisé), sans « dès le 2e paiement »', r);
  } catch (err) { dit(false, 'P4 recapPaiement importable', String(err && err.message)); }
  // ── V (exécute la route)
  await voirComme(R);
  // ── C
  dit(/\['extension', 'pro', 'illimite'\]\.includes\(planSien\)/.test(ap), 'C1 la carte de l’aperçu vise aussi l’offre à 24,99 € d’un ancien abonné');
  const tar = lire(R, 'src/tarifs/Tarifs.jsx');
  dit(/lien=\{\(offre\) => \(connecte \? LIEN_GERER : '\/\?inscription'\) \+ \(offre && offre !== 'gratuit' \? '&offre=' \+ offre : ''\)\}/.test(tar), 'C2 /tarifs connecté : le lien de chaque carte porte son offre');
  dit(/prendreSujetDemande\(\);[^\n]*ouvrirOffres\(offreCaptee, \{ tuto: sujetCapte \}\)/.test(app), 'C3 le sujet capté de l’adresse (`?tuto=`) repart avec l’offre');
  const porte = corps(app, 'PorteAbonnement');
  dit(/const relire = \(\) => \{ lireAbonnement\(\{ frais: true \}\)\.then\(\(x\) => \{ if \(x\) appliquerPorte\(x\)/.test(porte) && /setTimeout\(\(\) => lire\(n \+ 1\)/.test(porte) && /typeof x\.acces === 'boolean'[\s\S]{0,120}setBloque\(b\)/.test(porte),
    'C4 la porte suit chaque relecture (et réessaie une première lecture ratée, et suit l’abonnement publié)');
  dit(/RETOUR_ABONNEMENT === 'merci' && \(!x \|\| \(!x\.actif && !x\.refusPays\)\) && i < 8/.test(abo), 'C5 au retour de Stripe, une lecture ratée ne fige pas l’attente du webhook');
  // ── D
  const nPortail = (abo.match(/agir\('portail'\)/g) || []).length;
  const groupe = (abo.match(/const groupePaiement = \([\s\S]*?\n  \);/) || [''])[0];
  dit(groupe && (groupe.match(/<RangeeIos/g) || []).length === 1 && /agir\('portail'\)/.test(groupe), 'D1 « Paiement » : une seule rangée vers la page de Stripe (plus de doublon)', { rangees: (groupe.match(/<RangeeIos/g) || []).length, nPortail });
  const geste = (abo.match(/const geste = \(cle, choisie\) => \{[\s\S]*?\n  \};/) || [''])[0];
  dit(/if \(cle === 'gratuit'\) return null;/.test(geste) && /illimiteOuvertAuxClients\(\)\) return null;/.test(geste) && /if \(choisie && payerIci\(cle\)\) return null;/.test(geste) && !/co\.continuer/.test(geste),
    'D2 cartes (sans abonnement) : ni bouton mort Gratuit / Bientôt, ni « Continuer avec… » sur la carte qui porte le paiement (un seul plein)');
  const vit = corps(lire(R, 'src/abonnement/OffresVitrine.jsx'), 'OffresSoloPro');
  dit(/if \(cle === plan\) return null;/.test(vit) && !/co\.choisie/.test(vit) && !/disabled>\{tr\('(offres\.tonOffre|co\.prevue|plans20\.ferme)'\)/.test(vit), 'D3 cartes (abonné, abonnement terminé) : aucun bouton qui ne dit qu’un état');
  dit(/sinon=\{groupeFormule\}/.test(abo) && /if \(!montrer\) return sinon;/.test(lire(R, 'src/abonnement/MonteeOffre.jsx')), 'D4 au mois : « passer à l’année » proposé UNE fois (la proposition remplace le groupe Formule)');
  const cf = lire(R, 'src/abonnement/choixForfait.css'), co = lire(R, 'src/abonnement/cartesOffres.css');
  dit(/\.vrm-plan-bascule-tag \{[^}]*color: var\(--vf-gris\)/.test(cf) && /\.co-rassure svg \{ color: var\(--co-gris\)/.test(co) && /\.vf-payer \{[^}]*border: 1px solid var\(--vf-bord\)/.test(cf), 'D5 le bleu-vert ne dit que la carte allumée (« 2 mois offerts », coches, cadre du paiement en gris)');
  dit(/coupees: rf\.data\.has_more === true/.test(lire(R, 'api/compte.js')) && /pied=\{fx\.coupees \? tr\('ab29\.factures\.coupees'/.test(fac), 'F1 une liste de factures coupée le dit (jamais présentée comme complète)');
  try {
    const PL = await import(pathToFileURL(path.join(R, 'src/abonnement/prixLangue.js')).href + '?v=' + Math.random());
    const p = { montant: 13.99, devise: 'eur', intervalle: 'month', nIntervalles: 1, texte: '13,99 € / mois' };
    const fr = PL.prixChampsLangue(p, 'fr'), en = PL.prixChampsLangue(p, 'en'), illisible = PL.prixChampsLangue({ texte: '9,99 € / mois' }, 'de');
    dit(fr === '13,99 € / mois' && en && !/mois/.test(en) && illisible === '' && PL.prixOffreLangue('199,99 € par an', 'pro', true, 'fr') === '199,99 € par an', 'L1 un prix de Stripe : tel quel en français, refait de ses champs ailleurs (jamais « / mois » dans une autre langue)', { fr, en, illisible });
    dit(/prixOffreLangue\(e\.offres\[dessous\]\.texte, dessous\)/.test(abo) && /const prix = prixChampsLangue\(e\.prixAbonnement\)/.test(abo), 'L2 l’écran passe ses prix (offre du dessous, annuel, le sien) par la langue');
  } catch (err) { dit(false, 'L1 prixLangue importable', String(err && err.message)); }
  const apj = lire(R, 'src/abonnement/apercu.js');
  dit(!/gardes\.some\(/.test(apj) && !/lignes\.includes\(c\)/.test(apj) && /aGarder\.has\(c\)/.test(apj), 'A1 l’aperçu flouté n’est plus quadratique (Set des lignes, ancêtres des gardes rangés une fois)');
  const l5 = {};
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { try { l5[l] = { pr: (await import(pathToFileURL(path.join(R, `src/i18n/langues/${l}/apercuProrata.js`)).href)).default, o: (await import(pathToFileURL(path.join(R, `src/i18n/langues/${l}/offres2025.js`)).href)).default, lc: (await import(pathToFileURL(path.join(R, `src/i18n/langues/${l}/lancement23.js`)).href)).default }; } catch (_) { l5[l] = null; } }
  const fr5 = l5.fr;
  dit(fr5 && /Réessaie/.test(fr5.pr['prorata.illisible']) && Object.values(l5).every((d) => d && d.pr['prorata.illisible'].split('.').filter((x) => x.trim()).length >= 3), 'M1 « pas pu lire ce que tu paierais » dit le geste (réessayer), 5 langues');
  dit(Object.values(l5).every((d) => d && ['plans20.hors.phrase', 'plans20.hors.colis', 'vitrine.lancement'].every((k) => d.o[k] && typeof d.o[k] === 'object' && d.o[k].one && d.o[k].other)), 'M2 « {n} ventes… », « dont {n} à envoyer », « plus que {n} places » : des pluriels, 5 langues');
  dit(Object.values(l5).every((d) => d && !/€/.test(d.lc['lc.abo.prevu'] + d.lc['lc.abo.prevuLigne'])) && /monnaie\(pc\.montant \/ 100/.test(reg), 'M3 l’offre prévue : le montant formaté dans la langue (la phrase ne pose plus « € »)');
  dit(/href=\{lienCgv\(\)\}/.test(lire(R, 'src/ecrans/PiecesEcrans.jsx')) && /lienCgv\(LIEN_RISQUES/.test(lire(R, 'src/abonnement/risques.jsx')), 'M4 les conditions de vente s’ouvrent dans la langue de VRM (case des CGV, article des risques)');
  dit(/abonnement=annule\$\{\['extension', 'pro', 'illimite'\]\.includes\(corps\.plan\) \? `&offre=\$\{corps\.plan\}`/.test(lire(R, 'api/compte.js')), 'M5 « ← » de Stripe ramène l’offre choisie');
  dit(/timeZone: 'Europe\/Paris'/.test(lire(R, 'src/abonnement/ApercuProrata.jsx')) && /timeZone: 'Europe\/Paris'/.test(lire(R, 'src/abonnement/PlacesComptes.jsx')), 'M6 les dates du prorata et des places à l’heure de Paris, comme le reste de l’écran');
  dit(/addEventListener\('pageshow'/.test(abo) && /addEventListener\('pageshow'/.test(ap), 'M7 revenu de Stripe par « ← » (page en cache) : « Ouverture… » ne reste pas figé');
  if (!silencieux) console.log('');
  return { ok: ok - avant.ok, ko: ko - avant.ko };
}

async function voirComme(R) {
  const PROPRIO = 'aaaaaaaa-0000-4000-8000-000000000001';
  let handler;
  try { ({ default: handler } = await import(pathToFileURL(path.join(R, 'api/compte.js')).href + '?vc=' + Math.random())); } catch (err) { dit(false, 'V route importable', String(err && err.message)); return; }
  const essais = [
    ['checkout', { cgv: true, accesImmediat: true, risques: true, plan: 'pro', plateforme: 'vinted' }],
    ['essai-sans-carte', { plan: 'pro', plateforme: 'vinted' }],
    ['changer-plan', { plan: 'extension', cgv: true, plateforme: 'vinted' }],
    ['pause', { mois: 1 }],
    ['resilier', {}],
    ['portail', {}],
  ];
  for (const vue of ['gratuit', 'pro']) for (const [mode, corpsJ] of essais) {
    const appels = [];
    const avant = { fetch: globalThis.fetch, env: { ...process.env } };
    globalThis.fetch = async (url, opts = {}) => {
      const u = new URL(String(url)), meth = String(opts.method || 'GET').toUpperCase();
      appels.push({ hote: u.host, chemin: u.pathname, meth });
      if (u.pathname === '/auth/v1/user') return Response.json({ id: PROPRIO, email: 'proprio@exemple.test', email_confirmed_at: '2026-01-01T00:00:00Z' });
      if (u.pathname === '/rest/v1/rpc/vrm_acces') return Response.json({ acces: true, lecture: true, obligatoire: true, proprietaire: true });
      if (u.pathname.startsWith('/rest/v1/')) return meth === 'GET' ? Response.json([]) : new Response('', { status: 201 });
      if (/stripe/.test(u.host)) return Response.json({ id: 'x', url: 'https://checkout.stripe.com/c/pay/banc', data: [] });
      return new Response('{}', { status: 404 });
    };
    Object.assign(process.env, { SUPABASE_SERVICE_KEY: 'cle-service-fictive', VRM_OWNER_UID: '', STRIPE_SECRET_KEY: 'sk_test_banc' });
    const { Readable } = require('stream');
    const flux = Readable.from([Buffer.from(JSON.stringify(corpsJ))]);
    const req = Object.assign(flux, { method: 'POST', query: { mode }, headers: { authorization: 'Bearer banc.' + Buffer.from('{}').toString('base64url') + '.banc', 'x-vrm-voir-comme': vue, 'content-type': 'application/json' } });
    const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.statusCode = n; return this; }, json(v) { this.body = v; return this; }, end() { return this; }, send(v) { this.body = v; return this; } };
    try { await handler(req, res); } catch (_) {}
    finally { globalThis.fetch = avant.fetch; for (const k of Object.keys(process.env)) if (!(k in avant.env)) delete process.env[k]; Object.assign(process.env, avant.env); }
    const ecrit = appels.filter((a) => a.meth !== 'GET' && !/\/rpc\/vrm_acces$/.test(a.chemin));
    dit(res.statusCode === 409 && res.body && res.body.erreur === 'voir-comme' && ecrit.length === 0, `V « Voir comme ${vue} » : ${mode} refusé (409) et rien d’écrit`, { status: res.statusCode, erreur: res.body && (res.body.erreur || res.body.raison), ecrit });
  }
}

async function prouver() {
  const os = require('os');
  const muts = [
    ['src/ecrans/Reglages.jsx', "ok: tr('ab29.resil.ok'), cancel: tr('ab29.resil.garder')", "ok: 'Résilier', cancel: 'Garder mon abonnement'", 'T1'],
    ['src/abonnement/etatAbonnement.js', 'return Math.max(0, Math.round((b - a) / JOUR_MS));', 'return Math.max(0, Math.ceil((t - maintenant) / JOUR_MS));', 'J1'],
    ['api/compte.js', "if (MODES_ARGENT.has(mode) && m === 'POST') return", "if (false) return", 'V'],
    ['src/App.jsx', "['extension', 'pro', 'illimite'].includes(planSien)", "['extension', 'pro'].includes(planSien)", 'C1'],
    ['api/compte.js', '  const prixAbo = prixPreleveDe(sub, ligne && ligne.fin_periode);', '  const prixAbo = prixDeLAbonnement(sub);', 'P3'],
    ['src/ecrans/Reglages.jsx', '    if (choisie && payerIci(cle)) return null;\n', '', 'D2'],
    ['src/abonnement/apercu.js', 'if (!aGarder.has(c)) flouter(c);', 'if (!gardes.some((n) => c === n || c.contains(n))) flouter(c);', 'A1'],
  ];
  let rouges = 0;
  for (const [f, de, vers, nom] of muts) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'rv-abo-'));
    for (const g of ['src', 'api']) fs.cpSync(path.join(RACINE, g), path.join(d, g), { recursive: true });   // la route importe des règles de src/
    try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
    try { fs.writeFileSync(path.join(d, 'package.json'), fs.readFileSync(path.join(RACINE, 'package.json'))); } catch (_) {}
    const p = path.join(d, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(de)) { console.log(`  ❌ mutation ${nom} : motif introuvable`); ko++; continue; }
    fs.writeFileSync(p, s.replace(de, vers));
    const a = { ok, ko };
    const r = await verifier(d, { silencieux: true }).catch(() => ({ ko: 1 }));
    ok = a.ok; ko = a.ko;
    if (r.ko > 0) { rouges++; console.log(`  ✅ mutation ${nom} ⇒ rouge`); } else console.log(`  ❌ mutation ${nom} reste verte`);
    fs.rmSync(d, { recursive: true, force: true });
  }
  return rouges === muts.length;
}

(async () => {
  console.log('audit-revue-abonnement-29dec');
  await verifier(RACINE);
  let prouve = true;
  if (process.argv.includes('--prouve')) { console.log('— mutations'); prouve = await prouver(); }
  console.log(`${ko === 0 && prouve ? '✅' : '❌'} audit-revue-abonnement-29dec : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko === 0 && prouve ? 0 : 1);
})();
