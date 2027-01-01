#!/usr/bin/env node
// AUDIT — LA RÉCEPTION TIENT SON DÉLAI, QUELLE QUE SOIT LA TAILLE DE L'E-MAIL (31 déc. 2026). EXÉCUTE la vraie route
// (api/email-inbound.js) sur la fausse base de `_faux-inbound.cjs`, un processus par cas (tué au bout du délai). La route rend 200
// et l'e-mail est rangé ; un e-mail ordinaire noyé dans un gros corps est lu pareil.
'use strict';
const path = require('path'), { spawn } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const DELAI = 15000, V = 'Vinted <no-reply@vinted.fr>';
const suite = (m, n) => m.repeat(Math.ceil(n / m.length)).slice(0, n);
const MOT = 'Marie12 a acheté Baskets Banc 45,00 €\n';
const CAS = {
  'html long 1': { subject: 'Information', html: '<p>Bonjour</p>' + suite('<', 3e5) },
  'html long 2': { subject: 'Information', html: '<p>Bonjour</p>' + suite('<a ', 3e5) },
  'html long 3': { subject: 'Information', html: '<p>Bonjour</p>' + suite('<!--', 3e5) },
  'html long 4': { subject: 'Information', html: '<p>Bonjour</p>' + suite('<style>', 3e5) },
  'vente, corps long 1': { subject: 'Vous avez vendu un article sur Vinted', text: MOT + suite('1', 3e5), vente: true },
  'vente, corps long 2': { subject: 'Vous avez vendu un article sur Vinted', text: MOT + suite('a.', 3e5), vente: true },
  'colis, corps long': { from: 'Mondial Relay <noreply@mondialrelay.fr>', subject: 'Votre colis est disponible en Point Relais', text: 'Votre colis 12345678 est disponible.\n' + suite('\n', 3e5), type: 'suivi' },
  'nom d’expéditeur long': { from: suite('1', 1e5) + ' <no-reply@vinted.fr>', subject: 'Information', text: 'Bonjour' },
  'sujet long': { subject: suite(' ', 3e5) + 'x', text: 'Bonjour' },
};
if (process.argv[2] === '--cas') {
  const c = CAS[process.argv[3]], { fauxInbound } = require(path.join(R, 'scripts/_faux-inbound.cjs')), F = fauxInbound(R), dire = console.log;
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const { vente, type, ...mail } = c;
  F.recoit({ from: V, text: '', ...mail }).then((r) => {
    const l = F.ids(/^email_[a-z0-9]/i).map((x) => x.data), v = l.find((d) => d && d.designation);
    dire(JSON.stringify({ code: r.code, type: (r.corps || {}).type, n: F.ids(/^email_reception_/).length, designation: v && v.designation, prix: v && v.prix })); process.exit(0);
  });
} else {
  const un = (nom) => new Promise((fin) => {
    const t = Date.now(); let s = '';
    const p = spawn(process.execPath, [__filename, '--cas', nom], { env: { ...process.env, AUDIT_RACINE: R } });
    p.stdout.on('data', (d) => { s += d; });
    const g = setTimeout(() => p.kill('SIGKILL'), DELAI);
    p.on('close', () => { clearTimeout(g); let j = null; try { j = JSON.parse(s.trim().split('\n').pop()); } catch (_) {} fin({ nom, ms: Date.now() - t, j }); });
  });
  (async () => {
    let ok = 0, ko = 0;
    for (const nom of Object.keys(CAS)) {
      const c = CAS[nom], { ms, j } = await un(nom);
      const bon = !!j && j.code === 200 && j.n === 1 && (!c.type || j.type === c.type) && (!c.vente || (j.designation === 'Baskets Banc' && Number(j.prix) === 45));
      if (bon) ok++; else ko++;
      console.log(`${bon ? '✅' : '❌'} ${nom} — ${j ? `${ms} ms ${JSON.stringify(j)}` : `pas de réponse en ${DELAI / 1000} s`}`);
    }
    console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
  })();
}
