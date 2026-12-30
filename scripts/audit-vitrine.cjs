// ════════════════════════════════════════════════════════════════════════════
// AUDIT DE LA VITRINE EN CINQ LANGUES (24 déc., props 80, 88, 90, 91, 93, 94, 95). Lecture seule.
//   V1 chaque page existe, est ce que la source donne (src/seo/vitrine.js), porte lang, canonique, hreflang ×5 + x-default ;
//   V2 les PRIX affichés sont ceux d'api/_lib/plan-offres.js (data-prix-centimes, montants rendus) — aucun « 0 € » payant ;
//   V3 l'accueil d'une autre langue DIT que l'app est en français ;
//   V4 calculateur : les nombres de la page = src/seo/fraisOfficiels.js ; eBay et Vinted pro sans barème ⇒ « — » et leur
//      phrase ; aucun barème eBay sans date ni adresse ; chaque source porte sa date ou « pas encore vérifiée » ;
//   V5 « VRM ou un autre outil ? » ne nomme aucun autre outil ;
//   V6 cas clients : liste vide ⇒ aucune page ; une entrée sans accord écrit daté est REFUSÉE ;
//   V7 vérification Google/Bing : vide ⇒ aucune balise ; une valeur ⇒ la balise, échappée ;
//   V8 compteur : caché par défaut (hidden), rempli seulement par le serveur ;
//   V9 vercel.json sert chaque adresse ; le plan du site les nomme avec leurs hreflang ;
//   V10 (30 déc., v18-pret) une adresse sans page a SA page 404 en français (public/404.html, ce que la source donne) :
//      noindex, aucun script en ligne, liens vers l'accueil, l'aide et chaque document légal, une ligne par langue ; et les
//      documents légaux répondent SANS « .html » (/legal/cgv, /legal/en/cgv) : chaque adresse courte mène à un fichier qui
//      existe ; aucune règle « tout attraper » ne cache la 404.
//   `--prouve` : chaque mutation doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const lire = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8'); } catch (_) { return null; } };
const imp = (p) => import(pathToFileURL(path.join(R, p)).href);
// Des outils du même métier (aucun ne doit apparaître sur la page de comparaison : « sans dénigrement », aucun nommé).
const AUTRES_OUTILS = /\b(vintex|bleam|kops|v-?tools|souk|dotb|vinted ?bot|resell ?hub|crosslist|vendoo|list ?perfectly)\b/i;

async function juger(mut = {}) {
  const V = await imp('src/seo/vitrine.js');
  const F = await imp('src/seo/fraisOfficiels.js');
  const P = await imp('api/_lib/plan-offres.js');
  const S = await imp('src/seo/pagesPubliques.js');
  const VM = await imp('src/seo/verificationMoteurs.js');
  const rouges = [];
  const pages = mut.pages || V.pagesVitrine();
  // V1
  for (const [f, html] of Object.entries(pages)) {
    const publie = mut.publie && mut.publie[f] != null ? mut.publie[f] : lire(f);
    if (publie !== html) rouges.push(`V1 ${f} n'est pas ce que la source donne (node scripts/seo-pages-publiques.mjs)`);
    const h = publie || '';
    const l = (/<html lang="([a-z]{2})">/.exec(h) || [])[1];
    if (!l) rouges.push(`V1 ${f} : lang`);
    if (!/<link rel="canonical" href="https:\/\/vrm\.center\/[^"]*">/.test(h)) rouges.push(`V1 ${f} : canonique`);
    if (!/cas-clients/.test(f)) for (const x of ['fr', 'en', 'es', 'it', 'de', 'x-default']) if (!h.includes(`hreflang="${x}" href="https://vrm.center/`)) rouges.push(`V1 ${f} : hreflang ${x}`);
    if (/data-compteur-public=""(?![^>]*hidden)/.test(h)) rouges.push(`V8 ${f} : compteur visible sans le serveur`);
  }
  // V2 et V3
  const prixSource = { gratuit: 0, extension: P.PRIX_EXTENSION_CENTIMES, pro: P.PRIX_PRO_CENTIMES, illimite: P.PRIX_ILLIMITE_CENTIMES };
  for (const l of V.LANGUES_ETRANGERES) {
    const h = pages[V.fichierDe(l, '/')] || '';
    for (const [cle, c] of Object.entries(prixSource)) {
      const m = new RegExp(`data-offre="${cle}" data-prix-centimes="(\\d+)"`).exec(h);
      if (!m || Number(m[1]) !== c) rouges.push(`V2 ${l} : prix de ${cle} ≠ plan-offres.js (${m && m[1]} ≠ ${c})`);
      if (c > 0 && !h.includes(V.euros(c, l))) rouges.push(`V2 ${l} : le montant ${V.euros(c, l)} n'est pas affiché`);
      const an = P.PRIX_ANNUEL_CENTIMES[cle];
      if (an && !h.includes(V.euros(an, l))) rouges.push(`V2 ${l} : le montant annuel ${V.euros(an, l)} n'est pas affiché`);
    }
    if (!/data-app-francais=""/.test(h)) rouges.push(`V3 ${l} : la page ne dit pas que l'app est en français`);
  }
  // V4
  const Fr = mut.frais || F.FRAIS_OFFICIELS;
  const E = Fr.ebay;
  if ((E.particulier || E.pro) && !(E.verifie && /^\d{4}-\d{2}-\d{2}$/.test(E.verifie.date || '') && /^https:\/\//.test(E.verifie.url || ''))) rouges.push('V4 un barème eBay sans date ni adresse de vérification');
  for (const l of V.LANGUES_VITRINE) {
    const h = pages[V.fichierDe(l, '/combien-je-touche')] || '';
    const att = (n) => (new RegExp(`${n}="([^"]*)"`).exec(h) || [])[1];
    const b = (x) => (x ? `${x.commissionPourcent}|${x.fixeCentimes}` : '');
    if (att('data-vinted-particulier') !== b(Fr.vinted.particulier) || att('data-vinted-pro') !== b(Fr.vinted.pro) || att('data-ebay-particulier') !== b(E.particulier) || att('data-ebay-pro') !== b(E.pro)) rouges.push(`V4 ${l} : les barèmes de la page ≠ fraisOfficiels.js`);
    if (!/data-pq="ebay"/.test(h) || !/data-pq="vinted-pro"/.test(h)) rouges.push(`V4 ${l} : la phrase « pas vérifiable » manque`);
    const nSources = (Fr.vinted.sources.length + E.sources.length);
    if ((h.match(/<li>[^<]*(?:<a [^>]*>[^<]*<\/a>)?[^<]* — [^<]+<\/li>/g) || []).length < nSources) rouges.push(`V4 ${l} : une source sans date ni « pas encore vérifiée »`);
  }
  const net = F.calculerNet({ site: 'ebay', compte: 'particulier', prixCentimes: 2500 });
  if (Fr === F.FRAIS_OFFICIELS && net.recu !== null) rouges.push('V4 eBay : un net calculé sans barème vérifié');
  const vint = F.calculerNet({ site: 'vinted', compte: 'particulier', prixCentimes: 2500, achatCentimes: 1000 });
  if (Fr === F.FRAIS_OFFICIELS && (vint.recu !== 2500 || vint.benefice !== 1500 || vint.acheteur !== 195)) rouges.push('V4 Vinted particulier : 25 € ⇒ 25 € reçus, 15 € de bénéfice, 1,95 € payés en plus par l’acheteur');
  // V5
  for (const l of V.LANGUES_VITRINE) if (AUTRES_OUTILS.test((pages[V.fichierDe(l, '/vrm-ou-autre-outil')] || '').replace(/<[^>]+>/g, ' '))) rouges.push(`V5 ${l} : un autre outil est nommé`);
  // V6
  const CC = await imp('src/vitrine/casClients.js');
  const liste = mut.cas || CC.CAS_CLIENTS;
  if (liste.length === 0 && Object.keys(pages).some((f) => /cas-clients/.test(f))) rouges.push('V6 une page cas client sans entrée');
  if (liste.length === 0 && fs.existsSync(path.join(R, 'public/cas-clients'))) rouges.push('V6 public/cas-clients existe sans cas client');
  try { V.pagesCasClients([{ slug: 'x-y', nom: 'X', sites: 'Vinted', periode: 'nov.', verifieLe: '2026-12-01', chiffres: [{ libelle: 'a', valeur: '1' }] }]); rouges.push('V6 une entrée sans accord écrit est acceptée'); } catch (_) {}
  for (const c of liste) if (V.casValide(c).length) rouges.push(`V6 ${c.slug} : ${V.casValide(c).join(', ')}`);
  // V7
  const idx = mut.index != null ? mut.index : lire('index.html');
  const g = VM.valeurVerification(VM.GOOGLE_SITE_VERIFICATION), bi = VM.valeurVerification(VM.BING_MSVALIDATE);
  if (!g && /google-site-verification/.test(idx)) rouges.push('V7 balise Google sans valeur');
  if (!bi && /msvalidate\.01/.test(idx)) rouges.push('V7 balise Bing sans valeur');
  if (VM.valeurVerification('abc"><script>') !== '' || VM.valeurVerification('AbC_123-xyz9') !== 'AbC_123-xyz9') rouges.push('V7 la valeur collée n’est pas filtrée');
  if (!/hreflang="en" href="https:\/\/vrm\.center\/en\/"/.test(idx)) rouges.push('V7 index.html : hreflang de l’accueil');
  // V9
  const vj = mut.vercel != null ? mut.vercel : lire('vercel.json');
  for (const re of ['/(en|es|it|de)', '/(combien-je-touche|vrm-ou-autre-outil|kit-createur)', '/(en|es|it|de)/(combien-je-touche|vrm-ou-autre-outil|kit-createur)', '/cas-clients/([a-z0-9-]+)']) if (!vj.includes(`"source": "${re}"`)) rouges.push(`V9 vercel.json ne sert pas ${re}`);
  const sm = lire('public/sitemap.xml') || '';
  for (const l of V.LANGUES_VITRINE) for (const c of V.PAGES_VITRINE) if (!sm.includes(`<loc>https://vrm.center${V.cheminDe(l, c)}</loc>`)) rouges.push(`V9 plan du site : ${V.cheminDe(l, c)}`);
  if (!/xmlns:xhtml=/.test(sm) || !sm.includes('<xhtml:link rel="alternate" hreflang="de" href="https://vrm.center/legal/de/cgv.html"/>')) rouges.push('V9 plan du site : hreflang');
  // V10
  const nf = mut.nf != null ? mut.nf : lire('public/404.html');
  if (!nf) rouges.push('V10 public/404.html absent : une adresse sans page tombe sur la page anglaise de l’hébergeur');
  else {
    if (mut.nf == null && nf !== V.page404()) rouges.push('V10 public/404.html n’est pas ce que la source donne (node scripts/seo-pages-publiques.mjs)');
    if (!/<html lang="fr">/.test(nf)) rouges.push('V10 404 : lang fr');
    if (!/<meta name="robots" content="noindex">/.test(nf)) rouges.push('V10 404 : noindex');
    if (/<script(?![^>]*\ssrc=)[^>]*>/.test(nf)) rouges.push('V10 404 : un script en ligne (refusé par la CSP)');
    for (const u of ['/', '/aide', ...V.DOCS_404.map((d) => `/legal/${d}.html`), ...V.LANGUES_ETRANGERES.map((l) => `/${l}/`)]) if (!nf.includes(`href="${u}"`)) rouges.push(`V10 404 : pas de lien vers ${u}`);
    for (const d of V.DOCS_404) if (!S.PAGES_LEGALES.includes(d)) rouges.push(`V10 404 : ${d} n’est pas un document légal`);
    if (/(src|href)="(?!\/|https:)/.test(nf)) rouges.push('V10 404 : une adresse relative (la page est servie à toute profondeur)');
  }
  let regles = [];
  try { regles = JSON.parse(vj).rewrites || []; } catch (_) { rouges.push('V10 vercel.json illisible'); }
  const mene = (chemin) => {
    for (const r of regles) {
      const re = new RegExp('^' + r.source.replace(/:(\w+)\*/g, '(.*)').replace(/:(\w+)(\([^)]*\))?/g, (m, n, g) => g || '([^/]+)') + '$');
      const m = re.exec(chemin);
      if (m) return r.destination.replace(/\$(\d)/g, (x, i) => m[Number(i)] || '');
    }
    return null;
  };
  for (const r of regles) if (/^\/(\(\.\*\)|:[a-z]+\*)$/i.test(r.source)) rouges.push(`V10 vercel.json : la règle « ${r.source} » attrape tout (la 404 ne serait jamais servie)`);
  const courts = [...S.PAGES_LEGALES.map((d) => [`/legal/${d}`, `/legal/${d}.html`]), ...S.LEGAUX_TRADUITS.flatMap((d) => V.LANGUES_ETRANGERES.map((l) => [`/legal/${l}/${d}`, `/legal/${l}/${d}.html`]))];
  for (const [court, fichier] of courts) {
    const dest = mene(court);
    if (dest !== fichier) rouges.push(`V10 ${court} ne mène pas à ${fichier} (${dest || 'aucune règle'})`);
    else if (!fs.existsSync(path.join(R, 'public' + fichier))) rouges.push(`V10 ${fichier} n’existe pas`);
  }
  for (const f of ['/legal/legal.css', '/legal/editeur.js']) if (mene(f)) rouges.push(`V10 ${f} est réécrit (il doit rester servi tel quel)`);
  void S;
  return rouges;
}

(async () => {
  const rouges = await juger();
  for (const r of rouges) console.log('✗ ' + r);
  console.log(rouges.length ? `audit-vitrine : ${rouges.length} rouge(s)` : 'audit-vitrine : vert');
  if (process.argv.includes('--prouve')) {
    const V = await imp('src/seo/vitrine.js');
    const F = await imp('src/seo/fraisOfficiels.js');
    const pages = V.pagesVitrine();
    const en = V.fichierDe('en', '/'), ct = V.fichierDe('de', '/combien-je-touche'), cmp = V.fichierDe('it', '/vrm-ou-autre-outil');
    const avec = (f, h) => ({ pages: { ...pages, [f]: h }, publie: { [f]: h } });
    const mutations = [
      ['un prix écrit à la main (0 €)', avec(en, pages[en].replace(/data-offre="pro" data-prix-centimes="\d+"/, 'data-offre="pro" data-prix-centimes="0"')), 'V2'],
      ['« l’app est en français » retiré', avec(en, pages[en].replace('data-app-francais=""', '')), 'V3'],
      ['un hreflang retiré', avec(ct, pages[ct].replace(/<link rel="alternate" hreflang="es"[^>]*>/, '')), 'V1'],
      ['un barème eBay inventé sans date', { frais: { ...F.FRAIS_OFFICIELS, ebay: { ...F.FRAIS_OFFICIELS.ebay, particulier: { commissionPourcent: 13, fixeCentimes: 30 } } } }, 'V4'],
      ['un outil concurrent nommé', avec(cmp, pages[cmp].replace('</h1>', ' Bleam</h1>')), 'V5'],
      ['un cas client sans accord', { cas: [{ slug: 'leo', nom: 'Léo', sites: 'Vinted' }] }, 'V6'],
      ['une balise Google vide', { index: lire('index.html').replace('</head>', '<meta name="google-site-verification" content="" /></head>') }, 'V7'],
      ['le compteur visible sans serveur', avec(en, pages[en].replace(/(data-compteur-public=""[^>]*) hidden>/, '$1>')), 'V8'],
      ['la page 404 absente', { nf: '' }, 'V10'],
      ['un script en ligne dans la 404', { nf: lire('public/404.html').replace('</head>', '<script>1</script></head>') }, 'V10'],
      ['la 404 sans lien vers les CGV', { nf: lire('public/404.html').replace('href="/legal/cgv.html"', 'href="/legal/cgv-x.html"') }, 'V10'],
      ['/legal/cgv sans règle', { vercel: lire('vercel.json').replace('"source": "/legal/([a-z-]+)"', '"source": "/legal-x/([a-z-]+)"') }, 'V10'],
      ['une règle qui attrape tout', { vercel: lire('vercel.json').replace('"rewrites": [', '"rewrites": [{"source": "/(.*)", "destination": "/index.html"},') }, 'V10'],
      ['une adresse non servie', { vercel: lire('vercel.json').replace('"source": "/(combien-je-touche|vrm-ou-autre-outil|kit-createur)"', '"source": "/x"') }, 'V9'],
    ];
    let ok = 0;
    for (const [nom, mut, code] of mutations) {
      const r = await juger(mut);
      const vu = r.some((x) => x.startsWith(code));
      console.log(`${vu ? '✓' : '✗'} mutation « ${nom} » ${vu ? 'attrapée' : 'PAS attrapée'} (${code})`);
      if (vu) ok++;
    }
    console.log(`--prouve : ${ok}/${mutations.length}`);
    if (ok !== mutations.length) process.exit(1);
  }
  process.exit(rouges.length ? 1 : 0);
})();
