// ════════════════════════════════════════════════════════════════════════════
//  SÉCURITÉ DES COMPTES (Vinted ET Vestiaire) — 11 nov., lot securite-vinted, ext. 5.366
//  Julien : « améliore la sécurité des comptes Vinted pour faire comme Vintex, pour ne
//  pas se faire bannir » + Vestiaire. L'audit EXÉCUTE la règle (src/securiteComptes.js)
//  ET le vrai background.js dans un vm (scripts/_fond-vm.cjs) :
//    R  la règle pure : repos de nuit par compte (23 h → 8 h, décalé chaque jour), réveil
//       étalé, plafond/jour, plafond par type, pas de rafale, délais jamais ronds,
//       prudence, arrêt anti-robot, « n'agir que si tu es là », journée calme, rodage,
//       Retry-After, « Tout arrêter » (le dernier geste fait foi) ;
//    E  l'extension : moteur d'offres arrêté la nuit / sans lui / Tout arrêter ; captcha
//       DataDome ⇒ plus RIEN ne part pour ce compte (même un clic), lecture normale ⇒
//       reprise ; Retry-After plus long que le palier ⇒ pause allongée ; 429 ⇒ prudence ;
//       Vestiaire (répondre, offre) branché ; le plafond 50/h et la réserve inchangés ;
//    C  la copie du bloc dans background.js est EXACTE.
//  `--recopie` : réécrit le bloc de l'extension depuis l'app.
//  `--src <background.js>` : rejoue E sur une autre copie (preuve sur l'avant, §6.1).
//  `--mutation=<nom>|toutes` : réaffaiblit une règle ⇒ doit être ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const BLOC_RE = /\/\/ <securite-comptes-regle>[^\n]*\n([\s\S]*?)\/\/ <\/securite-comptes-regle>/;
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const iSrc = process.argv.indexOf('--src');
const SRC_BG = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(R, 'vinted-sync-extension', 'background.js');

if (process.argv.includes('--recopie')) {
  const app = fs.readFileSync(path.join(R, 'src', 'securiteComptes.js'), 'utf8');
  const m = BLOC_RE.exec(app); if (!m) { console.log('❌ bloc absent de src/securiteComptes.js'); process.exit(1); }
  const f = path.join(R, 'vinted-sync-extension', 'background.js');
  const bg = fs.readFileSync(f, 'utf8');
  if (!BLOC_RE.test(bg)) { console.log('❌ marques absentes de background.js'); process.exit(1); }
  fs.writeFileSync(f, bg.replace(BLOC_RE, () => '// <securite-comptes-regle> — COPIE de src/securiteComptes.js (scripts/audit-securite-comptes.cjs --recopie). Ne pas modifier ici.\n' + m[1] + '// </securite-comptes-regle>'));
  console.log('✅ bloc recopié dans background.js'); process.exit(0);
}

// Les mutations : chacune réaffaiblit UNE règle (dans une copie) ⇒ l'audit doit rougir.
const MUTATIONS = {
  // 5.437 : la nuit n'arrête plus rien (REFUSÉ par Julien) — remettre un blocage de nuit ou « si tu es là » doit rougir.
  repos: ['src/securiteComptes.js', "    // 5.437 : aucun repos de nuit (REFUSÉ par Julien) — `secuRepos` n'est plus consulté pour décider.\n", "    { const rp0 = secuRepos(Object.assign({}, reg, { repos: Object.assign({}, reg.repos, { actif: true }) }), now, x.compte); if (rp0.repos) return non('repos', rp0.repos.jusqua); }\n"],
  presence: ['src/securiteComptes.js', "if (false && mode === 'auto' && reg.presence && reg.presence.actif) {", "if (mode === 'auto' && reg.presence) {"],
  robot: ['src/securiteComptes.js', "if (etat.robot) return non('robot', null);", ''],
  arret: ['src/securiteComptes.js', "if (x.arret && mode !== 'clic') return non('arret', null);", ''],
  jour: ['src/securiteComptes.js', "if (n >= reg.parJour) {", 'if (false) {'],
  rafale: ['src/securiteComptes.js', 'if (reste > 0) {', 'if (false) {'],
  rond: ['src/securiteComptes.js', 'if (reste < 1500 || reste > 58500) v += 2300 + r() * 4100;', ''],
  decalage: ['src/securiteComptes.js', 'if (!v) return 0;', 'return 0;'],
  // (31 déc., release) <verif-prouvee-regle> : un vrai défi DataDome (blocked, x-dd-b) ignoré ⇒ rouge ; « protected » seul pris pour
  //    un défi (le faux « vérification » de Julien) ⇒ rouge ; la page du défi ignorée ⇒ rouge.
  defi: ['src/securiteComptes.js', "if (refusDD && (/blocked/i.test(String(e['x-datadome'] || '')) || /^\\d+$/.test(String(e['x-dd-b'] || '').trim()))) return 'robot';", ''],
  protege: ['src/securiteComptes.js', "if (refusDD && (/blocked/i.test(String(e['x-datadome'] || ''))", "if (st >= 400 && (/protected|blocked/i.test(String(e['x-datadome'] || ''))"],
  pagedefi: ['src/securiteComptes.js', "if (refusDD && /captcha-delivery\\.com|", "if (false && /captcha-delivery\\.com|"],
  retry: ['vinted-sync-extension/background.js', 'const minutes = Math.max(PAUSE_PALIERS_MIN[niveau - 1], Math.ceil((Number(retryMs) || 0) / 60000));', 'const minutes = PAUSE_PALIERS_MIN[niveau - 1];'],
  moteur: ['vinted-sync-extension/background.js', "if (await secuGeste('vinted', uid, 'offre', 'auto')) break;", ''],
  observer: ['vinted-sync-extension/background.js', "        c.robot = { depuis: t };", ''],
  vc: ['vinted-sync-extension/background.js', "{ const rbVc = await secuRobotDit('vestiaire', o.compte); if (rbVc) return { accepte: false, code: rbVc.code, raison: rbVc.error }; }\n    const secuVc = await secuGeste('vestiaire', o.compte, 'reponse', 'clic');", 'const secuVc = null;'],
  lecture: ['vinted-sync-extension/background.js', "secuLectureNormale('vinted', String(uid)).catch(() => {});", ''],
};
if (MUT) {
  const noms = MUT === 'toutes' ? Object.keys(MUTATIONS) : [MUT];
  let rouges = 0;
  for (const n of noms) {
    const [f, a, b] = MUTATIONS[n];
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'secu-mut-'));
    for (const d of ['src', 'vinted-sync-extension', 'scripts']) fs.cpSync(path.join(R, d), path.join(tmp, d), { recursive: true, filter: (s) => !/node_modules|bancs[\\/]captures/.test(s) });
    const cible = path.join(tmp, f), t = fs.readFileSync(cible, 'utf8');
    if (!t.includes(a)) { console.log(`⚠️ mutation ${n} : texte introuvable`); rouges += 0; continue; }
    fs.writeFileSync(cible, t.replace(a, b));
    if (f.startsWith('src/')) spawnSync(process.execPath, [path.join(tmp, 'scripts', 'audit-securite-comptes.cjs'), '--recopie'], { encoding: 'utf8' });
    const r = spawnSync(process.execPath, [path.join(tmp, 'scripts', 'audit-securite-comptes.cjs')], { encoding: 'utf8', timeout: 240000 });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation ${n} ⇒ ${rouge ? 'ROUGE' : 'reste vert (contrôle trop faible)'}`);
    if (rouge) rouges++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`\n${rouges}/${noms.length} mutations rougissent l'audit`);
  process.exit(rouges === noms.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? '  → ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : ''}`); };
// Une heure de Paris en novembre (UTC+1) : '2026-11-11T23:30' ⇒ 22:30Z.
const paris = (s) => Date.parse(s + ':00+01:00');

(async () => {
  const S = await import(pathToFileURL(path.join(R, 'src', 'securiteComptes.js')).href);
  console.log('── R. la règle');
  const D = S.SECU_DEFAUT;
  const reg = S.secuNet({});
  // ⚠️ 5.437 (22 nov., Julien : le blocage automatique la nuit est REFUSÉ) : plus de repos de nuit ni de « si tu es là ».
  dit(!reg.repos.actif && reg.parJour === 0 && !reg.presence.actif, 'R1 défaut : AUCUN repos de nuit, pas de plafond/jour (son choix), pas de « si tu es là »');
  const nuit = S.secuDecision({ mode: 'auto', reg, maintenant: paris('2026-11-11T23:40'), compte: '111' });
  dit(nuit.ok, 'R2 23 h 40 : un geste automatique part (dans les plafonds), même sans lui derrière l’écran', nuit);
  const prog = S.secuDecision({ mode: 'programme', reg, maintenant: paris('2026-11-12T03:00'), compte: '111' });
  const ancien = S.secuDecision({ mode: 'auto', reg: S.secuNet({ repos: { actif: true, debut: 1380, fin: 480 }, presence: { actif: true, min: 30 } }), maintenant: paris('2026-11-12T03:00'), compte: '111' });
  dit(prog.ok && ancien.ok, 'R3 à 3 h : une mise en ligne programmée part ; un ancien réglage « repos 23 h → 8 h » n’arrête plus rien', { prog, ancien });
  const serie = S.secuDecision({ mode: 'serie', reg, maintenant: paris('2026-11-12T03:00'), compte: '111' });
  const suite = S.secuDecision({ mode: 'suite', reg, maintenant: paris('2026-11-12T03:00'), compte: '111' });
  dit(serie.ok && suite.ok, 'R4 ce qu’il lance lui-même (série) et la fin d’une paire déjà commencée partent même tard');
  // Décalage : différent selon le jour et le compte, jamais une minute ronde, borné.
  const decs = ['2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14'].map((j) => S.secuDecalage(j, '111', 'debut', 9));
  dit(new Set(decs).size >= 3 && decs.every((d) => Math.abs(d) <= 9) && S.secuDecalage('2026-11-11', '222', 'debut', 9) !== decs[0], 'R5 les plages bougent chaque jour et par compte (±9 min)', decs);
  const perso = S.secuReglages({ comptes: { 'vinted:111': { repos: { debut: 22 * 60, fin: 9 * 60 } } } }, 'vinted', '111');
  const perso2 = S.secuReglages({ comptes: { 'vinted:111': { repos: { debut: 22 * 60, fin: 9 * 60 } } } }, 'vinted', '222');
  dit(perso.repos.debut === 1320 && perso2.repos.debut === 1380, 'R6 le repos se règle PAR COMPTE (l’autre compte garde le défaut)');
  // 5.437 : pas de repos ⇒ pas de « réveil » ; la nuit, le même espacement que le jour (aucune rafale).
  const n3 = S.secuDecision({ mode: 'auto', reg, maintenant: paris('2026-11-12T03:00'), compte: '111', etat: { dernier: paris('2026-11-12T03:00') - 10 * 1000 } });
  const m3 = S.secuDecision({ mode: 'auto', reg, maintenant: paris('2026-11-12T12:00'), compte: '111', etat: { dernier: paris('2026-11-12T12:00') - 10 * 1000 } });
  dit(!n3.ok && !m3.ok && n3.code === 'espace' && m3.code === 'espace', 'R7 la nuit, le même espacement que le jour entre deux gestes (aucune rafale)', { n3, m3 });
  // Plafond du jour (option), plafond par type.
  const midi = paris('2026-11-12T12:00');
  const g = (n, s = 'offre', m = 'auto', pas = 120000) => Array.from({ length: n }, (_, i) => ({ t: midi - (i + 1) * pas, s, m }));
  const regJ = S.secuNet({ parJour: 5 });
  const j1 = S.secuDecision({ mode: 'auto', reg: regJ, maintenant: midi, compte: '1', presenceAt: midi, gestes: g(5, 'offre', 'auto', 600000), etat: { dernier: midi - 600000 } });
  const j2 = S.secuDecision({ mode: 'auto', reg: regJ, maintenant: midi, compte: '1', presenceAt: midi, gestes: g(4, 'offre', 'auto', 600000), etat: { dernier: midi - 600000 } });
  const j3 = S.secuDecision({ mode: 'clic', reg: regJ, maintenant: midi, compte: '1', gestes: g(5, 'offre', 'auto', 600000), etat: { dernier: midi - 600000 } });
  dit(!j1.ok && j1.code === 'jour' && j2.ok && j3.ok, 'R8 plafond du jour (son réglage) : le 6e geste automatique attend demain ; son clic passe', { j1, j2 });
  const regT = S.secuNet({ parType: { favori: 3 } });
  const t1 = S.secuDecision({ mode: 'serie', sorte: 'favori', reg: regT, maintenant: midi, compte: '1', gestes: g(3, 'favori', 'serie', 300000), etat: { dernier: midi - 300000 } });
  const t2 = S.secuDecision({ mode: 'serie', sorte: 'offre', reg: regT, maintenant: midi, compte: '1', gestes: g(3, 'favori', 'serie', 300000), etat: { dernier: midi - 300000 } });
  dit(!t1.ok && t1.code === 'type' && t2.ok, 'R9 plafond PAR TYPE dans l’heure : 3 favoris ⇒ le 4e attend, une offre passe', { t1, t2 });
  dit(S.secuNet({ parType: { favori: 80 } }).parType.favori === 50, 'R10 un plafond par type ne dépasse jamais les 50/h');
  // Pas de rafale.
  const r0 = S.secuDecision({ mode: 'auto', reg, maintenant: midi, compte: '1', presenceAt: midi, etat: { dernier: midi - 5000 } });
  const r0b = S.secuDecision({ mode: 'auto', reg, maintenant: midi, compte: '1', presenceAt: midi, etat: { dernier: midi - 39000 } });
  const r1 = S.secuDecision({ mode: 'serie', reg, maintenant: midi, compte: '1', etat: { dernier: midi - 2000 } });
  const r2 = S.secuDecision({ mode: 'clic', reg, maintenant: midi, compte: '1', etat: { dernier: midi - 1000 } });
  dit(!r0.ok && r0.code === 'espace' && r0.jusqua - midi >= 35000 && (r0b.ok ? r0b.attendreMs > 0 : true) && r1.ok && r1.attendreMs >= 6000 && r1.attendreMs <= 25000 && r2.ok && r2.attendreMs === 2000,
    'R11 jamais de rafale : 40 s (+ tirage) entre deux gestes automatiques, 8–14 s dans une série qu’il lance, 3 s entre deux clics ; l’extension n’attend jamais plus de 25 s', { r0, r1, r2 });
  const cibles = [1, 2, 3, 4, 5, 6].map((k) => S.secuCible(40000, midi + k * 77777));
  dit(new Set(cibles).size === 6 && cibles.every((c) => c >= 40000 && c <= 72000), 'R12 l’espacement varie d’un geste à l’autre (jamais régulier)', cibles);
  let rondes = 0; for (let i = 0; i < 400; i++) { const v = S.secuDelaiVariable(60000, 120000 + (i % 3) * 60000, () => (i % 7) / 7); if (v % 60000 < 1500 || v % 60000 > 58500) rondes++; }
  dit(rondes === 0, 'R13 délais variables : jamais une minute ronde', rondes);
  // Prudence / robot / arrêt.
  const p1 = S.secuDecision({ mode: 'auto', reg, maintenant: midi, compte: '1', presenceAt: midi, etat: { prudence: { jusqua: midi + 3600000 } } });
  const p2 = S.secuDecision({ mode: 'clic', reg, maintenant: midi, compte: '1', etat: { prudence: { jusqua: midi + 3600000 }, dernier: midi - 5000 } });
  dit(!p1.ok && p1.code === 'prudence' && p1.jusqua === midi + 3600000 && p2.ok && p2.attendreMs === 15000, 'R14 prudence : l’automatique s’arrête jusqu’à l’heure dite ; un clic passe, plus lentement (20 s)', { p1, p2 });
  const b1 = S.secuDecision({ mode: 'clic', reg, maintenant: midi, compte: '1', etat: { robot: { depuis: midi - 1 } } });
  dit(!b1.ok && b1.code === 'robot', 'R15 contrôle anti-robot : même un clic ne part plus', b1);
  const a1 = S.secuDecision({ mode: 'serie', reg, maintenant: midi, compte: '1', arret: true });
  const a2 = S.secuDecision({ mode: 'clic', reg, maintenant: midi, compte: '1', arret: true });
  dit(!a1.ok && a1.code === 'arret' && a2.ok, 'R16 « Tout arrêter » coupe tout l’automatique (séries comprises), pas son clic');
  dit(S.secuArretEffectif([{ s: 'arret', at: 10 }, { s: 'relance', at: 20 }]).arrete === false && S.secuArretEffectif([{ s: 'relance', at: 10 }, { s: 'arret', at: 30 }]).arrete === true, 'R17 arrêt / relance : le dernier geste fait foi, d’où qu’il vienne');
  // Présence.
  const pr1 = S.secuDecision({ mode: 'auto', reg, maintenant: midi, compte: '1', presenceAt: midi - 31 * 60000 });
  const pr2 = S.secuDecision({ mode: 'auto', reg, maintenant: midi, compte: '1', presenceAt: midi - 10 * 60000 });
  const pr3 = S.secuDecision({ mode: 'auto', reg, maintenant: midi, compte: '1' });
  dit(pr1.ok && pr2.ok && pr3.ok, 'R18 (5.437) « n’agir que si tu es là » n’arrête plus les automatisations (la nuit, il n’est pas là)', { pr1, pr3 });
  // Journée calme.
  const regC = S.secuNet({ calme: [S.secuParis(midi).dow] });
  const c1 = S.secuDecision({ mode: 'auto', reg: regC, maintenant: midi, compte: '1', presenceAt: midi });
  const c2 = S.secuDecision({ mode: 'auto', reg: S.secuNet({ calmeDates: [S.secuParis(midi).jour] }), maintenant: midi, compte: '1', presenceAt: midi });
  dit(!c1.ok && c1.code === 'calme' && !c2.ok && c2.code === 'calme', 'R19 journée calme (jour de la semaine, ou une date posée) : rien d’automatique');
  // Rodage. (31 déc., Julien : « 38 minutes pour une publication… même pour les nouveaux, même pour les nouveaux ») : ÉTEINT par
  //   défaut ; la règle ne joue plus que si LUI l'allume (case « Compte récent : démarrer doucement »).
  const regDef = S.secuNet({});
  const roDef = S.secuRodage({ ventes: 2, ageJours: 3 }, regDef);
  const rodDef = S.secuDecision({ mode: 'serie', reg: regDef, maintenant: midi, compte: '1', profil: { ventes: 1 }, gestes: g(10, 'baisse', 'serie', 200000), etat: { dernier: midi - 200000 } });
  dit(regDef.rodage === false && roDef === null && !(rodDef && rodDef.code === 'rodage'), 'R20a par défaut, un compte neuf (3 j, 2 ventes) n’est PAS bridé : aucun démarrage en douceur', { rodage: regDef.rodage, roDef, rodDef });
  const regRo = S.secuNet({ rodage: true });
  const ro = S.secuRodage({ ventes: 2, ageJours: null }, regRo), ro2 = S.secuRodage({ ventes: 50, ageJours: 400 }, regRo), ro3 = S.secuRodage({}, regRo);
  const rod = S.secuDecision({ mode: 'serie', reg: regRo, maintenant: midi, compte: '1', profil: { ventes: 1 }, gestes: g(10, 'baisse', 'serie', 200000), etat: { dernier: midi - 200000 } });
  dit(ro && ro.heure === 10 && ro2 === null && ro3 === null && !rod.ok && rod.code === 'rodage', 'R20 s’il l’allume : compte récent (LU) : 10/h au plus ; ancien : rien ; pas lu : rien d’inventé', { ro, rod });
  // Retry-After et détection.
  dit(S.secuRetryAfterMs('120', 0) === 120000 && S.secuRetryAfterMs('n’importe quoi', 0) === 0 && S.secuRetryAfterMs('999999', 0) === 24 * 3600000, 'R21 Retry-After lu en secondes (ou date), borné à 24 h');
  dit(S.secuDefi({ status: 403, json: { url: 'https://geo.captcha-delivery.com/captcha/?initialCid=x' } }) === 'robot'
    // ⚠️ (31 déc., release) RÉ-ANCRÉ sur <verif-prouvee-regle> — Julien : « ça met que le site demande une vérification alors que c'est
    //    totalement faux ». `x-datadome: protected` accompagne TOUTE réponse de Vinted (un 403 ordinaire compris) : seul, il ne prouve
    //    aucun défi. Un VRAI défi reste reconnu : `x-datadome: blocked`, `x-dd-b`, la page du défi (adresse captcha-delivery,
    //    « Just a moment », Cloudflare), sur un refus 403/429.
    && S.secuDefi({ status: 403, entetes: { 'x-datadome': 'protected' } }) === ''
    && S.secuDefi({ status: 403, entetes: { 'x-datadome': 'blocked' } }) === 'robot'
    && S.secuDefi({ status: 403, entetes: { 'x-datadome': 'protected', 'x-dd-b': '1' } }) === 'robot'
    && S.secuDefi({ status: 403, texte: '<html><head><title>Just a moment...</title></head><body>cf-chl</body></html>' }) === 'robot'
    && S.secuDefi({ status: 429, texte: '<html><body><iframe src="https://geo.captcha-delivery.com/captcha/?initialCid=x"></iframe></body></html>' }) === 'robot'
    && S.secuDefi({ status: 200, entetes: { 'cf-mitigated': 'challenge' } }) === 'robot'
    && S.secuDefi({ status: 400, entetes: { 'x-datadome': 'protected' }, json: { code: 99, message: 'captcha' } }) === ''
    && S.secuDefi({ status: 200, entetes: { 'x-datadome': 'protected', 'content-type': 'application/json' }, json: { ok: 1 } }) === ''
    && S.secuDefi({ status: 403, json: { message: 'Ton compte est restreint pour activité automatisée' } }) === 'restreint'
    && S.secuDefi({ status: 200, json: { item: { description: 'pas de captcha ici' } } }) === ''
    && S.secuDefi({ status: 429, json: {} }) === '', 'R22 contrôle anti-robot reconnu (DataDome, captcha), restriction reconnue, une annonce qui dit « captcha » ne l’est pas');
  // La phrase.
  const ph = S.secuPhrase({ plateforme: 'vinted', compte: '1', etat: { robot: { depuis: 1 } }, maintenant: midi });
  const ph2 = S.secuPhrase({ plateforme: 'vestiaire', compte: '1', etat: {}, maintenant: midi, aujourdhui: 4 });
  dit(ph.niveau === 'robot' && S.secuTexte(S.SECU_PHRASES, ph.cle, ph.v) === 'Vinted vérifie ton compte · fais la vérification toi-même sur vinted.fr' && S.secuTexte(S.SECU_PHRASES, ph2.cle, ph2.v) === 'Calme · 4 gestes de VRM aujourd’hui', 'R23 une phrase par compte (vérification, calme)');
  // La phrase de l'app = celle de l'extension = celle de fr.js.
  const fr = (await import(pathToFileURL(path.join(R, 'src', 'i18n', 'langues', 'fr.js')).href)).default;
  const ecarts = Object.keys(S.SECU_PHRASES).filter((k) => fr['securite.phrase.' + k] !== S.SECU_PHRASES[k]);
  dit(!ecarts.length, 'R24 les phrases de fr.js sont celles de la règle (une seule source)', ecarts);

  console.log('\n── C. la copie dans l’extension');
  const app = BLOC_RE.exec(fs.readFileSync(path.join(R, 'src', 'securiteComptes.js'), 'utf8'));
  const ext = BLOC_RE.exec(fs.readFileSync(SRC_BG, 'utf8'));
  dit(!!app && !!ext && app[1].trim() === ext[1].trim(), 'C1 le bloc <securite-comptes-regle> de background.js est la copie exacte de src/securiteComptes.js', !ext ? 'absent de l’extension' : 'différent : --recopie');

  console.log('\n── E. le vrai background.js (vm)');
  const { faireFond } = require('./_fond-vm.cjs');
const { filCapte } = require('./_fil-capte-vm.cjs');   // (5.398) le fil relu avant le geste
  const UID = '111';
  const conv = (oid, price) => ({ capturedAt: new Date().toISOString(), payload: { conversation: { id: '8' + oid, description: 'Paire', opposite_user: { id: 500, feedback_reputation: 0.96, review_count: 40 /* (22 nov.) 5.430 : la note LUE */ }, transaction: { item_id: '9' + oid },
    messages: [{ entity_type: 'offer_request_message', entity: { user_id: 500, current: true, status: 10, status_title: '', price: { amount: String(price) }, transaction_id: 7000 + oid, offer_request_id: oid } }] } } });
  const monter = ({ reglages, store = {}, presence = Date.now() - 60000, vinted } = {}) => {
    const lignes = { main: { capturedAt: new Date().toISOString(), vinted_offres_auto: true, vinted_annonce_numeros: { '91': { min: 10 } }, vinted_offres_garde: { v: 1, at: Date.now(), items: [], complet: true }, ...(reglages ? { vrm_securite_comptes: reglages } : {}) },
      [`harvest_${UID}_conv_1`]: conv(1, 50), [`harvest_${UID}_listings`]: { capturedAt: new Date().toISOString(), payload: { items: [{ id: 91, title: 'Paire', price: { amount: '60' } }] } } };   /* (22 nov., intégration) 5.432 : le prix ACTUEL lu (garde du prix) */
    if (presence) store.vrmSecu = Object.assign({ presence: { vinted: presence } }, store.vrmSecu || {});
    // L'offre a déjà été vue (délai aléatoire passé) : elle est due.
    store.vrmOffresPrevues = { '1': { at: Date.now() - 1000, uid: UID, quoi: 'accept' } };
    return faireFond({ src: SRC_BG, lignes, store, vinted: filCapte(lignes, vinted || ((r) => ({ status: 200, body: {} }))) });
  };
  const accepts = (f) => f.j.vinted.filter((x) => /offer_requests\/1\/accept$/.test(x.chemin)).length;
  // Repos toute la journée (début = fin - 1 min : 24 h de repos moins 1 min, décalage 0).
  const p = S.secuParis(Date.now());
  const toujours = { plateformes: { vinted: { repos: { actif: true, debut: Math.floor((p.min + 2) % 1440), fin: Math.floor((p.min + 1) % 1440) }, varierMin: 0 } } };
  let f = monter({ reglages: toujours });
  if (typeof f.ctx.secuGeste !== 'function') { dit(false, 'E0 secuGeste existe dans background.js'); }
  try { await f.ctx.autoAccepterOffres(UID); } catch (_) {}
  dit(accepts(f) === 1, 'E1 (5.437) un ancien « repos » réglé sur 24 h n’arrête plus le moteur d’offres : l’offre part (une fois, dans les plafonds)', accepts(f));
  f = monter({ reglages: { plateformes: { vinted: { repos: { actif: false } } } } });
  try { await f.ctx.autoAccepterOffres(UID); } catch (_) {}
  dit(accepts(f) === 1, 'E2 hors repos, lui présent : l’offre part (une fois)', accepts(f));
  f = monter({ reglages: { plateformes: { vinted: { repos: { actif: false } } } }, presence: Date.now() - 3 * 3600000 });
  try { await f.ctx.autoAccepterOffres(UID); } catch (_) {}
  dit(accepts(f) === 1, 'E3 (5.437) onglet pas utilisé depuis 3 h (il dort) : l’offre part quand même', accepts(f));
  f = monter({ reglages: { plateformes: { vinted: { repos: { actif: false } } }, evts: [{ s: 'arret', at: Date.now() - 1000, par: 'app' }] } });
  try { await f.ctx.autoAccepterOffres(UID); } catch (_) {}
  dit(accepts(f) === 0, 'E4 « Tout arrêter » posé dans VRM : le moteur s’arrête', accepts(f));
  // Captcha DataDome sur un clic : le compte s'arrête, plus rien ne part, même un clic.
  f = monter({ reglages: { plateformes: { vinted: { repos: { actif: false } } } }, vinted: (r) => (/replies$/.test(r.chemin) ? { status: 403, body: { url: 'https://geo.captcha-delivery.com/captcha/?initialCid=abc' } } : { status: 200, body: {} }) });
  let r = null;
  try { r = await f.ctx.executerPourApp({ method: 'POST', endpoint: '/api/v2/conversations/55/replies', uid: UID, body: { message: 'Bonjour' } }, { origin: 'https://vrm.center' }); } catch (e) { r = { err: String(e) }; }
  const etat = (f.store.vrmSecu && f.store.vrmSecu.comptes && f.store.vrmSecu.comptes['vinted:' + UID]) || {};
  dit(!!etat.robot, 'E5 réponse DataDome (captcha) : le compte passe en « vérification »', { r, etat });
  const avant = f.j.vinted.length;
  let rb = null;
  try { rb = await f.ctx.executerPourApp({ method: 'POST', endpoint: '/api/v2/conversations/56/replies', uid: UID, body: { message: 'Re' } }, { origin: 'https://vrm.center' }); } catch (e) { rb = { err: String(e) }; }
  dit(f.j.vinted.length === avant && rb && rb.ok === false && /vérifie ton compte/.test(String(rb.error || '')), 'E6 après le contrôle anti-robot, AUCUNE nouvelle tentative (même un clic), et c’est dit', { rb, n: f.j.vinted.length - avant });
  try { await f.ctx.storeHarvest('www.vinted.fr', 'profile', UID, JSON.stringify({ user: { id: 111, login: 'x' } })); } catch (_) {}
  await new Promise((ok) => setTimeout(ok, 30));
  const etat2 = (f.store.vrmSecu.comptes['vinted:' + UID]) || {};
  // (12 nov., intégration 5.372) Vinted : UNE prudence par compte — celle de 5.357 (`vrmPrudence`, 24 h, 20/h) ;
  // la sécurité des comptes n'en pose plus une seconde (`vrmSecu…prudence`).
  const prU = (f.store.vrmPrudence || {})[UID] || {};
  dit(!etat2.robot && Number(prU.jusqua) > Date.now() && !(etat2.prudence && Number(etat2.prudence.jusqua) > Date.now()), 'E7 une lecture normale (sa page Vinted) lève l’arrêt ; LA prudence du compte le remplace (une seule)', { etat2, prU });
  // Retry-After : le 429 qui demande 3 h ⇒ pause d'au moins 3 h (le palier dit 15 min) + prudence.
  f = monter({ reglages: { plateformes: { vinted: { repos: { actif: false } } } }, vinted: (q) => (/replies$/.test(q.chemin) ? { status: 429, body: {}, headers: { 'Retry-After': '10800' } } : { status: 200, body: {} }) });
  try { await f.ctx.executerPourApp({ method: 'POST', endpoint: '/api/v2/conversations/57/replies', uid: UID, body: { message: 'Re' } }, { origin: 'https://vrm.center' }); } catch (_) {}
  await new Promise((ok) => setTimeout(ok, 30));
  const pz = f.store.vrmPauseVinted || {};
  const pr = (f.store.vrmPrudence || {})[UID] || {};   // (12 nov.) la prudence unique du compte (5.357)
  const prSecu = ((f.store.vrmSecu.comptes || {})['vinted:' + UID] || {}).prudence || null;
  dit(!(prSecu && Number(prSecu.jusqua) > Date.now()), 'E8 un 429 ne pose qu’UNE prudence (pas de seconde dans la sécurité des comptes)', prSecu);
  dit(Number(pz.jusqua) - Date.now() > 2.9 * 3600000 && Number(pr.jusqua) - Date.now() > 2.9 * 3600000, 'E8 Retry-After 3 h respecté (pause ≥ 3 h, palier 15 min) et prudence sur ce compte', { pause: pz.jusqua && Math.round((pz.jusqua - Date.now()) / 60000), prudence: pr.jusqua && Math.round((pr.jusqua - Date.now()) / 60000) });
  // Le plafond horaire est inchangé.
  const bgTxt = fs.readFileSync(SRC_BG, 'utf8');
  dit(/const ACTIONS_MAX_HEURE = 50;/.test(bgTxt) && /const RESERVE_GESTES = 5;/.test(bgTxt) && /const LECTURES_MAX_HEURE = 20;/.test(bgTxt), 'E9 50 actions/h, réserve 5, 20 lectures/h : inchangés');
  // Vestiaire : répondre passe par la sécurité (contrôle anti-robot ⇒ rien ne part).
  f = monter({});
  f.store.vrmSecu = { comptes: { 'vestiaire:4242': { robot: { depuis: Date.now() - 1000 } } } };
  f.store.vcEnvoiRecette = undefined;
  let vc = null;
  try {
    f.ctx.ongletVestiaire = async () => ({ ok: true, compte: '4242', tabId: 9 });
    f.lignes['vc_fil_conv1'] = { compte: '4242' };
    f.store.vrmVcRecette = { recette: { rejouable: true } };
    // (intégration 21 nov.) Depuis la 5.412 (vc-ecrire), répondre sur Vestiaire passe par la PAGE : le champ et le bouton appris
    // d'un envoi à la main (`vrmVcUi`), l'onglet ouvert sur CETTE conversation. Sans eux l'envoi s'arrêtait avant la sécurité
    // (« pas appris ») et E10 ne jugeait plus le contrôle anti-robot : ils sont posés, la garde jugée est bien celle du robot.
    f.store.vrmVcUi = { champ: { sel: 'textarea' }, envoi: { sel: 'button' } };
    try { const tg = f.ctx.chrome.tabs.get; f.ctx.chrome.tabs.get = async (id) => (id === 9 ? { id: 9, url: 'https://www.vestiairecollective.com/messages/conv1' } : tg(id)); } catch (_) {}
    vc = await f.ctx.repondreVestiaire({ conv: 'conv1', texte: 'Bonjour' });
  } catch (e) { vc = { err: String(e) }; }
  dit(vc && vc.accepte === false && /vérifie ton compte/.test(String(vc.raison || '')), 'E10 Vestiaire : après un contrôle anti-robot, « Envoyer sur Vestiaire » ne part plus, dit', vc);

  // ── (intégration 11nov-g2) Les gestes NEUFS des autres lots passent par la même couche ──
  // Baisse de prix Vestiaire (vestiaire-plus), baisse de prix et republication Leboncoin (lbc-plus).
  const envoisPage = [];
  const monterGeste = ({ robot = null, page = null } = {}) => {
    const g = monter({});
    if (robot) g.store.vrmSecu = { comptes: { [robot]: { robot: { depuis: Date.now() - 1000 } } } };
    envoisPage.length = 0;
    g.ctx.chrome.tabs.sendMessage = (id, m, a3, a4) => { if (m && m.from === 'vrm-fond' && m.action !== 'lbcEcrirePret') envoisPage.push(m.action); const cb = [a3, a4].find((x) => typeof x === 'function'); const rep = m && m.action === 'lbcEcrirePret' ? { ok: true, canal: true } : page ? page(m) : null; if (cb) { cb(rep); return undefined; } return Promise.resolve(rep); };
    g.ctx.ongletVestiaire = async () => ({ ok: true, compte: '4242', tabId: 9 });
    g.ctx.ongletLbcDuCompte = async () => ({ ok: true, tabId: 11 });
    g.store.vrmVcRecettePrix = { recette: { rejouable: true, methode: 'PATCH', hote: 'apiv2.vestiairecollective.com', modele: '/products/{produit}', fixes: [] } };
    // 5.416 (21 nov., « on ne fait plus les requêtes ») : l'INTERFACE apprise (prix, suppression) ; l'onglet de travail a la session du compte.
    g.store.vrmLbcUi = { prix: { champ: { tag: 'input', ce: false, attrs: { name: 'price' } }, sep: '.', etapes: [{ sig: { tag: 'button', attrs: {}, mot: 'Valider' }, portee: 'page' }], page: { modele: '/compte/part/annonce/{ad}/modifier', recherche: '' } },
      supprime: { etapes: [{ sig: { tag: 'button', attrs: { 'aria-label': 'Plus d’options' } }, portee: 'ligne' }, { sig: { tag: 'button', attrs: {}, mot: 'Supprimer' }, portee: 'page' }], page: { modele: '/compte/part/mes-annonces', recherche: '' } } };
    g.ctx.attendreSessionOnglet = async () => ({ source: 'prive', compte: 'lbc-account:abcdef12-0000-4000-8000-000000000001' });
    g.lignes.vc_listings = { items: { '123456': { prix: { valeur: 100, devise: 'EUR', cle: 'price' }, compte: '4242' } } };
    g.lignes.lbc_listings = { items: { '7654321': { price: 100, account: 'lbc-account:abcdef12-0000-4000-8000-000000000001', status: 'active' } } };
    g.lignes.lbc_accounts = { accounts: {} };
    return g;
  };
  const baisseVc = { produit: '123456', avantCents: 10000, apresCents: 9500 };
  const baisseLbc = { id: '7654321', prixAvant: 100, prix: 95, confirme: true };
  let gs = monterGeste({ robot: 'vestiaire:4242' }), x = null;
  try { x = await gs.ctx.baisserPrixVestiaire(baisseVc); } catch (e) { x = { err: String(e) }; }
  dit(x && x.accepte === false && /vérifie ton compte/.test(String(x.raison || '')) && !envoisPage.includes('vcPrix'), 'E11 Vestiaire : après un contrôle anti-robot, « Baisser le prix » ne part plus (aucun ordre à la page), dit', { x, envoisPage });
  gs = monterGeste({ page: (m) => (m.action === 'vcPrix' ? { ok: true, statut: 403, defi: true, ra: '' } : null) });
  try { x = await gs.ctx.baisserPrixVestiaire(baisseVc); } catch (e) { x = { err: String(e) }; }
  const evc = ((gs.store.vrmSecu || {}).comptes || {})['vestiaire:4242'] || {};
  dit(!!evc.robot && x && x.accepte === true && x.etape === 'refuse', 'E12 Vestiaire : un défi anti-robot vu par la page pendant une baisse ⇒ ce compte s’arrête (secuObserver)', { x, evc });
  const CLBC = 'leboncoin:abcdef12-0000-4000-8000-000000000001';
  gs = monterGeste({ robot: CLBC });
  try { x = await gs.ctx.baisserPrixLbc(baisseLbc); } catch (e) { x = { err: String(e) }; }
  dit(x && x.accepte === false && /vérifie ton compte/.test(String(x.raison || '')) && !envoisPage.includes('lbcPrixAnnonce') && !envoisPage.includes('lbcGesteUI'), 'E13 Leboncoin : après un contrôle anti-robot, « Baisser le prix » ne part plus (aucun ordre à la page), dit', { x, envoisPage });
  gs = monterGeste({ page: (m) => (m.action === 'lbcGesteUI' && m.quoi === 'prix' ? { ok: true, statut: 403, defi: true, geste: true } : null) });
  try { x = await gs.ctx.baisserPrixLbc(baisseLbc); } catch (e) { x = { err: String(e) }; }
  const elb = ((gs.store.vrmSecu || {}).comptes || {})[CLBC] || {};
  dit(!!elb.robot, 'E14 Leboncoin : un défi anti-robot vu par la page pendant une baisse ⇒ ce compte s’arrête (secuObserver)', { x, elb });
  gs = monterGeste({ robot: CLBC });
  try { x = await gs.ctx.supprimeLbcDepuisApp({ id: '7654321', confirme: true, sansRetour: true, repub: true }); } catch (e) { x = { err: String(e) }; }
  dit(x && x.accepte === false && /vérifie ton compte/.test(String(x.raison || '')) && !envoisPage.includes('lbcSupprimeAnnonce') && !envoisPage.includes('lbcGesteUI'), 'E15 Republier sur Leboncoin : après un contrôle anti-robot, la suppression ne part pas, dit', { x, envoisPage });
  // « Tout arrêter » coupe aussi la republication en série Leboncoin (mode `serie`), pas une suppression seule (son clic).
  gs = monterGeste({});
  gs.lignes.main.vrm_securite_comptes = { evts: [{ s: 'arret', at: Date.now() - 1000, par: 'app' }] };
  try { x = await gs.ctx.supprimeLbcDepuisApp({ id: '7654321', confirme: true, sansRetour: true, repub: true }); } catch (e) { x = { err: String(e) }; }
  dit(x && x.accepte === false && !envoisPage.includes('lbcSupprimeAnnonce') && !envoisPage.includes('lbcGesteUI'), 'E16 « Tout arrêter » : la republication Leboncoin en série ne supprime rien', { x, envoisPage });
  // Créer sur Vinted (annonce-vinted) et le départ programmé de Republier (republier-programme) : la sorte et le mode.
  const sansCom = bgTxt.replace(/\/\/[^\n]*/g, '');
  const corpsDe = (nom) => { const i = sansCom.indexOf('async function ' + nom + '('); if (i < 0) return ''; const j = sansCom.indexOf('\nasync function ', i + 10); return sansCom.slice(i, j < 0 ? undefined : j); };
  dit(/secu:\s*\{\s*sorte:\s*'publication',\s*mode:\s*msg\.serie === true \? 'serie' : 'clic'\s*\}/.test(corpsDe('creerVintedFiche')), 'E17 Créer sur Vinted : une `publication`, `serie` quand il en lance plusieurs');
  const rv = corpsDe('recreerVinted'), rp = corpsDe('republierVinted');
  const progRe = /mode:\s*msg\.programme === true \? 'programme' : 'serie'/g;
  dit((rv.match(progRe) || []).length >= 2 && (rp.match(progRe) || []).length >= 1, 'E18 un départ programmé de Republier passe en mode `programme` (repos de nuit, journée calme) ; à l’écran, `serie`', { recreer: (rv.match(progRe) || []).length, republier: (rp.match(progRe) || []).length });

  console.log(`\n${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ exception', e && e.stack); process.exit(1); });
