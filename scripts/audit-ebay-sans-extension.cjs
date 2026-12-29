// ════════════════════════════════════════════════════════════════════════════
//  AUCUN GESTE eBAY NE DÉPEND DE L'EXTENSION (22 déc. 2026, lot ebay-poli)
//        node scripts/audit-ebay-sans-extension.cjs [--mutation=nom] [--prouve]
//  Julien (22 déc.) : « on a accès à eBay directement : aucun "attends que l'extension soit connectée", tout doit être
//  fait ». eBay passe par l'API officielle (api/ebay.js, jeton OAuth côté serveur) : au téléphone comme à l'ordinateur,
//  app ouverte ou fermée.
//   1. La porte `peutAgir` (src/agir/peutAgir.js), EXÉCUTÉE : pour eBay, seul SON jeton compte — extension absente,
//      en retard, d'un autre compte, aucun onglet, ordinateur éteint, « tout arrêté » ⇒ eBay agit quand même ; jeton
//      expiré ⇒ « Reconnecter eBay » (jamais « connecte l'extension ») ; pas de jeton ⇒ « Relier eBay ».
//   2. Les écrans eBay (src/ebay/*, src/ecrans/Ebay.jsx) : aucun bouton n'est éteint par l'extension. Les SEULES lectures
//      d'extension tolérées y sont deux LECTURES DE VINTED (jamais un geste eBay) : relire les photos de l'annonce Vinted
//      choisie (`vmrCmd({ cmd: 'photos'`) et la preuve d'une vente Vinted (`extSait('preuves')`). Toute autre ⇒ rouge.
//   3. La porte serveur des automatismes : le passage horaire (api/ship-reminders.js?moment=ebayauto) n'appelle aucune
//      extension (aucune file `cmd_dist_`, aucune présence d'extension lue).
//  Mutations : `porte` (la porte eBay exige l'extension), `ecran` (un bouton eBay gardé par `extSait`).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (process.argv.includes('--prouve')) {
  let r = 0; const ms = ['porte', 'ecran'];
  for (const m of ms) { let c = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'ignore' }); } catch (e) { c = e.status || 1; } console.log((c === 1 ? '✅ rouge : ' : '❌ reste vert : ') + m); if (c === 1) r++; }
  console.log(`\n${r}/${ms.length} mutations rouges`); process.exit(r === ms.length ? 0 : 1);
}
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-sansext-'));
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.replace(a, b)); };
  if (MUT === 'porte') remplace('src/agir/peutAgir.js', "if (j === true) return { ok: true, voie: 'api', par: null };", "if (j === true && F.ext && F.ext.etat === 'ok') return { ok: true, voie: 'api', par: null };");
  if (MUT === 'ecran') remplace('src/ebay/AutomatismesEbay.jsx', "export default function AutomatismesEbay(", "const _garde = () => extSait('ebay');\nexport default function AutomatismesEbay(");
  RACINE = tmp;
  process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => { const i = l.indexOf('//'); return i >= 0 && !/https?:\/\/$/.test(l.slice(0, i)) && !/['"`][^'"`]*$/.test(l.slice(0, i)) ? l.slice(0, i) : l; }).join('\n');

(async () => {
  // 1. La porte, exécutée.
  const P = await import(path.join(RACINE, 'src', 'agir', 'peutAgir.js'));
  const base = { maintenant: Date.now() };
  const cas = [
    ['aucune extension', { ...base, ext: null, presences: [], appareils: [] }],
    ['extension en retard', { ...base, ext: { etat: 'retard', version: '5.1.0' } }],
    ['extension d’un autre compte VRM', { ...base, ext: { etat: 'autre-compte' } }],
    ['tout arrêté côté extension', { ...base, toutArrete: { on: true, at: Date.now() } }],
    ['ordinateur éteint, aucun onglet', { ...base, presences: null, appareils: null }],
  ];
  const gestes = ['prix', 'terminer', 'remettre', 'publier', 'repondre', 'offre', 'x'];
  for (const [nom, f] of cas) {
    const res = gestes.map((g) => P.peutAgir({ ...f, ebay: { principal: true } }, { site: 'ebay', compte: 'principal', geste: g }));
    dit(res.every((r) => r && r.ok === true && r.voie === 'api'), '1 eBay agit sans l’extension — ' + nom, JSON.stringify(res.map((r) => r && (r.ok || r.raison))));
  }
  const exp = P.peutAgir({ ...base, ebay: { principal: 'expire' } }, { site: 'ebay', compte: 'principal', geste: 'prix' });
  const non = P.peutAgir({ ...base, ebay: { principal: false } }, { site: 'ebay', compte: 'principal', geste: 'prix' });
  dit(!exp.ok && exp.raison === 'ebay-expire' && !non.ok && non.raison === 'ebay-jeton', '2 jeton expiré ⇒ « Reconnecter eBay » ; pas de jeton ⇒ « Relier eBay » — jamais l’extension', JSON.stringify([exp.raison, non.raison]));

  // 2. Les écrans eBay.
  const fichiers = [path.join(RACINE, 'src', 'ecrans', 'Ebay.jsx'), ...fs.readdirSync(path.join(RACINE, 'src', 'ebay')).filter((f) => /\.(jsx?|mjs)$/.test(f)).map((f) => path.join(RACINE, 'src', 'ebay', f))];
  const MARQUES = /\b(extSait|vmrExtPresent|connexionExtensionVrm|raisonExtGlobale|vmrCmd|usePeutAgir|extensionConnectee)\s*\(/g;
  // (28 déc., ext. 5.818 `lireannonce`) la MÊME lecture des photos Vinted, par la commande « lireAnnonce » : sa voie
  //    (`voiePhotosVinted`, Ebay.jsx) sous SA forme exacte ; elle n'éteint aucun bouton eBay (contrôle 3b ci-dessous).
  const permis = (ligne) => /^const v = voieLireAnnonce\(\{ sait: extSait\(CAP_LIRE_ANNONCE\), connecte \}\);$/.test(ligne.trim()) || /^return v\.ok \? \{ ok: true, nouvelle: true \} : \(vmrExtPresent\(\) && connecte === true \? \{ ok: true, nouvelle: false \} : v\);$/.test(ligne.trim()) || /vmrCmd\(\{\s*cmd:\s*'photos'/.test(ligne) || /extSait\('preuves'\)/.test(ligne) || /raisonExtGlobale\((false|sansSouris), \{ cap: '(preuves|commande)'/.test(ligne) || /connexionExtensionVrm\(\) === 'ok'/.test(ligne) || /vmrExtPresent\(\)\) \{$/.test(ligne.trim()) && /(?:manque|\(p) && p\.uid && vmrExtPresent/.test(ligne);   // (28 déc.) la relecture des photos Vinted, sortie dans `chercherPhotosVinted(p)`
  const fautes = [];
  for (const f of fichiers) {
    const s = sansCommentaires(fs.readFileSync(f, 'utf8'));
    s.split('\n').forEach((l, i) => { if (/^\s*import\b/.test(l)) return; const m = l.match(MARQUES); if (m && !permis(l)) fautes.push(path.basename(f) + ':' + (i + 1) + ' ' + l.trim().slice(0, 100)); });
    if (/peutAgir\([^)]*site:\s*'(vinted|leboncoin|vestiaire)'/.test(s) && /ebay/i.test(path.basename(f))) fautes.push(path.basename(f) + ' : porte d’un autre site');
  }
  dit(!fautes.length, '3 aucun bouton eBay gardé par l’extension (seules deux LECTURES de Vinted sont tolérées)', fautes.join(' | '));
  { const eb = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Ebay.jsx'), 'utf8'));
    const garde = eb.split('\n').filter((l) => /voiePhotosVinted\(|gestePhotosVinted\(/.test(l) && /disabled=|peutAgir|onClick=\{[^}]*voiePhotosVinted/.test(l));
    dit(!garde.length, '3b la voie de lecture des photos Vinted n’éteint aucun bouton eBay (texte et lecture seulement)', garde.join(' | ').slice(0, 300)); }

  // 3. Le passage serveur des automatismes eBay n'appelle aucune extension.
  const srv = ['api/_lib/ebay-automatismes.js', 'api/_lib/ebay-vinted-auto.js', 'api/_lib/ebay-copie-marquee.js'].map((f) => sansCommentaires(fs.readFileSync(path.join(RACINE, f), 'utf8'))).join('\n');
  dit(!/cmd_dist_|ext_appareil_|vmrCmd|adistPresence/.test(srv), '4 les automatismes eBay (serveur) ne passent par aucune extension', '');

  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? ' (mutation ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
