// ════════════════════════════════════════════════════════════════════════════
//  LE MAGASIN DE DONNÉES (30 nov., lot S1a « magasin local ») — EXÉCUTÉ
//      node scripts/audit-magasin.cjs [--src <racine src>]
//
//  Les VRAIS modules (src/magasin/*.js, src/copieLignes.js) tournent ici contre une fausse base qui parle comme PostgREST
//  (filtres `id=eq.`/`in.`, `owner=eq.`, projections `alias:data->clé` / `->>`), et qui COMPTE chaque requête.
//   A  projection : chaque forme de lecture des lignes de la famille relevée dans le SOURCE (une vingtaine d'endroits)
//      est servie par le magasin, et la réponse servie est IDENTIQUE (au champ près) à celle de la fausse base ;
//   B  une ligne, une lecture : toutes ces lectures, en même temps puis à la suite (< 15 s) ⇒ UNE requête réseau ;
//   C  lecture large RATÉE (503, réseau, forme inattendue) ⇒ rien n'est posé dans le magasin, l'appelant reçoit l'échec,
//      la lecture suivante réessaie (« pas su » reste « pas su ») ;
//   D  « LECTURE KO / ÉCRITURE OK » : une copie de l'appareil (vieille) est là ; la lecture rate ; un écrivain qui lit puis
//      réécrit NE REÇOIT JAMAIS la copie de l'appareil (il reçoit l'échec, n'écrit rien) ; après une écriture réussie
//      (péremption par le partage), la lecture suivante repart sur le réseau et voit l'écriture ;
//   E  ordre : une lecture partie AVANT une autre, arrivée APRÈS, ne remplace pas la plus neuve ; une copie de l'appareil
//      ne remplace jamais une valeur relue ; le serveur remplace toujours la copie ; une valeur identique garde son
//      identité (aucun re-rendu) ;
//   F  fenêtre : passé 15 s, la lecture repart ; une péremption (écriture, signal de l'extension) la fait repartir ;
//   G  ce qui n'est PAS servi part tel quel : `Range`, `Prefer`, `x-vrm-equipe`, `select=data`, `or=`, `order=`, une clé
//      hors famille, un id hors famille, `->>` sur un objet, un `signal` d'appelant, un corps ;
//   H  deux sessions ne se mélangent pas (changement de compte ⇒ magasin vidé) ;
//   I  la copie de l'appareil : gardée après une lecture réussie, rechargée en `source:'appareil'`, jamais un « pas de
//      ligne », jamais d'un autre compte VRM.
//   M  panne (4 déc.) : après une lecture large RATÉE, pendant 5 s, chaque lecteur part avec SA lecture — jamais une large
//      par lecteur ; une péremption ou la fin du délai la relance.
//  Rouge = code 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const iSrc = process.argv.indexOf('--src');
const SRC = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(RACINE, 'src');

let echecs = 0, oks = 0, fini = false;
// Une promesse jamais tenue (une lecture qui attend une lecture qui ne part plus) vide la boucle sans erreur : ROUGE.
process.on('beforeExit', () => { if (!fini) { console.log('  ✗ le banc s\'est arrêté en attente (une lecture bloquée)'); process.exit(1); } });
const ok = (c, m) => { if (c) oks++; else { echecs++; console.log('  ✗ ' + m); } };
const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function charger() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'magasin-'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}'); require('./_i18n-copie.cjs').copierI18n(dir);
  fs.mkdirSync(path.join(dir, 'magasin'));
  for (const f of ['magasin.js', 'projection.js', 'familles.js', 'servir.js', 'appareil.js']) fs.copyFileSync(path.join(SRC, 'magasin', f), path.join(dir, 'magasin', f));
  fs.copyFileSync(path.join(SRC, 'copieLignes.js'), path.join(dir, 'copieLignes.js'));
  fs.copyFileSync(path.join(SRC, 'horsLigneRegle.js'), path.join(dir, 'horsLigneRegle.js'));   // (31 déc., v19) copieLignes compte ses lectures
  fs.copyFileSync(path.join(SRC, 'lecturesPartagees.js'), path.join(dir, 'lecturesPartagees.js'));
  const u = (f) => pathToFileURL(path.join(dir, 'magasin', f)).href;
  const m = { M: await import(u('magasin.js')), P: await import(u('projection.js')), F: await import(u('familles.js')), S: await import(u('servir.js')), A: await import(u('appareil.js')), C: await import(pathToFileURL(path.join(dir, 'copieLignes.js')).href), LP: await import(pathToFileURL(path.join(dir, 'lecturesPartagees.js')).href) };
  fs.rmSync(dir, { recursive: true, force: true });
  return m;
}

// ── La fausse base : PostgREST réduit à ce que l'app demande ────────────────
const BASE = 'https://base.exemple.supabase.co';
const jeton = (sub) => 'Bearer x.' + Buffer.from(JSON.stringify({ sub })).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_') + '.y';
function fausseBase(lignes) {
  const b = { lignes, requetes: [], panne: null, lent: null, ecritures: 0 };
  b.fetch = async (input, init) => {
    const url = String(input);
    const methode = String((init && init.method) || 'GET').toUpperCase();
    b.requetes.push({ url, methode });
    if (methode !== 'GET') { b.ecritures++; const m = /id=eq\.([^&]+)/.exec(url); if (m && init.body) { const d = JSON.parse(init.body); const l = b.lignes.find((x) => x.id === decodeURIComponent(m[1])); if (l) Object.assign(l.data, d.data || {}); } return new Response('[]', { status: 200 }); }
    if (b.lent) await b.lent();
    if (b.panne === 'reseau') throw new TypeError('Failed to fetch');
    if (b.panne === 503) return new Response('{"message":"indisponible"}', { status: 503 });
    if (b.panne === 'forme') return new Response('<html>522</html>', { status: 200 });
    const q = url.slice(url.indexOf('?') + 1);
    let ids = null, sel = null, owner = null;
    for (const p of q.split('&')) {
      const i = p.indexOf('='); const k = p.slice(0, i), v = decodeURIComponent(p.slice(i + 1));
      if (k === 'id') ids = v.startsWith('eq.') ? [v.slice(3)] : v.slice(4, -1).split(',');
      else if (k === 'select') sel = v;
      else if (k === 'owner') owner = v.slice(3);
      else if (k !== 'order') return new Response('[]', { status: 400 });
    }
    const out = [];
    for (const l of b.lignes) {
      if (ids && !ids.includes(l.id)) continue;
      if (owner != null && l.owner !== owner) continue;
      const r = {};
      for (const c of sel.split(',')) {
        const m = /^(?:(\w+):)?(id|owner|data(?:(->>?)(\w+))?)$/.exec(c);
        if (m[2] === 'data') r.data = l.data;
        else if (m[2] === 'id') r[m[1] || 'id'] = l.id;
        else if (m[2] === 'owner') r[m[1] || 'owner'] = l.owner;
        else { const v = Object.prototype.hasOwnProperty.call(l.data, m[4]) ? l.data[m[4]] : null; r[m[1] || m[4]] = m[3] === '->>' ? (v == null ? null : typeof v === 'string' ? v : JSON.stringify(v)) : v; }
      }
      out.push(r);
    }
    return new Response(JSON.stringify(out), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  return b;
}
const lignesBanc = () => [
  { id: 'vc_listings', owner: 'u1', data: { items: { 11: { titre: 'Paire A', prix: 120, statut: 'on_sale', compte: 'c1' }, 12: { titre: 'Paire B', prix: 80, boost: true } }, liens: { 11: '7' }, capturedAt: '2026-11-30T08:00:00.000Z', complet: true, total: 2, compteurs: { enLigne: 2 }, nItems: 2 } },
  { id: 'vc_ventes', owner: 'u1', data: { ventes: [{ productId: '12', etape: 'payee' }], lectures: { c1: '2026-11-30T08:00:00.000Z' }, capturedAt: 1764489600000 } },
  { id: 'vc_messages', owner: 'u1', data: { conversations: [{ id: 'cv1' }], compteur: 3, lecture: { at: '2026-11-30T08:00:00.000Z' } } },
  { id: 'vc_achats', owner: 'u1', data: { achats: [{ id: 'a1' }], lecture: { at: '2026-11-30T08:00:00.000Z' } } },
  { id: 'vc_session', owner: 'u1', data: { id: 'vc42', at: '2026-11-30T08:00:00.000Z', comptes: [{ id: 'vc42' }] } },
  { id: 'lbc_accounts', owner: 'u1', data: { accounts: { a1: { id: 'a1', pseudo: 'x', sessionAt: '2026-11-30T07:00:00.000Z' } }, updatedAt: '2026-11-30T07:00:00.000Z' } },
  { id: 'lbc_listings', owner: 'u1', data: { items: { 5: { titre: 'L' } }, lectures: { a1: '2026-11-30T07:00:00.000Z' }, updatedAt: '2026-11-30T07:00:00.000Z' } },
  { id: 'lbc_ventes', owner: 'u1', data: { ventes: [{ id: 'v1' }], updatedAt: '2026-11-30T07:00:00.000Z' } },
  { id: 'vinted_lbc_posted', owner: 'u1', data: { ids: ['1', '2'], limit: null, plan: null } },
  { id: 'panel_accounts_off', owner: 'u1', data: { v: ['3'] } },
  { id: 'ebay_orders', owner: 'u1', data: { orders: [{ orderId: 'o1' }], capturedAt: '2026-11-30T06:00:00.000Z', complet: true } },
  { id: 'ebay_orders_0123456789abcdef', owner: 'u1', data: { orders: [{ orderId: 'o2' }], capturedAt: '2026-11-30T06:00:00.000Z' } },
  { id: 'ebay_listings', owner: 'u1', data: { items: [{ itemId: 'i1' }], capturedAt: '2026-11-30T06:00:00.000Z' } },
  { id: 'lbc_publiees', owner: 'u1', data: { publiees: {} } },
];

// Les formes de lecture des lignes de la famille, relevées dans le SOURCE (`app_data?…` littéral, sans `${…}`).
function formesDuSource(F) {
  const ids = Object.values(F.FAMILLES).flatMap((f) => f.ids);
  const formes = new Set();
  const voir = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'magasin') voir(p); } else if (/\.(js|jsx)$/.test(e.name)) {
    const t = fs.readFileSync(p, 'utf8');
    for (const m of t.matchAll(/(?:app_data\?|['"`])((?:owner=eq\.\$\{[^}]+\}&)?id=(?:eq\.[a-z_]+|in\.\([a-z_,]+\))&select=[A-Za-z0-9_:,>\-]+)/g)) {
      const f = m[1].replace(/owner=eq\.\$\{[^}]+\}/, 'owner=eq.u1');
      const vise = /id=eq\.([a-z_]+)/.exec(f) ? [/id=eq\.([a-z_]+)/.exec(f)[1]] : /id=in\.\(([a-z_,]+)\)/.exec(f)[1].split(',');
      if (vise.some((x) => ids.includes(x))) formes.add(f + '\t' + path.relative(RACINE, p));
    }
  } } };
  voir(path.join(RACINE, 'src'));
  return [...formes].map((x) => { const [f, ou] = x.split('\t'); return { f, ou }; });
}

(async () => {
  const { M, P, F, S, A, C, LP } = await charger();
  const familles = F.FAMILLES;
  const T = jeton('u1');
  const H = { apikey: 'k', Authorization: T };
  const creer = (b, o = {}) => {
    const magasin = M.creerMagasin();
    let t = 1000000; const horloge = { maintenant: () => t, avancer: (ms) => { t += ms; } };
    const abonnes = [];
    const s = S.creerServeurMagasin(b.fetch, BASE, Object.assign({ magasin, familles, maintenant: horloge.maintenant, abonner: (c, f) => abonnes.push({ c, f }) }, o));
    const perimer = () => { for (const a of abonnes) a.f(); };
    return { s, magasin, horloge, perimer, lire: (q, init) => s.fetch(`${BASE}/rest/v1/app_data?${q}`, Object.assign({ headers: H }, init || {})) };
  };
  const corps = async (r) => { const t = await r.text(); try { return JSON.parse(t); } catch (_) { return t; } };

  // ── A · chaque forme du source : servie, et identique à la base ──
  console.log('A · les lectures du source, servies à l\'identique');
  const formes = formesDuSource(F);
  ok(formes.length >= 15, `au moins 15 lectures de la famille relevées dans le source (vu ${formes.length})`);
  const horsFamilles = (f) => { const m = /id=eq\.([a-z_]+)/.exec(f); const ids = m ? [m[1]] : /id=in\.\(([a-z_,]+)\)/.exec(f)[1].split(','); return ids.some((x) => !F.familleDe(x)); };
  const parId = (j) => (Array.isArray(j) ? j.slice().sort((a, b) => String(a.id).localeCompare(String(b.id))) : j);
  let servies = 0;
  for (const { f, ou } of formes) {
    const d = P.analyser('app_data?' + f, familles);
    if (horsFamilles(f)) { ok(d === null, `une ligne hors des familles ⇒ pas servie : ${f} (${ou})`); continue; }
    const exclue = Object.values(familles).flatMap((x) => x.exclues || []).find((k) => new RegExp(`data->>?${k}\\b`).test(f));
    if (exclue) { ok(d === null, `clé volontairement hors magasin (${exclue}) ⇒ pas servie : ${f}`); continue; }
    ok(d !== null, `servie par le magasin : ${f} (${ou}) — une clé manque-t-elle à FAMILLES ?`);
    if (!d) continue;
    servies++;
    const b = fausseBase(lignesBanc()); const { lire } = creer(b);
    const servi = await corps(await lire(f));
    const direct = await corps(await fausseBase(lignesBanc()).fetch(`${BASE}/rest/v1/app_data?${f}`, { headers: H }));
    // Sans `order=`, PostgREST ne garantit aucun ordre entre les lignes : comparées par id quand la lecture en porte plusieurs.
    const plusieurs = d.ids.length > 1;
    ok(egal(plusieurs ? parId(servi) : servi, plusieurs ? parId(direct) : direct), `réponse identique pour ${f} : ${JSON.stringify(servi).slice(0, 120)} ≠ ${JSON.stringify(direct).slice(0, 120)}`);
  }
  ok(servies >= 15, `au moins 15 formes servies (${servies})`);

  // ── B · une ligne, une lecture ──
  console.log('B · une ligne, une lecture');
  {
    const b = fausseBase(lignesBanc()); const { lire, horloge, s } = creer(b);
    const qs = formes.map((x) => x.f).filter((f) => { const d = P.analyser('app_data?' + f, familles); return d && !d.scalaires; });
    const groupes = new Set(qs.flatMap((f) => P.analyser('app_data?' + f, familles).groupes.map((g) => g.nom)));
    await Promise.all(qs.map((q) => lire(q).then((r) => r.json())));
    ok(b.requetes.length === groupes.size, `${qs.length} lectures simultanées ⇒ ${groupes.size} requêtes, une par groupe (vu ${b.requetes.length})`);
    horloge.avancer(9000);
    for (const q of qs) await (await lire(q)).json();
    const scal = formes.map((x) => x.f).filter((f) => { const d = P.analyser('app_data?' + f, familles); return d && d.scalaires && d.groupes.every((g) => groupes.has(g.nom)); });
    for (const q of scal) await (await lire(q)).json();
    ok(b.requetes.length === groupes.size, `puis ${qs.length + scal.length} lectures à la suite (9 s plus tard, scalaires compris) ⇒ toujours ${groupes.size} (vu ${b.requetes.length})`);
    ok(s.stats.servies === qs.length * 2 + scal.length, `toutes servies (${s.stats.servies})`);
  }

  // ── C · lecture large ratée ──
  console.log('C · une lecture ratée n\'écrit rien');
  for (const panne of [503, 'reseau', 'forme']) {
    const b = fausseBase(lignesBanc()); b.panne = panne; const { lire, magasin } = creer(b);
    let r = null, err = null;
    try { r = await lire('id=eq.vc_listings&select=liens:data->liens'); } catch (e) { err = e; }
    ok(magasin.lire('vc_listings').etat === undefined && magasin.lire('vc_ventes').etat === undefined, `panne ${panne} : rien posé dans le magasin`);
    if (panne === 'reseau') ok(err instanceof TypeError, 'panne réseau : l\'appelant reçoit l\'erreur réseau');
    else ok(r && (panne === 503 ? r.status === 503 : (await r.text()).startsWith('<html')), `panne ${panne} : l'appelant reçoit la réponse telle quelle`);
    b.panne = null;
    const r2 = await lire('id=eq.vc_listings&select=liens:data->liens');
    ok(r2.ok && egal(await r2.json(), [{ liens: { 11: '7' } }]) && b.requetes.length === 2, `panne ${panne} : la lecture suivante réessaie et lit (${b.requetes.length} requêtes)`);
  }

  // ── D · lecture KO / écriture OK ──
  console.log('D · lecture KO / écriture OK : la copie de l\'appareil n\'est jamais servie, rien n\'est écrasé');
  {
    const b = fausseBase(lignesBanc()); const { lire, magasin, perimer } = creer(b);
    const vieille = { id: 'vc_listings', owner: 'u1', data: { liens: { 11: '7', 99: '1' }, items: {} } };
    ok(magasin.poser('vc_listings', vieille, { source: 'appareil', lu: 1 }), 'copie de l\'appareil posée');
    b.panne = 503;
    // L'écrivain d'aujourd'hui : lit, et n'écrit QUE sur une lecture réussie (lire-fusionner-réécrire).
    const ecrivain = async () => {
      const r = await lire('id=eq.vc_listings&select=liens:data->liens');
      if (!r.ok) return 'rien';
      const j = await r.json();
      const liens = Object.assign({}, (j[0] && j[0].liens) || {}, { 12: '8' });
      await b.fetch(`${BASE}/rest/v1/app_data?id=eq.vc_listings`, { method: 'PATCH', headers: H, body: JSON.stringify({ data: { liens } }) });
      return liens;
    };
    const e1 = await ecrivain();
    ok(e1 === 'rien' && b.ecritures === 0, 'lecture KO ⇒ l\'écrivain n\'a rien reçu de la copie et n\'a rien écrit');
    ok(magasin.lire('vc_listings').source === 'appareil' && egal(magasin.lire('vc_listings').etat, vieille), 'la copie reste la copie (ni effacée, ni promue)');
    b.panne = null;
    const e2 = await ecrivain();
    ok(egal(e2, { 11: '7', 12: '8' }), `lecture OK ⇒ l'écrivain part de la valeur RELUE (pas de « 99 » de la copie) : ${JSON.stringify(e2)}`);
    perimer();   // l'écriture vide le partage ⇒ le magasin est périmé
    const r3 = await (await lire('id=eq.vc_listings&select=liens:data->liens')).json();
    ok(egal(r3, [{ liens: { 11: '7', 12: '8' } }]), `après l'écriture, la lecture suivante voit l'écriture : ${JSON.stringify(r3)}`);
    ok(magasin.lire('vc_listings').source === 'serveur', 'le serveur a remplacé la copie');
    // Le magasin vidé de l'extérieur pendant que la famille est « fraîche », puis une copie de l'appareil posée :
    // la copie n'est toujours PAS servie (la lecture part).
    magasin.oublier();
    magasin.poser('vc_listings', vieille, { source: 'appareil', lu: 2 });
    magasin.poser('vc_ventes', { id: 'vc_ventes', owner: 'u1', data: {} }, { source: 'appareil', lu: 2 });
    const n0 = b.requetes.length;
    const r4 = await (await lire('id=eq.vc_listings&select=liens:data->liens')).json();
    ok(b.requetes.length === n0 + 1 && !egal(r4, [{ liens: vieille.data.liens }]), `famille « fraîche » mais lignes de l'appareil ⇒ la lecture part (${b.requetes.length - n0})`);
  }

  // ── E · ordre, copie, identité ──
  console.log('E · la règle d\'écriture du magasin (`plusRiche`)');
  {
    const m = M.creerMagasin(); let n = 0; m.ecouter('x', () => n++);
    ok(!m.poser('x', undefined, { source: 'serveur', lu: 1, seq: 1 }), 'undefined (pas lu) refusé');
    ok(!m.poser('x', null, { source: 'appareil', lu: 1 }), 'une copie « pas de ligne » refusée');
    ok(m.poser('x', { id: 'x', data: { a: 1 } }, { source: 'serveur', lu: 5, seq: 2 }), 'serveur posé');
    ok(!m.poser('x', { id: 'x', data: { a: 0 } }, { source: 'appareil', lu: 9 }), 'une copie ne remplace pas le serveur');
    ok(!m.poser('x', { id: 'x', data: { a: 0 } }, { source: 'serveur', lu: 9, seq: 1 }), 'une lecture partie AVANT ne remplace pas une partie après');
    const avant = m.lire('x'); const n0 = n;
    ok(m.poser('x', { id: 'x', data: { a: 1 } }, { source: 'serveur', lu: 10, seq: 3 }) && m.lire('x') === avant && n === n0, 'même contenu ⇒ même identité, aucun abonné prévenu');
    ok(m.poser('x', null, { source: 'serveur', lu: 11, seq: 4 }) && m.lire('x').etat === null && n === n0 + 1, 'le serveur dit « plus de ligne » ⇒ null, abonné prévenu');
    const mz = M.creerMagasin();
    mz.poser('z', { id: 'z', data: { a: 1 } }, { source: 'serveur', lu: 5, seq: 0 });
    ok(!mz.poser('z', { id: 'z', data: { a: 0 } }, { source: 'appareil', lu: 9 }) && mz.lire('z').source === 'serveur', 'une copie ne remplace pas le serveur, même une valeur serveur sans numéro d\'ordre');
    const m2 = M.creerMagasin();
    m2.poser('y', { id: 'y', data: { a: 0 } }, { source: 'appareil', lu: 1 });
    ok(m2.poser('y', { id: 'y', data: { a: 1 } }, { source: 'serveur', lu: 2, seq: 1 }) && m2.lire('y').source === 'serveur', 'le serveur remplace toujours la copie');
    // Une lecture lente partie avant une péremption ne sert personne après, et ne remplace pas la plus neuve.
    const b = fausseBase(lignesBanc()); const { lire, magasin, perimer } = creer(b);
    let lacher; b.lent = () => new Promise((r) => { lacher = r; });
    const p1 = lire('id=eq.vc_listings&select=liens:data->liens');
    await new Promise((r) => setTimeout(r, 0));
    const l1 = lacher; b.lent = null;
    b.lignes[0].data.liens = { 11: '7', 13: '9' };
    perimer();
    const r2 = await (await lire('id=eq.vc_listings&select=liens:data->liens')).json();
    b.lignes[0].data.liens = { 11: 'VIEUX' };   // ce que la lecture lente « lira » (partie avant, arrivée après)
    l1();
    await p1;
    ok(egal(r2, [{ liens: { 11: '7', 13: '9' } }]) && egal(magasin.lire('vc_listings').etat.data.liens, { 11: '7', 13: '9' }), `la lecture lente arrivée après ne remplace pas la plus neuve : ${JSON.stringify(magasin.lire('vc_listings').etat.data.liens)}`);
  }

  // ── E2 · (5 déc., échelle — banc charge-navigateur) périmé PENDANT une lecture large en vol : la relecture part APRÈS
  //    elle (jamais deux lectures larges identiques en vol), une seule pour tous les lecteurs de la nouvelle génération,
  //    et elle voit l'écriture.
  console.log('E2 · périmé pendant le vol : la relecture part après la lecture en vol, une seule');
  {
    const b = fausseBase(lignesBanc()); const { lire, perimer } = creer(b);
    let enVol = 0, maxEnVol = 0;
    const lacher = [];
    b.lent = () => { enVol++; maxEnVol = Math.max(maxEnVol, enVol); return new Promise((r) => lacher.push(() => { enVol--; r(); })); };
    const p1 = lire('id=eq.vc_listings&select=liens:data->liens');
    await new Promise((r) => setTimeout(r, 0));
    b.lignes[0].data.liens = { 11: 'NEUF' };
    perimer();
    const p2 = lire('id=eq.vc_listings&select=liens:data->liens'), p3 = lire('id=eq.vc_listings&select=items:data->items');
    await new Promise((r) => setTimeout(r, 50));
    const avantLacher = b.requetes.filter((x) => x.methode === 'GET').length;
    lacher.shift()();
    await new Promise((r) => setTimeout(r, 50));
    while (lacher.length) lacher.shift()();
    const [r1, r2] = await Promise.all([p1, p2, p3]);
    const j2 = await r2.json(); void r1;
    ok(avantLacher === 1 && maxEnVol === 1, `aucune seconde lecture large tant que la première est en vol (${avantLacher} partie(s), ${maxEnVol} en vol au plus)`);
    ok(b.requetes.filter((x) => x.methode === 'GET').length === 2, `une seule relecture pour les deux lecteurs de la nouvelle génération (${b.requetes.filter((x) => x.methode === 'GET').length} lectures)`);
    ok(egal(j2, [{ liens: { 11: 'NEUF' } }]), `la relecture voit l'écriture : ${JSON.stringify(j2)}`);
  }

  // ── F · fenêtre et péremption ──
  console.log('F · fenêtre (15 s) et péremption');
  {
    const b = fausseBase(lignesBanc()); const { lire, horloge, perimer } = creer(b);
    await lire('id=eq.vc_ventes&select=ventes:data->ventes');
    horloge.avancer(14000); await lire('id=eq.vc_ventes&select=ventes:data->ventes');
    ok(b.requetes.length === 1, 'à 14 s : servie');
    horloge.avancer(2000); await lire('id=eq.vc_ventes&select=ventes:data->ventes');
    ok(b.requetes.length === 2, `à 16 s : relue (${b.requetes.length})`);
    perimer(); await lire('id=eq.vc_ventes&select=ventes:data->ventes');
    ok(b.requetes.length === 3, `péremption (écriture, signal de l'extension) : relue (${b.requetes.length})`);
  }

  // ── G · ce qui part tel quel ──
  console.log('G · ce qui n\'est pas servi part tel quel');
  {
    const cas = [
      ['Range', 'id=eq.vc_listings&select=liens:data->liens', { headers: Object.assign({ Range: '5-9' }, H) }],
      ['Prefer', 'id=eq.vc_listings&select=liens:data->liens', { headers: Object.assign({ Prefer: 'count=exact' }, H) }],
      ['équipe', 'id=eq.vc_listings&select=liens:data->liens', { headers: Object.assign({ 'x-vrm-equipe': 'u2' }, H) }],
      ['select=data', 'id=eq.vc_listings&select=data', null],
      ['clé hors famille', 'id=eq.vc_listings&select=nItems:data->nItems', null],
      ['id hors famille', 'id=in.(vc_listings,vc_offres_recette)&select=id,compteur:data->compteur', null],
      ['clé lourde hors liste', 'id=eq.vc_messages&select=conversations:data->conversations', null],
      ['autre page', 'id=eq.vc_listings&select=liens:data->liens', { headers: Object.assign({ Range: '1000-1999', 'Range-Unit': 'items' }, H) }],
      ['order', 'id=eq.vc_listings&select=liens:data->liens&order=items', null],
      // (5 déc.) La page dans l'adresse (lireTout) : une AUTRE page que la première part telle quelle.
      ['autre page (offset)', 'id=eq.vc_listings&select=liens:data->liens&order=id.asc&limit=1000&offset=1000', null],
      ['signal', 'id=eq.vc_listings&select=liens:data->liens', { headers: H, signal: new AbortController().signal }],
      ['sans session', 'id=eq.vc_listings&select=liens:data->liens', { headers: { apikey: 'k' } }],
    ];
    for (const [nom, q, init] of cas) {
      const b = fausseBase(lignesBanc()); const { lire, s } = creer(b);
      if (init && init.headers && !init.headers.Authorization && nom !== 'sans session') init.headers.Authorization = T;
      await lire(q, init || undefined); await lire(q, init || undefined);
      ok(b.requetes.length === 2 && b.requetes.every((x) => x.url.endsWith(q)) && s.stats.servies === 0, `${nom} : passe telle quelle (${b.requetes.length} requêtes)`);
    }
    // `->>` sur un objet : le texte de Postgres ne se refabrique pas ⇒ la lecture part.
    const b = fausseBase(lignesBanc()); const { lire, s } = creer(b);
    await (await lire('id=eq.vc_listings&select=liens:data->liens')).json();
    const r = await (await lire('id=eq.vc_listings&select=x:data->>compteurs')).json();
    ok(s.stats.servies === 1 && b.requetes.length === 2 && egal(r, [{ x: JSON.stringify({ enLigne: 2 }) }]), `->> sur un objet : part sur le réseau (${b.requetes.length})`);
    ok(P.texteDe(1.5) === undefined && P.texteDe(1764489600000) === '1764489600000' && P.texteDe(true) === 'true' && P.texteDe(null) === null, '->> : entiers sûrs, booléens, chaînes ; pas les nombres à virgule');
  }

  // ── H · deux sessions ──
  console.log('H · deux sessions ne se mélangent pas');
  {
    const b = fausseBase(lignesBanc()); const { s, magasin } = creer(b);
    await s.fetch(`${BASE}/rest/v1/app_data?id=eq.vc_listings&select=liens:data->liens`, { headers: { apikey: 'k', Authorization: jeton('u1') } });
    ok(magasin.lire('vc_listings').etat != null, 'u1 lu');
    b.lignes = [];   // u2 n'a aucune ligne (RLS)
    const r = await (await s.fetch(`${BASE}/rest/v1/app_data?id=eq.vc_listings&select=liens:data->liens`, { headers: { apikey: 'k', Authorization: jeton('u2') } })).json();
    ok(egal(r, []) && b.requetes.length === 2, `u2 ne reçoit rien de u1 (${JSON.stringify(r)}, ${b.requetes.length} requêtes)`);
    await s.fetch(`${BASE}/rest/v1/app_data?id=eq.vc_listings&select=liens:data->liens`, { headers: { apikey: 'k', Authorization: jeton('u2').replace('.y', '.z') } });
    ok(b.requetes.length === 2, 'même compte, jeton renouvelé : servi');
    ok(S.compteDeSession(jeton('u9')) === 'sub:u9' && S.compteDeSession('Bearer anon') === 'h:Bearer anon', 'compte : sub du jeton, sinon l\'en-tête');
  }

  // ── I · la copie de l'appareil ──
  console.log('I · la copie de l\'appareil');
  {
    const st = C.stockageMemoire();
    const m = M.creerMagasin();
    const b = fausseBase(lignesBanc());
    let garde = null;
    const s = S.creerServeurMagasin(b.fetch, BASE, { magasin: m, familles, surRelu: (lignes, lu) => { garde = A.garderSurAppareil('u1', lignes, lu, st); } });
    await s.fetch(`${BASE}/rest/v1/app_data?id=eq.vc_listings&select=liens:data->liens`, { headers: H });
    await garde;
    const m2 = M.creerMagasin();
    const n = await A.chargerDepuisAppareil('u1', ['vc_listings', 'vc_ventes'], { stockage: st, magasin: m2 });
    ok(n === 2 && m2.lire('vc_listings').source === 'appareil' && egal(m2.lire('vc_listings').etat.data.liens, { 11: '7' }), `rechargée en source:'appareil' (${n} lignes)`);
    const m3 = M.creerMagasin();
    ok(await A.chargerDepuisAppareil('u2', ['vc_listings'], { stockage: st, magasin: m3 }) === 0 && m3.lire('vc_listings').etat === undefined, 'jamais la copie d\'un autre compte VRM');
    // Une ligne disparue du serveur : la copie part (jamais un « pas de ligne » gardé).
    b.lignes = b.lignes.filter((l) => l.id !== 'vc_ventes');
    s.perimerTout();
    await s.fetch(`${BASE}/rest/v1/app_data?id=eq.vc_listings&select=liens:data->liens`, { headers: H });
    await garde;
    const m4 = M.creerMagasin();
    await A.chargerDepuisAppareil('u1', ['vc_listings', 'vc_ventes'], { stockage: st, magasin: m4 });
    ok(m4.lire('vc_ventes').etat === undefined, 'ligne disparue ⇒ sa copie part');
    // Le serveur sert, la copie ne l'est jamais : un magasin qui n'a QUE la copie fait partir la lecture.
    const b2 = fausseBase(lignesBanc());
    const s2 = S.creerServeurMagasin(b2.fetch, BASE, { magasin: m2, familles });
    await s2.fetch(`${BASE}/rest/v1/app_data?id=eq.vc_listings&select=liens:data->liens`, { headers: H });
    ok(b2.requetes.length === 1 && m2.lire('vc_listings').source === 'serveur', 'magasin avec la copie seule ⇒ la lecture part sur le réseau');
  }

  // ── K · la première page de `lireTout` (Range 0-999, order=id.asc) ──
  console.log('K · la première page de `lireTout`');
  {
    const b = fausseBase(lignesBanc()); const { lire, s } = creer(b);
    const q = 'owner=eq.u1&id=in.(vc_listings,vc_ventes)&select=id,owner,items:data->items,liens:data->liens,capturedAt:data->>capturedAt,ventes:data->ventes&order=id.asc';
    const r = await lire(q, { headers: Object.assign({ Range: '0-999', 'Range-Unit': 'items' }, H) });
    const j = await r.json();
    ok(r.ok && s.stats.servies === 1 && egal(j.map((x) => x.id), ['vc_listings', 'vc_ventes']) && r.headers.get('content-range') === '0-1/*', `servie, triée par id, Content-Range (${r.headers.get('content-range')})`);
    ok(egal(j, await corps(await fausseBase(lignesBanc()).fetch(`${BASE}/rest/v1/app_data?${q}`))), 'identique à la base');
    const r2 = await (await lire(q.replace('owner=eq.u1', 'owner=eq.u2'), { headers: Object.assign({ Range: '0-999', 'Range-Unit': 'items' }, H) })).json();
    ok(egal(r2, []), 'filtre owner appliqué');
    const r3 = await lire('id=in.(vc_listings,vc_ventes)&select=id&order=id.desc', { headers: Object.assign({ Range: '0-0' }, H) });
    ok(s.stats.servies === 2 && b.requetes.length === 2, `une page trop petite pour la réponse ⇒ part telle quelle (${b.requetes.length})`);
  }
  // ── K2 · (5 déc., vitesse) la même première page, la page dans l'ADRESSE (`limit=` / `offset=0`, sans `Range`) ──
  console.log('K2 · la première page de `lireTout` par l\'adresse (limit/offset)');
  {
    const b = fausseBase(lignesBanc()); const { lire, s } = creer(b);
    const q = 'owner=eq.u1&id=in.(vc_listings,vc_ventes)&select=id,owner,items:data->items,liens:data->liens,capturedAt:data->>capturedAt,ventes:data->ventes&order=id.asc';
    const r = await lire(q + '&limit=1000&offset=0', { headers: H });
    const j = await r.json();
    ok(r.ok && s.stats.servies === 1 && egal(j.map((x) => x.id), ['vc_listings', 'vc_ventes']), `servie, triée par id (${s.stats.servies} servie)`);
    ok(egal(j, await corps(await fausseBase(lignesBanc()).fetch(`${BASE}/rest/v1/app_data?${q}`))), 'identique à la base');
    await lire(q + '&limit=1000', { headers: H });
    ok(s.stats.servies === 2 && b.requetes.length === 1, `sans offset : la même première page, servie (${s.stats.servies} servies, ${b.requetes.length} requête)`);
    await lire('id=in.(vc_listings,vc_ventes)&select=id&order=id.desc&limit=1&offset=0', { headers: H });
    ok(s.stats.servies === 2 && b.requetes.length === 2, `une page trop petite pour la réponse ⇒ part telle quelle (${b.requetes.length})`);
    await lire(q + '&limit=1000&offset=1000', { headers: H });
    ok(s.stats.servies === 2 && b.requetes.length === 3, `la page suivante ⇒ part telle quelle (${b.requetes.length})`);
  }

  // ── L · branché sur le VRAI partage des lectures : qui périme quoi ──
  console.log('L · péremption par le vrai partage (src/lecturesPartagees.js)');
  {
    const b = fausseBase(lignesBanc());
    const lp = LP.creerLecturesPartagees(b.fetch, BASE, { origine: 'https://vrm.exemple' });
    const magasin = M.creerMagasin();
    const s = S.creerServeurMagasin(lp.fetch, BASE, { magasin, familles, abonner: lp.abonner });
    const lire = () => s.fetch(`${BASE}/rest/v1/app_data?id=eq.vc_listings&select=liens:data->liens`, { headers: H }).then((r) => r.json());
    await lire();
    const n0 = b.requetes.filter((x) => x.methode === 'GET').length;
    await s.fetch(`${BASE}/rest/v1/app_data?id=eq.main`, { method: 'PATCH', headers: H, body: JSON.stringify({ data: { x: 1 } }) });
    await lire();
    ok(b.requetes.filter((x) => x.methode === 'GET').length === n0, 'une écriture de `main` ne périme pas Vestiaire (aucun déclencheur n\'écrit une autre ligne)');
    await s.fetch(`${BASE}/rest/v1/app_data`, { method: 'POST', headers: H, body: JSON.stringify([{ id: 'vc_listings', data: {} }]) });
    await lire();
    ok(b.requetes.filter((x) => x.methode === 'GET').length === n0 + 1, 'une écriture de `vc_listings` la périme');
    await s.fetch('https://vrm.exemple/api/compte?mode=x', { method: 'POST', headers: H, body: '{}' });
    await lire();
    ok(b.requetes.filter((x) => x.methode === 'GET').length === n0 + 2, 'une route de l\'app qui écrit (lignes inconnues) la périme');
    lp.invalider();
    await lire();
    ok(b.requetes.filter((x) => x.methode === 'GET').length === n0 + 3, 'un signal de l\'extension (tout vidé) la périme');
  }

  // ── J · eBay : une ligne par compte, jamais celles des autres ──
  console.log('J · eBay : une ligne par compte');
  {
    const b = fausseBase(lignesBanc()); const { lire, s } = creer(b);
    const id = 'ebay_orders_0123456789abcdef';
    const formesE = [`id=eq.${id}&select=orders:data->orders,capturedAt:data->>capturedAt`, `id=eq.${id}&select=orders:data->orders,capturedAt:data->>capturedAt,complet:data->complet,lues:data->lues,total:data->total`, `id=eq.${id}&select=capturedAt:data->>capturedAt`];
    const rs = [];
    for (const q of formesE) rs.push(await corps(await lire(q)));
    ok(b.requetes.length === 1 && b.requetes[0].url.includes(`id=eq.${id}&`) && !b.requetes[0].url.includes('in.('), `3 projections d'une ligne eBay ⇒ 1 requête, sur CETTE ligne seulement (${b.requetes.map((x) => x.url.replace(BASE, '')).join(' ')})`);
    for (let i = 0; i < formesE.length; i++) ok(egal(rs[i], await corps(await fausseBase(lignesBanc()).fetch(`${BASE}/rest/v1/app_data?${formesE[i]}`))), `identique : ${formesE[i]}`);
    await lire('id=eq.ebay_orders&select=orders:data->orders,capturedAt:data->>capturedAt');
    ok(b.requetes.length === 2, 'l\'autre compte : sa propre lecture');
    const b2 = fausseBase(lignesBanc()); const c2 = creer(b2);
    await c2.lire(`id=eq.${id}&select=capturedAt:data->>capturedAt`);
    ok(b2.requetes.length === 1 && b2.requetes[0].url.endsWith('select=capturedAt:data->>capturedAt') && c2.s.stats.servies === 0, 'une lecture de scalaires seuls, groupe pas frais ⇒ part telle quelle (jamais la lecture large, plus lourde)');
    ok(P.analyser('app_data?id=eq.ebay_orders&select=lecture:data->pagination->lues', familles) === null, 'chemin imbriqué ⇒ pas servi');
    // … mais elle ATTEND une lecture large déjà en vol (aucun octet de plus).
    const b3 = fausseBase(lignesBanc()); const c3 = creer(b3);
    let lacher3; b3.lent = () => new Promise((r) => { lacher3 = r; });
    const pl = c3.lire(`id=eq.${id}&select=orders:data->orders`);
    await new Promise((r) => setTimeout(r, 0));
    const ps = c3.lire(`id=eq.${id}&select=capturedAt:data->>capturedAt`);
    lacher3(); await pl; const rs3 = await corps(await ps);
    ok(b3.requetes.length === 1 && egal(rs3, [{ capturedAt: '2026-11-30T06:00:00.000Z' }]), `scalaires pendant une lecture large en vol : attendue, servie (${b3.requetes.length} requête)`);
  }

  // ── M · panne : une lecture large ratée n'est pas relancée par chaque lecteur (4 déc., R8 erreurs de la prod) ──
  console.log('M · panne : après une lecture large ratée, chaque lecteur part avec SA lecture (5 s), pas une nouvelle large');
  {
    const b = fausseBase(lignesBanc()); b.panne = 503; const { lire, horloge, perimer } = creer(b);
    const large = familles.leboncoin ? P.cheminLarge(familles.leboncoin) : null;
    const nLarges = () => b.requetes.filter((r) => r.url.endsWith('/rest/v1/' + large)).length;
    const lecteurs = ['id=eq.lbc_listings&select=items:data->items', 'id=eq.lbc_ventes&select=ventes:data->ventes', 'id=in.(lbc_listings,lbc_publiees)&select=id,items:data->items,lectures:data->lectures,publiees:data->publiees',
      'id=eq.lbc_listings&select=lectures:data->lectures', 'id=eq.lbc_ventes&select=updatedAt:data->updatedAt', 'id=eq.lbc_listings&select=items:data->items'];
    const sts = [];
    for (const q of lecteurs) sts.push((await lire(q)).status);
    ok(large && nLarges() === 1, `six lecteurs pendant la panne ⇒ UNE lecture large (vu ${nLarges()})`);
    ok(sts.every((x) => x === 503), `chacun reçoit l'échec tel quel, « pas su » (${sts.join(',')})`);
    ok(b.requetes.length === 1 + lecteurs.length - 1, `les autres sont partis avec LEUR lecture (${b.requetes.length} requêtes)`);
    horloge.avancer(6000); await lire(lecteurs[0]);
    ok(nLarges() === 2, `passé 5 s : la lecture large repart (vu ${nLarges()})`);
    perimer(); await lire(lecteurs[1]);
    ok(nLarges() === 3, `une péremption (écriture, signal de l'extension) efface l'échec : la large repart aussitôt (vu ${nLarges()})`);
    b.panne = null; const r = await lire(lecteurs[0]);
    ok(r.ok && egal(await r.json(), [{ items: { 5: { titre: 'L' } } }]), 'la panne finie : la lecture suivante lit la vraie valeur');
    horloge.avancer(6000); const n0 = nLarges(); const r2 = await lire(lecteurs[1]);
    ok(r2.ok && nLarges() === n0 + 1 && egal(await r2.json(), [{ ventes: [{ id: 'v1' }] }]), 'puis la famille se sert de nouveau par la lecture large');
    const n1 = b.requetes.length; await lire(lecteurs[3]); await lire(lecteurs[4]);
    ok(b.requetes.length === n1, `et les suivants sont servis par le magasin (${b.requetes.length - n1} requête)`);
  }

  fini = true;
  console.log(`\n${echecs ? 'ROUGE' : 'VERT'} — ${oks} contrôles, ${echecs} échec(s)`);
  process.exit(echecs ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
