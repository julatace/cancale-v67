#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  REPUBLIER : LE CHOIX AU LANCEMENT — 18 déc., ext. 5.705 `repubchoix`
//
//  Julien, 18 déc. : « ça prend 12 minutes à mettre en brouillon. Donc je pense qu'au moment de la publication, on peut
//  demander à la personne si elle veut que VRM publie tout de suite ou alors que passe de brouillon à en ligne ou simplement
//  qu'elle veut republier directement brouillon […] et qu'après c'est elle qui le fasse manuellement, tu vois. Et là du coup
//  c'est de en ligne à brouillon et pas de en ligne à en ligne. »
//
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) face à un faux Vinted, puis on lit l'app et le panneau :
//   L1  « Tout de suite » (`vite`) : coffre → brouillon → suppression, mise en ligne planifiée après 45–75 s TIRÉES AU HASARD
//       (jamais fixe : deux tirages diffèrent), l'ordre n'est pas inversé
//   L2  « Brouillon, puis en ligne » (sans mode) : la même séquence, SON délai (≥ 12 min pour le défaut de 15)
//   L3  « Laisser en brouillon » (`horsligne`) : coffre → brouillon → suppression, AUCUNE mise en ligne planifiée ; le coffre
//       dit « brouillon » (publier = non, ancienne supprimée)
//   L4  la commande à distance : `vite` et `horsligne` passent (chacun sa clé), tout autre mode refusé ; l'extension relie
//       chaque mode à SON chemin (`modeRepubLancement`)
//   L5  l'app : « Automatique » = TROIS rangées en UN toucher (tout de suite · brouillon puis en ligne · laisser en brouillon),
//       chacune par SA confirmation ; « tout de suite » et « laisser en brouillon » demandent la 5.705 (`republierChoix`) ;
//       le dernier choix retenu PAR LECTEUR ; textes ≤ 8 mots dans les 5 langues, « hors ligne » dit
//   L6  le panneau de l'extension : les trois choix en UNE rangée de pilules, retenus (`vrm_repub_choix`), « hors ligne » dit
//  `AUDIT_BG=<chemin>` juge un autre background.js. `--mutation=nom` ; `--prouve` : chaque mutation doit rendre l'audit rouge.
//  Données inventées.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
let BG = process.env.AUDIT_BG || path.join(RACINE, 'vinted-sync-extension', 'background.js');
let SRC_CHOIX = path.join(RACINE, 'src', 'agir', 'ChoixRepublier.jsx');
let SRC_PORTE = path.join(RACINE, 'src', 'agir', 'porte.js');
let SRC_ADIST = path.join(RACINE, 'src', 'aDistance.js');
let SRC_BADGE = path.join(RACINE, 'vinted-sync-extension', 'vrm-badge.js');
const MUTATIONS = {
  'vite-delai-etroit': ["return Math.round(45000 + hasard() * 30000);", 'return Math.round(45000 + hasard() * 3000);', 'bg'],
  'vite-delai-fixe': ["if (base === 0) return Math.round(45000 + hasard() * 30000);", 'if (base === 0) return 60000;', 'bg'],
  'vite-ignore': ["if (mode === 'vite') return { delaiPublication: 0 };", '', 'bg'],
  'horsligne-publie': ["if (mode === 'horsligne') return { versBrouillon: true };", '', 'bg'],
  'adist-sans-choix': ["mode !== 'vite' && mode !== 'horsligne' && mode !== 'remise') return { refus: 'arguments' };", "mode !== 'remise') return { refus: 'arguments' };", 'adist'],
  'choix-sans-porte': ['const choixOk = autoOk && jC.ok;', 'const choixOk = autoOk;', 'choix'],
  'horsligne-sans-confirmation': ["prendre('auto-horsligne', confirmer('horsligne'))", "prendre('auto-horsligne', () => partir('horsligne'))", 'choix'],
  'porte-mode-perdu': ['...(avecMode ? { mode } : {})', "...(mode === 'brouillon' || mode === 'valider' ? { mode } : {})", 'porte'],
  'badge-choix-oublie': ["try { chrome.storage.local.set({ vrm_repub_choix: choixRepub6 }); } catch (_) {}", '', 'badge'],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: { ...process.env } });
    const rouge = r.status === 1 && /❌ L\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
const lireSrc = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch (_) { return ''; } };
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const cible = { bg: BG, adist: SRC_ADIST, choix: SRC_CHOIX, porte: SRC_PORTE, badge: SRC_BADGE }[M[2]];
  const s = lireSrc(cible); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `mut-repub-lancement-${argMut}-${process.pid}${path.extname(cible)}`);
  fs.writeFileSync(dest, s.split(M[0]).join(M[1]));
  if (M[2] === 'bg') BG = dest; else if (M[2] === 'adist') SRC_ADIST = dest; else if (M[2] === 'choix') SRC_CHOIX = dest; else if (M[2] === 'badge') SRC_BADGE = dest; else SRC_PORTE = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const JETON = 'jeton-page-banc-0123456789';
const nowISO = () => new Date().toISOString();
const MODELE = { item: { id: 9101, title: 'Nike Air Max 1', description: 'nickel', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 3, photos: [{ id: 1, url: 'https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg' }] } };
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_Ka3jojtDMin8/f800/2.jpeg'];

function monter() {
  const lignes = { main: { capturedAt: nowISO(), vinted_annonce_numeros: { '9101': { numero: '41' } } }, vinted_item_details: {},
    coffre_111_9101: { id: '9101', title: 'Nike Air Max 1', price: 60, desc: 'Nickel, boîte d’origine', photos: PHOTOS },
    vrm_vinted_modele: { '9101': { corps: JSON.stringify(MODELE), at: nowISO(), uid: '111' } } };
  let n = 500;
  const etat = { ancienneSupprimee: false, enLigne: false };
  const f = faireFond({ src: BG, lignes, store: { __repubRequetes: true }, cdn: () => ({ status: 200 }),
    vinted: (e) => {
      if (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin)) return etat.ancienneSupprimee ? { status: 404, body: {} } : { status: 200, body: MODELE };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) { n++; return { status: 200, body: { id: n, orientation: 0, ai_detected: false, c2pa_read_error: 'other', digital_source_type: [] } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) return { status: 200, body: { draft: { id: 88001 } } };
      if (e.methode === 'POST' && /\/item_upload\/drafts\/\d+\/completion$/.test(e.chemin)) { etat.enLigne = true; return { status: 200, body: { item: { id: 88001 } } }; }
      if (e.methode === 'POST' && /\/items\/9101\/delete$/.test(e.chemin)) { etat.ancienneSupprimee = true; return { status: 200, body: {} }; }
      return { status: 404, body: {} };
    } });
  f.ctx.__vrmPausesVues = [];
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  return f;
}
const lettre = (v) => v.methode === 'GET' && /item_upload\/items\/9101$/.test(v.chemin) ? 'L' : v.methode === 'GET' && /item_upload\/items\/\d+$/.test(v.chemin) ? 'R' : /attributes$/.test(v.chemin) ? 'A' : /photos$/.test(v.chemin) ? 'P' : /completion$/.test(v.chemin) ? 'M' : /drafts$/.test(v.chemin) ? 'B' : /delete$/.test(v.chemin) ? 'S' : '?';
const seq = (f) => f.j.vinted.map(lettre).join('');
const vbDe = (f) => (f.lignes.coffre_111_9101 && f.lignes.coffre_111_9101.versBrouillon) || {};
const appel = async (fn) => { try { return await fn(); } catch (e) { return { erreur: String(e && e.stack || e).slice(0, 400) }; } };
// La commande telle que la file à distance la fabrique (`commandeRepubMode`), puis le vrai `recreerVinted`.
const lancer = async (f, mode) => {
  const cmd = f.ctx.commandeRepubMode ? f.ctx.commandeRepubMode('111', mode ? { id: '9101', mode } : { id: '9101' }, { num: '41' }) : null;
  if (!cmd || cmd.cmd !== 'recreerVinted') return { cmd, r: null };
  const t0 = Date.now();
  const r = await appel(() => f.ctx.recreerVinted({ ...cmd, prix: 54, titre: 'Nike Air Max 1' }));
  return { cmd, r, t0 };
};
const attente = (f) => Object.values(f.store.vrmRepubAttente || {});
const mots = (t) => String(t || '').replace(/\{[^}]*\}/g, 'X').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

(async () => {
  console.log('L1 · « Tout de suite » : en ligne après 45–75 s au hasard');
  const tirages = []; let fondL1 = null;
  for (let k = 0; k < 4; k++) {
    const f = monter(); const { cmd, r, t0 } = await lancer(f, 'vite'); fondL1 = f;
    const a = attente(f); const dt = a.length === 1 ? Number(a[0].du) - t0 : NaN;
    tirages.push(dt);
    if (k === 0) {
      dit(cmd && cmd.delaiPublication === 0 && !cmd.versBrouillon, 'L1 la commande « vite » demande la mise en ligne « tout de suite » (délai 0)', JSON.stringify(cmd));
      dit(seq(f) === 'LAPPBS' && r && r.etape === 'attente' && a.length === 1, 'L1 coffre → brouillon → suppression, mise en ligne planifiée — l’ordre n’est pas inversé', seq(f) + ' ' + JSON.stringify(r));
      dit(dt >= 44000 && dt <= 77000, 'L1 la mise en ligne part entre 45 et 75 s (pas 12 min)', String(dt));
    }
  }
  // (1er janv.) Deux tirages JUSTES tombent à moins de 50 ms l'un de l'autre une fois sur 300 (rouge au hasard, 6 ms d'écart). La règle se juge
  // sur quatre lancements complets, puis sur 400 tirages de la VRAIE fonction : tous dans 45–75 s, étalés sur toute la plage, presque tous
  // distincts. Un délai fixe, ou tiré dans un coin de la plage, reste rouge ; un hasard juste ne l'est plus (moins d'une fois sur un million).
  dit(tirages.length === 4 && tirages.every((x) => Number.isFinite(x) && x >= 44000 && x <= 77000) && Math.max(...tirages) - Math.min(...tirages) > 50, 'L1 quatre lancements ⇒ des délais différents (tiré au hasard, jamais fixe)', JSON.stringify(tirages));
  const t400 = []; try { for (let k = 0; k < 400; k++) t400.push(Number(fondL1.ctx.delaiPublicationMs(0))); } catch (e) { t400.length = 0; }
  const dixiemes = new Set(t400.map((x) => Math.min(9, Math.floor((x - 45000) / 3000))));
  dit(t400.length === 400 && t400.every((x) => x >= 45000 && x <= 75000) && dixiemes.size === 10 && new Set(t400).size >= 380, 'L1 400 tirages : tous entre 45 et 75 s, dans chaque dixième de la plage, presque tous distincts', JSON.stringify({ n: t400.length, min: Math.min(...t400), max: Math.max(...t400), dixiemes: dixiemes.size, distincts: new Set(t400).size }));

  console.log('L2 · « Brouillon, puis en ligne » : SON délai');
  { const f = monter(); const { cmd, r, t0 } = await lancer(f, '');
    const a = attente(f); const dt = a.length === 1 ? Number(a[0].du) - t0 : NaN;
    dit(cmd && cmd.delaiPublication == null && !cmd.versBrouillon && !cmd.attendreValidation, 'L2 sans mode : la séquence entière, rien de changé', JSON.stringify(cmd));
    dit(seq(f) === 'LAPPBS' && r && r.etape === 'attente' && dt >= 0.8 * 2 * 60000 - 5000 && dt <= 1.2 * 2 * 60000 + 5000, 'L2 coffre → brouillon → suppression, mise en ligne après SON délai (≈ 2 min depuis le 31 déc., 15 avant)', seq(f) + ' ' + Math.round(dt / 1000) + ' s'); }

  console.log('L3 · « Laisser en brouillon » : en ligne → brouillon, rien en ligne');
  { const f = monter(); const { cmd, r } = await lancer(f, 'horsligne');
    dit(cmd && cmd.versBrouillon === true && !cmd.attendreValidation, 'L3 la commande « horsligne » demande un brouillon SANS mise en ligne', JSON.stringify(cmd));
    dit(seq(f) === 'LAPPBS', 'L3 coffre → brouillon → suppression de l’ancienne (l’ordre de toujours, rien n’est supprimé sans brouillon)', seq(f));
    dit(!f.j.vinted.some((v) => /completion$/.test(v.chemin)) && attente(f).length === 0, 'L3 AUCUNE mise en ligne, rien de planifié : hors ligne jusqu’à SA publication', JSON.stringify(attente(f).map((x) => x.id)));
    const vb = vbDe(f);
    dit(r && r.accepte === true && r.brouillon === true && vb.publier === false && vb.supprime === true && vb.attente !== true, 'L3 le coffre : brouillon, ancienne supprimée, pas « à valider »', JSON.stringify({ r, publier: vb.publier, supprime: vb.supprime, attente: vb.attente })); }

  console.log('L4 · la commande à distance');
  { const src = lireSrc(SRC_ADIST);
    const m = /\/\/ <a-distance-regle>[^\n]*\n([\s\S]*?)\/\/ <\/a-distance-regle>/.exec(src);
    let fx = null;
    try { fx = new Function((m ? m[1] : src).replace(/^export /gm, '') + '\nreturn { adistCommande, adistEmpreinte };')(); } catch (e) { fx = null; }
    const adistCommande = fx && ((d) => fx.adistCommande({ ...d, empreinte: fx.adistEmpreinte(d) }));
    const base = { v: 1, geste: 'republier', site: 'vinted', compte: '111', pour: '0123abcd-0000-4000-8000-000000000001', demandeLe: Date.now(), confirme: true };
    const cV = adistCommande && adistCommande({ ...base, args: { id: '9101', mode: 'vite' } });
    const cH = adistCommande && adistCommande({ ...base, args: { id: '9101', mode: 'horsligne' } });
    const c0 = adistCommande && adistCommande({ ...base, args: { id: '9101' } });
    const cX = adistCommande && adistCommande({ ...base, args: { id: '9101', mode: 'publier' } });
    dit(cV && cV.args && cV.args.mode === 'vite' && cH && cH.args && cH.args.mode === 'horsligne' && c0 && cV.cle !== cH.cle && cV.cle !== c0.cle && cH.cle !== c0.cle, 'L4 « vite » et « horsligne » passent, chacun sa clé', JSON.stringify([cV, cH]));
    dit(cX && cX.refus, 'L4 tout autre mode est refusé (jamais deviné)', JSON.stringify(cX));
    const bg = lireSrc(BG);
    // (22 déc., cloud-annonces) + `remise` : « Remettre en vente » d'une annonce gardée au Cloud (aDistance.js, même règle).
    const blocBg = /if \(mode !== 'brouillon' && mode !== 'valider' && mode !== 'vite' && mode !== 'horsligne' && mode !== 'remise'\) return \{ refus: 'arguments' \};/;
    dit(blocBg.test(bg) && blocBg.test(src), 'L4 la même règle dans l’app et l’extension'); }

  console.log('L5 · la feuille de l’app');
  { const s = lireSrc(SRC_CHOIX).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
    dit(['auto-vite', 'auto-enligne', 'auto-horsligne'].every((k) => s.includes(`'data-choix-republier-option': '${k}'`)) && s.includes("'data-choix-republier-option': 'main'"), 'L5 « Automatique » : trois rangées (tout de suite · brouillon puis en ligne · laisser en brouillon), « À la main » reste');
    dit(/const choixOk = autoOk && jC\.ok;/.test(s) && /useJugerCibles\(cibles, 'republierChoix'\)/.test(s) && /indisponible=\{!choixOk\}[\s\S]{0,700}'auto-vite'/.test(s) && /indisponible=\{!choixOk\}[\s\S]{0,700}'auto-horsligne'/.test(s), 'L5 « tout de suite » et « laisser en brouillon » passent SA porte (5.705) : extension plus ancienne ⇒ éteintes + le geste');
    dit(/prendre\('auto-vite', confirmer\('vite'\)\)/.test(s) && /prendre\('auto-horsligne', confirmer\('horsligne'\)\)/.test(s) && /prendre\('auto-enligne', confirmer\(''\)\)/.test(s) && /onClick=\{\(\) => partir\(modeConf\)\}/.test(s), 'L5 UN toucher choisit, SA confirmation fait partir (l’ancienne est supprimée dans les trois cas)');
    dit(/const MODES = \['main', 'auto-vite', 'auto-enligne', 'auto-horsligne'\];/.test(s) && /localStorage\.setItem\(CLE_MODE_REPUBLIER, v\)/.test(s), 'L5 le dernier choix est retenu pour CE lecteur');
    const p = lireSrc(SRC_PORTE);
    dit(/mode === 'vite' \|\| mode === 'horsligne' \? 'republierChoix'/.test(p) && /\.\.\.\(avecMode \? \{ mode \} : \{\}\)/.test(p) && /const confirmerSi = mode === 'brouillon' \? null : confirmer;/.test(p), 'L5 la porte : SON geste (`republierChoix`), le mode voyage dans la commande ; seul « brouillon » part sans confirmation');
    const pa = lireSrc(path.join(RACINE, 'src', 'agir', 'peutAgir.js'));
    dit(/republierChoix: \{ cap: 'repubchoix', dist: 'republier', distCap: 'repubchoix' \}/.test(pa), 'L5 `republierChoix` demande la capacité `repubchoix`');
    const app = lireSrc(path.join(RACINE, 'src', 'App.jsx'));
    dit(/repubchoix: '5\.705\.0'/.test(app), 'L5 `EXT_CAPACITES` : `repubchoix` arrive en 5.705.0');
    let textes = true; const det = [];
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      let d = {}; try { const t = lireSrc(path.join(RACINE, 'src', 'i18n', 'langues', l, 'republierMainCote.js')); d = new Function(t.replace(/^export default/m, 'return'))(); } catch (_) { d = {}; }
      for (const k of ['choixRepub.auto.vite', 'choixRepub.auto.vite.sous', 'choixRepub.auto.enligne', 'choixRepub.auto.enligne.sous', 'choixRepub.auto.horsligne', 'choixRepub.auto.horsligne.sous', 'rs.confirmer.ok.horsligne']) {
        if (!d[k] || mots(d[k]) > 8) { textes = false; det.push(`${l}:${k}=${d[k] || '∅'}`); }
      }
    }
    dit(textes, 'L5 chaque texte du choix existe dans les 5 langues, 8 mots au plus', det.join(' | '));
    let fr = {}; try { fr = new Function(lireSrc(path.join(RACINE, 'src', 'i18n', 'langues', 'fr', 'republierMainCote.js')).replace(/^export default/m, 'return'))(); } catch (_) {}
    dit(/hors ligne/i.test(fr['choixRepub.auto.horsligne.sous'] || '') && /tu publies/i.test(fr['choixRepub.auto.horsligne.sous'] || ''), 'L5 « Laisser en brouillon » dit clairement : hors ligne jusqu’à ce que TU publies', fr['choixRepub.auto.horsligne.sous']); }

  console.log('L6 · le panneau de l’extension');
  { const b = lireSrc(SRC_BADGE);
    dit(/const CHOIX_REPUB6 = \['vite', 'delai', 'brouillon'\];/.test(b) && /data-atelier-choix/.test(b) && /\$\{choix\}/.test(b), 'L6 les trois choix en UNE rangée de pilules, au lancement');
    dit(/chrome\.storage\.local\.get\('vrm_repub_choix'/.test(b) && /chrome\.storage\.local\.set\(\{ vrm_repub_choix: choixRepub6 \}\)/.test(b) && /retenirChoix6\(o\)/.test(b), 'L6 le dernier choix est retenu (avec SON délai)');
    dit(/publier: c\.k !== 'brouillon', delai: c\.k === 'vite' \? 0 : c\.d/.test(b), 'L6 le choix retenu est celui proposé au lancement suivant');
    const ui = lireSrc(path.join(RACINE, 'vinted-sync-extension', 'vrm-ui.js'));
    const okUi = ['rq9_c_vite', 'rq9_c_delai', 'rq9_c_brouillon', 'rq9_c_brouillon_note'].every((k) => { const m = new RegExp(k + ': \\{ fr: "([^"]+)", en: "([^"]+)", es: "([^"]+)", it: "([^"]+)", de: "([^"]+)" \\}').exec(ui); return m && m.slice(1).every((t) => mots(t) <= 8); });
    dit(okUi && /data-atelier-hors-ligne/.test(b), 'L6 textes du panneau dans les 5 langues (≤ 8 mots), « hors ligne » dit quand le brouillon reste'); }

  console.log(`\n${ok}/${ok + ko} contrôles verts`);
  process.exit(ko ? 1 : 0);
})();
