// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : « LES MÊMES NOTIFS QUE VINTED », L'E-MAIL EN SECOURS, SOBRES ET CLAIRES (22 déc. 2026, finitions-22dec)
//         node scripts/audit-vinted-flux.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// Données INVENTÉES seulement (aucun vrai pseudo, titre, adresse ni montant). EXÉCUTE api/_lib/vinted-flux.js,
// api/_lib/vinted-flux-notif.js, api/_lib/extension-allumee.js, api/_lib/push-serveur.js, api/_lib/notif-simple.js :
//   F1 le catalogue couvre les 18 formats relevés par Julien (+ ceux du flux), chacun avec SON champ machine ;
//   F2 chaque type du flux (entry_type 20, 30, 40, 50, 200, 300) donne UNE notification VRM, du texte de l'autre,
//      sobre : ≤ 90 caractères, aucun « ! » ni emoji AJOUTÉ, titre court et neutre (jamais « Vinted ») ;
//   F3 éteint par défaut, un type coupé ⇒ 0, la première lecture ⇒ 0, la même notification deux fois ⇒ 0,
//      « laisser une évaluation » (290/295, refusé le 11 oct.) ⇒ 0 même tout allumé ;
//   F4 les favoris : un résumé par heure au plus ; « compte X » seulement s'il en a plusieurs ; « N°12 » si connu ;
//   F5 les montants : le NOMBRE (« 28.00 € », « 65,00 € », « € 30,00 ») ; un message en néerlandais, l'emoji et le « ! »
//      de l'acheteur gardés, rien ajouté ; un lien hors domaines connus ⇒ « ⚠️ Lien suspect » en tête ;
//   F6 l'e-mail est le SECOURS : extension allumée + e-mail ⇒ 0 de l'e-mail ; éteinte ⇒ 1 ; pas su ⇒ 1 ;
//      sans transaction : seulement si l'extension est prouvée éteinte ; les deux sources ⇒ jamais 2 (la même clé) ;
//   F7 le serveur : réservé AVANT l'envoi, mémo pas écrit ⇒ rien ; rien lu si rien d'allumé ; relancé ⇒ 0 ;
//   F8 le branchement : le passage de 15 min (filtré par la base), la famille, l'interrupteur par type, l'e-mail de vente.
// `--prouve` : chaque mutation (appliquée au fichier, puis remise) doit rendre l'audit ROUGE.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const ENFANT = process.env.AUDIT_FLUX_ENFANT === '1';
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!ENFANT) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 260) : '')); };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const imp = (f) => import('file://' + path.join(R, f));
const T0 = Date.parse('2026-12-22T10:00:00Z'), H = 3600e3;
const EMOJI = /\p{Extended_Pictographic}/u;
const longueur = (s) => Array.from(String(s || '')).length;
// Sobre : ≤ 90 caractères (deux lignes d'iPhone), aucun « ! » ni emoji que la source n'avait pas.
function sobre(n, source = '', permis = []) {
  const tout = `${n.title} ${n.body}`;
  const sansPermis = permis.reduce((t, p) => t.split(p).join(''), tout);
  return longueur(n.body) <= 90 && longueur(n.title) <= 30 && (!/!/.test(sansPermis) || /!/.test(source)) && (!EMOJI.test(sansPermis) || EMOJI.test(source)) && !/vinted/i.test(n.title);
}

// Des notifications INVENTÉES, une par format du flux (la forme mesurée : id, entry_type, link, body).
const N = {
  20: (i = 1, m = 7001) => ({ id: 'a' + i, entry_type: 20, link: `https://www.vinted.fr/items/90${i}/want_it/new?offering_id=${m}`, body: `membre_test${i} a ajouté ton article Basket Exemple 42 à ses favoris.` }),
  30: { id: 'b1', entry_type: 30, link: 'https://www.vinted.fr/member/7002', body: 'membre_test2 s’est abonné à ton profil' },
  40: { id: 'c1', entry_type: 40, link: 'https://www.vinted.fr/items/903', body: 'membre_test3 vient de mettre en ligne Veste Exemple M' },
  50: { id: 'd1', entry_type: 50, link: 'https://www.vinted.fr/items/904', body: 'Le prix de l’article Pull Exemple S a été réduit de 20,00 € à 15,00 €' },
  200: { id: 'e1', entry_type: 200, link: 'https://www.vinted.fr/member/7005?tab=feedback', body: 'membre_test5 t’a laissé une évaluation !' },
  300: { id: 'f1', entry_type: 300, link: 'https://www.vinted.fr/member/items/favourite_list', body: 'Ton article favori Sac Exemple a été vendu.' },
  290: { id: 'g1', entry_type: 290, link: 'https://www.vinted.fr/member/7006/feedback/new?transaction_id=1', body: 'Laisser une évaluation à membre_test6 pour l’article « Exemple »' },
  295: { id: 'g2', entry_type: 295, link: 'https://www.vinted.fr/member/7007/feedback/new?transaction_id=2', body: 'Laisser une évaluation membre_test7 pour l’article « Exemple »' },
};
const TOUT = { vintedFlux: { favoriRecu: true, abonne: true, suiviEnLigne: true, baisseFavori: true, evaluation: true, favoriVendu: true } };

async function regle() {
  const F = await imp('api/_lib/vinted-flux.js');
  // F1
  const nums = new Set(F.CATALOGUE.map((c) => c.n));
  dit([...Array(18).keys()].every((i) => nums.has(i + 1)), 'F1a le catalogue couvre les 18 formats relevés (vendeur, acheteur, favoris)');
  dit(F.CATALOGUE.every((c) => c.champ && ['existant', 'ajoute', 'refuse', 'a-faire'].includes(c.etat) && (c.etat !== 'existant' && c.etat !== 'ajoute' || fs.existsSync(path.join(R, c.fichier)))), 'F1b chaque format a SON champ machine, et la voie nommée existe');
  dit(F.CATALOGUE.filter((c) => c.etat === 'ajoute').every((c) => Object.values(F.TYPES_FLUX).some((t) => t.type === c.type)), 'F1c chaque format « ajouté » a son type dans le flux');
  dit(F.CATALOGUE.some((c) => /290/.test(c.champ) && c.etat === 'refuse'), 'F1d « laisser une évaluation » est au catalogue comme REFUSÉ');
  // F2 / F3
  const memo = { ids: ['n:ancien'], favorisAt: 0 };
  for (const t of [20, 30, 40, 50, 200, 300]) {
    const n = typeof N[t] === 'function' ? N[t]() : N[t];
    const r = F.trierFlux({ payload: { notifications: [n] }, memoCompte: memo, prefs: TOUT, maintenant: T0 });
    const e = r.envois[0] || {};
    dit(r.envois.length === 1, `F2a entry_type ${t} ⇒ une notification VRM (${F.TYPES_FLUX[t].type})`, JSON.stringify(r));
    dit(r.envois.length === 1 && sobre(e, n.body) && e.body.length > 10, `F2b entry_type ${t} : sobre (≤ 90, aucun « ! » ni emoji ajouté, titre neutre)`, JSON.stringify(e));
    const coupe = F.trierFlux({ payload: { notifications: [n] }, memoCompte: memo, prefs: { vintedFlux: { ...TOUT.vintedFlux, [F.TYPES_FLUX[t].type]: false } }, maintenant: T0 });
    dit(coupe.envois.length === 0, `F3a entry_type ${t} coupé ⇒ 0`);
  }
  dit(F.trierFlux({ payload: { notifications: [N[30]] }, memoCompte: memo, prefs: {}, maintenant: T0 }).envois.length === 0, 'F3b éteint par défaut (aucun réglage ⇒ 0)');
  dit(F.trierFlux({ payload: { notifications: [N[30], N[200]] }, memoCompte: undefined, prefs: TOUT, maintenant: T0 }).envois.length === 0, 'F3c la première lecture d’un compte ⇒ 0 (l’historique ne sonne pas)');
  const p1 = F.trierFlux({ payload: { notifications: [N[30]] }, memoCompte: memo, prefs: TOUT, maintenant: T0 });
  const p2 = F.trierFlux({ payload: { notifications: [N[30]] }, memoCompte: p1.memoApres, prefs: TOUT, maintenant: T0 + 2 * H });
  dit(p1.envois.length === 1 && p2.envois.length === 0, 'F3d la même notification relue ⇒ jamais deux fois');
  dit(F.trierFlux({ payload: { notifications: [N[20](1, 7001), { ...N[20](1, 7001), id: 'autre-id' }] }, memoCompte: memo, prefs: TOUT, maintenant: T0 }).envois.length === 1, 'F3e un favori (article + membre) revu sous un autre id ⇒ une fois');
  dit(F.trierFlux({ payload: { notifications: [N[290], N[295]] }, memoCompte: memo, prefs: { vintedFlux: { ...TOUT.vintedFlux, evaluationALaisser: true } }, maintenant: T0 }).envois.length === 0, 'F3f « laisser une évaluation » (refusé le 11 oct.) ⇒ 0 même tout allumé');
  dit(F.trierFlux({ payload: null, memoCompte: memo, prefs: TOUT }).memoApres === null, 'F3g flux illisible ⇒ rien, mémo non réécrit');
  // F4
  const f1 = F.trierFlux({ payload: { notifications: [N[20](1)] }, memoCompte: memo, prefs: TOUT, maintenant: T0 });
  const f2 = F.trierFlux({ payload: { notifications: [N[20](1), N[20](2, 7011), N[20](3, 7012), N[20](4, 7013)] }, memoCompte: f1.memoApres, prefs: TOUT, maintenant: T0 + 10 * 60e3 });
  const f3 = F.trierFlux({ payload: { notifications: [N[20](1), N[20](2, 7011), N[20](3, 7012), N[20](4, 7013)] }, memoCompte: f2.memoApres, prefs: TOUT, maintenant: T0 + H + 60e3 });
  dit(f1.envois.length === 1 && f2.envois.length === 0 && f3.envois.length === 1 && /^3 nouveaux favoris/.test(f3.envois[0].body), 'F4a favoris : le 1er tout de suite, les suivants en UN résumé à l’heure', JSON.stringify([f1.envois, f2.envois, f3.envois]));
  const seul = F.trierFlux({ payload: { notifications: [N[30]] }, memoCompte: memo, prefs: TOUT, compte: 'compte_a', plusieursComptes: false, maintenant: T0 }).envois[0];
  const multi = F.trierFlux({ payload: { notifications: [N[30]] }, memoCompte: memo, prefs: TOUT, compte: 'compte_a', plusieursComptes: true, maintenant: T0 }).envois[0];
  dit(!/compte_a/.test(seul.body) && /· compte compte_a$/.test(multi.body), 'F4b « · compte X » en suffixe seulement s’il a plusieurs comptes', multi && multi.body);
  const avecNum = F.trierFlux({ payload: { notifications: [N[20](1)] }, memoCompte: memo, prefs: TOUT, numeroDItem: { 901: '12' }, maintenant: T0 }).envois[0];
  dit(/· N°12$/.test(avecNum.body) && sobre(avecNum, N[20](1).body), 'F4c « · N°12 » en suffixe quand le N° de SON article est connu', avecNum.body);
  const long = { ...N[200], id: 'long', body: 'membre_test5 t’a laissé une évaluation ' + 'très longue '.repeat(20) };
  const el = F.trierFlux({ payload: { notifications: [long] }, memoCompte: memo, prefs: TOUT, compte: 'compte_a', plusieursComptes: true, maintenant: T0 }).envois[0];
  dit(longueur(el.body) <= 90 && /· compte compte_a$/.test(el.body), 'F4d un texte long est coupé, le suffixe jamais', el.body);
  // F5
  dit(F.lireMontant('te propose un nouveau prix de 28.00 €') === 2800 && F.lireMontant('te propose 65,00 €') === 6500 && F.lireMontant('ti propone € 30,00') === 3000, 'F5a les trois formats de montant donnent le NOMBRE (28.00 € · 65,00 € · € 30,00)');
  dit(F.lireMontant('1 250,50 €') === 125050 && F.lireMontant('€1.250,50') === 125050 && F.lireMontant('sans montant') === null, 'F5b milliers lus, « pas su » ⇒ null (jamais 0)');
  const brt = 'Ciao, per la consegna compila i dati qui https://brt-consegna-dati.top/x le passo il link';
  dit(F.lienSuspect(brt) && F.lienSuspect('va sur colis-suivi-express.xyz stp') && !F.lienSuspect('https://www.vinted.fr/items/1') && !F.lienSuspect('suivi sur mondialrelay.fr') && !F.lienSuspect('Bonjour, encore dispo ? merci.'), 'F5c un lien hors domaines connus est suspect ; vinted.fr, mondialrelay.fr, un texte sans lien ne le sont pas');
  const S = await imp('api/_lib/push-serveur.js');
  const nl = S.texteServeur({ s: 'message' }, { pseudo: 'koper_test', texte: 'Hoi, is dit nog beschikbaar? 🙂', nom: 'compte_a' }, 'fr', false);
  dit(/Hoi, is dit nog beschikbaar\? 🙂/.test(nl.body) && sobre(nl, 'Hoi, is dit nog beschikbaar? 🙂'), 'F5d un message en néerlandais : le texte et l’emoji de l’acheteur gardés, rien ajouté', JSON.stringify(nl));
  const ex = S.texteServeur({ s: 'message' }, { pseudo: 'koper_test', texte: 'Super merci !', nom: '' }, 'fr', false);
  dit(/Super merci !/.test(ex.body) && sobre(ex, 'Super merci !'), 'F5e le « ! » de l’acheteur reste, aucun n’est ajouté');
  const ph = S.texteServeur({ s: 'message' }, { pseudo: 'faux_acheteur', texte: brt, nom: '' }, 'fr', false);
  dit(ph.body.startsWith('⚠️ Lien suspect, n’ouvre pas') && longueur(ph.body) <= 120, 'F5f message avec un faux lien de transporteur ⇒ « ⚠️ Lien suspect, n’ouvre pas » en tête', ph.body);
  const ok1 = S.texteServeur({ s: 'message' }, { pseudo: 'acheteur', texte: 'Le suivi : https://www.mondialrelay.fr/suivi', nom: '' }, 'fr', false);
  dit(!/Lien suspect/.test(ok1.body), 'F5g un lien de transporteur connu ne dit rien');
  const Si = await imp('api/_lib/notif-simple.js');
  for (const [prix, attendu] of [['28.00 €', 2800], ['65,00 €', 6500], ['€ 30,00', 3000]]) {
    const o = Si.texteOffreSimple({ prix: F.lireMontant(prix) / 100, pseudo: 'acheteur_test', titre: 'Basket Exemple' }, 'fr', false);
    dit(sobre(o) && new RegExp(String(attendu / 100)).test(o.title), `F5h une offre « ${prix} » : le nombre lu, une ligne sobre`, JSON.stringify(o));
  }
}

async function secours() {
  const E = await imp('api/_lib/extension-allumee.js');
  const uid = '111', allumee = [{ atMs: T0 - 60e3, comptes: [{ id: uid, site: 'vinted' }] }], eteinte = [{ atMs: T0 - 30 * 60e3, comptes: [{ id: uid, site: 'vinted' }] }];
  const d = (o) => E.decisionPushEmail({ sorte: 'vente', uid, prefs: {}, maintenant: T0, tx: '123456', ...o });
  dit(d({ presences: allumee }).sonner === false, 'F6a extension allumée sur ce compte + e-mail de vente ⇒ 0 de l’e-mail');
  dit(d({ presences: eteinte }).sonner === true, 'F6b extension éteinte + e-mail de vente ⇒ 1');
  dit(d({ presences: null }).sonner === true, 'F6c présence pas sue ⇒ l’e-mail sonne (la clé d’identité empêche le double)');
  dit(d({ presences: allumee, prefs: { capte: { ventes: false } } }).sonner === true, 'F6d extension allumée mais SES ventes coupées ⇒ l’e-mail sonne');
  dit(d({ presences: allumee, tx: '' }).sonner === false && d({ presences: null, tx: '' }).sonner === false && d({ presences: eteinte, tx: '' }).sonner === true, 'F6e sans transaction : seulement si l’extension est PROUVÉE éteinte');
  dit(E.decisionPushEmail({ sorte: 'message', uid, presences: allumee, prefs: { capte: { messages: true } }, registre: undefined, maintenant: T0 }).sonner === false, 'F6f message : extension allumée (messages allumés) ⇒ l’e-mail se tait');
  // Les deux sources ⇒ jamais 2 : la MÊME clé réservée dans `push_dedup`, dans les deux ordres.
  const C = await imp('api/_lib/push-capte.js');
  const em = sansCommentaires(lire('api/email-inbound.js'));
  const cleExt = C.cleCapte({ s: 'vente', p: 'vinted', id: '123456' });
  const cleMail = /const nouvelleVente = data\.transaction \? `tx\$\{data\.transaction\}`/.test(em) && /tag: `sale-\$\{key\}`/.test(em) ? 'sale-' + 'tx123456' : '?';
  dit(cleExt === cleMail, 'F6g la vente a la MÊME clé par l’extension et par l’e-mail (sale-tx{tx})', cleExt + ' / ' + cleMail);
  const reserve = (ks, k) => (ks.has(k) ? 0 : (ks.add(k), 1));
  const a = new Set(), b = new Set();
  dit(reserve(a, cleMail) + reserve(a, cleExt) === 1 && reserve(b, cleExt) + reserve(b, cleMail) === 1, 'F6h e-mail puis extension, et l’inverse ⇒ une seule notification');
  dit(/'push_dedup'/.test(sansCommentaires(lire('api/_lib/push-capte.js'))) && /modifierCas\('push_dedup'/.test(em), 'F6i les deux voies réservent dans le même registre `push_dedup` AVANT d’envoyer');
  dit(/const decisionVente = await pushEmailDecide\(\{ sorte: 'vente', uid: acc\.uid, tx: data\.transaction \}\);\s*if \(decisionVente && decisionVente\.sonner &&/.test(em), 'F6j l’e-mail de vente demande la règle de présence avant de sonner');
  dit(/if \(!\(await pushCategorieActive\(cat\)\)\) return;/.test(em), 'F6k un type coupé ⇒ 0 (pushOnce lit la famille d’abord)');
}

async function serveur() {
  const S = await imp('api/_lib/vinted-flux-notif.js');
  const base = (o = {}) => {
    const rows = { memo: o.memo === undefined ? { comptes: { 111: { ids: ['n:vieux'], favorisAt: 0 } } } : o.memo }, envois = [], lus = [];
    return { rows, envois, lus, deps: { prefs: o.prefs === undefined ? TOUT : o.prefs, maintenant: T0,
      lire: async (c) => { lus.push(c); if (o.illisible) return null; if (/harvest_/.test(c)) return [{ id: 'harvest_111_notifications', uid: '111', notifications: [N[30], N[200]] }]; if (/vinted_accounts/.test(c)) return [{ vinted_user_id: 111, login: 'compte_a' }]; return [{}]; },
      cas: async (id, modif) => { const n = modif(rows.memo); if (o.casKo) return null;   // le modificateur a tourné, l'écriture a échoué
        if (n === undefined) return false; rows.memo = n; return true; },
      pousser: async (n) => { envois.push(n); } } };
  };
  const b1 = base(); const r1 = await S.notifierFluxVinted(b1.deps);
  dit(r1.envoyees === 2 && b1.envois.every((n) => n.cat === 'vintedflux' && n.cle && n.url.startsWith('/?')), 'F7a deux notifications du flux, famille et lien posés', JSON.stringify(r1));
  const r2 = await S.notifierFluxVinted(b1.deps);
  dit(r2.envoyees === 0 && b1.envois.length === 2, 'F7b relancé (autre passage) ⇒ 0');
  const b3 = base({ casKo: true }); await S.notifierFluxVinted(b3.deps);
  dit(b3.envois.length === 0, 'F7c mémo pas écrit ⇒ rien envoyé');
  const b4 = base({ prefs: {} }); await S.notifierFluxVinted(b4.deps);
  dit(b4.lus.length === 0 && b4.envois.length === 0, 'F7d rien d’allumé ⇒ rien lu, rien envoyé');
  const b5 = base({ illisible: true }); await S.notifierFluxVinted(b5.deps);
  dit(b5.envois.length === 0, 'F7e flux pas lu ⇒ rien');
  const b6 = base({ memo: null }); await S.notifierFluxVinted(b6.deps);
  dit(b6.envois.length === 0 && b6.rows.memo && b6.rows.memo.comptes['111'], 'F7f première lecture : mémo posé, rien envoyé');
  dit(b1.lus.every((c) => !/select=data(&|$)/.test(c)), 'F7g aucune lecture `select=data` entière (§4.4)');
}

function branchement() {
  const sr = sansCommentaires(lire('api/ship-reminders.js'));
  dit(/data->vintedFlux=not\.is\.null/.test(sr) && /async function passageFluxVinted[\s\S]{0,1200}notifierFluxVinted\(/.test(sr) && /fluxVinted = await passageFluxVinted\(/.test(sr), 'F8a le passage de 15 min lit le flux, seulement chez qui a allumé un type');
  dit(/vintedflux: 'messages'/.test(lire('api/_lib/notif-textes.js')), 'F8b la famille « Messages » porte le flux (son interrupteur de famille)');
  const rg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  dit(/TYPES_FLUX_VRM\.map\(t => \{ const on = typeFluxAllume\(prefs, t\)/.test(rg) && /data-np-flux=\{t\}/.test(rg), 'F8c un interrupteur par type dans Notifications');
  dit(/prefs\.vintedFlux\[type\] === true/.test(lire('api/_lib/vinted-flux.js')), 'F8d seul `true` allume (éteint par défaut)');
  dit(/avecAvertissement\(/.test(sansCommentaires(lire('api/email-inbound.js'))) && /avecAvertissement\(/.test(sansCommentaires(lire('api/_lib/push-serveur.js'))), 'F8e le lien suspect est dit par l’e-mail de message et par la veille');
}

const MUT = [
  ['allumé par défaut', 'api/_lib/vinted-flux.js', 'prefs.vintedFlux[type] === true', 'prefs.vintedFlux[type] !== false'],
  ['la première lecture sonne', 'api/_lib/vinted-flux.js', "  const amorce = !memoCompte || typeof memoCompte !== 'object';", '  const amorce = false;'],
  ['la même notification deux fois', 'api/_lib/vinted-flux.js', '    if (vus.has(k)) continue;\n', ''],
  ['« laisser une évaluation » revient (ajoutée aux types, garde ôtée)', 'api/_lib/vinted-flux.js', [["  200: { type: 'evaluation' },", "  200: { type: 'evaluation' }, 290: { type: 'evaluation' }, 295: { type: 'evaluation' },"], ['      if (TYPES_REFUSES[t]) continue;                                    // refusé le 11 oct. : jamais\n', '']]],
  ['favoris un par un', 'api/_lib/vinted-flux.js', "      if (def.groupe === 'heure') attente.push(e); else envois.push(e);", '      envois.push(e);'],
  ['« ! » ajouté', 'api/_lib/vinted-flux.js', "const phrase = e.n > 1 ? `${e.n} nouveaux favoris` : e.phrase;", "const phrase = e.n > 1 ? `${e.n} nouveaux favoris` : e.phrase + ' !';"],
  ['emoji ajouté', 'api/_lib/vinted-flux.js', "const phrase = e.n > 1 ? `${e.n} nouveaux favoris` : e.phrase;", "const phrase = e.n > 1 ? `${e.n} nouveaux favoris` : '✨ ' + e.phrase;"],
  ['ligne trop longue (aucune coupe)', 'api/_lib/vinted-flux.js', "body: [couper(phrase, Math.max(30, place)), suf]", "body: [phrase, suf]"],
  ['compte dit même seul', 'api/_lib/vinted-flux.js', "const qui = plusieursComptes && /^", "const qui = /^"],
  ['montant lu comme chaîne', 'api/_lib/vinted-flux.js', "  n = entier.replace(/[.,]/g, '') + (dec ? '.' + dec[1] : '');", "  n = n.replace(',', '.');"],
  ['lien suspect non dit', 'api/_lib/vinted-flux.js', 'export const avecAvertissement = (corps, texteMessage) => (lienSuspect(texteMessage) ?', 'export const avecAvertissement = (corps, texteMessage) => (false ?'],
  ['e-mail sonne extension allumée', 'api/_lib/extension-allumee.js', "    return { sonner: false, raison: 'extension allumée sur ce compte — elle sonne' };\n  }\n  const champ", "    return { sonner: true, raison: 'x' };\n  }\n  const champ"],
  ['e-mail sans transaction sonne', 'api/_lib/extension-allumee.js', "    if (!aTx) return porte === false ?", "    if (!aTx) return true ?"],
  ['e-mail de vente sans la règle', 'api/email-inbound.js', 'if (decisionVente && decisionVente.sonner && !(await', 'if (decisionVente && !(await'],
  ['envoyé sans mémo écrit', 'api/_lib/vinted-flux-notif.js', "  if (r !== true) return { fait: false, raison:", "  if (false) return { fait: false, raison:"],
];

(async () => {
  if (PROUVE && !ENFANT) {
    let rouges = 0;
    for (const [nom, f, a, b] of MUT) {
      const p = path.join(R, f), t = fs.readFileSync(p, 'utf8');
      const paires = Array.isArray(a) ? a : [[a, b]];
      if (paires.some(([x]) => !t.includes(x))) { console.log('❌ mutation impossible (motif absent) : ' + nom); process.exit(2); }
      fs.writeFileSync(p, paires.reduce((acc, [x, y]) => acc.replace(x, y), t));
      let rouge = false;
      try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_FLUX_ENFANT: '1' }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      finally { fs.writeFileSync(p, t); }
      console.log((rouge ? '  ✅ rouge : ' : '  ❌ RESTE VERT : ') + nom); if (rouge) rouges++;
    }
    console.log(rouges === MUT.length ? `✅ --prouve : ${rouges}/${MUT.length} mutations rougissent` : `❌ --prouve : ${MUT.length - rouges} mutation(s) restent vertes`);
    process.exit(rouges === MUT.length ? 0 : 1);
  }
  if (!ENFANT) console.log('── Le flux de Vinted, sobre (règle exécutée, données inventées)'); await regle();
  if (!ENFANT) console.log('── L’e-mail en secours, jamais deux fois'); await secours();
  if (!ENFANT) console.log('── Le serveur (fausse base, faux envoi)'); await serveur();
  if (!ENFANT) console.log('── Le branchement'); branchement();
  if (!ENFANT) console.log(`\n${ko ? '❌' : '✅'} audit-vinted-flux : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
