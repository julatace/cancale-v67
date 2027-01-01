#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT — LE CODE D'UN PARTENAIRE : 60 JOURS, ET SEULEMENT AVEC SON ACCORD (22 déc., « fais des cookies »)
//  node scripts/audit-partenaires-consentement.cjs            (le contrôle)
//  node scripts/audit-partenaires-consentement.cjs --prouve   (chaque règle réaffaiblie ⇒ ROUGE ; un témoin vert d'abord)
//
//  Exécute les VRAIES règles (src/partenaires/lien.js, api/_lib/partenaires.js `arriveeValide`) sur un stockage inventé.
//  Un traceur qui sert à rémunérer un partenaire n'est pas exempté de consentement (CNIL, art. 82, lignes directrices du
//  17 sept. 2020). Ce qu'il juge :
//    B  le bandeau : jamais sans code ; à l'arrivée par `/p/CODE` ou `?partenaire=` sans choix rangé ; plus après un choix
//       (6 mois) ; revient après 6 mois ;
//    G  la garde : refus ⇒ RIEN de rangé (le choix seul) ; arrivée sans accord ⇒ rien ; accord ⇒ { code, arrive_le } ;
//       61 jours ⇒ oublié (et effacé) ; 59 jours ⇒ gardé ; le DERNIER lien gagne (date remise) ; l'ancien format (code seul,
//       sans date ni accord) ⇒ effacé ; une date dans le futur ⇒ oublié ;
//    C  le clic : compté sans RIEN ranger sur l'appareil ;
//    S  le serveur : date de plus de 60 jours ⇒ refus « expire » ; tapé à la main (sans date) ⇒ accepté ; illisible ⇒ refus ;
//       la même durée des deux côtés ; un compte déjà rattaché ne change jamais (`ignore-duplicates` + « deja-rattache ») ;
//    P  les pages : le bandeau monté sur l'accueil ET l'app ; deux boutons de même forme ; aucune case pré-cochée ;
//       cookies.html et confidentialite.html disent la finalité, 60 jours, le refus, la date du 22 déc. ;
//       « Code créateur » à l'inscription et au paiement.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const FICHIERS = ['src/partenaires/lien.js', 'src/partenaires/BandeauCode.jsx', 'src/main.jsx', 'api/_lib/partenaires.js', 'public/legal/cookies.html', 'public/legal/confidentialite.html', 'src/ecrans/Connexion.jsx', 'src/App.jsx', 'src/partenaires/presenter.js', 'api/compte.js'];
const args = process.argv.slice(2);
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && d !== '' ? ' — ' + String(d).slice(0, 220) : '')); };

const MUTATIONS = {
  'garde-sans-accord': ['src/partenaires/lien.js', "  if (stock && lireConsentement(stock, maintenant) === 'oui') ranger(stock, c, maintenant);", '  if (stock) ranger(stock, c, maintenant);'],
  'refus-range': ['src/partenaires/lien.js', "  noterConsentement(stock, 'non', maintenant);\n  effacer(stock, CLE_PARTENAIRE);", "  noterConsentement(stock, 'non', maintenant);\n  ranger(stock, 'LEO', maintenant);"],
  'sans-limite': ['src/partenaires/lien.js', 'maintenant - t > ATTRIBUTION_JOURS * JOUR_MS || lireConsentement', 'false || lireConsentement'],
  '90-jours': ['src/partenaires/lien.js', 'export const ATTRIBUTION_JOURS = 60;', 'export const ATTRIBUTION_JOURS = 90;'],
  'bandeau-sans-code': ['src/partenaires/lien.js', "  if (!c) return '';\n  return lireConsentement(stock, maintenant) === null ? c : '';", "  return lireConsentement(stock, maintenant) === null ? (c || 'VRM') : '';"],
  'bandeau-toujours': ['src/partenaires/lien.js', "  return lireConsentement(stock, maintenant) === null ? c : '';", '  return c;'],
  'choix-eternel': ['src/partenaires/lien.js', ' || maintenant - t > CONSENTEMENT_JOURS * JOUR_MS) {', ') {'],
  'premier-lien-gagne': ['src/partenaires/lien.js', "  if (stock && lireConsentement(stock, maintenant) === 'oui') ranger(stock, c, maintenant);", "  if (stock && lireConsentement(stock, maintenant) === 'oui' && !arriveeCodePartenaire(stock, maintenant)) ranger(stock, c, maintenant);"],
  'ancien-format-garde': ['src/partenaires/lien.js', '  const v = lireJson(stock, CLE_PARTENAIRE);', "  if (canon(brut)) return { code: canon(brut), arrive_le: null };\n  const v = lireJson(stock, CLE_PARTENAIRE);"],
  'futur-accepte': ['src/partenaires/lien.js', "  if (!code || !Number.isFinite(t) || t > maintenant + JOUR_MS || maintenant", "  if (!code || !Number.isFinite(t) || maintenant"],
  'clic-range': ['src/partenaires/lien.js', '  if (clicsEnvoyes.has(marque)) return false;', "  try { _stock.setItem('vrm_partenaire_clic', marque); } catch (_) {}\n  if (clicsEnvoyes.has(marque)) return false;"],
  'serveur-sans-date': ['api/_lib/partenaires.js', "  if (!arriveeValide(ctx.arriveLe, maintenant)) return { ok: false, http: 409, raison: 'expire'", "  if (false) return { ok: false, http: 409, raison: 'expire'"],
  'serveur-illisible-ok': ['api/_lib/partenaires.js', '  return Number.isFinite(t) && t <= maintenant + 86400000 &&', '  return !Number.isFinite(t) || t <= maintenant + 86400000 &&'],
  'serveur-120j': ['api/_lib/partenaires.js', 'export const ATTRIBUTION_JOURS = 60;', 'export const ATTRIBUTION_JOURS = 120;'],
  'rattache-ecrase': ['api/_lib/partenaires.js', "'resolution=ignore-duplicates,return=representation');\n  if (!w.ok) return { ok: false, http: 503, raison: 'ecriture', message: 'Pas enregistré.", "'resolution=merge-duplicates,return=representation');\n  if (!w.ok) return { ok: false, http: 503, raison: 'ecriture', message: 'Pas enregistré."],
  'bandeau-pas-monte-app': ['src/main.jsx', '  return <>\n    <BandeauCodePartenaire />\n', '  return <>\n'],
  'bouton-inegal': ['src/partenaires/BandeauCode.jsx', '<button type="button" onClick={() => choisir(false)} data-bandeau-refuser="">', '<button type="button" className="petit" onClick={() => choisir(false)} data-bandeau-refuser="">'],
  'case-precochee': ['src/partenaires/BandeauCode.jsx', '      <div className="vrm-bc-b">', '      <input type="checkbox" defaultChecked/>\n      <div className="vrm-bc-b">'],
  'cookies-muet': ['public/legal/cookies.html', '<li><b>Durée</b> : 60 jours après ton arrivée', '<li><b>Durée</b> : le temps nécessaire après ton arrivée'],
  'confidentialite-muette': ['public/legal/confidentialite.html', 'son code et ta date d’arrivée sont gardés sur ton appareil 60 jours au plus ; si tu refuses, rien n’est gardé', 'son code est gardé sur ton appareil'],
  'presente-sans-date': ['src/partenaires/presenter.js', "...(arriveLe && code === garde.code ? { arrive_le: arriveLe } : {})", '...{}'],
  'inscription-sans-champ': ['src/ecrans/Connexion.jsx', "data-code-createur=\"\"", 'data-x=""'],
};

if (args.includes('--prouve')) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-pcons-'));
  // api/_lib/partenaires.js importe ses voisins (et quelques règles de src/) : api/ et src/ sans les gros fichiers.
  const copier = () => {
    fs.rmSync(base, { recursive: true, force: true });
    fs.mkdirSync(base, { recursive: true });
    const leger = (src) => { try { const st = fs.statSync(src); return st.isDirectory() || st.size < 400000; } catch (_) { return false; } };
    fs.cpSync(path.join(RACINE, 'api'), path.join(base, 'api'), { recursive: true, filter: leger });
    fs.cpSync(path.join(RACINE, 'src'), path.join(base, 'src'), { recursive: true, filter: (x) => !/\.(png|jpe?g|webp|mp4|gif|glb)$/i.test(x) && leger(x) });
    for (const f of FICHIERS) { fs.mkdirSync(path.dirname(path.join(base, f)), { recursive: true }); fs.copyFileSync(path.join(RACINE, f), path.join(base, f)); }
    fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(base, 'package.json'));
    try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(base, 'node_modules')); } catch (_) {}
  };
  copier();
  const t = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, AUDIT_RACINE: base } });
  const tr = (t.stdout.match(/^❌ /gm) || []).length;
  console.log(`${t.status === 0 && !tr ? '✅' : '❌'} témoin : la copie non mutée est verte (${tr} rouge(s))`);
  if (t.status !== 0 || tr) { console.log(t.stdout.split('\n').filter((x) => x.startsWith('❌')).slice(0, 5).join('\n') + (t.stderr || '').slice(0, 400)); process.exit(1); }
  let rouges = 0;
  for (const [nom, [f, a, b]] of Object.entries(MUTATIONS)) {
    copier();
    const s = fs.readFileSync(path.join(base, f), 'utf8');
    const n = s.split(a).length - 1;
    if (n !== 1) { console.log(`❌ mutation « ${nom} » → ancre introuvable (${n})`); continue; }
    fs.writeFileSync(path.join(base, f), s.split(a).join(b));
    const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, AUDIT_RACINE: base } });
    const k = (r.stdout.match(/^❌ /gm) || []).length;
    const bon = r.status !== 0 && k > 0;
    if (bon) rouges++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » → ${bon ? k + ' rouge(s)' : 'RESTE VERTE'}`);
    if (bon) console.log('      ' + (r.stdout.split('\n').find((x) => x.startsWith('❌ ')) || '').slice(0, 170));
  }
  fs.rmSync(base, { recursive: true, force: true });
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

// (28 déc., decoupe) App.jsx découpé (src/ecrans/*.jsx) : « src/App.jsx » se lit en entier, chaque morceau recollé à sa place (tel qu'écrit).
const lire = (f) => (f === 'src/App.jsx' ? require('./_source-app.cjs').sourceAppCode(RACINE) : fs.readFileSync(path.join(RACINE, f), 'utf8'));
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

(async () => {
  let L, P;
  try {
    L = await import(pathToFileURL(path.join(RACINE, 'src/partenaires/lien.js')).href);
    P = await import(pathToFileURL(path.join(RACINE, 'api/_lib/partenaires.js')).href);
  } catch (e) { dit(false, 'les règles se chargent', e.message); console.log(`\n❌ ${ko} rouge(s)`); process.exit(1); }
  const J = 86400000;
  const NOW = Date.UTC(2027, 2, 15, 10, 0, 0);
  const stock = (init = {}) => {
    const m = new Map(Object.entries(init));
    const ecrits = [];
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { ecrits.push(k); m.set(k, String(v)); }, removeItem: (k) => m.delete(k), m, ecrits };
  };
  const CLE = L.CLE_PARTENAIRE, CONS = L.CLE_CONSENTEMENT;

  // ── B. le bandeau
  {
    const s = stock();
    dit(L.bandeauCodePartenaire(s, '', '/', NOW) === '', 'B1 pas de code dans l’adresse ⇒ pas de bandeau');
    dit(L.bandeauCodePartenaire(s, '?utm_source=x', '/tarifs', NOW) === '', 'B1b une autre adresse ⇒ pas de bandeau');
    dit(L.bandeauCodePartenaire(s, '?partenaire=leo', '/', NOW) === 'LEO', 'B2 `?partenaire=leo` sans choix ⇒ bandeau « LEO »');
    dit(L.bandeauCodePartenaire(s, '', '/p/Nina', NOW) === 'NINA', 'B3 `/p/Nina` sans choix ⇒ bandeau « NINA »');
    dit(s.ecrits.length === 0, 'B4 montrer le bandeau ne range rien', s.ecrits.join(','));
    L.refuserCodePartenaire(s, NOW);
    dit(L.bandeauCodePartenaire(s, '?partenaire=LEO', '/', NOW + 30 * J) === '', 'B5 refusé il y a 30 jours ⇒ plus de bandeau');
    dit(L.bandeauCodePartenaire(s, '?partenaire=LEO', '/', NOW + 190 * J) === 'LEO', 'B6 refusé il y a plus de 6 mois ⇒ le bandeau revient');
    const a = stock(); L.accepterCodePartenaire(a, 'LEO', NOW);
    dit(L.bandeauCodePartenaire(a, '?partenaire=NINA', '/', NOW + 10 * J) === '', 'B7 accepté ⇒ plus de bandeau (6 mois)');
  }
  // ── G. la garde
  {
    const s = stock();
    const r = L.garderCodePartenaire(s, '?partenaire=LEO', '/', NOW);
    dit(r === 'LEO' && !s.m.has(CLE) && s.ecrits.length === 0, 'G1 arrivée SANS accord ⇒ rien de rangé (le code du lien est rendu, pas gardé)', JSON.stringify([...s.m]));
    L.refuserCodePartenaire(s, NOW);
    L.garderCodePartenaire(s, '?partenaire=LEO', '/', NOW + J);
    dit(!s.m.has(CLE) && s.ecrits.every((k) => k === CONS), 'G2 refus ⇒ RIEN de rangé, sauf le choix lui-même', s.ecrits.join(','));
    dit(L.codePartenaireGarde(s, NOW + J) === '', 'G2b refus ⇒ aucun code gardé');
    const a = stock();
    L.accepterCodePartenaire(a, 'leo', NOW);
    const v = JSON.parse(a.m.get(CLE));
    dit(v.code === 'LEO' && v.arrive_le === new Date(NOW).toISOString(), 'G3 accord ⇒ { code, arrive_le } rangé', a.m.get(CLE));
    dit(L.codePartenaireGarde(a, NOW + 59 * J) === 'LEO', 'G4 59 jours ⇒ gardé');
    dit(L.codePartenaireGarde(a, NOW + 61 * J) === '' && !a.m.has(CLE), 'G5 61 jours ⇒ oublié ET effacé');
    const b = stock(); L.accepterCodePartenaire(b, 'LEO', NOW);
    L.garderCodePartenaire(b, '', '/p/NINA', NOW + 40 * J);
    const vb = L.arriveeCodePartenaire(b, NOW + 40 * J);
    // (23 déc., Julien) LE PREMIER LIEN GAGNE : un second lien dans les 60 jours ne remplace pas le premier.
    dit(vb && vb.code === 'LEO' && vb.arrive_le === new Date(NOW).toISOString(), 'G6 le PREMIER lien cliqué gagne (un second ne l’écrase pas)', JSON.stringify(vb));
    L.garderCodePartenaire(b, '', '/p/NINA', NOW + 61 * J);
    dit(L.codePartenaireGarde(b, NOW + 61 * J) === 'NINA', 'G6b après les 60 jours du premier, un nouveau lien est gardé');
    const old = stock({ [CLE]: 'LEO' });
    dit(L.codePartenaireGarde(old, NOW) === '' && !old.m.has(CLE), 'G7 l’ancien format (code seul, sans accord ni date) ⇒ effacé');
    const fut = stock(); L.accepterCodePartenaire(fut, 'LEO', NOW);
    fut.m.set(CLE, JSON.stringify({ code: 'LEO', arrive_le: new Date(NOW + 10 * J).toISOString() }));
    dit(L.codePartenaireGarde(fut, NOW) === '', 'G8 une date d’arrivée dans le futur ⇒ oublié');
    const sansCons = stock({ [CLE]: JSON.stringify({ code: 'LEO', arrive_le: new Date(NOW).toISOString() }) });
    dit(L.codePartenaireGarde(sansCons, NOW) === '', 'G9 un code rangé sans accord valable ⇒ oublié');
    const exp = stock(); L.accepterCodePartenaire(exp, 'LEO', NOW);
    dit(L.codePartenaireGarde(exp, NOW + 190 * J) === '', 'G10 l’accord de plus de 6 mois ⇒ le code n’est plus lu');
  }
  // ── C. le clic
  {
    const s = stock();
    let envois = 0;
    const r = L.envoyerClicPartenaire(s, '?partenaire=ZOE', '/', NOW, () => { envois++; return Promise.resolve(); });
    const r2 = L.envoyerClicPartenaire(s, '?partenaire=ZOE', '/', NOW, () => { envois++; return Promise.resolve(); });
    dit(r === true && r2 === false && envois === 1, 'C1 le clic part une fois par chargement');
    dit(s.ecrits.length === 0, 'C2 le clic ne range RIEN sur l’appareil', s.ecrits.join(','));
  }
  // ── S. le serveur
  {
    dit(P.arriveeValide(undefined, NOW) === true && P.arriveeValide('', NOW) === true, 'S1 tapé à la main (sans date) ⇒ accepté');
    dit(P.arriveeValide(new Date(NOW - 59 * J).toISOString(), NOW) === true, 'S2 59 jours ⇒ accepté');
    dit(P.arriveeValide(new Date(NOW - 61 * J).toISOString(), NOW) === false, 'S3 61 jours ⇒ refusé');
    dit(P.arriveeValide('illisible', NOW) === false, 'S4 une date illisible ⇒ refusée');
    dit(P.arriveeValide(new Date(NOW + 5 * J).toISOString(), NOW) === false, 'S5 une date dans le futur ⇒ refusée');
    dit(P.ATTRIBUTION_JOURS === L.ATTRIBUTION_JOURS && L.ATTRIBUTION_JOURS === 60, 'S6 la même durée des deux côtés : 60 jours', `${P.ATTRIBUTION_JOURS} / ${L.ATTRIBUTION_JOURS}`);
    const r = await P.rattacherPartenaire('LEO', { u: { id: '11111111-1111-4111-8111-111111111111', created_at: new Date(NOW).toISOString() }, arriveLe: new Date(NOW - 70 * J).toISOString() }, NOW);
    dit(r && r.ok === false && r.raison === 'expire', 'S7 rattacher avec une arrivée de 70 jours ⇒ « expire », sans lire la base', JSON.stringify(r));
    const src = sansCommentaires(lire('api/_lib/partenaires.js'));
    dit(/partenaire_filleuls\?on_conflict=filleul'[^;]*'resolution=ignore-duplicates,return=representation'\);\s*if \(!w\.ok\)[^\n]*\n\s*if \(!Array\.isArray\(w\.json\) \|\| !w\.json\.length\) return \{[^}]*raison: 'deja-rattache'/.test(src), 'S8 un compte déjà rattaché ne change jamais (ignore-duplicates ⇒ « deja-rattache »)');
    const pres = sansCommentaires(lire('src/partenaires/presenter.js'));
    dit(/arrive_le: arriveLe/.test(pres), 'S9 le code gardé part avec sa date d’arrivée');
    const cpt = sansCommentaires(lire('api/compte.js'));
    dit(/rattacherPartenaire\((?:corps\.code|await codeCanonique\(corps\.code, 'partenaire'\)), \{[^}]*arriveLe/.test(cpt), 'S10 la route passe la date au serveur');
  }
  // ── P. les pages
  {
    const main = sansCommentaires(lire('src/main.jsx'));
    dit(/<BandeauCodePartenaire \/>(?:<React\.Suspense fallback=\{<FondApp \/>\}>)?<Accueil/.test(main), 'P1 le bandeau est monté sur l’accueil');
    dit(/return <>\s*(?:<NavigateurIntegre \/>\s*)?<BandeauCodePartenaire \/>\s*(?:<BandeVoirComme \/>\s*)?<React\.Suspense fallback=\{<FondApp \/>\}><App \/>/.test(main), 'P2 le bandeau est monté sur l’app');
    const b = sansCommentaires(lire('src/partenaires/BandeauCode.jsx'));
    const boutons = b.match(/<button[^>]*>/g) || [];
    const formes = boutons.map((x) => x.replace(/onClick=\{[^}]*\}\}?/, '').replace(/data-[a-z-]+=""/g, '').replace(/\s+/g, ' ').trim());
    dit(boutons.length === 2 && formes[0] === formes[1], 'P3 [Accepter] [Refuser] : deux boutons de la même forme', formes.join(' | '));
    dit(!/type="checkbox"|defaultChecked|checked=/.test(b), 'P4 aucune case pré-cochée');
    dit(/bandeauCodePartenaire\(/.test(b) && /refuserCodePartenaire\(/.test(b) && /accepterCodePartenaire\(/.test(b), 'P5 le bandeau passe par les règles (bandeau, accepter, refuser)');
    const ck = lire('public/legal/cookies.html'), cf = lire('public/legal/confidentialite.html');
    dit(/22 décembre 2026/.test(ck) && /22 décembre 2026/.test(cf), 'P6 les deux pages légales datées du 22 décembre 2026');
    dit(/<li><b>Durée<\/b> : 60 jours après ton arrivée/.test(ck) && /<b>Si tu refuses<\/b> : rien n’est gardé/.test(ck) && /rémunéré/.test(ck), 'P7 cookies.html : finalité, 60 jours, refus');
    dit(/60 jours au plus ; si tu refuses, rien n’est gardé/.test(cf) && /Rémunérer le créateur/.test(cf), 'P8 confidentialite.html : finalité, 60 jours, refus');
    const cx = sansCommentaires(lire('src/ecrans/Connexion.jsx'));
    dit(/data-code-createur=""/.test(cx) && /authSignUp\(email, pw, (?:prenom|''), [^)]*codeCreateur\)/.test(cx), 'P9 « Code créateur » à l’inscription');
    const app = sansCommentaires(lire('src/App.jsx'));
    dit(/data-code-createur-paiement=""/.test(app) && /mode === 'checkout' && CODE_CREATEUR_TAPE\.v/.test(app), 'P10 « Code créateur » au paiement, présenté au serveur avant Stripe');
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-partenaires-consentement : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
