// ════════════════════════════════════════════════════════════════════════════
//  « C'EST MARQUÉ BORDEREAU DISPO ALORS QUE J'AI REÇU L'ARGENT […] TU DOIS FAIRE QUELQUE CHOSE DE FIABLE » (Julien, 8 déc., 5.583)
//  Le VRAI background.js (scripts/_fond-vm.cjs). Données inventées (n° fictifs), à la FORME mesurée en base (meta d'une
//  transaction : status numérique, status_title, capturedAt ; liste `my_orders` : status, transaction_user_status).
//   C1. une transaction relue APRÈS la liste, « Commande finalisée » (450) ⇒ Terminées, jamais « Bordereau prêt » ;
//   C2. une transaction relue AVANT la liste ne change rien (la liste plus fraîche gagne) ; un titre vide ne prouve rien ;
//   C3. annulée / remboursée dans la transaction fraîche ⇒ annulée ;
//   C4. liste lue il y a plus de 24 h, état pas final ⇒ « à confirmer » (dit), état final ⇒ rien ;
//   C5. un colis déposé (preuve du transporteur) ⇒ En route, plus de bordereau (règle dans le fond) ;
//   C6. le bandeau des favoris n'est pas posé sur Commandes (règle du panneau).
//  §6.1 : `SRC=<background.js d'avant>` ⇒ rouge. `--prouve` : chaque mutation ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const SRC0 = process.env.SRC || path.join(RACINE, 'vinted-sync-extension', 'background.js');
const BADGE = process.env.BADGE || path.join(RACINE, 'vinted-sync-extension', 'vrm-badge.js');
const MUTATIONS = {
  frais: ['if (titre && Number.isFinite(capT) && capT > capL) {', 'if (false) {'],
  ordre: ['capT > capL) {', 'capT > 0) {'],
  vieux: ['Number(maintenant) - capL > COMMANDES_PERIMEES_MS) return', 'false) return'],
  depose: ["x.etat = 'en_route'; x.bordereau = null; x.etatSource = 'depot';", "void 0;"],
  final450: ["transaction_user_status: code === 450 ? 'completed' : ''", "transaction_user_status: ''"],
};
const args = process.argv.slice(2);
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) { let rouge = false; try { execFileSync(process.execPath, ['--max-old-space-size=2500', __filename, '--mutation=' + m], { stdio: 'pipe', timeout: 300000 }); } catch (e) { rouge = e.status === 1; } console.log(`${rouge ? '✅' : '❌'} mutation ${m} ${rouge ? '⇒ rouge' : 'passe ENCORE'}`); if (!rouge) rates++; }
  process.exit(rates ? 1 : 0);
}
let SRC = SRC0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) { const [a, b] = MUTATIONS[mut]; const s = fs.readFileSync(SRC0, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); } SRC = path.join(os.tmpdir(), `bg-cmd-${mut}-${process.pid}.js`); fs.writeFileSync(SRC, s.replace(a, b)); process.on('exit', () => { try { fs.unlinkSync(SRC); } catch (_) {} }); }
let ko = 0, ok = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log('  ❌ ' + quoi + (d ? ' — ' + String(d).slice(0, 400) : '')); } };
const f = faireFond({ src: SRC });
const E = f.ctx.etatVenteFrais;
const H = 3600000, now = Date.parse('2026-12-08T13:00:00Z');
const liste = { transaction_id: 900001, status: 'Envoie le colis avant le 10 déc.', transaction_user_status: 'needs_action' };
const iso = (t) => new Date(t).toISOString();
if (typeof E !== 'function') { console.log('  ❌ etatVenteFrais absente : l’état d’une vente ne lit que la liste'); console.log('\n❌ commandes fiables : 1 rouge(s)'); process.exit(1); }
console.log('C1–C3. L’état le plus frais gagne');
{ const r = E(liste, { status: '450', status_title: 'Commande finalisée - l’acheteur a validé la commande', capturedAt: iso(now - H) }, now - 2 * H, now);
  dit(r.etat === 'finalisee', 'C1 · transaction finalisée relue après la liste ⇒ Terminée', JSON.stringify(r)); }
{ const r = E(liste, { status: '450', status_title: 'Commande finalisée', capturedAt: iso(now - 3 * H) }, now - 2 * H, now);
  dit(r.etat === 'a_expedier', 'C2 · transaction relue AVANT la liste : la liste (plus fraîche) gagne', JSON.stringify(r)); }
{ const r = E(liste, { status: '1', status_title: '', capturedAt: iso(now - H) }, now - 2 * H, now);
  dit(r.etat === 'a_expedier', 'C2 · un titre vide (une conversation) ne prouve rien', JSON.stringify(r)); }
{ const r = E(liste, { status: '510', status_title: 'Commande annulée, remboursement en cours', capturedAt: iso(now - H) }, now - 2 * H, now);
  dit(r.etat === 'annulee', 'C3 · annulée dans la transaction fraîche ⇒ annulée', JSON.stringify(r)); }
{ const r = E(liste, { status: '450', status_title: 'Commande validée', capturedAt: iso(now - H) }, now - 2 * H, now);
  dit(r.etat !== 'a_expedier', 'C1 · 450 (finalisée) sans le mot « finalisée » ne redevient jamais « à expédier »', JSON.stringify(r)); }
console.log('C4. Une liste ancienne');
{ const r = E(liste, null, now - 30 * H, now);
  dit(r.etat === 'a_expedier' && r.aConfirmer === 'liste_ancienne', 'C4 · liste de 30 h, à expédier ⇒ « à confirmer » (dit, rien changé)', JSON.stringify(r)); }
{ const r = E(Object.assign({}, liste, { status: 'Commande finalisée' }), null, now - 30 * H, now);
  dit(!r.aConfirmer, 'C4 · un état final n’est jamais « à confirmer »', JSON.stringify(r)); }
{ const r = E(liste, null, now - 2 * H, now);
  dit(!r.aConfirmer, 'C4 · liste de 2 h : rien à confirmer', JSON.stringify(r)); }
console.log('C5. Déposé ⇒ En route');
{ const s = fs.readFileSync(SRC, 'utf8'); const i = s.indexOf('x.depose = { at: p0.at'); const bloc = i > 0 ? s.slice(i, i + 400) : '';
  dit(/x\.etat = 'en_route'; x\.bordereau = null;/.test(bloc), 'C5 · le colis déposé (preuve par SON n° de suivi) passe En route, sans bordereau', bloc.slice(0, 200)); }
console.log('C6. Le bandeau des favoris');
{ const b = fs.readFileSync(BADGE, 'utf8'); const m = /const extras = \[(?:[A-Za-z_$][\w$]*(?:\([\w$, ]*\))?, )*\(([^)]*)\) && e\.plateforme === 'vinted' \? '' : principal/.exec(b);   // (24 déc., train ext 18) d'autres cartes peuvent précéder (arret6) : la règle seule est jugée
  dit(!!m && /'ventes'/.test(m[1]) && /'favoris'/.test(m[1]), 'C6 · pas de bandeau des favoris sur Commandes', m ? m[1] : 'règle absente'); }
console.log(ko ? `\n❌ commandes fiables : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ commandes fiables : ${ok} vert(s)`);
process.exit(ko ? 1 : 0);
