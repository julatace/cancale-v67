#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  FAVORIS AUTOMATIQUES — ÇA CONTINUE QUAND IL N'EST PAS LÀ (28 déc. 2026, lot favauto2)
//  Julien : « une fois que mon article… envoyé mes favoris, s'il y en a d'autres à envoyer, l'extension continue à en envoyer pendant
//  que je suis pas là. Si j'ai activé le mode favori et que l'extension est allumée, ça doit envoyer les favoris ». Mesuré le 28 déc.
//  (nombres seuls) : aucun tour de l'agent n'a rien écrit chez VRM de 10 h 50 à 19 h 17 UTC (ni message, ni favori écarté, ni saut)
//  alors que des favoris arrivaient et que l'extension lisait Vinted ; dans le code, une série lancée à la main (la carte) qui ATTEND
//  (onglet, autre compte…) reste « active » sans relire VRM, et l'agent répondait « occupé » à chaque tour sans appeler VRM.
//   C1  le VRAI `background.js` (scripts/_fond-vm.cjs, `piloteFavorisTick` + `lireEtatFavorisCarte` réels) sur la VRAIE file
//       (api/_lib/favoris-file.js, favoris-auto.js) pendant 7 h simulées : une carte restée « active, attend un onglet » d'un lot
//       FINI chez VRM, puis un nouveau favori toutes les 4 à 9 min, aucun clic ⇒ la carte est close, chaque favori part ;
//   C2  les limites ne bougent pas : jamais plus de 15 messages sur une heure glissante, jamais deux à moins de 60 s, le plafond
//       du JOUR (30) tenu ; au-delà, les favoris restent EN FILE et VRM le dit (« limite du jour atteinte »), jamais « fait » ;
//   C3  une carte dont le lot VIT encore chez VRM garde la main (jamais deux séries à la fois) et l'agent dit SA raison (aucun
//       onglet Vinted), pas « occupé » ; il le signale à VRM une fois (`auto_arret`), pas à chaque tour.
//  `--prouve` : rouge sur le code d'avant (`--avant <ref>`, défaut origin/claude/v18-suite-28dec) et sous chaque mutation.
//  Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = process.env.FAV_CONTINU_RACINE || path.join(__dirname, '..');
const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const H = 3600000, MIN = 60000;

async function simuler({ carte, loteVivant = false, duree = 7 * H, arrivees }) {
  const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href);
  const F = await imp('api/_lib/favoris-file.js'), A = await imp('api/_lib/favoris-auto.js'), FA = await imp('src/favorisAuto.js'), T = await imp('api/_lib/fin-lot-textes.js');
  const O = 'proprio-banc', UID = '111', T0 = Date.parse('2026-12-28T10:50:00Z'); let NOW = T0;
  let d = A.reglerAuto(null, { owner: O, reglages: { ...FA.AUTO_DEFAUT, actif: true }, confirme: true, maintenant: T0 - 24 * H }).data;
  // Le lot lancé à la main ce matin : fini chez VRM (8 partis), ou encore vivant (1 favori en attente).
  const lotJobs = [...Array(8)].map((_, i) => ({ id: `${900 + i}:${990 + i}`, notificationId: 'm' + i, itemId: String(900 + i), recipientId: String(990 + i), etat: 'envoye', lot: 'lotmatin', ecrits: 2, traiteLe: T0 - 10 * MIN, envoyeLe: T0 - 10 * MIN }));
  if (loteVivant) lotJobs.push({ id: '960:996', notificationId: 'm9', itemId: '960', recipientId: '996', etat: 'attente', lot: 'lotmatin', message: 'Bonjour', intervalleMinutes: 0 });
  Object.assign(d.groupes[O], { jobs: lotJobs, lot: 'lotmatin', active: loteVivant });
  const lignes = [];   // la cloche : chaque favori arrive à SON heure
  const visibles = () => lignes.filter((l) => Date.parse(l.date) <= NOW);
  const cible = (id) => ({ notificationId: id, itemId: String(5000 + Number(id.slice(1))), recipientId: String(7000 + Number(id.slice(1))), initiator: 'want_it' });
  const prends = (r) => { if (r && r.data) d = r.data; return r; };
  const envois = [];
  let n = 0; const uuid = () => '00000000-0000-4000-8000-' + String(++n).padStart(12, '0');
  const pushes = [], arrets = [], appelsAuto = [];
  // Au moment d'une notification : combien de favoris arrivés (attente de 60 s finie) n'ont pas encore reçu leur message.
  const attendent = () => visibles().filter((l) => NOW - Date.parse(l.date) > 61000 && !envois.some((x) => x.id === l.id)).length;
  const serveur = {
    lire: () => ({ vue: F.vueFile(d, O) }),
    auto: () => {
      F.expirerBail(d, NOW); A.rendreAutoAncien(d, O, NOW);
      const e = A.etatAuto(d, O, NOW); appelsAuto.push(NOW);
      if (['quota_jour', 'hors_horaires', 'pause'].includes(e.etat)) { const ar = prends(A.arretSerieAuto(d, { owner: O, code: e.etat, jusqua: e.jusqua || 0, maintenant: NOW })); if (ar.valeur.pousser) pushes.push(T.redigerFinFavoris(ar.valeur.pousser, 'fr')); }
      if (e.etat !== 'libre') return { etat: e.etat, jusqua: e.jusqua || null, ajoute: false, vue: F.vueFile(d, O) };
      const l = visibles(), tri = A.trierFavorisAuto({ lignes: l, d, owner: O, maintenant: NOW, resoudre: cible });
      const choisi = tri.prets[0] || null;
      const r = prends(A.ajouterAuto(d, { owner: O, maintenant: NOW, choisi, sauts: tri.sauts, message: 'Bonjour {username}', offre: null, prochainFavori: tri.prochainFavori, prochaineLigne: tri.prochaineLigne, extension: { disponible: true }, cibles: l.map((x) => ({ id: x.id, date: x.date, ...cible(x.id) })) }));
      if (r.valeur.finAuto) pushes.push(Object.assign(T.redigerFinFavoris(r.valeur.finAuto, 'fr'), { attendent: attendent() }));
      return r.valeur;
    },
    auto_arret: (x) => { arrets.push([NOW, x.code]); const ar = prends(A.arretSerieAuto(d, { owner: O, code: x.code, jusqua: x.jusqua || 0, maintenant: NOW })); if (ar.valeur.pousser) pushes.push(T.redigerFinFavoris(ar.valeur.pousser, 'fr')); return { dit: !!ar.valeur.pousser }; },
    suivant: () => prends(F.reserverFile(d, { owner: O, maintenant: NOW, jeton: uuid(), suivi: uuid(), exclus: new Set() })).valeur,
    terminer: (x) => { prends(F.consommerFile(d, { owner: O, jeton: x.jeton, maintenant: NOW })); return { vue: prends(F.terminerFile(d, { owner: O, jeton: x.jeton, resultat: 'envoye', maintenant: NOW, ecrits: 2 })).valeur }; },
  };
  const f = faireFond({ src: process.env.FAV_CONTINU_SRC || path.join(RACINE, 'vinted-sync-extension', 'background.js'), connecte: UID });
  const C = f.ctx;
  f.store.vrmFavorisCarte = carte;   // la carte du matin, telle que le navigateur l'a gardée
  C.horsLigne = () => false; C.compteOngletPourAuto = async () => (loteVivant ? null : UID); C.compteConnecte = async () => UID;
  C.pauseVinted = async () => null; C.secuRobotDit = async () => false;
  C.attenteAvantFavori = async () => ({ ms: 0 }); C.clocheAgentSiDue = async () => ({ etat: 'pas_due' });
  C.apiFavorisCarte = async (uid, quoi, extra) => { const h = serveur[quoi || 'lire']; if (!h) return { ok: true, json: {} }; try { return { ok: true, json: Object.assign({ serveur: NOW }, h(extra || {})) }; } catch (e) { return { ok: false, status: 400, json: { message: String(e && e.message) } }; } };
  C.executerPourAppCoeur = async (x) => { envois.push({ id: String(x.body.notificationId), at: NOW }); return { ok: true, data: { json: { resultat: 'envoye' } } }; };
  for (const a of arrivees) lignes.push({ id: 'n' + lignes.length, nom: 'acheteur' + lignes.length, date: new Date(T0 + a).toISOString() });
  for (NOW = T0; NOW < T0 + duree; NOW += 5000) await C.piloteFavorisTick(NOW);
  return { envois, pushes, arrets, appelsAuto, lignes, T0, store: f.store, d, O, dernier: (f.store.vrmPiloteFavoris || {}).dernier || null, FA };
}

async function principal() {
  const carteFigee = (T0) => ({ v: 1, uid: '111', actif: true, attente: 'onglet', attenteAt: T0 - 5 * MIN, majAt: T0 - 5 * MIN, sel: ['m0', 'm1'], lot: 'lotmatin', debut: T0 - 20 * MIN });
  console.log('C1–C2. 7 h sans lui : une carte du matin qui attend un onglet, 18 favoris d’un coup puis un toutes les 4 à 9 min');
  try {
    const T0 = Date.parse('2026-12-28T10:50:00Z');
    let t = 2 * MIN; const arr = [...Array(18)].map((_, i) => MIN + i * 5000); let k = 0;
    // 18 d’un coup (la limite de l’heure travaille), puis au fil de l’eau
    while (t < 6 * H + 30 * MIN) { arr.push(t); t += (4 + ((k++ * 7) % 6)) * MIN; }
    const r = await simuler({ carte: carteFigee(T0), arrivees: arr });
    const env = r.envois.map((x) => x.at - r.T0), uniq = new Set(r.envois.map((x) => x.id));
    if (process.env.DEBUG) console.log(JSON.stringify({ arrivees: arr.length, envois: env.map((x) => Math.round(x / 60000)), pushes: r.pushes, arrets: r.arrets, dernier: r.dernier }));
    dit(r.store.vrmFavorisCarte && r.store.vrmFavorisCarte.actif === false, 'C1 la carte du matin (lot fini chez VRM, attendait un onglet) est close : elle ne retient plus l’agent', r.store.vrmFavorisCarte);
    dit(r.envois.length > 0 && env[0] < 10 * MIN, 'C1 le premier favori part sans aucun clic, dans les minutes qui suivent', env.slice(0, 3));
    const attendus = arr.length;   // ⚠️ 29 déc. (Julien, carte de question : « Pas de limite du jour ») : plus de plafond de 30 par 24 h
    dit(r.envois.length === attendus && uniq.size === r.envois.length, `C1 ${attendus} favoris arrivés pendant son absence, ${attendus} messages partis (un par favori, jamais deux fois)`, [arr.length, r.envois.length, uniq.size]);
    let maxH = 0; for (const a of env) maxH = Math.max(maxH, env.filter((b) => b >= a && b < a + H).length);
    dit(maxH === 15, 'C2 la limite de l’heure travaille et tient : 15 messages au plus sur une heure glissante', maxH);
    dit(env.slice(1).every((x, i) => x - env[i] >= r.FA.AUTO_ECART_MS[0]), 'C2 jamais deux messages à moins de 60 s', env.slice(1).map((x, i) => (x - env[i]) / 1000).filter((s) => s < 60));
    dit(r.envois.length > 30, 'C2 plus de limite du jour : au-delà de 30, ça continue (29 déc., « Pas de limite du jour »)', r.envois.length);
    const faitFaux = r.pushes.filter((p) => p && /✅|Tout est parti|terminée/.test(p.title + ' ' + p.body) && p.attendent > 0);
    const enFile = r.pushes.filter((p) => p && /en file/.test(p.title) && /limite du jour atteinte/.test(p.body));
    const apres30 = r.pushes.slice(r.pushes.findIndex((p) => /en file/.test(p.title)) + 1);
    dit(faitFaux.length === 0, 'C2 aucune notification « fait » pendant que des favoris attendent leur message', faitFaux);
    dit(arr.length > 30 && enFile.length === 0, 'C2 au-delà de 30 : aucune « limite du jour atteinte » (29 déc.)', r.pushes.slice(-3));
  } catch (e) { dit(false, 'C1 exception', e && e.stack); }

  console.log('C3. Une carte dont le lot vit encore chez VRM, et aucun onglet Vinted');
  try {
    const T0 = Date.parse('2026-12-28T10:50:00Z');
    const r = await simuler({ carte: carteFigee(T0), loteVivant: true, duree: 2 * H, arrivees: [2 * MIN, 10 * MIN, 20 * MIN] });
    dit(r.store.vrmFavorisCarte && r.store.vrmFavorisCarte.actif === true && r.envois.length === 0, 'C3 son lot vit encore : la carte garde la main, rien ne part en double', [r.store.vrmFavorisCarte && r.store.vrmFavorisCarte.actif, r.envois.length]);
    dit(r.dernier && r.dernier.etat === 'occupe' && r.dernier.raison === 'onglet', 'C3 l’agent dit SA raison (« aucun onglet Vinted »), pas seulement « occupé »', r.dernier);
    dit(r.arrets.length >= 1 && r.arrets.length <= 5 && r.arrets.every((x) => x[1] === 'onglet'), 'C3 signalé à VRM (`auto_arret onglet`), au plus toutes les 30 min — pas à chaque tour', r.arrets.map((x) => [Math.round((x[0] - r.T0) / 60000), x[1]]));
  } catch (e) { dit(false, 'C3 exception', e && e.stack); }
  console.log(ko ? `❌ audit-favoris-continu : ${ko} rouge(s)` : `✅ audit-favoris-continu : ${ok} vert(s), 0 rouge(s)`);
  return ko;
}

// ── La preuve (§6.1) ─────────────────────────────────────────────────────────
const MUTATIONS = [
  ['vinted-sync-extension/background.js', "if (carte && carte.actif && (await carteRetientAgent(carte, maintenant))) {", "if (carte && carte.actif) {", 'une carte qui attend retient l’agent pour toujours'],
  ['vinted-sync-extension/background.js', "if (!g.ok || !g.json || !g.json.vue || g.json.vue.active) return true;", "if (!g.ok || !g.json || !g.json.vue) return true;", 'une carte close alors que son lot vit encore (deux séries à la fois)'],
  ['vinted-sync-extension/background.js', "if (p && p.code === code && maintenant - Number(p.at) < PILOTE_ARRET_SIGNAL_MS) return false;", "", 'l’arrêt signalé à chaque tour'],
  ['vinted-sync-extension/background.js', "      if (ac) await signalerArretAuto(st, carte.uid, ac, Number(carte.pauseJ) || 0, maintenant);\n", "", 'l’arrêt de la carte jamais signalé à VRM'],
  ['api/_lib/favoris-auto.js', "if(!(enFile>0)||dejaDit)", "if(true)", 'la limite du jour atteinte : rien n’est dit'],
  ['api/_lib/favoris-auto.js', "if(etat==='veille'&&!ajoute&&nAvenir0===0&&!resteFile)", "if(['veille','attente_favori'].includes(etat)&&!ajoute)", '« fait » alors que des favoris attendent'],
];
function copieArbre(dest, ref) {
  fs.mkdirSync(path.join(dest, 'scripts'), { recursive: true });
  if (ref) cp.execSync(`git archive ${ref} api src package.json vinted-sync-extension/background.js | tar -x -C ${JSON.stringify(dest)}`, { cwd: path.join(__dirname, '..'), stdio: ['ignore', 'ignore', 'inherit'] });
  else { for (const x of ['api', 'src', 'package.json']) cp.execSync(`cp -R ${JSON.stringify(path.join(__dirname, '..', x))} ${JSON.stringify(dest)}/`); fs.mkdirSync(path.join(dest, 'vinted-sync-extension')); fs.copyFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'), path.join(dest, 'vinted-sync-extension', 'background.js')); }
  try { fs.symlinkSync(path.join(__dirname, '..', 'node_modules'), path.join(dest, 'node_modules')); } catch (_) {}
}
function lancer(dest) { const r = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, FAV_CONTINU_RACINE: dest }, encoding: 'utf8', timeout: 900000 }); return { code: r.status, sortie: (r.stdout || '') + (r.stderr || '') }; }
async function prouver() {
  const i = process.argv.indexOf('--avant'), ref = i > 0 ? process.argv[i + 1] : 'origin/claude/v18-suite-28dec';
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fav-continu-'));
  let rouge = 0;
  { const dest = path.join(base, 'avant'); copieArbre(dest, ref); const r = lancer(dest); fs.rmSync(dest, { recursive: true, force: true });
    const n = (r.sortie.match(/❌ C\d/g) || []).length;
    console.log((r.code !== 0 && n > 0 ? '✅' : '❌') + ` §6.1 — sur ${ref} : ${n} contrôle(s) rouge(s)`); console.log(r.sortie.split('\n').filter((l) => /❌ C\d/.test(l)).map((l) => '     ' + l.trim().slice(0, 170)).join('\n')); if (!(r.code !== 0 && n > 0)) rouge++; }
  for (const [fch, avant, apres, nom] of MUTATIONS) {
    const dest = path.join(base, 'm' + MUTATIONS.findIndex((m) => m[3] === nom)); copieArbre(dest, null);
    const p = path.join(dest, fch), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte introuvable (${fch})`); rouge++; continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    const r = lancer(dest); fs.rmSync(dest, { recursive: true, force: true }); const n = (r.sortie.match(/❌ C\d/g) || []).length;
    console.log((n > 0 ? '✅' : '❌') + ` mutation « ${nom} » : ${n} rouge(s)`); if (!n) rouge++;
  }
  try { fs.rmSync(base, { recursive: true, force: true }); } catch (_) {}
  console.log(rouge ? `\n❌ preuve : ${rouge} échec(s)` : '\n✅ preuve : le code d’avant et chaque mutation sont rouges');
  return rouge;
}
(async () => { const k = process.argv.includes('--prouve') ? await prouver() : await principal(); process.exit(k ? 1 : 0); })();
