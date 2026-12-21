require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour cet audit
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : « TES NOTIFICATIONS » (20 déc.) — l'écran qui montre chaque notification, et le serveur qui l'écoute
//        node scripts/audit-notif-choix.cjs [--mutation=porte|essai|moderation|retrait]
// ═══════════════════════════════════════════════════════════════════════════
// Julien (20 déc.) : « bien paramétré, bien visuel, qu'on voit les messages qu'on va recevoir » ; au début,
// quand il accepte les notifications, VRM l'emmène sur cet écran et il garde celles qu'il veut.
// §4.10 : on EXÉCUTE les vraies routes (api/push.js) et `sendPushToAll` contre une fausse base à état,
// cloisonnée, et un faux Web Push. Données inventées.
//   A. rien posé : un code de retrait lu par l'extension sonne UNE fois (deux appels, un événement ⇒ une notification) ;
//   B. CHAQUE interrupteur de l'écran, écrit comme l'écran l'écrit (`poserFamille`), coupe son type au serveur ;
//      rallumé, il sonne ;
//   C. la vraie route : « Codes de retrait » coupé ⇒ le code lu ne sonne pas ;
//   D. « Tester » : l'aperçu de CE type, fabriqué par le serveur (« Exemple : … »), un seul envoi par appareil,
//      jamais un texte du navigateur ; un type inconnu ou retiré ⇒ 400, rien n'est envoyé ;
//   E. la liste : aucun type retiré (modération, suivi, achat confirmé, favori, agent eBay), chaque type a son aperçu ;
//   F. l'app : l'écran écrit par `poserFamille`, et chaque endroit qui accepte les notifications y mène.
// Mutations (chacune DOIT rendre l'audit rouge) : `porte` (sendPushToAll n'écoute plus les familles), `essai` (le texte
// du navigateur est envoyé), `moderation` (la modération revient dans la liste), `retrait` (la question des notifications
// de l'accueil ne mène plus à l'écran).
const path = require('path');
const fs = require('fs');
const os = require('os');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const MUTS = {
    porte: ['api/_lib/push.js', "if (!decisionNotif(prefs, cat)) return { sent: 0, total: null, coupe: 'preference' };", "if (false) return { sent: 0 };"],
    essai: ['api/push.js', "title: essai.title, body: essai.body,", "title: String(body.title || essai.title), body: String(body.body || essai.body),"],
    moderation: ['api/_lib/notif-choix.js', "new Set(ALERTE_MODERATION ? [] : ['moderation'])", "new Set([])"],
    retrait: ['src/accueilNouveaux/AccueilNouveaux.jsx', "ouvrirChoixNotifs('accueil');", "void 0;"],
  };
  const m = MUTS[MUT];
  if (!m) { console.log('mutation inconnue : ' + MUT); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-nc-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(dest, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(dest, 'src'), { recursive: true });
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(dest, 'package.json'));
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dest, 'node_modules'));
  const f = path.join(dest, m[0]); const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(m[1])) { console.log('mutation « ' + MUT + ' » : motif introuvable'); process.exit(2); }
  fs.writeFileSync(f, s.replace(m[1], m[2]));
  RACINE = dest;
  console.log('⚠️  MUTATION « ' + MUT + ' » — cet audit DOIT sortir rouge.');
}
const OWNER = '11111111-2222-3333-4444-555555555555';
process.env.VRM_OWNER_UID = OWNER;
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
process.env.EMAIL_INBOUND_SECRET = 'cle-banc-notifications';
process.env.VRM_NOTIF_FENETRE = '0';   // aucune fenêtre de regroupement : chaque type juge seul

const webpush = require(path.join(RACINE, 'node_modules', 'web-push'));
const pushes = [];
webpush.setVapidDetails = () => {};
webpush.sendNotification = async (sub, body) => { pushes.push({ endpoint: sub.endpoint, ...JSON.parse(body) }); return { statusCode: 201 }; };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { ko++; console.log(`❌ ${m} — a levé : ${String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')}`); } };

// ── Fausse base à état ─────────────────────────────────────────────────────
const HTML522 = '<!DOCTYPE html><title>522</title>';
const base = new Map();
let pannes = new Set(), acces = true;
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
const champ = (data, k) => { const v = data && data[k.replace(/^data->>/, '')]; return v == null ? null : String(v); };
const filtrer = (u) => {
  const f = [];
  for (const [k, v] of u.searchParams) { if (['select', 'on_conflict', 'limit', 'order'].includes(k)) continue; f.push([decodeURIComponent(k), v]); }
  return [...base.entries()].filter(([cle, data]) => {
    const [own, id] = cle.split('|');
    return f.every(([k, v]) => {
      const valeur = k === 'id' ? id : k === 'owner' ? own : k.startsWith('data->>') ? champ(data, k) : undefined;
      if (v === 'is.null') return valeur == null;
      if (v.startsWith('eq.')) return valeur === decodeURIComponent(v.slice(3));
      return true;
    });
  });
};
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const m = (opts.method || 'GET').toUpperCase();
  const prefer = String((opts.headers && (opts.headers.Prefer || opts.headers.prefer)) || '');
  if (u.pathname === '/auth/v1/user') { const a = String((opts.headers && (opts.headers.Authorization || opts.headers.authorization)) || ''); return /aaa\.bbb\.ccc/.test(a) ? rep({ id: OWNER, email: 'banc@banc.test' }) : rep({ msg: 'non' }, 401); }
  if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') return rep(acces);
  if (u.pathname === '/rest/v1/vinted_accounts') return rep([{ vinted_user_id: '900', login: 'compte_banc' }]);
  if (u.pathname !== '/rest/v1/app_data') return rep([]);
  if (m === 'POST') {
    const rows = JSON.parse(opts.body || '[]');
    const sansEcraser = /ignore-duplicates/.test(prefer); const rendus = [];
    for (const r of rows) { const cle = `${r.owner || OWNER}|${r.id}`; if (sansEcraser && base.has(cle)) continue; base.set(cle, r.data); rendus.push(r); }
    return /return=representation/.test(prefer) ? rep(rendus, 201) : new Response('', { status: 201 });
  }
  if (m === 'PATCH') {
    const corps = JSON.parse(opts.body || '{}');
    const touchees = filtrer(u);
    for (const [cle] of touchees) base.set(cle, corps.data);
    return /return=representation/.test(prefer) ? rep(touchees.map(([cle]) => ({ id: cle.split('|')[1], data: base.get(cle) }))) : new Response('', { status: 204 });
  }
  const sel = u.searchParams.get('select') || '';
  if (sel === 'owner' && u.searchParams.get('limit') === '1') return rep([]);   // base cloisonnée
  const id = decodeURIComponent((u.searchParams.get('id') || '').replace(/^eq\./, ''));
  if (pannes.has(id)) return new Response(HTML522, { status: 522, headers: { 'content-type': 'text/html' } });
  if (id === 'vrm_email_owners') return rep([{ owner: OWNER, data: { adresses: { 'boite@banc.test': { owner: OWNER } } } }]); // boîte DÉCLARÉE (repli installation retiré, deba4c7)
  const lignes = filtrer(u);
  if (sel.startsWith('data->')) { const k = sel.slice(6); return rep(lignes.map(([, d]) => ({ [k]: d && d[k] }))); }
  return rep(lignes.map(([cle, d]) => ({ owner: cle.split('|')[0], id: cle.split('|')[1], data: d })));
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; return r; };

const TX = '30000000001';
const entreeConv = (code, at = new Date().toISOString()) => ({ tx: TX, item: '1', titre: 'Baskets banc', lieu: 'Consigne Banc, 1 rue Inventée', code, qr: '', transporteur: 'vinted', conv: '9', url: 'https://www.vinted.fr/inbox/9', arriveLe: at, at });
const JETON = 'aaa.bbb.ccc';
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');

(async () => {
  let push, libPush = {}, libAbo = {}, choix = {}, textes = {}, debits = {};
  try { push = await import('file://' + path.join(RACINE, 'api', 'push.js')); } catch (e) { dit(false, 'api/push.js se charge', e.message); }
  try { libPush = await import('file://' + path.join(RACINE, 'api', '_lib', 'push.js')); } catch (_) {}
  try { libAbo = await import('file://' + path.join(RACINE, 'api', '_lib', 'abonnement.js')); } catch (_) {}
  try { choix = await import('file://' + path.join(RACINE, 'api', '_lib', 'notif-choix.js')); } catch (e) { dit(false, 'api/_lib/notif-choix.js se charge', e.message); }
  try { textes = await import('file://' + path.join(RACINE, 'api', '_lib', 'notif-textes.js')); } catch (_) {}
  try { debits = await import('file://' + path.join(RACINE, 'api', '_lib', 'debit-vendeur.js')); } catch (_) {}
  const { contexteVendeur } = await import('file://' + path.join(RACINE, 'api', '_lib', 'owner.js'));
  const appel = async (corps) => { const res = faireRes(); await push.default({ method: 'POST', query: {}, headers: { authorization: `Bearer ${JETON}` }, body: corps }, res); return res; };
  const envoyer = (p) => contexteVendeur.run({ owner: OWNER }, () => libPush.sendPushToAll(p));
  const reset = (prefs) => {
    base.clear(); pannes = new Set(); acces = true; pushes.length = 0;
    if (typeof libPush.oublierPrefsVues === 'function') libPush.oublierPrefsVues();
    if (typeof libAbo.oublierAcces === 'function') libAbo.oublierAcces();
    if (typeof debits._viderDebits === 'function') debits._viderDebits();
    base.set(`${OWNER}|push_subs`, { subs: [{ endpoint: 'https://web.push.apple.com/iphone' }] });
    if (prefs) base.set(`${OWNER}|push_prefs`, prefs);
  };
  const relais = () => pushes.filter((p) => /point de retrait|à retirer|t'attend/i.test(`${p.title} ${p.body}`));
  const familles = typeof choix.famillesChoix === 'function' ? choix.famillesChoix() : [];

  console.log('── A. Rien posé : un événement, une notification');
  await essaie('A', async () => {
    reset();
    base.set(`${OWNER}|panel_colis_relais`, { [TX]: entreeConv('C65735') });
    await appel({ action: 'retrait', tx: TX });
    await appel({ action: 'retrait', tx: TX });
    dit(relais().length === 1, 'le code lu par l’extension sonne une fois (deux appels pour le même code)', `${relais().length}`);
  });

  console.log('\n── B. Chaque interrupteur de l’écran coupe son type au serveur');
  await essaie('B', async () => {
    dit(familles.length >= 10, 'l’écran montre les types que VRM envoie', String(familles.length));
    for (const f of familles) {
      const cat = Object.keys(textes.FAMILLE_DE || {}).find((c) => textes.FAMILLE_DE[c] === f.id);
      if (!cat) { dit(false, `« ${f.id} » : une catégorie du serveur y mène`); continue; }
      reset(choix.poserFamille({}, f.id, false));
      const coupe = await envoyer({ cat, title: `Banc ${f.id}`, body: 'exemple inventé', tag: `banc-${f.id}-off`, cle: `banc-${f.id}-off`, url: '/' });
      const rien = pushes.length === 0 && coupe && coupe.sent === 0 && coupe.coupe === 'preference';
      reset(choix.poserFamille({}, f.id, true));
      const allume = await envoyer({ cat, title: `Banc ${f.id}`, body: 'exemple inventé', tag: `banc-${f.id}-on`, cle: `banc-${f.id}-on`, url: '/' });
      dit(rien && allume && allume.sent === 1 && pushes.length === 1, `« ${f.id} » (${cat}) : coupé ⇒ rien ; allumé ⇒ une notification`, `${JSON.stringify(coupe)} · ${JSON.stringify(allume)}`);
    }
    // Couper un type ne touche pas les autres.
    reset(choix.poserFamille({}, 'offres', false));
    const v = await envoyer({ cat: 'vente', title: 'Banc vente', body: 'x', tag: 'banc-v', cle: 'banc-v', url: '/' });
    dit(v && v.sent === 1, '« Offres » coupé : une vente sonne toujours', JSON.stringify(v));
    dit(choix.nombreActives(choix.poserFamille({}, 'offres', false)) === familles.length - 1, 'le compte « N sur M » suit l’interrupteur');
  });

  console.log('\n── C. La vraie route : « Codes de retrait » coupé');
  await essaie('C', async () => {
    reset(choix.poserFamille({}, 'arrives', false));
    base.set(`${OWNER}|panel_colis_relais`, { [TX]: entreeConv('C65735') });
    const r = await appel({ action: 'retrait', tx: TX });
    dit(r.code === 200 && relais().length === 0, 'le code lu dans la conversation ne sonne pas', `HTTP ${r.code} · ${relais().length}`);
  });

  console.log('\n── D. « Tester » un type');
  await essaie('D', async () => {
    reset();
    const ap = choix.apercuChoix('offres');
    const r = await appel({ action: 'test', famille: 'offres', title: 'TEXTE DU NAVIGATEUR', body: 'TEXTE DU NAVIGATEUR' });
    const p = pushes[0] || {};
    dit(r.code === 200 && pushes.length === 1, 'un seul envoi, sur son appareil', `HTTP ${r.code} · ${pushes.length}`);
    dit(ap && p.title === ap.title, 'le titre est celui de l’aperçu montré à l’écran', `${p.title} / ${ap && ap.title}`);
    dit(/^Exemple :/.test(String(p.body || '')), 'le corps dit « Exemple : » (jamais pris pour une vraie offre)', String(p.body));
    dit(!/NAVIGATEUR/.test(`${p.title} ${p.body}`), 'rien de ce que le navigateur envoie n’est affiché');
    reset(choix.poserFamille({}, 'ventes', false));
    const r2 = await appel({ action: 'test', famille: 'ventes' });
    dit(r2.code === 200 && pushes.length === 1, '« Ventes » coupé : son essai sonne quand même (c’est son toucher)', `HTTP ${r2.code} · ${pushes.length}`);
    for (const f of ['moderation', 'inconnue', 'suivi']) {
      reset();
      const x = await appel({ action: 'test', famille: f });
      dit(x.code === 400 && pushes.length === 0, `« ${f} » : refusé (400), rien n’est envoyé`, `HTTP ${x.code} · ${pushes.length}`);
    }
    reset();
    const t = await appel({ action: 'test' });
    dit(t.code === 200 && pushes.length === 1, 'l’essai général marche toujours', `HTTP ${t.code}`);
    // (21 déc.) Dans SA langue : un code parmi fr · en · es · it · de, sinon le français — jamais un texte venu du navigateur.
    const EN = (await import('file://' + path.join(RACINE, 'src', 'i18n', 'langues', 'en', 'notifChoix.js'))).default;
    reset();
    await appel({ action: 'test', famille: 'offres', langue: 'en' });
    const pe = pushes[0] || {};
    dit(pe.title === EN['notifChoix.ex.offres.t'] && pe.body === `${EN['notifChoix.exemple']} ${EN['notifChoix.ex.offres.c']}`, 'langue « en » : l’aperçu anglais, « Example: » devant', `${pe.title} · ${pe.body}`);
    for (const l of ['xx', 'Exemple <b>', '__proto__']) {
      reset();
      await appel({ action: 'test', famille: 'offres', langue: l });
      const px = pushes[0] || {};
      dit(px.title === ap.title && /^Exemple :/.test(String(px.body || '')), `langue « ${l} » inconnue : le français`, `${px.title} · ${px.body}`);
    }
  });

  console.log('\n── E. La liste : aucun type retiré, chacun son aperçu');
  await essaie('E', async () => {
    const ids = familles.map((f) => f.id);
    for (const refuse of ['moderation', 'suivi', 'achat', 'favori', 'agentebay']) dit(!ids.includes(refuse), `« ${refuse} » n’a pas de rangée`);
    for (const f of familles) { const a = choix.apercuChoix(f.id); dit(!!(a && a.title && a.body), `« ${f.id} » a son aperçu d’écran verrouillé`, a ? a.title : 'aucun'); }
    const groupes = choix.groupesChoix();
    dit(groupes.reduce((n, g) => n + g.familles.length, 0) === familles.length, 'chaque type est dans un groupe (aucun caché)');
    // (21 déc., CLAUDE.md §7) L'aperçu de chaque type existe dans les 5 langues (clés `notifChoix.ex.<id>.t/.c`), titre tenu en
    // 40 signes (la règle de forme n'y touche pas) ; le français est le texte EXACT de la vraie fabrique.
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      const D = choix.TEXTES_CHOIX[l] || {};
      const manque = familles.filter((f) => { const k = choix.clesApercu(f.id); return !D[k.t] || !D[k.c] || !D['notifChoix.exemple']; }).map((f) => f.id);
      const changes = familles.filter((f) => { const k = choix.clesApercu(f.id), a = choix.apercuChoix(f.id, l); return !a || a.title !== D[k.t] || a.body !== D[k.c]; }).map((f) => f.id);
      dit(!manque.length && !changes.length, `${l} : chaque aperçu traduit et tenu dans sa forme`, JSON.stringify({ manque, changes }));
    }
    // (21 déc.) L'aperçu est un TEXTE de l'app (src/i18n) : aucun exemple de basket hors « Sneakers »
    // (audit-vendeur-generaliste S3). Le modèle d'exemple de la fabrique devient un article neutre ;
    // tout le RESTE du texte (montant, N°, date, ponctuation) reste mot pour mot celui de la fabrique.
    const NEUTRE_FR = [['Nike Air Max 90 taille 42', 'Veste en jean taille M'], ['Nike Air Max 90 T42', 'Veste en jean T. M'], ['Adidas Samba OG 42', 'Veste en jean M'], ['Adidas Samba OG', 'Veste en jean'], ['Samba 42', 'Veste en jean M'], ['Air Max 90', 'Veste en jean']];
    const neutre = (x) => NEUTRE_FR.reduce((a, [o, n]) => a.split(o).join(n), String(x || ''));
    { const ecart = familles.filter((f) => { const a = choix.apercuChoix(f.id, 'fr'), b = choix.apercuFabrique(f.id); return !a || !b || a.title !== neutre(b.title) || a.body !== neutre(b.body); }).map((f) => f.id);
      dit(!ecart.length, 'le français de chaque aperçu = le texte de la vraie fabrique (notif-apercus.js), l’article d’exemple neutre', ecart.map((id) => JSON.stringify([id, choix.apercuFabrique(id)]).replace(/[^\x20-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16))).join(' ')); }
    const horsListe = (textes.FAMILLES || []).filter((f) => !ids.includes(f.id)).map((f) => f.id);
    dit(horsListe.every((id) => choix.FAMILLES_HORS_CHOIX.has(id)), 'un type absent de l’écran est un type retiré, nommé', horsListe.join(','));
  });

  console.log('\n── F. L’app');
  await essaie('F', async () => {
    const ecran = sansCommentaires(lire('src/notifications/ChoixNotifs.jsx'));
    dit(/poserFamille\(/.test(ecran) && /groupesChoix\(/.test(ecran) && /trOu\(k\.t,/.test(ecran) && /trOu\(k\.c,/.test(ecran) && /clesApercu\(f\.id\)/.test(ecran), 'l’écran écrit par `poserFamille` et montre l’aperçu par tr() (`clesApercu`)');
    dit(/action:\s*'test',\s*famille:\s*f\.id,\s*langue:\s*langueCourante\(\)\s*\}/.test(ecran), '« Tester » appelle l’essai du type dans sa langue (aucun texte envoyé)');
    // (21 déc.) Le panneau de Réglages n'a plus d'interrupteur par type : une rangée ouvre l'écran, son nombre vient de la même liste.
    { const reg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
      dit(!/LigneFamilleNotif|groupesFamillesNotif|data-famille-notif/.test(reg) && /ouvrirChoixNotifs\('reglages'\)/.test(reg) && /nombreActivesChoix\(prefs\)/.test(reg) && /famillesChoix\(\)\.length/.test(reg),
        'Réglages : plus d’interrupteur en double, une rangée ouvre « Tes notifications », le nombre de la même liste'); }
    const portes = { 'src/accueilNouveaux/AccueilNouveaux.jsx': 'accueil', 'src/AppInstallable.jsx': 'accueil', 'src/ecrans/Reglages.jsx': 'accueil' };
    for (const [f, mode] of Object.entries(portes)) dit(sansCommentaires(lire(f)).includes(`ouvrirChoixNotifs('${mode}')`), `${f} : notifications acceptées ⇒ l’écran s’ouvre`);
    { const app = sansCommentaires(lire('src/App.jsx')); dit(/<ChoixNotifsHoteApp\s*\/>/.test(app) && /import\('\.\/notifications\/ChoixNotifs\.jsx'\)/.test(app), 'l’écran est monté dans l’app (chargé à sa première ouverture)'); }
  });

  console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
