#!/usr/bin/env node
// AUDIT : CE QU'ON ÉCRIT D'UNE OFFRE, HORS DES CARTES (1er janv. 2027)
//   node scripts/audit-offres-textes.cjs        --prouve (chaque défaut remis dans une COPIE ⇒ ROUGE)
// Les cartes et le comparatif ont leurs audits (promesses-offres, offres-detail). Ici : e-mails, parrainage, aide, boutique Chrome,
// nouveautés, kit créateur. Rien n'est recopié : la règle (plan-regle.js, plan-offres.js) dit ce que chaque texte doit dire.
//   X1 l'e-mail de fin d'essai n'annonce aucun effacement : un compte sans abonnement n'est jamais effacé (confidentialite.html), 5 langues ;
//   X2 le parrain lit le nom du jour de CHAQUE offre vendue (un filleul Elite n'est pas « Une plateforme ») ;
//   X3 la fiche de la boutique Chrome ne nomme que des offres en vente ;
//   X4 l'aide « L'abonnement » nomme ce que Starter ouvre vraiment dans l'app (e-mails, À distance) ;
//   X5 chaque fiche d'aide d'une fonction réservée dit dans quelle offre elle est, et c'est la bonne ;
//   X6 les nombres d'IA des nouveautés sont ceux d'IA_EN_LIGNE, 5 langues ;
//   X7 le kit créateur ne laisse pas croire que les numéros et la compta sont gratuits, 5 langues ;
//   X8 la description de /tarifs cite les quatre offres ; l'offre gratuite porte un seul nom par langue.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'); const { execFileSync } = require('child_process'), { pathToFileURL } = require('url');
const DEPOT = path.join(__dirname, '..'), R = process.env.AUDIT_RACINE || DEPOT, LG = ['fr', 'en', 'es', 'it', 'de'];
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8'), imp = (p) => import(pathToFileURL(path.join(R, p)).href);
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 500) : '')); };

if (process.argv.includes('--prouve')) {
  const M = [   // la n-ième doit rendre rouge Xn, et lui seul
    ['« 12 mois, puis effacées »', 'api/_lib/mail-textes-cycle.js', 'Vos données sont gardées. Revenez quand vous voulez.', 'Vos données restent 12 mois, puis sont effacées.'],
    ['Elite oublié au parrainage', 'src/parrainage/StatsParrain.jsx', "'pro', 'illimite'];\nexport const nomPlan", "'pro'];\nexport const nomPlan"],
    ['un ancien nom d’offre à la boutique', 'docs/web-store/fiche-en.md', 'Pro and Elite plans)', 'Tout VRM plan)'],
    ['l’aide oublie les e-mails de Starter', 'scripts/aide-contenu.cjs', 'tes e-mails triés, et « À distance »', 'et « À distance »'],
    ['le Stock annoncé dès Starter', 'scripts/aide-contenu.cjs', 'Le Stock est dans **Pro** et **Elite**.', 'Le Stock est dès **Starter**.'],
    ['un nombre d’IA périmé', 'src/nouveautesLangues.js', 'Elite: 300.', 'Elite: 2,000.'],
    ['le kit promet la compta sans l’offre', 'src/i18n/langues/de/vitrine.js', 'Lagernummern und Buchhaltung im Tarif Pro. Kostenlos', 'Lagernummern und Buchhaltung. Kostenlos'],
    ['/tarifs oublie Elite', 'src/i18n/langues/it/tarifs.js', ' e {nomIll} a {ill}', ''],
  ];
  let n = 0;
  for (const [i, [nom, f, a, b]] of M.entries()) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'offres-textes-'));
    for (const d of ['api/_lib', 'src/i18n', 'src/parrainage', 'docs/web-store', 'src/abonnement']) fs.cpSync(path.join(DEPOT, d), path.join(t, d), { recursive: true, filter: (x) => !/\.(png|jpg|webp)$/.test(x) });
    for (const x of ['package.json', 'scripts/aide-contenu.cjs', 'src/nouveautes.js', 'src/nouveautesLangues.js']) { fs.mkdirSync(path.dirname(path.join(t, x)), { recursive: true }); fs.copyFileSync(path.join(DEPOT, x), path.join(t, x)); }
    const s = fs.readFileSync(path.join(t, f), 'utf8'); let rouge = false;
    if (s.includes(a)) { fs.writeFileSync(path.join(t, f), s.replace(a, () => b)); try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, stdio: 'pipe' }); } catch (e) { rouge = new RegExp('❌ X' + (i + 1) + ' ').test(String(e.stdout)) && String(e.stdout).match(/❌/g).length === 1; } }
    console.log((rouge ? '✅ ' : '❌ ') + `mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : s.includes(a) ? 'vert' : 'texte visé absent'}`); if (rouge) n++; fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`${n}/${M.length} mutations attrapées`); process.exit(n === M.length ? 0 : 1);
}

(async () => {
  const P = await imp('api/_lib/plan-regle.js'), O = await imp('api/_lib/plan-offres.js'), N = O.NOMS_OFFRES;
  const val = (src, k) => [...src.matchAll(new RegExp(`["']${k.replace(/\./g, '\\.')}["']: "([^"\\n]*)"`, 'g'))].map((m) => m[1]);
  const f10 = val(lire('api/_lib/mail-textes-cycle.js'), 'f10.p2');
  dit(f10.length === 5 && f10.every((t) => !/\d/.test(t) && !/effac|erase|delet|borra|cancell|elimin|lösch/i.test(t)), 'X1 fin d’essai : aucun effacement annoncé (5 langues)', f10.join(' | '));
  const sp = lire('src/parrainage/StatsParrain.jsx'), m = /const OFFRES_NOMMEES = (\[[^\]]*\]);\nexport const nomPlan = (.*);\n/.exec(sp);
  const nomPlan = m ? new Function('tr', `const OFFRES_NOMMEES = ${m[1]}; return ${m[2]};`)((k) => k) : () => '';
  dit(O.OFFRES_VENDUES.every((p) => nomPlan(p) === 'offres.nomCourt.' + p) && nomPlan('solo') === 'parrain.offre.solo' && !/parrain\.offre\.(extension|pro)/.test(sp + lire('src/parrainage/EcranParrainage.jsx')), 'X2 parrainage : chaque offre vendue porte son nom du jour', O.OFFRES_VENDUES.map(nomPlan).join(', '));
  const fb = LG.filter((l) => /Tout VRM|\bEssentiel\b/.test(lire(`docs/web-store/fiche-${l}.md`)));
  dit(fb.length === 0, 'X3 boutique Chrome : aucun ancien nom d’offre', fb.join(', '));
  const AIDE = new Function('module', 'exports', 'require', lire('scripts/aide-contenu.cjs') + '\nreturn module.exports;')({ exports: {} }, {}, require).ARTICLES, art = (s) => AIDE.find((a) => a.slug === s);
  const st = (/\*\*Starter[\s\S]*?(?=\*\*Pro,)/.exec(art('abonnement').chapo) || [''])[0], [vin, eb] = st.split('**eBay**');
  const MOTS = { emails: /e-mails/, adistance: /À distance/ };
  const tus = Object.entries(MOTS).flatMap(([e, r]) => [[P.ECRANS_APP_EXTENSION, vin, 'Vinted'], [P.ECRANS_APP_EBAY, eb, 'eBay']].filter(([l, t]) => l.includes(e) !== r.test(t || '')).map((x) => `${e} ${x[2]}`));
  dit(tus.length === 0, 'X4 aide « L’abonnement » : Starter dit ses écrans de l’app, site par site', tus.join(', '));
  const NOTE = { numeros: 'numerosVrm', stock: 'stock', 'compta-urssaf': 'compta', 'retirer-ailleurs': 'plusieursPlateformes', 'meme-photo': 'plusieursPlateformes', 'boite-email': 'emails' };
  const fn = Object.entries(NOTE).filter(([s, f]) => { const b = art(s).blocs.find((x) => x && x.titreNote === 'Dans quelle offre ?'); return !b || (/\*\*(Starter|Pro|Elite)\*\*/.exec(b.note) || [])[1] !== N[P.OFFRE_MINIMALE[f]]; });
  dit(fn.length === 0, 'X5 aide : chaque fonction réservée nomme la première offre qui l’ouvre', fn.map((x) => x[0]).join(', '));
  const NV = [/id: 'ia-en-ligne'.*?phrase: '([^']*)'/.exec(lire('src/nouveautes.js'))[1], ...[.../'ia-en-ligne': \{([\s\S]*?)\n  \}/.exec(lire('src/nouveautesLangues.js'))[1].matchAll(/, '([^']*)'\]/g)].map((x) => x[1])];
  const at = `${O.IA_EN_LIGNE.pro.annonces},${O.IA_EN_LIGNE.illimite.annonces}`;
  dit(NV.length === 5 && NV.every((t) => (t.match(/\d[\d.,\u202f]*\d|\d/g) || []).join(',') === at), 'X6 nouveautés : les nombres d’IA sont ceux de la règle', NV.join(' | '));
  const V = {}, T = {}, A = {}; for (const l of LG) { V[l] = (await imp(`src/i18n/langues/${l}/vitrine.js`)).default; T[l] = (await imp(`src/i18n/langues/${l}/tarifs.js`)).default; A[l] = (await imp(`src/i18n/langues/${l}-accueil.js`)).default; }
  const kc = LG.flatMap((l) => ['vtr.kc.texte.court', 'vtr.kc.texte.long', 'vtr.cmp.fait.2', 'vtr.cmp.fait.3'].filter((k) => !new RegExp('\\b' + N[P.OFFRE_MINIMALE.compta] + '\\b').test(V[l][k])).map((k) => `${l} ${k}`));
  dit(kc.length === 0, 'X7 kit créateur et « un autre outil » : numéros et compta dits avec leur offre', kc.join(', '));
  const tm = LG.filter((l) => !['{nomGratuit}', '{nomExt}', '{nomPro}', '{nomIll}', '{ext}', '{pro}', '{ill}'].every((x) => T[l]['tarifs.meta'].includes(x)));
  const nom = { de: /zu Gratis|Bei Gratis/ }; const D = (await imp('src/i18n/langues/de/offresDetail.js')).default;
  const dbl = [A.de['accueil.faq.finEssai.r1'], T.de['tarifs.essai.fin.texte'], D['od.d.appVrm']].filter((t) => nom.de.test(t));
  dit(tm.length === 0 && dbl.length === 0, 'X8 /tarifs cite les quatre offres ; un seul nom pour l’offre gratuite (de)', tm.concat(dbl).join(' | '));
  process.exit(ko ? 1 : 0);
})();
