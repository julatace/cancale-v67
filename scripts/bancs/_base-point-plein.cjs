// BASE INVENTÉE (31 déc. 2026) : UN point avec plusieurs colis (code, QR FOURNI, sans code), et beaucoup de points sur la carte. Aucun vrai nom,
// commerce, adresse ni n° (dépôt public). `ajouterColis(b, { auPoint, points })` complète _base-volume.cjs ; `routesCarte(pg, o)` sert la carte.
'use strict';
const zlib = require('zlib');
const D = 864e5, iso = (j) => new Date(Date.now() - j * D).toISOString(), jour = (j) => iso(j).slice(0, 10);
const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return (~c) >>> 0; };
const bloc = (t, d) => { const h = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]), q = Buffer.alloc(4); h.writeUInt32BE(d.length); q.writeUInt32BE(crc(td)); return Buffer.concat([h, td, q]); };
const png = (n, px, sig = 2) => { const ih = Buffer.alloc(13); ih.writeUInt32BE(n, 0); ih.writeUInt32BE(n, 4); ih[8] = 8; ih[9] = sig; const can = sig === 2 ? 3 : 1, L = [];
  for (let y = 0; y < n; y++) { const l = Buffer.alloc(1 + n * can); for (let x = 0; x < n; x++) { const v = px(x, y); for (let k = 0; k < can; k++) l[1 + x * can + k] = Array.isArray(v) ? v[k] : v; } L.push(l); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ih), bloc('IDAT', zlib.deflateSync(Buffer.concat(L))), bloc('IEND', Buffer.alloc(0))]); };
// Un faux QR (damier : ne code rien), différent par graine.
const qr = (g) => { const n = 21, k = 6; const coin = (x, y) => [[0, 0], [14, 0], [0, 14]].some(([a, c]) => x >= a && x < a + 7 && y >= c && y < c + 7 && (x === a || x === a + 6 || y === c || y === c + 6 || (x > a + 1 && x < a + 5 && y > c + 1 && y < c + 5)));
  const zone = (x, y) => (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
  return png((n + 4) * k, (X, Y) => { const x = Math.floor(X / k) - 2, y = Math.floor(Y / k) - 2; if (x < 0 || y < 0 || x >= n || y >= n) return 255; return (zone(x, y) ? coin(x, y) : ((x * 7 + y * 13 + x * y * g) % 5) < 2) ? 0 : 255; }, 0).toString('base64'); };
const VILLES = [['SAINT-MALO', '35400', 48.649, -2.007], ['DINARD', '35800', 48.632, -2.06], ['PLEURTUIT', '35730', 48.58, -2.057], ['MINIAC', '35540', 48.483, -1.9], ['DOL', '35120', 48.549, -1.75], ['LANCIEUX', '22770', 48.608, -2.15], ['PLOUBALAY', '22650', 48.58, -2.14], ['DINAN', '22100', 48.455, -2.05]];
const TITRES = ['Robe du Banc à fleurs S', 'Manteau du Banc en laine M', 'Baskets du Banc 42', 'Sac du Banc à bandoulière', 'Jean du Banc droit 38', 'Bottes du Banc en cuir 39'];
const lieuDe = (i) => { const v = VILLES[i % VILLES.length]; return { nom: `TABAC MODELE ${i + 1}`, rue: `${i + 3} RUE DES ESSAIS`, cp: v[1], ville: v[0], lat: v[2] + ((i * 37) % 11 - 5) * 0.0035, lon: v[3] + ((i * 53) % 13 - 6) * 0.0045 }; };
function ajouterColis(b, { auPoint = 5, points = 0 } = {}) {
  let t = 91000000; const uids = b.accounts.map((a) => String(a.vinted_user_id));
  const un = (k, lieu, o) => { const tx = ++t, uid = uids[k % uids.length], suivi = String(66100000 + (t % 1000)), l = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`).data.payload.my_orders;
    l.unshift({ transaction_id: tx, conversation_id: tx + 500, title: TITRES[k % TITRES.length], price: { amount: String(14 + k * 7), currency_code: 'EUR' }, status: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", transaction_user_status: 'needs_action', date: iso(6 + k * 0.1), photo: { url: `https://images1.vinted.net/t/p${tx}/f800/p.jpeg?s=abc` } });
    b.rows.push({ id: `harvest_${uid}_suivi_${tx}`, data: { v: 1, tx: String(tx), source: 'journey', capturedAt: iso(0.05), suivi, suivisVinted: [suivi], suivisLusAt: iso(0.05), transporteur: 'mondialrelay', relaisNom: lieu.nom, relaisRue: lieu.rue, relaisCp: lieu.cp, relaisVille: lieu.ville, relaisSorte: 'relais', livraison: 'point', etapes: [] } });
    b.rows.push({ id: 'email_track_mondialrelay_' + suivi, data: { type: 'suivi', carrier: 'mondialrelay', suivi, status: 'available', statusLabel: 'Arrivé au point de retrait', subject: `Votre colis ${suivi} est disponible`, code: o.code || '', lieu: `${lieu.nom}, ${lieu.rue}, ${lieu.cp} ${lieu.ville}`, arriveLe: iso(o.arrive), emailAt: iso(o.arrive), receivedAt: iso(o.arrive), limite: jour(-o.reste), account: '', ...(o.qr ? { qrType: 'image/png', qrB64: qr(k + 2) } : {}) } }); };
  for (let k = 0; k < auPoint; k++) un(k, lieuDe(0), { code: k === 3 ? '' : String(204100 + k * 1111), qr: k % 2 === 1, arrive: 2 + k * 0.2, reste: 2 + k });
  for (let i = 1; i <= points; i++) un(i, lieuDe(i), { code: String(300100 + i * 37), arrive: 1, reste: 6 });
  return b;
}
// Des montants qui varient d'un jour à l'autre (la base de volume répète les mêmes) : pour REGARDER un graphique ou une comparaison.
function varier(b) { const F = [1.4, 0.55, 2.1, 0.8, 1.7, 1.1, 0.35, 1.9, 0.7, 1.25, 0.95]; for (const r of b.rows) if (/_orders_(sold|purchased)$/.test(r.id)) for (const o of (r.data.payload && r.data.payload.my_orders) || []) { const t = Date.parse(o.date || ''), j = Math.floor(t / D); if (o.price && Number.isFinite(t)) o.price.amount = String(Math.round(Number(o.price.amount) * F[(j * 7 + (/purchased/.test(r.id) ? 3 : 0)) % F.length] * 2) / 2); }
  // … et une vente d'aujourd'hui, pour que le jour en cours ait une hauteur.
  const v = b.rows.find((r) => /_orders_sold$/.test(r.id) && r.data.payload && (r.data.payload.my_orders || []).length); if (v) { const o = v.data.payload.my_orders[0]; v.data.payload.my_orders.unshift({ ...o, transaction_id: 92000001, conversation_id: 92000501, title: 'Pull du Banc en laine L', date: iso(0.02), price: { ...o.price, amount: '96' } }); } return b; }
const TUILE = png(256, (x, y) => (x % 32 === 0 || y % 32 === 0 ? [52, 58, 67] : [28, 31, 36]));
const STYLE = { version: 8, sources: { banc: { type: 'raster', tiles: ['https://tiles.openfreemap.org/banc/{z}/{x}/{y}.png'], tileSize: 256, attribution: 'OpenFreeMap © OpenMapTiles © OpenStreetMap' } }, layers: [{ id: 'fond', type: 'background', paint: { 'background-color': '#1C1F24' } }, { id: 'tuiles', type: 'raster', source: 'banc' }] };
// À poser APRÈS la garde réseau générale (Playwright prend la dernière route). `o.geo` : le délai d'une adresse ; `o.coupe()` vrai ⇒ réseau coupé.
async function routesCarte(pg, o = {}) {
  const A = { 'access-control-allow-origin': '*' }, attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  await pg.route(/api-adresse\.data\.gouv\.fr/, async (r) => { if (o.coupe && o.coupe()) return r.abort(); await attendre(o.geo == null ? 40 : o.geo); const q = decodeURIComponent(r.request().url()).replace(/\+/g, ' ').toUpperCase(), m = /(\d+) RUE DES ESSAIS/.exec(q), x = m && lieuDe(Number(m[1]) - 3);
    return r.fulfill({ status: 200, contentType: 'application/json', headers: A, body: JSON.stringify({ features: x ? [{ geometry: { coordinates: [x.lon, x.lat] }, properties: { score: 0.97, type: 'housenumber', postcode: x.cp, city: x.ville, housenumber: m[1], street: 'Rue des Essais', name: `${m[1]} Rue des Essais`, label: `${m[1]} Rue des Essais ${x.cp} ${x.ville}` } }] : [] }) }).catch(() => {}); });
  await pg.route(/tiles\.openfreemap\.org/, (r) => { if (o.coupe && o.coupe()) return r.abort(); const u = r.request().url(); return /\/styles\//.test(u) ? r.fulfill({ status: 200, contentType: 'application/json', headers: A, body: JSON.stringify(STYLE) }) : /\/banc\//.test(u) ? r.fulfill({ status: 200, contentType: 'image/png', headers: A, body: TUILE }) : r.abort(); });
}
module.exports = { varier, ajouterColis, routesCarte, lieuDe };
