// ════════════════════════════════════════════════════════════════════════════
// AUDIT : DEUX OFFRES À CHAQUE PRIX — UNE VINTED, UNE eBAY (24 déc. 2026)
//   node scripts/audit-offres-par-site.cjs            (les contrôles, eBay fermé ET eBay ouvert)
//   node scripts/audit-offres-par-site.cjs --prouve   (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
// ════════════════════════════════════════════════════════════════════════════
// Julien, par écrit (24 déc.) : « il faut bien que tu fasses gaffe parce qu'il y a 2 offres à 10 € et 2 offres à 19,99 €.
// Donc, à chaque fois, une pour Vinted et une pour eBay. » Les prix Stripe restent UN par niveau et par rythme ; le SITE est
// écrit par VRM sur l'abonnement (`vrm_plateforme_solo`), relu par le serveur, et « pas su » n'ouvre jamais eBay.
//   A. LA RÈGLE (api/_lib/plan-regle.js) : les QUATRE offres payantes par site existent (9,99 Vinted, 9,99 eBay, 19,99 Vinted,
//      19,99 eBay) ; chaque version ouvre SON site et ferme l'autre ; site inconnu / pas su ⇒ eBay fermé ; 24,99 = les deux ;
//      le site au paiement n'est jamais deviné (deux versions ouvertes, aucun choix ⇒ refusé ; site « Bientôt » ⇒ refusé).
//   B. LE SERVEUR EXÉCUTÉ (vrai api/compte.js, faux Stripe, fausse base) dans DEUX arbres : celui du dépôt (eBay « Bientôt »)
//      et une copie où eBay est ouvert aux clients (la seule ligne d'api/_lib/plateformes-ouvertes.js) : le site part avec le
//      paiement, est relu par `mode=abonnement`, l'autre site reste fermé ; changer d'offre depuis 24,99 demande le site.
//   C. LES ÉCRANS : /tarifs (OffresV3), « Choisis ton offre » (ChoixForfait), la liste de Paramètres (OffresSoloPro) montrent
//      les deux versions (VersionsSite) ; Paramètres envoie le site au paiement et à l'essai, et l'abonné change de site
//      (SiteAbonne, confirmation exigée par le serveur). Les captures : scripts/bancs/tarifs-versions.cjs.
// `AUDIT_RACINE=<arbre>` : le lancer sur un autre arbre (preuve sur le code d'avant). Aucune donnée réelle.
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

// ── Une copie de l'arbre avec eBay OUVERT aux clients (la constante unique) ────
function copieEbayOuvert(racine, ouvert = true) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-'));
  fs.cpSync(path.join(racine, 'api'), path.join(d, 'api'), { recursive: true });
  fs.cpSync(path.join(racine, 'src'), path.join(d, 'src'), { recursive: true, filter: (s) => !/\.(png|jpe?g|webp|svg|woff2?)$/i.test(s) });
  fs.cpSync(path.join(racine, 'public', 'legal'), path.join(d, 'public', 'legal'), { recursive: true });
  for (const f of ['package.json']) fs.copyFileSync(path.join(racine, f), path.join(d, f));
  fs.mkdirSync(path.join(d, 'scripts', 'bancs'), { recursive: true });
  for (const f of ['_monde-paiement.cjs', 'bancs/_prix-offres.cjs']) if (fs.existsSync(path.join(racine, 'scripts', f))) fs.copyFileSync(path.join(racine, 'scripts', f), path.join(d, 'scripts', f));
  fs.symlinkSync(path.join(racine, 'node_modules'), path.join(d, 'node_modules'));
  const p = path.join(d, 'api/_lib/plateformes-ouvertes.js');
  const t = fs.readFileSync(p, 'utf8');
  // (24 déc., train app 7) eBay est OUVERT à tous dans l'arbre (ebay-ouvert) : chaque monde est une copie où la constante est posée
  // explicitement — « Bientôt » (Vinted seul) et ouvert (Vinted et eBay).
  if (!/const PLATEFORMES_POUR_TOUS = Object\.freeze\(\[[^\]]*\]\);/.test(t)) throw new Error('constante PLATEFORMES_POUR_TOUS introuvable');
  const t2 = t.replace(/const PLATEFORMES_POUR_TOUS = Object\.freeze\(\[[^\]]*\]\);/, ouvert ? "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay']);" : "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted']);");
  fs.writeFileSync(p, t2);
  return d;
}

// ── A. La règle ────────────────────────────────────────────────────────────────
async function controlesRegle(R, ebayOuvert) {
  const V = Array.isArray(R.OFFRES_PAR_SITE) ? R.OFFRES_PAR_SITE : [];
  const cles = V.map((v) => v && v.cle).sort().join(',');
  dit(cles === 'extension:ebay,extension:vinted,pro:ebay,pro:vinted' && V.length === 4,
    'A1 les QUATRE offres payantes par site existent : 9,99 Vinted, 9,99 eBay, 19,99 Vinted, 19,99 eBay', cles || '(aucune)');
  dit(R.PRIX_EXTENSION_CENTIMES === 999 && R.PRIX_PRO_CENTIMES === 1999 && R.PRIX_ILLIMITE_CENTIMES === 2499, 'A2 les prix ne bougent pas : 9,99 · 19,99 · 24,99 €');
  for (const plan of ['extension', 'pro']) for (const site of ['vinted', 'ebay']) {
    const autre = site === 'vinted' ? 'ebay' : 'vinted';
    const r = { plan, plateforme: site };
    dit(R.plateformeDansOffre(r, site) === true && R.plateformeDansOffre(r, autre) === false, `A3 ${plan} · ${site} : ${site} ouvert, ${autre} FERMÉ (un site non payé ne s'ouvre pas)`);
    const rv = R.regleVentes({ plan, plateformeSolo: site });
    dit(R.decisionGeste(rv, autre, 'republier').ok === false && R.decisionGeste(rv, site, 'republier').ok === true, `A4 ${plan} · ${site} : le geste sur ${autre} est refusé par le serveur`);
  }
  for (const plan of ['extension', 'pro']) for (const pf of [null, undefined, '', 'souk', 'leboncoin']) {
    dit(R.plateformeDansOffre({ plan, plateforme: pf }, 'ebay') === false && R.plateformeDansOffre(R.regleVentes({ plan, plateformeSolo: pf }), 'ebay') === false,
      `A5 ${plan}, site ${JSON.stringify(pf)} (pas su) : eBay FERMÉ — « pas su » ne vaut jamais « oui »`);
  }
  dit(R.plateformeDansOffre(undefined, 'ebay') === false && R.plateformeDansOffre('extension', 'ebay') === false && R.plateformeDansOffre('pro', 'ebay') === false, 'A6 offre pas lue, ou plan sans sa règle : eBay fermé');
  dit(R.plateformeDansOffre({ plan: 'illimite', plateforme: null }, 'ebay') === true && R.plateformeDansOffre({ plan: 'illimite', plateforme: null }, 'vinted') === true, 'A7 24,99 € : Vinted ET eBay');
  const ouv = ebayOuvert ? ['vinted', 'ebay'] : ['vinted'];
  const s = (p, c) => (typeof R.siteAuPaiement === 'function' ? R.siteAuPaiement(p, c) : { ok: true, plateforme: 'vinted' });
  if (ebayOuvert) {
    dit(s('extension', '').ok === false && s('pro', undefined).ok === false, 'A8 eBay ouvert : aucun site choisi ⇒ refusé (jamais deviné entre deux versions)');
    dit(s('extension', 'ebay').ok && s('extension', 'ebay').plateforme === 'ebay' && s('pro', 'vinted').plateforme === 'vinted', 'A9 eBay ouvert : le site choisi est celui rangé');
  } else {
    dit(s('extension', 'ebay').ok === false && s('pro', 'ebay').ok === false, 'A8 eBay « Bientôt » : la version eBay ne se paie pas');
    dit(s('extension', '').ok && s('extension', '').plateforme === 'vinted', 'A9 eBay « Bientôt » : une seule version ouverte, Vinted, rien à choisir');
  }
  dit(s('pro', 'leboncoin').ok === false && s('illimite', 'ebay').ok === true && s('illimite', 'ebay').plateforme === '', 'A10 un site hors des versions ⇒ refusé ; 24,99 € n’a pas de site à choisir');
  dit(JSON.stringify(R.PLATEFORMES_EXTENSION) === JSON.stringify(ouv), `A11 les versions ouvertes suivent la liste « Bientôt » (${ouv.join(', ')})`);
}

// ── B. Le serveur exécuté ─────────────────────────────────────────────────────
async function controlesServeur(racine, ebayOuvert) {
  const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
  const JETONS = { 'aa.bb.A': { id: A, email: 'a@exemple.test', email_confirmed_at: '2026-12-01T00:00:00Z' }, 'aa.bb.B': { id: B, email: 'b@exemple.test', email_confirmed_at: '2026-12-01T00:00:00Z' } };
  const MOIS = { interval: 'month', interval_count: 1 };
  const prix = {
    vrm_extension_mensuel: { id: 'price_ext', lookup_key: 'vrm_extension_mensuel', unit_amount: 999, currency: 'eur', recurring: MOIS, active: true },
    vrm_toutes_mensuel: { id: 'price_pro', lookup_key: 'vrm_toutes_mensuel', unit_amount: 1999, currency: 'eur', recurring: MOIS, active: true },
    vrm_illimite_mensuel: { id: 'price_ill', lookup_key: 'vrm_illimite_mensuel', unit_amount: 2499, currency: 'eur', recurring: MOIS, active: true },
  };
  let abos, stripe, sub;
  // (train app 7, frein par vendeur de charge-24dec) chaque scène repart avec le frein vide.
  const DEB = await import('file://' + path.join(racine, 'api', '_lib', 'debit-vendeur.js'));
  const reset = ({ plan = 'pro', site = null, prixCle = 'vrm_toutes_mensuel' } = {}) => {
    if (DEB._viderDebits) DEB._viderDebits();
    abos = { [A]: { statut: 'active', plan, client_stripe: 'cus_A', abonnement_stripe: 'sub_A', fin_periode: null, annule_fin_periode: false, comptes_vendeurs: site ? { plateforme: site } : {} } };
    stripe = [];
    sub = { id: 'sub_A', status: 'active', customer: 'cus_A', metadata: { owner: A, cgv_version: '2026-12-23.9', vrm_plan: plan, ...(site ? { vrm_plateforme_solo: site } : {}) },
      items: { data: [{ id: 'si_A', quantity: 1, current_period_end: Math.floor(Date.now() / 1000) + 20 * 86400, price: { ...prix[prixCle] } }] } };
  };
  const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
  global.fetch = async (url, opts = {}) => {
    const u = String(url), m = opts.method || 'GET', h = opts.headers || {};
    const qui = JETONS[String(h.Authorization || h.authorization || '').replace('Bearer ', '')];
    if (u.includes('/auth/v1/user')) return qui ? rep(qui) : rep({ msg: 'invalid' }, 401);
    if (u.includes('/rest/v1/rpc/vrm_acces_pour')) return rep(true);
    if (u.includes('/rest/v1/rpc/vrm_acces')) return qui ? rep({ obligatoire: true, proprietaire: false, acces: true, lecture: true }) : rep({}, 401);
    if (u.includes('/rest/v1/abonnements')) {
      if (m === 'POST' || m === 'PATCH') return rep([]);
      const o = (/owner=eq\.([^&]+)/.exec(u) || [])[1];
      const id = o ? decodeURIComponent(o) : qui && qui.id;
      return rep(id && abos[id] ? [{ ...abos[id], owner: id }] : []);
    }
    if (u.includes('/rest/v1/')) return rep([]);
    if (u.startsWith('https://api.stripe.com/v1/')) {
      const [chemin, qs = ''] = u.slice('https://api.stripe.com/v1/'.length).split('?');
      const corps = new URLSearchParams(opts.body || '');
      stripe.push({ m, chemin, corps });
      if (chemin === 'prices') { const q = new URLSearchParams(qs); const k = q.get('lookup_keys[]') || q.get('lookup_keys[0]'); return rep({ data: prix[k] ? [prix[k]] : [] }); }
      if (chemin.startsWith('prices/')) { const p = Object.values(prix).find((x) => x.id === chemin.slice(7)); return p ? rep(p) : rep({ error: {} }, 404); }
      if (chemin === 'customers' && m === 'POST') return rep({ id: 'cus_B' });
      if (chemin.startsWith('customers')) return rep({ id: 'cus_B', data: [] });
      if (chemin === 'checkout/sessions' && m === 'POST') return rep({ id: 'cs_1', url: 'https://checkout.stripe.com/c/pay/cs_1' });
      if (chemin === 'checkout/sessions') return rep({ data: [], has_more: false });
      if (chemin === 'subscriptions/sub_A') {
        if (m === 'POST') { const meta = {}; for (const [k, v] of corps) { const mm = /^metadata\[(.+)\]$/.exec(k); if (mm) meta[mm[1]] = v; } sub = { ...sub, metadata: { ...sub.metadata, ...meta } }; }
        return rep(sub);
      }
      if (chemin === 'subscriptions') { const c = new URLSearchParams(qs).get('customer'); return rep({ data: !c || c === sub.customer ? [sub] : [], has_more: false }); }
      if (chemin.startsWith('subscription_schedules')) return rep({ id: 'sub_sched_1', phases: [{ start_date: Math.floor(Date.now() / 1000) - 10 * 86400 }], data: [] });
      if (chemin.startsWith('invoices')) return rep({ data: [] });
      return rep({ error: { message: 'inconnu' } }, 404);
    }
    return rep({}, 404);
  };
  const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; r.send = () => r; return r; };
  const req = ({ method = 'GET', mode, headers = {}, corps = null }) => {
    const buf = corps == null ? null : Buffer.from(JSON.stringify(corps), 'utf8');
    return { method, query: { mode }, headers, async *[Symbol.asyncIterator]() { if (buf) yield buf; } };
  };
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_banc_sites'; process.env.STRIPE_SECRET_KEY = 'sk_test_banc'; process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  delete process.env.STRIPE_PRIX_PRO; delete process.env.STRIPE_PRICE_LOOKUP;
  const mod = await import('file://' + path.join(racine, 'api', 'compte.js'));
  const appel = async (o) => { const r = faireRes(); await mod.default(req(o), r); return r; };
  const A_ = { authorization: 'Bearer aa.bb.A' }, B_ = { authorization: 'Bearer aa.bb.B' };
  const sessions = () => stripe.filter((x) => x.m === 'POST' && x.chemin === 'checkout/sessions');
  const ecritsSub = () => stripe.filter((x) => x.m === 'POST' && (x.chemin.startsWith('subscriptions/') || x.chemin.startsWith('subscription_schedules')));
  const metaSite = (cs) => cs && cs.corps.get('subscription_data[metadata][vrm_plateforme_solo]');
  const pre = ebayOuvert ? 'B·ouvert' : 'B·bientôt';
  const restaurer = await require(path.join(racine, 'scripts', '_monde-paiement.cjs')).remplirMentions(racine);
  try {
    // B1-B4 : le paiement range le SITE choisi.
    for (const plan of ['extension', 'pro']) {
      reset();
      const r = await appel({ method: 'POST', mode: 'checkout', headers: B_, corps: { cgv: true, accesImmediat: true, risques: true, plan, plateforme: 'vinted' } });
      const cs = sessions().pop();
      dit(r.code === 200 && metaSite(cs) === 'vinted' && cs.corps.get('line_items[0][price]') === (plan === 'pro' ? 'price_pro' : 'price_ext'), `${pre} 1 ${plan} · Vinted payé : UN prix Stripe du niveau, le site Vinted écrit sur l'abonnement`, `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
      reset();
      const r2 = await appel({ method: 'POST', mode: 'checkout', headers: B_, corps: { cgv: true, accesImmediat: true, risques: true, plan, plateforme: 'ebay' } });
      const cs2 = sessions().pop();
      if (ebayOuvert) dit(r2.code === 200 && metaSite(cs2) === 'ebay', `${pre} 2 ${plan} · eBay payé : le site eBay écrit sur l'abonnement`, `HTTP ${r2.code} ${JSON.stringify(r2.corps)}`);
      else dit(r2.code === 400 && !cs2, `${pre} 2 ${plan} · eBay demandé alors qu'eBay est « Bientôt » : refusé, aucune page de paiement`, `HTTP ${r2.code}`);
      reset();
      const r3 = await appel({ method: 'POST', mode: 'checkout', headers: B_, corps: { cgv: true, accesImmediat: true, risques: true, plan } });
      const cs3 = sessions().pop();
      if (ebayOuvert) dit(r3.code === 400 && !cs3, `${pre} 3 ${plan} sans site : refusé (deux versions ouvertes, le site n'est jamais deviné)`, `HTTP ${r3.code} ${metaSite(cs3)}`);
      else dit(r3.code === 200 && metaSite(cs3) === 'vinted', `${pre} 3 ${plan} sans site : la seule version ouverte (Vinted), écrite`, `HTTP ${r3.code}`);
      // (24 déc., train app 7) depuis le panneau de l'extension (Origin chrome-extension://) sans site ⇒ la version Vinted (l'extension
      // servie n'envoie pas encore le site) ; jamais eBay deviné.
      reset();
      const r3b = await appel({ method: 'POST', mode: 'checkout', headers: { ...B_, origin: 'chrome-extension://abcdefghijklmnopabcdefghijklmnop' }, corps: { cgv: true, accesImmediat: true, risques: true, plan } });
      const cs3b = sessions().pop();
      dit(r3b.code === 200 && metaSite(cs3b) === 'vinted', `${pre} 3b ${plan} depuis le panneau de l’extension, sans site : la version Vinted`, `HTTP ${r3b.code} ${metaSite(cs3b)}`);
    }
    // B5 : le site rangé est RELU par le serveur, l'autre reste fermé.
    for (const plan of ['extension', 'pro']) for (const site of ['vinted', 'ebay', null]) {
      reset({ plan, site, prixCle: plan === 'pro' ? 'vrm_toutes_mensuel' : 'vrm_extension_mensuel' });
      const r = await appel({ mode: 'abonnement', headers: A_ });
      const pf = (r.corps && r.corps.plateformes) || {};
      const attendu = site === 'ebay' ? { vinted: false, ebay: ebayOuvert } : { vinted: true, ebay: false };
      dit(r.code === 200 && r.corps.plan === plan && pf.vinted === attendu.vinted && pf.ebay === attendu.ebay,
        `${pre} 4 abonné ${plan} au site ${site || '(pas su)'} : Vinted ${attendu.vinted ? 'ouvert' : 'fermé'}, eBay ${attendu.ebay ? 'ouvert' : 'fermé'}`, JSON.stringify({ code: r.code, plan: r.corps && r.corps.plan, pf, ps: r.corps && r.corps.plateformeSolo }));
    }
    // B6 : descendre de 24,99 vers une offre à UN site.
    reset({ plan: 'illimite', site: null, prixCle: 'vrm_illimite_mensuel' });
    let r = await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'extension', cgv: true } });
    // (la descente part chez Stripe en calendrier : on juge ce qui est ENVOYÉ, le faux Stripe ne joue pas les calendriers)
    const porte = (site) => ecritsSub().some((x) => [...x.corps.entries()].some(([k, v]) => /vrm_plateforme_solo\]$/.test(k) && v === site));
    if (ebayOuvert) dit(r.code === 400 && ecritsSub().length === 0, `${pre} 5 24,99 → 9,99 sans site : refusé, rien chez Stripe`, `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
    else dit(r.code !== 400 && porte('vinted'), `${pre} 5 24,99 → 9,99 : la seule version ouverte (Vinted) part avec le changement`, `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
    reset({ plan: 'illimite', site: null, prixCle: 'vrm_illimite_mensuel' });
    r = await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'pro', cgv: true, plateforme: 'ebay' } });
    if (ebayOuvert) dit(r.code !== 400 && porte('ebay'), `${pre} 6 24,99 → 19,99 · eBay : le site eBay part avec le changement`, `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
    else dit(r.code === 400 && ecritsSub().length === 0, `${pre} 6 24,99 → 19,99 · eBay alors qu'eBay est « Bientôt » : refusé, rien chez Stripe`, `HTTP ${r.code}`);
    // B7 : Essentiel ⇄ Tout VRM garde le site ; un autre site demandé au passage est refusé.
    reset({ plan: 'extension', site: 'vinted', prixCle: 'vrm_extension_mensuel' });
    r = await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'pro', cgv: true, plateforme: 'ebay' } });
    dit(r.code === 409 && ecritsSub().length === 0, `${pre} 7 9,99 Vinted → 19,99 en demandant eBay : refusé (changer de site d'abord, 30 jours), rien chez Stripe`, `HTTP ${r.code}`);
    // B8 : changer de site (abonné, 9,99 € comme 19,99 €) : la route `compte-vendeur`, confirmation exigée, une fois tous les 30 jours.
    reset({ plan: 'extension', site: 'vinted', prixCle: 'vrm_extension_mensuel' });
    r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { plateforme: 'ebay', confirme: true } });
    if (ebayOuvert) {
      dit(r.code === 200 && sub.metadata.vrm_plateforme_solo === 'ebay', `${pre} 8a 9,99 € Vinted → eBay confirmé : rangé tout de suite sur l'abonnement`, `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
      r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { plateforme: 'vinted', confirme: true } });
      dit(r.code === 429 && sub.metadata.vrm_plateforme_solo === 'ebay' && !!(r.corps && r.corps.prochainChangement), `${pre} 8b 9,99 € : un 2e changement avant 30 jours est refusé, la date dite`, `HTTP ${r.code}`);
    } else dit(r.code === 409 && sub.metadata.vrm_plateforme_solo === 'vinted', `${pre} 8a 9,99 € : passer sur eBay alors qu'il est « Bientôt » : refusé`, `HTTP ${r.code}`);
    reset({ plan: 'pro', site: 'vinted' });
    r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { plateforme: 'ebay' } });
    if (ebayOuvert) {
      dit(r.code === 400 && sub.metadata.vrm_plateforme_solo === 'vinted', `${pre} 8 passer sur eBay sans confirmation : refusé, rien changé`, `HTTP ${r.code}`);
      r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: A_, corps: { plateforme: 'ebay', confirme: true } });
      dit(r.code === 200 && sub.metadata.vrm_plateforme_solo === 'ebay' && !!sub.metadata.vrm_plateforme_solo_le, `${pre} 9 passer sur eBay confirmé : rangé sur l'abonnement, daté (30 jours)`, `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
    } else dit(r.code === 409 && sub.metadata.vrm_plateforme_solo === 'vinted', `${pre} 8 passer sur eBay alors qu'il est « Bientôt » : refusé`, `HTTP ${r.code}`);
    // B9 : l'essai sans carte : la même règle du site.
    reset();
    const S = await import('file://' + path.join(racine, 'api', '_lib', 'offres-serveur.js'));
    const deps = { utilisateurDe: async () => ({ id: B, email: 'b@exemple.test', emailConfirme: false }), accesDe: async () => ({}), ligneDe: async () => null, lireVintedIds: async () => [], essaiDejaUtilise: async () => false, enregistrerEssai: async () => true };
    const essai = async (corps) => { const x = faireRes(); await S.routeEssaiSansCarte({ method: 'POST', headers: B_ }, x, corps, deps); return x; };
    const e1 = await essai({ plan: 'extension', plateforme: 'ebay' }), e2 = await essai({ plan: 'pro' });
    if (ebayOuvert) dit(e1.code !== 400 && e2.code === 400, `${pre} 10 essai : eBay choisi passe la porte du site ; sans site, refusé`, `${e1.code} ${e2.code}`);
    else dit(e1.code === 400 && e2.code !== 400, `${pre} 10 essai : eBay « Bientôt » refusé ; sans site, Vinted (la seule version)`, `${e1.code} ${e2.code}`);
  } finally { restaurer(); }
}

// ── C. Les écrans ─────────────────────────────────────────────────────────────
function controlesEcrans() {
  const vs = sansCommentaires(lire('src/abonnement/VersionsSite.jsx'));
  dit(/versionsDuPlan\(offre\)/.test(vs) && /versionOuverte\(/.test(vs) && /data-version-offre/.test(vs) && /role="radio"/.test(vs), 'C1 VersionsSite : les versions LUES de la règle (versionsDuPlan / versionOuverte), un choix radio');
  const o3 = sansCommentaires(lire('src/abonnement/OffresV3.jsx'));
  const carte = (o3.split('function CarteOffre')[1] || '').split('\nfunction ')[0];
  dit(/<VersionsSite offre=\{offre\}/.test(carte), 'C2 /tarifs (OffresV3, carte d’offre) : les deux versions de chaque prix');
  const cf = sansCommentaires(lire('src/abonnement/ChoixForfait.jsx'));
  dit(/<VersionsSite offre=\{cle\}[^>]*onChange=/.test(cf), 'C3 « Choisis ton offre » (ChoixForfait) : le site se choisit sur la carte');
  const ov = sansCommentaires(lire('src/abonnement/OffresVitrine.jsx'));
  dit(/<VersionsSite offre=\{cle\}/.test(ov), 'C4 Paramètres (OffresSoloPro) : les deux versions avant de payer');
  const rg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  const abo = (rg.split('function MonAbonnement')[1] || '').split('\nfunction ')[0];
  const checkouts = abo.match(/ouvrirStripe\((?:'checkout'|mode)[^;]*;/g) || [];
  dit(checkouts.length >= 2 && checkouts.every((c) => /plateforme/.test(c)), 'C5 Paramètres : chaque paiement envoie le SITE choisi', String(checkouts.length));
  dit(/essai-sans-carte[^;]*plateforme/.test(abo), 'C6 Paramètres : l’essai envoie le site choisi');
  dit(/site=\{plateforme\} onSite=\{setPlateforme\}/.test(abo) && /<SiteAbonne /.test(abo) && /choisirPlateforme\(pf, enTeteSession, \{ confirme: unSite \}\)/.test(abo), 'C7 Paramètres : le choix sur les cartes, et l’abonné change de site (confirmation envoyée)');
  // Le panneau de l'extension vend la version VINTED (« l'extension ne va pas dans eBay », 23 déc., audit-ext-paiement G) : le site
  // part TOUJOURS avec le paiement et l'essai (sinon, eBay ouvert, le serveur refuserait faute de site — et ne le devinerait pas).
  const fond = sansCommentaires(lire('vinted-sync-extension/background.js'));
  const bloc = (fond.split('async function offresCompteCarte')[1] || '').split('\nasync function ')[0];
  // ⏸ (24 déc., train app 7) la partie extension (5.800, sans version servie) part au train d'extension : C9–C11 sautés et DITS tant
  // que le panneau ne la porte pas (le serveur choisit Vinted pour une demande du panneau sans site, B 3b).
  const extSite = /data-version-offre=/.test(lire('vinted-sync-extension/vrm-badge.js'));
  if (!extSite) console.log('⏸  C9–C11 reportés : le geste « site » du panneau part au train d’extension');
  else {
  dit(/routeCompteVrm\('checkout', 'POST', \{[^}]*plan === 'extension' \|\| plan === 'pro' \? \{ plateforme: 'vinted' \}/.test(bloc) && /routeCompteVrm\('essai-sans-carte', 'POST', \{ plan, \.\.\.\(plan === 'extension' \|\| plan === 'pro' \? \{ plateforme: 'vinted' \}/.test(bloc),
    'C9 panneau de l’extension : paiement et essai envoient la version Vinted, nommée sur la carte');
  // (24 déc., train app 7) Le geste `site` est délégué à `changerSiteOffre` (capacité `gestesite`, 5.802) : offresCompteCarte
  // renvoie changerSiteOffre(msg), qui garde le site, EXIGE la confirmation et passe par la route serveur `compte-vendeur`.
  const cso = (fond.split('function changerSiteOffre')[1] || '').split('\nasync function ')[0].split('\nfunction ')[0];
  dit(/if \(quoi === 'site'\) return changerSiteOffre\(msg\)/.test(bloc) && /routeCompteVrm\('compte-vendeur', 'POST', \{ plateforme: pf, confirme: true \}\)/.test(cso) && /if \(msg\.confirme !== true\) return \{ ok: false, code: 'confirme' \}/.test(cso) && /if \(!pf\) return/.test(cso),
    'C11 extension : le geste `site` (offresCompteCarte → changerSiteOffre) change de site par la route du serveur, sur SON toucher confirmé');
  dit(/data-version-offre="\$\{id\}:vinted"/.test(lire('vinted-sync-extension/vrm-badge.js')), 'C10 panneau : la carte dit « Version Vinted »');
  }
  const dicos = ['fr', 'en', 'es', 'it', 'de'].map((l) => lire(`src/i18n/langues/${l}/offresSite.js`));
  dit(dicos.every((d) => /"os\.choisir"/.test(d) && /"os\.version"/.test(d)), 'C8 les textes des versions, dans les 5 langues');
}

// ── Lancement ─────────────────────────────────────────────────────────────────
async function jugerArbre(racine, ebayOuvert) {
  const R = await import('file://' + path.join(racine, 'api', '_lib', 'plan-regle.js'));
  console.log(`── A. La règle (eBay ${ebayOuvert ? 'ouvert' : '« Bientôt »'})`);
  await essaie('règle', () => controlesRegle(R, ebayOuvert));
  console.log(`── B. Le serveur exécuté (eBay ${ebayOuvert ? 'ouvert' : '« Bientôt »'})`);
  await essaie('serveur', () => controlesServeur(racine, ebayOuvert));
}

const MUTATIONS = [
  ['une-offre-manque', 'api/_lib/plan-regle.js', "PLATEFORMES_EXTENSION_CHOIX.map((site) => Object.freeze({ plan, site, cle: plan + ':' + site }))", "PLATEFORMES_EXTENSION_CHOIX.filter((s) => plan !== 'pro' || s !== 'ebay').map((site) => Object.freeze({ plan, site, cle: plan + ':' + site }))"],
  ['site-non-paye-ouvert', 'api/_lib/plan-regle.js', 'if (PLANS_UNE_PLATEFORME.includes(plan.plan)) return p === plateformeExtension(plan.plateforme);', "if (PLANS_UNE_PLATEFORME.includes(plan.plan)) return p === plateformeExtension(plan.plateforme) || p === 'ebay';"],
  ['pas-su-vaut-oui', 'api/_lib/plan-regle.js', 'export const plateformeExtension = (choix) => (PLATEFORMES_EXTENSION_CHOIX.includes(String(choix == null ? \'\' : choix)) ? String(choix) : PLATEFORMES_EXTENSION[0]);', "export const plateformeExtension = (choix) => (PLATEFORMES_EXTENSION_CHOIX.includes(String(choix == null ? '' : choix)) ? String(choix) : 'ebay');"],
  ['site-devine', 'api/_lib/plan-regle.js', "return ouvertes.length === 1 ? Object.freeze({ ok: true, plateforme: ouvertes[0] }) : Object.freeze({ ok: false, plateforme: null, raison: 'choisir' });", 'return Object.freeze({ ok: true, plateforme: ouvertes[0] });'],
  ['paiement-sans-site', 'api/compte.js', "const site = siteAuPaiement(veutExt ? PLAN_EXTENSION : PLAN_PRO, unePf ? corps.plateforme : '');", "const site = { ok: true, plateforme: 'vinted' };"],
  ['changement-sans-site', 'api/compte.js', 'const s = siteAuPaiement(cible, corps.plateforme);', "const s = { ok: true, plateforme: 'vinted' };"],
  ['ecran-sans-versions', 'src/abonnement/OffresV3.jsx', '      <VersionsSite offre={offre} nom={nomOffre(offre)}/>\n      {reco ?', '      {reco ?'],
  ['panneau-sans-site', 'vinted-sync-extension/background.js', "langue: langueCompte(), ...(plan === 'extension' || plan === 'pro' ? { plateforme: 'vinted' } : {}) });", 'langue: langueCompte() });'],
  ['ext-site-sans-confirmation', 'vinted-sync-extension/background.js', "    if (msg.confirme !== true) return { ok: false, code: 'confirme' };\n    const r = await routeCompteVrm('compte-vendeur'", "    const r = await routeCompteVrm('compte-vendeur'"],
  ['ecran-paye-sans-site', 'src/ecrans/Reglages.jsx', "plan: cle, ...(siteDe(cle) ? { plateforme: siteDe(cle) } : {}),", 'plan: cle,'],
];

(async () => {
  const arg = process.argv.slice(2);
  if (arg[0] === '--arbre') {   // un processus par arbre (les modules ES se gardent en mémoire)
    await jugerArbre(path.resolve(arg[1]), arg[2] === 'ouvert');
    console.log(`\n${ko ? '❌' : '✅'} arbre : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
  }
  const lancer = (racine, ouvert) => spawnSync(process.execPath, [__filename, '--arbre', racine, ouvert ? 'ouvert' : 'ferme'], { encoding: 'utf8', env: { ...process.env, AUDIT_RACINE: racine } });
  const juger = (racine) => {
    let rouges = 0, sortie = '';
    for (const ouvert of [false, true]) {
      const r = (() => { const d = copieEbayOuvert(racine, ouvert); try { return lancer(d, ouvert); } finally { fs.rmSync(d, { recursive: true, force: true }); } })();
      sortie += r.stdout + r.stderr; if (r.status !== 0) rouges++;
    }
    return { rouges, sortie };
  };
  if (arg[0] === '--prouve') {
    let pris = 0;
    for (const [nom, f, avant, apres] of MUTATIONS) {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'opsm-'));
      for (const x of ['api', 'src', 'scripts', 'vinted-sync-extension']) fs.cpSync(path.join(RACINE, x), path.join(d, x), { recursive: true, filter: (s) => !/\.(png|jpe?g|webp|svg|woff2?|zip)$/i.test(s) && !/scripts\/bancs\/fx/.test(s) });
      fs.cpSync(path.join(RACINE, 'public', 'legal'), path.join(d, 'public', 'legal'), { recursive: true });
      fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(d, 'package.json'));
      fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules'));
      const p = path.join(d, f); const t = fs.readFileSync(p, 'utf8');
      if (!t.includes(avant)) { dit(false, `mutation ${nom} : texte introuvable dans ${f}`); fs.rmSync(d, { recursive: true, force: true }); continue; }
      fs.writeFileSync(p, t.replace(avant, apres));
      const r = spawnSync(process.execPath, [path.join(d, 'scripts', path.basename(__filename))], { encoding: 'utf8', env: { ...process.env, AUDIT_RACINE: d } });
      const rouge = r.status !== 0;
      if (rouge) pris++;
      dit(rouge, `mutation « ${nom} » (${f}) ⇒ ROUGE`, (r.stdout || '').split('\n').filter((l) => l.startsWith('❌')).slice(0, 2).join(' | '));
      fs.rmSync(d, { recursive: true, force: true });
    }
    console.log(`\n${ko ? '❌' : '✅'} audit-offres-par-site --prouve : ${pris}/${MUTATIONS.length} mutations prises`);
    process.exit(ko ? 1 : 0);
  }
  const j = juger(RACINE);
  process.stdout.write(j.sortie.split('\n').filter((l) => !/^\n?[✅❌] arbre :/.test(l)).join('\n'));
  if (j.rouges) ko++;
  console.log('── C. Les écrans');
  controlesEcrans();
  console.log(`\n${ko ? '❌' : '✅'} audit-offres-par-site : ${ok} vert(s) ici, ${ko} rouge(s)${j.rouges ? ` (+ ${j.rouges} arbre(s) en rouge)` : ''}`);
  process.exit(ko ? 1 : 0);
})();
