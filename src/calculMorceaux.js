// ════════════════════════════════════════════════════════════════════════════
//  UN LONG CALCUL QUI REND LA MAIN (31 déc., v19-vitesse — Julien : « un énorme problème, c'est la rapidité »)
//
//  Un calcul écrit en générateur (il cède aux endroits qu'il choisit) est déroulé par tranches de quelques millisecondes : entre deux
//  tranches, le navigateur peint et répond au doigt. Le résultat est celui du calcul fait d'un trait — seul le moment change.
//  `encore()` faux (l'écran est parti, une donnée a changé) ⇒ arrêté, rend `undefined` : rien n'est posé.
// ════════════════════════════════════════════════════════════════════════════
const maintenant = () => { try { return performance.now(); } catch (_) { return Date.now(); } };
let canal = null; const file = [];
// Une vraie TÂCHE (jamais une micro-tâche : elle ne laisserait passer ni image ni toucher), sans les 4 ms de `setTimeout`.
export function ceder() {
  return new Promise((ok) => {
    if (typeof MessageChannel !== 'function') { setTimeout(ok, 0); return; }
    if (!canal) { canal = new MessageChannel(); canal.port1.onmessage = () => { const f = file.shift(); if (f) f(); }; }
    file.push(ok); canal.port2.postMessage(0);
  });
}
export async function parMorceaux(gen, { budgetMs = 8, encore = () => true, pause = ceder } = {}) {
  for (;;) {
    if (!encore()) { try { gen.return(); } catch (_) { /* rien */ } return undefined; }
    const fin = maintenant() + budgetMs;
    do { const x = gen.next(); if (x.done) return x.value; } while (maintenant() < fin);
    await pause();
  }
}
