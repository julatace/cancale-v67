#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-reclasser-bloque — le reclassement des retours ne se BLOQUE jamais (10 déc., revue de logique)
// ════════════════════════════════════════════════════════════════════════════
// Le défaut : `requeteAReclasser` prenait les 20 premières lignes `email_inconnu_*` par `id` (une empreinte : aucun
// ordre) sans écarter celles que la route garde « à vérifier ». 20 lignes coincées ⇒ plus aucun bordereau de retour
// n'était jamais reclassé. Ici la VRAIE fonction (`reclasserRetours`) tourne sur une fausse base qui APPLIQUE la
// requête comme PostgREST : filtres `data->>type`, `or=(…reclasseEssaiLe…)`, `order=data->>receivedAt.desc`, `limit`.
// Contrôles :
//   B1  25 lignes coincées arrivées APRÈS un bon bordereau : au plus 3 passages, il est reclassé ;
//   B2  les coincées ne sont plus relues au passage suivant (aucune lecture lourde en boucle) ;
//   B3  7 jours plus tard, elles sont relues (une règle neuve peut les reprendre) ;
//   B4  la plus récente passe d'abord ;
//   B5  une marque ratée ne fait rien perdre (la ligne reste « inconnu », rien d'autre ne change).
// Rouge sur le code d'avant (`git archive 14f72dd45b`), et par mutation (marque retirée, filtre retiré).
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + String(d).slice(0, 300) : '')); } };

// La fausse base : applique les seuls filtres de la requête qu'on sert (la forme PostgREST).
// (12 déc.) `meta->>x` est servi comme la vraie base : la colonne du déclencheur `vrm_meta` (migration 004) — les
// scalaires de premier niveau de `data` dont le texte JSON tient en 600 octets, les autres absents.
const metaDe = (d) => Object.fromEntries(Object.entries(d || {}).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v) && Buffer.byteLength(JSON.stringify(v)) <= 600));
const champ = (r, col, k) => (col === 'meta' ? metaDe(r.data) : r.data)[k];
function base() {
  const lignes = new Map();
  const lectures = [];
  const lire = async (q) => {
    const p = new URLSearchParams(q);
    let rows = [...lignes.entries()].map(([id, data]) => ({ id, data }));
    const like = p.get('id'); if (like && like.startsWith('like.')) { const re = new RegExp('^' + like.slice(5).replace(/[.]/g, '\\.').replace(/\*/g, '.*') + '$'); rows = rows.filter((r) => re.test(r.id)); }
    for (const [k, v] of p.entries()) {
      const m = /^(data|meta)->>(\w+)$/.exec(k); if (!m) continue;
      const x = (r) => champ(r, m[1], m[2]);
      if (v.startsWith('eq.')) rows = rows.filter((r) => String(x(r) ?? '') === v.slice(3) && x(r) != null);
      if (v.startsWith('match.')) { const re = new RegExp(v.slice(6)); rows = rows.filter((r) => x(r) != null && re.test(String(x(r)))); }
      if (v === 'is.null') rows = rows.filter((r) => x(r) == null);
    }
    const or = p.get('or');
    if (or) {
      const conds = or.replace(/^\(|\)$/g, '').split(',').map((c) => /^(data|meta)->>(\w+)\.(is|lt)\.(.*)$/.exec(c));
      rows = rows.filter((r) => conds.some((c) => { if (!c) return false; const x = champ(r, c[1], c[2]); return c[3] === 'is' ? x == null : x != null && String(x) < c[4]; }));
    }
    const ord = p.get('order') || '';
    if (/^(data|meta)->>receivedAt\.desc/.test(ord)) rows.sort((a, b) => String(b.data.receivedAt || '').localeCompare(String(a.data.receivedAt || '')) || a.id.localeCompare(b.id));
    else if (/^id\.asc/.test(ord)) rows.sort((a, b) => a.id.localeCompare(b.id));
    const lim = Number(p.get('limit')); if (lim) rows = rows.slice(0, lim);
    return rows.map((r) => ({ id: r.id, subject: r.data.subject, receivedAt: r.data.receivedAt, reclasse: r.data.reclasseVers || null }));
  };
  const lireLigne = async (id) => { lectures.push(id); return lignes.has(id) ? JSON.parse(JSON.stringify(lignes.get(id))) : null; };
  return { lignes, lectures, lire, lireLigne };
}
const iso = (j) => new Date(Date.UTC(2026, 11, 1) + j * 60000).toISOString();

(async () => {
  const R = await import(pathToFileURL(path.join(RACINE, 'api/_lib/reclasser-retours.js')).href);
  const prevoir = (corps) => (corps.coince ? { ok: false, famille: 'bordereau-retour', raison: 'sens pas prouvé' } : { ok: true, famille: 'bordereau-retour' });
  const lancer = async (B, maintenant, { ecrireKo = false } = {}) => {
    const rejoues = [];
    const r = await R.reclasserRetours({
      owner: 'o1', lire: B.lire, lireLigne: B.lireLigne, maintenant: () => maintenant,
      ecrire: async (id, d) => { if (ecrireKo) return false; B.lignes.set(id, d); return true; },
      prevoir, rejouer: async (corps) => { rejoues.push(corps.n); return { code: 200, corps: { ok: true, type: 'bordereau-retour', transaction: String(corps.n) } }; },
    });
    return { r, rejoues };
  };
  const ligne = (n, coince, recu) => ({ type: 'inconnu', subject: 'Bordereau de retour', receivedAt: recu, brut: JSON.stringify({ n, coince }) });

  // B1/B2 : le bon bordereau arrive en premier (10 h), puis 25 coincés (empreintes « a… » : avant lui par id).
  const B = base();
  B.lignes.set('email_inconnu_zz_bon', ligne(1, false, iso(0)));
  for (let i = 0; i < 25; i++) B.lignes.set('email_inconnu_a' + String(i).padStart(2, '0'), ligne(100 + i, true, iso(10 + i)));
  const T0 = '2026-12-02T08:00:00.000Z';
  let passages = 0, fait = false;
  while (passages < 3 && !fait) { passages++; const { rejoues } = await lancer(B, T0); fait = rejoues.includes(1); }
  dit(fait && B.lignes.get('email_inconnu_zz_bon').type === 'reclasse', 'B1 25 lignes coincées plus récentes ne bloquent pas un bon bordereau : reclassé en ' + passages + ' passage(s)', JSON.stringify({ passages, type: B.lignes.get('email_inconnu_zz_bon').type }));
  B.lectures.length = 0;
  await lancer(B, T0);
  dit(B.lectures.length === 0, 'B2 un passage de plus ne relit AUCUNE ligne coincée (déjà essayée)', B.lectures.length + ' lectures');
  B.lectures.length = 0;
  await lancer(B, '2026-12-09T09:00:00.000Z');
  dit(B.lectures.length === 20, 'B3 sept jours plus tard, les coincées sont relues (20 par passage)', B.lectures.length + ' lectures');

  // B4 : deux bons, la plus récente passe d'abord.
  const B2 = base();
  B2.lignes.set('email_inconnu_a_vieux', ligne(7, false, iso(0)));
  B2.lignes.set('email_inconnu_z_neuf', ligne(8, false, iso(50)));
  const { rejoues } = await lancer(B2, T0);
  dit(rejoues[0] === 8, 'B4 le plus récent est reclassé d’abord', JSON.stringify(rejoues));

  // B5 : marque ratée ⇒ la ligne coincée est intacte.
  const B3 = base();
  B3.lignes.set('email_inconnu_c', ligne(9, true, iso(0)));
  const avant = JSON.stringify(B3.lignes.get('email_inconnu_c'));
  await lancer(B3, T0, { ecrireKo: true });
  dit(JSON.stringify(B3.lignes.get('email_inconnu_c')) === avant, 'B5 une marque pas écrite ne change rien à la ligne');

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
