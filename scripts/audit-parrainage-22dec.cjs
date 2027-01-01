#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE PARRAINAGE DU 22 DÉC. (décisions de Julien), EXÉCUTÉ
//  node scripts/audit-parrainage-22dec.cjs
//    D1 « jamais deux fois le même virement » : la règle pure `decisionVersement` (rien dû ⇒
//       deja-verse, plus que dû ⇒ depasse), la référence `referenceVirement` (stable, « -n+1 »),
//       l'alerte `versementRecent` (même montant < 30 j) ; et `noterVerseParrain` EXÉCUTÉ sur un
//       faux PostgREST : 2e appel refusé 409, montant > dû refusé 409, une seule ligne écrite ;
//    D2 plus d'IBAN : `poserIban` répond 410 sans rien écrire ; l'écran du parrain n'a plus de
//       formulaire IBAN ; « Retirer mes gains » ⇒ « Demande envoyée » ;
//    D3 le code tapé à l'inscription : `codeParrainSaisi` / `etatCodeSaisi` (inconnu, fermé, pas su,
//       valide) et le champ du formulaire d'inscription rangé dans `CLE_PARRAIN` ;
//    D4 l'Administration porte la tuile « Dû aux parrains » (« — » si pas su, jamais 0,00 €).
//  Échoue sur le code d'avant (fonctions absentes, 2e « Versé » accepté) — voir le récit.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const RACINE = process.env.BANC_RACINE || path.join(__dirname, '..');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 240) : '')); };
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href);

(async () => {
  const J = 86400000, NOW = Date.parse('2026-12-22T12:00:00Z');
  // ── D1 la règle pure ────────────────────────────────────────────────────
  let R = {};
  try { R = await imp('api/_lib/parrainage-regle.js'); } catch (e) { dit(false, 'D1 la règle se charge', e.message); }
  const f = (n) => typeof R[n] === 'function';
  dit(f('decisionVersement') && f('referenceVirement') && f('versementRecent'), 'D1 les trois règles existent');
  if (f('decisionVersement')) {
    dit(R.decisionVersement({ resteCentimes: 0, centimes: 5085 }).refus === 'deja-verse', 'D1 rien dû ⇒ deja-verse (2e clic sur « Payé »)');
    dit(R.decisionVersement({ resteCentimes: 5000, centimes: 5001 }).refus === 'depasse', 'D1 un centime de plus que le dû ⇒ depasse');
    dit(R.decisionVersement({ resteCentimes: 5085, centimes: 5085 }).ok === true && R.decisionVersement({ resteCentimes: 9000, centimes: 5085 }).ok === true, 'D1 le dû exact, ou moins : accepté');
  }
  if (f('referenceVirement')) {
    const a = R.referenceVirement('K7M2PQRS', 0), b = R.referenceVirement('K7M2PQRS', 0), c = R.referenceVirement('K7M2PQRS', 2);
    dit(a === 'VRM P-K7M2PQ-1' && a === b && c === 'VRM P-K7M2PQ-3', 'D1 référence stable « VRM P-K7M2PQ-1 », 3e versement « -3 »', [a, c]);
  }
  if (f('versementRecent')) {
    const vs = [{ montant_centimes: 5085, cree: new Date(NOW - 29 * J).toISOString(), verse_le: '2026-11-23' }];
    dit(!!R.versementRecent(vs, 5085, NOW) && !R.versementRecent(vs, 5086, NOW) && !R.versementRecent(vs, 5085, NOW + 2 * J), 'D1 même montant il y a 29 j ⇒ alerte ; autre montant, ou 31 j ⇒ rien');
  }

  // ── D1 `noterVerseParrain` EXÉCUTÉ (faux PostgREST minimal, aucune donnée réelle) ──
  const P = 'aaaaaaaa-0000-4000-8000-0000000000a1', F = 'aaaaaaaa-0000-4000-8000-0000000000f1';
  const T = {
    parrainage_gains: Array.from({ length: 15 }, (_, i) => ({ facture: 'in_' + i, parrain: P, filleul: F, montant_centimes: 339, facture_centimes: 1699, paye_le: new Date(NOW - (60 - i) * J).toISOString(), mois: '2026-10', due_le: new Date(NOW - (46 - i) * J).toISOString(), annulee_le: null, rembourse_centimes: null, credite_le: null, credit_centimes: null })),
    parrainage_choix: [{ parrain: P, mode: 'virement', le: new Date(NOW - 90 * J).toISOString() }],
    parrainage_versements: [],
    parrainages: [{ filleul: F, parrain: P, credit_filleul_le: new Date(NOW - 50 * J).toISOString(), refus: null }],
    abonnements: [{ owner: P, statut: 'active' }],
    parrainage_iban: [],
  };
  const ecrits = [];
  process.env.SUPABASE_URL = 'https://faux.supabase.test'; process.env.SUPABASE_SERVICE_KEY = 'cle-de-banc';
  global.fetch = async (url, o = {}) => {
    const u = new URL(String(url)), table = u.pathname.split('/rest/v1/')[1], m = o.method || 'GET';
    const rep = (j, s = 200) => new Response(JSON.stringify(j), { status: s, headers: { 'content-type': 'application/json' } });
    if (!(table in T)) return rep({ code: 'PGRST205', message: 'schema cache' }, 404);
    if (m === 'GET') {
      let l = T[table];
      for (const [k, v] of u.searchParams) { const e = /^eq\.(.*)$/.exec(v); if (e) l = l.filter((x) => String(x[k]) === e[1]); }
      return rep(l);
    }
    if (m === 'POST') {
      const b = JSON.parse(o.body);
      // La clé primaire `id` de parrainage_versements (049) : un doublon est refusé comme Postgres (23505).
      await new Promise((r) => setTimeout(r, 5));   // les deux requêtes concurrentes ont lu AVANT d'écrire
      for (const x of b) { if (x.id && T[table].some((y) => y.id === x.id)) return rep({ code: '23505', message: 'duplicate key value violates unique constraint' }, 409); }
      for (const x of b) { T[table].push({ id: x.id || 'auto-' + Math.random(), ...x }); ecrits.push([table, x]); }
      return rep(null, 201);
    }
    return rep({}, 405);
  };
  let G = {};
  try { G = await imp('api/_lib/parrainage-gains.js'); } catch (e) { dit(false, 'D1 parrainage-gains se charge', e.message); }
  if (typeof G.noterVerseParrain === 'function') {
    const le = '2026-12-22';
    const trop = await G.noterVerseParrain({ parrain: P, centimes: 5086, le }, NOW);
    dit(trop.http === 409 && trop.corps.raison === 'depasse' && !T.parrainage_versements.length, 'D1 « Payé » 50,86 € pour 50,85 € dus : 409 depasse, rien écrit', JSON.stringify(trop));
    const [a, b] = await Promise.all([G.noterVerseParrain({ parrain: P, centimes: 5085, le }, NOW), G.noterVerseParrain({ parrain: P, centimes: 5085, le }, NOW)]);
    dit([a.http, b.http].sort().join() === '200,409' && [a, b].some((x) => x.corps.raison === 'deja-verse') && T.parrainage_versements.length === 1, 'D1 deux appels SIMULTANÉS : un noté, l’autre refusé 409 deja-verse, UNE ligne', JSON.stringify([a, b, T.parrainage_versements.length]));
    const deux = await G.noterVerseParrain({ parrain: P, centimes: 5085, le }, NOW);
    dit(deux.http === 409 && deux.corps.raison === 'deja-verse' && T.parrainage_versements.length === 1, 'D1 un 3e appel ensuite : refusé 409 deja-verse, toujours UNE ligne', JSON.stringify([deux, T.parrainage_versements.length]));
    if (typeof G.idVersement === 'function') dit(G.idVersement(P, 1) === G.idVersement(P, 1) && G.idVersement(P, 1) !== G.idVersement(P, 2) && /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(G.idVersement(P, 1)), 'D1 l’id du versement est déterminé (parrain, n°) : un uuid valide pour la clé primaire');
    if (typeof G.poserIban === 'function') {
      const n = ecrits.length;
      const ib = await G.poserIban(P, 'FR7630006000011234567890189', 'Camille Martin', NOW);
      dit(ib.http === 410 && ib.raison === 'retire' && ecrits.length === n && !T.parrainage_iban.length, 'D2 poserIban : 410 « retiré », rien écrit', JSON.stringify(ib));
    }
  } else dit(false, 'D1 noterVerseParrain exporté');

  // ── D2 l'écran du parrain ───────────────────────────────────────────────
  const ecran = lire('src/parrainage/EcranParrainage.jsx');
  dit(!/FeuilleIban|data-parrainage-iban|action:\s*'iban'/.test(ecran), 'D2 l’écran ne demande plus d’IBAN (ni feuille, ni rangée, ni envoi)');
  dit(/data-parrainage-retirer/.test(ecran) && /parrain\.retrait\.envoye/.test(ecran) && /virementPret/.test(ecran), 'D2 « Retirer mes gains » (dès le seuil) ⇒ « Demande envoyée »');
  dit(/data-parrain-reference/.test(ecran) && /indisponible/.test(ecran) && /recentMemeMontant/.test(ecran) && !/data-parrain-iban/.test(ecran), 'D1 côté Julien : référence à copier, « Payé » grisé, alerte < 30 j, aucun IBAN');
  const fr = fs.readFileSync(path.join(RACINE, 'src/i18n/langues/fr/parrainage.js'), 'utf8');
  // (22 déc., fusion) « Julien » ne s'affiche jamais chez un autre vendeur (audit-vendeur-neutre) : c'est VRM qui contacte.
  dit(/"parrain\.retrait\.envoye": "Demande envoyée\. VRM te contacte pour le virement\."/.test(fr) && !/Julien/.test(fr), 'D2 la phrase mot pour mot (« VRM te contacte », jamais un prénom)');

  // ── D3 le code tapé à l'inscription ─────────────────────────────────────
  let Pa = {};
  try { Pa = await imp('src/parrainage/parrainage.js'); } catch (e) { dit(false, 'D3 parrainage.js se charge', e.message); }
  if (typeof Pa.etatCodeSaisi === 'function' && typeof Pa.codeParrainSaisi === 'function') {
    dit(Pa.codeParrainSaisi(' k7m2-pqrs ') === 'K7M2PQRS' && Pa.codeParrainSaisi('K7M2PQRSXX') === 'K7M2PQRS', 'D3 le code tapé : majuscules, sans espace ni tiret, 8 signes');
    const e = Pa.etatCodeSaisi;
    dit(e('', null) === '' && e('K7M', null) === 'court' && e('K7M2PQR0', null) === 'inconnu' && e('K7M2PQRS', undefined) === 'verif', 'D3 vide, pas fini, signe interdit (0), en cours');
    dit(e('K7M2PQRS', { ouvert: true, connu: false }) === 'inconnu' && e('K7M2PQRS', { ouvert: false, connu: false }) === 'ferme' && e('K7M2PQRS', null) === 'pasSu' && e('K7M2PQRS', { ouvert: true, connu: true }) === 'ok', 'D3 inconnu, fermé, pas su, valide');
  } else dit(false, 'D3 codeParrainSaisi / etatCodeSaisi exportés');
  const cx = lire('src/ecrans/Connexion.jsx');
  dit(/mode==='up'(?: && !codeDansCarte)?(?: && \(voirCode \|\| changerCode \|\| !!codeParrain\))? && \(\s*<label[^>]*data-cx-code-parrain/.test(cx) && /lireApercuParrain\(c\)/.test(cx) && /localStorage\.setItem\(CLE_PARRAIN, c\)/.test(cx) && /localStorage\.setItem\(CLE_PARRAIN, codeParrain\)/.test(cx), 'D3 le champ « Code de parrainage » (inscription), vérifié, rangé comme le lien');
  dit(/\['inconnu', 'ferme'\]\.includes\(etatCodeParrain\)/.test(cx), 'D3 un code inconnu ou fermé ne part pas avec le compte (l’inscription reste possible)');
  const pr = lire('api/_lib/parrainage.js');
  dit(/String\(parrain\) === String\(u\.id\)\) return \{ ok: false, http: 400, raison: 'soi-meme'/.test(pr), 'D3 pas d’auto-parrainage : refusé côté serveur');

  // ── D5 « Payer mon abonnement avec » (crédit, sans minimum) OU virement (dès 50 €) : l'un exclut l'autre ──
  if (typeof R.etatsGains === 'function' && typeof R.chiffresParrain === 'function') {
    const g = [{ facture: 'in_x', filleul: 'f1', montant_centimes: 339, facture_centimes: 1699, paye_le: new Date(NOW - 20 * J).toISOString(), due_le: new Date(NOW - 6 * J).toISOString() }];
    const v = new Set(['f1']);
    const cr = R.etatsGains({ gains: g, choix: [{ mode: 'credit', le: new Date(NOW - 30 * J).toISOString() }], verifies: v, maintenant: NOW, abonne: true })[0];
    const vi = R.etatsGains({ gains: g, choix: [{ mode: 'virement', le: new Date(NOW - 30 * J).toISOString() }], verifies: v, maintenant: NOW, abonne: true })[0];
    const cc = R.chiffresParrain({ gains: g, choix: [{ mode: 'credit', le: new Date(NOW - 30 * J).toISOString() }], verifies: v, maintenant: NOW, abonne: true });
    dit(cr.etat === 'a-crediter' && vi.etat === 'a-verser' && cc.aVerserCentimes === 0 && cc.aCrediterCentimes === 339, 'D5 le même gain de 3,39 € : déduit de l’abonnement (sans minimum) OU à verser, jamais les deux', JSON.stringify([cr.etat, vi.etat, cc.aVerserCentimes, cc.aCrediterCentimes]));
  }
  dit(/cle: 'credit'[^\n]*cle: 'virement'/.test(ecran) && /<Segmente /.test(ecran), 'D5 l’écran propose les deux choix (« Mon abonnement » / « Virement »), un seul actif');
  dit(/"parrain\.choix\.creditPhrase": "[^"]*sans minimum/.test(fr), 'D5 « déduit, sans minimum » est dit');

  // ── D4 l'Administration ─────────────────────────────────────────────────
  const adm = lire('src/composants/AdminComptes.jsx');
  dit(/<DuAuxParrains /.test(adm) && /data-admin-du-parrains/.test(adm) && /ParrainsAVerser/.test(adm), 'D4 la tuile « Dû aux parrains » est rendue, la liste s’ouvre depuis l’Administration');
  dit(/r === null \? <p style=\{S\.muet\}>— \{raison\}/.test(adm) && /Number\.isFinite\(c\) \?/.test(adm), 'D4 pas su ⇒ « — » avec la raison, jamais 0,00 €');

  console.log(`\n${ko ? '❌' : '✅'} audit-parrainage-22dec : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
