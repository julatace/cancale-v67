// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « espace-carre » (17 déc.) — les nombres des cases de l'espace d'un site (src/ecrans/espaceNombres.js).
//  Chaque nombre est LU chez son propriétaire, jamais recompté : la part du site dans `vrm_colis_aposter` (fraîche),
//  `vrm_colis_retirer.total` (moins de 12 h, Vinted), les non lues et « en ligne » de la coque, le nombre publié par la liste
//  Leboncoin / Vestiaire. Trois états : undefined (on lit) · null (« — ») · nombre ; jamais 0 pour « pas su ».
//  `--prouve` : chaque mutation de la règle doit rendre ce contrôle rouge. `--arbre=<dossier>` : juger un autre arbre.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const MUTATIONS = {
  'vieille-fraiche': ['else if (!publicationColisFraiche(aposter, maintenant)) out.ventes = null;', ''],
  'passu-zero': ["if (n === null || !Number.isFinite(n)) return { etat: 'passu', texte: '—'", "if (n === null || !Number.isFinite(n)) return { etat: 'lu', texte: '0'"],
  'absente-toujours': ['const absente = pret ? null : undefined;', 'const absente = null;'],
  'retirer-sans-age': ['maintenant - (Number(retirer.at) || 0) < RETIRER_MAX_MS', 'true'],
  'site-absent-zero': ['out.ventes = nb(aposter[site] === undefined ? null : aposter[site]);', 'out.ventes = nb(aposter[site] == null ? 0 : aposter[site]);'],
  'favoris-sans-age': ["Number.isFinite(p.n) && maintenant - (Number(p.at) || 0) < RETIRER_MAX_MS ? nb(p.n) : null", 'Number.isFinite(p.n) ? nb(p.n) : null'],
  'messages-autre-attente': ["    else if (nonLusSites === undefined) out.messages = absente;", "    else if (nonLusSites === undefined) out.messages = undefined;"],
  'messages-autre-zero': ["nb(nonLusSites[site] === undefined ? null : nonLusSites[site]) : null;", "nb(nonLusSites[site] == null ? 0 : nonLusSites[site]) : null;"],
  'info-zero': ["if (Number.isFinite(ventesJour) && ventesJour > 0)", "if (Number.isFinite(ventesJour) && ventesJour >= 0)"],
  'action-passu': ["if (cles.includes(c) && Number.isFinite(n[c]) && n[c] > 0) return c;", "if (cles.includes(c) && n[c] !== 0) return c;"],
  'heure-inventee': ["if (lu == null || lu > maintenant + 60e3) return { cle: base, vars: qui };", ''],
  'dernieres-sans-age': ["!(maintenant - (Number(pub.at) || 0) < RETIRER_MAX_MS)", 'false'],
  // (19 déc., onglets-sites) « en ligne » lu dans la publication de l'écran Annonces (src/annoncesEnLignePub.js) : remplace
  // `annonces-autre-zero` (l'ancienne lecture du nombre de la liste Leboncoin / Vestiaire, retirée : une règle, un propriétaire).
  'enligne-rien-zero': ['out.annonces = el === undefined ? absente : el === null ? null : el.enligne;', 'out.annonces = el == null ? 0 : el.enligne;'],
  'aconfirmer-tu': ['out.aconfirmer = el === undefined ? absente : el === null ? null : el.aconfirmer;', 'out.aconfirmer = 0;'],
  'offres-autre-compte': ["if (typeof p !== 'object' || (owner && String(p.owner || '') !== String(owner)) ||", "if (typeof p !== 'object' ||"],
  'offres-site-zero': ['return v === undefined ? null : nb(v);', 'return v === undefined ? 0 : nb(v);'],
  'arelire-frais': ['if (lu == null || maintenant - lu > COMPTE_A_RELIRE_MS)', 'if (lu == null)'],
  'arelire-passu': ["if (!Array.isArray(comptes) || !lus || typeof lus !== 'object') return null;", "if (!Array.isArray(comptes)) return null; lus = lus || {};"],
  'apercu-rien-lu-vide': ['  if (!lues.length) return null;\n  let tous', '  if (!lues.length) return [];\n  let tous'],
  'apercu-http': ["/^https:\\/\\/[^\\s\"'<>]+$/i", "/^https?:\\/\\/[^\\s\"'<>]+$/i"],
  'apercu-sans-limite': ['    if (out.length >= PHOTOS_CASE_MAX) break;\n', ''],
  'pile-quelconque': ['  if (Number.isFinite(n) && n > 0) return ap.relais;', '  if (Number.isFinite(n) && n > 0) return ap.derniers;'],
  'achats-relais-ignore': ["  if (ap && Number.isFinite(ap.relaisN) && ap.relaisN > 0) return { nombre: ap.relaisN, photos: ap.relais, source: 'relais' };\n", ''],
  'achats-derniers-muets': ['  return { nombre: n, photos, derniers: Array.isArray(photos) && photos.length > 0 };', '  return { nombre: n, photos, derniers: false };'],
  'compter-rien-lu-zero': ['  if (!lues.length) return null;\n  const vus', '  if (!lues.length) return 0;\n  const vus'],
  'compter-doublons': ['    if (id) vus.add(id); else sansId++;', '    sansId++;'],
};
const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const arbre = path.resolve((arg.find((a) => a.startsWith('--arbre=')) || '').split('=')[1] || path.join(__dirname, '..'));
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m, ...arg.filter((a) => a.startsWith('--arbre='))], { encoding: 'utf8' });
    const rouges = (r.stdout.match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}
let rouges = 0, verts = 0;
const dit = (ok, quoi, detail = '') => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? '\n     ' + String(detail).slice(0, 400) : ''}`); };
const lire = (rel) => { try { return fs.readFileSync(path.join(arbre, rel), 'utf8'); } catch (_) { return null; } };
const fin = () => { console.log(`\n${verts} verts, ${rouges} rouges.`); process.exit(rouges ? 1 : 0); };

(async () => {
  let src = lire('src/ecrans/espaceNombres.js');
  dit(!!src, 'la règle existe : src/ecrans/espaceNombres.js');
  if (!src) fin();
  if (mut) {
    const m = MUTATIONS[mut]; if (!m) { console.log('mutation inconnue'); process.exit(2); }
    if (!src.includes(m[0])) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); }
    src = src.replace(m[0], m[1]);
  }
  // La fraîcheur : la VRAIE règle de src/design/carteChiffres.js (ses deux lignes, recopiées telles quelles dans le dossier d'essai).
  const cc = lire('src/design/carteChiffres.js') || '';
  const lignes = cc.split('\n').filter((l) => /^export const (PUB_COLIS_MAX_MS|publicationColisFraiche) =/.test(l));
  dit(lignes.length === 2, 'la fraîcheur lue est celle du badge de Ventes (`publicationColisFraiche`)');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-esc-'));
  fs.mkdirSync(path.join(dir, 'design'));
  fs.mkdirSync(path.join(dir, 'ecrans'));
  fs.writeFileSync(path.join(dir, 'design', 'carteChiffres.js'), lignes.join('\n') + '\n');
  fs.writeFileSync(path.join(dir, 'colisCouverture.js'), lire('src/colisCouverture.js') || '');   // (21 déc.) « au moins » : la vraie règle
  fs.writeFileSync(path.join(dir, 'ecrans', 'n.mjs'), src);
  // (19 déc.) la lecture de la publication d'Annonces : le VRAI module, recopié tel quel.
  fs.writeFileSync(path.join(dir, 'annoncesEnLignePub.js'), lire('src/annoncesEnLignePub.js') || '');
  let R;
  try { R = await import(pathToFileURL(path.join(dir, 'ecrans', 'n.mjs')).href); } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }

  const T = Date.UTC(2026, 11, 17, 10);
  const frais = { total: 25, vinted: 18, leboncoin: 2, vestiaire: null, ebay: 5, at: T - 3600e3 };
  const vieux = { ...frais, at: T - 13 * 3600e3 };
  const ret = { total: 3, at: T - 600e3 };
  const N = (site, o) => R.nombresEspace(site, o, T);

  // (19 déc., onglets-sites) « en ligne » : la publication de l'écran Annonces (`vrm_annonces_enligne`), plus `online` de la coque
  // (une seconde addition : la cause du « 2 annonces en ligne ») — E1, E7, E8, E9 réécrits pour cette règle, rien d'affaibli.
  const PUB = (parSite, o = {}) => ({ owner: 'moi', at: T - 600e3, parSite, ...o });
  { const n = N('vinted', { aposter: frais, retirer: ret, online: 2, enligne: PUB({ vinted: { enligne: 42, aconfirmer: 59 } }), owner: 'moi', nonLus: 7, pret: true });
    dit(n.ventes === 18 && n.achats === 3 && n.annonces === 42 && n.aconfirmer === 59 && n.messages === 7, 'E1 Vinted : 18 à envoyer (sa part), 3 à retirer, 42 en ligne + 59 à confirmer (publiés par Annonces, jamais `online` de la coque), 7 non lus', JSON.stringify(n)); }
  dit(N('leboncoin', { aposter: frais, pret: true }).ventes === 2, 'E2 Leboncoin : sa part de la publication (2), pas le total');
  dit(N('vestiaire', { aposter: frais, pret: true }).ventes === null, 'E3 un site illisible dans la publication (null) ⇒ « — », jamais 0');
  dit(N('vinted', { aposter: vieux, pret: true }).ventes === null, 'E4 une publication de plus de 12 h ⇒ « — » (la règle du badge)');
  dit(N('vinted', { aposter: null, pret: false }).ventes === undefined && N('vinted', { aposter: null, pret: true }).ventes === null, 'E5 publication absente : « on lit » avant la base, « — » après (jamais une attente sans fin)');
  dit(N('vinted', { retirer: { total: 3, at: T - 13 * 3600e3 }, pret: true }).achats === null, 'E6 retraits de plus de 12 h ⇒ « — »');
  { const n = N('vinted', { pret: false });
    dit(n.messages === undefined && n.annonces === undefined && n.aconfirmer === undefined, 'E7 rien encore lu ni publié ⇒ « on lit » (barre grise), pas « — » ni 0', JSON.stringify(n)); }
  { const vieille = N('vinted', { enligne: PUB({ vinted: { enligne: 42, aconfirmer: 1 } }, { at: T - 13 * 3600e3 }), owner: 'moi', pret: true });
    const autre = N('vinted', { enligne: PUB({ vinted: { enligne: 42, aconfirmer: 1 } }, { owner: 'autre' }), owner: 'moi', pret: true });
    const pasLu = N('vinted', { enligne: PUB({ leboncoin: { enligne: 3, aconfirmer: 0 } }), owner: 'moi', pret: true });
    const absente = N('vinted', { nonLus: null, owner: 'moi', pret: true });
    dit(vieille.annonces === null && autre.annonces === null && pasLu.annonces === null && absente.annonces === null && absente.messages === null && vieille.aconfirmer === null,
      'E8 publication de plus de 12 h, d’un autre compte VRM, site pas lu, ou absente une fois la base lue ⇒ « — », jamais 0', JSON.stringify({ vieille, autre, pasLu, absente })); }
  dit(N('leboncoin', { enligne: PUB({ leboncoin: { enligne: 12, aconfirmer: 0 } }), owner: 'moi', pret: true }).annonces === 12 && N('leboncoin', { enligne: PUB({}), owner: 'moi', pret: true }).annonces === null, 'E9 Leboncoin : le nombre publié par Annonces pour CE site ; pas publié ⇒ « — »');
  { const O = (parSite, o = {}) => ({ owner: 'moi', at: T - 600e3, parSite, ...o });
    const a = N('vinted', { offres: O({ vinted: 4, vestiaire: 1 }), owner: 'moi', pret: true }), b = N('vestiaire', { offres: O({ vinted: 4, vestiaire: null }), owner: 'moi', pret: true });
    const c = N('vinted', { offres: O({ vinted: 4 }, { owner: 'autre' }), owner: 'moi', pret: true }), d = N('vinted', { offres: O({}), owner: 'moi', pret: true }), e = N('leboncoin', { offres: O({ vinted: 4 }), owner: 'moi', pret: true }), f = N('leboncoin', { offres: O({ vinted: 4, leboncoin: 2 }), owner: 'moi', pret: true });
    dit(a.offres === 4 && b.offres === null && c.offres === null && d.offres === null && e.offres === null && f.offres === 2, 'E29 offres sans réponse : la part de CE site publiée par Aujourd’hui (Leboncoin compris, 22 déc.) ; pas su, autre compte ⇒ « — »', JSON.stringify({ a, b, c, d, e, f })); }
  { const T3 = T, cs = [{ vinted_user_id: 1, login: 'gros' }, { vinted_user_id: 2, login: 'petit' }, { vinted_user_id: 3, login: 'neuf' }, { vinted_user_id: 4, login: 'frais' }];
    const r = R.comptesARelire(cs, { 1: T3 - 27 * 3600e3, 2: T3 - 3 * 86400e3, 4: T3 - 3600e3 }, T3), p = R.comptesARelire(cs, null, T3), m = R.comptesARelire(cs, { 1: T3 - 27 * 3600e3, 2: T3 - 3 * 86400e3 }, T3, 1);
    dit(r && r.n === 3 && r.liste.map((x) => x.login).join(',') === 'neuf,petit,gros' && p === null && m.n === 4 && m.liste.length === 1,
      'E30 comptes à relire : jamais lus d’abord, puis du plus ancien ; plus de 24 h seulement ; lectures pas sues ⇒ rien dit', JSON.stringify({ r, p, m })); }
  dit(JSON.stringify(R.CASES_SITE.leboncoin) === '["ventes","achats","offres","messages","annonces"]' && JSON.stringify(R.CASES_SITE.vestiaire) === '["ventes","achats","offres","messages","annonces"]' && !R.CASES_SITE.vinted.includes('favoris') && !R.CASES_SITE.vinted.includes('republier') && R.CASES_SITE.vinted.includes('offres'),
    'E31 une tuile seulement pour ce qui a un propriétaire sur CE site ; Favoris et Republier sont des gestes, plus des nombres', JSON.stringify(R.CASES_SITE));
  // (22 déc., lbc-vc-niveau) Leboncoin a sa case Achats : SA part de la publication (`parSite`), jamais le total de tous les sites.
  { const sans = N('leboncoin', { aposter: frais, retirer: ret, pret: true }).achats;
    const avec = N('leboncoin', { aposter: frais, retirer: { ...ret, parSite: { leboncoin: 2, vestiaire: null } }, pret: true });
    const vcNul = N('vestiaire', { aposter: frais, retirer: { ...ret, parSite: { leboncoin: 2, vestiaire: null } }, pret: true }).achats;
    const vieux = N('leboncoin', { aposter: frais, retirer: { ...ret, at: T - 13 * 3600e3, parSite: { leboncoin: 2 } }, pret: true }).achats;
    dit(sans === null && avec.achats === 2 && vcNul === null && vieux === null, 'E10 Leboncoin : la case Achats = SA part (`parSite`) ; sans elle, pas lue ou périmée ⇒ « — » (jamais le total de Vinted)', JSON.stringify({ sans, a: avec.achats, vcNul, vieux })); }
  { const c0 = R.chiffreCase('ventes', 0), cn = R.chiffreCase('ventes', null), cu = R.chiffreCase('ventes', undefined), cg = R.chiffreCase('annonces', 123456), cf = R.chiffreCase('favoris', 4);
    dit(c0.etat === 'lu' && c0.texte === '0', 'E11 0 SU s’écrit 0 (rien à envoyer)', JSON.stringify(c0));
    dit(cn.etat === 'passu' && cn.texte === '—', 'E12 pas su s’écrit « — »', JSON.stringify(cn));
    dit(cu.etat === 'lecture', 'E13 on lit ⇒ l’attente (la place du chiffre gardée)', JSON.stringify(cu));
    dit(cg.texte === '123\u202f456', 'E14 six chiffres : « 123 456 » (espace fine insécable)', JSON.stringify(cg));
    dit(cf.etat === 'lu' && cf.texte === '4' && cf.unite === 'esc.u.favoris', 'E15 Favoris, Republier ont leur nombre et leur unité', JSON.stringify(cf)); }
  { const vieux = { n: 4, at: T - 13 * 3600e3 }, neuf = { n: 4, at: T - 60e3 };
    const a = N('vinted', { favoris: neuf, republier: { n: 0, at: T }, pret: true }), b = N('vinted', { favoris: vieux, republier: vieux, pret: true });
    const c = N('vinted', { pret: false }), d = N('vinted', { pret: true });
    dit(a.favoris === 4 && a.republier === 0 && b.favoris === null && b.republier === null && c.favoris === undefined && d.favoris === null && d.republier === null,
      'E18 Favoris / Republier : publication de Ma journée < 12 h, sinon « — » ; absente ⇒ on lit, puis « — » une fois la base lue', JSON.stringify({ a, b, c, d })); }
  // (22 déc., lbc-vc-niveau) Leboncoin, Vestiaire : leurs non lus relevés (src/nonLusSites.js) ; rien relevé ⇒ « — », jamais 0.
  dit(N('leboncoin', { pret: true }).messages === null && N('vestiaire', { pret: false }).messages === undefined
    && N('leboncoin', { nonLusSites: { enLecture: true }, pret: true }).messages === undefined
    && N('leboncoin', { nonLusSites: { leboncoin: 4, vestiaire: null }, pret: true }).messages === 4
    && N('vestiaire', { nonLusSites: { leboncoin: 4, vestiaire: null }, pret: true }).messages === null
    && N('vestiaire', { nonLusSites: { leboncoin: null, vestiaire: 0 } }).messages === 0
    && N('leboncoin', { nonLusSites: null, pret: false }).messages === null,
    'E19 Leboncoin, Vestiaire : non lus relevés ⇒ leur nombre ; en lecture ⇒ on lit ; rien relevé / lecture ratée ⇒ « — », jamais 0');
  dit(JSON.stringify(R.clesPasSu(['ventes', 'favoris', 'messages'], { ventes: null, favoris: 3, messages: undefined })) === '["ventes"]', 'E20 seules les cases « — » ont leur raison sous « Pourquoi ? »');
  // (17 déc. soir) La petite ligne utile, LA case à geste, la phrase du compte.
  { const i = R.infosEspace('vinted', { ventesJour: 3, aConfirmer: 2 }), z = R.infosEspace('vinted', { ventesJour: 0, aConfirmer: null }), lb = R.infosEspace('leboncoin', { ventesJour: 3 });
    dit(i.ventes && i.ventes.n === 3 && i.annonces && i.annonces.n === 2 && !z.ventes && !z.annonces && !lb.ventes, 'E21 la ligne utile : « +3 aujourd’hui », « 2 à confirmer » ; rien pour 0 ni pour « pas su » ; Vinted seul', JSON.stringify({ i, z, lb })); }
  { const c = ['ventes', 'messages', 'achats', 'annonces'];
    dit(R.caseAction(c, { ventes: 0, achats: 2, messages: 5 }) === 'achats' && R.caseAction(c, { ventes: null, achats: undefined, messages: 0 }) === null && R.caseAction(c, { ventes: 1, messages: 4 }) === 'ventes',
      'E22 UNE case à geste au plus : envoyer, puis retirer, puis répondre ; « pas su » n’en fait jamais une'); }
  { const T2 = new Date(2026, 11, 17, 15, 0).getTime(), un = [{ vinted_user_id: 9, login: 'shop_cancale' }], trois = [...un, { vinted_user_id: 8, login: 'b' }, { vinted_user_id: 7, login: 'c' }];
    const a = R.phraseCompte(un, { 9: new Date(2026, 11, 17, 13, 27).getTime() }, T2), b = R.phraseCompte(un, null, T2), c = R.phraseCompte(trois, { 8: T2 - 3 * 86400e3 }, T2), d = R.phraseCompte([], {}, T2);
    dit(a && a.cle === 'esc.c.un.heure' && a.vars.heure === '13:27' && a.vars.login === 'shop_cancale' && b && b.cle === 'esc.c.un' && c && c.cle === 'esc.c.plusieurs.jours' && c.vars.n === 3 && c.vars.j === 3 && d === null,
      'E23 « shop_cancale · lu à 13:27 » ; heure pas sue ⇒ le pseudo seul ; plusieurs ⇒ leur nombre', JSON.stringify({ a, b, c, d })); }
  { const P = { at: T - 60e3, parSite: { vinted: [{ cle: 'Vinted:1', prix: '40 €' }, { cle: 'Vinted:2' }, { cle: 'Vinted:3' }, { cle: 'Vinted:4' }, { cle: 'Vinted:5' }], leboncoin: [] } };
    const a = R.dernieresDuSite(P, 'vinted', T), b = R.dernieresDuSite(P, 'leboncoin', T), c = R.dernieresDuSite({ ...P, at: T - 13 * 3600e3 }, 'vinted', T), d = R.dernieresDuSite(null, 'vinted', T);
    dit(a.length === 4 && b.length === 0 && c.length === 0 && d.length === 0, 'E24 « Dernières ventes » de CE site : la publication de Ma journée < 12 h, 4 au plus ; vieille ou absente ⇒ rien (bande cachée)', JSON.stringify({ a: a.length, b, c, d })); }
  // (18 déc. soir) Les vignettes des cases : les photos LUES de ses articles, 3 au plus, https, sans doublon ; rien lu ⇒ null (pas su),
  // jamais [] ; la pile d'Achats sous « N à retirer » = les achats au point relais seulement.
  { const ph = (it) => it.p;
    const L = [{ ok: true, items: [{ p: 'https://a/1' }, { p: 'http://b/2' }, { p: 'https://a/1' }, { p: 'javascript:x' }, { p: 'https://c/3' }, { p: 'https://d/4' }, { p: 'https://e/5' }] }];
    const a = R.apercuPhotos(L, ph), b = R.apercuPhotos([{ ok: false, items: [] }, null], ph), c = R.apercuPhotos([{ ok: true, items: [] }], ph);
    const d = R.apercuPhotos([{ ok: true, items: [{ p: 'https://x/1', t: 1, s: 'annulée' }, { p: 'https://x/2', t: 3 }, { p: 'https://x/3', t: 2 }] }], ph, { garder: (o) => o.s !== 'annulée', trier: (x, y) => y.t - x.t });
    dit(JSON.stringify(a) === '["https://a/1","https://c/3","https://d/4"]' && b === null && Array.isArray(c) && !c.length && JSON.stringify(d) === '["https://x/2","https://x/3"]',
      'E25 vignettes : 3 photos lues au plus, https seulement, sans doublon, triées ; rien lu ⇒ null (pas su), lu vide ⇒ []', JSON.stringify({ a, b, c, d })); }
  { const ap = { relais: ['https://r/1'], derniers: ['https://d/1', 'https://d/2'] };
    dit(JSON.stringify(R.pileAchats(3, ap)) === '["https://r/1"]' && JSON.stringify(R.pileAchats(0, ap)) === '["https://d/1","https://d/2"]' && R.pileAchats(null, ap).length === 2
      && R.pileAchats(3, undefined) === undefined && R.pileAchats(3, null) === null,
      'E26 la pile d’Achats sous « 3 à retirer » = ses achats au point relais ; 0 ou « — » ⇒ ses derniers achats ; on lit / pas su gardés'); }
  // (18 déc. soir, revue des planches) La case Achats : on connaît les articles au point relais ⇒ on connaît leur nombre ; des
  // photos qui ne sont que les « derniers achats » se disent comme telles, et le « — » reste.
  { const L = [{ ok: true, items: [{ id: 1, r: 1 }, { id: 2, r: 1 }, { id: 3 }] }, { ok: true, items: [{ id: 2, r: 1 }, { r: 1 }] }, { ok: false }];
    const a = R.compterLues(L, (o) => o.r, (o) => o.id), b = R.compterLues([{ ok: false }, null], (o) => o.r, (o) => o.id), c = R.compterLues([{ ok: true, items: [] }], null, null);
    dit(a === 3 && b === null && c === 0, 'E27 compter une lecture : un article par identifiant, rien lu ⇒ null (jamais 0), lu vide ⇒ 0', JSON.stringify({ a, b, c })); }
  { const ap = { relais: ['https://r/1'], relaisN: 4, derniers: ['https://d/1'] }, ap0 = { relais: [], relaisN: 0, derniers: ['https://d/1'] };
    const a = R.caseAchats(2, ap), b = R.caseAchats(null, ap), c = R.caseAchats(null, ap0), d = R.caseAchats(0, ap0), e = R.caseAchats(null, undefined), f = R.caseAchats(null, null);
    dit(a.nombre === 2 && !a.derniers && b.nombre === 4 && b.source === 'relais' && JSON.stringify(b.photos) === '["https://r/1"]'
      && c.nombre === null && c.derniers === true && JSON.stringify(c.photos) === '["https://d/1"]' && d.nombre === 0 && d.derniers === true
      && e.nombre === null && e.photos === undefined && !e.derniers && f.photos === null && !f.derniers,
      'E28 case Achats : nombre publié, sinon celui des achats lus au point relais ; derniers achats ⇒ « — » et dits « Derniers achats »', JSON.stringify({ a, b, c, d, e, f })); }
  // L'écran ne recompte rien : aucun calcul de liste dans EspaceSite.jsx.
  const ecran = (lire('src/ecrans/EspaceSite.jsx') || '').replace(/\/\/[^\n]*/g, '');
  dit(/nombresEspace\(/.test(ecran) && !/\.filter\(|\.reduce\(/.test(ecran), 'E16 l’écran lit `nombresEspace`, il ne compte rien lui-même');
  // (19 déc.) les cases sont des tuiles de Mes chiffres (`svd-case`), toujours porteuses de leur état et de leur nombre.
  dit(/svd-case/.test(ecran) && /data-esc-etat/.test(ecran) && /data-esc-n/.test(ecran), 'E17 les cases portent leur état (data-esc-etat) et leur nombre (data-esc-n)');
  // (19 déc., « 2 annonces en ligne ») l'onglet CONSOMME le nombre d'Annonces : ni l'écran ni la coque ne lui passent `online`.
  const app = (lire('src/App.jsx') || '').replace(/\/\/[^\n]*/g, '');
  const viv = (/const vivantsEspace = [^\n]*/.exec(app) || [''])[0];
  dit(!!viv && !/\bonline\b|annAConfirmer/.test(viv) && !/\bonline\b/.test(ecran) && /lirePubEnLigne/.test(lire('src/ecrans/espaceNombres.js') || ''),
    'E32 « en ligne » de l’onglet = la publication d’Annonces ; ni `liveStats.online` ni `annAConfirmer` ne lui sont passés', viv.slice(0, 200));
  fin();
})();
