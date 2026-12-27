#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA PUBLICATION PROGRAMMÉE (22 déc. 2026, lot publication-programmee, ext. 5.760 `publierprog`)
//  Julien : « à intervalle de 1 à 2 minutes, toutes les annonces publiées » ; un jour, une plage horaire ; « on attend que
//  l'extension soit connectée ». C'EST LUI qui lance ; l'extension exécute dans SES plafonds, au compte de l'onglet.
//  Mesures (nombres et états, jamais un libellé) :
//   P. src/serie/programme.js `planifier` : 1 min minimum devant soi, 7 j maximum, plage trop courte ⇒ refus + combien tiennent,
//      au hasard : chaque écart dans [min, max], jamais deux fois le même de suite ; fixe : régulier ; 50 au plus ;
//   F. la file (src/enAttente/fileAussi.js) : `prog` exige un compte ; jamais prise avant SON heure, jamais après SA plage,
//      jamais moins de SON écart après la dernière partie (extension revenue ⇒ même rythme, pas tout d'un coup) ; porte
//      `attendre` (une extension d'avant ne la prend jamais seule) ; le robot ne la demande pas (`prAttend`) ;
//   G. ses gestes : « maintenant » / « continuer » seulement sur une tâche en attente (prise ⇒ trop tard) ; « continuer »
//      garde SES écarts ;
//   X. le VRAI background.js (scripts/_fond-vm.cjs) : une tâche Leboncoin programmée dans 1 h ne part pas, à l'heure elle part.
//  `--prouve` (défaut) : chaque mutation doit rougir.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const R = path.join(__dirname, '..');
const BAVARD = !process.argv.includes('--calme');

const MUTATIONS = [
  ['src/serie/programme.js', 'if (a < t0 + PROG_AVANCE_MIN_MS) return', 'if (false) return', 'une heure déjà passée est acceptée'],
  ['src/serie/programme.js', "if (s === avant && hi > lo) s = s === hi ? s - 1 : s + 1;", '', 'deux fois le même écart de suite'],
  ['src/serie/programme.js', "if (z) { const tient = heures.filter((h) => h <= z).length; if (tient < N) return { ok: false, raison: 'plage-courte', tient }; }", '', 'la plage dépassée sans rien dire'],
  ['src/serie/programme.js', "if (l.some(([, j]) => j.etat !== 'attente')) return { ok: false, code: 'trop-tard' };", '', 'une tâche déjà partie reprogrammée'],
  ['src/enAttente/fileAussi.js', 'if (t < Number(p.a)) return false;', '', 'la file prend une tâche avant SON heure'],
  ['src/enAttente/fileAussi.js', 'if (Number(p.j) > 0 && t > Number(p.j)) return false;', '', 'la file continue après SA plage'],
  ['src/enAttente/fileAussi.js', 'return t - dernier >= (Number(p.e) || 0);', 'return true;', 'extension revenue : tout part d’un coup'],
  ['src/enAttente/fileAussi.js', '    job.attendre = true;\n  }', '  }', 'une extension d’avant la prendrait tout de suite'],
  ['src/enAttente/fileAussi.js', "|| !job.compte) return { ok: false, code: 'prog' };", ") return { ok: false, code: 'prog' };", 'programmée sans compte'],
  ['src/publier/pretRobot.js', '&& !j.prog &&', '&&', 'le robot demande une tâche programmée'],
];

async function charger(dossier) {
  const imp = async (rel) => import('file://' + path.join(dossier, rel) + '?t=' + Date.now() + Math.random()).catch(() => null);
  return { P: await imp('src/serie/programme.js'), FA: await imp('src/enAttente/fileAussi.js'), PR: await imp('src/publier/pretRobot.js') };
}

async function controles(dossier, bavard) {
  let ok = 0, ko = 0; const rouges = [];
  const dit = (c, m, d) => { if (c) { ok++; if (bavard) console.log('✅ ' + m); } else { ko++; rouges.push(m.slice(0, 50)); if (bavard) console.log('❌ ' + m + (d !== undefined ? '\n   ' + JSON.stringify(d).slice(0, 300) : '')); } };
  const { P, FA, PR } = await charger(dossier);
  if (!P || !FA || typeof FA.faProgDue !== 'function') { dit(false, 'src/serie/programme.js et `faProgDue` existent (la règle de la programmation)'); return { ok, ko }; }
  const T = Date.UTC(2026, 11, 22, 15, 0, 0); const MIN = 60000;
  const seq = (l) => { let i = 0; return () => l[i++ % l.length]; };

  // ── P. planifier ──
  dit(P.planifier({ n: 3, debut: T + 30000, espacement: { mode: 'fixe', min: 2 }, maintenant: T }).raison === 'trop-tot', 'P : moins d’une minute devant soi ⇒ refus');
  dit(P.planifier({ n: 3, debut: T + 8 * 86400000, espacement: { mode: 'fixe', min: 2 }, maintenant: T }).raison === 'trop-loin', 'P : plus de 7 jours ⇒ refus');
  dit(P.planifier({ n: 51, debut: T + 3600e3, espacement: { mode: 'fixe', min: 2 }, maintenant: T }).raison === 'trop', 'P : 51 articles ⇒ refus (50 au plus)');
  dit(P.planifier({ n: 3, debut: T + 3600e3, espacement: { mode: 'fixe', min: 0 }, maintenant: T }).raison === 'espacement' && P.planifier({ n: 3, debut: T + 3600e3, espacement: { mode: 'hasard', min: 3, max: 2 }, maintenant: T }).raison === 'espacement', 'P : espacement sous 1 min, ou max < min ⇒ refus');
  const f = P.planifier({ n: 4, debut: T + 3600e3, espacement: { mode: 'fixe', min: 5 }, maintenant: T });
  dit(f.ok && f.heures.join() === [0, 5, 10, 15].map((k) => T + 3600e3 + k * MIN).join() && f.ecarts.join() === [0, 5 * MIN, 5 * MIN, 5 * MIN].join(), 'P : fixe 5 min ⇒ 0, 5, 10, 15 min après le début', f);
  const h = P.planifier({ n: 40, debut: T + 3600e3, espacement: { mode: 'hasard', min: 1, max: 2 }, maintenant: T, rnd: seq([0.1, 0.1, 0.9, 0.5, 0.5, 0.99, 0]) });
  const ec = h.ok ? h.ecarts.slice(1) : [];
  dit(h.ok && ec.every((e) => e >= 60000 && e <= 120000 && e % 1000 === 0), 'P : au hasard 1–2 min ⇒ chaque écart entre 60 et 120 s, à la seconde', ec.slice(0, 8));
  dit(h.ok && ec.every((e, i) => i === 0 || e !== ec[i - 1]), 'P : jamais deux fois le même écart de suite', ec.slice(0, 8));
  const pc = P.planifier({ n: 10, debut: T + 3600e3, fin: T + 3600e3 + 12 * MIN, espacement: { mode: 'fixe', min: 2 }, maintenant: T });
  dit(pc.raison === 'plage-courte' && pc.tient === 7, 'P : 10 articles toutes les 2 min dans 12 min ⇒ refus, 7 tiennent', pc);
  dit(P.planifier({ n: 3, debut: T + 3600e3, fin: T + 3600e3, espacement: { mode: 'fixe', min: 2 }, maintenant: T }).raison === 'plage', 'P : une fin pas après le début ⇒ refus');

  // ── F. la file ──
  const cle = (v) => String(v == null ? '' : v).trim().toUpperCase().replace(/^0+(?=\d)/, '');
  const dem = (num, prog, compte = '111') => FA.faDemande({ site: 'vinted', brouillon: 'eabc' + num + 'xyz', numero: String(num), compte, prog }, null, T, cle);
  dit(dem(12, P.progDemande(T + 3600e3, 0, 0, 'p1'), '').code === 'prog', 'F : une tâche programmée exige SON compte (celui de l’onglet)');
  dit(dem(12, { a: 0, e: 0 }).code === 'prog' && dem(12, { a: T, e: -1 }).code === 'prog' && dem(12, { a: T + 10, e: 0, j: T }).code === 'prog', 'F : une forme fausse ⇒ refus, rien n’est écrit');
  const d1 = dem(1, P.progDemande(T + 3600e3, 0, T + 3 * 3600e3, 'p1')), d2 = dem(2, P.progDemande(T + 3600e3 + 2 * MIN, 2 * MIN, T + 3 * 3600e3, 'p1'));
  dit(d1.ok && d1.job.attendre === true && d1.job.prog && d1.job.prog.a === T + 3600e3, 'F : la tâche porte `prog` ET `attendre` (une extension d’avant ne la prend jamais seule)', d1);
  const L = { jobs: { [d1.cle]: d1.job, [d2.cle]: d2.job } };
  dit(FA.faProchaine(L, 'vinted', T + 3600e3 - 1000) === null, 'F : avant SON heure, la file ne prend rien');
  const p1 = FA.faProchaine(L, 'vinted', T + 3600e3 + 1000);
  dit(p1 && p1.cle === d1.cle, 'F : à SON heure, la file prend la première', p1 && p1.cle);
  const L2 = { jobs: { [d1.cle]: { ...d1.job, etat: 'fait', maj: T + 3600e3 + 30000 }, [d2.cle]: d2.job } };
  dit(FA.faProchaine(L2, 'vinted', T + 3600e3 + 2 * MIN + 1000) === null && !!FA.faProchaine(L2, 'vinted', T + 3600e3 + 30000 + 2 * MIN + 1000), 'F : la suivante attend SON écart après le départ de la précédente');
  // L'extension était éteinte : revenue 1 h après, une seule part ; la suivante attend son écart (même rythme, pas tout d'un coup).
  const tard = T + 2 * 3600e3;
  const L3 = { jobs: { [d1.cle]: { ...d1.job, etat: 'en-cours', maj: tard }, [d2.cle]: d2.job } };
  dit(FA.faProchaine(L3, 'vinted', tard + 1000) === null && !!FA.faProchaine(L3, 'vinted', tard + 2 * MIN), 'F : extension revenue en retard ⇒ au même rythme, jamais tout d’un coup');
  dit(FA.faProchaine(L, 'vinted', T + 3 * 3600e3 + 1000) === null, 'F : SA plage passée ⇒ plus rien ne part (VRM lui demande)');
  const dPlus = FA.faDemande({ site: 'vinted', brouillon: 'eabc99xyz', numero: '99', compte: '111', attendre: true }, null, T, cle);
  dit(FA.faProchaine({ jobs: { [dPlus.cle]: dPlus.job } }, 'vinted', T) === null, 'F : une tâche « plus tard » (sans programmation) attend toujours SON accord');
  dit(PR && typeof PR.prAttend === 'function' && PR.prAttend(dPlus.job) === true && PR.prAttend(d1.job) === false, 'F : le robot demande la « plus tard », jamais la programmée');

  // ── G. ses gestes ──
  const J = { [d1.cle]: d1.job, [d2.cle]: { ...d2.job, prog: { ...d2.job.prog, e: 3 * MIN } } };
  const m = P.reprogrammer(J, 'maintenant', [d2.cle], T);
  dit(m.ok && m.jobs[d2.cle].prog.a === T && m.jobs[d2.cle].prog.e === 0 && m.jobs[d1.cle] === J[d1.cle], 'G : « maintenant » : cette tâche seule, à l’instant');
  const c = P.reprogrammer(J, 'continuer', [d2.cle, d1.cle], T);
  dit(c.ok && c.jobs[d1.cle].prog.a === T + MIN && c.jobs[d2.cle].prog.a === T + MIN + 3 * MIN && c.jobs[d1.cle].prog.j === 0, 'G : « continuer » : repart dans 1 min, SES écarts gardés, plage levée', c.ok && [c.jobs[d1.cle].prog, c.jobs[d2.cle].prog]);
  dit(P.reprogrammer({ ...J, [d1.cle]: { ...d1.job, etat: 'en-cours' } }, 'maintenant', [d1.cle], T).code === 'trop-tard', 'G : une tâche déjà prise ⇒ trop tard, rien n’est changé');
  dit(P.etatProgramme(d1.job, T) === 'programmee' && P.etatProgramme(d1.job, T + 3600e3 + 1) === 'attend' && P.etatProgramme(d1.job, T + 4 * 3600e3) === 'plage', 'G : états affichés : programmée · attend l’extension · plage passée');

  // ── X. le VRAI background.js ──
  const bg = path.join(dossier, 'vinted-sync-extension/background.js');
  if (fs.existsSync(path.join(dossier, 'scripts/_fond-vm.cjs')) && fs.existsSync(bg)) {
    const { faireFond } = require(path.join(dossier, 'scripts/_fond-vm.cjs'));
    const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
    const UID = '111', LBC = 'abc-123-def', maintenant = Date.now();
    const brouillon = { id: 'eabc12345', numero: '217', titre: 'Nike Air Force 1 blanche', description: 'Très belle paire, portée deux fois.', marque: 'Nike', taille: '42', etat: 'Très bon état', prix: 80, min: '60', minAt: '2026-11-28T10:00:00Z',
      buyFromId: '8888888', dossier: { v: 1, creeAt: '2026-11-28T09:00:00Z', cle: 'deabc12345', photos: [{ id: 'p1' }] }, depot: { photos: ['p1'], couverture: 'p1' } };
    const img = 'data:image/jpeg;base64,' + Buffer.from('photo-inventee').toString('base64');
    const jl = FA.faDemande({ site: 'leboncoin', brouillon: 'eabc12345', numero: '217', compte: LBC, reponses: { categorie: 'chaussures/baskets/homme' }, prog: P.progDemande(maintenant + 3600e3, 0, 0, 'px') }, null, maintenant - 60000, cleNum);
    const lignes = { main: { vrm_fiches_neuves: { eabc12345: brouillon }, vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} },
      vrm_aussi_file: { v: 1, rev: 1, jobs: { [jl.cle]: jl.job } }, studio_photos_217: { numero: '217', photos: [{ id: 'p1', img }] }, lbc_formulaires: { formulaires: {} } };
    const onglets = [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }, { id: 9, url: 'https://www.leboncoin.fr/mes-annonces', status: 'complete' }];
    let F; try { F = faireFond({ src: bg, connecte: UID, lignes, onglets }); } catch (e) { F = null; }
    if (!F || typeof F.ctx.aussiFileTick !== 'function') dit(false, 'X : le fond se charge (aussiFileTick)');
    else {
      const C = F.ctx; C.relaisSessionOwner = async () => 'owner-banc';
      await C.chrome.storage.local.set({ vrmLbcTransport: { 9: { source: 'prive', compte: 'lbc-account:' + LBC } } });
      const appels = []; C.publierUnAussi = async (jobId, uid, art, site) => { appels.push(site); return { etat: 'publiee', id: '2900000001', lien: 'https://www.leboncoin.fr/ad/x/2900000001', relie: true, raison: '' }; };
      const etat = () => { const l = F.lignes.vrm_aussi_file; const d = l && l.data ? l.data : l; return d && d.jobs && d.jobs[jl.cle]; };
      await C.aussiFileTick('banc');
      dit(!appels.length && etat().etat === 'attente', 'X : extension allumée, onglet ouvert, mais 1 h avant SON heure ⇒ rien ne part', { appels, e: etat() && etat().etat });
      // L'heure arrive (la tâche est reprogrammée à maintenant, comme SON « Publier maintenant »).
      const l = F.lignes.vrm_aussi_file; const d = l && l.data ? l.data : l; d.jobs[jl.cle] = { ...d.jobs[jl.cle], prog: { ...d.jobs[jl.cle].prog, a: Date.now() - 1000 } };
      await C.aussiFileTick('banc');
      dit(appels.length === 1 && etat().etat === 'fait', 'X : à SON heure, le vrai fond la publie (une fois), dans le chemin de la file', { appels, e: etat() && etat().etat });
    }
  } else dit(false, 'X : scripts/_fond-vm.cjs et background.js présents');
  return { ok, ko, rouges };
}

(async () => {
  const r = await controles(R, BAVARD);
  let manque = 0;
  if (!process.argv.includes('--sans-mutations')) {
    // Le TÉMOIN : l'arbre copié, sans mutation, doit être vert (sinon une mutation « vue » ne prouverait rien).
    for (const [rel, de, vers, nom] of [['src/serie/programme.js', '', '', 'témoin (aucune mutation)'], ...MUTATIONS]) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-prog-'));
      fs.copyFileSync(path.join(R, 'package.json'), path.join(tmp, 'package.json'));   // ESM, comme le dépôt
      for (const x of ['src/serie/programme.js', 'src/enAttente/fileAussi.js', 'src/publier/pretRobot.js', 'src/depot/regles.js', 'src/publier/catalogueVinted.js', 'src/publier/champsCategorie.js']) { fs.mkdirSync(path.dirname(path.join(tmp, x)), { recursive: true }); fs.copyFileSync(path.join(R, x), path.join(tmp, x)); }
      // le fond : la copie mutée du bloc partagé y est recopiée (comme `recopier`), le reste à l'identique
      fs.mkdirSync(path.join(tmp, 'scripts'), { recursive: true }); fs.mkdirSync(path.join(tmp, 'vinted-sync-extension'), { recursive: true });
      for (const f of fs.readdirSync(path.join(R, 'scripts')).filter((n) => /^_.*\.cjs$/.test(n))) fs.copyFileSync(path.join(R, 'scripts', f), path.join(tmp, 'scripts', f));
      fs.mkdirSync(path.join(tmp, 'scripts', 'bancs'), { recursive: true }); for (const f of fs.readdirSync(path.join(R, 'scripts', 'bancs')).filter((n) => /^_.*\.cjs$/.test(n))) fs.copyFileSync(path.join(R, 'scripts', 'bancs', f), path.join(tmp, 'scripts', 'bancs', f));
      for (const f of fs.readdirSync(path.join(R, 'vinted-sync-extension')).filter((n) => /\.(js|json)$/.test(n))) fs.copyFileSync(path.join(R, 'vinted-sync-extension', f), path.join(tmp, 'vinted-sync-extension', f));
      const p = path.join(tmp, rel); const s = fs.readFileSync(p, 'utf8');
      if (de && !s.includes(de)) { console.log(`❌ mutation introuvable : ${nom}`); manque++; fs.rmSync(tmp, { recursive: true, force: true }); continue; }
      if (de) fs.writeFileSync(p, s.split(de).join(vers));
      if (rel === 'src/enAttente/fileAussi.js') { const a = fs.readFileSync(p, 'utf8'); const bp = path.join(tmp, 'vinted-sync-extension/background.js'); const b = fs.readFileSync(bp, 'utf8'); const S = '// <file-aussi-regle>', E = '// </file-aussi-regle>'; fs.writeFileSync(bp, b.slice(0, b.indexOf(S)) + a.slice(a.indexOf(S), a.indexOf(E)) + b.slice(b.indexOf(E))); }
      const m = await controles(tmp, false).catch((e) => ({ ko: 1, rouges: ['exception : ' + String(e && e.message || e).slice(0, 200)] }));
      if (!de) { console.log(`${m.ko === 0 ? '✅' : '❌'} ${nom} : ${m.ko} rouge(s) ${(m.rouges || []).join(' | ')}`); if (m.ko) manque++; fs.rmSync(tmp, { recursive: true, force: true }); continue; }
      console.log(`${m.ko > 0 ? '✅' : '❌'} mutation « ${nom} » ⇒ ${m.ko} rouge(s) — ${(m.rouges || []).join(' | ')}`);
      if (!(m.ko > 0)) manque++;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  console.log(`\n${r.ko || manque ? '❌' : '✅'} audit-publication-programmee : ${r.ok} verts, ${r.ko} rouge(s)${process.argv.includes('--sans-mutations') ? '' : ` ; ${MUTATIONS.length - manque}/${MUTATIONS.length} mutations vues`}`);
  process.exit(r.ko || manque ? 1 : 0);
})();
