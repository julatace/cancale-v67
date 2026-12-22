// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « lbc-vc-niveau » (22 déc.) — Leboncoin et Vestiaire au niveau de Vinted, côté APP (§2.11 : les mêmes informations,
//  les mêmes textes). Grille : docs/passation/2026-12-22-grille-plateformes.md.
//   N1-N6  LA règle des non lus (src/nonLusSites.js), EXÉCUTÉE : un compte Leboncoin vu sous ses deux identifiants compte une
//          fois ; rien relevé / compteur illisible ⇒ null (jamais 0) ; Vestiaire = la règle d'avant (déplacée telle quelle) ;
//          lecture ratée ⇒ null ; 50 comptes au même nom restent 50 comptes (l'identité, jamais le nom).
//   T1-T3  l'onglet d'un site : la tuile Messages existe pour Leboncoin ET Vestiaire, lue par `nombresEspace` (vrai module).
//   S1-S3  une seule règle : App.jsx ne la redéfinit plus ; Messages · Leboncoin la lit ; ses textes passent par tr().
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
  'tuile-absente': ["  leboncoin: Object.freeze(['ventes', 'offres', 'messages', 'annonces']),", "  leboncoin: Object.freeze(['ventes', 'annonces']),"],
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
