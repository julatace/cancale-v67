#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-ext-paiement — SON COMPTE, SES OFFRES, SON PAIEMENT DANS L'EXTENSION ; AUCUN eBay CHEZ UN CLIENT (23 déc.)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Julien (23 déc., 16 h 05) : « tout doit pouvoir se faire directement depuis l'extension pour les abonnements à 9,99 :
//  le paiement, absolument tout » ; « l'extension ne va pas dans eBay, c'est l'application qui va dans eBay ».
//  Exécute le VRAI background.js (scripts/_fond-vm.cjs) et lit le vrai panneau :
//   A. la grille est LUE du serveur (`mode=abonnement`) : prix tels que Stripe les écrit, offre fermée ⇒ « Bientôt » (ouvert
//      false, aucun prix inventé) ; pas connecté ⇒ « crée ton compte » et aucune requête ;
//   B. payer : sans SES deux cases rien ne part ; avec elles, `mode=checkout` au nom de SA session, puis l'onglet s'ouvre
//      sur checkout.stripe.com SEULEMENT (une autre adresse rendue ⇒ aucun onglet) ;
//   C. le retour (`abonnement=merci`) relit les droits jusqu'au plan payé ⇒ « débloqué » ; un autre compte VRM ⇒ rien ;
//      « annulé » ⇒ dit, rien relu ; le portail (monter, descendre, résilier) : billing.stripe.com seul, droits relus au retour ;
//   D. l'essai sans carte : SON 2e toucher (confirmé) seul ; le code de parrainage passe par la route de l'app ;
//   E. 9,99 € (Extension) : Kops et Leboncoin/Vestiaire restent fermés (la porte est le SERVEUR) ; les offres se lisent même
//      d'un onglet hors offre (c'est là qu'on paie) ;
//   F. le panneau : chaque bouton d'offre ouvre la feuille ; les prix des propositions sont lus (aucune copie) ;
//   G. AUCUN eBay visible : textes du panneau, de l'accueil, de la ligne d'offre ; ni carte, ni
//      ligne d'offre, ni robot injectés sur eBay.
//  --prouve : chaque garde affaiblie dans une copie de l'extension ⇒ au moins un rouge.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = path.join(__dirname, '..');
const EXT0 = path.join(R, 'vinted-sync-extension');
const EXT = (() => { const i = process.argv.indexOf('--ext'); return i > 0 ? path.resolve(process.argv[i + 1]) : EXT0; })();
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');

const MUTATIONS = {
  'changer-sans-les-cases': ['background.js', "if (confirme && (msg.cgv !== true || msg.accesImmediat !== true)) return { ok: false, code: 'cases' };", ''],
  'montant-pas-lu-confirmable': ['background.js', "!ENTIER_CENT(a.aujourdhui)) return false;", "false) return false;"],
  'reponse-perdue-dite-ratee': ['background.js', "if (confirme && !r.status) return { ok: false, code: 'inconnu' };", ''],
  'cases-pas-exigees': ['background.js', "    if (msg.cgv !== true || msg.accesImmediat !== true || msg.risques !== true) return { ok: false, code: 'cases' };\n", ''],
  'stripe-url-libre': ['background.js', "if (!r.ok || !RE_CHECKOUT_STRIPE.test(url)) return", "if (!r.ok || !url) return"],
  'portail-url-libre': ['background.js', "if (!r.ok || !RE_PORTAIL_STRIPE.test(url)) return", "if (!r.ok || !url) return"],
  'retour-autre-compte': ['background.js', "  if (!s || String(s.user_id || '') !== String(enCours.owner || '')) return null;\n  try { await chrome.storage.local.remove(PAIEMENT_EN_COURS); }", "  try { await chrome.storage.local.remove(PAIEMENT_EN_COURS); }"],
  'retour-pas-relu': ['background.js', "  const etat = enCours.plan && vu === enCours.plan ? 'debloque' : 'en-cours';", "  const etat = 'debloque';"],
  'portail-pas-relu': ['background.js', "  if (portailFini) { await oublierOffrePanneau(); await offrePanneau({ frais: true }).catch(() => null); return 'portail'; }", "  if (portailFini) return 'portail';"],
  'essai-sans-confirme': ['background.js', "    if (msg.confirme !== true) return { ok: false, code: 'confirme' };\n", ''],
  'offres-bloquees-hors-offre': ['background.js', "    if (msg && msg.from === 'vrm-badge' && msg.action === 'offresCompte') return brut(msg, sender, sendResponse);\n", ''],
  'prix-invente': ['background.js', "texte: x.ouvert === true && typeof x.texte === 'string' ? x.texte : null,", "texte: typeof x.texte === 'string' ? x.texte : '9,99 € / mois',"],
  'panneau-lien-externe': ['vrm-badge.js', "    ev.preventDefault(); ev.stopPropagation();\n    ouvrirOffres8(", "    return;\n    ouvrirOffres8("],
  'prix-recopie': ['vrm-badge.js', "const prixUp6 = (cible) => { const o = offreE(); const t = o && o.prix && typeof o.prix[cible] === 'string' ? o.prix[cible] : ''; return t; };", "const PRIX_OFFRES6 = { extension: 10, pro: 20 }; const prixUp6 = (cible) => PRIX_OFFRES6[cible] + ' €';"],
  'ebay-texte-panneau': ['vrm-ui.js', 'of8_b_bientot: { fr: "Leboncoin et Vestiaire : arrive bientôt"', 'of8_b_bientot: { fr: "Leboncoin, Vestiaire et eBay"'],
  'ebay-ligne-accueil': ['vrm-accueil.js', "  const SITES = { vinted: 'Vinted',", "  const MOTS_EB = { ebay: { fr: 'eBay : dans VRM' } };\n  const SITES = { vinted: 'Vinted',"],
  'ebay-hote-obligatoire': ['manifest.json', '    "https://vrm.center/*",\n', '    "https://vrm.center/*",\n    "https://*.ebay.fr/*",\n'],
  'ebay-sans-porte-etiquette': ['background.js', "  if ((await ebayAutorise()) !== true) return Object.assign({ accepte: false, rienParti: true }, REFUS_EBAY);   // (23 déc.) l'autorisation eBay d'abord\n  if (!ETIQ_EBAY_DOMAINES", "  if (!ETIQ_EBAY_DOMAINES"],
  'ebay-sans-porte-empreinte': ['background.js', "  if ((await ebayAutorise()) !== true) return { ok: false, code: REFUS_EBAY.code, raison: REFUS_EBAY.raison };", ""],
  'ebay-injecte-sans-droit': ['background.js', "  if ((await ebayAutorise()) !== true) return false;\n  try { await chrome.scripting.executeScript({ target: { tabId }, files: ['vrm-ui.js', 'ebay.js'] });", "  try { await chrome.scripting.executeScript({ target: { tabId }, files: ['vrm-ui.js', 'ebay.js'] });"],
  'app-ebay-sans-porte': ['@src/App.jsx', "  if (cap === 'publication-ebay' && etatAutorisationEbay({ sait: extSait('ebayoptionnel'), etat: __vmrEtat }) === 'absente') return { code: CODE_AUTORISATION_EBAY, texte: tr('ebayAut.raison') };\n", ''],
  'app-ebay-oui-par-defaut': ['@src/autorisationEbay.js', "return v === true ? 'ok' : v === false ? 'absente' : 'pas-su';", "return v === false ? 'absente' : 'ok';"],
  'ebay-carte-injectee': ['manifest.json', '        "https://*.vinted.hr/*"\n      ],\n      "js": [\n        "vrm-ui.js",\n        "vrm-mots.js",\n        "vrm-publier.js",', '        "https://*.vinted.hr/*",\n        "https://*.ebay.fr/*"\n      ],\n      "js": [\n        "vrm-ui.js",\n        "vrm-mots.js",\n        "vrm-publier.js",'],   // (28 déc., `panneaudemande` : vrm-depot.js est injecté à la demande, le bloc commence par vrm-publier.js) (23 déc., 5.793) le bloc du panneau est Vinted seul (Leboncoin, Vestiaire : enregistrés à la demande)
};
if (process.argv.includes('--prouve')) {
  const dir0 = fs.mkdtempSync(path.join(os.tmpdir(), 'paiement-'));
  let rouges = 0, n = 0;
  for (const [nom, [fichier, a, b]] of Object.entries(MUTATIONS)) {
    n++;
    // `@src/…` : une mutation de l'APP (copie de src/ entière, AUDIT_SRC_APP la désigne).
    if (fichier.startsWith('@src/')) {
      const rel = fichier.slice(5), SRC0 = path.join(R, 'src');
      const s0 = fs.readFileSync(path.join(SRC0, rel), 'utf8');
      if (!s0.includes(a)) { console.log(`❌ ${nom} : motif introuvable dans ${fichier}`); continue; }
      const dir = path.join(dir0, nom); fs.cpSync(SRC0, dir, { recursive: true });
      fs.writeFileSync(path.join(dir, rel), s0.replace(a, b));
      const r = cp.spawnSync(process.execPath, [__filename], { encoding: 'utf8', timeout: 240000, env: Object.assign({}, process.env, { AUDIT_SRC_APP: dir }) });
      const rouge = r.status !== 0; if (rouge) rouges++;
      console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}${rouge ? '  — ' + ((r.stdout.match(/❌ [^\n]*/) || [''])[0]).slice(0, 140) : ''}`);
      continue;
    }
    const src = fs.readFileSync(path.join(EXT0, fichier), 'utf8');
    if (!src.includes(a)) { console.log(`❌ ${nom} : motif introuvable dans ${fichier}`); continue; }
    const dir = path.join(dir0, nom); fs.mkdirSync(dir);
    for (const f of fs.readdirSync(EXT0)) if (f !== fichier) fs.symlinkSync(path.join(EXT0, f), path.join(dir, f));
    fs.writeFileSync(path.join(dir, fichier), src.replace(a, b));
    const r = cp.spawnSync(process.execPath, [__filename, '--ext', dir], { encoding: 'utf8', timeout: 240000 });
    const rouge = r.status !== 0;
    if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}${rouge ? '  — ' + ((r.stdout.match(/❌ [^\n]*/) || [''])[0]).slice(0, 140) : ''}`);
  }
  fs.rmSync(dir0, { recursive: true, force: true });
  console.log(`\n${rouges === n ? '✅' : '❌'} ${rouges}/${n} mutations rouges`);
  process.exit(rouges === n ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const { faireFond } = require('./_fond-vm.cjs');
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/', frameId: 0 };
const ONGLET_LBC = { tab: { id: 9, url: 'https://www.leboncoin.fr/' }, url: 'https://www.leboncoin.fr/', frameId: 0 };
const LIMITES = { gratuit: { comptesVinted: 1, republications: 5, favoris: 10 }, extension: { comptesVinted: 5, republications: null, favoris: null }, pro: { comptesVinted: null }, illimite: { comptesVinted: null } };
// La forme RÉELLE de GET /api/compte?mode=abonnement (api/compte.js `abonnement`) — seulement les champs lus par l'extension.
function abonnement(plan, extra = {}) {
  const droits = { gratuit: { plateformes: ['vinted'], kops: false }, extension: { plateformes: ['vinted'], kops: false }, pro: { plateformes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'], kops: true } }[plan] || { plateformes: ['vinted'], kops: false };
  return Object.assign({ ok: true, plan, actif: plan !== 'gratuit', statut: plan === 'gratuit' ? null : 'active', peutGerer: plan !== 'gratuit', proprietaire: false, configure: true, mentionsCompletes: true, prixConforme: true,
    obligatoire: true, essaiDispo: plan === 'gratuit', essaiJours: 3, essaiServeur: null, finPeriode: null, annuleFinPeriode: false, lancement: { places: 100, restantes: 37, pourcent: 30 },
    droits, quotas: plan === 'gratuit' ? { republication: { plafond: 5, utilise: 1 }, favori: { plafond: 10, utilise: 0 }, offre: { plafond: 2, utilise: 0 } } : null, comptesVinted: null, limites: LIMITES,
    offres: { extension: { ouvert: true, texte: '9,99 € / mois', annuel: { ouvert: true, texte: '99,90 € / an', moisOfferts: 2 } }, pro: { ouvert: true, texte: '19,99 € / mois', annuel: { ouvert: false, texte: null } }, illimite: { ouvert: false, texte: null, annuel: { ouvert: false, texte: null } } } }, extra);
}
// Un faux VRM : le plan courant (`etat.plan`) change quand le « webhook » est passé (`etat.payeApres` lectures).
function fauxVrm(etat) {
  return async (e) => {
    if (e.mode === 'abonnement') { etat.lectures = (etat.lectures || 0) + 1; if (etat.payeApres && etat.lectures > etat.payeApres) etat.plan = etat.planPaye; return { status: 200, body: abonnement(etat.plan) }; }
    if (e.mode === 'checkout') return { status: 200, body: { url: etat.urlCheckout || 'https://checkout.stripe.com/c/pay/cs_test_banc#fid' } };
    if (e.mode === 'portail') return { status: 200, body: { url: etat.urlPortail || 'https://billing.stripe.com/p/session/test_banc' } };
    if (e.mode === 'essai-sans-carte') { etat.plan = 'pro'; return { status: 200, body: { ok: true } }; }
    if (e.mode === 'changer-plan') { (etat.chg = etat.chg || []).push(e.corps || {}); const x = etat.fileChg && etat.fileChg.shift(); if (x === 'coupe') throw new Error('reseau'); return x || { status: 200, body: { ok: true } }; }
    if (e.mode === 'parrainage') return { status: 200, body: { ok: true } };
    if (e.mode === 'permis') {
      const c = e.corps || {};
      if (etat.plan === 'pro') return { status: 200, body: { ok: true, plan: 'pro' } };
      if (c.sorte === 'kops') return { status: 403, body: { ok: false, plan: etat.plan, raison: 'kops' } };
      if (c.sorte === 'plateforme') return { status: 403, body: { ok: false, plan: etat.plan, raison: 'plateforme' } };
      return { status: 200, body: { ok: true, plan: etat.plan } };
    }
    return null;
  };
}
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const src = path.join(EXT, 'background.js');
  // ── A. LA GRILLE, LUE ──────────────────────────────────────────────────────────────────────────────────────────────
  {
    const etat = { plan: 'gratuit' };
    const f = faireFond({ src, connecte: '111', vrm: fauxVrm(etat) });
    const r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'lire' }, ONGLET);
    const g = r && r.grille;
    dit(r && r.ok && r.connecte === true && r.plan === 'gratuit', 'A1 les offres se lisent par le fond (GET mode=abonnement, SA session)', JSON.stringify(r).slice(0, 300));
    const appel = f.j.vrmApi.find((x) => x.mode === 'abonnement');
    dit(!!appel && /^Bearer /.test(String(appel.headers.Authorization || '')) && appel.methode === 'GET', 'A1 au nom de SA session (Authorization Bearer)');
    dit(!!g && g.extension.texte === '9,99 € / mois' && g.pro.texte === '19,99 € / mois' && g.extension.annuel.texte === '99,90 € / an', 'A2 les prix sont CEUX du serveur, tels quels (9,99 / 19,99, annuel)', JSON.stringify(g));
    dit(!!g && g.illimite.ouvert === false && g.illimite.texte === null, 'A3 une offre au prix pas posé (Illimité) : fermée, aucun prix inventé ⇒ « Bientôt »', JSON.stringify(g && g.illimite));
    dit(!!g && g.gratuit.limites && g.gratuit.limites.republications === 5 && g.extension.limites.comptesVinted === 5, 'A4 les limites de chaque offre viennent du serveur (`limites`)');
    dit(r.paiementOuvert === true && r.essaiDispo === true && r.lancement && r.lancement.restantes === 37, 'A5 paiement ouvert, essai, lancement : lus du serveur');
    const f0 = faireFond({ src, connecte: '111', store: { __sansSession: true }, vrm: fauxVrm(etat) });
    const r0 = await f0.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'lire' }, ONGLET);
    dit(r0 && r0.ok && r0.connecte === false && !f0.j.vrmApi.some((x) => x.mode === 'abonnement'), 'A6 pas connecté à VRM ⇒ « crée ton compte », aucune requête', JSON.stringify(r0));
  }
  // ── B. PAYER ──────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const etat = { plan: 'gratuit' };
    const f = faireFond({ src, connecte: '111', vrm: fauxVrm(etat), ongletsVrais: true });
    const avant = f.j.vrmApi.length;
    let r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'payer', plan: 'extension', cgv: true }, ONGLET);
    dit(r && r.ok === false && r.code === 'cases' && !f.j.vrmApi.slice(avant).some((x) => x.mode === 'checkout'), 'B1 sans SES deux cases (CGV + accès immédiat) : rien ne part', JSON.stringify(r));
    r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'payer', plan: 'ebay', cgv: true, accesImmediat: true, risques: true }, ONGLET);
    dit(r && r.ok === false && r.code === 'plan', 'B2 une offre inconnue : refusée avant tout appel');
    const nOnglets = (await f.ctx.chrome.tabs.query({})).length;
    r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'payer', plan: 'extension', intervalle: 'mensuel', cgv: true, accesImmediat: true, risques: true }, ONGLET);
    const co = f.j.vrmApi.find((x) => x.mode === 'checkout');
    dit(r && r.ok === true && !!co && co.methode === 'POST' && co.corps && co.corps.plan === 'extension' && co.corps.cgv === true && co.corps.accesImmediat === true && co.corps.intervalle === 'mensuel',
      'B3 SES cases cochées ⇒ POST mode=checkout (plan, rythme, cgv, accès immédiat) : le SERVEUR crée la session Stripe', JSON.stringify({ r, co: co && co.corps }));
    const ong = await f.ctx.chrome.tabs.query({});
    dit(ong.length === nOnglets + 1 && /^https:\/\/checkout\.stripe\.com\//.test(ong[ong.length - 1].url), 'B4 la page de paiement Stripe s’ouvre dans un onglet', JSON.stringify(ong.map((x) => x.url)));
    etat.urlCheckout = 'https://pirate.example/pay';
    const n2 = (await f.ctx.chrome.tabs.query({})).length;
    r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'payer', plan: 'pro', cgv: true, accesImmediat: true, risques: true }, ONGLET);
    dit(r && r.ok === false && (await f.ctx.chrome.tabs.query({})).length === n2, 'B5 une adresse rendue qui n’est pas checkout.stripe.com : aucun onglet', JSON.stringify(r));
  }
  // ── C. LE RETOUR ──────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const etat = { plan: 'gratuit', planPaye: 'extension' };
    const f = faireFond({ src, connecte: '111', vrm: fauxVrm(etat), ongletsVrais: true });
    f.ctx.PAIEMENT_RELIRE_MS = 5;
    await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'payer', plan: 'extension', cgv: true, accesImmediat: true, risques: true }, ONGLET);
    etat.lectures = 0; etat.payeApres = 2;   // le webhook de Stripe arrive après deux lectures
    const etatRetour = await f.ctx.paiementRetour('https://vrm.center/?tab=settings&vue=abonnement&abonnement=merci');
    const lu = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'retour' }, ONGLET);
    dit(etatRetour === 'debloque' && lu && lu.retour && lu.retour.etat === 'debloque' && lu.retour.vu === 'extension' && etat.lectures >= 3, 'C1 retour de Stripe : les droits sont relus jusqu’au plan payé ⇒ « débloqué : Extension »', JSON.stringify({ etatRetour, lu, n: etat.lectures }));
    const o = await f.ctx.offrePanneau({});
    dit(o && o.etat === 'lu' && o.plan === 'extension', 'C2 le panneau s’ouvre sur ce qui vient d’être débloqué (SON offre relue)', JSON.stringify(o).slice(0, 200));
    // Le webhook n'arrive pas (le plan relu reste Gratuit) : jamais « débloqué », seulement « en cours ».
    const etatL = { plan: 'gratuit', planPaye: 'extension', payeApres: 1e9 };
    const fL = faireFond({ src, connecte: '111', vrm: fauxVrm(etatL), ongletsVrais: true });
    fL.ctx.PAIEMENT_RELIRE_MS = 1;
    await fL.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'payer', plan: 'extension', cgv: true, accesImmediat: true, risques: true }, ONGLET);
    const rL = await fL.ctx.paiementRetour('https://vrm.center/?abonnement=merci');
    dit(rL === 'en-cours', 'C1 le plan payé n’est pas encore relu : « paiement reçu, ton offre arrive », jamais « débloqué »', rL);
    // Un autre compte VRM sur ce navigateur pendant le paiement ⇒ rien.
    const etat2 = { plan: 'gratuit', planPaye: 'extension', payeApres: 0 };
    const f2 = faireFond({ src, connecte: '111', vrm: fauxVrm(etat2), ongletsVrais: true });
    await f2.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'payer', plan: 'extension', cgv: true, accesImmediat: true, risques: true }, ONGLET);
    f2.store.vrmSession = Object.assign({}, f2.store.vrmSession, { user_id: 'autre-compte' });
    require('vm').runInContext('VRM_SESSION = null;', f2.ctx);   // le compte VRM a changé (la session est relue du stockage)
    const r2 = await f2.ctx.paiementRetour('https://vrm.center/?abonnement=merci');
    dit(r2 === null && !(f2.store.vrmPaiementRetour), 'C3 un autre compte VRM au retour : rien n’est relu ni annoncé', JSON.stringify({ r2, s: f2.store.vrmPaiementRetour }));
    // Annulé.
    const etat3 = { plan: 'gratuit' };
    const f3 = faireFond({ src, connecte: '111', vrm: fauxVrm(etat3), ongletsVrais: true });
    await f3.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'payer', plan: 'pro', cgv: true, accesImmediat: true, risques: true }, ONGLET);
    const r3 = await f3.ctx.paiementRetour('https://vrm.center/?tab=settings&vue=abonnement&abonnement=annule');
    const l3 = await f3.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'retour' }, ONGLET);
    dit(r3 === 'annule' && l3.retour && l3.retour.etat === 'annule', 'C4 paiement annulé : dit (« rien n’a été prélevé »)');
    // Sans paiement lancé d'ici : la page de VRM ne déclenche rien.
    const f4 = faireFond({ src, connecte: '111', vrm: fauxVrm({ plan: 'gratuit' }) });
    dit(await f4.ctx.paiementRetour('https://vrm.center/?abonnement=merci') === null, 'C5 aucun paiement lancé depuis l’extension ⇒ la page de retour ne déclenche rien');
    // Le portail : monter / descendre / résilier, puis droits relus au retour.
    const etat5 = { plan: 'pro' };
    const f5 = faireFond({ src, connecte: '111', vrm: fauxVrm(etat5), ongletsVrais: true });
    let r5 = await f5.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'gerer' }, ONGLET);
    const ong5 = await f5.ctx.chrome.tabs.query({});
    dit(r5 && r5.ok && /^https:\/\/billing\.stripe\.com\//.test(ong5[ong5.length - 1].url) && f5.j.vrmApi.some((x) => x.mode === 'portail' && x.methode === 'POST'), 'C6 « Gérer mon abonnement » : le portail Stripe (POST mode=portail) dans un onglet', JSON.stringify(r5));
    await f5.ctx.offrePanneau({ frais: true });
    etat5.plan = 'extension';   // il est descendu à 9,99 € dans le portail
    await f5.ctx.paiementRetour('https://vrm.center/?tab=settings&vue=abonnement');
    const o5 = await f5.ctx.offrePanneau({});
    dit(o5 && o5.plan === 'extension' && o5.droits && o5.droits.kops === false, 'C7 retour du portail (il est descendu) : les droits sont relus, Kops se referme', JSON.stringify(o5).slice(0, 200));
    etat5.urlPortail = 'https://pirate.example/';
    const n5 = (await f5.ctx.chrome.tabs.query({})).length;
    r5 = await f5.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'gerer' }, ONGLET);
    dit(r5 && r5.ok === false && (await f5.ctx.chrome.tabs.query({})).length === n5, 'C8 une adresse de portail qui n’est pas billing.stripe.com : aucun onglet');
  }
  // ── D. ESSAI, PARRAINAGE ─────────────────────────────────────────────────────────────────────────────────────────
  {
    const etat = { plan: 'gratuit' };
    const f = faireFond({ src, connecte: '111', vrm: fauxVrm(etat) });
    let r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'essai', plan: 'pro' }, ONGLET);
    dit(r && r.ok === false && !f.j.vrmApi.some((x) => x.mode === 'essai-sans-carte'), 'D1 l’essai sans carte : jamais sans SON 2e toucher (confirmé)');
    r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'essai', plan: 'pro', confirme: true }, ONGLET);
    dit(r && r.ok && r.plan === 'pro' && f.j.vrmApi.some((x) => x.mode === 'essai-sans-carte' && x.corps && x.corps.plan === 'pro'), 'D2 confirmé ⇒ POST mode=essai-sans-carte ; l’offre relue s’ouvre (Tout VRM)', JSON.stringify(r));
    r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'parrain', code: 'JULIEN20' }, ONGLET);
    const pa = f.j.vrmApi.find((x) => x.mode === 'parrainage');
    dit(r && r.ok && pa && pa.corps && pa.corps.action === 'rattacher' && pa.corps.code === 'JULIEN20', 'D3 le code de parrainage passe par la route de l’app (rattacher)');
    r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'parrain', code: '<script>' }, ONGLET);
    dit(r && r.ok === false && r.code === 'forme', 'D4 un code mal formé : refusé sans appel');
  }
  // ── E. 9,99 € SANS LES FONCTIONS DE 19,99 € ────────────────────────────────────────────────────────────────────────
  {
    const etat = { plan: 'extension' };
    const f = faireFond({ src, connecte: '111', vrm: fauxVrm(etat) });
    const t = await f.ctx.tiersDansOffreLu();
    dit(t && t.etat === 'non', 'E1 à 9,99 € (Extension) : Kops reste fermé (décidé par le serveur)', JSON.stringify(t));
    const p = await f.ctx.plateformeDansOffre('leboncoin');
    dit(p && p.ok === false && p.raison === 'offre', 'E2 à 9,99 € : Leboncoin et Vestiaire restent fermés', JSON.stringify(p));
    const r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'lire' }, Object.assign({ id: f.ctx.chrome.runtime.id }, ONGLET_LBC));
    const bloque = await f.envoyer({ from: 'vrm-badge', action: 'listes' }, Object.assign({ id: f.ctx.chrome.runtime.id }, ONGLET_LBC));
    dit(bloque && bloque.code === 'offre-plateforme', 'E3 (témoin) le même onglet hors offre : les autres messages restent fermés', JSON.stringify(bloque).slice(0, 160));
    dit(r && r.ok === true && r.grille, 'E3 d’un onglet hors offre (Leboncoin), les offres se lisent quand même : c’est là qu’on paie', JSON.stringify(r).slice(0, 160));
    const etat2 = { plan: 'pro' };
    const f2 = faireFond({ src, connecte: '111', vrm: fauxVrm(etat2) });
    const t2 = await f2.ctx.tiersDansOffreLu();
    dit(t2 && t2.etat === 'oui', 'E4 à 19,99 € (Tout VRM) : Kops ouvert');
  }
  // ── H. CHANGER D'OFFRE DANS LE PANNEAU (26 déc.) : le montant exact d'abord ────────────────────────────────────────────
  {
    const AP = { sens: 'monte', plan: 'pro', planActuel: 'extension', dateProrata: 1000, valideS: 600, aujourdhui: 643, montantVu: 643, prochain: { centimes: 1999, le: '2027-01-14T10:00:00Z' } }, ok200 = (b) => ({ status: 200, body: b });
    const jouer = async (file, m) => { const etat = { plan: 'extension', fileChg: file }; const f = faireFond({ src, connecte: '111', vrm: fauxVrm(etat) }); return { r: await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'changer', plan: 'pro', ...m }, ONGLET), chg: etat.chg || [] }; };
    let x = await jouer([ok200({ ok: true, apercu: AP })], {});
    dit(x.r && x.r.ok && x.r.apercu && x.r.apercu.aujourdhui === 643 && x.chg.length === 1 && x.chg[0].apercu === true && !x.chg[0].cgv, 'H1 sans confirmation : l’aperçu seul est demandé, rien n’est écrit', JSON.stringify(x));
    x = await jouer([ok200({ ok: true, apercu: { ...AP, aujourdhui: null } })], {});
    dit(x.r && x.r.ok === false && x.r.code === 'illisible', 'H2 un montant pas lu : rien à confirmer', JSON.stringify(x.r));
    x = await jouer([], { confirme: true, cgv: true });
    dit(x.r && x.r.code === 'cases' && x.chg.length === 0, 'H3 sans SES deux cases, rien ne part', JSON.stringify(x));
    const oui = { confirme: true, cgv: true, accesImmediat: true, sens: 'monte', dateProrata: 1000, montantVu: 643 };
    x = await jouer([ok200({ ok: true, effet: 'immediat' })], oui);
    dit(x.r && x.r.ok && x.chg.length === 1 && x.chg[0].dateProrata === 1000 && x.chg[0].montantVu === 643 && x.chg[0].cgv === true && x.chg[0].accesImmediat === true && !x.chg[0].apercu, 'H4 confirmé : à la date et au montant de l’aperçu montré', JSON.stringify(x));
    x = await jouer([{ status: 409, body: { erreur: 'montant-change', apercu: { ...AP, aujourdhui: 700, montantVu: 700 } } }], oui);
    dit(x.r && x.r.apercu && x.r.apercu.aujourdhui === 700 && x.r.note === 'montant-change' && !('effet' in x.r), 'H5 montant changé : le nouveau est rendu, jamais accepté à sa place', JSON.stringify(x.r));
    x = await jouer(['coupe'], oui);
    dit(x.r && x.r.ok === false && x.r.code === 'inconnu', 'H6 réponse perdue après le départ : « inconnu », jamais « rien n’a changé »', JSON.stringify(x.r));
  }
  // ── F. LE PANNEAU ─────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const b = lire('vrm-badge.js');
    dit(/carte\.addEventListener\('click', \(ev\) => \{\s*const b = ev\.target && ev\.target\.closest \? ev\.target\.closest\('\[data-offre-passer\], \[data-upsell-voir\], \[data-offres-ouvrir\]'\) : null;\s*if \(!b \|\| \(b\.closest && b\.closest\('\.of8-voile'\)\)\) return;\s*ev\.preventDefault\(\); ev\.stopPropagation\(\);[^{}]{0,400}ouvrirOffres8\(/.test(b),
      'F1 chaque bouton d’offre du panneau ouvre la feuille des offres (plus de détour par le site)');
    dit(/const prixUp6 = \(cible\) => \{ const o = offreE\(\); const t = o && o\.prix && typeof o\.prix\[cible\] === 'string' \? o\.prix\[cible\] : ''; return t; \};/.test(b) && !/PRIX_OFFRES6/.test(b), 'F2 les prix des propositions sont lus du serveur, aucune copie');
    dit(/action: 'offresCompte', quoi: 'payer'/.test(b) === false && /envoiOffres8\(\{ quoi: 'payer', plan: b\.getAttribute\('data-of8-payer'\), intervalle: of8An \? 'annuel' : 'mensuel', cgv: of8Cases\.cgv === true, accesImmediat: of8Cases\.acces === true, risques: of8Cases\.risques === true \}/.test(b),
      'F3 « Payer » envoie SES trois cases (CGV, accès immédiat, risque des plateformes) telles qu’il les a cochées');
    dit(/data-pp-creer/.test(b) && /modeCx = 'creer'/.test(b), 'F4 les premiers pas commencent par « Créer mon compte » dans l’extension');
  }
  // ── G. AUCUN eBay VISIBLE ─────────────────────────────────────────────────────────────────────────────────────────
  {
    // Les textes du panneau (dictionnaire de vrm-ui.js), de l'accueil (MOTS de vrm-accueil.js), de la ligne d'offre.
    const valeurs = (t) => { const out = []; const re = /\b(?:fr|en|es|it|de):\s*(["'`])((?:\\.|(?!\1).)*)\1/g; let m; while ((m = re.exec(t))) out.push(m[2]); return out; };
    const ui = lire('vrm-ui.js'), acc = lire('vrm-accueil.js'), vos = lire('vrm-offre-site.js'), badge = lire('vrm-badge.js');
    // Seule exception : la carte « Autoriser eBay ? » (clés `ae_`, autoriser.html), ouverte par l'APP sur un geste eBay qu'il a lancé.
    // (26 déc.) et ce que l'offre Elite ajoute (Vinted et eBay ensemble), dit sur les cartes d'offres : `of8_n_ordi`, `up_b_sites`.
    // (28 déc., 5.818, Julien : « pourquoi j'ai pas eBay ? ») et la rangée eBay de « Retirée partout » (`rp_ebay_note`) : SON réglage
    //    lu et dit, sans interrupteur (il se règle dans VRM → eBay) — gardée par audit-retirer-sites-ouverts.
    const uiSansAe = ui.split('\n').filter((l) => !/^\s*(?:ae_[a-z_]+|of8_n_ordi|up_b_sites|rp_ebay_note):/.test(l)).join('\n');
    const fautifs = [...valeurs(uiSansAe), ...valeurs(acc), ...valeurs(vos)].filter((x) => /ebay/i.test(x));
    dit(fautifs.length === 0, 'G1 aucun texte du panneau, de l’accueil ni de la ligne d’offre ne parle d’eBay (sauf les cartes d’offres)', fautifs.slice(0, 5).join(' | '));
    let man = {}; try { man = JSON.parse(lire('manifest.json')); } catch (_) {}
    // G2 (nom et résumé du manifeste) : portés par la branche Web Store du train 17 (`__MSG_description__`, _locales/*).
    const surEbay = (man.content_scripts || []).filter((c) => (c.matches || []).some((m) => /ebay/i.test(m))).flatMap((c) => c.js || []);
    dit(!surEbay.includes('vrm-badge.js') && !surEbay.includes('vrm-offre-site.js') && !surEbay.includes('vrm-capte.js') && !surEbay.includes('vrm-accueil.js'), 'G3 sur eBay : ni carte, ni accueil, ni ligne d’offre, ni robot', surEbay.join(', '));
    dit(!/data-ac-ebay|tab=plat_ebay/.test(acc), 'G4 l’accueil n’a plus de ligne eBay');
    // (28 déc.) seule la rangée eBay de « Retirée partout » est permise : SON réglage lu, une pastille d'état, jamais un interrupteur.
    const badgeSansRp = badge.replace("ebay: () => ligneSite('ebay', 'rp_ebay_note', pastilleEtat(rg.ebay === true ? true : rg.ebay === false ? false : null))", '');
    dit(!/'of_site_ebay'|'rp_ebay_note'|'pp_dit_ebay'|'bm_ebay_jamais'|\['vinted', 'vestiaire', 'leboncoin', 'ebay'\]|bascule\('ebay'\)/.test(badgeSansRp), 'G5 le panneau ne dessine plus aucune ligne eBay (comptes, prix) ; « Retirée partout » : l’état eBay lu, sans interrupteur');
    dit(/if \(\/\(\^\|\\\.\)ebay\\\.\/\.test\(location\.hostname\)\) return;/.test(vos), 'G6 la ligne d’offre se tait sur eBay');
  }
  // ── H. L'AUTORISATION eBay, À LA DEMANDE (optional_host_permissions) ─────────────────────────────────────────────
  {
    let man = {}; try { man = JSON.parse(lire('manifest.json')); } catch (_) {}
    const ORIG = ['https://*.ebay.fr/*', 'https://*.ebay.com/*', 'https://i.ebayimg.com/*'];
    const hp = man.host_permissions || [], op = man.optional_host_permissions || [];
    dit(!hp.some((h) => /ebay/i.test(h)) && ORIG.every((o) => op.includes(o)), 'H1 le manifeste ne demande AUCUN droit eBay à l’installation (facultatifs seulement)', JSON.stringify(hp.filter((h) => /ebay/i.test(h))));
    dit(!(man.content_scripts || []).some((c) => (c.matches || []).some((m) => /ebay/i.test(m))), 'H1 aucun script de contenu déclaré sur eBay (ebay.js injecté à la demande)');
    // Absente : chaque geste eBay se tait, dit pourquoi, rien ne part.
    const fa = faireFond({ src, connecte: '111', vrm: fauxVrm({ plan: 'pro' }), permis: (o) => !/ebay/i.test(o), ongletsVrais: true });
    const nA = (await fa.ctx.chrome.tabs.query({})).length;
    const et = await fa.ctx.etiquetteEbayCommande({ cmd: 'etiquetteEbay', orderId: '12-34567-89012', domaine: 'www.ebay.fr' });
    dit(et && et.accepte === false && et.code === 'autorisation-ebay' && (await fa.ctx.chrome.tabs.query({})).length === nA, 'H2 sans autorisation : l’étiquette eBay se tait et dit « Autorise eBay », aucun onglet', JSON.stringify(et));
    const em = await fa.ctx.empreintesImagesPourApp({ urls: ['https://i.ebayimg.com/images/g/abc/s-l1600.jpg'] });
    dit(em && em.ok === false && em.code === 'autorisation-ebay' && !(fa.j.ailleurs || []).some((x) => /ebayimg/.test(x.url)), 'H2 sans autorisation : aucune empreinte, aucune requête vers les photos eBay', JSON.stringify(em));
    const ph = await fa.ctx.photosEnOctets(['https://i.ebayimg.com/images/g/abc/s-l1600.jpg'], 1);
    dit(Array.isArray(ph) && ph[0] && ph[0].code === 'autorisation-ebay', 'H2 sans autorisation : les photos eBay ne sont pas reprises (dit)', JSON.stringify(ph));
    const inj = await fa.ctx.injecterEbay(7, 'https://www.ebay.fr/sl/sell');
    dit(inj === false && !(fa.j.fichiers || []).some((x) => x.files.includes('ebay.js')), 'H2 sans autorisation : ebay.js n’est pas injecté');
    const ea = await fa.ctx.etatPourApp();
    dit(ea && ea.autorisations && ea.autorisations.ebay === false, 'H3 l’app lit « autorisation eBay absente » dans l’état de l’extension', JSON.stringify(ea && ea.autorisations));
    const ou = await fa.ctx.ouvrirAutorisationEbay();
    const og = await fa.ctx.chrome.tabs.query({});
    dit(ou && ou.accepte === true && og.some((x) => /autoriser\.html\?site=ebay$/.test(x.url)), 'H4 « Autoriser eBay » (commande de l’app) ouvre la carte de l’extension, où SON toucher demande le droit', JSON.stringify({ ou, urls: og.map((x) => x.url) }));
    // Accordée : comme avant.
    const fo = faireFond({ src, connecte: '111', vrm: fauxVrm({ plan: 'pro' }), permis: true, ongletsVrais: true });
    const em2 = await fo.ctx.empreintesImagesPourApp({ urls: ['https://i.ebayimg.com/images/g/abc/s-l1600.jpg'] });
    dit(em2 && em2.ok === true, 'H5 autorisée : l’empreinte des photos eBay repart comme avant', JSON.stringify(em2));
    const inj2 = await fo.ctx.injecterEbay(7, 'https://www.ebay.fr/sl/sell');
    dit(inj2 === true && (fo.j.fichiers || []).some((x) => x.files.includes('ebay.js')), 'H5 autorisée : ebay.js est injecté sur la page eBay qui a chargé');
    const ea2 = await fo.ctx.etatPourApp();
    dit(ea2 && ea2.autorisations && ea2.autorisations.ebay === true, 'H5 autorisée : l’état le dit');
    const et2 = await fo.ctx.etiquetteEbayCommande({ cmd: 'etiquetteEbay', orderId: '12-34567-89012', domaine: 'www.ebay.fr' });
    dit(et2 && et2.code !== 'autorisation-ebay', 'H5 autorisée : l’étiquette eBay passe la porte', JSON.stringify(et2).slice(0, 160));
    const pg = lire('autoriser.js');
    dit(/chrome\.permissions\.request\(\{ origins: (?:ORIGINES|C\.origines) \}/.test(pg) && /ebay: \{ origines: \['https:\/\/\*\.ebay\.fr\/\*'/.test(pg) && /addEventListener\('click'/.test(pg), 'H6 la carte demande le droit DANS son toucher, rien d’autre');
  }
  // ── I. L'APP : « autorisation eBay absente » se lit, éteint « Préparer sur eBay » et propose « Autoriser eBay » ─────────────
  {
    const RAC = path.join(__dirname, '..');
    const SRC_A = process.env.AUDIT_SRC_APP || path.join(RAC, 'src');
    const ae = await import('file://' + path.join(SRC_A, 'autorisationEbay.js') + '?v=' + Date.now());
    const e = (sait, v) => ae.etatAutorisationEbay({ sait, etat: v === undefined ? {} : { autorisations: { ebay: v } } });
    dit(e('ok', false) === 'absente' && e('ok', true) === 'ok' && e('ok', undefined) === 'pas-su' && e('ok', null) === 'pas-su' && e('retard', false) === 'ok' && e('absente', true) === 'pas-su',
      'I1 l’app lit l’autorisation eBay en trois états (absente · ok · pas su) ; une extension d’avant 5.783 l’a au manifeste');
    const envoyes = [];
    const r1 = await ae.demanderAutorisationEbay(async (m) => { envoyes.push(m); return { accepte: true, etape: 'ouvert' }; });
    const r2 = await ae.demanderAutorisationEbay(async () => null);
    dit(r1 === 'ouvert' && r2 === 'muette' && envoyes.length === 1 && envoyes[0].cmd === 'autoriserEbay', 'I2 « Autoriser eBay » envoie la seule commande `autoriserEbay` ; extension muette ⇒ dit', JSON.stringify({ r1, r2, envoyes }));
    const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const app = sansCom(fs.readFileSync(path.join(SRC_A, 'App.jsx'), 'utf8'));
    const fnRaison = (app.match(/function raisonExtGlobale\([\s\S]*?\n\}/) || [''])[0];
    dit(/cap === 'publication-ebay' && etatAutorisationEbay\(\{ sait: extSait\('ebayoptionnel'\), etat: __vmrEtat \}\) === 'absente'\) return \{ code: CODE_AUTORISATION_EBAY/.test(fnRaison),
      'I3 autorisation absente ⇒ « Préparer sur eBay » éteint, avec sa raison (raisonExtGlobale)');
    const lb = sansCom(fs.readFileSync(path.join(SRC_A, 'ecrans', 'Leboncoin.jsx'), 'utf8'));
    dit(/glob\.code === CODE_AUTORISATION_EBAY/.test(lb) && /data-autoriser-ebay/.test(lb) && /demanderAutorisationEbay\(vmrCmd\)/.test(lb) && /r\.code === CODE_AUTORISATION_EBAY\) \{ setAutoEbay\(true\)/.test(lb),
      'I3 à côté du geste éteint (ou refusé par l’extension) : le bouton « Autoriser eBay »');
    const et = sansCom(fs.readFileSync(path.join(SRC_A, 'etiquetteEbay.js'), 'utf8'));
    dit(/'autorisation-ebay' \? tr\('ebayAut\.raison'\)/.test(et), 'I4 l’étiquette eBay refusée faute d’autorisation dit « Autorise eBay »');
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-ext-paiement : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ exception', e && e.stack); process.exit(1); });
