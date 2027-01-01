// Audit « Solo et Pro » — ⚠️ 19 déc. 2026 (Julien : « on peut faire 20, et 25 ») :
//   Solo 15,00 € / mois = UNE plateforme choisie par LUI (Vinted, Leboncoin, eBay, Vestiaire
//   Collective), avec TOUS ses comptes qui y vendent ; comptes d'achat illimités.
//   Pro 20,00 € / mois = toutes les plateformes, tous les comptes. Annuel = 10 × le mois.
//   Remplace le 10 nov. (Solo = un compte vendeur par plateforme, Pro illimité à 19,99 €) et
//   le supplément par compte vendeur (retiré).
// Exécute la VRAIE règle (api/_lib/plan-regle.js), le VRAI état de l'app
// (src/abonnement/planVentes.js), le VRAI api/compte.js (faux Stripe, fausse base) :
//   1. la règle : 50 comptes IDENTIQUES (même pseudo) sur DEUX plateformes ⇒ Solo garde
//      toute SA plateforme, rien de l'autre ; Pro tout ; pas su / sans plateforme / CGV
//      d'avant ⇒ rien bridé ; Kops et Souk = Vinted ; les ACHATS jamais limités ;
//   2. les prix : Stripe doit dire EXACTEMENT 15,00 € / mois, 20,00 € / mois, 150,00 € / an,
//      200,00 € / an, aux clés `vrm_solo_mensuel`, `vrm_toutes_mensuel`, `vrm_solo_annuel`,
//      `vrm_toutes_annuel` — sinon l'offre reste fermée ; Pro s'ouvre par SA clé (sans
//      `STRIPE_PRIX_PRO`) ;
//   3. le serveur : la plateforme est choisie par LUI (paiement, puis route), premier choix
//      libre, puis un changement tous les 30 jours ; le webhook la range ; le supplément
//      par compte n'existe plus (410) ;
//   4. l'app : la règle suit le serveur, une réponse illisible ne change rien.
// `--prouve` : rejoue des MUTATIONS de la règle (chacune doit rendre du rouge).
// `AUDIT_RACINE=<arbre>` : le lancer sur un autre arbre (preuve sur le code d'avant).
// Aucune donnée réelle : tout est inventé ici.
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const path = require('path'), fs = require('fs'), crypto = require('crypto'), os = require('os');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };

// ── 1. LA RÈGLE (rejouée sur chaque mutation avec --prouve) ───────────────────
// 50 comptes Vinted et 50 comptes Leboncoin, TOUS au même pseudo « shop », chacun une
// vente de 10 € : seule l'IDENTITÉ de la plateforme décide, jamais le pseudo.
async function controlesRegle(R, dire) {
  const N = 50;
  const vinted = Array.from({ length: N }, (_, i) => ({ source: 'vinted', id: String(1000 + i), pseudo: 'shop', eur: 10 }));
  const lbc = Array.from({ length: N }, (_, i) => ({ source: 'leboncoin', id: 'lbc-account:' + (8442000 + i), pseudo: 'shop', eur: 10 }));
  const tous = [...vinted, ...lbc];
  const hors = (r, v) => (v.source === 'vinted' ? R.venteHorsPlan(r, v.id) : R.venteAutreHorsPlan(r, v.source, v.id));
  const somme = (r, liste = tous) => liste.filter((v) => !hors(r, v)).reduce((s, v) => s + v.eur, 0);
  const soloV = R.regleVentes({ plan: 'solo', plateformeSolo: { id: 'vinted' } });
  const soloL = R.regleVentes({ plan: 'solo', plateformeSolo: 'leboncoin' });
  dire(soloV.bride === true && somme(soloV, vinted) === 500 && somme(soloV, lbc) === 0,
    'Solo Vinted : ses 50 comptes Vinted comptent tous (500 €), aucun des 50 comptes Leboncoin au même pseudo', `${somme(soloV, vinted)} € · ${somme(soloV, lbc)} €`);
  dire(soloL.bride === true && somme(soloL, lbc) === 500 && somme(soloL, vinted) === 0,
    'Solo Leboncoin : ses 50 comptes Leboncoin comptent tous, aucun des 50 comptes Vinted', `${somme(soloL, lbc)} € · ${somme(soloL, vinted)} €`);
  // (22 déc., grille 10 / 20 / 25 €) 20 € (`pro`) = UNE plateforme ; 25 € (`illimite`) = toutes.
  const pro = R.regleVentes({ plan: 'illimite' });
  const pro20 = R.regleVentes({ plan: 'pro', plateformeSolo: 'vinted' });
  dire(pro.bride === false && somme(pro) === 1000, '25 € : les 100 comptes des deux plateformes', `${somme(pro)} €`);
  dire(pro20.bride === true && pro20.plateforme === 'vinted' && somme(pro20, vinted) === 500 && somme(pro20, lbc) === 0, '(22 déc.) 20 € Vinted : ses 50 comptes Vinted, aucun des 50 comptes d’une autre plateforme', `${somme(pro20, vinted)} € · ${somme(pro20, lbc)} €`);
  const pasSu = [R.regleVentes(null), R.regleVentes({ plan: null, plateformeSolo: 'vinted' }), R.regleVentes({ plan: 'gold', plateformeSolo: 'vinted' }),
    R.regleVentes({ plan: 'solo' }), R.regleVentes({ plan: 'solo', plateformeSolo: 'souk' }), R.regleVentes({ plan: 'solo', plateformeSolo: 'shop' })];
  dire(pasSu.every((r) => r.bride === false && somme(r) === 1000), 'plan illisible, Solo sans plateforme, plateforme inconnue ou un PSEUDO ⇒ « pas su » ⇒ rien bridé (jamais deviné)', pasSu.map((r) => somme(r)).join(' · '));
  const ligne = R.regleVentes({ plan: 'solo', comptesVendeurs: { plateforme: 'leboncoin' } });
  dire(ligne.bride === true && ligne.plateforme === 'leboncoin' && somme(ligne) === 500, 'la ligne `abonnements` (`comptes_vendeurs.plateforme`, rangée par le webhook) donne la même règle', JSON.stringify(ligne));
  const prop = R.regleVentes({ proprietaire: true, plan: 'solo', plateformeSolo: 'vinted' });
  dire(prop.bride === false && prop.plan === 'illimite' && somme(prop) === 1000, 'le propriétaire de l’installation : 25 € (toutes), jamais bridé', JSON.stringify(prop));
  dire(!R.venteHorsPlan(soloL, '') && !R.venteHorsPlan(soloL, null) && !R.venteHorsPlan(soloL, 'shop') && !R.venteAutreHorsPlan(soloV, 'leboncoin', '') && !R.venteAutreHorsPlan(soloV, 'vestiaire', '-') && !R.venteAutreHorsPlan(soloV, 'ebay', 'pseudo eBay'),
    'une vente sans compte relevé (ou un pseudo) n’est jamais écartée');
  // Kops et Souk lisent des comptes VINTED : rangés sous Vinted, jamais une plateforme à part.
  const kops = typeof R.compteVendeurHorsPlan === 'function' && typeof R.plateformeDe === 'function';
  dire(kops && R.plateformeDe('kops') === 'vinted' && R.plateformeDe('souk') === 'vinted' && R.plateformeDe('Souk') === 'vinted' && R.plateformeDe('outil-inconnu-xyz') === null,   // (23 déc., achats-sans-kops) Souk est un bot connu (BOTS_ACHAT) ; la source inconnue est un nom qu'aucune règle ne connaît
    'Kops et Souk = Vinted (une source inconnue ⇒ pas su)', kops ? `${R.plateformeDe('kops')} · ${R.plateformeDe('Souk')} · ${R.plateformeDe('souk')} · ${R.plateformeDe('outil-inconnu-xyz')}` : 'compteVendeurHorsPlan absente');
  dire(kops && !R.compteVendeurHorsPlan(soloV, 'kops', '1007') && !R.compteVendeurHorsPlan(soloV, 'souk', '1008'),
    'un compte vu par Kops (ou Souk) pour un Solo Vinted ⇒ autorisé (c’est un compte Vinted)');
  dire(kops && R.compteVendeurHorsPlan(soloL, 'kops', '1007') && R.compteVendeurHorsPlan(soloL, 'souk', '1008') && !R.compteVendeurHorsPlan(soloL, 'leboncoin', '8442001'),
    'le même compte vu par Kops pour un Solo Leboncoin ⇒ compte vendeur refusé (hors offre)');
  const achats = typeof R.achatHorsPlan === 'function' && ['vinted', 'kops', 'souk', 'leboncoin', 'ebay', 'vestiaire'].every((s) => [soloV, soloL, pro].every((r) => !R.achatHorsPlan(r, s, '1007')));
  dire(achats, 'les ACHATS (et les comptes d’achat) ne sont jamais limités : Solo Vinted, Solo Leboncoin, Pro, toutes sources (Kops compris)');
  dire(R.signatureRegle(soloV) === 'solo:vinted' && R.signatureRegle(soloL) === 'solo:leboncoin' && R.signatureRegle(pro) === 'libre' && R.signatureRegle(pro20) === 'pro:vinted' && R.signatureRegle(pasSu[3]) === 'libre',
    'la signature change avec la plateforme (l’app se remonte)', `${R.signatureRegle(soloV)} · ${R.signatureRegle(soloL)}`);
  dire(typeof R.plateformeDansOffre === 'function' && R.brideAutres(soloL) && !R.brideAutres(pro) && R.plateformeDansOffre(soloL, 'leboncoin') && !R.plateformeDansOffre(soloL, 'vinted') && R.plateformeDansOffre(soloV, 'kops') && R.plateformeDansOffre(pro, 'ebay') && R.plateformeDansOffre(pro20, 'vinted') && !R.plateformeDansOffre(pro20, 'ebay'),
    'plateformeDansOffre : celle choisie oui, les autres non ; Kops suit Vinted ; 20 € sa plateforme ; 25 € tout');
  // Le plan vient du PRIX, la plateforme des MÉTADONNÉES que VRM pose ; les CGV d'avant le 19 déc. ne brident jamais.
  const sub = (prix, meta = {}) => ({ items: { data: [{ id: 'si_1', quantity: 1, price: prix }] }, metadata: meta });
  const opts = { prixPro: '', cleSolo: 'vrm_solo_mensuel' };
  const s1 = R.planDeLAbonnement(sub({ id: 'price_s', lookup_key: 'vrm_solo_mensuel' }, { cgv_version: '2026-12-19', vrm_plateforme_solo: 'ebay' }), opts);
  const s0 = R.planDeLAbonnement(sub({ id: 'price_s', lookup_key: 'vrm_solo_mensuel' }, { cgv_version: '2026-12-15', vrm_plateforme_solo: 'ebay' }), opts);
  const sA = R.planDeLAbonnement(sub({ id: 'price_sa', lookup_key: 'vrm_solo_annuel' }, { cgv_version: '2026-12-19', vrm_plateforme_solo: 'vestiaire' }), opts);
  const p1 = R.planDeLAbonnement(sub({ id: 'price_p', lookup_key: 'vrm_toutes_mensuel' }, {}), opts);
  const pA = R.planDeLAbonnement(sub({ id: 'price_pa', lookup_key: 'vrm_toutes_annuel' }, {}), opts);
  const sup = R.planDeLAbonnement({ items: { data: [{ quantity: 1, price: { lookup_key: 'vrm_solo_mensuel' } }, { quantity: 2, price: { lookup_key: 'vrm_compte_sup' } }] }, metadata: { cgv_version: '2026-12-19' } }, opts);
  const faux = R.planDeLAbonnement(sub({ id: 'price_s', lookup_key: 'vrm_solo_mensuel' }, { cgv_version: '2026-12-19', vrm_plateforme_solo: 'souk' }), opts);
  dire(s1.plan === 'solo' && s1.plateforme === 'ebay' && sA.plan === 'solo' && sA.plateforme === 'vestiaire', 'clé `vrm_solo_mensuel` (ou `vrm_solo_annuel`) aux CGV du 19 déc. ⇒ Solo, plateforme lue des métadonnées VRM', JSON.stringify({ s1, sA }));
  dire(s0.plan === null && s0.raison === 'cgv-anterieures', 'Solo souscrit avant les CGV du 19 déc. ⇒ jamais bridé', JSON.stringify(s0));
  // (22 déc.) Un abonnement `vrm_toutes_*` d'avant la grille (CGV < 2026-12-22, ou aucune) valait « toutes » : il garde toutes.
  const p2 = R.planDeLAbonnement(sub({ id: 'price_p', lookup_key: 'vrm_toutes_mensuel' }, { cgv_version: '2026-12-22', vrm_plateforme_solo: 'ebay' }), opts);
  const i1 = R.planDeLAbonnement(sub({ id: 'price_i', lookup_key: 'vrm_illimite_mensuel' }, { cgv_version: '2026-12-22' }), opts);
  dire(p1.plan === 'illimite' && pA.plan === 'illimite' && p2.plan === 'pro' && p2.plateforme === 'ebay' && i1.plan === 'illimite',
    'clé `vrm_toutes_*` d’avant la grille ⇒ 25 € (il garde toutes) ; aux CGV du 22 déc. ⇒ 20 €, sa plateforme ; `vrm_illimite_*` ⇒ 25 €', JSON.stringify({ p1: p1.plan, pA: pA.plan, p2, i1: i1.plan }));
  dire(sup.plan === null && faux.plan === 'solo' && faux.plateforme === null, 'deux articles (ancien supplément) ⇒ pas su ; une plateforme inconnue en métadonnées ⇒ aucune (rien bridé)');
  const T = Date.parse('2026-12-19T10:00:00Z');
  dire(R.prochainChangement(null, T) === null && R.prochainChangement(new Date(T - 31 * 864e5).toISOString(), T) === null && !!R.prochainChangement(new Date(T - 3 * 864e5).toISOString(), T),
    'changer de plateforme : premier choix libre, puis une fois tous les 30 jours');
  // Les prix : une seule source (api/_lib/plan-offres.js) — 20 déc. : Extension 10 €, Une plateforme 15 €, Toutes 20 €.
  // (21 déc., décision finale) Extension 10 €, Tout VRM 20 € ; plus aucune offre à 15 € (ni son prix).
  dire(R.PRIX_EXTENSION_CENTIMES === 999 && R.PRIX_PRO_CENTIMES === 1999 && R.PRIX_ILLIMITE_CENTIMES === 2499 && !('PRIX_SOLO_CENTIMES' in R) && R.PRIX_ANNUEL_CENTIMES && R.PRIX_ANNUEL_CENTIMES.extension === 9999 && R.PRIX_ANNUEL_CENTIMES.pro === 19999 && R.PRIX_ANNUEL_CENTIMES.illimite === 24999 && R.prixRemise(1999, 30) === 1399 && R.prixRemise(999, 30) === 699 && R.prixRemise(2499, 30) === 1749 && R.prixRemise(1999, 10) === 1799 && JSON.stringify(R.OFFRES_VENDUES) === '["gratuit","extension","pro","illimite"]' && JSON.stringify(R.PLANS_PAYANTS) === '["extension","pro","illimite"]',
    '(22 déc., 19 h 45) 999 c, 1999 c, 2499 c ; annuel 9999 / 19999 / 24999 c ; −30 % de 19,99 € = 13,99 € (arrondi comme Stripe) ; plus de prix Solo ; vendues : gratuit, extension, pro, illimite', `${R.PRIX_EXTENSION_CENTIMES} · ${R.PRIX_PRO_CENTIMES} · ${R.PRIX_ILLIMITE_CENTIMES} · ${JSON.stringify(R.OFFRES_VENDUES)}`);
  const rest = ['PRIX_COMPTE_SUP_CENTIMES', 'listeComptesSup', 'compteDefaut', 'compteDefautAutre', 'META_VENDEUR'].filter((k) => k in R);
  dire(rest.length === 0, 'plus aucun supplément par compte ni « compte vendeur » dans la règle', rest.join(', '));
  dire(R.OFFRES && /5 comptes/.test(R.OFFRES.extension.phrase) && /10 annonces rédigées par l’IA par mois, pour tester/.test(R.OFFRES.extension.phrase) /* (23 déc., Julien) les 10 annonces IA offertes, aucune autre IA */ && /le reste de l’IA : à 19,99 €\.$/.test(R.OFFRES.extension.phrase) && /sans quota/.test(R.OFFRES.extension.phrase) && !/tout VRM/i.test(R.OFFRES.extension.phrase) /* « Tout VRM » est le nom de l'offre à 19,99 € */ /* (23 déc., coordinateur) « Tout VRM » est le nom de l'offre à 19,99 € */ && /bots? d’achat/.test(R.OFFRES.pro.phrase) && !/Kops/.test(R.OFFRES.pro.phrase) /* (23 déc., Julien : « tu mets pas Kops en option ») les bots d'achat, jamais le nom Kops */ && /IA/.test(R.OFFRES.pro.phrase) && /comptes illimités/.test(R.OFFRES.pro.phrase) && /Vinted et eBay/.test(R.OFFRES.illimite.phrase) && /1 compte Vinted/.test(R.OFFRES.gratuit.phrase),
    '(22 déc. ; 23 déc.) les phrases : Gratuit 1 compte ; 9,99 € 5 comptes, sans quota, 10 annonces IA offertes, jamais « tout VRM » ; 20 € comptes illimités, IA et bots d’achat (jamais « Kops ») ; 25 € Vinted et eBay', R.OFFRES ? JSON.stringify(R.OFFRES) : 'OFFRES absent');
  // ── (20 déc.) LA GRILLE 10/15/20 + GRATUIT. Julien : « le gratuit c'est bien ; 15 € une plateforme au choix ;
  //    20 € toutes les plateformes » ; l'Extension 10 € « que pour Vinted » (Vestiaire plus tard, une ligne).
  const o2 = { prixPro: '', cleSolo: 'vrm_solo_mensuel' };
  const pd = (cle) => R.planDuPrix && R.planDuPrix({ id: 'price_x', lookup_key: cle }, o2);
  dire(pd('vrm_extension_mensuel') === 'extension' && pd('vrm_extension_annuel') === 'extension' && pd('vrm_solo_mensuel') === 'solo' && pd('vrm_solo_annuel') === 'solo' && pd('vrm_toutes_mensuel') === 'pro' && pd('vrm_toutes_annuel') === 'pro' && pd('vrm_inconnu') === null,
    'clés neuves : vrm_extension_* ⇒ Extension, vrm_solo_* ⇒ Une plateforme, vrm_toutes_* ⇒ Toutes ; inconnue ⇒ pas su');
  dire(pd('vrm_mensuel') === 'solo' && pd('vrm_pro_mensuel') === 'pro' && pd('vrm_pro_annuel') === 'pro',
    'anciennes clés (19 déc.) toujours lues : vrm_mensuel ⇒ Solo, vrm_pro_* ⇒ Pro (un abonné d’avant n’est jamais perdu)');
  const sE = (cgv) => R.planDeLAbonnement({ items: { data: [{ id: 'si', quantity: 1, price: { id: 'p', lookup_key: 'vrm_extension_mensuel' } }] }, metadata: { cgv_version: cgv } }, o2);
  dire(sE('2026-12-20').plan === 'extension' && sE('2026-12-19').plan === null, 'Extension aux CGV du 20 déc. ⇒ Extension ; sous des CGV d’avant ⇒ jamais bridé (pas su)', `${sE('2026-12-20').plan} · ${sE('2026-12-19').plan}`);
  const ext = R.regleVentes({ plan: 'extension' }), gr = R.regleVentes({ plan: 'gratuit' });
  dire(ext.bride === true && ext.plateforme === 'vinted' && gr.bride === true && gr.plateforme === 'vinted' && somme(ext, vinted) === 500 && somme(ext, lbc) === 0,
    'Extension et Gratuit : Vinted seul (ses 50 comptes), aucun des 50 comptes Leboncoin', `${ext.plateforme} · ${somme(ext, vinted)} € · ${somme(ext, lbc)} €`);
  // (24 déc.) Décision de Julien « Oui, ouvre eBay » : l'offre à 9,99 € se prend sur Vinted OU eBay (PLATEFORMES_POUR_TOUS).
  dire(Array.isArray(R.PLATEFORMES_EXTENSION) && R.PLATEFORMES_EXTENSION.join() === 'vinted,ebay', 'la liste de l’Extension est [vinted, ebay] depuis l’ouverture d’eBay (24 déc.) ; Leboncoin et Vestiaire pas avant leur ouverture', String(R.PLATEFORMES_EXTENSION));
  const dG = (sorte, site = 'vinted', o) => R.decisionGeste(gr, site, sorte, o), dE = (sorte, site = 'vinted') => R.decisionGeste(ext, site, sorte);
  dire(dG('republier').ok && dG('republier').quota === 'republication' && dG('favori').quota === 'favori' && dG('offre', 'vinted', { cle: 'accepte:1' }).quota === 'offre' && !dG('achat').ok && dG('bordereau').ok && dG('bordereau').quota === null,
    'Gratuit : republier, favori, une offre acceptée seule passent PAR LEUR QUOTA ; relier un achat non (21 déc.) ; un bordereau n’est jamais refusé');
  dire(!dG('offre').ok && dG('offre').raison === 'plan' && !dG('offre', 'vinted', { cle: 'contre:1' }).ok && !dG('baisse_prix').ok && !dG('auto').ok && !dG('republier', 'leboncoin').ok && dG('republier', 'leboncoin').raison === 'plateforme',
    'Gratuit : autres automatismes (contre-offres, baisses, republication automatique) refusés ; hors Vinted refusé');
  dire(dE('offre').ok && dE('baisse_prix').ok && dE('auto').ok && dE('republier').ok && dE('republier').quota === null && !dE('favori', 'vestiaire').ok && !dE('republier', 'leboncoin').ok,
    'Extension : tous les gestes sur Vinted sans quota (automatismes compris) ; Vestiaire et Leboncoin refusés');
  dire(R.decisionGeste(soloL, 'leboncoin', 'offre').ok && !R.decisionGeste(soloL, 'vinted', 'republier').ok && R.decisionGeste(soloL, 'vinted', 'bordereau').ok && R.decisionGeste(pro, 'ebay', 'auto').ok && R.decisionGeste(null, 'ebay', 'auto').ok && !R.decisionGeste(pro20, 'ebay', 'auto').ok && R.decisionGeste(pro20, 'vinted', 'auto').ok,
    'Une plateforme (Solo, 20 €) : sa plateforme oui, les autres non (sauf un bordereau) ; 25 € et « pas su » : tout');
  const Q = R.QUOTAS_GRATUIT || {};
  dire(Q.republication && Q.republication.plafond === 5 && Q.republication.periode === 'mois' && !Q.achat && Q.offre && Q.offre.plafond === 2 && Q.offre.periode === 'jour' && Q.favori && Q.favori.plafond === 10 && Q.favori.periode === 'mois',
    'quotas du Gratuit (21 déc.) : 5 republications par mois, 2 offres acceptées par jour, 10 messages aux favoris par mois', JSON.stringify(Q));
  const t = Date.parse('2026-12-20T23:30:00Z'); // lundi 21 déc. 00:30 à Paris
  dire(R.periodeQuota('favori', t) === 'M2026-12' && R.periodeQuota('offre', t) === 'D2026-12-21' && R.periodeQuota('republication', Date.parse('2026-12-31T23:30:00Z')) === 'M2027-01',
    'période en heure de Paris : le jour part de minuit, le mois du 1er à minuit (favoris par mois)', `${R.periodeQuota('favori', t)} · ${R.periodeQuota('offre', t)} · ${R.periodeQuota('republication', Date.parse('2026-12-31T23:30:00Z'))}`);
  const dr = (p) => R.droitsDuPlan(p);
  dire(dr('gratuit').app === 'apercu' && dr('gratuit').compta === false && dr('gratuit').export === false && dr('gratuit').comptesVinted === 1 && dr('gratuit').kops === false && dr('gratuit').crm === false && dr('extension').app === 'extension' && R.droitsDuPlan('extension', 'ebay').app === 'ebay' && dr('extension').compta === false && dr('extension').totaux === false && dr('extension').statistiques === false && dr('pro').compta === true && dr('solo').compta === true && dr(null).compta === true && dr('extension').numerosVrm === false && dr('pro').numerosVrm === true && dr('extension').stock === false && dr('pro').stock === true && dr('extension').ia === false && dr('extension').automatismes === true && dr('extension').comptesVinted === 5 && dr('extension').kops === false && dr('extension').crm === false && dr('pro').app === 'complete' && dr('pro').comptesVinted === null && dr('pro').kops === true && dr('pro').crm === true && dr(null).app === 'complete',
    'droits (23 déc. ; 24 déc. : 9,99 € Vinted = l’extension seule, eBay = app restreinte) : Gratuit aperçu, 1 compte ; 9,99 € automatisations, sans N° VRM ni stock, sans totaux, analyses ni compta, sans IA ni CRM ni Kops, 5 comptes ; 19,99 € tout, Kops compris ; ancien solo et pas su ⇒ tout');
  const N0 = Date.parse('2026-12-20T12:00:00Z');
  const es = { plan: 'pro', debut: '2026-12-19T12:00:00Z', fin: '2026-12-22T12:00:00Z' };
  const pe = (x) => R.planEffectif({ maintenant: N0, ...x });
  dire(pe({ proprietaire: true, statut: '' }) === 'illimite' && pe({ obligatoire: true, statut: '' }) === 'gratuit' && pe({ obligatoire: false, statut: '' }) === null && pe({ obligatoire: true, statut: undefined }) === null,
    'plan effectif : propriétaire ⇒ tout ; sans abonnement ⇒ Gratuit (seulement une fois l’abonnement obligatoire) ; pas lu ⇒ pas su, jamais Gratuit sur un hoquet');
  dire(pe({ obligatoire: true, statut: 'active', planAbonnement: 'extension' }) === 'extension' && pe({ obligatoire: true, statut: 'canceled', planAbonnement: 'pro' }) === 'gratuit' && pe({ obligatoire: true, statut: 'active', planAbonnement: null }) === null,
    'abonnement vivant ⇒ son plan ; résilié ⇒ Gratuit à l’instant ; plan illisible d’un abonné ⇒ pas su (rien bridé)');
  // (22 déc., 17 h 53, décision de Julien) L'essai couvre TOUTES les offres payantes (10, 20, 25 €) ; jamais le Gratuit ni l'ancien Solo.
  dire(pe({ obligatoire: true, statut: '', essai: es }) === 'pro' && pe({ obligatoire: true, statut: '', essai: { ...es, fin: '2026-12-20T11:59:00Z' } }) === 'gratuit' && pe({ obligatoire: true, statut: '', essai: { ...es, plan: 'extension' } }) === 'extension' && pe({ obligatoire: true, statut: '', essai: { ...es, plan: 'illimite' } }) === 'illimite' /* (24 déc., Julien : « Toutes les offres ») 24,99 € a son essai */ && pe({ obligatoire: true, statut: '', essai: { ...es, plan: 'solo' } }) === 'gratuit',
    'essai sans carte : 3 jours sur 9,99, 19,99 ou 24,99 € (24 déc.) ; fini ⇒ Gratuit ; jamais sur l’ancien Solo');
  dire(R.apresCoupure(Date.parse('2026-12-01'), '2026-12-10T00:00:00Z') === false && R.apresCoupure(Date.parse('2026-12-15'), '2026-12-10T00:00:00Z') === true && R.apresCoupure(null, '2026-12-10T00:00:00Z') === true && R.apresCoupure(Date.parse('2026-12-15'), null) === null,
    'résilié : avant la fin ⇒ net ; après ⇒ flouté ; date pas sue ⇒ floutée ; fin illisible ⇒ la règle ordinaire');

}

// ── Les mutations (--prouve) : chacune affaiblit la règle ; il faut du rouge ──
const MUTATIONS = [
  // (23 déc., train app 6) 4 mutations ré-ancrées sur la règle actuelle (propriétaire = illimite, une plateforme, favoris au mois,
  // essai sur les 3 offres) : leur texte visé n'existait plus.
  ['Solo : sa propre plateforme bridée', (s) => s.replace('  if (regle.plateforme === plateforme) return false;\n', '')],
  ['Solo Leboncoin : Vinted gardé', (s) => s.replace("if (!regle || regle.bride !== true || !regle.plateforme || regle.plateforme === 'vinted') return false;", 'return false;')],
  ['Kops pas rangé sous Vinted', (s) => s.replace("const SOURCES_VINTED = Object.freeze(['vinted', ...BOTS_ACHAT, 'outil']);", "const SOURCES_VINTED = Object.freeze(['vinted']);")],
  ['achats limités en Solo', (s) => s.replace('export const achatHorsPlan = () => false;', 'export const achatHorsPlan = (r) => !!r && r.bride === true;')],
  ['Solo sans plateforme ⇒ bridé', (s) => s.replace('const bride = plan === PLAN_SOLO && !!p;', 'const bride = plan === PLAN_SOLO;')],
  ['plateforme devinée (Vinted par défaut)', (s) => s.replace('const p = plateformeValide(brut) ? String(brut) : null;', "const p = plateformeValide(brut) ? String(brut) : 'vinted';")],
  ['propriétaire bridé', (s) => s.replace('if (x.proprietaire === true) return Object.freeze({ plan: PLAN_ILLIMITE, plateforme: null, bride: false });', '')],
  ['CGV d’avant bridées', (s) => s.replace("if (plan === PLAN_SOLO && !(String(m.cgv_version || '') >= CGV_PLANS_DEPUIS)) { plan = null; raison = 'cgv-anterieures'; }", '')],
  ['pas su ⇒ Solo', (s) => s.replace('const plan = planValide(x.plan) ? x.plan : null;', 'const plan = planValide(x.plan) ? x.plan : PLAN_SOLO;')],
  ['pseudo pris pour un compte', (s) => s.replace("  return uidValide(uid);\n}", "  return uid != null && String(uid) !== '';\n}")],
  ['Pro par clé ignoré', (s) => s.replace('|| cle === CLE_PRIX_PRO || cle === CLE_PRIX_PRO_ANNUEL ||', '||')],
  ['Extension sur toutes les plateformes', (s) => s.replace('  if (PLANS_UNE_PLATEFORME.includes(plan)) return p === PLATEFORMES_EXTENSION[0];', '  if (PLANS_UNE_PLATEFORME.includes(plan)) return true;')],
  ['Gratuit sans quota', (s) => s.replace("    return q ? Object.freeze({ ok: true, quota: q, raison: null }) : Object.freeze({ ok: false, quota: null, raison: 'plan' });", "    return Object.freeze({ ok: true, quota: null, raison: null });")],
  ['quota de favoris à la semaine', (s) => s.replace("favori: Object.freeze({ plafond: LG.favoris, periode: 'mois' }),", "favori: Object.freeze({ plafond: LG.favoris, periode: 'semaine' }),")],
  ['anciennes clés oubliées', (s) => s.replace("|| ANCIENNES_CLES_PRO.includes(cle)) return PLAN_PRO;", ") return PLAN_PRO;")],
  ['Extension d’avant bridée', (s) => s.replace("  if (plan === PLAN_EXTENSION && !(String(m.cgv_version || '') >= CGV_EXTENSION_DEPUIS)) { plan = null; raison = 'cgv-anterieures'; }\n", '')],
  ['sans abonnement ⇒ Gratuit même pas obligatoire', (s) => s.replace("  return obligatoire === true ? PLAN_GRATUIT : null;", "  return PLAN_GRATUIT;")],
  ['date inconnue montrée nette', (s) => s.replace("  if (!Number.isFinite(t) || t <= 0) return true;", "  if (!Number.isFinite(t) || t <= 0) return false;")],
  ['essai retiré de l’Extension', (s) => s.replace('export const PLANS_ESSAI = Object.freeze([PLAN_EXTENSION, PLAN_PRO, PLAN_ILLIMITE]);', 'export const PLANS_ESSAI = Object.freeze([PLAN_PRO, PLAN_ILLIMITE]);')],
  ['essai retiré de 24,99 €', (s) => s.replace('export const PLANS_ESSAI = Object.freeze([PLAN_EXTENSION, PLAN_PRO, PLAN_ILLIMITE]);', 'export const PLANS_ESSAI = Object.freeze([PLAN_EXTENSION, PLAN_PRO]);')],
  ['30 jours oubliés', (s) => s.replace('return fin > maintenant ? new Date(fin).toISOString() : null;', 'return null;')],
];

(async () => {
  const PROUVE = process.argv.includes('--prouve');
  let R;
  try { R = await import('file://' + path.join(RACINE, 'api', '_lib', 'plan-regle.js')); }
  catch (e) { dit(false, 'api/_lib/plan-regle.js se charge', e.message); console.log(`\n❌ ${ko} rouge(s)`); process.exit(1); }
  console.log('── 1. La règle (50 comptes identiques sur deux plateformes)');
  await essaie('règle', () => controlesRegle(R, dit));

  if (PROUVE) {
    console.log('── Mutations (chacune doit être rouge)');
    const src = lire('api/_lib/plan-regle.js');
    for (const [nom, f] of MUTATIONS) {
      const m = f(src);
      if (m === src) { dit(false, `mutation « ${nom} » applicable`, 'le texte visé a changé'); continue; }
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-mut-'));
      fs.writeFileSync(path.join(dir, 'plan-regle.mjs'), m.replace("from './plan-offres.js'", "from './plan-offres.mjs'"));
      fs.copyFileSync(path.join(RACINE, 'api', '_lib', 'plan-offres.js'), path.join(dir, 'plan-offres.mjs'));
      let rouges = 0;
      try { const RM = await import('file://' + path.join(dir, 'plan-regle.mjs')); await controlesRegle(RM, (c) => { if (!c) rouges++; }); } catch (_) { rouges++; }
      dit(rouges > 0, `mutation « ${nom} » ⇒ rouge`, `${rouges} rouge(s)`);
    }
  }

  console.log('── 2. L’app : la règle suit le serveur');
  await essaie('état app', async () => {
    const mem = {}; global.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
    const E = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'etatAbonnement.js'));
    const P = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'planVentes.js'));
    P.demarrerPlan('uid-banc');
    dit(P.signaturePlan() === 'libre' && !P.venteHorsPlanUid('9'), 'au départ (rien su) : libre');
    let changes = 0; P.suivrePlan(() => changes++);
    E.publierAbonnement({ ok: true, plan: 'solo', plateformeSolo: { id: 'leboncoin' } });
    dit(P.signaturePlan() === 'solo:leboncoin' && P.venteHorsPlanUid('9') && P.venteHorsPlanUid('7') && changes === 1, 'Solo Leboncoin : les ventes Vinted sortent des totaux ; un seul signal de remontage', `${P.signaturePlan()} · ${changes}`);
    E.publierAbonnement(null);
    dit(P.signaturePlan() === 'solo:leboncoin', 'une réponse illisible ne change rien (ni débridé, ni bridé sur un hoquet)');
    dit(String(mem['vrm_plan_regle_uid-banc'] || '').includes('leboncoin'), 'la règle est gardée sur l’appareil (juste dès l’ouverture suivante)');
    E.publierAbonnement({ ok: true, plan: 'solo', plateformeSolo: { id: 'vinted' } });
    dit(P.signaturePlan() === 'solo:vinted' && !P.venteHorsPlanUid('9') && !P.venteHorsPlanUid('7'), 'Solo Vinted : tous ses comptes Vinted comptent');
    E.publierAbonnement({ ok: true, proprietaire: true, plan: 'solo', plateformeSolo: { id: 'leboncoin' } });
    dit(P.signaturePlan() === 'libre' && !P.venteHorsPlanUid('9') && !mem['vrm_plan_regle_uid-banc'], 'propriétaire : libre, rien gardé');
    E.publierAbonnement({ ok: true, plan: 'illimite', plateformeSolo: null });
    dit(P.signaturePlan() === 'libre', 'passer à 25 € rend tout immédiatement (signature libre)');
  });

  console.log('── 3. Le serveur : prix exacts, plateforme choisie par lui');
  const A = '11111111-1111-4111-8111-111111111111', PROP = '99999999-9999-4999-8999-999999999999';
  const B = '22222222-2222-4222-8222-222222222222';   // un nouveau vendeur, sans abonnement (le paiement)
  const JETONS = { 'aa.bb.A': { id: A, email: 'a@exemple.test' }, 'aa.bb.B': { id: B, email: 'b@exemple.test' }, 'aa.bb.P': { id: PROP, email: 'p@exemple.test' } };
  const MOIS = { interval: 'month', interval_count: 1 }, AN = { interval: 'year', interval_count: 1 };
  let abos, stripe, sub, prix, idem;
  const reset = () => {
    abos = { [A]: { statut: 'active', client_stripe: 'cus_A', abonnement_stripe: 'sub_A', fin_periode: null, annule_fin_periode: false } };
    stripe = []; idem = new Map();
    prix = {
      vrm_solo_mensuel: { id: 'price_solo', lookup_key: 'vrm_solo_mensuel', unit_amount: 1500, currency: 'eur', recurring: MOIS, active: true },
      vrm_toutes_mensuel: { id: 'price_pro', lookup_key: 'vrm_toutes_mensuel', unit_amount: 1999, currency: 'eur', recurring: MOIS, active: true },
      vrm_solo_annuel: { id: 'price_solo_an', lookup_key: 'vrm_solo_annuel', unit_amount: 15000, currency: 'eur', recurring: AN, active: true },
      // (21 déc.) l'offre Extension : 10,00 € / mois, 100,00 € / an.
      vrm_extension_mensuel: { id: 'price_ext', lookup_key: 'vrm_extension_mensuel', unit_amount: 999, currency: 'eur', recurring: MOIS, active: true },
      vrm_extension_annuel: { id: 'price_ext_an', lookup_key: 'vrm_extension_annuel', unit_amount: 9999, currency: 'eur', recurring: AN, active: true },
      vrm_toutes_annuel: { id: 'price_pro_an', lookup_key: 'vrm_toutes_annuel', unit_amount: 19999, currency: 'eur', recurring: AN, active: true },
    };
    sub = { id: 'sub_A', status: 'active', customer: 'cus_A', metadata: { owner: A, cgv_version: '2026-12-19' }, items: { data: [{ id: 'si_A', quantity: 1, price: { ...prix.vrm_solo_mensuel } }] } };
  };
  const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
  global.fetch = async (url, opts = {}) => {
    const u = String(url), m = opts.method || 'GET', h = opts.headers || {};
    const jwt = String(h.Authorization || h.authorization || '').replace('Bearer ', '');
    const qui = JETONS[jwt];
    if (u.includes('/auth/v1/user')) return qui ? rep(qui) : rep({ msg: 'invalid' }, 401);
    if (u.includes('/rest/v1/rpc/vrm_acces_pour')) return rep(true);
    if (u.includes('/rest/v1/rpc/vrm_acces')) return qui ? rep({ obligatoire: false, proprietaire: qui.id === PROP, acces: true, lecture: true }) : rep({}, 401);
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
      if (chemin === 'prices') { const q = new URLSearchParams(qs); const k = q.get('lookup_keys[]') || q.get('lookup_keys[0]'); const p = prix[k]; return rep({ data: p ? [p] : [] }); }
      if (chemin.startsWith('prices/')) { const p = Object.values(prix).find((x) => x.id === chemin.slice(7)); return p ? rep(p) : rep({ error: {} }, 404); }
      if (chemin === 'customers' && m === 'POST') return rep({ id: 'cus_B' });
      if (chemin.startsWith('customers')) return rep({ id: 'cus_B', data: [] });
      if (chemin === 'checkout/sessions' && m === 'POST') return rep({ id: 'cs_1', url: 'https://checkout.stripe.com/c/pay/cs_1' });
      if (chemin === 'checkout/sessions') return rep({ data: [], has_more: false });
      if (chemin === 'subscriptions/sub_A') {
        if (m === 'POST') {
          const cle = opts.headers && opts.headers['Idempotency-Key'];
          if (cle && idem.has(cle) && idem.get(cle) !== String(opts.body || '')) return rep({ error: { type: 'idempotency_error' } }, 400);
          if (cle) idem.set(cle, String(opts.body || ''));
          const meta = {}; for (const [k, v] of corps) { const mm = /^metadata\[(.+)\]$/.exec(k); if (mm) meta[mm[1]] = v; }
          sub = { ...sub, metadata: { ...sub.metadata, ...meta } };
          const np = corps.get('items[0][price]');
          if (np) { const p = Object.values(prix).find((x) => x.id === np); if (p) sub.items.data[0].price = { ...p }; }
        }
        return rep(sub);
      }
      if (chemin === 'subscriptions') { const c = new URLSearchParams(qs).get('customer'); return rep({ data: !c || c === sub.customer ? [sub] : [], has_more: false }); }
      return rep({ error: { message: 'inconnu' } }, 404);
    }
    return rep({}, 404);
  };
  const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; r.send = () => r; return r; };
  const req = ({ method = 'GET', mode, headers = {}, corps = null }) => {
    const buf = corps == null ? null : Buffer.from(typeof corps === 'string' ? corps : JSON.stringify(corps), 'utf8');
    return { method, query: { mode }, headers, async *[Symbol.asyncIterator]() { if (buf) yield buf; } };
  };
  const SECRET = 'whsec_banc_plans';
  process.env.STRIPE_WEBHOOK_SECRET = SECRET; process.env.STRIPE_SECRET_KEY = 'sk_test_banc'; process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  delete process.env.STRIPE_PRIX_PRO; delete process.env.STRIPE_PRICE_LOOKUP;
  let compte, mod;
  try { mod = await import('file://' + path.join(RACINE, 'api', 'compte.js')); compte = mod.default; } catch (e) { dit(false, 'api/compte.js se charge', e.message); }
  const appel = async (o) => { const r = faireRes(); await compte(req(o), r); return r; };
  const B_ = { authorization: 'Bearer aa.bb.B' };
  const A_ = { authorization: 'Bearer aa.bb.A' }, P_ = { authorization: 'Bearer aa.bb.P' };
  const postsSub = () => stripe.filter((x) => x.m === 'POST' && x.chemin.startsWith('subscriptions/'));
  const sessions = () => stripe.filter((x) => x.m === 'POST' && x.chemin === 'checkout/sessions');

  if (compte) {
    await essaie('prix', async () => {
      dit(mod.PRIX_CGV && mod.PRIX_CGV.centimes === 1999 && mod.PRIX_PRO_CGV && mod.PRIX_PRO_CGV.centimes === 1999 && mod.PRIX_EXTENSION_CGV && mod.PRIX_EXTENSION_CGV.centimes === 999
        && mod.PRIX_EXTENSION_ANNUEL_CGV && mod.PRIX_EXTENSION_ANNUEL_CGV.centimes === 9999 && mod.PRIX_PRO_ANNUEL_CGV && mod.PRIX_PRO_ANNUEL_CGV.centimes === 19999 && !('PRIX_SOLO_ANNUEL_CGV' in mod),
      '(22 déc., 19 h 45) le serveur compare Stripe à 9,99 € / mois, 19,99 € / mois, 99,99 € / an, 199,99 € / an (référence des CGV = Tout VRM)',
      JSON.stringify([mod.PRIX_CGV, mod.PRIX_PRO_CGV, mod.PRIX_EXTENSION_CGV, mod.PRIX_EXTENSION_ANNUEL_CGV, mod.PRIX_PRO_ANNUEL_CGV].map((p) => p && p.centimes)));
      const t = (c, r) => mod.prixTexte({ centimes: c, devise: 'eur', intervalle: r, nIntervalles: 1 });
      dit(t(1000, 'month') === '10,00 € / mois' && t(2000, 'month') === '20,00 € / mois' && t(10000, 'year') === '100,00 € / an' && t(20000, 'year') === '200,00 € / an',
        'les quatre prix s’écrivent « 10,00 € / mois », « 20,00 € / mois », « 100,00 € / an », « 200,00 € / an »');
      reset();
      let r = await appel({ mode: 'abonnement', headers: A_ });
      const o = (r.corps && r.corps.offres) || {};
      dit(r.code === 200 && r.corps.prixConforme === true && o.pro && o.pro.ouvert === true && o.pro.texte === '19,99 € / mois' && o.extension && o.extension.ouvert === true && o.extension.texte === '9,99 € / mois' && !o.solo,
        'Stripe dit 9,99 € et 19,99 € (clés vrm_extension_mensuel, vrm_toutes_mensuel, SANS STRIPE_PRIX_PRO) : Extension et Tout VRM ouverts, plus d’offre Solo', JSON.stringify({ c: r.corps && r.corps.prixConforme, o }));
      const an = (x) => x && x.ouvert === true;
      dit(an(o.extension && o.extension.annuel) && an(o.pro && o.pro.annuel), 'les deux formules annuelles (99,99 € et 199,99 €) sont ouvertes', JSON.stringify({ e: o.extension && o.extension.annuel, p: o.pro && o.pro.annuel }));
      // (22 déc., 19 h 45) l'ancien prix ROND (10,00 / 20,00 / 100,00 / 200,00 €) n'est plus le bon : offre fermée, « prix différent ».
      for (const [k, faux] of [['vrm_extension_mensuel', 1000], ['vrm_toutes_mensuel', 2000], ['vrm_extension_annuel', 10000], ['vrm_toutes_annuel', 20000]]) {
        reset(); prix[k].unit_amount = faux;
        r = await appel({ mode: 'abonnement', headers: A_ });
        const oo = r.corps.offres || {};
        const ann = (p) => oo[p] && oo[p].annuel;
        const ferme = k === 'vrm_extension_mensuel' ? oo.extension && oo.extension.ouvert === false : k === 'vrm_toutes_mensuel' ? oo.pro && oo.pro.ouvert === false && r.corps.prixConforme === false : k === 'vrm_extension_annuel' ? ann('extension') && ann('extension').ouvert === false : ann('pro') && ann('pro').ouvert === false;
        dit(!!ferme, `Stripe dit encore l’ancien prix à « ${k} » (${(faux / 100).toFixed(2).replace('.', ',')} €) : cette offre reste FERMÉE`);
      }
      reset();
      r = await appel({ method: 'POST', mode: 'checkout', headers: B_, corps: { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true, plan: 'solo', plateforme: 'vinted' } });
      dit(r.code === 400 && sessions().length === 0, '(21 déc.) l’offre « Une plateforme » (solo) ne se vend plus : 400, aucune page de paiement', `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
      reset(); delete prix.vrm_toutes_mensuel;
      r = await appel({ mode: 'abonnement', headers: P_ });
      dit(r.corps.offres && r.corps.offres.pro.ouvert === false && r.corps.offres.pro.raison === 'sans-prix-stripe', 'aucun prix vrm_toutes_mensuel : Pro fermé, le propriétaire lit le geste (créer le prix)', JSON.stringify(r.corps.offres && r.corps.offres.pro));
    });
    await essaie('paiement avec plateforme', async () => {
      reset();
      // Les mentions légales (public/legal/editeur.js) remplies EN MÉMOIRE seulement, le temps du contrôle (jamais écrites).
      const restaurer = await require('./_monde-paiement.cjs').remplirMentions(RACINE);
      try {
      let r = await appel({ method: 'POST', mode: 'checkout', headers: B_, corps: { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true, plan: 'extension' } });
      const cs = sessions().pop();
      dit(r.code === 200 && cs && cs.corps.get('line_items[0][price]') === 'price_ext' && cs.corps.get('subscription_data[metadata][vrm_plateforme_solo]') === 'vinted',
        '(22 déc.) 10 € payé : prix vrm_extension_mensuel, SA plateforme rangée (Vinted sans choix)', cs ? cs.corps.toString().slice(0, 240) : `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
      const n = sessions().length;
      r = await appel({ method: 'POST', mode: 'checkout', headers: B_, corps: { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true, plan: 'solo', plateforme: 'leboncoin' } });
      dit(r.code === 400 && sessions().length === n, '« Une plateforme » demandée : refusée, aucune page de paiement', `HTTP ${r.code}`);
      r = await appel({ method: 'POST', mode: 'checkout', headers: B_, corps: { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true, plan: 'pro' } });
      const cp = sessions().pop();
      dit(r.code === 200 && cp && cp.corps.get('line_items[0][price]') === 'price_pro' && cp.corps.get('subscription_data[metadata][vrm_plateforme_solo]') === 'vinted', '(22 déc.) 20 € payé : prix vrm_toutes_mensuel, SA plateforme rangée (Vinted sans choix)', cp ? cp.corps.toString().slice(0, 240) : `HTTP ${r.code}`);
      } finally { restaurer(); }
    });
    await essaie('route plateforme', async () => {
      reset();
      let r = await appel({ mode: 'abonnement', headers: A_ });
      dit(r.code === 200 && r.corps.plan === 'solo' && r.corps.plateformeSolo === null, 'Solo sans plateforme : « pas choisie » (rien bridé), jamais devinée', JSON.stringify({ plan: r.corps.plan, pf: r.corps.plateformeSolo }));
      r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { plateforme: 'souk' } });
      dit(r.code === 400 && postsSub().length === 0, 'plateforme inconnue : refusée, rien écrit chez Stripe', `HTTP ${r.code}`);
      r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { plateforme: 'vinted' } });
      dit(r.code === 200 && sub.metadata.vrm_plateforme_solo === 'vinted' && !sub.metadata.vrm_plateforme_solo_le && r.corps.plateformeSolo && r.corps.plateformeSolo.id === 'vinted',
        'premier choix (Vinted) : rangé dans SON abonnement Stripe, sans date (il reste libre)', JSON.stringify(r.corps));
      r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { plateforme: 'ebay' } });
      dit(r.code === 200 && sub.metadata.vrm_plateforme_solo === 'ebay' && sub.metadata.vrm_plateforme_solo_avant === 'vinted' && !!sub.metadata.vrm_plateforme_solo_le, 'premier CHANGEMENT (Vinted → eBay) : permis, daté, l’ancienne gardée');
      const n = postsSub().length;
      r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { plateforme: 'vestiaire' } });
      dit(r.code === 429 && postsSub().length === n && /30 jours/.test((r.corps && r.corps.message) || ''), 'un autre changement avant 30 jours : refusé, la date est dite, rien écrit', `HTTP ${r.code}`);
      sub.metadata.vrm_plateforme_solo_le = new Date(Date.now() - 31 * 864e5).toISOString();
      r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { plateforme: 'vestiaire' } });
      dit(r.code === 200 && sub.metadata.vrm_plateforme_solo === 'vestiaire', 'après 30 jours : changé');
      r = await appel({ mode: 'abonnement', headers: A_ });
      dit(r.corps.plateformeSolo && r.corps.plateformeSolo.id === 'vestiaire' && !!r.corps.plateformeSolo.prochainChangement, 'l’app relit la plateforme et le prochain changement possible', JSON.stringify(r.corps.plateformeSolo));
      for (const action of ['ajouter-sup', 'retirer-sup']) {
        const k = postsSub().length;
        r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { action } });
        dit(r.code === 410 && postsSub().length === k, `« ${action} » (l’ancien supplément par compte) : 410, rien chez Stripe, rien prélevé`, `HTTP ${r.code}`);
      }
      r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: P_, corps: { plateforme: 'vinted' } });
      dit(r.code === 409, 'propriétaire : rien à choisir (Pro)');
      reset(); sub.metadata.cgv_version = '2026-12-15';
      r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { plateforme: 'vinted' } });
      dit(r.code === 409 && postsSub().length === 0, 'Solo souscrit avant les CGV du 19 déc. : rien à choisir, jamais bridé', `HTTP ${r.code}`);
    });
    await essaie('changer d’offre', async () => {
      reset();
      let r = await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'pro' } });
      dit(r.code === 400 && postsSub().length === 0, 'sans les CGV cochées : refusé');
      r = await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'pro', cgv: true, plateforme: 'vinted' } });
      // (23 déc., lancement) une MONTÉE : tout de suite, prorata facturé et appliqué seulement s'il est payé (audit-changer-offre).
      const p = postsSub().find((x) => x.corps.get('items[0][price]'));
      dit(r.code === 200 && r.corps.plan === 'pro' && p && p.corps.get('items[0][price]') === 'price_pro' && p.corps.get('proration_behavior') === 'always_invoice',
        'Solo → Pro : le prix de son abonnement change chez Stripe (20,00 €), au prorata payé tout de suite', p ? p.corps.toString().slice(0, 160) : `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
      const k0 = postsSub().length;
      r = await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'solo', cgv: true, plateforme: 'leboncoin' } });
      dit(r.code === 400 && postsSub().length === k0, '(21 déc.) Tout VRM → « Une plateforme » : refusé (offre plus vendue), rien chez Stripe', `HTTP ${r.code}`);
      const k1 = postsSub().filter((x) => x.corps.get('items[0][price]')).length;
      sub.items.data[0].current_period_end = Math.floor(Date.now() / 1000) + 20 * 86400;   // la fin de la période payée
      r = await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'extension', cgv: true, plateforme: 'vinted' } });
      // (23 déc., lancement) une DESCENTE : rien ne change maintenant ; un calendrier Stripe la pose à la fin de la période payée.
      const cal = stripe.find((x) => x.m === 'POST' && x.chemin === 'subscription_schedules' && x.corps.get('from_subscription') === 'sub_A');
      dit(postsSub().filter((x) => x.corps.get('items[0][price]')).length === k1 && sub.items.data[0].price.id === 'price_pro' && !!cal, 'Tout VRM → Extension : rien ne change maintenant, un calendrier Stripe pour la fin de période', `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
    });
    await essaie('webhook', async () => {
      reset();
      const signer = (c) => { const t = Math.floor(Date.now() / 1000); return `t=${t},v1=${crypto.createHmac('sha256', SECRET).update(`${t}.${c}`).digest('hex')}`; };
      const envoyer = async (objet, ts) => { const c = JSON.stringify({ id: 'evt_' + ts, type: 'customer.subscription.updated', created: ts, livemode: false, data: { object: objet } }); return appel({ method: 'POST', mode: 'webhook', headers: { 'stripe-signature': signer(c) }, corps: c }); };
      let r = await envoyer({ ...sub, metadata: { ...sub.metadata, vrm_plateforme_solo: 'ebay', plan: 'pro' } }, 100);
      const l = abos[A] || {};
      dit(r.code === 200 && l.plan === 'solo' && l.comptes_vendeurs && l.comptes_vendeurs.plateforme === 'ebay', 'webhook : plan lu du PRIX (Solo), plateforme rangée dans `comptes_vendeurs` — un « plan: pro » glissé ne décide rien', JSON.stringify({ code: r.code, plan: l.plan, cv: l.comptes_vendeurs }));
      r = await envoyer({ ...sub, items: { data: [{ id: 'si_A', quantity: 1, price: { ...prix.vrm_toutes_mensuel } }] }, metadata: { ...sub.metadata, vrm_plateforme_solo: 'ebay' } }, 200);
      dit(abos[A].plan === 'illimite', '(22 déc.) webhook : prix `vrm_toutes_*` souscrit avant la grille ⇒ 25 € (il garde toutes)', JSON.stringify(abos[A].plan));
      r = await envoyer({ ...sub, items: { data: [{ id: 'si_A', quantity: 1, price: { ...prix.vrm_toutes_mensuel } }] }, metadata: { ...sub.metadata, cgv_version: '2026-12-22', vrm_plateforme_solo: 'ebay' } }, 300);
      dit(abos[A].plan === 'pro' && abos[A].comptes_vendeurs && abos[A].comptes_vendeurs.plateforme === 'ebay', '(22 déc.) webhook : prix 20 € aux CGV du 22 déc. ⇒ 20 €, plateforme eBay rangée', JSON.stringify({ plan: abos[A].plan, cv: abos[A].comptes_vendeurs }));
    });
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-plans-solo-pro : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
