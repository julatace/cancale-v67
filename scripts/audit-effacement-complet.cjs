#!/usr/bin/env node
// (27 déc., pf-serveur) « SUPPRIMER MON COMPTE » : RIEN DE LUI NE RESTE HORS DE SES LIGNES
// ════════════════════════════════════════════════════════════════════════════
// Le VRAI `effacerCompte` (api/_lib/effacer-compte.js), avec une base bouchonnée. Avant : l'IBAN de ses gains
// (`affiliation_iban`), la file de ses e-mails, la copie de ses N°, l'historique de l'IA restaient ; et la mesure
// d'usage, promise effacée par la page de confidentialité, ne partait que pour un compte VIDE (jamais après 30 jours).
// --mutation : chaque effacement retiré ⇒ rouge.
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const RAC = process.env.AUDIT_RACINE || path.join(__dirname, '..');
process.env.SUPABASE_URL = 'https://base.test'; process.env.SUPABASE_SERVICE_KEY = 'sb_secret_test';
const A = '11111111-1111-4111-8111-111111111111', HEX = A.replace(/-/g, '');
let appels = [], panne = null;
// (31 déc.) Un Storage qui LISTE et EFFACE pour de vrai : `seaux` = { studio: Set(chemins), groupes: Set(chemins) } ; un sous-dossier est une entrée sans `id`.
const G = '33333333-3333-4333-8333-333333333333', AUTRE = '22222222-2222-4222-8222-222222222222';
let seaux = {}, dossiers = [], collant = '', refus400 = '';
function stockage(url, m, corps) {
  const liste = /\/object\/list\/(\w+)$/.exec(url), del = m === 'DELETE' && /\/object\/(\w+)$/.exec(url), b = corps ? JSON.parse(corps) : {};
  if (liste) {
    const vus = new Map();
    for (const c of seaux[liste[1]] || []) if (c.startsWith(b.prefix)) { const [t, ...s] = c.slice(b.prefix.length).split('/'); if (!vus.has(t)) vus.set(t, { name: t, id: s.length ? null : 'o-' + c }); }
    return [...vus.values()].slice(b.offset || 0, (b.offset || 0) + (b.limit || 100));
  }
  if (del) for (const c of b.prefixes) if (c !== collant) (seaux[del[1]] || new Set()).delete(c);
  return [];
}
global.fetch = async (u, o = {}) => {
  const url = decodeURIComponent(String(u)), m = o.method || 'GET';
  appels.push({ m, url, corps: o.body ? String(o.body) : '' });
  if (panne && panne.test(url) && m !== 'GET') return new Response('{}', { status: 500 });
  if (refus400 && /\/object\/list\/(studio|groupes)$/.test(url)) return new Response(refus400, { status: 400 });
  if (/\/storage\//.test(url)) return new Response(JSON.stringify(stockage(url, m, o.body)), { status: 200 });
  if (dossiers.length && /\/rpc\/vrm_annuaire_effacer$/.test(url)) return new Response(JSON.stringify({ n: 1, dossiers }), { status: 200 });
  if (/\/rpc\//.test(url)) return new Response('{}', { status: 404 });
  return new Response(m === 'GET' ? '[]' : '', { status: 200, headers: { 'content-range': '*/0' } });
};
async function jouer(fichier) {
  let ok = 0; const rouges = [];
  const dit = (c, t) => { if (c) ok++; else rouges.push(t); };
  const { effacerCompte } = await import(pathToFileURL(fichier).href + '?v=' + Math.random());
  const inv = { facturesPro: 0 };
  appels = []; panne = null;
  const r = await effacerCompte({ url: 'https://base.test', service: 'sb_secret_test', owner: A, proprio: '', inv });
  const a = (m, re) => appels.filter((x) => x.m === m && re.test(x.url));
  const iban = a('PATCH', new RegExp(`affiliation_iban\\?beneficiaire=eq\\.pr-${A}$`));
  dit(iban.length === 1 && JSON.parse(iban[0].corps).chiffre === null && JSON.parse(iban[0].corps).fin4 === null, 'son IBAN est vidé (le sien seulement)');
  dit(a('DELETE', new RegExp(`id=in\\.\\(mails_file_${HEX},mails_freq_${HEX}\\)`)).length === 1, 'la file de ses e-mails part');
  for (const t of ['numeros_gardes', 'ia_generations']) dit(a('DELETE', new RegExp(`/${t}\\?owner=eq\\.${A}$`)).length === 1, `${t} : ses lignes partent`);
  dit(a('DELETE', /vrm_usage_jour\?pseudo=eq\.[0-9a-f]{32}$/).length === 1, 'ses mesures d’usage partent');
  // (30 déc., revue onboarding) ses connexions par QR (`qrc_*` sous le neutre, rangées par `data->>uid`) partent, les siennes seulement.
  dit(a('DELETE', new RegExp(`app_data\\?owner=eq\\.00000000-0000-0000-0000-000000000000&id=like\\.qrc_\\*&data->>uid=eq\\.${A}$`)).length === 1, 'ses connexions par QR (qrc_*, data->>uid = lui) partent');
  dit(!appels.some((x) => x.m === 'DELETE' && !/owner=eq|owner=|pseudo=eq|\/users\/|\/storage\//.test(x.url)), 'aucune suppression sans propriétaire');
  dit(r.ok === true && a('DELETE', /admin\/users/).length === 1, 'tout effacé ⇒ le compte de connexion part');
  for (const [nom, re] of [['iban', /affiliation_iban/], ['file', /mails_file_/], ['usage', /vrm_usage_jour/], ['qr', /id=like\.qrc_/]]) {
    appels = []; panne = re;
    const x = await effacerCompte({ url: 'https://base.test', service: 'sb_secret_test', owner: A, proprio: '', inv });
    dit(x.ok === false && a('DELETE', /admin\/users/).length === 0, `${nom} ne s’efface pas ⇒ INCOMPLET, compte de connexion gardé (rejoué demain)`);
  }
  // (31 déc.) Ses images : tout ce qui est sous SON dossier part (nom, type, profondeur, nombre quelconques) ; rien chez un autre.
  panne = null; dossiers = [G];
  const remplir = () => { seaux = { studio: new Set([`${A}/12/a1.jpg`, `${A}/B230/b2.webp`, `${A}/essai-long-nom/c3.png`, `${A}/12/sous/d4.jpg`, `${A}/12/e5.JPEG`, `${A}/f6.avif`, ...Array.from({ length: 230 }, (_, i) => `${A}/77/p${i}.jpg`), `${AUTRE}/12/z.jpg`]),
    groupes: new Set([`${G}/photo-aaaaaaaa.jpg`, `${G}/vieux/x.png`, ...Array.from({ length: 1200 }, (_, i) => `${G}/banniere-${i}.webp`), `${AUTRE}/photo-z.jpg`]) }; };
  remplir(); appels = [];
  const s = await effacerCompte({ url: 'https://base.test', service: 'sb_secret_test', owner: A, proprio: '', inv });
  const reste = (k, d) => [...seaux[k]].filter((c) => c.startsWith(d + '/')).length;
  dit(s.ok === true && reste('studio', A) === 0, `ses photos du studio partent toutes (reste ${reste('studio', A)}, dit ${s.ok ? 'complet' : 'incomplet'})`);
  dit(s.ok === true && reste('groupes', G) === 0, `les images de son groupe partent toutes (reste ${reste('groupes', G)}, dit ${s.ok ? 'complet' : 'incomplet'})`);
  dit(reste('studio', AUTRE) === 1 && reste('groupes', AUTRE) === 1, 'celles d’un autre restent');
  remplir(); collant = `${A}/12/a1.jpg`; appels = [];
  const s2 = await effacerCompte({ url: 'https://base.test', service: 'sb_secret_test', owner: A, proprio: '', inv });
  dit(s2.ok === false && a('DELETE', /admin\/users/).length === 0, 'une photo qui ne part pas ⇒ INCOMPLET, compte de connexion gardé');
  collant = '';
  for (const [corps, attendu] of [['{"statusCode":"404","error":"Bucket not found"}', true], ['{"error":"invalid"}', false]]) {
    refus400 = corps; appels = [];
    const x = await effacerCompte({ url: 'https://base.test', service: 'sb_secret_test', owner: A, proprio: '', inv });
    dit(x.ok === attendu, attendu ? 'seau absent (pas installé) ⇒ rien à effacer, complet' : 'liste refusée pour une autre raison ⇒ INCOMPLET');
  }
  refus400 = ''; seaux = {}; dossiers = [];
  return { ok, rouges };
}
(async () => {
  const F = path.join(RAC, 'api/_lib/effacer-compte.js');
  const r = await jouer(F);
  let ko = r.rouges.length; r.rouges.forEach((x) => console.log('❌ ' + x));
  if (process.argv.includes('--mutation')) {
    const src = fs.readFileSync(F, 'utf8');
    for (const k of ['iban', 'restes', 'usage', 'connexionsQr']) {
      const mut = src.replace(new RegExp(`\\n    \\['${k}', .*`), ''), f = path.join(RAC, `api/_lib/.mut-effacer-${k}.mjs`);
      if (mut === src) { ko++; console.log(`❌ mutation ${k} : rien changé`); continue; }
      fs.writeFileSync(f, mut);
      try { const m = await jouer(f); if (m.rouges.length) r.ok++; else { ko++; console.log(`❌ mutation ${k} : reste verte`); } } finally { fs.unlinkSync(f); }
    }
  }
  console.log(`${ko ? '❌' : '✅'} audit-effacement-complet : ${r.ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
