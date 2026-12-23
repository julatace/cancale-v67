#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
// AUDIT : LE PARCOURS DE DÉMARRAGE (23 déc. 2026, lot accueil-parcours)
//   node scripts/audit-parcours-essai.cjs            (les contrôles)
//   node scripts/audit-parcours-essai.cjs --prouve   (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
// ═════════════════════════════════════════════════════════════════════════════
// Exécute la VRAIE règle (src/parcoursEssai/regle.js) et la VRAIE route (api/_lib/parcours-essai.js, `mode=parcours`) sur
// une fausse base à la forme PostgREST (aucune donnée réelle, dépôt PUBLIC) :
//   P1 une étape n'est faite que PROUVÉE (« pas su » ≠ fait, 0 = à faire) ; avant l'extension, les gestes « attendent » ;
//   P2 une étape rangée au serveur reste faite (une lecture ratée ne la défait pas) ; la fête : une à la fois, une fois ;
//   P3 « ce que VRM a fait » : une ligne pas sue = « — », hors du total, total dit « au moins » ;
//   P4 l'écran de fin : seulement essai FINI (dit par le serveur), une fois, jamais au propriétaire ;
//   P5 la route : une étape ne se redate jamais, une date future est refusée, `recapVu` seulement après l'essai,
//      une lecture ratée n'écrit RIEN (503), un champ hors liste n'est jamais rangé ; la liste des étapes = celle de l'app.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const RACINE_DEPOT = path.resolve(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : RACINE_DEPOT;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };

const MUTATIONS = [
  ['src/parcoursEssai/regle.js', 'pas su compté fait', "    let etat = n === undefined ? 'lecture' : n === null ? 'passu' : n > 0 ? 'fait' : 'afaire';", "    let etat = n === undefined ? 'lecture' : n === null ? 'fait' : n > 0 ? 'fait' : 'afaire';"],
  ['src/parcoursEssai/regle.js', 'faits du serveur ignorés', "  return (Array.isArray(etapes) ? etapes : []).map((x) => (f[x.cle] && x.etat !== 'fait' ?", "  return (Array.isArray(etapes) ? etapes : []).map((x) => (false ?"],
  ['src/parcoursEssai/regle.js', 'fête répétée', "  const vues = new Set(Array.isArray(fetes) ? fetes : []);", '  const vues = new Set();'],
  ['src/parcoursEssai/regle.js', 'récap montré deux fois', "  if (!essai || essai.fini !== true || recapVu) return false;", "  if (!essai || essai.fini !== true) return false;"],
  ['src/parcoursEssai/regle.js', 'ligne pas sue dans le total', "  const sues = lignes.filter((l) => l.n != null);", '  const sues = lignes;'],
  ['api/_lib/parcours-essai.js', 'étape redatée', "    if (!ETAPES_PARCOURS_SERVEUR.includes(k) || out.faits[k]) continue;", '    if (!ETAPES_PARCOURS_SERVEUR.includes(k)) continue;'],
  ['api/_lib/parcours-essai.js', 'date future acceptée', "    if (!t || Date.parse(t) > maintenant + 5 * 60000) continue;", '    if (!t) continue;'],
  ['api/_lib/parcours-essai.js', 'récap avant la fin de l’essai', "  if (d.recapVu === true && essaiFini && !out.recapVu)", '  if (d.recapVu === true && !out.recapVu)'],
  ['api/_lib/parcours-essai.js', 'lecture ratée ⇒ écriture', "    if (lu === undefined) return repondre(res, 503, { ok: false, raison: 'pas-su' });   // lecture ratée : rien n'est écrit", "    if (lu === undefined) { const e = await ecrire(u.id, { existe: false, data: null }, fusionner(null, corps, { maintenant, essaiFini }) || {}); return repondre(res, 200, { ok: e === 'ok' }); }"],
];
if (process.argv.includes('--prouve')) {
  const copier = (dest) => { for (const d of ['api', 'src/parcoursEssai', 'src/accueil']) fs.cpSync(path.join(RACINE_DEPOT, d), path.join(dest, d), { recursive: true }); fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(dest, 'package.json')); };
  const lancer = (dest) => { try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: dest }, stdio: 'pipe', timeout: 60000 }); return 0; } catch (e) { return String(e.stdout || '').split('\n').filter((l) => l.startsWith('❌')); } };
  const temoin = fs.mkdtempSync(path.join(os.tmpdir(), 'pe-')); copier(temoin);
  const t = lancer(temoin); console.log((t === 0 ? '✅' : '❌') + ' témoin : la copie non mutée est verte'); fs.rmSync(temoin, { recursive: true, force: true });
  let n = 0;
  for (const [F, nom, avant, apres] of MUTATIONS) {
    const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'pe-mut-')); copier(dest);
    const f = path.join(dest, F), src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte visé introuvable`); fs.rmSync(dest, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, src.replace(avant, apres));
    const r = lancer(dest);
    if (r !== 0) { n++; console.log(`✅ mutation « ${nom} » → ${r.length} rouge(s)\n      ${r[0] || ''}`); } else console.log(`❌ mutation « ${nom} » : l'audit reste VERT`);
    fs.rmSync(dest, { recursive: true, force: true });
  }
  console.log(`\n${n}/${MUTATIONS.length} mutations attrapées.`);
  process.exit(t === 0 && n === MUTATIONS.length ? 0 : 1);
}

process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc_pe';
process.env.SUPABASE_URL = 'https://banc.supabase.test';
const U = '00000031-0000-4000-8000-000000000000';
let ligne = null, lectureKo = false, ecritures = 0;
global.fetch = async (url, o = {}) => {
  const u = String(url), m = o.method || 'GET';
  const rep = (status, corps) => ({ ok: status >= 200 && status < 300, status, json: async () => corps, text: async () => JSON.stringify(corps) });
  if (!u.includes('/rest/v1/app_data')) return rep(404, null);
  if (m === 'GET') return lectureKo ? rep(503, null) : rep(200, ligne ? [{ data: ligne }] : []);
  ecritures++;
  if (m === 'POST') { ligne = JSON.parse(o.body)[0].data; return rep(201, null); }
  if (m === 'PATCH') { ligne = JSON.parse(o.body).data; return rep(200, [{ id: 'vrm_parcours' }]); }
  return rep(405, null);
};

(async () => {
  const R = await import(path.join(RACINE, 'src/parcoursEssai/regle.js'));
  const S = await import(path.join(RACINE, 'api/_lib/parcours-essai.js'));
  const pp = (etat) => ({ etat });

  await essaie('P1', async () => {
    const avant = R.etapesParcours({ extension: pp('afaire'), dressing: pp('afaire'), numeros: 3, benefice: null, colis: 0, republier: 0, favoris: undefined });
    const e = Object.fromEntries(avant.map((x) => [x.cle, x.etat]));
    dit(e.compte === 'fait', 'P1 le compte est toujours la 1re étape, faite', e);
    dit(avant[0].cle === 'compte' && avant.length === 8, 'P1 huit étapes, le compte en tête', avant.map((x) => x.cle));
    dit(e.numeros === 'fait', 'P1 une donnée lue (3 N°) prouve l’étape', e);
    dit(e.benefice === 'passu', 'P1 « pas su » n’est pas fait', e);
    dit(e.colis === 'afaire', 'P1 0 bordereau = à faire', e);
    dit(e.republier === 'attend' && e.favoris === 'attend' && e.dressing === 'attend', 'P1 avant l’extension, les gestes Vinted attendent', e);
    const st = R.etatParcours(avant);
    dit(st.faites === 2 && st.total === 8 && st.courante === 'extension', 'P1 progression 2/8, courante = extension', st);
  });

  await essaie('P2', async () => {
    const lues = R.etapesParcours({ extension: pp('fait'), dressing: pp('fait'), numeros: null, benefice: 0, colis: 2, republier: 0, favoris: 0 });
    const avec = R.avecFaits(lues, { numeros: '2026-12-22T10:00:00.000Z' });
    dit(avec.find((x) => x.cle === 'numeros').etat === 'fait', 'P2 une étape rangée au serveur reste faite malgré une lecture ratée', avec);
    const ar = R.faitsARanger(avec, { numeros: '2026-12-22T10:00:00.000Z' }, Date.parse('2026-12-23T10:00:00Z'));
    dit(ar.colis && !ar.numeros && !ar.benefice, 'P2 seules les étapes neuves prouvées se rangent', ar);
    dit(R.feteAMontrer(avec, []) === 'extension', 'P2 la 1re fête : l’extension', R.feteAMontrer(avec, []));
    dit(R.feteAMontrer(avec, ['extension', 'dressing', 'numeros', 'colis']) === null, 'P2 une fête vue ne revient jamais', R.feteAMontrer(avec, ['extension', 'dressing', 'numeros', 'colis']));
  });

  await essaie('P3', async () => {
    const c = R.ceQueVrmAFait({ numeros: 10, colis: null, republier: 2, favoris: 0 });
    dit(c.lignes.find((l) => l.cle === 'colis').n === null, 'P3 une ligne pas sue reste « — »', c);
    dit(c.auMoins === true, 'P3 le total se dit « au moins »', c);
    const att = Math.round((10 * R.SECONDES_GESTE.numeros + 2 * R.SECONDES_GESTE.republier) / 60);
    dit(c.minutes === att && c.gestes === 12, 'P3 minutes et gestes sur les seules lignes sues', c);
    const vide = R.ceQueVrmAFait({});
    dit(vide.minutes === null && vide.gestes === null, 'P3 rien lu ⇒ « — », jamais 0', vide);
  });

  await essaie('P4', async () => {
    dit(R.recapAMontrer({ essai: { fini: true }, recapVu: null, plan: 'gratuit' }) === true, 'P4 essai fini, jamais vu : l’écran de fin');
    dit(R.recapAMontrer({ essai: { fini: true }, recapVu: '2026-12-26T10:00:00Z', plan: 'gratuit' }) === false, 'P4 déjà vu : plus jamais');
    dit(R.recapAMontrer({ essai: { fini: false }, plan: 'gratuit' }) === false, 'P4 essai en cours : pas d’écran de fin');
    dit(R.recapAMontrer({ essai: { fini: true }, plan: 'pro' }) === false, 'P4 abonné Tout VRM : pas d’écran de fin');
    dit(R.recapAMontrer({ essai: { fini: true }, plan: 'gratuit', proprietaire: true }) === false, 'P4 jamais au propriétaire');
    const r = R.resteEssai('2026-12-26T10:00:00Z', Date.parse('2026-12-26T05:30:00Z'));
    dit(r && r.dernierJour && r.heures === 5, 'P4 le dernier jour, le compte à rebours en heures', r);
    dit(R.resteEssai('', Date.now()) === null, 'P4 fin illisible ⇒ rien');
  });

  await essaie('P5', async () => {
    const appel = async (methode, corps, essai) => {
      let code = 0, j = null;
      const res = { status(c) { code = c; return this; }, json(x) { j = x; return this; } };
      await S.routeParcours({ method: methode }, res, corps, { utilisateurDe: async () => ({ id: U, created_at: '2026-12-23T08:00:00Z' }), essaiDe: async () => essai });
      return { code, j };
    };
    const enCours = { debut: new Date(Date.now() - 3600000).toISOString(), fin: new Date(Date.now() + 2 * 86400000).toISOString() };
    const fini = { debut: new Date(Date.now() - 4 * 86400000).toISOString(), fin: new Date(Date.now() - 86400000).toISOString() };
    ligne = null; ecritures = 0;
    const g = await appel('GET', null, enCours);
    dit(g.code === 200 && g.j.parcours && g.j.essai && g.j.essai.fini === false, 'P5 GET : parcours vide, essai en cours', g);
    const t1 = new Date(Date.now() - 60000).toISOString();
    const p1 = await appel('POST', { faits: { extension: t1, pirate: t1 }, fete: 'extension', hors: 1 }, enCours);
    dit(p1.code === 200 && p1.j.parcours.faits.extension === t1 && !('pirate' in p1.j.parcours.faits), 'P5 une étape rangée, un nom hors liste écarté', p1);
    dit(ligne && !('hors' in ligne), 'P5 aucun champ hors liste dans la ligne', ligne);
    const p2 = await appel('POST', { faits: { extension: new Date().toISOString() } }, enCours);
    dit(p2.j.parcours.faits.extension === t1, 'P5 une étape ne se redate jamais', p2.j);
    const p3 = await appel('POST', { faits: { colis: new Date(Date.now() + 86400000).toISOString() } }, enCours);
    dit(!p3.j.parcours.faits.colis, 'P5 une date future est refusée', p3.j);
    const p4 = await appel('POST', { recapVu: true }, enCours);
    dit(!p4.j.parcours.recapVu, 'P5 « récap vu » refusé tant que l’essai court', p4.j);
    const p5 = await appel('POST', { recapVu: true }, fini);
    dit(!!p5.j.parcours.recapVu && p5.j.essai.fini === true, 'P5 « récap vu » rangé une fois l’essai fini', p5.j);
    const p6 = await appel('POST', { masque: true }, fini);
    dit(p6.j.parcours.masque === true, 'P5 le parcours se masque', p6.j);
    const p8 = await appel('POST', { fetes: ['numeros', 'colis', 'pirate'] }, fini);
    dit(p8.j.parcours.fetes.includes('numeros') && p8.j.parcours.fetes.includes('colis') && !p8.j.parcours.fetes.includes('pirate'), 'P5 plusieurs fêtes rangées d’un coup, un nom hors liste écarté', p8.j.parcours.fetes);
    lectureKo = true; const n0 = ecritures;
    const p7 = await appel('POST', { faits: { colis: t1 } }, fini);
    dit(p7.code === 503 && ecritures === n0, 'P5 lecture ratée : 503 et rien n’est écrit', { code: p7.code, ecrit: ecritures - n0 });
    lectureKo = false;
    dit(JSON.stringify(S.ETAPES_PARCOURS_SERVEUR) === JSON.stringify(R.ETAPES_PARCOURS), 'P5 la liste des étapes du serveur = celle de l’app');
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
