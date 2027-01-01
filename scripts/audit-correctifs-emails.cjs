#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES QUATRE BUGS DE LA RÉCEPTION DES E-MAILS (4 déc. 2026, R6)
// ════════════════════════════════════════════════════════════════════════════
// EXÉCUTE la vraie route `api/email-inbound.js` (§4.10) contre la fausse base
// PostgREST de `scripts/_faux-inbound.cjs`, sur des e-mails INVENTÉS (aucune
// donnée réelle : pseudos, adresses, montants, PDF inventés).
//
//   A  boîte collective : le vendeur vient de To/Cc (écrits par l'expéditeur) ⇒
//      rangé chez lui SEULEMENT si Gmail a authentifié l'expéditeur (DKIM/DMARC
//      « pass » d'un domaine connu) ; en-tête absent ⇒ 503 (rejeu, rien rangé) ;
//      faux expéditeur ⇒ quarantaine neutre sans adresse (personne ne la réclame) ;
//   B  bordereau / vente reconnus mais pas analysés ⇒ gardés ENTIERS « à vérifier »
//      (le PDF n'est plus coupé à 2 000 caractères) ; corps trop lourd ⇒ chaque
//      pièce dans SA ligne sœur ;
//   C  le SUJET d'abord : un message dont le texte dit « a acheté … 45,00 € » ou
//      « viré sur ton compte » n'est ni une vente ni un versement ;
//   D  compte Vinted par adresse ENTIÈRE : « myshop@gmail.com » ne désigne pas le
//      compte de « shop@gmail.com ».
// Preuve d'échec : `AUDIT_RACINE=<arbre de origin/main>` doit rendre rouge.
'use strict';
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { fauxInbound } = require(path.join(__dirname, '_faux-inbound.cjs'));
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const COLLECTIVE = 'vrm.vinted35@gmail.com';

(async () => {
  const F = fauxInbound(R);
  const de = (owner, re) => [...F.base.keys()].filter((k) => k.startsWith(owner + '|') && re.test(k.slice(owner.length + 1)));
  const ventes = () => F.ids(/^email_sale_/);
  const quarantaines = () => de(NEUTRE, /^email_quarantaine_/);
  const lignesA = () => [...F.base.keys()].filter((k) => k.startsWith(F.A + '|') && k !== F.A + '|vrm_email_owners');

  // ── A : boîte collective ──
  const fausseVente = { from: 'Vinted <no-reply@vinted.fr>', to: 'boite@banc.test', deliveredTo: COLLECTIVE,
    headers: { 'delivered-to': COLLECTIVE }, source: 'gmail-shared',
    subject: "Ton article s'est vendu", text: 'acheteur_banc a acheté Paire de banc 45,00 €\nPrépare ton colis.' };
  const casA = [
    ['A1 en-tête absent (ancien script) ⇒ 503, rien rangé', {}, 503, false],
    ['A2 DKIM/DMARC d\'un autre domaine ⇒ quarantaine', { authentification: 'mx.google.com; dkim=pass header.i=@evil.tld header.s=s1; spf=pass smtp.mailfrom=x@evil.tld; dmarc=pass (p=NONE) header.from=evil.tld' }, 200, true],
    ['A3 résultat ARC recopié en commentaire ⇒ ne vaut rien', { authentification: 'mx.google.com; dkim=fail header.i=@vinted.fr; arc=pass (i=1 spf=pass dkim=pass dkdomain=vinted.fr dmarc=pass fromdomain=vinted.fr); dmarc=fail (p=REJECT) header.from=vinted.fr' }, 200, true],
    ['A4 domaine qui CONTIENT vinted.fr ⇒ quarantaine', { authentification: 'mx.google.com; dkim=pass header.d=vinted.fr.evil.tld; dmarc=pass header.from=vinted.fr.evil.tld' }, 200, true],
    ['A5 « vinted.xyz » (s\'achète) ⇒ quarantaine', { authentification: 'mx.google.com; dkim=pass header.d=vinted.xyz' }, 200, true],
    ['A6 en-tête qui n\'est pas posé par Gmail ⇒ quarantaine', { authentification: 'mail.evil.tld; dkim=pass header.d=vinted.fr; dmarc=pass header.from=vinted.fr' }, 200, true],
    ['A12 « ; » glissé par l\'expéditeur dans le commentaire de Gmail ⇒ ne vaut rien', { authentification: 'mx.google.com; dkim=pass header.i=@evil.tld; spf=pass (google.com: domain of "x;dkim=pass header.d=vinted.fr "@evil.tld designates 1.2.3.4 as permitted sender) smtp.mailfrom="x;dmarc=pass header.from=vinted.fr "@evil.tld; dmarc=pass header.from=evil.tld' }, 200, true],
    ['A7 expéditeur non signé (dkim=none) ⇒ quarantaine', { authentification: 'mx.google.com; spf=softfail smtp.mailfrom=x@vinted.fr; dmarc=fail header.from=vinted.fr' }, 200, true],
  ];
  // (31 déc.) La boîte collective se reconnaît à la SOURCE du script : la règle d'authentification vaut pour tout ce qu'il transmet.
  const LUE = { deliveredTo: 'boite@banc.test', headers: { 'delivered-to': 'boite@banc.test' } };
  casA.push(['A19 boîte collective, e-mail dont le domaine n\'est pas confirmé ⇒ quarantaine', { ...LUE, authentification: 'mx.google.com; dkim=pass header.d=evil.tld; dmarc=pass header.from=evil.tld' }, 200, true]);
  casA.push(['A20 boîte collective, authentification pas transmise ⇒ 503 (le script rejouera), rien rangé', LUE, 503, false]);
  let i = 0;
  for (const [nom, extra, code, quar] of casA) {
    F.vider(); i++;
    const r = await F.recoit({ ...fausseVente, ...extra, messageId: `<a${i}@banc>` });
    const rien = ventes().length === 0 && lignesA().every((k) => !/email_(sale|reception|journal|inconnu)/.test(k));
    dit(r.code === code && rien && (quar ? quarantaines().length === 1 && r.corps && r.corps.quarantaine === true : quarantaines().length === 0),
      nom, `code ${r.code} · ventes ${ventes().length} · quarantaines ${quarantaines().length} · lignes A ${lignesA().join(',')}`);
    if (quar && quarantaines().length) {
      const q = F.base.get(quarantaines()[0]);
      // (5 déc., décision de la coordinatrice après l'incident iCloud) Les adresses candidates sont GARDÉES avec la
      // marque `nonAuthentifie` : réclamable par le seul vendeur qui a prouvé l'adresse, sur SON clic confirmé
      // (scripts/audit-email-rattacher.cjs « non signé »), jamais la boîte collective elle-même.
      dit(q && q.nonAuthentifie === true && Array.isArray(q.adresses) && q.adresses.length > 0 && !q.adresses.some((x) => /vrm\.?vinted35/.test(x)),
        nom.slice(0, 2) + ' · quarantaine marquée « non authentifiée », adresses candidates gardées (jamais la boîte collective)', JSON.stringify(q && { n: q.nonAuthentifie, a: q.adresses }));
      // (5 déc., incident) Ce que Gmail a dit est gardé — domaines seuls, jamais une adresse ni une IP.
      const au = q && q.authentification;
      const auJ = JSON.stringify(au || {});
      dit(au && au.lu === true && au.authserv && Array.isArray(au.resultats) && au.resultats.length > 0 && !/@|\d+\.\d+\.\d+\.\d+/.test(auJ) && q.domaineExpediteur === 'vinted.fr',
        nom.slice(0, 3).trim() + ' · le verdict de Gmail est gardé (domaines seuls) pour comprendre la quarantaine', auJ + ' ' + (q && q.domaineExpediteur));
    }
  }
  // A8 : le vrai e-mail de Vinted, transféré, signé par vinted.fr ⇒ rangé chez son vendeur.
  F.vider();
  let r = await F.recoit({ ...fausseVente, from: 'Vinted <no-reply@vinted.fr>', messageId: '<a8@banc>',
    authentification: 'mx.google.com;\r\n       dkim=pass header.i=@vinted.fr header.s=s1 header.b=AbCd;\r\n       arc=pass (i=1);\r\n       spf=pass (google.com: domain of x@gmail.com designates 1.2.3.4 as permitted sender) smtp.mailfrom=x@gmail.com;\r\n       dmarc=pass (p=REJECT sp=REJECT dis=NONE) header.from=vinted.fr' });
  dit(r.code === 200 && ventes().length === 1 && quarantaines().length === 0, 'A8 vrai e-mail signé vinted.fr ⇒ rangé (une vente chez son vendeur)', `code ${r.code} ${JSON.stringify(r.corps).slice(0, 160)}`);
  // A9 : DMARC seul (sous-domaine d'envoi de eBay) ⇒ rangé.
  F.vider();
  r = await F.recoit({ ...fausseVente, from: 'eBay <ebay@ebay.fr>', messageId: '<a9@banc>', subject: 'Ton article est vendu', authentification: 'mx.google.com; dkim=pass header.i=@mail.ebay.fr; dmarc=pass header.from=ebay.fr' });
  dit(r.code === 200 && quarantaines().length === 0, 'A9 eBay (sous-domaine signé) ⇒ pas de quarantaine', `code ${r.code}`);
  // A13-A15 : le relais « Masquer mon adresse » d'Apple (forme mesurée), signé par Apple.
  const APPLE = 'mx.google.com; dkim=pass header.i=@icloud.com header.s=1a1hai; spf=pass smtp.mailfrom=x@gmail.com; dmarc=pass (p=QUARANTINE) header.from=icloud.com';
  for (const [nom, from, attendu] of [
    ['A13 relais Apple d\'un vrai e-mail Vinted ⇒ rangé', '"L\'équipe Vinted" <no-reply_at_vinted_fr_a1b2c3d4e5f6g7_exem0001@icloud.com>', 'range'],
    ['A14 adresse iCloud CHOISIE (≤ 20 caractères) qui imite le relais ⇒ quarantaine', 'Vinted <x_at_vinted_fr_ab_cd@icloud.com>', 'quarantaine'],
    ['A15 relais d\'un domaine piégé (vinted.fr.io) ⇒ quarantaine', 'Vinted <no-reply_at_vinted_fr_io_a1b2c3d4e5f6g7_exem0001@icloud.com>', 'quarantaine'],
    ['A16 forme du relais sans signature d\'Apple ⇒ quarantaine', 'Vinted <no-reply_at_vinted_fr_a1b2c3d4e5f6g7_exem0001@icloud.com>', 'quarantaine-sans'],
    // (5 déc., incident) Les DEUX formes exactes des 3 quarantaines de 18:31 (forme masquée mesurée en prod :
    // « aa-aaaaa_at_aaaaaa_aa_<jeton>_<jeton> », 45 caractères), inventées à l'identique : signées par Apple ⇒ rangées.
    ['A17 relais Apple, forme mesurée le 5 déc. (jeton lettres/chiffres mêlés) ⇒ rangé', 'Vinted <no-reply_at_vinted_fr_ab12cd34efghij_1abc2345@icloud.com>', 'range'],
    ['A18 relais Apple, 2e forme mesurée le 5 déc. ⇒ rangé', 'Vinted <no-reply_at_vinted_fr_abcd1234abc123_1ab12345@icloud.com>', 'range'],
  ]) {
    F.vider(); i++;
    r = await F.recoit({ ...fausseVente, from, messageId: `<a${i}@banc>`, authentification: attendu === 'quarantaine-sans' ? 'mx.google.com; dkim=pass header.d=evil.tld; dmarc=fail header.from=icloud.com' : APPLE });
    const range = ventes().length === 1 && quarantaines().length === 0;
    dit(r.code === 200 && (attendu === 'range' ? range : (!range && ventes().length === 0 && quarantaines().length === 1)), nom, `code ${r.code} · ventes ${ventes().length} · quarantaines ${quarantaines().length}`);
  }
  // A10 : livré à l'adresse PERSONNELLE (enveloppe) ⇒ inchangé, aucune exigence.
  F.vider();
  r = await F.recoit({ from: 'Vinted <no-reply@vinted.fr>', deliveredTo: 'boite@banc.test', subject: "Ton article s'est vendu", text: fausseVente.text, messageId: '<a10@banc>' });
  dit(r.code === 200 && ventes().length === 1 && quarantaines().length === 0, 'A10 enveloppe personnelle ⇒ rangé comme avant', `code ${r.code}`);
  // A11 : le script envoie la signature sur les transferts ordinaires.
  const gs = require('fs').readFileSync(path.join(R, 'scripts', 'gmail-forwarder.gs'), 'utf8');
  const fwd = gs.slice(gs.indexOf('function forwardVintedEmails'));
  const payload = (fwd.match(/const payload=\{[^\n]*/) || [''])[0];
  // (7 déc.) La signature transmise est celle que GMAIL a posée (le premier en-tête du brut,
  // `authentificationGmailVRM`) : getHeader rendait celle d'un relais (iCloud). Rejoué par
  // scripts/audit-emails-passage-en-cours.cjs P3.
  dit(/authentification:authentificationGmailVRM\(msg\)/.test(payload) && /function authentificationGmailVRM\(msg\)/.test(gs) && /attachments:msg\.getAttachments/.test(payload), 'A11 gmail-forwarder.gs : le transfert ordinaire transmet Authentication-Results (celui de Gmail)');

  // ── B : reconnu, analyse impossible ⇒ gardé entier, à vérifier ──
  const pdf = 'JVBERi0xLjQK' + 'A'.repeat(8000);
  for (const [nom, mail, fam] of [
    ['B1 bordereau sans n° de transaction', { from: 'Vinted <no-reply@vinted.fr>', subject: "Bordereau d'envoi pour ta vente", text: 'Ton bordereau est prêt.', attachments: [{ filename: 'bordereau.pdf', contentType: 'application/pdf', content: pdf }] }, 'bordereau'],
    ['B2 vente illisible', { from: 'Vinted <no-reply@vinted.fr>', subject: "Ton article s'est vendu", text: 'Bonne nouvelle ! ' + 'x'.repeat(2500), attachments: [{ filename: 'recu.pdf', contentType: 'application/pdf', content: pdf }] }, 'vente'],
  ]) {
    F.vider();
    r = await F.recoit({ ...mail, messageId: `<${nom.slice(0, 2)}@banc>` });
    const ids = F.ids(/^email_inconnu_/);
    const l = ids.length === 1 ? ids[0].data : null;
    dit(r.code === 200 && r.corps && r.corps.garde === true && !!l, nom + ' : gardé', `code ${r.code} · ${ids.length} ligne(s)`);
    dit(l && l.type === 'inconnu' && l.famille === fam, nom + ' : « à vérifier » (type inconnu), famille notée', l && `type ${l.type} famille ${l.famille}`);
    dit(l && typeof l.brut === 'string' && l.brut.includes(pdf), nom + ' : le PDF est gardé ENTIER', l && `brut ${l.brut.length} car.`);
  }
  // B3 : un bordereau dont le corps dépasse le plafond général ⇒ le PDF dans sa ligne sœur.
  F.vider();
  const gros = 'JVBERi0xLjQK' + 'B'.repeat(260000);
  r = await F.recoit({ from: 'Vinted <no-reply@vinted.fr>', subject: "Bordereau d'envoi pour ta vente", text: 'Ton bordereau est prêt.', attachments: [{ filename: 'gros.pdf', contentType: 'application/pdf', content: gros }], messageId: '<b3@banc>' });
  const inc = F.ids(/^email_inconnu_/)[0];
  const soeurs = F.ids(/^email_ipj_/);
  dit(r.code === 200 && soeurs.length === 1 && soeurs[0].data.contentB64 === gros && soeurs[0].owner === F.A, 'B3 PDF de 260 Ko : rangé entier dans SA ligne sœur, chez le vendeur', `sœurs ${soeurs.length}`);
  dit(inc && Array.isArray(inc.data.pieces) && inc.data.pieces[0] && inc.data.pieces[0].ligne === (soeurs[0] && soeurs[0].id), 'B4 la ligne gardée nomme sa pièce');
  // B5 : la ligne sœur ne s'écrit pas ⇒ 503 (rejeu), jamais un e-mail « gardé » sans son PDF.
  F.vider(); F.panne((id) => /^email_ipj_/.test(id));
  r = await F.recoit({ from: 'Vinted <no-reply@vinted.fr>', subject: "Bordereau d'envoi pour ta vente", text: 'Ton bordereau est prêt.', attachments: [{ filename: 'gros.pdf', contentType: 'application/pdf', content: gros }], messageId: '<b5@banc>' });
  F.panne(null);
  dit(r.code === 503 && F.ids(/^email_inconnu_/).length === 0, 'B5 pièce pas rangée ⇒ 503, rien de gardé à moitié', `code ${r.code}`);
  // B6 : un e-mail reconnu SANS rien à faire reste « Information », coupé court (inchangé).
  const src = require('fs').readFileSync(path.join(R, 'api', 'email-inbound.js'), 'utf8');
  dit(/'reconnu bordereau, analyse impossible', 'bordereau', true\)/.test(src) && /'reconnu vente, analyse impossible', 'vente', true\)/.test(src), 'B6 les deux échecs d\'analyse passent « à vérifier »');

  // ── C : le sujet d'abord ──
  F.vider();
  r = await F.recoit({ from: 'Vinted <no-reply@vinted.fr>', subject: 'Nouveau message de leo_x', text: "leo_x t'a envoyé un message :\nBonjour, ma soeur a acheté la même chez toi à 45,00 € …", messageId: '<c1@banc>' });
  dit(r.code === 200 && r.corps && r.corps.type === 'message' && ventes().length === 0, 'C1 message « a acheté … 45,00 € » ⇒ un MESSAGE, aucune vente', `type ${r.corps && r.corps.type} · ventes ${ventes().length}`);
  F.vider();
  r = await F.recoit({ from: 'Vinted <no-reply@vinted.fr>', subject: 'Nouveau message de leo_x', text: "leo_x t'a envoyé un message :\nC'est bon, je t'ai viré sur ton compte 20,00 €", messageId: '<c2@banc>' });
  dit(r.code === 200 && r.corps && r.corps.type === 'message' && F.ids(/^email_final_/).length === 0, 'C2 message « viré sur ton compte » ⇒ aucun versement', `type ${r.corps && r.corps.type}`);
  F.vider();
  r = await F.recoit({ from: 'Vinted <no-reply@vinted.fr>', subject: 'leo_x t\'a fait une offre', text: "Nouvelle offre de leo_x : 30,00 €\nMerci pour ton achat de l'an dernier, tu as acheté chez moi", messageId: '<c3@banc>' });
  dit(r.code === 200 && r.corps && r.corps.type === 'offre' && F.ids(/^email_achat_/).length === 0, 'C3 offre dont le texte parle d\'achat ⇒ une OFFRE', `type ${r.corps && r.corps.type}`);
  F.vider();
  r = await F.recoit({ from: 'Vinted <no-reply@vinted.fr>', subject: 'Prépare ta commande', text: 'acheteur_banc a acheté Paire de banc 30,00 €\nPrépare ton colis.', messageId: '<c4@banc>' });
  dit(r.code === 200 && ventes().length === 1, 'C4 témoin : une vraie vente lue par le corps reste une vente', `ventes ${ventes().length}`);

  // ── D : compte par adresse entière ──
  const route = await F.charger();
  const accts = [{ vinted_user_id: 1, login: 'alpha_banc' }, { vinted_user_id: 2, login: 'beta_banc' }];
  const emails = { 1: 'shop@gmail.com' };
  const c = (raw) => route.compteDeLEmail(raw, accts, emails);
  dit(c('To: myshop@gmail.com\nVotre article a été vendu').uid === '', 'D1 « myshop@gmail.com » ne désigne PAS le compte de shop@gmail.com', JSON.stringify(c('To: myshop@gmail.com\nVotre article')));
  dit(c('To: my.shop@gmail.com').uid === '' && c('to: my+shop@gmail.com').uid === '' && c('x_shop@gmail.com').uid === '', 'D2 aucune adresse plus longue ne vaut l\'adresse déclarée');
  dit(c('To: <shop@gmail.com>').uid === '1' && c('shop@gmail.com\nRien').uid === '1' && c('To: Moi <SHOP@gmail.com>, autre@x.fr').uid === '1', 'D3 l\'adresse exacte reste reconnue (chevrons, début de ligne, majuscules)');
  dit(c('To: myshop@gmail.com\nBonjour beta_banc,\nTon article').uid === '2', 'D4 avec la salutation, le bon compte');
  // Par la route : la vente d'un compte non déclaré n'est pas rangée sous uid 1.
  F.vider(); F.comptes.length = 0; F.comptes.push(...accts);
  F.base.set(`${F.A}|main`, { vinted_account_emails: emails });
  r = await F.recoit({ from: 'Vinted <no-reply@vinted.fr>', subject: "Ton article s'est vendu", text: 'Envoyé à myshop@gmail.com\nacheteur_banc a acheté Paire de banc 30,00 €', messageId: '<d5@banc>' });
  const v = ventes()[0];
  dit(r.code === 200 && v && v.data.uid === '', 'D5 route : vente arrivée pour myshop@ ⇒ aucun compte (jamais uid 1)', v && `uid ${JSON.stringify(v.data.uid)}`);

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
