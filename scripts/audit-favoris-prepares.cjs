#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « PRÉPARÉS AUJOURD'HUI 20, ENVOYÉS 0 », « Bonjour {pseudo} » (Julien, 28 déc., panneau Activité, mode auto, onglet vinted.fr)
//        node scripts/audit-favoris-prepares.cjs [--mutations]      AUDIT_RACINE=<arbre d'avant> ⇒ rouge
// ════════════════════════════════════════════════════════════════════════════
// MESURÉ (lecture seule, sa file du 27-28 déc.) : 46 messages automatiques PARTIS (20 le 27, 26 le 28) — rien n'était bloqué. Le
// journal disait « Préparé » parce que la personne de la nouvelle messagerie est sous `opposite_users[].data` (`login_name`,
// mesuré le 26 déc.) : le pseudo n'était jamais lu ⇒ le texte de l'IA (« Bonjour {pseudo}, … ») était JETÉ à chaque envoi
// (variable manquante), SON modèle partait en version neutre à la place, et la suite « Envoyé » n'arrivait jamais au journal.
// EXÉCUTE le VRAI background.js (scripts/_fond-vm.cjs), la VRAIE route des favoris et la vraie file (_favoris-monde-reel.cjs),
// la vraie règle du journal (api/_lib/ia-journal.js, src/ia/journalIa.js). Données inventées, aucun réseau.
//   P1 la nouvelle messagerie (`data.login_name`) : le message part avec SON pseudo, jamais « {pseudo} », jamais à vide ;
//   P2 le pseudo d'une AUTRE personne de la conversation n'est jamais pris ; rien de lu ⇒ '' (jamais deviné) ;
//   P3 le texte de l'IA, pseudo pas lu : la version neutre (« Bonjour, … ») part — il n'est plus jeté ; pseudo lu : gardé tel quel ;
//   P4 le journal reçoit le texte TEL QU'IL EST PARTI (pseudo rempli) ; sans lui, rempli comme l'envoi — jamais une variable ;
//      la ligne passe « Envoyé » et montre ce texte (règle du serveur + règle de l'écran) ;
//   P5 une variable restée dans le texte final ⇒ RIEN ne part, la raison est dite (`variable_manquante`), le favori reste envoyable ;
//   P6 l'écran du journal : un nombre une fois (un filtre qui garde tout n'est pas montré), « Tout » dit sa période.
'use strict';
require('./bancs/_garde-reseau.cjs');
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const NM = path.join(__dirname, '..', 'node_modules');
const MUTATIONS = {
  'login-racine-seul': ['vinted-sync-extension/background.js', 'for (const o of [x, d]) if (o)', 'for (const o of [x]) if (o)'],
  'login-autre-personne': ['vinted-sync-extension/background.js', "if (!(idPersonneFavori(x) === String(recipientId) || (d && num(d.id) === String(recipientId)))) continue;", ''],
  'ia-jetee': ['vinted-sync-extension/background.js', 'nT = fpSansPseudo(f.texte, val);', 'nT = f.texte;'],
  'journal-modele': ['vinted-sync-extension/background.js', "const texte = p && texteSansVariable(p) ? p : texteSansVariable(rempli) ? rempli : '';", 'const texte = String(x.texte || "");'],
  'parti-oublie': ['vinted-sync-extension/background.js', "suiteFavoriIa(nid, typeof parti === 'string' && parti.trim() ? parti : typeof quoi.t === 'string' ? quoi.t : '')", "suiteFavoriIa(nid, '')"],
  'variable-envoyee': ['vinted-sync-extension/background.js', '  if (texteSansVariable(texte)) return null;\n', '  return null;\n'],
  'chips-trois-fois': ['src/ia/JournalIA.jsx', '(n > 0 && n < tous.filter((x) => x && Number(x.at) > 0).length)', 'n > 0'],
};
if (process.argv.includes('--mutations')) {
  let rouges = 0; const noms = Object.keys(MUTATIONS);
  const un = (nom) => new Promise((fin) => {
    const [fic, a, b] = MUTATIONS[nom], t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-favprep-'));
    for (const d of ['api', 'src', 'scripts', 'vinted-sync-extension']) fs.cpSync(path.join(R, d), path.join(t, d), { recursive: true, filter: (s) => !/\/captures(\/|$)|\/bancs\/(?!_)|\.(zip|png)$/.test(s) || s.endsWith('/bancs') });
    fs.cpSync(path.join(R, 'public', 'legal'), path.join(t, 'public', 'legal'), { recursive: true });
    fs.symlinkSync(fs.realpathSync(NM), path.join(t, 'node_modules')); fs.copyFileSync(path.join(R, 'package.json'), path.join(t, 'package.json'));
    const p = path.join(t, fic), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log('❌ mutation introuvable : ' + nom); fs.rmSync(t, { recursive: true, force: true }); return fin(); }
    fs.writeFileSync(p, s.replace(a, () => b));
    const x = cp.spawn(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t } }); let out = '';
    x.stdout.on('data', (d) => { out += d; }); x.stderr.on('data', (d) => { out += d; });
    x.on('close', (code) => { const l = out.split('\n').filter((y) => /^❌/.test(y)), rouge = code !== 0 && l.length > 0 && !/a levé/.test(out); if (rouge) rouges++; console.log(`${rouge ? '✅' : '❌'} ${nom} ⇒ ${rouge ? 'rouge : ' + l[0].slice(0, 140) : 'VERT ou casse ' + out.slice(-300)}`); fs.rmSync(t, { recursive: true, force: true }); fin(); });
  });
  (async () => { for (let i = 0; i < noms.length; i += 3) await Promise.all(noms.slice(i, i + 3).map(un)); console.log(`\n${rouges === noms.length ? '✅' : '❌'} ${rouges}/${noms.length} mutations rouges`); process.exit(rouges === noms.length ? 0 : 1); })();
} else (async () => {
  let ok = 0, ko = 0;
  const dit = (c, l, d) => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : '')); } };
  const partie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' a levé : ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
  const imp = (f) => import('file://' + path.join(R, f));
  const { monde } = require(path.join(R, 'scripts', '_favoris-monde-reel.cjs'));
  const { faireFond } = require(path.join(R, 'scripts', '_fond-vm.cjs'));
  const PSEUDO = ['lea.exemple', 'tom_exemple'];
  const UUID = (u) => /conversations\/([0-9a-f-]{36})$/.exec(String(u).split('?')[0]);
  const jobs = (m) => { const f = m.fileServeur(); return f ? Object.values(f.groupes)[0].jobs : []; };

  // ── P1 · de bout en bout : la conversation de la NOUVELLE messagerie (la personne sous `data`, forme mesurée le 26 déc.) ──
  const faire = async (n, forme) => {
    let m = null; const parti = {};
    m = await monde(R, { n, store: { vrmFavorisChemin: 'requetes' },
      avant: async ({ b }) => { b.poser(`vrm_favoris_reglages_${'123'}`, { version: 1, envoisActifs: false, message: 'Bonjour {pseudo}, il te plaît toujours ?', pourcentage: 10, offreMode: 'pct', offreValeur: null, arrondi: false, intervalleMinutes: 0, intervalleMaxMinutes: null }); },
      vinted: (e) => {
        const env = e.methode === 'POST' && /conversations\/([0-9a-f-]{36})\/replies$/.exec(e.chemin); if (env) { parti[env[1]] = JSON.parse(e.corps || '{}').content; return null; }
        const c = e.methode === 'GET' && UUID(e.chemin); if (!c || !m) return null;
        const i = m.UUIDS.indexOf(c[1]);
        return { status: 200, body: { conversation: { id: c[1], core_id_deprecated: 7000000 + i, allow_reply: true, opposite_users: forme(i, m), data: { items: [{ id: Number(m.ITEMS[i]) }] }, messages: parti[c[1]] ? [{ id: 9, entity_type: 'message', user_id: Number(m.UID), content: parti[c[1]] }] : [] } } };
      } });
    m.f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-de-la-page-0123456789abcdef' } : null), scripts: [] };
    return Object.assign(m, { parti });
  };
  const lancer = async (m, ids) => {
    let a = null; for (let k = 0; k < 4; k++) { a = await m.f.envoyer({ from: 'vrm-badge', action: 'favorisCarte', quoi: 'apercu', uid: m.UID }, m.sender); if (a && a.apercu && a.apercu.reglages) break; await m.f.envoyer({ from: 'vrm-badge', action: 'favorisCarte', quoi: 'etat', uid: m.UID }, m.sender); }
    const reglages = (m.f.store.vrmFavorisApercu && m.f.store.vrmFavorisApercu[m.UID] && m.f.store.vrmFavorisApercu[m.UID].reglages) || (a && a.apercu && a.apercu.reglages) || [...m.b.lignes.values()].find((r) => r.id === 'vrm_favoris_reglages_' + m.UID).data;
    const r = await m.f.envoyer({ from: 'vrm-badge', action: 'favorisCarte', quoi: 'lancer', uid: m.UID, selection: ids, reglages, confirme: true, items: ids.map((id) => ({ id: m.ITEMS[Number(id.slice(2))], notificationId: id })) }, m.sender);
    await m.tours(10); return r;
  };
  await partie('P1', async () => {
    const m = await faire(2, (i, w) => [{ type: 'user', data: { id: String(w.ACH[i]), login_name: PSEUDO[i], photo: { url: 'https://images1.vinted.net/p.jpg' } } }]);
    await lancer(m, ['jn0', 'jn1']);
    const textes = Object.values(m.parti), etats = jobs(m).map((j) => [j.etat, j.raison || '']);
    dit(etats.filter((e) => e[0] === 'envoye').length === 2 && textes.length === 2, 'P1 deux favoris (nouvelle messagerie) : deux messages partis', { etats, textes });
    dit(textes.sort().join('|') === 'Bonjour lea.exemple, il te plaît toujours ?|Bonjour tom_exemple, il te plaît toujours ?', 'P1 chacun avec LE pseudo de SA conversation (`data.login_name`), jamais « Bonjour, … » à vide', textes);
    dit(textes.every((t) => !/[{}]/.test(t)), 'P1 aucune variable littérale partie', textes);
    m.fin();
  });
  await partie('P1 bis', async () => {
    const m = await faire(1, (i, w) => [{ type: 'user', data: { id: String(w.ACH[i]) } }]);
    await lancer(m, ['jn0']); const t = Object.values(m.parti);
    dit(t.length === 1 && t[0] === 'Bonjour, il te plaît toujours ?', 'P1 pseudo pas dit par Vinted : la version NEUTRE part (jamais un autre nom, jamais « {pseudo} »)', t);
    m.fin();
  });

  // ── Les règles du fond, une à une (le vrai background.js) ──
  const UID = '111', iso = () => new Date().toISOString();
  // 29 déc. (Julien, son choix : « Messages écrits par VRM ») : rien choisi ⇒ les trente textes écrits par VRM servent, sans IA. Ce banc
  //   juge le texte de l'IA de Chrome : la ligne du lot la nomme CHOISIE (`ia: 'chrome'`, aucun lot rangé ⇒ l'IA écrit pour l'article).
  const monter = () => { const depots = []; const f = faireFond({ src: path.join(R, 'vinted-sync-extension', 'background.js'), lignes: { main: { capturedAt: iso() }, vrm_reglages_auto: { v: 1, cles: {} }, [`vrm_favoris_lot_${UID}`]: { v: 1, ia: 'chrome' }, [`harvest_${UID}_listings`]: { capturedAt: iso(), payload: { items: [{ id: 7001, title: 'Blazer banc', brand_title: 'Banc', size_title: '36', status: 'Bon état', price: { amount: '49' } }] } } }, connecte: UID, comptes: [{ vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' }], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], vinted: () => ({ status: 404, body: {} }) });
    f.ctx.iaDansOffre = async () => 'oui'; f.ctx.raAppelEnLigne = async (c) => { if (c.action === 'journal') { depots.push(JSON.parse(JSON.stringify(c))); return { ok: true }; } return null; }; f.ctx.fiaMoteurEnLigne = async () => null; return Object.assign(f, { depots }); };
  const attendre = () => new Promise((ok) => setTimeout(ok, 30));
  await partie('P2', async () => {
    const c = monter().ctx;
    dit(c.loginPersonneFavori([{ type: 'user', data: { id: '42', login_name: 'lea.exemple' } }], '42') === 'lea.exemple' && c.loginPersonneFavori([{ id: 42, login: 'tom_exemple' }], '42') === 'tom_exemple', 'P2 le pseudo lu à la racine ou sous `data` (forme mesurée)');
    dit(c.loginPersonneFavori([{ type: 'user', data: { id: '43', login_name: 'autre.membre' } }], '42') === '' && c.loginPersonneFavori([{ type: 'user', data: { login_name: 'sans.id' } }], '42') === '' && c.loginPersonneFavori(null, '42') === '', 'P2 une autre personne, ou personne d’identifiée : aucun pseudo (jamais deviné)');
  });
  const ia = async (pseudo, sortie) => {
    const f = monter(), c = f.ctx; c.fiaMoteurChrome = async () => sortie;
    const r = await c.texteFavoriIa({ uid: UID, body: { messageIa: true, itemId: '7001', recipientId: '9', notificationId: 'n-' + (pseudo || 'neutre'), message: 'Bonjour' }, fav: { article: 'Blazer banc', titre: 'Blazer banc', marque: 'Banc', pseudo }, op: null, r: { ok: true, cas: 'x', version: { modele: 'Bonjour', texte: 'Bonjour', n: 1 } }, perso: null, lotPermis: false, sur: () => true, refusee: () => false });
    return { r, f };
  };
  await partie('P3', async () => {
    const a = await ia('', '{"message":"Bonjour {pseudo}, merci pour votre favori, je l’expédie rapidement."}');
    dit(a.r && a.r.texte === 'Bonjour, merci pour votre favori, je l’expédie rapidement.', 'P3 pseudo pas lu : le texte de l’IA part en version NEUTRE (avant : jeté, le modèle à sa place, « Préparé » pour toujours)', a.r);
    const b = await ia('lea', '{"message":"Bonjour {pseudo}, merci pour votre favori, je l’expédie rapidement."}');
    dit(b.r && b.r.texte === 'Bonjour {pseudo}, merci pour votre favori, je l’expédie rapidement.' && b.f.ctx.personnaliserMessageFavori(b.r.texte, 'lea', () => 0, {}) === 'Bonjour lea, merci pour votre favori, je l’expédie rapidement.', 'P3 pseudo lu : le texte de l’IA, rempli à l’envoi avec SON pseudo', b.r);
  });
  await partie('P4', async () => {
    const J = await imp('api/_lib/ia-journal.js'), L = await imp('src/ia/journalIa.js');
    const f = monter(), c = f.ctx, T0 = Date.now();
    await c.retenirTexteIa('n1', { item: '7001', texte: 'Bonjour {pseudo}, merci pour votre favori.', titre: 'Blazer banc', pseudo: 'lea' });
    // Le texte parti diffère du modèle rempli (la salutation variée par `texteJamaisRepete`) : c'est LUI que le journal doit dire.
    await c.noterFaitFavori(UID, 'n1', { m: Date.now(), t: 'Hello lea, merci pour votre favori.' }, 'Hello lea, merci pour votre favori.'); await attendre();
    const d1 = f.depots.find((x) => x.issue === 'envoye'), m1 = d1 && d1.sortie ? JSON.parse(d1.sortie).message : null;
    dit(m1 === 'Hello lea, merci pour votre favori.', 'P4 le journal reçoit le texte TEL QU’IL EST PARTI', d1);
    await c.retenirTexteIa('n2', { item: '7001', texte: 'Bonjour {pseudo}, merci pour {article}.', titre: 'Blazer banc', pseudo: 'tom' });
    await c.noterFaitFavori(UID, 'n2', { m: Date.now() }); await attendre();
    const d2 = f.depots.filter((x) => x.issue === 'envoye')[1], m2 = d2 && d2.sortie ? JSON.parse(d2.sortie).message : '';
    dit(m2 === 'Bonjour tom, merci pour Blazer banc.' && !/[{}]/.test(m2), 'P4 sans le texte parti : rempli comme l’envoi — jamais une variable au journal', d2);
    // La règle du serveur puis celle de l'écran : l'action écrite par l'IA passe « Envoyé » et montre le texte parti.
    let l = J.ajouterIa([], J.entreeIa({ sorte: 'favori', article: 'annonce:7001', moteur: 'chrome', sortie: '{"message":"Bonjour {pseudo}, merci pour votre favori."}', maintenant: T0 }), T0);
    const dj = J.depotJournal(d1, T0 + 60000); l = J.suiteIa(l, dj.entree, T0 + 60000);
    dit(l.length === 1 && L.etatIa(l[0]) === 'envoye' && L.texteIa(l[0]) === 'Hello lea, merci pour votre favori.' && L.comptesIa(l, T0 - 1).envoyesJour === 1 && L.comptesIa(l, T0 - 1).preparesJour === 0, 'P4 la ligne « Préparé » passe « Envoyé », avec le texte parti ; « Envoyés aujourd’hui » la compte', l);
  });
  await partie('P5', async () => {
    const c = monter().ctx, rep = (resultat, st, raison, cause) => ({ json: { resultat, raison, cause } });
    const y = c.refusVariableFavori(rep, 'Bonjour {pseudo}, il te plaît ?'), z = c.refusVariableFavori(rep, 'Bonjour lea, il te plaît ?'), w = c.refusVariableFavori(rep, 'Bonjour {pseudo} !', true);
    dit(y && y.json.resultat === 'refuse' && y.json.raison === 'variable_manquante' && y.json.cause === 'variable:pseudo' && y.json.aucunEnvoi === true, 'P5 une variable restée dans le texte final : RIEN ne part, la raison dite, le favori reste envoyable', y);
    dit(z === null && w && !w.json.aucunEnvoi, 'P5 un texte entier passe ; une offre déjà partie n’est jamais dite « rien n’est parti »', [z, w]);
    const P = await imp('src/favorisProgression.js');
    dit(typeof P.RAISONS_FAVORIS.variable_manquante === 'string' && P.RAISONS_FAVORIS.variable_manquante.length > 20, 'P5 la rangée a SA phrase', P.RAISONS_FAVORIS.variable_manquante);
  });
  await partie('P6', async () => {
    const s = fs.readFileSync(path.join(R, 'src/ia/JournalIA.jsx'), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
    const L = await imp('src/ia/journalIa.js');
    const m = /Object\.keys\(FILTRES_IA\)\.map\(\(k\) => \[k, actionsIa\(tous, k\)\.length\]\)\.filter\(\(\[k, n\]\) => ([^\n]*?)\)\.map/.exec(s);
    dit(!!m, 'P6 les filtres de l’écran se lisent', s.slice(s.indexOf('ij-f'), s.indexOf('ij-f') + 300));
    if (m) {
      // eslint-disable-next-line no-new-func
      const garde = new Function('k', 'n', 'f', 'tous', 'return ' + m[1] + ';');
      const tous = Array.from({ length: 47 }, (_, i) => ({ at: 1e12 + i, s: 'favori', m: 'chrome', r: 'ok', e: [['message', 'Bonjour {pseudo}']] }));
      const vus = Object.keys(L.FILTRES_IA).map((k) => [k, L.actionsIa(tous, k).length]).filter(([k, n]) => garde(k, n, 'tout', tous)).map(([k, n]) => n);
      dit(vus.length === 1 && vus[0] === 47, 'P6 47 actions, toutes des messages préparés : « 47 » écrit UNE fois (avant : Tout 47 · Préparés 47 · Messages 47)', vus);
      const melange = [...tous.slice(0, 30), ...Array.from({ length: 5 }, (_, i) => ({ at: 2e12 + i, s: 'annonce', r: 'ok', e: [['titre', 'T']] }))];
      const v2 = Object.keys(L.FILTRES_IA).map((k) => [k, L.actionsIa(melange, k).length]).filter(([k, n]) => garde(k, n, 'tout', melange));
      dit(v2.map((x) => x.join(':')).join() === 'tout:35,prepares:30,messages:30,annonces:5', 'P6 un filtre qui trie vraiment reste montré ; aucun vide', v2);
    }
    dit(/tr\(k === 'tout' \? 'iaJ\.total'/.test(s), 'P6 « Tout » dit sa période (« En 30 jours »)');
    const fr = fs.readFileSync(path.join(R, 'src/i18n/langues/fr/iaJournal.js'), 'utf8');
    dit(/"iaJ\.total": "En 30 jours"/.test(fr) && ['en', 'es', 'it', 'de'].every((l) => /"iaJ\.total":/.test(fs.readFileSync(path.join(R, `src/i18n/langues/${l}/iaJournal.js`), 'utf8'))), 'P6 la période dite en 5 langues');
  });
  console.log(ko ? `\n❌ audit-favoris-prepares : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-favoris-prepares : ${ok} vert(s), 0 rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
