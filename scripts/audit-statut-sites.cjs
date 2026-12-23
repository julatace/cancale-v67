// Audit « ÉTAT DU SERVICE · LES SITES » (23 déc., lancement — vrm.center/statut dit si Vinted et eBay répondent, mesuré
// SANS aucun appel au nom d'un vendeur). Exécute le VRAI api/_lib/statut-sondes.js et public/statut.js (aucun appel réel) :
//   E1 la règle : le site a répondu (2xx, 3xx, 4xx) ⇒ « répond » ; 5xx ⇒ « ne répond pas bien » ; pas de réponse ⇒ « pas su » ;
//   E2 la sonde : une requête HEAD anonyme sur la page d'accueil publique, sans cookie, sans jeton, sans redirection suivie,
//      vers les DEUX adresses fixes seulement ;
//   E3 jamais un incident de VRM ni une notification (deux 5xx de suite ⇒ rien à prévenir), jamais dans les six morceaux ;
//   E4 la projection publique : périmée ⇒ « pas su » ; seulement des mots connus et des dates ;
//   E5 la page : un état inconnu ⇒ « pas su » ; les deux lignes sont là ; le titre du haut ne lit que les six morceaux.
// `--prouve` : rejoue des mutations (chacune doit rendre du rouge).
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
let ko = 0, ok = 0, silencieux = false;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!silencieux) console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };

async function controles(racine) {
  const S = await import('file://' + path.join(racine, 'api', '_lib', 'statut-sondes.js') + '?v=' + Math.random());
  // E1
  const j = (st) => S.jugerExterne(st == null ? null : { status: st }).etat;
  dit(j(200) === 'ok' && j(301) === 'ok' && j(403) === 'ok' && j(429) === 'ok', 'E1 2xx, 3xx, 4xx (même un refus aux robots) ⇒ « répond »', [j(200), j(301), j(403), j(429)].join());
  dit(j(500) === 'degrade' && j(503) === 'degrade', 'E1 5xx ⇒ « ne répond pas bien »');
  dit(j(null) === 'pas_su' && j(0) === 'pas_su', 'E1 pas de réponse ⇒ « pas su » (ni panne ni feu vert)');
  // E2
  const appels = [];
  const fetcher = async (url, o = {}) => { appels.push({ url: String(url), o }); if (/ebay/.test(url)) throw new Error('timeout'); return { status: 403, ok: false, type: 'basic' }; };
  const r = await S.sonderExternes({ fetcher });
  dit(r.vinted.etat === 'ok' && r.ebay.etat === 'pas_su', 'E2 Vinted a répondu (403) ⇒ répond ; eBay muet ⇒ pas su', JSON.stringify(r));
  const urls = appels.map((a) => a.url).sort();
  dit(JSON.stringify(urls) === JSON.stringify(['https://www.ebay.fr/', 'https://www.vinted.fr/']), 'E2 les deux pages d’accueil publiques, rien d’autre', urls.join());
  const h = (a) => Object.keys(a.o.headers || {}).map((k) => k.toLowerCase());
  dit(appels.every((a) => a.o.method === 'HEAD' && a.o.redirect === 'manual' && a.o.credentials === 'omit' && !h(a).some((k) => ['cookie', 'authorization', 'x-csrf-token', 'x-anon-id'].includes(k))), 'E2 HEAD, sans cookie ni jeton, redirection non suivie', JSON.stringify(appels.map((a) => a.o)));
  // E3
  const res = (x) => Object.fromEntries(S.COMPOSANTS.map((c) => [c, { etat: 'ok', raison: 'repond' }]).concat([['externes', x]]));
  const deg = { vinted: { etat: 'degrade', raison: 'erreur-http', http: 503 }, ebay: { etat: 'degrade', raison: 'erreur-http', http: 502 } };
  const t0 = Date.UTC(2026, 11, 23, 10, 0);
  const a1 = S.etatApres({}, res(deg), t0), a2 = S.etatApres(a1.etat, res(deg), t0 + 600e3);
  dit(!a1.aNotifier.length && !a2.aNotifier.length && !a2.muettes.length && !a2.etat.incidents.length && S.COMPOSANTS.every((c) => !a2.etat.composants[c].incident), 'E3 deux 5xx de suite sur les sites ⇒ ni incident de VRM, ni notification', JSON.stringify(a2.aNotifier));
  dit(!S.COMPOSANTS.includes('vinted') && !S.COMPOSANTS.includes('ebay') && a2.etat.externes && a2.etat.externes.vinted.etat === 'degrade', 'E3 rangés à part (`externes`), jamais dans les six morceaux');
  const a3 = S.etatApres(a2.etat, res({ vinted: { etat: 'ok', raison: 'repond' }, ebay: { etat: 'pas_su', raison: 'sans-reponse' } }), t0 + 1200e3);
  dit(a3.etat.externes.vinted.okA && a3.etat.externes.ebay.etat === 'pas_su', 'E3 le retour se date ; le silence reste « pas su »');
  // E4
  const pub = S.statutPublic(a2.etat, t0 + 610e3);
  dit(pub.externes.vinted.etat === 'degrade' && pub.externes.ebay.etat === 'degrade' && Object.keys(pub.externes.vinted).every((k) => ['etat', 'raison', 'okA'].includes(k)), 'E4 projection : des mots connus et des dates', JSON.stringify(pub.externes));
  const vieux = S.statutPublic(a3.etat, t0 + 1200e3 + 46 * 60e3);
  dit(vieux.externes.vinted.etat === 'pas_su' && vieux.externes.ebay.etat === 'pas_su', 'E4 sondes arrêtées (plus de 45 min) ⇒ « pas su » partout', JSON.stringify(vieux.externes));
  // E5
  const JS = fs.readFileSync(path.join(racine, 'public', 'statut.js'), 'utf8');
  const win = {}; vm.runInNewContext(JS, { window: win, Date, Array, Object, JSON, isFinite, Math, String, Number });
  const sur = win.VRM_STATUT.statutSur({ at: new Date(t0).toISOString(), composants: {}, jours: [], incidents: [], externes: { vinted: { etat: 'ok', okA: new Date(t0).toISOString(), pseudo: 'bob' }, ebay: { etat: 'en feu' } } }, t0 + 60e3);
  dit(sur && sur.externes.vinted.etat === 'ok' && sur.externes.ebay.etat === 'pas_su' && !('pseudo' in sur.externes.vinted), 'E5 la page : état inconnu ⇒ « pas su », champ inconnu retiré', JSON.stringify(sur && sur.externes));
  const sur2 = win.VRM_STATUT.statutSur({ at: new Date(t0).toISOString(), composants: {}, externes: { vinted: { etat: 'ok' } } }, t0 + 50 * 60e3);
  dit(sur2.externes.vinted.etat === 'pas_su', 'E5 la page revérifie l’heure : périmé ⇒ « pas su »');
  const HTML = fs.readFileSync(path.join(racine, 'public', 'statut.html'), 'utf8');
  dit(/data-statut-site="vinted"/.test(HTML) && /data-statut-site="ebay"/.test(HTML), 'E5 les deux lignes « Les sites » sont sur la page');
  const tete = JS.slice(JS.indexOf('function poserTete'), JS.indexOf('function afficherIncidents'));
  dit(!/EXTERNES|externes/.test(tete), 'E5 « Tout fonctionne » ne lit que les six morceaux de VRM');
}

(async () => {
  await controles(RACINE);
  if (PROUVE) {
    console.log('── Mutations (chacune doit être rouge)');
    const MUT = [
      ['api/_lib/statut-sondes.js', '4xx compté comme panne', (s) => s.replace('return st >= 500 ?', 'return st >= 400 ?')],
      ['api/_lib/statut-sondes.js', 'silence compté comme « répond »', (s) => s.replace("if (!st) return verdict('sans-reponse');", "if (!st) return verdict('repond');")],
      ['api/_lib/statut-sondes.js', 'redirection suivie, avec cookies', (s) => s.replace("method: 'HEAD', redirect: 'manual', credentials: 'omit',", "method: 'GET', credentials: 'include',")],
      ['api/_lib/statut-sondes.js', 'les sites dans les six morceaux', (s) => s.replace("export const COMPOSANTS = Object.freeze(['base', 'connexion', 'emails', 'envoi', 'notifications', 'extension']);", "export const COMPOSANTS = Object.freeze(['base', 'connexion', 'emails', 'envoi', 'notifications', 'extension', 'vinted', 'ebay']);").replace("  for (const c of COMPOSANTS) {\n    const avant = objet(objet(p.composants)[c]);\n    const r = objet(resultats[c]);", "  for (const c of COMPOSANTS) {\n    const avant = objet(objet(p.composants)[c]);\n    const r = objet(resultats[c] || objet(resultats.externes)[c]);")],
      ['api/_lib/statut-sondes.js', 'projection périmée gardée', (s) => s.replace("const etat = perime ? 'pas_su' : (ETATS.includes(x.etat) ? x.etat : 'pas_su');\n    const y = { etat, raison: perime", "const etat = ETATS.includes(x.etat) ? x.etat : 'pas_su';\n    const y = { etat, raison: perime")],
      ['public/statut.js', 'page : état non filtré', (s) => s.replace("externes[c] = { etat: !perime && dans(ETATS, x.etat) ? x.etat : 'pas_su',", "externes[c] = { etat: x.etat || 'pas_su', pseudo: x.pseudo,")],
      ['public/statut.js', 'titre du haut qui lit les sites', (s) => s.replace("    var degrades = COMPOSANTS.filter(", "    var tous = COMPOSANTS.concat(st && st.externes ? EXTERNES : []);\n    var degrades = COMPOSANTS.filter(")],
    ];
    for (const [f, nom, mut] of MUT) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'statut-sites-mut-'));
      fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'public'));
      for (const e of ['statut.js', 'statut.html']) fs.copyFileSync(path.join(RACINE, 'public', e), path.join(tmp, 'public', e));
      for (const d of ['src', 'node_modules', 'package.json']) { try { fs.symlinkSync(path.join(RACINE, d), path.join(tmp, d)); } catch (_) {} }
      const src = fs.readFileSync(path.join(tmp, f), 'utf8'), m = mut(src);
      if (m === src) { dit(false, `mutation « ${nom} » applicable`, 'texte visé introuvable'); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
      fs.writeFileSync(path.join(tmp, f), m);
      const avant = ko; silencieux = true;
      try { await controles(tmp); } catch (_) { ko++; }
      silencieux = false;
      const rouges = ko - avant; ko = avant;
      dit(rouges > 0, `mutation « ${nom} » ⇒ rouge`, `${rouges} rouge(s)`);
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-statut-sites : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
