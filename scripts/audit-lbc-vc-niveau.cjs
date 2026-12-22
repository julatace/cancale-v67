// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « lbc-vc-niveau » (22 déc.) — Leboncoin et Vestiaire au niveau de Vinted, côté APP (§2.11 : les mêmes informations,
//  les mêmes textes). Grille : docs/passation/2026-12-22-grille-plateformes.md.
//   N1-N6  LA règle des non lus (src/nonLusSites.js), EXÉCUTÉE : un compte Leboncoin vu sous ses deux identifiants compte une
//          fois ; rien relevé / compteur illisible ⇒ null (jamais 0) ; Vestiaire = la règle d'avant (déplacée telle quelle) ;
//          lecture ratée ⇒ null ; 50 comptes au même nom restent 50 comptes (l'identité, jamais le nom).
//   T1-T3  l'onglet d'un site : la tuile Messages existe pour Leboncoin ET Vestiaire, lue par `nombresEspace` (vrai module).
//   S1-S3  une seule règle : App.jsx ne la redéfinit plus ; Messages · Leboncoin la lit ; ses textes passent par tr().
//   (2e lot, 22 déc.) G1-G4  les gestes de l'onglet (src/gestesSite.js) : Leboncoin « Republier », Vestiaire « J'aime », par la
//          porte `peutAgir` (voie panneau) — porte fermée ou muette ⇒ éteint avec la raison ; le geste jugé = celui d'ouvrirPanneau.
//   O4-O5  titre, photo, prix d'une offre Leboncoin : l'annonce DU FIL (son id exact), lecture projetée ; jamais une ressemblance.
//   F1-F5  la frise complète Leboncoin / Vestiaire (src/friseSites.js) : chaque étape LUE seulement, aucune déduction.
//   R1-R3  les retraits Leboncoin / Vestiaire de l'onglet (src/retirerSite.js `retirerDesSites` + case Achats) ; pas su ⇒ —.
//  `--prouve` : chaque mutation doit rendre l'audit rouge. `--arbre=<dossier>` : juger un autre arbre (le code d'avant).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const MUTATIONS = {
  'lbc-double': ["    const k = nu(id);", "    const k = String(id);"],
  'lbc-rien-zero': ["  if (!parId.size) return null;", "  if (!parId.size) return { n: 0, comptes: 0, at: '' };"],
  'lbc-illisible': ["    if (!(Number.isSafeInteger(u) && u >= 0 && u < 10000)) continue;", "    if (!Number.isFinite(u)) { parId.set(k, { n: 0, at: '' }); continue; }"],
  'lecture-ratee-vide': ["  if (!Array.isArray(rows)) return null;", "  if (!Array.isArray(rows)) rows = [];"],
  'vc-rien-zero': ["  return { leboncoin: lbc ? lbc.n : null, vestiaire: vc ? vc.n : null };", "  return { leboncoin: lbc ? lbc.n : null, vestiaire: vc ? vc.n : 0 };"],
  'offres-lbc-oubliees': ["  if (leboncoin && leboncoin.etat === 'lu') {", "  if (false) {"],
  'offres-lbc-de-moi': ["  if (der.deMoi !== false) return null;\n  if (etatOffreLbc(der.s) !== 'attente') return null;", "  if (etatOffreLbc(der.s) !== 'attente') return null;"],
  'tuile-absente': ["  leboncoin: Object.freeze(['ventes', 'achats', 'offres', 'messages', 'annonces']),", "  leboncoin: Object.freeze(['ventes', 'annonces']),"],
  'geste-porte-ignoree': ["    const ok = !!(v && v.ok === true);", "    const ok = true;"],
  'geste-lbc-absent': ["    Object.freeze({ cle: 'republier', icone: 'repub', libelle: 'esc2.g.republier', panneau: { page: 'annonces', action: 'republier' }, geste: 'republier' }),\n", ""],
  'offre-titre-ressemblance': ["      const src = an && typeof an === 'object' ? an : f;", "      const src = an && typeof an === 'object' ? an : (Object.values(leboncoin.annonces || {})[0] || f);"],
  'offre-select-data': ["  return 'id=eq.lbc_listings&select=' + l.map(", "  return 'id=eq.lbc_listings&select=data,' + l.map("],
  'frise-deduite': ["  p.enroute = !avant && RE_LBC_ROUTE.test(t) ? lueP(null, 'transaction') : NON;", "  p.enroute = !avant && (RE_LBC_ROUTE.test(t) || RE_LBC_LIVRE.test(t)) ? lueP(null, 'transaction') : NON;"],
  'frise-vc-paiement-pending': ["  p.versee = verse ? lueP(verse, 'versement') : s('sellerPayment') === 'done'", "  p.versee = verse ? lueP(verse, 'versement') : s('sellerPayment') !== ''"],
  'retrait-zero-pas-lu': ["    if (!suiviLu || !lus || lus[site] !== true || !Array.isArray(cartes) || typeof colonnesDe !== 'function') { out[site] = null; continue; }", "    if (!Array.isArray(cartes) || typeof colonnesDe !== 'function') { out[site] = 0; continue; }"],
  'frise-francais': ["{nomEtape(e)}{e.cle === 'enroute'", "{e.label}{e.cle === 'enroute'"],
  'frise-pas-lu-francais': ["  if (e.etat === 'paslu' && s === 'pas lu') return tr('ventes.frise.paslu');\n", ""],
  'retrait-total-vinted': ["    else out.achats = nb(retirer.parSite[site] === undefined ? null : retirer.parSite[site]);", "    else out.achats = nb(retirer.total);"],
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
const sansCommentaires = (t) => String(t || '').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');

(async () => {
  // Les modules jugés, copiés dans un dossier temporaire (mutation appliquée là, jamais dans l'arbre).
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-lbc-vc-'));
  const copier = (rel, dest) => {
    let t = lire(rel); if (t == null) return false;
    for (const [m, [a, b]] of Object.entries(MUTATIONS)) if (m === mut) { if (!t.includes(a)) continue; t = t.replace(a, b); }
    fs.mkdirSync(path.dirname(path.join(tmp, dest)), { recursive: true }); fs.writeFileSync(path.join(tmp, dest), t); return true;
  };
  // Copie un module ET ses imports relatifs (récursivement), chacun avec la mutation appliquée.
  const vus = new Set();
  const copierArbre = (rel) => {
    const r0 = rel.replace(/\\/g, '/');
    if (vus.has(r0)) return true; vus.add(r0);
    if (!copier(r0, r0)) return false;
    const t = lire(r0) || '';
    for (const m of t.matchAll(/^\s*(?:import|export)\s[^'"\n]*?from\s*['"](\.{1,2}\/[^'"]+)['"]/gm)) copierArbre(path.posix.normalize(path.posix.join(path.posix.dirname(r0), m[1])));
    return true;
  };
  let R = null, E = null;
  if (copier('src/nonLusSites.js', 'src/nonLusSites.js')) { try { R = await import(pathToFileURL(path.join(tmp, 'src/nonLusSites.js')).href); } catch (e) { dit(false, 'N0 src/nonLusSites.js se charge', e.message); } }
  dit(!!R, 'N0 la règle des non lus Leboncoin / Vestiaire existe (src/nonLusSites.js)');
  if (R) {
    // N1 un compte sous ses deux identifiants (messagerie et session privée, 5.212) : UNE fois.
    const a = R.nonLusLeboncoin({ '8442c3e8': { unread: 3, at: '2026-12-22T09:00:00Z' }, 'lbc-account:8442c3e8': { unread: 3, at: '2026-12-22T09:00:00Z' }, 'lbc-account:77aa': { unread: 2, at: '2026-12-21T09:00:00Z' } });
    dit(!!a && a.n === 5 && a.comptes === 2 && a.at === '2026-12-21T09:00:00Z', 'N1 Leboncoin : un compte vu sous ses deux identifiants compte une fois (3 + 2 = 5, 2 comptes, le relevé le plus ancien)', JSON.stringify(a));
    // N2 rien relevé ⇒ null ; compteur illisible ignoré, jamais 0 inventé.
    const v0 = R.nonLusLeboncoin({}), v1 = R.nonLusLeboncoin(null), v2 = R.nonLusLeboncoin({ x: { unread: 'beaucoup' } }), v3 = R.nonLusLeboncoin({ x: { unread: 0 }, y: { unread: -1 } });
    dit(v0 === null && v1 === null && v2 === null && !!v3 && v3.n === 0 && v3.comptes === 1, 'N2 rien relevé / illisible ⇒ null (« — ») ; un vrai 0 relevé reste 0', JSON.stringify({ v0, v1, v2, v3 }));
    // N3 Vestiaire : la règle d'avant (5.299), telle quelle.
    const c = R.nonLusVestiaire(null, { a: { messages: 2, at: '2026-12-22' }, b: { messages: 1, at: '2026-12-20' } }), d = R.nonLusVestiaire({ messages: 4, at: 'x' }, null), e = R.nonLusVestiaire(null, {});
    dit(!!c && c.n === 3 && c.comptes === 2 && c.at === '2026-12-20' && !!d && d.n === 4 && e === null, 'N3 Vestiaire : par compte, puis l’ancien compteur ; rien ⇒ null', JSON.stringify({ c, d, e }));
    // N4 les lignes lues ⇒ les deux sites ; lecture ratée ⇒ null ; ligne absente ⇒ ce site pas su.
    const l = R.nonLusSitesDeLignes([{ id: 'lbc_messages', compteurs: { k: { unread: 6 } } }]), m = R.nonLusSitesDeLignes(null), o = R.nonLusSitesDeLignes([]);
    dit(!!l && l.leboncoin === 6 && l.vestiaire === null && m === null && !!o && o.leboncoin === null && o.vestiaire === null, 'N4 lignes ⇒ { leboncoin: 6, vestiaire: — } ; lecture ratée ⇒ null ; rien rangé ⇒ « — » partout', JSON.stringify({ l, m, o }));
    // N5 la requête : scalaires projetés, jamais `select=data` (§4.4), les deux seules lignes.
    dit(/select=id,compteur:data->compteur,compteurs:data->compteurs$/.test(R.REQ_NONLUS_SITES) && /id=in\.\(lbc_messages,vc_messages\)/.test(R.REQ_NONLUS_SITES) && !/select=data\b/.test(R.REQ_NONLUS_SITES), 'N5 une requête, deux lignes, scalaires projetés', R.REQ_NONLUS_SITES);
    // N6 50 comptes au MÊME nom : 50 identités, 50 comptes (le nom ne relie rien, §5).
    const cin = {}; for (let i = 0; i < 50; i++) cin['lbc-account:id' + i] = { unread: 1, name: 'Julien' };
    const f = R.nonLusLeboncoin(cin);
    dit(!!f && f.n === 50 && f.comptes === 50, 'N6 50 comptes au même nom restent 50 comptes (identité seule)', JSON.stringify(f));
  }
  // T : l'onglet d'un site (vrai espaceNombres.js, avec ses imports copiés à côté).
  // (comme audit-espace-carre) la fraîcheur : les deux lignes de la VRAIE règle de carteChiffres.js ; le reste tel quel.
  const deps = ['src/ecrans/espaceNombres.js', 'src/colisCouverture.js', 'src/annoncesEnLignePub.js'];
  let pret = true;
  for (const d of deps) if (!copier(d, d)) pret = false;
  const cc = (lire('src/design/carteChiffres.js') || '').split('\n').filter((l) => /^export const (PUB_COLIS_MAX_MS|publicationColisFraiche) =/.test(l));
  if (cc.length === 2) { fs.mkdirSync(path.join(tmp, 'src/design'), { recursive: true }); fs.writeFileSync(path.join(tmp, 'src/design/carteChiffres.js'), cc.join('\n') + '\n'); } else pret = false;
  if (pret) { try { E = await import(pathToFileURL(path.join(tmp, 'src/ecrans/espaceNombres.js')).href); } catch (e) { dit(false, 'T0 espaceNombres.js se charge', e.message); } }
  if (E) {
    dit(E.CASES_SITE.leboncoin.includes('messages') && E.CASES_SITE.vestiaire.includes('messages'), 'T1 Leboncoin et Vestiaire ont la tuile Messages, comme Vinted', JSON.stringify(E.CASES_SITE));
    const nl = { leboncoin: 4, vestiaire: null };
    const a = E.nombresEspace('leboncoin', { nonLusSites: nl, pret: true }), b = E.nombresEspace('vestiaire', { nonLusSites: nl, pret: true }), c = E.nombresEspace('vestiaire', { nonLusSites: { enLecture: true }, pret: true });
    dit(a.messages === 4 && b.messages === null && c.messages === undefined, 'T2 la tuile lit les non lus relevés : 4 ; Vestiaire pas relevé ⇒ « — » ; en lecture ⇒ on lit', JSON.stringify({ a: a.messages, b: b.messages, c: c.messages }));
    const ch = E.chiffreCase('messages', b.messages);
    dit(ch.etat === 'passu' && ch.texte === '—', 'T3 « pas su » s’écrit « — », jamais 0', JSON.stringify(ch));
  }
  // O : les offres Leboncoin dans « Offres sans réponse » (vrai offresSansReponse.js + vraie règle du fil src/offreLbc.js).
  let O = null;
  if (copier('src/offresSansReponse.js', 'src/offresSansReponse.js') && copier('src/offreLbc.js', 'src/offreLbc.js')) { try { O = await import(pathToFileURL(path.join(tmp, 'src/offresSansReponse.js')).href); } catch (e) { dit(false, 'O0 offresSansReponse.js se charge', e.message); } }
  if (O) {
    const T = Date.UTC(2026, 11, 22, 10);
    const fil = (conv, offres, x = {}) => ({ conv, compte: 'lbc-account:8442c3e8', annonce: '2712345678', offres, ...x });
    const att = (id, c, at, deMoi = false, st = '') => ({ id, c, at, deMoi, s: st });
    const fils = [fil('cv1', [att('m1', 4500, '2026-12-22T08:00:00Z')]), fil('cv2', [att('m2', 4000, '2026-12-21T08:00:00Z'), att('m3', 4200, '2026-12-21T09:00:00Z', true)]),
      fil('cv3', [att('m4', 3900, '2026-12-22T07:00:00Z', false, 'ACCEPTED')]), fil('cv1', [att('m1', 4500, '2026-12-22T08:00:00Z')])];
    const r = O.offresSansReponse({ vinted: new Map(), leboncoin: { etat: 'lu', fils }, maintenant: T });
    const lb = r.lignes.filter((l) => l.site === 'leboncoin');
    dit(r.etat === 'lu' && lb.length === 1 && lb[0].cle === 'lbc:cv1:m1' && lb[0].offre === 45 && lb[0].conv === 'cv1' && !r.nonLus.includes('leboncoin'),
      'O1 Leboncoin : la seule offre qui attend SA réponse (de l’acheteur, en attente, la dernière du fil), une fois par conversation, 45 €', JSON.stringify(r));
    const p = O.offresSansReponse({ vinted: new Map(), maintenant: T }), q = O.offresSansReponse({ vinted: new Map(), leboncoin: null, maintenant: T });
    dit(p.nonLus.includes('leboncoin') && q.nonLus.includes('leboncoin') && q.partiel === true && !p.lignes.some((l) => l.site === 'leboncoin'),
      'O2 source pas fournie ou ratée ⇒ Leboncoin NOMMÉ (pas su), jamais compté 0', JSON.stringify({ p: p.nonLus, q: [q.nonLus, q.partiel] }));
    const cin = []; for (let i = 0; i < 50; i++) cin.push(fil('conv' + i, [att('m' + i, 5000, '2026-12-22T08:00:00Z')], { annonce: '2712345678' }));
    const z = O.offresSansReponse({ vinted: new Map(), leboncoin: { etat: 'lu', fils: cin }, maintenant: T });
    dit(z.lignes.length === 50 && new Set(z.lignes.map((l) => l.cle)).size === 50, 'O3 50 offres identiques sur la même annonce : 50 lignes, chacune SA conversation (identité, jamais ressemblance)', z.lignes.length);
  }

  // ── 2e lot (22 déc.) ──────────────────────────────────────────────────────────────────────────────────────────
  // G : les gestes de l'onglet du site (vrai src/gestesSite.js) avec une porte simulée.
  let G = null;
  if (copierArbre('src/gestesSite.js')) { try { G = await import(pathToFileURL(path.join(tmp, 'src/gestesSite.js')).href); } catch (e) { dit(false, 'G0 src/gestesSite.js se charge', e.message); } }
  dit(!!G, 'G0 la règle des gestes de l’onglet d’un site existe (src/gestesSite.js)');
  if (G) {
    const appels = [];
    const ouvre = (site, compte, geste, par) => { appels.push([site, compte, geste, par].join('|')); return { ok: true }; };
    const ferme = () => ({ ok: false, raison: 'onglet', cle: 'agir.raison.onglet', vars: {} });
    const lo = G.gestesSite('leboncoin', ouvre), lf = G.gestesSite('leboncoin', ferme), lm = G.gestesSite('leboncoin', null), vo = G.gestesSite('vestiaire', ouvre), vf = G.gestesSite('vestiaire', ferme);
    const rep = (l, c) => l.find((g) => g.cle === c) || null;
    dit(!!rep(lo, 'republier') && rep(lo, 'republier').ok === true && !!rep(vo, 'aimes') && rep(vo, 'aimes').ok === true,
      'G1 Leboncoin a « Republier », Vestiaire « J’aime » dans l’onglet du site (porte ouverte ⇒ allumés)', JSON.stringify({ lo, vo }));
    dit(rep(lf, 'republier').ok === false && rep(lf, 'republier').verdict.cle === 'agir.raison.onglet' && rep(vf, 'aimes').ok === false && rep(lm, 'republier').ok === false && rep(lm, 'republier').verdict.cle === 'agir.raison.lecture' && rep(lf, 'reglages').ok === true,
      'G2 porte fermée ⇒ le bouton reste, éteint, avec SA raison ; porte muette ⇒ éteint (« pas su » ≠ oui) ; Réglages reste allumé', JSON.stringify({ lf, lm }));
    dit(appels.includes('leboncoin|*|republier|panneau') && appels.includes('vestiaire|*|favoris|panneau'), 'G3 le geste jugé est celui de la porte du panneau (republier, favoris), voie « panneau »', appels.join(' ; '));
    // G4 le geste jugé = celui que juge ouvrirPanneau pour ce lien (gesteDuPanneau, lu dans src/ouvrirPanneau.js — même table).
    const op = lire('src/ouvrirPanneau.js') || '';
    const gdp = /export function gesteDuPanneau[\s\S]*?\n}/.exec(op);
    let ok4 = false, det4 = '';
    if (gdp) { try { const f = new Function(gdp[0].replace(/^export /, '') + '\nreturn gesteDuPanneau;')(); ok4 = ['leboncoin', 'vestiaire'].every((s2) => G.GESTES_SITE[s2].filter((g) => g.panneau).every((g) => f(g.panneau.page, g.panneau.action) === g.geste)); det4 = JSON.stringify(G.GESTES_SITE); } catch (e) { det4 = e.message; } }
    dit(ok4, 'G4 chaque geste du panneau est jugé sous le nom qu’ouvrirPanneau lui donne (aucune porte contournée)', det4);
  }
  if (O) {
    // O4 titre / photo / prix PAR L'ID de l'annonce du fil ; annonce d'un autre id jamais prise ; pas lue ⇒ vide.
    const T = Date.UTC(2026, 11, 22, 10);
    const att = { id: 'm1', c: 4500, at: '2026-12-22T08:00:00Z', deMoi: false, s: '' };
    const fils = [{ conv: 'cv1', compte: 'a', annonce: '2712345678', offres: [att] }, { conv: 'cv2', compte: 'a', annonce: '2799999999', offres: [{ ...att, id: 'm2' }] }];
    const annonces = { 2712345678: { titre: 'Samba noire', photo: 'https://img.example/1.jpg', prix: 60 }, 2711111111: { titre: 'Autre', photo: 'https://img.example/2.jpg', prix: 80 } };
    const r = O.offresSansReponse({ vinted: new Map(), leboncoin: { etat: 'lu', fils, annonces }, maintenant: T });
    const l1 = r.lignes.find((l) => l.conv === 'cv1'), l2 = r.lignes.find((l) => l.conv === 'cv2');
    dit(!!l1 && l1.titre === 'Samba noire' && l1.photo === 'https://img.example/1.jpg' && l1.prix === 60 && !!l2 && l2.titre === '' && l2.photo === null && l2.prix === null,
      'O4 l’offre Leboncoin porte le titre, la photo et le prix de SON annonce (id exact) ; une annonce pas lue ⇒ rien (jamais une autre)', JSON.stringify({ l1, l2 }));
    const aLes3 = ['idsAnnoncesLbc', 'requeteAnnoncesLbc', 'annoncesLbcDeLigne'].every((k) => typeof O[k] === 'function');
    if (!aLes3) dit(false, 'O5 la lecture projetée des annonces des fils existe (idsAnnoncesLbc, requeteAnnoncesLbc, annoncesLbcDeLigne)');
    else {
    const ids = O.idsAnnoncesLbc([...fils, { annonce: 'x' }, { annonce: '2712345678' }]), q = O.requeteAnnoncesLbc(ids);
    const lu = O.annoncesLbcDeLigne([{ t0: ' Samba ', f0: 'https://img.example/1.jpg', p0: [55], t1: null, f1: 'javascript:x', p1: null }], ids), rate = O.annoncesLbcDeLigne(null, ids);
    dit(ids.join(',') === '2712345678,2799999999' && /^id=eq\.lbc_listings&select=t0:data->items->"2712345678"->>subject,f0:data->items->"2712345678"->>photo,p0:data->items->"2712345678"->price,t1:/.test(q) && !/select=data(,|$)|->items(,|$)/.test(q)
      && lu && lu['2712345678'] && lu['2712345678'].titre === 'Samba' && lu['2712345678'].prix === 55 && !('2799999999' in lu) && rate === null,
      'O5 lecture PROJETÉE des seules annonces des fils (jamais `select=data`) ; photo non https refusée ; lecture ratée ⇒ null', JSON.stringify({ ids, q, lu, rate }));
    }
  }
  // F : la frise complète (vrai src/friseSites.js et ses règles partagées).
  let F = null;
  if (copierArbre('src/friseSites.js')) { try { F = await import(pathToFileURL(path.join(tmp, 'src/friseSites.js')).href); } catch (e) { dit(false, 'F0 src/friseSites.js se charge', e.message); } }
  dit(!!F && typeof F.preuvesFriseCompleteLbc === 'function' && typeof F.preuvesFriseCompleteVc === 'function', 'F0 la frise complète Leboncoin / Vestiaire existe (src/friseSites.js)');
  if (F && typeof F.preuvesFriseCompleteLbc === 'function') {
    const etats = (r) => r ? Object.fromEntries(Object.entries(r.preuves).map(([k, v]) => [k, v.lu ? 1 : 0])) : null;
    // F1 livrée + finalisée + payée lues ; déposée / en route / bordereau PAS lus ⇒ jamais cochés par déduction.
    const a = etats(F.preuvesFriseCompleteLbc({ txId: '9', isSeller: true, dateVente: '2026-12-01T10:00:00Z', parcelStatus: 'delivered', parcelColor: 'finished', stepLabel: 'Paiement effectué' }));
    dit(!!a && a.vendue === 1 && a.bordereau === 0 && a.deposee === 0 && a.enroute === 0 && a.livree === 1 && a.finalisee === 1 && a.versee === 1,
      'F1 Leboncoin : livrée, finalisée, payée LUES ; déposée, en route, bordereau pas lus ⇒ « pas lu » (aucune déduction)', JSON.stringify(a));
    // F2 « en cours de livraison » n'est pas livrée ; « à envoyer » ne prouve rien ; Colis fait (ms) prouve déposée, datée.
    const b = F.preuvesFriseCompleteLbc({ txId: '9', isSeller: true, parcelStatus: 'out_for_delivery' }), c = etats(F.preuvesFriseCompleteLbc({ txId: '9', isSeller: true, stepLabel: 'À envoyer' })), d = F.preuvesFriseCompleteLbc({ txId: '9', isSeller: true, stepLabel: 'À envoyer' }, { colisFait: 1766400000000 });
    dit(b.preuves.enroute.lu && !b.preuves.livree.lu && c.deposee === 0 && c.enroute === 0 && c.livree === 0 && d.preuves.deposee.lu && d.preuves.deposee.t === 1766400000000,
      'F2 « en cours de livraison » : en route, pas livrée ; « à envoyer » ne prouve rien ; « Colis fait » prouve déposée, à SA date', JSON.stringify({ b: b.preuves, c, d: d.preuves.deposee }));
    // F3 annulée ⇒ pas de frise ; un achat (isSeller false) ⇒ pas de frise de vente.
    dit(F.preuvesFriseCompleteLbc({ txId: '9', isSeller: true, stepStatus: 'cancelled' }) === null && F.preuvesFriseCompleteLbc({ txId: '9', isSeller: false }) === null, 'F3 Leboncoin annulée ou achat ⇒ pas de frise de vente');
    // F4 Vestiaire : envoyé (done), contrôle EN COURS (pas coché, étape montrée), le reste « upcoming » ⇒ pas lu.
    const e = F.preuvesFriseCompleteVc({ date: '2026-12-01', etapesVc: { sellerSale: 'done', sellerShipment: 'done', sellerConformity: 'pending', sellerDelivery: 'upcoming', sellerPayment: 'upcoming' }, etat: 'IN_PROGRESS' });
    const ev = etats(e);
    dit(!!e && e.verification === true && ev.vendue === 1 && ev.deposee === 1 && ev.centre === 0 && ev.enroute === 0 && ev.livree === 0 && ev.finalisee === 0 && ev.versee === 0,
      'F4 Vestiaire : envoyé lu, contrôle en cours montré sans coche, livraison / paiement « upcoming » ⇒ pas lus', JSON.stringify(e));
    // F5 Vestiaire : paiement « done » sans date ⇒ versée lue, sans date ; date de versement lue ⇒ sa date ; sans contrôle écrit ⇒ pas d'étape centre.
    const f = F.preuvesFriseCompleteVc({ date: '2026-12-01', etapesVc: { sellerSale: 'done', sellerShipment: 'done', sellerDelivery: 'done', sellerPayment: 'done' } });
    const g = F.preuvesFriseCompleteVc({ date: '2026-12-01', etapesVc: { sellerSale: 'done', sellerPayment: 'pending' } });
    dit(!!f && f.verification === false && !('centre' in f.preuves) && f.preuves.livree.lu && f.preuves.versee.lu && f.preuves.versee.t === null && !!g && !g.preuves.versee.lu,
      'F5 Vestiaire : paiement « done » ⇒ versée (sans date inventée) ; « pending » ⇒ pas versée ; pas de contrôle écrit ⇒ pas d’étape contrôle', JSON.stringify({ f, g }));
  }
  // R : les retraits Leboncoin / Vestiaire (vrai src/retirerSite.js + vrai src/colisColonnes.js) et la case Achats.
  let RS = null, CC = null;
  if (copierArbre('src/retirerSite.js') && copierArbre('src/colisColonnes.js')) { try { RS = await import(pathToFileURL(path.join(tmp, 'src/retirerSite.js')).href); CC = await import(pathToFileURL(path.join(tmp, 'src/colisColonnes.js')).href); } catch (e) { dit(false, 'R0 retirerSite.js / colisColonnes.js se chargent', e.message); } }
  if (RS && CC) {
    const carte = (cle, site, x = {}) => ({ cle, site, groupe: 'retirer', ...x });
    const cartes = [carte('a', 'leboncoin'), carte('b', 'leboncoin', { horsCompte: true }), carte('c', 'vinted'), carte('d', 'vinted'), carte('e', 'vestiaire', { groupe: 'partis' })];
    const r = typeof RS.retirerDesSites === 'function' ? RS.retirerDesSites({ cartes, colonnesDe: CC.colonnesColis, lus: { leboncoin: true, vestiaire: true }, suiviLu: true }) : null;
    const ref = RS.chiffresRetirer({ site: 'leboncoin', colRet: CC.colonnesColis(cartes, 'leboncoin').colonnes.find((c) => c.cle === 'retirer'), lu: true }).n;
    dit(!!r && r.leboncoin === 1 && r.leboncoin === ref && r.vestiaire === 0, 'R1 retraits par site = le nombre d’Achats sous ce site (une carte « à vérifier » visible, pas comptée ; un colis parti hors du compte)', JSON.stringify({ r, ref }));
    const p = typeof RS.retirerDesSites === 'function' ? RS.retirerDesSites({ cartes, colonnesDe: CC.colonnesColis, lus: { leboncoin: false, vestiaire: true }, suiviLu: true }) : null;
    const q = typeof RS.retirerDesSites === 'function' ? RS.retirerDesSites({ cartes, colonnesDe: CC.colonnesColis, lus: { leboncoin: true, vestiaire: true }, suiviLu: false }) : null;
    dit(!!p && p.leboncoin === null && p.vestiaire === 0 && !!q && q.leboncoin === null && q.vestiaire === null, 'R2 achats du site pas lus, ou suivis pas lus ⇒ null (« — »), jamais 0', JSON.stringify({ p, q }));
  }
  if (E) {
    const ret = { total: 7, at: Date.now() - 60e3, parSite: { leboncoin: 2, vestiaire: null } };
    const a = E.nombresEspace('leboncoin', { retirer: ret, pret: true }), b = E.nombresEspace('vestiaire', { retirer: ret, pret: true }), c = E.nombresEspace('leboncoin', { retirer: { total: 7, at: Date.now() }, pret: true });
    dit(E.CASES_SITE.leboncoin.includes('achats') && E.CASES_SITE.vestiaire.includes('achats') && a.achats === 2 && b.achats === null && c.achats === null,
      'R3 l’onglet Leboncoin / Vestiaire a la case Achats : SA part (2) ; pas comptée ⇒ « — » ; jamais le total de tous les sites (7)', JSON.stringify({ a: a.achats, b: b.achats, c: c.achats }));
  }
  const esp2 = sansCommentaires(lire('src/ecrans/EspaceSite.jsx')), pla = sansCommentaires(lire('src/ecrans/Plateformes.jsx')), vcx = sansCommentaires(lire('src/ecrans/Vestiaire.jsx')), cpt = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  dit(/gestesSite\(site, agirMaintenant\)/.test(esp2) && /indisponible: !g\.ok/.test(esp2) && /ouvrirPanneau\(\{ site, compte: '\*', page: g\.panneau\.page/.test(esp2),
    'S4 l’onglet du site branche ses gestes sur LA porte et le lien EXISTANT du panneau ; éteint ⇒ `indisponible` + raison');
  dit(/preuvesFriseCompleteLbc\(o/.test(pla) && /<FriseVente frise=\{frComplete\}/.test(pla) && /preuvesFriseCompleteVc\(v, fait\)/.test(vcx) && /<FriseVente frise=\{frComplete\}/.test(vcx),
    'S5 la frise complète est montrée sur une vente Leboncoin (détail) et Vestiaire (récapitulatif)');
  dit(/requeteAnnoncesLbc\(ids\)/.test(cpt) && /retirerDesSites\(\{ cartes: cartesColis\(\)/.test(cpt) && /JSON\.stringify\(avant\.parSite \|\| null\) === JSON\.stringify\(parSite\)/.test(cpt),
    'S6 Aujourd’hui lit l’annonce de chaque fil ; Colis publie les retraits par site (et republie quand ils changent)');
  // S7 (reprise du 22 déc. soir) la frise parle la langue choisie, tous les sites d'un coup (au rendu, la règle intacte).
  {
    let frv = lire('src/FriseVente.jsx') || '';
    for (const [m, [a, b]] of Object.entries(MUTATIONS)) if (m === mut && frv.includes(a)) frv = frv.replace(a, b);
    frv = sansCommentaires(frv);
    const cles = ['paslu', 'lu', 'afaire', 'prouvee', 'etape.vendue', 'etape.bordereau', 'etape.deposee', 'etape.enroute', 'etape.centre', 'etape.livree', 'etape.finalisee', 'etape.versee'];
    const manque = ['fr', 'en', 'es', 'it', 'de'].flatMap((lg) => { const t = lire(`src/i18n/langues/${lg}/ventes.js`) || ''; return cles.filter((k) => !t.includes(`"ventes.frise.${k}"`)).map((k) => lg + ':' + k); });
    dit(/\{nomEtape\(e\)\}/.test(frv) && /tr\(`ventes\.frise\.etape\.\$\{e\.cle\}`\)/.test(frv) && /return tr\('ventes\.frise\.paslu'\)/.test(frv) && /const sous = sousTraduit\(e\)/.test(frv) && !manque.length,
      'S7 la frise (Vinted, Leboncoin, Vestiaire) : noms des étapes et « pas lu » par tr(), clés dans les 5 langues', manque.join(' '));
  }
  // S : une seule règle, des textes traduits.
  const app = sansCommentaires(lire('src/App.jsx')), mlbc = sansCommentaires(lire('src/ecrans/MessagesLeboncoin.jsx')), esp = sansCommentaires(lire('src/ecrans/EspaceSite.jsx'));
  dit(!/function nonLusVestiaire\s*\(/.test(app) && /from '\.\/nonLusSites\.js'/.test(app), 'S1 App.jsx ne redéfinit plus les non lus Vestiaire : il importe LA règle');
  dit(/nonLusLeboncoin\(d\.compteurs\)/.test(mlbc) && /REQ_NONLUS_SITES/.test(esp) && /nonLusSitesDeLignes/.test(esp), 'S2 Messages · Leboncoin et l’onglet du site lisent la même règle');
  const enDur = ["message${n > 1 ? 's' : ''}", 'comptes relevés', "'pas encore lu'", "'Compte Leboncoin'", 'quoi="Tes messages Leboncoin"', 'quoi="Tes favoris Leboncoin"'].filter((x) => mlbc.includes(x));
  dit(!enDur.length, 'S3 Messages · Leboncoin : plus aucun texte en dur (tout passe par tr())', enDur.join(' | '));
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${verts} verts, ${rouges} rouges.`);
  process.exit(rouges ? 1 : 0);
})();
