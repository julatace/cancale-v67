#!/usr/bin/env node
// Audit du journal de sécurité (29 déc.) : borné à 100, aucune IP en clair, type inconnu refusé.
const path = require('path');
const { pathToFileURL } = require('url');
(async () => {
  const m = await import(pathToFileURL(path.join(__dirname, '..', 'api', '_lib', 'journal-securite.js')).href);
  let ko = 0; const ok = (c, msg) => { if (!c) { ko++; console.log('✗ ' + msg); } else console.log('✓ ' + msg); };
  let j = [];
  for (let i = 0; i < 130; i++) j = m.ajouterEvenement(j, { type: 'appareil_nouveau', ip: '203.0.113.' + (i % 250), appareil: 'Mac · Chrome' }, { maintenant: 1e12 + i, sel: 'sel' });
  ok(j.length === 100, 'borné à 100 (' + j.length + ')');
  ok(j[0].ts === 1e12 + 129, 'le plus récent d’abord');
  ok(!JSON.stringify(j).includes('203.0.113'), 'aucune IP en clair');
  ok(j.every(x => !x.ip || /^[0-9a-f]{12}$/.test(x.ip)), 'empreinte courte de 12');
  ok(m.empreinteIp('1.2.3.4', '') === null, 'sans sel : pas d’empreinte (jamais l’IP)');
  ok(m.ajouterEvenement(j, { type: 'nimporte' }) === null, 'type inconnu refusé');
  ok(m.LIGNE_JOURNAL_SECURITE === 'vrm_journal_securite', 'nom de ligne');
  if (ko) { console.log(`audit-journal-securite : ${ko} échec(s)`); process.exit(1); }
  console.log('audit-journal-securite : vert');
})();
// Branchement : l'appareil nouveau est consigné ; une lecture ratée n'écrit rien.
(async () => {
  const m = await import(pathToFileURL(path.join(__dirname, '..', 'api', '_lib', 'journal-securite.js')).href);
  const src = require('fs').readFileSync(path.join(__dirname, '..', 'api', '_lib', 'appareil-nouveau.js'), 'utf8').replace(/\/\/.*$/gm, '');
  let ko = 0; const ok = (c, msg) => { if (!c) { ko++; console.log('✗ ' + msg); } else console.log('✓ ' + msg); };
  ok(/consignerSecurite\(\{[^}]*\}, \{ type: 'appareil_nouveau'/.test(src), 'appareil-nouveau consigne au journal');
  const user = { id: '11111111-1111-1111-1111-111111111111' };
  const ecrits = [];
  const fKo = async (u, o) => { if (o && o.method) ecrits.push(u); return { ok: false }; };
  ok(await m.consignerSecurite({ base: 'b', cle: 'c', user, fetcher: fKo }, { type: 'export_donnees' }) === false && !ecrits.length, 'lecture ratée : rien écrit');
  const fOk = async (u, o) => { if (o && o.method) { ecrits.push({ u, o }); return { ok: true }; } return { ok: true, json: async () => [] }; };
  ok(await m.consignerSecurite({ base: 'b', cle: 'c', user, fetcher: fOk }, { type: 'export_donnees', ip: '198.51.100.7' }) === true, 'première ligne créée');
  const corps = ecrits.length ? ecrits[0].o.body : '';
  ok(corps.includes(user.id) && corps.includes('vrm_journal_securite') && !corps.includes('198.51.100.7'), 'SA ligne, sans IP en clair');
  if (ko) { console.log(`audit-journal-securite (branchement) : ${ko} échec(s)`); process.exit(1); }
  console.log('audit-journal-securite (branchement) : vert');
})();
