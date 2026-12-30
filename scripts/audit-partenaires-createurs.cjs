#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES CRÉATEURS PARTENAIRES (22 déc.) : la commission à 20 %, l'accès gratuit et la règle du premier mois,
//  le suivi détaillé par abonné, la rentabilité, d'où viennent les abonnés, le versement automatique, la remise.
//  node scripts/audit-partenaires-createurs.cjs            (le contrôle)
//  node scripts/audit-partenaires-createurs.cjs --prouve   (chaque règle réaffaiblie ⇒ ROUGE ; un témoin vert d'abord)
//
//  Exécute les VRAIES règles (api/_lib/partenaires-regle.js, api/_lib/partenaires-suivi.js) sur des factures et des
//  lignes INVENTÉES de la vraie forme (aucune donnée réelle : le dépôt est PUBLIC). Ce qu'il juge :
//    C  la commission = 20 % de ce qui a été PAYÉ, au centime inférieur : 9,99 ⇒ 1,99 ; 19,99 ⇒ 3,99 ; 24,99 ⇒ 4,99 ;
//       annuel ⇒ 20 % de la facture annuelle ; −30 % ⇒ 20 % du payé après remise ; remboursement partiel ⇒ prorata ;
//       le taux rangé ne bouge pas quand le réglage change ; absent ⇒ 20 ; vide / 0 / 51 ⇒ fermé ; essai 0 € ⇒ rien ;
//       un code INTERNE ⇒ 0, même programme fermé ;
//    A  l'accès : ouvert, préavis J-7 (une fois), confirmé par un payant AVANT l'échéance, à fermer sinon (payant après,
//       facture remboursée en entier, litige) ; remboursement partiel ⇒ toujours confirmé ; fermé ; interne ;
//       31 janv. + 1 mois = 28 févr. ;
//    S  le suivi : 0, 1, 50 abonnés ; essai (jours restants), payant, paiement échoué, résilié (fin le …), remboursé,
//       litige ; webhook rejoué (une ligne) ; changement d'offre ; annuel puis mensuel (13 mois payés) ; intervalle pas
//       su ⇒ « — » ; chaque commission : date, montant, taux, due le, versée le ; cumul ; aucun identifiant ni e-mail ;
//       « pas su » ⇒ null, jamais 0 ; les totaux = la même règle que la commission ; CSV anonyme ;
//    R  la rentabilité : net des remboursements et des frais Stripe lus ; frais pas lus ⇒ « au plus » et verdict « — » ;
//       à fermer, rentable, pas encore ; interne ;
//    O  d'où viennent les abonnés : interne, créateur, parrainage, sans code (revenu « — ») ; pas lu ⇒ « — » ;
//    V  le versement : AUCUN euro si l'interrupteur est éteint, sans clé Stripe, interne, sans compte Express, compte
//       pas prêt, lecture ratée, un versement en suspens, un mois trop versé, sous le seuil ; sinon UNE clé
//       d'idempotence (de la forme que la base exige) ; une réponse pas sûre ⇒ « à vérifier » (jamais retentée) ;
//    M  la remise : UNE seule, la meilleure (−30 % une fois > −10 % une fois ; −10 % à vie > −10 % une fois).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const FICHIERS = ['api/_lib/partenaires-regle.js', 'api/_lib/partenaires-suivi.js', 'api/_lib/cellule-csv.js'];
const args = process.argv.slice(2);
const MUTATION = (args.find((a) => a.startsWith('--mutation=')) || '').slice('--mutation='.length);
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && d !== '' ? ' — ' + String(d).slice(0, 220) : '')); };

// [fichier, ancre, remplacement]
const MUTATIONS = {
  'taux-fixe': ['api/_lib/partenaires-regle.js', '  return Math.floor((p * t) / 100);', '  return t > 0 ? 300 : 0;'],
  'arrondi-haut': ['api/_lib/partenaires-regle.js', '  return Math.floor((p * t) / 100);', '  return Math.ceil((p * t) / 100);'],
  'taux-defaut-invente': ['api/_lib/partenaires-regle.js', '  return n >= 1 && n <= POURCENTAGE_MAX ? n : null;\n}\n// La commission', '  return n >= 1 && n <= POURCENTAGE_MAX ? n : POURCENTAGE_DECIDE;\n}\n// La commission'],
  'absent-ferme': ['api/_lib/partenaires-regle.js', '  if (valeur === undefined) return POURCENTAGE_DECIDE;', '  if (valeur === undefined) return null;'],
  'taux-non-range': ['api/_lib/partenaires-regle.js', '    taux_pourcent: taux,\n', ''],
  'interne-paye': ['api/_lib/partenaires-regle.js', '  const taux = interne ? 0 : pourcentage;', '  const taux = pourcentage;'],
  'ferme-ouvert': ['api/_lib/partenaires-regle.js', "  if (!interne && !(Number.isInteger(taux) && taux >= 1 && taux <= POURCENTAGE_MAX)) return { rien: 'ferme' };", "  if (false) return { rien: 'ferme' };"],
  'annuel-mensualise': ['api/_lib/partenaires-regle.js', '  const montantCommission = commissionDe(Number(facture.amount_paid), taux);', "  const montantCommission = commissionDe(intervalleDeFacture(facture) === 'year' ? Math.floor(Number(facture.amount_paid) / 12) : Number(facture.amount_paid), taux);"],
  'acces-payant-apres': ['api/_lib/partenaires-suivi.js', '    && commissionPayante(c) && commissionNette(c) > 0 && Date.parse(c.paye_le) < ech);', '    && commissionPayante(c) && commissionNette(c) > 0);'],
  'acces-rembourse-compte': ['api/_lib/partenaires-suivi.js', 'export const commissionPayante = (c) => !!c && !c.annulee_le && Number(c.facture_centimes) > 0', 'export const commissionPayante = (c) => !!c && Number(c.facture_centimes) > 0'],
  'acces-sans-fin': ['api/_lib/partenaires-suivi.js', "  return { etat: 'a-fermer', echeance, joursRestants: 0, prevenir: 'j0', qualifie, raison: 'premier-mois' };", "  return { etat: 'ouvert', echeance, joursRestants: 0, prevenir: null, qualifie, raison: null };"],
  'prevenu-deux-fois': ['api/_lib/partenaires-suivi.js', "  if (a.etat === 'ouvert' && a.prevenir === 'j7' && !p.prevenu_j7_le) return { prevenir: 'j7' };", "  if (a.etat === 'ouvert' && a.prevenir === 'j7') return { prevenir: 'j7' };"],
  'mois-mal-ajoute': ['api/_lib/partenaires-suivi.js', '  return Date.UTC(y, m, Math.min(d.getUTCDate(), dernier),', '  return Date.UTC(y, m, d.getUTCDate(),'],
  'essai-sans-jours': ['api/_lib/partenaires-suivi.js', "  if (st === 'trialing') return { etat: 'essai', joursEssai: jours(fin), fin };", "  if (st === 'trialing') return { etat: 'payant', joursEssai: null, fin };"],
  'echec-paie': ['api/_lib/partenaires-suivi.js', "  if (st === 'past_due' || st === 'unpaid') return { etat: 'echec', joursEssai: null, fin };", "  if (st === 'past_due' || st === 'unpaid') return { etat: 'payant', joursEssai: null, fin };"],
  'resiliation-ignoree': ['api/_lib/partenaires-suivi.js', "  if (st === 'active') return ab.annule_fin_periode ? { etat: 'resilie', joursEssai: null, fin } : { etat: 'payant', joursEssai: null, fin };", "  if (st === 'active') return { etat: 'payant', joursEssai: null, fin };"],
  'litige-cache': ['api/_lib/partenaires-suivi.js', "  if (derniere && derniere.annulee_le && derniere.annulee_raison !== 'soi-meme') return { etat: derniere.annulee_raison === 'litige' ? 'litige' : 'rembourse', joursEssai: null, fin: null };", ''],
  'annuel-un-mois': ['api/_lib/partenaires-suivi.js', "    if (c.intervalle === 'year') n += 12; else", "    if (c.intervalle === 'year') n += 1; else"],
  'intervalle-devine': ['api/_lib/partenaires-suivi.js', "    if (c.intervalle === 'year') n += 12; else if (c.intervalle === 'month') n += 1; else return null;", "    if (c.intervalle === 'year') n += 12; else n += 1;"],
  'pas-su-zero': ['api/_lib/partenaires-suivi.js', '      payants: abonnements instanceof Map ? payants : null,', '      payants,'],
  'verse-sans-date': ['api/_lib/partenaires-suivi.js', '      if (manque === 0) le = v.le;', ''],
  'identifiant-sort': ['api/_lib/partenaires-suivi.js', '      rang: i + 1,\n', '      rang: i + 1, id: l.id,\n'],
  'annulee-dans-total': ['api/_lib/partenaires-suivi.js', "    if (e === 'annulee') continue;\n    total += n;", '    total += Number(c.montant_centimes) || 0;'],
  'frais-inconnus-ignores': ['api/_lib/partenaires-suivi.js', '    if (c.frais_centimes == null || !Number.isInteger(Number(c.frais_centimes))) fraisInconnus++; else frais += Number(c.frais_centimes);', '    frais += Number(c.frais_centimes) || 0;'],
  'verdict-sur-incomplet': ['api/_lib/partenaires-suivi.js', "  else if (!complet) verdict = null;", "  else if (false) verdict = null;"],
  'sans-code-zero': ['api/_lib/partenaires-suivi.js', "revenuCentimes: g === 'sans-code' ? null : 0,", 'revenuCentimes: 0,'],
  'interrupteur-ignore': ['api/_lib/partenaires-suivi.js', "  if (allume !== true) return { rien: 'eteint' };\n", ''],
  'interrupteur-souple': ['api/_lib/partenaires-suivi.js', "export const versementAutoAllume = (v) => String(v == null ? '' : v).trim() === '1';", "export const versementAutoAllume = (v) => String(v == null ? '' : v).trim() !== '0';"],
  'connect-pas-pret-paye': ['api/_lib/partenaires-suivi.js', "  if (beneficiaire.connect_pret !== true) return { rien: 'compte-pas-pret' };\n", ''],
  'suspens-retente': ['api/_lib/partenaires-suivi.js', "  if (transferts.some((t) => t && ETATS_SUSPENS.includes(t.etat))) return { rien: 'en-suspens' };\n", ''],
  'pas-su-verse': ['api/_lib/partenaires-suivi.js', "  if (!Array.isArray(mois) || !Array.isArray(transferts)) return { rien: 'pas-su' };\n", "  mois = mois || []; transferts = transferts || [];\n"],
  'seuil-ignore': ['api/_lib/partenaires-suivi.js', "  if (centimes < seuilCentimes) return { rien: 'sous-seuil', centimes };\n", ''],
  'interne-verse': ['api/_lib/partenaires-suivi.js', "  if (beneficiaire.type === 'interne') return { rien: 'interne' };\n", ''],
  'incertain-envoye': ['api/_lib/partenaires-suivi.js', "  return { etat: 'a-verifier', erreur: 'sans-reponse' };", "  return { etat: 'refuse', erreur: 'sans-reponse' };"],
  'soi-meme-compte': ['api/_lib/partenaires-suivi.js', "  if (f && comptesPartenaire.some((x) => x && String(x) === f)) return 'compte';\n", ''],
  'soi-meme-email': ['api/_lib/partenaires-suivi.js', "  if (emailFilleul && emailsPartenaire.some((x) => x && x === emailFilleul)) return 'email';\n", ''],
  'soi-meme-carte': ['api/_lib/partenaires-suivi.js', "  if (memeCarte === true) return 'carte';\n", ''],
  'soi-meme-pas-su-ok': ['api/_lib/partenaires-suivi.js', "  if (memeCarte === null) return 'pas-su';\n", ''],
  'soi-meme-rembourse': ['api/_lib/partenaires-suivi.js', " && derniere.annulee_raison !== 'soi-meme') return", ") return"],
  'remise-cumulee': ['api/_lib/partenaires-suivi.js', '    if (v > v0) { v0 = v; meilleur = c.coupon; }', '    if (v > v0) { v0 = v; meilleur = meilleur ? meilleur + "," + c.coupon : c.coupon; }'],
  'remise-pire': ['api/_lib/partenaires-suivi.js', "    const mois = c.duree === 'forever' ? 120 : c.duree === 'repeating' ? Math.max(1, Number(c.mois) || 1) : 1;", '    const mois = 1;'],
};

if (args.includes('--prouve')) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-pc-'));
  const copier = () => { for (const f of FICHIERS) { fs.mkdirSync(path.dirname(path.join(base, f)), { recursive: true }); fs.copyFileSync(path.join(RACINE, f), path.join(base, f)); } fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(base, 'package.json')); fs.mkdirSync(path.join(base, 'public/legal'), { recursive: true }); fs.copyFileSync(path.join(RACINE, 'public/legal/partenaires.html'), path.join(base, 'public/legal/partenaires.html')); };
  copier();
  const t = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, AUDIT_RACINE: base } });
  const tr = (t.stdout.match(/^❌ /gm) || []).length;
  console.log(`${t.status === 0 && !tr ? '✅' : '❌'} témoin : la copie non mutée est verte (${tr} rouge(s))`);
  if (t.status !== 0 || tr) { console.log(t.stdout.split('\n').filter((x) => x.startsWith('❌')).slice(0, 5).join('\n')); process.exit(1); }
  let rouges = 0;
  for (const [nom, [f, a, b]] of Object.entries(MUTATIONS)) {
    copier();
    const s = fs.readFileSync(path.join(base, f), 'utf8');
    const n = s.split(a).length - 1;
    if (n !== 1) { console.log(`❌ mutation « ${nom} » → ancre introuvable (${n})`); continue; }
    fs.writeFileSync(path.join(base, f), s.split(a).join(b));
    const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, AUDIT_RACINE: base } });
    const k = (r.stdout.match(/^❌ /gm) || []).length;
    const bon = r.status !== 0 && k > 0;
    if (bon) rouges++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » → ${bon ? k + ' rouge(s)' : 'RESTE VERTE'}`);
    if (bon) console.log('      ' + (r.stdout.split('\n').find((x) => x.startsWith('❌ ')) || '').slice(0, 170));
  }
  fs.rmSync(base, { recursive: true, force: true });
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

(async () => {
  let R, S;
  try {
    R = await import(pathToFileURL(path.join(RACINE, FICHIERS[0])).href);
    S = await import(pathToFileURL(path.join(RACINE, FICHIERS[1])).href);
  } catch (e) { dit(false, 'les règles se chargent', e.message); console.log(`\n❌ ${ko} rouge(s)`); process.exit(1); }
  const J = 86400000;
  const NOW = Date.UTC(2027, 2, 15, 10, 0, 0);   // 15 mars 2027, 11 h à Paris
  const iso = (ms) => new Date(ms).toISOString();
  const S_ = (ms) => Math.floor(ms / 1000);
  let nF = 0;
  const facture = (o = {}) => {
    const le = o.le || NOW - 20 * J, id = o.id || 'in_audit' + (++nF);
    const per = o.annuel ? 365 : 30;
    return { id, object: 'invoice', status: 'paid', currency: 'eur', amount_paid: o.paye ?? 2499, billing_reason: o.motif || 'subscription_cycle', created: S_(le),
      status_transitions: { paid_at: S_(le) }, parent: { subscription_details: { subscription: 'sub_audit1' } },
      payments: { data: [{ payment: { payment_intent: 'pi_' + id.slice(3) } }] },
      lines: { data: [o.sansIntervalle ? { period: { start: S_(le), end: S_(le) + 3 * 86400 } } : { pricing: { price_details: { recurring: { interval: o.annuel ? 'year' : 'month' } } }, period: { start: S_(le), end: S_(le) + per * 86400 } }] } };
  };
  const PID = 'aaaaaaaa-0000-4000-8000-00000000000a';
  const F1 = '11111111-0000-4000-8000-000000000001';
  const ratt = { filleul: F1, partenaire: PID, inscrit: iso(NOW - 60 * J) };
  const crea = { id: PID, type: 'createur' };
  const dec = (f, o = {}) => R.decisionCommission({ facture: f, rattachement: ratt, partenaire: o.partenaire || crea, existantes: o.existantes || [], signaux: o.signaux || [], pourcentage: o.pourcentage === undefined ? 20 : o.pourcentage });

  // ── C. LA COMMISSION ──
  const c999 = dec(facture({ paye: 999 })), c1999 = dec(facture({ paye: 1999 })), c2499 = dec(facture({ paye: 2499 }));
  dit(c999.creer && c999.creer.montant_centimes === 199, 'C1 9,99 € payés ⇒ 1,99 € (20 %, centime inférieur)', c999.creer && c999.creer.montant_centimes);
  dit(c1999.creer && c1999.creer.montant_centimes === 399, 'C2 19,99 € payés ⇒ 3,99 €', c1999.creer && c1999.creer.montant_centimes);
  dit(c2499.creer && c2499.creer.montant_centimes === 499 && c2499.creer.taux_pourcent === 20, 'C3 24,99 € payés ⇒ 4,99 €, taux 20 rangé', JSON.stringify(c2499.creer && { m: c2499.creer.montant_centimes, t: c2499.creer.taux_pourcent }));
  const cAn = dec(facture({ paye: 24990, annuel: true }));
  dit(cAn.creer && cAn.creer.montant_centimes === 4998 && cAn.creer.intervalle === 'year', 'C4 plan annuel 249,90 € ⇒ 49,98 € sur la facture annuelle, intervalle « year »', JSON.stringify(cAn.creer && { m: cAn.creer.montant_centimes, i: cAn.creer.intervalle }));
  dit(cAn.creer && Date.parse(cAn.creer.due_le) - Date.parse(cAn.creer.paye_le) === 30 * J, 'C5 annuel : due 30 jours après le paiement (23 déc.)');
  const cRem = dec(facture({ paye: 1749 }));
  dit(cRem.creer && cRem.creer.montant_centimes === 349, 'C6 remise −30 % (24,99 ⇒ 17,49 payés) ⇒ 3,49 € (20 % du PAYÉ)', cRem.creer && cRem.creer.montant_centimes);
  const partiel = { ...c1999.creer, rembourse_centimes: 100 };
  dit(R.commissionNette(partiel) === 379, 'C7 remboursement partiel 1,00 € sur 19,99 ⇒ 3,79 € (prorata, centime inférieur)', R.commissionNette(partiel));
  const avant = c2499.creer.montant_centimes;
  const apres = dec(facture({ paye: 2499 }), { pourcentage: 30 });
  dit(avant === 499 && apres.creer.montant_centimes === 749 && R.commissionNette(c2499.creer) === 499 && c2499.creer.taux_pourcent === 20, 'C8 taux changé à 30 % : la nouvelle facture vaut 7,49 € ; la commission rangée garde 20 % et 4,99 €');
  dit(R.pourcentageDe(undefined) === 20, 'C9 réglage absent ⇒ 20 % (décision écrite de Julien du 22 déc.)', R.pourcentageDe(undefined));
  dit(R.pourcentageDe('') === null && R.pourcentageDe('0') === null && R.pourcentageDe('51') === null && R.pourcentageDe('abc') === null && R.pourcentageDe('25') === 25, 'C10 vide, 0, 51, illisible ⇒ fermé ; 25 ⇒ 25');
  dit(dec(facture({ paye: 2499 }), { pourcentage: null }).rien === 'ferme', 'C11 programme fermé ⇒ aucune commission');
  dit(dec(facture({ paye: 0 })).rien === 'zero', 'C12 la facture à 0 € de l’essai ⇒ rien');
  const ci = dec(facture({ paye: 2499 }), { partenaire: { id: PID, type: 'interne' }, pourcentage: null });
  dit(ci.creer && ci.creer.montant_centimes === 0 && ci.creer.taux_pourcent === 0, 'C13 code INTERNE : suivi rangé, commission 0, même programme fermé', JSON.stringify(ci));
  const rejeu = dec(facture({ id: 'in_rejeu', paye: 2499 }), { existantes: [{ facture: 'in_rejeu', mois: '2027-02' }] });
  dit(rejeu.rien === 'deja', 'C14 webhook rejoué (même facture) ⇒ rien de plus');
  dit(R.intervalleDeFacture(facture({ sansIntervalle: true })) === null, 'C15 intervalle illisible ⇒ null (jamais deviné)');

  // ── A. L'ACCÈS ──
  const ech = NOW + 10 * J;
  const pA = (o = {}) => ({ id: PID, type: 'createur', acces_echeance: iso(o.ech ?? ech), acces_ferme_le: o.ferme || null, acces_raison: o.ferme ? 'proprietaire' : null, prevenu_j7_le: o.j7 || null, prevenu_j0_le: null });
  const com = (o = {}) => ({ facture: o.f || 'in_a' + (++nF), partenaire: PID, filleul: o.filleul || F1, mois: R.moisParis(o.le ?? NOW - 2 * J), montant_centimes: 499, facture_centimes: 2499, rembourse_centimes: o.r || 0, paye_le: iso(o.le ?? NOW - 2 * J), due_le: iso((o.le ?? NOW - 2 * J) + 14 * J), annulee_le: o.annulee ? iso(NOW - J) : null, annulee_raison: o.annulee || null, taux_pourcent: 20, intervalle: o.iv === undefined ? 'month' : o.iv, frais_centimes: o.frais === undefined ? 60 : o.frais });
  const e1 = S.etatAcces(pA(), [], NOW);
  dit(e1.etat === 'ouvert' && e1.joursRestants === 10 && e1.prevenir === null, 'A1 avant l’échéance, aucun payant ⇒ ouvert, 10 jours', JSON.stringify(e1));
  const e2 = S.etatAcces(pA({ ech: NOW + 6 * J }), [], NOW);
  dit(e2.etat === 'ouvert' && e2.prevenir === 'j7', 'A2 dans les 7 derniers jours ⇒ préavis J-7');
  dit(S.decisionPassageAcces(pA({ ech: NOW + 6 * J }), [], NOW).prevenir === 'j7' && S.decisionPassageAcces(pA({ ech: NOW + 6 * J, j7: iso(NOW - J) }), [], NOW).rien, 'A3 le préavis J-7 part UNE fois');
  dit(S.etatAcces(pA({ ech: NOW - J }), [com({ le: NOW - 3 * J })], NOW).etat === 'confirme', 'A4 un payant AVANT l’échéance ⇒ accès confirmé');
  dit(S.etatAcces(pA({ ech: NOW - 5 * J }), [com({ le: NOW - 2 * J })], NOW).etat === 'a-fermer', 'A5 un payant APRÈS l’échéance ⇒ à fermer');
  dit(S.etatAcces(pA({ ech: NOW - J }), [com({ le: NOW - 3 * J, annulee: 'remboursement' })], NOW).etat === 'a-fermer', 'A6 sa seule facture remboursée en entier ⇒ à fermer');
  dit(S.etatAcces(pA({ ech: NOW - J }), [com({ le: NOW - 3 * J, annulee: 'litige' })], NOW).etat === 'a-fermer', 'A7 litige ⇒ à fermer');
  dit(S.etatAcces(pA({ ech: NOW - J }), [com({ le: NOW - 3 * J, r: 500 })], NOW).etat === 'confirme', 'A8 remboursement PARTIEL ⇒ toujours un payant');
  dit(S.etatAcces(pA({ ech: NOW - J }), [], NOW).etat === 'a-fermer' && S.decisionPassageAcces(pA({ ech: NOW - J }), [], NOW).fermer === true, 'A9 échéance passée sans payant ⇒ le passage ferme');
  dit(S.etatAcces(pA({ ferme: iso(NOW - J) }), [], NOW).etat === 'ferme', 'A10 fermé par Julien ⇒ fermé');
  dit(S.etatAcces({ id: PID, type: 'interne', acces_echeance: iso(ech) }, [], NOW).etat === 'interne', 'A11 un code interne n’a aucun accès à gérer');
  dit(S.etatAcces({ id: PID }, [], NOW).etat === 'aucun', 'A12 un partenaire d’avant le 22 déc. (sans échéance) ⇒ aucun accès gratuit');
  dit(iso(S.ajouterMois(Date.UTC(2027, 0, 31, 9), 1)) === '2027-02-28T09:00:00.000Z' && iso(S.ajouterMois(Date.UTC(2028, 0, 31, 9), 1)) === '2028-02-29T09:00:00.000Z' && iso(S.ajouterMois(Date.UTC(2027, 11, 15, 9), 1)) === '2028-01-15T09:00:00.000Z', 'A13 31 janv. + 1 mois = dernier jour de février ; 15 déc. + 1 mois = 15 janv.');

  // ── S. LE SUIVI ──
  const suivi0 = S.suiviPartenaire({ partenaire: pA(), maintenant: NOW, abonnements: new Map(), essais: new Map(), clics: [] });
  dit(suivi0.abonnes.length === 0 && suivi0.tete.inscrits === 0 && suivi0.tete.totalCentimes === 0 && suivi0.tete.payants === 0 && suivi0.courbe.length === 0, 'S1 0 abonné : une page vide, des zéros LUS');
  const sPasSu = S.suiviPartenaire({ partenaire: pA(), maintenant: NOW, abonnements: null, essais: null, clics: null, filleuls: [{ filleul: F1, inscrit: iso(NOW - 9 * J) }] });
  dit(sPasSu.tete.payants === null && sPasSu.tete.essais === null && sPasSu.tete.clics === null && sPasSu.abonnes[0].etat === null, 'S2 abonnements, essais, clics pas lus ⇒ null (« — »), jamais 0');
  const uid = (i) => `22222222-0000-4000-8000-${String(i).padStart(12, '0')}`;
  // Six abonnés, six états.
  const fil = [1, 2, 3, 4, 5, 6, 7].map((i) => ({ filleul: uid(i), inscrit: iso(NOW - (40 - i) * J) }));
  const abos = new Map([
    [uid(1), { statut: 'trialing', plan: 'pro', fin_periode: iso(NOW + 2.5 * J), annule_fin_periode: false }],
    [uid(2), { statut: 'active', plan: 'pro', fin_periode: iso(NOW + 20 * J), annule_fin_periode: false }],
    [uid(3), { statut: 'past_due', plan: 'pro', fin_periode: iso(NOW + 1 * J), annule_fin_periode: false }],
    [uid(4), { statut: 'active', plan: 'extension', fin_periode: iso(NOW + 9 * J), annule_fin_periode: true }],
    [uid(5), { statut: 'active', plan: 'pro', fin_periode: iso(NOW + 9 * J), annule_fin_periode: false }],
    [uid(6), { statut: 'active', plan: 'pro', fin_periode: iso(NOW + 9 * J), annule_fin_periode: false }],
  ]);
  const coms = [
    com({ f: 'in_s2a', filleul: uid(2), le: NOW - 50 * J, iv: 'year' }), com({ f: 'in_s2b', filleul: uid(2), le: NOW - 20 * J }),
    com({ f: 'in_s4', filleul: uid(4), le: NOW - 25 * J }),
    com({ f: 'in_s5', filleul: uid(5), le: NOW - 25 * J, annulee: 'remboursement' }),
    com({ f: 'in_s6', filleul: uid(6), le: NOW - 25 * J, annulee: 'litige' }),
  ];
  const vers = [{ mois: '2027-02', montant_centimes: 499, verse_le: '2027-03-02' }, { mois: '2027-02', montant_centimes: 499, verse_le: '2027-03-12' }];
  const su = S.suiviPartenaire({ partenaire: pA(), filleuls: fil, commissions: coms, versements: vers, abonnements: abos, essais: new Map([[uid(7), { debut: iso(NOW - J), fin: iso(NOW + 1.2 * J) }]]), clics: [{ jour: '2027-03-01', n: 12 }], maintenant: NOW });
  const parRang = (r) => su.abonnes.find((x) => x.rang === r);
  dit(parRang(1).etat === 'essai' && parRang(1).joursEssai === 3, 'S3 essai Stripe en cours ⇒ « essai », 3 jours restants', JSON.stringify(parRang(1)));
  dit(parRang(2).etat === 'payant', 'S4 abonnement actif ⇒ « payant »');
  dit(parRang(3).etat === 'echec', 'S5 paiement échoué ⇒ « paiement échoué »');
  dit(parRang(4).etat === 'resilie' && parRang(4).fin === iso(NOW + 9 * J), 'S6 résilié en fin de période ⇒ « résilié », fin le …');
  dit(parRang(5).etat === 'rembourse' && parRang(6).etat === 'litige', 'S7 dernière facture remboursée ⇒ « remboursé » ; litige ⇒ « litige »');
  dit(parRang(7).etat === 'essai' && parRang(7).joursEssai === 2, 'S8 essai sans carte ⇒ « essai », 2 jours restants');
  dit(parRang(2).moisPayes === 13, 'S9 annuel puis mensuel ⇒ 13 mois payés', parRang(2).moisPayes);
  dit(parRang(4).plan === 'extension', 'S10 changement d’offre : l’offre lue est celle de l’abonnement aujourd’hui');
  const c2 = parRang(2).commissions;
  dit(c2.length === 2 && c2[0].taux === 20 && c2[0].montantCentimes === 499 && c2[0].dueLe && c2[0].payeLe, 'S11 chaque commission : date, montant, taux, due le');
  dit(c2[1].etat === 'versee' && c2[1].verseLe === '2027-03-12' && parRang(4).commissions[0].verseLe === '2027-03-02', 'S12 février : le 1er versement solde la 1re commission (le 2 mars), le 2e la suivante (« versée le 12 mars »), dans l’ordre des paiements', JSON.stringify(c2[1]));
  dit(parRang(5).commissions[0].etat === 'annulee' && parRang(5).commissions[0].raison === 'remboursement', 'S13 commission annulée : dite, avec sa raison');
  dit(parRang(2).cumulCentimes === 998 && parRang(5).cumulCentimes === 0, 'S14 cumul par abonné (annulées exclues)');
  const somme = su.abonnes.reduce((x, a) => x + a.cumulCentimes, 0);
  dit(su.tete.totalCentimes === somme && su.tete.totalCentimes === coms.reduce((x, c) => x + R.commissionNette(c), 0), 'S15 le total = la somme des commissions nettes (la même règle)');
  dit(su.tete.verseCentimes === 998 && su.tete.duCentimes === su.tete.totalCentimes - su.tete.avenirCentimes - 998, 'S16 dû = dues − versé ; à venir à part');
  dit(su.tete.clics && su.tete.clics.total === 12, 'S17 les clics comptés');
  dit(su.tete.essais === 2 && su.tete.essaisPayants === 0 && su.tete.tauxEssaiPayant === 0, 'S18 essais commencés, devenus payants, taux', JSON.stringify(su.tete));
  dit(su.tete.payants === 1 && su.tete.resilies === 1, 'S19 payants actifs, résiliés');
  const texte = JSON.stringify(su);
  dit(!/2222222-0000|1111111-0000|@/.test(texte), 'S20 aucun identifiant de compte, aucun e-mail dans le suivi');
  const fil50 = Array.from({ length: 50 }, (_, i) => ({ filleul: uid(100 + i), inscrit: iso(NOW - (60 - i) * J) }));
  const com50 = fil50.map((f, i) => com({ f: 'in_c' + i, filleul: f.filleul, le: NOW - (20 + (i % 5)) * J }));
  const s50 = S.suiviPartenaire({ partenaire: pA(), filleuls: fil50, commissions: com50, abonnements: new Map(fil50.map((f) => [f.filleul, { statut: 'active', plan: 'pro' }])), essais: new Map(), maintenant: NOW });
  dit(s50.abonnes.length === 50 && s50.abonnes[49].rang === 50 && s50.tete.payants === 50 && s50.tete.totalCentimes === 50 * 499, 'S21 50 abonnés : 50 lignes, rangs 1 à 50, 50 payants, 249,50 €');
  const csv = S.csvSuivi(su);
  dit(/^\ufeffabonne;arrivee;offre/.test(csv) && /Abonné 2;/.test(csv) && /;4,99;/.test(csv) && !/2222222/.test(csv), 'S22 le CSV : anonyme (« Abonné 2 »), « ; », montants « 4,99 »');
  dit(parRang(5).moisPayes === 0 && S.moisPayes([com({ annulee: 'remboursement' }), com({})]) === 1, 'S24 une facture remboursée en entier ne compte pas dans les mois payés', parRang(5).moisPayes);
  dit(S.moisPayes([com({}), com({ iv: null })]) === null, 'S25 un intervalle pas su ⇒ mois payés « — » (jamais deviné)');
  dit(Array.isArray(su.courbe) && su.courbe.length >= 2 && su.courbe[su.courbe.length - 1].mois === '2027-03', 'S23 la courbe court jusqu’au mois courant');

  // ── R. LA RENTABILITÉ ──
  const pR = pA({ ech: NOW - 20 * J });
  const r1 = S.rentabilitePartenaire({ partenaire: pR, commissions: [com({ le: NOW - 25 * J, frais: 62 }), com({ le: NOW - 24 * J, filleul: uid(9), frais: 62 })], coutIaCentimes: 0, maintenant: NOW });
  dit(r1.brutCentimes === 4998 && r1.fraisCentimes === 124 && r1.netCentimes === 4874 && r1.resultatComplet && r1.resultatCentimes === 4874 - 998 && r1.verdict === 'rentable', 'R1 2 payants : 49,98 € − frais 1,24 € − commissions 9,98 € ⇒ rentable', JSON.stringify({ n: r1.netCentimes, r: r1.resultatCentimes, v: r1.verdict }));
  const r2 = S.rentabilitePartenaire({ partenaire: pR, commissions: [com({ le: NOW - 25 * J, frais: null })], coutIaCentimes: 0, maintenant: NOW });
  dit(r2.fraisInconnus === 1 && r2.resultatComplet === false && r2.verdict === null, 'R2 frais Stripe pas lus ⇒ résultat « au plus », verdict « — »');
  const r3 = S.rentabilitePartenaire({ partenaire: pA({ ech: NOW - J }), commissions: [], coutIaCentimes: 0, maintenant: NOW });
  dit(r3.verdict === 'a-fermer', 'R3 0 payant à l’échéance ⇒ « à fermer »');
  const r4 = S.rentabilitePartenaire({ partenaire: pA(), commissions: [], coutIaCentimes: 0, maintenant: NOW });
  dit(r4.verdict === 'pas-encore' && r4.resultatCentimes === 0, 'R4 avant l’échéance, rien encore ⇒ « pas encore »');
  const r5 = S.rentabilitePartenaire({ partenaire: pR, commissions: [com({ le: NOW - 25 * J, frais: 62, r: 999 })], coutIaCentimes: 0, maintenant: NOW });
  dit(r5.renduCentimes === 999 && r5.netCentimes === 2499 - 999 - 62, 'R5 remboursement partiel : net des remboursements');
  const r6 = S.rentabilitePartenaire({ partenaire: pR, commissions: [com({ le: NOW - 25 * J, frais: 62 })], coutIaCentimes: null, maintenant: NOW });
  dit(r6.resultatComplet === false, 'R6 coût IA pas mesuré ⇒ « au plus » (jamais estimé)');
  dit(S.rentabilitePartenaire({ partenaire: pR, commissions: [com({ le: NOW - 25 * J, annulee: 'remboursement' })], coutIaCentimes: 0, maintenant: NOW }).payants === 0, 'R8 un abonné remboursé en entier n’est pas un payant amené');
  dit(S.rentabilitePartenaire({ partenaire: { id: PID, type: 'interne' }, commissions: [], coutIaCentimes: 0, maintenant: NOW }).verdict === 'interne', 'R7 un code interne : aucun verdict de rentabilité');

  // ── O. D'OÙ VIENNENT LES ABONNÉS ──
  const parts = new Map([['pi', { type: 'interne' }], ['pc', { type: 'createur' }]]);
  const o1 = S.statsSources({ payants: new Set(['a', 'b', 'c', 'd', 'e']), partenaires: parts, rattaches: new Map([['a', 'pi'], ['b', 'pc'], ['c', 'pc']]), parraines: new Set(['d']),
    commissions: [{ partenaire: 'pi', facture_centimes: 2499, montant_centimes: 0, rembourse_centimes: 0 }, { partenaire: 'pc', facture_centimes: 2499, montant_centimes: 499, rembourse_centimes: 0 }], gains: [{ facture_centimes: 999, montant_centimes: 199, rembourse_centimes: 0 }] });
  dit(o1.interne.nombre === 1 && o1.createur.nombre === 2 && o1.parrainage.nombre === 1 && o1['sans-code'].nombre === 1 && o1.createur.part === 40, 'O1 interne 1, créateurs 2 (40 %), parrainage 1, sans code 1');
  dit(o1.createur.netCentimes === 2000 && o1.interne.netCentimes === 2499 && o1['sans-code'].revenuCentimes === null, 'O2 net = revenu − commissions ; sans code : revenu « — »');
  dit(S.statsSources({ payants: null }).createur.nombre === null, 'O3 payants pas lus ⇒ « — »');

  // ── V. LE VERSEMENT AUTOMATIQUE ──
  const ben = { type: 'createur', id: PID, connect_compte: 'acct_1Audit', connect_pret: true };
  const moisV = [{ mois: '2027-01', resteCentimes: 3000 }, { mois: '2027-02', resteCentimes: 2500 }];
  const base = { allume: true, stripe: true, beneficiaire: ben, mois: moisV, transferts: [], seuilCentimes: 5000 };
  const v0 = S.decisionVersementAuto(base);
  dit(v0.verser && v0.verser.centimes === 5500 && v0.verser.mois.length === 2 && /^vrm-pt-[A-Za-z0-9]{1,32}-[0-9]{1,6}-[0-9]{1,9}$/.test(v0.verser.cle), 'V1 55 € dus, tout prêt ⇒ UN versement de 55 €, clé de la forme exigée par la base', JSON.stringify(v0));
  dit(S.decisionVersementAuto({ ...base, allume: false }).rien === 'eteint', 'V2 interrupteur éteint ⇒ aucun euro');
  dit(S.versementAutoAllume(undefined) === false && S.versementAutoAllume('') === false && S.versementAutoAllume('oui') === false && S.versementAutoAllume('1') === true, 'V3 l’interrupteur n’est allumé que par « 1 » (absent ⇒ éteint)');
  dit(S.decisionVersementAuto({ ...base, stripe: false }).rien === 'stripe', 'V4 sans clé Stripe ⇒ aucun euro');
  dit(S.decisionVersementAuto({ ...base, beneficiaire: { ...ben, type: 'interne' } }).rien === 'interne', 'V5 code interne ⇒ aucun versement');
  dit(S.decisionVersementAuto({ ...base, beneficiaire: { ...ben, connect_compte: null } }).rien === 'sans-compte', 'V6 sans compte Express ⇒ la somme reste due');
  dit(S.decisionVersementAuto({ ...base, beneficiaire: { ...ben, connect_pret: false } }).rien === 'compte-pas-pret', 'V7 compte Express pas prêt (identité pas vérifiée) ⇒ aucun euro');
  dit(S.decisionVersementAuto({ ...base, mois: null }).rien === 'pas-su' && S.decisionVersementAuto({ ...base, transferts: null }).rien === 'pas-su', 'V8 une lecture ratée ⇒ rien ne part');
  dit(['prepare', 'refuse', 'a-verifier'].every((e) => S.decisionVersementAuto({ ...base, transferts: [{ cle: 'x', etat: e }] }).rien === 'en-suspens'), 'V9 un versement en suspens (préparé, refusé, à vérifier) ⇒ rien n’est retenté');
  // (23 déc., affiliation) UN versement par bénéficiaire et par mois (Paris) : la clé porte le mois.
  const cleNov = v0.verser.cle.replace(/-(\d{6})-(\d+)$/, '-202611-1');
  dit(S.decisionVersementAuto({ ...base, transferts: [{ cle: cleNov, etat: 'envoye' }] }).verser.cle !== cleNov, 'V10 après un versement envoyé un AUTRE mois, le suivant a une AUTRE clé');
  dit(S.decisionVersementAuto({ ...base, transferts: [{ cle: v0.verser.cle, etat: 'envoye' }] }).rien === 'deja-ce-mois', 'V10b déjà versé ce mois-ci ⇒ rien de plus (rejoué)');
  const net = S.decisionVersementAuto({ ...base, mois: [...moisV, { mois: '2026-12', resteCentimes: -200 }] });
  dit(net.verser && net.verser.centimes === 5300, 'V11 un remboursement après versement (−2 €) se déduit du solde suivant (55 − 2 = 53 €)', JSON.stringify(net));
  const neg = S.decisionVersementAuto({ ...base, mois: [{ mois: '2027-01', resteCentimes: 1000 }, { mois: '2026-12', resteCentimes: -3000 }] });
  dit(neg.rien === 'a-reprendre' && neg.centimes === -2000, 'V11b le solde devient négatif ⇒ rien ne part, « −20 € à reprendre » dit (jamais caché)', JSON.stringify(neg));
  dit(S.decisionVersementAuto({ ...base, mois: [{ mois: '2027-01', resteCentimes: 4999 }] }).rien === 'sous-seuil', 'V12 49,99 € ⇒ sous le seuil de 50 €');
  const vp = S.decisionVersementAuto({ ...base, beneficiaire: { type: 'parrain', id: '33333333-0000-4000-8000-000000000003', connect_compte: 'acct_1P', connect_pret: true } });
  dit(vp.verser && /^vrm-pr-[A-Za-z0-9]{1,32}-[0-9]{1,6}-[0-9]{1,9}$/.test(vp.verser.cle), 'V13 un parrain : même chemin, clé « vrm-pr-… »', vp.verser && vp.verser.cle);
  dit(S.issueTransfert({ ok: true, status: 200, data: { id: 'tr_1A' } }).etat === 'envoye' && S.issueTransfert({ ok: false, status: 400, data: { error: { code: 'insufficient_funds' } } }).etat === 'refuse' && S.issueTransfert({ ok: false, status: 0, data: {} }).etat === 'a-verifier' && S.issueTransfert({ ok: false, status: 503, data: {} }).etat === 'a-verifier', 'V14 tr_ ⇒ envoyé ; 4xx ⇒ refusé (dit) ; coupure ou 5xx ⇒ à vérifier (jamais retenté seul)');
  dit(S.connectPret({ capabilities: { transfers: 'active' }, payouts_enabled: true }) === true && S.connectPret({ capabilities: { transfers: 'pending' }, payouts_enabled: true }) === false, 'V15 compte prêt = transferts actifs ET versements ouverts');

  // ── M. LA REMISE ──
  const m1 = S.meilleureRemise([{ coupon: 'LEO30', pourcent: 30, duree: 'once' }, { coupon: 'vrm_bienvenue_mois', pourcent: 10, duree: 'once' }]);
  dit(m1 === 'LEO30', 'M1 −30 % le 1er mois l’emporte sur −10 % le 1er mois, UNE remise', m1);
  const m2 = S.meilleureRemise([{ coupon: 'VRM_PARRAINAGE_10', pourcent: 10, duree: 'repeating', mois: 1 }, { coupon: 'vrm_lancement_vie', pourcent: 10, duree: 'forever' }]);
  dit(m2 === 'vrm_lancement_vie', 'M2 −10 % à vie l’emporte sur −10 % le 1er mois', m2);
  const m3 = S.meilleureRemise([{ coupon: 'VRM_PARRAINAGE_10', pourcent: 10, duree: 'repeating', mois: 1 }, { coupon: 'vrm_bienvenue_mois', pourcent: 10, duree: 'once' }]);
  dit(m3 === 'VRM_PARRAINAGE_10' && !/,/.test(String(m3)), 'M3 égalité ⇒ la première, jamais deux à la fois');
  dit(S.meilleureRemise([]) === null && S.meilleureRemise([{ coupon: 'X', pourcent: 0 }]) === null, 'M4 aucune remise valable ⇒ aucune');

  // ── P. PAS SOI-MÊME, AU PAIEMENT ──
  const moiU = '44444444-0000-4000-8000-000000000004';
  dit(S.verdictSoiMeme({ filleul: moiU, comptesPartenaire: [moiU] }) === 'compte', 'P1 le compte du créateur paie avec son propre code ⇒ « soi-même » (compte)');
  dit(S.verdictSoiMeme({ filleul: uid(1), comptesPartenaire: [moiU], emailFilleul: 'leo@gmail.com', emailsPartenaire: ['leo@gmail.com'] }) === 'email', 'P2 même e-mail ⇒ « soi-même » (e-mail)');
  dit(S.verdictSoiMeme({ filleul: uid(1), comptesPartenaire: [moiU], emailFilleul: 'a@x.fr', emailsPartenaire: ['b@x.fr'], memeCarte: true }) === 'carte', 'P3 même carte ⇒ « soi-même » (carte)');
  dit(S.verdictSoiMeme({ filleul: uid(1), comptesPartenaire: [moiU], emailFilleul: undefined, emailsPartenaire: ['b@x.fr'] }) === 'pas-su' && S.verdictSoiMeme({ filleul: uid(1), comptesPartenaire: [moiU], emailFilleul: 'a@x.fr', emailsPartenaire: ['b@x.fr'], memeCarte: null }) === 'pas-su', 'P4 une lecture manquée ⇒ « pas su » (rien créé, Stripe rejoue)');
  dit(S.verdictSoiMeme({ filleul: uid(1), comptesPartenaire: [moiU], emailFilleul: 'a@x.fr', emailsPartenaire: ['b@x.fr', ''], memeCarte: false }) === null, 'P5 un vrai client ⇒ rien à redire');
  const sm = S.suiviPartenaire({ partenaire: pA(), filleuls: [{ filleul: uid(1), inscrit: iso(NOW - 9 * J) }], commissions: [com({ filleul: uid(1), annulee: 'soi-meme' })], abonnements: new Map([[uid(1), { statut: 'active', plan: 'pro' }]]), essais: new Map(), maintenant: NOW });
  dit(sm.abonnes[0].etat === 'payant' && sm.abonnes[0].commissions[0].etat === 'annulee' && sm.abonnes[0].commissions[0].raison === 'soi-meme' && sm.tete.totalCentimes === 0, 'P6 commission « soi-même » : dite annulée avec sa raison, jamais comptée ; l’abonné reste « payant »');
  dit(S.etatAcces(pA({ ech: NOW - J }), [com({ le: NOW - 3 * J, annulee: 'soi-meme' })], NOW).etat === 'a-fermer', 'P7 un abonné « soi-même » ne confirme pas l’accès');

  // ── La version des conditions = celle de la page légale ──
  const page = fs.readFileSync(path.join(RACINE, 'public/legal/partenaires.html'), 'utf8');
  dit(page.includes(`data-version="${S.CONDITIONS_VERSION}"`), 'L1 public/legal/partenaires.html porte la version rangée à l’acceptation', S.CONDITIONS_VERSION);

  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
