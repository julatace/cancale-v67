// ════════════════════════════════════════════════════════════════════════════
//  LEBONCOIN · « LEUR ÉCRIRE » ET LA LISTE D'EXCLUSION (28 nov., ext. 5.459)
//
//  Julien (28 nov.) : « Leur écrire » des intéressés Leboncoin doit respecter la liste d'exclusion
//  `vrm_crm_exclus` (site leboncoin) : un acheteur exclu n'est JAMAIS écrit, et c'est dit sur la rangée.
//  Identité : l'identifiant de profil de la personne d'UNE conversation (lu par la page, gardé dans CE
//  navigateur, jamais en base). VRAI background.js (`_fond-vm.cjs`) ; valeurs inventées.
//   E1  le fil ranger l'identifiant dans CE navigateur ; la ligne `lbc_fil_*` (base) n'en porte rien ;
//   E2  le panneau dit « exclu » sur la rangée ; une personne pas identifiée alors que la liste porte des comptes
//       Leboncoin ⇒ « pas identifié » ; liste illisible ⇒ dit ;
//   E3  « Leur écrire » avec une personne exclue (ou pas identifiée) ⇒ RIEN ne part ; sans elle ⇒ la série part ;
//   E4  liste d'exclusion illisible ⇒ rien ne part ;
//   E5  une personne exclue PENDANT la série n'est pas écrite (relu avant chaque message).
//  `--prouve` : chaque règle réaffaiblie doit faire rougir l'audit.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const racine = path.join(__dirname, '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : d; };
const F = { src: arg('--src', path.join(racine, 'vinted-sync-extension/background.js')), relais: arg('--relais', path.join(racine, 'vinted-sync-extension/lbc-relay.js')), badge: arg('--badge', path.join(racine, 'vinted-sync-extension/vrm-badge.js')) };

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['ecrireSansExclus', 'src', "    if (ex.length) return { accepte: false, code: 'exclu', n: ex.length,", "    if (false) return { accepte: false, code: 'exclu', n: ex.length,"],
    ['exclusIllisiblesOk', 'src', "    if (exL === null) return { accepte: false, code: 'exclus-pas-su', raison: \"ta liste d'exclusion n'a pas pu être lue — rien n'est parti\" };\n", ''],
    ['serieSansExclus', 'src', "        if (exclusionLbc(conv, exL)) { f.reste = f.reste.slice(1); await poserFileInteressesLbc(f); continue; } }", '        } }'],
    ['pasIdentifieEcrit', 'src', "  return !p ? 'pas-identifie' : ex.exclus.has(p) ? 'exclu' : '';", "  return !p ? '' : ex.exclus.has(p) ? 'exclu' : '';"],
    ['panneauMuet', 'src', "if (e) x.exclu = e; } }", '} }'],
    ['partenaireOublie', 'src', "            if (msg.partenaire) await noterPartenaireLbc(msg.conv, msg.partenaire);", ''],
    ['relaisPerd', 'relais', "partenaire: /^[0-9a-z_-]{6,64}$/i.test(String(d.partenaire || '')) ? String(d.partenaire) : '' })", "partenaire: '' })"],
    ['rangeeCochable', 'badge', "${g.dejaEcrit || g.exclu ? ' disabled' : ''}", "${g.dejaEcrit ? ' disabled' : ''}"],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-lbc-exclus-'));
  let tous = true;
  for (const [nom, cle, avant, apres] of MUT) {
    let txt = fs.readFileSync(F[cle], 'utf8');
    if (!txt.includes(avant)) { console.log(`❌ mutation ${nom} : texte introuvable`); tous = false; continue; }
    fs.mkdirSync(path.join(tmp, nom), { recursive: true });
    const fichier = path.join(tmp, nom, path.basename(F[cle]));
    fs.writeFileSync(fichier, txt.replace(avant, apres));
    const args = [__filename, '--' + cle, fichier];
    for (const k of Object.keys(F)) if (k !== cle) args.push('--' + k, F[k]);
    const r = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 240000 });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    const ok = r.status !== 0 && rouges > 0;
    if (!ok) tous = false;
    console.log(`${ok ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouges} contrôle(s) rouge(s)${ok ? '' : ' — LA RÈGLE N’EST PAS PROTÉGÉE'}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(tous ? '\n✅ chaque règle réaffaiblie fait rougir l’audit' : '\n❌ une mutation passe inaperçue');
  process.exit(tous ? 0 : 1);
}

let ko = 0;
const dit = (ok, nom, det) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${nom}${ok || det == null ? '' : ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 500)}`); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const LBC = 'https://www.leboncoin.fr';
const MOI_LBC = 'aaaa1111-bbbb-2222-cccc-333344445555';
const AD = '2987654321';
const C1 = 'conv-0001', C2 = 'conv-0002', C3 = 'conv-0003';
const P1 = 'p1111111-0000-0000-0000-000000000001', P2 = 'p2222222-0000-0000-0000-000000000002';
const SECU = { plateformes: { vinted: { repos: { actif: false } }, vestiaire: { repos: { actif: false } }, leboncoin: { repos: { actif: false } } } };
const fil = (conv) => ({ v: 1, conv, compte: MOI_LBC, annonce: AD, deLuiN: 1, premierDeLuiAt: '2026-11-27T10:00:00Z', dernierAt: '2026-11-27T10:00:00Z', dernierDeMoi: false, n: 1, messages: [{ id: 'm-' + conv, t: 'Toujours disponible ?', deMoi: false, at: '2026-11-27T10:00:00Z' }] });

function systeme({ exclus = [], partenaires = {} } = {}) {
  const store = { vrmCloisonne: true, vrmLbcTransport: { 51: { source: 'prive', compte: 'lbc-account:' + MOI_LBC, at: Date.now() } }, vrmLbcPartenaires: Object.assign({}, partenaires),
    vrmLbcUi: { message: { champ: { tag: 'textarea', ce: false, attrs: { 'aria-label': 'Écrire un message' } }, envoi: { sig: { tag: 'button', attrs: {}, mot: 'Envoyer' } }, page: { modele: '/messages/id/{conv}', recherche: '' } } } };
  const lignes = { main: { vrm_securite_comptes: SECU }, vrm_crm_exclus: { version: 1, liste: exclus } };
  for (const c of [C1, C2, C3]) lignes['lbc_fil_' + c] = fil(c);
  const f = faireFond({ src: F.src, lignes, store, onglets: [{ id: 51, url: LBC + '/messages', active: true, status: 'complete' }] });
  let decal = 0; const RD = Date;
  class Dv extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + decal); } static now() { return RD.now() + decal; } }
  f.ctx.Date = Dv;
  const st = f.ctx.setTimeout;
  f.ctx.setTimeout = (fn, ms) => { const pile = String(new Error().stack); if (Number(ms) > 0 && /attendreLbc|secuGeste|tenirAttenteLbc/.test(pile)) decal += Number(ms); return st(fn, ms); };
  const envois = [], crees = [];
  let prochain = 100;
  f.ctx.chrome.tabs.create = async (o = {}) => { const id = prochain++; crees.push({ id, url: o.url }); f.store.vrmLbcTransport = Object.assign({}, f.store.vrmLbcTransport, { [id]: Object.assign({}, (f.store.vrmLbcTransport || {})[51]) }); return { id, url: o.url }; };
  f.ctx.chrome.tabs.remove = async () => {};
  f.ctx.attendreSessionOnglet = async (tabId) => { const c = (f.store.vrmLbcTransport || {})[tabId]; return c && c.source === 'prive' ? c : null; };
  const avantEnvoi = { f: null };
  f.ctx.chrome.tabs.sendMessage = (id, m, o, cb) => {
    if (m && m.__vmrEvt) { if (typeof cb === 'function') cb(); return Promise.resolve(); }
    if (m && m.action === 'lbcEcrirePret') return Promise.resolve({ ok: true, canal: true });
    if (m && m.action === 'lbcGesteUI' && m.quoi === 'message') { envois.push({ conv: m.conv }); if (avantEnvoi.f) avantEnvoi.f(envois.length); return Promise.resolve({ ok: true, statut: 200, confirme: true, geste: true }); }
    return Promise.resolve(undefined);
  };
  const panneau = (msg) => f.envoyer(Object.assign({ from: 'vrm-badge' }, msg), { tab: { id: 51, url: LBC + '/messages' }, frameId: 0 });
  return { f, envois, panneau, avantEnvoi };
}
const finSerie = async (S, max = 600) => { for (let i = 0; i < max; i++) { const v = S.f.store.vrmLbcInteressesFile; if (v && v.suivi && v.suivi.fin) return v.suivi; await attendre(10); } return S.f.store.vrmLbcInteressesFile && S.f.store.vrmLbcInteressesFile.suivi; };
const T = ['Bonjour, elle est toujours disponible.', 'Bonjour ! Toujours là, dites-moi.'];

async function principal() {
  // E1 — le relais garde l'identifiant ; le fond le range dans CE navigateur seulement.
  const rel = fs.readFileSync(F.relais, 'utf8');
  dit(/partenaire: \/\^\[0-9a-z_-\]\{6,64\}\$\/i\.test\(String\(d\.partenaire/.test(rel), 'E1 · le relais laisse passer l’identifiant (et rien d’autre de la personne)');
  const S0 = systeme();
  await S0.f.envoyer({ from: 'cancale-lbc', action: 'lbcFil', conv: C1, moi: MOI_LBC, page: '/messages/id/' + C1, forme: [], annonce: AD, partenaire: P1.toUpperCase(), messages: [{ id: 'm1', t: 'Toujours dispo ?', deMoi: false, at: '2026-11-27T10:00:00Z' }] }, { tab: { id: 51, url: LBC + '/messages/id/' + C1 }, frameId: 0 });
  await attendre(30);
  dit((S0.f.store.vrmLbcPartenaires || {})[C1] === P1 && !JSON.stringify(S0.f.lignes['lbc_fil_' + C1]).includes(P1) && !JSON.stringify(S0.f.lignes['lbc_fil_' + C1]).toLowerCase().includes(P1), 'E1 · l’identifiant rangé dans CE navigateur (minuscules) ; la ligne du fil en base n’en porte rien', { local: S0.f.store.vrmLbcPartenaires, base: S0.f.lignes['lbc_fil_' + C1] });
  // E2 — le panneau.
  const S = systeme({ exclus: [{ site: 'leboncoin', id: P1 }, { site: 'vinted', id: '123' }], partenaires: { [C1]: P1, [C2]: P2 } });
  const L = await S.panneau({ action: 'interessesLbc' });
  const par = Object.fromEntries(((L && L.liste) || []).map((x) => [x.conv, x]));
  dit(L && L.ok && par[C1] && par[C1].exclu === 'exclu' && par[C2] && !par[C2].exclu && par[C3] && par[C3].exclu === 'pas-identifie', 'E2 · la rangée dit « exclu » (C1), rien pour C2, « pas identifié » pour C3 (la liste porte des comptes Leboncoin)', L && L.liste);
  const S1 = systeme({ exclus: [{ site: 'vinted', id: '123' }] });
  const L1 = await S1.panneau({ action: 'interessesLbc' });
  dit(L1 && L1.ok && L1.liste.every((x) => !x.exclu), 'E2 · aucune exclusion Leboncoin : personne n’est écarté (même pas identifié)', L1 && L1.liste);
  const badge = fs.readFileSync(F.badge, 'utf8');
  dit(badge.includes("${g.dejaEcrit || g.exclu ? ' disabled' : ''}") && badge.includes("TU(g.exclu === 'exclu' ? 'li_exclu' : 'li_exclu_pas_su')") && badge.includes('!x.dejaEcrit && !x.exclu'), 'E2 · le panneau : la case d’une personne exclue est grisée, la raison écrite, jamais cochée d’office');
  // E3 — « Leur écrire ».
  let r = await S.panneau({ action: 'ecrireInteressesLbc', annonce: AD, convs: [C1, C2], textes: T, confirme: true });
  dit(r && r.accepte === false && r.code === 'exclu' && S.envois.length === 0, 'E3 · une personne exclue parmi les choisies ⇒ RIEN ne part', r);
  r = await S.panneau({ action: 'ecrireInteressesLbc', annonce: AD, convs: [C3], textes: T, confirme: true });
  dit(r && r.accepte === false && r.code === 'exclu' && S.envois.length === 0, 'E3 · une personne pas identifiée (liste Leboncoin non vide) ⇒ rien', r);
  r = await S.panneau({ action: 'ecrireInteressesLbc', annonce: AD, convs: [C2], textes: T, confirme: true });
  const fin = await finSerie(S);
  dit(r && r.accepte === true && fin && fin.faites === 1 && S.envois.map((e) => e.conv).join() === C2, 'E3 · sans elle : la série part, seule C2 est écrite', { r, fin, envois: S.envois });
  // E4 — liste illisible.
  const S4 = systeme({ partenaires: { [C2]: P2 } });
  const orig = S4.f.ctx.sbGet;
  S4.f.ctx.sbGet = async (q) => (/vrm_crm_exclus/.test(q) ? null : orig(q));
  r = await S4.panneau({ action: 'ecrireInteressesLbc', annonce: AD, convs: [C2], textes: T, confirme: true });
  dit(r && r.accepte === false && r.code === 'exclus-pas-su' && S4.envois.length === 0, 'E4 · liste d’exclusion illisible ⇒ rien ne part (pas su ≠ pas exclu)', r);
  const L4 = await S4.panneau({ action: 'interessesLbc' });
  dit(L4 && L4.ok && L4.liste.every((x) => x.exclu === 'pas-su'), 'E4 · le panneau le dit sur chaque rangée', L4 && L4.liste);
  // E5 — exclue pendant la série.
  const S5 = systeme({ partenaires: { [C1]: P1, [C2]: P2 } });
  S5.avantEnvoi.f = (k) => { if (k === 1) S5.f.lignes.vrm_crm_exclus = { version: 1, liste: [{ site: 'leboncoin', id: P2 }] }; };
  r = await S5.panneau({ action: 'ecrireInteressesLbc', annonce: AD, convs: [C1, C2], textes: T, confirme: true });
  const f5 = await finSerie(S5);
  dit(r && r.accepte === true && S5.envois.map((e) => e.conv).join() === C1, 'E5 · exclue pendant la série (après le 1er message) : la 2e personne n’est pas écrite', { f5, envois: S5.envois });
}

principal().then(() => {
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ « Leur écrire » Leboncoin respecte la liste d’exclusion');
  process.exit(ko ? 1 : 0);
}).catch((e) => { console.log('❌ audit interrompu :', e && e.stack); process.exit(1); });
