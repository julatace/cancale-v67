#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  L'AGENT DES FAVORIS ET LES SÉRIES DE MESSAGES — CINQ DÉFAUTS DE L'EXTENSION (audit des automatismes, 14 déc. 2026)
//
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) et la vraie étape `lireNotifs` de vrm-formulaire.js (Chromium) :
//   A  L'AGENT RELIT LA CLOCHE LUI-MÊME : archive d'il y a 12 h ⇒ une lecture BORNÉE de la page des notifications (`lireNotifs`,
//      les identifiants déjà archivés, 5 pages au plus) AVANT de demander un tour au serveur ; pas deux de suite (15–40 min au
//      hasard) ; une cloche lue il y a 2 min n'est pas relue ; au réveil (plus de 10 min sans tour) : relue ; budget de lecture
//      épuisé ⇒ rien n'est lu ; l'archive est lue PROJETÉE (jamais `select=data`). La page s'arrête à la 1ʳᵉ notification connue.
//   B  UNE COUPURE N'ARRÊTE PLUS UNE SÉRIE (Vestiaire « J'aime », J'aime d'un article, intéressés Leboncoin) : rien en vol ⇒ un
//      écart NEUF tiré dans ses bornes, la suite continue ; un envoi EN VOL ⇒ l'arrêt d'avant (la personne « à vérifier »).
//   C  UN ENVOI AUTOMATIQUE « À VÉRIFIER » EST RELU : sans état de carte, le job `auto` incertain de la vue du compte de l'onglet
//      est relu (une lecture) et tranché.
//   D  `enCours` D'UN WORKER TUÉ NE BLOQUE PLUS LA RELECTURE : la vue serveur inactive le remet à null ; un `enCours` d'une
//      série finie (ou trop vieux) est ignoré par la relecture.
//   E  VESTIAIRE : la personne dont l'envoi était EN VOL (worker mort) passe « à vérifier », jamais « Déjà contacté » ; rien
//      n'est renvoyé.
//  `AUDIT_BG=<chemin>` juge un autre background.js (et le vrm-formulaire.js de son dossier) : le code d'AVANT doit être rouge.
//  `--mutation=nom` ; `--prouve` : chaque mutation doit rendre l'audit rouge. Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
let FORM = path.join(path.dirname(BG), 'vrm-formulaire.js');
const MUTATIONS = {
  'sans-cloche': [["    if (!av || av.ms > 0 || av.stop === 'tout-arrete') await clocheAgentSiDue(uid, st, maintenant, dernierAt);", '']],
  'cloche-a-chaque-tour': [["  if (!reveil && Number(c.prochain) > maintenant) return { etat: 'pas_due' };\n", '']],
  'cloche-fraiche-relue': [["  if (!reveil && Number.isFinite(cap) && maintenant - cap >= 0 && maintenant - cap < PILOTE_CLOCHE_MS[0]) {", '  if (false) {']],
  'cloche-non-bornee': [["Object.assign({ page, recharger: true }, borne ? {", 'Object.assign({ page, recharger: true }, false ? {']],
  'page-ignore-connus': [["        if (assez()) { fin = 'connu'; break; }\n", '']],
  'vcfav-trop-tard-arrete': [["        f.prochain = Date.now() + (await tirerSansRepeter(VCF_ECART, ...(VCF_ECART_S[f.rythme] || VCF_ECART_S.normal))) * 1000; f.suivi.enCours = ''; await poser(); continue;", "        await finir('arret', 'trop tard'); break;"]],
  'vcfav-en-vol-continue': [["        if (((lv[VCF_FAITS] || {})[tete] || {}).etat === 'envoi') {", '        if (false) {']],
  'aimes-trop-tard-arrete': [["        f.prochain = Date.now() + (await tirerSansRepeter(VC_AIMES_ECART_DERNIER, VC_AIMES_ECART_S[0], VC_AIMES_ECART_S[1])) * 1000; await poserFileAimesVc(f); continue;", "        await finir('arret', 'trop tard'); break;"]],
  'lbc-trop-tard-arrete': [["        f.prochain = Date.now() + (await tirerSansRepeter(LBC_INTERESSES_ECART_DERNIER, INTERESSES_ECART_S[0], INTERESSES_ECART_S[1])) * 1000; await poserFileInteressesLbc(f); continue;", "        await finir('arret', 'trop tard'); break;"]],
  'auto-jamais-relu': [['    const jobs = deCarte.concat((await jobsAutoAVerifier(st.uid))', '    const jobs = deCarte.concat(([])']],
  'encours-tick': [['        st.actif = false; st.attente = null; st.prochain = null; st.enCours = null;\n        // 5.440.1', '        st.actif = false; st.attente = null; st.prochain = null;\n        // 5.440.1']],
  'encours-relecture': [['(carte.enCours && carte.actif && Date.now() - Number(carte.enCours) < FAVORI_ENCOURS_MAX_MS)', 'carte.enCours']],
  'envoi-deja-contacte': [["      if (((lf[VCF_FAITS] || {})[cle] || {}).etat === 'envoi') {", '      if (false) {']],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌ [A-E]\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}${rouge ? '' : '  ' + (r.stdout || '').split('\n').filter((l) => /introuvable|❌/.test(l)).slice(0, 2).join(' | ')}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  let s = fs.readFileSync(BG, 'utf8'), sf = fs.readFileSync(FORM, 'utf8');
  for (const [a, b] of M) {
    if (s.includes(a)) s = s.split(a).join(b);
    else if (sf.includes(a)) sf = sf.split(a).join(b);
    else { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `bg-agent-${argMut}-`));
  fs.writeFileSync(path.join(dir, 'background.js'), s); fs.writeFileSync(path.join(dir, 'vrm-formulaire.js'), sf);
  BG = path.join(dir, 'background.js'); FORM = path.join(dir, 'vrm-formulaire.js');
  process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'shop_banc' };
const H = 3600000, MIN = 60000;

// ── A · l'agent relit la cloche ─────────────────────────────────────────────
function monterAgent(o = {}) {
  const lignes = {};
  if (o.archive !== false) lignes[`harvest_${UID}_favoris_archive`] = { archiveVersion: 1, type: 'notifications', uid: UID, domain: 'www.vinted.fr', capturedAt: new Date(Date.now() - (o.ilYa == null ? 12 * H : o.ilYa)).toISOString(), payload: { notifications: [{ id: 'n-recent', link: '/items/101/want_it/new?offering_id=201' }, { id: 'n-vieux', link: '/items/102/want_it/new?offering_id=202' }] }, creations: [], lecturesLiees: [] };
  const store = Object.assign({ vrmPiloteFavoris: Object.assign({ relu: { [UID]: { actif: true, pause: false, at: Date.now() } } }, o.pilote || {}) }, o.store || {});
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes, store });
  f.ordre = [];
  const fetchFond = f.ctx.fetch;
  f.ctx.fetch = async (url, op = {}) => {
    if (String(url).startsWith('https://vrm.center/api/compte')) {
      const c = op.body ? JSON.parse(op.body) : { action: null };
      f.ordre.push('vrm:' + (c.action || 'vue'));
      const j = c.action === 'auto' ? { ok: true, etat: 'veille', ajoute: false } : { ok: true, vue: { auto: { reglages: { actif: true } }, jobs: [] } };
      return { ok: true, status: 200, json: async () => j };
    }
    if (/supabase/.test(String(url)) && /favoris_archive/.test(String(url))) f.ordre.push('archive:' + decodeURIComponent(String(url)).split('select=')[1]);
    return fetchFond(url, op);
  };
  f.ctx.lireEtatFavorisCarte = async () => null;
  f.ctx.compteOngletPourAuto = async () => UID;
  f.ctx.precieuxBloque = async () => false;
  f.ctx.attenteAvantFavori = async () => null;
  f.ctx.migrerPlageFavoris = async () => {};
  f.ctx.wait = async () => {};
  f.pages = [];
  f.ctx.lirePageVinted = async (acc, geste, d) => { f.pages.push({ geste, d }); f.ordre.push('page:' + geste); return { ok: true, fin: 'connu', lu: { pages: 1, plusHaute: 1, totalPages: 40 } }; };
  f.ctx.notifierApp = async () => {};
  return f;
}
const tick = (f, t) => f.ctx.piloteFavorisTick(t).catch((e) => ({ erreur: String(e && e.stack || e) }));

// ── B · les séries de messages ──────────────────────────────────────────────
function monterSerie(store) {
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], store });
  f.envois = [];
  try { f.ctx.chrome.tabs.sendMessage = async (id, m) => { f.envois.push(m); return null; }; } catch (_) {}
  f.attentes = [];
  const stop = async (c, jusqua) => { f.attentes.push(Number(jusqua) - Date.now()); return { ok: false, raison: 'banc-stop' }; };
  f.ctx.tenirAttenteVcFav = stop; f.ctx.tenirAttenteAimeVc = stop; f.ctx.tenirAttenteLbc = stop;
  f.ctx.battreActionVc = async () => {}; f.ctx.publierActionVc = () => {}; f.ctx.publierAimesVc = async () => {};
  return f;
}
const VCF_FILE = 'vrmVcFavFile', VCF_FAITS = 'vrmVcFavFaits';
const fileVc = (prochain, reste, x = {}) => ({ compte: '123456', ordre: reste.slice(), vue: null, debut: Date.now() - H, reste: reste.slice(), prochain, rythme: 'normal', suivi: Object.assign({ n: reste.length, faits: 0, sautes: 0, fin: '', raison: '', enCours: '', lignes: {}, at: Date.now() - H }, x), v: 'banc' });

// ── C/D · la relecture « à vérifier » ───────────────────────────────────────
const UUID = '0a1b2c3d-1111-4222-8333-944455556666', NID = 'n-auto', TEXTE = 'Bonjour pseudo_banc, une offre rien que pour toi !';
function monterVerif(o = {}) {
  const store = Object.assign({ __commeBleamDefaut: true, __favorisVintex: true, __favorisRequetes: true,
    vrmPiloteFavoris: { relu: { [UID]: { actif: true, pause: false, at: Date.now() } } },
    vrmFavorisFaitsN: { [UID]: { [NID]: { envoi: { conv: UUID, req: 1, t: TEXTE, at: Date.now() - 10 * MIN, item: '101', qui: '201' } } } },
    vrmFavorisFaits: { [UID]: { '101:201': { m: Date.now() - 600000 } } } }, o.store || {});
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], store, lignes: { main: {} },
    vinted: (e) => {
      if (e.methode === 'GET' && e.chemin.split('?')[0] === `/messaging/main/conversations/${UUID}`) return { status: 200, body: { conversation: { id: UUID, allow_reply: true, opposite_users: [{ id: 201, login: 'pseudo_banc' }], messages: [{ id: 'm1', entity_type: 'message', user_id: Number(UID), content: TEXTE }] } } };
      return { status: 404, body: {} };
    } });
  f.vrm = [];
  const fetchFond = f.ctx.fetch;
  f.ctx.fetch = async (url, op = {}) => {
    if (String(url).startsWith('https://vrm.center/api/compte')) {
      const c = op.body ? JSON.parse(op.body) : { action: null };
      f.vrm.push(c);
      const j = c.action ? { ok: true } : { ok: true, vue: Object.assign({ active: false, lot: 'carte-1', raison: '', jobs: [{ id: '101:201', notificationId: NID, etat: 'incertain', lot: 'auto', auto: true, raison: 'reponse_inconnue' }] }, o.vue || {}) };
      return { ok: true, status: 200, json: async () => j };
    }
    return fetchFond(url, op);
  };
  f.ctx.notifierApp = async () => {};
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-de-la-page-0123456789abcdef' } : null), scripts: [] };
  return f;
}
const lectures = (f) => f.j.vinted.filter((v) => v.methode === 'GET' && v.chemin.split('?')[0] === `/messaging/main/conversations/${UUID}`).length;
const tranches = (f) => f.vrm.filter((c) => c.action === 'trancher');

(async () => {
  console.log('A. L’agent relit la cloche lui-même');
  { const f = monterAgent(); const t0 = Date.now(); const r = await tick(f, t0);
    const p = f.pages[0] || {}, d = p.d || {};
    const iPage = f.ordre.indexOf('page:lireNotifs'), iAuto = f.ordre.indexOf('vrm:auto');
    dit(p.geste === 'lireNotifs' && iPage >= 0 && iAuto > iPage, 'A1 archive d’il y a 12 h ⇒ la page des notifications est relue AVANT de demander un tour au serveur', JSON.stringify({ r, ordre: f.ordre }));
    dit(Array.isArray(d.connus) && d.connus[0] === 'n-recent' && d.connus.includes('n-vieux') && Number(d.maxPages) > 0 && Number(d.maxPages) <= 5 && Number(d.maxMs) > 0 && Number(d.maxMs) <= 60000, 'A1 la lecture est BORNÉE : les identifiants déjà archivés, 5 pages et 60 s au plus', JSON.stringify(d));
    const arch = f.ordre.filter((x) => x.startsWith('archive:'));
    dit(arch.length >= 1 && arch.every((x) => !/(^|,)data(,|$)/.test(x.slice(8))), 'A1 l’archive est lue PROJETÉE (date + identifiants), jamais `select=data`', JSON.stringify(arch));
    // Un 2ᵉ tour juste après (le prochain tour du serveur remis à zéro) : pas de 2ᵉ lecture.
    const st = f.store.vrmPiloteFavoris; st.prochain = 0; const t1 = t0 + 3 * MIN; await tick(f, t1);
    const pr = st.cloche && st.cloche[UID] && Number(st.cloche[UID].prochain);
    dit(f.pages.length === 1 && pr - t0 >= 15 * MIN && pr - t0 <= 40 * MIN, `A2 pas deux lectures de suite : la suivante tirée entre 15 et 40 min (${Math.round((pr - t0) / MIN)} min)`, JSON.stringify({ n: f.pages.length, cloche: st.cloche })); }
  { const f = monterAgent({ ilYa: 2 * MIN }); await tick(f, Date.now());
    dit(f.pages.length === 0 && f.ordre.includes('vrm:auto'), 'A3 une cloche lue il y a 2 min (capture passive) n’est pas relue', JSON.stringify(f.ordre)); }
  { const t = Date.now(); const f = monterAgent({ ilYa: 2 * MIN, pilote: { dernier: { etat: 'veille', at: t - 30 * MIN }, cloche: { [UID]: { at: t - 31 * MIN, prochain: t + 9 * MIN } } } }); await tick(f, t);
    dit(f.pages.length === 1, 'A4 au réveil (plus de 10 min sans tour) : relue même si son tirage n’était pas venu', JSON.stringify(f.ordre)); }
  { const f = monterAgent({ store: { vrmLectures: { ['fil' + UID]: Array.from({ length: 60 }, () => Date.now() - MIN) } } }); await tick(f, Date.now());   // 5.806 : le budget des fils et de la cloche est à part
    dit(f.pages.length === 0 && f.ordre.includes('vrm:auto'), 'A5 budget de LECTURE épuisé ⇒ rien n’est lu (le tour continue sans)', JSON.stringify(f.ordre)); }
  { const f = monterAgent({ pilote: { relu: { [UID]: { actif: false, at: Date.now() } } } }); await tick(f, Date.now());
    dit(f.pages.length === 0, 'A6 agent éteint ⇒ aucune lecture', JSON.stringify(f.ordre)); }

  // La vraie étape `lireNotifs` (Chromium) : elle s'arrête à la première notification déjà archivée.
  let PW = null; try { PW = require(path.join(__dirname, '..', 'node_modules', 'playwright')); } catch (_) { PW = null; }
  if (!PW) dit(false, 'A0 Chromium disponible');
  else {
    const nav = await PW.chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
    const html = (total) => `<!doctype html><meta charset="utf-8"><body style="margin:0"><main id="l"></main><script>
      const TOTAL=${total}; let page=0, charge=false;
      function suite(){ if(charge||page>=TOTAL) return; charge=true; setTimeout(()=>{ page++; const L=globalThis.__vrmLuPage=globalThis.__vrmLuPage||{notifs:{},refus:[]};
        const n=[]; for(let i=0;i<10;i++){ const id='n'+page+'_'+i; n.push({id,link:'/items/'+(1000+page*10+i)+'/want_it/new?offering_id='+(50+i)}); const a=document.createElement('a'); a.href=n[i].link; a.textContent='favori '+id; a.style.cssText='display:block;height:90px'; document.getElementById('l').appendChild(a); }
        L.notifs[page]={j:{notifications:n,pagination:{current_page:page,total_pages:TOTAL}},page}; charge=false; },150); }
      suite(); addEventListener('scroll',()=>{ if(innerHeight+scrollY>=document.documentElement.scrollHeight-300) suite(); });
    </script>`;
    const etape = async (total, d) => {
      const ctx = await nav.newContext({ viewport: { width: 800, height: 700 } }); const pg = await ctx.newPage();
      await pg.route('https://www.vinted.fr/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: html(total) }));
      await pg.goto('https://www.vinted.fr/member/notifications'); await pg.waitForTimeout(400);
      await pg.addScriptTag({ content: fs.readFileSync(FORM, 'utf8') });
      const r = await pg.evaluate((d0) => globalThis.__vrmFormulaire ? globalThis.__vrmFormulaire('lireNotifs', d0) : { ok: false, code: 'script' }, d);
      await ctx.close(); return r;
    };
    const r1 = await etape(8, { maxMs: 60000, connus: ['n2_4', 'n7_1'] });
    dit(r1 && r1.ok === true && r1.fin === 'connu' && r1.lu && r1.lu.plusHaute === 2, 'A7 la page s’arrête à la 1ʳᵉ page qui porte une notification déjà archivée (page 2 sur 8)', JSON.stringify(r1));
    const r2 = await etape(30, { maxMs: 60000, connus: ['jamais-vu'], maxPages: 3 });
    dit(r2 && r2.ok === true && r2.fin === 'connu' && r2.lu && r2.lu.plusHaute === 3, 'A7 aucune notification connue : arrêt à la page `maxPages` (3 sur 30)', JSON.stringify(r2));
    const r3 = await etape(4, { maxMs: 60000 });
    dit(r3 && r3.ok === true && r3.fin === 'fin' && r3.lu && r3.lu.plusHaute === 4, 'A7 sans borne (« Lire tous mes favoris ») : toujours jusqu’à la dernière page', JSON.stringify(r3));
    await nav.close();
  }

  console.log('\nB. Une coupure n’arrête plus une série (rien en vol)');
  { const f = monterSerie({ [VCF_FILE]: fileVc(Date.now() - 10 * MIN, ['701-901', '702-902', '703-903', '704-904', '705-905']) });
    await f.ctx.deroulerVcFav().catch(() => null);
    const v = f.store[VCF_FILE] || {}, a = f.attentes[0];
    dit(f.attentes.length === 1 && a >= 19000 && a <= 61000 && !/trop longtemps/.test(String(v.suivi && v.suivi.raison)), `B1 Vestiaire « J’aime » : prochain envoi tiré au hasard dans 20–60 s (${Math.round(a / 1000)} s), pas d’arrêt « trop longtemps »`, JSON.stringify({ attentes: f.attentes, suivi: v.suivi })); }
  { const f = monterSerie({ [VCF_FILE]: fileVc(Date.now() - 10 * MIN, ['701-901', '702-902'], { enCours: '701-901' }), [VCF_FAITS]: { '701-901': { at: new Date(Date.now() - 11 * MIN).toISOString(), etat: 'envoi' } } });
    await f.ctx.deroulerVcFav().catch(() => null);
    const v = f.store[VCF_FILE] || {}, fa = (f.store[VCF_FAITS] || {})['701-901'] || {}, l = (v.suivi && v.suivi.lignes && v.suivi.lignes['701-901']) || {};
    dit(v.suivi && v.suivi.fin === 'arret' && f.attentes.length === 0 && f.envois.length === 0 && fa.etat === 'incertain' && l.etat === 'incertain', 'B2 un envoi EN VOL au moment de la coupure : la série s’arrête, la personne passe « à vérifier », rien n’est renvoyé', JSON.stringify({ suivi: v.suivi, fa })); }
  { const f = monterSerie({ vrmVcAimesFile: { compte: '123456', produit: '5550001', cents: 5000, reste: ['801', '802', '803'], prochain: Date.now() - 10 * MIN, suivi: { produit: '5550001', at: new Date(Date.now() - H).toISOString(), cents: 5000, n: 3, faites: 0, incertaines: 0, fin: '', raison: '' } } });
    await f.ctx.deroulerAimesVc().catch(() => null);
    const a = f.attentes[0];
    dit(f.attentes.length === 1 && a >= 19000 && a <= 61000, `B3 J’aime d’un article (Vestiaire) : la série reprend, écart neuf ${Math.round(a / 1000)} s dans 20–60 s`, JSON.stringify({ attentes: f.attentes })); }
  { const f = monterSerie({ vrmLbcInteressesFile: { annonce: '2900000001', compte: 'compte_lbc', textes: ['Bonjour !'], reste: ['c-1', 'c-2'], prochain: Date.now() - 10 * MIN, recents: [], suivi: { annonce: '2900000001', at: new Date(Date.now() - H).toISOString(), n: 2, faites: 0, incertaines: 0, fin: '', raison: '' } } });
    await f.ctx.deroulerInteressesLbc().catch(() => null);
    const a = f.attentes[0];
    dit(f.attentes.length === 1 && a >= 19000 && a <= 61000, `B4 intéressés Leboncoin : la série reprend, écart neuf ${Math.round(a / 1000)} s dans 20–60 s`, JSON.stringify({ attentes: f.attentes })); }

  console.log('\nC. Un envoi automatique « à vérifier » est relu');
  { const f = monterVerif(); const v = await f.ctx.verifierFavorisAVerifier().catch((e) => ({ erreur: String(e && e.stack || e) }));
    const t = tranches(f)[0];
    dit(v && v.verdict === 'parti' && lectures(f) === 1 && t && t.notificationId === NID && t.parti === true, 'C1 sans état de carte : le job AUTO incertain de la vue est relu (une lecture) et tranché « parti »', JSON.stringify({ v, n: lectures(f), vrm: f.vrm }));
    const n0 = f.vrm.filter((c) => !c.action).length; await f.ctx.verifierFavorisAVerifier().catch(() => null);
    dit(f.vrm.filter((c) => !c.action).length === n0, 'C2 la vue de l’agent n’est pas relue à chaque passage (au plus toutes les 5 min)', JSON.stringify(f.vrm)); }
  { const f = monterVerif({ store: { vrmPiloteFavoris: {} } }); const v = await f.ctx.verifierFavorisAVerifier().catch(() => null);
    dit(v === null && f.vrm.length === 0 && lectures(f) === 0, 'C3 l’agent n’a jamais tourné ici : aucune lecture de VRM ni de Vinted', JSON.stringify({ v, vrm: f.vrm })); }

  console.log('\nD. Un `enCours` laissé par un worker tué ne bloque plus la relecture');
  { const carte = { v: 1, uid: UID, dom: 'www.vinted.fr', actif: false, enCours: Date.now() - 5 * MIN, jobs: [[NID, 'incertain', 'reponse_inconnue', 0]], sel: [NID] };
    const f = monterVerif({ store: { vrmFavorisCarte: carte, vrmPiloteFavoris: {} } }); const v = await f.ctx.verifierFavorisAVerifier().catch(() => null);
    dit(v && v.verdict === 'parti' && lectures(f) === 1, 'D1 série finie (`actif: false`) avec un `enCours` resté : la relecture part', JSON.stringify({ v })); }
  { const carte = { v: 1, uid: UID, dom: 'www.vinted.fr', actif: true, enCours: Date.now() - 30 * MIN, jobs: [[NID, 'incertain', 'reponse_inconnue', 0]], sel: [NID] };
    const f = monterVerif({ store: { vrmFavorisCarte: carte, vrmPiloteFavoris: {} } }); const v = await f.ctx.verifierFavorisAVerifier().catch(() => null);
    dit(v && v.verdict === 'parti', 'D2 un `enCours` de plus de 15 min (plus long qu’un geste) est ignoré', JSON.stringify({ v })); }
  { const carte = { v: 1, uid: UID, dom: 'www.vinted.fr', actif: true, enCours: Date.now() - 20000, jobs: [[NID, 'incertain', 'reponse_inconnue', 0]], sel: [NID] };
    const f = monterVerif({ store: { vrmFavorisCarte: carte, vrmPiloteFavoris: {} } }); const v = await f.ctx.verifierFavorisAVerifier().catch(() => null);
    dit(v === null && lectures(f) === 0, 'D3 un envoi EN COURS (série active, il y a 20 s) : rien n’est relu (garde-fou gardé)', JSON.stringify({ v })); }
  { const carte = { v: 1, uid: UID, dom: 'www.vinted.fr', actif: true, debut: Date.now() - 10 * MIN, enCours: Date.now() - 5 * MIN, jobs: [[NID, 'incertain', 'reponse_inconnue', 0]], sel: [NID], items: [], passes: [] };
    const f = monterVerif({ store: { vrmFavorisCarte: carte, vrmPiloteFavoris: {} }, vue: { active: false, lot: null, jobs: [{ id: '101:201', notificationId: NID, etat: 'incertain', lot: null, raison: 'reponse_inconnue' }] } });
    await f.ctx.tickFavorisCarte().catch(() => null);
    const c = f.store.vrmFavorisCarte || {};
    dit(c.actif === false && c.enCours == null, 'D4 la série vue inactive chez VRM (worker tué sur le DERNIER favori) : `enCours` remis à null avec `actif`', JSON.stringify({ actif: c.actif, enCours: c.enCours, fin: c.fin })); }

  console.log('\nE. Vestiaire : l’envoi en vol d’un worker mort passe « à vérifier »');
  { const f = monterSerie({ [VCF_FILE]: fileVc(Date.now(), ['706-906']), [VCF_FAITS]: { '706-906': { at: new Date().toISOString(), etat: 'envoi' } } });
    f.ctx.tenirAttenteVcFav = async () => ({ ok: true });
    await f.ctx.deroulerVcFav().catch(() => null);
    const v = f.store[VCF_FILE] || {}, l = (v.suivi && v.suivi.lignes && v.suivi.lignes['706-906']) || {}, fa = (f.store[VCF_FAITS] || {})['706-906'] || {};
    dit(l.etat === 'incertain' && fa.etat === 'incertain' && f.envois.filter((m) => m && m.quoi === 'envoi').length === 0, 'E1 rangée « à vérifier » (pas « Déjà contacté »), aucun envoi reparti', JSON.stringify({ l, fa, envois: f.envois.length })); }
  { const f = monterSerie({ [VCF_FILE]: fileVc(Date.now(), ['707-907']), [VCF_FAITS]: { '707-907': { at: new Date().toISOString(), etat: 'envoye' } } });
    f.ctx.tenirAttenteVcFav = async () => ({ ok: true });
    await f.ctx.deroulerVcFav().catch(() => null);
    const v = f.store[VCF_FILE] || {}, l = (v.suivi && v.suivi.lignes && v.suivi.lignes['707-907']) || {};
    dit(l.etat === 'deja', 'E2 un envoi PROUVÉ (envoyé) reste « Déjà contacté »', JSON.stringify(l)); }

  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
