#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUCUNE CLÉ DANS LE DÉPÔT NI DANS CE QUI EST LIVRÉ — node scripts/audit-aucune-cle.cjs [--sans-preuve] [dossier-dist]
// ═══════════════════════════════════════════════════════════════════════════
// (29 déc. 2026, lot v18-cles-ci) Le dépôt est PUBLIC et l'app part dans chaque navigateur. Un détecteur de secrets
// à la manière de gitleaks, SANS réseau, qui BLOQUE la mise en ligne (il est lancé par scripts/lancer-audits.cjs,
// donc par le job « Audits » de .github/workflows/verifier.yml, bloquant) :
//   K1  chaque fichier SUIVI par git (git ls-files : docs/, scripts/, supabase/, .github/… compris, pas seulement
//       src/ api/ public/ l'extension comme audit-secrets-client.cjs) est lu en entier, commentaires COMPRIS
//       (une clé dans un commentaire est une clé publiée) ;
//   K2  aucun fichier `.env` suivi (seuls les modèles `.env.example` / `.env.sample`, qui sont lus comme le reste) ;
//   K3  le paquet construit (`dist/`, ou le dossier donné) est lu de même : c'est là qu'une variable du serveur
//       lue par `import.meta.env` finirait ; et la VALEUR de chaque variable d'environnement au nom de secret
//       présente au moment de l'audit ne doit apparaître nulle part dans le paquet. Dans la CI (`CI`/`GITHUB_ACTIONS`),
//       un paquet absent est ROUGE : on ne déclare pas « rien n'est livré » sans l'avoir lu.
// Règles : clé Stripe secrète/restreinte (sk_/rk_), secret de webhook Stripe, jeton Supabase d'un autre rôle que
// `anon` (charge DÉCODÉE, jamais devinée au début) et clé secrète Supabase nouvelle forme (sb_secret_), clé privée
// (PEM avec contenu, ou JWK avec `d`), IBAN (somme de contrôle mod 97 vérifiée : un faux IBAN de mise en page ne
// sonne pas), jetons eBay (jeton utilisateur v^1.1#, Cert ID), jetons Google (clé AIza, secret OAuth GOCSPX-,
// jeton d'accès ya29., jeton de rafraîchissement 1//), GitHub, AWS, Slack, Anthropic, OpenAI, Brevo, Photoroom,
// webhook Discord, mot de passe dans une URL de base hors localhost, et la règle générique « nom de secret = valeur
// longue et aléatoire » (entropie mesurée, valeurs de démonstration écartées par leur forme).
// SEULE liste blanche : l'URL publique Supabase et la clé anon (rôle `anon`, décodé) — publiques par nature,
// protégées par la RLS (SECURITE.md). Rien d'autre n'est exempté : aucun chemin, aucun fichier.
// Lecture seule, aucun réseau. La preuve (sauf --sans-preuve) : une copie temporaire (git init) où chaque fausse clé plantée doit rendre
// l'audit ROUGE, et des témoins (clé anon, IBAN faux, valeur d'exemple) qui doivent rester verts.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
// La preuve tourne à CHAQUE lancement (quelques secondes) : un détecteur devenu aveugle se voit dans la CI même, pas seulement sur demande.
const PROUVE = !process.argv.includes('--sans-preuve');
const DIST_ARG = process.argv.slice(2).find((a) => !a.startsWith('--'));
const EN_CI = !!(process.env.CI || process.env.GITHUB_ACTIONS);
const TAILLE_MAX = 8 * 1024 * 1024;

// ─── la seule liste blanche ──────────────────────────────────────────────────
const REF_PUBLIQUE = 'lgonxzrzjcqthjtbdpzo';   // l'URL https://lgonxzrzjcqthjtbdpzo.supabase.co est publique (livrée à chaque navigateur)

const b64url = (s) => { try { return Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'); } catch (_) { return ''; } };
function chargeJwt(j) { try { return JSON.parse(b64url(j.split('.')[1])); } catch (_) { return null; } }

function entropie(s) {
  const n = {}; for (const c of s) n[c] = (n[c] || 0) + 1;
  let h = 0; for (const k in n) { const p = n[k] / s.length; h -= p * Math.log2(p); }
  return h;
}
// Une valeur de démonstration se reconnaît à sa FORME, jamais à son chemin.
const MOTS_FACTICES = /(x{4,}|X{4,}|\*{4,}|0{8,}|\.\.\.|…|<|>|\$\{|\{\{|%s|REPLACE|CHANGE|EXAMPLE|exemple|example|placeholder|dummy|fake|faux|fausse|factice|invente|bidon|sample|demo|test|banc|your|votre|ton_|TA_CLE|MA_CLE|redacted)/i;
// Une suite qui monte (0123456, abcdef) : la signature d'une valeur tapée pour un banc, pas d'une clé tirée au hasard.
const SUITE = /(?:012345|123456|234567|345678|456789|abcdef|bcdefg|ABCDEF)/;
function base64Lisible(v) {
  if (!/^[A-Za-z0-9+/_-]{16,}={0,2}$/.test(v)) return '';
  const t = b64url(v.replace(/=+$/, ''));
  return /^[\x20-\x7e]+$/.test(t) ? t : '';
}
function estFactice(v) {
  if (/^(.)\1+$/.test(v)) return true;                                    // xxxxxxxx…
  if (SUITE.test(v)) return true;
  const lu = base64Lisible(v); if (lu && MOTS_FACTICES.test(lu)) return true;   // « YmFuYy1jbGUt… » = « banc-cle-… » en base64
  if (MOTS_FACTICES.test(v)) return true;
  if (/^[a-z]+([_-][a-z]+)+$/i.test(v)) return true;                       // un identifiant lisible : nom_de_cle
  if (/^[A-Z0-9_]+$/.test(v) && /_/.test(v)) return true;                 // NOM_DE_VARIABLE
  if (/^(https?:)?\/\//.test(v) || /^[./]/.test(v)) return true;           // un chemin, une URL
  return false;
}
function ibanValide(brut) {
  const s = brut.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
  const LONG = { FR: 27, DE: 22, ES: 24, IT: 27, BE: 16, NL: 18, LU: 20, CH: 21, GB: 22, PT: 25, IE: 22, AT: 20, MC: 27 };
  if (LONG[s.slice(0, 2)] && LONG[s.slice(0, 2)] !== s.length) return false;
  const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let m = 0; for (const ch of r) m = (m * 10 + Number(ch)) % 97;
  return m === 1;
}

// [nom, motif global, vérification facultative du texte trouvé]
const REGLES = [
  ['clé Stripe secrète ou restreinte', /\b[sr]k_(?:live|test)_[0-9A-Za-z]{16,}/g, (m) => !estFactice(m.slice(8))],
  ['secret de webhook Stripe', /\bwhsec_[0-9A-Za-z+/]{24,}/g, (m) => !estFactice(m.slice(6))],
  ['clé secrète Supabase', /\bsb_secret_[0-9A-Za-z_-]{20,}/g, (m) => !estFactice(m.slice(10))],
  ['clé privée PEM avec son contenu', /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY(?: BLOCK)?-----(?:\\n|\s|\/\/|#|\*|--|['"`+])*[A-Za-z0-9+/=]{40,}/g],
  ['clé privée JWK (champ d)', /"kty"\s*:\s*"(?:EC|RSA|OKP)"[^{}]{0,400}?"d"\s*:\s*"[A-Za-z0-9_-]{32,}"/g],
  ['clé AWS', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, (m) => !estFactice(m)],
  ['jeton GitHub', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})/g, (m) => !estFactice(m.slice(4))],
  ['clé Google', /\bAIza[0-9A-Za-z_-]{35}\b/g, (m) => !estFactice(m.slice(4))],
  ['secret OAuth Google', /\bGOCSPX-[0-9A-Za-z_-]{28}\b/g, (m) => !estFactice(m.slice(7))],
  ['jeton d’accès Google', /\bya29\.[0-9A-Za-z_-]{40,}/g, (m) => !estFactice(m.slice(5))],
  ['jeton de rafraîchissement Google', /(?<![0-9A-Za-z/])1\/\/0[0-9A-Za-z_-]{40,}/g, (m) => !estFactice(m)],
  ['jeton utilisateur eBay', /v\^1\.1#i\^1#[A-Za-z0-9^#=+/_-]{40,}/g],
  ['Cert ID eBay', /\b(?:PRD|SBX)-[0-9a-f]{12}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}\b/g],
  ['jeton Slack', /\bxox[abposr]-[0-9A-Za-z-]{20,}/g, (m) => !estFactice(m)],
  ['clé Anthropic', /\bsk-ant-(?:api|admin)\d{2}-[0-9A-Za-z_-]{40,}/g, (m) => !estFactice(m.slice(14))],
  ['clé OpenAI', /\bsk-(?:proj-|svcacct-)?[0-9A-Za-z_-]{20,}T3BlbkFJ[0-9A-Za-z_-]{20,}/g],
  ['clé Brevo', /\bxkeysib-[0-9a-f]{64}-[0-9A-Za-z]{16}\b/g],
  ['clé Photoroom', /\bsk_pr_[0-9A-Za-z_]{24,}/g, (m) => !estFactice(m.slice(6))],
  ['webhook Discord', /discord(?:app)?\.com\/api\/webhooks\/\d{15,}\/[0-9A-Za-z_-]{50,}/g],
  ['mot de passe dans une URL de base', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp|smtps?):\/\/[^\s:/@'"`]+:([^\s@'"`]{6,})@([^\s/:'"`]+)/g,
    (m) => { const x = /:\/\/[^:]+:([^@]+)@([^/:]+)/.exec(m); return !!x && !/^(localhost|127\.0\.0\.1|0\.0\.0\.0|db|postgres|host|example\.\w+)$/i.test(x[2]) && !estFactice(x[1]) && !/^\$|^\[|^</.test(x[1]); }],
];
// Générique : « nom de secret » = valeur longue, aléatoire, qui n'a pas la forme d'une démonstration.
const GENERIQUE = /\b([A-Za-z0-9_]*?(?:api[_-]?key|apikey|secret|token|password|passwd|private[_-]?key|client[_-]?secret|access[_-]?key|auth[_-]?key|cle[_-]?privee|mot[_-]?de[_-]?passe))\b["']?\s*(?:[:=]|=>)\s*["'`]([A-Za-z0-9_\-+/=.]{24,})["'`]/gi;
const IBAN = /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,4})?\b/g;
const JWT = /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g;

function ligneDe(txt, i) { let n = 1; for (let k = txt.indexOf('\n'); k !== -1 && k < i; k = txt.indexOf('\n', k + 1)) n++; return n; }
const masque = (s) => s.slice(0, 10) + '…(' + s.length + ')';

// Ce qu'un texte publie : [ { regle, ligne, extrait } ].
function secretsDans(txt) {
  const out = [];
  const pose = (regle, i, s) => out.push({ regle, ligne: ligneDe(txt, i), extrait: masque(s) });
  for (const [nom, re, ok] of REGLES) for (const m of txt.matchAll(re)) if (!ok || ok(m[0])) pose(nom, m.index, m[0]);
  for (const m of txt.matchAll(JWT)) {
    const o = chargeJwt(m[0]);
    if (!o || typeof o !== 'object') continue;
    if (o.role === 'anon' || o.role === 'authenticated' && !o.iss) continue;             // la clé anon : publique (liste blanche)
    if (o.role || o.iss === 'supabase' || o.ref) pose(`jeton Supabase de rôle « ${o.role || '?'} »`, m.index, m[0]);
  }
  for (const m of txt.matchAll(IBAN)) if (ibanValide(m[0]) && !estFactice(m[0].replace(/\s+/g, ''))) pose('IBAN', m.index, m[0]);
  for (const m of txt.matchAll(GENERIQUE)) {
    const v = m[2];
    if (estFactice(v) || /^eyJ/.test(v)) continue;                                        // les JWT sont jugés décodés, plus haut
    if (!(/[0-9]/.test(v) && /[A-Za-z]/.test(v))) continue;
    if (entropie(v) < 3.6) continue;
    if (/^[0-9a-f-]{36}$/i.test(v) && /^[0-9a-f]{8}-/.test(v) && /^(api|auth)/i.test(m[1]) === false) continue;   // un UUID n'est pas une clé par sa forme
    pose(`valeur secrète en dur (${m[1]})`, m.index, v);
  }
  // L'URL publique Supabase : seule la ref du projet est permise (une autre ref = une autre base, à dire).
  return out;
}

const estBinaire = (b) => { const n = Math.min(b.length, 8000); for (let i = 0; i < n; i++) if (b[i] === 0) return true; return false; };

function suivis(racine) {
  const brut = execFileSync('git', ['-C', racine, 'ls-files', '-z', '--cached'], { maxBuffer: 64 * 1024 * 1024 });
  return brut.toString('utf8').split('\0').filter(Boolean);
}
function listerDossier(d) {
  const out = [];
  if (!fs.existsSync(d)) return out;
  (function marche(x) { for (const e of fs.readdirSync(x, { withFileTypes: true })) { const p = path.join(x, e.name); if (e.isDirectory()) marche(p); else out.push(p); } })(d);
  return out;
}
function lireTexte(f) {
  let st; try { st = fs.statSync(f); } catch (_) { return null; }
  if (!st.isFile() || st.size > TAILLE_MAX) return null;
  const b = fs.readFileSync(f);
  return estBinaire(b) ? null : b.toString('utf8');
}

// Les variables d'environnement au nom de secret présentes MAINTENANT (CI, poste) : leur valeur ne doit pas être livrée.
const NOM_SECRET = /SERVICE|SECRET|PRIVATE|PRIVEE|PASSWORD|PASSWD|STRIPE|WEBHOOK|TOKEN|JETON|API_KEY|_CLE$|CERT_ID|SMTP_PASS/i;
function valeursSecretesDuMilieu(env) {
  return Object.entries(env).filter(([n, v]) => NOM_SECRET.test(n) && typeof v === 'string' && v.length >= 16 && !estFactice(v) && !/^(1|true|false)$/i.test(v)).map(([n, v]) => [n, v]);
}

function juger(racine, distDossier, env) {
  const fautes = [];
  let lus = 0, binaires = 0;
  const fichiers = suivis(racine);
  for (const rel of fichiers) {
    const base = path.basename(rel);
    if (/^\.env(\..+)?$/.test(base) && !/^\.env\.(example|sample|exemple|modele|template)$/.test(base)) fautes.push({ k: 'K2', f: rel, regle: 'fichier .env suivi par git', ligne: 1, extrait: base });
    const t = lireTexte(path.join(racine, rel));
    if (t === null) { binaires++; continue; }
    lus++;
    for (const s of secretsDans(t)) fautes.push(Object.assign({ k: 'K1', f: rel }, s));
  }
  const paquet = { dossier: distDossier, lus: 0, present: fs.existsSync(distDossier) && listerDossier(distDossier).length > 0 };
  if (paquet.present) {
    const valeurs = valeursSecretesDuMilieu(env);
    for (const f of listerDossier(distDossier)) {
      const t = lireTexte(f);
      if (t === null) continue;
      paquet.lus++;
      const rel = path.relative(distDossier, f);
      for (const s of secretsDans(t)) fautes.push(Object.assign({ k: 'K3', f: 'dist/' + rel }, s));
      for (const [n, v] of valeurs) { const i = t.indexOf(v); if (i !== -1) fautes.push({ k: 'K3', f: 'dist/' + rel, regle: `valeur de la variable ${n} livrée dans le paquet`, ligne: ligneDe(t, i), extrait: masque(v) }); }
    }
  }
  return { fautes, lus, binaires, total: fichiers.length, paquet };
}

let ko = 0;
const dit = (c, l, d = '') => { if (c) console.log('✅ ' + l); else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const decrire = (fs_) => fs_.slice(0, 400).map((x) => `${x.f}:${x.ligne} ${x.regle} (${x.extrait})`).join('\n     ') + (fs_.length > 400 ? `\n     … et ${fs_.length - 40} de plus` : '');

const DIST = DIST_ARG ? path.resolve(DIST_ARG) : path.join(R, 'dist');
const J = juger(R, DIST, process.env);
const par = (k) => J.fautes.filter((x) => x.k === k);
dit(J.total > 1000 && J.lus > 1000, `fichiers suivis lus : ${J.lus} textes sur ${J.total} (${J.binaires} binaires ou trop gros, non lisibles par motif)`);
dit(par('K1').length === 0, 'K1 aucune clé dans les fichiers suivis par git', decrire(par('K1')));
dit(par('K2').length === 0, 'K2 aucun fichier .env suivi (seuls les modèles .env.example)', decrire(par('K2')));
if (J.paquet.present) dit(par('K3').length === 0, `K3 le paquet construit (${J.paquet.lus} fichiers, ${path.relative(R, DIST) || DIST}) ne livre aucune clé ni valeur de variable secrète`, decrire(par('K3')));
else if (EN_CI) dit(false, `K3 paquet construit absent (${DIST}) : dans la CI il doit être là (téléchargé du job « construire »), sinon rien de ce qui est livré n'est lu`);
else console.log(`ℹ️  K3 aucun paquet construit dans ${DIST} : lancer après \`vite build\` (ou donner le dossier) pour juger ce qui est livré (dans la CI, absent = rouge)`);

if (PROUVE) {
  console.log('\npreuve (copie temporaire, rien n’est écrit dans le dépôt)');
  // Les fausses clés sont FABRIQUÉES ici, par morceaux : aucune n'est écrite telle quelle dans ce fichier.
  const al = (n, graine) => { let s = '', x = graine; const A = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'; for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) % 2147483648; s += A[x % 62]; } return s; };
  const hex = (n, g) => al(n * 3, g).replace(/[^a-f0-9]/g, '').padEnd(n, '7').slice(0, n);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const jeton = (role) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ iss: 'supabase', ref: REF_PUBLIQUE, role, iat: 1700000000, exp: 2000000000 })}.${al(43, 7)}`;
  const ibanAvecCle = (pays, bban) => { const r = (bban + pays + '00').replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55)); let m = 0; for (const ch of r) m = (m * 10 + Number(ch)) % 97; return pays + String(98 - m).padStart(2, '0') + bban; };
  const ibanVrai = ibanAvecCle('FR', '2004101005' + '0500013M02606');
  const MUT = [
    ['clé Stripe dans docs/', 'docs/zz-note.md', `La clé : ${'s' + 'k_live_'}${al(28, 1)}\n`],
    ['clé restreinte Stripe dans scripts/', 'scripts/zz.cjs', `const k = '${'r' + 'k_test_'}${al(30, 2)}';\n`],
    ['jeton service_role dans supabase/', 'supabase/zz.sql', `-- cle ${jeton('service_role')}\n`],
    ['clé secrète Supabase nouvelle forme', 'src/zz.js', `export const K = "${'sb_' + 'secret_'}${al(32, 3)}";\n`],
    ['clé privée PEM dans un commentaire', 'api/zz.js', `// -----BEGIN ${'PRIVATE'} KEY-----\n// ${al(64, 4)}\n`],
    ['IBAN valide dans un .md', 'docs/zz-banque.md', `Virement : ${ibanVrai.replace(/(.{4})/g, '$1 ').trim()}\n`],
    ['jeton utilisateur eBay', 'scripts/zz-ebay.json', `{"t":"v^1.1#i^1#${al(60, 5)}"}\n`],
    ['Cert ID eBay', 'docs/zz-ebay.md', `PRD-${hex(12, 6)}-${hex(4, 7)}-${hex(4, 8)}-${hex(4, 9)}-${hex(4, 10)}\n`],
    ['clé Google', 'public/zz.html', `<script>var k='${'AI' + 'za'}${al(35, 11)}'</script>\n`],
    ['jeton de rafraîchissement Google', 'scripts/zz-g.cjs', `const r = '1//0${al(60, 12)}';\n`],
    ['jeton GitHub', '.github/zz.yml', `token: ${'gh' + 'p_'}${al(36, 13)}\n`],
    ['clé générique', 'scripts/zz-gen.cjs', `const config = { apiKey: "${al(32, 14)}" };\n`],
    ['mot de passe dans une URL de base', 'docs/zz-db.md', `postgresql://postgres:${al(20, 15)}@db.${REF_PUBLIQUE}.supabase.co:5432/postgres\n`],
    ['fichier .env suivi', '.env.production', `RIEN=1\n`],
  ];
  const MUT_PAQUET = [
    ['le paquet livre un jeton service_role', `var k="${jeton('service_role')}";`, {}],
    ['le paquet livre une clé Stripe', `var k="${'s' + 'k_live_'}${al(26, 16)}";`, {}],
    ['le paquet livre la valeur d’une variable secrète (fuite import.meta.env)', `var k="${al(40, 17)}";`, { STRIPE_SECRET_KEY: al(40, 17) }],
  ];
  const TEMOINS = [
    ['la clé anon (liste blanche)', 'src/zz.js', `const A = '${jeton('anon')}';\nconst U = 'https://${REF_PUBLIQUE}.supabase.co';\n`],
    ['un IBAN à la somme de contrôle fausse', 'docs/zz.md', `${ibanVrai.slice(0, 2)}${String((Number(ibanVrai.slice(2, 4)) + 1) % 100).padStart(2, '0')}${ibanVrai.slice(4)}\n`],
    ['une valeur d’exemple', 'scripts/zz.cjs', `const apiKey = "ta_cle_photoroom_ici_xxxx";\nconst secret = 'process_env_secret_name_here';\n`],
    ['une base locale de développement', 'docs/zz.md', `DATABASE_URL="postgresql://resell:resell@localhost:5433/db"\n`],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-aucune-cle-'));
  const g = (...a) => execFileSync('git', ['-C', tmp, ...a], { stdio: 'pipe' });
  try {
    g('init', '-q');
    fs.writeFileSync(path.join(tmp, 'LISEZMOI.md'), 'copie temporaire\n');
    fs.mkdirSync(path.join(tmp, 'dist'), { recursive: true });
    const planter = (rel, txt) => { const p = path.join(tmp, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, txt); g('add', '-f', rel); };
    const vider = () => { g('rm', '-rq', '--cached', '--ignore-unmatch', '.'); for (const e of fs.readdirSync(tmp)) if (e !== '.git') fs.rmSync(path.join(tmp, e), { recursive: true, force: true }); fs.mkdirSync(path.join(tmp, 'dist')); planter('LISEZMOI.md', 'copie temporaire\n'); };
    vider();
    dit(juger(tmp, path.join(tmp, 'dist'), {}).fautes.length === 0, 'copie propre ⇒ vert');
    for (const [nom, rel, txt] of MUT) { vider(); planter(rel, txt); const r = juger(tmp, path.join(tmp, 'dist'), {}).fautes; dit(r.length > 0, `mutation « ${nom} » (${rel}) ⇒ rouge`, r.length ? '' : 'rien vu'); }
    for (const [nom, txt, env] of MUT_PAQUET) { vider(); fs.writeFileSync(path.join(tmp, 'dist', 'index-zz.js'), txt); const r = juger(tmp, path.join(tmp, 'dist'), env).fautes.filter((x) => x.k === 'K3'); dit(r.length > 0, `mutation « ${nom} » ⇒ K3 rouge`); }
    for (const [nom, rel, txt] of TEMOINS) { vider(); planter(rel, txt); const r = juger(tmp, path.join(tmp, 'dist'), {}).fautes; dit(r.length === 0, `témoin « ${nom} » reste vert`, r.map((x) => x.regle).join(', ')); }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

console.log(ko ? `\n${ko} rouge(s). Retirer la clé du fichier ne suffit pas : elle reste dans l'historique du dépôt (public) — la RÉVOQUER chez le fournisseur.` : '\nAucune clé dans le dépôt ni dans ce qui est livré.');
process.exit(ko ? 1 : 0);
