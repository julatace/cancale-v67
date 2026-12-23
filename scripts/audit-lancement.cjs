require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// ⚠️⚠️ OUVRIR VRM À D'AUTRES REVENDEURS — CE QU'UNE NOUVELLE PERSONNE RENCONTRE EN PREMIER
//
// Mesuré le 5 octobre, avant d'ouvrir l'app à d'autres revendeurs :
//  (a) les emails de compte (confirmation, mot de passe oublié, lien de
//      connexion, changement d'adresse) partaient SANS `redirect_to` : Supabase
//      renvoyait vers son « Site URL », resté sur `http://localhost:3000` (vu
//      dans ses journaux : une vraie inscription, le 5 octobre, renvoyée là) ;
//      et l'écran d'inscription disait à TOUT inscrit « Décoche Confirm email
//      (Authentication → Providers → Email) » — un réglage du tableau de bord
//      Supabase auquel un revendeur n'a, et ne doit avoir, aucun accès ;
//  (b) le paiement Stripe ne faisait pas accepter les CGV — des conditions
//      jamais acceptées ne sont pas opposables ;
//  (d) aucun moyen de contacter VRM, ni sur la page d'accueil, ni dans l'app.
// Ce contrôle EXÉCUTE le vrai code (§4.10) :
//   · les fonctions d'authentification d'App.jsx, extraites par Babel, dans un
//     `vm` avec un faux `fetch` : chaque email de compte porte `redirect_to` ;
//   · le texte RENDU par l'écran de connexion (nœuds JSX et chaînes, jamais les
//     commentaires) ne donne aucune consigne Supabase ;
//   · le vrai api/compte.js avec un faux Stripe : la case CGV est OBLIGATOIRE,
//     son lien mène à nos CGV, et un refus de Stripe faute d'adresse des CGV
//     est dit (jamais contourné en retirant la case) ;
//   · l'adresse de contact a UNE valeur (src/contact.js = public/legal/editeur.js),
//     et le vrai editeur.js, exécuté, écrit « à compléter » pour ce qui manque —
//     jamais « null », jamais une valeur inventée.
// Aucune donnée réelle : tout est inventé ici.
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${d ? ' — ' + d : ''}`); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m, String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return null; } };
let parser;
try { parser = require(path.join(R, 'node_modules', '@babel', 'parser')); }
catch (e) { console.log('❌ analyseur Babel introuvable — ' + e.message); process.exit(1); }
const app = require("./_source-app.cjs").sourceApp() || '';
const ast = parser.parse(app, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });

(async () => {
  console.log('── (a) Les emails de compte ramènent sur l’app');
  await essaie('redirect_to', async () => {
    // (13 nov., lot 54) authSignUp joint le code de parrain gardé : `codeParrainGarde` et ses constantes sont chargés tels quels.
    const noms = ['retourEmail', 'avecRetour', 'authCall', 'MAIL_QUOTA', 'mapMailError', 'authResendConfirm', 'authMagicLink', 'authSignUp', 'authReset', 'authSetEmail', 'CLE_PARRAIN', 'CODE_PARRAIN_RE', 'codeParrainGarde',
      // (7 déc., fix-premiere-connexion) la langue des e-mails de compte = celle affichée (src/ecrans/Connexion.jsx).
      'langueInscription'];
    const appels = [];
    const ctx = vm.createContext({ paysLu: () => null /* (22 déc.) aucun pays confirmé ici */, AbortController, setTimeout, clearTimeout,
      SUPABASE_URL: 'https://base.test', SUPABASE_KEY: 'cle-publique', AUTH: { session: { access_token: 'a.b.c' } },
      writeSession: () => {}, sessionFrom: (x) => x, encodeURIComponent, JSON, String, Promise,
      // src/captcha.js tel qu'il est livré (clé de site vide : rien ne change)
      langueNavigateur: () => 'fr', // src/langueCompte.js (8 nov.) : importé par App.jsx
      LANGUES_COMPTE: ['fr', 'en', 'es', 'it', 'de'], langueCourante: () => 'fr', // (7 déc.) src/langueCompte.js, src/i18n/index.js
      codePartenaireGarde: () => '', // (15 nov.) src/partenaires/lien.js : importé par App.jsx (aucun code partenaire gardé)
      captchaActif: () => false, routeProtegee: () => false, jetonCaptcha: () => null, etatCaptcha: () => ({ statut: 'inactif' }),
      consommerCaptcha: () => {}, corpsAvecCaptcha: (p, b) => b, MSG_CAPTCHA_ATTENTE: '', MSG_CAPTCHA_REFUS: '', MSG_CAPTCHA_ERREUR: '',
      window: { location: { origin: 'https://vrm.center', pathname: '/' } },
      // (11 nov., ci-vert) src/lienEmail.js (lot securite-revue) : « ce navigateur a demandé un e-mail de compte »,
      // noté sur un stockage inventé (rien n'est écrit ailleurs).
      noterLienDemande: (st) => { try { st.setItem('vrm_lien_demande', String(Date.now())); } catch (_) {} },
      oublierLienDemande: () => {}, localStorage: { setItem: () => {}, getItem: () => null, removeItem: () => {} },
      fetch: async (url, o) => { appels.push({ url: String(url), methode: (o && o.method) || 'GET' }); return { ok: true, status: 200, json: async () => ({}) }; },
    });
    for (const n of ast.program.body) {
      if (n.type !== 'VariableDeclaration') continue;
      for (const d of n.declarations) if (d.id && noms.includes(d.id.name)) {
        try { vm.runInContext('var ' + app.slice(d.start, d.end) + ';', ctx); } catch (_) {}
      }
    }
    const cas = [['authSignUp', ['x@exemple.test', 'motdepasse1'], '/auth/v1/signup'], ['authReset', ['x@exemple.test'], '/auth/v1/recover'],
      ['authMagicLink', ['x@exemple.test'], '/auth/v1/otp'], ['authResendConfirm', ['x@exemple.test'], '/auth/v1/resend'], ['authSetEmail', ['y@exemple.test'], '/auth/v1/user']];
    for (const [f, args, chemin] of cas) {
      appels.length = 0;
      if (typeof ctx[f] !== 'function') { dit(false, `${f} existe`); continue; }
      await ctx[f](...args);
      const a = appels.find((x) => x.url.includes(chemin));
      // Le retour vise l'ORIGINE ouverte (jamais un autre domaine : « vrm.center.autre » est refusé) ;
      // une page de cette origine est permise (la récupération du mot de passe ouvre /recuperation.html,
      // codex #639), et elle doit exister dans public/ — un lien vers un 404 serait un faux retour.
      const m = a && a.url.match(/[?&]redirect_to=https%3A%2F%2Fvrm\.center((?:%2F[^&]*)?)(?:&|$)/);
      const page = m ? decodeURIComponent(m[1] || '') : '';
      const existe = !page || page === '/' || fs.existsSync(path.join(__dirname, '..', 'public', page.replace(/^\//, '').split(/[?#]/)[0]));
      dit(!!m && existe, `${f} : le lien de l’email ramène sur l’app (redirect_to = l’adresse ouverte${page ? ', page ' + page : ''})`, a ? a.url.replace('https://base.test', '') : 'aucun appel');
    }
    // L'autre sens : la connexion par mot de passe n'envoie aucun email — rien à ajouter.
    dit(!/authCall\(avecRetour\('token/.test(app), 'la connexion par mot de passe n’en a pas besoin (aucun email ne part)');
  });
  await essaie('écran de connexion', async () => {
    let fn = null;
    for (const n of ast.program.body) if (n.type === 'FunctionDeclaration' && n.id && n.id.name === 'AuthScreen') fn = n;
    dit(!!fn, 'l’écran de connexion se retrouve (AuthScreen)');
    const textes = [];
    const visite = (n) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { n.forEach(visite); return; }
      if (n.type === 'JSXText' || n.type === 'StringLiteral') textes.push(String(n.value));
      if (n.type === 'TemplateElement') textes.push(String(n.value && n.value.cooked));
      for (const k of Object.keys(n)) { if (k === 'loc' || k === 'start' || k === 'end' || k === 'leadingComments' || k === 'trailingComments' || k === 'innerComments') continue; const v = n[k]; if (v && typeof v === 'object') visite(v); }
    };
    visite(fn);
    const fautifs = textes.map((t) => t.replace(/\s+/g, ' ').trim()).filter((t) => /Supabase|Authentication\s*→|Providers\s*→|D[ée]coche|Confirm email/i.test(t));
    dit(textes.length > 20 && fautifs.length === 0, 'aucun texte de l’écran de connexion n’envoie un inscrit régler Supabase', fautifs.slice(0, 2).join(' · '));
    const adresseTest = textes.some((t) => /adresse de test/i.test(t));
    dit(!adresseTest, 'plus de « c’est normal : il renvoie vers une adresse de test » (faux dès que Supabase est réglé)');
  });

  console.log('\n── (b) Payer, c’est accepter les CGV');
  await essaie('checkout CGV', async () => {
    const appelsStripe = []; let refusCgv = false;
    const rep = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
    global.fetch = async (url, o = {}) => {
      const u = String(url), h = o.headers || {};
      if (u.includes('/auth/v1/user')) return /aa\.bb\.A/.test(h.Authorization || '') ? rep({ id: '11111111-1111-4111-8111-111111111111', email: 'a@exemple.test' }) : rep({}, 401);
      if (u.includes('/rest/v1/rpc/vrm_acces')) return rep({ obligatoire: false, proprietaire: false, acces: true });
      if (u.includes('/rest/v1/abonnements')) return rep([]);
      if (u.startsWith('https://api.stripe.com/v1/')) {
        const chemin = u.slice('https://api.stripe.com/v1/'.length).split('?')[0];
        if ((chemin === 'checkout/sessions' || chemin === 'subscriptions') && String((o && o.method) || 'GET').toUpperCase() === 'GET') return rep({ object: 'list', data: [] });   // (16 nov., H19) listes relues avant d'ouvrir un paiement
        appelsStripe.push({ chemin, corps: decodeURIComponent(String(o.body || '')) });
        // (21 déc.) Stripe rend le prix sous la clé DEMANDÉE (Tout VRM, la référence des CGV, 20,00 €).
        if (chemin === 'prices') { const k = decodeURIComponent((/lookup_keys(?:%5B%5D|\[\])=([^&]+)/.exec(u.split('?')[1] || '') || [])[1] || ''); return rep({ data: [{ id: 'price_banc', unit_amount: k === 'vrm_extension_mensuel' ? 1000 : 2000, currency: 'eur', recurring: { interval: 'month' }, lookup_key: k }] }); }
        if (chemin === 'checkout/sessions') return (refusCgv && /consent_collection/.test(decodeURIComponent(String(o.body || ''))))
          ? rep({ error: { message: 'You cannot collect consent to your terms of service unless a URL is set in the Stripe Dashboard.' } }, 400)
          : rep({ id: 'cs_banc', url: 'https://checkout.stripe.com/c/pay/cs_banc' });
      }
      return rep({}, 404);
    };
    process.env.STRIPE_SECRET_KEY = 'sk_test_banc';
    const compte = (await import('file://' + path.join(R, 'api', 'compte.js'))).default;
    // 22 oct. — le paiement ne s'ouvre qu'avec des mentions de l'éditeur
    // complètes (api/_lib/mentions-legales.js) : on les REMPLIT ici, avec des
    // valeurs inventées, pour juger le reste. Le refus « mentions vides » a son
    // propre audit (audit-mentions-paiement.cjs).
    try { await import('file://' + path.join(R, 'public', 'legal', 'editeur.js')); } catch (_) {}
    if (globalThis.VRM_EDITEUR) for (const k of Object.keys(globalThis.VRM_EDITEUR)) globalThis.VRM_EDITEUR[k] = 'valeur d’essai ' + k;
    const faire = async (body) => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (x) => { r.corps = x; return r; }; r.setHeader = () => {}; const req = { method: 'POST', query: { mode: 'checkout' }, headers: { authorization: 'Bearer aa.bb.A' }, async *[Symbol.asyncIterator]() {} }; if (body) req.body = body; await compte(req, r); return r; };
    // Les CGV s'acceptent DANS VRM avant Stripe (6 octobre) : sans la case
    // cochée, rien ne part chez Stripe.
    const r0 = await faire();
    dit(r0.code === 400 && r0.corps && r0.corps.erreur === 'cgv' && !appelsStripe.some((x) => x.chemin === 'checkout/sessions'),
      'sans la case « j’accepte les CGV » cochée dans VRM : 400, aucune session de paiement', `HTTP ${r0.code} · ${r0.corps && r0.corps.erreur}`);
    appelsStripe.length = 0;
    const r1 = await faire({ cgv: true, accesImmediat: true });
    const s = appelsStripe.find((x) => x.chemin === 'checkout/sessions');
    const corps = (s && s.corps) || '';
    dit(r1.code === 200 && /consent_collection\[terms_of_service\]=required/.test(corps), 'la session de paiement exige la case « j’accepte les CGV » (required)', `HTTP ${r1.code}`);
    dit(/custom_text\[terms_of_service_acceptance\]\[message\]=[^&]*https:\/\/vrm\.center\/legal\/cgv\.html/.test(corps), '… et son lien mène à NOS CGV (vrm.center/legal/cgv.html)');
    dit(fs.existsSync(path.join(R, 'public', 'legal', 'cgv.html')), '… qui existent bien');
    const vers = (/CGV_VERSION\s*=\s*'(\d{4}-\d{2}-\d{2})'/.exec(lire('api/compte.js') || '') || [])[1] || '';
    const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
    const maj = /Dernière mise à jour : (\d{1,2})(?:er)? (\S+) (\d{4})/.exec(lire('public/legal/cgv.html') || '');
    const majIso = maj ? `${maj[3]}-${String(MOIS.indexOf(maj[2]) + 1).padStart(2, '0')}-${String(maj[1]).padStart(2, '0')}` : '?';
    dit(/subscription_data\[metadata\]\[cgv_version\]=\d{4}-\d{2}-\d{2}/.test(corps) && /subscription_data\[metadata\]\[cgv_acceptees_le\]=\d{4}-\d{2}-\d{2}T/.test(corps) && vers === majIso,
      'l’acceptation est DATÉE et rangée dans l’abonnement, avec la version des CGV (= leur date de mise à jour)', `version ${vers} · CGV du ${majIso}`);
    refusCgv = true; appelsStripe.length = 0;
    const r2 = await faire({ cgv: true, accesImmediat: true });
    const re = appelsStripe.filter((x) => x.chemin === 'checkout/sessions');
    // 1er appel refusé (case de Stripe impossible), 2e SANS la case : il ne
    // reste plus refusé (le banc ne refuse que ce qui demande la case).
    dit(r2.code === 200 && r2.corps && /checkout\.stripe\.com/.test(r2.corps.url || '') && re.length === 2 && /required/.test(re[0].corps) && !/consent_collection/.test(re[1].corps) && /cgv_acceptees_le/.test(re[1].corps),
      'Stripe ne sait pas encore afficher sa case (adresse des CGV absente) : le paiement s’ouvre quand même, les CGV ayant été acceptées dans VRM', `${re.length} appel(s)`);
  });
  // ⚠️ LE PRIX DES CGV, UNE SEULE VALEUR (11 octobre : 12,99 €). Le serveur
  //    n'ouvre le paiement que si Stripe dit `PRIX_CGV` (api/compte.js) ; l'app
  //    dit `PRIX_CGV_LISIBLE` quand Stripe ne donne pas de prix ; la page
  //    d'accueil l'écrit en clair. Si l'une change sans les autres, le serveur
  //    comparerait Stripe à un prix qui n'est plus celui des CGV acceptées.
  await essaie('prix des CGV', async () => {
    const cgv = lire('public/legal/cgv.html') || '';
    // (9 nov.) DEUX offres : Solo (le prix `PRIX_CGV`) et Pro (`PRIX_PRO_CGV`).
    //    Chacune a UN prix, écrit pareil partout ; aucun troisième prix mensuel.
    const prixCgv = [...cgv.matchAll(/(\d+,\d{2}) € par mois/g)].map((m) => m[1]);
    // (21 déc., décision finale) DEUX offres payantes : Extension et Tout VRM (= `pro`, `PRIX_PRO_CGV` = `PRIX_CGV`, la référence)
    //    — chacune UN prix, écrit pareil dans l'encadré et dans l'article « Offres et prix » ; plus aucune offre à 15 €.
    const proCgv = [...cgv.matchAll(/[Oo]ffre Tout VRM\s*(?::|à)\s*(\d+,\d{2}) € par mois/g)].map((m) => m[1]);
    const soloCgv = proCgv;   // le prix de référence (`PRIX_CGV`) est celui de Tout VRM
    const ancienne = /[Oo]ffre (Une plateforme|Toutes les plateformes)\s*(?::|à)\s*\d/.test(cgv);
    const extCgv = [...cgv.matchAll(/[Oo]ffre Extension\s*(?::|à)\s*(\d+,\d{2}) € par mois/g)].map((m) => m[1]);
    // (22 déc., ia-en-ligne) TROIS offres payantes : Extension, Tout VRM, Illimité — chacune UN prix, aucun autre.
    const illCgv = [...cgv.matchAll(/[Oo]ffre Illimité\s*(?::|à)\s*(\d+,\d{2}) € par mois/g)].map((m) => m[1]);
    const uniques = [...new Set(soloCgv)], uniquesPro = [...new Set(proCgv)], uniquesExt = [...new Set(extCgv)], uniquesIll = [...new Set(illCgv)];
    dit(!ancienne && proCgv.length >= 2 && uniquesPro.length === 1 && extCgv.length >= 2 && uniquesExt.length === 1 && illCgv.length >= 2 && uniquesIll.length === 1 && new Set([uniquesPro[0], uniquesExt[0], uniquesIll[0]]).size === 3
      && prixCgv.every((x) => x === uniques[0] || x === uniquesPro[0] || x === uniquesExt[0] || x === uniquesIll[0]),
      'les CGV annoncent UN prix par offre (Extension, Tout VRM, Illimité — encadré et article « Offres et prix »), aucun autre, plus d’offre « Une plateforme »', `Ext ${extCgv.join(' · ') || 'aucun'} · Tout VRM ${proCgv.join(' · ') || 'aucun'} · Illimité ${illCgv.join(' · ') || 'aucun'} · ancienne ${ancienne} · tous ${prixCgv.join(' · ')}`);
    {
      const modI = await import('file://' + path.join(R, 'api', 'compte.js')).catch(() => ({}));
      const vI = modI.PRIX_ILLIMITE_CGV;
      const illC = uniquesIll.length === 1 ? Math.round(Number(uniquesIll[0].replace(',', '.')) * 100) : NaN;
      dit(!!vI && vI.centimes === illC && vI.devise === 'eur' && vI.intervalle === 'month', 'le serveur compare Stripe au prix Illimité des CGV (PRIX_ILLIMITE_CGV)', vI ? `serveur ${vI.centimes} c · CGV ${illC} c` : 'PRIX_ILLIMITE_CGV introuvable');
      const im = (await import('file://' + path.join(R, 'src', 'accueil-reglages.js')).catch(() => ({}))).PRIX_ILLIMITE_MOIS;
      dit(im && im === uniquesIll[0], 'l’app et la page d’accueil disent le prix Illimité des CGV (PRIX_ILLIMITE_MOIS)', `PRIX_ILLIMITE_MOIS ${im || '?'} · CGV ${uniquesIll.join('/')}`);
    }
    {
      const modE = await import('file://' + path.join(R, 'api', 'compte.js')).catch(() => ({}));
      const vE = modE.PRIX_EXTENSION_CGV;
      const extC = uniquesExt.length === 1 ? Math.round(Number(uniquesExt[0].replace(',', '.')) * 100) : NaN;
      dit(!!vE && vE.centimes === extC && vE.devise === 'eur' && vE.intervalle === 'month', 'le serveur compare Stripe au prix Extension des CGV (PRIX_EXTENSION_CGV)', vE ? `serveur ${vE.centimes} c · CGV ${extC} c` : 'PRIX_EXTENSION_CGV introuvable');
      // (21 déc.) les prix de l'accueil sont DÉRIVÉS de la source (api/_lib/plan-offres.js) : on lit la valeur EXÉCUTÉE.
      const regMod = await import('file://' + path.join(R, 'src', 'accueil-reglages.js')).catch(() => ({}));
      const em = regMod.PRIX_EXTENSION_MOIS;
      dit(em && em === uniquesExt[0], 'l’app et la page d’accueil disent le prix Extension des CGV (PRIX_EXTENSION_MOIS)', `PRIX_EXTENSION_MOIS ${em || '?'} · CGV ${uniquesExt.join('/')}`);
    }
    {
      // 19 déc. : les centimes viennent d'api/_lib/plan-offres.js ⇒ on lit la valeur EXÉCUTÉE.
      const modC = await import('file://' + path.join(R, 'api', 'compte.js')).catch(() => ({}));
      const vP = modC.PRIX_PRO_CGV;
      const pro = vP ? [null, String(vP.centimes), vP.devise, vP.intervalle] : null;
      const proC = uniquesPro.length === 1 ? Math.round(Number(uniquesPro[0].replace(',', '.')) * 100) : NaN;
      dit(!!pro && Number(pro[1]) === proC && pro[2] === 'eur' && pro[3] === 'month', 'le serveur compare Stripe au prix Pro des CGV (PRIX_PRO_CGV)', pro ? `serveur ${pro[1]} c · CGV ${proC} c` : 'PRIX_PRO_CGV introuvable');
      const pm = (await import('file://' + path.join(R, 'src', 'accueil-reglages.js')).catch(() => ({}))).PRIX_PRO_MOIS;
      dit(pm && pm === uniquesPro[0], 'l’app et la page d’accueil disent le prix Pro des CGV (PRIX_PRO_MOIS)', `PRIX_PRO_MOIS ${pm || '?'} · CGV ${uniquesPro.join('/')}`);
    }
    const cgvCentimes = uniques.length === 1 ? Math.round(Number(uniques[0].replace(',', '.')) * 100) : NaN;
    const vS = (await import('file://' + path.join(R, 'api', 'compte.js')).catch(() => ({}))).PRIX_CGV;
    const serveur = vS ? [null, String(vS.centimes), vS.devise, vS.intervalle] : null;
    dit(!!serveur && Number(serveur[1]) === cgvCentimes && serveur[2] === 'eur' && serveur[3] === 'month',
      'le serveur compare Stripe au prix des CGV (PRIX_CGV : mêmes centimes, en euros, par mois)', serveur ? `serveur ${serveur[1]} c · CGV ${cgvCentimes} c` : 'PRIX_CGV introuvable');
    const appPrix = (/const PRIX_CGV_LISIBLE\s*=\s*'(\d+,\d{2}) € \/ mois'/.exec(app) || [])[1];
    dit(appPrix && uniques.length === 1 && appPrix === uniques[0], 'l’app dit le prix des CGV quand Stripe n’en donne pas (PRIX_CGV_LISIBLE)', `app ${appPrix || '?'} · CGV ${uniques.join('/')}`);
    // La page d'accueil (réécrite le 12 octobre) rend le prix via la constante
    // PRIX_MOIS (src/accueil-reglages.js), UNE seule source — plus de littéral
    // répété. On suit la RÈGLE, pas l'orthographe : (a) PRIX_MOIS vaut le prix
    // des CGV, (b) aucun prix MENSUEL écrit en clair dans Accueil.jsx ne le
    // contredit (les montants de la démo, « 52,00 € », ne sont pas mensuels).
    const prixMois = (await import('file://' + path.join(R, 'src', 'accueil-reglages.js')).catch(() => ({}))).PRIX_MOIS;
    const acc = (lire('src/Accueil.jsx') || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    const litterauxAcc = [...acc.matchAll(/(\d+,\d{2}) €(?=\s*(?:par mois|\/\s*mois))|className="gros[^"]*">(\d+,\d{2}) €/g)].map((m) => m[1] || m[2]);
    dit(prixMois && uniques.length === 1 && prixMois === uniques[0] && litterauxAcc.every((m) => m === uniques[0] || m === uniquesPro[0] || m === uniquesExt[0]),
      'la page d’accueil dit le prix des CGV et aucun autre (PRIX_MOIS, aucun prix mensuel en clair qui le contredise)',
      `PRIX_MOIS ${prixMois || '?'} · CGV ${uniques.join('/')}${litterauxAcc.length ? ' · en clair ' + litterauxAcc.join(', ') : ''}`);
    const fb = /const prixLisible = \(p\) => [^\n]*: (PRIX_CGV_LISIBLE|'[^']*');/.exec(app);
    dit(fb && fb[1] === 'PRIX_CGV_LISIBLE', '… et `prixLisible` retombe sur cette constante, jamais une seconde valeur écrite à côté', fb ? fb[1] : 'prixLisible introuvable');
  });
  await essaie('écrans CGV', async () => {
    const n = (app.match(/<CaseCgv /g) || []).length;
    dit(n >= 2 && /disabled=\{!!occupe \|\| !cgv\}/.test(app) && /\(!impaye && !cgv\)/.test(app),
      'les deux écrans qui vendent l’abonnement montrent la case et gardent « S’abonner » grisé tant qu’elle n’est pas cochée', `${n} case(s)`);
  });

  console.log('\n── (d) Une adresse de contact, une seule valeur, jamais inventée');
  await essaie('contact', async () => {
    const c = lire('src/contact.js');
    dit(c != null, 'src/contact.js existe (la source unique de l’app)');
    const constante = c ? ((/CONTACT_EMAIL\s*=\s*'([^']*)'/.exec(c) || [])[1]) : undefined;
    dit(constante !== undefined, 'CONTACT_EMAIL est une chaîne écrite en clair (vide tant qu’il n’y en a pas)');
    const ed = lire('public/legal/editeur.js') || '';
    const m = /\bemail:\s*(null|'([^']*)'|"([^"]*)")/.exec(ed);
    const valEd = m ? (m[1] === 'null' ? '' : (m[2] || m[3] || '')) : undefined;
    dit(valEd !== undefined && String(constante || '').trim() === String(valEd || '').trim(), 'la même adresse dans l’app (src/contact.js) et sur les pages légales (editeur.js)', `app « ${constante} » · pages « ${valEd} »`);
    const acc = lire('src/Accueil.jsx') || '';
    dit(/from '\.\/contact\.js'/.test(acc) && /contactEmail\(\)/.test(acc), 'la page d’accueil lit l’adresse dans src/contact.js');
    dit(/from "\.\/contact\.js"/.test(app) && /contactEmail\(\)/.test(app), 'Réglages → Mon compte la lit au même endroit');
    // Aucune SECONDE valeur : ni une adresse écrite en toutes lettres (dans un
    // lien OU dans un texte), ni une copie de « à venir » à côté de la ligne.
    // La règle porte sur ce qui s'AFFICHE, pas sur la seule forme `mailto:` —
    // une adresse posée en texte brut serait une seconde valeur tout autant.
    const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/g;
    const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (x) => x.replace(/[^\n]/g, ' ')).replace(/(^|[^:])\/\/.*$/gm, '$1');
    const ligneApp = (/function LigneContact\(\)[\s\S]*?\n\}/.exec(app) || [''])[0];
    const blocs = { 'page d’accueil': sansCommentaires(acc), 'Réglages (LigneContact)': sansCommentaires(ligneApp) };
    const enDur = Object.entries(blocs).flatMap(([ou, s]) => (s.match(EMAIL) || []).map((x) => `${ou} : ${x}`));
    dit(ligneApp && enDur.length === 0, 'aucune adresse écrite en dur, ni dans la page d’accueil ni dans Réglages (lien ou texte)', enDur.join(', ') || (ligneApp ? '' : 'LigneContact introuvable'));
    const copies = Object.entries(blocs).filter(([, s]) => /à venir/.test(s) && !/CONTACT_A_VENIR/.test(s)).map(([ou]) => ou);
    dit(/\{CONTACT_A_VENIR\}/.test(blocs['page d’accueil']) && /\{CONTACT_A_VENIR\}/.test(blocs['Réglages (LigneContact)']) && copies.length === 0,
      '« adresse de contact à venir » vient de la même constante sur les deux écrans', copies.join(', '));
  });
  await essaie('pages légales', async () => {
    const src = lire('public/legal/editeur.js');
    const cles = ['nom', 'forme', 'adresse', 'siret', 'rcs', 'tva', 'email', 'telephone', 'directeur', 'mediateur'];
    const executer = (remplace) => {
      const els = cles.map((k) => ({ k, textContent: '', className: '', innerHTML: '', enfants: [], getAttribute: (a) => (a === 'data-e' ? k : null), appendChild(x) { this.enfants.push(x); } }));
      const ctx = vm.createContext({ window: {}, document: { querySelectorAll: () => els, createElement: (t) => ({ tag: t, href: '', textContent: '' }) } });
      vm.runInContext(remplace ? remplace(src) : src, ctx);
      return els;
    };
    // (31 oct.) Julien a posé son adresse : un champ REMPLI s'affiche, un champ VIDE dit « à compléter ».
    //    La règle se juge sur chaque champ selon ce que le fichier porte (jamais « null », jamais inventé).
    const vides = executer((s) => s.replace(/^(\s*\w+):\s*'[^']*',/gm, '$1: null,'));
    // 22 déc. (décision de Julien) : le médiateur vide se dit « en cours de désignation » (VRM_EDITEUR_EN_ATTENTE), jamais inventé.
    const mauvais = vides.filter((e) => (e.k === 'mediateur' ? e.textContent !== 'en cours de désignation' : !(e.className === 'todo' && /^à compléter : /.test(e.textContent))) || /null|undefined/.test(e.textContent));
    dit(mauvais.length === 0, `editeur.js exécuté : les ${vides.length} champs vides s’affichent « à compléter … », surlignés — jamais « null », jamais inventés`, mauvais.map((e) => `${e.k}=${e.textContent}`).join(', '));
    const tel = executer();
    const faux = tel.filter((e) => /null|undefined/.test(e.textContent) || (e.className !== 'todo' && !e.textContent && !(e.enfants[0] && e.enfants[0].href)));
    dit(faux.length === 0, 'editeur.js tel qu’il est : chaque champ dit sa valeur ou « à compléter »', faux.map((e) => e.k).join(', '));
    const rempli = executer((s) => s.replace(/\bemail:\s*(null|'[^']*')/, "email: 'contact@exemple.test'"));
    const e = rempli.find((x) => x.k === 'email');
    dit(e && e.enfants[0] && e.enfants[0].href === 'mailto:contact@exemple.test' && e.className !== 'todo', '… et le jour où l’adresse est posée, elle devient un lien mailto');
  });

  console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
