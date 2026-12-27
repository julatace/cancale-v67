#!/usr/bin/env node
// (26 déc. 2026, lot ro-relier) La 081 (BROUILLON, pas appliquée) jouée sur un PostgreSQL JETABLE : un lien figé ne sort jamais de la
// ligne `vrm_liens_figes`, même écrite par une copie vide ou partielle ; les autres lignes ne changent pas ; la suppression voulue passe.
'use strict';
const fs = require('fs'), path = require('path');
const { demarrer, RACINE } = require('./_pg-jetable.cjs');
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 240)}`); };
(async () => {
  let pg; try { pg = demarrer('vrm-lienfige-'); } catch (e) { console.log('PostgreSQL absent ici : non joué'); process.exit(0); }
  const q = async (s) => pg.Q(s);
  try {
    await q('create table public.app_data (id text, owner text, data jsonb, updated_at timestamptz default now(), primary key (id, owner));');
    if (!process.argv.includes('--sans')) await q(fs.readFileSync(path.join(RACINE, 'supabase/brouillons/082-liens-figes.sql'), 'utf8'));
    await q(`insert into public.app_data (id, owner, data) values ('vrm_liens_figes','A','{"rev":1,"l":{"1|a:1":{"r":5,"p":{"a:1":{"at":1},"v:2":{"at":2}}}}}'), ('main','A','{"x":1}');`);
    const lire = async (id) => JSON.parse(String(await q(`select data::text from public.app_data where id='${id}';`)).trim());
    await q(`update public.app_data set data='{"rev":2,"l":{}}' where id='vrm_liens_figes';`); let d = await lire('vrm_liens_figes');
    dit(d.rev === 2 && d.l['1|a:1'] && d.l['1|a:1'].r === 5, 'une copie vide : le lien revient, la nouvelle version passe', d);
    await q(`update public.app_data set data='{"rev":3}' where id='vrm_liens_figes';`); d = await lire('vrm_liens_figes'); dit(!!(d.l && d.l['1|a:1']), 'une copie sans registre : le lien revient', d);
    await q(`update public.app_data set data='{"rev":4,"l":{"1|a:1":{"r":5,"d":9,"p":{"a:1":{"at":7},"a:9":{"at":8}}},"3|a:3":{"r":1}}}' where id='vrm_liens_figes';`); d = await lire('vrm_liens_figes');
    dit(d.l['1|a:1'].d === 9 && d.l['1|a:1'].p['v:2'] && d.l['1|a:1'].p['a:9'] && d.l['3|a:3'], 'délier passe, un moment oublié revient, un nouveau entre', d);
    await q(`update public.app_data set data='{"y":2}' where id='main';`); d = await lire('main'); dit(d.y === 2 && !d.l && !('x' in d), 'une autre ligne ne change pas', d);
    await q(`update public.app_data set data='{"supprime":true}' where id='vrm_liens_figes';`); d = await lire('vrm_liens_figes'); dit(d.supprime === true && !d.l, 'la suppression voulue par le vendeur passe', d);
  } finally { pg.arreter(); }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌', e.message); process.exit(1); });
