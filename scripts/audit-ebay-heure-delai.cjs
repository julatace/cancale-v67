// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : eBAY — LA MISE EN LIGNE À LA BONNE HEURE ET LE DÉLAI D'ENVOI (9 déc., lot ebay-heure-delai)
//         node scripts/audit-ebay-heure-delai.cjs                 (règles + route + écrans + mutations)
//         node scripts/audit-ebay-heure-delai.cjs --sans-mutations
// ═══════════════════════════════════════════════════════════════════════════
// Julien veut « le meilleur outil eBay ». Deux fonctions :
//   H. ses HEURES DE VENTE eBay (src/ebay/meilleureHeure.js) : des faits comptés à l'heure de Paris, par
//      n° de commande ; moins de 20 ventes ⇒ rien n'est proposé ; égalité en tête ⇒ aucune « meilleure » ;
//      le prochain instant à cette heure (≥ 20 min, le meilleur jour) — jamais deviné ;
//   P. « Programmer à la meilleure heure » passe par la route EXISTANTE `publish` avec `scheduleTime`
//      (<ScheduleTime> dans AddFixedPriceItem), heure validée, N°/état/UUID/frais exigés, frais revérifiés ;
//      sans `scheduleTime` le XML ne change pas ; c'est SON choix, décoché par défaut ;
//   D. le DÉLAI D'ENVOI : le temps qui reste jusqu'à la date LUE (`shipByDate`, règle `colisEbay`), « — »
//      sans date lue (jamais une estimation), tri par urgence par la règle propriétaire, montré dans Colis /
//      À envoyer et le tableau eBay SANS seconde lecture de la date.
// Tout est INVENTÉ ici (commandes, réponses d'eBay) ; aucun réseau, aucune base réelle.
// Mutations (copie de l'arbre mutée, l'audit relancé DEPUIS elle, doit être ROUGE) :
//   seuil · egalite · utc · estime · route · defaut · double
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
let ko = 0, n = 0;
const dit = (c, m, d) => { n++; if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — exécuté', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ').slice(0, 300)); } };
const imp = (rel) => import('file://' + path.join(RACINE, rel));
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };
// Les commentaires retirés (JSX `{/* … */}`, lignes `//`, fins de ligne ` // …`, blocs `/* … */` en début de ligne) :
// un `/*` dans une chaîne (« image/* ») ne doit pas avaler le fichier.
const sansCommentaires = (s) => String(s).replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/^\s*\/\*[\s\S]*?\*\//gm, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/\s.*$/gm, '');
const J = 86400000, H = 3600000;

// Une commande eBay inventée, vendue à l'instant `quand` (ISO).
const cmd = (id, quand, o = {}) => ({ orderId: id, creationDate: quand, orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED',
  cancelStatus: { cancelState: 'NONE_REQUESTED' }, lineItems: [{ title: 'Article inventé', sku: 'VRM-1', legacyItemId: '1' }], ...o });
// n ventes à l'heure de Paris `h` (hiver : UTC+1), réparties sur des jours de décembre 2026.
const ventesA = (pre, h, n, jour0 = 1) => Array.from({ length: n }, (_, i) => cmd(`${pre}-${i}`, new Date(Date.UTC(2026, 11, jour0 + i, h - 1, 15)).toISOString()));

// ── H. LES HEURES DE VENTE ─────────────────────────────────────────────────
async function sectionH() {
  const m = await imp('src/ebay/meilleureHeure.js');
  dit(m.heuresDeVente(null) === null && m.heuresDeVente(undefined) === null, 'H1 commandes illisibles ⇒ null (« pas su »), jamais une analyse vide');
  // 19 ventes, toutes à 20 h : pas assez ⇒ rien proposé.
  const a19 = m.heuresDeVente(ventesA('a', 20, 19));
  dit(a19 && a19.n === 19 && a19.assez === false && a19.meilleureHeure === null && m.prochaineMeilleureHeure(a19, Date.parse('2026-12-09T10:00:00Z')) === null,
    'H2 19 ventes (moins de 20) : dit « pas assez », aucune heure proposée', JSON.stringify(a19 && { n: a19.n, assez: a19.assez, mh: a19.meilleureHeure }));
  // 12 ventes à 20 h (Paris) + 8 à 9 h = 20 : 20 h est seule en tête.
  const L = [...ventesA('b', 20, 12), ...ventesA('c', 9, 8, 13)];
  const a = m.heuresDeVente(L);
  dit(a && a.n === 20 && a.assez && a.meilleureHeure && a.meilleureHeure.heure === 20 && a.meilleureHeure.n === 12 && a.parHeure[20] === 12 && a.parHeure[9] === 8 && a.parHeure[19] === 0,
    'H3 20 ventes : comptées à l\'HEURE DE PARIS (19:15 UTC en décembre = 20 h), 20 h seule en tête avec son nombre', JSON.stringify(a && { mh: a.meilleureHeure, h19: a.parHeure[19], h20: a.parHeure[20] }));
  // Heure d'été : 18:30 UTC le 15 juillet = 20 h 30 à Paris.
  const ete = m.heureJourParis(Date.parse('2026-07-15T18:30:00Z'));
  dit(ete && ete.heure === 20 && ete.jour === 3, 'H4 heure d\'été : 18:30 UTC le 15 juillet = 20 h, un mercredi, à Paris', JSON.stringify(ete));
  // Une commande relue deux fois compte une fois ; annulée et jamais payée n'entrent pas.
  const b = m.heuresDeVente([...L, { ...L[0] }, cmd('x1', L[0].creationDate, { cancelStatus: { cancelState: 'CANCELED' } }), cmd('x2', L[0].creationDate, { orderPaymentStatus: 'PENDING' }), cmd('x3', 'pas une date')]);
  dit(b && b.n === 20 && b.sansDate === 1, 'H5 par n° de commande (doublon compté une fois) ; annulée, impayée et date illisible écartées (la dernière dite à part)', JSON.stringify(b && { n: b.n, sansDate: b.sansDate }));
  // Égalité en tête : aucune « meilleure » (jamais un départage inventé).
  const eg = m.heuresDeVente([...ventesA('d', 20, 10), ...ventesA('e', 9, 10, 13)]);
  dit(eg && eg.assez && eg.meilleureHeure === null && m.prochaineMeilleureHeure(eg, Date.parse('2026-12-09T10:00:00Z')) === null && eg.heures.length === 2,
    'H6 deux heures à égalité (10 et 10) : aucune meilleure heure, rien proposé, les deux faits restent', JSON.stringify(eg && { mh: eg.meilleureHeure, heures: eg.heures }));
  // Le prochain instant : meilleur jour seul en tête.
  // 12 ventes le mardi à 20 h, 8 un autre jour à 9 h (mardi 1er, 8, 15, 22, 29 déc. 2026).
  const mardis = [1, 8, 15, 22, 29].flatMap((d, k) => [0, 1, 2].map((i) => cmd(`m${d}-${i}`, new Date(Date.UTC(2026, 11, d, 19, 5 + i)).toISOString()))).slice(0, 12);
  const autres = Array.from({ length: 8 }, (_, i) => cmd('z' + i, new Date(Date.UTC(2026, 11, 3 + (i % 2), 8, i)).toISOString()));   // jeudi 3, vendredi 4
  const am = m.heuresDeVente([...mardis, ...autres]);
  const maint = Date.parse('2026-12-09T10:00:00Z');   // mercredi 9 déc., 11 h à Paris
  const p = m.prochaineMeilleureHeure(am, maint);
  dit(am && am.meilleurJour && am.meilleurJour.jour === 2 && p && p.iso === '2026-12-15T19:00:00.000Z',
    'H7 meilleur jour mardi, meilleure heure 20 h ⇒ le prochain mardi 15 déc. à 20 h de Paris (19:00 UTC)', JSON.stringify({ jour: am && am.meilleurJour, p }));
  // Moins de 20 min avant l'heure : le créneau suivant.
  const p2 = m.prochaineMeilleureHeure(a, Date.parse('2026-12-09T18:45:00Z'));   // 19 h 45 à Paris, meilleure heure 20 h, pas de meilleur jour seul
  dit(p2 && p2.iso === '2026-12-10T19:00:00.000Z', 'H8 à 19 h 45 pour 20 h : moins de 20 min ⇒ le lendemain à 20 h (jamais programmé à moins de 20 min)', JSON.stringify(p2));
  const p3 = m.prochaineMeilleureHeure(a, Date.parse('2026-12-09T18:30:00Z'));
  dit(p3 && p3.iso === '2026-12-09T19:00:00.000Z' && p3.ms - Date.parse('2026-12-09T18:30:00Z') >= 20 * 60000, 'H9 à 19 h 30 pour 20 h : ce soir même (30 min ≥ 20)', JSON.stringify(p3));
  // Par compte : les commandes d'un autre compte eBay n'entrent pas.
  const c = m.commandesDuCompte([{ orderId: 1, _compte: 'principal' }, { orderId: 2, _compte: 'b' }, { orderId: 3 }], 'principal');
  dit(Array.isArray(c) && c.length === 2 && m.commandesDuCompte(null, 'principal') === null, 'H10 les heures d\'UN compte eBay (celui où l\'annonce part) ; illisible ⇒ null');
}

// ── D. LE DÉLAI D'ENVOI ────────────────────────────────────────────────────
async function sectionD() {
  const ex = await imp('api/_lib/ebay-a-expedier.js');
  const t0 = Date.parse('2026-12-09T10:00:00Z');
  const trF = (k, v) => k + (v ? ':' + JSON.stringify(v) : '');
  dit(ex.delaiEnvoiEbay(null, t0) === null && ex.texteDelaiEbay(null, trF) === '—', 'D1 aucune date lue ⇒ null, et l\'écran écrit « — »');
  const d1 = ex.delaiEnvoiEbay(t0 + J + 4 * H + 59 * 60000 + 30000, t0);
  dit(d1 && !d1.passe && d1.j === 1 && d1.h === 4 && d1.m === 59 && ex.texteDelaiEbay(d1, trF) === 'ebd.reste.j:{"j":1,"h":4}', 'D2 1 j 4 h 59 min 30 s ⇒ « Reste 1 j 4 h » (arrondi bas, jamais plus qu\'il ne reste)', JSON.stringify(d1));
  const d2 = ex.delaiEnvoiEbay(t0 + 3 * H + 7 * 60000, t0);
  dit(d2 && ex.texteDelaiEbay(d2, trF) === 'ebd.reste.h:{"h":3,"m":7}', 'D3 3 h 7 min ⇒ « Reste 3 h 7 min »', JSON.stringify(d2));
  const d3 = ex.delaiEnvoiEbay(t0 - 1, t0);
  dit(d3 && d3.passe && ex.texteDelaiEbay(d3, trF) === 'ebd.passe', 'D4 date passée ⇒ « Date limite eBay passée » (un fait, sans reproche)');
  // La règle propriétaire : la limite vient de `shipByDate` SEULEMENT ; sans elle, rien d'estimé.
  const aPoster = (id, ship) => ({ orderId: id, creationDate: '2026-12-08T10:00:00Z', orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' },
    fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO' }], lineItems: [{ title: 'Article ' + id, sku: 'VRM-' + id.length, ...(ship ? { lineItemFulfillmentInstructions: { shipByDate: ship } } : {}) }] });
  const c = ex.colisEbay([aPoster('sans', null), aPoster('loin', '2026-12-14T22:59:00Z'), aPoster('proche', '2026-12-10T15:00:00Z'), aPoster('passe', '2026-12-09T08:00:00Z')], t0);
  const ordre = c && c.aPoster.map((x) => x.orderId).join(',');
  dit(ordre === 'passe,proche,loin,sans', 'D5 tri par URGENCE dans la règle `colisEbay` : la date lue la plus proche d\'abord, sans date à la fin', ordre);
  const sans = c && c.aPoster.find((x) => x.orderId === 'sans');
  dit(sans && sans.limite === null && ex.delaiEnvoiEbay(sans.limite, t0) === null, 'D6 sans `shipByDate` : limite null (la date de vente n\'en fabrique aucune)', JSON.stringify(sans && sans.limite));
  // Les écrans lisent LA règle (un propriétaire, §11) : aucune seconde lecture de `shipByDate` dans src/.
  const fichiers = ['src/ebay/EspaceEbay.jsx', 'src/ecrans/Comptabilite.jsx', 'src/natif/ecrans/Ventes.jsx', 'src/ventes/modeleVentes.js'];
  const relit = fichiers.filter((f) => /shipByDate/.test(sansCommentaires(lire(f))));
  dit(!relit.length, 'D7 aucun écran ne relit `shipByDate` lui-même (la date vient de `colisEbay`)', relit.join(','));
  const esp = sansCommentaires(lire('src/ebay/EspaceEbay.jsx'));
  dit(/delaiEnvoiEbay\(x\.limite/.test(esp) && /<DelaiEnvoiEbay colis=\{colis\}/.test(esp) && !/colis[^;\n]*\.sort\(/.test(esp.slice(esp.indexOf('function DelaiEnvoiEbay'), esp.indexOf('function HeuresVenteEbay'))),
    'D8 tableau eBay : le délai de chaque commande à poster, dans l\'ordre de la règle (aucun second tri)');
  const app = sansCommentaires(lire('src/App.jsx'));
  dit(/colis=\{colis\?colis\.aPoster:null\}/.test(app) && /commandes=\{cmd\}/.test(app), 'D9 l\'app passe au tableau les colis de `colisEbay` et les commandes du compte');
  const compta = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  dit(/delaiEnvoiEbay\(x\.limite, Date\.now\(\)\)/.test(compta) && /texteDelaiEbay\(d, tr\)/.test(compta), 'D10 Colis / À envoyer : la rangée eBay porte le délai de la règle (`x.limite`)');
  const vt = sansCommentaires(lire('src/natif/ecrans/Ventes.jsx'));
  dit(/data-vt-delai-ebay/.test(vt) && /data-vn-delai-ebay/.test(vt) && /r\.delai\.lu \? r\.delai\.texte : null/.test(vt), 'D11 la rangée, la colonne et la fiche disent le délai ; pas lue ⇒ « — » (valeur vide de la fiche)');
  const mv = sansCommentaires(lire('src/ventes/modeleVentes.js'));
  dit(/delai: f\.delai && typeof f\.delai\.texte === 'string'/.test(mv), 'D12 la rangée « À envoyer » garde le délai fourni par l\'écran (aucun calcul dans le modèle)');
  // Aucune carte de reproche : pas d'ambre / d'avertissement attaché au délai.
  const bloc = esp.slice(esp.indexOf('function DelaiEnvoiEbay'), esp.indexOf('function HeuresVenteEbay'));
  dit(bloc && !/geste|warn|ambre|retard/i.test(bloc.replace(/gris=/g, '')), 'D13 le délai se dit en gris, sans ton de reproche (ni « retard », ni ambre)');
}

// ── P. LA ROUTE `publish` AVEC `scheduleTime` ──────────────────────────────
async function sectionP() {
  const PROPRIO = '11111111-1111-1111-1111-111111111111';
  process.env.VRM_OWNER_UID = PROPRIO; process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
  const envois = []; let fraisTotal = '0.55';
  global.fetch = async (url, opts = {}) => {
    const u = decodeURIComponent(String(url)); const h = opts.headers || {};
    if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: PROPRIO, email: 'p@exemple.test' }), { status: 200 });
    if (u.includes('identity/v1/oauth2/token')) return new Response(JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_in: 7200 }), { status: 200 });
    if (u.includes('/rest/v1/app_data')) { if (/select=owner/.test(u)) return new Response('{"message":"column app_data.owner does not exist"}', { status: 400 }); if (opts.method === 'POST' || opts.method === 'PATCH') return new Response('', { status: 201 }); if (/ebay_tokens/.test(u)) return new Response(JSON.stringify([{ refresh_token: 'RT' }]), { status: 200 }); return new Response('[]', { status: 200 }); }
    // (22 déc., train ext 11) `vrm_acces` rend sa VRAIE forme (migration 027 : un objet { obligatoire, proprietaire, acces, lecture }), pas `true` :
    // depuis les offres finales, un accès qui n'a pas cette forme vaut « pas su » (503) — la production rend l'objet.
    if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('/rest/v1/rpc/vrm_acces_')) return new Response(JSON.stringify({ obligatoire: false, proprietaire: false, acces: true, lecture: true }), { status: 200 });
    if (u.includes('/rest/v1/rpc/')) return new Response('true', { status: 200 });
    if (u.includes('/ws/api.dll')) { const appel = h['X-EBAY-API-CALL-NAME'] || ''; envois.push({ appel, corps: String(opts.body || '') });
      if (appel === 'VerifyAddFixedPriceItem') return new Response(fraisTotal == null ? '<?xml version="1.0"?><r xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></r>' : `<?xml version="1.0"?><r xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><Fees><Fee><Name>ListingFee</Name><Fee currencyID="EUR">${fraisTotal}</Fee></Fee><Fee><Name>SchedulingFee</Name><Fee currencyID="EUR">0.20</Fee></Fee></Fees></r>`, { status: 200 });
      if (appel === 'AddFixedPriceItem') return new Response('<?xml version="1.0"?><r xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ItemID>110000000777</ItemID><StartTime>' + (/<ScheduleTime>([^<]+)</.exec(String(opts.body || '')) || [])[1] + '</StartTime><EndTime>2027-01-15T19:00:00.000Z</EndTime></r>', { status: 200 });
      return new Response('<?xml version="1.0"?><r xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></r>', { status: 200 }); }
    return new Response('{}', { status: 200 });
  };
  const mod = await imp('api/ebay.js');
  const faireRes = () => { const r = { code: null, corps: null }; r.status = (c) => { r.code = c; return r; }; r.json = (o2) => { r.corps = o2; return r; }; r.end = () => r; r.setHeader = () => r; return r; };
  const appel = async (body) => { const res = faireRes(); await mod.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc.sig' }, body }, res); return res; };
  const item = { title: 'Article inventé bleu', categoryId: '15709', price: '80', quantity: '1', conditionId: '3000', photos: ['https://x.test/1.jpg'], aspects: { Marque: 'Marque' }, ebayGere: true, numero: '41' };
  const quand = new Date(Math.ceil((Date.now() + 2 * H) / H) * H).toISOString();
  const UUID = 'A'.repeat(32);
  const adds = () => envois.filter((e) => e.appel === 'AddFixedPriceItem');
  // P1 programmée : <ScheduleTime> dans l'ajout, frais revérifiés avant, l'heure d'eBay rendue.
  envois.length = 0;
  const r1 = await appel({ action: 'publish', confirme: true, item, scheduleTime: quand, uuid: UUID, fraisVus: 0.55 });
  const a1 = adds()[0];
  const verifAvant = envois.findIndex((e) => e.appel === 'VerifyAddFixedPriceItem') >= 0 && envois.findIndex((e) => e.appel === 'VerifyAddFixedPriceItem') < envois.findIndex((e) => e.appel === 'AddFixedPriceItem');
  dit(r1.code === 200 && r1.corps && r1.corps.ok && a1 && a1.corps.includes(`<ScheduleTime>${quand}</ScheduleTime>`) && a1.corps.includes(`<UUID>${UUID}</UUID>`) && verifAvant && r1.corps.debut === quand && r1.corps.demande === quand,
    'P1 la route `publish` avec `scheduleTime` : <ScheduleTime> et <UUID> dans AddFixedPriceItem, frais revérifiés AVANT, heure d\'eBay rendue', `HTTP ${r1.code} ${JSON.stringify(r1.corps).slice(0, 160)}`);
  // P2 sans `scheduleTime` : rien ne change (aucune balise, aucune vérification en plus).
  envois.length = 0;
  const r2 = await appel({ action: 'publish', confirme: true, item });
  dit(r2.code === 200 && adds().length === 1 && !adds()[0].corps.includes('<ScheduleTime>') && !envois.some((e) => e.appel === 'VerifyAddFixedPriceItem'), 'P2 sans `scheduleTime` : publiée tout de suite, XML d\'avant (aucune <ScheduleTime>)', `HTTP ${r2.code}`);
  // P3 heure refusée (passée, à 5 min, à 4 semaines) : 400, rien n'est envoyé à eBay.
  for (const [nom, t] of [['passée', new Date(Date.now() - H).toISOString()], ['à 5 min', new Date(Date.now() + 5 * 60000).toISOString()], ['à 4 semaines', new Date(Date.now() + 28 * J).toISOString()], ['pas ISO', 'mardi 20h']]) {
    envois.length = 0;
    const r = await appel({ action: 'publish', confirme: true, item, scheduleTime: t, uuid: UUID, fraisVus: 0.55 });
    dit(r.code === 400 && !envois.some((e) => /AddFixedPriceItem/.test(e.appel)), `P3 heure ${nom} : refusée, rien envoyé à eBay`, `HTTP ${r.code}`);
  }
  // P4 gardes de `programmer` : sans N°, sans UUID, sans frais vus ⇒ 400 avant eBay.
  for (const [nom, b] of [['sans N°', { item: { ...item, numero: '' }, uuid: UUID, fraisVus: 0.55 }], ['sans UUID', { item, fraisVus: 0.55 }], ['sans frais vus', { item, uuid: UUID }], ['sans état', { item: { ...item, conditionId: '' }, uuid: UUID, fraisVus: 0.55 }]]) {
    envois.length = 0;
    const r = await appel({ action: 'publish', confirme: true, scheduleTime: quand, ...b });
    dit(r.code === 400 && !adds().length, `P4 programmée ${nom} : refusée avant l'ajout`, `HTTP ${r.code} ${r.corps && r.corps.reason}`);
  }
  // P5 frais plus chers que vus, ou pas annoncés : rien n'est ajouté.
  envois.length = 0; fraisTotal = '0.95';
  const r5 = await appel({ action: 'publish', confirme: true, item, scheduleTime: quand, uuid: UUID, fraisVus: 0.55 });
  dit(r5.code === 409 && !adds().length, 'P5 frais plus chers que ceux qu\'il a vus : 409, rien ajouté', `HTTP ${r5.code}`);
  envois.length = 0; fraisTotal = null;
  const r6 = await appel({ action: 'publish', confirme: true, item, scheduleTime: quand, uuid: UUID, fraisVus: 0.55 });
  dit(r6.code === 502 && !adds().length, 'P6 frais pas annoncés par eBay : rien ajouté (jamais « 0 »)', `HTTP ${r6.code}`);
  fraisTotal = '0.55';
  // P7 sans confirmation : rien (la garde P12 de publish reste).
  envois.length = 0;
  const r7 = await appel({ action: 'publish', item, scheduleTime: quand, uuid: UUID, fraisVus: 0.55 });
  dit(r7.code === 400 && !envois.length, 'P7 sans `confirme` : rien ne part', `HTTP ${r7.code}`);
}

// ── C. L'ÉCRAN DE PUBLICATION : SON CHOIX, DÉCOCHÉ PAR DÉFAUT ───────────────
async function sectionC() {
  const eb = sansCommentaires(lire('src/ecrans/Ebay.jsx'));
  dit(/const \[heureAuto, setHeureAuto\] = React\.useState\(false\)/.test(eb), 'C1 « Programmer à la meilleure heure » est décoché par défaut');
  dit(!/save\(['"][^'"]*heure/i.test(eb) && /setHeureAuto\(false\); \};/.test(eb), 'C2 le choix n\'est pas retenu d\'une annonce à l\'autre (remis à zéro, jamais rangé)');
  dit(/if \(heureAuto && prochaineHeure\)/.test(eb) && /\.\.\.\(prog \|\| \{\}\)/.test(eb) && /action: 'publish'/.test(eb), 'C3 l\'heure ne part que case cochée, par la route `publish`');
  dit(/action: 'pubverify', item: b\.item, scheduleTime: prochaineHeure\.iso/.test(eb) && /askConfirm\(\{ title: tr\('ebh\.conf\.titre'/.test(eb), 'C4 l\'heure vérifiée à blanc chez eBay, puis SA confirmation qui dit l\'heure et les frais');
  // (11 déc., ebay-publier) Le formulaire dit ce qui manque (« Heure idéale après N ventes eBay de plus », `ebh.peuForm`).
  dit(/analyseHeures\.assez && prochaineHeure \?/.test(eb) && /tr\('ebh\.peu(?:Form)?'/.test(eb), 'C5 moins de 20 ventes ou aucune heure en tête : la raison, aucune case');
  // Tout texte visible par tr() ; aucun mot « paire » / « pointure » dans les textes du lot.
  const fr = lire('src/i18n/langues/fr/ebayHeureDelai.js');
  dit(fr.length > 0 && !/paire|pointure|sneaker|basket/i.test(fr.replace(/^\/\/.*$/gm, '')), 'C6 textes du lot sans « paire », « pointure » ni exemple de chaussure');
  const cles = [...fr.matchAll(/"(eb[dh]\.[^"]+)":/g)].map((x) => x[1]);
  const langues = ['en', 'es', 'it', 'de'].map((l) => lire(`src/i18n/langues/${l}/ebayHeureDelai.js`));
  dit(cles.length >= 20 && langues.every((t) => cles.every((k) => t.includes(`"${k}":`))), 'C7 chaque clé du lot existe dans les cinq langues', String(cles.length));
  const longues = [...fr.matchAll(/"(eb[dh]\.[^"]+)": "([^"]+)"/g)].filter(([, k, v]) => v.replace(/\{[^}]+\}/g, 'x').split(/\s+/).length > 8 && !/conf\.titre|refus/.test(k));
  dit(!longues.length, 'C8 une phrase par bloc, 8 mots au plus', longues.map((x) => x[1]).join(','));
}

// ── MUTATIONS ──────────────────────────────────────────────────────────────
function copieArbre() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ebay-heure-'));
  for (const sous of ['api', 'src', 'scripts']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true, filter: (s) => !/node_modules|\/fx\/|\/captures\//.test(s) });
  for (const f of ['package.json']) if (fs.existsSync(path.join(RACINE, f))) fs.copyFileSync(path.join(RACINE, f), path.join(d, f));
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
const remplace = (d, rel, a, b) => { const f = path.join(d, rel); const s = fs.readFileSync(f, 'utf8'); if (!s.includes(a)) throw new Error('mutation sans prise : ' + rel); fs.writeFileSync(f, s.replace(a, b)); };
const MUTATIONS = {
  seuil: (d) => remplace(d, 'src/ebay/meilleureHeure.js', 'export const VENTES_MIN = 20;', 'export const VENTES_MIN = 10;'),
  egalite: (d) => remplace(d, 'src/ebay/meilleureHeure.js', 'return idx < 0 || egal ? null : { i: idx, n: max };', 'return idx < 0 ? null : { i: idx, n: max };'),
  utc: (d) => remplace(d, 'src/ebay/meilleureHeure.js', "const PARIS = 'Europe/Paris';", "const PARIS = 'UTC';"),
  estime: (d) => remplace(d, 'api/_lib/ebay-a-expedier.js', 'return ts.length ? Math.min(...ts) : null;', 'return ts.length ? Math.min(...ts) : (Date.parse((o && o.creationDate) || "") + 3 * 86400000 || null);'),
  route: (d) => remplace(d, 'api/ebay.js', 'uuid: uuidPub, scheduleTime: quandPub };', "uuid: uuidPub, scheduleTime: '' };"),
  defaut: (d) => remplace(d, 'src/ecrans/Ebay.jsx', 'const [heureAuto, setHeureAuto] = React.useState(false);', 'const [heureAuto, setHeureAuto] = React.useState(true);'),
  double: (d) => remplace(d, 'src/ebay/EspaceEbay.jsx', '{colis.map((x, i) => {', '{[...colis].sort((a, b) => String(a.titre).localeCompare(String(b.titre))).map((x, i) => {'),
};

(async () => {
  for (const [nom, f] of [['H', sectionH], ['D', sectionD], ['P', sectionP], ['C', sectionC]]) await essaie('section ' + nom, f);
  if (!process.env.RACINE && !process.argv.includes('--sans-mutations')) {
    for (const nom of Object.keys(MUTATIONS)) {
      const d = copieArbre();
      try {
        MUTATIONS[nom](d);
        let rouge = false, sortie = '';
        try { sortie = execFileSync(process.execPath, [path.join(d, 'scripts', 'audit-ebay-heure-delai.cjs'), '--sans-mutations'], { env: { ...process.env, RACINE: d }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 180000 }); }
        catch (e) { rouge = true; sortie = String(e.stdout || ''); }
        const kos = (sortie.match(/^KO /gm) || []).length;
        dit(rouge && kos > 0, `M mutation « ${nom} » ⇒ ROUGE`, `${kos} contrôle(s) rouge(s)`);
      } catch (e) { dit(false, `M mutation « ${nom} »`, String(e.message)); }
      finally { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} }
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-heure-delai : ${n - ko}/${n} verts`);
  process.exit(ko ? 1 : 0);
})();
