// ════════════════════════════════════════════════════════════════════════════
//  « FAIS EN SORTE QUE L'ENVOI AUTOMATIQUE SOIT MIEUX » (Julien, 8 déc., ext. 5.583)
//
//  Le VRAI background.js (scripts/_fond-vm.cjs) branché sur la VRAIE file du serveur (api/_lib/favoris-file.js) et un faux
//  Vinted (rien de réel : comptes, pseudos, n° inventés). UNE série de 20 personnes, jouée de bout en bout, avec :
//    · un 429 de Vinted sur le message de la 5e personne ;
//    · l'onglet Vinted rechargé (déchargé puis rendu) avant la 9e ;
//    · une étape pas prête (la page refuse l'injection une fois) à la 13e ;
//    · une personne déjà contactée AVANT la série (registre par identité article + acheteur) ;
//    · un doublon (deux notifications pour le même article et la même personne).
//  On juge ce qui PART (les `POST …/replies` vus par le faux Vinted) et ce que la fenêtre lit (`vrmFavorisCarte`,
//  `vrmActionEnCours`) — jamais un libellé :
//    S1. chaque personne à contacter reçoit UN message, jamais deux (le doublon et la personne déjà contactée : aucun) ;
//    S2. le 429 : rien ne part pendant la pause, la série reprend SEULE après, la 5e personne est servie ;
//    S3. l'onglet rechargé / l'étape pas prête : la série continue seule, sans « Reprendre » ;
//    S4. la série finit « fini » (pas « interrompu ») et la fenêtre compte 19 envoyés, 1 déjà contacté, 0 à vérifier ;
//    S5. jamais deux messages en même temps (une requête à la fois) et le rythme de la file est respecté (aucun envoi avant
//        `prochain`) ;
//    S6. « En direct » : la personne en cours, le reste et l'heure de fin estimée sont publiés pendant la série.
//  §6.1 : `SRC=<background.js d'avant>` ⇒ rouge. `--prouve` : chaque mutation ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const SRC0 = process.env.SRC || path.join(RACINE, 'vinted-sync-extension', 'background.js');
const UID = '424242', OWNER = 'owner-banc';
const MUTATIONS = {
  // le 429 sur le message redevient un refus sans « rien parti » (la personne n'est jamais reprise)
  frein: ["  if (r.pause || freinMsg) return { resultat: 'refuse', status: r.status || 0, raison: r.robot ? 'vinted_robot' : 'pause_vinted', ...(!r.robot && !offreDeja ? { aucunEnvoi: true } : {}) };", "  if (r.pause) return { resultat: 'refuse', raison: r.robot ? 'vinted_robot' : 'pause_vinted' };"],
  // la fenêtre ne montre plus que les 15 premiers
  lignes: ["const items = Array.isArray(st && st.items) ? st.items.slice(0, FAVORIS_CARTE_MAX * 2) : [];", "const items = Array.isArray(st && st.items) ? st.items.slice(0, FAVORIS_CARTE_MAX) : [];"],
  // le doublon écarté par VRM redevient « En attente »
  ecartes: ["if (!j && x.n && Array.isArray(st.ecartes) && st.ecartes.includes(String(x.n))) return", "if (false) return"],
  // le reste n'est plus publié
  reste: ["await poserAction({ ...(lignes ? { lignes } : {}), reste: resteF,", "await poserAction({ ...(lignes ? { lignes } : {}),"],
  // l'heure d'envoi n'est plus portée
  heureEnvoi: ["...(etat === 'envoye' && j && Number(j[4]) > 0 ? { at: Number(j[4]) } : {})", "...({})"],
  // l'estimation ignore SA cadence par heure
  heure: ["const tranches = Math.floor((n - 1) / h);", "const tranches = 0;"],
};
const args = process.argv.slice(2);
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) { let rouge = false; try { execFileSync(process.execPath, ['--max-old-space-size=2500', __filename, '--mutation=' + m], { stdio: 'pipe', timeout: 900000 }); } catch (e) { rouge = e.status === 1; } console.log(`${rouge ? '✅' : '❌'} mutation ${m} ${rouge ? '⇒ rouge' : 'passe ENCORE (contrôle aveugle)'}`); if (!rouge) rates++; }
  process.exit(rates ? 1 : 0);
}
let SRC = SRC0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) { const [a, b] = MUTATIONS[mut]; const s = fs.readFileSync(SRC0, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); } SRC = path.join(os.tmpdir(), `bg-serie20-${mut}-${process.pid}.js`); fs.writeFileSync(SRC, s.replace(a, b)); process.on('exit', () => { try { fs.unlinkSync(SRC); } catch (_) {} }); }
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 700) : ''}`); } };

// 20 personnes n0…n19 ; n20 = DOUBLON de n17 (même article, même personne) ; n15 déjà contactée avant la série.
// L'horloge du banc : `avancerHorloge` fait passer le temps pour le code (vm) et pour la file du serveur (node).
let decalage = 0; { const n0 = Date.now; Date.now = () => n0() + decalage; }
const N = 20, DOUBLON = 'n19', DEJA = 'n15';
const cible = (id) => { const i = Number(String(id).slice(1)); const k = id === DOUBLON ? 17 : i; return { itemId: String(9000 + k), recipientId: String(7000 + k), notificationId: String(id), initiator: 'favourite' }; };
async function serveur() {
  const F = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'favoris-file.js')).href);
  const P = await import(pathToFileURL(path.join(RACINE, 'src', 'favorisProgression.js')).href);
  let d = null, n = 0;
  const jeton = () => { n++; return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`; };
  const s = { d: () => d, terminer: [], prochains: [] };
  s.vrm = async (req) => {
    if (req.mode !== 'favoris') return { status: 404, body: {} };
    const now = Date.now(), c = req.corps || {};
    const carte = (v) => ({ total: v.jobs.length, envoyes: v.jobs.filter((j) => j.etat === 'envoye').length, active: v.active });
    try {
      if (req.methode === 'GET') { const v = F.vueFile(F.initialiserFile(d), OWNER); return { status: 200, body: { ok: true, uid: UID, vue: v, carte: carte(v), serveur: now } }; }
      let r;
      if (c.action === 'lancer') { r = F.lancerFile(d, { owner: OWNER, targets: (c.selection || []).map(cible), message: 'Bonjour {pseudo} !', intervalleMinutes: 0, maintenant: now, lot: 'lot1' }); d = r.data; const v = r.valeur; return { status: 200, body: { ok: true, uid: UID, vue: v, carte: carte(v), serveur: now } }; }
      if (c.action === 'suivant') r = F.reserverFile(d, { owner: OWNER, maintenant: now, jeton: jeton(), suivi: 's' });
      else if (c.action === 'consommer') r = F.consommerFile(d, { owner: OWNER, jeton: c.jeton, maintenant: now });
      else if (c.action === 'verifier') r = F.verifierReservation(d, { owner: OWNER, jeton: c.jeton, maintenant: now });
      else if (c.action === 'terminer') { const t = P.traduireResultatFavori(c.brut); s.terminer.push(Object.assign({ jeton: c.jeton }, t)); r = F.terminerFile(d, { owner: OWNER, jeton: c.jeton, resultat: t.resultat, raison: t.raison, maintenant: now, ecrits: Number.isInteger(t.ecrits) ? t.ecrits : null, apresMs: t.apresMs, etape: t.etape || null, cause: t.cause || null, aucunEnvoi: t.aucunEnvoi === true }); }   // les MÊMES champs que la vraie route (api/_lib/favoris.js)
      else if (c.action === 'arreter') r = F.arreterFile(d, OWNER);
      else return { status: 400, body: { message: 'inconnu' } };
      if (r.data) d = r.data;
      const v = ['suivant', 'consommer', 'verifier'].includes(c.action) ? r.valeur.vue : r.valeur;
      const corps = ['suivant', 'consommer', 'verifier'].includes(c.action) ? r.valeur : { vue: r.valeur };
      return { status: 200, body: Object.assign({ ok: true, uid: UID, serveur: now }, corps, v && v.jobs ? { carte: carte(v) } : {}) };
    } catch (e) { return { status: e.status || 503, body: { message: String(e.message) } }; }
  };
  return s;
}
const conv = (i) => ({ id: 3000 + i, opposite_user: { id: 7000 + i, login: 'acheteuse_' + i }, transaction: { id: 5000 + i, item_id: 9000 + i, item_title: 'Nike Air Max 90 ' + (40 + i) }, allow_reply: true, messages: [] });
(async () => {
  const sv = await serveur();
  const onglets = [{ id: 7, url: 'https://www.vinted.fr/inbox', status: 'complete', active: true, windowId: 1 }];
  const evts = { e429: 0, enVol: 0, maxVol: 0, avantProchain: 0 };
  let repliques = [];   // { conv, t }
  let pauseVue = false;
  function vinted(req) {
    if (req.methode === 'GET' && /\/inbox-notifications\/v1\/notifications$/.test(req.chemin)) return { status: 200, body: { notifications: Array.from({ length: N + 1 }, (_, i) => ({ id: 'n' + i, entry_type: 20 })) } };
    if (req.methode === 'POST' && /\/api\/v2\/conversations$/.test(req.chemin)) { let b = {}; try { b = JSON.parse(req.corps || '{}'); } catch (_) {} return { status: 200, body: { code: 0, conversation: conv(Number(b.item_id) - 9000) } }; }
    const mc = /\/api\/v2\/conversations\/(\d+)$/.exec(req.chemin); if (req.methode === 'GET' && mc) { const i = Number(mc[1]) - 3000; const msgs = repliques.filter((r) => r.conv === 3000 + i).map((r, k) => ({ id: 880000 + i * 10 + k, entity_type: 'message', entity: { body: r.texte, user_id: Number(UID) } })); return { status: 200, body: { conversation: Object.assign(conv(i), { messages: msgs }) } }; }
    const mt = /\/api\/v2\/transactions\/(\d+)$/.exec(req.chemin); if (req.methode === 'GET' && mt) { const i = Number(mt[1]) - 5000; return { status: 200, body: { transaction: { id: 5000 + i, item_id: 9000 + i, item: { id: 9000 + i, price: { amount: '50.0', currency_code: 'EUR' } } } } }; }
    if (req.methode === 'POST' && /\/offers$/.test(req.chemin)) return { status: 200, body: { code: 0 } };
    const mr = /\/conversations\/(\d+)\/replies$/.exec(req.chemin);
    if (req.methode === 'POST' && mr) {
      const c = Number(mr[1]);
      // 429 sur le message de la 5e personne (n4), une fois.
      if (c === 3004 && !evts.e429) { evts.e429++; return { status: 429, body: { code: 106, message: 'Too many requests' } }; }
      let b = {}; try { b = JSON.parse(req.corps || '{}'); } catch (_) {}
      repliques.push({ conv: c, t: Date.now(), texte: String((b.reply && b.reply.body) || b.body || '') });
      return { status: 200, body: { code: 0, reply: { id: 990000 + repliques.length } } };
    }
    return { status: 404, body: {} };
  }
  const store = {
    __commeBleamDefaut: true,
    // n15 contactée AVANT la série (registre par identité article:acheteur)
    vrmFavorisFaits: { [UID]: { '9015:7015': { m: Date.now() - 86400000 } } },
  };
  const lignes = { main: { vinted_annonce_numeros: {} } };
  const f = faireFond({ src: SRC, connecte: UID, comptes: [{ vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' }], store, lignes, vrm: sv.vrm, vinted, onglets, ongletsVrais: true });
  f.ctx.notifierApp = async () => {};
  f.ctx.__vrmPausesVues = [];
  f.ctx.__decalage = 0;
  require('vm').runInContext('Date.now = ((n) => () => n() + (globalThis.__decalage || 0))(Date.now);', f.ctx);
  const avancerHorloge = (ms) => { decalage += ms; f.ctx.__decalage = decalage; };
  // Le registre de CE banc sous la forme réelle : on la relit depuis le code (clé du registre).
  const sender = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' } };
  const ids = Array.from({ length: N }, (_, i) => 'n' + i);
  const lancer = (sel) => { f.store.vrmFavorisApercu = { [UID]: { at: Date.now(), cochables: ids, etat: 'pret' } }; return f.ctx.favorisCarte({ quoi: 'lancer', uid: UID, confirme: true, selection: sel, reglages: { version: 1 }, items: sel.map((id) => ({ itemId: cible(id).itemId, notificationId: id })) }, sender); };
  // Une série de 20 : la sélection prend 15 favoris (le maximum d'un « Envoyer »), puis 5 de plus pendant l'envoi (« ajout »).
  const r0 = await lancer(ids.slice(0, 15));
  dit(r0 && r0.ok === true, 'la série est lancée (15 favoris)', JSON.stringify(r0 && { ok: r0.ok, code: r0.code, raison: r0.raison }));
  let ajoute = false;
  // Le temps du banc : le rythme de la file est avancé à « maintenant » (S5 vérifie qu'aucun envoi n'a lieu AVANT).
  const avancer = () => { const d = sv.d(); (function z(o) { if (!o || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (/^prochain/.test(k) && typeof o[k] === 'number') o[k] = 0; else z(o[k]); } })(d); };
  let direct = [];
  let decharge = false, pasPret = false, plafondVu = false, plafondDit = false;
  for (let tour = 0; tour < 120; tour++) {
    const st = f.store.vrmFavorisCarte || {};
    if (!ajoute && repliques.length >= 3) { ajoute = true; const r1 = await lancer(ids.slice(15)); dit(r1 && r1.ok === true, 'les 5 derniers favoris (dont un doublon et une personne déjà contactée) rejoignent la série en cours', JSON.stringify(r1 && { ok: r1.ok, code: r1.code, raison: r1.raison })); }
    if (!st.actif) break;
    // l'onglet rechargé avant la 9e personne : déchargé le temps d'un tour, puis rendu
    if (!decharge && repliques.length === 8) { decharge = true; onglets[0].discarded = true; onglets[0].status = 'unloaded'; { const n0 = repliques.length; await f.ctx.tickFavorisCarte(); evts.dechargeRien = repliques.length === n0; } onglets[0].discarded = false; onglets[0].status = 'complete'; }
    // une étape pas prête à la 13e : la page refuse l'injection UNE fois
    if (!pasPret && repliques.length === 12) { pasPret = true; const ex = f.ctx.chrome.scripting.executeScript; f.ctx.chrome.scripting.executeScript = async (o) => { if (!evts.pasPretVu) { evts.pasPretVu = true; f.ctx.chrome.scripting.executeScript = ex; throw new Error('Frame with ID 0 is showing error page'); } return ex(o); }; }
    // la pause 429 : finie au tour suivant (le banc avance l'horloge de la pause, pas celle du code)
    if (f.store.vrmPauseVinted && Number(f.store.vrmPauseVinted.jusqua) > Date.now()) {
      pauseVue = true; const n0 = repliques.length; await f.ctx.tickFavorisCarte();
      dit(repliques.length === n0, `S2 · pendant la pause de Vinted (tour ${tour}) : rien ne part`, repliques.length - n0);
      f.store.vrmPauseVinted.jusqua = Date.now() - 1000;
    }
    // Le plafond de l'heure atteint (50 actions/h par défaut, inchangé) : une heure passe — les gestes notés vieillissent d'une heure.
    if (['heure', 'jour', 'sorte'].includes(st.quoi)) {
      plafondVu = true;
      const n0 = repliques.length; await f.ctx.tickFavorisCarte();
      dit(repliques.length === n0 || !plafondDit, `S5 · plafond de l'heure atteint : rien ne part tant qu'il tient`, repliques.length - n0); plafondDit = true;
      // Une heure passe (l'horloge du code ET du serveur avancent d'une heure ; rien d'autre ne bouge).
      avancerHorloge(3700000);
    }
    avancer();
    const n0 = repliques.length;
    await f.ctx.tickFavorisCarte();
    if (process.env.TRACE) { const s2 = f.store.vrmFavorisCarte || {}; console.log('tour', tour, 'rep', repliques.length, 'att', s2.attente, 'quoi', s2.quoi, 'proch', s2.prochain ? s2.prochain - Date.now() : null, 'fin', JSON.stringify(s2.fin || null).slice(0, 200)); }
    const a = f.store.vrmActionEnCours; if (a) direct.push(JSON.parse(JSON.stringify(a)));
  }
  const st = f.store.vrmFavorisCarte || {};
  const parConv = {}; for (const r of repliques) parConv[r.conv] = (parConv[r.conv] || 0) + 1;
  const attendues = Array.from({ length: N - 1 }, (_, i) => 3000 + i).filter((c) => c !== 3015);
  if (process.env.TRACE) { console.log(JSON.stringify(sv.terminer.filter((t) => t.resultat !== 'envoye'))); console.log(JSON.stringify((f.store.vrmDiagRecents || []).map((x) => x.k))); console.log(JSON.stringify(f.j.vinted.slice(0, 40).map((v) => v.methode + ' ' + v.chemin + ' ' + (v.status || '')))); }
  console.log('\nS1. Chaque personne une fois');
  dit(attendues.every((c) => parConv[c] === 1), 'S1 · les 18 personnes à contacter ont reçu UN message chacune', JSON.stringify({ manquent: attendues.filter((c) => !parConv[c]), parConv }));
  dit(!Object.values(parConv).some((k) => k > 1), 'S1 · jamais deux messages à la même personne (le doublon n19 = n17 : un seul)', JSON.stringify(parConv));
  dit(!parConv[3015], 'S1 · la personne déjà contactée avant la série : aucun message', JSON.stringify(parConv[3015]));
  console.log('\nS2. Le 429');
  dit(evts.e429 === 1 && pauseVue, 'S2 · le 429 a posé la pause de Vinted', JSON.stringify({ e429: evts.e429, pauseVue }));
  dit(parConv[3004] === 1, 'S2 · la 5e personne (refusée par le 429, rien parti) est servie après la pause', JSON.stringify(parConv[3004]));
  console.log('\nS3/S4. La série finit seule');
  dit(st.actif === false && st.fin && st.fin.raison === 'fini', 'S4 · la série finit « fini », jamais « interrompu », sans aucun « Reprendre »', JSON.stringify({ actif: st.actif, fin: st.fin, attente: st.attente }));
  if (process.env.TRACE) { const a = direct[6] || {}; console.log('DIRECT', JSON.stringify(Object.assign({}, a, { lignes: (a.lignes || []).length }))); console.log('FIN', JSON.stringify(Object.assign({}, f.store.vrmActionEnCours, { lignes: (f.store.vrmActionEnCours.lignes || []).map((l) => l.id + ':' + l.etat).join(' ') }))); }
  const lignesW = ((f.store.vrmActionEnCours || {}).lignes) || [];
  const RAISONS_DEJA = ['conversation_deja_contactee', 'conversation_existante'];   // = vrm-action.js dejaFav
  const cW = { envoye: 0, deja: 0, verifier: 0, pas: 0, attente: 0 };
  for (const l of lignesW) { if (l.etat === 'envoye') cW.envoye++; else if ((l.etat === 'saute' || l.etat === 'pas') && RAISONS_DEJA.includes(String(l.r || ''))) cW.deja++; else if (l.etat === 'verifier') cW.verifier++; else if (l.etat === 'pas') cW.pas++; else cW.attente++; }
  dit(lignesW.length === N, 'S4 · la fenêtre montre les 20 favoris de la série (les 5 ajoutés compris)', lignesW.length);
  dit(cW.envoye === 18 && cW.deja === 2 && cW.verifier === 0 && cW.pas === 0 && cW.attente === 0, 'S4 · la fenêtre compte 18 Envoyé · 2 Déjà contacté (la personne d’avant, le doublon) · 0 à vérifier · 0 pas parti · 0 en attente', JSON.stringify({ cW, lignes: lignesW.map((l) => l.id + ':' + l.etat + (l.r ? '/' + l.r : '')).join(' ') }));
  dit(lignesW.filter((l) => l.etat === 'envoye').every((l) => Number(l.at) > 0), 'S4 · chaque « Envoyé » porte son heure (lue chez VRM)', JSON.stringify(lignesW.filter((l) => l.etat === 'envoye' && !l.at).map((l) => l.id)));
  const jobs = Array.isArray(st.jobs) ? st.jobs : [];
  const compte = (e) => jobs.filter((j) => j[1] === e).length;
  dit(compte('incertain') + compte('verifier') === 0, 'S4 · aucun « à vérifier » (chaque envoi relu)', JSON.stringify(jobs.filter((j) => /incertain|verifier/.test(j.etat))));
  dit(decharge && evts.dechargeRien === true, 'S3 · l’onglet déchargé : rien ne part pendant, la série continue seule après (sans « Reprendre »)', JSON.stringify(evts));
  dit(evts.pasPretVu === true, 'S3 · l’étape pas prête (la page refuse une injection) a bien eu lieu, et la série a continué', JSON.stringify(evts));
  dit(!sv.terminer.some((t) => t.resultat === 'echec' && !/conversation_deja_contactee|deja/.test(String(t.raison))), 'S3 · aucune personne perdue en « pas parti » par l’onglet rechargé ou l’étape pas prête', JSON.stringify(sv.terminer.filter((t) => t.resultat !== 'envoye')));
  console.log('\nS6. En direct');
  const avecReste = direct.filter((a) => a && a.actif && Number.isFinite(Number(a.reste)) && Number(a.finEstimee) > Date.now() - 5000);
  dit(avecReste.length > 0 && avecReste.every((a) => Number(a.reste) === Number(a.total) - Number(a.fait) - Number(a.pas)), 'S6 · « En direct » publie le reste (sélection − fini) et l’heure de fin estimée', JSON.stringify(direct.slice(-1)[0] || null).slice(0, 400));
  dit(direct.some((a) => a && a.actif && a.item && a.item.id), 'S6 · « En direct » publie la personne en cours (son article)', '');
  { const e = f.ctx.estimerFinSerie; const t = 1e12;
    dit(typeof e === 'function' && e({ reste: 0, maintenant: t }) === null && e({ reste: 1, maintenant: t, pauseMin: 20, pauseMax: 60 }) === t + 15000 && e({ reste: 3, maintenant: t, pauseMin: 20, pauseMax: 60, parHeure: 15 }) === t + 2 * 55000 + 15000 && e({ reste: 16, maintenant: t, pauseMin: 20, pauseMax: 60, parHeure: 15 }) > t + 3600000, 'S6 · l’heure de fin : SON écart moyen + le temps d’un favori, une heure de plus au-delà de SA cadence par heure', ''); }
  console.log(ko ? `\n❌ série de 20 : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ série de 20 : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
