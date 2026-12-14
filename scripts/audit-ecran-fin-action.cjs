#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════
//  L'ÉCRAN QUI BLOQUE S'EN VA QUAND L'EXTENSION A FINI — CÔTÉ FOND (ext. 5.583)
//  Julien, 8 déc. : « quand l'extension a fini elle doit enlever le message qui bloque ». On EXÉCUTE le vrai background.js :
//   A1  une commande seule (sans total) finie ⇒ l'action n'est plus active, fin « fini », l'écran (réponse `etat`) éteint
//   A2  une série de 3 : active après la 1re et la 2e, finie après la 3e — même si la dernière a échoué
//   A3  un arrêt pour vérification reste une fin « verification » (rien ne repart)
//   A4  un geste « en cours » sans pouls depuis 70 s ⇒ `etat` le dit éteint ; à 30 s il est encore là
//   A5  au démarrage du worker : la commande d'un worker mort est finie (« interrompu ») ; la série des favoris perd « en cours »
//   A6  le pouls : un geste « en cours » arme la minuterie de 20 s
//  `AUDIT_BG=<chemin>` juge un autre background.js. `--mutation=nom`, `--prouve`. Données inventées.
// ════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'jamais-fini': ["const fini = !stop && !(total > 0 && nFini + 1 < total);", "const fini = false;"],
  'fini-sur-reussite': ["const fini = !stop && !(total > 0 && nFini + 1 < total);", "const fini = !stop && !(total > 0 && fait + (ok ? 1 : 0) < total);"],
  'sans-pouls': ["return a.enCours === true ? age < ACTION_MUET_MS : age < ACTION_FRAIS_MS;", "return age < ACTION_FRAIS_MS;"],
  'sans-demarrage': ["sansRejet(nettoyerActionAuDemarrage(), 'actiondemarrage');", ""],
  'pouls-muet': ["if (a && a.actif === true && a.enCours === true) armerPoulsAction(); }", "}"],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌ A\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-ecran-fin-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'j' };
const SENDER = { tab: { id: 3, url: 'https://www.vinted.fr/member/items' } };
const monter = (store = {}) => faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes: {}, store });
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const etat = (f) => f.envoyer({ from: 'vrm-action', action: 'etat' }, SENDER);
const brut = (f) => f.store.vrmActionEnCours || null;
(async () => {
  { const f = monter(); await attendre(20);
    await f.ctx.avecActionPleinBrut('baisse', { uid: UID, id: '7001' }, async () => ({ ok: true }));
    const a = brut(f), e = await etat(f);
    dit(a && a.actif === false && a.fin && a.fin.raison === 'fini' && e && e.action && e.action.actif === false, 'A1 commande seule finie ⇒ plus active, fin « fini », écran éteint', JSON.stringify({ a, e })); }
  { const f = monter(); await attendre(20);
    const pas = [];
    for (const [i, r] of [[1, { ok: true }], [2, { ok: true }], [3, { ok: false, code: 'refus' }]]) { await f.ctx.avecActionPleinBrut('baisse', { uid: UID, id: '700' + i, total: 3 }, async () => r); pas.push(brut(f).actif); }
    dit(pas[0] === true && pas[1] === true && pas[2] === false && brut(f).fin && brut(f).fin.raison === 'fini', 'A2 série de 3 : active après 1 et 2, finie après la 3e (même échouée)', JSON.stringify({ pas, a: brut(f) })); }
  { const f = monter(); await attendre(20);
    await f.ctx.avecActionPleinBrut('baisse', { uid: UID, id: '7001', total: 3 }, async () => ({ ok: false, code: 'verification' }));
    dit(brut(f).actif === false && brut(f).fin && brut(f).fin.raison === 'verification', 'A3 arrêt pour vérification ⇒ fin « verification »', JSON.stringify(brut(f))); }
  { const base = { v: 1, actif: true, enCours: true, sorte: 'republier', uid: UID, fait: 0, total: 2 };
    const f = monter({ vrmActionEnCours: Object.assign({}, base, { maj: Date.now() - 70000 }) }); await attendre(20);
    f.store.vrmActionEnCours = Object.assign({}, base, { maj: Date.now() - 70000, inst: 'x' });
    const e1 = await etat(f);
    f.store.vrmActionEnCours = Object.assign({}, base, { maj: Date.now() - 30000, inst: 'x' });
    const e2 = await etat(f);
    dit(e1.action && e1.action.actif === false && e2.action && e2.action.actif === true, 'A4 « en cours » muet 70 s ⇒ éteint ; 30 s ⇒ encore là', JSON.stringify({ e1: e1.action && e1.action.actif, e2: e2.action && e2.action.actif })); }
  { const f = monter({ vrmActionEnCours: { v: 1, actif: true, enCours: true, sorte: 'republier', uid: UID, maj: Date.now(), inst: 'w-mort' } }); await attendre(30);
    const g = monter({ vrmActionEnCours: { v: 1, actif: true, enCours: true, sorte: 'favoris', uid: UID, maj: Date.now(), inst: 'w-mort' } }); await attendre(30);
    const a = brut(f), b = brut(g);
    dit(a.actif === false && a.fin && a.fin.raison === 'interrompu' && b.actif === true && b.enCours === false, 'A5 démarrage : commande d’un worker mort finie, série des favoris gardée sans « en cours »', JSON.stringify({ a, b })); }
  { const f = monter(); await attendre(20); const n0 = f.j.minuteries.filter((m) => m === 20000).length;
    await f.ctx.poserAction({ actif: true, enCours: true, sorte: 'baisse', uid: UID });
    dit(f.j.minuteries.filter((m) => m === 20000).length > n0, 'A6 un geste « en cours » arme le pouls de 20 s', JSON.stringify(f.j.minuteries)); }
  console.log(`\n${ko ? '❌' : '✅'} écran de fin d’action (fond) : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
