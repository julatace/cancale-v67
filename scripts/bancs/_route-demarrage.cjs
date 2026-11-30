// ═════════════════════════════════════════════════════════════════════════════
//  LA VRAIE LECTURE GROUPÉE DU DÉMARRAGE DANS UN BANC DE RENDU (30 nov., lot S4)
//  `api/_lib/demarrage.js` (`/api/compte?mode=demarrage`) EXÉCUTÉE dans le processus du banc (loi 10), sur la base du
//  banc (`repondre` de `_base-volume`) : la route lit au nom de la session (toutes les lignes du banc sont à ce vendeur).
//  `executer(url, entetes)` ⇒ { status, corps (JSON en clair), octets (gzip, comme le CDN) }.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), zlib = require('zlib');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..', '..');
function routeDemarrage({ base, repondre }) {
  let route = null;
  return async function executer(urlTxt, entetes) {
    if (!route) route = (await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'demarrage.js')).href)).routeDemarrage;
    const res = { statusCode: 200, corps: '', setHeader() {}, end(x) { if (x != null) this.corps = String(x); } };
    const chercher = async (u, o) => { const rep = repondre(String(u), o.headers.Range, base); return new Response(JSON.stringify(rep.body), { status: rep.status }); };
    await route({ method: 'GET', headers: { authorization: entetes.authorization }, query: Object.fromEntries(new URL(urlTxt).searchParams) }, res, { chercher });
    return { status: res.statusCode, corps: res.corps, octets: zlib.gzipSync(res.corps).length };
  };
}
module.exports = { routeDemarrage };
