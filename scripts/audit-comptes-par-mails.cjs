#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// AUDIT « VUS DANS TES MAILS · PAS ENCORE CONNECTÉ » (14 déc., lot comptes-par-mails) — l'adresse fait l'identité
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// EXÉCUTE la marque du serveur (api/_lib/compte-mail-vu.js) et la règle de l'app (src/comptesParMails.js) :
//   A. la marque : seulement un e-mail DE VINTED ; l'adresse unique de l'en-tête « À » (sinon la réception), jamais une boîte
//      partagée (collectrice, domaine VRM), jamais deux adresses ; le pseudo salué seulement quand aucun compte n'est reconnu ;
//   B. jamais par ressemblance : 50 adresses saluées du MÊME pseudo, égal à un compte connu ⇒ 50 comptes distincts, aucun relié,
//      tous « à vérifier » (memeNom) et aucun proposé sur Aujourd'hui ;
//   C. pas su ≠ nouveau : un `u` (compte reconnu), un « ambigu », aucun salut, deux pseudos, une adresse du registre,
//      une lecture ratée (null) ⇒ jamais « nouveau » ;
//   D. le rôle : vente (vente, bordereau, offre, favori, colis sortant) · achat (achats seuls, ou marqué « acheteur ») · rien ;
//   E. ses décisions : « pas à moi » et « ajouté » sortent de la liste, « plus tard » est rangé, `vu` une fois ;
//   F. connecté tout seul : seulement un uid UNIQUE reconnu par l'adresse ou le salut exact (jamais un pseudo cité).
//   node scripts/audit-comptes-par-mails.cjs
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 300) : ''}`); } };

(async () => {
  const M = await import(pathToFileURL(path.join(RACINE, 'api/_lib/compte-mail-vu.js')).href);
  const R = await import(pathToFileURL(path.join(RACINE, 'src/comptesParMails.js')).href);
  const partagee = (a) => /^recu@vrm\.center$/.test(a) || a.endsWith('@in.vrm.test');
  const inconnu = { uid: '', login: '', source: 'inconnu' };
  console.log('A. la marque du serveur');
  const m1 = M.marqueCompteMail({ mail: { from: 'Vinted <no-reply@vinted.fr>', to: 'Léa <lea.achats@exemple.test>' }, acc: inconnu, texte: 'Bonjour Lea_Achats,\nTon colis…', reception: ['abc@in.vrm.test'], estPartagee: partagee });
  dit(m1 && m1.a === 'lea.achats@exemple.test' && m1.u === '' && m1.s === 'inconnu' && m1.p === 'Lea_Achats', 'e-mail Vinted, compte inconnu ⇒ l’adresse « À », le pseudo salué (casse gardée)', JSON.stringify(m1));
  dit(M.marqueCompteMail({ mail: { from: 'Kops <x@kops.gg>', to: 'a@exemple.test' }, acc: inconnu, texte: 'Bonjour a,' }) === null, 'un e-mail qui ne vient pas de Vinted ⇒ aucune marque');
  const m2 = M.marqueCompteMail({ mail: { from: 'no-reply@vinted.fr', to: 'recu@vrm.center' }, acc: inconnu, texte: 'Bonjour z,', reception: ['abc@in.vrm.test'], estPartagee: partagee });
  dit(m2 === null, 'une boîte partagée (collectrice, adresse fabriquée par VRM) ne désigne personne ⇒ aucune adresse, aucune marque', JSON.stringify(m2));
  const m3 = M.marqueCompteMail({ mail: { from: 'no-reply@vinted.fr', to: 'a@exemple.test, b@exemple.test' }, acc: inconnu, texte: 'Bonjour z,' });
  dit(m3 === null, 'deux adresses dans « À » ⇒ aucune (jamais choisie)', JSON.stringify(m3));
  const m4 = M.marqueCompteMail({ mail: { from: 'no-reply@vinted.fr', to: 'shop@exemple.test' }, acc: { uid: '41000001', login: 'shop', source: 'salut' }, texte: 'Bonjour shop,' });
  dit(m4 && m4.u === '41000001' && m4.s === 'salut' && !m4.p, 'un compte reconnu par la règle existante ⇒ son uid, aucun pseudo gardé', JSON.stringify(m4));
  const m5 = M.marqueCompteMail({ mail: { from: 'no-reply@vinted.fr', to: '' }, acc: inconnu, texte: 'Bonjour x,', reception: ['perso@exemple.test'], estPartagee: partagee });
  dit(m5 && m5.a === 'perso@exemple.test', 'sans « À » : l’adresse de réception, si elle est unique et pas partagée', JSON.stringify(m5));

  console.log('B. jamais par ressemblance');
  const L = [];
  for (let i = 0; i < 50; i++) L.push({ at: '2026-12-1' + (i % 9) + 'T10:00:00Z', type: 'achat', cv: { a: `jumeau${i}@exemple.test`, u: '', s: 'inconnu', p: 'boutique_a' } });
  const l50 = R.comptesVusParMails({ lignes: L, comptesEmails: {}, connus: [{ id: '41000001', nom: 'boutique_a' }] });
  dit(Array.isArray(l50) && l50.length === 50 && new Set(l50.map((c) => c.adresse)).size === 50, '50 adresses au même pseudo ⇒ 50 comptes distincts (l’adresse fait l’identité)', l50 && l50.length);
  dit(l50.every((c) => c.memeNom && !('id' in c) && !('uid' in c)), 'aucun n’est relié au compte connu de même nom ; chacun est « à vérifier »');
  dit(R.suggestionDuJour(l50) === null, 'Aujourd’hui ne propose aucun compte au nom d’un compte déjà vu (doute ⇒ on ne pousse pas)');

  console.log('C. pas su ≠ nouveau');
  const base = (cv, type = 'achat') => ({ at: '2026-12-12T10:00:00Z', type, cv });
  const vide = (lignes, extra = {}) => { const r = R.comptesVusParMails({ lignes, comptesEmails: {}, ...extra }); return Array.isArray(r) && r.length === 0; };
  dit(vide([base({ a: 'x@e.test', u: '', s: 'inconnu', p: 'xx_compte' }), base({ a: 'x@e.test', u: '41000001', s: 'salut' })]), 'un e-mail de l’adresse reconnu comme l’un de SES comptes ⇒ pas nouveau');
  dit(vide([base({ a: 'x@e.test', u: '', s: 'ambigu', p: 'xx_compte' })]), '« ambigu » ⇒ pas su, rien proposé');
  dit(vide([base({ a: 'x@e.test', u: '', s: 'inconnu' })]), 'aucun salut ⇒ pas su (Vinted n’a nommé personne)');
  dit(vide([base({ a: 'x@e.test', u: '', s: 'inconnu', p: 'xx_un' }), base({ a: 'x@e.test', u: '', s: 'inconnu', p: 'xx_deux' })]), 'deux pseudos pour une adresse ⇒ pas su');
  dit(R.comptesVusParMails({ lignes: [base({ a: 'x@e.test', u: '', s: 'inconnu', p: 'xx_compte' })], comptesEmails: { 41000009: 'X@e.test' } }).length === 0, 'adresse déjà au registre `vinted_account_emails` ⇒ c’est un compte, pas nouveau');
  dit(R.comptesVusParMails({ lignes: null, comptesEmails: {} }) === null && R.comptesVusParMails({ lignes: undefined, comptesEmails: {} }) === undefined, 'lecture ratée ⇒ null (pas su) ; en cours ⇒ undefined ; jamais []');
  dit(vide([{ at: 'x', type: 'achat', cv: { a: 'pas-une-adresse', u: '', s: 'inconnu', p: 'x' } }]), 'une marque mal formée ne compte pas');

  console.log('D. le rôle');
  const role = (types, extra) => { const r = R.comptesVusParMails({ lignes: types.map((t) => ({ at: 'z', type: t.t || t, sens: t.s, cv: { a: 'r@e.test', u: '', s: 'inconnu', p: 'rr_compte' } })), comptesEmails: {}, ...extra }); return r && r[0] ? r[0].role : 'absent'; };
  dit(role(['achat', 'achat', 'message']) === 'achat', 'achats seuls ⇒ compte d’achat');
  dit(role(['achat', 'vente']) === 'vente' && role(['bordereau']) === 'vente' && role(['offre']) === 'vente' && role([{ t: 'suivi', s: 'sortant' }]) === 'vente', 'une vente, un bordereau, une offre reçue, un colis sortant ⇒ compte de vente');
  dit(role(['message', 'information']) === null && role([{ t: 'suivi' }]) === null, 'messages seuls, colis sans sens ⇒ on ne sait pas (rien affirmé)');
  dit(role(['message'], { acheteurs: { 'r@e.test': { at: 1 } } }) === 'achat', 'adresse marquée « compte acheteur » par lui ⇒ achat');

  console.log('E. ses décisions');
  const L1 = [base({ a: 'd@e.test', u: '', s: 'inconnu', p: 'dd_compte' })];
  const avec = (dec) => R.comptesVusParMails({ lignes: L1, comptesEmails: {}, decisions: dec });
  dit(avec(R.decider({}, 'd@e.test', 'pasmoi')).length === 0, '« Ce n’est pas à moi » ⇒ plus jamais proposé');
  dit(avec(R.decider({}, 'd@e.test', 'ajoute', { cle: 'vinted:p:d' })).length === 0, '« Ajouté » ⇒ sort de la liste (la rangée vit dans Mes comptes)');
  const pt = avec(R.decider({}, 'd@e.test', 'plustard'));
  dit(pt.length === 1 && pt[0].plusTard && R.suggestionDuJour(pt) === null, '« Plus tard » ⇒ rangé, jamais suggéré sur Aujourd’hui');
  const vu = R.marquerVu({}, 'd@e.test');
  dit(avec(vu)[0].vu === true && R.suggestionDuJour(avec(vu)) === null && R.marquerVu(vu, 'd@e.test') === undefined, 'montré une fois sur Aujourd’hui ⇒ plus jamais (`vu`, posé une fois)');
  dit(R.decider({}, 'd@e.test', 'nimportequoi') === undefined && R.decider({}, 'pas une adresse', 'pasmoi') === undefined, 'une décision inconnue ou une adresse illisible n’écrit rien');

  console.log('F. connecté tout seul');
  const dec = R.decider({}, 'n@e.test', 'ajoute', { cle: 'vinted:p:neuf' });
  const cx = (rows) => R.connectesDepuis({ lignes: rows, decisions: dec });
  dit(cx([base({ a: 'n@e.test', u: '', s: 'inconnu', p: 'neuf_compte' }), base({ a: 'n@e.test', u: '41000077', s: 'salut' })]).length === 1, 'un uid reconnu par le salut exact à CETTE adresse ⇒ l’entrée ajoutée reçoit son identifiant');
  dit(cx([base({ a: 'n@e.test', u: '41000077', s: 'pseudo' })]).length === 0, 'un pseudo seulement cité dans le texte ⇒ rien (pas une preuve)');
  dit(cx([base({ a: 'n@e.test', u: '41000077', s: 'salut' }), base({ a: 'n@e.test', u: '41000078', s: 'adresse' })]).length === 0, 'deux uid pour une adresse ⇒ rien');
  dit(cx([base({ a: 'autre@e.test', u: '41000077', s: 'salut' })]).length === 0, 'une autre adresse ⇒ rien (jamais par le pseudo de l’entrée)');

  console.log(`\n${ko ? '❌' : '✅'} audit-comptes-par-mails : ${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
