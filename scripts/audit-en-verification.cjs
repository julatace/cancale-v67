#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « EN VÉRIFICATION PAR VINTED » ET LES BROUILLONS (23 déc., ext. 5.786)
//
//  Julien (23 déc.) : « il faut également que tu mettes vérification si un article est en vérification sur Vinted […]
//  ce n'est pas la même chose que masqué » ; « en vérification, on ne peut pas démasquer » ; « lis bien les brouillons […]
//  supprimer un brouillon, publier un brouillon ».
//
//  On EXÉCUTE le vrai code (le vrai `background.js` dans un vm, `_fond-vm.cjs` ; les blocs d'App.jsx), sur des annonces
//  INVENTÉES à la forme mesurée (dressing allégé : `is_hidden`, `is_draft`, `is_closed`… + les deux champs non allégés
//  `is_processing`, `item_alert_type`) — le dépôt est public :
//   A. LA RÈGLE (<verification-regle>) : un seul texte, src/verificationVinted.js = App.jsx = background.js = la copie
//      serveur ; quatre états DISTINCTS (masquée seule · en vérification seule · brouillon · en ligne) ; « pas su » (champs
//      absents) n'est jamais « en vérification » ; jamais déduit de `is_hidden`.
//   B. L'ALLÈGEMENT garde `is_processing` et `item_alert_type` (le type d'une alerte en objet aussi).
//   C. « EN LIGNE » : une annonce en vérification n'est pas en ligne (ni dans les totaux) mais reste PRÉSENTE (masquées).
//   D. PUBLICATION : relue en vérification ⇒ « verification », jamais « en-ligne » ; la phrase « Publiée — en vérification
//      par Vinted » ; la commande à distance rend « fait » + `en-verification`.
//   E. DÉMASQUER : refusé sur une annonce en vérification (rien ne part, dit) ; la règle « vendue ailleurs » ne la démasque pas.
//   F. SUPPRIMER UN BROUILLON : seulement un brouillon de CE compte (dressing relu), sur SA confirmation, la requête mesurée
//      (DELETE, sans corps), une fois (idempotent), jamais une annonce en ligne ; l'autre compte ⇒ refusé et dit.
//  Usage : node scripts/audit-en-verification.cjs [--recopie] [--mutation nom] [--src chemin/background.js]
// ════════════════════════════════════════════════════════════════════════════
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const racine = path.join(__dirname, '..');
const P = { mod: path.join(racine, 'src/verificationVinted.js'), app: path.join(racine, 'src/App.jsx'), api: path.join(racine, 'api/_lib/enligne-regle.js'),
  bg: (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : path.join(racine, 'vinted-sync-extension/background.js'); })() };
const OUV = '// <verification-regle>', FER = '// </verification-regle>';
const bloc = (t) => { const a = t.indexOf(OUV), b = t.indexOf(FER); return a < 0 || b < a ? null : t.slice(a, b + FER.length); };

if (process.argv.includes('--recopie')) {
  const ref = bloc(fs.readFileSync(P.mod, 'utf8'));
  for (const f of [P.app, P.bg]) { const t = fs.readFileSync(f, 'utf8'); const b = bloc(t); if (!b) throw new Error('bloc absent : ' + f); fs.writeFileSync(f, t.replace(b, ref)); console.log('recopié dans', path.relative(racine, f)); }
  console.log('puis : node scripts/recopie-enligne-serveur.cjs');
  process.exit(0);
}

// ── RÉAFFAIBLIR UNE RÈGLE (§6.1) : le contrôle correspondant doit passer au rouge ──
const MUTATIONS = {
  // l'extension ne lirait plus `is_processing` / l'alerte (et divergerait de l'app)
  'verif-ignoree': [['bg', `  if (it.is_processing === true || alerteVerifLue(it)) return true;`, `  if (false) return true;`]],
  // « en vérification » serait déduit de `is_hidden` (masquée = vérifiée)
  'verif-de-masquee': [['bg', `  if (it.is_processing === true || alerteVerifLue(it)) return true;`, `  if (it.is_processing === true || alerteVerifLue(it) || it.is_hidden === true) return true;`]],
  // une annonce en vérification compterait « en ligne »
  'ouverte-verif': [['bg', `!it.is_draft && enVerificationLue(it) !== true); }`, `!it.is_draft); }`], ['app', `!it.is_draft && enVerificationLue(it) !== true); }`, `!it.is_draft); }`]],
  // l'allègement jetterait les deux champs
  'champs-jetes': [['bg', `  'is_processing','item_alert_type'];`, `  ];`]],
  // la relecture par identifiant dirait « en ligne » dès que ce n'est pas un brouillon (l'ancien code)
  'parid-en-ligne': [['bg', `    return e === 'enligne' ? 'en-ligne' : e === 'brouillon' || e === 'verification' || e === 'masquee' ? e : null;`, `    return it.is_draft ? 'brouillon' : 'en-ligne';`]],
  // la commande à distance dirait « fait » sans dire « en vérification »
  'dist-muet': [['bg', `  if (r.accepte === true && r.etape === 'verification') return`, `  if (false) return`]],
  // « Afficher » partirait sur une annonce en vérification
  'demasquer-verif': [['bg', `  if (ids.some((id) => etatAnnonceLue(d.parId[id]) === 'verification')) return`, `  if (false) return`]],
  // la règle « vendue ailleurs » démasquerait une annonce en vérification
  'ailleurs-demasque': [['bg', `      if (!demasquableLue(it)) continue;   // 5.748 : en vérification par Vinted ⇒ jamais démasquée\n`, ``]],
  // deux touchers = deux suppressions du même brouillon
  'brouillon-double': [['bg', `    if (faits[id]) return { accepte: true, etape: 'fait', deja: true, id,`, `    if (false) return { accepte: true, etape: 'fait', deja: true, id,`]],
  // « Supprimer le brouillon » supprimerait une annonce en ligne
  'brouillon-annonce': [['bg', `  if (!it.is_draft && msg.brouillon === true) return`, `  if (false) return`]],
  // la suppression d'un brouillon partirait avec un corps (ou en POST)
  'brouillon-post': [['bg', `function methodeRepub(adresse) { return ECRITURE_SUPPR_BROUILLON.test(String(adresse || '')) ? 'DELETE' : 'POST'; }`, `function methodeRepub(adresse) { return 'POST'; }`]],
};
const mut = (() => { const i = process.argv.indexOf('--mutation'); return i > 0 ? process.argv[i + 1] : null; })();
if (mut && !MUTATIONS[mut]) { console.log('mutation inconnue :', mut, '— connues :', Object.keys(MUTATIONS).join(', ')); process.exit(2); }
const T = { mod: fs.readFileSync(P.mod, 'utf8'), app: fs.readFileSync(P.app, 'utf8'), api: fs.readFileSync(P.api, 'utf8'), bg: fs.readFileSync(P.bg, 'utf8') };
if (mut) for (const [f, a, b] of MUTATIONS[mut]) { if (!T[f].includes(a)) { console.log(`mutation ${mut} : motif absent de ${f}`); process.exit(2); } T[f] = T[f].split(a).join(b); }
const bgTmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'enverif-')), 'background.js');
fs.writeFileSync(bgTmp, T.bg);

let verts = 0, rouges = 0;
const dit = (ok, quoi, plus = '') => { if (ok) verts++; else rouges++; console.log(`  ${ok ? '✅' : '❌'} ${quoi}${ok || !plus ? '' : ' — ' + String(plus).slice(0, 300)}`); };
const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + (e && e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); } };

// Des annonces INVENTÉES, à la forme mesurée.
const BASE = { title: 'Article inventé', price: { amount: '40.0', currency_code: 'EUR' }, is_closed: false, item_closing_action: null, is_reserved: false, promoted: false, can_push_up: false, status: 'Très bon état' };
const ITEMS = {
  masquee: { ...BASE, id: 9100000001, is_hidden: true, is_draft: false, is_processing: false, item_alert_type: null },
  verification: { ...BASE, id: 9100000002, is_hidden: false, is_draft: false, is_processing: true, item_alert_type: null },
  brouillon: { ...BASE, id: 9100000003, is_hidden: false, is_draft: true, is_processing: false, item_alert_type: null },
  enligne: { ...BASE, id: 9100000004, is_hidden: false, is_draft: false, is_processing: false, item_alert_type: null },
};
const VERIF_MASQUEE = { ...BASE, id: 9100000005, is_hidden: true, is_draft: false, is_processing: true };            // masquée ET vérifiée
const ALERTE_OBJET = { ...BASE, id: 9100000006, is_hidden: false, is_draft: false, item_alert: { item_alert_type: 'alerte_inventee' } };
const ALLEGEE = { ...BASE, id: 9100000007, is_hidden: false, is_draft: false };                                       // pas su

(async () => {
  console.log('A. La règle <verification-regle>');
  await essaie('A0', async () => {
    const r = bloc(T.mod);
    dit(!!r, 'A0 le bloc existe dans src/verificationVinted.js');
    dit(bloc(T.app) === r, 'A1 App.jsx porte le MÊME bloc (texte pour texte)');
    dit(bloc(T.bg) === r, 'A2 background.js porte le MÊME bloc (texte pour texte)', 'node scripts/audit-en-verification.cjs --recopie');
    dit(bloc(T.api) === r, 'A3 la copie serveur (api/_lib/enligne-regle.js) porte le MÊME bloc', 'node scripts/recopie-enligne-serveur.cjs');
    const ap = T.app.indexOf('// <enligne-regle>'), af = T.app.indexOf('// </enligne-regle>'), av = T.app.indexOf(OUV);
    dit(ap >= 0 && av > ap && av < af, 'A4 imbriqué dans <enligne-regle> (une seule règle « en ligne », la même partout)');
  });
  const F = faireFond({ src: bgTmp });
  const X = F.ctx;
  const K = (nom) => vm.runInContext(nom, X);   // une `const` du fond (pas une propriété du global)
  await essaie('A5', async () => {
    const e = Object.fromEntries(Object.entries(ITEMS).map(([k, it]) => [k, X.etatAnnonceLue(it)]));
    dit(e.masquee === 'masquee' && e.verification === 'verification' && e.brouillon === 'brouillon' && e.enligne === 'enligne', 'A5 quatre états distincts : masquée seule · en vérification seule · brouillon · en ligne', JSON.stringify(e));
    dit(new Set(Object.values(e)).size === 4, 'A6 aucun ne se confond avec un autre', JSON.stringify(e));
    dit(X.etatAnnonceLue(VERIF_MASQUEE) === 'verification', 'A7 masquée ET vérifiée ⇒ « en vérification » (on ne la démasque pas)');
    dit(X.etatAnnonceLue(ALERTE_OBJET) === 'verification', 'A8 une alerte posée sur l’annonce (objet `item_alert`) ⇒ en vérification');
    dit(X.enVerificationLue(ALLEGEE) === null && X.etatAnnonceLue(ALLEGEE) === 'enligne', 'A9 champs absents ⇒ « pas su » (null), jamais « en vérification »');
    dit(X.enVerificationLue(ITEMS.masquee) === false, 'A10 `is_hidden` seul ne vaut JAMAIS « en vérification »');
    dit(X.demasquableLue(ITEMS.masquee) === true && X.demasquableLue(ITEMS.verification) === false && X.demasquableLue(VERIF_MASQUEE) === false, 'A11 démasquable : la masquée seule, jamais une annonce en vérification');
  });

  console.log('B. L’allègement du dressing');
  await essaie('B', async () => {
    const m = X.articleMaigre(ITEMS.verification), o = X.articleMaigre(ALERTE_OBJET);
    dit(m.is_processing === true && 'item_alert_type' in m, 'B1 `is_processing` et `item_alert_type` gardés', JSON.stringify(Object.keys(m)));
    dit(o.item_alert_type === 'alerte_inventee' && !('item_alert' in o), 'B2 une alerte en objet gardée par son seul type', JSON.stringify(o));
    dit(X.etatAnnonceLue(m) === 'verification', 'B3 l’annonce allégée se lit encore « en vérification »');
  });

  console.log('C. « En ligne » et « présente »');
  await essaie('C', async () => {
    const items = Object.values(ITEMS).concat([VERIF_MASQUEE]);
    const r = X.enLigneDuCompte({ items, cap: Date.now() - 60000 }, null, {}, Date.now());
    const enL = r.enLigne.map((x) => x.id);
    dit(enL.length === 1 && enL[0] === ITEMS.enligne.id, 'C1 seule l’annonce en ligne est « en ligne » (vérification, masquée, brouillon : non)', JSON.stringify(enL));
    // La règle des masquées de l'app (présentes) : extraite d'App.jsx et exécutée avec le bloc.
    const un = (nom) => { const mm = new RegExp(`^function ${nom}\\([^]*?^}`, 'm').exec(T.app); if (!mm) throw new Error(nom); return mm[0]; };
    const code = `${bloc(T.app)}\n${/^const SUPPR_MARGE_MS = [^\n]+/m.exec(T.app)[0]}\n${un('supprimeeApres')}\n${un('masqueeSurVinted')}\n${un('masqueesDuCompte')}\nreturn { masqueesDuCompte };`;
    const M = new Function(code)();
    const pres = M.masqueesDuCompte(r.fermees, {}, Date.now()).map((x) => x.id).sort();
    dit(pres.includes(ITEMS.verification.id) && pres.includes(ITEMS.masquee.id) && pres.includes(VERIF_MASQUEE.id) && !pres.includes(ITEMS.brouillon.id), 'C2 en vérification = annonce PRÉSENTE (comme une masquée), le brouillon non', JSON.stringify(pres));
    dit(/const isOnlineListing = \(it\) => [^\n]*enVerificationLue\(it\) !== true/.test(T.app), 'C3 l’écran Annonces de l’app ne la compte pas en ligne (`isOnlineListing`)');
  });

  console.log('D. Après une publication');
  await essaie('D', async () => {
    let rep = null;
    X.vintedPage = async () => rep;
    X.pauseRepubPage = async () => {};
    rep = { ok: true, status: 200, json: { item: { id: 9100000002, is_draft: false, is_processing: true } } };
    const a = await X.annonceParId({ vinted_user_id: '111' }, '9100000002');
    rep = { ok: true, status: 200, json: { item: { id: 9100000004, is_draft: false, is_processing: false, item_alert_type: null } } };
    const b = await X.annonceParId({ vinted_user_id: '111' }, '9100000004');
    rep = { ok: true, status: 200, json: { item: { id: 9100000001, is_draft: false, is_hidden: true } } };
    const c = await X.annonceParId({ vinted_user_id: '111' }, '9100000001');
    dit(a === 'verification', 'D1 relue par son identifiant, en vérification ⇒ « verification », jamais « en-ligne »', a);
    dit(b === 'en-ligne' && c === 'masquee', 'D2 en ligne ⇒ « en-ligne » ; masquée ⇒ « masquee » (jamais « en ligne »)', `${b} ${c}`);
    rep = { ok: true, status: 200, json: { items: [ITEMS.enligne, { ...ITEMS.verification }] } };
    const v = await X.vueDansDressing({ vinted_user_id: '111' }, '111', String(ITEMS.verification.id));
    dit(v === 'verification', 'D3 vue dans le dressing mais en vérification ⇒ « verification », jamais « vue en ligne »', String(v));
    const s = X.distSens({ accepte: true, etape: 'verification', raison: K('PHRASE_PUBLIEE_VERIF') });
    dit(s.etat === 'fait' && s.code === 'en-verification' && /en vérification par Vinted/.test(s.raison), 'D4 la commande de l’app : « fait » (rien ne sera renvoyé) ET « en vérification par Vinted »', JSON.stringify(s));
    dit(/^Publiée — en vérification par Vinted/.test(K('PHRASE_PUBLIEE_VERIF')) && !/En ligne ✓/.test(K('PHRASE_PUBLIEE_VERIF')), 'D5 la phrase dit « Publiée — en vérification par Vinted », jamais « En ligne ✓ »');
    // publierBrouillon et la republication : la relecture décide, « fait » n'arrive qu'après « en-ligne » relu.
    const pb = X.publierBrouillon.toString();
    const iV = pb.indexOf("verifB === 'verification'"), iR = pb.indexOf("verifB !== 'en-ligne'"), iF = pb.lastIndexOf("etape: 'fait', itemId");
    dit(iV > 0 && iR > iV && iF > iR, 'D6 « Publier » un brouillon : en vérification ⇒ dit, pas relue ⇒ « à relire », « fait » seulement relue en ligne');
    const fr = X.finRepubBrouillon.toString();
    dit(/enVerificationLue\(itV\) === true/.test(fr) && /e === 'verification'\) vu = 'verification'/.test(fr), 'D7 la republication lit la réponse ET la relecture : en vérification ⇒ « verification »');
  });

  console.log('E. Démasquer');
  await essaie('E', async () => {
    const parti = [];
    X.compteConnecte = async () => '111';
    X.sbGet = async () => [{ id: 'x', m: 'PUT', p: '/api/v2/items/1/is_hidden', b: '{"is_hidden":false}' }];
    X.masquerAppris = () => true;
    X.donneesInfosPage = async () => ({ parId: Object.fromEntries([ITEMS.masquee, ITEMS.verification, VERIF_MASQUEE].map((it) => [String(it.id), X.articleMaigre(it)])), fiches: {} });
    X.interfaceVinted = async (acc, quoi, a) => { parti.push([quoi, a && a.id]); return { ok: true, status: 200 }; };
    X.avecActionPlein = async (k, o, fn) => fn();
    X.avecVinted = async (fn) => fn();
    X.gardeStricte = async () => null;
    X.preuveModif = async () => {};
    const r1 = await X.masquerCoeur('www.vinted.fr', [String(VERIF_MASQUEE.id)], false);
    dit(r1 && r1.ok === false && r1.code === 'verification-vinted' && /ne se démasque pas/.test(r1.raison) && !parti.length, 'E1 « Afficher » une annonce en vérification : refusé, dit, RIEN ne part', JSON.stringify(r1) + ' ' + JSON.stringify(parti));
    await X.masquerCoeur('www.vinted.fr', [String(ITEMS.masquee.id)], false).catch(() => null);
    dit(parti.length === 1 && parti[0][1] === String(ITEMS.masquee.id), 'E2 « Afficher » une masquée seule : le geste part (une fois)', JSON.stringify(parti));
    const plan = X.masquerAFaire({ liste: { v: K('MASQ_V'), at: Date.now(), complet: true, items: [] }, dressing: { capturedAt: new Date().toISOString(), items: [VERIF_MASQUEE, ITEMS.masquee] },
      registre: { [String(VERIF_MASQUEE.id)]: { uid: '111', etat: 'masquee' }, [String(ITEMS.masquee.id)]: { uid: '111', etat: 'masquee' } }, uid: '111', maintenant: Date.now() });
    dit(plan.demasquer.length === 1 && plan.demasquer[0] === String(ITEMS.masquee.id), 'E3 « vendue ailleurs » annulée : ne démasque JAMAIS une annonce en vérification', JSON.stringify(plan));
  });

  console.log('F. Supprimer un brouillon');
  await essaie('F', async () => {
    const G = faireFond({ src: bgTmp });
    const Y = G.ctx;
    const envois = [];
    const dressing = { [`harvest_111_listings`]: [ITEMS.brouillon, ITEMS.enligne] };
    Y.sbGet = async (q) => { const m = /id=eq\.(harvest_\d+_listings)/.exec(q); return m ? [{ items: dressing[m[1]] || [] }] : []; };
    Y.gardeStricte = async () => null;
    Y.arretFormulaire = async () => null;
    Y.avecVinted = async (fn) => fn();
    Y.noterSuppressionCompte = async () => {};
    Y.noterJournal = async () => {};
    Y.vintedPageRepub = async (acc, adresse, corps) => { envois.push({ adresse, corps, methode: Y.methodeRepub(adresse) }); return { status: 204, ok: true, json: null }; };
    const id = String(ITEMS.brouillon.id);
    const ok = { confirme: true, sansRetour: true, brouillon: true };
    const sans = await Y.supprimerVintedCoeur('111', id, { confirme: true, brouillon: true });
    dit(sans.accepte === false && sans.code === 'sans-retour' && sans.confirmation && /brouillon/.test(sans.confirmation.titre) && !envois.length, 'F1 sans SA confirmation : la question « Supprimer ce brouillon Vinted ? », rien ne part', JSON.stringify(sans));
    const r = await Y.supprimerVintedCoeur('111', id, ok);
    dit(r.accepte === true && r.etape === 'fait' && envois.length === 1 && envois[0].adresse === `/api/v2/item_upload/drafts/${id}` && envois[0].corps == null && envois[0].methode === 'DELETE', 'F2 confirmé : UNE requête, la mesurée (DELETE /api/v2/item_upload/drafts/{id}, sans corps)', JSON.stringify(envois));
    const r2 = await Y.supprimerVintedCoeur('111', id, ok);
    dit(r2.accepte === true && r2.deja === true && envois.length === 1, 'F3 retouché : « déjà supprimé », rien n’est renvoyé (idempotent)', JSON.stringify(r2));
    const r3 = await Y.supprimerVintedCoeur('111', String(ITEMS.enligne.id), ok);
    dit(r3.accepte === false && r3.code === 'pas-brouillon' && envois.length === 1, 'F4 « Supprimer le brouillon » sur une annonce en ligne : refusé, rien ne part', JSON.stringify(r3));
    dressing.harvest_111_listings = [{ ...ITEMS.brouillon, id: 9100000013 }];
    const r4 = await Y.supprimerVintedCoeur('111', '9100000013', { confirme: true, sansRetour: true });
    dit(r4.accepte === false && r4.code === 'brouillon' && envois.length === 1, 'F5 un brouillon sans le geste « brouillon » : refusé (jamais supprimé par erreur)', JSON.stringify(r4));
    const r5 = await Y.supprimerVintedCoeur('111', '9100000099', ok);
    dit(r5.accepte === false && r5.code === 'inconnue' && envois.length === 1, 'F6 un brouillon d’un AUTRE compte (absent du dressing de celui-ci) : refusé, dit', JSON.stringify(r5));
    Y.compteConnecte = async () => '111';
    const r6 = await Y.distanceExecuter({ site: 'vinted', compte: '222', geste: 'supprimer', args: { id: '9100000013', brouillon: true } }, { confirme: true });
    dit(r6 && r6.etat !== 'fait' && /vinted-autre/.test(String(r6.code)) && envois.length === 1, 'F7 depuis l’app, un brouillon d’un compte qui n’est pas celui de l’onglet : refusé (il attend), rien ne part', JSON.stringify(r6));
    dit(Y.ecritureRepubPermise(`/api/v2/item_upload/drafts/${id}`) && !Y.ecritureRepubPermise(`/api/v2/items/${id}`) && Y.methodeRepub('/api/v2/item_upload/drafts') === 'POST', 'F8 la porte : la suppression d’un brouillon seulement (DELETE), le reste inchangé');
  });

  console.log(`\n${verts} vert(s), ${rouges} rouge(s)${mut ? ` — mutation « ${mut} »` : ''}`);
  try { fs.rmSync(path.dirname(bgTmp), { recursive: true, force: true }); } catch (_) {}
  process.exit(rouges ? 1 : 0);
})();
