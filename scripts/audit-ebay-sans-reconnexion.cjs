// ════════════════════════════════════════════════════════════════════════════════
//  eBAY : PLUS JAMAIS « RECONNECTE-TOI » SANS RAISON (22 déc. 2026, lot ebay-poli)
//        node scripts/audit-ebay-sans-reconnexion.cjs [--mutation=nom] [--prouve]
//  Julien : « une personne doit quand même se reconnecter à eBay, c'est pas ce que je t'ai demandé ».
//  Après la PREMIÈRE autorisation (OAuth, imposée par eBay), le jeton d'accès se renouvelle SEUL côté serveur ;
//  seule la fin du jeton de renouvellement, une révocation ou un mot de passe changé demandent une nouvelle autorisation.
//   S1 le renouvellement ne redemande AUCUN droit (sinon un droit ajouté casserait tout l'accès) ; jeton rangé côté serveur ;
//   S2 tous les droits utiles se demandent à la 1re autorisation ; un droit réservé s'ajoute par EBAY_SCOPES_EN_PLUS,
//      vérifié (une valeur étrangère est ignorée) ;
//   S3 `refresh-failed` (eBay / réseau en panne) ⇒ AUCUNE carte « Reconnecte eBay » ; `invalid_grant` ⇒ une ;
//      403 (droit manquant sur une partie) ⇒ aucune ; 401 d'eBay sur un jeton frais ⇒ une ;
//   S4 fin du jeton de renouvellement : UNE notification 14 jours avant, pas avant, pas deux fois, ré-armée par
//      une nouvelle autorisation ; pas de date ⇒ rien.
//  Mutations : `scope-refresh`, `panne-carte`, `fin-deux-fois`.
// ════════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (process.argv.includes('--prouve')) {
  let r = 0; const ms = ['scope-refresh', 'panne-carte', 'fin-deux-fois'];
  for (const m of ms) { let c = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'ignore' }); } catch (e) { c = e.status || 1; } console.log(`${c ? '🟥 rouge' : '🟩 VERT (mauvais)'} · ${m}`); if (c) r++; }
  console.log(`\n${r}/${ms.length} mutations rouges`); process.exit(r === ms.length ? 0 : 1);
}
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-reco-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(3); } fs.writeFileSync(p, s.replace(a, b)); };
  if (MUT === 'scope-refresh') remplace('api/_lib/ebay.js', 'body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refresh)}`', 'body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refresh)}&scope=${encodeURIComponent(SCOPES)}`');
  if (MUT === 'panne-carte') remplace('api/_lib/ebay-veille.js', "(cmd.reason === 'reconnecter' ||", "(cmd.reason === 'reconnecter' || cmd.reason === 'refresh-failed' ||");
  if (MUT === 'fin-deux-fois') remplace('api/_lib/ebay-veille.js', 'if (Number(x.finJetonDite) === fin.expireLe) return undefined;', '');
  RACINE = tmp;
}
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${d !== undefined ? ' — ' + d : ''}`); };
const imp = (f) => import('file://' + path.join(RACINE, f));

(async () => {
  process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-banc';
  const src = sansCommentaires(fs.readFileSync(path.join(RACINE, 'api/_lib/ebay.js'), 'utf8'));
  const refresh = (src.match(/grant_type=refresh_token[^`]*`/) || [''])[0];
  dit(refresh && !/scope=/.test(refresh), 'S1 le renouvellement du jeton ne redemande aucun droit (eBay rend ceux déjà accordés)', refresh.slice(0, 80));
  dit(/ecrireLignes\(\[\{ id: TOKENS_ID/.test(src) && !fs.readFileSync(path.join(RACINE, 'src/ebay/FeuilleParametresEbay.jsx'), 'utf8').includes('refresh_token'), 'S1b le jeton de renouvellement est rangé côté serveur (jamais dans l\'app)');

  const E = await imp('api/_lib/ebay.js');
  delete process.env.EBAY_SCOPES_EN_PLUS;
  const base = E.scopesConsentement().split(' ');
  dit(['sell.inventory', 'sell.account', 'sell.fulfillment', 'sell.finances', 'sell.marketing', 'sell.analytics.readonly', 'sell.payment.dispute'].every((x) => base.includes('https://api.ebay.com/oauth/api_scope/' + x)), 'S2 la 1re autorisation demande d\'emblée tous les droits ouverts (annonces, compte, ventes, argent, promotion, trafic, litiges)', String(base.length));
  process.env.EBAY_SCOPES_EN_PLUS = 'https://api.ebay.com/oauth/api_scope/sell.logistics https://pirate.example/x javascript:alert(1)';
  const plus = E.scopesConsentement().split(' ');
  dit(plus.includes('https://api.ebay.com/oauth/api_scope/sell.logistics') && !plus.some((x) => /pirate|javascript/.test(x)) && plus.length === base.length + 1, 'S2b un droit réservé accordé à la clé s\'ajoute par EBAY_SCOPES_EN_PLUS ; une valeur étrangère est ignorée');
  delete process.env.EBAY_SCOPES_EN_PLUS;

  const V = await imp('api/_lib/ebay-veille.js');
  const memo = new Map(); const pousses = [];
  let cmd = { ok: true }; let ej = null; let now = Date.UTC(2027, 0, 10);
  const v = V.creerVeilleEbay({
    accessToken: async () => ({ ok: false, reason: 'jeton' }), relireCommandes: async () => cmd,
    lireDonnee: async (id) => memo.get(id) || null, storeData: async () => true,
    modifierDonnee: async (id, o, fn) => { const r = fn(memo.get(id) || null); if (r === undefined) return true; memo.set(id, r); return true; },
    pousser: async (n) => { pousses.push(n); }, lireEtatJeton: async () => ej, maintenant: () => now,
  });
  const compte = { suffixe: '', pseudo: 'boutique-banc' };
  const passe = async () => { const n = pousses.length; await v.passerCompte({ owner: 'o', compte }); return pousses.slice(n); };
  cmd = { ok: false, reason: 'refresh-failed', status: 502 };
  dit((await passe()).length === 0, 'S3 renouvellement raté (eBay ou réseau en panne) ⇒ aucune carte « Reconnecte eBay »');
  cmd = { ok: false, reason: 'refuse-ebay', status: 403 };
  dit((await passe()).length === 0, 'S3b 403 (un droit manquant sur une partie) ⇒ aucune carte de reconnexion');
  cmd = { ok: false, reason: 'reconnecter', status: 401 };
  const r1 = await passe();
  dit(r1.length === 1 && /Reconnecte eBay/.test(r1[0].title), 'S3c `invalid_grant` (fin, révocation, mot de passe changé) ⇒ UNE carte « Reconnecte eBay »');
  memo.clear(); cmd = { ok: false, reason: 'refuse-ebay', status: 401 };
  dit((await passe()).length === 1, 'S3d 401 d\'eBay sur un jeton tout juste renouvelé ⇒ une carte');

  memo.clear(); cmd = { ok: false, reason: 'jeton' };
  const jour = 86400000;
  ej = { savedAt: now - 520 * jour, jours: 548 };            // 28 j restants
  dit((await passe()).length === 0, 'S4 28 jours avant la fin : rien encore');
  ej = { savedAt: now - 536 * jour, jours: 548 };            // 12 j restants
  const f1 = await passe();
  dit(f1.length === 1 && /renouveler/.test(f1[0].body) && /12 j/.test(f1[0].body), 'S4b 12 jours avant la fin du jeton de renouvellement : UNE notification, le geste en un toucher', f1[0] && f1[0].body);
  now += jour;
  dit((await passe()).length === 0, 'S4c le lendemain : pas redite');
  ej = { savedAt: now, jours: 548 };
  dit((await passe()).length === 0, 'S4d nouvelle autorisation (nouvelle date) : rien, et le mémo est ré-armé pour la prochaine échéance');
  ej = null;
  dit((await passe()).length === 0, 'S4e pas de date rangée ⇒ rien (pas su)');

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
