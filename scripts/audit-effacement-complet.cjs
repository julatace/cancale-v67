#!/usr/bin/env node
// (27 déc., pf-serveur) « SUPPRIMER MON COMPTE » : RIEN DE LUI NE RESTE HORS DE SES LIGNES
// ════════════════════════════════════════════════════════════════════════════
// Le VRAI `effacerCompte` (api/_lib/effacer-compte.js), avec une base bouchonnée. Avant : l'IBAN de ses gains
// (`affiliation_iban`), la file de ses e-mails, la copie de ses N°, l'historique de l'IA restaient ; et la mesure
// d'usage, promise effacée par la page de confidentialité, ne partait que pour un compte VIDE (jamais après 30 jours).
// --mutation : chaque effacement retiré ⇒ rouge.
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const RAC = path.join(__dirname, '..');
process.env.SUPABASE_URL = 'https://base.test'; process.env.SUPABASE_SERVICE_KEY = 'sb_secret_test';
const A = '11111111-1111-4111-8111-111111111111', HEX = A.replace(/-/g, '');
let appels = [], panne = null;
global.fetch = async (u, o = {}) => {
  const url = decodeURIComponent(String(u)), m = o.method || 'GET';
  appels.push({ m, url, corps: o.body ? String(o.body) : '' });
  if (panne && panne.test(url) && m !== 'GET') return new Response('{}', { status: 500 });
  if (/\/storage\//.test(url)) return new Response('[]', { status: 200 });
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
