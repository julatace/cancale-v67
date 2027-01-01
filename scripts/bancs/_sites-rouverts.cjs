// (27 déc. 2026, Julien, compte propriétaire : Leboncoin et Vestiaire Collective ne doivent plus être PROPOSÉS) Le code qui publie vers
// ces deux sites RESTE, pour leur réouverture : un banc qui l'exécute joue donc la réouverture — la constante PLATEFORMES_POUR_TOUS avec
// les quatre sites, exactement le geste qui les rouvrira — et rien d'autre. La règle du JOUR (Vinted et eBay seuls) se juge à part,
// sans ce module (audit-sites-proposes, et la passe « du jour » de chaque banc).
// Un greffon esbuild, pour les bancs qui assemblent leur page. La constante introuvable ⇒ erreur (jamais un banc qui ne rouvre rien).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
// (31 déc.) SECOND INTERRUPTEUR, 30 déc. (Julien : « tu gardes tout dans le code, mais il n'y a rien de visuellement présent ») :
// `PLATEFORMES_BIENTOT` (src/plateformesVisibles.js) cache leurs écrans à tous, propriétaire compris. Rouvrir = le vider AUSSI. Il est
// reconnu à la liste des noms qui le suit (`NOMS_BIENTOT`) ; déjà vide (sites rouverts par Julien) : accepté tel quel.
const INTERRUPTEUR = /(Object\.freeze\(\[)((?:\s*["'`](?:leboncoin|vestiaire)["'`]\s*,?)*\s*)(\]\)\s*[,;]\s*(?:(?:const|let|var)\s+)?[\w$]+\s*=\s*(?:\/\*[^*]*\*\/\s*)?Object\.freeze\(\{\s*leboncoin:\s*["'`]Leboncoin["'`])/g;
const vider = (texte) => { let n = 0; const t = texte.replace(INTERRUPTEUR, (m, a, l, b) => { n++; return a + b; }); return { texte: t, n }; };
const AVANT = "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay']);";
const APRES = "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);";
const sitesRouverts = () => ({ name: 'sites-rouverts', setup(b) {
  b.onLoad({ filter: /[\\/]_lib[\\/]plateformes-ouvertes\.js$/ }, (a) => { const s = fs.readFileSync(a.path, 'utf8');
    if (!s.includes(AVANT)) throw new Error('sites-rouverts : la constante PLATEFORMES_POUR_TOUS a changé');
    return { contents: s.replace(AVANT, APRES), loader: 'js', resolveDir: path.dirname(a.path) }; });
  b.onLoad({ filter: /[\\/]src[\\/]plateformesVisibles\.js$/ }, (a) => { const r = vider(fs.readFileSync(a.path, 'utf8'));
    if (r.n !== 1) throw new Error('sites-rouverts : l’interrupteur PLATEFORMES_BIENTOT a changé');
    return { contents: r.texte, loader: 'js', resolveDir: path.dirname(a.path) }; });
} });
// Pour les bancs qui servent le paquet construit (dist) : la même constante, réécrite au passage dans le fichier servi. Reconnue par sa
// voisine immédiate (PLATEFORMES_TOUTES_PO, puis PLATEFORMES_POUR_TOUS) : aucune autre liste « Vinted, eBay » n'est touchée.
// ⚠️ Le contexte s'ouvre avec `serviceWorkers: 'block'` : sinon le service worker de l'app sert le fichier d'origine.
// `await rouvrirSites(ctx)` avant d'ouvrir la page ; `ctx.__sitesRouverts()` : le nombre de fichiers réécrits (0 ⇒ le banc ne rouvre rien).
const PAIRE = /(\[\s*["'`]vinted["'`],\s*["'`]leboncoin["'`],\s*["'`]vestiaire["'`],\s*["'`]ebay["'`]\s*\]\)[\s;,]*(?:const |let |var )?\s*[\w$]+\s*=\s*Object\.freeze\(\[)\s*["'`]vinted["'`],\s*["'`]ebay["'`]\s*\]/;
async function rouvrirSites(cible) {
  let n = 0;
  await cible.route(/^https?:\/\/(localhost|127\.0\.0\.1)[^?]*\.m?js(\?|$)/, async (r) => {
    let rep; try { rep = await r.fetch(); } catch (_) { return r.continue().catch(() => {}); }
    const s0 = await rep.text(), v = vider(s0), s = v.texte; if (!PAIRE.test(s) && !v.n) return r.fulfill({ response: rep, body: s }).catch(() => {});
    n++; return r.fulfill({ response: rep, body: s.replace(PAIRE, '$1"vinted","leboncoin","vestiaire","ebay"]') }).catch(() => {});
  });
  cible.__sitesRouverts = () => n;
}
// (31 déc.) LEURS ÉCRANS SEULS (leurs messages, leurs ventes, leur espace), sans proposer d'y publier : le monde du propriétaire avant le
// 30 déc. Rend un dossier temporaire de liens vers `dist` où SEUL l'interrupteur est vidé ; `dist` n'est pas touché. Un banc qui s'en
// sert juge AUSSI la version livrée : elle ne les montre pas.
function distRouvert(dist) {
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-rouvert-'));
  process.on('exit', () => { try { fs.rmSync(sortie, { recursive: true, force: true }); } catch (_) {} });
  let n = 0;
  const copier = (de, vers) => {
    for (const e of fs.readdirSync(de, { withFileTypes: true })) {
      const a = path.join(de, e.name), b = path.join(vers, e.name);
      // Les morceaux JS vivent dans `assets/` (Vite) : ce dossier est parcouru, tout le reste est un lien.
      if (e.isDirectory() && de === dist && fs.readdirSync(a).some((x) => /\.js$/.test(x))) { fs.mkdirSync(b); copier(a, b); continue; }
      if (e.isFile() && /\.js$/.test(e.name) && de !== dist) {
        const r = vider(fs.readFileSync(a, 'utf8'));
        if (r.n) { n += r.n; fs.writeFileSync(b, r.texte); continue; }
      }
      fs.symlinkSync(a, b);
    }
  };
  copier(dist, sortie);
  if (!n) throw new Error('sites-rouverts : l’interrupteur PLATEFORMES_BIENTOT est introuvable dans ' + dist);
  return sortie;
}
module.exports = { sitesRouverts, rouvrirSites, distRouvert };
