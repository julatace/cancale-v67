#!/usr/bin/env node
// audit-ia-memoire (22 déc., ia-reponses-22dec) — LE CONTEXTE DE L'IA (faits sourcés) ET SA MÉMOIRE PAR VENDEUR.
// Exécute les blocs <ia-contexte-regle> et <ia-memoire-regle> TELS QU'ILS SONT DANS background.js, la proposition de l'app
// (src/reponseAcheteurApp.js, faux modèle) et `raTick` lui-même (vrai fond, fausse base, faux modèle qui INVENTE) :
//  M1 copies identiques (src ⇄ background.js ; --recopie) ;
//  M2 contexte : chaque fait a sa source ; le plancher et le prix mini n'entrent JAMAIS dans le texte ; taille BORNÉE (description
//     énorme, 200 messages, mémoire pleine) et le dernier message de l'acheteur gardé ;
//  M3 une question sans fait connu (dimensions absentes) ⇒ aucune invention : « je vérifie » sans chiffre, à Julien, sujet nommé —
//     dans l'app ET dans le fond, même quand le modèle invente « 30 cm » ;
//  M4 cloisonnement : la mémoire d'un vendeur n'est JAMAIS lue pour un autre (règle pure et fond : le prompt ne la contient pas) ;
//  M5 une correction est retrouvée et injectée dans le prompt la fois suivante (app et fond) ;
//  M6 « Effacer » vide tout ; 180 jours ⇒ oublié ; une règle déduite pas confirmée n'entre pas dans le prompt ;
//  M7 la part de la mémoire est bornée (IAM_PROMPT_MAX, 3 exemples au plus) ; adresse, téléphone, lien jamais gardés.
// --prouve : chaque garde affaiblie dans une copie de l'arbre ⇒ au moins un rouge. --racine <dir> : lancer sur un autre arbre.
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process'), url = require('url');
const argv = process.argv;
const R = (() => { const i = argv.indexOf('--racine'); return i > 0 ? path.resolve(argv[i + 1]) : path.join(__dirname, '..'); })();
const F_BG = path.join(R, 'vinted-sync-extension/background.js');
const BLOCS = [['src/iaContexte.js', 'ia-contexte-regle'], ['src/i18n/iaMemoireLangues.js', 'ia-memoire-langues'], ['src/iaMemoire.js', 'ia-memoire-regle']];   // (train ext 14) + les formules par langue
const bloc = (t, tag) => { const a = '// <' + tag + '>', b = '// </' + tag + '>'; const i = t.indexOf(a), j = t.indexOf(b); return i < 0 || j < 0 ? null : t.slice(i, j + b.length); };
if (argv.includes('--recopie')) {
  let bg = fs.readFileSync(F_BG, 'utf8');
  for (const [f, tag] of BLOCS) { const b = bloc(fs.readFileSync(path.join(R, f), 'utf8'), tag), v = bloc(bg, tag); if (!b || !v) { console.log('❌ bloc ' + tag + ' introuvable'); process.exit(1); } bg = bg.replace(v, () => b); }
  fs.writeFileSync(F_BG, bg); console.log('✅ blocs <ia-contexte-regle> <ia-memoire-regle> recopiés dans background.js'); process.exit(0);
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const BG = fs.readFileSync(F_BG, 'utf8');
for (const [f, tag] of BLOCS) { const a = bloc(fs.readFileSync(path.join(R, f), 'utf8'), tag), b = bloc(BG, tag); dit(!!a && a === b, 'M1 <' + tag + '> : la même règle dans l’app et dans l’extension'); }
const C = {};
try {
  vm.runInNewContext(BLOCS.map(([, t]) => bloc(BG, t)).join('\n') + '\n;globalThis.__f = { iamTon, iamTonDe, iamTonPhrase, iamTonNormalise, IAC_PROMPT_MAX, construireContexte, iacManques, IAM_PROMPT_MAX, IAM_JOURS, iamVide, iamNormalise, iamApprendre, iamRegle, iamConfirmer, iamOublier, iamEffacer, iamDeduire, iamExemples, iamPrompt };', C);
} catch (e) { console.log('❌ M0 blocs absents ou cassés : ' + e.message); process.exit(1); }
const F = C.__f;
const T = Date.parse('2026-12-22T10:00:00Z');

// ── M2 le contexte ──
{
  const cx = F.construireContexte({ annonce: { titre: 'Nike Dunk Low', taille: '42', etat: 'Très bon état', description: 'Semelle 27 cm. Cuir blanc.', prix: 60, photos: 3 }, plancherC: 4300, prixMiniC: 4400,
    commande: { payee: false, statut: 'Paiement en attente', limiteEnvoi: '2026-12-29' }, messages: [{ deMoi: false, texte: 'Bonjour' }] });
  dit(cx.faits.every((f) => f.source && f.valeur) && cx.faits.find((f) => f.cle === 'mesures' && f.source === 'annonce') && cx.faits.find((f) => f.cle === 'paiement' && f.source === 'commande'),
    'M2 chaque fait porte sa source (annonce, commande…) ; les mesures ÉCRITES sont lues', JSON.stringify(cx.faits));
  dit(!/43|44/.test(cx.texte) && !/plancher|prix_mini|limite_envoi|2026-12-29/.test(cx.texte), 'M2 le plancher, le prix mini et la date limite d’envoi n’entrent JAMAIS dans le texte de l’IA', cx.texte);
  const gros = F.construireContexte({ annonce: { titre: 'X'.repeat(500), description: 'mot '.repeat(5000), prix: 10 }, messages: Array.from({ length: 200 }, (_, i) => ({ deMoi: i % 2 === 0, texte: 'message ' + i + ' ' + 'blabla '.repeat(40) })).concat([{ deMoi: false, texte: 'DERNIERE-QUESTION ?' }]),
    memoire: 'M'.repeat(5000) });
  dit(gros.texte.length <= 4000 && F.IAC_PROMPT_MAX <= 4000 && /DERNIERE-QUESTION/.test(gros.texte), `M2 taille bornée (${gros.texte.length} ≤ 4000 caractères), le dernier message gardé`, gros.texte.length);
}

// ── M8 LE TON APPRIS (décision de Julien, 22 déc.) : de SES messages seulement, borné, cloisonné par owner ──
{
  const siens = ['Bonjour, oui toujours dispo, merci !', 'Salut, je te fais 40 € 🙂 merci', 'Bonjour, tu peux payer quand tu veux merci', 'Bonjour oui elle est là, merci', 'Bonjour, envoi demain merci 🙂', 'Bonjour Paul, appelle-moi au 06 12 34 56 78, merci', 'Bonjour lea_33 rue des Lilas, merci'];
  const m = F.iamTon(null, siens, 'o1', T);
  const j = JSON.stringify(m.ton);
  dit(m.ton && m.ton.adresse === 'tu' && m.ton.ouvertures[0] === 'bonjour' && m.ton.fermetures[0] === 'merci' && m.ton.emojis === true && m.ton.longueur === 'court', 'M8 le profil de ton est tiré de SES messages (tu, « bonjour », « merci », courts, émojis)', j);
  dit(!/paul|06|12 34|lea_33|lilas|40/i.test(j) && j.length < 400, 'M8 le profil est COURT et borné : aucun nom, numéro, pseudo, adresse ni chiffre de ses messages n’y entre', j);
  dit(F.iamTon(null, siens.slice(0, 4), 'o1', T).ton === null, 'M8 moins de 5 messages ⇒ ton neutre (null)');
  // cloisonné : la mémoire d'un autre owner se lit vide, ton compris
  dit(F.iamNormalise(m, 'o2', T).ton === null && F.iamNormalise(m, 'o1', T).ton && F.iamNormalise(m, 'o1', T).ton.n === 7, 'M8 le ton est cloisonné par owner (un autre vendeur ne le lit jamais)');
  // un profil forgé (formules hors liste, nombres, gros) est ramené à la liste fermée
  const forge = F.iamTonNormalise({ n: 12, ouvertures: ['bonjour', 'appelle 0612345678'], fermetures: ['paypal.me/x', 'merci'], longueur: 'x'.repeat(999), emojis: 'oui' });
  dit(forge && forge.ouvertures.join() === 'bonjour' && forge.fermetures.join() === 'merci' && forge.longueur === 'moyen' && forge.emojis === false, 'M8 un profil forgé est ramené à la liste fermée des formules', JSON.stringify(forge));
  // dans le prompt : la phrase de ton, et le profil choisi prime
  const pr = F.iamPrompt(m, { type: 'dispo', langue: 'fr', question: 'Dispo ?' }, 'o1', T);
  dit(/Seller’s usual tone \(the chosen profile wins/.test(pr) && /informal address/.test(pr), 'M8 le ton entre dans le prompt (le profil choisi prime)', pr);
}

// ── M3 sans fait connu ⇒ rien d'inventé ──
{
  const sans = F.construireContexte({ annonce: { titre: 'Nike Dunk Low', taille: '42', prix: 60 } });
  const avec = F.construireContexte({ annonce: { titre: 'Nike Dunk Low', taille: '42', prix: 60, description: 'Longueur semelle 27 cm' } });
  const q = 'Bonjour, quelles sont les dimensions exactes ?';
  dit(JSON.stringify(F.iacManques(q, sans)) === '[{"sujet":"mesures"}]' && F.iacManques(q, avec).length === 0 && F.iacManques('C’est quelle matière ?', sans).some((m) => m.sujet === 'matiere'),
    'M3 les sujets demandés sans fait sont nommés (dimensions, matière) ; écrits dans l’annonce ⇒ rien ne manque');
}

(async () => {
  const imp = (f) => import(url.pathToFileURL(path.join(R, f)).href);
  const App = await imp('src/reponseAcheteurApp.js');
  const M = await imp('src/iaMemoire.js');
  const vus = [];
  const fauxIA = (rep) => ({ etatModele: async () => 'disponible', ouvrirSession: async () => ({}), fermerSession: () => {},
    demanderJSON: async (s, texte, schema) => { vus.push(texte); return { ok: true, objet: schema && schema.properties && schema.properties.montant ? { montant: null } : { texte: rep(texte) } }; } });   // la VRAIE forme de demanderJSON (src/iaNavigateur.js)
  // M3 dans l'app : le modèle invente « 30 cm » ⇒ jamais montré ; « je vérifie », à Julien, sujet nommé
  const r3 = await App.proposerReponse({ mode: 'auto', conv: 'c1', messages: [{ deMoi: false, texte: 'Quelles sont les dimensions ?' }], article: { titre: 'Nike Dunk Low', taille: '42', prix: 60 },
    pseudo: 'lea', enLigne: true, plancherC: 4500, ia: fauxIA(() => 'Elle fait 30 cm de long.') });
  dit(r3.plan.geste === 'au_vendeur' && r3.manque === 'mesures' && r3.texte && !/\d/.test(r3.texte) && !/30 cm/.test(r3.texte),
    'M3 app : dimensions absentes, le modèle invente « 30 cm » ⇒ « je vérifie » sans chiffre, la conversation à Julien (sujet : mesures)', JSON.stringify(r3));

  const r3b = await App.proposerReponse({ mode: 'manuel', conv: 'c1b', messages: [{ deMoi: false, texte: 'C’est quelle matière ?' }], article: { titre: 'Nike Dunk Low', taille: '42', prix: 60 },
    pseudo: 'lea', enLigne: true, plancherC: 4500, ia: fauxIA(() => 'C’est du cuir pleine fleur.') });
  dit(r3b.manque === 'matiere' && r3b.texte && !/cuir/i.test(r3b.texte), 'M3 app : la matière n’est pas dans l’annonce, le modèle dit « cuir » ⇒ « je vérifie », à Julien (sujet : matière)', JSON.stringify(r3b));
  // M3 l'IA ÉCRIT (forme réelle { ok, objet } de demanderJSON) : son texte, adapté à l'article, est la réponse — pas le modèle de secours.
  const r3c = await App.proposerReponse({ mode: 'manuel', conv: 'c1c', messages: [{ deMoi: false, texte: 'Toujours dispo ?' }], article: { titre: 'Nike Dunk Low', taille: '42', prix: 60 },
    pseudo: 'lea', enLigne: true, plancherC: 4500, ia: fauxIA(() => 'Oui, la Nike Dunk Low est toujours là, elle t’attend !') });
  dit(r3c.source === 'ia' && /Nike Dunk Low est toujours là/.test(r3c.texte || ''), 'M3 app : l’IA répond (forme réelle de demanderJSON) ⇒ son texte, source « ia »', JSON.stringify(r3c));
  // M3 l'IA EN LIGNE (src/iaEnLigne.js, `choisirMoteur`) : un abonné SANS Chrome obtient la réponse par la voie en ligne (faux
  // fournisseur à la forme de la route) ; sans abonnement, les règles ; Chrome prêt ⇒ Chrome (la voie en ligne jamais appelée).
  {
    const appels = [];
    const fournisseur = async (url, init) => { const c = JSON.parse(init.body); appels.push(c.action + ':' + c.sorte);
      return { json: async () => ({ ok: true, texte: JSON.stringify({ texte: 'Oui, la Nike Dunk Low est toujours là, elle t’attend !' }) }) }; };
    const sansChrome = { etatModele: async () => 'absente', ouvrirSession: async () => null, demanderJSON: async () => ({ ok: false }), fermerSession: () => {} };
    const base = { mode: 'manuel', conv: 'c1d', messages: [{ deMoi: false, texte: 'Toujours dispo ?' }], article: { titre: 'Nike Dunk Low', taille: '42', prix: 60 }, pseudo: 'lea', enLigne: true, plancherC: 4500 };
    const rA = await App.proposerReponse(Object.assign({}, base, { ia: sansChrome, iaEnLigne: { actif: true, fetcher: fournisseur } }));
    const rB = await App.proposerReponse(Object.assign({}, base, { ia: sansChrome, iaEnLigne: { actif: false, fetcher: fournisseur } }));
    const n0 = appels.length;
    const rC = await App.proposerReponse(Object.assign({}, base, { ia: fauxIA(() => 'Oui, la Nike Dunk Low est bien là !'), iaEnLigne: { actif: true, fetcher: fournisseur } }));
    dit(rA.source === 'ia' && rA.moteur === 'en-ligne' && appels.includes('demande:reponse') && rB.source === 'modele' && rC.moteur === 'chrome' && appels.length === n0,
      'M3 moteur : abonné sans Chrome ⇒ IA en ligne ; sans abonnement ⇒ règles ; Chrome prêt ⇒ Chrome (en ligne jamais appelée)', JSON.stringify({ rA: rA.moteur, rB: rB.source, rC: rC.moteur, appels }));
  }
  // M4-M7 la mémoire (règle pure)
  const A = 'owner-a', B = 'owner-b';
  let mem = M.iamApprendre(null, { question: 'Vous faites un prix ?', propose: 'Bonjour, je peux faire 54 €.', final: 'Salut ! Je descends à 54 €, pas plus, et pas d’échange.' , type: 'nego', langue: 'fr' }, '', T);
  dit(mem === null, 'M4 sans owner rien n’est appris (aucune mémoire anonyme)');
  mem = M.iamApprendre(M.iamVide(A), { question: 'Vous faites un prix ?', propose: 'Bonjour, je peux faire 54 €.', final: 'Salut ! Je descends à 54 €, pas plus, et pas d’échange. CORRECTION-JULIEN', type: 'nego', langue: 'fr' }, A, T);
  mem = M.iamRegle(mem, { texte: 'REGLE-SECRETE-A' }, A, T);
  dit(mem.exemples.length === 1 && mem.exemples[0].sorte === 'correction', 'M5 une réponse modifiée est gardée comme CORRECTION (avant → après)');
  const pB = M.iamPrompt(mem, { type: 'nego', langue: 'fr', question: 'Tu fais un prix ?' }, B, T);
  dit(pB === '' && M.iamNormalise(mem, B, T).exemples.length === 0 && M.memoireVendeur(mem, B, T).regles.length === 0, 'M4 la mémoire du vendeur A, lue pour B ⇒ VIDE (cloisonnement owner)');
  const pA = M.iamPrompt(mem, { type: 'nego', langue: 'fr', question: 'Tu peux faire un prix ?' }, A, T);
  dit(/CORRECTION-JULIEN/.test(pA) && /REGLE-SECRETE-A/.test(pA), 'M5 la correction et sa règle sont retrouvées et injectées pour une question proche', pA);
  vus.length = 0;
  await App.proposerReponse({ mode: 'manuel', conv: 'c2', messages: [{ deMoi: false, texte: 'Tu peux faire un prix ?' }], article: { titre: 'Nike Dunk Low', taille: '42', prix: 60 }, pseudo: 'tom', enLigne: true,
    plancherC: 4500, reglage: { actif: true, essai: true, profil: 'gentil', style: 'equilibre', tours: 3, plancherPct: 10 }, memoire: mem, owner: A, ia: fauxIA(() => 'Bonjour.') });
  dit(vus.some((t) => /CORRECTION-JULIEN/.test(t)), 'M5 app : la fois suivante, le prompt de l’IA contient SA correction', vus.join('\n---\n').slice(0, 300));
  vus.length = 0;
  await App.proposerReponse({ mode: 'manuel', conv: 'c2', messages: [{ deMoi: false, texte: 'Tu peux faire un prix ?' }], article: { titre: 'Nike Dunk Low', taille: '42', prix: 60 }, pseudo: 'tom', enLigne: true,
    plancherC: 4500, reglage: { actif: true, essai: true, profil: 'gentil', style: 'equilibre', tours: 3, plancherPct: 10 }, memoire: mem, owner: B, ia: fauxIA(() => 'Bonjour.') });
  dit(vus.length > 0 && !vus.some((t) => /CORRECTION-JULIEN|REGLE-SECRETE-A/.test(t)), 'M4 app : pour un autre vendeur, le prompt ne contient RIEN de la mémoire de A');
  const eff = M.iamEffacer(A);
  dit(eff.owner === A && !eff.exemples.length && !eff.regles.length && M.iamPrompt(eff, { type: 'nego', question: 'prix ?' }, A, T) === '', 'M6 « Effacer » vide tout (exemples, règles) en un geste');
  const vieux = M.iamApprendre(M.iamVide(A), { question: 'Toujours dispo ?', propose: 'Oui.', final: 'Oui, encore là.', type: 'dispo' }, A, T - 181 * 864e5);
  dit(M.iamNormalise(vieux, A, T).exemples.length === 0, `M6 un exemple de plus de ${M.IAM_JOURS} jours est oublié (conservation bornée)`);
  let ded = M.iamVide(A);
  for (let i = 0; i < 3; i++) ded = M.iamApprendre(ded, { question: 'Échange possible ? ' + i, propose: 'Oui', final: 'Désolé, pas d’échange, merci !', type: 'echange' }, A, T + i);
  // (train ext 12) la règle proposée est un texte d'écran : une clé rendue par tr() (ici le vrai dictionnaire français et allemand).
  const FR = (await imp('src/i18n/langues/fr/reponsesIA.js')).default, DE = (await imp('src/i18n/langues/de/reponsesIA.js')).default;
  const rendu = (D) => (cle, v) => String(D[cle] || '').replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? v[k] : ''));
  const d1 = M.iamDeduire(ded, A, T + 5, rendu(FR));
  const dDe = M.iamDeduire(ded, A, T + 5, rendu(DE));
  dit(dDe.includes('Kein Tausch.') && M.iamDeduire(ded, A, T + 5).every((t) => /^rac\.mem\.d\./.test(t)), 'M6b la règle proposée vient de tr() (allemand ⇒ « Kein Tausch. ») ; sans tr, une clé, jamais une phrase française', JSON.stringify(dDe));
  const avecDed = M.iamRegle(ded, { texte: d1[0], source: 'deduite' }, A, T + 6);
  const pD = M.iamPrompt(avecDed, { type: 'autre', question: 'zzz' }, A, T + 7);
  const conf = M.iamConfirmer(avecDed, avecDed.regles[0].id, A, T + 8);
  dit(d1.includes('Pas d’échange.') && !/Pas d’échange\./.test(pD) && /Pas d’échange\./.test(M.iamPrompt(conf, { type: 'autre', question: 'zzz' }, A, T + 9)),
    'M6 une règle DÉDUITE (« pas d’échange ») n’entre dans le prompt qu’après SON « Oui »', JSON.stringify({ d1, pD }));
  let plein = M.iamVide(A);
  for (let i = 0; i < 150; i++) plein = M.iamApprendre(plein, { question: 'Vous faites un prix pour la paire ' + i + ' ?', propose: 'p', final: 'Réponse longue '.repeat(30) + i, type: 'nego', langue: 'fr' }, A, T + i);
  const pP = M.iamPrompt(plein, { type: 'nego', langue: 'fr', question: 'Vous faites un prix pour la paire ?' }, A, T + 200);
  dit(plein.exemples.length <= M.IAM_MAX_EXEMPLES && pP.length <= M.IAM_PROMPT_MAX && M.iamExemples(plein, { type: 'nego', langue: 'fr', question: 'prix paire' }, A, T + 200).length <= 3,
    `M7 mémoire bornée (${plein.exemples.length} exemples gardés, ${pP.length} ≤ ${M.IAM_PROMPT_MAX} caractères dans le prompt, 3 exemples au plus)`);
  const propre = M.iamApprendre(M.iamVide(A), { question: 'Mon mail jean.dupont@exemple.fr, tel 06 12 34 56 78', propose: 'x', final: 'Vois https://exemple.fr/x', type: 'autre' }, A, T);
  dit(!/@|06 12|https?:/.test(JSON.stringify(propre)), 'M7 adresse e-mail, téléphone, lien : jamais gardés dans la mémoire', JSON.stringify(propre.exemples));

  // ── le fond : raTick avec la vraie mémoire de la ligne, un modèle qui invente ──
  const { faireFond } = require(path.join(R, 'scripts/_fond-vm.cjs'));
  const UID = '111';
  const msgA = (t) => ({ entity_type: 'message', entity: { user_id: 999, body: t } });
  const monter = (memo, convs, ia) => {
    const L = { main: { vinted_annonce_numeros: { '7001': { min: '45' } }, ...(memo !== undefined ? { vrm_ia_memoire: memo } : {}) }, vinted_listing_dates: {},
      ['harvest_' + UID + '_listings']: { capturedAt: new Date(Date.now() - 3600000).toISOString(), payload: { items: [{ id: 7001, title: 'Nike Dunk Low Panda', brand_title: 'Nike', size_title: '42', status: 'Très bon état', price: { amount: '60.0' }, photos: [{}] }] } },
      ['harvest_' + UID + '_inbox']: { payload: { conversations: Object.keys(convs).map((c) => ({ id: Number(c) })) } },
      vrm_reglages_auto: { v: 1, cles: { vinted_bleam: { v: 1, comptes: { [UID]: { repondreAcheteurs: { actif: true, essai: false, allumeAt: 1, tours: 3 } } } } } } };
    for (const [c, x] of Object.entries(convs)) L['harvest_' + UID + '_conv_' + c] = { capturedAt: new Date().toISOString(), payload: { conversation: { id: Number(c), opposite_user: { id: 999, login: 'lea_33' }, transaction: { id: 55, item_id: x.item }, messages: x.msgs } } };
    const Fd = faireFond({ src: F_BG, lignes: L, connecte: UID });
    const gestes = [], prompts = [], c = Fd.ctx;
    c.garde = async () => null; c.lireFreinRepub = async () => null; c.delaiOffreMs = () => 0; c.facteurPrudence = async () => 1; c.precieuxBloque = async () => false;
    c.compterAction = async () => ({ ok: true }); c.secuGeste = async () => null; c.gardePrixEcriture = async () => ({ ok: true, ticket: 't' });
    c.compterLecture = async () => ({ ok: true });   // le fil relu depuis l'onglet avant le geste : la capture servie, telle quelle
    c.vintedPage = async (acc, meth, chemin) => { const k = String(chemin).match(/conversations\/(\d+)/); const Lc = k ? Fd.lignes['harvest_' + UID + '_conv_' + k[1]] : null; return Lc ? { ok: true, status: 200, json: { conversation: Lc.payload.conversation } } : { ok: false, status: 404 }; };
    c.interfaceVinted = async (acc, g, dd) => { gestes.push({ g, conv: dd.conv, texte: dd.texte, prix: dd.prix }); return { ok: true, status: 200, vu: true }; };
    c.LanguageModel = { availability: async () => 'available', create: async () => ({ prompt: async (t, o) => { prompts.push(t); return o && o.responseConstraint && o.responseConstraint.properties.montant ? JSON.stringify({ montant: 0 }) : JSON.stringify({ texte: ia(t) }); }, destroy() {} }) };
    return { Fd, gestes, prompts };
  };
  const tick = async (m, n) => { for (let i = 0; i < n; i++) await m.Fd.ctx.raTick(UID); };
  let m = monter(undefined, { 88001: { item: 7001, msgs: [msgA('Bonjour, quelles sont les dimensions ?')] } }, () => 'Elle fait 30 cm, parfaite !');
  await tick(m, 3);
  const j = (await m.Fd.ctx.raJournal(UID)) || [];
  dit(m.gestes.length === 1 && !/\d/.test(m.gestes[0].texte.replace('lea_33', '')) && j.some((e) => e.geste === 'verifier' && e.manque === 'mesures') && !m.gestes.some((g) => /30 cm/.test(g.texte || '')),
    'M3 fond : dimensions absentes, le modèle invente ⇒ un seul « je vérifie » sans chiffre, journal « question sans réponse : mesures », jamais « 30 cm »', JSON.stringify({ g: m.gestes, j }));
  const memA = M.iamRegle(M.iamApprendre(M.iamVide('owner-banc'), { question: 'Elle taille comment ?', propose: 'Taille normale.', final: 'Elle taille normalement. MEMOIRE-DU-VENDEUR', type: 'taille', langue: 'fr' }, 'owner-banc', Date.now()), { texte: 'REGLE-DU-VENDEUR' }, 'owner-banc', Date.now());
  m = monter(memA, { 88002: { item: 7001, msgs: [msgA('Elle taille comment ?')] } }, () => 'Bonjour, elle taille normalement.');
  await tick(m, 2);
  dit(m.prompts.some((t) => /MEMOIRE-DU-VENDEUR/.test(t) && /REGLE-DU-VENDEUR/.test(t)), 'M5 fond : la mémoire de CE vendeur (sa ligne) est injectée dans le prompt', m.prompts.join('\n---\n').slice(0, 400));
  m = monter(Object.assign({}, memA, { owner: 'un-autre-vendeur' }), { 88002: { item: 7001, msgs: [msgA('Elle taille comment ?')] } }, () => 'Bonjour, elle taille normalement.');
  await tick(m, 2);
  dit(m.prompts.length > 0 && !m.prompts.some((t) => /MEMOIRE-DU-VENDEUR|REGLE-DU-VENDEUR/.test(t)), 'M4 fond : une mémoire d’un AUTRE owner n’est jamais lue (prompt sans elle)');

  console.log(`\n${ko ? '❌' : '✅'} audit-ia-memoire : ${ok} verts, ${ko} rouges`);
  if (argv.includes('--prouve') && !ko) prouver(); else process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ exception : ' + (e && e.stack || e)); process.exit(1); });

// ── --prouve : chaque garde affaiblie ⇒ rouge ──
function prouver() {
  const MUTS = {
    tonListe: [['src/iaMemoire.js', ".map((x) => String(x || '').toLowerCase()).filter((x) => liste.includes(x)).slice(0, 2);", ".map((x) => String(x || '').toLowerCase()).slice(0, 2);"]],
    tonMin: [['src/iaMemoire.js', "const IAM_TON_MIN = 5;", "const IAM_TON_MIN = 1;"]],
    tonPrompt: [['src/iaMemoire.js', "  if (tp) out.push('Seller’s usual tone", "  if (false) out.push('Seller’s usual tone"]],
    enLigne: [['src/reponseAcheteurApp.js', "  if (enLigne) { const objet = await tourEnLigne(", "  if (false) { const objet = await tourEnLigne("]],
    enveloppe: [['src/reponseAcheteurApp.js', 'objet = objetIA(await I.demanderJSON(s, texte, schema));', 'objet = await I.demanderJSON(s, texte, schema);']],
    plancherPrive: [['src/iaContexte.js', "pose(iacFait('plancher', Math.round(Number(x.plancherC)) / 100 + ' €', 'annonce', true));", "pose(iacFait('plancher', Math.round(Number(x.plancherC)) / 100 + ' €', 'annonce'));"]],
    borne: [['src/iaContexte.js', 'const IAC_PROMPT_MAX = 4000;', 'const IAC_PROMPT_MAX = 400000;']],
    manque: [['src/iaContexte.js', '    if (s.faits.length && s.faits.some((f) => K[f])) continue;', '    continue;']],
    verifier: [['src/reponseAcheteur.js', "  if (manques.length && T.type !== 'dispo' && T.type !== 'envoi') return verif(manques[0].sujet);", '']],
    cloison: [['src/iaMemoire.js', "  if (!m || typeof m !== 'object' || Array.isArray(m) || String(m.owner || '') !== o) return iamVide(o);", "  if (!m || typeof m !== 'object' || Array.isArray(m)) return iamVide(o);"]],
    oubli: [['src/iaMemoire.js', 'IAM_SORTES.includes(e.sorte) && Number(e.at) > lim', 'IAM_SORTES.includes(e.sorte)']],
    effacer: [['src/iaMemoire.js', 'function iamEffacer(owner) { return owner ? iamVide(owner) : null; }', 'function iamEffacer(owner) { return null; }']],
    deduite: [['src/iaMemoire.js', "  const rg = M.regles.filter((r) => r.confirmee).map((r) => '- ' + r.texte);", "  const rg = M.regles.map((r) => '- ' + r.texte);"]],
    injecte: [['src/iaMemoire.js', '  if (ex.length) out.push(', '  if (false) out.push(']],
    propre: [['src/iaMemoire.js', ".replace(/(?:\\+?\\d[\\s.-]?){8,}/g, '[numéro]')", '']],
    bornePrompt: [['src/iaMemoire.js', 'const IAM_PROMPT_MAX = 1400;', 'const IAM_PROMPT_MAX = 140000;'], ['src/iaMemoire.js', 'const IAM_EXEMPLES_PROMPT = 3;', 'const IAM_EXEMPLES_PROMPT = 300;']],
    fondInjecte: [['vinted-sync-extension/background.js', "memoire: mem ? iamPrompt(mem, { type: plan.type", "memoire: false ? iamPrompt(mem, { type: plan.type"]],
    fondCloison: [['vinted-sync-extension/background.js', "const mem = memLu && moi ? iamNormalise(memLu[IAM_CLE], moi, maintenant) : null;", "const mem = memLu && moi ? iamNormalise(memLu[IAM_CLE], (memLu[IAM_CLE] || {}).owner, maintenant) : null;"],
      ['vinted-sync-extension/background.js', "question: plan.question }, moi, maintenant) : '' });", "question: plan.question }, mem.owner, maintenant) : '' });"]],
  };
  const BLOC_DE = { 'src/iaContexte.js': 'ia-contexte-regle', 'src/iaMemoire.js': 'ia-memoire-regle', 'src/reponseAcheteur.js': 'reponse-acheteur-regle' };
  let rouges = 0;
  const entrees = [['témoin', []], ...Object.entries(MUTS)];
  for (const [nom, muts] of entrees) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'iamem-'));
    for (const x of ['src', 'vinted-sync-extension']) fs.cpSync(path.join(R, x), path.join(d, x), { recursive: true });
    fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
    for (const f of fs.readdirSync(__dirname)) if (/^_.*\.cjs$/.test(f)) fs.copyFileSync(path.join(__dirname, f), path.join(d, 'scripts', f));
    fs.mkdirSync(path.join(d, 'scripts/bancs'), { recursive: true });
    for (const f of fs.readdirSync(path.join(__dirname, 'bancs'))) if (/^_.*\.cjs$/.test(f)) fs.copyFileSync(path.join(__dirname, 'bancs', f), path.join(d, 'scripts/bancs', f));
    fs.copyFileSync(path.join(R, 'package.json'), path.join(d, 'package.json'));
    let ecrit = true;
    for (const [f, a, b] of muts) {
      const p = path.join(d, f); const t = fs.readFileSync(p, 'utf8');
      if (!t.includes(a)) { console.log('  ⚠️ mutation ' + nom + ' : texte introuvable dans ' + f); ecrit = false; break; }
      fs.writeFileSync(p, t.replace(a, () => b));
      // la même mutation dans la copie du bloc de l'extension (les deux côtés restent identiques)
      if (BLOC_DE[f]) { const bgp = path.join(d, 'vinted-sync-extension/background.js'); const bg = fs.readFileSync(bgp, 'utf8'); if (bg.includes(a)) fs.writeFileSync(bgp, bg.replace(a, () => b)); }
    }
    let rouge = false;
    if (ecrit) { try { cp.execFileSync(process.execPath, [__filename, '--racine', d], { stdio: 'pipe', timeout: 300000 }); } catch (_) { rouge = true; } }
    fs.rmSync(d, { recursive: true, force: true });
    if (nom === 'témoin') { console.log((rouge ? '  ❌ ' : '  ✅ ') + 'copie témoin, sans mutation ⇒ ' + (rouge ? 'ROUGE (le banc est cassé)' : 'verte')); if (rouge) process.exit(1); continue; }
    console.log((rouge ? '  ✅ ' : '  ❌ ') + 'mutation « ' + nom + ' » ⇒ ' + (rouge ? 'ROUGE' : 'reste vert'));
    if (rouge) rouges++;
  }
  const n = Object.keys(MUTS).length;
  console.log(`--prouve : ${rouges}/${n} mutations rouges`);
  process.exit(rouges === n ? 0 : 1);
}
