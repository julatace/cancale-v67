#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  31 déc. (Julien, 5.822.x, l'automatique ALLUMÉ : « dernier tour 11:54, prochain vers 12:57, 0 envoyé… reprend seul à 13:48,
//  je sais pas pourquoi » ; « énormément de favoris depuis hier ») — LES MESSAGES AUX FAVORIS REPARTENT SEULS, ET DISENT POURQUOI.
//  Mesuré dans la vraie base (lecture seule, 31 déc. 11:57 UTC) : 30 messages automatiques partis le 30 déc. entre 13:48 et 18:04
//  (heure de Paris), réglage `parJour: 30` ⇒ le SERVEUR de `main` (limite par 24 h glissantes, `limiteJourAuto` = parJour) répondait
//  `quota_jour` jusqu'à 13:48 le 31 ; le panneau disait « Dernier tour à 11:54 : tour fini » (aucune raison pour `quota_jour`).
//  Ce que l'audit EXÉCUTE (le vrai code ; tout est inventé, le dépôt est public) :
//   R1 ses chiffres : 30 envois hier 13:48 → 18:04, maintenant 11:54 ⇒ le serveur rend « libre » (plus de limite par 24 h, sa décision du 29 déc.)
//   R2 le 16ᵉ de l'heure attend : 15 partis en 50 min ⇒ `quota_heure`, limite 15, reprise à l'heure exacte ; le panneau le DIT avec l'heure
//   R3 un membre exclu (numéro OU pseudo tapé) n'est jamais écrit
//   R4 chaque favori une fois : un couple article·personne déjà envoyé n'est plus jamais prêt
//   R5 l'attente avant un nouveau favori : 20 à 60 s, au hasard ; la pause entre deux messages jamais deux fois la même
//   R6 aucun onglet vinted.fr ⇒ le vrai `piloteFavorisTick` n'envoie rien et range la raison « onglet » ; le panneau dit « Ouvre vinted.fr »
//   R7 CHAQUE état que le fond ou le serveur peut rendre a SA raison en mots (jamais « tour fini », jamais un code brut)
//   R9 l'état en direct de l'agent (`vrmFavorisDirect`) pour la pastille du haut du panneau
//   R8 ses mots : « En pause · Limite de 30 messages sur 24 h. · Prochain message à 13:48 » quand la limite est là
//  `--racine <arbre>` : le code d'un autre arbre (preuve sur l'avant, §6.1) ; `--mutation=nom` ; `--prouve`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process'), vm = require('vm');
const iR = process.argv.indexOf('--racine');
let RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
const MUTATIONS = {
  'limite-jour': ['src/favorisAuto.js', 'export function limiteJourAuto(reglages) {\n  return Infinity;', 'export function limiteJourAuto(reglages) {\n  return Number(reglages?.parJour) || 0;'],
  'heure-16': ['api/_lib/favoris-auto.js', 'if(envH.length>=limH)return', 'if(envH.length>limH)return'],
  'exclu-ignore': ['api/_lib/ebay-crm-regle.js', '  if (idLu && s.has(m)) return true;', ''],
  'raison-jour': ['vinted-sync-extension/vrm-fav-auto.js', "quota_jour: ['pause', 'fz_r_quota_jour'], ", ''],
  'raison-onglet': ['vinted-sync-extension/vrm-fav-auto.js', "onglet: ['arret', 'fz_r_onglet'], ", ''],
  'reprise-muette': ['vinted-sync-extension/vrm-fav-auto.js', "const quand = s.jusqua ? T('fz_reprend', { h: hm(s.jusqua) }) :", "const quand = s.jusqua ? '' :"],
  'onglet-ignore': ['vinted-sync-extension/background.js', '    const uid = await compteOngletPourAuto();\n    if (!uid) {', '    const uid = (await compteOngletPourAuto()) || \'111\';\n    if (!uid) {'],
};
const argMut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) { const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', maxBuffer: 1 << 26 }); const rouge = r.status === 1 && /❌ R\d/.test(r.stdout || ''); console.log(`${rouge ? '✅' : '❌'} mutation ${m} : ${rouge ? 'rouge' : 'reste verte'}`); if (!rouge) rate++; }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'favauto-'));
  for (const d of ['src', 'api', 'vinted-sync-extension']) cp.execSync(`cp -r ${JSON.stringify(path.join(RACINE, d))} ${JSON.stringify(dest)}/`);
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dest, 'node_modules')); } catch (_) {}
  fs.writeFileSync(path.join(dest, 'package.json'), fs.readFileSync(path.join(RACINE, 'package.json')));
  const f = path.join(dest, M[0]), s = fs.readFileSync(f, 'utf8'); if (!s.includes(M[1])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  fs.writeFileSync(f, s.split(M[1]).join(M[2])); RACINE = dest;
  process.on('exit', () => { try { fs.rmSync(dest, { recursive: true, force: true }); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const MIN = 60000, H = 3600000;
// Une heure de Paris en ms (31 déc. 2026 : UTC+1).
const paris = (j, h, m) => Date.UTC(2026, 11, j, h - 1, m, 0);
// Le panneau : vrm-fav-auto.js chargé avec un VRM_UI minimal (les mots en français).
function panneau() {
  const f = path.join(RACINE, 'vinted-sync-extension', 'vrm-fav-auto.js');
  if (!fs.existsSync(f)) return null;
  const MOTS = {};
  const U = { MOTS, langue: () => 'fr', esc: (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    T: (k, x) => String((MOTS[k] && MOTS[k].fr) || k).replace(/\{(\w+)\}/g, (_, n) => (x && x[n] != null ? x[n] : '')) };
  const ctx = vm.createContext({ globalThis: null, VRM_UI: U, Date, Number, String, Object, Array, Math, Map, setTimeout, clearTimeout, document: { createElement: () => ({ setAttribute() {} }) } });
  ctx.globalThis = ctx;
  vm.runInContext(fs.readFileSync(f, 'utf8'), ctx);
  return ctx.VRM_FAVAUTO || null;
}
(async () => {
  const imp = (p) => import(path.join(RACINE, p));
  const A = await imp('api/_lib/favoris-auto.js'), F = await imp('api/_lib/favoris-file.js'), S = await imp('src/favorisAuto.js'), C = await imp('api/_lib/ebay-crm-regle.js');
  const VF = panneau();
  const OWNER = '00000000-0000-4000-8000-000000000001';
  const file = (reglages, envois, extra) => ({ version: 1, tentatives: [], enCours: null, groupes: { [OWNER]: { jobs: [], active: false, prochain: 0, auto: { reglages: S.validerAutoFavoris(Object.assign({ actif: true }, reglages)), allumeLe: paris(20, 9, 0), journal: [] } } }, autoEnvois: envois, prochainGlobal: Math.max(0, ...envois) + 100000, ...(extra || {}) });

  // R1 — ses chiffres
  {
    const debut = paris(30, 13, 48), fin = paris(30, 18, 4);
    const envois = Array.from({ length: 30 }, (_, i) => Math.round(debut + (fin - debut) * i / 29));
    const t = paris(31, 11, 54);
    const e = A.etatAuto(file({ parJour: 30, parHeure: 10, heureChoisie: true }, envois), OWNER, t);
    dit(e.etat === 'libre', `R1 ses chiffres (30 envois hier 13:48 → 18:04, réglage 30/jour, 10/h, maintenant 11:54) ⇒ le serveur rend « libre », pas « ${e.etat} »`, JSON.stringify(e));
  }
  // R2 — le 16ᵉ de l'heure
  {
    const t = paris(31, 12, 0), envois = Array.from({ length: 15 }, (_, i) => t - 50 * MIN + i * 3 * MIN);
    const e = A.etatAuto(file({}, envois), OWNER, t);
    dit(e.etat === 'quota_heure' && e.limite === 15 && e.jusqua === envois[0] + H, `R2 15 partis en 50 min ⇒ le 16ᵉ attend : « quota_heure », limite 15, reprise à ${new Date(e.jusqua || 0).toISOString().slice(11, 16)} UTC`, JSON.stringify(e));
    const e14 = A.etatAuto(file({}, envois.slice(1)), OWNER, t);
    dit(e14.etat !== 'quota_heure', 'R2 … 14 partis : le 15ᵉ part (la limite est 15, pas 14)', JSON.stringify(e14));
    const s = VF ? VF.etat({ actif: true, dernier: { etat: e.etat, at: t, jusqua: e.jusqua, limite: e.limite } }, t) : null;
    dit(s && s.genre === 'pause' && s.cle === 'fz_r_quota_heure' && s.jusqua === e.jusqua && s.n === 15, 'R2 … le panneau le dit : « En pause », « Limite de 15 messages cette heure », l’heure de reprise', JSON.stringify(s));
  }
  // R3 — exclus
  {
    const t = paris(31, 12, 0);
    const liste = C.normaliserExclus({ liste: [{ site: 'vinted', id: '4242', le: t - H }, { site: 'vinted', pseudo: 'lea.vintage', le: t - H }] }, t).liste;
    const parId = C.membreVintedExclu(liste, '111', '4242', 'qui_que_ce_soit', t), parPseudo = C.membreVintedExclu(liste, '111', '9999', 'Lea.Vintage', t), autre = C.membreVintedExclu(liste, '111', '5555', 'max_paris', t);
    dit(parId === true && parPseudo === true && autre === false, 'R3 un membre exclu par son numéro ou par le pseudo tapé n’est jamais écrit ; un autre l’est', JSON.stringify({ parId, parPseudo, autre }));
    const src = fs.readFileSync(path.join(RACINE, 'api/_lib/favoris.js'), 'utf8');
    dit(/membreVintedExclu\(exAuto,uid,pr\.cible\.recipientId,pseudoFavori\(pr\.l\)\)===true\)\{sauts\.push\(\{\.\.\.pr,raison:'exclu'\}\);continue;\}/.test(src), 'R3 … le tour automatique saute l’exclu AVANT de le choisir, noté « exclu »');
  }
  // R4 — chaque favori une fois
  {
    const t = paris(31, 12, 0), d = file({}, []);
    d.groupes[OWNER].jobs.push({ id: '700:4242', itemId: '700', recipientId: '4242', etat: 'envoye', auto: true, ecrits: 1, envoyeLe: t - 10 * MIN, traiteLe: t - 10 * MIN });
    const lignes = [{ id: 'n1', date: new Date(t - 30 * MIN).toISOString() }, { id: 'n2', date: new Date(t - 20 * MIN).toISOString() }];
    const cibles = { n1: { itemId: '700', recipientId: '4242' }, n2: { itemId: '701', recipientId: '4242' } };
    const tri = A.trierFavorisAuto({ lignes, d, owner: OWNER, maintenant: t, resoudre: (id) => cibles[id] });
    dit(tri.prets.map((x) => x.l.id).join() === 'n2' && A.coupleDejaTraite(d, '700', '4242'), 'R4 un favori déjà écrit (article·personne) n’est plus jamais prêt ; son autre article l’est', JSON.stringify(tri.prets.map((x) => x.l.id)));
  }
  // R5 — le hasard
  {
    const a = Array.from({ length: 500 }, (_, i) => S.attenteFavoriMs('notif-' + i));
    const mini = Math.min(...a), maxi = Math.max(...a);
    dit(mini >= 20000 && maxi <= 60000 && maxi - mini >= 30000 && new Set(a).size > 30, `R5 l’attente avant un nouveau favori : ${mini / 1000}–${maxi / 1000} s, au hasard (500 favoris)`);
    const plage = F.plageValide({ min: 20000, max: 60000 }); let prec = null, deux = 0, lo = Infinity, hi = 0;
    for (let i = 0; i < 500; i++) { const x = F.delaiRythme(plage, 'j' + i, prec); if (x === prec) deux++; lo = Math.min(lo, x); hi = Math.max(hi, x); prec = x; }
    dit(deux === 0 && lo >= 20000 && hi <= 60000, `R5 la pause entre deux messages : ${lo / 1000}–${hi / 1000} s, jamais deux fois de suite la même`, JSON.stringify({ deux, lo, hi }));
  }
  // R6 — aucun onglet vinted.fr : le VRAI fond
  {
    const { faireFond } = require('./_fond-vm.cjs');
    const appels = [];
    const f = faireFond({ src: path.join(RACINE, 'vinted-sync-extension', 'background.js'), connecte: '111', comptes: [{ vinted_user_id: '111', domain: 'www.vinted.fr', access_token: 'jeton' }], lignes: {}, onglets: [],
      store: { vrmPiloteFavoris: { relu: { 111: { actif: true, at: Date.now(), lot: true } } } }, vrm: (req) => { appels.push(String(req.url || req)); return { status: 200, body: { ok: true, vue: { auto: { reglages: { actif: true } } } } }; } });
    const V = (x) => vm.runInContext(x, f.ctx);
    let r = null; try { r = await V('piloteFavorisTick')(Date.now()); } catch (e) { r = { erreur: String(e && e.message) }; }
    const st = (await V('chrome.storage.local.get')('vrmPiloteFavoris')).vrmPiloteFavoris || {};
    const envoi = appels.some((u) => /suivant|terminer/.test(u)) || (f.j && Array.isArray(f.j.vinted) && f.j.vinted.some((x) => /favori|message/.test(String(x.chemin || x.path || ''))));
    dit(r && r.etat === 'onglet' && st.dernier && st.dernier.etat === 'onglet' && !envoi, 'R6 aucun onglet vinted.fr ⇒ rien n’est envoyé, le dernier tour range « onglet »', JSON.stringify({ r, d: st.dernier, envoi, appels: appels.slice(0, 5) }));
    const s = VF ? VF.etat({ actif: true, dernier: st.dernier }, Date.now()) : null;
    dit(s && s.genre === 'arret' && s.cle === 'fz_r_onglet', 'R6 … le panneau dit « Arrêté · Ouvre vinted.fr sur ce compte. »', JSON.stringify(s));
    // R9 — l'état en direct pour la pastille du haut (`vrmFavorisDirect`, <favoris-direct>)
    const t = Date.now(), dF = (() => { try { return V('directFavoris'); } catch (_) { return null; } })();
    const st9 = { dernier: { uid: '111', etat: 'quota_heure', at: t, jusqua: t + 20 * MIN, limite: 15 }, relu: { 111: { actif: true } }, prochain: t + 20 * MIN,
      auto: { 111: { aVenir: 54, parHeure: 15, suivant: { nom: 'camille_sneak', titre: 'Adidas Samba OG noires 40', itemId: '701' } } }, bilan: { 111: { j: V('jourParis')(t), envoyes: 15 } },
      journal: { 111: Array.from({ length: 15 }, (_, i) => ({ at: t - (i + 1) * 3 * MIN, etat: 'envoye' })) } };
    const o = dF ? await dF(st9, t) : null, x = o && o.vrmFavorisDirect && o.vrmFavorisDirect['111'];
    dit(x && x.etat === 'pause' && x.code === 'quota_heure' && x.jusqua === t + 20 * MIN && x.enFile === 54 && x.envoyesJour === 15 && x.heure.n === 15 && x.heure.max === 15 && x.qui && x.qui.pseudo === 'camille_sneak' && x.prochain === t + 20 * MIN,
      'R9 l’état en direct (vrmFavorisDirect) : pause · limite de l’heure · jusqu’à · 54 en file · 15 aujourd’hui · 15/15 · le prochain favori', JSON.stringify(x));
    const o2 = dF ? await dF(Object.assign({}, st9, { dernier: { uid: '111', etat: 'onglet', at: t } }), t) : null;
    dit(o2 && o2.vrmFavorisDirect['111'].etat === 'arret', 'R9 … sans onglet : « arret »', JSON.stringify(o2));
  }
  // R7 — chaque état a sa raison
  {
    const bg = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'background.js'), 'utf8');
    const i0 = bg.indexOf('async function piloteFavorisTick('), corps = i0 >= 0 ? bg.slice(i0, bg.indexOf('\n}\n', i0)) : '';
    const etats = new Set([...corps.matchAll(/fin\('([a-z_-]+)'/g)].map((m) => m[1]));
    for (const f of ['api/_lib/favoris-auto.js', 'api/_lib/favoris.js']) { const s = fs.readFileSync(path.join(RACINE, f), 'utf8'); for (const m of s.matchAll(/etat:'([a-z_]+)'|stop\('([a-z_]+)'\)|etat=(?:encoreATrier\?)?'([a-z_]+)'/g)) etats.add(m[1] || m[2] || m[3]); }
    for (const x of ['tri', 'attente_favori', 'capture_ancienne', 'veille', 'verification', 'tout-arrete', 'stockage', 'envoye', 'refuse', 'pret']) etats.add(x);
    const manque = [...etats].filter((e) => !(VF && VF.RAISONS[e]) && !/^(garde)$/.test(e));
    dit(VF && etats.size >= 25 && !manque.length, `R7 chacun des ${etats.size} états du fond et du serveur a SA raison en mots`, 'sans raison : ' + manque.join(', '));
    const g = VF ? ['sorte', 'heure', 'jour'].map((q) => VF.etat({ actif: true, dernier: { etat: 'garde', quoi: q, at: 1, jusqua: Date.now() + H } }).cle) : [];
    dit(g.join() === 'fz_r_quota_heure_0,fz_r_actions_heure,fz_r_actions_jour', 'R7 une garde de l’extension dit LAQUELLE (messages de l’heure, actions de l’heure, actions du jour)', g.join());
    const inconnu = VF ? VF.etat({ actif: true, dernier: { etat: 'nouveau_mot', at: 1 } }) : null;
    dit(inconnu && inconnu.cle !== 'fz_r_veille' && !/fin/.test(inconnu.cle), 'R7 un état inconnu ne se dit jamais « tour fini » ni « aucun favori »', JSON.stringify(inconnu));
  }
  // R8 — ses mots
  {
    const t = Date.now(), j = t + 94 * MIN;
    const html = VF ? VF.hero({ actif: true, envoyes: 0, parHeure: 10, journal: [], dernier: { etat: 'quota_jour', at: t - 2 * MIN, jusqua: j, limite: 30 }, avance: { avenir: 54 } }) : '';
    const txt = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const hj = new Date(j).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    dit(/En pause/.test(txt) && /Limite de 30 messages sur 24 h\./.test(txt) && txt.includes('Prochain message à ' + hj) && /54 En file/.test(txt) && /0\/10 Cette heure/.test(txt), `R8 « En pause · Limite de 30 messages sur 24 h. · Prochain message à ${hj} » + envoyés · en file · cette heure`, txt);
    const m = VF ? VF.hero({ actif: true, envoyes: 3, journal: [], dernier: { etat: 'attente_favori', at: t }, avance: { avenir: 2, prochain: { at: t + 40000 } } }) : '';
    dit(/Automatique/.test(m) && /Prochain message à/.test(m) && /data-fz="marche"/.test(m), 'R8 en marche : « Automatique », la pastille vive, « Prochain message à HH:MM »', m.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
  }
  console.log(`\n${ko ? '❌' : '✅'} favoris automatiques qui repartent : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ R0 a levé : ' + (e && e.stack || e)); process.exit(1); });
