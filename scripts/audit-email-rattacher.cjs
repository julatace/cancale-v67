require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// ════════════════════════════════════════════════════════════════════════════
//  RATTACHER UN EMAIL MIS DE CÔTÉ — la vraie route, exécutée (§4.10).
//        node scripts/audit-email-rattacher.cjs [--src dossier]
//
//  `/api/email-rattacher` rejoue un email en quarantaine AU PROFIT de celui
//  qui le réclame. Elle relit la ligne avec la CLÉ DE SERVICE — qui voit tous
//  les vendeurs — et ne la filtrait pas : n'importe quel vendeur connecté
//  pouvait faire rejouer chez lui l'email mis de côté d'un autre (bordereau,
//  adresse, acheteur) en donnant son identifiant. Et sans session, l'appel
//  repartait quand même dans la résolution.
//
//  Aucun banc n'avait jamais lancé cette route. Celui-ci le fait, avec deux
//  vendeurs, et vérifie les deux sens : l'autre vendeur ne prend rien, le
//  vendeur qui possède l'email le récupère bien.
//
//  ⚠️⚠️ PARTIE 2 (6 octobre) — LA QUARANTAINE N'EST À PERSONNE. Base
//  cloisonnée, un email non attribué vit sous le propriétaire NEUTRE (invisible
//  sous RLS). Un vendeur ne le liste et ne le rejoue que si l'adresse où il est
//  arrivé est une adresse que LUI a déclarée et que personne d'autre n'a
//  déclarée. Une fausse base à TROIS vendeurs, qui honore les filtres, les
//  projections `select=`, `meta->>` et la pagination `Range` (§6.3), et qui
//  coupe à 1 000 lignes sans le dire, comme Supabase (§4.5).
// ════════════════════════════════════════════════════════════════════════════
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-service-audit';   // (7 nov.) sans elle, les routes serveur répondent 503 (api/_lib/cle-service.js)
const path = require('path');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'le contrôle a levé : ' + String(e && e.message || e).slice(0, 160)); } };

process.env.EMAIL_INBOUND_SECRET='cle-banc-rattacher';
const J = '11111111-1111-1111-1111-111111111111';   // propriétaire de l'installation : la quarantaine d'AVANT est chez lui
const B = '22222222-2222-2222-2222-222222222222';   // un autre vendeur
const C = '33333333-3333-3333-3333-333333333333';   // un troisième
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const ID = 'email_quarantaine_mzx01abcde';
const LIGNE = {
  raison: 'adresse de réception inconnue', at: '2026-10-01T08:00:00.000Z',
  from: 'no-reply@vinted.fr', to: 'inconnue@vrm.center', subject: 'Ton article est vendu !',
  text: "acheteur-de-banc a acheté [Paire de banc] n°9001 42,00 €\nPrépare ton colis.", html: '<p>vendu</p>',
};

// ── Une fausse base, à deux vendeurs (partie 1, la forme d'avant) ────────────
let etat = {};
const journal = [];   // { m, id, owner, url }
const rep = (corps, status = 200, type = 'application/json') =>
  new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': type } });
const T = '44444444-4444-4444-4444-444444444444';   // un compte d'essai de Julien (ou un second vendeur)
const authDe = (opts) => {
  const a = String((opts.headers && (opts.headers.Authorization || opts.headers.authorization)) || '');
  return { 'Bearer jeton-de-B': B, 'Bearer jeton-de-J': J, 'Bearer jeton-de-C': C, 'Bearer jeton-de-T': T }[a] || '';
};
// `or=(col.ilike."motif",…)` de PostgREST : valeurs entre guillemets, `\` et `"`
// échappés par une barre oblique inverse. `*`/`%` = n'importe quoi, `_` = un
// caractère, sans casse (ilike). Rend `null` si la forme est inconnue (le banc
// répond alors 400 : un filtre qu'il ne comprend pas ne passe JAMAIS pour vrai).
const parseOu = (v) => {
  if (!/^\(.*\)$/.test(v)) return null;
  const s = v.slice(1, -1), termes = [];
  let i = 0;
  while (i < s.length) {
    const m = /^([a-z_]+(?:->>?[a-zA-Z_]+)?)\.(ilike|eq|is)\./.exec(s.slice(i));
    if (!m) return null;
    i += m[0].length;
    let val = '';
    if (s[i] === '"') { i++; while (i < s.length && s[i] !== '"') { if (s[i] === '\\') i++; val += s[i]; i++; } i++; }
    else { while (i < s.length && s[i] !== ',') val += s[i++]; }
    termes.push({ col: m[1], op: m[2], val });
    if (s[i] === ',') i++; else if (i < s.length) return null;
  }
  return termes;
};
const motifRe = (m) => require('./_like.cjs').likeRegex(m, 'is');
const fetchPartie1 = async (url, opts = {}) => {
  const u = decodeURIComponent(String(url));
  const m = (opts.method || 'GET').toUpperCase();
  if (u.includes('/auth/v1/user')) { const id = authDe(opts); return id ? rep({ id }) : rep({ msg: 'invalid' }, 401); }
  if (!u.includes('/rest/v1/')) return rep({});
  if (m === 'POST') {
    try { JSON.parse(opts.body || '[]').forEach((x) => journal.push({ m, id: x.id, owner: x.owner || '', data: x.data })); } catch (_) {}
    return rep('', 201);
  }
  if (m === 'DELETE') { journal.push({ m, url: u }); return rep('', 204); }
  if (/select=owner&limit=1/.test(u)) return etat.sansColonne ? rep({ code: '42703' }, 400) : rep([{ owner: J }]);
  if (u.includes('id=eq.' + ID)) {
    if (etat.panne) return rep('<html>522</html>', 522, 'text/html');
    const filtre = /owner=eq\.([0-9a-f-]+)/.exec(u);
    if (filtre && etat.sansColonne) return rep({ code: '42703' }, 400);
    if (filtre && filtre[1] !== J) return rep([]);                // la ligne est à J
    return rep([{ data: LIGNE }]);
  }
  return rep([]);
};
const faireRes = () => { const x = { code: null, corps: null }; x.status = (n) => { x.code = n; return x; }; x.json = (o) => { x.corps = o; return x; }; x.setHeader = () => {}; x.end = () => x; return x; };

// ── (22 octobre) LES ADRESSES PROUVÉES ──────────────────────────────────────
// Base cloisonnée : le registre ne retient qu'une adresse PROUVÉE
// (api/_lib/preuve-adresse.js). Ce contrôle juge la RÉCLAMATION : il sert un
// monde où chaque adresse déclarée est prouvée par son vendeur (la preuve
// elle-même est jugée par audit-preuve-adresse.cjs). La lecture des preuves est
// servie à part, `Range` honoré.
let idPreuve = null;
const repPreuves = (rows, opts) => {
  const tout = rows.filter((r) => r.id === 'vrm_email_owners' && r.owner).flatMap((r) => Object.keys((r.data && r.data.adresses) || {}).filter((a) => a.includes('@')).map((a) => ({ id: idPreuve(r.owner, a), owner: r.owner, adresse: a.trim().toLowerCase(), etat: 'prouvee' })));
  const mr = /^(\d+)-(\d+)$/.exec(String((opts.headers && (opts.headers.Range || opts.headers.range)) || ''));
  return rep(mr ? tout.slice(+mr[1], +mr[2] + 1) : tout);
};

// ── PARTIE 2 : une base à trois vendeurs, qui sert la VRAIE forme ────────────
// `meta` : la règle de la base (`vrm_meta`) — les valeurs simples de `data`
// dont le JSON tient en 600 octets.
const metaDe = (d) => {
  const o = {};
  for (const k in (d || {})) { const v = d[k]; if (['string', 'number', 'boolean'].includes(typeof v) && Buffer.byteLength(JSON.stringify(v)) <= 600) o[k] = v; }
  return o;
};
let base = [];          // { owner, id, data }
let panne2 = {};        // { registre, page2, ligne }
const journal2 = [];    // { m, id?, owner?, url, data? }
const champ = (row, chemin) => {
  const m = /^(data|meta)(?:->>|->)(.+)$/.exec(chemin);
  if (m) { const src = m[1] === 'data' ? row.data : metaDe(row.data); const v = src ? src[m[2]] : undefined; return v === undefined ? null : (chemin.includes('->>') && v !== null && typeof v === 'object' ? JSON.stringify(v) : v); }
  if (chemin === 'data') return row.data;
  return row[chemin] === undefined ? null : row[chemin];
};
const fetchPartie2 = async (url, opts = {}) => {
  const u = decodeURIComponent(String(url));
  const m = (opts.method || 'GET').toUpperCase();
  if (u.includes('/auth/v1/user')) { const id = authDe(opts); return id ? rep({ id }) : rep({ msg: 'invalid' }, 401); }
  if (!u.includes('/rest/v1/app_data')) return m === 'GET' ? rep([]) : rep('', 201);
  if (m === 'GET' && u.includes('vrm_email_preuve_')) return repPreuves(base, opts);
  const q = u.split('?')[1] || '';
  const params = q.split('&').map((p) => { const i = p.indexOf('='); return [p.slice(0, i), p.slice(i + 1)]; });
  if (m === 'POST') {
    try { JSON.parse(opts.body || '[]').forEach((x) => { journal2.push({ m, id: x.id, owner: x.owner || '', data: x.data, url: u }); }); } catch (_) {}
    return rep('', 201);
  }
  if (m === 'DELETE') { journal2.push({ m, url: u }); return rep('', 204); }
  if (/select=owner&limit=1/.test(u)) return rep([{ owner: J }]);
  let rows = base.slice();
  let select = null, ordre = false;
  for (const [k, v] of params) {
    if (k === 'select') { select = v; continue; }
    if (k === 'order') { ordre = true; continue; }
    if (k === 'on_conflict' || k === 'limit') continue;
    const val = v || '';
    if (k === 'id' && val.startsWith('eq.')) rows = rows.filter((r) => r.id === val.slice(3));
    else if (k === 'id' && val.startsWith('like.')) { const re = require('./_like.cjs').likeRegex(val.slice(5)); rows = rows.filter((r) => re.test(r.id)); }
    else if (k === 'id' && val.startsWith('in.(')) { const l = val.slice(4, -1).split(','); rows = rows.filter((r) => l.includes(r.id)); }
    else if (k === 'owner' && val.startsWith('eq.')) rows = rows.filter((r) => r.owner === val.slice(3));
    else if (/^meta->>/.test(k) && val === 'is.null') rows = rows.filter((r) => champ(r, k) == null);
    else if (k === 'or') {
      const t = parseOu(val);
      if (!t || t.some((x) => x.op !== 'ilike')) return rep({ message: 'or= inconnu du banc : ' + val }, 400);
      rows = rows.filter((r) => t.some((x) => { const v = champ(r, x.col); return v != null && motifRe(x.val).test(String(v)); }));
    }
    else return rep({ message: 'filtre inconnu du banc : ' + k + '=' + val }, 400);
  }
  // Pannes ciblées : la base debout par ailleurs.
  if (panne2.registre && params.some(([k, v]) => k === 'id' && v === 'eq.vrm_email_owners')) return rep('<html>522</html>', 522, 'text/html');
  if (panne2.ligne && params.some(([k, v]) => k === 'id' && /^eq\.email_quarantaine_/.test(v))) return rep('<html>522</html>', 522, 'text/html');
  if (ordre) rows.sort((a, b) => a.id.localeCompare(b.id));
  // Pagination : `Range` honoré ; sans lui, 1 000 lignes au plus, sans le dire.
  const range = String((opts.headers && (opts.headers.Range || opts.headers.range)) || '');
  const mr = /^(\d+)-(\d+)$/.exec(range);
  const debut = mr ? +mr[1] : 0, fin = mr ? +mr[2] : 999;
  if (panne2.page2 && debut > 0) return rep('<html>522</html>', 522, 'text/html');
  rows = rows.slice(debut, Math.min(fin, debut + 999) + 1);
  const proj = (r) => {
    if (!select) return { id: r.id, owner: r.owner, data: r.data };
    const o = {};
    for (const item of select.split(',')) {
      const i = item.indexOf(':');
      const [alias, chemin] = i > 0 ? [item.slice(0, i), item.slice(i + 1)] : [item.replace(/^.*(->>|->)/, ''), item];
      o[alias] = champ(r, chemin);
    }
    return o;
  };
  return rep(rows.map(proj));
};

const registre = (owner, adresses) => ({ owner, id: 'vrm_email_owners', data: { adresses: Object.fromEntries(adresses.map((a) => [a, { owner, label: '' }])), updatedAt: '2026-10-05T10:00:00Z' } });
const neutre = (id, adresses, extra = {}) => ({ owner: NEUTRE, id, data: {
  raison: 'adresse de réception inconnue, et l’app compte plusieurs vendeurs', adresses,
  ...(JSON.stringify(JSON.stringify(adresses)).length <= 590 && !extra.sansDest ? { destinataires: JSON.stringify(adresses) } : {}),
  at: '2026-09-28T07:15:00.000Z', from: 'no-reply@vinted.fr', to: adresses[0] || '',
  subject: extra.subject || 'Ton article est vendu !',
  text: "acheteur-de-banc a acheté [Paire de banc] n°9001 42,00 €\nPrépare ton colis.", html: '<p>vendu</p>', pieces: [],
  ...(extra.supprime ? { supprime: true } : {}), ...(extra.nonAuthentifie ? { nonAuthentifie: true } : {}) } });
const BASE_TROIS = () => [
  registre(J, ['recu@vrm.center']),
  registre(B, ['sophie@vrm.center', 'disputee@vrm.center']),
  registre(C, ['disputee@vrm.center', 'cyril@vrm.center']),
  neutre('email_quarantaine_n1sophie', ['sophie@vrm.center']),                         // à B
  neutre('email_quarantaine_n2inconnue', ['personne@vrm.center']),                     // à personne
  neutre('email_quarantaine_n3dispute', ['disputee@vrm.center']),                      // déclarée par B ET C
  neutre('email_quarantaine_n4deux', ['sophie@vrm.center', 'cyril@vrm.center']),       // deux vendeurs destinataires
  neutre('email_quarantaine_n5etiquette', ['sophie+vinted@vrm.center']),               // l’étiquette « + » retombe sur sophie@
  neutre('email_quarantaine_n6longue', ['sophie@vrm.center'], { sansDest: true }),     // adresses trop longues pour `meta`
  neutre('email_quarantaine_n7vide', ['sophie@vrm.center'], { supprime: true }),       // déjà rejouée
  neutre('email_quarantaine_n8nonsigne', ['sophie@vrm.center'], { nonAuthentifie: true }),   // (5 déc.) boîte collective, pas signé : à B, sur SON clic confirmé
  { owner: J, id: 'email_quarantaine_j1avant', data: { ...LIGNE, adresses: ['inconnue@vrm.center'] } },  // une ligne d'AVANT, chez Julien
];

(async () => {
  process.env.VRM_OWNER_UID = J;
  try { ({ idPreuve } = await import('file://' + path.join(RACINE, 'api', '_lib', 'preuve-adresse.js'))); } catch (_) { idPreuve = () => ''; }
  let route;
  await essaie('chargement', async () => { route = await import('file://' + path.join(RACINE, 'api', 'email-rattacher.js')); });
  if (!route) { console.log(`\n❌ audit-email-rattacher : la route n'a pas pu être chargée`); process.exit(1); }
  // (20 déc., décision de Julien : « le "c'est à moi", c'est plus possible ») LA RÉCLAMATION
  // N'EXISTE PLUS. Chaque POST — quel que soit le jeton, l'identifiant ou le corps — est refusé
  // (410) AVANT TOUTE REQUÊTE : ni la session, ni la ligne, ni le registre ne sont lus ; rien
  // n'est rejoué, écrit ni effacé. On COMPTE chaque appel sortant (`sorties`) : zéro.
  let sorties = 0;
  const compter = (f) => async (url, opts) => { sorties++; return f(url, opts); };
  const appeler = async (jeton, e, corps = { id: ID }) => {
    etat = e || {}; journal.length = 0; sorties = 0;
    const res = faireRes();
    await route.default({ method: 'POST', headers: jeton ? { authorization: 'Bearer ' + jeton } : {}, body: corps }, res);
    return { code: res.code, corps: res.corps, journal: journal.slice(), sorties };
  };
  const metier = (j) => j.filter((x) => x.m === 'POST' && !/^email_quarantaine_/.test(x.id));
  const ferme = (o) => o.code === 410 && o.corps && o.corps.ok === false && o.corps.error === 'reclamation-fermee';
  global.fetch = compter(fetchPartie1);

  await essaie('autre vendeur', async () => {
    const o = await appeler('jeton-de-B');
    const chezB = metier(o.journal).filter((x) => x.owner === B);
    dit(chezB.length === 0, "un autre vendeur ne peut pas faire rejouer CHEZ LUI l'email mis de côté d'un autre",
      chezB.length ? `${chezB.length} ligne(s) écrite(s) chez lui : ${chezB.map((x) => x.id).join(', ')}` : '');
    dit(!o.journal.some((x) => x.m === 'DELETE'), "et il ne peut pas non plus l'effacer",
      o.journal.filter((x) => x.m === 'DELETE').map((x) => x.url).join(' · '));
    dit(ferme(o) && o.sorties === 0, "il reçoit « réclamation fermée » (410), sans qu'aucune requête ne parte", `HTTP ${o.code} · ${o.sorties} requête(s)`);
  });
  await essaie('sans session', async () => {
    const o = await appeler('');
    dit(ferme(o) && o.journal.length === 0 && o.sorties === 0,
      'sans session, rien n\'est rejoué ni écrit (pas même une copie de plus en quarantaine)',
      `HTTP ${o.code} · ${o.journal.map((x) => x.m + ' ' + (x.id || x.url)).join(', ')}`);
  });
  await essaie('lecture ratée', async () => {
    const o = await appeler('jeton-de-J', { panne: true });
    dit(ferme(o) && o.sorties === 0, "base en panne : le refus ne dépend d'aucune lecture (410, aucune requête)", `HTTP ${o.code} ${JSON.stringify(o.corps)}`);
  });
  // ── Même le vendeur sous qui la ligne est rangée ne la rejoue plus ────────
  await essaie('son vendeur', async () => {
    const o = await appeler('jeton-de-J');
    dit(ferme(o) && metier(o.journal).length === 0,
      "même le vendeur chez qui la ligne est rangée ne la rejoue plus (« c'est à moi » n'existe plus)",
      `HTTP ${o.code} · ${JSON.stringify(metier(o.journal).map((x) => x.id + '@' + (x.owner === J ? 'J' : x.owner)))}`);
    const del = o.journal.filter((x) => x.m === 'DELETE' || (x.m === 'POST' && /^email_quarantaine_/.test(x.id)));
    dit(del.length === 0, "et la ligne mise de côté n'est ni effacée ni vidée : elle reste entière", del.map((x) => x.url || x.id).join(' · ') || '');
  });

  // ══ PARTIE 2 : la quarantaine sous le propriétaire NEUTRE ══════════════════
  const lus2 = [];
  global.fetch = compter(async (url, opts = {}) => { if ((opts.method || 'GET').toUpperCase() === 'GET') lus2.push(decodeURIComponent(String(url))); return fetchPartie2(url, opts); });
  const lister = async (jeton) => {
    lus2.length = 0;
    const res = faireRes();
    await route.default({ method: 'GET', query: { mode: 'liste' }, headers: jeton ? { authorization: 'Bearer ' + jeton } : {} }, res);
    return { code: res.code, corps: res.corps, ids: ((res.corps && res.corps.emails) || []).map((x) => x.id), lus: lus2.slice() };
  };
  const reclamer = async (jeton, id, extra = {}) => {
    journal2.length = 0; sorties = 0;
    const res = faireRes();
    await route.default({ method: 'POST', query: {}, headers: jeton ? { authorization: 'Bearer ' + jeton } : {}, body: { id, silencieux: true, ...extra } }, res);
    return { code: res.code, corps: res.corps, journal: journal2.slice(), sorties };
  };
  const raz = (extra = {}) => { base = BASE_TROIS(); panne2 = extra; journal2.length = 0; };
  // Une ligne de quarantaine LUE pour être proposée — pas le compte du propriétaire (ids et adresses seules).
  const lectureQuarantaine = (lus) => lus.filter((u) => /email_quarantaine_/.test(u) && !/select=id,(dest:meta->>destinataires|adresses:data->adresses)(&|$)/.test(u));

  for (const [jeton, nom] of [['jeton-de-B', 'B (adresse déclarée)'], ['jeton-de-C', 'C'], ['jeton-de-J', "Julien (propriétaire, une ligne d'avant chez lui)"]]) {
    await essaie('liste : ' + nom, async () => {
      raz();
      const o = await lister(jeton);
      dit(o.code === 200 && Array.isArray(o.corps && o.corps.emails) && o.ids.length === 0 && o.corps.reclamation === false,
        `liste : ${nom} — rien à réclamer, jamais (emails: [], reclamation: false)`, `HTTP ${o.code} · ${o.ids.join(', ')}`);
      dit(lectureQuarantaine(o.lus).length === 0, `liste : ${nom} — aucune ligne mise de côté n'est relue pour la proposer`, lectureQuarantaine(o.lus).join(' · ').slice(0, 200));
    });
  }
  await essaie('liste : sans session', async () => {
    raz();
    const o = await lister('');
    dit(o.code === 401, 'liste : sans session, rien', `HTTP ${o.code}`);
  });
  await essaie('liste : registre illisible', async () => {
    raz({ registre: true });
    const b = await lister('jeton-de-B');
    dit(b.code === 200 && !b.ids.length, "liste : registre illisible — un vendeur n'en a pas besoin : rien à réclamer de toute façon", `HTTP ${b.code}`);
    const j = await lister('jeton-de-J');
    dit(j.code === 503 && !j.ids.length, "liste : registre illisible → 503 pour le propriétaire (son compte des e-mails sans vendeur est « pas su »), jamais « aucun »", `HTTP ${j.code}`);
  });
  await essaie('liste : 1 100 lignes sur son adresse', async () => {
    raz();
    for (let i = 0; i < 1100; i++) base.push(neutre(`email_quarantaine_p${String(i).padStart(4, '0')}`, ['sophie@vrm.center']));
    const o = await lister('jeton-de-B');
    dit(o.code === 200 && o.ids.length === 0 && lectureQuarantaine(o.lus).length === 0, "liste : 1 100 e-mails arrivés sur son adresse — aucun proposé, aucun relu", `HTTP ${o.code} · ${o.ids.length}`);
  });

  // ── RÉCLAMER : CHAQUE VARIANTE FABRIQUÉE EST REFUSÉE, SANS UNE REQUÊTE ────
  const IDS = ['email_quarantaine_n1sophie', 'email_quarantaine_n2inconnue', 'email_quarantaine_n3dispute', 'email_quarantaine_n4deux',
    'email_quarantaine_n5etiquette', 'email_quarantaine_n6longue', 'email_quarantaine_n7vide', 'email_quarantaine_n8nonsigne', 'email_quarantaine_j1avant'];
  const CORPS = [{}, { confirmeNonAuthentifie: true }, { silencieux: false }, { owner: B }, { __ownerForce: B }];
  await essaie('réclamer : toutes les variantes', async () => {
    const passes = [];
    let essais = 0;
    for (const jeton of ['jeton-de-B', 'jeton-de-C', 'jeton-de-J', '', 'jeton-faux']) {
      for (const id of IDS) {
        for (const extra of CORPS) {
          raz(); essais++;
          const o = await reclamer(jeton, id, extra);
          if (!ferme(o) || o.journal.length || o.sorties) passes.push(`${jeton || 'sans jeton'} ${id.slice(18)} ${JSON.stringify(extra)} → ${o.code} · ${o.sorties} req · ${o.journal.length} écr.`);
        }
      }
    }
    dit(essais === 225 && passes.length === 0, `réclamer : ${essais} réclamations fabriquées (5 jetons × 9 lignes × 5 corps) — toutes refusées 410, aucune requête, rien écrit ni effacé`,
      passes.slice(0, 4).join(' | '));
  });
  await essaie('réclamer : B, son adresse', async () => {
    raz();
    const o = await reclamer('jeton-de-B', 'email_quarantaine_n1sophie');
    const ligne = base.find((r) => r.id === 'email_quarantaine_n1sophie');
    dit(ferme(o) && ligne && ligne.owner === NEUTRE && !ligne.data.supprime && ligne.data.text,
      "réclamer : même arrivé sur l'adresse déclarée de B, l'e-mail reste entier chez le propriétaire neutre (jamais jeté, jamais rendu)", `HTTP ${o.code}`);
  });
  await essaie('réclamer : non signé, confirmé', async () => {
    raz();
    const o = await reclamer('jeton-de-B', 'email_quarantaine_n8nonsigne', { confirmeNonAuthentifie: true });
    dit(ferme(o) && o.journal.length === 0, 'non signé : même avec la confirmation, refusé — rien rejoué', `HTTP ${o.code}`);
  });

  // ══ PARTIE 3 (relecture du 6 octobre) : JULIEN À 0 ADRESSE, UN AUTRE DÉCLARE ═
  //  Une base À ÉTAT : les vraies routes écrivent dedans (email-inbound range,
  //  email-rattacher relit), et chaque requête est COMPTÉE.
  //   · Julien (propriétaire de l'installation) n'a déclaré AUCUNE adresse —
  //     son état réel, mesuré. Dès qu'un autre compte en déclare une, le repli
  //     s'éteint : ses emails partent au neutre. Ça ne doit plus être muet.
  //   · Le nombre n'est donné QU'À LUI, jamais le contenu.
  //   · La liste ne relit plus tout le tas (25 000 lignes ⇒ 503 pour tous).
  //   · La liste juge comme la réclamation (§11).
  let base3 = [], panne3 = {}, req3 = 0;
  const fetchPartie3 = async (url, opts = {}) => {
    const u = decodeURIComponent(String(url));
    const m = (opts.method || 'GET').toUpperCase();
    // Les preuves (une lecture constante, à part) ne comptent pas dans « le tas
    // n'est pas relu » : `req3` juge la lecture des emails mis de côté.
    if (m === 'GET' && u.includes('/rest/v1/app_data') && u.includes('vrm_email_preuve_')) return repPreuves(base3, opts);
    if (u.includes('/rest/v1/')) req3++;
    if (u.includes('/auth/v1/user')) { const id = authDe(opts); return id ? rep({ id }) : rep({ msg: 'invalid' }, 401); }
    if (!u.includes('/rest/v1/app_data')) return m === 'GET' ? rep([]) : rep('', 201);
    const q = u.split('?')[1] || '';
    const params = q.split('&').filter(Boolean).map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; });
    if (m === 'POST') {
      let arr = []; try { arr = JSON.parse(opts.body || '[]'); } catch (_) {}
      for (const x of (Array.isArray(arr) ? arr : [arr])) {
        const owner = x.owner || J;
        const i = base3.findIndex((r) => r.id === x.id && r.owner === owner);
        if (i >= 0) base3[i] = { owner, id: x.id, data: x.data }; else base3.push({ owner, id: x.id, data: x.data });
      }
      return rep('', 201);
    }
    if (/select=owner&limit=1/.test(u)) return rep([{ owner: J }]);
    let rows = base3.slice(), select = null, ordre = false;
    for (const [k, v] of params) {
      if (k === 'select') { select = v; continue; }
      if (k === 'order') { ordre = true; continue; }
      if (k === 'on_conflict' || k === 'limit') continue;
      const val = v || '';
      if (k === 'id' && val.startsWith('eq.')) rows = rows.filter((r) => r.id === val.slice(3));
      else if (k === 'id' && val.startsWith('like.')) { const re = require('./_like.cjs').likeRegex(val.slice(5)); rows = rows.filter((r) => re.test(r.id)); }
      else if (k === 'id' && val.startsWith('in.(')) { const l = val.slice(4, -1).split(','); rows = rows.filter((r) => l.includes(r.id)); }
      else if (k === 'owner' && val.startsWith('eq.')) rows = rows.filter((r) => r.owner === val.slice(3));
      else if (/^(meta|data)->>/.test(k) && val === 'is.null') rows = rows.filter((r) => champ(r, k) == null);
      else if (k === 'or') {
        const t = parseOu(val);
        if (!t || t.some((x) => x.op !== 'ilike')) return rep({ message: 'or= inconnu du banc : ' + val }, 400);
        rows = rows.filter((r) => t.some((x) => { const w = champ(r, x.col); return w != null && motifRe(x.val).test(String(w)); }));
      }
      else return rep({ message: 'filtre inconnu du banc : ' + k + '=' + val }, 400);
    }
    if (m === 'DELETE') { const set = new Set(rows); base3 = base3.filter((r) => !set.has(r)); return rep('', 204); }
    if (panne3.compte && /select=id,dest:/.test(u)) return rep('<html>522</html>', 522, 'text/html');
    if (ordre) rows.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const range = String((opts.headers && (opts.headers.Range || opts.headers.range)) || '');
    const mr = /^(\d+)-(\d+)$/.exec(range);
    const debut = mr ? +mr[1] : 0, fin = mr ? +mr[2] : 999;
    rows = rows.slice(debut, Math.min(fin, debut + 999) + 1);
    const proj = (r) => {
      if (!select) return { id: r.id, owner: r.owner, data: r.data };
      const o = {};
      for (const item of select.split(',')) {
        const i = item.indexOf(':');
        const [alias, chemin] = i > 0 ? [item.slice(0, i), item.slice(i + 1)] : [item.replace(/^.*(->>|->)/, ''), item];
        o[alias] = champ(r, chemin);
      }
      return o;
    };
    return rep(rows.map(proj));
  };
  global.fetch = fetchPartie3;
  let inbound3 = null;
  await essaie('partie 3 : chargement', async () => { inbound3 = await import('file://' + path.join(RACINE, 'api', 'email-inbound.js')); });
  const SHOP = 'boutique-de-banc@exemple.test';
  const venteVers = (to, n) => ({ method: 'POST', query: {}, headers: {'x-vrm-email-key':'cle-banc-rattacher'}, body: {
    from: 'no-reply@vinted.fr', to, subject: `Ton article est vendu ! (banc ${n})`,
    text: `acheteur-de-banc a acheté [Paire de banc ${n}] n°${n} 42,00 €\nPrépare ton colis.`, html: '<p>vendu</p>', attachments: [] } });
  const envoyer3 = async (mail) => { const r = faireRes(); await inbound3.default(mail, r); return r; };
  const lister3 = async (jeton) => {
    const r = faireRes(); req3 = 0;
    await route.default({ method: 'GET', query: { mode: 'liste' }, headers: { authorization: 'Bearer ' + jeton } }, r);
    return { code: r.code, corps: r.corps || {}, brut: JSON.stringify(r.corps || {}), ids: ((r.corps && r.corps.emails) || []).map((x) => x.id), req: req3 };
  };
  const reclamer3 = async (jeton, id) => { const r = faireRes(); await route.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer ' + jeton }, body: { id, silencieux: true } }, r); return { code: r.code, corps: r.corps }; };
  const neutres3 = () => base3.filter((r) => r.owner === NEUTRE && /^email_quarantaine_/.test(r.id) && !(r.data && r.data.supprime));
  const perso = (o) => o.corps && o.corps.installation && o.corps.installation.personne;

  await essaie('partie 3 : Julien à 0 adresse, un autre déclare', async () => {
    if (!inbound3) return;
    base3 = [registre(T, ['essai@vrm.center'])]; panne3 = {};
    const e = await envoyer3(venteVers(SHOP, 9101));
    const n = neutres3();
    dit(e.code === 200 && n.length === 1, "(constat) un email de Julien arrivé sur une adresse qu'il n'a pas déclarée part au neutre quand un autre compte a déclaré la sienne",
      `HTTP ${e.code} · ${n.length} au neutre`);
    const lj = await lister3('jeton-de-J');
    const p = perso(lj);
    dit(lj.code === 200 && !!p && p.n === 1 && p.causes && p.causes.inconnue === 1 && !p.auMoins,
      "Julien (propriétaire de l'installation) reçoit le NOMBRE d'emails sans vendeur, et pourquoi — ce n'est plus silencieux",
      `HTTP ${lj.code} · ${JSON.stringify(lj.corps.installation)}`);
    dit(lj.code === 200 && lj.corps.installation && lj.corps.installation.repli === false,
      "et il sait que le repli « installation » ne joue plus (Réglages en tire sa phrase)", JSON.stringify(lj.corps.installation));
    dit(lj.code === 200 && !lj.brut.includes('banc 9101') && !lj.brut.includes(SHOP) && !lj.brut.includes('acheteur-de-banc'),
      "le nombre seul : ni le sujet, ni l'adresse, ni le contenu de ces emails", lj.brut.slice(0, 200));
    for (const [jeton, nom] of [['jeton-de-T', 'le compte qui a déclaré'], ['jeton-de-B', 'un autre vendeur']]) {
      const lo = await lister3(jeton);
      dit(lo.code === 200 && lo.corps.installation === undefined && !/personne|repli/.test(lo.brut) && lo.ids.length === 0,
        `${nom} ne reçoit JAMAIS ce nombre, ni ce booléen, ni l'email`, `HTTP ${lo.code} · ${lo.brut.slice(0, 160)}`);
    }
    // e) (20 déc.) Il déclare l'adresse APRÈS coup : l'arriéré ne se réclame plus — il reste conservé, et COMPTÉ.
    base3.push(registre(J, [SHOP]));
    const l2 = await lister3('jeton-de-J');
    const id = n[0] && n[0].id;
    dit(l2.code === 200 && l2.ids.length === 0, "adresse déclarée après coup : l'e-mail n'est PAS proposé (la réclamation n'existe plus)", `${l2.ids.join(', ')}`);
    const r = await reclamer3('jeton-de-J', id);
    const vente = base3.find((x) => x.owner === J && /^email_sale_/.test(x.id));
    dit(r.code === 410 && !vente && neutres3().length === 1, "et un POST fabriqué ne le récupère pas : aucune vente chez lui, la ligne reste entière au neutre", `HTTP ${r.code} · ${vente ? vente.id : 'aucune vente chez J'} · ${neutres3().length} au neutre`);
    dit(l2.code === 200 && perso(l2) && perso(l2).n === 1 && perso(l2).causes && perso(l2).causes.reliee === 1,
      "et il reste COMPTÉ (cause « reliée après son arrivée ») : un e-mail que plus personne ne récupère ne disparaît pas du nombre", JSON.stringify(l2.corps.installation));
  });
  await essaie('partie 3 : seul à déclarer', async () => {
    if (!inbound3) return;
    base3 = [registre(J, ['recu@vrm.center'])]; panne3 = {};
    const lj = await lister3('jeton-de-J');
    dit(lj.code === 200 && lj.corps.installation && lj.corps.installation.repli === false && perso(lj) && perso(lj).n === 0,
      "même seul à déclarer, aucun repli sur une adresse inconnue", JSON.stringify(lj.corps.installation));
    const ancien = process.env.VRM_OWNER_UID; process.env.VRM_OWNER_UID = '';
    const sans = await lister3('jeton-de-J');
    process.env.VRM_OWNER_UID = ancien;
    dit(sans.code === 200 && sans.corps.installation === undefined, "aucun propriétaire d'installation réglé : personne ne reçoit le nombre", sans.brut.slice(0, 120));
  });
  await essaie('partie 3 : compte illisible', async () => {
    if (!inbound3) return;
    base3 = [registre(T, ['essai@vrm.center']), neutre('email_quarantaine_q1', [SHOP]), { owner: J, id: 'email_quarantaine_q0avant', data: { ...LIGNE, adresses: [SHOP] } }];
    panne3 = { compte: true };
    const lj = await lister3('jeton-de-J');
    dit(lj.code === 200 && lj.ids.length === 0 && lj.corps.installation && lj.corps.installation.personne === null,
      "le compte ne se lit pas : « pas su » (null), jamais 0 — la réponse reste rendue (vide : rien à réclamer)", `HTTP ${lj.code} · ${JSON.stringify(lj.corps.installation)}`);
    panne3 = {};
  });
  await essaie('partie 3 : arrivé avant la déclaration', async () => {
    if (!inbound3) return;
    base3 = [registre(J, ['recu@vrm.center']), registre(B, ['b@vrm.center']),
      neutre('email_quarantaine_r1avantdecl', ['b@vrm.center'])];   // arrivé avant que B déclare
    panne3 = {};
    const e = await envoyer3(venteVers('x@inconnu.fr b@vrm.center', 9102));
    await envoyer3(venteVers('b+y@autre.fr b@vrm.center', 9103));
    const lb = await lister3('jeton-de-B');
    const refus = [];
    for (const r0 of neutres3()) { const r = await reclamer3('jeton-de-B', r0.id); if (r.code !== 410) refus.push(`${r0.id} → ${r.code}`); }
    dit(e.code === 200 && lb.code === 200 && lb.ids.length === 0 && refus.length === 0 && neutres3().some((x) => x.id === 'email_quarantaine_r1avantdecl'),
      "arrivé sur l'adresse de B avant qu'il la déclare : ni proposé, ni réclamable — conservé au neutre",
      `liste ${lb.code} · ${lb.ids.join(', ')} · acceptés : ${refus.join(', ') || 'aucun'}`);
  });
  await essaie('partie 3 : 25 000 lignes neutres', async () => {
    if (!inbound3) return;
    base3 = [registre(J, ['recu@vrm.center']), registre(B, ['b@vrm.center']),
      { owner: B, id: 'email_quarantaine_aaaasienne', data: { ...LIGNE, adresses: ['b@vrm.center'] } },
      neutre('email_quarantaine_aaabpourb', ['b@vrm.center'])];
    for (let i = 0; i < 25001; i++) base3.push({ owner: NEUTRE, id: 'email_quarantaine_z' + String(i).padStart(6, '0'), data: { subject: 'spam', raison: 'aucune adresse de réception lisible', at: '2026-10-01', adresses: [], destinataires: '[]' } });
    panne3 = {};
    const lb = await lister3('jeton-de-B');
    dit(lb.code === 200 && lb.ids.length === 0 && lb.req <= 1,
      'liste bornée : 25 001 lignes neutres — la liste d’un vendeur ne relit rien (rien à réclamer)',
      `HTTP ${lb.code} · ${lb.ids.length} rendus · ${lb.req} requêtes`);
    const lj = await lister3('jeton-de-J');
    const p = perso(lj);
    dit(lj.code === 200 && !!p && p.auMoins === true && p.n >= 1000 && lj.req <= 15,
      'et le compte du propriétaire est borné : « au moins N », en un nombre fixe de requêtes',
      `HTTP ${lj.code} · ${JSON.stringify(p)} · ${lj.req} requêtes`);
    base3 = [];
  });

  // ── En dernier : base non cloisonnée (la sonde d'email-inbound se mémorise) ──
  global.fetch = compter(fetchPartie1);
  await essaie('base sans colonne owner', async () => {
    const o = await appeler('jeton-de-J', { sansColonne: true });
    dit(ferme(o) && o.sorties === 0,
      'base non cloisonnée (une seule boutique) : la réclamation est fermée là aussi', `HTTP ${o.code}`);
  });

  console.log(ko ? `\n❌ audit-email-rattacher : ${ko} rouge(s), ${ok} vert(s)`
                 : `\n✅ audit-email-rattacher : ${ok} contrôles — aucun e-mail mis de côté ne se réclame ; il reste conservé (décision du 20 déc.)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ audit-email-rattacher est tombé :', e && e.message); process.exit(1); });
