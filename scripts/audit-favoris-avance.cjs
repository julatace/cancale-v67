#!/usr/bin/env node
// audit-favoris-avance (27 déc., Julien : « une vraie barre de progression », « ne jamais dire "dans 2 min" quand c'est arrêté »,
// « quinze par heure », « les offres se lisent avec la conversation ») — EXÉCUTE la règle partagée (src/favorisAvance.js), le tour du serveur
// (api/_lib/favoris-auto.js), les fonctions du fond et le dessin du panneau. Données inventées. `--mutation` : chaque règle réaffaiblie ⇒ rouge.
const fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
const R0 = path.join(__dirname, '..'), R = (process.argv.find((a) => a.startsWith('--racine=')) || '').slice(9) || R0;
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let ok = 0, ko = 0; const dit = (b, n, d) => { if (b) { ok++; console.log('  OK  ' + n); } else { ko++; console.log('  KO  ' + n + (d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300))); } };
const imp = (f) => import(pathToFileURL(path.join(R, f)).href);
const essai = async (n, f) => { try { await f(); } catch (e) { dit(false, n + ' : ' + String(e && e.message).slice(0, 200)); } };
// Une fonction de premier niveau, telle qu'écrite (jusqu'à l'accolade seule en début de ligne).
const bloc = (s, t, fin = '\n}\n') => { const i = s.indexOf(t); if (i < 0) throw Error('introuvable : ' + t); const j = s.indexOf(fin, i); return s.slice(i, j + fin.length); };
const N = Date.UTC(2026, 11, 27, 16, 0), MIN = 60000, J = '2026-12-27';
(async () => {
  await essai('A', async () => {
    const { favorisAvance: fa, avanceJour } = await imp('src/favorisAvance.js');
    const jour = { j: J, envoyes: 11, verifier: 0, sautes: { contacte_30j: 2, vendu: 1 } }, suivant = { n: 'n9', nom: 'membre_21', titre: 'Baskets 38', itemId: '7001', at: N + 2 * MIN };
    const base = { actif: true, ia: true, dernier: { etat: 'espacement', at: N - 5000, jusqua: N + 2 * MIN }, jour, avenir: 4, suivant };
    const a = fa(base, N); dit(a.etat === 'marche' && a.envoyes === 11 && a.avenir === 4 && a.ecartes === 3 && a.total === 15 && a.pct === 73, 'A1 envoyés, à venir, écartés, et la barre', a);
    dit(a.prochain && a.prochain.nom === 'membre_21' && a.prochain.titre === 'Baskets 38' && a.prochain.at === N + 2 * MIN && a.ia, 'A2 le prochain : la personne, l’article, l’heure', a.prochain);
    const arrets = { tout: { toutArrete: { at: N - 5 * MIN, ou: 'ici' } }, pause: { pause: N - MIN }, session: { arretCompte: 'deconnecte' }, captcha: { arretCompte: 'captcha' }, vinted: { dernier: { etat: 'pause', at: N, jusqua: N + 9e6 } }, heure: { dernier: { etat: 'quota_heure', at: N, jusqua: N + 9e5 } }, jour: { dernier: { etat: 'quota_jour', at: N } },
      horaires: { dernier: { etat: 'hors_horaires', at: N } }, onglet: { dernier: { etat: 'onglet', at: N } }, vrm: { dernier: { etat: 'attente_garde', at: N, raison: 'session_extension' } }, precieux: { dernier: { etat: 'precieux', at: N } }, verifier: { dernier: { etat: 'a_verifier', at: N } }, message: { dernier: { etat: 'reglages', at: N } }, serveur: { dernier: { etat: 'vrm', at: N } } };
    const faux = Object.entries(arrets).map(([c, x]) => [c, fa({ ...base, ...x }, N)]).filter(([c, r]) => r.etat !== 'arret' || r.code !== c || r.prochain !== null); dit(!faux.length, 'A3 arrêté ⇒ la vraie raison, JAMAIS de « prochain » (14 causes)', faux);
    const s2 = fa({ ...base, dernier: { etat: 'attente_garde', at: N, raison: 'session_vinted' } }, N); const s3 = fa({ ...base, dernier: { etat: 'attente_garde', at: N, raison: 'vrm_attend' } }, N); dit(s3.code === 'session' && s2.etat === 'arret' && s2.code === 'session' && s2.geste === 'vinted', 'A4 `session_vinted`, `vrm_attend` (session Vinted à renouveler) : dite, avec son geste', s2);
    dit(fa({ ...base, dernier: { etat: 'onglet', at: N, raison: 'pause_vinted', jusqua: N + 9e5 } }, N).code === 'vinted', 'A5 pas d’onglet prêt À CAUSE d’une pause ⇒ la pause, pas « onglet »');
    const v = fa({ ...base, dernier: { etat: 'veille', at: N - 3 * 36e5 } }, N); dit(v.etat === 'passu' && v.code === 'endormi' && !v.prochain, 'A6 aucun tour depuis 3 h ⇒ « rien ne tourne », jamais « prochain »', v);
    dit(fa({ ...base, avenir: null }, N).avenir === null && fa({ actif: null }, N).etat === 'passu' && fa({ actif: false }, N).etat === 'eteint', 'A7 pas su reste pas su');
    const jr = [{ at: N - 1, notificationId: 'a', etat: 'envoye' }, { at: N - 9, notificationId: 'a', etat: 'refuse', raison: 'article_vendu' }, { at: N - 2, notificationId: 'b', etat: 'saute', raison: 'contacte_30j' }, { at: N - 3, notificationId: 'c', etat: 'refuse', raison: 'onglet_vinted', reprise: true }, { at: N - 4, notificationId: 'd', etat: 'incertain' }, { at: N - 864e5, notificationId: 'e', etat: 'envoye' }];
    const b = avanceJour(jr, N); dit(b.envoyes === 1 && b.verifier === 1 && JSON.stringify(b.sautes) === '{"contacte_30j":1}', 'A8 le bilan du jour : une personne une fois, un favori qui repassera n’est pas écarté, hier n’y est pas', b);
  });
  await essai('B', async () => {
    const F = await imp('src/favorisAuto.js'), A = await imp('api/_lib/favoris-auto.js'), V = F.validerAutoFavoris;
    dit(F.AUTO_DEFAUT.parHeure === 15 && V({ actif: true }).parHeure === 15, 'B1 15 par heure par défaut');
    dit(V({ actif: true, parHeure: 12 }).parHeure === 15, 'B2 l’ancien défaut (12), jamais choisi ⇒ 15'); let trop = false; try { V({ parHeure: 16 }); } catch (_) { trop = true; } dit(trop, 'B3 jamais plus de 15');
    dit(V({ parHeure: 8 }).parHeure === 8 && V({ parHeure: 12, heureChoisie: true }).parHeure === 12 && V(V({ parHeure: 12, heureChoisie: true })).parHeure === 12 && V({ parHeure: 5, parJour: 5 }).parHeure === 5, 'B4 un nombre plus petit choisi par LUI reste (12 compris)');
    const ow = '11111111-1111-4111-8111-111111111111', d = { version: 1, tentatives: [], enCours: null, groupes: { [ow]: { jobs: [], active: false, prochain: 0, auto: { reglages: { ...V({ actif: true }), parHeure: 12 }, allumeLe: N - 40 * 864e5, journal: [] } } }, autoEnvois: Array.from({ length: 12 }, (_, i) => N - (i + 1) * MIN) };
    dit(A.etatAuto(JSON.parse(JSON.stringify(d)), ow, N).etat !== 'quota_heure', 'B5 la file déjà rangée avec 12 laisse partir le 13e'); d.autoEnvois.push(N - 13 * MIN, N - 14 * MIN, N - 15 * MIN); dit(A.etatAuto(d, ow, N).etat === 'quota_heure', 'B6 au 15e, elle attend l’heure');
    // Le tour du serveur nomme le prochain et compte ceux qui attendent.
    const d2 = { version: 1, tentatives: [], enCours: null, groupes: { [ow]: { jobs: [], active: false, prochain: 0, auto: { reglages: V({ actif: true }), allumeLe: N - 864e5, journal: [] } } } };
    const r = A.ajouterAuto(d2, { owner: ow, maintenant: N, choisi: null, message: 'x', prochainFavori: N + 40000, prochaineLigne: { id: 'nt1', nom: 'membre_21', identiteNotification: '7001:900' }, cibles: [{ id: 'nt1', date: new Date(N - 1000).toISOString(), itemId: '7001', recipientId: '900' }] });
    const va = r.valeur.vue.auto; dit(va.suivant && va.suivant.nom === 'membre_21' && va.suivant.itemId === '7001' && va.suivant.at === N + 40000 && va.aVenir === 1 && va.jour && va.reglages.parHeure === 15, 'B7 le serveur nomme le prochain, et combien attendent', va);
  });
  await essai('C', async () => {
    const BG = lire('vinted-sync-extension/background.js'), UI = lire('vinted-sync-extension/vrm-badge.js');
    // Le dessin du panneau, avec de vraies avances.
    const { favorisAvance: fa } = await imp('src/favorisAvance.js'), t = Date.now(), jj = new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
    const f = new Function('TU', 'esc', 'LANGUE_P', 'enPro9', 'dansFav', 'carte', `const h17 = String;${UI.slice(UI.indexOf('  const aH17 = '), UI.indexOf('  // SA limite par heure : 15'))}\nreturn avance17Html;`)((k, v) => k + (v ? ' ' + Object.values(v).join(' ') : ''), (x) => String(x).replace(/</g, '&lt;'), () => 'fr-FR', () => true, () => '2 min', { addEventListener() {} });
    const b = { actif: true, ia: true, dernier: { etat: 'espacement', at: t, jusqua: t + 9e4 }, jour: { j: jj, envoyes: 3, sautes: { vendu: 1 } }, avenir: 2, suivant: { n: 'n1', nom: '<b>x', itemId: '7', at: t + 9e4 } };
    const h = f({ avance: fa(b, t) }, [{ id: 'n1', pseudo: 'membre_21', titre: 'Baskets 38' }]); dit(/role="progressbar"/.test(h) && /aria-valuenow="3"/.test(h) && /width:60%/.test(h) && /av17_ia_ecrit/.test(h) && /membre_21/.test(h) && /Baskets 38/.test(h) && /data-fav-dans=/.test(h), 'C1 la barre, « L’IA écrit à membre_21 · Baskets 38 · dans … »', h);
    const h2 = f({ avance: fa({ ...b, pause: t - 9e5 }, t) }, []); dit(/data-av17-arret="pause"/.test(h2) && /data-ag-reprendre/.test(h2) && !/data-p17-prochain|data-fav-dans/.test(h2), 'C2 en pause : quand, « Reprendre », aucun « prochain »', h2);
    const h3 = f({ avance: fa({ ...b, arretCompte: 'deconnecte' }, t) }, []); dit(/av17_a_session/.test(h3) && !/data-fav-dans/.test(h3), 'C3 déconnecté de Vinted : dit, aucun « dans 2 min »', h3);
    const h4 = f({}, []); dit(/data-av17="passu"/.test(h4) && !/data-fav-dans/.test(h4), 'C4 avance pas lue : pas su', h4);
    const M = lire('vinted-sync-extension/vrm-ui.js'), cles = [...new Set([...UI.matchAll(/'(av17_[a-z_0-9]+)'/g)].map((x) => x[1]))].filter((k) => !/_$/.test(k)), codes = ['tout', 'pause', 'session', 'compte', 'captcha', 'vinted', 'heure', 'jour', 'horaires', 'onglet', 'vrm', 'precieux', 'verifier', 'message', 'cloche', 'reseau', 'serveur', 'endormi', 'passu'];
    const sans = [...cles, ...codes.map((c) => 'av17_a_' + c), ...codes.filter((c) => !['vinted', 'heure', 'jour', 'horaires', 'reseau', 'serveur', 'passu'].includes(c)).map((c) => 'av17_g_' + c)].filter((k) => { const m = new RegExp(`^    ${k}: (\\{.*\\}),$`, 'm').exec(M); return !m || ['fr', 'en', 'es', 'it', 'de'].some((l) => !new RegExp(`${l}: "[^"]+"`).test(m[1])); }); dit(!sans.length, 'C5 chaque arrêt a ses mots, en 5 langues', sans);
    const app = ['fr', 'en', 'es', 'it', 'de'].flatMap((l) => { const s = lire(`src/i18n/langues/${l}/favorisAvance.js`); return codes.filter((c) => !s.includes(`"favav.a_${c}"`)).map((c) => l + ':' + c); }); dit(!app.length, 'C6 et dans l’app', app);
    dit(/heureChoisie: true/.test(bloc(UI, "ev.target.closest('[data-h17-choix]')", '}, true);')) && /avance: await avanceFavorisPour/.test(BG) && /GARDES_APP\.favorisAvance\(/.test(BG), 'C7 SA limite par heure se règle dans la carte ; le fond sert la règle partagée');
  });
  await essai('D', async () => {
    const BG = lire('vinted-sync-extension/background.js');
    // D — LES LECTURES : la même conversation, demandée deux fois.
    const V = new Function('gets', 'range', `const RE_UUID_CONV = /^[0-9a-f-]{36}$/, noterDiag = () => {}, uuidDuFil = async () => '', adresseMessagerieVinted = () => '', filAncienneForme = () => null, compterLecture = async () => { gets.budget++; return { ok: true }; }, FIL_FRAIS_MS = 60000, filVintedRange = async () => range, filDeConversation = (c, conv) => ({ conv, messages: c.messages }), offreToujoursEnAttente = () => 'attend', vintedPage = async () => { gets.n++; return { ok: true, status: 200, json: { conversation: { id: 81001, messages: [{ n: gets.n }] } } }; }, offresEnAttente = {};
      ${/filsPartageOublier/.test(BG) ? bloc(BG, 'const FIL_PARTAGE_MS', '\n').replace(/^/, '') + bloc(BG, 'function filsPartageOublier', '\n') + bloc(BG, 'async function lireFilPageUn(') : 'function filsPartageOublier() {}'}\n${bloc(BG, 'async function lireFilPage(')}\n${bloc(BG, 'async function relireOffre(')}\n${bloc(BG, 'async function raFilFrais(')}\nreturn { relireOffre, raFilFrais, lireFilPage, filsPartageOublier };`);
    const acc = { vinted_user_id: '111', domain: 'www.vinted.fr' }, G = () => ({ n: 0, budget: 0 });
    { const g = G(), x = V(g, null), av = Date.now() - 5; await x.relireOffre(acc, { conv: '81001', tx: '1', oid: '2' }); const r = await x.raFilFrais('111', acc, '81001', av); dit(g.n === 1 && r && r.messages[0].n === 1, 'D1 l’offre relue, puis la réponse de l’IA : 1 requête (2 avant)', g); }
    { const g = G(), x = V(g, null); await Promise.all([x.lireFilPage(acc, '81001', { partage: true }), x.lireFilPage(acc, '81001', { partage: true })]); dit(g.n === 1, 'D2 l’app et le panneau ouvrent la même conversation : 1 requête (2 avant)', g); }
    { const g = G(), x = V(g, null); await x.relireOffre(acc, { conv: '81001', tx: '1', oid: '2' }); x.filsPartageOublier(); await x.raFilFrais('111', acc, '81001', 0); dit(g.n === 2, 'D3 VRM a écrit entre les deux ⇒ RELU, jamais l’ancienne lecture (sinon : deux réponses)', g); }
    { const g = G(), x = V(g, null); await x.lireFilPage(acc, '81001', { partage: true }); await x.relireOffre(acc, { conv: '81001', tx: '1', oid: '2' }); await x.lireFilPage(acc, '81001', { travail: true }); dit(g.n === 3 && (BG.match(/lireFilPage\([^\n]{0,80}partage: true/g) || []).length === 2, 'D4 la relecture qui garde un geste (accepter…) reste une vraie relecture ; l’app et l’IA partagent la leur', g); }
    dit(/return requeteVinted\(estMsg \? 'message' : 'favori', async \(\) => \{\n    filsPartageOublier\(\);/.test(BG) && /^async function interfaceVinted[^\n]*\n  filsPartageOublier\(\);/m.test(BG), 'D5 chaque écriture chez Vinted oublie les lectures d’avant');
    // Les conversations rangées, lues par le panneau, les offres automatiques et l'IA au même moment.
    const O = new Function('g', 'base', `const derniereOffreEnAttente = (m) => (m.length ? { prix: 40, tx: '1', oid: '2' } : null), sbGetTout = async () => { g.n++; return base.l; }, filsPourOffres = async () => { g.n++; return base.l; };\n${/async function offresEnAttenteLues/.test(BG) ? bloc(BG, 'async function offresEnAttente(') + bloc(BG, 'async function offresEnAttenteLues(') : bloc(BG, 'async function offresEnAttente(')}\nreturn offresEnAttente;`);
    const L = [{ id: 'harvest_111_conv_81001', cid: '81001', msgs: [{}], cap: new Date().toISOString() }];
    { const g = { n: 0 }, o = O(g, { l: L }), r = [await o('111'), await o('111'), await o('111')]; r[0][0].prix = 1; dit(g.n === 1 && r.every((x) => x.length === 1) && r[1][0].prix === 40, 'D6 panneau + offres automatiques + IA : 1 lecture de la base (3 avant), aucune offre perdue', g); }
    { const g = { n: 0 }, b2 = { l: null }, o = O(g, b2); const v0 = await o('111'); b2.l = L; const v1 = await o('111'); dit(v0.length === 0 && v1.length === 1, 'D7 une lecture ratée n’est jamais gardée', [v0.length, v1.length]); }
    { const g = { n: 0 }, b2 = { l: [] }, o = O(g, b2); await o('111'); b2.l = L; o.memo = null; o.gen = 1; dit((await o('111')).length === 1 && /type === 'conversation'\) \{ offresEnAttente\.memo = null/.test(BG), 'D8 une offre neuve (conversation rangée) se voit tout de suite'); }
  });
  console.log(`\n${ko ? '❌' : '✅'} audit-favoris-avance : ${ok} vert(s), ${ko} rouge(s)`);
  if (process.argv.includes('--mutation') && !ko) {
    const d = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'avance-')); for (const q of ['src', 'api', 'vinted-sync-extension', 'package.json']) fs.cpSync(path.join(R0, q), path.join(d, q), { recursive: true });
    const F = 'src/favorisAvance.js', B = 'vinted-sync-extension/background.js', U = 'vinted-sync-extension/vrm-badge.js';
    const M = [[F, "if (code) return arret(code, { jusqua });", ''], [F, 'if (s.pause) return arret', 'if (false) return arret'], [F, "session_vinted: 'session', ", ''], [F, 't - avEnt(d.at) > AVANCE_FRAIS_MS', 'false'], [F, "else if (x.reprise !== true)", 'else if (true)'], [F, "(d.etat === 'onglet' && AV_ARRETS[d.raison]) || ", ''], ['src/favorisAuto.js', "n === PAR_HEURE_AVANT && !(r && r.heureChoisie === true)", 'false'], ['src/favorisAuto.js', "&& !(r && r.heureChoisie === true)", ''], ['api/_lib/favoris-auto.js', '>=parHeureAuto(a.reglages))', '>=a.reglages.parHeure)'],
      ['api/_lib/favoris-auto.js', 'g.auto.suivant=suivant;', ''], [U, 'if (voir17(a)) {', 'if (a.prochain || (a.prochain = { nom: "x", titre: "", itemId: "", n: "", at: Date.now() + 9e4 })) {'], [B, "travail: false, partage: true }", 'travail: false }'], [B, "opts.partage === true && d", 'd'], [B, "{ _filsPartage.clear();", '{'], [B, 'async function interfaceVinted(acc, geste, d, opts = {}) {\n  filsPartageOublier();', 'async function interfaceVinted(acc, geste, d, opts = {}) {\n'], [B, "if (!Array.isArray(lues)) out.rate = true;", ''], [B, "Date.now() - m0.at < 20000", 'false'], [B, 'if (pf && pf.at >', 'if (false && pf.at >']];
    let mal = 0;
    for (const [f, a, b] of M) { const s = fs.readFileSync(path.join(R0, f), 'utf8'); if (!s.includes(a)) { console.log('  KO  mutation introuvable : ' + a.slice(0, 60)); mal++; continue; } fs.writeFileSync(path.join(d, f), s.replace(a, () => b)); const r = require('child_process').spawnSync(process.execPath, [__filename, '--racine=' + d], { encoding: 'utf8' }); const rouge = r.status !== 0; if (!rouge) mal++; console.log((rouge ? '  OK  ' : '  KO  ') + 'mutation « ' + a.slice(0, 56).replace(/\n/g, ' ') + ' » ' + (rouge ? 'rouge' : 'PASSE')); fs.writeFileSync(path.join(d, f), s); }
    fs.rmSync(d, { recursive: true, force: true }); if (mal) ko++;
  }
  process.exit(ko ? 1 : 0);
})();
