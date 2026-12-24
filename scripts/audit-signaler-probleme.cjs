// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « SIGNALER UN PROBLÈME » : capture, copie chez soi, e-mail à l'éditeur (21 déc., lot emails-signaler)
//        node scripts/audit-signaler-probleme.cjs [--prouve]
//        AUDIT_RACINE=<arbre> node scripts/audit-signaler-probleme.cjs   (juger un autre arbre, ex. celui d'avant)
// Récit : docs/passation/2026-12-21-emails-signaler.md.
// ════════════════════════════════════════════════════════════════════════════
//   S1 la capture : une image JPEG/PNG en data URL, bornée (`CAPTURE_MAX`) ; tout le reste (SVG, lien, script,
//      trop lourde) devient `null` — jamais rangé, jamais envoyé ;
//   S2 ce qui part ne porte ni jeton, ni cookie, ni clé : des champs glissés dans le corps (access_token, cookie,
//      Authorization, cle) ne survivent pas à `normaliserSignalement`, et un jeton écrit DANS le message est masqué,
//      dans la ligne rangée comme dans l'e-mail ;
//   S3 une COPIE dans SES données (`app_data`, owner = celui qui signale, id `mon_<id>`), et l'e-mail appelé UNE fois par
//      id rangé ; base qui refuse ⇒ ni copie, ni e-mail, « pas envoyé » ;
//   S4 SMTP pas configuré ⇒ « non-configure », AUCUN envoi tenté, le signalement reste rangé (ok:true) ; configuré ⇒
//      un envoi, au destinataire de l'installation (jamais une adresse du corps), capture en pièce jointe ;
//   S5 10 par jour et par compte ⇒ 429 « jour » (raison du train, securite-rls-22dec), rien rangé, rien envoyé ; les signalements d'un AUTRE compte
//      ne comptent pas ;
//   S6 la capture dans le navigateur : la feuille « Signaler », tout ce qui est marqué sensible (pseudos, comptes,
//      mots de passe), les iframes et ce qui est hors de la fenêtre ne sont PAS copiés ; une image trop lourde n'est
//      jamais rendue ;
//   S7 le branchement : la route passe le mailer, l'app dit l'offre et l'état de l'extension ; la case de la capture est
//      DÉCOCHÉE par défaut (règle du 8 nov. : le plan schématique part), la capture n'est prise qu'une fois cochée.
// Données inventées (le dépôt est public). Aucun e-mail réel : l'envoi SMTP est remplacé par un espion.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
if (process.argv.includes('--prouve')) {
  const { prouver } = require('./_mutations-audit.cjs');
  prouver(__filename, path.join(__dirname, '..'), {
    'capture sans borne': [['api/_lib/signalement.js', "typeof v === 'string' && v.length <= CAPTURE_MAX &&", "typeof v === 'string' &&"]],
    'pas de copie chez soi': [['api/_lib/signalement.js', 'const copie = await ecrireCopie({ env, fetcher, uid: utilisateur.id, id, data, t: maintenant });', 'const copie = false;']],
    'e-mail deux fois': [['api/_lib/signalement.js', "if (mailer) { try { mail = await mailer(", "if (mailer) { try { await mailer({ id, s: { ...s, de: String(utilisateur.id), at }, proprio }); mail = await mailer("]],
    'SMTP pas regardé': [['api/_lib/signalement-mail.js', "if (!cfg.pret) return 'non-configure';", '']],
    'pas de limite du jour': [['api/_lib/signalement.js', 'duJour.length >= SIGNALEMENTS_PAR_JOUR', 'duJour.length >= 1000']],
    'pseudos copiés dans l’image': [['src/signalementCapture.js', '!estFeuilleSignaler(n) && !estSensible(n) &&', '!estFeuilleSignaler(n) &&']],
    'hors de la fenêtre copié': [['src/signalementCapture.js', " && !horsDeVue(n, l, h),", ',']],
    'mailer pas branché': [['api/compte.js', 'mailer: mailerSignalement()', 'mailer: null']],
    'capture cochée par défaut': [['src/composants/SignalerProbleme.jsx', 'const [joindre, setJoindre] = React.useState(false);', 'const [joindre, setJoindre] = React.useState(true);']],
    'capture prise sans la case': [['src/composants/SignalerProbleme.jsx', 'if (!joindre || captureDemandee.current) return;', 'if (captureDemandee.current) return;']],
    'capture envoyée décochée': [['src/composants/SignalerProbleme.jsx', 'capture: joindre && capture ? capture : null', 'capture: capture || null']],
  });
  return;
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };
const { sansCommentaires } = require('./_mutations-audit.cjs');
const lireSrc = (f) => { try { return sansCommentaires(fs.readFileSync(path.join(R, f), 'utf8')); } catch (_) { return ''; } };

const PROPRIO = '99999999-9999-4999-8999-999999999999', A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const JPEG = 'data:image/jpeg;base64,' + Buffer.alloc(900, 7).toString('base64');
const ENV = { SUPABASE_SERVICE_KEY: 'sb_secret_audit', VRM_OWNER_UID: PROPRIO };
const SMTP = { ...ENV, RELANCES_SMTP_HOTE: 'smtp.exemple.test', RELANCES_SMTP_PORT: '465', RELANCES_SMTP_UTILISATEUR: 'u', RELANCES_SMTP_MOT_DE_PASSE: 'p', RELANCES_EXPEDITEUR: 'vrm@exemple.test', SIGNALEMENTS_EMAIL: 'editeur@exemple.test' };

// Une fausse base PostgREST : POST « ignore-duplicates » sur (owner,id), GET avec `owner=eq.` et `id=like.` (le `*` de PostgREST).
function fausseBase({ refuse = false } = {}) {
  const base = [];
  const fetcher = async (u, o = {}) => {
    u = String(u);
    if (refuse) return new Response('{}', { status: 500 });
    if (o.method === 'POST' && /app_data/.test(u)) {
      const l = JSON.parse(o.body);
      const nouv = l.filter((x) => !base.some((y) => y.id === x.id && y.owner === x.owner));
      base.push(...nouv.map((x) => JSON.parse(JSON.stringify(x))));
      return new Response(JSON.stringify(/return=minimal/.test((o.headers || {}).Prefer || '') ? [] : nouv), { status: 201 });
    }
    if (/app_data/.test(u)) {
      const q = new URL(u).searchParams;
      const own = (q.get('owner') || '').replace(/^eq\./, '');
      const like = (q.get('id') || '').replace(/^like\./, '');
      const re = like ? new RegExp('^' + like.split('*').map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$') : null;
      return new Response(JSON.stringify(base.filter((x) => (!own || x.owner === own) && (!re || re.test(x.id))).map((x) => ({ id: x.id }))), { status: 200 });
    }
    return new Response('[]', { status: 200 });
  };
  return { base, fetcher };
}

(async () => {
  const lib = await import('file://' + path.join(R, 'api', '_lib', 'signalement.js'));
  let libMail = null; try { libMail = await import('file://' + path.join(R, 'api', '_lib', 'signalement-mail.js')); } catch (_) {}
  const corps = { texte: 'La liste des ventes reste vide', ecran: 'cat_ventes', version: '1', navigateur: 'chrome' };

  await essaie('S1', async () => {
    const v = lib.captureValide;
    dit(typeof v === 'function' && v(JPEG) === JPEG && v('data:image/png;base64,' + 'A'.repeat(400)) !== null, 'S1 · une capture JPEG ou PNG en data URL est gardée');
    const refus = ['data:image/svg+xml;base64,' + 'A'.repeat(400), 'javascript:alert(1)' + 'A'.repeat(400), 'https://exemple.test/i.jpg' + 'A'.repeat(400), 'data:image/jpeg;base64,' + 'A'.repeat(700000), 'data:image/jpeg;base64,AAAA', 42, null];
    dit(typeof v === 'function' && refus.every((x) => v(x) === null), '  SVG, lien, script, trop lourde, trop courte : `null`');
    const s = lib.normaliserSignalement({ ...corps, capture: 'data:image/jpeg;base64,' + 'A'.repeat(700000) });
    dit(s && s.capture === null, '  une capture trop lourde n’est pas rangée', s && String(s.capture).slice(0, 30));
  });

  await essaie('S2', async () => {
    const pieges = { access_token: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhYmNkZWZnaGlqIn0.c2lnbmF0dXJl', cookie: 'sb-access-token=xyz123456', Authorization: 'Bearer abcdef123456', cle: 'sk_live_abcdefghijkl', refresh_token: 'rafraichir-123456', apiKey: 'cle-secrete-123456' };
    const s = lib.normaliserSignalement({ ...corps, texte: 'Ça plante, mon token=abcdef123456789 et Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhYmNkZWZnaGlqIn0.c2lnbmF0dXJl', ...pieges, capture: JPEG });
    const j = JSON.stringify(s);
    const fuites = ['eyJhbGci', 'sb-access-token', 'abcdef123456', 'sk_live', 'rafraichir-123456', 'cle-secrete'].filter((t) => j.includes(t));
    dit(s && !fuites.length && !Object.keys(s).some((k) => /token|cookie|authori|^cle$|apikey/i.test(k)), 'S2 · ni jeton, ni cookie, ni clé dans l’objet rangé (champs glissés ignorés, jeton du texte masqué)', fuites.join(', '));
    if (!libMail) { dit(false, '  l’e-mail : api/_lib/signalement-mail.js absent'); return; }
    const m = libMail.mailSignalement({ id: 'signalement_2026122109_aaaaaaaaaaaa_1', s: { ...s, de: A, at: '2026-12-21T09:00:00.000Z' } });
    const tout = m.sujet + m.texte + m.html;
    const f2 = ['eyJhbGci', 'sb-access-token', 'abcdef123456', 'sk_live', 'rafraichir-123456', 'cle-secrete', 'sb_secret'].filter((t) => tout.includes(t));
    dit(!f2.length && /\{jeton\}/.test(m.texte), '  ni jeton, ni cookie, ni clé dans l’e-mail (le jeton du message y arrive masqué)', f2.join(', '));
    dit(m.pieces.length === 1 && m.pieces[0].type === 'image/jpeg' && m.pieces[0].octets.length === 900, '  la capture part en pièce jointe (les octets de l’image, pas un lien)');
    const m2 = libMail.mailSignalement({ id: 'signalement_2026122109_aaaaaaaaaaaa_2', s: { ...s, capture: null, de: A, at: 'x' } });
    dit(m2.pieces.length === 0 && /Pas de capture jointe/.test(m2.texte), '  retirée : aucune pièce jointe, et l’e-mail le dit');
  });

  await essaie('S3', async () => {
    const { base, fetcher } = fausseBase();
    const appels = [];
    const mailer = async (x) => { appels.push(x.id); return 'envoye'; };
    const t = Date.parse('2026-12-21T09:10:00Z');
    const r1 = await lib.envoyerSignalement({ utilisateur: { id: A }, corps: { ...corps, capture: JPEG }, env: ENV, fetcher, maintenant: t, mailer });
    const r2 = await lib.envoyerSignalement({ utilisateur: { id: A }, corps, env: ENV, fetcher, maintenant: t + 60e3, mailer });
    const id1 = r1.corps && r1.corps.id, id2 = r2.corps && r2.corps.id;
    const copie1 = base.find((x) => x.id === 'mon_' + id1);
    dit(r1.code === 200 && copie1 && copie1.owner === A && copie1.data.copieDe === id1 && copie1.data.texte === corps.texte && copie1.data.capture === JPEG && r1.corps.copie === true,
      'S3 · une copie dans SES données (owner = celui qui signale, id mon_<id>, capture comprise)', JSON.stringify(copie1 && { owner: copie1.owner, id: copie1.id }));
    dit(base.filter((x) => x.owner === PROPRIO).length === 2 && base.filter((x) => x.owner === A).length === 2 && !base.some((x) => x.owner === B), '  la ligne de l’éditeur chez lui, la copie chez elle, rien ailleurs');
    dit(appels.length === 2 && appels[0] === id1 && appels[1] === id2 && r1.corps.mail === 'envoye', '  l’e-mail : appelé UNE fois par signalement rangé', JSON.stringify(appels));
    const refuse = fausseBase({ refuse: true }); const appels2 = [];
    const r3 = await lib.envoyerSignalement({ utilisateur: { id: A }, corps, env: ENV, fetcher: refuse.fetcher, maintenant: t, mailer: async (x) => { appels2.push(x); return 'envoye'; } });
    dit(r3.code === 503 && r3.corps.ok === false && appels2.length === 0, '  base qui refuse : « pas envoyé », ni copie ni e-mail');
    const ecrans = { ...lib.PHRASES_REFUS };
    dit(typeof ecrans['trop-jour'] === 'function' && /10/.test(ecrans['trop-jour']()), '  la phrase du refus « 10 par jour » existe');
  });

  await essaie('S4', async () => {
    if (!libMail) { dit(false, 'S4 · api/_lib/signalement-mail.js absent'); return; }
    const envois = [];
    const envoyer = async (x) => { envois.push(x); return { issue: 'envoye' }; };
    const adresse = async () => ({ etat: 'ok', email: 'proprio@exemple.test' });
    const sans = libMail.mailerSignalement({ env: ENV, envoyer, adresse });
    const { fetcher } = fausseBase();
    const r = await lib.envoyerSignalement({ utilisateur: { id: A }, corps: { ...corps, email: 'pirate@exemple.test' }, env: ENV, fetcher, maintenant: Date.parse('2026-12-21T10:00:00Z'), mailer: sans });
    dit(r.code === 200 && r.corps.ok === true && r.corps.mail === 'non-configure' && envois.length === 0, 'S4 · SMTP pas configuré : « non-configure », AUCUN envoi tenté, le signalement reste rangé', JSON.stringify(r.corps));
    const avec = libMail.mailerSignalement({ env: SMTP, envoyer, adresse });
    const r2 = await lib.envoyerSignalement({ utilisateur: { id: A }, corps: { ...corps, capture: JPEG, email: 'pirate@exemple.test' }, env: SMTP, fetcher, maintenant: Date.parse('2026-12-21T10:05:00Z'), mailer: avec });
    dit(r2.corps.mail === 'envoye' && envois.length === 1 && envois[0].a === 'editeur@exemple.test' && envois[0].pieces.length === 1, '  configuré : UN envoi, à SIGNALEMENTS_EMAIL, capture jointe', JSON.stringify(envois.map((e) => e.a)));
    const sansDest = libMail.mailerSignalement({ env: { ...SMTP, SIGNALEMENTS_EMAIL: '' }, envoyer, adresse });
    const x = await sansDest({ id: 'signalement_2026122110_aaaaaaaaaaaa_3', s: { ...lib.normaliserSignalement(corps), de: A, at: 'x' }, proprio: PROPRIO });
    dit(x === 'envoye' && envois[1].a === 'proprio@exemple.test' && !envois.some((e) => /pirate/.test(e.a)), '  sans SIGNALEMENTS_EMAIL : l’adresse du propriétaire de l’installation, jamais celle du corps');
    const inconnu = libMail.mailerSignalement({ env: { ...SMTP, SIGNALEMENTS_EMAIL: '' }, envoyer, adresse: async () => null });
    const n = envois.length;
    dit(await inconnu({ id: 'i', s: { ...lib.normaliserSignalement(corps), de: A, at: 'x' }, proprio: PROPRIO }) === 'destinataire-inconnu' && envois.length === n, '  destinataire pas su : « destinataire-inconnu », rien envoyé');
  });

  await essaie('S5', async () => {
    const { base, fetcher } = fausseBase();
    const appels = [];
    const mailer = async (x) => { appels.push(x.id); return 'non-configure'; };
    // 10 signalements de A aujourd'hui (2 par heure, de 1 h à 5 h), 3 de B.
    for (let h = 1; h <= 5; h++) for (let k = 1; k <= 2; k++) base.push({ owner: PROPRIO, id: lib.idSignalement(Date.parse(`2026-12-21T0${h}:00:00Z`), A, k), data: {} });
    for (let k = 1; k <= 3; k++) base.push({ owner: PROPRIO, id: lib.idSignalement(Date.parse('2026-12-21T06:00:00Z'), B, k), data: {} });
    const n0 = base.length;
    const r = await lib.envoyerSignalement({ utilisateur: { id: A }, corps, env: ENV, fetcher, maintenant: Date.parse('2026-12-21T08:00:00Z'), mailer });
    dit(r.code === 429 && r.corps.raison === 'jour' && base.length === n0 && appels.length === 0, 'S5 · le 11ᵉ du jour : 429 « jour », rien rangé, rien envoyé', JSON.stringify(r.corps));
    const rb = await lib.envoyerSignalement({ utilisateur: { id: B }, corps, env: ENV, fetcher, maintenant: Date.parse('2026-12-21T08:00:00Z'), mailer });
    dit(rb.code === 200 && rb.corps.ok === true, '  un AUTRE compte (3 aujourd’hui) passe : la borne est par compte');
    const rl = await lib.envoyerSignalement({ utilisateur: { id: A }, corps, env: ENV, fetcher, maintenant: Date.parse('2026-12-22T08:00:00Z'), mailer });
    dit(rl.code === 200, '  le lendemain, A repasse');
  });

  await essaie('S6', async () => {
    let cap = null; try { cap = await import('file://' + path.join(R, 'src', 'signalementCapture.js')); } catch (e) { dit(false, 'S6 · src/signalementCapture.js absent'); return; }
    globalThis.getComputedStyle = (n) => ({ backgroundColor: '#111', display: n && n._display || 'block' });
    const noeud = ({ classes = [], sel = false, tag = 'DIV', rect = { top: 10, bottom: 50, left: 0, right: 100 }, rects = 1, display, enfantSignaler = false } = {}) => ({
      nodeType: 1, tagName: tag, _display: display, classList: { contains: (c) => classes.includes(c) },
      matches: () => sel, querySelector: (q) => (enfantSignaler && /data-feuille-signaler/.test(q) ? {} : null),
      getBoundingClientRect: () => rect, getClientRects: () => ({ length: rects }),
    });
    let options = null;
    const toile = (n) => ({ width: 390, height: 844, getContext: () => ({ drawImage() {} }), toDataURL: () => 'data:image/jpeg;base64,' + 'A'.repeat(n) });
    const doc = { body: {}, createElement: () => toile(1200) };
    const win = { innerWidth: 390, innerHeight: 844, scrollX: 0, scrollY: 0, console: { info() {} } };
    const url = await cap.captureEcran({ doc, win, lib: { toCanvas: async (_n, o) => { options = o; return toile(1200); } } });
    const f = options && options.filter;
    dit(typeof url === 'string' && /^data:image\/jpeg;base64,/.test(url) && options.width === 390 && options.height === 844, 'S6 · la capture : une image JPEG de la taille de la fenêtre');
    dit(f && f(noeud()) === true, '  un élément visible ordinaire est copié');
    dit(f && f(noeud({ sel: true })) === false, '  un élément marqué sensible (pseudo, compte, mot de passe) n’est PAS copié');
    dit(f && f(noeud({ classes: ['vrm-fs-cadre'], enfantSignaler: true })) === false && f(noeud({ classes: ['vrm-fs-cadre'] })) === true, '  la feuille « Signaler » n’est pas dans l’image (une autre feuille ouverte, si)');
    dit(f && f(noeud({ tag: 'IFRAME' })) === false, '  une iframe n’est pas copiée');
    dit(f && f(noeud({ rect: { top: 2000, bottom: 2100, left: 0, right: 100 } })) === false && f(noeud({ rects: 0 })) === false && f(noeud({ rects: 0, display: 'contents' })) === true,
      '  hors de la fenêtre ou non rendu : pas copié (display:contents gardé)');
    const lourde = await cap.captureEcran({ doc: { body: {}, createElement: () => toile(700000) }, win, lib: { toCanvas: async () => toile(700000) } });
    dit(lourde === null, '  trop lourde même réduite : `null` (« pas prise »), jamais une image hors borne');
    const sel = String(cap.SELECTEUR_SENSIBLE || '');
    dit(/\.vrm-sensible/.test(sel) && /\[data-stream-type\]/.test(sel) && /password/.test(sel), '  le sélecteur sensible couvre .vrm-sensible, le mode stream et les mots de passe');
  });

  await essaie('S7', async () => {
    const compte = lireSrc('api/compte.js');
    dit(/envoyerSignalement\(\{[^\n]*mailer:\s*mailerSignalement\(\)/.test(compte), 'S7 · la route passe le mailer (le chemin SMTP existant) à envoyerSignalement');
    const app = lireSrc('src/App.jsx');
    const i = app.indexOf('contexteSignalement'), bloc = i >= 0 ? app.slice(i, i + 6000) : '';
    dit(/offre\s*:/.test(bloc) && /extEtat\s*:/.test(bloc), '  le contexte dit l’offre et l’état de l’extension');
    const ui = lireSrc('src/composants/SignalerProbleme.jsx');
    dit(/capture:\s*joindre\s*&&\s*capture\s*\?\s*capture\s*:\s*null/.test(ui) && /data-signaler-joindre/.test(ui) && /data-signaler-image/.test(ui), '  l’app : la capture montrée avant l’envoi, envoyée seulement cochée');
    // Règle du 8 nov. (« jamais de données personnelles ») : la case est DÉCOCHÉE par défaut (le plan schématique part),
    // et la capture réelle n'est même pas PRISE tant qu'elle ne l'a pas cochée.
    dit(/const \[joindre, setJoindre\] = React\.useState\(false\)/.test(ui), '  la case « Joindre la capture » est DÉCOCHÉE par défaut (règle du 8 nov.)');
    dit(/if \(!joindre\b[^)]*\) return;[\s\S]{0,240}capturer\(\)/.test(ui) && !/useEffect\(\(\) => \{[^}]*capturer\(\)[\s\S]{0,200}\}, \[\]\)/.test(ui), '  la capture n’est prise qu’une fois la case cochée (jamais à l’ouverture)');
    dit(/!\(joindre && capture\) \? <PlanEcran/.test(ui), '  décochée : le plan schématique est montré (et c’est lui qui part)');
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exitCode = ko ? 1 : 0;
})();
