require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// ════════════════════════════════════════════════════════════════════════════
//  L'AGENT DES FAVORIS — TROIS DÉFAUTS DU SERVEUR (audit des automatismes, 14 déc. 2026)
//
//  On EXÉCUTE la VRAIE route `api/compte.js?mode=favoris` (le même banc à état que audit-favoris-auto.cjs : projections `select=`,
//  filtres `cs.` / `->>`, ligne neutre en comparer-et-échanger) :
//   F1  FAMINE : 5 favoris anciens toujours écartés (paire vendue ; personne déjà en conversation) ne cachent plus les favoris
//       valides derrière eux — un favori écarté est noté (définitif, ou 45 min pour un état qui peut changer) et la borne de 5
//       ne compte que les lectures réellement faites ;
//   F2  deux refus PASSAGERS (autorisation expirée, session de l'extension), rien d'écrit, n'usent aucun essai : le favori est
//       repris ; deux refus propres à l'article (vendu) l'épuisent toujours ;
//   F3  la cloche pas relue depuis plus de 2 h : l'état dit `capture_ancienne` (et la demande, une fois), jamais « veille » ;
//       fraîche ⇒ « veille » ; aucune date lue ⇒ pas su ⇒ « veille ».
//  `--prouve` (§6.1) : le code d'AVANT (origin/main, ou `--avant <ref>`) doit être ROUGE, puis chaque MUTATION. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const RACINE = process.env.FAV_AGENT_RACINE || path.join(__dirname, '..');

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 300) : '')); } };

const U = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', UID = '123', NEUTRE = '00000000-0000-0000-0000-000000000000';
const H = 3600000, MIN = 60000;
// Lundi 2 novembre 2026, 14 h à Paris (13 h UTC).
const T0 = Date.parse('2026-11-02T13:00:00Z');

// ── La fausse base ───────────────────────────────────────────────────────────
function lirChemin(v, expr) { for (const p of expr.split(/->>|->/).slice(1)) v = v == null ? undefined : (/^\d+$/.test(p) && Array.isArray(v) ? v[Number(p)] : v[p]); return v; }
function contient(a, b) {
  if (Array.isArray(b)) return Array.isArray(a) && b.every((x) => a.some((y) => contient(y, x)));
  if (b && typeof b === 'object') return a && typeof a === 'object' && Object.keys(b).every((k) => contient(a[k], b[k]));
  return a === b;
}
function filtre(row, k, v) {
  if (k === 'select' || k === 'limit' || k === 'order' || k === 'on_conflict') return true;
  const champ = k === 'id' || k === 'owner' ? row[k] : lirChemin(row.data, k);
  const texte = /->>/.test(k) ? (champ == null ? null : typeof champ === 'object' ? JSON.stringify(champ) : String(champ)) : champ;
  if (v.startsWith('eq.')) return String(texte) === v.slice(3);
  if (v.startsWith('in.(')) return v.slice(4, -1).split(',').includes(String(texte));
  if (v.startsWith('like.')) { const re = require('./_like.cjs').likeRegex(v.slice(5)); return re.test(String(texte)); }
  if (v.startsWith('cs.')) return contient(champ, JSON.parse(v.slice(3)));
  if (v === 'is.null') return champ == null;
  throw new Error('filtre inconnu ' + k + '=' + v);
}
function projette(row, select) {
  if (!select) return row;
  const out = {};
  for (const c of select.split(',')) {
    const m = /^(?:([A-Za-z_]\w*):)?(.+)$/.exec(c.trim()); const alias = m[1], expr = m[2];
    if (['id', 'owner', 'data'].includes(expr)) { out[alias || expr] = row[expr]; continue; }
    let v = lirChemin(row.data, expr);
    if (/->>[^>]*$/.test(expr) && v != null && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias || expr.split(/->>|->/).pop()] = v === undefined ? null : v;
  }
  return out;
}
function faireBase() {
  const lignes = new Map(); // `${owner}|${id}` → row
  const etat = { lectureKO: () => false, appels: [] };
  const json = (j, status = 200) => new Response(JSON.stringify(j), { status });
  const fetch = async (url, o = {}) => {
    const u = new URL(url); etat.appels.push(u);
    if (!/supabase\.co$/.test(u.hostname)) throw new Error('réseau inattendu ' + u.hostname);
    if (u.pathname.endsWith('/auth/v1/user')) return json({ id: U });
    // (22 déc., train ext 11) `vrm_acces` au nom du vendeur : sa VRAIE forme (migration 027, { obligatoire, proprietaire, acces, lecture }) — sans elle,
    // la porte des gestes (offres finales) dit « pas su » et rien ne part. Abonnement pas obligatoire : la production aujourd'hui.
    if (u.pathname.endsWith('/rpc/vrm_acces')) return json({ obligatoire: false, proprietaire: false, acces: true, lecture: true });
    if (u.pathname.endsWith('/vinted_accounts')) return json([{ owner: U, vinted_user_id: UID }]);
    const service = o.headers && (o.headers.apikey === 'sb_secret_banc');
    const m = o.method || 'GET';
    const params = [...u.searchParams.entries()];
    if (m === 'GET') {
      if (etat.lectureKO(u)) return json({ message: 'panne' }, 503);
      let rows = [...lignes.values()].filter((r) => params.every(([k, v]) => filtre(r, k, v)));
      if (!service) rows = rows.filter((r) => r.owner === U);
      const lim = Number(u.searchParams.get('limit')) || Infinity;
      return json(rows.slice(0, lim).map((r) => projette(r, u.searchParams.get('select'))));
    }
    if (!service) return json({}, 403);
    if (m === 'POST') { const [row] = JSON.parse(o.body); const k = row.owner + '|' + row.id; if (lignes.has(k)) return json({}, 409); lignes.set(k, structuredClone(row)); return new Response(null, { status: 201 }); }
    if (m === 'PATCH') {
      const rows = [...lignes.values()].filter((r) => params.every(([k, v]) => filtre(r, k, v)));
      for (const r of rows) r.data = JSON.parse(o.body).data;
      return json(rows.map((r) => ({ id: r.id })));
    }
    return json({}, 405);
  };
  const poser = (id, data, owner = U) => lignes.set(owner + '|' + id, { owner, id, data: structuredClone(data) });
  const lire = (id, owner = U) => lignes.get(owner + '|' + id)?.data;
  return { fetch, poser, lire, etat, lignes };
}

// ── Le monde du vendeur (inventé) ────────────────────────────────────────────
// Trois favoris RÉCENTS (arrivés après l'allumage), prouvés par la forme `user_id`
// (une création native sur l'article 101 pour la personne 201).
function monde(b, { maintenant, favoris, dressing, garde, boite, reglages = true, trace = true }) {
  const notif = (id, user, item, ilYa) => ({ id, user_id: user, body: 'Camille a ajouté ton article à ses favoris.', link: `/items/${item}/conversation/new?from_notification=true`, created_at: new Date(maintenant - ilYa).toISOString() });
  b.poser(`harvest_${UID}_notifications`, { uid: UID, type: 'notifications', domain: 'www.vinted.fr', payload: { notifications: favoris.map((f) => notif(...f)) } });
  if (trace) b.poser(`harvest_${UID}_wreq_api_v2_conversations`, { uid: UID, method: 'POST', path: '/api/v2/conversations', body: JSON.stringify({ initiator: 'native-banc', item_id: '101', opposite_user_id: '201' }) });
  if (reglages) b.poser(`vrm_favoris_reglages_${UID}`, { version: 1, envoisActifs: false, message: '{Bonjour|Salut} {username} !', pourcentage: 10, offreMode: 'pct', offreValeur: null, arrondi: false, intervalleMinutes: 0, intervalleMaxMinutes: null });
  const items = dressing || [101, 102, 103, 104, 105, 106].map((id) => ({ id, is_closed: false, is_hidden: false, is_draft: false, is_reserved: false }));
  b.poser(`harvest_${UID}_listings`, { capturedAt: new Date(maintenant - H).toISOString(), payload: { pagination: { total_entries: items.length }, items } });
  b.poser('main', { vinted_offres_garde: garde === undefined ? { v: 1, at: maintenant - H, items: [], complet: true, manques: [], ambigus: 0 } : garde });
  b.poser(`harvest_${UID}_inbox`, { capturedAt: new Date(maintenant - H).toISOString(), payload: { conversations: boite || [{ id: 9, opposite_user: { id: 999 } }] } });
}

async function chargerRoute() {
  const mod = await import(path.join(RACINE, 'api', 'compte.js'));
  const auto = await import(path.join(RACINE, 'src', 'favorisAuto.js')).catch(() => null);
  return { handler: mod.default, auto };
}
function appelant(handler, b) {
  return async (action, extra = {}, methode) => {
    let code, body; const res = { setHeader() {}, status(v) { code = v; return this; }, json(v) { body = v; return this; }, end() { return this; } };
    const corps = action ? JSON.stringify({ action, ...extra }) : undefined;
    const req = { method: methode || (action ? 'POST' : 'GET'), query: { uid: UID, mode: 'favoris' }, headers: { authorization: 'Bearer banc.session.jwt', 'content-type': 'application/json' }, body: action ? JSON.parse(corps) : undefined,
      on(ev, fn) { if (ev === 'data' && corps) fn(Buffer.from(corps)); if (ev === 'end') fn(); return this; }, [Symbol.asyncIterator]: async function* () { if (corps) yield Buffer.from(corps); } };
    await handler(req, res); return { code, body };
  };
}
const REGLAGES = { actif: true, attenteMin: 10, attenteMax: 60, heureDebut: 9, heureFin: 21, jours: [1, 2, 3, 4, 5, 6, 7], parJour: 30, parHeure: 12 };

async function scenarios() {
  const { handler } = await chargerRoute();
  const ancienFetch = global.fetch, ancienNow = Date.now;
  process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  let horloge = T0; Date.now = () => horloge;
  const allumer = async (call, extra = {}) => call('auto_regler', { reglages: { ...REGLAGES, ...extra }, confirme: true });
  const neuf = () => { const b = faireBase(); global.fetch = b.fetch; return { b, call: appelant(handler, b) }; };
  const vendue = (id) => ({ id, is_closed: true, item_closing_action: 'sold' });
  const enVente = (id) => ({ id, is_closed: false, is_hidden: false, is_draft: false, is_reserved: false });
  // 29 déc. (Julien : « Sauter si déjà contacté pour CET article ») : la recherche est celle du fil de CET article (`conv_*`), plus la boîte.
  const lecturesBoite = (b) => b.etat.appels.filter((u) => /_conv_/.test(u.searchParams.get('id') || '') && u.searchParams.has('data->payload->conversation->transaction->>item_id')).length;
  try {
    console.log('F1. Famine : des favoris anciens toujours écartés ne cachent plus les suivants');
    // 5.818 (27 déc.) : le tri part du plus RÉCENT ⇒ les écartés sont mis en tête par leur date (récents), le valide derrière (ancien).
    // F1a : 5 favoris sur des paires VENDUES (prouvé par le dressing lu) + 1 favori valide récent.
    { horloge = T0; const { b, call } = neuf(); await allumer(call); horloge = T0 + 71 * H;
      const favoris = [201, 202, 203, 204, 205].map((p, i) => ['v' + i, p, 101 + i, 2 * H + i * MIN]).concat([['ok', 206, 106, 70 * H]]);
      monde(b, { maintenant: horloge, favoris, dressing: [vendue(101), vendue(102), vendue(103), vendue(104), vendue(105), enVente(106)] });
      const t = []; for (let k = 0; k < 3 && !t.some((x) => x.body && x.body.ajoute === true); k++) { t.push(await call('auto', { extension: { disponible: true } })); horloge += 5 * MIN; }
      const pose = t.findIndex((x) => x.body && x.body.ajoute === true);
      dit(pose === 0, `F1a 5 paires vendues en tête, 1 favori valide derrière : il est posé au 1ᵉʳ tour (posé au tour ${pose + 1 || 'jamais'})`, JSON.stringify(t.map((x) => x.body && x.body.etat)));
      dit(lecturesBoite(b) === 1, `F1a les paires vendues (lues dans le dressing) ne consomment aucune lecture de la boîte (${lecturesBoite(b)} lue(s))`); }
    // F1b : 5 favoris anciens dont la personne est DÉJÀ en conversation (5 lectures) + 1 favori valide.
    { horloge = T0; const { b, call } = neuf(); await allumer(call); horloge = T0 + 71 * H;
      const favoris = [201, 202, 203, 204, 205].map((p, i) => ['c' + i, p, 101 + i, 2 * H + i * MIN]).concat([['ok', 206, 106, 70 * H]]);
      monde(b, { maintenant: horloge, favoris, boite: [201, 202, 203, 204, 205].map((p, i) => ({ id: 50 + i, opposite_user: { id: p } })) });
      [201, 202, 203, 204, 205].forEach((p, i) => b.poser(`harvest_${UID}_conv_${50 + i}`, { payload: { conversation: { id: 50 + i, opposite_user: { id: p }, transaction: { item_id: 101 + i } } } }));   // 29 déc. : une conversation sur CET article
      const t = []; for (let k = 0; k < 3; k++) { t.push(await call('auto', { extension: { disponible: true } })); horloge += 5 * MIN; }
      const pose = t.findIndex((x) => x.body && x.body.ajoute === true);
      const s = await call('suivant');
      dit(pose >= 0 && pose <= 1 && s.body.travail && s.body.travail.recipientId === '206', `F1b 5 personnes déjà en conversation en tête : le favori valide est posé au plus tard au 2ᵉ tour (tour ${pose + 1 || 'jamais'})`, JSON.stringify({ e: t.map((x) => x.body && x.body.etat), tr: s.body.travail && s.body.travail.recipientId }));
      dit(lecturesBoite(b) <= 6, `F1b chaque personne écartée n'est lue qu'une fois (${lecturesBoite(b)} lectures de la boîte sur 3 tours)`); }
    // F1c : un écart PASSAGER (annonce en pause) expire : la paire remise en ligne, le favori repart après 45 min ; vendue : jamais.
    { horloge = T0; const { b, call } = neuf(); await allumer(call); horloge = T0 + 3 * H;
      monde(b, { maintenant: horloge, favoris: [['p1', 201, 101, 2 * H], ['s1', 202, 102, 2 * H]], dressing: [{ id: 101, is_hidden: true }, vendue(102)] });
      const t1 = await call('auto', { extension: { disponible: true } });
      monde(b, { maintenant: horloge, favoris: [['p1', 201, 101, 2 * H], ['s1', 202, 102, 2 * H]], dressing: [enVente(101), enVente(102)] });
      horloge += 10 * MIN; const t2 = await call('auto', { extension: { disponible: true } });
      horloge += 40 * MIN; const t3 = await call('auto', { extension: { disponible: true } });
      const s = await call('suivant');
      dit(t1.body.ajoute === false && t2.body.ajoute === false && t3.body.ajoute === true && s.body.travail && s.body.travail.recipientId === '201', 'F1c annonce en pause : écartée 45 min, puis la paire remise en ligne ⇒ son favori part', JSON.stringify({ a: t1.body.etat, b: t2.body.etat, c: t3.body.etat, tr: s.body.travail && s.body.travail.recipientId }));
      const neutre = [...b.lignes.values()].find((r) => r.owner === NEUTRE && /^favoris_file_/.test(r.id))?.data;
      const ec = neutre && neutre.groupes && neutre.groupes[U] && neutre.groupes[U].auto && neutre.groupes[U].auto.ecartes || {};
      dit(ec['102:202'] && ec['102:202'].raison === 'vendue' && !ec['102:202'].jusqua, 'F1c une paire VENDUE reste écartée pour de bon (aucun « jusqu’à »)', JSON.stringify(ec)); }

    console.log('\nF2. Deux refus passagers n’usent aucun essai');
    const essai = async (call, raison) => { await call('auto', { extension: { disponible: true } }); const s = await call('suivant'); if (!s.body.travail) return { s }; await call('consommer', { jeton: s.body.travail.jeton, version: '5.561.0' }); const r = await call('terminer', { jeton: s.body.travail.jeton, resultat: 'refuse', raison, ecrits: 0 }); return { s, r }; };
    { horloge = T0; const { b, call } = neuf(); await allumer(call); horloge = T0 + 2 * H;
      monde(b, { maintenant: horloge, favoris: [['n1', 201, 101, 61 * MIN]] });
      const e1 = await essai(call, 'autorisation_expiree'); horloge += 13 * MIN;
      const e2 = await essai(call, 'session_extension'); horloge += 13 * MIN;
      const t3 = await call('auto', { extension: { disponible: true } }); const s3 = await call('suivant');
      const j = (e2.r && e2.r.body.vue && e2.r.body.vue.auto && e2.r.body.vue.auto.journal) || [];
      dit(e1.s.body.travail && e2.s.body.travail && t3.body.ajoute === true && s3.body.travail && s3.body.travail.recipientId === '201', 'F2 autorisation expirée puis session de l’extension (rien d’écrit) : le favori est REPRIS au 3ᵉ tour', JSON.stringify({ t3: t3.body.etat, s3: s3.body.travail && s3.body.travail.recipientId }));
      dit(j[0] && j[0].raison !== 'essais_epuises', 'F2 le journal ne dit pas « essais épuisés » après deux refus passagers', JSON.stringify(j[0])); }
    // Un refus propre à l'article d'abord (1 essai usé), puis un refus passager : toujours repris.
    { horloge = T0; const { b, call } = neuf(); await allumer(call); horloge = T0 + 2 * H;
      monde(b, { maintenant: horloge, favoris: [['n1', 201, 101, 61 * MIN]] });
      await essai(call, 'article_vendu'); horloge += 13 * MIN;
      const e2 = await essai(call, 'autorisation_expiree'); horloge += 13 * MIN;
      const t3 = await call('auto', { extension: { disponible: true } });
      const j2 = (e2.r && e2.r.body.vue && e2.r.body.vue.auto && e2.r.body.vue.auto.journal) || [];
      dit(t3.body.ajoute === true && j2[0] && j2[0].reprise === true && j2[0].raison === 'autorisation_expiree', 'F2 « article vendu » puis « autorisation expirée » : le refus passager laisse le favori reprenable (journal : repris)', JSON.stringify({ t3: t3.body.etat, j: j2[0] })); }
    // Deux refus passagers, puis UN refus propre à l'article : il reste un essai (les passagers n'ont rien compté).
    { horloge = T0; const { b, call } = neuf(); await allumer(call); horloge = T0 + 2 * H;
      monde(b, { maintenant: horloge, favoris: [['n1', 201, 101, 61 * MIN]] });
      await essai(call, 'onglet_vinted'); horloge += 13 * MIN;
      await essai(call, 'compte_vinted_different'); horloge += 13 * MIN;
      const e3 = await essai(call, 'article_vendu'); horloge += 13 * MIN;
      const t4 = await call('auto', { extension: { disponible: true } });
      const j = (e3.r && e3.r.body.vue && e3.r.body.vue.auto && e3.r.body.vue.auto.journal) || [];
      dit(j[0] && j[0].reprise === true && t4.body.ajoute === true, 'F2 deux refus passagers puis un « article vendu » : un essai reste, le favori est repris', JSON.stringify({ j: j[0], t4: t4.body.etat })); }
    { horloge = T0; const { b, call } = neuf(); await allumer(call); horloge = T0 + 2 * H;
      monde(b, { maintenant: horloge, favoris: [['n1', 201, 101, 61 * MIN]] });
      await essai(call, 'article_vendu'); horloge += 13 * MIN;
      const e2 = await essai(call, 'article_vendu'); horloge += 13 * MIN;
      const t3 = await call('auto', { extension: { disponible: true } });
      const j = (e2.r && e2.r.body.vue && e2.r.body.vue.auto && e2.r.body.vue.auto.journal) || [];
      dit(j[0] && j[0].raison === 'essais_epuises' && t3.body.ajoute === false, 'F2 non-régression : deux refus « article vendu » épuisent toujours les essais (jamais de boucle)', JSON.stringify({ j: j[0], t3: t3.body.etat })); }

    console.log('\nF3. La cloche pas relue depuis plus de 2 h : « capture_ancienne », jamais « veille »');
    const cloche = (b, ilYa) => {
      const cap = ilYa == null ? {} : { capturedAt: new Date(horloge - ilYa).toISOString() };
      b.poser(`harvest_${UID}_notifications`, { uid: UID, type: 'notifications', domain: 'www.vinted.fr', ...cap, payload: { notifications: [] } });
      b.poser(`harvest_${UID}_favoris_archive`, { archiveVersion: 1, type: 'notifications', uid: UID, domain: 'www.vinted.fr', ...cap, payload: { notifications: [] }, creations: [], lecturesLiees: [] });
    };
    { horloge = T0; const { b, call } = neuf(); await allumer(call); horloge = T0 + 2 * H;
      monde(b, { maintenant: horloge, favoris: [] }); cloche(b, 12 * H);
      const t = await call('auto', { extension: { disponible: true } });
      dit(t.body.etat === 'capture_ancienne' && t.body.vue && t.body.vue.auto && t.body.vue.auto.demande && t.body.vue.auto.demande.code === 'capture_ancienne' && t.body.nouvelleDemande === 'capture_ancienne', 'F3 archive d’il y a 12 h : état « capture_ancienne » et la demande posée (une fois)', JSON.stringify({ e: t.body.etat, d: t.body.vue && t.body.vue.auto && t.body.vue.auto.demande, n: t.body.nouvelleDemande }));
      horloge += 3 * MIN; const t2 = await call('auto', { extension: { disponible: true } });
      dit(t2.body.etat === 'capture_ancienne' && !t2.body.nouvelleDemande, 'F3 au tour suivant : toujours dit, pas redemandé', JSON.stringify({ e: t2.body.etat, n: t2.body.nouvelleDemande }));
      cloche(b, 5 * MIN); horloge += 3 * MIN; const t3 = await call('auto', { extension: { disponible: true } });
      dit(t3.body.etat === 'veille' && !(t3.body.vue && t3.body.vue.auto && t3.body.vue.auto.demande), 'F3 la cloche relue : « veille », la demande tombe d’elle-même', JSON.stringify({ e: t3.body.etat, d: t3.body.vue && t3.body.vue.auto && t3.body.vue.auto.demande })); }
    { horloge = T0; const { b, call } = neuf(); await allumer(call); horloge = T0 + 2 * H;
      monde(b, { maintenant: horloge, favoris: [] }); cloche(b, null);
      const t = await call('auto', { extension: { disponible: true } });
      dit(t.body.etat === 'veille', 'F3 aucune date de lecture (pas su) : « veille », rien n’est demandé', JSON.stringify({ e: t.body.etat })); }
  } finally { global.fetch = ancienFetch; Date.now = ancienNow; }
}

async function principal() {
  try { await scenarios(); } catch (e) { dit(false, 'les scénarios ont planté', e && e.stack); }
  console.log(ko ? `\n❌ agent des favoris (serveur) : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ agent des favoris (serveur) : ${ok} contrôles`);
  return ko;
}

// ── §6.1 : le code d'AVANT doit être rouge, et chaque mutation aussi ─────────
const MUTATIONS = [
  ['api/_lib/favoris-auto.js', "if(coupleDejaTraite(d,cible.itemId,cible.recipientId)||ecarteAuto(d,cible.itemId,cible.recipientId,maintenant))continue;", "if(coupleDejaTraite(d,cible.itemId,cible.recipientId))continue;", 'écartés jamais notés (famine)'],
  ['api/_lib/favoris.js', "for(const pr of tri.prets){", "for(const pr of tri.prets.slice(0,5)){", 'borne de 5 sur les favoris, pas sur les lectures'],
  ['api/_lib/favoris-auto.js', "...(pas?{jusqua:maintenant+ECART_PASSAGER_MS}:{})", "", 'écart passager devenu définitif'],
  ['api/_lib/favoris-auto.js', "(AUTO_ATTENTES.includes(j.raison)||AUTO_AVANT_ECRITURE.includes(j.raison)&&(Number(j.essais)||1)<AUTO_ESSAIS)", "AUTO_AVANT_ECRITURE.includes(j.raison)&&(Number(j.essais)||1)<AUTO_ESSAIS", 'refus passager use un essai (reprenable)'],
  ['api/_lib/favoris-auto.js', "+(passager?0:1)", "+1", 'refus passager compté comme essai'],
  ['api/_lib/favoris-file.js', "const reprise=attendMessage||resultat==='refuse'&&j.ecrits===0&&(AUTO_ATTENTES.includes(j.raison)||AUTO_AVANT_ECRITURE.includes(j.raison)&&(Number(j.essais)||1)<AUTO_ESSAIS)", "const reprise=resultat==='refuse'&&j.ecrits===0&&AUTO_AVANT_ECRITURE.includes(j.raison)&&(Number(j.essais)||1)<AUTO_ESSAIS", 'terminer : refus passager dit « essais épuisés »'],
  ['api/_lib/favoris.js', "const captureAncienne=captureAncienneAuto(archive,capture0,maintenant);", "const captureAncienne=false;", 'cloche ancienne prise pour « rien »'],
  ['api/_lib/favoris-auto.js', "return ts.length>0&&maintenant", "return maintenant", 'aucune date lue prise pour « ancienne »'],
];
function copieArbre(dest, ref) {
  fs.mkdirSync(dest, { recursive: true });
  if (ref) cp.execSync(`git archive ${ref} | tar -x -C ${JSON.stringify(dest)}`, { cwd: path.join(__dirname, '..'), stdio: ['ignore', 'ignore', 'inherit'] });
  else for (const d of ['api', 'src', 'scripts', 'vinted-sync-extension', 'supabase', 'package.json']) cp.execSync(`cp -R ${JSON.stringify(path.join(__dirname, '..', d))} ${JSON.stringify(dest)}/`);
  try { fs.symlinkSync(path.join(__dirname, '..', 'node_modules'), path.join(dest, 'node_modules')); } catch (_) {}
  fs.copyFileSync(__filename, path.join(dest, 'scripts', path.basename(__filename)));
}
function lancer(dest) { const r = cp.spawnSync(process.execPath, [path.join(dest, 'scripts', path.basename(__filename))], { env: { ...process.env, FAV_AGENT_RACINE: dest }, encoding: 'utf8' }); return { code: r.status, sortie: (r.stdout || '') + (r.stderr || '') }; }
async function prouver() {
  const i = process.argv.indexOf('--avant'), ref = i > 0 ? process.argv[i + 1] : 'origin/main';
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fav-agent-'));
  let rouge = 0;
  { const dest = path.join(base, 'avant'); copieArbre(dest, ref); const r = lancer(dest);
    const n = (r.sortie.match(/^❌ F/gm) || []).length;
    console.log((r.code !== 0 && n > 0 ? '✅' : '❌') + ` §6.1 — sur ${ref} : ${n} contrôle(s) rouge(s)`); console.log(r.sortie.split('\n').filter((l) => /^❌ F/.test(l)).map((l) => '     ' + l.slice(0, 160)).join('\n')); if (!(r.code !== 0 && n > 0)) rouge++; }
  for (const [f, avant, apres, nom] of MUTATIONS) {
    const dest = path.join(base, 'm' + MUTATIONS.findIndex((m) => m[3] === nom)); copieArbre(dest, null);
    const p = path.join(dest, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte introuvable (${f})`); rouge++; continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    const r = lancer(dest); const n = (r.sortie.match(/^❌ F/gm) || []).length;
    console.log((n > 0 ? '✅' : '❌') + ` mutation « ${nom} » : ${n} rouge(s)`); if (!n) rouge++;
  }
  try { fs.rmSync(base, { recursive: true, force: true }); } catch (_) {}
  console.log(rouge ? `\n❌ preuve : ${rouge} échec(s)` : '\n✅ preuve : le code d’avant et chaque mutation sont rouges');
  return rouge;
}

(async () => { const ko2 = process.argv.includes('--prouve') ? await prouver() : await principal(); process.exit(ko2 ? 1 : 0); })();
