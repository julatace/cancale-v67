#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-lbcvc-optionnel — LEBONCOIN ET VESTIAIRE, ACCÈS FACULTATIFS (23 déc., train ext 18, 5.793 `lbcvcoptionnel`)
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Coordinateur : à l'installation, l'extension ne demande que Vinted, ses hôtes techniques et vrm.center ; Leboncoin et
//  Vestiaire passent en `optional_host_permissions`, leurs scripts de page sont enregistrés à la demande. CRUCIAL : Julien
//  s'en sert tous les jours, une mise à jour ne doit RIEN lui faire perdre.
//  Exécute le VRAI background.js (scripts/_fond-vm.cjs, `scriptsDynamiques`) :
//   A. le manifeste : aucun accès ni script Leboncoin / Vestiaire obligatoire ; les deux en facultatif ; la liste
//      `SCRIPTS_SITES` redonne, bloc pour bloc, le manifeste d'avant (`manifesteComplet` = la 5.786 hors version) ;
//   B. SANS l'accès : aucun script enregistré ; chaque commande de l'app sur ces sites répond `autorisation-<site>`,
//      rien ne part (aucun onglet, aucun message à un onglet) ; les veilles de fond se taisent et le notent ; aucune lecture,
//      aucun compte « ouvert » ; l'état pour l'app et l'Accueil disent « absente » ; « Autoriser » ouvre la carte ;
//   C. AVEC l'accès : les 9 scripts enregistrés EXACTEMENT comme les blocs d'avant (fichiers, sites, moment, monde, cadres),
//      une seule fois (un réveil de plus n'enregistre rien) ; les gestes passent la porte comme avant ;
//   D. un site seulement, puis l'accès retiré : seuls ses scripts, puis plus rien ; « pas su » ne retire rien ;
//   E. LA MISE À JOUR CHEZ JULIEN : la règle de Chrome (permissions_manager.cc, recopiée ci-dessous) garde l'accès d'un hôte
//      passé d'obligatoire à facultatif ⇒ au premier réveil de la 5.793 ses scripts sont réenregistrés, sans un geste ; si
//      l'accès manquait quand même, la carte « Autoriser » s'ouvre UNE fois, et seulement s'il se servait du site ;
//   F. Orion, Firefox, Safari : manifeste déclaré (rien enregistré, rien refusé) ; leurs fabricants gardent les blocs ;
//   G. l'Accueil (vrm-accueil.js) : « Pas autorisé · rien n'est lu » + « Autoriser », aucun lien vers le site.
//  `--src <background.js>` : la preuve sur le code d'AVANT (doit être rouge). `--prouve` : chaque garde affaiblie dans une
//  copie ⇒ rouge.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm');
const R = path.join(__dirname, '..');
const EXT0 = path.join(R, 'vinted-sync-extension');
const EXT = (() => { const i = process.argv.indexOf('--ext'); return i > 0 ? path.resolve(process.argv[i + 1]) : EXT0; })();
// (30 déc., lancement) joué INTERRUPTEUR COUPÉ (scripts/_sans-interrupteur.cjs) : le mécanisme qui reviendra quand Leboncoin et
// Vestiaire se rouvriront ; aujourd'hui ils sont cachés, et c'est audit-plateformes-bientot (V) qui le juge.
const SRC = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : require('./_sans-interrupteur.cjs').copieSansInterrupteur(path.join(EXT, 'background.js')); })();
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const SF = require('./_sites-facultatifs.cjs');
const LBC = 'https://*.leboncoin.fr/*', VC = 'https://*.vestiairecollective.com/*';

const MUTATIONS = {
  'commande-sans-porte': ['background.js', "  { const site = siteDeCommande(msg); if (site && (await siteAutorise(site)) !== true) return refusSite(site); }\n", ''],
  'acces-toujours-vrai': ['background.js', "  try { const v = await avecDelai(chrome.permissions.contains({ origins: s.origines }), 3000, null); return v === true ? true : v === false ? false : null; } catch (_) { return null; }", '  return true;'],
  'tache-sans-porte': ['background.js', "  const site = SITE_DE_TACHE[nom];\n  if (!site) return fn;", '  return fn;'],
  'scripts-sans-acces': ['background.js', "const voulus = SCRIPTS_SITES.filter((b) => acc[b.site] === true && eteinte[b.site] === false).map(enregistrementDe);", 'const voulus = SCRIPTS_SITES.map(enregistrementDe);'],
  'retrait-oublie': ['background.js', "  if (aRetirer.length) { try { await chrome.scripting.unregisterContentScripts({ ids: aRetirer }); } catch (_) { return null; } }\n", ''],
  'pas-su-retire': ['background.js', "if (b && ((pasSu.includes(b.site) && eteinte[b.site] !== true) || eteinte[b.site] === null)) return false; ", ''],
  'releve-lbc-sans-porte': ['background.js', "  if ((await siteAutorise('leboncoin')) !== true) { noterDiag('sans_autorisation_leboncoin'); return { fait: false, raison: 'autorisation' }; }", ''],
  'lecture-lbc-sans-porte': ['background.js', "async function lbcLectureUn(compte, quoi, uuid, plafond) {\n  if ((await siteAutorise('leboncoin')) !== true) return { ok: false, code: SITES_FACULTATIFS.leboncoin.code };", 'async function lbcLectureUn(compte, quoi, uuid, plafond) {'],
  'compte-vc-sans-porte': ['background.js', "async function compteVcOuvert() {\n  if ((await siteAutorise('vestiaire')) !== true) return '';", 'async function compteVcOuvert() {'],
  'carte-maj-a-chaque-fois': ['background.js', "  if (deja) return { saute: 'deja' };\n", ''],
  'carte-maj-sans-usage': ['background.js', "filter((s) => util[s] && acc[s] === false)", "filter((s) => acc[s] === false)"],
  'etat-sans-acces': ['background.js', "autorisations: Object.assign({ ebay: await ebayAutorise() }, await autorisationsSites()),", 'autorisations: { ebay: await ebayAutorise() },'],
  'script-oublie': ['background.js', '  { "id": "vrm-vc-inject", "site": "vestiaire", "matches": ["https://*.vestiairecollective.com/*"], "js": ["vc-inject.js"], "run_at": "document_start", "world": "MAIN", "all_frames": false },\n', ''],
  'monde-perdu': ['background.js', '"js": ["lbc-inject.js"], "run_at": "document_start", "world": "MAIN", "all_frames": true }', '"js": ["lbc-inject.js"], "run_at": "document_start", "all_frames": true }'],
  'hote-obligatoire': ['manifest.json', '    "https://vrm.center/*",\n', '    "https://vrm.center/*",\n    "https://*.leboncoin.fr/*",\n'],
  'accueil-lien-sans-acces': ['vrm-accueil.js', "      if (x.autorise === false) return", "      if (x.autorise === 'jamais') return"],
};
if (process.argv.includes('--prouve')) {
  const dir0 = fs.mkdtempSync(path.join(os.tmpdir(), 'lbcvc-'));
  let rouges = 0, n = 0;
  const seules = (process.env.MUTATIONS || '').split(',').filter(Boolean);   // MUTATIONS=a,b : n'en jouer que certaines
  for (const [nom, [fichier, a, b]] of Object.entries(MUTATIONS)) {
    if (seules.length && !seules.includes(nom)) continue;
    n++;
    const src = fs.readFileSync(path.join(EXT0, fichier), 'utf8');
    if (!src.includes(a)) { console.log(`❌ ${nom} : motif introuvable dans ${fichier}`); continue; }
    const dir = path.join(dir0, nom); fs.mkdirSync(dir);
    for (const f of fs.readdirSync(EXT0)) if (f !== fichier) fs.symlinkSync(path.join(EXT0, f), path.join(dir, f));
    fs.writeFileSync(path.join(dir, fichier), src.replace(a, b));
    const r = cp.spawnSync(process.execPath, [__filename, '--ext', dir], { encoding: 'utf8', timeout: 240000 });
    const rouge = r.status !== 0; if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}${rouge ? '  — ' + ((r.stdout.match(/❌ [^\n]*/) || [''])[0]).slice(0, 150) : ''}`);
  }
  fs.rmSync(dir0, { recursive: true, force: true });
  console.log(`\n${rouges === n ? '✅' : '❌'} ${rouges}/${n} mutations rouges`);
  process.exit(rouges === n ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const { faireFond } = require('./_fond-vm.cjs');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const essayer = async (f, repli) => { try { return await f(); } catch (e) { return repli === undefined ? { erreur: String(e && e.message || e) } : repli; } };
// Les commandes de l'app sur ces sites (le nom tel que l'app l'envoie) — une par geste.
const CMDS = [
  ['leboncoin', { cmd: 'lbcPause', id: '2900000001', compte: 'a1b2c3d4-0000-4000-8000-000000000001' }],
  ['leboncoin', { cmd: 'lbcSupprime', id: '2900000001', confirme: true }],
  ['leboncoin', { cmd: 'lbcPublier', id: '9001' }],
  ['leboncoin', { cmd: 'lbcRepondre', conv: 'x', texte: 'Bonjour' }],
  ['leboncoin', { cmd: 'lbcOffre', geste: 'accepter', id: 'x' }],
  ['leboncoin', { cmd: 'lbcPrix', id: '2900000001', prix: 80 }],
  ['leboncoin', { cmd: 'lbcRelire' }],
  ['leboncoin', { cmd: 'importSiteTout', site: 'leboncoin', compte: 'a1b2c3d4' }],
  ['leboncoin', { cmd: 'publierFiche', site: 'leboncoin', fiche: {} }],
  ['vestiaire', { cmd: 'vcPreparer', id: '9001' }],
  ['vestiaire', { cmd: 'vcRepondre', conv: 'x', texte: 'Bonjour' }],
  ['vestiaire', { cmd: 'vcOffre', geste: 'accepter', id: 'x' }],
  ['vestiaire', { cmd: 'vcOffreAimes', id: 'x' }],
  ['vestiaire', { cmd: 'vcPrix', id: 'x', prix: 80 }],
  ['vestiaire', { cmd: 'importSiteTout', site: 'vestiaire', compte: '12345' }],
];
const ONGLETS = [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }, { id: 9, url: 'https://www.leboncoin.fr/compte/part/mes-annonces', status: 'complete' }, { id: 11, url: 'https://fr.vestiairecollective.com/account/sales/', status: 'complete' }];
// Les cartes que les scripts de page avaient rangées (un onglet Leboncoin, un onglet Vestiaire ouverts, un compte vu).
const STORE_SITES = () => ({
  vrmLbcCompte: { v: 2, id: 'lbc-account:a1b2c3d4-0000-4000-8000-000000000001', name: 'Banc' },
  vrmLbcTransport: { 9: { source: 'prive', compte: 'lbc-account:a1b2c3d4-0000-4000-8000-000000000001', at: Date.now() } },
  vrmVcOnglets: { 11: { compte: '12345', at: Date.now() } },
  vrmVcCapte: { ventes: { at: Date.now() - 3600e3 } },
});
const monter = (o = {}) => faireFond(Object.assign({ src: SRC, connecte: '111', scriptsDynamiques: true, onglets: ONGLETS.map((x) => Object.assign({}, x)), store: STORE_SITES() }, o));
const sansSites = (o) => !/leboncoin|vestiairecollective/.test(o);

(async () => {
  // ── A. LE MANIFESTE ─────────────────────────────────────────────────────────────────────────────────────────────
  let man = {}; try { man = JSON.parse(lire('manifest.json')); } catch (_) {}
  {
    const hp = man.host_permissions || [], op = man.optional_host_permissions || [];
    dit(!hp.some((h) => /leboncoin|vestiairecollective/.test(h)), 'A1 aucun accès Leboncoin ni Vestiaire demandé à l’installation', JSON.stringify(hp.filter((h) => /leboncoin|vestiaire/.test(h))));
    dit(op.includes(LBC) && op.includes(VC), 'A1 Leboncoin et Vestiaire en accès facultatifs', JSON.stringify(op));
    const cs = (man.content_scripts || []).filter((c) => (c.matches || []).some((m) => /leboncoin|vestiairecollective/.test(m)));
    dit(cs.length === 0, 'A2 aucun script de page déclaré sur Leboncoin ni Vestiaire', JSON.stringify(cs.map((c) => c.js)));
    dit(hp.some((h) => /vinted\.fr/.test(h)) && hp.includes('https://vrm.center/*') && (man.content_scripts || []).some((c) => (c.js || []).includes('inject.js') && (c.matches || []).includes('https://*.vinted.fr/*')), 'A3 Vinted, vrm.center et leurs scripts restent obligatoires');
    let defs = null; try { defs = SF.lireScriptsSites(fs.readFileSync(SRC, 'utf8')); } catch (_) { defs = null; }
    dit(Array.isArray(defs) && defs.length === 9 && defs.every((d) => d.js.every((f) => fs.existsSync(path.join(EXT, f)))), 'A4 `SCRIPTS_SITES` : 9 blocs, chaque fichier existe dans l’extension', defs ? defs.map((d) => d.id).join(', ') : 'introuvable');
    // Le manifeste d'avant (5.786, dernier commit qui déclarait Leboncoin et Vestiaire) ; hors dépôt git ⇒ « pas su », dit.
    let avant = null;
    try { avant = JSON.parse(cp.execFileSync('git', ['-C', R, 'show', 'e8b039ad41:vinted-sync-extension/manifest.json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch (_) { avant = null; }
    if (avant && defs) {
      const complet = SF.manifesteAvecSites(man, defs); avant.version = complet.version;
      // (30 déc., Julien : « on enlève tout ce qui parle de vtools ») les hôtes v-tools.com retirés EXPRÈS du manifeste d'avant, et eux seuls.
      const sansVt = (o) => (Array.isArray(o) ? o.filter((x) => !(typeof x === 'string' && /v-tools\.com/.test(x))).map(sansVt) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, sansVt(v)])) : o);
      avant = sansVt(avant);
      // (1er janv. 2027) vrm-bilan.js retiré EXPRÈS des pages Vinted (muet là depuis le 29 déc., posé à la demande sur Kops et Souk) : lui seul.
      for (const b of avant.content_scripts || []) if ((b.matches || []).some((m) => /vinted\./.test(m)) && Array.isArray(b.js)) b.js = b.js.filter((f) => f !== 'vrm-bilan.js');
      // Ce que la 5.793 a ajouté ailleurs que Leboncoin / Vestiaire ne fait pas partie de la comparaison : seul l'ordre des blocs et des hôtes compte.
      // (24 déc., 5.802 — ext-pays) Les hôtes ajoutés DEPUIS hors Leboncoin / Vestiaire (eBay.de/.it/.es) sont retirés de la
      //   comparaison, et seulement eux : un hôte Leboncoin ou Vestiaire en plus, ou n'importe quel bloc déplacé, reste rouge.
      const hotesAvant = new Set(JSON.stringify(avant).match(/https:\/\/[^"]+/g) || []);
      // (26 déc.) De même les FICHIERS du panneau ajoutés depuis (vrm-pages.js, vrm-offres.js…) : un fichier retiré ou déplacé reste rouge.
      const jsAvant = new Set(JSON.stringify(avant).match(/[\w./-]+\.js(?=")/g) || []);
      // (29 déc., 5.821 — logo du robot sur les pages des outils tiers) un hôte DÉJÀ connu ailleurs (Kops, Souk en accès
      //   facultatif) ajouté à un AUTRE bloc (`web_accessible_resources`) est un ajout de CE bloc : l'hôte est jugé dans le bloc d'avant
      //   au même endroit, plus dans tout le manifeste. Un hôte Leboncoin / Vestiaire, un hôte retiré ou un bloc déplacé reste rouge.
      const ajout = (x, la) => typeof x === 'string' && (/^https:\/\//.test(x) ? !(hotesAvant.has(x) && (!Array.isArray(la) || la.includes(x))) && !/leboncoin|vestiairecollective/.test(x) : /^vrm-[\w-]+\.js$/.test(x) && !jsAvant.has(x));
      const sansAjouts = (o, a) => (Array.isArray(o) ? o.filter((x) => !ajout(x, a)).map((x, i) => sansAjouts(x, Array.isArray(a) ? a[i] : undefined)) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, sansAjouts(v, a && typeof a === 'object' ? a[k] : undefined)])) : o);
      dit(JSON.stringify(sansAjouts(complet, avant)) === JSON.stringify(avant), 'A5 `SCRIPTS_SITES` + accès = le manifeste d’avant, bloc pour bloc, à la même place (Orion, Firefox, Safari)', 'diffère');
    } else console.log('ℹ️  A5 pas su : manifeste d’avant illisible (pas de dépôt git ici)');
  }
  // ── B. SANS L'ACCÈS ─────────────────────────────────────────────────────────────────────────────────────────────
  {
    const f = monter({ permis: sansSites });
    const C = f.ctx;
    await attendre(30);
    const r0 = await essayer(() => C.sitesAccorder('banc'));
    dit(Object.keys(f.j.scriptsDyn).length === 0 && r0 && !r0.erreur, 'B1 sans l’accès : aucun script enregistré sur Leboncoin ni Vestiaire', JSON.stringify({ r0, dyn: Object.keys(f.j.scriptsDyn) }));
    const nOnglets = (await C.chrome.tabs.query({})).length;
    const ratees = [];
    for (const [site, m] of CMDS) {
      const evts0 = f.j.evts.length, inj0 = f.j.injections;
      const r = await essayer(() => C.executerCommande(m));
      const bon = r && r.accepte === false && r.rienParti === true && r.code === 'autorisation-' + site && /Autorise (Leboncoin|Vestiaire)/.test(String(r.raison || ''));
      if (!bon || f.j.injections !== inj0 || f.j.evts.length !== evts0) ratees.push(m.cmd + ' → ' + JSON.stringify(r).slice(0, 120));
    }
    dit(ratees.length === 0, `B2 sans l’accès : les ${CMDS.length} gestes de l’app sur ces sites répondent « Autorise … d’abord », rien ne part`, ratees.join(' | '));
    dit((await C.chrome.tabs.query({})).length === nOnglets && !(f.j.ongletsCrees || []).length, 'B2 aucun onglet ouvert', JSON.stringify(f.j.ongletsCrees || []));
    const rb = await essayer(() => C.executerCommande({ cmd: 'bordereau', uid: '111', tx: '1' }));
    dit(!rb || rb.code !== 'autorisation-leboncoin' && rb.code !== 'autorisation-vestiaire', 'B2 un geste Vinted n’est pas concerné', JSON.stringify(rb).slice(0, 120));
    // Les veilles de fond d'UN site : `fn` jamais appelée, la raison notée.
    let appelee = 0;
    const rt = await C.tacheDeSite('txlbc', async () => { appelee++; return 'lu'; })();
    const rv = await C.tacheDeSite('reglebaissevc', async () => { appelee++; return 'lu'; })();
    const rn = await C.tacheDeSite('relais', async () => { appelee++; return 'lu'; })();
    dit(appelee === 1 && rn === 'lu' && rt && rt.saute === 'autorisation' && rv && rv.saute === 'autorisation' && f.j.diags.includes('sans_autorisation_leboncoin') && f.j.diags.includes('sans_autorisation_vestiaire'), 'B3 les veilles de Leboncoin et Vestiaire se taisent et le notent ; les autres tournent', JSON.stringify({ appelee, rt, rv, rn }));
    const nO = (f.j.ongletsCrees || []).length;
    const rl = await essayer(() => C.relireLbcEnFond(Date.now(), true));
    dit(rl && rl.raison === 'autorisation' && (f.j.ongletsCrees || []).length === nO, 'B3 « Mes annonces » Leboncoin n’est pas ouverte en arrière-plan', JSON.stringify(rl));
    const l1 = await essayer(() => C.lbcLectureUn('a1b2c3d4-0000-4000-8000-000000000001', 'conversations', '', 20));
    const l2 = await essayer(() => C.vcLectureUn('12345', 'messages', 20));
    const l3 = await essayer(() => C.lbcLectureTxUn('a1b2c3d4', 'https://api.leboncoin.fr/x'));
    dit(l1 && l1.code === 'autorisation-leboncoin' && l2 && l2.code === 'autorisation-vestiaire' && l3 && l3.code === 'autorisation-leboncoin', 'B4 aucune lecture par la page (Leboncoin, Vestiaire, transactions)', JSON.stringify([l1, l2, l3]));
    const c1 = await essayer(() => C.compteLbcOuvert(), null), c2 = await essayer(() => C.compteVcOuvert(), null);
    dit(c1 === '' && c2 === '', 'B4 aucun compte « ouvert » lu sur ces sites (les cartes rangées d’avant ne comptent pas)', JSON.stringify([c1, c2]));
    const ea = await essayer(() => C.etatPourApp());
    dit(ea && ea.autorisations && ea.autorisations.leboncoin === false && ea.autorisations.vestiaire === false, 'B5 l’état pour l’app dit « accès absent » (l’app propose « Autoriser »)', JSON.stringify(ea && ea.autorisations));
    const ac = await essayer(() => C.accueilEtat());
    const sl = ac && Array.isArray(ac.sites) ? ac.sites : [];
    dit(sl.find((x) => x.site === 'leboncoin') && sl.find((x) => x.site === 'leboncoin').autorise === false && sl.find((x) => x.site === 'vestiaire').autorise === false && sl.find((x) => x.site === 'vinted').autorise === undefined, 'B5 l’Accueil (fenêtre, panneau) reçoit « pas autorisé » pour les deux sites', JSON.stringify(sl.map((x) => [x.site, x.autorise])));
    const ou = await essayer(() => C.executerCommande({ cmd: 'autoriserSites' }));
    const urls = (await C.chrome.tabs.query({})).map((x) => x.url);
    dit(ou && ou.accepte === true && ou.etape === 'ouvert' && urls.some((u) => /autoriser\.html\?site=sites$/.test(u)), 'B6 « Autoriser » (commande de l’app) ouvre la carte de l’extension, où SON toucher demande l’accès', JSON.stringify({ ou, urls }));
    const ou2 = await f.envoyer({ from: 'vrm-accueil', action: 'autoriserSites', site: 'vestiaire' }, { id: 'x', url: 'chrome-extension://x/popup.html' });
    dit(ou2 && ou2.ok === true && (await C.chrome.tabs.query({})).some((x) => /autoriser\.html\?site=vestiaire$/.test(x.url)), 'B6 « Autoriser » de l’Accueil ouvre la carte du site', JSON.stringify(ou2));
  }
  // ── C. AVEC L'ACCÈS ─────────────────────────────────────────────────────────────────────────────────────────────
  {
    const f = monter({ permis: true });
    const C = f.ctx;
    await attendre(30);   // le réveil du worker (`sitesAccorder('reveil')`, au chargement)
    let defs = []; try { defs = SF.lireScriptsSites(fs.readFileSync(path.join(EXT0, 'background.js'), 'utf8')) || []; } catch (_) {}
    const dyn = f.j.scriptsDyn;
    const ecarts = defs.filter((d) => { const s = dyn[d.id]; return !s || JSON.stringify(s.js) !== JSON.stringify(d.js) || JSON.stringify(s.matches) !== JSON.stringify(d.matches) || s.runAt !== d.run_at || (s.world || 'ISOLATED') !== (d.world || 'ISOLATED') || !!s.allFrames !== !!d.all_frames || s.persistAcrossSessions !== true; }).map((d) => d.id);
    dit(defs.length === 9 && Object.keys(dyn).length === 9 && ecarts.length === 0, 'C1 avec l’accès : les 9 scripts enregistrés exactement comme les blocs d’avant (fichiers, sites, moment, monde, cadres), persistants', JSON.stringify({ ecarts, ids: Object.keys(dyn) }));
    const lbcInject = dyn['vrm-lbc-inject'], vcInject = dyn['vrm-vc-inject'];
    dit(lbcInject && lbcInject.world === 'MAIN' && lbcInject.allFrames === true && lbcInject.runAt === 'document_start' && vcInject && vcInject.world === 'MAIN', 'C1 les capteurs de page (lbc-inject.js, vc-inject.js) : monde de la page, au début du chargement');
    const n0 = f.j.scriptsDynJournal.length;
    await C.sitesAccorder('banc'); await C.sitesAccorder('banc');
    dit(f.j.scriptsDynJournal.length === n0, 'C2 un réveil de plus n’enregistre rien (rien d’effacé, rien en double)', JSON.stringify(f.j.scriptsDynJournal.slice(n0)));
    const l1 = await essayer(() => C.lbcLectureUn('a1b2c3d4-0000-4000-8000-000000000001', 'conversations', '', 20));
    const r1 = await essayer(() => C.executerCommande({ cmd: 'lbcRelire' }));
    dit(l1 && l1.code !== 'autorisation-leboncoin' && r1 && r1.code !== 'autorisation-leboncoin', 'C3 avec l’accès : lectures et gestes passent la porte comme avant', JSON.stringify([l1, r1]).slice(0, 200));
    let appelee = 0; await C.tacheDeSite('txlbc', async () => { appelee++; })();
    dit(appelee === 1, 'C3 avec l’accès : les veilles de Leboncoin tournent');
    const ea = await essayer(() => C.etatPourApp());
    dit(ea && ea.autorisations && ea.autorisations.leboncoin === true && ea.autorisations.vestiaire === true, 'C4 l’état dit « accordé »', JSON.stringify(ea && ea.autorisations));
  }
  // ── D. UN SITE, PUIS L'ACCÈS RETIRÉ ; « PAS SU » NE RETIRE RIEN ─────────────────────────────────────────────────────
  {
    let mode = 'lbc';
    const f = monter({ permis: (o) => (mode === 'muet' ? 'muet' : mode === 'lbc' ? !/vestiairecollective/.test(o) : sansSites(o)) });
    const C = f.ctx;
    const nos = () => Object.keys(f.j.scriptsDyn).filter((x) => /^vrm-(lbc|vc)-/.test(x)).sort();   // (les scripts de l'outil des comptes d'achat vivent à côté)
    await attendre(30);
    const ids = nos();
    dit(ids.length === 4 + 1 && ids.every((x) => /^vrm-lbc-/.test(x)), 'D1 Leboncoin seul accordé : ses 5 scripts, aucun de Vestiaire', ids.join(', '));
    mode = 'muet';
    const rm = await essayer(() => C.sitesAccorder('banc'));
    dit(nos().length === 5, 'D2 Chrome muet (« pas su ») : rien n’est retiré', JSON.stringify({ rm, ids: nos() }));
    mode = 'aucun';
    for (const fn of f.j.permisRetrait || []) fn({ origins: [LBC] });
    await attendre(30); await C.sitesAccorder('banc');
    dit(nos().length === 0, 'D3 l’accès retiré : ses scripts sont retirés aussitôt', nos().join(', '));
    mode = 'lbc';
    for (const fn of f.j.permisAjout || []) fn({ origins: [LBC] });
    await attendre(30);
    dit(nos().length === 5, 'D4 l’accès redonné (carte) : enregistrés tout de suite, sans redémarrer', nos().join(', '));
  }
  // ── E. LA MISE À JOUR CHEZ JULIEN ───────────────────────────────────────────────────────────────────────────────
  {
    // E1 — LA RÈGLE DE CHROME, recopiée de extensions/browser/permissions_manager.cc (`GetBoundedExtensionDesiredPermissions`,
    // Chromium, lue le 23 déc.) : à la mise à jour, les droits ACTIFS = obligatoires ∪ (droits voulus rangés ∩ (obligatoires ∪
    // facultatifs)). Les droits voulus sont rangés à l'installation (`PermissionsUpdater::InitializePermissions` →
    // `SetDesiredActivePermissions`) : ce sont les obligatoires de la version installée chez lui.
    const bornes = (voulus, oblig, fac) => [...new Set([...oblig, ...voulus.filter((h) => oblig.includes(h) || fac.includes(h))])];
    let avant = null; try { avant = JSON.parse(cp.execFileSync('git', ['-C', R, 'show', 'e8b039ad41:vinted-sync-extension/manifest.json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch (_) {}
    if (avant) {
      const actifs = bornes(avant.host_permissions, man.host_permissions || [], man.optional_host_permissions || []);
      dit(actifs.includes(LBC) && actifs.includes(VC) && (avant.host_permissions || []).every((h) => actifs.includes(h)), 'E1 règle de Chrome : un accès déjà donné qui passe d’obligatoire à facultatif est GARDÉ — rien de perdu chez Julien', JSON.stringify(actifs.filter((h) => /leboncoin|vestiaire/.test(h))));
      // Contre-épreuve : si l'hôte disparaissait du manifeste (ni obligatoire ni facultatif), il serait perdu.
      const sans = bornes(avant.host_permissions, man.host_permissions || [], (man.optional_host_permissions || []).filter((h) => h !== LBC));
      dit(!sans.includes(LBC), 'E1 contre-épreuve : un hôte retiré des DEUX listes serait perdu (la règle n’est pas « tout est gardé »)');
    } else console.log('ℹ️  E1 pas su : manifeste d’avant illisible (pas de dépôt git ici)');
    // E2 — le premier réveil de la 5.793 chez lui (accès gardé) : ses scripts reviennent seuls, aucune carte.
    const f = monter({ permis: true });
    await attendre(30);
    const c = await essayer(() => f.ctx.carteSitesApresMaj());
    dit(Object.keys(f.j.scriptsDyn).length === 9 && c && c.saute === 'rien' && !(f.j.ongletsCrees || []).some((x) => /autoriser\.html/.test(x.url)), 'E2 accès gardé : au premier réveil ses 9 scripts sont réenregistrés, aucune carte, aucun geste', JSON.stringify({ c, n: Object.keys(f.j.scriptsDyn).length }));
    // E3 — l'accès perdu quand même (réinstallée) : la carte, UNE fois, s'il s'en servait.
    const g = monter({ permis: sansSites });
    await attendre(30);
    const c1 = await essayer(() => g.ctx.carteSitesApresMaj());
    const c2 = await essayer(() => g.ctx.carteSitesApresMaj());
    const cartes = (g.j.ongletsCrees || []).filter((x) => /autoriser\.html\?site=sites$/.test(x.url));
    dit(c1 && c1.ouvert === true && c2 && c2.saute === 'deja' && cartes.length === 1, 'E3 accès perdu malgré tout : la carte « Autoriser Leboncoin et Vestiaire » s’ouvre UNE fois', JSON.stringify({ c1, c2, n: cartes.length }));
    const h = monter({ permis: sansSites, store: {} });
    await attendre(30);
    const c3 = await essayer(() => h.ctx.carteSitesApresMaj());
    dit(c3 && c3.saute === 'rien' && !(h.j.ongletsCrees || []).some((x) => /autoriser\.html/.test(x.url)), 'E3 un client qui ne s’en servait pas : aucune carte (Leboncoin et Vestiaire sont « Bientôt »)', JSON.stringify(c3));
  }
  // ── F. ORION, FIREFOX, SAFARI : DÉCLARÉS ────────────────────────────────────────────────────────────────────────
  {
    let defs = []; try { defs = SF.lireScriptsSites(fs.readFileSync(path.join(EXT0, 'background.js'), 'utf8')) || []; } catch (_) {}
    const complet = SF.manifesteAvecSites(man, defs);
    // Firefox / Safari : l'API existe, le manifeste déclare ⇒ rien enregistré, gestes non refusés.
    const f = monter({ permis: true, manifeste: complet });
    await attendre(30);
    const r = await essayer(() => f.ctx.sitesAccorder('banc'));
    dit(r && r.declares === true && Object.keys(f.j.scriptsDyn).length === 0, 'F1 manifeste déclaré (Firefox, Safari) : rien n’est enregistré en double', JSON.stringify(r));
    // Orion : ni `permissions` ni `registerContentScripts` ⇒ le manifeste décide, rien n'est refusé.
    const o = faireFond({ src: SRC, connecte: '111', manifeste: complet, onglets: ONGLETS.map((x) => Object.assign({}, x)), store: STORE_SITES() });
    const ro = await essayer(() => o.ctx.executerCommande({ cmd: 'lbcRelire' }));
    const ao = await essayer(() => o.ctx.siteAutorise('vestiaire'));
    dit(ao === true && ro && ro.code !== 'autorisation-leboncoin', 'F2 Orion (sans API `permissions`) : rien n’est refusé, le manifeste décide', JSON.stringify(ro).slice(0, 160));
    let Z = null; try { Z = require('./zip-extension.cjs'); } catch (_) {}
    const fx = Z ? Z.manifesteFirefox(complet) : null, sa = Z ? Z.manifesteSafari(complet) : null;
    const garde = (m) => m && (m.host_permissions || []).includes(LBC) && (m.host_permissions || []).includes(VC) && !(m.optional_host_permissions || []).some((h) => h === LBC || h === VC) && (m.content_scripts || []).some((c) => (c.js || []).includes('lbc.js')) && (m.content_scripts || []).some((c) => (c.js || []).includes('vc.js'));
    dit(garde(fx) && garde(sa), 'F3 Firefox et Safari : accès et scripts de Leboncoin et Vestiaire déclarés (compat-firefox.js devant)', JSON.stringify(fx && fx.host_permissions));
    dit(Z && typeof Z.manifesteDeclare === 'function' && /manifesteDeclare\(o\)/.test(fs.readFileSync(path.join(__dirname, 'zip-extension.cjs'), 'utf8')), 'F3 Orion : son fabricant part du manifeste déclaré (scripts/tests/orion-base-validee.py juge la forme)');
  }
  // ── G. L'ACCUEIL ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const ctx = { globalThis: null, document: { documentElement: { lang: 'fr' } }, navigator: { language: 'fr' }, matchMedia: () => ({ matches: false }), chrome: { runtime: {} }, console };
    ctx.globalThis = ctx; ctx.window = ctx; ctx.self = ctx;
    let A = null;
    try { vm.createContext(ctx); vm.runInContext(lire('vrm-ui.js'), ctx); vm.runInContext(lire('vrm-accueil.js'), ctx); A = ctx.VRM_ACCUEIL; } catch (e) { A = null; console.log('  (accueil : ' + e.message + ')'); }
    const e = { t: 1, lien: { etat: 'connecte' }, sites: [{ site: 'vinted', onglets: 1, compte: { id: '1', nom: 'banc' } }, { site: 'leboncoin', onglets: 1, compte: null, autorise: false }, { site: 'vestiaire', onglets: 0, compte: null, autorise: true }] };
    let h = ''; try { h = A ? A.html(e, e) : ''; } catch (x) { h = ''; }
    const bloc = (s) => { const m = new RegExp('data-ac-site="' + s + '"[\\s\\S]*?</(?:a|div)>').exec(h); return m ? m[0] : ''; };
    dit(/data-ac-autoriser="leboncoin"/.test(h) && /data-ac-autorise="non"/.test(bloc('leboncoin')) && !/href="https:\/\/www\.leboncoin\.fr/.test(h), 'G1 l’Accueil : Leboncoin « Pas autorisé » + « Autoriser », aucun lien vers le site', bloc('leboncoin').slice(0, 200));
    dit(!/data-ac-autoriser="vestiaire"/.test(h) && /href="https:\/\/fr\.vestiairecollective\.com/.test(h), 'G1 un site accordé garde sa ligne d’avant');
    dit(/Pas autorisé · rien n’est lu/.test(h), 'G1 la raison est dite (« rien n’est lu »)');
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-lbcvc-optionnel : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ audit-lbcvc-optionnel : ' + (e && e.stack || e)); process.exit(1); });
