// ── audit-exemple-complet (1er janv. 2027) — « Voir en exemple » est plein, juste et cohérent, quel que soit le jour ─────
// Exécute le VRAI jeu du visiteur (celui qu'importe src/modeExemple.js) et la VRAIE base d'exemple (src/exempleBase.js), à neuf instants
// (1er janvier 0 h 05, un lundi matin, un 31 du mois, le passage à l'heure d'été…), et la VRAIE page d'accueil dans sa source.
//   A  les deux comptes sont lus en entier : annonces, ventes, achats, porte-monnaie, messages ;
//   B  des ventes chaque jour des 7 derniers jours, plus que la semaine d'avant ; aucune date dans le futur ;
//   C  chaque vente : sa transaction, son N° (jamais deux fois), son prix d'achat = le montant du reçu, au centime ;
//   D  le porte-monnaie « en attente » = les ventes pas encore versées de CE compte ;
//   E  un bordereau PDF par vente à envoyer, retrouvé par la requête de l'app (préfixe échappé, témoin `_pdf`) ;
//   F  un colis à retirer avec son code ; une photo = un article ; aucun site fermé ;
//   G  l'offre est lue (sans elle, Argent et Statistiques se ferment) ;
//   H  l'accueil : chaque nom d'article est celui de SA photo, le mois à déclarer n'est pas écrit en dur, photos paresseuses.
'use strict';
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'); const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..'); let ko = 0;
const dit = (b, q, d) => { if (!b) ko++; console.log(`${b ? 'OK  ' : 'KO  '}${q}${!b && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 240) : ''}`); };
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const mod = (f) => import(pathToFileURL(path.join(R, f)).href);
const INSTANTS = ['2027-01-01T00:05:00+01:00', '2027-01-01T18:00:00+01:00', '2027-01-04T08:00:00+01:00', '2027-01-31T23:50:00+01:00', '2027-03-01T00:01:00+01:00', '2027-03-28T04:00:00+02:00', '2027-07-14T12:00:00+02:00', '2027-10-31T09:00:00+01:00', '2028-02-29T15:00:00+01:00'];
(async () => {
  const me = lire('src/modeExemple.js');
  const fichier = /import\('\.\/exempleComplet\.js'\)/.test(me) ? 'exempleComplet' : 'exempleDonnees';
  const M = await mod(`src/${fichier}.js`), B = await mod('src/exempleBase.js'), { prefixeLike } = await mod('src/motifLike.js');
  const { ligneDUnSiteFerme } = await mod('src/exempleDonnees.js'); const { PHOTOS_EXEMPLE } = await mod('src/exemplePhotos.js');
  const faire = M.jeuExempleComplet || M.jeuExemple;
  const pb = Object.fromEntries('ABCDEF'.split('').map((k) => [k, []]));
  const cts = (v) => Math.round(Number(String(v).replace(',', '.')) * 100);
  for (const q of INSTANTS) {
    const now = Date.parse(q), { lignes, publications } = faire(now, { origine: 'https://x' });
    const de = (id) => (lignes.find((l) => l.id === id) || {}).data || null, dire = (k, ...x) => pb[k].push([q.slice(0, 16), ...x]);
    const ordres = (u, s) => ((de(`harvest_${u}_orders_${s}`) || {}).payload || {}).my_orders || [];
    const V = [], fiches = de('main').vinted_annonce_numeros || {};
    for (const u of ['111', '222']) {
      for (const f of ['listings', 'orders_sold', 'orders_purchased', 'billing', 'inbox']) if (!de(`harvest_${u}_${f}`)) dire('A', u, f);
      let attente = 0;
      for (const v of ordres(u, 'sold')) {
        const t = ((de(`harvest_${u}_txn_${v.transaction_id}`) || {}).payload || {}).transaction, f = fiches[v.item_id];
        V.push({ u, v, t, f }); if (!t || t.status !== 450) attente += cts(v.price.amount);
        if (!t || !f) { dire('C', v.transaction_id, !!t, !!f); continue; }
        const recu = f.buyFromId && de(`email_achat_${f.buyFromId}`);
        const m = recu && /Montant payé ([\d,]+) €\nArticle ([\d,]+) €\nFrais de port ([\d,]+) €\nFrais Vinted ([\d,]+) €/.exec(recu.texte);
        if (!m || cts(m[1]) !== cts(f.buyPrice) || cts(m[2]) + cts(m[3]) + cts(m[4]) !== cts(m[1])) dire('C', v.transaction_id, f.buyPrice, m && m.slice(1));
        if (!ordres(u, 'purchased').some((a) => String(a.transaction_id) === f.buyFromId)) dire('C', 'achat absent', f.buyFromId);
      }
      const b = ((de(`harvest_${u}_billing`) || {}).payload || {}).escrow;
      if (!b || cts(b.amount) !== attente || !attente) dire('D', u, b, attente);
    }
    const nums = Object.values(fiches).map((f) => f.numero); if (new Set(nums).size !== nums.length) dire('C', 'N° en double');
    const minuit = (j) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - j); return d.getTime(); };
    const ca = (a, b) => V.filter(({ v }) => Date.parse(v.date) >= minuit(a) && Date.parse(v.date) < b).reduce((s, { v }) => s + cts(v.price.amount), 0);
    for (let j = 0; j < 7; j++) if (!ca(j, j ? minuit(j - 1) : now + 1)) dire('B', 'aucune vente il y a ' + j + ' j');
    if (ca(6, now + 1) <= ca(13, minuit(6))) dire('B', 'pas de croissance', ca(6, now + 1), ca(13, minuit(6)));
    for (const l of lignes) JSON.stringify(l.data).replace(/"(\w+)":"(\d{4}-\d\d-\d\dT[\d:.]+Z)"/g, (x, k, d) => { if (k !== 'dateLimite' && Date.parse(d) > now) dire('B', 'futur', l.id, k); });
    // E : par la base d'exemple, avec la requête EXACTE de l'app (préfixe échappé + témoin).
    const s = B.servirTable({ lignes }, { url: `/rest/v1/app_data?id=like.${prefixeLike('email_bord_')}&select=id,tx:meta->>transaction,pdf:meta->>_pdf` }), lues = JSON.parse(typeof s.body === 'string' ? s.body : JSON.stringify(s.body)) || [];
    const aEnvoyer = V.filter(({ v }) => v.transaction_user_status === 'needs_action');
    if (aEnvoyer.length < 2) dire('E', 'à envoyer', aEnvoyer.length);
    for (const { v } of aEnvoyer) { const l = lues.find((x) => String(x.tx) === String(v.transaction_id)); if (!l || l.pdf !== 'true') dire('E', v.transaction_id, l || lues.length); const o = Buffer.from(String((de(`email_bord_${v.transaction_id}`) || {}).pdfB64 || ''), 'base64').toString('latin1'); if (!/^%PDF-1\.\d[\s\S]*%%EOF$/.test(o)) dire('E', 'PDF', v.transaction_id, o.length); }
    const relais = de('panel_colis_relais') || {}; if (!Object.values(relais).some((x) => x && x.code)) dire('F', 'aucun code');
    const parPhoto = {}; for (const { v } of V) if (v.photo) (parPhoto[v.photo.url] = parPhoto[v.photo.url] || new Set()).add(v.title);
    for (const u of ['111', '222']) for (const x of [...(((de(`harvest_${u}_listings`) || {}).payload || {}).items || []), ...ordres(u, 'purchased')]) if (x.photo) (parPhoto[x.photo.url] = parPhoto[x.photo.url] || new Set()).add(x.title);
    for (const [u, t] of Object.entries(parPhoto)) if (t.size !== 1) dire('F', u, [...t]);
    // Ce que les écrans auraient déjà publié dit la même chose que les lignes : les achats au centime des reçus, les annonces au compte près.
    const P = publications || {}, pa = P.vrm_achats_stats, pv = P.vrm_vues_favoris, cents = (t) => Math.round(Number(String(t).replace(',', '.')) * 100);
    const recus = lignes.filter((l) => /^email_achat_/.test(l.id)).reduce((n, l) => n + cents(l.data.prix), 0);
    if (!pa || pa.L.reduce((n, x) => n + x[3], 0) !== recus) dire('D', 'achats publiés ≠ reçus', pa && pa.L.reduce((n, x) => n + x[3], 0), recus);
    const nEnLigne = lignes.filter((l) => /^harvest_\d+_listings$/.test(l.id)).reduce((n, l) => n + l.data.payload.items.length, 0) + (de('ebay_listings') ? de('ebay_listings').items.length : 0);
    if (!pv || pv.nAnnonces !== nEnLigne) dire('D', 'en ligne publié ≠ annonces', pv && pv.nAnnonces, nEnLigne);
    for (const l of lignes) if (ligneDUnSiteFerme(l.id)) dire('F', 'site fermé', l.id);
  }
  dit(!pb.A.length, 'A les deux comptes lus en entier', pb.A); dit(!pb.B.length, 'B des ventes chaque jour, en hausse, jamais dans le futur', pb.B);
  dit(!pb.C.length, 'C chaque vente a sa transaction, son N° unique et son prix d’achat = son reçu', pb.C); dit(!pb.D.length, 'D « en attente » = les ventes pas versées du compte', pb.D);
  dit(!pb.E.length, 'E un vrai PDF par vente à envoyer, retrouvé par la requête de l’app', pb.E); dit(!pb.F.length, 'F un code de retrait, une photo = un article, aucun site fermé', pb.F);
  let abo = null; try { abo = (await mod('src/exempleServeur.js')).abonnementExemple(); } catch (_) {}
  dit(!!abo && abo.ok && abo.acces && abo.droits && abo.droits.compta && abo.droits.stats !== false && /mode === 'abonnement'/.test(me), 'G l’offre complète est répondue (Argent, Statistiques ouverts)', abo);
  let eb = null; try { eb = (await mod('src/exempleServeur.js')).lectureEbayExemple; } catch (_) {}
  dit(!!eb && eb({ action: 'status' }).connected === true && eb({ action: 'tableau' }).ok && ['publish', 'revise', 'terminerannonce', 'repondre', 'relire', undefined].every((a) => eb({ action: a }) === null), 'G2 lire son eBay répond ; publier, baisser, arrêter, répondre restent refusés');
  // G3 (1er janv.) Favoris : la liste répond avec les personnes du jeu, chaque ligne sur une annonce du même compte ; un envoi reste refusé.
  try { const lf = (await mod('src/exempleServeur.js')).lectureFavorisExemple, J = (await mod('src/exempleComplet.js')).jeuExempleComplet(Date.now(), { origine: 'http://x' });
    const L = J.comptes.map((c) => lf(J.lignes, c.vinted_user_id, 'apercu').apercu.tous), v = lf(J.lignes, J.comptes[0].vinted_user_id, 'vue').vue;
    dit(L.every((t) => t.length >= 3 && t.every((x) => x.titre && x.prix > 0 && x.photo && x.acheteurId) && t.some((x) => x.cochable)) && v.active === false && v.jobs.length === 2, 'G3 Favoris : des personnes, leur article, leur prix ; la file au repos', L.map((t) => t.length));
    dit(me.indexOf("mode === 'favoris' && (methode === 'GET' || (corps && corps.action === 'apercu'))") > 0 && me.indexOf("mode === 'favoris'") < me.indexOf("if (methode !== 'GET' && methode !== 'HEAD') {\n    ETAT.ecritures++;\n    return refusExemple();"), 'G4 seule la lecture des favoris est répondue, tout envoi est refusé');
  } catch (e) { dit(false, 'G3 Favoris de l’exemple', String(e.message)); }
  // H : l'accueil. Le nom à l'écran contient le modèle de la photo citée à côté.
  const cle = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const H = [], f1 = lire('src/accueil/FilmVente.jsx'), f2 = lire('src/accueil/Demonstration.jsx'), f3 = lire('src/abonnement/CeQueVrmFait.jsx');
  const paires = [...[...f1.matchAll(/\['([a-z0-9-]+)', '([^']+)'/g)].map((m) => [m[1], m[2].split(' · ')[0]]), ...[...f2.matchAll(/t: '([^']+)', p: \d+, f: '([^']+)'/g)].map((m) => [m[2], m[1]]), ...[...f3.matchAll(/'([A-Z][^']+)': '([a-z0-9-]+)'/g)].map((m) => [m[2], m[1]])];
  for (const [ph, nom] of paires) if (!ph.includes(cle(nom)) || !fs.existsSync(path.join(R, 'public/exemple', ph + '-120.webp'))) H.push([ph, nom]);
  dit(paires.length >= 15 && !H.length, 'H1 chaque nom d’article de l’accueil est celui de sa photo', H.length ? H : paires.length);
  dit([f1, f2, f3].every((s) => (s.match(/<img /g) || []).length > 0 && (s.match(/<img /g) || []).length === (s.match(/<img [^\n]*loading="lazy"/g) || []).length), 'H2 des photos dans le film, la démonstration et les cartes, toutes paresseuses');
  dit(!/o3\.ill\.decembre/.test(f3) && /getMonth\(\) - 1/.test(f3), 'H3 le mois à déclarer suit le calendrier (« Décembre » n’est plus écrit en dur)');
  dit(PHOTOS_EXEMPLE.length >= 20, 'H4 les photos d’exemple sont là', PHOTOS_EXEMPLE.length);
  console.log(ko ? `\n❌ audit-exemple-complet : ${ko} rouge(s)` : '\n✅ audit-exemple-complet : vert'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
