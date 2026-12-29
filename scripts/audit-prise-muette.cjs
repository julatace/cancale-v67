// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « UNE PRISE REALTIME MUETTE SE VOIT » (28 déc., vente-du-jour — Julien : « je n'ai pas mes 53 € de vente d'aujourd'hui »,
//  puis « ça vient de s'afficher, mais ça a pris du temps »). EXÉCUTE src/tempsReel.js `ouvrirCanal` avec une prise simulée et des
//  minuteurs tenus à la main (aucun délai réel) :
//   P1 une prise qui RÉPOND à ses battements reste la même, 'joint' (aucune réouverture, aucune lecture de plus) ;
//   P2 une prise qui se TAIT (jointe, puis plus aucune réponse au battement) est dite 'ferme' au délai de réponse, fermée, et une
//      NOUVELLE prise s'ouvre aussitôt (pas après l'attente croissante des coupures) — qui se rejoint ('joint') ;
//   P3 une réponse d'un AUTRE battement (ref différent) ne vaut pas la réponse attendue ;
//   P4 `fermer()` (déconnexion) n'est jamais suivi d'une réouverture.
//  `MUT=1` : le guet du battement retiré de la copie exécutée ⇒ P2 doit être rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const MUT = process.env.MUT === '1';
let fichier = path.join(R, 'src', 'tempsReel.js'), tmp = null;
if (MUT) {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'prise-muette-'));
  const src = fs.readFileSync(fichier, 'utf8').replace(/if \(!attenteBattement\) \{ attenteBattement = rb;[^\n]*\n/, '\n');
  fichier = path.join(tmp, 'tempsReel.js'); fs.writeFileSync(fichier, src);
}
const u = JSON.stringify(require('url').pathToFileURL(fichier).href);
const code = `
  const T = await import(${u});
  const essai = async ({ repond = true, autreRef = false, fermerApres = false } = {}) => {
    const minuteurs = new Map(); let nm = 0; const intervalles = new Map(); let ni = 0; const prises = []; const etats = [];
    class WS { constructor() { this.readyState = 1; this.envoyes = []; prises.push(this); Promise.resolve().then(() => this.onopen && this.onopen()); }
      send(t) { const m = JSON.parse(t); this.envoyes.push(m);
        if (m.event === 'phx_join') Promise.resolve().then(() => this.onmessage && this.onmessage({ data: JSON.stringify({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } }) }));
        if (m.event === 'heartbeat' && repond && !(this.muette)) Promise.resolve().then(() => this.onmessage && this.onmessage({ data: JSON.stringify({ topic: 'phoenix', event: 'phx_reply', ref: autreRef ? 'x' + m.ref : m.ref, payload: { status: 'ok', response: {} } }) }));
      }
      close() { this.readyState = 3; if (this.onclose) this.onclose(); } }
    const c = T.ouvrirCanal({ url: 'https://banc', cleApi: 'k', jeton: 'j', uid: 'U', surLigne: () => {}, surEtat: (e) => etats.push(e), WS,
      minuteur: (f, ms) => { const id = ++nm; minuteurs.set(id, { f, ms }); return id; }, annuler: (id) => minuteurs.delete(id),
      intervalle: (f, ms) => { const id = ++ni; intervalles.set(id, f); return id; }, arretIntervalle: (id) => intervalles.delete(id) });
    const vider = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };
    await vider();
    const battre = async () => { for (const f of [...intervalles.values()]) f(); await vider(); };
    const delais = async (ms) => { for (const [id, m] of [...minuteurs]) if (m.ms === ms) { minuteurs.delete(id); m.f(); } await vider(); };
    if (fermerApres) c.fermer();
    await battre(); await delais(T.REPONSE_BATTEMENT_MS);
    await battre(); await delais(T.REPONSE_BATTEMENT_MS);
    return { etat: c.etat(), etats, prises: prises.length, ouvertes: prises.filter((p) => p.readyState === 1).length, battements: prises.reduce((n, p) => n + p.envoyes.filter((m) => m.event === 'heartbeat').length, 0), attente: [...minuteurs.values()].map((m) => m.ms) };
  };
  const r = { repond: await essai(), muette: await essai({ repond: false }), autreRef: await essai({ autreRef: true }), ferme: await essai({ repond: false, fermerApres: true }), delai: T.REPONSE_BATTEMENT_MS };
  console.log(JSON.stringify(r));`;
let r; try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = { erreur: String(e.stdout || e.message).slice(0, 800) }; }
if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
if (r.erreur) dit(false, 'le banc a tourné', r.erreur);
else {
  dit(Number.isFinite(r.delai) && r.delai > 0 && r.delai <= 15000, 'P0 un délai de réponse au battement, court (≤ 15 s)', r.delai);
  dit(r.repond.etat === 'joint' && r.repond.prises === 1 && !r.repond.etats.includes('ferme'), 'P1 une prise qui répond reste la même, jointe', r.repond);
  dit(r.muette.prises >= 2 && r.muette.etats.includes('ferme') && r.muette.etat === 'joint' && r.muette.ouvertes === 1, 'P2 une prise muette est dite fermée, fermée, et une nouvelle prise se rejoint aussitôt', r.muette);
  dit(r.autreRef.prises >= 2 && r.autreRef.etats.includes('ferme'), 'P3 la réponse d’un autre battement ne compte pas', r.autreRef);
  dit(r.ferme.prises === 1 && r.ferme.etat === 'ferme' && r.ferme.ouvertes === 0, 'P4 après fermer(), aucune réouverture', r.ferme);
}
console.log(`\n${ok} contrôle(s) OK, ${ko} en échec${MUT ? ' (mutation : rouge attendu)' : ''}`);
process.exit(ko ? 1 : 0);
