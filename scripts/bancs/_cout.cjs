process.env.VITESSE_LARGEURS = '390'; process.env.VITESSE_CPU = '4';
const path = require('path'), R = process.cwd();
const V = require(path.join(R, 'scripts/bancs/vitesse.cjs'));
const med = (l) => l.slice().sort((a, b) => a - b)[Math.floor(l.length / 2)];
(async () => { await V.demarrer(); const b = await V.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu'] });
  const rows = V.base.rows || [], L = rows.filter((r) => /^harvest_\d+_listings$/.test(r.id) && r.data.payload && (r.data.payload.items || []).length > 5), O = rows.filter((r) => /_orders_sold$/.test(r.id) && (r.data.payload.my_orders || []).length > 5);
  const gonfler = (r, q, n) => { const l = r.data.payload[q], m = l[0]; for (let i = 0; l.length < n; i++) { const x = JSON.parse(JSON.stringify(l[i % l.length] || m)); if (x.id) x.id = 7700000000 + i; if (x.transaction_id) { x.transaction_id = 7800000000 + i; x.conversation_id = 7900000000 + i; } l.push(x); } if ('nItems' in r.data) r.data.nItems = l.length; };
  if (L[0]) gonfler(L[0], 'items', 1000); if (O[0]) gonfler(O[0], 'my_orders', 1000);
  console.log('articles', rows.filter((r) => /_listings$/.test(r.id)).reduce((t, r) => t + ((r.data.payload || {}).items || []).length, 0), 'ventes', O.reduce((t, r) => t + r.data.payload.my_orders.length, 0));
  for (const t of ['cat_ventes', 'cat_annonces']) { const e = V.ECRANS.find((x) => x[0] === t), N = [], M = [], U = [], T = []; let par = null;
    for (let k = 0; k < 5; k++) { const r = await V.ouvrir(b, { width: 390, height: 844 }, e[0], e[1], null, { apres: (pg) => pg.evaluate(() => JSON.stringify({ mv: window.__mv || null, lt: window.__lt || 0 })) }).catch((x) => { console.log(String(x).slice(0, 200)); return null; }); const q = r && r.apres ? JSON.parse(r.apres) : null; if (!q || !q.mv) continue; N.push(q.mv.n); M.push(q.mv.ms); U.push(r.utile || 0); T.push(q.lt); par = q.mv.par; }
    console.log(`COUT ${process.env.ETAT} ${t} : relectures de clé ${med(N)} (${N.join(',')}) · temps total de clé ${med(M).toFixed(1)} ms (${M.map((x) => x.toFixed(1)).join(', ')}) · écran utile ${med(U)} ms (${U.join(', ')}) · par règle ${JSON.stringify(par)}`); }
  await b.close(); process.exit(0); })();
