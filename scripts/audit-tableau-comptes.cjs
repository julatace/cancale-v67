#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « ÉTAT DES COMPTES » (5 déc., lot sante-comptes) — la règle src/brancher/tableauComptes.js EXÉCUTÉE
// ═══════════════════════════════════════════════════════════════════════════
// Sur les VRAIES règles qu'elle range (src/extension/peutFaire.js `pageExtension`, src/brancher/etatBrancher.js) et des
// faits INVENTÉS, elle doit dire pour chaque compte : branché où, lu quand (vieux > 24 h), le frein Vinted (pause 403/429
// avec son heure de reprise, son code et la requête si l'extension la range ; vérification ; prudence), les envois face
// aux plafonds, et LE geste. Et surtout « pas su » ≠ « 0 » : une jauge pas publiée rend `null`, jamais 0/50.
//   A. un compte sain · un compte lu il y a 30 h · une pause · une vérification · eBay délié · un compte inconnu ;
//   B. le téléphone sans extension : la pause vient du diagnostic (même compte VRM), les favoris sont « pas su » ;
//   C. les textes : chaque clé `edc.*` existe dans les cinq langues ; la page monte le tableau hors de « Détails » ;
//      la feuille de style n'a aucune teinte en dur (ni vert, ni orange, ni bleu).
//   node scripts/audit-tableau-comptes.cjs                 tout
//   node scripts/audit-tableau-comptes.cjs --mutation=NOM  une règle réaffaiblie (doit rougir)
//   node scripts/audit-tableau-comptes.cjs --prouve        chaque mutation doit rougir
//   node scripts/audit-tableau-comptes.cjs --arbre=DOSSIER juge un autre arbre (git archive <avant> | tar -x -C DOSSIER)
// ═══════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const MUTATIONS = {
  'passu-vaut-zero': ["else if (j === null && !sante) frein = { code: 'passu', jusqua: null };", "else if (false) frein = { code: 'passu', jusqua: null };"],
  'jauge-zero': ["const heure = j ? paire(j.n, j.max)", "const heure = j || j === null ? paire(j ? j.n : 0, j ? j.max : 50)"],
  'pause-oubliee': ["else if (pause) frein = { code: 'pause', jusqua: pause.jusqua };", "else if (false) frein = { code: 'pause', jusqua: pause.jusqua };"],
  'pause-echue': ["const jusqua = avenir(et.pause && et.pause.jusqua, maintenant);", "const jusqua = nb(et.pause && et.pause.jusqua);"],
  'diag-ignore': ["if (!diag || typeof diag !== 'object') return null;\n  const at", "if (true) return null;\n  const at"],
  'vieux': ['vieux: maintenant - t > LECTURE_FRAICHE_MS', 'vieux: false'],
  'verif': ["if (VERIFS[code]) frein = { code: VERIFS[code]", "if (false) frein = { code: VERIFS[code]"],
  'ebay-delie': ["geste: delie ? 'relier-ebay' : null", 'geste: null'],
  'req-inventee': ["if (!r || typeof r !== 'object' || typeof r.c !== 'string' || !r.c) return null;", "if (!r || typeof r !== 'object') return { m: 'GET', h: 'www', c: '/api' };"],
  'lus-en-cours': ["const lu = !at && f.lusVinted === undefined ?", "const lu = false ?"],
  'restreint-oublie': ["if (sorte === 'restreint') return", "if (false) return"],
  'absent-vaut-actif': ["if (r == null) return PASSU;", "if (r == null) return etat === 'actif' ? { code: 'actif', jusqua: null } : PASSU;"],
  'leve-oublie': ["if (r.fin) return { code: 'actif'", "if (false) return { code: 'actif'"],
  'banni-oublie': ["if (etat === 'banni' || etat === 'suspendu') return", "if (etat === 'suspendu') return"],
  'favoris-zero': ["const favoris = sante && nb(sante.favH) != null ? paire(sante.favH, sante.favMaxH) :", "const favoris = sante && nb(sante.favH) != null ? paire(sante.favH, sante.favMaxH) : true ? paire(0, 15) :"],
};

const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const arbre = path.resolve((arg.find((a) => a.startsWith('--arbre=')) || '').split('=')[1] || path.join(__dirname, '..'));
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m, ...arg.filter((a) => a.startsWith('--arbre='))], { encoding: 'utf8' });
    const rouges = (r.stdout.match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}

let rouges = 0, verts = 0;
const dit = (ok, quoi, detail = '') => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? '\n     ' + String(detail).slice(0, 500) : ''}`); };
const lire = (rel) => { try { return fs.readFileSync(path.join(arbre, rel), 'utf8'); } catch (_) { return null; } };
const fin = () => { console.log(`\n${verts} verts, ${rouges} rouges.`); process.exit(rouges ? 1 : 0); };

(async () => {
  const srcPeut = lire('src/extension/peutFaire.js');
  const srcBr = lire('src/brancher/etatBrancher.js');
  let srcT = lire('src/brancher/tableauComptes.js');
  dit(!!srcT, 'la règle du tableau existe : src/brancher/tableauComptes.js');
  if (!srcPeut || !srcBr || !srcT) fin();
  if (mut) {
    const m = MUTATIONS[mut]; if (!m) { console.log('mutation inconnue : ' + mut); process.exit(2); }
    if (!srcT.includes(m[0])) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); }
    srcT = srcT.replace(m[0], m[1]);
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-tc-'));
  fs.writeFileSync(path.join(dir, 'peutFaire.mjs'), srcPeut);
  fs.writeFileSync(path.join(dir, 'etatBrancher.js'), srcBr);
  fs.writeFileSync(path.join(dir, 'tableauComptes.mjs'), srcT.replace("from './etatBrancher.js'", "from './etatBrancher.js'"));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  let P, R, T;
  try {
    P = await import(pathToFileURL(path.join(dir, 'peutFaire.mjs')).href);
    R = await import(pathToFileURL(path.join(dir, 'etatBrancher.js')).href);
    T = await import(pathToFileURL(path.join(dir, 'tableauComptes.mjs')).href);
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }

  const app = lire('src/App.jsx') || '';
  const ATT = (app.match(/const EXT_ATTENDUE = '([\d.]+)'/) || [])[1] || '5.551.0';
  const capsTxt = (app.match(/const EXT_CAPACITES = (\{[^\n]*\});/) || [])[1];
  const CAPS = capsTxt ? Function(`return (${capsTxt});`)() : {};
  const T0 = Date.UTC(2026, 11, 5, 14, 0, 0), H = 3600000, MIN = 60000;
  const A = '111', B = '222', C = '333', D = '444';
  const jauge = (o = {}) => ({ n: 12, max: 50, pourApp: 45, plein: false, prudence: null, repartA: T0 + 20 * MIN, nJour: 40, maxJour: 190, captcha: null, arret: null, ...o });
  const santeExt = (o = {}) => ({ uid: A, nom: 'boutique_a', h: 12, maxH: 50, j: 40, maxJ: 190, favH: 3, favMaxH: 15, pauseJusqua: null, pauseStatut: null, sante: { etat: 'bon', raison: 'bon' }, ...o });
  const base = (fn) => {
    const f = {
      maintenant: T0, attendue: ATT, capacites: CAPS, telephone: false, brancheEnCours: false, moi: { id: 'u-moi', email: 'moi@exemple.test' },
      ext: { present: true, appelsFinis: true, installeeIci: false, version: ATT, plusieurs: null, perime: false,
        etat: { ok: true, vrm: { connecte: true, user_id: 'u-moi', email: 'moi@exemple.test' }, vinted: { uid: A, login: 'boutique_a' },
          ici: { v: 1, appareil: 'aaaaaaaaaaaaaaaa', onglets: { vinted: 1, leboncoin: 1, vestiaire: 0 }, comptesOnglets: [A], vus: { vinted: { [A]: T0 - 3 * MIN } }, verrou: null, ouverture: null },
          sante: { v: 1, at: T0, comptes: [santeExt()] } } },
      relais: { niveau: 'hors' },
      appareils: [{ id: 'aaaaaaaaaaaaaaaa', nom: 'Chrome · Mac', ver: ATT, atMs: T0 - MIN, vus: {} }],
      comptes: { vinted: [{ id: A, nom: 'boutique_a' }, { id: B, nom: 'atelier_b' }, { id: C, nom: 'dressing_c' }, { id: D, nom: 'inconnu_d' }],
        leboncoin: [{ id: 'L1', nom: 'lbc_un', ouvert: true, lu: T0 - 10 * MIN }], vestiaire: [] },
      lus: { vinted: { [A]: T0 - 3 * MIN, [B]: T0 - 30 * H, [C]: T0 - 2 * H } },
      jauges: { [A]: jauge(), [B]: jauge({ n: 0, nJour: 0 }), [C]: jauge({ captcha: T0 - 10 * MIN, arret: 'captcha' }), [D]: null }, reprises: {}, toutArrete: null,
      lusSu: true, serveur: [],
    };
    f.listes = { vinted: f.comptes.vinted.map((c) => ({ vinted_user_id: c.id })), leboncoin: f.comptes.leboncoin, vestiaire: [],
      ebay: [{ plateforme: 'ebay', id: 'principal', ref: 'principal', principal: true, nom: 'ebay_pro', delie: true, lu: T0 - 5 * H }] };
    return (fn && fn(f)) || f;
  };
  const tableau = (fn, diag, lusVinted, etatsComptes = {}) => {
    const f = base(fn);
    const vm = P.pageExtension(f);
    const etat = R.etatBrancher(vm, f);
    return T.tableauComptes({ vm, etat, faits: f, listes: f.listes, ebay: f.listes.ebay, diag, lusVinted: lusVinted === undefined ? f.lus.vinted : lusVinted === 'enCours' ? undefined : lusVinted, etatsComptes: etatsComptes === 'enCours' ? undefined : etatsComptes, maintenant: T0 });
  };
  const L = (t, cle) => t.lignes.find((l) => l.cle === cle) || {};
  const js = (x) => JSON.stringify(x);

  // ── A. Six comptes, un ordinateur avec l'extension ──
  const t = tableau();
  const a = L(t, 'vinted:' + A);
  dit(a.ton === 'ok' && a.connexion.code === 'ici' && a.connexion.ou === 'Chrome · Mac' && !a.geste, 'A1 compte sain : OK, branché ici (Chrome · Mac), aucun geste', js(a));
  dit(a.frein && a.frein.code === 'aucun' && a.lu.at === T0 - 3 * MIN && !a.lu.vieux, 'A1 compte sain : aucun frein, lu il y a 3 min', js(a));
  dit(a.envois && js(a.envois.heure) === js({ n: 12, max: 50 }) && js(a.envois.jour) === js({ n: 40, max: 190 }) && js(a.envois.favoris) === js({ n: 3, max: 15 }), 'A1 envois : 12/50 cette heure, 40/190 aujourd’hui, 3/15 favoris (jauge + extension)', js(a.envois));
  const b = L(t, 'vinted:' + B);
  dit(b.lu && b.lu.vieux && b.geste === 'ouvrir-vinted' && b.ton === 'geste', 'A2 compte lu il y a 30 h : « vieux », geste « Ouvrir Vinted »', js(b));
  const c = L(t, 'vinted:' + C);
  dit(c.frein && c.frein.code === 'captcha' && c.geste === 'reprendre' && c.ton === 'geste', 'A3 vérification demandée : frein « captcha », geste « Reprendre »', js(c));
  const d = L(t, 'vinted:' + D);
  dit(d.frein && d.frein.code === 'passu' && d.envois && d.envois.heure === null && d.envois.jour === null, 'A4 compte inconnu (aucune jauge publiée) : frein « pas su », envois null — jamais 0', js(d));
  const e = L(t, 'ebay:principal');
  dit(e.connexion && e.connexion.code === 'delie' && e.geste === 'relier-ebay' && e.ton === 'geste' && e.envois === null && e.frein.code === 'sansObjet', 'A5 eBay délié : « Relier eBay », ni frein ni plafond Vinted', js(e));
  const l = L(t, 'leboncoin:L1');
  dit(l.connexion && l.connexion.code === 'ouvert' && l.ton === 'ok' && l.envois === null, 'A6 Leboncoin ouvert et lu : OK', js(l));
  dit(t.code === 'geste' && t.aFaire === 4 && t.pause === null && d.geste === 'ouvrir-vinted', 'A7 en tête : 4 comptes à réparer (le jamais-lu s’ouvre), aucune pause', js({ code: t.code, n: t.aFaire, p: t.pause }));
  // La pause (429), posée par l'extension de CE navigateur ; le diagnostic dit la même pause (famille « favoris »).
  const tp = tableau((f) => { f.ext.etat.pause = { jusqua: T0 + 12 * MIN }; f.ext.etat.sante.comptes = [santeExt({ pauseJusqua: T0 + 12 * MIN, pauseStatut: 429 })]; },
    { statut: 429, quoi: 'favoris', minutes: 15, at: new Date(T0 - 3 * MIN).toISOString() });
  const ap = L(tp, 'vinted:' + A);
  dit(tp.pause && tp.pause.jusqua === T0 + 12 * MIN && tp.pause.statut === 429 && tp.pause.famille === 'favoris' && tp.pause.req === null && tp.pause.source === 'ici', 'A8 pause : reprise à l’heure posée, code 429, demande « favoris », requête pas sue (null)', js(tp.pause));
  dit(ap.frein && ap.frein.code === 'pause' && ap.frein.jusqua === T0 + 12 * MIN && !ap.geste && ap.ton === 'attente', 'A8 compte en pause : « attente », aucun bouton (ça repart seul)', js(ap));
  const tr2 = tableau((f) => { f.ext.etat.pause = { jusqua: T0 + 12 * MIN, req: { m: 'POST', h: 'www', c: '/api/v2/offers' } }; });
  dit(tr2.pause && tr2.pause.req && tr2.pause.req.c === '/api/v2/offers' && tr2.pause.req.m === 'POST', 'A9 la requête refusée est dite quand l’extension la range avec la pause (forme 5.475)', js(tr2.pause));
  const te = tableau((f) => { f.ext.etat.pause = { jusqua: T0 - MIN }; });
  dit(te.pause === null && L(te, 'vinted:' + A).frein.code === 'aucun', 'A10 une pause échue ne se dit plus', js(te.pause));
  const tpr = tableau((f) => { f.jauges[A] = jauge({ prudence: T0 + 5 * H }); });
  dit(L(tpr, 'vinted:' + A).frein.code === 'prudence' && L(tpr, 'vinted:' + A).ton === 'attente', 'A11 prudence 24 h : « attente » avec son heure', js(L(tpr, 'vinted:' + A).frein));

  // ── B. Le téléphone, sans extension ici ──
  const tel = (f) => { f.telephone = true; f.ext = { present: false, appelsFinis: true, installeeIci: false, version: '', plusieurs: null, perime: false, etat: null }; f.appareils = []; };
  const tt = tableau(tel, { statut: 403, quoi: 'api', minutes: 30, at: new Date(T0 - 5 * MIN).toISOString() });
  const at2 = L(tt, 'vinted:' + A);
  dit(tt.pause && tt.pause.source === 'base' && tt.pause.statut === 403 && tt.pause.jusqua === T0 + 25 * MIN, 'B1 téléphone : la pause vient du diagnostic d’un de ses navigateurs (403, reprise +25 min)', js(tt.pause));
  dit(at2.envois && at2.envois.favoris === null && js(at2.envois.heure) === js({ n: 12, max: 50 }), 'B2 téléphone : favoris « pas su » (null), actions de la jauge publiée', js(at2.envois));
  const tt2 = tableau(tel, { statut: 429, quoi: 'api', minutes: 5, at: new Date(T0 - 2 * H).toISOString() });
  dit(tt2.pause === null, 'B3 un diagnostic de pause ancien (échu) ne fait pas une pause', js(tt2.pause));
  const tt3 = tableau(tel, null);
  dit(tt3.pause === null && L(tt3, 'vinted:' + D).frein.code === 'passu', 'B4 diagnostic pas lu : aucune pause inventée ; inconnu reste « pas su »', js(tt3.pause));
  const tl = tableau((f) => { f.listes.vestiaire = null; });
  dit(tl.sitesPasSu.includes('vestiaire'), 'B5 une liste de comptes pas lue (Vestiaire) est dite, jamais « aucun compte »', js(tl.sitesPasSu));

  const tlu = tableau((f) => { f.lus.vinted = {}; }, null, 'enCours');
  dit(L(tlu, 'vinted:' + D).lu.lecture === true && L(tlu, 'vinted:' + D).lu.su === false, 'B6 dates de lecture pas encore arrivées : « … », jamais « jamais lu »', js(L(tlu, 'vinted:' + D).lu));
  const tlk = tableau((f) => { f.lus.vinted = {}; }, null, null);
  dit(L(tlk, 'vinted:' + D).lu.su === false && !L(tlk, 'vinted:' + D).lu.lecture, 'B7 dates de lecture ratées : « pas su », jamais « jamais lu »', js(L(tlk, 'vinted:' + D).lu));
  // ── R. Restreint · suspendu · pas su (Julien, 5 déc. : « Compte restreint jusqu'au 09 12 2026 ») — la forme de PR #1785 :
  //    `panel_comptes_etat.comptes[uid].restriction = { sorte, jusqua: 'AAAA-MM-JJ' | null, depuis, vu, preuve, fin? }`.
  const FIN = Date.UTC(2026, 11, 9, 12);
  const RS = (o) => ({ etat: 'actif', at: new Date(T0).toISOString(), restriction: { sorte: 'restreint', jusqua: '2026-12-09', depuis: new Date(T0 - 2 * H).toISOString(), vu: new Date(T0 - H).toISOString(), preuve: 'bandeau', ...o } });
  const r1 = L(tableau(null, null, undefined, { [A]: RS() }), 'vinted:' + A);
  dit(r1.statut && r1.statut.code === 'restreint' && r1.statut.jusqua === FIN && r1.geste === 'voir-vinted' && r1.ton === 'geste', 'R1 restreint (2026-12-09) : « Restreint jusqu’au 9 déc. », geste « Voir sur Vinted »', js(r1.statut) + ' ' + r1.geste);
  const r1b = L(tableau(null, null, undefined, { [A]: RS({ jusqua: '2026-12-01' }) }), 'vinted:' + A);
  dit(r1b.statut.code === 'restreint', 'R1b une restriction sans « fin » reste en cours après sa date (seule une lecture fraîche la lève)', js(r1b.statut));
  const rs = tableau(null, null, undefined, { [A]: { etat: 'banni', at: T0 }, [B]: RS({ sorte: 'suspendu', jusqua: null }), [C]: RS({ fin: new Date(T0 - H).toISOString() }) });
  dit(L(rs, 'vinted:' + A).statut.code === 'suspendu' && L(rs, 'vinted:' + B).statut.code === 'suspendu' && L(rs, 'vinted:' + A).geste === 'voir-vinted', 'R2 banni / suspendu : « Compte suspendu », « Voir sur Vinted »', js([L(rs, 'vinted:' + A).statut, L(rs, 'vinted:' + B).statut]));
  dit(L(rs, 'vinted:' + C).statut.code === 'actif' && L(rs, 'vinted:' + D).statut.code === 'passu', 'R3 restriction LEVÉE (fin posée) ⇒ aucune restriction ; compte absent de la ligne ⇒ « pas su »', js([L(rs, 'vinted:' + C).statut, L(rs, 'vinted:' + D).statut]));
  const ri = tableau(null, null, undefined, { [A]: { etat: 'actif' }, [B]: RS({ sorte: 'nouveau_mot' }), [C]: { etat: 'actif', restriction: 'restreint' } });
  dit(['vinted:' + A, 'vinted:' + B, 'vinted:' + C].every((k) => L(ri, k).statut.code === 'passu'), 'R4 « actif » sans champ restriction (extension d’avant), sorte inconnue, valeur non objet ⇒ « pas su », jamais « aucune restriction »', js(['vinted:' + A, 'vinted:' + B, 'vinted:' + C].map((k) => L(ri, k).statut)));
  const rsd = L(tableau(null, null, undefined, { [A]: RS({ jusqua: null }) }), 'vinted:' + A);
  dit(rsd.statut.code === 'restreint' && rsd.statut.jusqua === null, 'R5 restreint sans date ⇒ restreint, fin « — » (jamais une date inventée)', js(rsd.statut));
  dit(L(tableau(null, null, undefined, null), 'vinted:' + A).statut.code === 'passu' && L(tableau(null, null, undefined, 'enCours'), 'vinted:' + A).statut === undefined, 'R6 ligne pas lue ⇒ « pas su » ; en lecture ⇒ undefined', '');
  // ── C. Les textes, la page, la feuille de style ──
  const cles = new Set((srcT + (lire('src/brancher/TableauComptes.jsx') || '')).match(/edc\.[a-zA-Z.-]+/g) || []);
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
    const s = lire(`src/i18n/langues/${lg}/etatComptes.js`) || '';
    const manque = [...cles].filter((k) => !/\.$/.test(k) && !s.includes(`"${k}"`));
    dit(s && !manque.length, `C1 les textes du tableau existent en ${lg}`, manque.join(', '));
  }
  const page = lire('src/extension/EcranExtension.jsx') || '';
  const iTab = page.indexOf('<TableauComptes'), iDet = page.indexOf('<details className="n-pourquoi n-br-plus"');
  dit(iTab > 0 && iDet > 0 && iTab < iDet, 'C2 « Brancher VRM » monte le tableau AVANT « Détails » (visible, pas replié)');
  const css = (lire('src/brancher/tableau-comptes.css') || '').replace(/\/\*[\s\S]*?\*\//g, '');
  dit(css && !/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|--n-vert|--n-ambre|--n-accent/i.test(css), 'C3 la feuille de style n’a aucune teinte en dur ni accent (vert, ambre, bleu)', (css.match(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|--n-vert|--n-ambre|--n-accent/i) || [])[0]);
  fin();
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
