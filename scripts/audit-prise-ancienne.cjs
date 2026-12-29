// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « UNE ANCIENNE PRISE NE TUE PAS LA NOUVELLE » (29 déc., revue coque). EXÉCUTE src/tempsReel.js `ouvrirCanal` avec une
//  prise simulée et des minuteurs tenus à la main :
//   A1 `reprendre()` pendant qu'une prise est encore EN CONNEXION : l'erreur que l'ancienne prise lève APRÈS sa fermeture ne ferme
//      pas la nouvelle, qui se rejoint ('joint') ;
//   A2 une jonction refusée pour jeton EXPIRÉ (« InvalidJWTToken: Token has expired ») n'est pas un refus définitif : état
//      ≠ 'refuse', une nouvelle tentative est programmée ;
//   A3 un vrai refus de droits (« Unauthorized: You do not have permissions… ») reste 'refuse' (rien de réessayé).
//  `MUT=1` : l'erreur retombe sur la prise du module (l'ancien `ws && ws.close()`) ⇒ A1 rouge ; `MUT=2` : la règle du jeton
//  expiré retirée ⇒ A2 rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const MUT = process.env.MUT || '';
let fichier = path.join(R, 'src', 'tempsReel.js'), tmp = null;
if (MUT) {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'prise-ancienne-'));
  let src = fs.readFileSync(fichier, 'utf8');
  if (MUT === '1') src = src.replace('s.onerror = () => { try { s.close(); } catch (_) {} };', 's.onerror = () => { try { ws && ws.close(); } catch (_) {} };').replace("s.onclose = () => { if (s !== ws) return; ", 's.onclose = () => { ').split('w.onerror = null; ').join('');
  if (MUT === '2') src = src.replace(/else if \(RE_JETON\.test[^\n]*\n/, '\n');
  fichier = path.join(tmp, 'tempsReel.js'); fs.writeFileSync(fichier, src);
}
const u = JSON.stringify(require('url').pathToFileURL(fichier).href);
const code = `
  const T = await import(${u});
  const banc = (reponseJonction) => {
    const minuteurs = new Map(); let nm = 0; const prises = []; const etats = [];
    class WS { constructor() { this.readyState = 0; this.envoyes = []; prises.push(this); }
      ouvrir() { this.readyState = 1; this.onopen && this.onopen(); }
      send(t) { const m = JSON.parse(t); this.envoyes.push(m);
        if (m.event === 'phx_join') Promise.resolve().then(() => this.onmessage && this.onmessage({ data: JSON.stringify({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: reponseJonction }) })); }
      close() { const avant = this.readyState; this.readyState = 3;
        // Fermée PENDANT sa connexion, une vraie prise lève son « error » plus tard, puis « close ».
        if (avant === 0) setTimeout(() => { this.onerror && this.onerror(); this.onclose && this.onclose(); }, 0);
        else if (this.onclose) this.onclose(); } }
    const c = T.ouvrirCanal({ url: 'https://banc', cleApi: 'k', jeton: 'j', uid: 'U', surLigne: () => {}, surEtat: (e) => etats.push(e), WS,
      minuteur: (f, ms) => { const id = ++nm; minuteurs.set(id, { f, ms }); return id; }, annuler: (id) => minuteurs.delete(id),
      intervalle: () => 0, arretIntervalle: () => {} });
    return { c, prises, etats, minuteurs };
  };
  const attendre = () => new Promise((r) => setTimeout(r, 5));
  const ok = { status: 'ok', response: {} };
  // A1
  const a = banc(ok);
  a.c.reprendre();                       // la 1re prise est encore en connexion
  a.prises[1].ouvrir();                  // la nouvelle s'ouvre…
  await attendre();                      // …puis l'ancienne lève son erreur
  const A1 = { etat: a.c.etat(), prises: a.prises.length, nouvelle: a.prises[1].readyState, attente: a.minuteurs.size };
  // A2
  const b = banc({ status: 'error', response: { reason: 'InvalidJWTToken: Token has expired 12 seconds ago' } });
  b.prises[0].ouvrir(); await attendre();
  const A2 = { etat: b.c.etat(), attente: b.minuteurs.size };
  // A3
  const d = banc({ status: 'error', response: { reason: 'Unauthorized: You do not have permissions to read from this Channel topic' } });
  d.prises[0].ouvrir(); await attendre();
  const A3 = { etat: d.c.etat(), attente: d.minuteurs.size };
  console.log(JSON.stringify({ A1, A2, A3 }));`;
let r; try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = { erreur: String(e.stdout || e.message).slice(0, 800) }; }
if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
if (r.erreur) dit(false, 'le banc a tourné', r.erreur);
else {
  dit(r.A1.etat === 'joint' && r.A1.nouvelle === 1 && r.A1.prises === 2 && r.A1.attente === 0, 'A1 l’erreur de l’ancienne prise ne ferme pas la nouvelle, jointe', r.A1);
  dit(r.A2.etat !== 'refuse' && r.A2.attente === 1, 'A2 un jeton expiré : réessayé plus tard, jamais « refusé »', r.A2);
  dit(r.A3.etat === 'refuse' && r.A3.attente === 0, 'A3 un refus de droits reste un refus', r.A3);
}
console.log(`\n${ok} contrôle(s) OK, ${ko} en échec${MUT ? ' (mutation : rouge attendu)' : ''}`);
process.exit(ko ? 1 : 0);
