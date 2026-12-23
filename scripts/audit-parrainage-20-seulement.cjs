#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LE PARRAINAGE, « C'EST JUSTE LES 20 % » (22 déc. 2026, décision de Julien)
//         node scripts/audit-parrainage-20-seulement.cjs        (BANC_RACINE=<arbre> pour juger un autre code)
//
// Julien : « Non, bah non, fais pas ça, non, c'est juste les 20 %, c'est déjà énorme. » — la semaine offerte
// (25 nov.) est RETIRÉE au parrain comme au filleul. Puis : « Ouais, que le premier mois » (le filleul garde
// ses −10 %, le premier mois seulement) et « il y a quand même 3 jours d'essai gratuit » (le −10 % tombe sur
// le PREMIER MOIS PAYÉ, celui qui suit l'essai, jamais sur la facture à 0 € de l'essai).
//
//   S1 la règle : ni `JOURS_OFFERTS` ni `creditSemaine` ; 20 % du montant PAYÉ (10 € ⇒ 2 €, 20 € ⇒ 4 €,
//      9 € ⇒ 1,80 €, 100 € ⇒ 20 €, 200 € ⇒ 40 €), un remboursement le réduit (prorata) ;
//   S2 `factureFilleulPayee` EXÉCUTÉE sur une fausse base et un faux Stripe, pour chaque montant (0, 9, 10, 20,
//      100, 200 €), parrain avec ou sans client Stripe, parrain déjà « au plafond » de l'ancienne règle (12, 20
//      crédits dans l'année), rejouée : AUCUN crédit Stripe (aucun POST balance_transactions), jamais ;
//      le filleul est VÉRIFIÉ (« pas soi-même ») au premier paiement réel, jamais sur la facture d'essai ;
//   S3 le coupon du filleul : 10 %, `repeating` UN mois — rejoué sur le calendrier de Stripe (essai de
//      `ESSAI_JOURS` à 0 €, puis mensuel) : la remise tombe sur la 1re facture PAYÉE, jamais sur la suivante ;
//      un coupon `once` (consommé par l'essai) ou de 2 mois et plus est refusé ;
//   S4 `remiseFilleul` EXÉCUTÉE : coupon conforme ⇒ posé ; non conforme (plus long, plus fort, « forever »)
//      ⇒ aucune remise ; absent ⇒ créé `repeating` 1 mois ;
//   S5 les textes (CGV, inscription, écran, partage, 5 langues) : plus de semaine, « 3 jours … puis −10 % ».
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const R = process.env.BANC_RACINE ? path.resolve(process.env.BANC_RACINE) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + String(d).slice(0, 300) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch { return ''; } };
const imp = (f) => import(pathToFileURL(path.join(R, f)).href);

process.env.SUPABASE_URL = 'https://faux.supabase.test';
process.env.SUPABASE_SERVICE_KEY = 'service-faux';
process.env.STRIPE_SECRET_KEY = 'sk_test_faux';

const J = 86400e3;
const F = '22222222-2222-4222-8222-222222222222', P = '11111111-1111-4111-8111-111111111111';

// ── La fausse base et le faux Stripe ─────────────────────────────────────────
let base, posts, coupon;
function remettre({ clientParrain = 'cus_P', anciensCredits = 0 } = {}) {
  const an = new Date(Date.now() - 10 * J).toISOString();
  base = {
    parrainages: [{ filleul: F, parrain: P, paye_le: null, credit_filleul_le: null, credit_parrain_le: null, refus: null }]
      .concat([...Array(anciensCredits)].map((_, i) => ({ filleul: 'old' + i, parrain: P, paye_le: an, credit_filleul_le: an, credit_parrain_le: an, refus: null }))),
    abonnements: { [F]: 'cus_F', ...(clientParrain ? { [P]: clientParrain } : {}) },
    vinted: { [F]: ['9001'], [P]: ['9002'] },
  };
  posts = [];
}
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
const val = (u, k) => { const m = new RegExp('[?&]' + k + '=([^&]*)').exec(u); return m ? decodeURIComponent(m[1]) : null; };
global.fetch = async (url, opts = {}) => {
  const u = String(url), m = (opts.method || 'GET').toUpperCase();
  if (u.startsWith('https://api.stripe.com/v1/')) {
    const chemin = u.slice('https://api.stripe.com/v1/'.length).split('?')[0];
    if (m !== 'GET') posts.push({ m, chemin, corps: String(opts.body || '') });
    if (/balance_transactions$/.test(chemin)) return m === 'GET' ? rep({ object: 'list', data: [] }) : rep({ id: 'cbtxn_x', amount: -1 });
    if (chemin === 'payment_methods') { const c = val(u, 'customer'); return rep({ object: 'list', data: [{ id: 'pm_' + c, type: 'card', card: { fingerprint: 'fp_' + c } }] }); }
    if (/^coupons\//.test(chemin)) return coupon ? rep(coupon) : rep({ error: { message: 'No such coupon' } }, 404);
    if (chemin === 'coupons' && m === 'POST') { const p = new URLSearchParams(String(opts.body || '')); coupon = { id: p.get('id'), percent_off: Number(p.get('percent_off')), duration: p.get('duration'), duration_in_months: p.get('duration_in_months') ? Number(p.get('duration_in_months')) : null, valid: true }; return rep(coupon); }
    return rep({});
  }
  if (!u.startsWith(process.env.SUPABASE_URL)) return rep({}, 404);
  const table = u.split('/rest/v1/')[1].split('?')[0];
  if (table === 'vrm_reglages') return rep([{ valeur: '1' }]);
  if (table === 'abonnements') { const o = (val(u, 'owner') || '').replace(/^eq\./, ''); return rep(base.abonnements[o] ? [{ client_stripe: base.abonnements[o] }] : []); }
  if (table === 'vinted_accounts') { const o = (val(u, 'owner') || '').replace(/^eq\./, ''); return rep((base.vinted[o] || []).map((v) => ({ vinted_user_id: v }))); }
  if (table === 'essais_gratuits' || table === 'app_data') return rep([]);
  if (table === 'parrainages') {
    if (m === 'PATCH') { const f = (val(u, 'filleul') || '').replace(/^eq\./, ''); const l = base.parrainages.find((x) => x.filleul === f); if (l) Object.assign(l, JSON.parse(opts.body)); return new Response(null, { status: 204 }); }
    let l = base.parrainages;
    const f = val(u, 'filleul'), p = val(u, 'parrain');
    if (f) l = l.filter((x) => x.filleul === f.replace(/^eq\./, ''));
    if (p) l = l.filter((x) => x.parrain === p.replace(/^eq\./, ''));
    for (const col of ['paye_le', 'credit_filleul_le', 'credit_parrain_le']) {
      if (new RegExp(col + '=not\\.is\\.null').test(u)) l = l.filter((x) => x[col]);
      else if (new RegExp(col + '=is\\.null').test(u)) l = l.filter((x) => !x[col]);
    }
    return rep(l.map((x) => ({ ...x })));
  }
  return rep([]);
};

(async () => {
  const regle = await imp('api/_lib/parrainage-regle.js');
  const pa = await imp('api/_lib/parrainage.js');
  const gains = await imp('api/_lib/parrainage-gains.js');
  const essai = await imp('api/_lib/essai-regle.js');

  console.log('\n── S1 la règle : 20 % du montant payé, rien d’autre');
  dit(!('JOURS_OFFERTS' in regle) && !('creditSemaine' in regle), 'plus de `JOURS_OFFERTS` ni de `creditSemaine` dans la règle', Object.keys(regle).filter((k) => /JOURS_OFFERTS|creditSemaine/.test(k)).join(','));
  const cas = [[1000, 200], [2000, 400], [900, 180], [10000, 2000], [20000, 4000], [1499, 299], [0, 0]];
  dit(cas.every(([c, g]) => regle.gainDeFacture(c) === g), '20 % du payé : 10 € ⇒ 2 €, 20 € ⇒ 4 €, 9 € (1er mois −10 %) ⇒ 1,80 €, 100 € ⇒ 20 €, 200 € ⇒ 40 € (au centime inférieur)', cas.map(([c]) => regle.gainDeFacture(c)).join(','));
  dit(regle.gainNet({ montant_centimes: 400, facture_centimes: 2000, rembourse_centimes: 1000 }) === 200 && regle.gainNet({ montant_centimes: 400, facture_centimes: 2000, rembourse_centimes: 2000 }) === 0, 'hors remboursement : 20 € remboursés de moitié ⇒ 2 € ; en entier ⇒ 0');
  const ra = gains.regleAffichee ? gains.regleAffichee() : {};
  dit(!('joursOfferts' in ra) && ra.pourcent === 20 && ra.remise === 10, 'la règle rendue à l’écran : 20 % et −10 %, aucun « joursOfferts »', JSON.stringify(ra));

  console.log('\n── S2 aucun jour offert, quel que soit le paiement ou le plafond');
  const montants = [0, 900, 1000, 2000, 10000, 20000];
  const situations = [{}, { clientParrain: '' }, { anciensCredits: 12 }, { anciensCredits: 20 }];
  let credits = 0, verifies = 0, essaisNotes = 0, total = 0, details = [];
  for (const s of situations) for (const montant of montants) {
    remettre(s);
    const facture = { id: 'in_' + montant, amount_paid: montant };
    const r1 = await pa.factureFilleulPayee(F, 'cus_F', facture);
    const r2 = await pa.factureFilleulPayee(F, 'cus_F', facture);   // rejoué
    const r3 = await pa.factureFilleulPayee(F, 'cus_F', { id: 'in_suivante', amount_paid: montant });
    if (s.clientParrain === '') await pa.factureFilleulPayee(P, 'cus_P_neuf', { id: 'in_p', amount_paid: 0 });   // le parrain s'abonne ensuite
    total++;
    const c = posts.filter((x) => /balance_transactions/.test(x.chemin)).length;
    credits += c;
    const l = base.parrainages[0];
    if (montant > 0 && l.credit_filleul_le) verifies++;
    if (montant === 0 && (l.credit_filleul_le || l.paye_le)) essaisNotes++;
    if (c || !(r1.ok && r2.ok && r3.ok)) details.push(JSON.stringify({ s, montant, c, r1, r2, r3 }));
  }
  dit(credits === 0, `${total} cas (6 montants × parrain abonné / sans client / 12 et 20 crédits d’avant) : AUCUN crédit Stripe posé`, details.join(' | '));
  dit(verifies === situations.length * (montants.length - 1), 'chaque premier paiement réel VÉRIFIE le filleul (« pas soi-même » : il libère les 20 %)', `${verifies}`);
  dit(essaisNotes === 0, 'la facture à 0 € de l’essai : ni payé, ni vérifié', `${essaisNotes}`);
  remettre(); base.abonnements[F] = 'cus_F'; base.abonnements[P] = 'cus_P';
  {
    const vieux = global.fetch;
    global.fetch = async (url, o) => (/payment_methods/.test(String(url)) ? rep({ object: 'list', data: [{ card: { fingerprint: 'fp_meme' } }] }) : vieux(url, o));
    const r = await pa.factureFilleulPayee(F, 'cus_F', { id: 'in_m', amount_paid: 1000 });
    global.fetch = vieux;
    dit(r.refus === 'meme-carte' && base.parrainages[0].refus === 'meme-carte' && !base.parrainages[0].credit_filleul_le, 'la même carte que le parrain : refusé, rien vérifié (les 20 % ne partent pas)', JSON.stringify(r));
  }

  console.log('\n── S3 le coupon du filleul tombe sur le 1er mois PAYÉ (après l’essai)');
  const C = regle.COUPON_FILLEUL;
  // Le calendrier de Stripe : un coupon `repeating` de N mois couvre les factures émises avant début + N mois ;
  // un coupon `once` couvre la PREMIÈRE facture finalisée (celle à 0 € de l'essai) ; `forever` toutes.
  const remiseSur = (cp, factures, debut) => factures.map((f, i) => {
    if (cp.duration === 'once') return i === 0;
    if (cp.duration === 'forever') return true;
    if (cp.duration === 'repeating') { const fin = new Date(debut); fin.setUTCMonth(fin.getUTCMonth() + (cp.duration_in_months || 0)); return f.le < fin.getTime(); }
    return false;
  });
  const t0 = Date.UTC(2027, 0, 31, 10);   // le cas le plus court : un 31 janvier (février compte 28 jours)
  const calendrier = (debut, jours) => [{ le: debut, montant: 0 }, { le: debut + jours * J, montant: 1000 }, { le: debut + jours * J + 30 * J, montant: 1000 }, { le: debut + jours * J + 61 * J, montant: 1000 }];
  const juge = (cp, debut) => { const f = calendrier(debut, essai.ESSAI_JOURS); const r = remiseSur(cp, f, debut); return r[1] === true && r[2] === false && r[3] === false; };
  const debuts = [t0, Date.UTC(2027, 1, 28, 23), Date.UTC(2027, 6, 15, 8), Date.UTC(2027, 11, 31, 22)];
  dit(essai.ESSAI_JOURS === 3, 'tout le monde garde 3 jours d’essai gratuit (`ESSAI_JOURS`), filleuls compris', essai.ESSAI_JOURS);
  dit(C.id === 'VRM_PARRAINAGE_10' && C.percent_off === 10 && C.duration === 'repeating' && C.duration_in_months === 1, 'coupon `VRM_PARRAINAGE_10` : 10 %, `repeating`, UN mois', JSON.stringify(C));
  dit(debuts.every((d) => juge(C, d)), 'sur le calendrier de Stripe : la remise couvre la 1re facture PAYÉE (J+3) et jamais la 2e ni la 3e, quel que soit le jour de départ', debuts.map((d) => remiseSur(C, calendrier(d, essai.ESSAI_JOURS), d).join('/')).join(' '));
  dit(!juge({ ...C, duration: 'once', duration_in_months: null }, t0) && !juge({ ...C, duration_in_months: 2 }, t0) && !juge({ ...C, duration: 'forever' }, t0), 'le juge refuse un coupon `once` (mangé par l’essai à 0 €), de 2 mois ou « forever »');

  console.log('\n── S4 `remiseFilleul` : seul le coupon conforme est posé');
  remettre();
  const essaie = async (cp) => { coupon = cp; posts = []; return gains.remiseFilleul(F); };
  const bon = await essaie({ id: 'VRM_PARRAINAGE_10', percent_off: 10, duration: 'repeating', duration_in_months: 1, valid: true });
  const deux = await essaie({ id: 'VRM_PARRAINAGE_10', percent_off: 10, duration: 'repeating', duration_in_months: 2, valid: true });
  const fort = await essaie({ id: 'VRM_PARRAINAGE_10', percent_off: 20, duration: 'repeating', duration_in_months: 1, valid: true });
  const toujours = await essaie({ id: 'VRM_PARRAINAGE_10', percent_off: 10, duration: 'forever', duration_in_months: null, valid: true });
  const once = await essaie({ id: 'VRM_PARRAINAGE_10', percent_off: 10, duration: 'once', duration_in_months: null, valid: true });
  dit(bon === 'VRM_PARRAINAGE_10', 'coupon conforme chez Stripe ⇒ posé', bon);
  dit(deux === undefined && fort === undefined && toujours === undefined && once === undefined, 'non conforme (2 mois, 20 %, « forever », « once ») ⇒ AUCUNE remise', JSON.stringify([deux, fort, toujours, once]));
  coupon = null; posts = [];
  const cree = await gains.remiseFilleul(F);
  const pc = posts.find((x) => x.chemin === 'coupons');
  const pq = pc ? new URLSearchParams(pc.corps) : new URLSearchParams();
  dit(cree === 'VRM_PARRAINAGE_10' && pq.get('duration') === 'repeating' && pq.get('duration_in_months') === '1' && pq.get('percent_off') === '10', 'absent ⇒ créé chez Stripe : 10 %, `repeating`, 1 mois', pc && pc.corps);
  const compte = lire('api/compte.js');
  // (23 déc.) La garde vit dans la règle partagée paiement / écran (`remisePremierPaiement`, offres-serveur.js).
  dit(/remisePremierPaiement\(\{ clientStripe: !!\(ligne && ligne\.client_stripe\), annuel: veutAnnuel,/.test(compte) && /\n  if \(clientStripe \|\| annuel\) return null;/.test(lire('api/_lib/offres-serveur.js')), 'l’annuel ne reçoit jamais le −10 % (exécuté par audit-formule-annuelle A4)');

  console.log('\n── S5 les textes : plus de semaine, « 3 jours offerts, puis −10 % sur ton premier mois »');
  const cgv = lire('public/legal/cgv.html');
  dit(!/semaine est offerte|12 semaines|7\/30/.test(cgv) && /3 jours d’essai gratuit, puis une réduction de 10 % sur son premier mois d’abonnement payé/.test(cgv) && /Aucun autre avantage \(jour, semaine ou mois offert\)/.test(cgv), 'CGV : plus de semaine offerte ; 3 jours d’essai puis −10 % sur le premier mois payé');
  // (23 déc., train 6) la grille à un centime de moins (Julien, 22 déc.) : 20 % arrondis au centime inférieur.
  dit(/1,99 € pour une facture de 9,99 €/.test(cgv) && /3,99 € pour une facture de 19,99 €/.test(cgv) && /4,99 € pour une facture de 24,99 €/.test(cgv) && /19,99 € pour une facture annuelle de 99,99 €/.test(cgv), 'CGV : 20 % du montant payé, exemples 1,99 €, 3,99 €, 4,99 €, 19,99 €');
  const SEMAINE = /semaine offerte|1 semaine|une semaine|free week|semana gratis|1 semana|settimana gratis|1 settimana|Gratiswoche|1 Woche/i;
  const fichiers = ['fr', 'en', 'es', 'it', 'de'].flatMap((l) => [`src/i18n/langues/${l}/parrainage.js`]);
  const avecSemaine = fichiers.filter((f) => SEMAINE.test(lire(f)));
  dit(!avecSemaine.length, 'les textes du parrainage (5 langues) ne promettent plus aucune semaine', avecSemaine.join(', '));
  const auth = ['fr', 'en', 'es', 'it', 'de'].map((l) => (new RegExp('"auth\\.parrain\\.texte":\\s*"([^"]*)"').exec(lire(`src/i18n/langues/${l}.js`)) || [])[1] || '');
  dit(auth.every((t) => /\b3\b/.test(t) && /10\s?%/.test(t) && !SEMAINE.test(t)), 'inscription (5 langues) : « 3 jours offerts, puis −10 % sur ton premier mois »', auth.join(' | '));
  const offre = ['fr', 'en', 'es', 'it', 'de'].map((l) => (new RegExp('"parrain\\.filleul\\.offre":\\s*"([^"]*)"').exec(lire(`src/i18n/langues/${l}/parrainage.js`)) || [])[1] || '');
  dit(offre.every((t) => /\b3\b/.test(t) && /\{remise\}/.test(t)), 'écran du filleul (5 langues) : 3 jours, puis la remise', offre.join(' | '));
  const partage = lire('src/parrainage/parrainage.js');
  dit(!SEMAINE.test((/TEXTE_PARTAGE = '([^']*)'/.exec(partage) || [])[1] || 'semaine offerte'), 'le texte partagé ne promet plus de semaine');

  console.log(`\n${ko ? '❌' : '✅'} audit-parrainage-20-seulement : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
