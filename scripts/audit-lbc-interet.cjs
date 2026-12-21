#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LEBONCOIN : « UNE PERSONNE S'INTÉRESSE À VOTRE ANNONCE » (19 déc., extension 5.711)
//
//  Julien (19 déc., capture de son iPhone, décrite sans aucune valeur) : sur Leboncoin, quand une personne est intéressée,
//  Leboncoin OUVRE une conversation avec un message automatique gris (« <pseudo> s'intéresse à votre annonce » · « Message
//  automatique Leboncoin »), puis la phrase toute prête de l'acheteur (« Bonjour <vendeur>, votre annonce m'intéresse ! Est-elle
//  toujours disponible ? »). Avant la 5.711, VRM ne voyait un intéressé que dans une conversation que Julien avait OUVERTE
//  (`lbc_fil_*` : une seule chez lui) et proposait un message VIDE.
//
//  Ce banc EXÉCUTE le vrai background.js (`_fond-vm.cjs`) et le vrai lecteur de la liste de lbc-inject.js (`convsLbc`, extrait
//  du fichier), devant un faux Leboncoin à la FORME MESURÉE de `messaging-items-api/v3/conversations` (`conversation_id`,
//  `last_message_sent_at`, `last_message_preview`, `unseen_counter`, `item.{id,subject}`, `partners[]`). Il exige :
//   I1  le signal : le message automatique OU la phrase de l'acheteur ⇒ intéressé ; la réponse du vendeur, un autre texte ⇒ non ;
//   I2  le bloc <interet-lbc-signal> est le MÊME dans l'extension et dans l'app (src/interessesLbc.js) ;
//   I3  « Relire mes messages » : UNE lecture par la page (budget de lecture), la boîte rangée ; le panneau montre les conversations
//       d'intérêt JAMAIS ouvertes (canal « interet », « attend ta réponse », titre de l'annonce) ; celle où le vendeur a déjà
//       répondu, celle d'un AUTRE compte, celle sans annonce : jamais ;
//   I4  « Leur écrire » : rien sans confirmation ; une conversation d'un autre compte ⇒ rien ; puis une à la fois, dans SA
//       conversation, 20 à 60 s au hasard entre deux, jamais deux fois le même écart ;
//   I5  « envoyé » seulement RELU : la liste relue par la page après chaque message, le dernier message est le sien ⇒ « faite » ;
//       relue mais autre ⇒ « pas vue » (jamais « faite ») ;
//   I6  revérifié avant CHAQUE message : le vendeur a répondu entre-temps (aperçu à lui dans la boîte) ⇒ rien ne part ;
//   I7  403 de Leboncoin pendant la relecture ⇒ pause posée, dite.
//  `--prouve` : chaque règle réaffaiblie doit faire rougir l'audit. Données inventées (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { spawnSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const racine = path.join(__dirname, '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : d; };
const F = {
  src: arg('--src', path.join(racine, 'vinted-sync-extension/background.js')),
  inject: arg('--inject', path.join(racine, 'vinted-sync-extension/lbc-inject.js')),
  regle: arg('--regle', path.join(racine, 'src/interessesLbc.js')),
};

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['signalAbsent', 'src', '    if (!signalInteretLbc(e.apercu)) continue;', '    if (false) continue;'],
    ['phraseAcheteurIgnoree', 'src', ", /(?:votre|ton|ta)\\s+annonce\\s+m['’]\\s?int[ée]resse/i];", '];'],
    ['autreCompteBoite', 'src', "    if (compte && String(e.compte || '') !== String(compte)) continue;          // jamais un autre compte", ''],
    ['boiteIgnoree', 'src', '  for (const x of interessesBoiteLbc(boite, { compte, annonce })) if (!vus.has(x.conv)) l.push(x);', ''],
    ['sansRelecture', 'src', "        const etatR = !rr.ok ? 'partie' : vu && pareil(vu.apercu, texte) ? 'faite' : 'pasvue';", "        const etatR = 'faite';"],
    ['pasReverifie', 'src', '      const cible = tousD.liste.find((x) => x.conv === conv);', "      const cible = tousD.liste.find((x) => x.conv === conv) || { conv, canal: 'interet' };"],
    ['regleAppDifferente', 'regle', 'const SIGNAUX_INTERET_LBC = [', 'const SIGNAUX_INTERET_LBC = [/x-y-z/, '],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-lbc-interet-'));
  let tous = true;
  for (const [nom, cle, avant, apres] of MUT) {
    let txt = fs.readFileSync(F[cle], 'utf8');
    if (!txt.includes(avant)) { console.log(`❌ mutation ${nom} : texte introuvable`); tous = false; continue; }
    txt = txt.replace(avant, apres);
    fs.mkdirSync(path.join(tmp, nom), { recursive: true });
    const fichier = path.join(tmp, nom, path.basename(F[cle]));
    fs.writeFileSync(fichier, txt);
    const args = [__filename, '--' + cle, fichier];
    for (const k of Object.keys(F)) if (k !== cle) args.push('--' + k, F[k]);
    const r = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 300000 });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    const ok = r.status !== 0 && rouges > 0;
    if (!ok) tous = false;
    console.log(`${ok ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouges} contrôle(s) rouge(s)${ok ? '' : ' — LA RÈGLE N’EST PAS PROTÉGÉE'}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(tous ? '\n✅ chaque règle réaffaiblie fait rougir l’audit' : '\n❌ une mutation passe inaperçue');
  process.exit(tous ? 0 : 1);
}

let ko = 0, okN = 0;
const dit = (ok, nom, det) => { if (ok) okN++; else ko++; console.log(`${ok ? '✅' : '❌'} ${nom}${ok || det === undefined ? '' : ' — ' + JSON.stringify(det).slice(0, 700)}`); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const copie = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

const LBC = 'https://www.leboncoin.fr';
const MOI = 'aaaa1111-bbbb-2222-cccc-333344445555', AUTRE = 'ffff9999-eeee-8888-dddd-777766665555';
const AD = '2987654321', AD2 = '2987650000';
const SECU = { plateformes: { vinted: { repos: { actif: false } }, vestiaire: { repos: { actif: false } }, leboncoin: { repos: { actif: false } } } };
// Les textes de Leboncoin (la forme de sa capture ; pseudos et vendeur INVENTÉS).
const AUTO = (ps) => `${ps} s'intéresse à votre annonce`;
const OUVRE = (vd) => `Bonjour ${vd}, votre annonce m'intéresse ! Est-elle toujours disponible ?`;

// Le vrai lecteur de la liste (lbc-inject.js `convsLbc` et ce qu'il appelle), extrait du fichier et exécuté tel quel.
function lecteurListe() {
  const src = fs.readFileSync(F.inject, 'utf8');
  const prendre = (nom) => { const i = src.indexOf('function ' + nom + '('); if (i < 0) return ''; let j = src.indexOf('{', i), n = 0; for (; j < src.length; j++) { if (src[j] === '{') n++; else if (src[j] === '}') { n--; if (!n) break; } } return src.slice(i, j + 1); };
  const ligne = (re) => (re.exec(src) || [''])[0];
  const code = [ligne(/const RE_UUID_LBC\s*=[^\n]+/), /function nbLbc\(/.test(src) ? prendre('nbLbc') : ligne(/const nbLbc\s*=[^\n]+/), prendre('convsLbc'), 'globalThis.convsLbc = convsLbc;'].join('\n');
  const ctx = {}; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(code, ctx);
  return ctx.convsLbc;
}
const convsLbc = lecteurListe();

// Le faux Leboncoin : SA liste de conversations (forme mesurée), qui suit ce qui est envoyé.
function systeme({ conversations, apercuSuit = true, statutListe = 200 } = {}) {
  const store = { vrmCloisonne: true, vrmLbcTransport: { 51: { source: 'prive', compte: 'lbc-account:' + MOI, at: Date.now() } } };
  store.vrmLbcUi = { message: { champ: { tag: 'textarea', ce: false, attrs: { 'aria-label': 'Écrire un message' } }, envoi: { sig: { tag: 'button', attrs: {}, mot: 'Envoyer' } }, page: { modele: '/messages/id/{conv}', recherche: '' } } };
  const lignes = { main: { vrm_securite_comptes: SECU } };
  const f = faireFond({ src: F.src, lignes, store, onglets: [{ id: 51, url: LBC + '/messages', active: true, status: 'complete' }] });
  let decal = 0; const RD = Date;
  class Dv extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + decal); } static now() { return RD.now() + decal; } }
  f.ctx.Date = Dv;
  const st = f.ctx.setTimeout;
  f.ctx.setTimeout = (fn, ms) => { const pile = String(new Error().stack); if (Number(ms) > 0 && /attendreLbc|secuGeste|tenirAttenteLbc/.test(pile)) { decal += Number(ms); return st(fn, 1); } if (/avecDelai/.test(pile)) return st(fn, Math.min(Number(ms) || 0, 20000)); return st(fn, ms); };
  f.ctx.__vrmPausesVues = [];
  f.ctx.relaisSessionOwner = async () => 'owner-banc';
  const etat = { conversations: copie(conversations || []), statutListe, lectures: 0 };
  const envois = [], crees = [];
  let prochain = 100;
  f.ctx.chrome.tabs.create = async (o = {}) => { const id = prochain++; crees.push({ id, url: o.url }); f.store.vrmLbcTransport = Object.assign({}, f.store.vrmLbcTransport, { [id]: Object.assign({}, (f.store.vrmLbcTransport || {})[51]) }); return { id, url: o.url, status: 'complete' }; };
  f.ctx.chrome.tabs.remove = async () => {};
  f.ctx.attendreSessionOnglet = async (tabId) => { const c = (f.store.vrmLbcTransport || {})[tabId]; return c && c.source === 'prive' ? c : null; };
  f.ctx.chrome.tabs.sendMessage = (id, m, o, cb) => {
    if (m && m.__vmrEvt) { if (typeof cb === 'function') cb(); return Promise.resolve(); }
    if (m && m.action === 'lbcEcrirePret') return Promise.resolve({ ok: true, canal: true });
    if (m && m.action === 'lbcLecture' && m.quoi === 'conversations') {
      etat.lectures++;
      if (String(m.compte) !== MOI) return Promise.resolve({ ok: true, statut: 0, erreur: 'autre-compte' });
      if (etat.statutListe !== 200) return Promise.resolve({ ok: true, statut: etat.statutListe });
      return Promise.resolve({ ok: true, statut: 200, quoi: 'conversations', convs: convsLbc({ conversations: copie(etat.conversations) }), moi: MOI });
    }
    if (m && m.action === 'lbcGesteUI' && m.quoi === 'message') {
      const c = crees.find((x) => x.id === id);
      envois.push({ conv: m.conv, texte: m.texte, url: c && c.url, at: f.ctx.Date.now() });
      if (typeof etat.apresEnvoi === 'function') etat.apresEnvoi(envois.length);
      if (apercuSuit) { const cv = etat.conversations.find((x) => x.conversation_id === m.conv); if (cv) { cv.last_message_preview = m.texte; cv.last_message_sent_at = new Date(f.ctx.Date.now()).toISOString(); } }
      return Promise.resolve({ ok: true, statut: 201, confirme: true, geste: true });
    }
    return Promise.resolve(undefined);
  };
  const panneau = (msg) => f.envoyer(Object.assign({ from: 'vrm-badge' }, msg), { tab: { id: 51, url: LBC + '/messages' }, frameId: 0 });
  return { f, etat, envois, panneau, get ecarts() { return f.ctx.__vrmPausesVues.filter((x) => x[0] === 'lbcinteresses:ecart').map((x) => x[1]); } };
}
const conv = (id, apercu, o = {}) => Object.assign({ conversation_id: id, last_message_sent_at: o.at || '2026-12-18T10:00:00Z', last_message_preview: apercu, unseen_counter: 1,
  item: o.sansAnnonce ? {} : { id: Number(o.ad || AD), subject: o.titre || 'Baskets cuir blanc 42' }, partners: [{ id: 'bbbbbbbb-0000-1111-2222-' + id.replace(/\D/g, '').padStart(12, '0'), name: 'Inventé' }] });
const finSerie = async (S, max = 3000) => { for (let i = 0; i < max; i++) { const v = S.f.store.vrmLbcInteressesFile; if (v && v.suivi && v.suivi.fin) return v.suivi; await attendre(10); } const v = S.f.store.vrmLbcInteressesFile; return v && v.suivi; };
function bloc(t) { const m = /\/\/ <interet-lbc-signal>\n([\s\S]*?)\/\/ <\/interet-lbc-signal>/.exec(t); return m ? m[1] : null; }
async function importer(fichier) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-lbc-int-'));
  try { fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}'); fs.writeFileSync(path.join(dir, 'm.js'), fs.readFileSync(fichier, 'utf8')); return await import(path.join(dir, 'm.js')); }
  finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
}

async function principal() {
  const bg = fs.readFileSync(F.src, 'utf8');
  if (!/function interessesBoiteLbc\(/.test(bg)) { dit(false, 'I0 · le fond sait lire les intéressés dans la liste de SES conversations (`interessesBoiteLbc`)', 'absent de background.js'); return; }
  // I1 / I2 — le signal, la même règle partout.
  const R = await importer(F.regle).catch(() => null);
  const sig = R && R.signalInteretLbc;
  dit(!!sig && sig(AUTO('pseudo_zz')) && sig(OUVRE('vendeur_zz')) && sig('Pseudo Inventé s’intéresse à votre annonce'), 'I1 · le message automatique de Leboncoin et la phrase toute prête de l’acheteur sont un signal d’intérêt', { a: sig && sig(AUTO('x')), b: sig && sig(OUVRE('y')) });
  dit(!!sig && !sig('Oui, toujours disponible, je peux l’envoyer demain.') && !sig('Merci, à bientôt') && !sig(''), 'I1 · la réponse du vendeur ou un autre texte n’en sont pas');
  dit(bloc(bg) != null && bloc(bg) === bloc(fs.readFileSync(F.regle, 'utf8')), 'I2 · le bloc <interet-lbc-signal> est le MÊME dans l’extension et dans l’app');

  // I3 — relire, le panneau.
  const CONVS = [conv('conv-i001', AUTO('ps_un')), conv('conv-i002', OUVRE('vend_zz'), { at: '2026-12-18T11:00:00Z' }), conv('conv-i003', 'Oui elle est dispo, je vous l’envoie quand vous voulez.'),
    conv('conv-i004', OUVRE('vend_zz'), { ad: AD2, titre: 'Veste en jean M' }), conv('conv-i005', OUVRE('vend_zz'), { sansAnnonce: true })];
  const S = systeme({ conversations: CONVS });
  const L0 = await S.panneau({ action: 'interessesLbc' });
  dit(L0 && L0.ok === true && (L0.liste || []).length === 0, 'I3 · avant toute lecture : aucune conversation ouverte ⇒ aucun intéressé (comme chez Julien)', L0 && L0.liste);
  const L1 = await S.panneau({ action: 'interessesLbc', relire: true });
  const parC = Object.fromEntries(((L1 && L1.liste) || []).map((x) => [x.conv, x]));
  dit(S.etat.lectures === 1 && S.f.lignes.lbc_boite && Object.keys(S.f.lignes.lbc_boite.conversations || {}).length === 5, 'I3 · « Relire mes messages » : UNE lecture par la page, la boîte rangée', { n: S.etat.lectures, b: Object.keys((S.f.lignes.lbc_boite || {}).conversations || {}), L1 });
  dit(parC['conv-i001'] && parC['conv-i002'] && parC['conv-i004'] && parC['conv-i001'].canal === 'interet' && parC['conv-i001'].attendTaReponse === true && parC['conv-i001'].annonce === AD, 'I3 · les conversations ouvertes par Leboncoin (message automatique, phrase de l’acheteur) sont des intéressés, jamais ouvertes par lui', Object.keys(parC));
  dit(!parC['conv-i003'] && !parC['conv-i005'], 'I3 · le vendeur a déjà répondu, ou l’annonce n’est pas lue ⇒ pas montré', Object.keys(parC));
  const a1 = ((L1 && L1.annonces) || []).find((a) => a.annonce === AD);
  dit(a1 && a1.n === 2 && a1.aEcrire === 2 && a1.titre === 'Baskets cuir blanc 42' && L1.relu && L1.relu.ok === true, 'I3 · par annonce : 2 intéressés à écrire, le titre lu dans la liste', L1 && L1.annonces);
  if (S.f.lignes.lbc_boite) S.f.lignes.lbc_boite.conversations['conv-i009'] = { compte: AUTRE, date: '2026-12-18T12:00:00.000Z', apercu: AUTO('ps_autre'), nonLu: true, titre: 'x', annonce: AD };
  const L2 = await S.panneau({ action: 'interessesLbc' });
  dit(L2 && L2.ok && !(L2.liste || []).some((x) => x.conv === 'conv-i009'), 'I3 · la conversation d’un AUTRE compte Leboncoin n’est jamais montrée', L2 && (L2.liste || []).map((x) => x.conv));

  // I4 — écrire.
  const T = ['Bonjour, merci pour votre intérêt ! L’article est toujours disponible.', 'Bonjour ! Toujours disponible, dites-moi.'];
  let r = await S.panneau({ action: 'ecrireInteressesLbc', annonce: AD, convs: ['conv-i001', 'conv-i002'], textes: T });
  dit(r && r.accepte === false && r.code === 'confirmation' && S.envois.length === 0, 'I4 · sans confirmation : rien ne part', r);
  r = await S.panneau({ action: 'ecrireInteressesLbc', annonce: AD, convs: ['conv-i009'], textes: T, confirme: true });
  dit(r && r.accepte === false && S.envois.length === 0, 'I4 · une conversation d’un autre compte ⇒ rien ne part', r);
  r = await S.panneau({ action: 'ecrireInteressesLbc', annonce: AD, convs: ['conv-i001', 'conv-i002'], textes: T, confirme: true });
  const s1 = await finSerie(S);
  dit(r && r.accepte === true && S.envois.length === 2 && S.envois.every((e) => /\/messages\/id\/conv-i00[12]$/.test(String(e.url || ''))) && S.envois.map((e) => e.conv).sort().join() === 'conv-i001,conv-i002', 'I4 · une à la fois, chacune DANS sa conversation (onglet de travail sur SON adresse)', { r, e: S.envois, s1 });
  const ec = S.ecarts;
  dit(ec.length === 2 && ec.every((ms) => ms >= 20000 && ms <= 60000) && ec[0] !== ec[1], 'I4 · 20 à 60 s au hasard entre deux (le rythme des favoris Vinted), jamais deux fois le même', ec);
  // I5 — relu.
  const fa = S.f.store.vrmLbcInteressesFaits || {};
  dit(fa[AD + '|conv-i001'] && fa[AD + '|conv-i001'].etat === 'faite' && fa[AD + '|conv-i002'] && fa[AD + '|conv-i002'].etat === 'faite' && S.etat.lectures >= 3, 'I5 · « envoyé » seulement RELU : la liste relue par la page après chaque message, le dernier message est le sien', { fa, l: S.etat.lectures });
  const L3 = await S.panneau({ action: 'interessesLbc' });
  dit(L3 && L3.ok && (L3.liste || []).filter((x) => x.annonce === AD && !x.dejaEcrit).length === 0, 'I5 · après : plus personne à écrire sur cette annonce (une fois par personne)', L3 && L3.liste);
  const P = systeme({ conversations: [conv('conv-p001', AUTO('ps_p'))], apercuSuit: false });
  await P.panneau({ action: 'interessesLbc', relire: true });
  await P.panneau({ action: 'ecrireInteressesLbc', annonce: AD, convs: ['conv-p001'], textes: T, confirme: true }); await finSerie(P);
  const fp = (P.f.store.vrmLbcInteressesFaits || {})[AD + '|conv-p001'];
  dit(P.envois.length === 1 && fp && fp.etat === 'pasvue', 'I5 · relue mais le dernier message n’est pas le sien ⇒ « pas vue », jamais « faite »', fp);

  // I6 — revérifié avant chaque message : il a répondu entre-temps.
  const V = systeme({ conversations: [conv('conv-v001', AUTO('ps_v')), conv('conv-v002', OUVRE('vend_zz'))] });
  await V.panneau({ action: 'interessesLbc', relire: true });
  // Juste après le 1er message, il répond LUI-MÊME dans la 2e conversation (la liste relue par la page le voit).
  V.etat.apresEnvoi = (n) => { if (n === 1) { const c2 = V.etat.conversations.find((x) => x.conversation_id === 'conv-v002'); c2.last_message_preview = 'Bonjour, oui toujours dispo !'; c2.last_message_sent_at = new Date(V.f.ctx.Date.now()).toISOString(); } };
  const rv = await V.panneau({ action: 'ecrireInteressesLbc', annonce: AD, convs: ['conv-v001', 'conv-v002'], textes: T, confirme: true });
  const sv = await finSerie(V);
  dit(rv && rv.accepte === true && sv && sv.fin === 'fini' && V.envois.length === 1 && V.envois[0].conv === 'conv-v001', 'I6 · il a répondu lui-même entre-temps ⇒ plus un intéressé, la 2e ne part pas', { rv, sv, e: V.envois });

  // I7 — 403 à la relecture.
  const Q = systeme({ conversations: [conv('conv-q001', AUTO('ps_q'))], statutListe: 403 });
  const LQ = await Q.panneau({ action: 'interessesLbc', relire: true });
  dit(LQ && LQ.relu && LQ.relu.ok === false && LQ.relu.code === 'lbc-pause' && Q.f.store.vrmPauseLbcMsg && Q.f.store.vrmPauseLbcMsg.statut === 403, 'I7 · 403 de Leboncoin en relisant : pause posée, dite', { relu: LQ && LQ.relu, p: Q.f.store.vrmPauseLbcMsg });
}

principal().then(() => {
  console.log(ko ? `\n❌ audit-lbc-interet : ${ko} rouge(s) sur ${ko + okN}` : `\n✅ audit-lbc-interet : ${okN} contrôles verts`);
  process.exit(ko ? 1 : 0);
}, (e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
