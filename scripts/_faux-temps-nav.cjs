// En plus de _faux-temps.cjs (node -r ./scripts/_faux-temps-nav.cjs scripts/bancs/…) : chaque page des navigateurs lancés par playwright part de la même fausse heure.
require('./_faux-temps.cjs');
const Module = require('module'); const charger = Module._load;
const marque = Symbol('faux');
function patch(pw) {
  if (!pw || !pw.chromium || pw.chromium[marque]) return pw;
  const launch = pw.chromium.launch.bind(pw.chromium);
  pw.chromium.launch = async (...a) => {
    const b = await launch(...a); const nc = b.newContext.bind(b), np = b.newPage.bind(b);
    b.newContext = async (...o) => { const c = await nc(...o); await c.clock.install({ time: Date.now() }); await c.clock.resume(); return c; };
    b.newPage = async (...o) => { const p = await np(...o); await p.context().clock.install({ time: Date.now() }); await p.context().clock.resume(); return p; };
    return b;
  };
  pw.chromium[marque] = true; return pw;
}
Module._load = function (req, ...r) { const m = charger.call(this, req, ...r); return /^playwright(-core)?$/.test(req) || /[\\/]playwright(-core)?$/.test(req) ? patch(m) : m; };
