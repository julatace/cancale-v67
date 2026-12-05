#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT (4 déc.) — UNE ENQUÊTE, UNE RÉPONSE AU SUPPORT, UN BUG SIGNALÉ NE SONT PAS UNE ÉTAPE DU COLIS
//  Mesuré sur sa base (lecture seule, formes seulement) : « Partagez votre expérience avec Vinted Go ! #… » (une
//  enquête, qui porte un code) était rangé « disponible » ; « Re: Bug application mondial relais » et « Bug application
//  mondial relais » (son échange avec le support) « livré ». Julien : « analyser parfaitement les e-mails ».
//   H1 la relecture (`relireLigneSuivi` : app, widget, rappel du matin) rend ces lignes « info », sans date de retrait ;
//   H2 les vraies notifications gardent leur état (disponible, rappel, retiré, dépôt, transfert « TR : ») ;
//   H3 à la réception (api/email-inbound.js), le sujet hors colis ramène l'état à « info » AVANT la notification et
//      l'écriture de la ligne.
//  `--prouve` : chaque mutation doit rendre ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver } = require('./_mutations-audit.cjs');
const MUTATIONS = {
  'relecture-oubliee': [['api/_lib/suivi-colis.js', "  if (d.status !== 'info' && sujetHorsColis(", "  if (false && sujetHorsColis("]],
  'reception-oubliee': [['api/email-inbound.js', "if (track.status !== 'info' && sujetHorsColis(mail.subject || ''))", "if (false)"]],
  'reponse-oubliee': [['api/_lib/etat-colis-email.js', "/^\\s*(?:re|aw|antw|rif)\\s*:|", "/"]],
  'trop-large': [['api/_lib/etat-colis-email.js', "|\\bbug\\b/;", "|\\bbug\\b|\\bcolis\\b/;"]],
};
if (process.argv.includes('--prouve')) { prouver(__filename, R, MUTATIONS); return; }

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
(async () => {
  try {
    const S = await import('file://' + path.join(R, 'api/_lib/suivi-colis.js'));
    const HORS = [
      { status: 'available', carrier: 'vinted', subject: 'Partagez votre expérience avec Vinted Go ! #1234', code: '123456', suivi: 'VG0000000001' },
      { status: 'delivered', carrier: 'mondialrelay', subject: 'Re: Bug application mondial relais', suivi: '', retireLe: '2026-11-18T17:08:05Z' },
      { status: 'delivered', carrier: 'mondialrelay', subject: 'Bug application mondial relais', suivi: '' },
      { status: 'delivered', carrier: 'chronopost', subject: 'RE: Votre colis XW123456789 a été retiré', suivi: 'XW123456789' },
      { status: 'available', carrier: 'mondialrelay', subject: 'Votre expérience avec Mondial Relay nous intéresse.', code: '123456', suivi: '12345678' },
    ];
    for (const d of HORS) { const r = S.relireLigneSuivi(d); dit(r.status === 'info' && !r.retireLe, `H1 « ${d.subject.slice(0, 44)} » ⇒ info`, `${d.status} → ${r.status}`); }
    const VRAIS = [
      ['Votre colis 12345678 est disponible 📦', 'available'], ['TR :  Votre colis 12345678 est disponible 📦', 'available'],
      ['Rappel : récupère ton colis avant le 25/09/2026', 'available'], ['Le temps file : votre colis vous attend avec impatience ⏳', 'available'],
      ['Votre colis VINTED vous attend toujours en relais Pickup !', 'available'], ['Votre colis a été retiré', 'delivered'],
      ['Confirmation du dépôt de votre colis', 'available'],
    ];
    for (const [sj, st] of VRAIS) { const r = S.relireLigneSuivi({ status: st, subject: sj, code: '123456', suivi: 'XW123456789' }); dit(r.status === st, `H2 « ${sj.slice(0, 44)} » garde « ${st} »`, r.status); }
    const src = fs.readFileSync(path.join(R, 'api/email-inbound.js'), 'utf8');
    const iRegle = src.indexOf("if (track.status !== 'info' && sujetHorsColis(mail.subject || ''))");
    const iParse = src.indexOf('const track = parseCarrierEmail(');
    const iEcrit = src.indexOf("type: 'suivi', carrier, suivi: track.suivi");
    dit(iRegle > iParse && iRegle < iEcrit && /import \{[^}]*sujetHorsColis[^}]*\} from '\.\/_lib\/etat-colis-email\.js'/.test(src), 'H3 à la réception : la règle s’applique entre la lecture de l’e-mail et l’écriture de la ligne', `${iParse} < ${iRegle} < ${iEcrit}`);
  } catch (e) { dit(false, 'le contrôle a pu s’exécuter', String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); }
  console.log(`\naudit-email-hors-colis : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
