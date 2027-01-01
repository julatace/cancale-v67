#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT — LA CLÉ DE L'AUTOMATISME DANS LE JOURNAL DE L'EXTENSION (29 déc., revue automatisations n° 1)
//  Avant : `entreeJournal` ne gardait que `auto: true` ; le serveur (api/_lib/securite-compte.js, `cleAutoValide`) ne pouvait
//  rattacher AUCUN geste de l'extension à son automatisme : l'écran Automatismes disait « pas su » partout, « Aujourd'hui : … »
//  ne comptait rien, le journal filtré était vide.
//   K1 le VRAI `entreeJournal` (background.js EXÉCUTÉ, scripts/_fond-vm.cjs) garde une clé de la liste fermée, écarte une clé
//      inconnue (auto: true seul), garde `auto: true` ;
//   K2 la liste de l'extension (<journal-cles-auto>) est incluse dans la liste fermée de l'app (src/automatisations/cles.js) ;
//   K3 chaque geste automatique sûr porte SA clé à l'appel de `noterJournal` (offres, paliers, baisse par règle, favoris sautés,
//      messages après-vente, évaluation, stock, relances) ;
//   K4 le serveur (evenementsExtension, EXÉCUTÉ) rend `cleAuto` pour cette entrée ; les lecteurs qui testaient `auto === true`
//      acceptent la clé (notification des gestes faits seuls, page des offres).
//  --mutation : chaque règle réaffaiblie ⇒ ROUGE.
// ═══════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');

async function verifier(bg, clesSrc) {
  const res = []; const dit = (ok, quoi, d) => res.push({ ok: !!ok, quoi, d });
  const os = require('os'); const tmp = path.join(os.tmpdir(), `.bg-cle-auto-${process.pid}.js`); fs.writeFileSync(tmp, bg);
  let ctx; try { ({ ctx } = faireFond({ src: tmp })); } finally { try { fs.unlinkSync(tmp); } catch (_) {} }
  const e1 = ctx.entreeJournal('offre_acceptee', { a: '123456', auto: 'offres_accepter' }, 1);
  const e2 = ctx.entreeJournal('offre_acceptee', { a: '123456', auto: 'pas_une_cle' }, 1);
  const e3 = ctx.entreeJournal('offre_acceptee', { a: '123456', auto: true }, 1);
  dit(e1 && e1.auto === 'offres_accepter' && e2 && e2.auto === true && e3 && e3.auto === true, 'K1 `entreeJournal` garde la clé de la liste fermée, jamais une clé inconnue', { e1, e2, e3 });
  const m = /<journal-cles-auto>[\s\S]*?const JOURNAL_CLES_AUTO = (\[[^\]]*\]);/.exec(bg);
  const ext = m ? JSON.parse(m[1].replace(/'/g, '"')) : null;
  const CL = await import('data:text/javascript,' + encodeURIComponent(clesSrc));
  const app = CL.CLES_AUTO.map((a) => a.cle);
  dit(ext && ext.length >= 10 && ext.every((k) => app.includes(k)), 'K2 chaque clé de l’extension est dans la liste fermée de l’app', { ext, manque: ext && ext.filter((k) => !app.includes(k)) });
  const appels = [
    [/noterJournal\(uid, 'contre_offre', \{[^}]*auto: 'offres_paliers'/, 'contre-offre par paliers'],
    [/'offre_acceptee' : 'offre_refusee', \{[^}]*auto: palier \? 'offres_paliers' : 'offres_accepter'/, 'offre acceptée / refusée'],
    [/\(regle \? \{ auto: 'prix_baisse' \} : \{\}\)/, 'baisse par règle'],
    [/noterJournal\(uid, 'favori_auto_saute', \{ auto: 'favoris_messages' \}\)/, 'favori sauté'],
    [/noterJournal\(uid, 'message_acheteur', \{ x: a\.tx, auto: \(\{ vente: 'av_msg_vente', finalise: 'av_msg_finalise', relais: 'av_msg_relais' \}\)\[a\.sorte\] \|\| 'av_msg_evaluation'/, 'message après-vente'],
    [/noterJournal\(uid, 'evaluation', \{ x: a\.tx, auto: 'av_eval5' \}\)/, 'évaluation'],
    [/noterJournal\(uid, 'stock_auto', \{ a: a\.item, x: a\.tx, auto: 'stock_auto' \}\)/, 'stock'],
    [/\(mode === 'auto' \? \{ auto: 'av_relances' \} : \{\}\)/, 'relance'],
  ];
  const manque = appels.filter(([re]) => !re.test(bg)).map(([, n]) => n);
  dit(!manque.length, 'K3 chaque geste automatique sûr porte SA clé au journal', manque);
  const SC = await import(pathToFileURL(path.join(R, 'api/_lib/securite-compte.js')).href);
  const ev = SC.evenementsExtension([{ id: 'journal_vrm_123_0123456789abcdef', e: [{ t: 1767000000000, s: 'offre_acceptee', a: '123456', auto: e1 && e1.auto }] }]);
  dit(ev.length === 1 && ev[0].cleAuto === 'offres_accepter' && ev[0].auto === true, 'K4 le serveur rattache le geste à son automatisme (`cleAuto`)', ev);
  const lecteurs = /e && \(e\.auto === true \|\| typeof e\.auto === "string"\) && OFFRES_PAGE_JOURNAL/.test(bg) && /\(\(e\.auto === true \|\| typeof e\.auto === "string"\) && GESTES_AUTO_SORTES/.test(bg)
    && /!\(e\.auto === true \|\| \(typeof e\.auto === 'string' && e\.auto\)\) \|\| !SORTES_AUTO/.test(lire('api/_lib/gestes-auto-textes.js'));
  dit(lecteurs, 'K4 les lecteurs qui testaient `auto === true` acceptent la clé (gestes faits seuls, page des offres, notification)');
  return res;
}

(async () => {
  const bg = lire('vinted-sync-extension/background.js'), cles = lire('src/automatisations/cles.js');
  let rouges = 0;
  for (const r of await verifier(bg, cles)) { console.log((r.ok ? '✅ ' : '❌ ') + r.quoi); if (!r.ok) { rouges++; if (r.d) console.log('   ', JSON.stringify(r.d).slice(0, 400)); } }
  if (process.argv.includes('--mutation')) {
    const muts = [
      ['la clé jetée (avant la revue)', "else if (typeof x.auto === 'string' && JOURNAL_CLES_AUTO.includes(x.auto)) e.auto = x.auto;", 'else if (false) e.auto = x.auto;', /^K1/],
      ['une clé inconnue gardée', "else if (typeof x.auto === 'string' && JOURNAL_CLES_AUTO.includes(x.auto)) e.auto = x.auto;", "else if (typeof x.auto === 'string') e.auto = x.auto;", /^K1/],
      ['une clé prêtée hors liste', "const JOURNAL_CLES_AUTO = ['offres_accepter',", "const JOURNAL_CLES_AUTO = ['offres_inventee', 'offres_accepter',", /^K2/],
      ['la baisse sans sa clé', "(regle ? { auto: 'prix_baisse' } : {})", '(regle ? { auto: true } : {})', /^K3/],
      ['un lecteur resté à `auto === true`', '(e.auto === true || typeof e.auto === "string") && OFFRES_PAGE_JOURNAL', 'e.auto === true && OFFRES_PAGE_JOURNAL', /^K4/],
    ];
    for (const [nom, de, vers, attend] of muts) {
      if (!bg.includes(de)) { console.log(`❌ mutation « ${nom} » : texte introuvable`); rouges++; continue; }
      const r = await verifier(bg.replace(de, vers), cles);
      const rouge = r.filter((x) => !x.ok && attend.test(x.quoi));
      if (rouge.length) console.log(`✅ mutation « ${nom} » ⇒ rouge (${rouge.map((x) => x.quoi.slice(0, 2)).join(', ')})`);
      else { console.log(`❌ mutation « ${nom} » : aucun contrôle ne rougit`); rouges++; }
    }
  }
  console.log(rouges ? `\n❌ audit-journal-cle-auto : ${rouges} rouge(s)` : '\n✅ audit-journal-cle-auto : tout est vert');
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error('❌ audit-journal-cle-auto :', e && e.stack || e); process.exit(1); });
