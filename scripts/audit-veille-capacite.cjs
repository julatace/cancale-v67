#!/usr/bin/env node
// AUDIT « TEMPS RÉEL PLEIN ⇒ LA VEILLE NE CHARGE PAS LA BASE » (24 déc. 2026, analyse de capacité)
// Supabase Realtime est plafonné à 500 connexions simultanées (offre Pro). Au-delà, chaque onglet sondait la base
// toutes les 15 s. EXÉCUTE src/tempsReel.js (periodeVeille, tempsReelIndisponible, ouvrirCanal avec une prise simulée) :
//   C1  prise refusée ou pleine, aucun geste récent : 60 s ± 20 % (48 à 72 s), l'écart suit le tirage au hasard ;
//   C2  juste après un geste (< 30 s) : 15 s ;
//   C3  rien ne change ailleurs : temps réel joint 120 s ; prise juste coupée 15 s / 30 s au repos ;
//   C4  la prise : jonction refusée pour « trop de connexions » ⇒ état `plein` ET nouvel essai plus tard ;
//       refusée pour une autre raison ⇒ `refuse`, plus d'essai ; deux essais ratés sans jonction ⇒ indisponible ;
//   C5  VeilleTempsReel passe `indisponible` et un écart retiré à chaque sonde.
// `--mutation` : periodeVeille ignore `indisponible` ⇒ C1 rouge.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const MUT = process.argv.includes('--mutation');
let fichier = path.join(R, 'src', 'tempsReel.js'), tmp = null;
if (MUT) {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-veille-mut-'));
  const s = fs.readFileSync(fichier, 'utf8');
  const a = '  if (indisponible) {';
  if (!s.includes(a)) { console.log('❌ mutation introuvable'); process.exit(1); }
  fs.writeFileSync(path.join(tmp, 'tempsReel.js'), s.replace(a, '  if (false) {'));
  fichier = path.join(tmp, 'tempsReel.js');
}
const u = JSON.stringify(require('url').pathToFileURL(fichier).href);
const code = `
  const T = await import(${u});
  const r = {};
  r.c1 = [0, 0.5, 1].map((alea) => T.periodeVeille({ indisponible: true, depuisGeste: 5 * 60000, alea }));
  r.c2 = T.periodeVeille({ indisponible: true, depuisGeste: 3000, alea: 1 });
  r.c3 = { rt: T.periodeVeille({ realtime: true, depuisGeste: 0 }), coupe: T.periodeVeille({ depuisGeste: 3000 }), repos: T.periodeVeille({ depuisGeste: 5 * 60000 }) };
  // Une prise simulée : le serveur répond à la jonction par 'reponse'.
  const essai = (reponse) => {
    const minuteurs = []; const prises = [];
    class WS { constructor() { this.readyState = 1; prises.push(this); setTimeout(() => this.onopen && this.onopen(), 0); }
      send(t) { const m = JSON.parse(t); if (m.event === 'phx_join') setTimeout(() => this.onmessage && this.onmessage({ data: JSON.stringify({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: reponse }) }), 0); }
      close() { this.readyState = 3; if (this.onclose) this.onclose(); } }
    const etats = [];
    const c = T.ouvrirCanal({ url: 'https://banc', cleApi: 'k', jeton: 'j', uid: 'U', surLigne: () => {}, surEtat: (e) => etats.push(e), WS,
      minuteur: (f, ms) => { minuteurs.push(ms); return minuteurs.length; }, annuler: () => {}, intervalle: () => 1, arretIntervalle: () => {} });
    return new Promise((ok) => { const t0 = Date.now(); const voir = () => { if (c.etat() === 'connexion' && Date.now() - t0 < 3000) return setTimeout(voir, 10); setTimeout(() => ok({ etat: c.etat(), etats: etats.slice(), relances: minuteurs.length, indispo: T.tempsReelIndisponible(c), prises: prises.length }), 20); }; setTimeout(voir, 10); });
  };
  r.plein = await essai({ status: 'error', response: { reason: 'too_many_connections' } });
  r.refuse = await essai({ status: 'error', response: { reason: 'Unauthorized' } });
  r.joint = await essai({ status: 'ok', response: {} });
  r.coupes = T.tempsReelIndisponible({ etat: () => 'ferme', essais: () => 2 });
  r.coupe1 = T.tempsReelIndisponible({ etat: () => 'ferme', essais: () => 1 });
  console.log(JSON.stringify(r));`;
let r; try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = { erreur: String(e.stdout || e.message).slice(0, 800) }; }
if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } };
if (r.erreur) dit(false, 'le banc a tourné', r.erreur);
else {
  dit(r.c1[0] === 48000 && r.c1[1] === 60000 && r.c1[2] === 72000, 'C1 temps réel refusé/plein, sans geste : 60 s ± 20 % selon le tirage (48 / 60 / 72 s)', r.c1);
  dit(r.c2 === 15000, 'C2 juste après un geste : 15 s', r.c2);
  dit(r.c3.rt === 120000 && r.c3.coupe === 15000 && r.c3.repos === 30000, 'C3 le reste inchangé (joint 120 s, coupé 15 s, repos 30 s)', r.c3);
  dit(r.plein.etat === 'plein' && r.plein.relances >= 1 && r.plein.indispo, 'C4 « trop de connexions » ⇒ plein, nouvel essai plus tard, indisponible', r.plein);
  dit(r.refuse.etat === 'refuse' && r.refuse.relances === 0 && r.refuse.indispo, 'C4 autre refus ⇒ refuse, plus d’essai, indisponible', r.refuse);
  dit(r.joint.etat === 'joint' && !r.joint.indispo, 'C4 jointe ⇒ disponible', r.joint);
  dit(r.coupes === true && r.coupe1 === false, 'C4 deux essais ratés sans jonction ⇒ indisponible ; un seul ⇒ non', { a: r.coupes, b: r.coupe1 });
}
const v = fs.readFileSync(path.join(R, 'src', 'VeilleTempsReel.jsx'), 'utf8').replace(/^\s*\/\/[^\n]*/gm, '');
dit(/periodeVeille\(\{[^}]*indisponible:\s*!rt && tempsReelIndisponible\(canal\)[^}]*alea:\s*ecart/.test(v) && /doitLire\('veille-temps-reel', periode\)\) \{ ecart = Math\.random\(\)/.test(v), 'C5 VeilleTempsReel passe `indisponible` et retire l’écart à chaque sonde');
console.log(`\n${ok} contrôle(s) OK, ${ko} en échec${MUT ? ' (mutation : rouge attendu)' : ''}`);
process.exit(ko ? 1 : 0);
