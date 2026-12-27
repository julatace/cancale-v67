#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — UN LIEN RELIÉ EST FIGÉ (26 déc. 2026, lot ro-relier) — EXÉCUTÉ
//      node scripts/audit-lien-fige.cjs [--src dossier/src] [--mutation]
//  Julien : « quand on relie un achat, une vente, une annonce, ensemble, vraiment tout, que ça soit parfait, figé dans le temps. »
//  Données INVENTÉES. Les vraies fonctions (src/relier/lienFige.js, lienFigeStore.js, fichesRemplacees.js, repriseNumero.js,
//  prixAuNumerotage.js, suggestionsAchat.js) :
//   T1  50 articles identiques : chaque lien reste sur SON article, aucune chaîne ne prend la vente d'un autre ;
//   T2  annonce supprimée (plus dans le dressing, fiche perdue) : la copie figée garde photo, titre, prix, dates ;
//   T3  republiée : le lien suit, avec ou sans le N° ; l'article compte UNE fois ; deux nouvelles ⇒ aucune devinée ;
//   T4  vente annulée puis revendue : la chaîne montre la nouvelle vente, le lien y va, l'annulée garde son état ;
//   T5  lecture partielle ou vide : rien ne sort, rien ne change ; un titre relu autrement ne réécrit pas la copie ;
//   T6  deux appareils en même temps (vrai magasin, base inventée) : les deux liens restent, dans n'importe quel ordre ;
//   T7  écriture ratée, lecture ratée, réseau coupé : rien d'écrit à l'aveugle, gardé ici, envoyé ensuite ;
//   T8  compte retiré, conversation effacée : la chaîne ne lit rien d'autre qu'elle-même ;
//   T9  seul un geste délie ; « Annuler » le rend ; un lien délié ne revient pas tout seul ; un lien PERDU revient ;
//   T10 corriger un prix ne délie pas ; une saisie n'est jamais écrasée ;
//   T11 un autre vendeur sur le même navigateur : rien de lu ;
//   T12 branchement : `save` nourrit le registre, « Délier » délie tous les porteurs du même article.
//  `--mutation` : chaque règle réaffaiblie ⇒ rouge. Sur le code d'avant (`--src`) : rouge (T3, T4, T10, magasin absent).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process'); const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..'); const i0 = process.argv.indexOf('--src');
const SRC = i0 > 0 ? path.resolve(process.argv[i0 + 1]) : path.join(RACINE, 'src');

if (process.argv.includes('--mutation')) {
  const M = [
    ['relier/lienFige.js', 'if (!plein(p[k]) && plein(s[k]))', 'if (plein(s[k]))', 'une relecture réécrit la copie figée'],
    ['relier/lienFige.js', 'nb(x.r) > nb(x.d)', 'nb(x.r) > 0', '« Délier » n’a plus d’effet'],
    ['relier/lienFige.js', 'for (const k of Object.keys(y)) out[k] = f(x[k], y[k]);', 'for (const k of Object.keys(out)) if (!(k in y)) delete out[k]; for (const k of Object.keys(y)) out[k] = f(x[k], y[k]);', 'l’union suit une copie vide'],
    ['relier/lienFige.js', "v.etat !== 'annulee' && v.etat !== 'retour'", 'true', 'une vente annulée compte encore'],
    ['relier/lienFige.js', 'if (s.length === 1) moment', 'if (s.length) moment', 'deux nouvelles annonces : une devinée'],
    ['relier/lienFige.js', 'if (!sur(cle, x)) continue;', '', 'un lien est remis sans deux lectures'],
    ['relier/lienFige.js', 'e.buyFromId === undefined && !plein(e.buyPrice)', 'true', 'une saisie ou un « Délier » est écrasé'],
    ['relier/lienFige.js', 'if (amorce && l[cle] && obj(l[cle].p) && porteur in l[cle].p) continue;', '', 'l’amorce ranime un lien délié', 'x.r = nb(l[cle].r)', 'x.r = at'],
    ['relier/lienFige.js', 'x.r = Math.max(at, nb(l[cle].d) + 1)', 'x.r = at', '« Annuler » perd contre le délier de la même milliseconde'],
    ['relier/lienFigeStore.js', 'if (d === undefined || B.owner() !== owner) return', "if (d === null || B.owner() !== owner) return", 'une lecture ratée écrit quand même'],
    ['relier/lienFigeStore.js', 'data->>rev=eq.${rev0}', 'data->>rev=not.is.null', 'l’écriture ne compare plus la version'],
    ['relier/lienFigeStore.js', 'fusionLiens(la, ici)', 'ici', 'l’envoi écrase l’autre appareil'],
    ['relier/lienFigeStore.js', 'b.owner && b.owner === B.owner() ? b.reg', 'b.owner ? b.reg', 'le registre d’un autre vendeur est lu'],
    ['relier/fichesRemplacees.js', 'if (n.get(a) !== 1 ||', 'if (', 'republiée deux fois : le lien part sur les deux'],
    ['relier/fichesRemplacees.js', 'cur.buyFromId !== undefined ||', '', 'la republication écrase un « Délier »'],
    ['relier/fichesRemplacees.js', "for (const id of fichesRemplacees(numeros)) out.add('a:' + id);", '', 'l’ancienne annonce compte encore'],
    ['prixAuNumerotage.js', 'if (dejaReliee(entree)) return', 'if (false) return', 'un prix corrigé délie'],
    ['App.jsx', "save.liens(k, _lireJson(avantTxt), r.v)", 'void 0', '`save` ne nourrit plus le registre'],
    ['ecrans/Comptabilite.jsx', "...opsMemeArticle(k, id)", '', '« Délier » laisse l’ancienne annonce reliée'],
  ];
  let tues = 0;
  for (const [f, a, b, nom, a2, b2] of M) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lien-fige-')); fs.mkdirSync(path.join(d, 'src'));
    // Des liens vers le vrai src, un seul fichier (et son dossier) recopié : rien de lourd.
    for (const x of fs.readdirSync(SRC)) { if (x === f.split('/')[0]) continue; fs.symlinkSync(path.join(SRC, x), path.join(d, 'src', x)); }
    fs.symlinkSync(path.join(RACINE, 'api'), path.join(d, 'api')); fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
    const [dos, nomF] = f.split('/'); if (nomF) { fs.mkdirSync(path.join(d, 'src', dos)); for (const x of fs.readdirSync(path.join(SRC, dos))) if (/\.jsx?$/.test(x)) { if (dos === 'ecrans') fs.symlinkSync(path.join(SRC, dos, x), path.join(d, 'src', dos, x)); else fs.copyFileSync(path.join(SRC, dos, x), path.join(d, 'src', dos, x)); } }
    let s = fs.readFileSync(path.join(SRC, f), 'utf8'); if (!s.includes(a) || (a2 && !s.includes(a2))) { console.log(`  ❌ ancre absente : ${nom}`); continue; }
    s = s.replace(a, b); if (a2) s = s.replace(a2, b2); fs.rmSync(path.join(d, 'src', f), { force: true }); fs.writeFileSync(path.join(d, 'src', f), s);
    const r = spawnSync(process.execPath, ['--preserve-symlinks', __filename, '--src', path.join(d, 'src')], { encoding: 'utf8' });
    const rouge = r.status !== 0 && /❌/.test(r.stdout); if (rouge) tues++;
    console.log(`  ${rouge ? '✅' : '❌'} « ${nom} » ⇒ ${rouge ? 'rouge (' + (r.stdout.match(/❌ (T\d+[^ ]*)/) || [])[1] + ')' : 'VERT ' + r.stderr.slice(0, 200)}`);
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`\n${tues === M.length ? '✅' : '❌'} mutations : ${tues}/${M.length}`); process.exit(tues === M.length ? 0 : 1);
}

let ok = 0, ko = 0; const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 260))); } };
const charger = async (f) => { try { return await import(pathToFileURL(path.join(SRC, f)).href); } catch (e) { return { _err: e.message }; } };
const J = (x) => JSON.parse(JSON.stringify(x));

(async () => {
  const L = await charger('relier/lienFige.js'), S = await charger('relier/lienFigeStore.js'), F = await charger('relier/fichesRemplacees.js'), P = await charger('prixAuNumerotage.js'), G = await charger('suggestionsAchat.js'), R = await charger('repriseNumero.js');
  const lien = (tx, prix = 20) => ({ buyFromId: String(tx), buyPrice: String(prix), buyFrom: { title: 'Nike Dunk 42', price: prix, date: '2026-10-01T10:00:00Z', photo: 'https://exemple.test/a' + tx + '.jpg', seller: 'vendeur', account: 'compte-a' } });
  const fiche = (n, plus = {}) => ({ title: 'Nike Dunk 42', numero: String(n), photo: 'https://exemple.test/f' + n + '.jpg', price: '45', accountId: '9', ...plus });

  // ── Les règles d'avant, sur les mêmes cas (rouge sur le code d'avant : le lien ne suivait pas) ──
  { const numeros = { 1: { ...fiche(12), ...lien(700) }, 2: fiche(31, { auto: false, manuelAt: 'x' }) };
    const rep = R.repriseNumerosRecreation({ enLigneIds: ['2'], numeros, recrees: { 2: '1' } });
    const plus = F.liensRepublies ? F.liensRepublies({ recrees: { 2: '1' }, numeros: { ...numeros, ...rep }, enLigneIds: ['2'] }) : {};
    const n2 = { ...numeros[2], ...(rep[2] || {}), ...(plus[2] || {}) };
    dit(n2.buyFromId === '700' && n2.numero === '31', 'T3a republiée avec un N° posé à la main : le lien suit, SON N° reste', n2);
    const rep2 = R.repriseNumerosRecreation({ enLigneIds: ['2'], numeros: { 1: numeros[1], 2: fiche(40, { auto: true }) }, recrees: { 2: '1' } });
    const m = G.liensParAchat({ 1: numeros[1], 2: rep2[2] }, {});
    dit(rep2[2] && rep2[2].buyFromId === '700' && m.get('700') === 1, 'T3b republiée avec son N° : le lien est là, l’article compte UNE fois', [...m]);
    const deux = F.liensRepublies ? F.liensRepublies({ recrees: { 2: '1', 3: '1' }, numeros: { 1: numeros[1], 2: fiche(2), 3: fiche(3) } }) : { x: 1 };
    dit(Object.keys(deux).length === 0, 'T3c deux nouvelles pour la même ancienne : aucune devinée', deux);
    const nul = F.liensRepublies ? F.liensRepublies({ recrees: { 2: '1' }, numeros: { 1: numeros[1], 2: fiche(2, { buyFromId: null }) } }) : { x: 1 };
    dit(Object.keys(nul).length === 0, 'T3d un « Délier » sur la nouvelle n’est pas défait', nul); }
  { const w = P.ecriturePrixSaisi('33', lien(700)), v = P.ecriturePrixSaisi('33', {});
    dit(w.patch.buyPrice === '33,00' && !('buyFromId' in w.patch), 'T10a corriger le prix d’un article relié garde le lien', w);
    dit(v.patch.buyFromId === null, 'T10b un prix saisi sans lien reste une saisie (jamais recouverte par une proposition)', v); }

  if (L._err || S._err) { dit(false, 'T0 le registre des liens figés existe', L._err || S._err); console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const noter = (r, k, av, ap, at, o) => L.noterCarte(r, k, av, ap, { at, ...o }); const une = (r, i = 0) => Object.values(r.l)[i];

  // ── T1. 50 articles identiques ──
  { let av = {}, r = null; for (let i = 0; i < 50; i++) { const ap = { ...av, [1000 + i]: { ...fiche(i + 1), ...lien(5000 + i) } }; r = noter(r, 'vinted_annonce_numeros', av, ap, 100 + i); av = ap; }
    const ventes = Array.from({ length: 50 }, (_, i) => ({ tx: String(8000 + i), idf: String(1000 + ((i * 7) % 50)), etat: 'ok', titre: 'Nike Dunk 42', prix: '45' }));
    r = L.completerChaines(r, { ventes, at: 900 });
    const faux = Object.values(r.l).filter((x) => { const c = L.chaineDe(x), n = Number(x.a.tx) - 5000; const v = ventes.find((y) => y.idf === String(1000 + n)); return !c.annonce || c.annonce.id !== String(1000 + n) || !c.vente || c.vente.id !== v.tx || c.annonces.length !== 1 || c.ventes.length !== 1; });
    dit(Object.keys(r.l).length === 50 && !faux.length, 'T1 50 articles identiques : 50 chaînes, chacune avec SON annonce et SA vente', faux.slice(0, 1));
    const sansId = L.completerChaines(r, { ventes: [{ tx: '9999', idf: '', etat: 'ok', titre: 'Nike Dunk 42' }], at: 950 });
    dit(sansId === r, 'T1b une vente sans identité, au même titre, n’entre dans aucune chaîne'); }

  // ── T2 / T5 / T8. supprimée, lecture partielle, compte retiré ──
  const base = { 1: { ...fiche(12), ...lien(700) } };
  let r = noter(null, 'vinted_annonce_numeros', {}, base, 100); r = L.completerChaines(r, { ventes: [{ tx: '80', idf: '1', etat: 'ok', titre: 'Nike Dunk 42', prix: '45', date: '2026-11-01T10:00:00Z', compte: '9', transporteur: 'Mondial Relay' }], annonces: { 1: { titre: 'Nike Dunk 42', photo: 'https://exemple.test/f12.jpg', prix: '45', compte: '9' } }, at: 200 });
  { const c = L.chaineDe(une(r));
    dit(c.achat.title && c.achat.photo && c.achat.account && c.annonce.photo && c.annonce.titre && c.annonce.num === '12' && c.vente.prix === '45' && c.vente.date && c.vente.transporteur === 'Mondial Relay' && c.prix === '20', 'T2 la copie figée porte photo, titre, comptes, prix, dates, N° et transporteur', c);
    const vide = L.completerChaines(r, { ventes: [], annonces: {}, at: 300 });
    dit(vide === r, 'T5a une lecture vide (compte retiré, annonce supprimée, page coupée) ne change rien');
    const relu = L.completerChaines(r, { ventes: [{ tx: '80', idf: '1', etat: 'ok', titre: 'TITRE CHANGÉ', prix: '1' }], annonces: { 1: { titre: 'TITRE CHANGÉ', prix: '1' } }, at: 400 });
    dit(L.chaineDe(une(relu)).annonce.titre === 'Nike Dunk 42' && L.chaineDe(une(relu)).vente.prix === '45', 'T5b un titre ou un prix relu autrement ne réécrit pas la copie');
    const autre = { v: 1, l: { [Object.keys(r.l)[0]]: { ...une(r), p: { 'a:1': { at: 999, titre: 'AUTRE' } }, a: { tx: '700', at: 999, title: 'AUTRE' } } } };
    const u1 = L.fusionLiens(r, autre), u2 = L.fusionLiens(autre, r);
    dit(L.memeRegistre(u1, u2) && L.chaineDe(une(u1)).annonce.titre === 'Nike Dunk 42' && !!L.chaineDe(une(u1)).vente, 'T5c l’union de deux appareils : même résultat dans les deux sens, la première copie gagne, aucun moment perdu', une(u1));
    dit(L.memeRegistre(L.fusionLiens(r, null), r) && L.memeRegistre(L.fusionLiens({ v: 1, l: {} }, r), r), 'T5d une copie vide ou illisible ne retire rien');
    dit(L.memeRegistre(L.fusionLiens(u1, r), u1), 'T5e rejouer une vieille copie ne change rien');
    const perdue = noter(r, 'vinted_annonce_numeros', base, { 1: { ...fiche(12), title: 'x', ...lien(700) } }, 500);
    dit(L.estActif(une(perdue)) && L.chaineDe(une(perdue)).annonce.titre === 'Nike Dunk 42', 'T8 la fiche réécrite par une relecture : lien et copie intacts'); }

  // ── T3e. la chaîne d'une republication ──
  { const ap = { ...base, 2: { ...fiche(12), ...lien(700), recreeDe: '1' } }; const x = noter(r, 'vinted_annonce_numeros', base, ap, 600);
    dit(Object.keys(x.l).length === 1 && L.chaineDe(une(x)).annonces.length === 2, 'T3e republiée : la même chaîne, une annonce de plus', Object.keys(x.l));
    const sans = { 2: ap[2] }; const y = noter(x, 'vinted_annonce_numeros', ap, sans, 700);
    dit(L.estActif(une(y)), 'T3f l’ancienne fiche retirée après la reprise : le lien reste');
    const z = L.completerChaines(r, { reprises: { 2: '1', 3: '1' }, at: 800 }); dit(!('a:2' in une(z).p) && !('a:3' in une(z).p), 'T3g deux nouvelles annonces : la chaîne n’en devine aucune', Object.keys(une(z).p)); }

  // ── T4. annulée puis revendue ──
  { const ov = { 80: { numero: '12', ...lien(700) } }; let x = noter(null, 'vinted_sale_overrides', {}, ov, 100);
    x = L.completerChaines(x, { ventes: [{ tx: '80', idf: '1', etat: 'ok' }], at: 200 });
    x = L.completerChaines(x, { ventes: [{ tx: '80', idf: '1', etat: 'annulee' }], at: 90300 });
    dit(L.estActif(une(x)) && L.chaineDe(une(x)).vente === null && L.chaineDe(une(x)).annulee.id === '80', 'T4a annulée : l’état change, le lien reste', L.chaineDe(une(x)));
    x = L.completerChaines(x, { ventes: [{ tx: '80', idf: '1', etat: 'annulee' }, { tx: '81', idf: '1', etat: 'ok', prix: '50' }], at: 90400 });
    dit(L.chaineDe(une(x)).vente && L.chaineDe(une(x)).vente.id === '81', 'T4b revendue : la chaîne montre la nouvelle vente');
    const pose = L.liensAReposer(x, { fiches: {}, ventesOv: ov });
    dit(pose.length === 1 && pose[0].id === '81' && pose[0].champs.buyFromId === '700' && pose[0].champs.buyPrice === '20', 'T4c le lien va sur la nouvelle vente, avec son prix d’achat', pose);
    const tous = { ...ov, 81: { ...pose[0] && pose[0].champs } };
    dit(G.liensParAchat({}, tous, x).get('700') === 1, 'T4d l’article compte UNE fois (l’annulée ne double pas)', [...G.liensParAchat({}, tous, x)]);
    dit(L.liensAReposer(x, { fiches: {}, ventesOv: { ...ov, 81: { buyPrice: '9' } } }).length === 0, 'T4e un prix saisi sur la nouvelle vente n’est jamais écrasé');
    const deux = L.completerChaines(x, { ventes: [{ tx: '82', idf: '1', etat: 'ok' }], at: 90500 }); { const y = L.completerChaines(deux, { ventes: [{ tx: '80', idf: '1', etat: 'ok' }], at: 90600 }); dit(une(y).e['v:80'].v === 'annulee', 'T4g deux écrans qui se contredisent : pas d’aller-retour sans fin'); }
    dit(L.chaineDe(une(deux)).vente === null && L.chaineDe(une(deux)).plusieurs, 'T4f deux bonnes ventes pour une annonce : aucune choisie'); }

  // ── T9. délier, annuler, perdu ──
  { const sans = { 1: { ...fiche(12), buyFromId: null, buyFrom: null, buyPrice: '' } }; const d = noter(r, 'vinted_annonce_numeros', base, sans, 1000);
    dit(!L.estActif(une(d)) && !!L.chaineDe(une(d)).achat, 'T9a « Délier » : délié, l’histoire gardée');
    dit(L.liensAReposer(d, { fiches: sans, ventesOv: {}, sur: () => true }).length === 0, 'T9b un lien délié ne revient pas tout seul');
    const re = noter(d, 'vinted_annonce_numeros', sans, base, 1000); dit(L.estActif(une(re)), 'T9c « Annuler » dans la même milliseconde rend le lien', une(re));
    dit(!L.estActif(une(noter(d, 'vinted_annonce_numeros', {}, base, 2000, { amorce: true }))), 'T9d la reprise des anciens liens ne ranime pas un lien délié');
    const perdu = { 1: fiche(12) };
    dit(L.liensAReposer(r, { fiches: perdu, ventesOv: {} }).length === 0, 'T9e perdu mais pas confirmé par deux lectures : rien n’est remis');
    const p = L.liensAReposer(r, { fiches: perdu, ventesOv: {}, sur: () => true }); dit(p.length === 1 && p[0].id === '1' && p[0].champs.buyPrice === '20' && p[0].champs.buyFrom.title, 'T9f perdu et confirmé : remis tel quel, depuis la copie', p);
    dit(L.liensAReposer(r, { fiches: { 1: fiche(12, { buyPrice: '33' }) }, ventesOv: {}, sur: () => true }).length === 0, 'T10c une saisie faite entre-temps n’est jamais écrasée');
    dit(L.liensAReposer(r, { fiches: { 1: fiche(12, { buyFromId: null }) }, ventesOv: {}, sur: () => true }).length === 0, 'T9g un « Délier » encore en route (null) est respecté');
    dit(L.liensAReposer(r, { fiches: {}, ventesOv: {}, sur: () => true }).every((x) => x.k !== 'vinted_annonce_numeros'), 'T9h aucune fiche n’est créée (aucun numéro)');
    { const lot = { 1: { ...fiche(12), buyFromId: '900', buyPrice: '', buyFrom: { title: 'Lot de 3', price: 90 } } }; const g = noter(null, 'vinted_annonce_numeros', {}, lot, 100); const q = L.liensAReposer(g, { fiches: perdu, ventesOv: {}, sur: () => true });
      dit(q.length === 1 && q[0].champs.buyPrice === '' && L.chaineDe(une(g)).prix === '', 'T10e un lot sans prix d’article : le total du reçu n’est jamais posé ni montré', q); }
    const corr = noter(r, 'vinted_annonce_numeros', base, { 1: { ...base[1], buyPrice: '33' } }, 1500); dit(L.estActif(une(corr)) && L.chaineDe(une(corr)).prix === '33' && corr.l[Object.keys(corr.l)[0]].r === 100, 'T10d le prix corrigé entre dans la chaîne, le lien ne bouge pas', une(corr));
    const ap = { ...base, 2: { ...fiche(12), ...lien(700), recreeDe: '1' } }; const x = noter(r, 'vinted_annonce_numeros', base, ap, 600);
    dit(L.autresPorteurs(x, { k: 'vinted_annonce_numeros', id: '2' }, { fiches: ap, ventesOv: {} }).map((y) => y.id).join() === '1', 'T12a délier la nouvelle annonce délie aussi l’ancienne'); }

  // ── T6 / T7 / T11. le vrai magasin sur une base inventée ──
  const serveur = () => { const db = { data: null, ecrit: 0 }; let mode = 'ok';
    const f = async (u, o = {}) => { const m = o.method || 'GET'; if (mode === 'coupe') throw new Error('réseau'); if (mode === 'lectureKO' && m === 'GET') return { ok: false, status: 503 }; if (mode === 'ecritureKO' && m !== 'GET') return { ok: false, status: 503 };
      if (m === 'GET') { const s = db.data ? [{ data: J(db.data) }] : []; if (f.pendant) { const g = f.pendant; f.pendant = null; await g(); } return { ok: true, json: async () => s }; }
      if (m === 'POST') { if (db.data) return { ok: false, status: 409 }; db.data = JSON.parse(o.body)[0].data; db.ecrit++; return { ok: true, status: 201, json: async () => [] }; }
      const q = /rev=eq\.(\d+)/.exec(u); if (q ? Number(q[1]) !== db.data.rev : /rev=is\.null/.test(u) && db.data.rev != null) return { ok: true, json: async () => [] };
      db.data = JSON.parse(o.body).data; db.ecrit++; return { ok: true, json: async () => [{ id: 'x' }] }; };
    return { db, f, mode: (x) => { mode = x; } }; };
  const memoire = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, v); } }; };
  let horloge = 10000; const appareil = (srv, st, owner = 'A') => { S.oublierLiens(); S.brancherLiens({ url: 'http://banc', owner: () => owner, withOwner: (x) => ({ ...x, owner }), fetcher: srv.f, stock: st, sansMinuteur: true, cartes: null, maintenant: () => ++horloge }); };
  const relier = (tx, id) => S.noterEcriture('vinted_annonce_numeros', {}, { [id]: { ...fiche(id), ...lien(tx) } });
  const nBase = (srv) => Object.keys((srv.db.data && srv.db.data.l) || {}).length;
  { const srv = serveur(), a = memoire(), b = memoire();
    appareil(srv, a); relier(1, 1); await S.synchroniserLiens(); appareil(srv, b); await S.synchroniserLiens();
    dit(Object.keys(S.liensFiges().l).length === 1, 'T6a un autre appareil retrouve le lien');
    relier(2, 2); // b a relié, pas encore envoyé ; a relie et envoie PENDANT que b lit
    const pris = J(b.getItem('vrm_liens_figes'));
    srv.f.pendant = async () => { const d = J(srv.db.data); d.l['3|a:3'] = { a: { tx: '3', at: 5, title: 'x' }, p: { 'a:3': { at: 5 } }, r: 5, d: 0 }; d.rev++; srv.db.data = d; };
    void pris; const res = await S.synchroniserLiens();
    dit(res === 'ok' && nBase(srv) === 3 && Object.keys(S.liensFiges().l).length === 3, 'T6b deux appareils en même temps : les liens des deux restent', { res, n: nBase(srv) });
    appareil(srv, a); await S.synchroniserLiens(); dit(Object.keys(S.liensFiges().l).length === 3, 'T6c le premier appareil les retrouve tous'); }
  { const srv = serveur(), st = memoire(); appareil(srv, st); relier(1, 1); await S.synchroniserLiens(); const avant = JSON.stringify(srv.db.data); relier(2, 2);
    srv.mode('lectureKO'); const r1 = await S.synchroniserLiens(); dit(r1 === 'ko' && JSON.stringify(srv.db.data) === avant && S.resteAEnvoyer(), 'T7a lecture ratée : rien d’écrit, gardé ici', r1);
    srv.mode('ecritureKO'); const r2 = await S.synchroniserLiens(); dit(r2 === 'ko' && S.resteAEnvoyer() && Object.keys(S.liensFiges().l).length === 2, 'T7b écriture ratée : gardé ici', r2);
    srv.mode('coupe'); await S.synchroniserLiens(); appareil(srv, st); dit(S.resteAEnvoyer(), 'T7c app fermée hors réseau : encore à envoyer au retour');
    srv.mode('ok'); const r3 = await S.synchroniserLiens(); dit(r3 === 'ok' && nBase(srv) === 2 && !S.resteAEnvoyer(), 'T7d le réseau revient : envoyé', r3);
    const e = srv.db.ecrit; await S.synchroniserLiens(); dit(srv.db.ecrit === e, 'T7e rien de neuf : aucune écriture');
    appareil(srv, st, 'B'); dit(Object.keys(S.liensFiges().l).length === 0, 'T11 un autre vendeur sur ce navigateur ne lit rien', Object.keys(S.liensFiges().l)); }
  { const srv = serveur(), st = memoire(); appareil(srv, st); relier(1, 1); S.noterEcriture('vinted_annonce_numeros', { 1: lien(1) }, { 1: { buyFromId: null } }); await S.synchroniserLiens();
    const neuf = memoire(); appareil(srv, neuf); S.brancherLiens({ cartes: () => ({ vinted_annonce_numeros: { 1: { ...fiche(1), ...lien(1) }, 7: { ...fiche(7), ...lien(70) } } }) }); await S.synchroniserLiens(); await S.synchroniserLiens();
    dit(Object.values(S.liensFiges().l).filter(L.estActif).length === 1 && nBase(srv) === 2, 'T9i les liens d’avant entrent au registre ; celui délié ailleurs ne revient pas', S.liensFiges().l); }

  // ── T12. le branchement dans l'app ──
  const net = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
  const app = net(fs.readFileSync(path.join(SRC, 'App.jsx'), 'utf8')), cpt = net(fs.readFileSync(path.join(SRC, 'ecrans/Comptabilite.jsx'), 'utf8'));
  const sv = app.slice(app.indexOf('const save = (k,v,quand)'), app.indexOf('const saveFrais'));
  dit(/save\.liens\(k, _lireJson\(avantTxt\), r\.v\)/.test(sv) && /save\.liens = noterEcritureLiens/.test(app), 'T12b toute écriture d’un registre passe par `save` et nourrit le registre figé');
  dit(!/vrm_liens_figes/.test(app.slice(app.indexOf('const SYNC_KEYS = ['), app.indexOf('const SYNC_KEYS = [') + 12000)), 'T12c SA ligne, à part de `main`');
  dit((cpt.match(/\.\.\.opsMemeArticle\(k, (?:id|String\(d\.cle\))\)/g) || []).length === 2 && /ops\.push\(\.\.\.opsMemeArticle\(l\.k/.test(cpt) && /autresPorteurs\(liensFiges\(\)/.test(app), 'T12d les quatre « Délier » délient tous les porteurs du même article');
  dit(/idfDe: \(o\) => txnItem\[String\(o\.transaction_id\)\]/.test(cpt), 'T12e la chaîne ne se complète que par l’identifiant d’annonce de Vinted');
  console.log(`\n${ko ? '❌' : '✅'} ${ok} vérifications vertes · ${ko} rouges`); process.exit(ko ? 1 : 0);
})();
