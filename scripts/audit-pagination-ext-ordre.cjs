// ════════════════════════════════════════════════════════════════════════════
//  L'EXTENSION PAGINE DANS UN ORDRE STABLE ET RECONNAÎT LA FIN « PILE » (2 déc.,
//  chasse aux bugs n°2) — §4.5, la règle de l'app (`lireTout`) et du serveur
//  (api/_lib/ordre-stable.js, audit-pagination-ordre.cjs), qui manquait au
//  `sbGetTout` de vinted-sync-extension/background.js.
//   X1. Le VRAI `sbGetTout` (background.js chargé dans un vm par _fond-vm.cjs)
//       contre un faux PostgREST qui MÉLANGE les lignes à chaque page quand on
//       ne lui demande pas d'ordre (comme Postgres peut le faire, surtout quand
//       une capture met à jour une ligne pendant la lecture) : 2 500 lignes lues
//       chacune UNE fois, aucune sautée.
//   X2. Une liste PILE sur une frontière (2 000 lignes) : la base répond 416 à
//       la page suivante avec son total (`Content-Range: */2000`) ⇒ la liste
//       entière, pas « pas su ». Un 416 au total différent ⇒ null (pas su).
//   X3. Une page ratée (522) ⇒ null, jamais une demi-liste (la règle d'avant).
//   X4. Une requête qui a déjà son `order=` le garde, sans second `order=`.
//  Données inventées (le dépôt est public). `--prouve` : chaque mutation rougit.
//  Lancer : node scripts/audit-pagination-ext-ordre.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver } = require('./_mutations-audit.cjs');
const BG = 'vinted-sync-extension/background.js';

const MUTATIONS = {
  'sbGetTout sans ordre': [[BG, "const ordre=/[?&]order=/.test(String(query))?'':'&order=owner.asc,id.asc';", "const ordre='';"]],
  'sbGetTout qui écrase un ordre existant': [[BG, "const ordre=/[?&]order=/.test(String(query))?'':'&order=owner.asc,id.asc';", "const ordre='&order=owner.asc,id.asc';"]],
  '416 à la frontière pris pour un échec': [[BG, 'if (fin && Number(fin[1]) === de && (await loadSession())?.user_id === session.user_id) return out;', '']],
  '416 accepté sans vérifier le total': [[BG, 'if (fin && Number(fin[1]) === de && (await loadSession())?.user_id === session.user_id) return out;', 'return out;']],
};
if (process.argv.includes('--prouve')) prouver(__filename, R, MUTATIONS, ['vinted-sync-extension', 'scripts']);
else {
  const { faireFond } = require(path.join(R, 'scripts', '_fond-vm.cjs'));
  let ko = 0, ok = 0;
  const vrai = (c, m) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m); } };

  // Un faux PostgREST : `n` lignes `harvest_<uid>_txn_<tx>` ; sans `order=`, un ordre AU HASARD à chaque requête.
  const fauxPostgrest = (n, { fin416 = null, panneA = null } = {}) => {
    const lignes = Array.from({ length: n }, (_, i) => ({ id: `harvest_${100 + (i % 7)}_txn_${String(9000000 + i)}` }));
    const appels = [];
    let graine = 12345;
    const hasard = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
    const melange = (t) => { const c = t.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(hasard() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
    const rep = (status, corps, entetes = {}) => ({ ok: status >= 200 && status < 300, status,
      headers: { get: (k) => entetes[String(k).toLowerCase()] ?? null }, json: async () => corps, text: async () => JSON.stringify(corps) });
    const fetch = async (url, opts = {}) => {
      const u = String(url);
      appels.push(u);
      const [a, b] = String((opts.headers && opts.headers.Range) || '0-999').split('-').map(Number);
      if (panneA != null && a === panneA) return rep(522, { message: 'panne' });
      const ordres = (u.match(/[?&]order=/g) || []).length;
      if (ordres > 1) return rep(400, { message: 'order en double' });
      const liste = /[?&]order=owner\.asc,id\.asc/.test(u) || /[?&]order=id/.test(u)
        ? lignes.slice().sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0))
        : melange(lignes);
      if (a >= liste.length && a > 0) return rep(416, { message: 'Requested range not satisfiable' }, { 'content-range': `*/${fin416 == null ? liste.length : fin416}` });
      return rep(200, liste.slice(a, b + 1));
    };
    return { fetch, appels, lignes };
  };
  const lancer = async (srv, requete = 'app_data?id=like.harvest_*_txn_*&select=id') => {
    const { ctx } = faireFond({ src: path.join(R, BG) });
    ctx.fetch = srv.fetch;
    return ctx.sbGetTout(requete);
  };

  (async () => {
    // X1
    {
      const srv = fauxPostgrest(2500);
      const r = await lancer(srv);
      const vus = new Map();
      for (const l of r || []) vus.set(l.id, (vus.get(l.id) || 0) + 1);
      const manquees = srv.lignes.filter((l) => !vus.has(l.id)).length;
      const doubles = [...vus.values()].filter((v) => v > 1).length;
      vrai(Array.isArray(r) && manquees === 0 && doubles === 0 && r.length === 2500,
        `X1 2 500 lignes sur 3 pages, chacune lue UNE fois (lues ${r ? r.length : r}, sautées ${manquees}, en double ${doubles})`);
      vrai(srv.appels.length >= 3 && srv.appels.every((u) => /[?&]order=owner\.asc,id\.asc/.test(u)), 'X1 chaque page porte le tri total `order=owner.asc,id.asc`');
    }
    // X2
    {
      const r = await lancer(fauxPostgrest(2000));
      vrai(Array.isArray(r) && r.length === 2000, `X2 2 000 lignes pile, 416 « */2000 » à la page suivante ⇒ la liste entière (rendu : ${Array.isArray(r) ? r.length + ' lignes' : r})`);
      const r2 = await lancer(fauxPostgrest(2000, { fin416: 2400 }));
      vrai(r2 === null, `X2 un 416 dont le total ne dit pas « fini » ⇒ null (rendu : ${Array.isArray(r2) ? r2.length + ' lignes' : r2})`);
    }
    // X3
    {
      const r = await lancer(fauxPostgrest(2500, { panneA: 1000 }));
      vrai(r === null, `X3 la 2ᵉ page ratée ⇒ null, jamais une demi-liste (rendu : ${Array.isArray(r) ? r.length + ' lignes' : r})`);
    }
    // X4
    {
      const srv = fauxPostgrest(1200);
      const r = await lancer(srv, 'app_data?id=like.harvest_*_txn_*&select=id&order=id.desc');
      vrai(Array.isArray(r) && r.length === 1200 && srv.appels.every((u) => (u.match(/[?&]order=/g) || []).length === 1 && /order=id\.desc/.test(u)),
        'X4 une requête qui a son `order=` le garde, sans second `order=`');
    }
    console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s), ${ok} vert(s)` : `\n✅ ${ok} contrôles verts`);
    process.exit(ko ? 1 : 0);
  })().catch((e) => { console.log('❌ banc en panne : ' + (e && e.stack || e)); process.exit(1); });
}
