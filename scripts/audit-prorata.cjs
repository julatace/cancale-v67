// ════════════════════════════════════════════════════════════════════════════
//  « COMBIEN JE PAIE SI JE CHANGE ? » ET LE PARCOURS COMPLET D'UN ABONNÉ (26 déc. 2026, ro-prorata)
//  Le récit et le tableau : docs/passation/2026-12-26-prorata.md.
// ════════════════════════════════════════════════════════════════════════════
//  Le VRAI api/compte.js (routes et webhook SIGNÉ) sur un Stripe simulé qui compte le prorata à la seconde et dont le temps
//  avance (scripts/_stripe-prorata.cjs). Aucun appel réel, aucune donnée réelle.
//    node scripts/audit-prorata.cjs              tout
//    node scripts/audit-prorata.cjs --tableau    + le tableau des parcours (Markdown)
//    node scripts/audit-prorata.cjs --mutation   chaque règle réaffaiblie doit rendre l'audit ROUGE
'use strict';
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const path = require('path');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { monde, JOUR, B } = require('./_stripe-prorata.cjs');
const importer = (f) => import('file://' + path.join(RACINE, f));
let ok = 0, ko = 0;
const dit = (c, t, d) => { if (c) ok++; else ko++; if (!c || !process.env.AUDIT_SILENCE) console.log(`${c ? '✅' : '❌'} ${t}${!c && d ? ' — ' + d : ''}`); return !!c; };
const eur = (c) => (Number.isInteger(c) ? (c / 100).toFixed(2).replace('.', ',') + ' €' : '—');

(async () => {
  if (process.argv.includes('--mutation') || process.argv.includes('--prouve')) return muter();
  console.warn = () => {};
  // Les mentions de l'éditeur (sans elles, aucun paiement ne s'ouvre) : celles du dépôt si elles sont remplies, sinon inventées.
  let api = null;
  const { m, S } = monde();
  api = await B.charger(RACINE, m);
  const ment = await importer('api/_lib/mentions-paiement.js').catch(() => null);
  const DEB = await importer('api/_lib/debit-vendeur.js').catch(() => ({}));
  const vider = () => { if (DEB._viderDebits) DEB._viderDebits(); };
  let N = 0;
  const vendeur = () => { const n = ++N, id = B.uid(5000 + n), j = `a.b.${n}`; m.jetons[j] = { id, email: `v${n}@exemple.test`, email_confirmed_at: '2026-12-01T00:00:00Z' }; return { id, H: { authorization: 'Bearer ' + j }, compte: String(800000 + n) }; };
  const post = async (v, mode, corps) => { vider(); return api.appel({ method: 'POST', mode, headers: v.H, corps }); };
  const lire = async (v) => { vider(); return (await api.appel({ mode: 'abonnement', headers: v.H })).corps; };
  // Stripe envoie ce qui attend, dans l'ordre (ou à l'envers) ; un 5xx ferait rejouer ⇒ rouge.
  const livrer = async ({ sauf = null } = {}) => { const l = S.file.splice(0); let bon = true; for (const e of l) { if (sauf && sauf(e)) continue; const r = await api.webhook({ type: e.type, objet: e.objet, created: e.created }); if (r.code !== 200) { bon = false; dit(false, `webhook ${e.type} : HTTP ${r.code}`, JSON.stringify(r.corps)); } } return bon; };
  const permis = async (v, sorte, site) => (await post(v, 'permis', { sorte, site, compte: v.compte })).corps;
  // Les droits, à la porte des gestes : { plan, vinted, ebay, tout }.
  const droits = async (v) => { const a = await permis(v, 'auto', 'vinted'), e = await permis(v, 'plateforme', 'ebay'), f = await permis(v, 'filigrane', 'vinted'); return `${a.plan} ${a.ok ? 'V' : '-'}${e.ok ? 'E' : '-'}${f.ok ? 'T' : '-'}`; };
  const ATTENDU = { 'gratuit:': 'gratuit ---', 'extension:vinted': 'extension V--', 'extension:ebay': 'extension -E-', 'pro:vinted': 'pro V-T', 'pro:ebay': 'pro -ET', 'illimite:': 'illimite VET' };
  const abonner = async (plan, site, { annuel = false } = {}) => {
    const v = vendeur();
    const r = await post(v, 'checkout', { plan, cgv: true, accesImmediat: true, risques: true, ...(site ? { plateforme: site } : {}), ...(annuel ? { intervalle: 'annuel' } : {}) });
    if (r.code !== 200) throw new Error(`paiement ${plan} ${site} : HTTP ${r.code} ${JSON.stringify(r.corps)}`);
    const p = S.payer(r.corps.url); v.sub = p.sub.id; v.cus = p.sub.customer; v.paye = p.facture.amount_paid;
    await livrer(); return v;
  };
  const apercu = async (v, corps) => { const n = S.ecritures.length; const r = await post(v, 'changer-plan', { ...corps, apercu: true }); return { code: r.code, a: r.corps && r.corps.apercu, corps: r.corps, ecrit: S.ecritures.length - n }; };
  const confirmer = (v, corps, a) => post(v, 'changer-plan', { ...corps, cgv: true, dateProrata: a.dateProrata, ...(a.montantVu != null ? { montantVu: a.montantVu } : {}) });
  const prixDuSub = (v) => S.subs[v.sub].items.data[0].price.id;

  if (ment && ment.mentionsManquantes) { const l = await (ment.lireMentions ? ment.lireMentions() : null); const man = ment.mentionsManquantes(l); if (man === null || man.length) { console.log('ℹ️  mentions de l’éditeur incomplètes dans ce dépôt : le paiement serait fermé'); } }

  // ══ A. L'APERÇU ═══════════════════════════════════════════════════════════════════════════════════════════════════
  for (const forme of ['seule', 'suivie du renouvellement']) {
    S.apercuAvecRenouvellement = forme !== 'seule';
    const v = await abonner('extension', 'vinted'); S.avancer(12.3);
    const p = await apercu(v, { plan: 'pro' });
    const it = S.subs[v.sub].items.data[0], finIso = new Date(it.current_period_end * 1000).toISOString();
    dit(p.code === 200 && p.ecrit === 0 && p.a.sens === 'monte' && prixDuSub(v) === 'price_extension_month', `A1 (facture ${forme}) 9,99 → 19,99 : l’aperçu n’écrit rien chez Stripe`, JSON.stringify(p));
    dit(p.a.aujourdhui > 0 && p.a.aujourdhui === p.a.nouveau - p.a.credit && p.a.aujourdhui < 1000 && p.a.prochain.centimes === 1999 && p.a.prochain.le === finIso, `A2 (facture ${forme}) « tu paies ${eur(p.a.aujourdhui)} aujourd’hui, puis 19,99 € le … »`, JSON.stringify(p.a));
    S.avancer(4 / 1440);   // quatre minutes de réflexion
    const r = await confirmer(v, { plan: 'pro' }, p.a);
    dit(r.code === 200 && r.corps.effet === 'immediat' && r.corps.preleve === p.a.aujourdhui && S.derniereFacture(v.sub).amount_paid === p.a.aujourdhui, `A3 (facture ${forme}) 4 minutes après, le montant prélevé est EXACTEMENT celui affiché`, `affiché ${p.a.aujourdhui}, prélevé ${S.derniereFacture(v.sub).amount_paid}`);
    // Quatre minutes pèsent moins d'un centime : la date envoyée est jugée aussi, sinon ce contrôle ne pourrait pas échouer.
    const env = S.ecritures.filter((e) => e.corps && e.corps.payment_behavior).pop();
    dit(env && Number(env.corps.proration_date) === p.a.dateProrata, `A3b (facture ${forme}) … parce que le changement part à la date de l’aperçu`, JSON.stringify(env && env.corps));
    await livrer();
  }
  S.apercuAvecRenouvellement = false;
  { // Aperçu périmé, montant qui a changé, Stripe muet.
    const v = await abonner('extension', 'vinted'); S.avancer(3);
    const p = await apercu(v, { plan: 'pro' }); S.avancer(11 / 1440);
    let n = S.ecritures.length; let r = await confirmer(v, { plan: 'pro' }, p.a);
    dit(r.code === 409 && r.corps.erreur === 'apercu-perime' && r.corps.apercu && r.corps.apercu.dateProrata > p.a.dateProrata && S.ecritures.length === n, 'A4 aperçu de plus de 10 minutes : relu, rien fait', JSON.stringify(r.corps));
    const p2 = r.corps.apercu; S.clients[v.cus].balance = -300;
    r = await confirmer(v, { plan: 'pro' }, p2);
    dit(r.code === 409 && r.corps.erreur === 'montant-change' && r.corps.apercu.aujourdhui === p2.aujourdhui - 300 && r.corps.apercu.solde === 300 && S.ecritures.length === n, 'A5 un avoir de parrainage arrivé entre-temps : le nouveau montant est montré, rien prélevé avant', JSON.stringify(r.corps));
    r = await confirmer(v, { plan: 'pro' }, r.corps.apercu);
    dit(r.code === 200 && S.derniereFacture(v.sub).amount_paid === p2.aujourdhui - 300, 'A6 … puis confirmé : l’avoir est déduit du prélèvement');
    const v2 = await abonner('extension', 'vinted'); S.apercuKO = true; n = S.ecritures.length;
    const p3 = await apercu(v2, { plan: 'pro' }); S.apercuKO = false;
    dit(p3.code === 502 && p3.corps.erreur === 'apercu' && !p3.a && S.ecritures.length === n, 'A7 Stripe ne répond pas : « je n’ai pas pu lire », aucun montant inventé', JSON.stringify(p3.corps));
    const t = await post(v2, 'changer-plan', { plan: 'pro', cgv: true, dateProrata: 1, montantVu: 1 });
    dit(t.code === 409 && prixDuSub(v2) === 'price_extension_month', 'A8 une date de prorata inventée est refusée', String(t.code));
  }
  { // Remise à vie, avoir plus grand que le prorata, petit montant.
    m.rangDepart = 1; m.rangs = {};
    const v = await abonner('extension', 'vinted'); m.rangDepart = 200;
    dit(v.paye === 699, 'A9 un des 20 premiers paie 6,99 € dès le premier mois', String(v.paye));
    S.avancer(15); const p = await apercu(v, { plan: 'pro' });
    dit(p.a && p.a.prochain.centimes === 1399 && p.a.prochain.remise === 30 && p.a.aujourdhui < 500, 'A10 la remise de 30 % à vie est dans le prorata ET dans le prochain prélèvement (13,99 €)', JSON.stringify(p.a));
    const r = await confirmer(v, { plan: 'pro' }, p.a);
    dit(r.code === 200 && r.corps.preleve === p.a.aujourdhui && S.subs[v.sub].discounts.length === 1, 'A11 … et la remise reste sur l’abonnement après la montée', JSON.stringify(r.corps));
    await livrer();
    const w = await abonner('extension', 'ebay'); S.clients[w.cus].balance = -5000; S.avancer(2);
    const q = await apercu(w, { plan: 'pro' });
    dit(q.a.aujourdhui === 0 && q.a.solde === q.a.nouveau - q.a.credit && q.a.soldeReste === 5000 - q.a.solde, 'A12 un avoir plus grand que la différence : 0 € aujourd’hui, le reste est dit', JSON.stringify(q.a));
    const z = await abonner('extension', 'vinted'); S.avancer((S.subs[z.sub].items.data[0].current_period_end - Date.now() / 1000) / JOUR - 0.4);
    const y = await apercu(z, { plan: 'pro' });
    dit(y.a && y.a.aujourdhui === 0 && y.a.reporte > 0 && y.a.reporte < 50, 'A13 quelques centimes la veille de l’échéance : reportés, « 0 € aujourd’hui »', JSON.stringify(y.a));
  }
  { // Descente, annuel, mensuel, site, garder, résilié.
    const v = await abonner('pro', 'vinted'); S.avancer(5); const finIso = new Date(S.subs[v.sub].items.data[0].current_period_end * 1000).toISOString();
    let p = await apercu(v, { plan: 'extension' });
    dit(p.code === 200 && p.ecrit === 0 && p.a.sens === 'descend' && p.a.aujourdhui === 0 && p.a.planActuel === 'pro' && p.a.gardeJusquau === finIso && p.a.prochain.centimes === 999, 'A14 descente : rien à payer, il garde son offre jusqu’au …, puis 9,99 €', JSON.stringify(p));
    p = await apercu(v, { plan: 'pro', intervalle: 'annuel' });
    const an = p.a; dit(p.a.sens === 'monte' && p.a.intervalle === 'year' && p.a.nouveau === 19999 && p.a.aujourdhui === 19999 - p.a.credit && Date.parse(p.a.prochain.le) - Date.now() > 364 * JOUR * 1e3, 'A15 au mois → à l’année : l’année entière moins le mois non utilisé, prochaine échéance dans un an', JSON.stringify(p.a));
    let r = await confirmer(v, { plan: 'pro', intervalle: 'annuel' }, an);
    dit(r.code === 200 && r.corps.preleve === an.aujourdhui && prixDuSub(v) === 'price_pro_year' && Math.abs(S.subs[v.sub].items.data[0].current_period_end * 1000 - Date.parse(an.prochain.le)) < 6e4, 'A16 … prélevé comme affiché, et la nouvelle échéance est bien dans un an', JSON.stringify(r.corps));
    await livrer(); dit(await droits(v) === ATTENDU['pro:vinted'], 'A17 … l’offre reste la même', await droits(v));
    p = await apercu(v, { plan: 'pro', intervalle: 'mensuel' });
    dit(p.a.sens === 'descend' && p.a.aujourdhui === 0 && p.a.prochain.centimes === 1999 && p.a.intervalle === 'month', 'A18 à l’année → au mois : rien à payer, à la fin de l’année payée', JSON.stringify(p.a));
    r = await post(v, 'changer-plan', { plan: 'extension', intervalle: 'mensuel', cgv: true });
    dit(r.code === 400, 'A19 deux changements à la fois (offre et rythme) : refusé, le montant ne serait pas lisible', String(r.code));
    const w = await abonner('extension', 'vinted'); const n = S.ecritures.length;
    r = await post(w, 'compte-vendeur', { plateforme: 'ebay', apercu: true });
    dit(r.code === 200 && r.corps.apercu.sens === 'site' && r.corps.apercu.aujourdhui === 0 && r.corps.apercu.prochain.centimes === 999 && r.corps.apercu.suivantLe && S.ecritures.length === n, 'A20 changer de site : 0 €, même prix, même date, et la date du changement suivant', JSON.stringify(r.corps));
    S.resilierPortail(w.sub); await livrer();
    r = await apercu(w, { plan: 'pro' });
    dit(r.a && r.a.prochain === null && r.a.arretLe, 'A21 abonnement résilié : aucun « puis 19,99 € le … », la date d’arrêt est dite', JSON.stringify(r.a));
    const w2 = await abonner('pro', 'vinted'); await post(w2, 'resilier', {}); r = await apercu(w2, { plan: 'extension' });
    dit(r.code === 409 && r.corps.erreur === 'resilie', 'A22 résilié puis « descendre » : refusé (la descente le ferait repartir)', JSON.stringify(r.corps));
  }

  // ══ B. LA BANQUE REFUSE, OU DEMANDE UNE CONFIRMATION ══════════════════════════════════════════════════════════════════
  const avecDescente = async () => { const v = await abonner('pro', 'vinted'); S.avancer(4); const p = await apercu(v, { plan: 'extension' }); await confirmer(v, { plan: 'extension' }, p.a); await livrer(); return v; };
  const calendriers = (v) => Object.values(S.calendriers).filter((c) => c.subscription === v.sub && c.status === 'active');
  {
    const v = await avecDescente(); S.carte[v.cus] = 'refus';
    const p = await apercu(v, { plan: 'illimite' }), r = await confirmer(v, { plan: 'illimite' }, p.a);
    const c = calendriers(v), sub = S.subs[v.sub];
    dit(r.code === 402 && r.corps.erreur === 'banque' && r.corps.descenteRemise === true && prixDuSub(v) === 'price_pro_month' && !sub.pending_update, 'B1 montée refusée par la banque : rien n’a changé, et c’est dit', JSON.stringify(r.corps));
    dit(c.length === 1 && sub.schedule === c[0].id && c[0].phases[1].items[0].price === 'price_extension_month', 'B2 la descente prévue est REMISE, un seul calendrier', JSON.stringify(c.map((x) => x.phases)));
    dit(S.derniereFacture(v.sub).status === 'void', 'B3 la facture refusée est annulée : Stripe ne la réessaiera pas plus tard');
    await livrer(); S.carte[v.cus] = 'ok'; S.avancer(30); await livrer();
    dit(prixDuSub(v) === 'price_extension_month' && await droits(v) === ATTENDU['extension:vinted'], 'B4 à la fin du mois, il descend bien à 9,99 €', await droits(v));
  }
  {
    const v = await avecDescente(); S.carte[v.cus] = '3ds';
    const p = await apercu(v, { plan: 'illimite' }), r = await confirmer(v, { plan: 'illimite' }, p.a); await livrer();
    dit(r.code === 202 && /^https:\/\/invoice\.stripe\.com\//.test(r.corps.lienPaiement) && calendriers(v).length === 1 && await droits(v) === ATTENDU['pro:vinted'], 'B5 confirmation demandée : rien ne s’ouvre, le lien est donné, la descente reste prévue', JSON.stringify(r.corps));
    S.confirmer(v.sub); await livrer();
    dit(await droits(v) === ATTENDU['illimite:'] && calendriers(v).length === 0 && !S.subs[v.sub].schedule, 'B6 il confirme : l’offre s’ouvre et l’ancienne descente est levée', `${await droits(v)} ${calendriers(v).length}`);
    S.carte[v.cus] = 'ok'; S.avancer(30); await livrer();
    dit(prixDuSub(v) === 'price_illimite_month', 'B7 … un mois après, il n’est pas redescendu');
  }
  {
    const v = await avecDescente(); S.carte[v.cus] = '3ds';
    const p = await apercu(v, { plan: 'illimite' }); await confirmer(v, { plan: 'illimite' }, p.a); S.carte[v.cus] = 'ok'; S.avancer(28); await livrer({ sauf: (e) => e.type === 'customer.subscription.pending_update_expired' });
    dit(prixDuSub(v) === 'price_extension_month', 'B8 il ne confirme jamais : la descente a lieu comme prévu', prixDuSub(v));
    const w = await avecDescente(); S.carte[w.cus] = 'refus'; const q = await apercu(w, { plan: 'illimite' }); S.calendrierKO = true;
    const r = await confirmer(w, { plan: 'illimite' }, q.a); S.calendrierKO = false;
    dit(r.code === 402 && r.corps.descenteAnnulee === true && /annulé/.test(r.corps.message), 'B9 la descente n’a pas pu être remise : dit, jamais passé sous silence', JSON.stringify(r.corps));
    const x = await avecDescente(), y = await apercu(x, { plan: 'illimite' }), z = await confirmer(x, { plan: 'illimite' }, y.a); await livrer();
    dit(z.code === 200 && calendriers(x).length === 0 && await droits(x) === ATTENDU['illimite:'], 'B10 montée payée : la descente d’avant est levée', JSON.stringify(z.corps));
    const n = S.ecritures.filter((e) => e.corps.items).length, z2 = await confirmer(x, { plan: 'illimite' }, y.a);
    dit([200, 409].includes(z2.code) && S.ecritures.filter((e) => e.corps.items && e.corps.payment_behavior).length <= n + 1 && Object.values(S.factures).filter((f) => f.parent.subscription_details.subscription === x.sub && f.billing_reason === 'subscription_update' && f.status === 'paid').length === 1, 'B11 double toucher : un seul prélèvement', String(z2.code));
  }

  // ══ C. LE PARCOURS COMPLET, POUR CHAQUE OFFRE ET CHAQUE SITE ═══════════════════════════════════════════════════════════
  const OFFRES = [['extension', 'vinted'], ['extension', 'ebay'], ['pro', 'vinted'], ['pro', 'ebay'], ['illimite', '']];
  const tableau = {};
  for (const [plan, site] of OFFRES) {
    const nom = plan + ':' + site, L = tableau[nom] = {};
    const etape = async (cle, f) => { try { const r = await f(); L[cle] = r === null ? '–' : r ? 'oui' : 'NON'; if (r !== null) dit(r, `C ${nom} · ${cle}`); } catch (e) { L[cle] = 'NON'; dit(false, `C ${nom} · ${cle}`, String(e && e.message || e)); } };
    let v;
    await etape('inscription', async () => { const g = vendeur(); return await droits(g) === ATTENDU['gratuit:']; });
    await etape('essai', async () => { const g = vendeur(); const r = await post(g, 'essai-sans-carte', { plan, ...(site ? { plateforme: site } : {}) }); const pendant = await droits(g); S.avancer(3.1); const apres = await droits(g); const encore = await post(g, 'essai-sans-carte', { plan, ...(site ? { plateforme: site } : {}) }); return r.code === 200 && pendant === ATTENDU[nom] && apres === ATTENDU['gratuit:'] && encore.code === 409; });
    await etape('paiement et droits', async () => { v = await abonner(plan, site); const x = await lire(v); return await droits(v) === ATTENDU[nom] && x.plan === plan && x.actif === true && v.paye === Math.round({ extension: 999, pro: 1999, illimite: 2499 }[plan] * 0.9); });   // le −10 % du 1er mois
    await etape('webhook en désordre', async () => { const g = vendeur(); const r = await post(g, 'checkout', { plan, cgv: true, accesImmediat: true, risques: true, ...(site ? { plateforme: site } : {}) }); const p = S.payer(r.corps.url); g.sub = p.sub.id; S.file.reverse(); await livrer(); return await droits(g) === ATTENDU[nom]; });
    await etape('2e mois au prix plein', async () => { S.avancer(31); await livrer(); const f = S.derniereFacture(v.sub); return f.billing_reason === 'subscription_cycle' && f.amount_paid === { extension: 999, pro: 1999, illimite: 2499 }[plan] && await droits(v) === ATTENDU[nom]; });
    await etape('montée', async () => { const dessus = { extension: 'pro', pro: 'illimite' }[plan]; if (!dessus) return null; const g = await abonner(plan, site); S.avancer(9); const p = await apercu(g, { plan: dessus }); const r = await confirmer(g, { plan: dessus }, p.a); const avant = await droits(g); await livrer(); const vise = ATTENDU[dessus + ':' + (dessus === 'illimite' ? '' : site)]; return r.code === 200 && r.corps.preleve === p.a.aujourdhui && avant === vise && await droits(g) === vise; });
    await etape('descente', async () => { const dessous = { pro: 'extension', illimite: 'pro' }[plan]; if (!dessous) return null; const g = await abonner(plan, site); S.avancer(9); const s2 = site || 'ebay'; const p = await apercu(g, { plan: dessous, plateforme: s2 }); const n = S.ecritures.length; const r = await confirmer(g, { plan: dessous, plateforme: s2 }, p.a); await livrer(); const pendant = await droits(g); S.avancer(25); await livrer(); return p.a.aujourdhui === 0 && r.corps.effet === 'fin-periode' && S.ecritures.length > n && pendant === ATTENDU[nom] && await droits(g) === ATTENDU[dessous + ':' + s2] && S.derniereFacture(g.sub).amount_paid === p.a.prochain.centimes; });
    await etape('à l’année', async () => { const g = await abonner(plan, site); S.avancer(9); const p = await apercu(g, { plan, intervalle: 'annuel' }); const r = await confirmer(g, { plan, intervalle: 'annuel' }, p.a); await livrer(); const a1 = r.code === 200 && r.corps.preleve === p.a.aujourdhui && await droits(g) === ATTENDU[nom]; const q = await apercu(g, { plan, intervalle: 'mensuel' }); await confirmer(g, { plan, intervalle: 'mensuel' }, q.a); await livrer(); S.avancer(366); await livrer(); return a1 && prixDuSub(g) === S.prixId(plan) && await droits(g) === ATTENDU[nom]; });
    await etape('paiement à l’année dès le départ', async () => { const g = await abonner(plan, site, { annuel: true }); return g.paye === { extension: 9999, pro: 19999, illimite: 24999 }[plan] && await droits(g) === ATTENDU[nom]; });
    await etape('changement de site', async () => { if (!site) return null; const g = await abonner(plan, site), autre = site === 'vinted' ? 'ebay' : 'vinted'; const r = await post(g, 'compte-vendeur', { plateforme: autre, confirme: true }); await livrer(); const r2 = await post(g, 'compte-vendeur', { plateforme: site, confirme: true }); return r.code === 200 && await droits(g) === ATTENDU[plan + ':' + autre] && r2.code === 429; });
    await etape('impayé puis payé', async () => { const g = await abonner(plan, site); S.carte[g.cus] = 'refus'; S.avancer(31); await livrer(); const j0 = await droits(g); S.avancer(15); const j15 = await droits(g); S.regler(g.sub); await livrer(); return j0 === ATTENDU[nom] && j15 === ATTENDU['gratuit:'] && await droits(g) === ATTENDU[nom]; });
    await etape('résiliation', async () => { const g = await abonner(plan, site); S.avancer(3); const r = await post(g, 'resilier', {}); await livrer(); const p = await droits(g); S.avancer(29); await livrer(); return r.code === 200 && p === ATTENDU[nom] && S.subs[g.sub].status === 'canceled' && await droits(g) === ATTENDU['gratuit:']; });
    await etape('reprise avant la fin', async () => { const g = await abonner(plan, site); S.avancer(3); S.resilierPortail(g.sub); await livrer(); const x = await lire(g); const r = await post(g, 'reprendre', {}); await livrer(); S.avancer(30); await livrer(); return x.annuleFinPeriode === true && r.code === 200 && r.corps.annuleFinPeriode === false && S.subs[g.sub].status === 'active' && await droits(g) === ATTENDU[nom]; });
    await etape('nouvel abonnement après la fin', async () => { const g = await abonner(plan, site); await post(g, 'resilier', {}); S.avancer(32); await livrer(); const r = await post(g, 'checkout', { plan, cgv: true, accesImmediat: true, risques: true, ...(site ? { plateforme: site } : {}) }); if (r.code !== 200) return false; S.payer(r.corps.url); await livrer(); return await droits(g) === ATTENDU[nom]; });
    await etape('remboursement', async () => { const g = await abonner(plan, site); const f = S.derniereFacture(g.sub); S.rembourser(f.id); await livrer(); return await droits(g) === ATTENDU[nom]; });   // rembourser ne coupe rien : c'est la résiliation qui arrête
  }
  if (process.argv.includes('--tableau')) { const et = Object.keys(tableau['pro:vinted']); console.log('\n| étape | ' + OFFRES.map(([p, s]) => p + (s ? ' ' + s : '')).join(' | ') + ' |\n|---|' + OFFRES.map(() => '---').join('|') + '|'); for (const k of et) console.log(`| ${k} | ` + OFFRES.map(([p, s]) => tableau[p + ':' + s][k]).join(' | ') + ' |'); console.log(''); }

  // ══ D. LES 12 ÉVÉNEMENTS SUFFISENT-ILS ? ══════════════════════════════════════════════════════════════════════════════
  {
    const { EVENEMENTS_WEBHOOK } = await importer('api/_lib/ouverture-paiements.js');
    const recus = new Set(EVENEMENTS_WEBHOOK);
    const v = await abonner('extension', 'vinted'); S.carte[v.cus] = '3ds'; const p = await apercu(v, { plan: 'pro' }); await confirmer(v, { plan: 'pro' }, p.a); await livrer({ sauf: (e) => !recus.has(e.type) });
    S.confirmer(v.sub); await livrer({ sauf: (e) => e.type !== 'invoice.paid' });
    dit(await droits(v) === ATTENDU['pro:vinted'], 'D1 montée confirmée après coup, seul « facture payée » arrive : l’offre payée s’ouvre quand même', await droits(v));
    dit(EVENEMENTS_WEBHOOK.length === 12, 'D2 douze événements attendus, les mêmes que chez Stripe', String(EVENEMENTS_WEBHOOK.length));
  }
  console.log(`${ko ? '❌' : '✅'} audit-prorata : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ audit-prorata : le banc a cassé —', e && e.stack || e); process.exit(1); });

function muter() {
  const A = 'api/_lib/apercu-changement.js', H = 'api/_lib/changement-offre.js', C = 'api/compte.js';
  const rem = (a, b) => (t) => t.replace(a, b);
  const restees = B.prouverMutations(__filename, RACINE, [
    ['le vrai changement ne prend pas la date de l’aperçu', H, rem('date: dateProrata, autreRythme', 'date: Math.floor(Date.now() / 1000), autreRythme')],
    ['un vieil aperçu est accepté', A, rem('maintenantS - d > APERCU_VALIDE_S', 'false')],
    ['le montant vu n’est pas revérifié', C, rem('if (a.du !== Number(corps.montantVu))', 'if (false)')],
    ['au mois → à l’année sans nouvelle échéance', A, rem("...(autreRythme ? { billing_cycle_anchor: 'now' } : {}),", '')],
    ['le renouvellement à venir compté dans « aujourd’hui »', A, rem('debut(l) >= finEnCours - 1)', 'false)')],
    ['Stripe muet : 0 € inventé', A, rem('  if (!lu) return null;', "  if (!lu) return { du: 0, aujourdhui: 0, reporte: 0, credit: 0, nouveau: 0, solde: 0, soldeReste: 0, le: new Date(finEnCours * 1000).toISOString() };")],
    ['la remise à vie oubliée dans le prochain prélèvement', A, rem('discounts: sub && sub.discounts, discount: sub && sub.discount', 'discounts: []')],
    ['la descente n’est pas remise après un refus', H, rem('    const remettre = async () => {\n      if (!prevue)', '    const remettre = async () => {\n      if (true)')],
    ['la facture refusée reste ouverte', H, rem("const v = await stripeApi('POST', `invoices/${encodeURIComponent(fid)}/void`, {}, `${cle}-void`);", 'const v = { ok: true };')],
    ['une confirmation demandée prise pour un refus', H, rem("st.every((x) => x === 'requires_payment_method')", 'true')],
    ['l’ancienne descente reste après une montée confirmée', H, rem('if (!descentePerimee(sub)) return true;', 'return true;')],
    ['« Reprendre » n’efface pas la date posée par la page de Stripe', C, rem("{ cancel_at: '' }", "{ cancel_at_period_end: 'false' }")],
    ['« facture payée » n’ouvre plus rien', C, rem("if (String(obj.billing_reason || '') === 'subscription_update')", 'if (false)')],
    ['l’aperçu écrit chez Stripe', C, rem("    const a = sens === 'monte' ? await lireMontee(date) : null;", "    const a = sens === 'monte' ? await lireMontee(date) : null; await stripeApi('POST', `subscriptions/${sub.id}`, { metadata: { x: '1' } });")],
    ['résilié puis « descendre » : accepté', C, rem("if (arrete && sens === 'descend')", 'if (false)')],
  ]);
  if (restees.length) { console.log('❌ mutations restées vertes : ' + restees.join(' ; ')); process.exit(1); }
  console.log('✅ toutes les mutations sont vues'); process.exit(0);
}
