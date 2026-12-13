#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-automatismes-ext — 13 déc. (Julien : « tout ce qui est automatisation… clair, précis, simple et traçable »)
//  Le VRAI background.js dans un vm (scripts/_fond-vm.cjs) :
//   A  CONTRAT PARTAGÉ (src/automatisations/cles.js, avec l'app et le serveur) : `auto: '<clé>'` (liste FERMÉE `CLES_AUTO`,
//      ou '*' = tout le compte), `raison` = un code de `RAISONS_AUTO` (un mot inconnu ⇒ « autre », jamais un texte), `num` ;
//      une clé inconnue est écartée ; un arrêt (`auto_arret`) sans raison ni clé n'entre pas.
//   B  Leboncoin a sa ligne (`journal_lbc_{compte}_{nav}`), Vestiaire la sienne, Vinted la même qu'avant.
//   C  un ARRÊT se dit UNE fois (même raison ⇒ rien de plus) ; un geste de l'automatisme l'efface ; le suivant se redit.
//   D  « Dernier geste » (`tracesAuto`) : par clé, le dernier geste et l'arrêt PLUS RÉCENT que lui ; journal illisible ⇒ null.
//   E  la porte des gestes automatiques (`porteDiscretion`) : MÊME décision qu'avant ; « Tout arrêter » noté une fois
//      (k '*'), jamais pour un geste de SON toucher ; prudence posée (403) ⇒ « pause_403 » ; refus 429 Leboncoin ⇒ noté.
//   F  une baisse de la RÈGLE / du CYCLE exécutée porte sa clé ('baisse' / 'cycle') et son N°.
//   G  une écriture de journal ratée ne bloque jamais (stockage qui lève ⇒ `false`, pas d'exception).
//   H  la copie <cles-auto> de l'extension = src/automatisations/cles.js (script) ; mêmes clés que les rangées du panneau
//      (AUTO_GROUPES6) ; le panneau rend la ligne « Dernier geste » ; aucune animation ajoutée.
//   I  le serveur (`evenementsExtension`) lit toujours les entrées (offre acceptée « (auto) ») et ignore `arret`.
//  `--src` : la preuve sur le code d'AVANT (§6.1). `--prouve` : mutations, chacune doit rendre l'audit rouge.
//  Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const RACINE = path.join(__dirname, '..');
const BG = arg('--src') ? path.resolve(arg('--src')) : path.join(RACINE, 'vinted-sync-extension', 'background.js');
const BADGE = path.join(RACINE, 'vinted-sync-extension', 'vrm-badge.js');
const CLES = path.join(RACINE, 'src', 'automatisations', 'cles.js');
const SERVEUR = path.join(RACINE, 'api', '_lib', 'securite-compte.js');
const UID = '111', ID = '91010001';
let RAISON_TOUT = 'tout_arrete';
const LU = (prix) => ({ item: { id: Number(ID), title: 'Paire de banc', description: 'banc', price: { amount: String(prix), currency_code: 'EUR' }, photos: [{ id: 501 }] } });
const MODELE = () => JSON.stringify({ item: { id: Number(ID), title: 'Paire de banc', description: 'banc', price: { amount: '60.0', currency_code: 'EUR' }, catalog_id: 1234, assigned_photos: [{ id: 501, orientation: 0 }] } });

function monter(src, { store = {} } = {}) {
  let prix = 60;
  const vinted = (e) => {
    if (e.methode === 'GET' && e.chemin === `/api/v2/item_upload/items/${ID}`) return { status: 200, body: LU(prix) };
    if (e.methode === 'PUT' && e.chemin === `/api/v2/item_upload/items/${ID}`) { try { prix = Number(JSON.parse(e.corps).item.price.amount); } catch (_) {} return { status: 200, body: {} }; }
    return { status: 200, body: { ok: true } };
  };
  const lignes = { [`coffre_${UID}_${ID}`]: { id: ID, photos: ['a'] }, vrm_vinted_modele: { [ID]: { corps: MODELE(), at: new Date().toISOString(), uid: UID } } };
  return faireFond({ src, lignes, store, vinted, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }] });
}
const lignesDe = (f, prefixe) => Object.keys(f.lignes).filter((k) => k.startsWith(prefixe)).map((k) => ({ id: k, ...f.lignes[k] }));
const entrees = (f, prefixe) => { const l = lignesDe(f, prefixe); return l.length ? (l[0].e || []) : []; };
const fn = (f, n) => (f.ctx && typeof f.ctx[n] === 'function' ? f.ctx[n] : null);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

async function importer(fichier) { try { return await import(pathToFileURL(fichier).href + '?t=' + Date.now()); } catch (e) { return { __erreur: String(e && e.message) }; } }

async function controles({ bgSrc, badgeSrc } = {}) {
  const res = [];
  { const M0 = await importer(CLES); RAISON_TOUT = Array.isArray(M0.RAISONS_AUTO) && M0.RAISONS_AUTO.includes('tout_arrete') ? 'tout_arrete' : 'autre'; }
  const dit = (ok, m, d) => res.push({ ok: !!ok, m, d: d == null ? '' : String(d) });
  const src = bgSrc != null ? (() => { const p = path.join(os.tmpdir(), `bg-ae-${process.pid}-${Math.random().toString(36).slice(2)}.js`); fs.writeFileSync(p, bgSrc); return p; })() : BG;
  const texteBg = fs.readFileSync(src, 'utf8');
  try {
    // ── A. l'entrée ──
    { const f = monter(src); const E = fn(f, 'entreeJournal');
      const a = E ? E('offre_acceptee', { auto: 'offres_accepter', p: 52, num: 'b45', a: ID }) : null;
      dit(a && a.auto === 'offres_accepter' && a.num === 'B45' && a.p === 52, 'A1 une offre acceptée par « offres_accepter » porte sa clé, le N° (B45) et le prix', JSON.stringify(a));
      const b = E ? E('offre_acceptee', { auto: 'inventee', raison: 'Texte libre !' }) : null;
      dit(b && b.auto === undefined && b.raison === 'autre', 'A2 une clé hors de la liste fermée est écartée ; un texte libre devient « autre » (jamais recopié)', JSON.stringify(b));
      const c = E ? E('auto_arret', { auto: 'offres_accepter' }) : 'x';
      const d = E ? E('auto_arret', { auto: '*', raison: 'captcha' }) : null;
      dit(c === null && d && d.auto === '*' && d.raison === 'captcha', 'A3 un arrêt sans raison n’entre pas ; « * » + « captcha » entre', `${JSON.stringify(c)} ${JSON.stringify(d)}`);
      const n = E ? E('baisse_prix', { auto: 'prix_baisse', num: 'Martin 12' }) : null;
      dit(n && n.num === undefined, 'A4 un « N° » qui n’en est pas un (texte, nom) n’entre pas', JSON.stringify(n)); }
    // ── B. les lignes par site ──
    { const f = monter(src); const J = fn(f, 'noterJournal');
      if (J) { await J(UID, 'offre_acceptee', { auto: 'offres_accepter', x: '70001' }); await J('lbc:abc-123', 'retiree', { auto: 'retirer_partout', a: '1234567' }); await J('vc:987', 'offre_refusee', { auto: 'offres_sites' }); }
      const v = entrees(f, `journal_vrm_${UID}_`), l = entrees(f, 'journal_lbc_abc-123_'), c = entrees(f, 'journal_vc_987_');
      dit(v.length === 1 && v[0].auto === 'offres_accepter' && v[0].x === '70001', 'B1 Vinted : la même ligne qu’avant (`journal_vrm_{uid}_{nav}`), l’entrée porte sa clé', JSON.stringify(v));
      dit(l.length === 1 && l[0].s === 'retiree' && l[0].auto === 'retirer_partout', 'B2 Leboncoin : SA ligne `journal_lbc_{compte}_{nav}` (avant : rien n’était noté)', JSON.stringify(l));
      dit(c.length === 1 && c[0].auto === 'offres_sites', 'B3 Vestiaire : SA ligne `journal_vc_{compte}_{nav}`', JSON.stringify(c));
      dit(!lignesDe(f, 'main').length && !Object.keys(f.lignes).some((k) => /^journal_/.test(k) && !/^journal_(vrm_\d+|lbc_[\w-]+|vc_[\w-]+)_[0-9a-f]{16}$/.test(k)), 'B4 aucune autre ligne écrite (jamais `main`)', Object.keys(f.lignes).join(',')); }
    // ── C. un arrêt, une fois ──
    { const f = monter(src); const A = fn(f, 'noterArret'), J = fn(f, 'noterJournal');
      if (A) { await A(UID, 'favoris_messages', 'plafond'); await A(UID, 'favoris_messages', 'plafond_heure'); await A(UID, 'favoris_messages', 'plafond'); }
      const n1 = entrees(f, `journal_vrm_${UID}_`).filter((e) => e.s === 'auto_arret').length;
      dit(n1 === 1, 'C1 trois fois le même arrêt (favoris_messages, plafond de l’heure) ⇒ UNE entrée', `arrets=${n1}`);
      if (A) await A(UID, 'favoris_messages', 'captcha');
      const n2 = entrees(f, `journal_vrm_${UID}_`).filter((e) => e.s === 'auto_arret').length;
      dit(n2 === 2, 'C2 une AUTRE raison se dit', `arrets=${n2}`);
      if (J) await J(UID, 'favori', { auto: 'favoris_messages' });
      if (A) await A(UID, 'favoris_messages', 'captcha');
      const n3 = entrees(f, `journal_vrm_${UID}_`).filter((e) => e.s === 'auto_arret').length;
      dit(n3 === 3, 'C3 un geste de l’automatisme passé entre-temps ⇒ le même arrêt se redit (une fois)', `arrets=${n3}`);
      const bad = A ? await A(UID, 'inventee', 'plafond') : true;
      dit(bad === false, 'C4 un arrêt sur une clé inconnue n’est pas noté', String(bad)); }
    // ── D. « Dernier geste » ──
    { const t = Date.now();
      const f = monter(src, { store: { vrmJournal: { [UID]: [
        { t: t - 50 * 60000, s: 'auto_arret', auto: 'offres_accepter', raison: 'plafond_heure' },
        { t: t - 30 * 60000, s: 'offre_acceptee', auto: 'offres_accepter', p: 52, num: '45' },
        { t: t - 20 * 60000, s: 'baisse_prix', auto: 'prix_baisse', de: 60, vers: 54 },
        { t: t - 10 * 60000, s: 'auto_arret', auto: 'prix_baisse', raison: 'compte_restreint' },
        { t: t - 5 * 60000, s: 'auto_arret', auto: '*', raison: 'captcha' },
        { t: t - 3 * 60000, s: 'offre_refusee', auto: true },
        { t: t - 1 * 60000, s: 'reponse' },
      ] } } });
      const T = fn(f, 'tracesAuto'); const r = T ? await T(UID) : null;
      const o = r && r.cles && r.cles.offres_accepter, b = r && r.cles && r.cles.prix_baisse;
      dit(o && o.geste && o.geste.s === 'offre_acceptee' && o.geste.num === '45' && o.geste.p === 52 && !o.arret, 'D1 offres : le dernier geste (N°45, 52 €) ; l’arrêt plus ANCIEN que lui n’est plus dit', JSON.stringify(o));
      dit(b && b.geste && b.geste.vers === 54 && b.arret && b.arret.raison === 'compte_restreint', 'D2 baisse : l’arrêt PLUS RÉCENT que le dernier geste reste dit (compte restreint)', JSON.stringify(b));
      dit(r && r.general && r.general.raison === 'captcha' && !(r.cles && r.cles.favoris_messages) && Object.keys(r.cles).length === 2, 'D3 l’arrêt de tout le compte (*) à part ; un geste d’avant (`auto: true`) ou de SON toucher ne compte pour aucun ; rien noté ⇒ pas de clé (« Rien fait encore », jamais 0)', JSON.stringify(r && r.general));
      const f2 = monter(src); if (f2.ctx.chrome && f2.ctx.chrome.storage) f2.ctx.chrome.storage.local.get = async () => { throw new Error('stockage'); };
      const r2 = fn(f2, 'tracesAuto') ? await f2.ctx.tracesAuto(UID) : 'x';
      dit(r2 === null, 'D4 journal illisible ⇒ null (« — »), jamais une liste vide', JSON.stringify(r2)); }
    // ── E. la porte et les freins ──
    { const f = monter(src, { store: { vrmToutArrete: { on: true, at: Date.now() - 1000 } } });
      const P = fn(f, 'porteDiscretion');
      const pm = P ? await P(UID, 'offre', { manuel: true }) : null;
      await attendre(30);
      const n0 = entrees(f, `journal_vrm_${UID}_`).filter((e) => e.s === 'auto_arret').length;
      const pa = P ? await P(UID, 'offre', {}) : null;
      await attendre(50);
      const arr = entrees(f, `journal_vrm_${UID}_`).filter((e) => e.s === 'auto_arret');
      dit(pm && pm.code === 'tout-arrete' && pa && pa.code === 'tout-arrete', 'E1 « Tout arrêter » : la porte décide comme avant (tout-arrete, manuel ou pas)', `${pm && pm.code} ${pa && pa.code}`);
      dit(n0 === 0 && arr.length === 1 && arr[0].auto === '*' && arr[0].raison === RAISON_TOUT, 'E2 noté UNE fois pour le geste automatique (k « * »), jamais pour SON toucher', `avant=${n0} ${JSON.stringify(arr)}`);
      const f2 = monter(src); const PP = fn(f2, 'poserPrudence');
      if (PP) await PP(UID, 403, 'banc');
      await attendre(80);
      const a2 = entrees(f2, `journal_vrm_${UID}_`).filter((e) => e.s === 'auto_arret');
      dit(a2.length === 1 && a2[0].raison === 'pause_403' && a2[0].auto === '*', 'E3 Vinted refuse (403) ⇒ prudence posée ⇒ « Arrêté · le site a refusé (403) », une fois', JSON.stringify(a2));
      const f3 = monter(src); const SO = fn(f3, 'secuObserver');
      if (SO) { try { await SO('leboncoin', 'abc-123', { status: 429 }); } catch (_) {} }
      await attendre(80);
      const a3 = entrees(f3, 'journal_lbc_abc-123_').filter((e) => e.s === 'auto_arret');
      dit(a3.length === 1 && a3[0].raison === 'pause_429', 'E4 Leboncoin répond 429 ⇒ l’arrêt est noté au journal de CE compte Leboncoin', JSON.stringify(a3)); }
    // ── F. la baisse de la règle / du cycle ──
    { const f = monter(src); const X = fn(f, 'prixAttExecuter');
      const c = { site: 'vinted', uid: UID, msg: { cmd: 'baisserPrixVinted', uid: UID, id: ID, prix: 54, prixAvant: 60, confirme: true } };
      let r = null; try { r = X ? await X(c, '45', true, { source: 'regle', regle: { cycle: 'douce' } }) : null; } catch (e) { r = { erreur: e.message }; }
      const e = entrees(f, `journal_vrm_${UID}_`).filter((x) => x.s === 'baisse_prix');
      dit(r && r.etape === 'fait' && e.length === 1 && e[0].auto === 'repub_cycle' && e[0].num === '45' && e[0].vers === 54, 'F1 la baisse du CYCLE de vie, faite : notée « repub_cycle », N°45, 60 → 54', `${r && (r.etape || r.code || r.erreur)} ${JSON.stringify(e)}`);
      const f2 = monter(src);
      try { if (fn(f2, 'prixAttExecuter')) await f2.ctx.prixAttExecuter(c, '46', true, { source: 'regle', regle: { pct: 10, jours: 7 } }); } catch (_) {}
      const e2 = entrees(f2, `journal_vrm_${UID}_`).filter((x) => x.s === 'baisse_prix');
      dit(e2.length === 1 && e2[0].auto === 'prix_baisse' && e2[0].num === '46', 'F2 la baisse de la RÈGLE : notée « prix_baisse », N°46', JSON.stringify(e2));
      const f3 = monter(src);
      try { if (fn(f3, 'executerCommande')) await f3.ctx.executerCommande(c.msg); } catch (_) {}
      const e3 = entrees(f3, `journal_vrm_${UID}_`).filter((x) => x.s === 'baisse_prix');
      dit(e3.length === 1 && e3[0].auto === undefined, 'F3 une baisse de SON toucher : notée sans clé ni « auto »', JSON.stringify(e3)); }
    // ── G. jamais bloquant ──
    { const f = monter(src); f.ctx.chrome.storage.local.set = async () => { throw new Error('plein'); };
      let ok = 'pas-appele', erreur = null;
      try { ok = fn(f, 'noterArret') ? await f.ctx.noterArret(UID, 'offres_accepter', 'plafond') : 'absent'; } catch (e) { erreur = e.message; }
      let ok2 = null; try { ok2 = await f.ctx.noterJournal(UID, 'favori', { auto: 'favoris_messages' }); } catch (e) { erreur = erreur || e.message; }
      dit(erreur === null && ok === false && ok2 === false, 'G1 stockage plein : noter un arrêt / un geste rend `false`, ne lève jamais (le geste n’attend rien)', `${ok} ${ok2} ${erreur}`); }
    // ── H. la copie, le panneau ──
    { let identique = false; try { cp.execFileSync(process.execPath, [path.join(__dirname, 'recopier-cles-auto.cjs'), '--verifie'], { stdio: 'pipe' }); identique = true; } catch (_) { identique = false; }
      dit(bgSrc != null ? /\/\/ <cles-auto>[\s\S]*CLES_AUTO = Object\.freeze\(\[/.test(texteBg) : identique, 'H1 la copie <cles-auto> de background.js est celle de src/automatisations/cles.js (refabriquée par script)');
      const M = await importer(CLES);
      const badge = badgeSrc != null ? badgeSrc : fs.readFileSync(BADGE, 'utf8');
      const sansC = badge.replace(/\/\/.*$/gm, '');
      const rangees = Array.isArray(M.CLES_AUTO) ? M.CLES_AUTO.filter((x) => x.regler && x.regler.ou === 'extension' && x.regler.page === 'automatisations').map((x) => x.regler.id) : [];
      dit(rangees.length >= 10 && /for \(const g of GROUPES_AUTO\)/.test(sansC) && /CLES_AUTO_PANNEAU\.filter\(\(x\) => x\.groupe === g && x\.rangee\)/.test(sansC) && rangees.every((id) => badge.includes(`"rangee":"${id}"`)),
        'H2 le panneau bâtit ses groupes et l’ordre de ses rangées sur le contrat recopié (mêmes groupes, même ordre que l’app)', rangees.join(','));
      const sansCom = badge.replace(/\/\/.*$/gm, '');
      dit(/\$\{traceAuto7\(x, au\)\}/.test(sansCom) && /data-auto-trace="rien"/.test(sansCom) && /data-auto-trace="passu">—/.test(sansCom), 'H3 le panneau rend « Dernier geste » sur chaque rangée, « Rien fait encore » si rien, « — » si pas lu');
      const bloc = (/function traceAuto7[\s\S]*?\n  }\n/.exec(sansCom) || [''])[0] + (/\.au7-trace[^{]*\{[^}]*\}/.exec(sansCom) || [''])[0];
      dit(bloc && !/transition|animation|@keyframes/.test(bloc), 'H4 rien ne bouge : aucune transition ni animation sur la ligne « Dernier geste »'); }
    // ── I. le serveur ──
    { const V = await importer(SERVEUR);
      const ev = V && typeof V.evenementsExtension === 'function' ? V.evenementsExtension([{ id: `journal_vrm_${UID}_0123456789abcdef`, e: [{ t: Date.now(), s: 'offre_acceptee', auto: 'offres_accepter', x: '70001', p: 52, num: '45' }, { t: Date.now() - 1000, s: 'auto_arret', auto: '*', raison: 'captcha' }, { t: Date.now() - 2000, s: 'auto_arret', auto: 'prix_baisse', raison: 'pause_403' }] }]) : [];
      const acc = ev.find((x) => x.type === 'offre_acceptee'), arr = ev.filter((x) => x.type === 'auto_arret');
      dit(acc && acc.auto === true && acc.cleAuto === 'offres_accepter' && arr.some((x) => x.cleAuto === 'prix_baisse' && x.raison === 'pause_403') && arr.every((x) => x.cleAuto === 'prix_baisse' || x.cleAuto === '*'), 'I1 le serveur lit la clé et la raison telles que l’extension les écrit', JSON.stringify(ev)); }
  } finally { if (src !== BG) { try { fs.unlinkSync(src); } catch (_) {} } }
  return res;
}

const MUTATIONS = [
  ['clé libre', (b) => b.replace("if (typeof x.auto === 'string' && (x.auto === '*' || CLES_AUTO.includes(x.auto))) e.auto = x.auto;", "if (typeof x.auto === 'string') e.auto = x.auto;")],
  ['raison recopiée', (b) => b.replace("return m && RAISONS_AUTO.includes(m) ? m : 'autre';", 'return m || s0;')],
  ['arrêt sans mémoire', (b) => b.replace("if (am[cle] && am[cle].raison === r) return false;", '')],
  ['Leboncoin muet', (b) => b.replace('const lbcJ = vcJ ? null : /^lbc:([\\w-]{1,64})$/.exec(u);', 'const lbcJ = null;')],
  ['arrêt périmé gardé', (b) => b.replace('if (o.arret && o.geste && o.geste.t >= o.arret.t) delete o.arret;', '')],
  ['geste d’avant compté', (b) => b.replace("const k = e && typeof e.auto === 'string' ? e.auto : '';", "const k = e && e.auto ? String(e.auto === true ? 'offres_accepter' : e.auto) : '';")],
  ['noté pour son toucher', (b) => b.replace('if (p && !(opts && opts.manuel)) {', 'if (p) {')],
  ['cycle sans clé', (b) => b.replace("auto: d && d.regle && d.regle.cycle ? 'repub_cycle' : d && d.source === 'regle' ? 'prix_baisse' : true }", "auto: true }")],
  ['prudence muette', (b) => b.replace("if (!avant) Promise.resolve().then(() => noterArret(String(uid), '*',", "if (false) Promise.resolve().then(() => noterArret(String(uid), '*',")],
  ['arrêt bloquant', (b) => b.replace("    } catch (_) { return false; }\n  });\n  _chaineArrets", "    } finally {}\n  });\n  _chaineArrets")],
];

(async () => {
  const res = await controles();
  let rouges = 0;
  for (const r of res) { if (!r.ok) rouges++; console.log(`${r.ok ? '✅' : '❌'} ${r.m}${r.ok ? '' : ' — ' + r.d}`); }
  if (process.argv.includes('--prouve')) {
    const bg = fs.readFileSync(BG, 'utf8');
    for (const [nom, m] of MUTATIONS) {
      const mu = m(bg);
      if (mu === bg) { console.log(`❌ mutation « ${nom} » : motif introuvable`); rouges++; continue; }
      const r = await controles({ bgSrc: mu });
      const n = r.filter((x) => !x.ok).length;
      console.log(`${n ? '✅' : '❌'} mutation « ${nom} » : ${n} contrôle(s) rouge(s)`);
      if (!n) rouges++;
    }
    const badge = fs.readFileSync(BADGE, 'utf8');
    const r = await controles({ badgeSrc: badge.replace('${traceAuto7(x, au)}', '').replace('for (const g of GROUPES_AUTO) {', 'for (const g of ["favoris", "offres", "prix", "apresvente"]) {') });
    const n = r.filter((x) => !x.ok).length;
    console.log(`${n ? '✅' : '❌'} mutation « panneau sans dernier geste » : ${n} contrôle(s) rouge(s)`); if (!n) rouges++;
  }
  console.log(rouges ? `❌ audit-automatismes-ext : ${rouges} rouge(s)` : `✅ audit-automatismes-ext : ${res.length} contrôles verts`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
