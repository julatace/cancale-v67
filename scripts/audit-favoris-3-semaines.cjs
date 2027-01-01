// ═════════════════════════════════════════════════════════════════════════════
//  PAS DE MESSAGE AUTOMATIQUE À UN FAVORI DE PLUS DE 3 SEMAINES (29 déc. 2026, ext. 5.819 `favoris3sem`)
//
//  Julien : « je veux pas que l'extension envoie elle-même des messages aux favoris si ces derniers ont plus de 3 semaines »,
//  « sauf si la personne veut bien dans les paramètres de la programmation ».
//  Cet audit EXÉCUTE la vraie file du serveur (api/_lib/favoris-file.js `reserverFile`) — c'est elle qui protège aussi une
//  extension plus ancienne — le vrai validateur des réglages (src/favorisAuto.js), la règle de l'app (Messages → Favoris : jamais
//  coché d'office) et la copie de l'extension (background.js, exécutée dans une VM).
//   · défaut : un favori automatique de 22 jours est REFUSÉ (« favori_plus_3_semaines »), un de 20 jours part ;
//   · heure du favori inconnue : refusé, réglage éteint OU allumé ;
//   · réglage `anciens` allumé : 22 jours part ; le réglage survit au validateur, éteint par défaut ;
//   · un favori choisi À LA MAIN (pas `auto`) n'est pas touché.
//  `FAV3_RACINE=<arbre>` : lancer les mêmes contrôles sur un autre arbre (le code d'avant doit être ROUGE).
//  `--mutation` : affaiblit la règle dans une copie (limite levée, date inconnue permise, réglage ignoré) ⇒ rouge attendu.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const RACINE = process.env.FAV3_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 300) : '')); } };
const J = 864e5;
const T0 = Date.parse('2026-12-29T11:00:00Z');   // mardi 29 déc., midi à Paris
const OWNER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

function etat({ le, auto = true, anciens = false }) {
  const job = { id: '11:22', notificationId: 'n1', itemId: '11', recipientId: '22', initiator: 'x', etat: 'attente', message: 'Bonjour', intervalleMinutes: 0, lot: auto ? 'auto' : 'l1', ...(auto ? { auto: true, essais: 1, poseLe: T0 - 1000 } : {}), ...(le !== undefined ? { le } : {}) };
  const reglages = { version: 1, actif: true, attenteMin: 10, attenteMax: 60, heureDebut: 0, heureFin: 24, jours: [1, 2, 3, 4, 5, 6, 7], parJour: 30, parHeure: 15, lot: true, ...(anciens ? { anciens: true } : {}) };
  return { version: 1, groupes: { [OWNER]: { jobs: [job], active: true, prochain: 0, ...(auto ? { auto: { reglages, allumeLe: T0 - 60 * J, journal: [] } } : {}) } }, tentatives: [], enCours: null };
}

(async () => {
  const F = await import(path.join(RACINE, 'api/_lib/favoris-file.js'));
  const A = await import(path.join(RACINE, 'src/favorisAuto.js'));
  const reserver = (o) => {
    const r = F.reserverFile(etat(o), { owner: OWNER, maintenant: T0, jeton: 'jeton-1' });
    const j = r.data ? r.data.groupes[OWNER].jobs[0] : null;
    return { part: !!(r.valeur && r.valeur.travail), raison: j ? j.raison || '' : '', etat: j ? j.etat : 'attente' };
  };
  // 1. Le serveur, défaut (réglage éteint).
  { const r = reserver({ le: T0 - 22 * J }); dit(!r.part && r.raison === 'favori_plus_3_semaines', 'défaut : favori automatique de 22 jours REFUSÉ (« favori_plus_3_semaines »)', JSON.stringify(r)); }
  { const r = reserver({ le: T0 - 20 * J }); dit(r.part, 'défaut : favori automatique de 20 jours réservé (il part)', JSON.stringify(r)); }
  { const r = reserver({ le: T0 - 21 * J }); dit(r.part, 'défaut : 21 jours pile (jours de Paris) part encore', JSON.stringify(r)); }
  { const r = reserver({}); dit(!r.part && r.raison === 'favori_plus_3_semaines', 'défaut : heure du favori inconnue ⇒ refusé (pas su ≠ oui)', JSON.stringify(r)); }
  // 2. Le réglage allumé (lu sur SA ligne).
  { const r = reserver({ le: T0 - 22 * J, anciens: true }); dit(r.part, 'réglage « anciens » allumé : 22 jours part', JSON.stringify(r)); }
  { const r = reserver({ le: T0 - 200 * J, anciens: true }); dit(r.part, 'réglage allumé : 200 jours part aussi (seule la limite d’âge est levée)', JSON.stringify(r)); }
  { const r = reserver({ anciens: true }); dit(!r.part && r.raison === 'favori_plus_3_semaines', 'réglage allumé : heure inconnue reste refusée', JSON.stringify(r)); }
  // 3. Un favori choisi à la main n'est pas touché.
  { const r = reserver({ le: T0 - 40 * J, auto: false }); dit(r.part, 'favori choisi À LA MAIN (40 jours) : inchangé, il part', JSON.stringify(r)); }
  // 4. Le validateur garde le réglage, éteint par défaut.
  { let v1 = null, v2 = null; try { v1 = A.validerAutoFavoris({}); v2 = A.validerAutoFavoris({ anciens: true }); } catch (e) { v1 = { e: e.message }; }
    dit(v1 && v1.anciens !== true && v2 && v2.anciens === true, 'réglages : `anciens` éteint par défaut, gardé quand il l’allume', JSON.stringify({ v1, v2 })); }
  // 5. La règle pure (jours de Paris) : un favori posé à 23 h 30 à Paris le 7 déc. a 22 jours le 29 déc. à 0 h 30.
  { let G = null; try { G = await import(path.join(RACINE, 'src/favorisAge.js')); } catch (_) { G = null; }
    dit(!!G && G.favoriTropAncien(Date.parse('2026-12-07T22:30:00Z'), Date.parse('2026-12-28T23:30:00Z')) === true && G.favoriTropAncien(Date.parse('2026-12-08T00:30:00Z'), Date.parse('2026-12-29T22:30:00Z')) === false,
      'règle : l’âge se compte en jours de Paris (minuit de Paris, pas UTC)'); }
  // 6. L'app : « Tout cocher » ne prend jamais un favori de plus de 3 semaines ni une date inconnue (son toucher seul le peut).
  { let M = null, A6 = null; try { M = await import(path.join(RACINE, 'src/messages/favorisMessages.js')); } catch (_) { M = null; } try { A6 = await import(path.join(RACINE, 'src/favorisAge.js')); } catch (_) { A6 = null; }
    const L = [{ id: 'a', cle: 'a', etat: 'choisir', cochable: true, recu: T0 - 2 * J }, { id: 'b', cle: 'b', etat: 'choisir', cochable: true, recu: T0 - 30 * J }, { id: 'c', cle: 'c', etat: 'choisir', cochable: true, recu: null }];
    const pris = A6 && typeof A6.cochablesParDefaut === 'function' ? A6.cochablesParDefaut(L, T0).map((x) => x.id) : null;
    dit(Array.isArray(pris) && pris.join(',') === 'a', 'app : « Tout cocher » ne prend que les favoris de moins de 3 semaines', JSON.stringify(pris));
    const S = M && M.sectionsFavoris && A6 && typeof A6.marquerAge === 'function' ? M.sectionsFavoris(A6.marquerAge(L, T0)) : null;
    const b = S && S.nouveaux.find((x) => x.id === 'b');
    dit(!!b && b.ancien === true && b.cochable === true, 'app : un favori de 30 jours reste visible et cochable À LA MAIN, marqué « plus de 3 semaines »', JSON.stringify(b)); }
  // 6 bis. Une personne, un article, une rangée (« acheteuse_a » deux fois, le 19 et le 20 nov.) — le plus récent gardé, un contact
  //    déjà fait sur l'autre dit et rend la rangée non cochable.
  { let C = null; try { C = await import(path.join(RACINE, 'src/favorisPilote/centre.js')); } catch (_) { C = null; }
    const p = (id, recu, etat, extra = {}) => ({ cle: 'vinted:9:' + id, id, uid: '9', itemId: '175', pseudo: 'Hele_rdgs', recu, etat, cochable: etat === 'choisir', ...extra });
    const r1 = C && C.dedoublerFavoris ? C.dedoublerFavoris([p('n2', T0 - 39 * J, 'choisir'), p('n1', T0 - 40 * J, 'choisir'), { ...p('n3', T0 - 39 * J, 'choisir'), pseudo: 'bille8864' }]) : null;
    dit(Array.isArray(r1) && r1.length === 2 && r1[0].id === 'n2' && r1[0].doublons === 1, 'app : même personne + même article ⇒ UNE rangée (la plus récente)', JSON.stringify(r1 && r1.map((x) => x.id)));
    const r2 = C && C.dedoublerFavoris ? C.dedoublerFavoris([p('n2', T0 - 39 * J, 'choisir'), p('n1', T0 - 40 * J, 'envoye', { heure: T0 - 39.5 * J })]) : null;
    dit(Array.isArray(r2) && r2.length === 1 && r2[0].etat === 'envoye' && r2[0].cochable === false, 'app : déjà écrit sur l’autre favori du couple ⇒ « envoyé », pas cochable', JSON.stringify(r2)); }
  // 7. L'extension : la copie de la règle dans background.js (exécutée, comparée).
  { let src = ''; try { src = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension/background.js'), 'utf8'); } catch (_) {}
    // La règle entre dans l'extension par la recopie de l'app (scripts/recopier-gardes-extension.cjs, `GARDES_APP`), jamais à la main.
    const a0 = src.indexOf('// <gardes-app>'), b0 = src.indexOf('const GARDES_APP = __gardesApp;');
    let G = null;
    if (a0 >= 0 && b0 > a0) { try { const vm = require('vm'); const ctx = { Intl, Date, Number, Math, String, Object, Array, JSON, RegExp, Set, Map, Symbol, Error, TypeError, console }; vm.createContext(ctx); vm.runInContext(src.slice(a0, b0) + '\n;this.G = __gardesApp;', ctx); G = ctx.G; } catch (e) { G = null; } }
    const f = G && G.favoriAutoPermis;
    dit(typeof f === 'function' && f(T0 - 22 * J, T0, false) === false && f(T0 - 20 * J, T0, false) === true && f(null, T0, true) === false && f(T0 - 22 * J, T0, true) === true, 'extension : la règle recopiée (GARDES_APP.favoriAutoPermis) donne les mêmes réponses');
    dit(!!G && G.validerAutoFavoris && G.validerAutoFavoris({ anciens: true }).anciens === true, 'extension : le validateur recopié garde le réglage « anciens »');
    dit(/lotsFavorisDe\(uid,\s*\{\s*auto:\s*true/.test(src) && /lotsFavorisDe\(String\(uid\),\s*\{\s*auto:\s*true/.test(src) && /GARDES_APP\.favoriAutoPermis\(/.test(src) && /favoriAutoAgeOk\(x, anciensOk\)/.test(src), 'extension : les deux lots AUTOMATIQUES lisent les favoris avec la limite d’âge (lot proposé seul, lot du favori auto)');
    let verif = false; if (!process.env.FAV3_RACINE) { try { cp.execFileSync(process.execPath, [path.join(__dirname, 'recopier-gardes-extension.cjs'), '--verifie'], { stdio: 'pipe' }); verif = true; } catch (_) {} } else verif = true;
    dit(verif, 'extension : la copie est celle de l’app (recopier-gardes-extension --verifie)'); }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  if (process.argv.includes('--mutation') && !process.env.FAV3_RACINE) {
    const muts = [
      ['src/favorisAge.js', 'return n == null ? null : n > FAVORI_AUTO_JOURS_MAX;', 'return n == null ? null : n > 9999;'],
      ['src/favorisAge.js', 'if (vieux === null) return false;', 'if (vieux === null) return true;'],
      ['api/_lib/favoris-file.js', "const anciensOk=g.auto?.reglages?.anciens===true;", 'const anciensOk=true;'],
      ['api/_lib/favoris-file.js', "x.auto===true&&!favoriAutoPermis(", 'x.auto===false&&!favoriAutoPermis('],
    ];
    let rouges = 0;
    for (const [f, a, b] of muts) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fav3-'));
      cp.execSync(`git -C ${JSON.stringify(path.join(__dirname, '..'))} ls-files -z src api scripts vinted-sync-extension/background.js package.json | xargs -0 -I{} cp --parents {} ${JSON.stringify(tmp)}`, { stdio: 'ignore', shell: '/bin/bash' });
      const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(a)) { console.log('⚠️ mutation introuvable : ' + a); continue; }
      fs.writeFileSync(p, s.replace(a, b));
      let rouge = false; try { cp.execFileSync(process.execPath, [__filename], { env: { ...process.env, FAV3_RACINE: tmp }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      console.log((rouge ? '✅ mutation rouge : ' : '❌ mutation VERTE : ') + f + ' — ' + b.slice(0, 60)); if (rouge) rouges++;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    if (rouges !== muts.length) process.exit(1);
  }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌', e && e.stack || e); process.exit(1); });
