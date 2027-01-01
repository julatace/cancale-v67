// ════════════════════════════════════════════════════════════════════════════
//  LA FEUILLE « L'EXTENSION » : LA SITUATION, L'ORDRE, LE REPLI, LES GESTES GARDÉS (31 déc. 2026, v19-extfeuille)
//  Julien (31 déc.) : « éteinte » alors qu'elle tournait sous un autre compte VRM ; 11 comptes = 8 écrans ; « 37 annonces » pour UNE en
//  ligne. EXÉCUTE les vraies règles (src/etatExtension/regle.js `situationVoyant`, comptes.js) sur des faits inventés.
//  `--mutation` : chaque affaiblissement, joué dans une copie, doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const DIR = path.join(__dirname, '..', 'src', 'etatExtension');
const MUTATIONS = [
  ['regle.js', 'if (ici && !allumee) return', 'if (false && ici && !allumee) return', 'autre compte VRM redit « éteinte »'],
  ['regle.js', 'x.allume && x.id !== moi', 'x.allume', 'sa vieille présence d’ici le dit « en marche »'],
  ['regle.js', "if (F.toutArrete && F.toutArrete.on === true) return", 'if (false) return', '« Tout arrêté » oublié'],
  ['regle.js', "...(F.presences === undefined ? { code: 'lecture' } : { code: 'passu', geste: 'recharger' })", "...base, code: 'eteint'", '« pas su » dit « éteinte »'],
  ['regle.js', 'x.sur++; if (t.ok) x.n++;', 'x.sur++; x.n++;', 'un geste refusé partout dit possible'],
  ['comptes.js', 'if (i.total === null || i.masquees === null || i.vente === null) return false;', '', '« pas su » replié'],
  ['comptes.js', 'return i.total === 0 && i.masquees === 0 && ', 'return i.total === 0 && ', 'des annonces masquées oubliées'],
  ['comptes.js', "if (!c || c.ouvert === true || c.etat === 'agit') return false;", '', 'un compte ouvert replié'],
  ['comptes.js', 'return visibles.length ? { visibles, replies } : { visibles: l, replies: [] };', 'return { visibles, replies };', 'liste vide'],
  ['comptes.js', '|| !(e > maintenant)) continue;', ') continue;', 'une commande périmée dite « gardée »'],
  ['comptes.js', '(b.i.total === null ? -1 : b.i.total) - (a.i.total === null ? -1 : a.i.total)', '0', 'l’ordre perdu'],
];
if (process.argv.includes('--mutation')) {
  let n = 0;
  MUTATIONS.forEach((m, i) => { const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, MUT: String(i) }, encoding: 'utf8' }); const rouge = r.status !== 0 && !/introuvable/.test(r.stdout); if (rouge) n++; console.log(`${rouge ? '✅' : '❌'} ${m[3]} ${rouge ? 'rougit' : 'RESTE VERTE'}`); });
  console.log(n === MUTATIONS.length ? '✅ chaque affaiblissement rougit' : '❌ une mutation passe'); process.exit(n === MUTATIONS.length ? 0 : 1);
}
let ok = 0, ko = 0;
const dit = (v, quoi, det) => { if (v) { ok++; console.log('✅ ' + quoi); } else { ko++; console.log('❌ ' + quoi + (det === undefined ? '' : ' — ' + JSON.stringify(det).slice(0, 300))); } };
const charger = async (f) => {
  const m = process.env.MUT === undefined ? null : MUTATIONS[Number(process.env.MUT)];
  if (!m || m[0] !== f) return import(pathToFileURL(path.join(DIR, f)).href);
  const s = fs.readFileSync(path.join(DIR, f), 'utf8'); if (!s.includes(m[1])) { console.log('❌ mutation introuvable : ' + m[1]); process.exit(1); }
  const t = path.join(DIR, `.mut-${process.pid}.mjs`); fs.writeFileSync(t, s.replace(m[1], () => m[2])); process.on('exit', () => { try { fs.unlinkSync(t); } catch (_) {} });
  return import(pathToFileURL(t).href);
};
(async () => {
  const R = await charger('regle.js'), C = await charger('comptes.js');
  const T = 1800000000000, H = 3600000, J = 24 * H, MOI = '0f0e0d0c-0000-4000-8000-000000000001', ICI = 'aaaaaaaaaaaaaaaa', AIL = 'bbbbbbbbbbbbbbbb', A = '51000001', V = '5.800.0';
  const pres = (id, age, plus = {}) => ({ id, atMs: T - age, allume: age < 180000, ver: V, nav: 'chrome', sys: 'mac', comptes: [{ site: 'vinted', id: A, nom: 'boutique' }], retenues: [], enCours: '', rt: '', ...plus });
  const absente = { present: false, appelsFinis: true, installeeIci: false, version: '', etat: undefined };
  const ici = (vrm, plus = {}) => ({ present: true, appelsFinis: true, installeeIci: true, version: V, plusieurs: [], perime: false, etat: { ok: true, vrm, vinted: { uid: A, login: 'boutique' }, ici: { appareil: ICI } }, ...plus });
  const F = (p) => ({ maintenant: T, attendue: V, capacites: {}, telephone: false, brancheEnCours: false, moi: { id: MOI, email: 'moi@x.y' }, ext: absente, presences: [], appareils: [], toutArrete: null, ebay: {}, noms: { vinted: { [A]: 'boutique' }, leboncoin: {}, vestiaire: {} }, ...p });
  const sit = (p) => { const f = F(p); return R.situationVoyant(f, R.etatVoyant(f, { comptes: [{ site: 'vinted', id: A, nom: 'boutique' }], captures: {}, maintenant: T }), T); };
  const autre = ici({ connecte: true, user_id: 'autre-0000', email: 'secret@autre.test' }), bien = ici({ connecte: true, user_id: MOI, email: 'moi@x.y' });

  let s = sit({ presences: [pres(AIL, 6 * H)] });
  dit(s.code === 'eteint' && s.vuAt === T - 6 * H && s.nav === 'Chrome · Mac' && s.geste === 'ordinateur', 'S1 éteinte : depuis quand, sur quoi, « ouvre Vinted sur ton ordinateur »', s);
  s = sit({ ext: autre, presences: [pres(ICI, 6 * H)] });
  dit(s.code === 'autre-vrm' && s.geste === 'brancher' && !JSON.stringify(s).includes('secret') && !JSON.stringify(s).includes('autre-0000'), 'S2 ici, sous un autre compte VRM : dit, avec son geste, sans jamais le nommer', s);
  s = sit({ ext: autre, presences: [pres(ICI, 60000)] });
  dit(s.code === 'autre-vrm', 'S3 passée à l’autre compte il y a une minute : sa vieille présence ne la dit pas « en marche »', s);
  s = sit({ ext: autre, presences: [pres(AIL, 30000)] });
  dit(s.code === 'marche' && s.ici === 'autre-vrm', 'S4 un autre ordinateur est en marche : « en marche », et l’écart d’ici à part', s);
  dit(sit({ ext: bien, presences: [pres(ICI, 30000)] }).code === 'marche', 'S5 branchée ici : en marche');
  dit(sit({ ext: bien, presences: [pres(ICI, 30000)], toutArrete: { on: true, at: T } }).code === 'arret', 'S6 « Tout arrêter » passe devant tout');
  s = sit({ presences: [pres(AIL, 30000, { ver: '5.700.0' })] });
  dit(s.code === 'retard' && s.geste === 'maj', 'S7 trop ancienne : à mettre à jour', s);
  // N1-N3 (1er janv. 2027) : un Chrome réinstallé six fois = UN navigateur ; jamais deux vrais confondus ; « en marche » nomme l'allumé.
  {
    const pr = (id, ver, atMs, nav = 'chrome') => ({ id, atMs, ver, appareil: { nav, systeme: 'mac' }, nav, sys: 'mac', comptes: [{ site: 'vinted', id: A }] }), H = 3600000;
    const six = R.navigateursConnus({ presences: ['5.822.3', '5.821.3', '5.771.0', '5.818.4', '5.818.2', '5.817.0'].map((v, i) => pr('ins' + i, v, T - (20 + i) * H)) }, T), r = R.rangerNavigateurs(six);
    dit(r.principaux.length === 1 && r.principaux[0].ver === '5.822.3' && r.anciens.length === 5 && r.principaux[0].comptes[0] === 'vinted:' + A, 'N1 six installations du même Chrome : un navigateur, cinq repliées', JSON.stringify([r.principaux.length, r.anciens.length]));
    const deux = R.rangerNavigateurs(R.navigateursConnus({ presences: [pr('a', '5.822.3', T - 1000), pr('b', '5.821.3', T - 2000), pr('c', '5.822.3', T - 9 * H), pr('d', '5.700.0', T - 9 * H, 'opera')] }, T));
    dit(deux.principaux.length === 4 && !deux.anciens.length, 'N2 allumé, même version ou autre navigateur : toujours en vue', JSON.stringify(deux.anciens));
    const m = sit({ presences: [pr('a', '5.822.3', T - 1000, 'opera')], appareils: [{ id: 'ext_appareil_z', atMs: T, ver: '5.500.0', nav: 'chrome', sys: 'mac' }] });
    dit(m.allumes === 1 && /Opera/.test(m.nav) && m.version === '5.822.3', 'N3 « en marche » nomme le navigateur allumé et SA version', JSON.stringify([m.code, m.nav, m.version]));
  }
  dit(sit({ presences: null }).code === 'passu' && sit({ presences: undefined }).code === 'lecture' && R.situationVoyant(null, null, T).code === 'lecture', 'S8 pas su, en lecture : jamais « éteinte »', sit({ presences: null }));
  dit(sit({ presences: null }).geste === 'recharger', 'S8b « pas su » a une issue : recharger, jamais un cul-de-sac', sit({ presences: null }));
  dit(sit({}).code === 'jamais' && sit({}).geste === 'installer' && sit({ telephone: true }).geste === 'ordinateur', 'S9 jamais vue : l’installer (sur l’ordinateur, depuis le téléphone)');
  dit(sit({ ext: { ...bien, plusieurs: ['5.700.0', V] } }).code === 'plusieurs' && sit({ ext: { ...bien, etat: null } }).code === 'muette' && sit({ ext: ici({ connecte: false }) }).code === 'sans-vrm' && sit({ ext: { ...bien, perime: true } }).code === 'perime', 'S10 deux copies, muette, sans compte, à recharger : chacune SA phrase');
  s = sit({ appareils: [{ id: 'ext_appareil_' + AIL, atMs: T - 3 * J, nav: 'opera', sys: 'windows', ver: '5.300.0' }] });
  dit(s.code === 'eteint' && s.navigateurs.length === 1 && s.navigateurs[0].allume === false, 'S11 une ancienne installation (sans présence) : « vue », jamais « jamais » ni « allumée »', s);
  for (const c of R.CODES_SITUATION) for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = (await import(pathToFileURL(path.join(DIR, '..', 'i18n', 'langues', l, 'etatExtension.js')).href)).default; if (!t['voy.s.' + c]) dit(false, `S12 la phrase de « ${c} » (${l})`); }

  const c = (id, plus = {}) => ({ site: 'vinted', id, nom: 'boutique', ouvert: false, etat: 'ferme', lu: T - J, tuiles: [], ...plus });
  const an = (enligne, aconfirmer = 0, masquees = 0) => ({ enligne, aconfirmer, masquees });
  const infos = { annonces: { 1: an(0), 2: an(1), 3: an(84), 4: an(0, 0, 7), 5: an(0), 6: an(0), 8: an(0, 1), 9: an(0) }, ventes: { 1: T - 90 * J, 2: T - 40 * J, 3: T - J, 4: T - 90 * J, 5: T - 10 * J, 6: 0, 7: T - 90 * J, 8: T - 90 * J } };
  const r = C.rangerComptes(['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((x) => c(x)), infos, T), ids = (l) => l.map((x) => x.c.id).join('');
  dit(ids(r.replies) === '16', 'C1 repliés : ni annonce, ni vente depuis 30 jours (ni masquée, ni « à confirmer », ni « pas su »)', [ids(r.visibles), ids(r.replies)]);
  dit(ids(r.visibles) === '3285' + '497', 'C2 l’ordre : le plus d’annonces, puis la vente la plus récente ; « pas su » en dernier', ids(r.visibles));
  dit(ids(C.rangerComptes([c('2'), c('1', { ouvert: true, etat: 'agit' })], infos, T).visibles) === '12', 'C3 le compte ouvert d’abord, jamais replié');
  dit(C.rangerComptes([c('1'), c('6')], infos, T).visibles.length === 2, 'C4 tous en sommeil : rien n’est replié (jamais une liste vide)');
  dit(C.rangerComptes([c('1'), c('6')], { annonces: null, ventes: null }, T).replies.length === 0 && C.infosCompte(c('1'), null).total === null, 'C5 lecture ratée : rien replié, « — », jamais 0');
  dit(C.infosCompte(c('8'), infos).total === 1, 'C6 « à confirmer » compte parmi SES annonces (la date est dite à côté)');
  const v = C.ventesRecentesDe([{ id: 'harvest_9_orders_sold', cap: 'x', a: '2026-12-01T00:00:00Z', b: '2026-12-09T00:00:00Z', c: null }, { id: 'harvest_8_orders_sold', cap: 'x', a: null }, { id: 'harvest_7_orders_sold', cap: null, a: null }]);
  dit(v[9] === Date.parse('2026-12-09T00:00:00Z') && v[8] === 0 && !(7 in v), 'C7 la vente la plus récente ; liste lue et vide = 0 ; jamais lue = pas su', v);
  const g = C.gestesGardes([{ id: 'cmd_dist_aaaaaaaa1', etat: 'attente', geste: 'republier', expire: String(T + H) }, { id: 'cmd_dist_aaaaaaaa2', etat: 'attente', geste: 'republier', expire: String(T + 2 * H) }, { id: 'cmd_prix_aaaaaaaa3', etat: 'attente', geste: null, expire: String(T + 3 * H) },
    { id: 'cmd_dist_aaaaaaaa4', etat: 'attente', geste: 'prix', expire: String(T - 1) }, { id: 'cmd_dist_aaaaaaaa5', etat: 'pris', geste: 'prix', prisLe: String(T - 60000), expire: String(T + H) }, { id: 'cmd_dist_aaaaaaaa6', etat: 'pris', geste: 'prix', prisLe: String(T - H), expire: String(T + H) }], T);
  dit(g.n === 3 && g.fin === T + H && g.gestes[0].geste === 'republier' && g.gestes[0].n === 2 && g.cours.length === 1, 'G1 gardés : ceux qui attendent et ne sont pas périmés ; en cours : pris depuis moins de 15 min', g);
  dit(C.gestesGardes(null, T) === null, 'G2 lecture ratée : « pas su », jamais 0');
  const e = R.gestesEnsemble({ comptes: [{ tuiles: [{ id: 'prix', ok: false }, { id: 'lire', ok: false }] }, { tuiles: [{ id: 'prix', ok: true }, { id: 'lire', ok: false }] }] });
  dit(e.gestes.length === 2 && e.gestes.find((x) => x.id === 'prix').ok && !e.gestes.find((x) => x.id === 'lire').ok, 'G3 un geste : dit une fois, possible si au moins un compte passe la porte', e);
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
