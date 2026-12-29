#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  MESSAGES AUX FAVORIS — LE DERNIER ARRIVÉ PART LE PREMIER (5.818, 28 déc. 2026)
//  Julien : « il faut mettre la priorité aux derniers qui n'ont pas été envoyés… je suis redescendu au message d'il y a 1 heure
//  et là il y en a un qui vient d'arriver : tu donnes priorité à celui qui vient d'arriver, il a plus de chances d'acheter ».
//
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) : son agent (`piloteFavorisTick`) mène la série tour après tour,
//  sur une horloge simulée. Le serveur qu'il interroge est la VRAIE règle de VRM (api/_lib/favoris-file.js, favoris-auto.js :
//  `etatAuto`, `trierFavorisAuto`, `ajouterAuto`, `reserverFile`, `consommerFile`, `terminerFile`) sur une file en mémoire —
//  seules les lectures de la base (dressing, boîte, liste d'exclusion) sont absentes. Rien n'est envoyé à Vinted (l'envoi est
//  noté, pas joué). Données inventées (le dépôt est public).
//   R1  5 anciens favoris (5 h à 1 h) : la série part du plus récent (1 h) et redescend ;
//   R2  un NOUVEAU favori arrive 5 s avant l'heure du message suivant (il fait encore ses 20 à 60 s d'attente) : c'est LUI
//       le message suivant — jamais un ancien à sa place ; puis on redescend ;
//   R3  chacun une seule fois, les 6 envoyés, plus rien ensuite ;
//   R4  les gardes ne bougent pas : deux messages jamais à moins de 1 min (l'écart du mode auto), au plus 15 dans l'heure ;
//   R5  sélection à la main (`lancerFile`) : un favori plus récent ajouté pendant la série part le suivant ;
//       les automatiques attendent la fin de SA sélection (`etatAuto` ⇒ « occupe »).
//  `--mutation=nom` (posée sur une COPIE de api/_lib et src) ; `--prouve` : chaque mutation doit rendre l'audit rouge.
//  `--avant=<dossier>` : juge les api/_lib et src d'un autre arbre (le code d'avant doit être rouge, §6.1).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const args = process.argv.slice(2);
const MUTATIONS = {
  'nouveau-ne-retient-pas': ['favoris-auto.js', '    if(plusRecentAttend)continue;', ''],
  'ancien-d-abord': ['favoris-auto.js', '(Date.parse(y.date)||0)-(Date.parse(x.date)||0)', '(Date.parse(x.date)||0)-(Date.parse(y.date)||0)'],
  'reveil-perdu': ['favoris-auto.js', '...(!ajoute&&Number.isSafeInteger(prochain)&&prochain>maintenant?{jusqua:prochain}:{}),', ''],
  'ajout-derriere': ['favoris-file.js', 'jobs:recentsDevant([...anciens,...nouveaux])', 'jobs:[...anciens,...nouveaux]'],
};
if (args.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', timeout: 300000 });
    const rouge = r.status === 1 && /❌ R\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`); if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const avant = (args.find((a) => a.startsWith('--avant=')) || '').slice(8);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };

(async () => {
  // Une COPIE de api/_lib et src (les mutations s'y posent, jamais dans le dépôt).
  const SRC = avant ? path.resolve(avant) : RACINE;
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fav-recent-')); fs.mkdirSync(path.join(base, 'api'));
  fs.cpSync(path.join(SRC, 'api', '_lib'), path.join(base, 'api', '_lib'), { recursive: true });
  fs.cpSync(path.join(SRC, 'src'), path.join(base, 'src'), { recursive: true });
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(base, 'package.json'));
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(base, 'node_modules'));
  process.on('exit', () => { try { fs.rmSync(base, { recursive: true, force: true }); } catch (_) {} });
  if (mut) {
    const M = MUTATIONS[mut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
    const p = path.join(base, 'api', '_lib', M[0]), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(M[1])) { console.log('mutation introuvable : ' + mut); process.exit(2); }
    fs.writeFileSync(p, s.split(M[1]).join(M[2]));
  }
  const imp = (f) => import(pathToFileURL(path.join(base, f)).href);
  const F = await imp('api/_lib/favoris-file.js'), A = await imp('api/_lib/favoris-auto.js'), FA = await imp('src/favorisAuto.js');

  const O = 'proprio-banc', UID = '111', MIN = 60000, H = 3600000;
  const T0 = Date.parse('2026-12-28T15:00:00Z');
  let NOW = T0;
  const cible = (id) => ({ notificationId: id, itemId: String(5000 + Number(id.slice(1))), recipientId: String(7000 + Number(id.slice(1))), initiator: 'want_it' });
  // Allumé la veille, toute la journée, ses plafonds par défaut (15 dans l'heure, 30 par jour).
  let d = A.reglerAuto(null, { owner: O, reglages: { ...FA.AUTO_DEFAUT, actif: true, heureDebut: 0, heureFin: 24, jours: [1, 2, 3, 4, 5, 6, 7] }, confirme: true, maintenant: T0 - 24 * H }).data;
  const lignes = [5, 4, 3, 2, 1].map((h, i) => ({ id: 'n' + (i + 1), nom: 'acheteur' + (i + 1), date: new Date(T0 - h * H).toISOString() }));   // n1 = 5 h … n5 = 1 h
  const resoudre = (id) => { if (!lignes.some((l) => l.id === id)) throw Error('non prouvé'); return cible(id); };
  const prends = (r) => { if (r && r.data) d = r.data; return r; };
  let n = 0; const uuid = () => '00000000-0000-4000-8000-' + String(++n).padStart(12, '0');
  const serveur = {
    lire: () => ({ vue: F.vueFile(d, O) }),
    auto: () => {
      F.expirerBail(d, NOW); A.rendreAutoAncien(d, O, NOW);
      const e = A.etatAuto(d, O, NOW);
      if (e.etat !== 'libre') return { etat: e.etat, jusqua: e.jusqua || null, ...(e.limite ? { limite: e.limite } : {}), ajoute: false, vue: F.vueFile(d, O) };
      const tri = A.trierFavorisAuto({ lignes, d, owner: O, maintenant: NOW, resoudre });
      const r = prends(A.ajouterAuto(d, { owner: O, maintenant: NOW, choisi: tri.prets[0] || null, sauts: tri.sauts, message: 'Bonjour {username}', offre: null, prochainFavori: tri.prochainFavori, prochaineLigne: tri.prochaineLigne, extension: { disponible: true } }));
      return r.valeur;
    },
    suivant: () => prends(F.reserverFile(d, { owner: O, maintenant: NOW, jeton: uuid(), suivi: uuid(), exclus: new Set() })).valeur,
    terminer: (x) => { prends(F.consommerFile(d, { owner: O, jeton: x.jeton, maintenant: NOW })); return { vue: prends(F.terminerFile(d, { owner: O, jeton: x.jeton, resultat: 'envoye', maintenant: NOW, ecrits: 2 })).valeur }; },
  };

  const f = faireFond({ src: cheminSource(), connecte: UID });
  const C = f.ctx, envois = [], appels = [];
  C.horsLigne = () => false;
  C.lireEtatFavorisCarte = async () => null;
  C.compteOngletPourAuto = async () => UID;
  C.attenteAvantFavori = async () => ({ ms: 0 });          // les gardes de l'EXTENSION (15/h, jour, captcha) : jugées par leurs audits ; ici l'ordre
  C.clocheAgentSiDue = async () => ({ etat: 'pas_due' });   // la cloche est « lue » par le banc (les lignes ci-dessus)
  C.apiFavorisCarte = async (uid, quoi, extra) => {
    appels.push(quoi || 'lire');
    const h = serveur[quoi || 'lire'];
    if (!h) return { ok: true, json: {} };
    try { return { ok: true, json: Object.assign({ serveur: NOW }, h(extra || {})) }; } catch (e) { return { ok: false, status: 400, json: { message: String(e && e.message) } }; }
  };
  C.executerPourAppCoeur = async (x) => { envois.push({ id: String(x.body.notificationId), at: NOW }); return { ok: true, data: { json: { resultat: 'envoye' } } }; };

  let nouveauPose = false, slot = null;
  try {
    for (NOW = T0; NOW < T0 + 25 * MIN; NOW += 1000) {
      if (envois.length === 1 && slot == null) slot = Math.max(Number(d.groupes[O].prochain) || 0, Number(d.prochainGlobal) || 0);
      // Le nouveau favori arrive 5 s avant l'heure du message suivant : il fait encore ses 20 à 60 s d'attente à cette heure-là.
      if (!nouveauPose && slot && NOW >= slot - 5000) { lignes.push({ id: 'n6', nom: 'nouveau', date: new Date(NOW).toISOString() }); nouveauPose = true; }
      { const rr = await C.piloteFavorisTick(NOW); if (process.env.DEBUG && rr && rr.etat !== 'attente') console.log((NOW - T0) / 1000, JSON.stringify(rr)); }
    }
  } catch (e) { dit(false, 'R0 exception', e && e.stack); }

  if (process.env.DEBUG) console.log(JSON.stringify({ slot: slot - T0, n6: Date.parse((lignes.find((l) => l.id === 'n6') || {}).date) - T0, envois: envois.map((x) => [x.id, x.at - T0]) }));
  const ordre = envois.map((x) => x.id).join(',');
  console.log(`  · ordre des messages : ${ordre}   (n1 = 5 h … n5 = 1 h, n6 = le nouveau)`);
  const i6 = envois.findIndex((x) => x.id === 'n6');
  dit(envois[0] && envois[0].id === 'n5', 'R1 la série part du plus récent des anciens (1 h)', ordre);
  dit(nouveauPose && i6 === 1, 'R2 le nouveau favori, arrivé pendant la série, est le message SUIVANT (pas un ancien pendant son attente)', ordre);
  dit(ordre === 'n5,n6,n4,n3,n2,n1', 'R2 puis on redescend : n4, n3, n2, n1', ordre);
  dit(envois.length === 6 && new Set(envois.map((x) => x.id)).size === 6, 'R3 chacun une seule fois, les 6 envoyés, plus rien ensuite', ordre);
  if (i6 > 0) { const arrive = Date.parse(lignes.find((l) => l.id === 'n6').date); dit(envois[i6].at - arrive >= 20000 && envois[i6].at - arrive <= 61000, 'R4 le nouveau part après SES 20 à 60 s d’attente (jamais plus tôt)', envois[i6].at - arrive); }
  const ecarts = envois.slice(1).map((x, i) => x.at - envois[i].at);
  dit(ecarts.length > 0 && ecarts.every((e) => e >= FA.AUTO_ECART_MS[0]), 'R4 deux messages jamais à moins de 1 min (l’écart du mode auto, tiré au hasard)', ecarts);
  dit(envois.every((x) => envois.filter((y) => y.at > x.at - H && y.at <= x.at).length <= 15), 'R4 au plus 15 messages dans une heure');

  // ── R5 · sa sélection à la main ──
  {
    const cb = (id, m) => ({ ...cible(id), le: T0 - m * MIN });
    let dm = F.lancerFile(null, { owner: O, targets: [cb('m1', 300), cb('m2', 240), cb('m3', 180), cb('m4', 120), cb('m5', 60)], message: 'Bonjour', intervalleMinutes: 1, maintenant: T0 }).data;
    const r1 = F.reserverFile(dm, { owner: O, maintenant: T0, jeton: uuid(), suivi: uuid(), exclus: new Set() }); dm = r1.data || dm;
    const jt = r1.valeur.travail.jeton; dm = F.consommerFile(dm, { owner: O, jeton: jt, maintenant: T0 }).data; dm = F.terminerFile(dm, { owner: O, jeton: jt, resultat: 'envoye', maintenant: T0 + 1000, ecrits: 2 }).data;
    dm = F.lancerFile(dm, { owner: O, targets: [cb('m6', 0)], message: 'Bonjour', intervalleMinutes: 1, maintenant: T0 + 2000 }).data;
    const t2 = T0 + 10 * MIN, r2 = F.reserverFile(dm, { owner: O, maintenant: t2, jeton: uuid(), suivi: uuid(), exclus: new Set() });
    dit(r1.valeur.travail.notificationId === 'm5' && r2.valeur.travail && r2.valeur.travail.notificationId === 'm6', 'R5 à la main : le plus récent d’abord, et un favori plus récent ajouté pendant la série part le suivant', [r1.valeur.travail.notificationId, r2.valeur.travail && r2.valeur.travail.notificationId]);
    const da = A.reglerAuto(r2.data || dm, { owner: O, reglages: { ...FA.AUTO_DEFAUT, actif: true, heureDebut: 0, heureFin: 24 }, confirme: true, maintenant: T0 }).data;
    dit(A.etatAuto(da, O, t2 + 5 * MIN).etat === 'occupe', 'R5 les favoris automatiques attendent la fin de SA sélection', A.etatAuto(da, O, t2 + 5 * MIN));
  }
  console.log(ko ? `❌ audit-favoris-plus-recent-fond : ${ko} rouge(s)` : `✅ audit-favoris-plus-recent-fond : ${ok} vert(s), 0 rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
