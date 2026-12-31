#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « PERSONNE N'A VU CETTE ANNONCE DEPUIS N JOURS → BAISSER À X € ? » (1er déc. 2026, lot baisse-notif)
// ════════════════════════════════════════════════════════════════════════════
//  R  la RÈGLE (src/baisseProposee.js), exécutée : jours MESURÉS seulement ; X = la règle de baisse existante (`baisseDue`,
//     % de SA règle de compte) ; jamais sous le plancher (prix mini, sinon SA règle générale sur le prix de référence — 23 déc.) ; ni l'un ni l'autre ⇒ rien ;
//     règle allumée ⇒ rien (l'extension baisse déjà) ; « Ne plus proposer » par identité ; une par annonce et par période ;
//     la garde du prix ; 50 annonces au même titre ⇒ chacune SA proposition (§5) ; la liste envoyée au serveur sans titre ;
//  S  le SERVEUR (api/_lib/baisse-notif.js + api/push.js action `baisse`), exécuté avec une fausse base : allumée par défaut,
//     éteinte par `push_prefs.baisse === false`, mémo illisible ou pas écrit ⇒ rien, une par annonce et par période, une
//     notification par jour, aucun titre dans la notification ;
//  A  l'APP : la carte dans Annonces, « Baisser » = SA confirmation puis LA porte (sinon le panneau), « Ne plus proposer »,
//     SYNC_KEYS, Paramètres → Notifications, textes par tr() ;
//  M  MUTATIONS : chaque règle réaffaiblie ⇒ rouge.
//  Données inventées (le dépôt est public). Lancer : node scripts/audit-baisse-proposee.cjs [--racine <arbre>]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = (() => { const i = process.argv.indexOf('--racine'); return i > 0 ? path.resolve(process.argv[i + 1]) : path.join(__dirname, '..'); })();
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.stack || e).slice(0, 300)); } };
const lire = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8'); } catch (_) { return ''; } };
const JOUR = 864e5;
const T0 = Date.parse('2026-12-01T10:00:00Z');

function batterieRegle(M, noter) {
  let e = 0;
  const v = (c, l, d) => { if (!c) e++; if (noter) dit(c, l, d); };
  const art = (o = {}) => ({ numero: '41', titre: 'Baskets de banc', prixMini: null, achat: 30, annonces: [{ site: 'vinted', compte: '111', id: '50001', prix: 60, etat: 'enligne' }], ...o });
  const x = (a) => a.annonces[0];
  // (23 déc.) le plancher sans prix mini est SA règle générale (55 % par défaut ici, ⇒ 33 € sur 60 €) — plus l'achat + 10 %.
  const RG = (pct) => ({ v: 1, pct });
  const P = (a, o = {}) => M.propositionDe({ article: a, annonce: x(a), jours: 6, maintenant: T0, regleGenerale: RG(55), ...o });
  let p = P(art());
  v(!p.non && p.prixC === 6000 && p.vouluC === 5700 && p.cle === 'vinted:111:50001' && p.deja === false, 'R1 6 j sans vue, 60 €, règle par défaut (−5 %) ⇒ « baisser à 57 € »', JSON.stringify(p));
  v(P(art(), { jours: null }).non === 'vue' && P(art(), { jours: 0 }).non === 'vue', 'R2 jours pas mesurés (« pas su ») ⇒ aucune proposition');
  p = P(art({ achat: 52 }), { regleGenerale: RG(96) });
  v(!p.non && p.vouluC === 5800 && p.plancher.de === 'regle', 'R3 jamais sous SA règle générale : 57 € remonté au plancher 58 € (96 % de 60 €)', JSON.stringify(p));
  v(P(art({ achat: 56 }), { regleGenerale: RG(100) }).non === 'au-plancher', 'R4 déjà au plancher (règle 100 % ≥ prix) ⇒ rien', JSON.stringify(P(art({ achat: 56 }), { regleGenerale: RG(100) })));
  p = P(art({ prixMini: 58, achat: 10 }));
  v(!p.non && p.vouluC === 5800 && p.plancher.de === 'mini', 'R5 le prix mini passe avant l’achat : 57 € remonté à 58 €', JSON.stringify(p));
  v(P(art({ prixMini: null, achat: 30 }), { regleGenerale: null }).non === 'sans-plancher', 'R6 ni prix mini ni règle générale (même avec un prix d’achat) ⇒ AUCUNE proposition');
  v(P(art(), { regleGenerale: RG(90), prixRefs: { 'vinted:50001': 10000 } }).non === 'au-plancher' && !P(art(), { regleGenerale: RG(90) }).non,
    'R6b le PRIX DE RÉFÉRENCE (100 €, vu avant une baisse) : règle 90 % ⇒ plancher 90 € ≥ 60 € ⇒ rien (témoin sans référence : proposée)');
  const regles = { v: 1, comptes: { 111: { actif: false, pct: 15, jours: 30 } } };
  p = P(art({ achat: 10 }), { regles });
  v(!p.non && p.vouluC === 5100 && p.periode === 30, 'R7 le % et la période de SA règle de compte (15 %, 30 j) : 51 €', JSON.stringify(p));
  v(P(art(), { regles: { v: 1, comptes: { 111: { actif: true, pct: 5, jours: 14 } } } }).non === 'regle', 'R8 règle ALLUMÉE sur le compte ⇒ rien (l’extension baisse déjà seule)');
  v(P(art(), { jamais: { 'vinted:111:50001': T0 - JOUR } }).non === 'jamais' && !P(art(), { jamais: { 'vinted:111:50002': 1 } }).non, 'R9 « Ne plus proposer » par identité (une autre annonce reste proposée)');
  const prop = { 'vinted:111:50001': { at: T0 - 3 * JOUR, prixC: 6000, vouluC: 5700 } };
  p = P(art(), { proposees: prop });
  v(!p.non && p.deja === true && p.vouluC === 5700, 'R10 dans la période, prix inchangé : la même proposition (pas une neuve)', JSON.stringify(p));
  const a2 = art(); a2.annonces[0].prix = 57;
  v(P(a2, { proposees: prop }).non === 'periode', 'R11 dans la période, prix baissé ⇒ plus rien (jamais une 2ᵉ baisse dans la période)');
  p = P(a2, { proposees: { 'vinted:111:50001': { at: T0 - 15 * JOUR, prixC: 6000, vouluC: 5700 } } });
  v(!p.non && p.deja === false && p.vouluC === 5400, 'R12 la période (14 j) passée : une proposition neuve', JSON.stringify(p));
  v(P(art({ achat: 10 }), { regles, seuilGarde: 10 }).non === 'garde', 'R13 la garde du prix (seuil 10 %) bloquerait −15 % ⇒ jamais proposé');
  const a3 = art(); a3.annonces[0].etat = 'aconfirmer';
  v(P(a3).non === 'pas-en-ligne', 'R14 pas « en ligne » (à confirmer) ⇒ rien');
  // 50 articles au même titre : chacune sa proposition, à SON prix (§5).
  const arts = Array.from({ length: 50 }, (_, i) => ({ numero: String(i + 1), titre: 'Même titre', achat: 10, prixMini: null, annonces: [{ site: 'vinted', compte: '111', id: String(60000 + i), prix: 40 + i, etat: 'enligne' }] }));
  const l = M.propositionsBaisse(arts, { joursDe: (y) => (Number(y.id) % 2 ? 7 : null), maintenant: T0, regleGenerale: RG(55) });
  v(l.length === 25 && l.every((q) => { const a = arts.find((z) => z.annonces[0].id === q.id); return q.prixC === Math.round(a.annonces[0].prix * 100) && q.num === a.numero; }), 'R15 50 annonces au même titre : seules les mesurées, chacune SON prix et SON N° (jamais par le titre)', String(l.length));
  v(M.propositionsBaisse(arts, { joursDe: () => 7, comptesExclus: new Set(['111']), maintenant: T0, regleGenerale: RG(55) }).length === 0, 'R16 un compte d’achats (rôle) n’a aucune proposition');
  const n = M.noterProposees({ vieux: { at: T0 - 70 * JOUR } }, [{ cle: 'vinted:1:1234', prixC: 10, vouluC: 9, deja: false }, { cle: 'vinted:1:5678', deja: true }], T0);
  v(n.neuves === 1 && n.proposees['vinted:1:1234'].at === T0 && !n.proposees['vinted:1:5678'] && !n.proposees.vieux, 'R17 la période s’ouvre pour les NEUVES seulement ; les vieilles (> 60 j) partent');
  const pp = M.propositionsPropres([{ cle: 'vinted:111:50001', prixC: 6000, vouluC: 5700, jours: 6, num: '41', titre: 'Secret', periode: 99 }, { cle: 'x', prixC: 1, vouluC: 2, jours: 1 }, { cle: 'vinted:1:1234', prixC: 5000, vouluC: 5000, jours: 3 }]);
  v(pp.length === 1 && !('titre' in pp[0]) && pp[0].periode === 30, 'R18 la liste du serveur rebâtie : aucun titre, une hausse ou une identité mal formée écartée, période bornée', JSON.stringify(pp));
  const t1 = M.texteBaisse([{ prixC: 6000, vouluC: 5700, jours: 6, num: '41', titre: 'Secret' }]);
  v(t1 && /depuis 6 jours/.test(t1.title) && /60 € à 57 €/.test(t1.body) && /N°41/.test(t1.body) && !/Secret/.test(JSON.stringify(t1)), 'R19 « Personne n’a vu cette annonce depuis 6 jours » · « Baisser de 60 € à 57 € ? » — jamais le titre', JSON.stringify(t1));
  return e;
}

async function batterieServeur(cheminLib, noter) {
  let e = 0;
  const v = (c, l, d) => { if (!c) e++; if (noter) dit(c, l, d); };
  const A = await import('file://' + cheminLib + '?' + Math.random());
  const base = (o = {}) => {
    const rows = { ...(o.rows || {}) }; const pushes = [];
    return { rows, pushes, deps: { prefs: async () => (o.prefs === undefined ? null : o.prefs), getRow: async (id) => (o.memoKO ? undefined : (rows[id] === undefined ? null : rows[id])),
      ecrire: async (id, d) => { if (o.ecrireKO) return false; rows[id] = JSON.parse(JSON.stringify(d)); return true; }, pousser: async (n) => { pushes.push(n); return { sent: 1 }; }, active: async () => o.active !== false } };
  };
  const props = [{ cle: 'vinted:111:50001', prixC: 6000, vouluC: 5700, jours: 6, num: '41', periode: 14, titre: 'Titre secret' }];
  let b = base(); let r = await A.notifierBaisses({ propositions: props, ...b.deps, maintenant: T0 });
  v(r.envoye && b.pushes.length === 1 && b.pushes[0].cat === 'baisse' && /depuis 6 jours/.test(b.pushes[0].title) && /cible=baisse/.test(b.pushes[0].url) && !/secret/i.test(JSON.stringify(b.pushes[0])), 'S1 allumée par défaut : UNE notification, catégorie « baisse », vers Annonces, sans titre', JSON.stringify(b.pushes));
  v(b.rows.vrm_baisse_dit && b.rows.vrm_baisse_dit.cles['vinted:111:50001'] === T0, 'S2 le mémo retient l’annonce (écrit avant l’envoi)');
  r = await A.notifierBaisses({ propositions: props, ...b.deps, maintenant: T0 + 2 * JOUR });
  v(!r.envoye && b.pushes.length === 1, 'S3 la même annonce dans sa période ⇒ rien (même un autre jour)', JSON.stringify(r));
  r = await A.notifierBaisses({ propositions: [{ ...props[0], cle: 'vinted:111:50002' }], ...b.deps, maintenant: T0 + 3600e3 });
  v(!r.envoye && b.pushes.length === 1, 'S4 une seule notification par jour (une autre annonce attend demain)', JSON.stringify(r));
  r = await A.notifierBaisses({ propositions: props, ...b.deps, maintenant: T0 + 15 * JOUR });
  v(r.envoye && b.pushes.length === 2, 'S5 la période passée : elle peut être reproposée', JSON.stringify(r));
  b = base({ prefs: { baisse: false } }); r = await A.notifierBaisses({ propositions: props, ...b.deps, maintenant: T0 });
  v(!r.envoye && !b.pushes.length && !b.rows.vrm_baisse_dit, 'S6 `push_prefs.baisse === false` ⇒ rien envoyé, rien écrit');
  b = base({ active: false }); r = await A.notifierBaisses({ propositions: props, ...b.deps, maintenant: T0 });
  v(!r.envoye && !b.pushes.length, 'S7 famille « Rappels » coupée ⇒ rien');
  b = base({ memoKO: true }); r = await A.notifierBaisses({ propositions: props, ...b.deps, maintenant: T0 });
  v(!r.envoye && !b.pushes.length, 'S8 mémo illisible ⇒ rien envoyé');
  b = base({ ecrireKO: true }); r = await A.notifierBaisses({ propositions: props, ...b.deps, maintenant: T0 });
  v(!r.envoye && !b.pushes.length, 'S9 mémo pas écrit ⇒ rien envoyé (réserver avant d’envoyer)');
  b = base(); r = await A.notifierBaisses({ propositions: [{ cle: 'vinted:1:1234', prixC: 5000, vouluC: 6000, jours: 3 }], ...b.deps, maintenant: T0 });
  v(!r.envoye && !b.pushes.length, 'S10 une « baisse » qui monterait le prix n’est jamais annoncée');
  b = base(); r = await A.notifierBaisses({ propositions: [props[0], { ...props[0], cle: 'vinted:111:50003', num: '' }], ...b.deps, maintenant: T0 });
  v(r.envoye && b.pushes.length === 1 && /^2 annonces/.test(b.pushes[0].title), 'S11 plusieurs ⇒ une notification groupée', b.pushes[0] && b.pushes[0].title);
  return e;
}

(async () => {
  const regle = path.join(R, 'src', 'baisseProposee.js');
  const lib = path.join(R, 'api', '_lib', 'baisse-notif.js');
  await essaie('R', async () => {
    if (!fs.existsSync(regle)) { dit(false, 'R0 la règle src/baisseProposee.js existe'); return; }
    batterieRegle(await import('file://' + regle), true);
  });
  await essaie('S', async () => {
    if (!fs.existsSync(lib)) { dit(false, 'S0 le serveur api/_lib/baisse-notif.js existe'); return; }
    await batterieServeur(lib, true);
    const push = lire('api/push.js');
    dit(/body\.action === 'baisse'/.test(push) && /notifierBaissesDuVendeur\(body\)/.test(push), 'S12 /api/push sait l’action `baisse`');
    const T = await import('file://' + path.join(R, 'api', '_lib', 'notif-textes.js'));
    dit(T.FAMILLE_DE.baisse === 'rappels', 'S13 catégorie « baisse » dans la famille « Rappels »');
  });
  await essaie('A', async () => {
    const ae = lire('src/ecrans/AnnoncesEgalite.jsx').replace(/^\s*\/\/[^\n]*/gm, '');
    dit(/propositionsBaisse\(modele\.articles, \{ joursDe: plusVueAnnonce,/.test(ae) && /regles: load\(CLE_REGLE_BAISSE/.test(ae), 'A1 les propositions : « plus vue » (relevés lus) et SA règle de compte');
    dit(/agirOuPanneau\(\{ site: 'vinted', compte: p\.compte, distGeste: 'prix', geste: 'baisser', args: \{ id: p\.id, prix: p\.vouluC \/ 100, prixAvant: p\.prixC \/ 100 \}/.test(ae) && /confirmer: \(\) => askConfirm\(/.test(ae) && /panneau: \(\) => ouvrirPanneau\(\{ site: 'vinted', compte: p\.compte, page: 'prix'/.test(ae), 'A2 « Baisser » : SA confirmation, puis LA porte (l’extension, ses plafonds) au nom du compte de l’annonce, sinon le panneau');
    dit(/(?:save\(CLE_BAISSE_JAMAIS, avecJamais\(|modifierCle\(CLE_BAISSE_JAMAIS, \{\}, \(c\) => avecJamais\(c, p\.cle\)\))/.test(ae) && /enAttente=\{<>\{carteBaisses\}/.test(ae), 'A3 « Ne plus proposer » rangé par identité ; la carte en tête d’Annonces');
    dit(/(?:save\(CLE_BAISSE_PROPOSEES, r\.proposees\);|modifierCle\(CLE_BAISSE_PROPOSEES, \{\}, \(c\) => noterProposees\(c, neuves\)\.proposees\);)[\s\S]{0,400}action: 'baisse'/.test(ae), 'A4 la période s’ouvre AVANT l’appel au serveur (rejoué : rien ne repart)');   // (29 déc.) `modifierCle` = la même écriture, par la file de sa clé
    const app = lire('src/App.jsx');
    dit(/'vrm_baisse_jamais', 'vrm_baisse_proposees',/.test(app), 'A5 les deux mémoires sur tous ses appareils (SYNC_KEYS)');
    const reg = lire('src/ecrans/Reglages.jsx');
    dit(/data-np-baisse=/.test(reg) && /suite\.baisse = false/.test(reg) && /tr\('baisseProp\.notif\.titre'\)/.test(reg), 'A6 Paramètres → Notifications : « Baisse proposée » (allumée par défaut)');
    const c = lire('src/natif/ecrans/BaissesProposees.jsx');
    dit(/data-baisse-baisser/.test(c) && /data-baisse-jamais/.test(c) && !/>[A-Za-zÀ-ÿ][^<{]*</.test(c.replace(/\/\/[^\n]*/g, '')), 'A7 la carte : deux gestes, aucun texte en dur (tr)');
  });
  await essaie('M', async () => {
    if (!fs.existsSync(regle) || !fs.existsSync(lib)) { dit(false, 'M0 rien à muter'); return; }
    const src = fs.readFileSync(regle, 'utf8');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'baisse-mut-'));
    // Les imports relatifs du module doivent marcher depuis le dossier temporaire : chemins absolus.
    const abs = (t) => t.replace(/from '\.\/(\w+\.js)'/g, (m0, f) => `from '${'file://' + path.join(R, 'src', f)}'`);
    const MUT = [
      ['jours non mesurés acceptés', "if (!(Number.isInteger(jours) && jours > 0)) return { non: 'vue' };", ''],
      ['règle allumée ignorée', "if (regleBaisseDe(regles, x.compte)) return { non: 'regle' };", ''],
      ['« Ne plus proposer » ignoré', "if (objet(jamais)[cle]) return { non: 'jamais' };", ''],
      ['prix du moment au lieu du prix de référence', "prixC: prixReferenceDe(prixRefs, 'vinted:' + str(x.id), prixC)", 'prixC: prixC'],
      ['sans plancher : proposé quand même', "if (!plancher) return { non: 'sans-plancher' };", "if (!plancher) return { cle, compte: str(x.compte), id: str(x.id), prixC, vouluC: prixC - 100, jours, deja: false };"],
      ['période ignorée', "if (dansPeriode && !(Number.isInteger(deja.prixC) && deja.prixC === prixC)) return { non: 'periode' };", ''],
      ['garde du prix ignorée', "if (!g.ok) return { non: 'garde' };", ''],
      ['titre envoyé au serveur', "out.push({ cle: o.cle, prixC,", "out.push({ titre: o.titre, cle: o.cle, prixC,"],
    ];
    for (const [nom, de, vers] of MUT) {
      if (!src.includes(de)) { dit(false, `M · « ${nom} » : motif introuvable`, de); continue; }
      const f = path.join(tmp, `m-${Math.random().toString(36).slice(2)}.mjs`);
      fs.writeFileSync(f, abs(src.replace(de, vers)));
      let e; try { e = batterieRegle(await import('file://' + f), false); } catch (_) { e = 1; }
      dit(e > 0, `M · « ${nom} » ⇒ rouge`, `${e} contrôle(s)`);
    }
    const srcLib = fs.readFileSync(lib, 'utf8');
    const MUTS = [
      ['éteinte ignorée', "if (!baisseAllumee(await prefs())) return", 'if (false) return'],
      ['mémo illisible ignoré', "if (memo === undefined) return", 'if (false) return'],
      ['envoyé sans réserver', "if (!(await ecrire(MEMO_BAISSE_DIT,", 'if (false && !(await ecrire(MEMO_BAISSE_DIT,'],
      ['période du serveur ignorée', 'const neuves = l.filter((p) => !(cles[p.cle] && maintenant - cles[p.cle] < p.periode * JOUR));', 'const neuves = l;'],
      ['plusieurs par jour', "if (m.jour === jour) return", 'if (false) return'],
    ];
    for (const [nom, de, vers] of MUTS) {
      if (!srcLib.includes(de)) { dit(false, `M · « ${nom} » : motif introuvable`, de); continue; }
      const f = path.join(path.dirname(lib), `.mut-baisse-${Math.random().toString(36).slice(2)}.js`);
      fs.writeFileSync(f, srcLib.replace(de, vers));
      let e; try { e = await batterieServeur(f, false); } catch (_) { e = 1; } finally { fs.rmSync(f, { force: true }); }
      dit(e > 0, `M · « ${nom} » ⇒ rouge`, `${e} contrôle(s)`);
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  });
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
