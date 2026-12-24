#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  CHAQUE E-MAIL DANS LA LANGUE DE CELUI QUI LE REÇOIT (23 déc. 2026, international-ebay-23dec)
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « tous les mails doivent être envoyés dans la langue de l'utilisateur ». Ce contrôle EXÉCUTE les règles :
//   L1  la langue du compte (`langueDesMails`, src/langueCompte.js) : choix ouvert ⇒ la langue choisie ; choix FERMÉ ⇒ celle
//       du navigateur (un navigateur italien ⇒ 'it', jamais le français affiché par la fermeture) ; inconnue ⇒ 'fr' ;
//   L2  l'inscription range cette langue, et l'app ne la réécrit QUE sur un choix (fermé ⇒ rien n'est réécrit) ;
//   L3  inventaire : chaque module serveur qui envoie un e-mail (envoyerSmtp / gabaritMail) est classé ici, avec la source de
//       SA langue ; un nouvel expéditeur non classé rougit ;
//   L4  les mots des e-mails (api/_lib/mail-textes.js) : chaque clé dans les cinq langues, non vide ;
//   L5  le préavis aux créateurs partenaires (seul e-mail resté en français) part dans les cinq langues (exécuté) ;
//   L6  les 12 modèles Supabase et leurs sujets : une branche par langue (en, es, it, de, sinon fr) sur `.Data.langue` ;
//   L7  e-mails aux ACHETEURS : la facture Pro suit la destination de la vente (`langueFacture`), pas le vendeur.
//   node scripts/audit-mails-langue.cjs [--prouve]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');

// La langue de chaque expéditeur : 'compte' = `user_metadata.langue` du compte qui reçoit (adresseDuCompte / session) ;
// 'destination' = le pays ou la plateforme de la vente (acheteur) ; 'proprietaire' = Julien seul (alertes d'exploitation).
const INVENTAIRE = {
  'api/_lib/appareil-nouveau.js': 'compte', 'api/_lib/bilan-semaine-mail.js': 'compte', 'api/_lib/clients-partis.js': 'compte',
  'api/_lib/cycle-mails.js': 'compte', 'api/_lib/effacement-gratuits.js': 'compte', 'api/_lib/facture-pro.js': 'destination',
  'api/_lib/mail-essai.js': 'compte', 'api/_lib/rappel-prelevement.js': 'compte', 'api/_lib/relances-essai.js': 'compte',
  'api/_lib/sonde-captures.js': 'proprietaire', 'api/_lib/demande-aide.js': 'proprietaire', 'api/_lib/suppression-compte.js': 'compte', 'api/_lib/suppression-differee.js': 'compte',
  'api/compte.js': 'compte', 'api/ship-reminders.js': 'compte',
  // (24 déc., train app 7) la file des e-mails non vitaux part dans la langue que chaque e-mail porte (rangée par l'appelant, celle du
  // compte) ; l'avis « Signaler un problème » va à l'éditeur.
  'api/_lib/mails-file.js': 'compte', 'api/_lib/signalement-mail.js': 'proprietaire',
};
const MUTATIONS = {
  'ferme-affichee': ['src/langueCompte.js', "  return { langue: langueNavigateur(nav), aligner: false, source: 'navigateur' };", "  return { langue: LANGUES_COMPTE.includes(affichee) ? affichee : 'fr', aligner: true, source: 'affichee' };", 'L1'],
  'aligne-toujours': ['src/App.jsx', 'if (!lm.aligner) return;', '', 'L2'],
  'partenaire-fr': ['api/_lib/partenaires-connect.js', "const L = langueMail(langue), ms", "const L = 'fr', ms", 'L5'],
  'expediteur-non-classe': ['__inventaire__', "'api/_lib/sonde-captures.js': 'proprietaire', ", '', 'L3'],
  'modele-sans-allemand': ['docs/emails/supabase/recovery.html', 'eq $l "de"', 'eq $l "xx"', 'L6'],
  'facture-langue-vendeur': ['api/_lib/facture-pro.js', 'langueFacture({ pays: preuve.pays,', 'langueFacture({ pays: null && preuve.pays,', 'L7'],
};
const mut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const M = MUTATIONS[mut];
const texte = (f) => { const s = lire(f); if (M && M[0] === f) { if (!s.includes(M[1])) { console.error('ancre absente : ' + M[1]); process.exit(2); } return s.replace(M[1], M[2]); } return s; };
let ko = 0, n = 0;
const dit = (ok, l, d) => { n++; if (!ok) ko++; console.log(`${ok ? 'OK  ' : 'KO  '}${l}${!ok && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : ''}`); };

(async () => {
  if (process.argv.includes('--prouve')) {
    let vus = 0;
    for (const [k, [, , , ctrl]] of Object.entries(MUTATIONS)) {
      let s = ''; try { s = execFileSync(process.execPath, [__filename, '--mutation=' + k], { encoding: 'utf8' }); } catch (e) { s = String(e.stdout || ''); }
      const rouge = new RegExp('^KO  ' + ctrl, 'm').test(s);
      console.log(`${rouge ? 'OK ' : 'KO '} mutation ${k} ⇒ ${ctrl} ${rouge ? 'rouge' : 'reste vert'}`); if (rouge) vus++;
    }
    const t = Object.keys(MUTATIONS).length; console.log(`\n${vus === t ? '✅' : '❌'} audit-mails-langue --prouve : ${vus}/${t}`); process.exit(vus === t ? 0 : 1);
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mails-langue-'));
  try {
    const copie = (f) => { const d = path.join(tmp, f); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, texte(f)); return d; };
    fs.cpSync(path.join(R, 'api'), path.join(tmp, 'api'), { recursive: true });
    fs.cpSync(path.join(R, 'src'), path.join(tmp, 'src'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
    // L1
    const LC = await import(pathToFileURL(copie('src/langueCompte.js')).href);
    const nav = (l) => ({ languages: [l], language: l });
    const cas = [
      [{ ouvert: false, choisie: null, affichee: 'fr', nav: nav('it-IT') }, 'it', false],
      [{ ouvert: false, choisie: 'en', affichee: 'fr', nav: nav('de-AT') }, 'de', false],
      [{ ouvert: false, choisie: null, affichee: 'fr', nav: nav('pl-PL') }, 'fr', false],
      [{ ouvert: true, choisie: 'es', affichee: 'es', nav: nav('it-IT') }, 'es', true],
      [{ ouvert: true, choisie: null, affichee: 'en', nav: nav('fr-FR') }, 'en', true],
    ];
    const faux = cas.filter(([e, l, a]) => { const r = LC.langueDesMails(e); return r.langue !== l || r.aligner !== a; }).map(([e]) => e);
    dit(!faux.length, 'L1 langue des e-mails : choix fermé ⇒ navigateur (it, de), inconnue ⇒ fr ; choix ouvert ⇒ la langue choisie', faux);
    // L2
    const cnx = texte('src/ecrans/Connexion.jsx'), app = texte('src/App.jsx');
    dit(/const langueInscription = \(\) => \{[^\n]*langueDesMails\(\{ ouvert: choixLangueOuvert\(\), choisie: ch, affichee: l \}\)\.langue; \};/.test(cnx) && /data: \{ langue: langueInscription\(\)/.test(cnx)
      && /const lm = langueDesMails\(\{ ouvert: choixLangueOuvert\(\), choisie: langueChoisie\(\), affichee: langueCourante\(\) \}\); if \(!lm\.aligner\) return;[^\n]*alignerLangueCompte\(\{[^\n]*langue: lm\.langue \}\)/.test(app),
    "L2 l'inscription range la langue des e-mails ; l'app ne la réécrit que sur un choix");
    // L3
    const inv = M && M[0] === '__inventaire__' ? Object.fromEntries(Object.entries(INVENTAIRE).filter(([f]) => !M[1].includes(f))) : INVENTAIRE;
    const tous = [];
    const marche = (d) => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) marche(p); else if (p.endsWith('.js')) tous.push(p); } };
    marche('api');
    const expediteurs = tous.filter((f) => !['api/_lib/smtp.js', 'api/_lib/mail-gabarit.js'].includes(f) && /envoyerSmtp|gabaritMail\(/.test(lire(f)));
    const nonClasses = expediteurs.filter((f) => !inv[f]);
    const sansLangue = expediteurs.filter((f) => inv[f] === 'compte' && !/langue/.test(lire(f)));
    dit(!nonClasses.length && !sansLangue.length, `L3 inventaire : ${expediteurs.length} modules envoient un e-mail, chacun classé avec la source de SA langue`, { nonClasses, sansLangue });
    // L4
    const T = await import(pathToFileURL(copie('api/_lib/mail-textes.js')).href);
    const cles = Object.keys(T.TEXTES_MAIL.fr);
    const manques = {}; for (const l of T.LANGUES_MAIL) { const m = cles.filter((k) => !String((T.TEXTES_MAIL[l] || {})[k] || '').trim()); if (m.length) manques[l] = m.slice(0, 5).concat(m.length > 5 ? ['… ' + m.length] : []); }
    dit(!Object.keys(manques).length && T.LANGUES_MAIL.join() === 'fr,en,es,it,de', `L4 les mots des e-mails : ${cles.length} clés dans les ${T.LANGUES_MAIL.length} langues`, manques);
    // L5
    let P = null; try { P = await import(pathToFileURL(copie('api/_lib/partenaires-connect.js')).href); } catch (e) { P = { err: String(e && e.message) }; }
    const vus = {};
    if (P && P.mailPartenaire) for (const l of ['fr', 'en', 'es', 'it', 'de']) vus[l] = P.mailPartenaire({ sujet: 'S', texte: 'T', quoi: { cle: 'j7', echeance: '2027-01-05T10:00:00Z' }, langue: l });
    const sujets = new Set(Object.values(vus).map((v) => v.sujet));
    dit(!!(P && P.mailPartenaire) && sujets.size === 5 && Object.entries(vus).every(([l, v]) => v.langue === l && /5/.test(v.texte)) && /mailPartenaire\(\{ sujet, texte, quoi, langue: adr\.langue \}\)/.test(lire('api/ship-reminders.js')),
      'L5 le préavis partenaire part dans la langue du compte (5 sujets différents, la date dedans)', P && P.err ? P.err : vus);
    // L6
    const dossier = 'docs/emails/supabase';
    const modeles = fs.readdirSync(path.join(R, dossier)).filter((f) => f.endsWith('.html'));
    const sansBranche = modeles.filter((f) => { const s = texte(`${dossier}/${f}`); return !['en', 'es', 'it', 'de'].every((l) => s.includes(`eq $l "${l}"`)) || !/\.Data\.langue/.test(s); });
    const sj = JSON.parse(lire('supabase/templates/sujets.json'));
    const sujetsSans = Object.entries(sj).filter(([, v]) => !['en', 'es', 'it', 'de'].every((l) => String(v.sujet).includes(`eq $l "${l}"`))).map(([k]) => k);
    dit(modeles.length === 12 && !sansBranche.length && Object.keys(sj).length === 12 && !sujetsSans.length, `L6 les ${modeles.length} modèles Supabase et leurs sujets : une branche par langue sur .Data.langue`, { sansBranche, sujetsSans });
    // L7
    dit(/const langue = langueFactureValide\(corps\.langue\) \|\| langueFacture\(\{ pays: preuve\.pays, paysVinted: preuve\.paysVinted, langueVendeur: corps\.langueVendeur \}\)\.langue;/.test(texte('api/_lib/facture-pro.js')),
      "L7 la facture à l'acheteur suit la destination de la vente (pays, Vinted du pays), la langue du vendeur seulement en repli");
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} audit-mails-langue : ${n - ko} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
