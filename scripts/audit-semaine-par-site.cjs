#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « VENTES DE LA SEMAINE PAR SITE » (Aujourd'hui) — 29 déc., Julien :
//  « Quand j'appuie sur la vente eBay ça me ramène sur Vinted, en plus j'ai même pas vendu sur eBay. »
//  Un jeu INVENTÉ (aucune donnée réelle), compté à la main ici :
//   A. un e-mail eBay rangé « vente » sans n° de commande ni montant (un n° d'objet seul, comme le conseil « pas encore vendu ? »),
//      ou avec un titre seul : PAS une vente sûre ⇒ jamais dans VENDU (`pourVendu` vide), donc jamais « eBay 1 » ;
//      témoin : un vrai avis de vente eBay (n° de commande + net) reste une vente sûre ;
//   B. la case de la semaine : une vente Vinted + une ligne Vinted « à vérifier » (remboursée selon Vinted) + une vente eBay sans
//      montant de la semaine PASSÉE ⇒ Vinted 1, eBay 0 ; une vente eBay sans montant de CETTE semaine compte (une vente reste une vente) ;
//   C. toucher une case ouvre les ventes DE CE SITE : eBay ⇒ l'espace eBay sur Commandes (plus Ventes + un filtre, qui ouvrait Vinted).
//  Usage : node scripts/audit-semaine-par-site.cjs [racine]   (racine : un arbre d'avant, pour le voir ÉCHOUER)
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const R = path.resolve(process.argv[2] || path.join(__dirname, '..'));
let ok = 0, ko = 0;
const t = (nom, cond, detail = '') => { if (cond) { ok++; console.log('✅ ' + nom); } else { ko++; console.log('❌ ' + nom + (detail ? ' — ' + detail : '')); } };
const imp = (f) => import(pathToFileURL(path.join(R, f)).href);

(async () => {
  const VES = await imp('api/_lib/ventes-email-sites.js');
  let PS = {}; try { PS = await imp('src/aujourdhui/parSite.js'); } catch (_) { PS = {}; }
  const LE = await imp('src/liensEcrans.js');
  const NT = await imp('src/navigationTache.js');
  const ES = await imp('src/navigation/espaces.js');

  // Lundi 28 déc. 2026, 00:00 Paris = 27 déc. 23:00 UTC ; « maintenant » : mardi 29 déc. 9 h 38 Paris.
  const maintenant = Date.parse('2026-12-29T08:38:00Z');
  const lundi = Date.parse('2026-12-27T23:00:00Z');
  const ligne = (id, x) => ({ id, site: 'ebay', vente: 'true', issue: 'sure', venduLe: '2026-12-28T11:40:04.000Z', commande: null, annonce: null, titre: null, sujet: null, montant: { net: null, prix: null, total: null }, ev: { vente: '2026-12-28T11:40:04.000Z' }, ...x });

  // ── A. L'e-mail eBay qui n'est pas une vente ──
  const objetSeul = ligne('vente_email_ebay_a100000000001', { annonce: '100000000001' });
  const titreSeul = ligne('vente_email_ebay_a100000000002', { annonce: '100000000002', titre: 'Baskets inventées 42' });
  const vraie = ligne('vente_email_ebay_c10_00000_00001', { commande: '10-00000-00001', titre: 'Baskets inventées 43', montant: { net: { valeur: 40, devise: 'EUR' }, prix: { valeur: 48, devise: 'EUR' }, total: null } });
  const L1 = VES.ventesEmailSites({ sites: VES.SITES_EMAIL, lignes: [objetSeul], ebay: [], maintenant });
  t('A1 eBay : n° d’objet seul, ni commande ni montant ⇒ pas une vente sûre, rien dans VENDU', L1.sures.length === 0 && VES.pourVendu(L1.sures).length === 0, JSON.stringify(L1.sures.map((x) => x.cle)));
  const L2 = VES.ventesEmailSites({ sites: VES.SITES_EMAIL, lignes: [titreSeul], ebay: [], maintenant });
  t('A2 eBay : titre seul, ni commande ni montant ⇒ pas une vente sûre, rien dans VENDU', L2.sures.length === 0 && VES.pourVendu(L2.sures).length === 0, JSON.stringify(L2.sures.map((x) => x.cle)));
  t('A3 …mais montrée « à vérifier », jamais cachée', L1.aConfirmer.length === 1 && L1.aConfirmer[0].aVerifier === true && L2.aConfirmer.length === 1 && L2.aConfirmer[0].aVerifier === true);
  const L3 = VES.ventesEmailSites({ sites: VES.SITES_EMAIL, lignes: [vraie], ebay: [], maintenant });
  t('A4 témoin : un vrai avis de vente eBay (n° de commande + net) reste une vente sûre', L3.sures.length === 1 && VES.pourVendu(L3.sures).length === 1);
  const L4 = VES.ventesEmailSites({ sites: VES.SITES_EMAIL, lignes: [vraie], ebay: [{ orderId: '10-00000-00001', lineItems: [] }], maintenant });
  t('A5 témoin : la même commande lue par eBay ⇒ la ligne e-mail sort (jamais deux ventes)', L4.sures.length === 0);

  // ── B. La case de la semaine ──
  const sms = typeof PS.sansMontantSemaine === 'function' ? PS.sansMontantSemaine : null;
  t('B0 la règle « sans montant de la semaine » existe (src/aujourdhui/parSite.js)', !!sms);
  const nonComptees = [
    { plateforme: 'Vinted', raison: 'à vérifier : remboursée selon Vinted', aVerifier: 'etat-contredit', ts: lundi + 3600e3 },
    { plateforme: 'eBay', raison: 'montant pas lu dans l’e-mail', ts: lundi - 2 * 864e5, email: true },
    { plateforme: 'eBay', raison: 'frais pas lus', ts: null },
  ];
  const sm = sms ? sms(nonComptees, lundi, maintenant) : [];
  const cases = ['vinted', 'vestiaire', 'leboncoin', 'ebay'];
  const res = PS.ventesParSite ? PS.ventesParSite({ cases, semaine: [{ site: 'Vinted', n: 1 }], manque: [], enAttente: false, sansMontant: sm }) : [];
  const n = (cle) => { const x = res.find((r) => r.cle === cle); return x ? x.n : undefined; };
  t('B1 Vinted 1 (la ligne « à vérifier » ne compte pas)', n('vinted') === 1, 'Vinted = ' + n('vinted'));
  t('B2 eBay 0 (sans montant de la semaine passée, sans date : hors de la semaine)', n('ebay') === 0, 'eBay = ' + n('ebay'));
  const sm2 = sms ? sms([...nonComptees, { plateforme: 'eBay', raison: 'frais pas lus', ts: lundi + 864e5 }], lundi, maintenant) : [];
  const res2 = PS.ventesParSite ? PS.ventesParSite({ cases, semaine: [{ site: 'Vinted', n: 1 }], manque: [], enAttente: false, sansMontant: sm2 }) : [];
  t('B3 témoin : une vente eBay PROUVÉE de cette semaine sans montant lu compte (eBay 1)', (res2.find((r) => r.cle === 'ebay') || {}).n === 1);
  t('B4 nonComptees pas su ⇒ null (jamais une liste vide inventée)', sms ? sms(null, lundi, maintenant) === null : false);
  // La chaîne de bout en bout : l'e-mail A1 n'entre pas dans VENDU, donc ni dans les lignes ni dans les ventes sans montant.
  t('B5 de bout en bout : l’e-mail eBay de A1 ne produit aucune entrée VENDU (ni ligne, ni « sans montant »)', VES.pourVendu(VES.ventesEmailSites({ sites: VES.SITES_EMAIL, lignes: [objetSeul, titreSeul], ebay: [], maintenant }).sures).length === 0);
  // Branche.jsx passe par la règle (pas un filtre recopié qui oublierait « à vérifier »).
  const branche = fs.readFileSync(path.join(R, 'src/aujourdhui/Branche.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
  t('B6 Aujourd’hui (Branche.jsx) calcule « sans montant » par sansMontantSemaine', /comptes\.sansMontant\s*=\s*sansMontantSemaine\(/.test(branche));

  // ── C. Toucher une case ──
  const lien = typeof PS.lienVentesSite === 'function' ? PS.lienVentesSite : () => null;
  t('C1 eBay ⇒ ?tab=ventes&site=ebay', lien('ebay') === '?tab=ventes&site=ebay', String(lien('ebay')));
  const vs = LE.vueDuSite('ventes', 'ebay');
  t('C2 …que la coque ouvre sur la vue eBay (plat_ebay, ventes)', !!vs && vs.tab === 'plat_ebay' && vs.sub === 'ventes');
  // la coque passe par `redirigerOnglet` (plat_ebay + ventes ⇒ Ventes · ebay.ventes), puis l'espace se déduit de l'écran.
  const dest = vs ? NT.redirigerOnglet(vs.tab, vs.sub, {}) : null;
  const og = dest ? ES.ongletDeLEcran(dest.tab, dest.sub) : null;
  t('C3 …c’est l’espace eBay, onglet Commandes', !!og && og.site === 'ebay' && og.onglet === 'commandes', JSON.stringify(og));
  t('C4 Vinted ⇒ ?tab=ventes&site=vinted, les ventes Vinted', lien('vinted') === '?tab=ventes&site=vinted' && NT.estTacheSite('ventes') && NT.siteDeTache('ventes', 'vinted') === 'vinted');
  t('C5 Leboncoin, Vestiaire ⇒ leur vue', ['leboncoin', 'vestiaire'].every((s) => { const v = LE.vueDuSite('ventes', s); return lien(s) === '?tab=ventes&site=' + s && v && v.tab === 'plat_' + s; }));
  const v4 = fs.readFileSync(path.join(R, 'src/natif/ecrans/AujourdhuiV4Plus.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const m = /const versVentesSite = \(cle\) => \{([\s\S]*?)\n  \};/.exec(v4) || /const versVentesSite = \(cle\) => \{([^\n]*)\};/.exec(v4);
  const corps = m ? m[1] : '';
  // (29 déc., coutures-aujourdhui) le chemin est partagé (`allerVentesSite`, src/aujourdhui/parSite.js) avec les vignettes des ventes et
  // les rangées de comptes : la case l'appelle, et le chemin partagé ouvre le lien du site (vrm:aller + lienVentesSite).
  const ps = fs.readFileSync(path.join(R, 'src/aujourdhui/parSite.js'), 'utf8').replace(/\/\/[^\n]*/g, '');
  const ma = /export function allerVentesSite\([^)]*\)[^{]*\{([\s\S]*?)\n\}/.exec(ps);
  const corpsA = ma ? ma[1] : '';
  const parChemin = /allerVentesSite\(cle\b/.test(corps) && /lienVentesSite\(cle\)/.test(corpsA) && /'vrm:aller'/.test(corpsA) && !/onVentes|choisirPlateformeDe/.test(corpsA);
  const direct = /lienVentesSite\(cle\)/.test(corps) && /'vrm:aller'/.test(corps);
  t('C6 la case ouvre le lien du site (vrm:aller + lienVentesSite), jamais « Ventes » de tous les sites', (parChemin || direct) && !/onVentes/.test(corps) && !/choisirPlateformeDe/.test(corps), corps.slice(0, 200));
  // C7 le chemin partagé, EXÉCUTÉ : eBay ⇒ le lien eBay ; un site fermé ⇒ son écran Bientôt ; un nom inconnu ⇒ rien.
  if (typeof PS.allerVentesSite === 'function') {
    const envoyes = []; const avant = global.window; global.window = { dispatchEvent: (e) => envoyes.push(e.detail) };
    if (typeof global.CustomEvent !== 'function') global.CustomEvent = class { constructor(n, o) { this.type = n; this.detail = o && o.detail; } };
    const navs = [];
    PS.allerVentesSite('ebay', { onNav: (x) => navs.push(x), estBientot: () => false });
    PS.allerVentesSite('vestiaire', { onNav: (x) => navs.push(x), estBientot: (c) => c === 'vestiaire' });
    const r3 = PS.allerVentesSite('Inconnu', { onNav: (x) => navs.push(x) });
    global.window = avant;
    t('C7 allerVentesSite : eBay ⇒ ?tab=ventes&site=ebay ; fermé ⇒ espace_<site> ; inconnu ⇒ rien', envoyes.length === 1 && envoyes[0] === '?tab=ventes&site=ebay' && navs.join() === 'espace_vestiaire' && r3 === false, JSON.stringify({ envoyes, navs }));
    t('C8 cleDeSite : « eBay » ⇒ ebay, « Vinted » ⇒ vinted, inconnu ⇒ null', PS.cleDeSite('eBay') === 'ebay' && PS.cleDeSite('Vinted') === 'vinted' && PS.cleDeSite('Leboncoin') === 'leboncoin' && PS.cleDeSite('Vestiaire') === 'vestiaire' && PS.cleDeSite('Depop') === null);
  }

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
