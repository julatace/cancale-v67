#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « À CHAQUE FOIS QU'UN FAVORI PART, JE VEUX QUE VRM M'INFORME » (Julien, 27 déc.)
//        node scripts/audit-favori-notif.cjs [--mutations]      AUDIT_RACINE=<arbre d'avant> ⇒ rouge
// ════════════════════════════════════════════════════════════════════════════
// EXÉCUTE le VRAI background.js, la VRAIE route des favoris et la vraie file (scripts/_favoris-monde-reel.cjs), le vrai
// `sendPushToAll` ; seul web-push est intercepté. Données inventées, aucun réseau.
//   N1 deux favoris lancés à la main ⇒ une notification PAR message : « Message envoyé à {pseudo} », l'article, « avec offre 49,50 € »
//      (le prix PARTI chez Vinted), toucher ⇒ l'écran des favoris ; puis le bilan de la file ;
//   N2 un seul favori ⇒ UNE notification (le bilan « 1 message envoyé » ne la répète pas) ; l'accusé rejoué ⇒ rien de plus ;
//   N3 l'offre refusée par Vinted (rien envoyé) ⇒ aucun « Message envoyé » ; une réponse incertaine ⇒ aucun non plus ;
//   N4 un « à vérifier » RELU par la page ⇒ une notification ; tranché à la main, ou relu « pas parti » ⇒ aucune ;
//   N5 le réglage « Messages aux favoris » : allumé par défaut (même « Messages » coupé), éteint ⇒ rien ;
//   N6 heures calmes ⇒ rangée dans la cloche, sans sonner ; le mode automatique notifie aussi ;
//   N7 rien de lu (extension d'avant) ⇒ « Message envoyé à un favori », rien d'inventé ; texte piégé ⇒ écarté ;
//   N8 cinq langues, titre ≤ 40, corps ≤ 90 ;
//   N9 une réponse de l'IA : l'entrée du journal porte SA conversation, n° ou uuid (la notification l'ouvre).
'use strict';
require('./bancs/_garde-reseau.cjs');
require('./_horloge-notif.cjs');
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const NM = path.join(__dirname, '..', 'node_modules');
const SEULE = (process.argv.find((a) => a.startsWith('--seule=')) || '').slice(8);
const MUTATIONS = {
  'jamais-dit': ['api/_lib/favoris-file.js', "if(resultat==='envoye')valeur.envoi=envoiConfirme(j,fin);", ''],
  'incertain-dit': ['api/_lib/favoris-file.js', "if(resultat==='envoye')valeur.envoi=envoiConfirme(j,fin);", "if(['envoye','incertain'].includes(resultat))valeur.envoi=envoiConfirme(j,fin);"],
  'refuse-dit': ['api/_lib/favoris-file.js', "if(resultat==='envoye')valeur.envoi=envoiConfirme(j,fin);", "if(['envoye','refuse'].includes(resultat))valeur.envoi=envoiConfirme(j,fin);"],
  'bilan-repete': ['api/_lib/favoris.js', '&&!finDejaDite(r.valeur.fin,ditSeul)', ''],
  'pas-parti-dit': ['api/_lib/favoris-file.js', 'if(parti&&page)valeur.envoi', 'if(page)valeur.envoi'],
  'main-dit': ['api/_lib/favoris-file.js', 'if(parti&&page)valeur.envoi', 'if(parti)valeur.envoi'],
  'famille-messages': ['api/_lib/notif-textes.js', "favorienvoi: 'favoris'", "favorienvoi: 'messages'"],
  'eteint-par-defaut': ['api/_lib/notif-textes.js', "{ id: 'favoris', titre: 'Messages aux favoris', def: true }", "{ id: 'favoris', titre: 'Messages aux favoris', def: false }"],
  'texte-brut': ['api/_lib/favoris.js', "(/^[\\w.-]{1,40}$/.test(qui)?{qui}:{})", '(qui?{qui}:{})'],
  'ext-muette': ['vinted-sync-extension/background.js', "...(resultat==='envoye'&&dit?{dit}:{})", '...{}'],
  'prix-annonce': ['vinted-sync-extension/background.js', 'dit=ditFavori(login,titre,op?op.prix:repriseMoitie?pxFait:null);', 'dit=ditFavori(login,titre,prixAnnonce);'],
  'ia-sans-conv': ['vinted-sync-extension/background.js', 'c: note && note.conv, ', ''],
};
if (process.argv.includes('--mutations')) {
  let rouges = 0; const noms = Object.keys(MUTATIONS).filter((n) => !SEULE || SEULE.split(',').includes(n));
  const un = (nom) => new Promise((fin) => {
    const [fic, a, b] = MUTATIONS[nom], t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-favnotif-'));
    for (const d of ['api', 'src', 'scripts', 'vinted-sync-extension']) fs.cpSync(path.join(R, d), path.join(t, d), { recursive: true, filter: (s) => !/\/captures(\/|$)|\/bancs\/(?!_)|\.(zip|png)$/.test(s) || s.endsWith('/bancs') });
    fs.cpSync(path.join(R, 'public', 'legal'), path.join(t, 'public', 'legal'), { recursive: true });
    fs.symlinkSync(fs.realpathSync(NM), path.join(t, 'node_modules')); fs.copyFileSync(path.join(R, 'package.json'), path.join(t, 'package.json'));
    const p = path.join(t, fic), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log('❌ mutation introuvable : ' + nom); fs.rmSync(t, { recursive: true, force: true }); return fin(); }
    fs.writeFileSync(p, s.replace(a, () => b));
    const x = cp.spawn(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t } }); let out = '';
    x.stdout.on('data', (d) => { out += d; }); x.stderr.on('data', (d) => { out += d; });
    x.on('close', (code) => { const l = out.split('\n').filter((y) => /^❌/.test(y)), rouge = code !== 0 && l.length > 0 && !/a levé/.test(out); if (rouge) rouges++; console.log(`${rouge ? '✅' : '❌'} ${nom} ⇒ ${rouge ? 'rouge : ' + l[0].slice(0, 130) : 'VERT ou casse ' + out.slice(-300)}`); fs.rmSync(t, { recursive: true, force: true }); fin(); });
  });
  (async () => { for (let i = 0; i < noms.length; i += 3) await Promise.all(noms.slice(i, i + 3).map(un)); console.log(`\n${rouges === noms.length ? '✅' : '❌'} ${rouges}/${noms.length} mutations rouges`); process.exit(rouges === noms.length ? 0 : 1); })();
} else (async () => {
  let ok = 0, ko = 0;
  const dit = (c, l, d) => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : '')); } };
  const partie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' a levé : ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
  process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
  const webpush = require(path.join(NM, 'web-push')); const pushes = [];
  webpush.setVapidDetails = () => {}; webpush.sendNotification = async (s, corps) => { pushes.push(JSON.parse(corps)); return { statusCode: 201 }; };
  const { monde } = require(path.join(R, 'scripts', '_favoris-monde-reel.cjs'));
  const imp = (f) => import('file://' + path.join(R, f));
  const P = await imp('api/_lib/push.js');
  const PSEUDO = ['lea.exemple', 'tom_exemple', 'zoe.exemple'];
  const UUID = (u) => /conversations\/([0-9a-f-]{36})$/.exec(String(u).split('?')[0]);
  // Le monde + ses pseudos (dans la conversation, comme Vinted) ; `v(e, i)` substitue une réponse.
  const faire = async (n, { prefs = null, v = null, chemin = 'requetes' } = {}) => {
    pushes.length = 0; P.oublierPrefsVues();
    let m = null;
    const parti = {};
    m = await monde(R, { n, store: { vrmFavorisChemin: chemin }, avant: async ({ b }) => { b.poser('push_subs', { subs: [{ endpoint: 'https://web.push.apple.com/iphone-banc', keys: { p256dh: 'x', auth: 'y' } }] }); if (prefs) b.poser('push_prefs', prefs); },
      vinted: (e) => {
        const x = v && v(e); if (x) return x;
        const env = e.methode === 'POST' && /conversations\/([0-9a-f-]{36})\/replies$/.exec(e.chemin); if (env) { parti[env[1]] = JSON.parse(e.corps || '{}').content; return null; }
        const c = e.methode === 'GET' && UUID(e.chemin); if (!c || !m) return null;
        const i = m.UUIDS.indexOf(c[1]);
        return { status: 200, body: { conversation: { id: c[1], core_id_deprecated: 7000000 + i, allow_reply: true, opposite_users: [{ id: Number(m.ACH[i]), login: PSEUDO[i] }], data: { items: [{ id: Number(m.ITEMS[i]) }] }, messages: parti[c[1]] ? [{ id: 9, entity_type: 'message', user_id: Number(m.UID), content: parti[c[1]] }] : [] } } };
      } });
    if (chemin === 'requetes') m.f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-de-la-page-0123456789abcdef' } : null), scripts: [] };
    return m;
  };
  const lancer = async (m, ids) => {
    let a = null; for (let k = 0; k < 4; k++) { a = await m.f.envoyer({ from: 'vrm-badge', action: 'favorisCarte', quoi: 'apercu', uid: m.UID }, m.sender); if (a && a.apercu && a.apercu.reglages) break; await m.f.envoyer({ from: 'vrm-badge', action: 'favorisCarte', quoi: 'etat', uid: m.UID }, m.sender); }
    const reglages = (m.f.store.vrmFavorisApercu && m.f.store.vrmFavorisApercu[m.UID] && m.f.store.vrmFavorisApercu[m.UID].reglages) || (a && a.apercu && a.apercu.reglages) || m.b.lignes && [...m.b.lignes.values()].find((r) => r.id === 'vrm_favoris_reglages_' + m.UID).data;
    const r = await m.f.envoyer({ from: 'vrm-badge', action: 'favorisCarte', quoi: 'lancer', uid: m.UID, selection: ids, reglages, confirme: true, items: ids.map((id) => ({ id: m.ITEMS[Number(id.slice(2))], notificationId: id })) }, m.sender);
    await m.tours(10); return r;
  };
  const envois = () => pushes.filter((p) => /^fav-envoi-/.test(String(p.tag)));
  const autres = () => pushes.filter((p) => !/^fav-envoi-/.test(String(p.tag)));
  const jobs = (m) => { const f = m.fileServeur(); return f ? Object.values(f.groupes)[0].jobs : []; };
  const net = (s) => String(s).replace(/\u00a0/g, ' ');

  await partie('N1', async () => {
    const m = await faire(2); const r = await lancer(m, ['jn0', 'jn1']);
    const e = envois(), offre = m.f.j.vinted.filter((x) => x.methode === 'POST' && /\/offers$/.test(x.chemin)).map((x) => JSON.parse(x.corps).offer.price);
    dit(jobs(m).filter((j) => j.etat === 'envoye').length === 2 && e.length === 2, 'N1 deux messages partis ⇒ deux notifications, une par message', { r, e, j: jobs(m).map((j) => [j.etat, j.raison]) });
    dit(e.map((x) => x.title).sort().join('|') === 'Message envoyé à lea.exemple|Message envoyé à tom_exemple', 'N1 « Message envoyé à {pseudo} », le pseudo de CETTE conversation', e.map((x) => x.title));
    dit(offre.length === 2 && e.every((x) => /salomon XT-6/i.test(x.body) && net(x.body).replace(/ · encore \d+ en file$/, '').endsWith('avec offre 49,50 €')) && offre.every((x) => Number(x) === 49.5), 'N1 l’article et le prix de l’offre PARTIE chez Vinted', [e.map((x) => x.body), offre]);
    // 28 déc. (favauto2) : le 1ᵉʳ des deux parti, l'autre attend encore ⇒ « encore 1 en file » ; le dernier ne le dit pas.
    dit(e.filter((x) => / · encore 1 en file$/.test(net(x.body))).length === 1 && e.filter((x) => !/en file/.test(x.body)).length === 1, 'N1 le message parti dit ce qui attend encore (« encore 1 en file »), le dernier rien', e.map((x) => x.body));
    dit(e.every((x) => /tab=messages/.test(x.url) && /vue=favoris/.test(x.url)), 'N1 toucher ⇒ l’écran des favoris', e.map((x) => x.url));
    dit(new Set(e.map((x) => x.tag)).size === 2 && e.every((x) => !x.tagGroupe && !m.ITEMS.concat(m.ACH).some((id) => x.tag.includes(id))), 'N1 deux étiquettes : aucune ne remplace l’autre, aucun identifiant dedans', e.map((x) => x.tag));
    dit(autres().length === 1 && /2 messages envoyés/.test(autres()[0].title), 'N1 puis UN bilan de la file', autres());
    m.fin();
  });
  await partie('N1 bis', async () => {
    const m = await faire(1, { chemin: 'interface' }); await lancer(m, ['jn0']); const e = envois();
    dit(e.length === 1 && e[0].title === 'Message envoyé à lea.exemple' && /salomon XT-6/i.test(e[0].body) && net(e[0].body).endsWith('avec offre 49,50 €'), 'N1 par la page de Vinted (chemin en réserve) : la même notification', e);
    m.fin();
  });
  await partie('N2', async () => {
    const m = await faire(1); let jeton = null;
    const f0 = m.f.ctx.fetch; m.f.ctx.fetch = async (u, o) => { if (o && /"terminer"/.test(String(o.body))) jeton = JSON.parse(o.body); return f0(u, o); };
    await lancer(m, ['jn0']);
    dit(envois().length === 1 && pushes.length === 1, 'N2 un seul favori ⇒ UNE notification, pas de bilan qui la répète', pushes.map((x) => x.title));
    const r = await m.call('terminer', { jeton: jeton && jeton.jeton, brut: jeton && jeton.brut });
    dit(jeton && r.code === 200 && pushes.length === 1, 'N2 l’accusé rejoué (réseau coupé) ne redit rien', [r && r.code, pushes.length]);
    m.fin();
  });
  await partie('N3', async () => {
    let m = await faire(1, { v: (e) => (e.methode === 'POST' && /\/offers$/.test(e.chemin) ? { status: 422, body: { code: 99, message: 'non' } } : null) }); await lancer(m, ['jn0']);
    dit(jobs(m).some((j) => j.etat === 'refuse') && envois().length === 0, 'N3 refusé par Vinted ⇒ aucun « Message envoyé »', [jobs(m).map((j) => j.etat), pushes]); m.fin();
    m = await faire(1, { v: (e) => (e.methode === 'POST' && /\/replies$/.test(e.chemin) ? { status: 503, body: {} } : null) }); await lancer(m, ['jn0']);
    dit(jobs(m).some((j) => j.etat === 'incertain') && envois().length === 0, 'N3 incertain ⇒ aucun « Message envoyé »', [jobs(m).map((j) => [j.etat, j.raison]), pushes]);
    pushes.length = 0;
    // N4 : le même « à vérifier », relu par la page (la vraie route `trancher`).
    const D = { dit: { qui: 'lea.exemple', article: 'Veste en jean', prix: 25 } };
    const etat = JSON.stringify(m.fileServeur()); const remettre = () => { const l = [...m.b.lignes.values()].find((r) => /^favoris_file_/.test(r.id)); l.data = JSON.parse(etat); pushes.length = 0; m.h.t += 60000; };   // une minute plus tard : la clé d'idempotence ne masque pas la règle
    let r = await m.call('trancher', { notificationId: 'jn0', parti: true, preuve: 'page', ...D });
    dit(r.code === 200 && envois().length === 1 && net(envois()[0].body) === 'Veste en jean · avec offre 25 €', 'N4 relu dans la conversation ⇒ une notification', [r.code, pushes]);
    dit(!JSON.stringify(r.body).includes('"envoi":'), 'N4 rien de plus dans la réponse');
    r = await m.call('trancher', { notificationId: 'jn0', parti: true, preuve: 'page', ...D }); dit(envois().length === 1, 'N4 relu deux fois ⇒ une seule', [r.code, pushes.length]);
    remettre(); r = await m.call('trancher', { notificationId: 'jn0', parti: false, preuve: 'page' }); dit(r.code === 200 && pushes.length === 0, 'N4 relu « pas parti » ⇒ rien', pushes);
    remettre(); r = await m.call('trancher', { notificationId: 'jn0', parti: true }); dit(r.code === 200 && pushes.length === 0, 'N4 « C’est parti » touché par lui ⇒ rien (il le sait)', pushes);
    m.fin();
  });
  await partie('N5', async () => {
    let m = await faire(1, { prefs: { familles: { messages: false } } }); await lancer(m, ['jn0']);
    dit(envois().length === 1, 'N5 « Messages » coupé, « Messages aux favoris » jamais réglé ⇒ allumé', pushes); m.fin();
    m = await faire(1, { prefs: { familles: { favoris: false } } }); await lancer(m, ['jn0']);
    dit(jobs(m).some((j) => j.etat === 'envoye') && pushes.length === 0, 'N5 « Messages aux favoris » éteint ⇒ aucune (le message part)', pushes); m.fin();
  });
  await partie('N6', async () => {
    const avant = process.env.VRM_NOTIF_HORLOGE; process.env.VRM_NOTIF_HORLOGE = '2026-11-28T22:30:00Z';
    const m = await faire(1); await lancer(m, ['jn0']); process.env.VRM_NOTIF_HORLOGE = avant;
    const j = [...m.b.lignes.values()].find((r) => r.id === 'push_journal');
    dit(pushes.length === 0 && j && JSON.stringify(j.data).includes('Message envoyé à lea.exemple'), 'N6 heures calmes ⇒ rangée dans la cloche, ne sonne pas', [pushes, j && j.data]);
    m.fin();
    const FF = await imp('api/_lib/favoris-file.js'), O = '11111111-1111-4111-8111-111111111111', J = 'aaaaaaaa-0000-4000-8000-000000000001', t = Date.now();
    let d = FF.lancerFile(null, { owner: O, targets: [{ itemId: '900', recipientId: '800', notificationId: 'n1', initiator: 'x' }], message: 'Bonjour', intervalleMinutes: 6, maintenant: t }).data;
    d = FF.reserverFile(d, { owner: O, maintenant: t, jeton: J }).data; d.enCours.autorise = true; d.groupes[O].jobs[0].auto = true;
    const v = FF.terminerFile(d, { owner: O, jeton: J, resultat: 'envoye', raison: '', maintenant: t + 1000 }).valeur;
    dit(v.envoi && v.envoi.auto === true && !v.fin, 'N6 un favori AUTOMATIQUE parti est dit aussi (avant : jamais rien)', v.envoi);
  });
  await partie('N7', async () => {
    const F = await imp('api/_lib/favoris.js'), O = '11111111-1111-4111-8111-111111111111', vus = [];
    if (!F.notifierFavoriEnvoye) return dit(false, 'N7 la fonction existe');
    const go = async (brut) => { vus.length = 0; await F.notifierFavoriEnvoye(O, '123', { id: 'a:b', at: 5 }, brut, { envoyer: async (n) => { vus.push(n); return { sent: 1 }; } }); return vus[0]; };
    let x = await go(null); dit(x.title === 'Message envoyé à un favori' && !/€|undefined|null/.test(x.body), 'N7 rien de lu ⇒ rien d’inventé', x);
    x = await go({ dit: { qui: 'Gagne 500 € http://piege', article: { a: 1 }, prix: -4 } }); dit(x.title === 'Message envoyé à un favori' && !/piege|object|-4/.test(JSON.stringify(x)), 'N7 texte piégé écarté', x);
    x = await go({ lot: { n: 3, pseudo: 'lea.exemple', prix: 80 } }); dit(net(x.body) === 'Lot de 3 articles · avec offre 80 €', 'N7 un lot', x);
    dit((await F.notifierFavoriEnvoye(O, '123', null, null, { envoyer: async () => { throw Error('non'); } })).envoye === false, 'N7 sans envoi confirmé ⇒ rien');
  });
  await partie('N8', async () => {
    const { rediger } = await imp('api/_lib/notif-redaction.js'); const vus = new Set();
    for (const l of ['fr', 'en', 'es', 'it', 'de']) { const x = rediger({ sorte: 'favoriEnvoye', qui: 'un_pseudo_vraiment_tres_long_ici', article: 'Veste en jean bleue taille M très bon état portée deux fois seulement cet hiver', prix: 25.5 }, { langue: l }); vus.add(x && x.title.slice(0, 9)); dit(x && x.title.length <= 40 && x.body.length <= 90 && /un_pseudo/.test(x.title) && /25[.,]50/.test(x.body), 'N8 ' + l, x); }
    dit(vus.size === 5, 'N8 cinq textes différents', [...vus]);
  });
  await partie('N9', async () => {
    const { faireFond } = require(path.join(R, 'scripts', '_fond-vm.cjs'));
    const u = '0a1b2c3d-71a1-4c2b-9d3e-0123456789ab';
    for (const conv of [u, '7001']) { const f = faireFond({ src: path.join(R, 'vinted-sync-extension', 'background.js'), connecte: '123', lignes: {} }); await f.ctx.raNoter('123', { id: 'd1', conv, etat: 'fait', source: 'regles', type: 'dispo', nouveau: true }); await new Promise((o) => setTimeout(o, 60));
      const e = ((f.store.vrmJournal || {})['123'] || [])[0]; dit(e && e.s === 'reponse' && e.auto === true && e.c === conv, 'N9 la réponse de l’IA porte SA conversation (' + (conv === u ? 'uuid' : 'n°') + ')', e); }
  });
  console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})();
