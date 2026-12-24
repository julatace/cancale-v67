// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : PROPOSITIONS 251 · 252 · 255 · 259 · 264 · 268 · 271 (24 déc. 2026)
//        node scripts/audit-propositions-251.cjs [--mutation=<nom>]
// ═══════════════════════════════════════════════════════════════════════════
// Chaque règle est EXÉCUTÉE (§4.10), données inventées, fausse base à état, faux Web Push :
//   A. 271 — l'adresse mal tapée : une proposition seulement quand elle est SÛRE (une faute connue, ou un seul domaine connu
//      à 1-2 lettres) ; rien sur un domaine connu, ambigu ou en cours de frappe ; l'écran d'inscription la montre ;
//   B. 252 — le plafond du jour : au-delà de N sonneries, une notification qui peut attendre va dans la cloche (« attente »)
//      jusqu'au prochain matin ; l'urgent passe ; la vidange du jour ne sonne pas ; celle du lendemain 8 h, oui ;
//   C. 259 — notifications discrètes : ce qui part vers le téléphone ne dit que la sorte (ni montant, ni pseudo, ni titre,
//      ni photo) ; la cloche garde le texte entier ; éteint ⇒ le texte entier part ;
//   D. 264 — l'écran verrouillé : une notification lue dans la cloche ou échue est retirée, jamais une inconnue ; le serveur
//      envoie l'échéance, le service worker range n° et échéance ;
//   E. 268 — le stockage gardé : une demande par appareil, son toucher redemande ; « Tout va bien ? » le dit À SAVOIR (jamais
//      compté « à régler ») ;
//   F. 255 — de l'inscription au premier chiffre : médianes par étape, rien sous 5 comptes, propriétaire / mesure coupée /
//      comptes d'avant le 23 déc. écartés ; la route du propriétaire le rend ;
//   G. 251 — « Tes e-mails » : un e-mail FACULTATIF par jour (cycle, relances, semaine), les transactionnels et la
//      bienvenue passent toujours ; chaque aperçu existe dans les cinq langues.
// Mutations (chacune DOIT rendre l'audit rouge) :
//   sug-devine · plafond · vidange · discret · fermer-tout · stockage-compte · delai-seuil · mails-jour · cycle-plafond
const path = require('path');
const fs = require('fs');
const os = require('os');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const MUTS = {
    'sug-devine': ['src/suggestionEmail.js', "if (!meilleur || dMin < 1 || dMin > DISTANCE_MAX || ex) return null;", "if (!meilleur || dMin < 1 || dMin > DISTANCE_MAX) return null;"],
    plafond: ['api/_lib/journal-notifs.js', "  if (auPlafond) etat = 'attente';", "  if (false) etat = 'attente';"],
    vidange: ['api/_lib/journal-notifs.js', "    if (e === 'groupee' && plein) { gardees++; return x; }", "    if (false) { gardees++; return x; }"],
    discret: ['api/_lib/notif-discrete.js', "export const discretesActives = (prefs) => !!(prefs && typeof prefs === 'object' && prefs.discretes === true);", "export const discretesActives = () => false;"],
    'fermer-tout': ['src/notifsAFermer.js', "    if (lue || echue) out.push(n);", "    out.push(n);"],
    'stockage-compte': ['src/toutVaBienPoints.js', "x.type !== 'passu' && x.type !== 'stockage' &&", "x.type !== 'passu' &&"],
    'delai-seuil': ['src/premierResultat/delai.js', "  if (n < seuil) return { ok: true, assez: false, seuil, avant };", "  if (n < 1) return { ok: true, assez: false, seuil, avant };"],
    'mails-jour': ['api/_lib/mails-jour.js', "  if (x.jour === jour) return x.cle === k ? { permis: true } : { permis: false };", "  if (x.jour === jour && x.cle === k) return { permis: true };"],
    'cycle-plafond': ['api/_lib/cycle-mails.js', "  if (M.desinscription && !PLAFOND_EXEMPTS.has(type) && typeof deps.plafondJour === 'function') {", "  if (false) {"],
  };
  const m = MUTS[MUT];
  if (!m) { console.log('mutation inconnue : ' + MUT); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-p251-'));
  for (const d of ['api', 'src', 'public']) fs.cpSync(path.join(RACINE, d), path.join(dest, d), { recursive: true });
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
process.env.VRM_NOTIF_FENETRE = '0';

const webpush = require(path.join(RACINE, 'node_modules', 'web-push'));
const pushes = [];
webpush.setVapidDetails = () => {};
webpush.sendNotification = async (sub, body) => { pushes.push({ endpoint: sub.endpoint, ...JSON.parse(body) }); return { statusCode: 201 }; };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { ko++; console.log(`❌ ${m} — a levé : ${String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')}`); } };

// ── Fausse base à état (la forme de PostgREST que lisent push.js, journal-notifs.js et cas.js) ─────────────────────
const base = new Map();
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
  if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') return rep(true);
  if (u.pathname !== '/rest/v1/app_data') return rep([]);
  if (m === 'POST') {
    const rows = JSON.parse(opts.body || '[]');
    const sansEcraser = /ignore-duplicates/.test(prefer); const rendus = [];
    for (const r of rows) { const cle = `${r.owner || OWNER}|${r.id}`; if (base.has(cle) && (sansEcraser || !/merge-duplicates/.test(prefer))) { if (!sansEcraser) return rep({ code: '23505' }, 409); continue; } base.set(cle, r.data); rendus.push(r); }
    return /return=representation/.test(prefer) ? rep(rendus, 201) : new Response('', { status: 201 });
  }
  if (m === 'PATCH') {
    const corps = JSON.parse(opts.body || '{}');
    const touchees = filtrer(u);
    for (const [cle] of touchees) base.set(cle, corps.data);
    return /return=representation/.test(prefer) ? rep(touchees.map(([cle]) => ({ id: cle.split('|')[1], data: base.get(cle) }))) : new Response('', { status: 204 });
  }
  const sel = u.searchParams.get('select') || '';
  if (sel === 'owner' && u.searchParams.get('limit') === '1') return rep([]);
  const lignes = filtrer(u);
  if (sel.startsWith('data->')) { const k = sel.slice(6); return rep(lignes.map(([, d]) => ({ [k]: d && d[k] }))); }
  return rep(lignes.map(([cle, d]) => ({ owner: cle.split('|')[0], id: cle.split('|')[1], data: d })));
};
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
const imp = (f) => import('file://' + path.join(RACINE, f));
// Midi (Paris) d'un jour d'hiver fixe, puis le même jour plus tard, puis le lendemain 8 h.
const JOUR = '2026-12-28';
const aParis = (hhmm, jour = JOUR) => `${jour}T${String(Number(hhmm.slice(0, 2)) - 1).padStart(2, '0')}:${hhmm.slice(3)}:00Z`;   // hiver : UTC+1

(async () => {
  // ── A. 271 ─────────────────────────────────────────────────────────────────
  console.log('── A. 271 — l’adresse mal tapée');
  await essaie('A', async () => {
    const { suggestionEmail } = await imp('src/suggestionEmail.js');
    const cas = [
      ['julie@gmial.com', 'julie@gmail.com', 'deux lettres inversées'],
      ['a@gmail.fr', 'a@gmail.com', 'faute connue (gmail.fr n’existe pas)'],
      ['a@hotmial.fr', 'a@hotmail.fr', 'une lettre déplacée'],
      ['Julie.Martin@outlok.com', 'Julie.Martin@outlook.com', 'la partie avant @ n’est jamais touchée'],
      ['a@gmail.com', null, 'domaine connu : rien'],
      ['a@monentreprise.fr', null, 'domaine inconnu loin de tout : rien'],
      ['a@gma', null, 'en cours de frappe : rien'],
      ['a@hotmail.ft', null, 'deux domaines connus à égalité (hotmail.fr, hotmail.it) : rien, on ne devine pas'],
      ['a@@gmial.com', null, 'deux @ : rien'],
      ['', null, 'vide : rien'],
    ];
    for (const [e, att, quoi] of cas) { const v = suggestionEmail(e); dit(v === att, `« ${e} » → ${att === null ? 'rien' : att} (${quoi})`, String(v)); }
    const cx = sansCommentaires(lire('src/ecrans/Connexion.jsx'));
    dit(/suggestionEmail\(email\)/.test(cx) && /data-cx-suggestion-oui/.test(cx) && /setEmail\(sug\)/.test(cx), 'l’écran d’inscription la propose et SON toucher la pose');
    dit(/mode !== 'up' && mode !== 'reset'/.test(cx), 'seulement à l’inscription et au mot de passe oublié');
  });

  // ── B / C / D (serveur). Les vraies notifications. ─────────────────────────
  const libPush = await imp('api/_lib/push.js');
  const { contexteVendeur } = await imp('api/_lib/owner.js');
  const journalMod = await imp('api/_lib/journal-notifs.js');
  const envoyer = (p) => contexteVendeur.run({ owner: OWNER }, () => libPush.sendPushToAll(p));
  const vidanger = () => contexteVendeur.run({ owner: OWNER }, () => libPush.vidangerResume());
  const reset = (prefs) => {
    base.clear(); pushes.length = 0;
    if (typeof libPush.oublierPrefsVues === 'function') libPush.oublierPrefsVues();
    base.set(`${OWNER}|push_subs`, { subs: [{ endpoint: 'https://web.push.apple.com/iphone' }] });
    // Heures calmes coupées : ce banc juge le plafond, pas la nuit.
    base.set(`${OWNER}|push_prefs`, { calme: { actif: false }, ...(prefs || {}) });
  };
  const journal = () => base.get(`${OWNER}|push_journal`) || {};
  const vente = (i, extra = {}) => ({ cat: 'vente', title: `Vendu · Air Max ${i} · 120 €`, body: `Acheteur marie_${i} · Taille 42`, tag: `vendu-banc-${i}`, cle: `vendu-banc-${i}`, url: '/?tab=ventes', ...extra });

  console.log('\n── B. 252 — le plafond du jour');
  await essaie('B', async () => {
    reset({ plafondJour: 5 });
    for (let i = 0; i < 7; i++) { process.env.VRM_NOTIF_HORLOGE = aParis(`1${i}:00`); await envoyer(vente(i)); }
    const j = journal();
    const etats = (j.entrees || []).map((x) => x.etat);
    dit(pushes.length === 5, 'plafond 5 : cinq sonneries, pas une de plus', `${pushes.length} · ${etats.join(',')}`);
    dit(etats.filter((x) => x === 'attente').length === 2, 'les deux suivantes sont dans la cloche, « Dans le prochain résumé »');
    const fin = Date.parse(j.attenteJusqua || '');
    dit(Number.isFinite(fin) && fin === Date.parse(aParis('08:00', '2026-12-29')), 'leur résumé part le lendemain à 8 h (Paris)', String(j.attenteJusqua));
    process.env.VRM_NOTIF_HORLOGE = aParis('17:30');
    await envoyer(vente(8, { echeance: Date.parse(aParis('19:00')) }));
    const dern = pushes[pushes.length - 1] || {};
    dit(pushes.length === 6, 'une échéance dans moins de 24 h passe quand même (l’urgent n’attend jamais)', String(pushes.length));
    dit(dern.tag === 'vrm-resume' && (journal().entrees || []).every((x) => x.etat !== 'attente'), 'et emporte ce qui attendait (UNE sonnerie, pas trois)', `${dern.tag} · ${dern.title}`);
    // La vidange : le jour même, rien (même si une fenêtre était échue) ; le lendemain 8 h, UN résumé.
    reset({ plafondJour: 5 });
    for (let i = 0; i < 6; i++) { process.env.VRM_NOTIF_HORLOGE = aParis(`1${i}:00`); await envoyer(vente(i)); }
    base.set(`${OWNER}|push_journal`, { ...journal(), attenteJusqua: aParis('16:15') });
    process.env.VRM_NOTIF_HORLOGE = aParis('18:00');
    const v1 = await vidanger();
    if (process.env.AUDIT_DEBUG) console.log(JSON.stringify(journal()).slice(0, 1500));
    dit(pushes.length === 5 && (journal().entrees || []).filter((x) => x.etat === 'attente').length === 1, 'le passage de 18 h ne sonne pas : le plafond du jour est atteint', `${pushes.length} · ${JSON.stringify(v1)}`);
    dit(Date.parse(journal().attenteJusqua || '') === Date.parse(aParis('08:00', '2026-12-29')), 'et le résumé est reporté au lendemain matin', String(journal().attenteJusqua));
    process.env.VRM_NOTIF_HORLOGE = aParis('08:00', '2026-12-29');
    const v2 = await vidanger();
    const resume = pushes[pushes.length - 1] || {};
    dit(pushes.length === 6 && /Air Max 5/.test(`${resume.title} ${resume.body}`), 'le lendemain 8 h : ce qui attendait part', `${pushes.length} · ${JSON.stringify(v2)} · ${resume.title}`);
    // Par défaut : 8 ; « Sans » : aucun plafond.
    reset();
    for (let i = 0; i < 10; i++) { process.env.VRM_NOTIF_HORLOGE = aParis(`1${Math.floor(i / 6)}:${String((i % 6) * 10).padStart(2, '0')}`); await envoyer(vente(i)); }
    dit(pushes.length === 8, 'sans réglage : huit sonneries par jour au plus', String(pushes.length));
    reset({ plafondJour: 0 });
    for (let i = 0; i < 10; i++) { process.env.VRM_NOTIF_HORLOGE = aParis(`1${Math.floor(i / 6)}:${String((i % 6) * 10).padStart(2, '0')}`); await envoyer(vente(i)); }
    dit(pushes.length === 10, '« Sans » : chaque notification sonne', String(pushes.length));
    const g = await imp('api/_lib/notif-groupe.js');
    dit(g.plafondJour({ plafondJour: 12 }) === 12 && g.plafondJour({ plafondJour: 7 }) === 8 && g.plafondJour({ plafondJour: 0 }) === 0, 'le réglage n’accepte que 5 · 8 · 12 · sans (sinon le défaut)');
    const rg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
    dit(/plafondJour: Number\(v\)/.test(rg) && /data-np-plafond-choix/.test(rg), 'Réglages → Notifications écrit `push_prefs.plafondJour`');
  });

  console.log('\n── C. 259 — notifications discrètes');
  await essaie('C', async () => {
    process.env.VRM_NOTIF_HORLOGE = aParis('12:00');
    reset({ discretes: true });
    await envoyer(vente(1, { photo: { url: 'https://images1.vinted.net/t/abcdefghij/f800/1.jpeg', preuve: 'meme-email' } }));
    const p = pushes[0] || {};
    dit(pushes.length === 1, 'la notification part', String(pushes.length));
    dit(p.title === 'Nouvelle vente' && /Ouvre VRM/.test(String(p.body)), 'l’écran verrouillé dit la sorte seulement', `${p.title} · ${p.body}`);
    dit(!/120|€|marie|Air Max|42/.test(`${p.title} ${p.body}`) && !p.image, 'ni montant, ni pseudo, ni titre, ni photo');
    dit(p.url === '/?tab=ventes' || /tab=ventes/.test(String(p.url)), 'le toucher ouvre toujours la vente', String(p.url));
    const e = (journal().entrees || [])[0] || {};
    dit(/120/.test(String(e.titre)) || /marie/.test(String(e.texte)), 'la cloche (dans l’app) garde le texte entier', `${e.titre} · ${e.texte}`);
    reset({ discretes: true });
    await envoyer({ cat: 'offre', title: 'Offre de 80 € · Jordan 4', body: 'de lucas_33', tag: 'offer-banc-1', cle: 'offer-banc-1', url: '/?tab=messages' });
    dit((pushes[0] || {}).title === 'Nouvelle offre', 'une offre : « Nouvelle offre »', String((pushes[0] || {}).title));
    reset();
    await envoyer(vente(2));
    dit(/120/.test(String((pushes[0] || {}).title) + String((pushes[0] || {}).body)), 'éteint (défaut) : le texte entier part', `${(pushes[0] || {}).title}`);
    const rg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
    dit(/suite\.discretes = true/.test(rg) && /data-np-discretes/.test(rg), 'Réglages → Notifications pose `push_prefs.discretes`');
  });

  console.log('\n── D. 264 — l’écran verrouillé sans ce qui est réglé');
  await essaie('D', async () => {
    const { aFermer } = await imp('src/notifsAFermer.js');
    const T = Date.parse('2026-12-28T12:00:00Z');
    const n = (data) => ({ data });
    const liste = [n({ seq: 3 }), n({ seq: 9 }), n({ seq: 12, ech: T - 1000 }), n({ ech: T + 3600e3 }), n({}), n({ seq: 15, ech: T + 1 })];
    const f = aFermer(liste, { lu: { luJusqua: 5, lus: [15] }, maintenant: T });
    dit(f.includes(liste[0]) && f.includes(liste[5]), 'lue dans la cloche (jusqu’à 5, ou touchée une à une) ⇒ retirée');
    dit(f.includes(liste[2]), 'échéance passée ⇒ retirée');
    dit(!f.includes(liste[1]) && !f.includes(liste[3]) && !f.includes(liste[4]), 'non lue, à venir ou inconnue ⇒ gardée (« pas su » ne vaut pas « réglé »)');
    const f2 = aFermer(liste, { lu: null, maintenant: T });
    dit(f2.length === 1 && f2[0] === liste[2], '« lu » pas su : seules les échéances passées sont retirées');
    process.env.VRM_NOTIF_HORLOGE = aParis('12:00');
    reset();
    await envoyer({ cat: 'poster', title: 'Colis à poster', body: 'Avant demain', tag: 'label_banc_1', cle: 'label_banc_1', url: '/?tab=colis', echeance: Date.parse(aParis('20:00')) });
    const p = pushes[0] || {};
    dit(p.ech === Date.parse(aParis('20:00')) && Number.isSafeInteger(p.notif), 'le serveur envoie l’échéance et le n° de la cloche', `${p.ech} · ${p.notif}`);
    const sw = lire('public/sw.js');
    dit(/\{ seq: data\.notif \}/.test(sw) && /\{ ech: data\.ech \}/.test(sw), 'le service worker les range dans la notification');
    const app = sansCommentaires(lire('src/App.jsx'));
    dit(/fermerNotifsReglees\(lireLuNotifs\)/.test(app), 'l’app ouverte les retire (ouverture, retour, entrée lue)');
  });

  console.log('\n── E. 268 — le stockage gardé');
  await essaie('E', async () => {
    const S = await imp('src/stockagePersistant.js');
    dit(S.etatDe({ api: false }) === 'absent' && S.etatDe({ persiste: true }) === 'oui' && S.etatDe({ persiste: false }) === 'non' && S.etatDe({}) === null, 'trois états et « pas su »');
    let appels = 0, persiste = false;
    Object.defineProperty(globalThis, 'navigator', { value: { storage: { persisted: async () => persiste, persist: async () => { appels++; return false; } } }, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'window', { value: { localStorage: null, dispatchEvent: () => {} }, configurable: true, writable: true });
    const memo = new Map(); const st = { getItem: (k) => memo.get(k) || null, setItem: (k, v) => memo.set(k, v) };
    const e1 = await S.demanderPersistance({ stockage: st });
    const e2 = await S.demanderPersistance({ stockage: st });
    dit(e1 === 'non' && e2 === 'non' && appels === 1, 'une seule demande par appareil (jamais une question récurrente)', `${e1} ${e2} ${appels}`);
    await S.demanderPersistance({ stockage: st, forcer: true });
    dit(appels === 2, 'SON toucher « Redemander » redemande', String(appels));
    persiste = true;
    const e3 = await S.demanderPersistance({ stockage: st, forcer: true });
    dit(e3 === 'oui' && appels === 2, 'déjà gardé : rien n’est demandé', `${e3} ${appels}`);
    const P = await imp('src/toutVaBienPoints.js');
    const sans = P.pointsEcran({});
    const avec = P.pointsEcran({ stockage: S.pointStockage('non', { installee: false }) });
    const pt = avec.points.find((x) => x.type === 'stockage');
    dit(!!pt && pt.ton === 'neutre' && pt.geste === 'installer', '« Tout va bien ? » le dit, à savoir, avec le geste qui aide');
    dit(avec.n === sans.n && avec.etat === sans.etat, 'jamais compté « à régler » (aucun reproche)', `${avec.n}/${sans.n} ${avec.etat}`);
    dit(S.pointStockage('oui') === null && S.pointStockage(null) === null && S.pointStockage('absent') === null, 'gardé, pas su ou absent : aucune rangée');
    dit(P.gestePoint(pt).code === 'stockage', 'la rangée redemande au navigateur');
    delete globalThis.window;
  });

  console.log('\n── F. 255 — de l’inscription au premier chiffre');
  await essaie('F', async () => {
    const { delaisPremierResultat, SEUIL_DELAI } = await imp('src/premierResultat/delai.js');
    const t0 = Date.parse('2026-12-23T10:00:00Z');
    const id = (i) => `aaaaaaaa-0000-0000-0000-${String(i).padStart(12, '0')}`;
    const PROPRIO = id(99);
    const comptes = [], parcours = [];
    const min = [3, 8, 12, 40, 200, null];
    min.forEach((m, i) => {
      const cree = t0 + i * 3600e3;
      comptes.push({ id: id(i), cree });
      parcours.push({ owner: id(i), f: { extension: new Date(cree + 60e3).toISOString(), ...(m != null ? { dressing: new Date(cree + m * 60e3).toISOString() } : {}) } });
    });
    comptes.push({ id: PROPRIO, cree: t0 }); parcours.push({ owner: PROPRIO, f: { dressing: new Date(t0 + 60e3).toISOString() } });
    comptes.push({ id: id(50), cree: t0 }); parcours.push({ owner: id(50), f: { dressing: new Date(t0 + 999 * 60e3).toISOString() } });
    comptes.push({ id: id(60), cree: Date.parse('2026-11-01T10:00:00Z') }); parcours.push({ owner: id(60), f: { dressing: '2026-12-24T10:00:00Z' } });
    const r = delaisPremierResultat({ comptes, parcours, coupes: new Set([id(50)]), proprio: PROPRIO });
    const d = r.etapes && r.etapes.find((x) => x.etape === 'dressing');
    dit(r.ok && r.assez && r.n === 6, 'six comptes mesurés (propriétaire, mesure coupée, compte d’avant le 23 déc. écartés)', JSON.stringify({ n: r.n, avant: r.avant }));
    dit(d && d.atteinte === 5 && d.mediane === 12, 'premier chiffre : cinq l’ont vu, médiane 12 min', JSON.stringify(d));
    dit(d && d.tranches && d.tranches['5'] === 1 && d.tranches['15'] === 2 && d.tranches['60'] === 1 && d.tranches['1440'] === 1, 'la répartition par tranches', JSON.stringify(d && d.tranches));
    dit(r.arrets && r.arrets.dressing === 1 && r.arrets.numeros === 5, 'où ils s’arrêtent : un avant le premier chiffre, cinq avant les numéros', JSON.stringify(r.arrets));
    dit(r.avant === 1, 'le compte d’avant le 23 déc. est dit « pas mesuré »');
    const peu = delaisPremierResultat({ comptes: comptes.slice(0, SEUIL_DELAI - 1), parcours, proprio: PROPRIO });
    dit(peu.ok && peu.assez === false && !peu.etapes, 'moins de 5 comptes : rien (anonymat)', JSON.stringify(peu));
    dit(delaisPremierResultat({ comptes: null, parcours }).ok === false, 'lecture ratée ⇒ « pas su », jamais 0');
    const route = sansCommentaires(lire('api/_lib/parcours-comptes.js'));
    dit(/corps\.premierResultat = /.test(route) && /vrm_parcours&select=owner,f:data->faits/.test(route), 'la route du propriétaire le calcule (projection scalaire, jamais `data` entier)');
    const ui = sansCommentaires(lire('src/parcoursNouveau/NouveauxComptes.jsx'));
    dit(/<PremierResultatDelai d=\{x\.premierResultat\}/.test(ui), 'l’admin (Nouveaux comptes) le montre');
  });

  console.log('\n── G. 251 — « Tes e-mails » : un facultatif par jour');
  await essaie('G', async () => {
    const MJ = await imp('api/_lib/mails-jour.js');
    const t = Date.parse('2026-12-28T08:00:00Z');
    const a = MJ.decisionJour(null, { cle: 'semaine-x', maintenant: t });
    dit(a.permis && a.data && a.data.jour === '2026-12-28', 'premier facultatif du jour : permis et noté');
    dit(MJ.decisionJour(a.data, { cle: 'semaine-x', maintenant: t + 3600e3 }).permis === true, 'le même e-mail rejoué : permis (jamais bloqué par lui-même)');
    dit(MJ.decisionJour(a.data, { cle: 'mois-2026-11', maintenant: t + 3600e3 }).permis === false, 'un autre facultatif le même jour : refusé');
    dit(MJ.decisionJour(a.data, { cle: 'mois-2026-11', maintenant: t + 24 * 3600e3 }).permis === true, 'le lendemain : permis');
    // La vraie réservation (comparer-et-échanger) contre la fausse base.
    base.clear();
    const r1 = await MJ.reserverMailDuJour(OWNER, 'relance-j3', { maintenant: t });
    const r2 = await MJ.reserverMailDuJour(OWNER, 'ins-j7', { maintenant: t + 60e3 });
    const r3 = await MJ.reserverMailDuJour(OWNER, 'relance-j3', { maintenant: t + 120e3 });
    dit(r1 === true && r2 === false && r3 === true, 'la place du jour se réserve dans la base', `${r1} ${r2} ${r3}`);
    // Le cycle : deux facultatifs le même jour ⇒ un seul part ; un transactionnel et la bienvenue passent toujours.
    const C = await imp('api/_lib/cycle-mails.js');
    base.clear();
    const envoyes = [];
    const deps = {
      cfg: { pret: true }, service: 'banc-cle-service',
      lireChoix: async () => ({}), adresse: async () => ({ etat: 'ok', email: 'banc@banc.test', langue: 'fr' }),
      reserver: async () => ({ reserve: true }), conclure: async () => true,
      envoyer: async (m) => { envoyes.push(m.sujet); return { issue: 'envoye' }; },
      plafondJour: (owner, cle, maintenant) => MJ.reserverMailDuJour(owner, cle, { maintenant }),
    };
    const i1 = await C.envoyerCycle({ owner: OWNER, type: 'essai-fini-j10', cle: 'f10:1', maintenant: t, deps });
    const i2 = await C.envoyerCycle({ owner: OWNER, type: 'parti-j30', cle: 'p30:1', maintenant: t + 60e3, deps });
    const i3 = await C.envoyerCycle({ owner: OWNER, type: 'essai-fini', cle: 'f0:1', maintenant: t + 120e3, deps });
    const i4 = await C.envoyerCycle({ owner: OWNER, type: 'bvn-j0', cle: 'b0:1', maintenant: t + 180e3, deps });
    dit(i1 === 'envoye' && /plafond du jour/.test(String(i2)), 'deux relances facultatives le même jour : la seconde attend demain', `${i1} · ${i2}`);
    dit(i3 === 'envoye' && i4 === 'envoye', 'un e-mail transactionnel et la bienvenue passent toujours', `${i3} · ${i4}`);
    const i5 = await C.envoyerCycle({ owner: OWNER, type: 'parti-j30', cle: 'p30:1', maintenant: t + 24 * 3600e3, deps });
    dit(i5 === 'envoye', 'le lendemain, la relance attendue part', String(i5));
    const i6 = await C.envoyerCycle({ owner: OWNER, type: 'parti-j30', cle: 'p30:2', maintenant: t + 48 * 3600e3, deps: { ...deps, plafondJour: async () => null } });
    dit(/pas su/.test(String(i6)), 'place du jour pas sue ⇒ rien ne part', String(i6));
    // « Ta semaine » : le plafond refuse ⇒ rien n'est réservé, rien ne part.
    const SM = await imp('api/_lib/bilan-semaine-mail.js');
    let reserve = 0, parti = 0;
    const r = await SM.semaineVendeur({ owner: OWNER, maintenant: Date.parse('2026-12-28T07:00:00Z'), compteur: { reste: 5 }, config: { pret: true }, service: 'banc-cle-service',
      lireChoix: async () => ({ actif: true }), lireEnvois: async () => ({}), ecrireEnvois: async () => true, reserver: async () => { reserve++; return true; },
      lireDonnees: async () => ({ comptes: [{ id: 1 }], ventes: [] }), lirePub: async () => null, lireMain: async () => ({}), adresse: async () => ({ etat: 'ok', email: 'b@b.test', langue: 'fr' }),
      envoyer: async () => { parti++; return { issue: 'envoye' }; }, plafondJour: async () => false });
    dit(reserve === 0 && parti === 0 && (/plafond du jour/.test(String(r)) || /aucun|rien à dire/.test(String(r))), '« Ta semaine » refusée par le plafond : rien réservé, rien parti', String(typeof r === 'string' ? r : JSON.stringify(r)));
    const src = sansCommentaires(lire('api/_lib/bilan-semaine-mail.js')) + sansCommentaires(lire('api/_lib/bilan-mois.js'));
    dit((src.match(/const pj = await plafondJour\(/g) || []).length === 2, 'le résumé du mois et la semaine passent par la même place du jour');
    const sr = sansCommentaires(lire('api/ship-reminders.js'));
    dit((sr.match(/plafondJour: \(cle\) => reserverMailDuJour\(owner, cle/g) || []).length === 2, 'le cron du matin leur donne la vraie réservation');
    const re = sansCommentaires(lire('api/_lib/relances-essai.js'));
    dit(/if \(etape !== 'j1'\)/.test(re) && /plafondJour\(owner, `relance-\$\{etape\}`/.test(re), 'les conseils d’essai (j3, j6) aussi ; la bienvenue (j1) passe');
    // L'écran : chaque aperçu existe dans les cinq langues.
    const { SORTES_EMAILS, sujetDe } = await imp('src/emails/sortesEmails.js');
    const { tm, TEXTES_MAIL } = await imp('api/_lib/mail-textes.js');
    for (const s of SORTES_EMAILS.filter((x) => x.sujet)) {
      const toutes = ['fr', 'en', 'es', 'it', 'de'].every((l) => TEXTES_MAIL[l] && TEXTES_MAIL[l][s.sujet]);
      const fr = sujetDe(s, tm, 'fr', t);
      dit(toutes && fr && !/\{\w+\}/.test(fr), `« ${s.id} » : l’aperçu est le vrai sujet, dans les cinq langues`, fr);
    }
    dit(SORTES_EMAILS.filter((x) => x.groupe === 'choix').map((x) => x.reglage).join(',') === 'mois,semaine,conseils', 'les trois e-mails au choix ont leur interrupteur de toujours');
    const rg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
    dit(/data-np-tes-mails/.test(rg) && /<FeuilleChoixEmails /.test(rg), 'Réglages → « Par e-mail » ouvre « Tes e-mails »');
  });

  console.log(`\n${ko ? '❌' : '✅'} ${ok} vérifications vertes, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})();
