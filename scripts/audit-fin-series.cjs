#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « QUAND C'EST FINI » : UNE SÉRIE = UNE NOTIFICATION (19 déc.)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « je lance une republication, je veux savoir quand mon article a été republié […] quand tout est fini ».
// EXÉCUTE la vraie route d'issue (api/_lib/distance-notif.js `notifierDistance`, appelée par `/api/push {action:'distance'}`
// à chaque issue écrite par l'extension) et la vraie porte de l'app (src/agir/porte.js `envoyerSerie`) :
//   F1 une série de 3 : tant qu'UNE commande attend, rien ne part (ni une par article) ;
//   F2 la dernière finie ⇒ UNE notification « 2 articles republiés, 1 pas fait », le refus NOMMÉ (N° + raison) ;
//   F3 tout fait ⇒ « ✅ 3 articles republiés », elle SONNE par défaut ; SON interrupteur coupé ⇒ rangée sans sonner ;
//      un refus sonne toujours ;
//   F4 un geste seul (sans lot) garde SA notification ; une lecture du lot ratée ⇒ rien (503) ;
//   F5 l'app : une série de plusieurs porte UN lot (le même sur chaque commande), un geste seul aucun ; le lot n'entre pas
//      dans l'empreinte (l'extension accepte la commande telle qu'avant) ;
//   F6 (23 déc.) les favoris : « Favoris : 12 messages envoyés · 2 non envoyés » + raison courte, UNE par lot, AUCUNE si rien
//      n'est parti ni n'a échoué, les nombres du bilan serveur, cinq langues ; une série de republications en cinq langues.
//   --mutations : chaque règle réaffaiblie ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const NM = path.join(__dirname, '..', 'node_modules');
const MUTATIONS = {
  'lot-ignore': ['api/_lib/distance-notif.js', "  if (l && RE_LOT.test(String(l.lot || ''))) return notifierLot(", "  if (false) return notifierLot("],
  'lot-pas-fini': ['api/_lib/distance-notif.js', "  if (!l.length || l.some((x) => !FINIS.includes(String(x.etat || '')))) return null;", "  if (!l.length) return null;"],
  'refus-muet': ['api/_lib/distance-notif.js', "...(coupe && !t.pas ? { discret: true } : {})", "...(coupe ? { discret: true } : {})"],
  'toujours-discret': ['api/_lib/distance-notif.js', "...(coupe && !t.pas ? { discret: true } : {})", "...({ discret: true })"],
  'lot-par-article': ['src/agir/porte.js', "avant: a.avant == null ? null : a.avant, lot });", "avant: a.avant == null ? null : a.avant, lot: lot && Math.random().toString(36).slice(2, 12) });"],
  'favoris-sans-non': ['api/_lib/fin-lot-textes.js', "n.non ? `${T.non(n.non)}${n.raison ? sep + raisonCourte(n.raison, langue) : ''}` : null", "null"],
  'favoris-rien-sonne': ['api/_lib/fin-lot-textes.js', "export const finFavorisDitQuelqueChose = (n) => !!n && ((n.envoyes || 0) > 0 || (n.echecs || 0) > 0 || (n.incertains || 0) > 0);", "export const finFavorisDitQuelqueChose = (n) => !!n;"],
  'favoris-nombres-inventes': ['api/_lib/fin-lot-textes.js', "  const envoyes = ent(f.envoyes), interrompus = ent(f.interrompus), incertains = ent(f.incertains) || 0;", "  const envoyes = ent(f.envoyes) || 0, interrompus = ent(f.interrompus) ?? Math.max(0, (Number(f.total) || 0) - (Number(f.envoyes) || 0)), incertains = ent(f.incertains) || 0;"],
  'favoris-par-message': ['api/_lib/favoris.js', "cle:'favoris-fin-'+String((fin&&fin.lot)||''),", "cle:'favoris-fin-'+Math.random(),"],
  'favoris-sans-langue': ['api/_lib/favoris.js', ",redaction:{sorte:'finFavoris',nombres}", ""],
};
if (process.argv.includes('--mutations')) {
  let rouges = 0;
  for (const [nom, [fic, a, b]] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-fin-series-'));
    try {
      for (const x of ['api', 'src', 'package.json']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true });
      fs.symlinkSync(NM, path.join(t, 'node_modules'), 'dir');
      const p = path.join(t, fic); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(a)) { console.log(`❌ mutation ${nom} : ancre introuvable`); continue; }
      fs.writeFileSync(p, s.replace(a, b));
      const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8', timeout: 300000 });
      const fini = /\d+ vert\(s\), \d+ rouge\(s\)/.test(r.stdout || '') && !/a levé/.test(r.stdout || '');
      const rouge = r.status !== 0 && fini;
      console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'encore vert'}`);
      if (rouge) rouges++;
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(`\n${rouges === n ? '✅' : '❌'} ${rouges}/${n} mutations rendent le banc rouge`);
  process.exit(rouges === n ? 0 : 1);
}
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + String(d).slice(0, 400) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
const O = '11111111-2222-4333-8444-555555555555';
process.env.SUPABASE_URL = 'https://banc.supabase.test';
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VRM_OWNER_UID = O;
const imp = (f) => import(pathToFileURL(path.join(R, f)).href);

(async () => {
  const N = await imp('api/_lib/distance-notif.js');
  const { contexteVendeur } = await imp('api/_lib/owner.js');
  const P = await imp('api/_lib/push.js');
  let lignes = [], prefs = null, panneLot = false;
  const rep = (b, s = 200) => ({ ok: s < 400, status: s, json: async () => b });
  const fetcher = async (url) => {
    const u = decodeURIComponent(String(url));
    if (/meta->>lot=eq\./.test(u)) { if (panneLot) return rep('<html>522</html>', 522); const lot = /meta->>lot=eq\.([^&]+)/.exec(u)[1]; return rep(lignes.filter((l) => l.lot === lot)); }
    const id = (/id=eq\.([^&]+)/.exec(u) || [])[1];
    return rep(lignes.filter((l) => l.id === id));
  };
  global.fetch = async (url) => { const u = decodeURIComponent(String(url)); if (/push_prefs/.test(u)) return new Response(JSON.stringify(prefs ? [{ data: prefs, id: 'push_prefs', prefs }] : []), { status: 200 }); return new Response('[]', { status: 200 }); };
  const envois = [];
  const envoyer = async (p) => { envois.push(p); return { sent: p.discret ? 0 : 1 }; };
  const issue = (id) => { try { P.oublierPrefsVues && P.oublierPrefsVues(); } catch (_) {} return contexteVendeur.run({ owner: O }, () => N.notifierDistance(id, { fetcher, envoyer })); };
  const cmd = (n, etat, o = {}) => ({ id: `cmd_dist_abcdefgh${n}`, etat, geste: 'republier', site: 'vinted', num: String(100 + n), lot: 'lot19dec01', raison: null, ...o });

  await essaie('F1', async () => {
    lignes = [cmd(1, 'fait'), cmd(2, 'fait'), cmd(3, 'pris')]; envois.length = 0;
    const r1 = await issue('cmd_dist_abcdefgh1'); const r2 = await issue('cmd_dist_abcdefgh2');
    dit(envois.length === 0 && r1.envoye === false && r2.envoye === false, 'F1 une série de 3, une encore en cours : RIEN ne part (ni une notification par article)', JSON.stringify([r1, r2, envois]));
  });
  await essaie('F2', async () => {
    lignes = [cmd(1, 'fait'), cmd(2, 'fait'), cmd(3, 'refuse', { raison: 'Vinted a refusé la photo' })]; envois.length = 0;
    await issue('cmd_dist_abcdefgh3');
    const p = envois[0] || {};
    dit(envois.length === 1 && /^2 articles republiés, 1 pas fait$/.test(p.title || ''), 'F2 la dernière finie : UNE notification « 2 articles republiés, 1 pas fait »', JSON.stringify(envois));
    dit(/N°103 : Vinted a refusé la photo/.test(p.body || '') && !p.discret && p.cle === 'dist-lot-lot19dec01', 'F2 le refus est NOMMÉ (N° + raison), elle sonne, une clé par lot (jamais deux fois)', JSON.stringify(p));
  });
  await essaie('F3', async () => {
    lignes = [cmd(1, 'fait'), cmd(2, 'fait'), cmd(3, 'fait')]; envois.length = 0; prefs = null;
    await issue('cmd_dist_abcdefgh3');
    const p = envois[0] || {};
    dit(envois.length === 1 && p.title === '✅ 3 articles republiés' && !p.discret, 'F3 tout fait : « ✅ 3 articles republiés », elle SONNE par défaut', JSON.stringify(p));
    envois.length = 0; prefs = { finSeries: { repetitions: false } };
    await issue('cmd_dist_abcdefgh3');
    dit(envois.length === 1 && envois[0].discret === true, 'F3 SON interrupteur coupé : rangée dans la cloche, sans sonner', JSON.stringify(envois));
    envois.length = 0; lignes = [cmd(1, 'fait'), cmd(2, 'expiree')];
    await issue('cmd_dist_abcdefgh2');
    dit(envois.length === 1 && !envois[0].discret && /pas fait/.test(envois[0].title), 'F3 interrupteur coupé mais un article pas fait : elle sonne quand même (un geste à faire)', JSON.stringify(envois));
    prefs = null;
  });
  await essaie('F4', async () => {
    lignes = [{ id: 'cmd_dist_seulseul1', etat: 'fait', geste: 'republier', site: 'vinted', num: '7', lot: null }]; envois.length = 0;
    await issue('cmd_dist_seulseul1');
    dit(envois.length === 1 && /republiée/.test(envois[0].body || ''), 'F4 un geste seul (sans lot) garde SA notification « Annonce republiée »', JSON.stringify(envois));
    lignes = [cmd(1, 'fait')]; panneLot = true; envois.length = 0;
    const r = await issue('cmd_dist_abcdefgh1');
    dit(envois.length === 0 && r.status === 503, 'F4 lot illisible (pas su) : rien n’est envoyé (503, rejoué à l’issue suivante)', JSON.stringify(r));
    panneLot = false;
  });
  await essaie('F5', async () => {
    const D = await imp('src/aDistance.js');
    const base = { geste: 'prix', site: 'vinted', compte: '41000001', args: { id: '4400112233', prix: 79, prixAvant: 85 }, owner: O, maintenant: Date.now() - 5000, alea: 'abcdefgh' };
    const a = D.nouvelleCommandeDistance(base), b = D.nouvelleCommandeDistance({ ...base, lot: 'lot19dec01' });
    dit(!!a && !!b && !a.data.lot && b.data.lot === 'lot19dec01' && a.data.empreinte === b.data.empreinte, 'F5 le lot est posé à plat (meta) et n’entre pas dans l’empreinte', JSON.stringify([a && a.data.empreinte, b && b.data.empreinte, b && b.data.lot]));
    const Porte = await imp('src/agir/porte.js');
    const deposes = [];
    Porte.poserEnvoiAgir({ deposer: async (c) => { deposes.push(c); return { id: 'cmd_dist_x' + deposes.length + 'aaaaaaa' }; } });
    const MOI = '0f0e0d0c-0000-4000-8000-000000000001', T = Date.now(), A = '41000001';
    Porte.poserFaitsAgir({ maintenant: T, attendue: '5.453.1', capacites: { republierpage: '5.277.0', agirtout: '5.450.0', adistance: '5.436.0' }, telephone: false, brancheEnCours: false, moi: { id: MOI },
      ext: { present: true, appelsFinis: true, installeeIci: true, version: '5.453.1', plusieurs: [], perime: false, etat: { ok: true, vrm: { connecte: true, user_id: MOI }, vinted: { uid: A, login: 'b' }, ici: { appareil: 'aaaaaaaaaaaaaaaa' } } },
      presences: [{ id: 'aaaaaaaaaaaaaaaa', atMs: T - 20000, ver: '5.453.1', comptes: [{ site: 'vinted', id: A }] }], appareils: [], toutArrete: null, noms: { vinted: { [A]: 'b' } } });
    await Porte.envoyerSerie('republier', 'republier', [1, 2, 3].map((i) => ({ site: 'vinted', compte: A, id: String(9000 + i), args: { id: String(9000 + i) }, num: String(i) })));
    const lots = new Set(deposes.map((c) => c.lot));
    dit(deposes.length === 3 && lots.size === 1 && /^[a-z0-9]{6,24}$/.test([...lots][0] || ''), 'F5 « Republier 3 » : trois commandes, UN lot, le même sur chacune', JSON.stringify(deposes.map((c) => c.lot)));
    deposes.length = 0;
    await Porte.envoyerSerie('republier', 'republier', [{ site: 'vinted', compte: A, id: '9100', args: { id: '9100' }, num: '9' }]);
    dit(deposes.length === 1 && !deposes[0].lot, 'F5 un article seul : aucun lot (sa notification à lui)', JSON.stringify(deposes));
  });
  // (23 déc., ext. 5.791, Julien : « une petite notif » à la fin d'un envoi aux favoris) LA VRAIE fonction de la route
  // (`notifierFinFavoris`, appelée par `terminer` de api/_lib/favoris.js) sur des fins FABRIQUÉES par la vraie règle du bilan.
  await essaie('F6', async () => {
    const Fv = await imp('api/_lib/favoris.js');
    const { bilanFavoris } = await imp('src/favorisProgression.js');
    const Red = await imp('api/_lib/notif-redaction.js');
    const job = (etat, raison) => ({ etat, ...(raison ? { raison } : {}), lot: 'lotfav01' });
    const lot = [...Array(12)].map(() => job('envoye')).concat([job('refuse', 'texte_refuse'), job('refuse', 'texte_refuse')]);
    const fin = (jobs, o = {}) => ({ lot: 'lotfav01', total: jobs.length, envoyes: jobs.filter((x) => x.etat === 'envoye').length, incertains: 0, interrompus: 0, interrompue: false, bilan: bilanFavoris(jobs), ...o });
    const envoisF = [];
    const envoyerF = async (p) => { envoisF.push(p); return { sent: p.discret ? 0 : 1 }; };
    const finir = (f) => { try { P.oublierPrefsVues && P.oublierPrefsVues(); } catch (_) {} return Fv.notifierFinFavoris(O, f, { envoyer: envoyerF }); };
    prefs = null;
    await finir(fin(lot));
    const p = envoisF[0] || {};
    dit(envoisF.length === 1 && p.title === 'Favoris : 12 messages envoyés sur 14' && /^2 non envoyés : texte refusé par Vinted/.test(p.body || ''), 'F6 UNE notification « Favoris : 12 messages envoyés sur 14 » (28 déc. : le total de la série) / « 2 non envoyés : texte refusé par Vinted » (les nombres du bilan serveur)', JSON.stringify(envoisF));
    dit(p.cat === 'favoris' && /vue=favoris/.test(decodeURIComponent(p.url || '')) && p.cle === 'favoris-fin-lotfav01' && p.redaction && p.redaction.sorte === 'finFavoris', 'F6 catégorie « favoris » (push_prefs), une clé par lot (jamais deux fois), le toucher ouvre le bilan des favoris', JSON.stringify(p));
    const langues = ['fr', 'en', 'es', 'it', 'de'].map((l) => Red.rediger(p.redaction, { langue: l }));
    dit(langues.every((t, k) => t && /12/.test(t.title) && /^2 /.test(t.body) && !/…/.test(t.title) && (k === 0 || !/envoyés|refusé par/.test(t.title + t.body))), 'F6 le même texte dans les 5 langues (sorte finFavoris), nombres gardés, titre jamais coupé', JSON.stringify(langues));
    envoisF.length = 0;
    await finir(fin([job('refuse', 'annonce_indisponible'), job('ignore')]));
    await finir(fin([], { bilan: null, envoyes: null, interrompus: null, total: 6 }));
    dit(envoisF.length === 0, 'F6 rien parti ni échoué (tout sauté, ou rien lu) : AUCUNE notification', JSON.stringify(envoisF));
    envoisF.length = 0;
    await finir(fin([...Array(3)].map(() => job('envoye'))));
    dit(envoisF.length === 1 && envoisF[0].title === '✅ Favoris : 3 messages envoyés sur 3' && !envoisF[0].discret, 'F6 tout parti : « ✅ Favoris : 3 messages envoyés sur 3 », elle sonne par défaut', JSON.stringify(envoisF));
    envoisF.length = 0;
    await finir(fin([], { bilan: null, envoyes: 5, interrompus: 1, total: 6 }));
    dit(envoisF.length === 1 && /5 messages envoyés/.test(envoisF[0].title) && /^1 non envoyé/.test(envoisF[0].body), 'F6 sans bilan : les compteurs lus de la fin, rien d’inventé', JSON.stringify(envoisF));
    const r = Red.rediger({ sorte: 'finLot', faits: 2, pas: 1, noms: [{ num: '103', raison: 'Vinted a refusé la photo' }] }, { langue: 'de' });
    dit(r && /^2 neu eingestellt, 1 nicht erledigt$/.test(r.title) && /N°103/.test(r.body), 'F6 une série de republications dans la langue du compte (sorte finLot)', JSON.stringify(r));
  });
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  console.log(ko ? '❌ audit-fin-series : rouge' : '✅ audit-fin-series : une série, une notification');
  process.exit(ko ? 1 : 0);
})();
