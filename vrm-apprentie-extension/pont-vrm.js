// ════════════════════════════════════════════════════════════════════════════
//  VRM APPRENTIE — LE PONT VERS TON COMPTE VRM (onglet https://vrm.center seulement).
//  L'apprentie n'a AUCUNE session VRM et n'en lit aucune : elle confie le geste appris (déjà rebâti, sans aucune
//  valeur) à la page VRM ; c'est l'app, connectée, qui l'écrit dans SA ligne dédiée `vrm_gestes_appris` puis répond
//  « rangé » (src/gestesAppris/ecoute.js). Pas de réponse (pas connecté) ⇒ le geste attend, rien n'est perdu.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (window.__vrmApprentiePont) return;
  window.__vrmApprentiePont = true;
  let essais = 0, minuterie = null;
  const envoyer = (msg) => new Promise((res) => { try { chrome.runtime.sendMessage(msg, (r) => { void chrome.runtime.lastError; res(r || null); }); } catch (_) { res(null); } });
  const enAttente = new Map();
  window.addEventListener('message', (ev) => {
    if (ev.source !== window || ev.origin !== location.origin || !ev.data || ev.data.__vrmApprentie !== 'gestes:ranges') return;
    const ids = Array.isArray(ev.data.ids) ? ev.data.ids.filter((x) => typeof x === 'string').slice(0, 20) : [];
    if (!enAttente.has(ev.data.reqId)) return;
    enAttente.delete(ev.data.reqId);
    if (ids.length) envoyer({ type: 'ranges', ids });
  });
  async function confier() {
    const r = await envoyer({ type: 'aRanger' });
    const gestes = r && Array.isArray(r.gestes) ? r.gestes : [];
    if (!gestes.length) { essais = 0; return; }
    const reqId = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    enAttente.set(reqId, true);
    window.postMessage({ __vrmApprentie: 'gestes', reqId, gestes }, location.origin);
    // L'app se charge après la connexion : on redemande toutes les 5 s pendant 2 min au plus.
    if (++essais < 24) { clearTimeout(minuterie); minuterie = setTimeout(confier, 5000); }
  }
  try { chrome.runtime.onMessage.addListener((m) => { if (m && m.type === 'synchroniser') { essais = 0; confier(); } }); } catch (_) {}
  confier();
})();
