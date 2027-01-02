#!/usr/bin/env node
// AUDIT : CE QU'ON DIT D'UN SITE HORS DE SON OFFRE (2 janv. 2027)      node scripts/audit-site-hors-offre.cjs [--prouve]
// Une offre à UN site (Starter, Pro : Vinted OU eBay) ne lit jamais « Inclus dans Elite » pour l'autre des deux : il est au choix.
//   H1 aucun site choisi ⇒ 'choix' ; H2 il a l'un ⇒ 'ensemble' avec le sien ; H3 Gratuit ⇒ 'des' (Starter) ; H4 offre pas sue, Elite,
//   propriétaire ⇒ null, rien n'est promis ; H5 Leboncoin et Vestiaire gardent leur phrase ; H6 une phrase ne se dit QUE d'un site fermé
//   par la règle des droits (`siteFermeIci`) ; H7 les 5 langues, et jamais « inclus » dans la phrase du choix.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url'), { execFileSync } = require('child_process');
const DEPOT = path.join(__dirname, '..'), R = process.env.AUDIT_RACINE || DEPOT, F = 'src/abonnement/plateformeOffre.js';
if (process.argv.includes('--prouve')) {
  const M = [['le choix redevient « inclus »', "{ cle: 'choix' }", "{ cle: 'inclus' }"], ['son site oublié', 'sien && sien !== site ?', 'false ?'], ['le Gratuit promis Elite', "if (a.plan === 'gratuit')", 'if (false)'], ['une phrase pour un site ouvert', 'if (!siteFermeIci(site, a)) return null;', "if (!a) return { cle: 'choix' };"]];
  let rate = 0;
  for (const [nom, a, b] of M) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'hors-')); fs.cpSync(path.join(DEPOT, 'src'), path.join(d, 'src'), { recursive: true }); fs.cpSync(path.join(DEPOT, 'api'), path.join(d, 'api'), { recursive: true }); fs.copyFileSync(path.join(DEPOT, 'package.json'), path.join(d, 'package.json'));
    const s = fs.readFileSync(path.join(d, F), 'utf8'); if (!s.includes(a)) { rate++; console.log('❌ mutation introuvable : ' + nom); continue; }
    fs.writeFileSync(path.join(d, F), s.replace(a, b)); let rouge = false;
    try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: d }, stdio: 'pipe' }); } catch (e) { rouge = /❌ H/.test(String(e.stdout)); }
    fs.rmSync(d, { recursive: true, force: true }); if (!rouge) rate++; console.log((rouge ? '✅ rouge : ' : '❌ PAS vu : ') + nom);
  }
  process.exit(rate ? 1 : 0);
}
(async () => {
  let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c ? '' : ' — ' + JSON.stringify(d))); };
  const { motSiteHors: mot, siteFermeIci: ferme } = await import(pathToFileURL(path.join(R, F)).href);
  const abo = (plan, site, plus) => ({ ok: true, plan, ...(site ? { plateformeSolo: { id: site } } : {}), ...plus });
  for (const p of ['extension', 'pro']) {
    let m = mot('ebay', abo(p)); dit(m && m.cle === 'choix', `H1 ${p}, aucun site choisi : eBay est au choix`, m);
    m = mot('ebay', abo(p, 'vinted')); dit(m && m.cle === 'ensemble' && m.avec === 'vinted', `H2 ${p} avec Vinted : les deux ensemble, c'est Elite`, m);
    m = mot('vinted', abo(p, 'ebay')); dit(m && m.cle === 'ensemble' && m.avec === 'ebay', `H2 ${p} avec eBay : pareil dans l'autre sens`, m);
    m = mot('leboncoin', abo(p, 'vinted')); dit(m && m.cle === 'inclus', `H5 ${p} : Leboncoin garde sa phrase`, m);
  }
  let m = mot('ebay', abo('gratuit')); dit(m === null || (m.cle === 'des' && m.offre === 'extension'), 'H3 Gratuit : la première offre vendue qui contient eBay', m);
  dit(ferme('ebay', abo('gratuit')) ? !!m : m === null, 'H3 Gratuit : une phrase si eBay est fermé', m);
  for (const [nom, a] of [['offre pas lue', null], ['réponse en erreur', { ok: false }], ['réponse sans offre', { ok: true }], ['Elite', abo('illimite')], ['propriétaire', abo('pro', 'vinted', { proprietaire: true })]]) dit(mot('ebay', a) === null, `H4 ${nom} : rien n'est promis`, mot('ebay', a));
  const faux = []; for (const p of ['gratuit', 'extension', 'pro', 'illimite']) for (const s of [null, 'vinted', 'ebay']) for (const c of ['vinted', 'ebay', 'leboncoin', 'vestiaire']) if (!!mot(c, abo(p, s)) !== ferme(c, abo(p, s))) faux.push([p, s, c]);
  dit(!faux.length, 'H6 une phrase seulement pour un site que la règle des droits ferme', faux);
  const INCLUS = /inclus|included|incluido|incluso|enthalten/i;
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = [path.join(R, 'src/i18n/langues', l + '.js'), ...fs.readdirSync(path.join(R, 'src/i18n/langues', l)).map((f) => path.join(R, 'src/i18n/langues', l, f))].map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    const v = (k) => (new RegExp('"' + k.replace(/\./g, '\\.') + '": "([^"]*)"').exec(t) || [])[1] || '';
    dit(/Vinted/.test(v('esp.offre.auChoix')) && /eBay/.test(v('esp.offre.auChoix')) && !INCLUS.test(v('esp.offre.auChoix') + v('esp.offre.auChoixCourt')) && ['{a}', '{b}', '{offre}'].every((x) => v('esp.offre.ensemble').includes(x)) && v('esp.offre.des').includes('{offre}'), `H7 ${l} : les phrases sont là, le choix ne dit jamais « inclus »`, [v('esp.offre.auChoix'), v('esp.offre.ensemble'), v('esp.offre.des')]);
  }
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ tout est vert'); process.exit(ko ? 1 : 0);
})();
