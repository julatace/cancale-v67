#!/usr/bin/env node
// ── scripts/audit-relance-acceptee.cjs — L'OFFRE ACCEPTÉE PAS PAYÉE : SA RÈGLE, EN HEURES (21 déc.) ──────────────────────
// Julien (21 déc.) : « une vente où on a accepté l'offre… quelques heures, au moins 12 heures » ; « c'est une règle que la
// personne peut mettre dans VRM ». Ce banc EXÉCUTE la règle (src/relancesAcheteurs.js, recopiée dans background.js) et vérifie :
//   H1 le délai est en HEURES : 12 h par défaut, 12 h au moins, 7 jours au plus (un ancien réglage sous 12 h revient au défaut) ;
//   H2 le délai se compte depuis l'ACCEPTATION : l'heure lue, sinon la 1re lecture du fil qui la montre acceptée ; ni l'une ni
//      l'autre ⇒ rien ne part (jamais l'heure de l'offre, plus ancienne) ;
//   H3 une seule relance par acheteur et article ; éteinte par défaut ; SES conditions (note minimale, compte précieux) ;
//   H4 la relance des offres RATÉES ne prend plus l'offre acceptée, sauf s'il coche la contre-offre ; jamais sans heure sûre ;
//   H5 {prix} dans SES versions ; l'écriture de l'app passe par la même règle (bleamSection) ;
//   H6 l'extension : la même règle recopiée, la 1re lecture notée, le compte précieux respecté.
// Mutations (chacune doit rendre ROUGE) : --mutation=min (le minimum de 12 h retiré) · --mutation=acc (l'heure de l'offre
// reprise pour l'acceptation inconnue).
// Usage : node scripts/audit-relance-acceptee.cjs [--mutation=min|acc]
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const RACINE = path.join(__dirname, '..');
const args = process.argv.slice(2);
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const MUTATIONS = {
  min: ["const RL_DELAIS = { offre: { u: 'h', min: 12, max: 168, d: 12 },", "const RL_DELAIS = { offre: { u: 'h', min: 1, max: 168, d: 12 },"],
  acc: ["out.depuis = tAcc != null ? tAcc : va;", "out.depuis = tAcc != null ? tAcc : va != null ? va : rlQuand(m);"],
};
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + String(d).slice(0, 400) : '')); } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// Le module de la règle (copie temporaire : mutations, et import ESM d'un .js hors package « module »).
function copieModule(src, nom, remplacer) {
  let s = fs.readFileSync(src, 'utf8');
  if (remplacer) { if (!s.includes(remplacer[0])) { console.log('mutation introuvable : ' + mut); process.exit(2); } s = s.replace(remplacer[0], () => remplacer[1]); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rel-acc-'));
  // Les imports relatifs pointent vers src/ : on les réécrit en chemins absolus.
  s = s.replace(/from '\.\/([^']+)'/g, (x, f) => `from '${pathToFileURL(path.join(path.dirname(src), f)).href}'`);
  const out = path.join(dir, nom);
  fs.writeFileSync(out, s);
  return out;
}

(async () => {
  const REGLE = path.join(RACINE, 'src', 'relancesAcheteurs.js');
  const R = await import(pathToFileURL(copieModule(REGLE, 'regle.mjs', MUTATIONS[mut] || null)).href);
  const L = await import(pathToFileURL(copieModule(path.join(RACINE, 'src', 'lotRelance.js'), 'lot.mjs', null)).href);
  const A = await import(pathToFileURL(copieModule(path.join(RACINE, 'src', 'reglagesAutoLigne.js'), 'ra.mjs', null)).href);

  const T0 = Date.UTC(2026, 11, 21, 12), H = 3600000;
  const iso = (t) => new Date(t).toISOString();
  const UID = '111', OPP = 555;
  const acceptee = (offreAt, accAt) => ({ id: 7101, entity_type: 'offer_request_message', created_at_ts: iso(offreAt),
    entity: Object.assign({ user_id: OPP, current: true, status: 20, status_title: '- Offre acceptée', price: { amount: '35.0' } }, accAt ? { status_updated_at_ts: Math.floor(accAt / 1000) } : {}) });
  const base = (o) => Object.assign({ msgs: [acceptee(T0 - 30 * H, null)], opp: OPP, moi: UID, txStatus: 1, cap: iso(T0 - H), vendue: false, article: 'en_vente' }, o);
  const el = (etat, reglage, envois) => R.rlEligible({ etat, reglage: reglage || {}, envois: envois || [], maintenant: T0 });

  console.log('\nH1 · le délai en heures');
  const d = (v) => R.rlReglage({ delais: v == null ? {} : { offre: v } }).delais.offre;
  dit(d(null) === 12, 'H1a 12 h par défaut', d(null));
  dit(d(6) === 12 && d(1) === 12 && d(11) === 12, 'H1b sous 12 h ⇒ refusé, le défaut (12 h) reprend', [d(6), d(1), d(11)]);
  dit(d(12) === 12 && d(48) === 48 && d(168) === 168, 'H1c de 12 h à 7 jours : SON réglage', [d(12), d(48), d(168)]);
  dit(d(169) === 12 && d(240) === 12, 'H1d au-delà de 7 jours ⇒ refusé', [d(169), d(240)]);
  // 11 h 30 après l'acceptation, avec un réglage de 11 h demandé : le minimum de 12 h tient.
  let e = R.rlEtatOffre(base({ msgs: [acceptee(T0 - 30 * H, T0 - 11.5 * H)], cap: iso(T0) }));
  dit(e.sorte === 'acceptee' && el(e, { delais: { offre: 11 } }).raison === 'trop-tot', 'H1e réglé à 11 h, accepté il y a 11 h 30 ⇒ pas encore (12 h au moins)', JSON.stringify([e, el(e, { delais: { offre: 11 } })]));
  e = R.rlEtatOffre(base({ msgs: [acceptee(T0 - 30 * H, T0 - 13 * H)] }));
  dit(e.motif === 'offre' && e.preuveAcc === 'lue' && el(e).ok, 'H1f accepté il y a 13 h, relu après ⇒ prête', JSON.stringify([e, el(e)]));

  console.log('\nH2 · depuis l’acceptation, jamais devinée');
  e = R.rlEtatOffre(base());
  dit(e.motif === null && e.raison === 'acceptation-pas-sure' && !el(e).ok, 'H2a heure d’acceptation inconnue, jamais vue ⇒ rien ne part', JSON.stringify(e));
  e = R.rlEtatOffre(base({ vuAcc: T0 - 5 * H }));
  dit(e.depuis === T0 - 5 * H && e.preuveAcc === 'vue' && el(e).raison === 'trop-tot', 'H2b offre d’il y a 30 h, acceptation VUE il y a 5 h ⇒ pas encore (pas l’heure de l’offre)', JSON.stringify([e, el(e)]));
  e = R.rlEtatOffre(base({ vuAcc: T0 - 14 * H, cap: iso(T0 - H) }));
  dit(el(e).ok, 'H2c acceptation vue il y a 14 h, fil relu après ⇒ prête', JSON.stringify([e, el(e)]));
  e = R.rlEtatOffre(base({ msgs: [acceptee(T0 - 30 * H, T0 - 20 * H)], vuAcc: T0 - 2 * H }));
  dit(e.depuis === T0 - 20 * H && e.preuveAcc === 'lue', 'H2d l’heure LUE de l’acceptation gagne sur la 1re lecture', JSON.stringify(e));

  console.log('\nH3 · une fois, éteinte par défaut, SES conditions');
  e = R.rlEtatOffre(base({ msgs: [acceptee(T0 - 30 * H, T0 - 13 * H)] }));
  dit(el(e, {}, [T0 - 2 * H]).raison === 'deja', 'H3a déjà relancé (cet acheteur, cet article) ⇒ jamais une 2ᵉ');
  const R0 = R.rlReglage({});
  dit(R0.auto.offre === false && R0.offrePrecieux === true && R0.offreNoteMin === 0, 'H3b défauts : automatique éteint, pas sur un compte précieux, aucune note minimale', JSON.stringify(R0));
  dit(R.rlAutoPermis({ motif: 'offre', depuis: e.depuis, eligible: { ok: true } }, {}) === false, 'H3c éteinte par défaut ⇒ l’automatique ne part pas');
  const rg = { offreNoteMin: 40 };
  dit(el(Object.assign({}, e, { note: null }), rg).raison === 'note-pas-su', 'H3d note minimale posée, note pas lue ⇒ jamais');
  dit(el(Object.assign({}, e, { note: 3.5 }), rg).raison === 'note-basse', 'H3e note 3,5 sous 4 ⇒ jamais');
  dit(el(Object.assign({}, e, { note: 4.5 }), rg).ok, 'H3f note 4,5 ⇒ prête');

  console.log('\nH4 · la relance des offres ratées');
  const conv = { conv: '801', opp: OPP, login: 'acheteur', item: '61', tx: '8001', cap: iso(T0 - H), messages: [acceptee(T0 - 30 * H, null)] };
  const x = L.lrOffreSansAchat(conv);
  dit(x && x.at === 0 && x.atSur === false, 'H4a contre-offre à une offre acceptée : sans heure d’acceptation ⇒ aucune heure prise (ni l’offre, ni la lecture)', JSON.stringify(x));
  const lr = L.lrRelances([x], { maintenant: T0, jours: 1, deja: new Set(), etatArticle: () => 'en_vente', prixArticle: () => 60, planchers: () => ({ mini: 30 }), luA: T0 });
  dit(lr[0] && lr[0].etat !== 'pret' && lr[0].raison === 'date_inconnue', 'H4b … et elle ne part pas', JSON.stringify(lr));
  dit(L.lrReglageRelance({}).acceptee === false && L.lrReglageRelance({ acceptee: true }).acceptee === true, 'H4c la contre-offre à l’offre acceptée : non par défaut, SON choix');

  console.log('\nH5 · SES messages, l’écriture de l’app');
  const t = R.rlTexte({ modeles: { offre: { fr: ['Bonjour {pseudo}, ton offre à {prix} est acceptée !'] } }, motif: 'offre', langue: 'fr', vars: { pseudo: 'lea', prix: '35 €', article: 'Air Max' }, hasard: () => 0 });
  dit(t.texte === 'Bonjour lea, ton offre à 35 € est acceptée !', 'H5a {prix} rempli', JSON.stringify(t));
  const t2 = R.rlTexte({ modeles: { offre: { fr: ['Ton offre à {prix}'] } }, motif: 'offre', langue: 'fr', vars: { pseudo: 'lea' }, hasard: () => 0 });
  dit(t2.texte === null, 'H5b {prix} pas su ⇒ la version est sautée (jamais « à  »)', JSON.stringify(t2));
  const s = A.bleamSection('relances', { delais: { offre: 6 } });
  dit(s.delais.offre === 12 && A.bleamSection('relances', { delais: { offre: 36 } }).delais.offre === 36, 'H5c l’écriture (bleamSection) : mêmes bornes que la règle', JSON.stringify(s.delais));
  const ra = A.reglageAutoNormalise('vinted_bleam', { uid: UID, section: 'relances', valeur: { regles: { offre: true }, auto: { offre: true }, delais: { offre: 24 } } }, null, false, T0);
  dit(ra.ok === false && ra.code === 'confirmation', 'H5d allumer depuis l’app exige SA confirmation', JSON.stringify(ra));
  const rb = A.reglageAutoNormalise('vinted_bleam', { uid: UID, section: 'relances', valeur: { regles: { offre: true }, auto: { offre: true }, delais: { offre: 24 }, offreNoteMin: 40, offrePrecieux: false } }, null, true, T0);
  const vb = rb.ok && rb.valeur.comptes[UID].relances;
  dit(vb && vb.auto.offre === true && vb.allumeLe.offre === T0 && vb.delais.offre === 24 && vb.offreNoteMin === 40 && vb.offrePrecieux === false, 'H5e confirmée ⇒ allumée à cette heure (jamais pour le passé), SES conditions gardées', JSON.stringify(vb));

  console.log('\nH6 · l’extension');
  const BG = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'background.js'), 'utf8');
  const bloc = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b); return i >= 0 && j > i ? src.slice(i, j) : null; };
  if (!mut) dit(bloc(BG, '// <relances-regle>', '// </relances-regle>') === bloc(fs.readFileSync(REGLE, 'utf8'), '// <relances-regle>', '// </relances-regle>'), 'H6a <relances-regle> recopiée telle quelle dans background.js');
  const bg = sansCommentaires(BG);
  dit(/rlEtatOffre\(\{[^}]*vuAcc:/.test(bg) && /acc: capMs/.test(bg), 'H6b la 1re lecture de l’acceptation est notée et passée à la règle');
  dit(/precieuxBloque\(String\(uid\), 'relance-auto'\)/.test(bg) && /sansOffre && x\.motif === 'offre'/.test(bg), 'H6c compte précieux : l’automatique saute l’offre acceptée');
  dit(/R\.acceptee \? lrOffreSansAchat\(conv0\) : null/.test(bg), 'H6d la relance des offres ratées : l’offre acceptée seulement si la contre-offre est cochée');

  console.log(`\n${ko ? '❌' : '✅'} audit-relance-acceptee${mut ? ' (mutation ' + mut + ')' : ''} : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ le banc a levé : ' + (e && e.stack || e)); process.exit(1); });
