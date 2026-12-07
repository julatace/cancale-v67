// ═══════════════════════════════════════════════════════════════════════════
// LA PETITE : LE PAQUET « VRM Kops », FABRIQUÉ DEPUIS LA SOURCE DE LA GRANDE (7 déc.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « fait une intermediaire » (une extension complète, ou une à part pour l'outil de ses comptes d'achat ?) ;
// puis « juste comme ca si la petite marche pas grande on perd pas de temps ».
// ⇒ UNE source (vinted-sync-extension/), DEUX paquets :
//   · la GRANDE (public/VRM-extension.zip) : tout, dont la lecture de l'outil (droit FACULTATIF, demandé une fois) ;
//   · la PETITE (public/VRM-Kops.zip, un dossier `VRM-Kops/`) : la connexion à VRM (la même fenêtre), la lecture de l'outil
//     (passive, « Tout lire », relecture de fond) et le tour entre les deux — droit OBLIGATOIRE sur l'outil (aucun clic
//     « Autoriser »), aucun code Vinted / Leboncoin / Vestiaire / eBay, aucune écriture chez eux.
// Le `background.js` de la petite = `globalThis.VRM_KOPS_SEUL = true;` + les déclarations de la source dont la lecture de
// l'outil et la connexion ont besoin (tri par dépendances sur l'arbre syntaxique, dans l'ordre de la source) +
// scripts/extension-kops/kops-fond.js (remplaçants, aiguillage, réveils). Les autres fichiers sont ceux de la source,
// octet pour octet, sauf popup.html (paquet-kops.js posé devant, le diagnostic des favoris Vinted retiré).
// Version : celle de la source + « .1 » (« 5.572.0.1 », nom affiché « 5.572.0-kops ») — un contenu, un numéro.
// Utilisé par scripts/zip-extension.cjs (le zip) et scripts/audit-paquet-kops.cjs (la preuve).
const fs = require('fs');
const path = require('path');
const acorn = require('acorn');

const RACINE = path.join(__dirname, '..');
const GLUE = path.join(__dirname, 'extension-kops', 'kops-fond.js');
const DEBUT_TIERS = '// ══ 5.486 (1er déc., `formetiers`)';
// Les fichiers de la petite (en plus de background.js, manifest.json, paquet-kops.js fabriqués ici) : une LISTE BLANCHE.
const COPIES = ['tiers-forme.js', 'tiers-relais.js', 'tiers-parcours.js', 'vrm-ui.js', 'popup.js', 'logo-vrm-96.png', 'icon-16.png', 'icon-32.png', 'icon-48.png', 'icon-128.png'];
const FICHIERS_PETITE = ['manifest.json', 'background.js', 'paquet-kops.js', 'popup.html', ...COPIES].sort();
const HOTES_PETITE = ['https://kops.gg/*', 'https://*.kops.gg/*'];
const NOM_PETITE = 'VRM Kops';
const versionPetite = (v) => String(v) + '.1';

function declares(st) {
  const o = [];
  if ((st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration') && st.id) o.push(st.id.name);
  if (st.type === 'VariableDeclaration') for (const d of st.declarations) {
    const w = (p) => { if (!p) return; if (p.type === 'Identifier') o.push(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach((q) => w(q.value || q.argument)); else if (p.type === 'ArrayPattern') p.elements.forEach(w); else if (p.type === 'AssignmentPattern') w(p.left); else if (p.type === 'RestElement') w(p.argument); };
    w(d.id);
  }
  return o;
}
function references(noeud) {
  const s = new Set();
  (function w(n, parent, cle) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'Identifier') {
      const propriete = parent && parent.type === 'MemberExpression' && cle === 'property' && !parent.computed;
      const clef = parent && (parent.type === 'Property' || parent.type === 'MethodDefinition' || parent.type === 'PropertyDefinition') && cle === 'key' && !parent.computed;
      if (!propriete && !clef) s.add(n.name);
    }
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach((x) => w(x, n, k)); else if (v && typeof v.type === 'string') w(v, n, k); }
  })(noeud);
  return s;
}

// Le fond de la petite, tiré de `fond` (background.js de la source) et de `glue`. Rend { code, pris: [noms], depuis }.
function fondPetite(fond, glue) {
  const ast = acorn.parse(fond, { ecmaVersion: 'latest', sourceType: 'script' });
  const astGlue = acorn.parse(glue, { ecmaVersion: 'latest', sourceType: 'script' });
  const remplaces = new Set(astGlue.body.flatMap(declares));
  const st = ast.body;
  const parNom = new Map();
  st.forEach((x, i) => declares(x).forEach((n) => parNom.set(n, i)));
  const debut = fond.indexOf(DEBUT_TIERS);
  if (debut < 0) throw new Error('paquet Kops : le début de la lecture de l’outil est introuvable dans background.js');
  const racines = st.map((x, i) => i).filter((i) => st[i].start >= debut && !declares(st[i]).some((n) => remplaces.has(n)));
  for (const n of [...astGlue.body.flatMap((x) => [...references(x)])]) if (parNom.has(n) && !remplaces.has(n)) racines.push(parNom.get(n));
  const pris = new Set();
  const file = [...racines];
  while (file.length) {
    const i = file.pop();
    if (pris.has(i)) continue;
    pris.add(i);
    for (const r of references(st[i])) if (parNom.has(r) && !remplaces.has(r) && !pris.has(parNom.get(r))) file.push(parNom.get(r));
  }
  const ordre = [...pris].sort((a, b) => a - b);
  const morceaux = ordre.map((i) => fond.slice(st[i].start, st[i].end));
  const code = '// VRM Kops — fond FABRIQUÉ par scripts/_paquet-kops.cjs depuis vinted-sync-extension/background.js et scripts/extension-kops/kops-fond.js. Ne pas modifier ici.\n'
    + 'globalThis.VRM_KOPS_SEUL = true;\n' + morceaux.join('\n') + '\n' + glue;
  return { code, pris: ordre.flatMap((i) => declares(st[i])) };
}

function manifestePetite(m) {
  const v = versionPetite(m.version);
  return {
    manifest_version: 3,
    name: NOM_PETITE,
    version: v,
    version_name: m.version + '-kops',
    description: 'Lit les achats de tes comptes d’achat et les range dans VRM. Rien d’autre : aucun geste sur Vinted.',
    homepage_url: m.homepage_url,
    minimum_chrome_version: m.minimum_chrome_version,
    permissions: ['storage', 'alarms', 'scripting', 'tabs', 'notifications'],
    host_permissions: [...HOTES_PETITE, ...(m.host_permissions || []).filter((h) => /supabase\.co\/\*$/.test(h))],
    background: { service_worker: 'background.js' },
    action: { default_title: NOM_PETITE, default_popup: 'popup.html', default_icon: m.action && m.action.default_icon },
    icons: m.icons,
    content_security_policy: m.content_security_policy,
  };
}

// Tous les fichiers de la petite : { nom: Buffer }.
function fabriquerPetite(src = path.join(RACINE, 'vinted-sync-extension'), glueChemin = GLUE) {
  const lire = (f) => fs.readFileSync(path.join(src, f));
  const m = JSON.parse(lire('manifest.json').toString('utf8'));
  const out = {};
  for (const f of COPIES) out[f] = lire(f);
  out['manifest.json'] = Buffer.from(JSON.stringify(manifestePetite(m), null, 2) + '\n');
  out['background.js'] = Buffer.from(fondPetite(lire('background.js').toString('utf8'), fs.readFileSync(glueChemin, 'utf8')).code);
  out['paquet-kops.js'] = Buffer.from('// VRM Kops — la fenêtre de connexion sait qu’elle est dans la petite (popup.js `PETITE`).\nglobalThis.VRM_KOPS_SEUL = true;\n');
  let html = lire('popup.html').toString('utf8');
  const avant = html;
  html = html.replace(/\s*<script src="parcours-popup\.js"><\/script>/, '');
  html = html.replace(/<script src="vrm-ui\.js"><\/script>/, '<script src="paquet-kops.js"></script>\n  <script src="vrm-ui.js"></script>');
  if (html === avant || !html.includes('paquet-kops.js')) throw new Error('paquet Kops : popup.html n’a pas la forme attendue');
  out['popup.html'] = Buffer.from(html);
  return out;
}

module.exports = { fabriquerPetite, fondPetite, manifestePetite, versionPetite, FICHIERS_PETITE, HOTES_PETITE, NOM_PETITE, GLUE };
