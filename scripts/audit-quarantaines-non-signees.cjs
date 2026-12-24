#!/usr/bin/env node
process.env.VITE_VRM_BOITE_COLLECTIVE = 'vrm.exemple00@gmail.com';   // (12 déc.) la boîte collective vient de la configuration (adresse d'exemple)
// ════════════════════════════════════════════════════════════════════════════
//  5 déc. 2026 — le SQL qui rend leurs adresses CANDIDATES aux quarantaines « non authentifiées » d'avant
//  (supabase/essais/2026-12-05-quarantaines-non-signees.sql), EXÉCUTÉ sur PostgreSQL jetable (données inventées).
//    node scripts/audit-quarantaines-non-signees.cjs
//  Q1 tel quel (ROLLBACK) : rien ne change ; Q2 appliqué (commit) : les adresses du `To`, jamais la boîte
//  collective, la marque posée ; les autres lignes intactes (autre raison, déjà vidée, déjà pourvue, d'un vendeur).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { demarrer, schemaProd } = require(path.join(__dirname, '_pg-jetable.cjs'));
const SQL = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'essais', '2026-12-05-quarantaines-non-signees.sql'), 'utf8');
const N = '00000000-0000-0000-0000-000000000000', V = '11111111-1111-4111-8111-111111111111';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + String(d).slice(0, 400) : '')); } };
const R = 'expéditeur non authentifié par Gmail (boîte collective)';
const pg = demarrer('vrm-qns-', { collation: 'icu' }); const { Q, run } = pg;
try {
  schemaProd(Q);
  const ligne = (owner, id, data) => `('${owner}', '${id}', '${JSON.stringify(data).replace(/'/g, "''")}'::jsonb)`;
  Q(`insert into app_data (owner, id, data) values
    ${ligne(N, 'email_quarantaine_ma', { raison: R, adresses: [], to: 'Sophie <Sophie.Banc@icloud.com>, vrm.exemple00+sophie@gmail.com', from: 'x@icloud.com' })},
    ${ligne(N, 'email_quarantaine_mb', { raison: R, adresses: [], to: 'v.r.m.exemple00@gmail.com' })},
    ${ligne(N, 'email_quarantaine_mc', { raison: R, adresses: [], to: 'banc-a@exemple.test; banc-b@exemple.test' })},
    ${ligne(N, 'email_quarantaine_md', { raison: 'adresse de réception inconnue', adresses: [], to: 'autre@exemple.test' })},
    ${ligne(N, 'email_quarantaine_me', { raison: R, adresses: [], to: 'vide@exemple.test', supprime: true })},
    ${ligne(N, 'email_quarantaine_mf', { raison: R, adresses: ['deja@exemple.test'], to: 'deja@exemple.test' })},
    ${ligne(V, 'email_quarantaine_mg', { raison: R, adresses: [], to: 'vendeur@exemple.test' })};`);
  const etat = () => Q(`select string_agg(id || '=' || data::text, '|' order by owner, id) from app_data`);
  const avant = etat();
  const e = run(SQL);
  dit(e.ok, 'Q1 le fichier passe tel quel', e.err);
  dit(etat() === avant, 'Q1 tel quel il finit par ROLLBACK : rien ne change');
  const a = run(SQL.replace(/rollback;\s*$/, 'commit;'));
  dit(a.ok, 'Q2 appliqué (commit) il passe', a.err);
  const get = (id, owner = N) => JSON.parse(Q(`select data::text from app_data where owner = '${owner}' and id = '${id}'`));
  const ma = get('email_quarantaine_ma');
  dit(JSON.stringify(ma.adresses) === '["sophie.banc@icloud.com"]' && ma.nonAuthentifie === true && ma.destinataires.includes('sophie.banc@icloud.com'),
    'Q2 les adresses du To (en minuscules), la boîte collective écartée (même avec « + »), la marque posée', JSON.stringify(ma));
  const mb = get('email_quarantaine_mb');
  dit(JSON.stringify(mb.adresses) === '[]' && mb.nonAuthentifie === undefined, 'Q2 un To qui ne nomme que la boîte collective (points compris) : rien rendu, rien marqué', JSON.stringify(mb));
  const mc = get('email_quarantaine_mc');
  dit(mc.adresses.length === 2 && mc.nonAuthentifie === true, 'Q2 plusieurs adresses : toutes candidates (la règle de réclamation tranche ensuite)', JSON.stringify(mc.adresses));
  dit(JSON.stringify(get('email_quarantaine_md').adresses) === '[]' && JSON.stringify(get('email_quarantaine_me').adresses) === '[]'
    && JSON.stringify(get('email_quarantaine_mf').adresses) === '["deja@exemple.test"]' && get('email_quarantaine_mf').nonAuthentifie === undefined
    && JSON.stringify(get('email_quarantaine_mg', V).adresses) === '[]',
    'Q2 intactes : autre raison, ligne déjà vidée, ligne déjà pourvue, ligne d’un vendeur');
  dit(Q(`select meta->>'nonAuthentifie' from app_data where owner = '${N}' and id = 'email_quarantaine_ma'`) === 'true', 'Q2 la meta (lue par la liste à réclamer) porte la marque');
  const a2 = run(SQL.replace(/rollback;\s*$/, 'commit;'));
  dit(a2.ok && JSON.stringify(get('email_quarantaine_ma').adresses) === '["sophie.banc@icloud.com"]', 'Q3 rejoué : rien ne bouge (rejouable)');
} catch (e) { dit(false, 'a levé', e.stack || e.message); } finally { pg.arreter(); }
console.log(`\n${ok} ✅  ${ko} ❌`);
process.exit(ko ? 1 : 0);
