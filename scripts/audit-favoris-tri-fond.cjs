#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  FAVORIS AUTOMATIQUES — LE TRI NE RETIENT PLUS L'ENVOI (28 déc. 2026)
//  Julien : « l'option favori automatique est activée, mais je sais pas si les messages favoris vont partir ». Mesuré le 27 déc.
//  (nombres seuls) : 66 favoris dont la personne était déjà en conversation, lus 5 par tour (la borne de lecture de la boîte),
//  un tour toutes les 2 à 5 min : 50 min sans un message, l'écran disait « j'attends un nouveau favori » en comptant 131 « à venir ».
//  Correctif : tant que la borne de 5 a coupé le tri, l'état est `tri` (« Je vérifie les nouveaux favoris ») et le prochain tour
//  revient 30 s après (`AUTO_TRI_MS`, des lectures de VRM seulement, aucune requête chez Vinted).
//   T1  la VRAIE route (api/compte.js?mode=favoris, tourAuto, fausse base) : 8 personnes déjà en conversation devant 1 favori
//       valide ⇒ 1ᵉʳ tour « tri », retour dans 30 s au plus ; puis le favori valide est posé ;
//   T2  le VRAI `background.js` (scripts/_fond-vm.cjs, `piloteFavorisTick`) sur la VRAIE règle `ajouterAuto` : le tri tient
//       en tours de 30 s, le 1ᵉʳ message part en moins de 3 min (avant : 2 à 5 min par tour de 5) ; les gardes ne bougent pas
//       (jamais deux messages à moins de 1 min) ;
//   T3  la ligne « est-ce que ça part ? » (src/favorisAvance.js) : « tri » tant qu'il reste des favoris à examiner, jamais
//       « rien à envoyer ».
//  `--prouve` : chaque mutation rend l'audit rouge. `--avant=<dossier>` : juge les api/, src d'un autre arbre (§6.1).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const args = process.argv.slice(2);
const MUTATIONS = {
  'borne-muette': ['api/_lib/favoris.js', 'if(lus>=5){encoreATrier=true;break;}', 'if(lus>=5)break;'],
  'tri-devient-veille': ['api/_lib/favoris-auto.js', "etat=encoreATrier?'tri':prochainFavori", "etat=prochainFavori"],
  'tri-sans-retour': ['api/_lib/favoris-auto.js', "etat==='tri'?Math.min(maintenant+AUTO_TRI_MS,", "etat==='tri'?Math.min(maintenant+10*AUTO_TRI_MS,"],
  'avenir-dit-veille': ['src/favorisAvance.js', "if (r.code === 'veille' && avenir > 0) r.code = 'tri';", ''],
};
if (args.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', timeout: 300000 });
    const rouge = r.status === 1 && /❌ T\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`); if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const avant = (args.find((a) => a.startsWith('--avant=')) || '').slice(8);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };

// ── La fausse base (la forme de audit-favoris-agent-famine.cjs : projections, filtres, comparer-et-échanger) ──
const U = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', UIDR = '123', NEUTRE = '00000000-0000-0000-0000-000000000000';
const H = 3600000, MIN = 60000;
function lirChemin(v, expr) { for (const p of expr.split(/->>|->/).slice(1)) v = v == null ? undefined : (/^\d+$/.test(p) && Array.isArray(v) ? v[Number(p)] : v[p]); return v; }
function contient(a, b) { if (Array.isArray(b)) return Array.isArray(a) && b.every((x) => a.some((y) => contient(y, x))); if (b && typeof b === 'object') return a && typeof a === 'object' && Object.keys(b).every((k) => contient(a[k], b[k])); return a === b; }
function filtre(row, k, v) {
  if (['select', 'limit', 'order', 'on_conflict'].includes(k)) return true;
  const champ = k === 'id' || k === 'owner' ? row[k] : lirChemin(row.data, k);
  const texte = /->>/.test(k) ? (champ == null ? null : typeof champ === 'object' ? JSON.stringify(champ) : String(champ)) : champ;
  if (v.startsWith('eq.')) return String(texte) === v.slice(3);
  if (v.startsWith('in.(')) return v.slice(4, -1).split(',').includes(String(texte));
  if (v.startsWith('like.')) return require('./_like.cjs').likeRegex(v.slice(5)).test(String(texte));
  if (v.startsWith('cs.')) return contient(champ, JSON.parse(v.slice(3)));
  if (v === 'is.null') return champ == null;
  throw new Error('filtre inconnu ' + k + '=' + v);
}
function projette(row, select) {
  if (!select) return row; const out = {};
  for (const c of select.split(',')) { const m = /^(?:([A-Za-z_]\w*):)?(.+)$/.exec(c.trim()); const alias = m[1], expr = m[2];
    if (['id', 'owner', 'data'].includes(expr)) { out[alias || expr] = row[expr]; continue; }
    let v = lirChemin(row.data, expr); if (/->>[^>]*$/.test(expr) && v != null && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias || expr.split(/->>|->/).pop()] = v === undefined ? null : v; }
  return out;
}
function faireBase() {
  const lignes = new Map(); const json = (j, status = 200) => new Response(JSON.stringify(j), { status });
  const fetch = async (url, o = {}) => {
    const u = new URL(url);
    if (!/supabase\.co$/.test(u.hostname)) throw new Error('réseau inattendu ' + u.hostname);
    if (u.pathname.endsWith('/auth/v1/user')) return json({ id: U });
    if (u.pathname.endsWith('/rpc/vrm_acces')) return json({ obligatoire: false, proprietaire: false, acces: true, lecture: true });
    if (u.pathname.endsWith('/vinted_accounts')) return json([{ owner: U, vinted_user_id: UIDR }]);
    const service = o.headers && o.headers.apikey === 'sb_secret_banc', m = o.method || 'GET', params = [...u.searchParams.entries()];
    if (m === 'GET') { let rows = [...lignes.values()].filter((r) => params.every(([k, v]) => filtre(r, k, v))); if (!service) rows = rows.filter((r) => r.owner === U); const lim = Number(u.searchParams.get('limit')) || Infinity; return json(rows.slice(0, lim).map((r) => projette(r, u.searchParams.get('select')))); }
    if (!service) return json({}, 403);
    if (m === 'POST') { const [row] = JSON.parse(o.body); const k = row.owner + '|' + row.id; if (lignes.has(k)) return json({}, 409); lignes.set(k, structuredClone(row)); return new Response(null, { status: 201 }); }
    if (m === 'PATCH') { const rows = [...lignes.values()].filter((r) => params.every(([k, v]) => filtre(r, k, v))); for (const r of rows) r.data = JSON.parse(o.body).data; return json(rows.map((r) => ({ id: r.id }))); }
    return json({}, 405);
  };
  const poser = (id, data, owner = U) => lignes.set(owner + '|' + id, { owner, id, data: structuredClone(data) });
  return { fetch, poser, lignes };
}
function monde(b, { maintenant, favoris, boite }) {
  const notif = (id, user, item, ilYa) => ({ id, user_id: user, body: 'Camille a ajouté ton article à ses favoris.', link: `/items/${item}/conversation/new?from_notification=true`, created_at: new Date(maintenant - ilYa).toISOString() });
  b.poser(`harvest_${UIDR}_notifications`, { uid: UIDR, type: 'notifications', domain: 'www.vinted.fr', payload: { notifications: favoris.map((f) => notif(...f)) } });
  b.poser(`harvest_${UIDR}_wreq_api_v2_conversations`, { uid: UIDR, method: 'POST', path: '/api/v2/conversations', body: JSON.stringify({ initiator: 'native-banc', item_id: '101', opposite_user_id: '201' }) });
  b.poser(`vrm_favoris_reglages_${UIDR}`, { version: 1, envoisActifs: false, message: '{Bonjour|Salut} {username} !', pourcentage: 10, offreMode: 'pct', offreValeur: null, arrondi: false, intervalleMinutes: 0, intervalleMaxMinutes: null });
  const items = favoris.map((f) => ({ id: f[2], is_closed: false, is_hidden: false, is_draft: false, is_reserved: false }));
  b.poser(`harvest_${UIDR}_listings`, { capturedAt: new Date(maintenant - H).toISOString(), payload: { pagination: { total_entries: items.length }, items } });
  b.poser('main', { vinted_offres_garde: { v: 1, at: maintenant - H, items: [], complet: true, manques: [], ambigus: 0 } });
  b.poser(`harvest_${UIDR}_inbox`, { capturedAt: new Date(maintenant - H).toISOString(), payload: { conversations: boite } });
}
function appelant(handler) {
  return async (action, extra = {}) => {
    let code, body; const res = { setHeader() {}, status(v) { code = v; return this; }, json(v) { body = v; return this; }, end() { return this; } };
    const corps = JSON.stringify({ action, ...extra });
    const req = { method: 'POST', query: { uid: UIDR, mode: 'favoris' }, headers: { authorization: 'Bearer banc.session.jwt', 'content-type': 'application/json' }, body: JSON.parse(corps),
      on(ev, fn) { if (ev === 'data') fn(Buffer.from(corps)); if (ev === 'end') fn(); return this; }, [Symbol.asyncIterator]: async function* () { yield Buffer.from(corps); } };
    await handler(req, res); return { code, body };
  };
}

(async () => {
  // Une COPIE de api/, src (les mutations s'y posent, jamais dans le dépôt).
  const SRC = avant ? path.resolve(avant) : RACINE;
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fav-tri-'));
  fs.cpSync(path.join(SRC, 'api'), path.join(base, 'api'), { recursive: true });
  fs.cpSync(path.join(SRC, 'src'), path.join(base, 'src'), { recursive: true });
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(base, 'package.json'));
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(base, 'node_modules'));
  process.on('exit', () => { try { fs.rmSync(base, { recursive: true, force: true }); } catch (_) {} });
  if (mut) {
    const M = MUTATIONS[mut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
    const p = path.join(base, M[0]), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(M[1])) { console.log('mutation introuvable : ' + mut); process.exit(2); }
    fs.writeFileSync(p, s.split(M[1]).join(M[2]));
  }
  const imp = (f) => import(pathToFileURL(path.join(base, f)).href);
  const ancienNow = Date.now;

  console.log('T1. La vraie route : 8 personnes déjà en conversation devant 1 favori valide');
  try {
    const { default: handler } = await imp('api/compte.js');
    const T0 = Date.parse('2026-11-02T13:00:00Z'); let horloge = T0; Date.now = () => horloge;
    const b = faireBase(); global.fetch = b.fetch; const call = appelant(handler);
    await call('auto_regler', { reglages: { actif: true, attenteMin: 10, attenteMax: 60, heureDebut: 9, heureFin: 21, jours: [1, 2, 3, 4, 5, 6, 7], parJour: 30, parHeure: 12 }, confirme: true });
    horloge = T0 + 3 * H;
    const gens = [201, 202, 203, 204, 205, 206, 207, 208];
    const favoris = gens.map((p, i) => ['c' + i, p, 101 + i, 10 * MIN + i * MIN]).concat([['ok', 209, 109, 2 * H]]);
    monde(b, { maintenant: horloge, favoris, boite: gens.map((p, i) => ({ id: 50 + i, opposite_user: { id: p } })) });
    gens.forEach((p, i) => b.poser(`harvest_${UIDR}_conv_${50 + i}`, { payload: { conversation: { id: 50 + i, opposite_user: { id: p }, transaction: { item_id: 101 + i } } } }));   // 29 déc. (« Sauter si déjà contacté pour CET article ») : la conversation est sur CET article
    const t1 = await call('auto', { extension: { disponible: true } });
    const j1 = Number(t1.body && t1.body.jusqua) - horloge;
    dit(t1.code === 200 && t1.body.etat === 'tri' && t1.body.ajoute === false, 'T1 la borne de 5 lectures a coupé le tri : l’état dit « tri », jamais « veille »', [t1.code, t1.body && t1.body.etat]);
    dit(j1 > 0 && j1 <= 30000, 'T1 le prochain tour revient dans 30 s au plus (pas 2 à 5 min)', j1);
    const etats = [t1.body.etat];
    for (let k = 0; k < 4 && !etats.includes('pret'); k++) { horloge += 30000; const t = await call('auto', { extension: { disponible: true } }); etats.push(t.body.ajoute ? 'pret' : t.body.etat); }
    dit(etats.includes('pret') && etats.indexOf('pret') <= 2, 'T1 puis le favori valide est posé (au 2ᵉ ou 3ᵉ tour, 30 s après)', etats);
  } catch (e) { dit(false, 'T1 exception', e && e.stack); } finally { Date.now = ancienNow; }

  console.log('T2. Le vrai background.js mène le tri sur la vraie règle');
  try {
    const F = await imp('api/_lib/favoris-file.js'), A = await imp('api/_lib/favoris-auto.js'), FA = await imp('src/favorisAuto.js');
    const O = 'proprio-banc', UID = '111', T0 = Date.parse('2026-12-28T15:00:00Z'); let NOW = T0;
    let d = A.reglerAuto(null, { owner: O, reglages: { ...FA.AUTO_DEFAUT, actif: true, heureDebut: 0, heureFin: 24, jours: [1, 2, 3, 4, 5, 6, 7] }, confirme: true, maintenant: T0 - 24 * H }).data;
    // 12 personnes déjà en conversation (les plus récentes), 3 favoris valides derrière. La boîte se lit 5 par tour (la borne de la route).
    const lignes = [...Array(15)].map((_, i) => ({ id: 'n' + i, nom: 'acheteur' + i, date: new Date(T0 - (i + 1) * MIN).toISOString() }));
    const enConv = new Set(lignes.slice(0, 12).map((l) => l.id));
    const cible = (id) => ({ notificationId: id, itemId: String(5000 + Number(id.slice(1))), recipientId: String(7000 + Number(id.slice(1))), initiator: 'want_it' });
    const prends = (r) => { if (r && r.data) d = r.data; return r; };
    let n = 0; const uuid = () => '00000000-0000-4000-8000-' + String(++n).padStart(12, '0');
    const tours = [];
    const serveur = {
      lire: () => ({ vue: F.vueFile(d, O) }),
      auto: () => {
        F.expirerBail(d, NOW); A.rendreAutoAncien(d, O, NOW);
        const e = A.etatAuto(d, O, NOW);
        if (e.etat !== 'libre') return { etat: e.etat, jusqua: e.jusqua || null, ajoute: false, vue: F.vueFile(d, O) };
        const tri = A.trierFavorisAuto({ lignes, d, owner: O, maintenant: NOW, resoudre: cible });
        // La borne de la route : 5 conversations lues par tour ; une personne en conversation est un saut définitif.
        let lus = 0, choisi = null, encoreATrier = false; const sauts = [];
        for (const pr of tri.prets) { if (!enConv.has(pr.l.id)) { choisi = pr; break; } if (lus >= 5) { encoreATrier = true; break; } lus++; sauts.push({ l: pr.l, cible: pr.cible, raison: 'conversation_existante' }); }
        const r = prends(A.ajouterAuto(d, { owner: O, maintenant: NOW, choisi, sauts: [...tri.sauts, ...sauts], message: 'Bonjour {username}', offre: null, prochainFavori: tri.prochainFavori, prochaineLigne: tri.prochaineLigne, extension: { disponible: true }, encoreATrier }));
        tours.push({ at: NOW, etat: r.valeur.ajoute ? 'pret' : r.valeur.etat }); return r.valeur;
      },
      suivant: () => prends(F.reserverFile(d, { owner: O, maintenant: NOW, jeton: uuid(), suivi: uuid(), exclus: new Set() })).valeur,
      terminer: (x) => { prends(F.consommerFile(d, { owner: O, jeton: x.jeton, maintenant: NOW })); return { vue: prends(F.terminerFile(d, { owner: O, jeton: x.jeton, resultat: 'envoye', maintenant: NOW, ecrits: 2 })).valeur }; },
    };
    const f = faireFond({ src: cheminSource(), connecte: UID });
    const C = f.ctx, envois = [];
    C.horsLigne = () => false; C.lireEtatFavorisCarte = async () => null; C.compteOngletPourAuto = async () => UID;
    C.attenteAvantFavori = async () => ({ ms: 0 }); C.clocheAgentSiDue = async () => ({ etat: 'pas_due' });
    C.apiFavorisCarte = async (uid, quoi, extra) => { const h = serveur[quoi || 'lire']; if (!h) return { ok: true, json: {} }; try { return { ok: true, json: Object.assign({ serveur: NOW }, h(extra || {})) }; } catch (e) { return { ok: false, status: 400, json: { message: String(e && e.message) } }; } };
    C.executerPourAppCoeur = async (x) => { envois.push({ id: String(x.body.notificationId), at: NOW }); return { ok: true, data: { json: { resultat: 'envoye' } } }; };
    for (NOW = T0; NOW < T0 + 20 * MIN; NOW += 1000) await C.piloteFavorisTick(NOW);
    const triTours = tours.filter((t) => t.etat === 'tri');
    const ecartsTri = tours.slice(1).map((t, i) => [tours[i].etat, t.at - tours[i].at]).filter(([e]) => e === 'tri').map(([, ms]) => ms);
    if (process.env.DEBUG) console.log(JSON.stringify({ tours: tours.map((t) => [t.etat, (t.at - T0) / 1000]), envois: envois.map((x) => [x.id, (x.at - T0) / 1000]) }));
    dit(triTours.length >= 2, `T2 la boîte lue 5 par tour : l’agent voit l’état « tri » (${triTours.length} tour(s))`, tours.map((t) => t.etat));
    dit(ecartsTri.length >= 2 && ecartsTri.every((ms) => ms <= 31000), 'T2 après un tour « tri », l’agent revient dans 30 s (jamais 2 à 5 min)', ecartsTri);
    dit(envois[0] && envois[0].at - T0 < 3 * MIN && envois[0].id === 'n12', 'T2 le premier message part en moins de 3 min, au premier favori valide', envois[0] && [envois[0].id, (envois[0].at - T0) / 1000]);
    dit(envois.length === 3 && envois.slice(1).every((x, i) => x.at - envois[i].at >= FA.AUTO_ECART_MS[0]), 'T2 les 3 valides partent, jamais deux à moins de 1 min (l’écart du mode auto ne bouge pas)', envois.map((x) => [x.id, (x.at - T0) / 1000]));
  } catch (e) { dit(false, 'T2 exception', e && e.stack); }

  console.log('T3. La ligne « est-ce que ça part ? »');
  try {
    const AV = await imp('src/favorisAvance.js'), T = Date.parse('2026-12-28T15:00:00Z');
    const v = AV.favorisAvance({ actif: true, avenir: 40, dernier: { etat: 'veille', at: T - 10000 } }, T);
    const v0 = AV.favorisAvance({ actif: true, avenir: 0, dernier: { etat: 'veille', at: T - 10000 } }, T);
    const vt = AV.favorisAvance({ actif: true, avenir: 40, dernier: { etat: 'tri', at: T - 10000, jusqua: T + 20000 } }, T);
    dit(v.code === 'tri' && v0.code === 'veille' && vt.code === 'tri', 'T3 40 favoris à examiner : « je vérifie les nouveaux favoris », jamais « rien à envoyer » (0 à examiner : « rien à envoyer »)', [v.code, v0.code, vt.code]);
  } catch (e) { dit(false, 'T3 exception', e && e.stack); }

  console.log(ko ? `❌ audit-favoris-tri-fond : ${ko} rouge(s)` : `✅ audit-favoris-tri-fond : ${ok} vert(s), 0 rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
