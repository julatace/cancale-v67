// ══════════════════════════════════════════════════════════════════════════
// AUDIT — LES PAGES PUBLIQUES VUES PAR LES MOTEURS ET LES IA (21 déc., landing-seo)
// ══════════════════════════════════════════════════════════════════════════
// Conseils de @matteocourquin appliqués à vrm.center (scratchpad conseils-design.md, partie 2 « SEO et GEO », « Prix »,
// « Mesure ») — ce que cet audit tient :
//   S1  index.html, public/sitemap.xml, public/llms.txt = ce que la source donne (scripts/seo-pages-publiques.mjs --verifier) ;
//   S2  une seule balise <title> de 50 à 60 caractères, une description de 120 à 160, canonique, image de partage qui existe ;
//   S3  données structurées : SoftwareApplication avec les TROIS offres aux montants d'api/_lib/plan-offres.js (mois et année),
//       FAQPage = les questions de la page ; aucun avis ni note ;
//   S4  /tarifs et /combien-je-declare ont LEUR tête (titre, description, canonique) — réécriture vercel.json + build ;
//   S5  titres dans les cinq langues : 45 à 60 caractères ;
//   S6  robots.txt : les liens personnels et l'API jamais indexés ; le plan du site déclaré ;
//   S7  plan du site : les pages publiques, `lastmod` = la date visible de chaque page légale (jamais inventée) ;
//   S8  la page : un seul <h1>, la FAQ de src/accueil/faq.js, la réassurance, l'année et le jour, « Comparer » ; aucun montant
//       écrit à la main dans les textes des offres ; aucune promesse fausse (« 3 clics ») ;
//   S9  la mesure des parcours : éteinte sans identifiant, jamais dans l'app, jamais sans consentement, CSP intacte ;
//   S10 la date de mise à jour : bien formée, pas dans le futur, la même partout.
// `VRM_RACINE=<arbre>` : juger un autre arbre (le code d'avant : il doit rougir).
// ══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const lire = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8'); } catch (_) { return ''; } };
let ko = 0;
const dit = (ok, quoi, detail) => { if (!ok) ko++; console.log(`${ok ? '✓' : '✗'} ${quoi}${!ok && detail ? ` — ${detail}` : ''}`); };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1').replace(/<!--[\s\S]*?-->/g, '');

(async () => {
  let S = null, PO = null, AR = null, FQ = null;
  try {
    S = await import(path.join(R, 'src/seo/pagesPubliques.js'));
    PO = await import(path.join(R, 'api/_lib/plan-offres.js'));
    AR = await import(path.join(R, 'src/accueil-reglages.js'));
    FQ = await import(path.join(R, 'src/accueil/faq.js'));
  } catch (e) { dit(false, 'S0 les modules de la page publique se chargent (src/seo/pagesPubliques.js, src/accueil/faq.js)', String(e && e.message).slice(0, 160)); }

  // ── S1 : les fichiers fabriqués sont à jour ──
  let s1 = false;
  try { execFileSync(process.execPath, [path.join(R, 'scripts/seo-pages-publiques.mjs'), '--verifier'], { env: { ...process.env, VRM_RACINE: R }, stdio: 'pipe' }); s1 = true; } catch (_) {}
  dit(s1, 'S1 index.html, sitemap.xml et llms.txt = ce que la source donne (node scripts/seo-pages-publiques.mjs)');

  // ── S2 : la tête de l'accueil ──
  const idx = lire('index.html');
  const sansCom = idx.replace(/<!--[\s\S]*?-->/g, '');
  const titres = sansCom.match(/<title>([\s\S]*?)<\/title>/g) || [];
  const titre = titres.length === 1 ? titres[0].replace(/<\/?title>/g, '') : '';
  dit(titres.length === 1 && titre.length >= 50 && titre.length <= 60, 'S2 une seule balise <title>, 50 à 60 caractères', `${titres.length} titre(s), ${titre.length} car. « ${titre} »`);
  const desc = (/<meta name="description" content="([^"]*)"/.exec(sansCom) || [])[1] || '';
  dit(desc.length >= 120 && desc.length <= 160, 'S2 description de 120 à 160 caractères', `${desc.length} car.`);
  dit(/<link rel="canonical" href="https:\/\/vrm\.center\/"/.test(sansCom), 'S2 canonique de l’accueil');
  const og = (/<meta property="og:image" content="https:\/\/vrm\.center\/([^"]+)"/.exec(sansCom) || [])[1];
  dit(!!og && fs.existsSync(path.join(R, 'public', og)) && /twitter:card" content="summary_large_image"/.test(sansCom), 'S2 image de partage (og + twitter) qui existe', og);

  // ── S3 : les données structurées ──
  const blocs = (sansCom.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || []).map((b) => { try { return JSON.parse(b.replace(/^<script[^>]*>|<\/script>$/g, '')); } catch (_) { return null; } });
  const appli = blocs.find((b) => b && b['@type'] === 'SoftwareApplication');
  const faq = blocs.find((b) => b && b['@type'] === 'FAQPage');
  const enEuros = (c) => (c / 100).toFixed(2);
  const prixOk = !!(appli && PO && Array.isArray(appli.offers) && appli.offers.length === PO.OFFRES_VENDUES.length
    && PO.OFFRES_VENDUES.every((cle, i) => {
      // (24 déc., prix-public) Le VRAI prix lu à la source, pour CHAQUE offre vendue : avant, tout ce qui n'était ni `pro` ni
      // `extension` était attendu à 0 — le contrôle validait « Illimité 0.00 » au lieu de 24,99 €. Seule `gratuit` vaut 0 ;
      // une offre payante sans prix à la source ⇒ rouge. L'année : `PRIX_ANNUEL_CENTIMES` (celle de Stripe et des CGV).
      const o = appli.offers[i];
      const c = cle === 'gratuit' ? 0 : ({ extension: PO.PRIX_EXTENSION_CENTIMES, pro: PO.PRIX_PRO_CENTIMES, illimite: PO.PRIX_ILLIMITE_CENTIMES })[cle];
      if (!Number.isInteger(c) || (cle !== 'gratuit' && !(c > 0))) return false;
      if (!o || o.price !== enEuros(c) || o.priceCurrency !== 'EUR') return false;
      if (!c) return !o.priceSpecification;
      const cAn = PO.PRIX_ANNUEL_CENTIMES && PO.PRIX_ANNUEL_CENTIMES[cle];
      const an = (o.priceSpecification || []).find((p) => p.unitCode === 'ANN');
      return Number.isInteger(cAn) && cAn > 0 && !!an && an.price === enEuros(cAn);
    }));
  dit(prixOk, 'S3 SoftwareApplication : chaque offre vendue au montant de plan-offres.js (24,99 € compris, mois et année)', appli ? JSON.stringify((appli.offers || []).map((o) => [o.name, o.price])) : 'absent');
  // S3b (24 déc.) /llms.txt dit les mêmes montants : aucune offre payante à « 0 € », l'année écrite.
  const llms = fs.existsSync(path.join(R, 'public/llms.txt')) ? lire('public/llms.txt') : '';
  const v = (c) => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')} €`;
  const llmsOk = !!PO && !!PO.PRIX_ANNUEL_CENTIMES && ['extension', 'pro', 'illimite'].every((cle) => {
    const c = cle === 'pro' ? PO.PRIX_PRO_CENTIMES : cle === 'extension' ? PO.PRIX_EXTENSION_CENTIMES : PO.PRIX_ILLIMITE_CENTIMES;
    return llms.includes(`${v(c)} par mois ou ${v(PO.PRIX_ANNUEL_CENTIMES[cle])} par an`);
  });
  dit(llmsOk, 'S3b llms.txt : chaque offre payante à son mois et à son année écrite (24,99 € compris, jamais « 0 € »)', (llms.match(/^- \*\*.*$/gm) || []).map((l) => l.slice(0, 80)).join(' | '));
  dit(blocs.length >= 2 && !/aggregateRating|"review"|"Review"/i.test(JSON.stringify(blocs)), 'S3 aucun avis, aucune note dans les données structurées');
  dit(!!(faq && FQ && Array.isArray(faq.mainEntity) && faq.mainEntity.length === FQ.FAQ_IDS.length && faq.mainEntity.every((q) => q.name && q.acceptedAnswer && q.acceptedAnswer.text.length > 20)),
    'S3 FAQPage : les questions de la page, chacune avec sa réponse', faq ? String(faq.mainEntity && faq.mainEntity.length) : 'absente');

  // ── S4 : chaque page publique a sa tête ──
  const vj = (() => { try { return JSON.parse(lire('vercel.json')); } catch (_) { return {}; } })();
  const rw = (src, dst) => (vj.rewrites || []).some((x) => x.source === src && x.destination === dst);
  dit(rw('/tarifs', '/tarifs.html') && rw('/combien-je-declare', '/combien-je-declare.html'), 'S4 vercel.json sert /tarifs et /combien-je-declare par leur propre page');
  dit(/pagesPubliques\(\)\]/.test(lire('vite.config.js')) && /writeFileSync\(join\(dossier, fichier\), pagePublique\(index, chemin\)\)/.test(lire('vite.config.js')), 'S4 le build écrit tarifs.html et combien-je-declare.html (vite.config.js)');
  if (S) {
    let okT = false, okD = false;
    try {
      const t = S.pagePublique(idx, '/tarifs'), d = S.pagePublique(idx, '/combien-je-declare');
      const T = S.tetes();
      okT = t.includes('<link rel="canonical" href="https://vrm.center/tarifs" />') && t.includes(`<title>${T['/tarifs'].titre.replace(/&/g, '&amp;')}</title>`) && !/"FAQPage"/.test(t) && /"SoftwareApplication"/.test(t);
      okD = d.includes('<link rel="canonical" href="https://vrm.center/combien-je-declare" />') && !/<script type="application\/ld\+json">/.test(d);
      for (const [k, v] of Object.entries(T)) dit(v.titre.length >= 45 && v.titre.length <= 60 && v.description.length >= 120 && v.description.length <= 160, `S4 ${k} : titre 45–60, description 120–160`, `${v.titre.length} / ${v.description.length}`);
    } catch (e) { dit(false, 'S4 pagePublique', e.message); }
    dit(okT, 'S4 tarifs.html : sa canonique, son titre (avec les montants), ses offres sans la FAQ de l’accueil');
    dit(okD, 'S4 combien-je-declare.html : sa canonique, aucune donnée structurée de l’accueil');
  }

  // ── S5 : les titres dans les cinq langues ──
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const m = /"accueil\.titrePage":\s*"([^"]+)"/.exec(lire(`src/i18n/langues/${l}-accueil.js`));
    const n = m ? m[1].length : 0;
    dit(n >= 45 && n <= 60, `S5 ${l} : titre de l’accueil 45–60 caractères`, `${n}`);
  }

  // ── S6 : robots.txt ──
  const rb = lire('public/robots.txt');
  dit(['/api/', '/f/', '/c/', '/a/', '/pa/', '/catalogue/', '/agenda/'].every((d) => rb.includes(`Disallow: ${d}\n`)) && /Sitemap: https:\/\/vrm\.center\/sitemap\.xml/.test(rb) && /^Allow: \/$/m.test(rb),
    'S6 robots.txt : liens personnels et API jamais indexés, plan du site déclaré');

  // ── S7 : le plan du site ──
  const sm = lire('public/sitemap.xml');
  dit(['/', '/tarifs', '/combien-je-declare', '/confiance', '/nouveautes', '/aide', '/legal/cgv.html'].every((p) => sm.includes(`<loc>https://vrm.center${p}</loc>`)), 'S7 le plan du site a les pages publiques');
  if (S) {
    const cgvDate = S.dateVisible(lire('public/legal/cgv.html'));
    dit(!!cgvDate && sm.includes(`<loc>https://vrm.center/legal/cgv.html</loc><lastmod>${cgvDate}</lastmod>`) && S.dateVisible('Dernière mise à jour : 1er mars 2026') === '2026-03-01' && S.dateVisible('rien') === null,
      'S7 lastmod d’une page légale = SA date visible (sinon rien)', cgvDate);
  }
  dit(fs.existsSync(path.join(R, 'public/llms.txt')) && /^# VRM\n/.test(lire('public/llms.txt')), 'S7 /llms.txt existe (résumé pour les IA)');
  // (24 déc., prix-public) Chaque offre PAYANTE dit dans llms.txt son prix lu à la source (mois et année), jamais « (0 €) ».
  if (PO) {
    const llms = fs.existsSync(path.join(R, 'public/llms.txt')) ? lire('public/llms.txt') : '';
    const vir = (c) => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')} €`;
    const payantes = { extension: PO.PRIX_EXTENSION_CENTIMES, pro: PO.PRIX_PRO_CENTIMES, illimite: PO.PRIX_ILLIMITE_CENTIMES };
    const lignes = llms.split('\n').filter((l) => /^- \*\*/.test(l));
    const fautes = PO.OFFRES_VENDUES.filter((cle) => cle !== 'gratuit').filter((cle, _i) => {
      const c = payantes[cle]; const cAn = PO.PRIX_ANNUEL_CENTIMES && PO.PRIX_ANNUEL_CENTIMES[cle];
      const l = lignes[PO.OFFRES_VENDUES.indexOf(cle)] || '';
      return !(c > 0 && cAn > 0 && l.includes(`(${vir(c)} par mois ou ${vir(cAn)} par an)`) && !/\(0 €\)/.test(l));
    });
    dit(lignes.length === PO.OFFRES_VENDUES.length && !fautes.length, 'S7 llms.txt : chaque offre payante à son prix de plan-offres.js (24,99 € compris), jamais « (0 €) »', fautes.join(', ') || String(lignes.length));
  }

  // ── S8 : la page ──
  const acc = sansCommentaires(lire('src/Accueil.jsx'));
  dit((acc.match(/<h1[\s>]/g) || []).length === 1, 'S8 un seul <h1> sur l’accueil');
  dit(/FAQ_IDS\.map/.test(acc) && /reponsesFaq\(id, tr, prixTexte\)/.test(acc), 'S8 la FAQ de la page = src/accueil/faq.js (la même que les données structurées)');
  dit(/<CartesOffres /.test(acc) && /<ComparatifOffres /.test(acc) && /data-rassure=""/.test(lire('src/abonnement/CartesOffres.jsx')) && /data-prix-an=/.test(lire('src/abonnement/CartesOffres.jsx')), 'S8 les cartes d’offres communes : réassurance, année, tableau « Comparer »');
  if (AR && PO) {
    const jour = Number(String(AR.PRIX_PRO_JOUR).replace(',', '.'));
    dit(jour * 365 >= (PO.PRIX_PRO_CENTIMES * 12) / 100 && jour * 365 - (PO.PRIX_PRO_CENTIMES * 12) / 100 < 3.65 + 1e-9, 'S8 le prix par jour n’est jamais plus bas que le vrai (arrondi au centime supérieur)', AR.PRIX_PRO_JOUR);
  }
  const frA = lire('src/i18n/langues/fr-accueil.js'), frT = lire('src/i18n/langues/fr/tarifs.js');
  const cles = (src, re) => [...src.matchAll(re)].map((m) => m[0]).join('\n');
  const textesOffres = cles(frA, /"accueil\.(faq\.(prix|gratuit|sites)|offres\.(an|jour)|rassure)[^"]*":\s*(\{[^}]*\}|"[^"]*")/g) + '\n' + cles(frT, /"tarifs\.(titrePage|chapo|meta)":\s*"[^"]*"/g);
  dit(textesOffres.length > 200 && !/\d+(,\d\d)?\s?€|€\s?\d/.test(textesOffres.replace(/\(0 €\)/g, '')), 'S8 aucun montant écrit à la main dans les textes des offres (ils viennent de plan-offres.js)', (textesOffres.match(/\d+(,\d\d)?\s?€/g) || []).join(' '));
  dit(!/3 clics|trois clics/i.test(frA + frT), 'S8 aucune promesse fausse : la résiliation n’est pas « en 3 clics » (Paramètres → Mon compte → Mon abonnement → Résilier)');

  // ── S9 : la mesure des parcours ──
  const reg = lire('src/accueil-reglages.js'), mp = sansCommentaires(lire('src/accueil/mesureParcours.js'));
  const eteinte = /export const MESURE_CLARITY_ID = null;/.test(reg) && /export const MESURE_POSTHOG_CLE = null;/.test(reg);
  const csp = JSON.stringify(vj.headers || []);
  dit(eteinte ? !/clarity\.ms|posthog/i.test(csp) : /clarity\.ms|posthog/i.test(csp), 'S9 la CSP suit l’interrupteur (éteinte ⇒ aucun hôte de mesure autorisé)');
  dit(/const PAGES_PUBLIQUES = \/\^\\\/\(tarifs\\\/\?\)\?\$\/;/.test(mp) && /choixMesure\(\) !== 'oui'/.test(mp) && /!pagePubliqueMesurable\(\)/.test(mp), 'S9 jamais sans consentement, seulement sur / et /tarifs');
  dit(/mesureParcoursPrevue\(\) && <React\.Suspense/.test(acc) && /lazySur\(\(\) => import\('\.\/accueil\/ConsentementMesure\.jsx'\)\)/.test(acc) && /\|\| mesureChargee\(\)\) return;/.test(acc), 'S9 le bandeau n’est demandé que si une mesure est prévue ; entrer dans l’app = un vrai chargement quand elle tourne');
  const app = ['src/App.jsx', 'src/main.jsx'].map(lire).join('\n') + fs.readdirSync(path.join(R, 'src/ecrans')).map((f) => lire('src/ecrans/' + f)).join('\n');
  dit(!/mesureParcours|ConsentementMesure|clarity\.ms|posthog/i.test(app), 'S9 jamais dans l’app (App.jsx, main.jsx, écrans)');

  // ── S10 : la date de mise à jour ──
  const d = AR && AR.ACCUEIL_MIS_A_JOUR;
  dit(/^\d{4}-\d{2}-\d{2}$/.test(d || '') && new Date(d + 'T00:00:00Z').getTime() <= Date.now() && appli && appli.dateModified === d && /data-mis-a-jour=\{ACCUEIL_MIS_A_JOUR\}/.test(acc),
    'S10 la date de mise à jour : bien formée, pas dans le futur, la même dans la page et les données structurées', d);

  console.log(ko ? `\n❌ ${ko} contrôle(s) en échec` : '\n✅ pages publiques (SEO, GEO, offres, mesure) : tout est vert');
  process.exit(ko ? 1 : 0);
})();
