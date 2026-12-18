// ═══════════════════════════════════════════════════════════════════════════
// UNE FAUSSE TABLE `app_data`, À LA FORME DE POSTGREST (18 déc., lot chat-aide)
// ═══════════════════════════════════════════════════════════════════════════
// Pour EXÉCUTER une règle serveur (api/_lib/*.js) sans base : un `fetcher` qui
// répond comme PostgREST — GET projeté (`select=a:data->>a`, `data->x->"clé"`),
// filtré (`eq`, `like`, `ilike`, `is`), trié, borné (`limit`) ; POST avec
// `on_conflict=owner,id` et `resolution=ignore-duplicates` (rend [] si la
// ligne existe) ou `merge-duplicates` ; POST simple ⇒ 409 si la clé existe ;
// PATCH filtré (la condition `data->>rev` comprise) ⇒ les lignes touchées.
// Servi par scripts/bancs/_minipgrest.cjs (la même lecture que les bancs).
// `panne` : { lecture: true } ⇒ 503 sur les GET ; { ecriture: true } ⇒ 503 sur POST/PATCH.
// Aucune donnée réelle : les lignes sont celles que le banc pose.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { servir, test } = require(path.join(__dirname, 'bancs', '_minipgrest.cjs'));

function reponse(status, body) {
  return { ok: status >= 200 && status < 300, status, json: async () => (typeof body === 'string' ? JSON.parse(body) : body), text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) };
}

function fauxAppData({ lignes = [], emails = {}, panne = {}, journal = null } = {}) {
  const table = lignes;   // [{ owner, id, data, updated_at }]
  const cle = (l) => `${String(l.owner).toLowerCase()}|${l.id}`;
  const fetcher = async (url, init = {}) => {
    const u = String(url);
    const m = String((init && init.method) || 'GET').toUpperCase();
    if (journal) journal.push({ m, u: decodeURIComponent(u) });
    const ad = /\/auth\/v1\/admin\/users\/([^/?]+)/.exec(u);
    if (ad) { const e = emails[decodeURIComponent(ad[1])]; return e ? reponse(200, { id: ad[1], email: e }) : reponse(404, {}); }
    if (!/\/rest\/v1\/app_data/.test(u)) return reponse(200, []);
    if (m === 'GET') {
      if (panne.lecture) return reponse(503, { message: 'panne' });
      const r = servir(table, u, {});
      return reponse(200, JSON.parse(JSON.stringify(r.body)));
    }
    if (panne.ecriture) return reponse(503, { message: 'panne' });
    const prefer = String((init.headers && (init.headers.Prefer || init.headers.prefer)) || '');
    if (m === 'POST') {
      const corps = JSON.parse(init.body || '[]');
      const liste = Array.isArray(corps) ? corps : [corps];
      const surConflit = /on_conflict=owner,id/.test(u);
      const out = [];
      for (const l of liste) {
        const k = cle(l);
        const i = table.findIndex((x) => cle(x) === k);
        if (i >= 0) {
          if (surConflit && /ignore-duplicates/.test(prefer)) continue;
          if (surConflit && /merge-duplicates/.test(prefer)) { table[i] = { ...table[i], ...JSON.parse(JSON.stringify(l)) }; out.push(table[i]); continue; }
          return reponse(409, { message: 'duplicate key' });
        }
        const n = { updated_at: new Date().toISOString(), ...JSON.parse(JSON.stringify(l)), owner: String(l.owner).toLowerCase() };
        table.push(n); out.push(n);
      }
      return reponse(201, /return=representation/.test(prefer) ? out : '');
    }
    if (m === 'PATCH') {
      const p = new URL(u).searchParams;
      const vises = table.filter((r) => [...p.entries()].every(([k, v]) => (k === 'select' ? true : test(r, k, v))));
      const corps = JSON.parse(init.body || '{}');
      for (const r of vises) Object.assign(r, JSON.parse(JSON.stringify(corps)));
      return reponse(200, /return=representation/.test(prefer) ? vises.map((r) => ({ id: r.id })) : '');
    }
    if (m === 'DELETE') return reponse(204, '');
    return reponse(405, {});
  };
  return { fetcher, table };
}
module.exports = { fauxAppData };
