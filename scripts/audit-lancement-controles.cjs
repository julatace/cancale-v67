#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — TROIS CONTRÔLES DE LANCEMENT (24 déc. 2026)
//  docs/passation/2026-12-24-lancement-controles.md
// ════════════════════════════════════════════════════════════════════════════
// EXÉCUTE le VRAI code (api/ n'est pas compilé par le build : on IMPORTE les modules et
// on les exécute). Aucune donnée réelle (vendeur, acheteur, éditeur, Stripe : tout inventé
// ici) ; aucun envoi d'e-mail, aucun appel réel à Stripe (faux `fetch`), aucune écriture
// en base. Trois sections, chacune rouge sur une mutation (`--prouve`) :
//
//   A  E-MAILS CLIENTS — chaque e-mail transactionnel du cycle (bienvenue, fin d'essai J-1,
//      paiement échoué, résiliation, facture/reçu…) rendu par le VRAI `mailCycle`
//      (api/_lib/cycle-mails.js), dans les 5 langues, avec des données inventées :
//      sujet non vide, aucune variable {non remplie}, lien de désinscription présent sur
//      les e-mails facultatifs (où la loi l'exige) et absent des e-mails d'un état du
//      compte, mentions légales de l'éditeur au pied, aucune donnée réelle.
//
//   B  PORTAIL STRIPE / CHANGER DE SITE — la règle « changer de site une fois tous les
//      30 jours » ne se contourne pas par le portail client Stripe (subscription_update
//      price). On exécute le VRAI api/compte.js sur un Stripe SIMULÉ : (1) un
//      `customer.subscription.updated` qui change le lookup_key (le PLAN) ne change JAMAIS
//      le SITE (le site vit dans la métadonnée `vrm_plateforme_solo`, que le portail ne
//      touche pas ; le webhook le relit tel quel) ; (2) la seule route qui change le site
//      (`compte-vendeur`) refuse un changement < 30 j (429 « trop-tot ») et l'accepte
//      ≥ 30 j.
//
//   C  MENTION TVA SUR FACTURE — la facture Pro (src/facturePro/regle.js, et sa copie
//      serveur api/_lib/facture-pro.js) porte « TVA non applicable, art. 293 B du CGI »
//      quand le vendeur n'est pas assujetti (franchise) ; la TVA chiffrée quand il l'est
//      (régime normal) ; et quand le régime n'est PAS choisi, elle ne produit AUCUNE
//      facture et le DIT (le régime n'est jamais deviné). Le reçu d'abonnement porte la
//      mention 293 B de l'éditeur quand VRM est en franchise (api/_lib/mention-tva.js).
//
// Usage : node scripts/audit-lancement-controles.cjs [--only=A|B|C] [--silencieux] [--prouve]
'use strict';
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const ARGS = process.argv.slice(2);
const ONLY = (ARGS.find((a) => a.startsWith('--only=')) || '').slice(7).toUpperCase();
const SILENCIEUX = ARGS.includes('--silencieux');
const PROUVE = ARGS.includes('--prouve');
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; if (!SILENCIEUX) console.log('✅ ' + l); } else { ko++; if (!SILENCIEUX) console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const titre = (t) => { if (!SILENCIEUX) console.log('\n── ' + t + ' ' + '─'.repeat(Math.max(0, 66 - t.length))); };

// Un éditeur INVENTÉ (jamais le vrai public/legal/editeur.js) — pour le pied des e-mails.
const EDITEUR_FAUX = Object.freeze({ nom: 'Boutique Témoin', forme: 'Entrepreneur individuel', adresse: '1 rue du Banc, 35000 Rennes', siret: '00000000000000', email: 'temoin@exemple.test', telephone: '00 00 00 00 00', directeur: 'Témoin Témoin' });
const MOT_EDITEUR = 'Boutique Témoin';   // doit apparaître si notre faux éditeur est bien utilisé

// Le texte d'un PDF pdf-lib : flux décompressés, chaînes hexadécimales WinAnsi.
const WIN = { 0x80: '€', 0x92: "'", 0x96: '–', 0x97: '—' };
async function textePdf(octets) {
  const PL = require(path.join(RACINE, 'node_modules/pdf-lib'));
  const doc = await PL.PDFDocument.load(octets);
  let t = '';
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!obj || !obj.contents) continue;
    let b = Buffer.from(obj.contents);
    try { b = zlib.inflateSync(b); } catch (_) {}
    const s = b.toString('latin1');
    for (const m of s.matchAll(/<([0-9A-Fa-f]*)>\s*Tj/g)) {
      const h = Buffer.from(m[1], 'hex');
      t += [...h].map((x) => WIN[x] || String.fromCharCode(x)).join('') + '\n';
    }
  }
  return t;
}
const imp = (rel) => import('file://' + path.join(RACINE, rel) + '?v=' + Math.random());

// ════════════════════════════════════════════════════════════════════════════
//  A — LES E-MAILS DU CYCLE
// ════════════════════════════════════════════════════════════════════════════
async function sectionA() {
  titre('A · E-MAILS CLIENTS (cycle d’abonnement, 5 langues)');
  globalThis.VRM_EDITEUR = { ...EDITEUR_FAUX };
  const cy = await imp('api/_lib/cycle-mails.js');
  const { MODELES, mailCycle } = cy;
  const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
  const LIEN = 'https://vrm.center/?tab=settings&vue=abonnement';
  const DESINSC = 'https://vrm.center/api/compte?mode=relances-desinscription&j=' + 'z'.repeat(48);

  // Des données inventées, un sur-ensemble : chaque modèle y puise ce qu'il lui faut.
  const VARS = {
    date: Date.parse('2026-12-28T10:00:00Z'),
    montant: 1999,                               // centimes
    mois: Date.parse('2026-12-01T10:00:00Z'),
    offre: 'Tout VRM',
    recap: { nom: 'Camille Exemple', contrat: 'Pro', commande: '20 décembre 2026', recue: '26 décembre 2026 à 11:00', montant: '17,32 €' },   // (27 déc.) l'accusé de rétractation : un accusé vide reste refusé
    ancienne: 'VRM Essentiel',
    ref: 'in_1A2b3C4d5E6f',
    carte: { marque: 'Visa', fin: '4242' },
    intervalle: 'month',
    site: 'vinted',
    essai: false,
    sansMontants: false,
    liste: ['Branche l’extension', 'Capture ton dressing', 'Publie ta première annonce'],
    chiffres: { debut: Date.parse('2026-12-01T00:00:00Z'), ventes: { etat: 'su', n: 12, eur: 340.5 }, comptes: 3 },
    semaine: {
      vendu: { etat: 'su', n: 4, eur: 120 },
      benefice: { etat: 'su', brut: 40, n: 4, nCout: 4 },
      aEnvoyer: { etat: 'su', n: 2 },
      aRetirer: { etat: 'su', n: 1 },
    },
  };

  const types = Object.keys(MODELES);
  dit(types.length >= 25, `le cycle définit ${types.length} modèles d’e-mails (tous testés)`, String(types.length));

  let rendus = 0;
  for (const type of types) {
    const M = MODELES[type];
    for (const langue of LANGUES) {
      const m = mailCycle(type, { ...VARS, langue, lien: LIEN, desinscription: DESINSC });
      if (!m) { dit(false, `A·rend « ${type} » en ${langue}`, 'mailCycle a rendu null malgré des données complètes'); continue; }
      rendus++;
      const sujet = String(m.sujet || '');
      dit(sujet.trim().length > 0, `A·sujet « ${type} » (${langue}) non vide`, JSON.stringify(sujet));
      // Aucune variable {non remplie} : ni un {mot} oublié par le gabarit, ni un {accentué} que
      // le remplissage (regex \w) ne sait pas reconnaître. On lit le texte brut (le HTML porte du CSS).
      const trou = (sujet + '\n' + String(m.texte || '')).match(/\{[^}]{1,30}\}/);
      dit(!trou, `A·« ${type} » (${langue}) : aucune variable {non remplie}`, trou ? trou[0] : '');
    }
    // Lien de désinscription : présent sur un e-mail FACULTATIF (relance, lettre…), où la loi l'exige ;
    // absent d'un e-mail transactionnel (un état de SON abonnement).
    const m = mailCycle(type, { ...VARS, langue: 'fr', lien: LIEN, desinscription: DESINSC });
    if (m) {
      if (M.desinscription) {
        const htmlDes = DESINSC.replace(/&/g, '&amp;');   // le HTML échappe & en &amp;
        dit(String(m.texte).includes(DESINSC) && String(m.html).includes(htmlDes),
          `A·« ${type} » facultatif : le lien « ne plus recevoir » est dans le texte ET le HTML`, '');
      } else {
        dit(!String(m.texte).includes(DESINSC),
          `A·« ${type} » transactionnel : pas de lien de désinscription (c’est un état du compte)`, '');
      }
    }
  }
  dit(rendus >= types.length * LANGUES.length * 0.99, `A·tous les modèles rendent dans les 5 langues (${rendus}/${types.length * LANGUES.length})`, String(rendus));

  // Mentions légales de l'éditeur au pied (identité du vendeur — obligatoire). On a injecté un FAUX éditeur :
  // il doit apparaître (et donc aucune donnée réelle d'un éditeur rangé ailleurs).
  const recu = mailCycle('recu-premier', { ...VARS, langue: 'fr', lien: LIEN });
  dit(!!recu && String(recu.html).includes(MOT_EDITEUR) && String(recu.texte).includes(MOT_EDITEUR),
    'A·le reçu porte les mentions légales de l’éditeur (identité du vendeur) au pied', '');

  // Les 5 e-mails que le lancement cite nommément existent et rendent.
  for (const [role, type] of [['bienvenue', 'bvn-j0'], ['fin d’essai J-1', 'essai-j1'], ['paiement échoué', 'impaye-j0'], ['résiliation', 'resiliation'], ['facture/reçu', 'recu-premier']]) {
    const m = mailCycle(type, { ...VARS, langue: 'fr', lien: LIEN, desinscription: DESINSC });
    dit(!!m && String(m.sujet).trim().length > 0, `A·l’e-mail « ${role} » (${type}) existe et rend`, '');
  }
  delete globalThis.VRM_EDITEUR;
}

// ════════════════════════════════════════════════════════════════════════════
//  B — PORTAIL STRIPE / CHANGER DE SITE (le VRAI api/compte.js, Stripe simulé)
// ════════════════════════════════════════════════════════════════════════════
async function sectionB() {
  titre('B · PORTAIL / CHANGER DE SITE (30 j non contournables)');
  const A = '11111111-1111-4111-8111-111111111111';
  const PROP = '99999999-9999-4999-8999-999999999999';
  const JETONS = { 'aa.bb.A': { id: A, email: 'a@exemple.test' } };
  const MOIS = { interval: 'month', interval_count: 1 };
  const FIN = Math.floor(Date.now() / 1000) + 20 * 86400;
  const JOUR = 86400000;

  // L'état simulé ; `metaSub` = les métadonnées de l'abonnement Stripe (dont vrm_plateforme_solo).
  let abos, stripe, idem, sub, prix;
  const reset = (plateforme, plateformeLe, lookup = 'vrm_extension_mensuel') => {
    abos = { [A]: { statut: 'active', plan: 'extension', client_stripe: 'cus_A', abonnement_stripe: 'sub_A', fin_periode: new Date(FIN * 1000).toISOString(), annule_fin_periode: false, mode_test: false, comptes_vendeurs: plateforme ? { plateforme } : {} } };
    stripe = []; idem = new Map();
    prix = {
      vrm_extension_mensuel: { id: 'price_ext', product: 'prod_ext', lookup_key: 'vrm_extension_mensuel', unit_amount: 999, currency: 'eur', recurring: MOIS, active: true },
      vrm_toutes_mensuel: { id: 'price_pro', product: 'prod_pro', lookup_key: 'vrm_toutes_mensuel', unit_amount: 1999, currency: 'eur', recurring: MOIS, active: true },
    };
    const meta = { owner: A, cgv_version: '2026-12-24.10', vrm_plan: lookup === 'vrm_toutes_mensuel' ? 'pro' : 'extension' };
    if (plateforme) meta.vrm_plateforme_solo = plateforme;
    if (plateformeLe) meta.vrm_plateforme_solo_le = plateformeLe;
    sub = { id: 'sub_A', status: 'active', customer: 'cus_A', schedule: null, metadata: meta,
      items: { data: [{ id: 'si_A', quantity: 1, current_period_end: FIN, price: { ...prix[lookup] } }] } };
  };
  const prixParId = (id) => Object.values(prix).find((x) => x.id === id);
  const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
  global.fetch = async (url, opts = {}) => {
    const u = String(url), m = opts.method || 'GET', h = opts.headers || {};
    const jwt = String(h.Authorization || h.authorization || '').replace('Bearer ', '');
    const qui = JETONS[jwt];
    if (u.includes('/auth/v1/user')) return qui ? rep(qui) : rep({ msg: 'invalid' }, 401);
    if (u.includes('/rest/v1/rpc/vrm_acces_pour')) return rep(true);
    if (u.includes('/rest/v1/rpc/vrm_acces')) return qui ? rep({ obligatoire: true, proprietaire: qui.id === PROP, acces: true, lecture: true }) : rep({}, 401);
    if (u.includes('/rest/v1/abonnements')) {
      if (m === 'POST') { for (const l of JSON.parse(opts.body)) abos[l.owner] = { ...(abos[l.owner] || {}), ...l }; return rep('', 201); }
      if (m === 'PATCH') {
        const c = JSON.parse(opts.body);
        const o = decodeURIComponent((/owner=eq\.([^&]+)/.exec(u) || [])[1] || ''), l = abos[o];
        const cond = [...u.matchAll(/[?&](evenement_ts|maj)=(eq\.[^&]*|is\.null)/g)].every(([, k, v]) => (v === 'is.null' ? !l || l[k] == null : String(l[k]) === decodeURIComponent(v.slice(3))));
        if (!l || !cond) return rep([]);
        abos[o] = { ...l, ...c }; return rep([{ owner: o }]);
      }
      if (qui) return rep(abos[qui.id] ? [abos[qui.id]] : []);
      const o = (/owner=eq\.([^&]+)/.exec(u) || [])[1], c = (/client_stripe=eq\.([^&]+)/.exec(u) || [])[1];
      if (o) { const id = decodeURIComponent(o); return rep(abos[id] ? [{ ...abos[id], owner: id }] : []); }
      if (c) { const e = Object.entries(abos).find(([, l]) => l.client_stripe === decodeURIComponent(c)); return rep(e ? [{ owner: e[0] }] : []); }
      return rep([]);
    }
    if (u.includes('/rest/v1/')) return rep([]);
    if (u.startsWith('https://api.stripe.com/v1/')) {
      const [chemin, qs = ''] = u.slice('https://api.stripe.com/v1/'.length).split('?');
      const corps = new URLSearchParams(opts.body || '');
      stripe.push({ m, chemin, corps });
      const cle = h['Idempotency-Key'];
      if (m === 'POST' && cle && idem.has(cle)) return rep(idem.get(cle));
      const garder = (r) => { if (m === 'POST' && cle) idem.set(cle, r); return rep(r); };
      if (chemin === 'prices') { const q = new URLSearchParams(qs); const k = q.get('lookup_keys[]'); const p = prix[k]; return rep({ data: p ? [p] : [] }); }
      if (chemin.startsWith('prices/')) { const p = prixParId(decodeURIComponent(chemin.slice(7))); return p ? rep(p) : rep({ error: {} }, 404); }
      if (chemin === 'subscriptions/sub_A') {
        if (m === 'POST') {
          const meta = {}; for (const [k, v] of corps) { const mm = /^metadata\[(.+)\]$/.exec(k); if (mm) meta[mm[1]] = v; }
          sub = { ...sub, metadata: { ...sub.metadata, ...meta } };
          const np = corps.get('items[0][price]'); if (np) { const p = prixParId(np); if (p) sub.items.data[0].price = { ...p }; }
          return garder(sub);
        }
        return rep(sub);
      }
      if (chemin === 'subscriptions') return rep({ data: [sub], has_more: false });
      if (chemin.startsWith('customers')) return rep({ id: 'cus_A', data: [] });
      if (chemin.startsWith('invoices')) return rep({ data: [] });
      if (chemin.startsWith('billing_portal')) return rep({ id: 'bpc_1', url: 'https://billing.stripe.com/p/session/banc', metadata: {}, data: [] });
      return rep({ error: { message: 'inconnu ' + chemin } }, 404);
    }
    return rep({}, 404);
  };

  const SECRET = 'whsec_banc_lanc';
  process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  process.env.STRIPE_SECRET_KEY = 'sk_test_banc';
  process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  process.env.VRM_OWNER_UID = PROP;
  delete process.env.STRIPE_PRIX_PRO; delete process.env.STRIPE_PRICE_LOOKUP;

  const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; r.send = () => r; return r; };
  const req = ({ method = 'GET', mode, headers = {}, corps = null }) => {
    const buf = corps == null ? null : Buffer.from(typeof corps === 'string' ? corps : JSON.stringify(corps), 'utf8');
    return { method, query: { mode }, headers, async *[Symbol.asyncIterator]() { if (buf) yield buf; } };
  };
  const mod = await imp('api/compte.js');
  const compte = mod.default;
  let DEB; try { DEB = await imp('api/_lib/debit-vendeur.js'); } catch (_) { DEB = {}; }
  const appel = async (o) => { if (DEB._viderDebits) DEB._viderDebits(); const r = faireRes(); await compte(req(o), r); return r; };
  const signer = (c) => { const t = Math.floor(Date.now() / 1000); return `t=${t},v1=${crypto.createHmac('sha256', SECRET).update(`${t}.${c}`).digest('hex')}`; };
  const webhook = async (objet, ts, id = 'evt_' + ts) => { const c = JSON.stringify({ id, type: 'customer.subscription.updated', created: ts, livemode: false, data: { object: objet } }); return appel({ method: 'POST', mode: 'webhook', headers: { 'stripe-signature': signer(c) }, corps: c }); };
  const A_ = { authorization: 'Bearer aa.bb.A' };

  // ── B1/B2 : la route `compte-vendeur` tient les 30 jours ──────────────────
  // Changement de site il y a 5 jours ⇒ REFUS (429 « trop-tot »).
  reset('vinted', new Date(Date.now() - 5 * JOUR).toISOString());
  let r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { plateforme: 'ebay', confirme: true } });
  dit(r.code === 429 && r.corps && r.corps.erreur === 'trop-tot' && !!r.corps.prochainChangement,
    'B1 changer de site < 30 j : REFUSÉ par la route (429 « trop-tot ») + la date du prochain changement', JSON.stringify({ c: r.code, e: r.corps && r.corps.erreur }));
  dit(abos[A].comptes_vendeurs && abos[A].comptes_vendeurs.plateforme === 'vinted', 'B1 le site rangé n’a pas bougé après le refus', JSON.stringify(abos[A].comptes_vendeurs));

  // Changement de site il y a 40 jours ⇒ ACCEPTÉ (200). (eBay n'étant pas ouvert aux clients, on prouve
  // l'ouverture de la garde des 30 j sur un site OUVERT : Vinted → … → Vinted n'a pas d'intérêt ; on vérifie
  // donc que la garde laisse passer quand la date est ancienne, via la réponse de la route.)
  reset('vinted', new Date(Date.now() - 40 * JOUR).toISOString());
  const PR = await imp('api/_lib/plan-regle.js');
  const ouvertes = PR.PLATEFORMES_EXTENSION;   // les sites ouverts aux clients (Vinted seul au lancement)
  // On choisit un site ouvert DIFFÉRENT s'il existe ; sinon on prouve la garde par la fonction pure + un même-site.
  const autreOuvert = ouvertes.find((p) => p !== 'vinted');
  if (autreOuvert) {
    reset('vinted', new Date(Date.now() - 40 * JOUR).toISOString());
    r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { plateforme: autreOuvert, confirme: true } });
    dit(r.code === 200 && r.corps && r.corps.ok, `B2 changer de site ≥ 30 j : ACCEPTÉ (200, vers ${autreOuvert})`, JSON.stringify({ c: r.code }));
  } else {
    // Un seul site ouvert : la garde pure prouve le ≥ 30 j (null = permis), et la route accepte le PREMIER choix (aucune date).
    dit(PR.prochainChangement(new Date(Date.now() - 40 * JOUR).toISOString()) === null, 'B2 la garde des 30 j laisse passer un changement de plus de 30 jours (prochainChangement = null)', '');
    dit(PR.prochainChangement(new Date(Date.now() - 5 * JOUR).toISOString()) !== null, 'B2 la garde des 30 j retient un changement d’il y a 5 jours (prochainChangement ≠ null)', '');
    reset('', null);
    r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { plateforme: 'vinted', confirme: true } });
    dit(r.code === 200 && r.corps && r.corps.ok, 'B2 le PREMIER choix de site (aucune date rangée) est accepté (200)', JSON.stringify({ c: r.code }));
  }

  // ── B3 : un webhook qui change le lookup_key (le PLAN) ne change JAMAIS le SITE ──
  // Un portail Stripe ne peut changer que le PRIX (→ plan), jamais la métadonnée du site.
  // On simule ce que Stripe envoie après un changement de prix au portail : le même abonnement, avec le
  // prix `vrm_toutes_mensuel` (Tout VRM) ET la métadonnée `vrm_plateforme_solo` INCHANGÉE (= ebay).
  reset('ebay', new Date(Date.now() - 2 * JOUR).toISOString(), 'vrm_toutes_mensuel');
  // La date de changement de site reste récente (2 j) : si le webhook « rangeait » un changement de site,
  // il contournerait les 30 jours. On vérifie qu'il ne touche pas au site.
  const subPortail = { ...sub };   // tel que Stripe le renvoie (métadonnée site intacte, nouveau prix)
  r = await webhook(subPortail, 5000);
  dit(r.code === 200, 'B3 le webhook (changement de prix au portail) est acquitté (200)', JSON.stringify(r.code));
  dit(abos[A].plan === 'pro', 'B3 le PLAN rangé suit le nouveau prix (Tout VRM)', JSON.stringify(abos[A].plan));
  dit(abos[A].comptes_vendeurs && abos[A].comptes_vendeurs.plateforme === 'ebay',
    'B3 le SITE rangé reste celui de la métadonnée (le webhook ne change JAMAIS le site)', JSON.stringify(abos[A].comptes_vendeurs));

  // B3bis : même un webhook dont la métadonnée aurait un AUTRE site (cas qui ne peut venir que de
  // notre propre route `compte-vendeur`, déjà gardée) n'a aucune route qui écrit `_le` : le webhook
  // ne pose jamais la date de changement, donc ne peut pas « réarmer » les 30 jours.
  const posesLe = fs.readFileSync(path.join(RACINE, 'api/compte.js'), 'utf8');
  const bloc = posesLe.slice(posesLe.indexOf('async function webhook'), posesLe.indexOf('async function webhook') + 6000);
  dit(!/vrm_plateforme_solo_le/.test(bloc), 'B3 le webhook n’écrit jamais la date de changement de site (`_le`) : il ne peut pas réarmer les 30 j', '');

  // ── B4 : la fonction pure `prochainChangement` (JOURS_CHANGEMENT_VENDEUR = 30) ──
  dit(PR.JOURS_CHANGEMENT_VENDEUR === 30, 'B4 la règle : un changement de site tous les 30 jours', String(PR.JOURS_CHANGEMENT_VENDEUR));
  dit(PR.prochainChangement('') === null && PR.prochainChangement('pas-une-date') === null, 'B4 premier choix / date illisible : permis (on ne bloque pas sur un « pas su »)', '');
}

// ════════════════════════════════════════════════════════════════════════════
//  C — MENTION TVA SUR FACTURE
// ════════════════════════════════════════════════════════════════════════════
async function sectionC() {
  titre('C · MENTION TVA SUR FACTURE (293 B)');
  const regle = await imp('src/facturePro/regle.js');
  const { pdfFacture } = await imp('src/facturePro/pdf.js');

  // Un SIREN/SIRET inventé, valide au sens de Luhn (jamais un vrai).
  const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; };
  const SIREN = (() => { for (let k = 0; k < 10; k++) if (luhn('90012345' + k)) return '90012345' + k; })();
  const SIRET = (() => { for (let k = 0; k < 100000; k++) { const s = SIREN + String(k).padStart(5, '0'); if (luhn(s)) return s; } })();
  const baseCfg = { nom: 'Boutique Banc', forme: 'EI', siret: SIRET, adresse: '1 rue du Banc', codePostal: '35000', ville: 'Rennes', prefixe: 'FA', couleur: '#0071e3', email: 'boutique@banc.test' };
  const V = { acheteur: { nom: 'Jean Banc', adresse: '2 rue Témoin\n75000 Paris' }, designation: 'Asics banc - Taille 43', centimes: 12950, venteLe: '2026-10-30T22:30:00Z', reference: '23000000901', plateforme: 'Vinted' };
  const O = { numero: 'FA-2026-0007', emiseLe: Date.parse('2026-11-10T10:00:00Z') };

  dit(regle.MENTION_FRANCHISE === 'TVA non applicable, art. 293 B du CGI', 'C·la mention de franchise est exactement « TVA non applicable, art. 293 B du CGI »', regle.MENTION_FRANCHISE);

  // ── C1 : ASSUJETTI (régime normal) ⇒ TVA chiffrée, PAS de 293 B ────────────
  const normal = regle.contenuFacture({ ...baseCfg, tva_regime: 'normal', tva_taux: 20, tva: 'FR00' + SIREN }, V, O);
  dit(Number.isInteger(normal.totaux.tva) && normal.totaux.tva > 0 && normal.taux === 20,
    'C1 assujetti : la TVA est chiffrée (montant + taux)', JSON.stringify(normal.totaux));
  dit(!normal.mentions.includes(regle.MENTION_FRANCHISE), 'C1 assujetti : AUCUNE mention « 293 B »', JSON.stringify(normal.mentions));
  const tNormal = await textePdf(Buffer.from(await pdfFacture(normal)));
  dit(/TVA/.test(tNormal) && !/293 B/.test(tNormal), 'C1 assujetti : le PDF porte la TVA, pas « 293 B »', '');

  // ── C2 : NON ASSUJETTI (franchise) ⇒ 293 B, PAS de TVA chiffrée ────────────
  const franchise = regle.contenuFacture({ ...baseCfg, tva_regime: 'franchise' }, V, O);
  dit(franchise.mentions.includes(regle.MENTION_FRANCHISE), 'C2 non assujetti : la mention « 293 B » est présente', JSON.stringify(franchise.mentions));
  dit(franchise.totaux.tva === null && franchise.taux === null, 'C2 non assujetti : aucune TVA chiffrée (tva = null)', JSON.stringify(franchise.totaux));
  const tFr = await textePdf(Buffer.from(await pdfFacture(franchise)));
  dit(/TVA non applicable, art\. 293 B du CGI/.test(tFr), 'C2 non assujetti : le PDF porte « TVA non applicable, art. 293 B du CGI »', '');

  // ── C3 : RÉGIME INCONNU ⇒ aucune facture, et le DIT (jamais deviné) ────────
  const mq = regle.manquantsVendeur({ ...baseCfg });   // sans tva_regime
  dit(mq.some((x) => x.champ === 'tva_regime'), 'C3 régime non choisi : « ton régime de TVA » est listé comme manquant', JSON.stringify(mq.map((x) => x.champ)));
  let jete = null;
  try { regle.contenuFacture({ ...baseCfg }, V, O); } catch (e) { jete = e; }
  dit(jete && Array.isArray(jete.manquants) && jete.manquants.some((x) => x.champ === 'tva_regime'),
    'C3 régime non choisi : contenuFacture REFUSE de produire une facture et dit ce qui manque', jete ? '' : 'aucune erreur levée');
  // Ni TVA ni 293 B affirmés (aucune facture n'existe).
  dit(jete && !/293 B/.test(String((jete.manquants || []).map((x) => x.l).join(' '))), 'C3 régime non choisi : ni TVA ni « 293 B » affirmés (le régime n’est pas deviné)', '');

  // ── C4 : RÉGIME DE LA MARGE ⇒ mention « Biens d’occasion », aucune TVA, pas de 293 B ──
  const marge = regle.contenuFacture({ ...baseCfg, tva_regime: 'marge', tva: 'FR00' + SIREN }, V, O);
  dit(marge.mentions.includes(regle.MENTION_MARGE) && marge.totaux.tva === null && !marge.mentions.includes(regle.MENTION_FRANCHISE),
    'C4 marge : « Régime particulier – Biens d’occasion », aucune TVA, pas de « 293 B »', JSON.stringify(marge.mentions));

  // ── C5 : la copie SERVEUR (api/_lib/facture-pro.js) suit la MÊME règle ─────
  const srv = await imp('api/_lib/facture-pro.js');
  const reglSrv = srv.regle || srv;
  // La copie serveur ré-exporte la règle (même module) : la mention est identique.
  const mentionSrv = reglSrv.MENTION_FRANCHISE || (srv.MENTION_FRANCHISE);
  dit(mentionSrv === undefined || mentionSrv === regle.MENTION_FRANCHISE, 'C5 la copie serveur de la facture pointe la MÊME mention 293 B (aucune seconde règle)', String(mentionSrv));
  // Preuve directe : la copie serveur IMPORTE src/facturePro/regle.js (pas de copie divergente).
  const srcSrv = fs.readFileSync(path.join(RACINE, 'api/_lib/facture-pro.js'), 'utf8');
  dit(/facturePro\/regle\.js/.test(srcSrv), 'C5 api/_lib/facture-pro.js importe src/facturePro/regle.js (une seule règle, §11)', '');

  // ── C6 : le REÇU D'ABONNEMENT porte la mention 293 B de l'éditeur en franchise ──
  const mtva = await imp('api/_lib/mention-tva.js');
  dit(mtva.mentionTvaDe({ tva: 'TVA non applicable, art. 293 B du CGI' }) === 'franchise', 'C6 éditeur en franchise (« 293 B ») ⇒ mention « franchise » (reçu/vitrine)', '');
  dit(mtva.mentionTvaDe({ tva: 'FR12345678901' }) === 'ttc' && mtva.mentionTvaDe({}) === 'ttc' && mtva.mentionTvaDe(null) === 'ttc',
    'C6 n° de TVA, champ vide ou « pas su » ⇒ « ttc » (jamais une franchise devinée)', '');
}

// ════════════════════════════════════════════════════════════════════════════
//  LA PREUVE PAR MUTATION (--prouve) : chaque mutation doit rendre du ROUGE
// ════════════════════════════════════════════════════════════════════════════
const MUTATIONS = [
  { only: 'A', nom: 'A·sujet vidé (mailCycle)', fichier: 'api/_lib/cycle-mails.js',
    de: 'return { sujet: T(`${M.k}.sujet`, vars), texte, html,', vers: 'return { sujet: "", texte, html,' },
  { only: 'A', nom: 'A·lien de désinscription retiré du HTML (mail-gabarit)', fichier: 'api/_lib/mail-gabarit.js',
    de: "if (pied && lienPied) liens.push([E(lienPied), E(majuscule(pied.motLien || tm(lang, 'g.lien')))]);", vers: "if (false) liens.push([E(lienPied), E(majuscule(pied.motLien || tm(lang, 'g.lien')))]);" },
  { only: 'B', nom: 'B·la garde des 30 j désarmée (prochainChangement → null)', fichier: 'api/_lib/plan-regle.js',
    de: 'return fin > maintenant ? new Date(fin).toISOString() : null;', vers: 'return null;' },
  { only: 'C', nom: 'C·la mention 293 B privée de « 293 B »', fichier: 'src/facturePro/regleFiche.js',
    de: "export const MENTION_FRANCHISE = 'TVA non applicable, art. 293 B du CGI';", vers: "export const MENTION_FRANCHISE = 'TVA non applicable';" },
  { only: 'C', nom: 'C·le régime de TVA n’est plus exigé (manquantsVendeur)', fichier: 'src/facturePro/regleFiche.js',
    de: "if (!REGIMES_TVA.some((r) => r.v === c.tva_regime)) m.push({ champ: 'tva_regime', l: 'ton régime de TVA' });", vers: "if (false) m.push({ champ: 'tva_regime', l: 'ton régime de TVA' });" },
];

async function prouver() {
  console.log('\n══ PREUVE PAR MUTATION (chaque mutation doit rendre du ROUGE) ══');
  let bon = 0, mauvais = 0;
  for (const mut of MUTATIONS) {
    const abs = path.join(RACINE, mut.fichier);
    const avant = fs.readFileSync(abs, 'utf8');
    if (!avant.includes(mut.de)) { console.log(`⚠️  mutation « ${mut.nom} » : motif introuvable (le code a changé ?)`); mauvais++; continue; }
    try {
      fs.writeFileSync(abs, avant.replace(mut.de, mut.vers));
      const r = spawnSync(process.execPath, [__filename, '--only=' + mut.only, '--silencieux'], { cwd: RACINE, encoding: 'utf8', env: process.env });
      const rouge = r.status !== 0;
      console.log((rouge ? '✅ ' : '❌ ') + `mutation « ${mut.nom} » ⇒ ${rouge ? 'ROUGE (détectée)' : 'VERT (NON détectée !)'}`);
      if (rouge) bon++; else mauvais++;
    } finally {
      fs.writeFileSync(abs, avant);
    }
  }
  console.log(`\nMutations détectées : ${bon}/${MUTATIONS.length}${mauvais ? `  (${mauvais} NON détectées)` : ''}`);
  return mauvais === 0;
}

(async () => {
  if (PROUVE) {
    const okMut = await prouver();
    process.exit(okMut ? 0 : 1);
    return;
  }
  if (!ONLY || ONLY === 'A') await sectionA();
  if (!ONLY || ONLY === 'B') await sectionB();
  if (!ONLY || ONLY === 'C') await sectionC();
  if (!SILENCIEUX) console.log(`\n${ko === 0 ? '✅ TOUT VERT' : '❌ ' + ko + ' ROUGE'} · ${ok} vérifications passées, ${ko} échouées.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('ERREUR', e && e.stack || e); process.exit(2); });
