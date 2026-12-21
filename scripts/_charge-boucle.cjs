// Charge la boucle d'événements comme un runner de CI occupé (toutes les 5 ms, 25 ms de calcul bloquant). Sert à prouver
//   qu'un contrôle attend un ÉVÉNEMENT et pas un délai : `node -r ./scripts/_charge-boucle.cjs scripts/audit-….cjs`.
setInterval(() => { const f = Date.now() + 25; while (Date.now() < f) {} }, 5).unref();
