// ════════════════════════════════════════════════════════════════════════════
//  « VINTED A CHANGÉ ? » — LA VIGIE DES ADRESSES DE VINTED (22 déc. 2026, `vigievinted`)
//
//  Julien : savoir dans SON Administration, et nulle part ailleurs (aucun e-mail : il avait reçu la même alerte 4 ou 5
//  fois), qu'une adresse de Vinted dont VRM dépend a changé. On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`) sur des
//  réponses INVENTÉES, par la vraie file (`vintedGet` → `requeteVinted`) et par la vraie capture de la page (`storeHarvest`),
//  puis la vraie fiche du navigateur (`publierAppareil`) et la vraie route du serveur (api/_lib/admin-vinted.js) :
//   E1. la forme attendue ⇒ AUCUN événement, la fiche ne porte pas `vc` ;
//   E2. une clé disparue (`items[].price`) ⇒ UN événement, aucune valeur inventée nulle part (fiche, mémoire locale) ;
//   E3. un genre changé (prix devenu un nombre) ⇒ UN événement `type-change` ;
//   E4. un 404 sur la boîte ⇒ UN événement `statut:404` ;
//   E5. le même changement 6 fois le même jour ⇒ UN événement, UNE publication exprès ; le lendemain : une de plus ;
//   E6. la forme attendue revue ⇒ « revenu » (la clé seulement sur la forme ENTIÈRE ; le 404 sur une réponse normale) ;
//   E7. une adresse par objet (une conversation) : 404 ×2 ⇒ rien ; ×3 de suite ⇒ un événement ; une réponse normale
//       entre deux remet le compte à zéro ;
//   E8. SA page reçoit une page HTML à la place du JSON des annonces ⇒ `pas-json` ;
//   E9. 401 / 403 / 429 / 500, une adresse non surveillée, une écriture : RIEN ;
//   E10. aucune requête de plus vers Vinted (le budget de lecture ne bouge pas) ;
//   S1–S6. le serveur : la liste des points = celle de l'extension, l'addition (comptes distincts, versions, états),
//       la re-validation (un texte glissé dans une fiche ne sort pas), la porte du propriétaire (403, RIEN lu), la mémoire.
//  Mutations (`--mutation nom`, `--prouve` les joue toutes) : chacune DOIT rendre au moins un contrôle rouge.
//  Données et adresses INVENTÉES (le dépôt est public).
//  Usage : node scripts/audit-vigie-vinted.cjs [--src background.js] [--mutation nom | --prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const RACINE = path.join(__dirname, '..');
const MUTATIONS = {
  // la vigie ne regarderait plus la file des requêtes
  file: ['ext', `    if (r) vigieRequete(quoi, req, r);`, `    if (false) vigieRequete(quoi, req, r);`],
  // les noms des champs lus ne seraient plus jugés (seule la clé de liste)
  champs: ['ext', `        if (vus.includes('ok')) continue;`, `        continue;`],
  // plus de dédoublonnage par jour : chaque écart republierait la fiche
  jour: ['ext', `    if (x.n >= seuil && x.dit !== jour) { x.dit = jour; publier = true; fait = 'neuf'; }`, `    if (x.n >= seuil) { x.dit = jour; publier = true; fait = 'neuf'; }`],
  // le retour à la normale ne serait plus marqué
  retour: ['ext', `      x.rev = t; publier = true; fait = 'revenu';`, `      publier = true; fait = 'revenu';`],
  // un 404 sur une conversation disparue suffirait
  seuil: ['ext', `const VIGIE_SEUIL_OBJET = 3,`, `const VIGIE_SEUIL_OBJET = 1,`],
  // une valeur partirait (le titre du 1er élément glissé dans les clés)
  fuite: ['ext', `  const noms = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o).filter((k) => RE_VIGIE_CLE.test(k) && !/\\d{3,}/.test(k)).slice(0, 20) : []);`,
    `  const noms = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o).map((k) => (typeof o[k] === 'string' ? o[k] : k)).slice(0, 20) : []);`],
  // un 403 (un frein, pas une adresse changée) deviendrait un événement
  frein: ['ext', `const VIGIE_STATUTS = Object.freeze([400, 404, 410]);`, `const VIGIE_STATUTS = Object.freeze([400, 403, 404, 410]);`],
  // le serveur : la porte retirée
  porte: ['srv', `  if (String(utilisateur.id).toLowerCase() !== proprio) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };`, ``],
  // le serveur : plus de re-validation du code du changement
  validation: ['srv', `  if (!pt || typeof x.ch !== 'string' || !RE_CHANGEMENT.test(x.ch)) return null;`, `  if (!pt || typeof x.ch !== 'string') return null;`],
  // le serveur : un compte compté par fiche (deux navigateurs du même vendeur = deux comptes)
  distincts: ['srv', `      g.comptes.add(owner); g.vus += e.n;`, `      g.comptes.add(owner + ':' + Math.random()); g.vus += e.n;`],
  // le serveur : un événement revenu resterait « en cours »
  etat: ['srv', `      else if (maintenant - e.dern <= PLUS_VU_MS) g.ouverts.add(owner);`, `      if (maintenant - e.dern <= PLUS_VU_MS) g.ouverts.add(owner);`],
};
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };

if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0;
    try { execFileSync(process.execPath, [__filename, '--mutation', nom], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    console.log(`${code ? '✅' : '❌'} mutation « ${nom} » ${code ? 'rouge, comme il faut' : 'RESTÉE VERTE'}`);
    if (code) rouges++;
  }
  console.log(`${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

const nomMut = arg('--mutation');
let SRC = arg('--src') ? path.resolve(arg('--src')) : cheminSource();
let SRV = path.join(RACINE, 'api', '_lib', 'admin-vinted.js');
if (nomMut) {
  const m = MUTATIONS[nomMut];
  if (!m) { console.log(`mutation inconnue : ${nomMut}`); process.exit(2); }
  const [cote, de, vers] = m;
  const fichier = cote === 'ext' ? SRC : SRV;
  const s = fs.readFileSync(fichier, 'utf8');
  if (s.split(de).length !== 2) { console.log(`❌ mutation ${nomMut} : ancre introuvable ou en double — mets la mutation à jour`); process.exit(3); }
  if (cote === 'ext') { const f = SRC = path.join(os.tmpdir(), `vrm-mut-vigie-${nomMut}-${process.pid}.js`); fs.writeFileSync(f, s.replace(de, vers)); process.on('exit', () => { try { fs.unlinkSync(f); } catch (_) {} }); }
  else { SRV = path.join(RACINE, 'api', '_lib', `.mut-admin-vinted-${nomMut}-${process.pid}.mjs`); fs.writeFileSync(SRV, s.replace(de, vers)); process.on('exit', () => { try { fs.unlinkSync(SRV); } catch (_) {} }); }
}
console.log(`source : ${SRC}${nomMut ? ` (mutation « ${nomMut} »)` : ''}`);

let ok = 0, ko = 0;
const verif = (c, m) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m); } };

// ── Les valeurs INVENTÉES : aucune ne doit sortir (fiche, mémoire locale). ──
const SECRETS = ['Basket Zorglub 42', '987654321', '73.50', 'pseudo_zorglub', 'Bonjour Zorglub', '4455667788', 'zorglub@exemple.test'];
const article = (i, autre = {}) => Object.assign({ id: 987654321 + i, title: 'Basket Zorglub 42', price: { amount: '73.50', currency_code: 'EUR' }, user: { login: 'pseudo_zorglub' }, is_hidden: false }, autre);
const UID = '111';
const H = 3600e3, J = 864e5;

async function scenario(reponses, gestes) {
  let i = 0;
  const f = faireFond({ src: SRC, connecte: UID, vinted: (req) => { const r = typeof reponses === 'function' ? reponses(req, i++) : reponses; return r; } });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
  await new Promise((r) => setTimeout(r, 30));
  const acc = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
  const publies = () => Object.keys(f.lignes).filter((k) => /^ext_appareil_/.test(k));
  const ecritures = [];
  const up0 = f.ctx.supabaseUpsert;
  f.ctx.supabaseUpsert = async (table, rows, cle) => { for (const r of rows || []) if (/^ext_appareil_/.test(String(r && r.id))) ecritures.push(JSON.parse(JSON.stringify(r.data))); return up0(table, rows, cle); };
  const outils = {
    f, acc, ecritures,
    get: async (chemin) => { const r = await f.ctx.vintedGet(acc, chemin); await attendreVigie(f); await new Promise((x) => setTimeout(x, 15)); return r; },
    page: async (type, id, corps, url, st = 200) => { await f.ctx.storeHarvest('www.vinted.fr', type, id, corps, url, 7, 'GET', st); await attendreVigie(f); await new Promise((x) => setTimeout(x, 15)); },
    vigie: () => (f.store.vrmVigie && f.store.vrmVigie.e) || {},
    fiche: async () => { await f.ctx.publierAppareil(true); await new Promise((x) => setTimeout(x, 15)); const k = publies()[0]; return k ? f.lignes[k] : null; },
    decaler: (ms) => { f.ctx.__decalage = (f.ctx.__decalage || 0) + ms; },
  };
  await gestes(outils);
  return outils;
}
// La chaîne de la vigie (absente du code d'avant : le banc rapporte, il ne meurt pas).
const attendreVigie = (f) => vm.runInContext("typeof _vigieChaine === 'undefined' ? null : _vigieChaine", f.ctx);
const fuites = (o) => { const s = JSON.stringify(o || {}); return SECRETS.filter((x) => s.includes(x)); };

(async () => {
  const WARD = `/api/v2/wardrobe/${UID}/items?page=1&per_page=20&order=relevance`;
  console.log('\nE1. la forme attendue ⇒ aucun événement');
  await scenario(() => ({ status: 200, body: { items: [article(1), article(2)], pagination: { total_entries: 2 } } }), async (o) => {
    await o.get(WARD);
    verif(Object.keys(o.vigie()).length === 0, 'aucun événement en mémoire');
    const fi = await o.fiche();
    verif(fi && fi.vc === undefined, 'la fiche du navigateur ne porte pas `vc`');
  });

  console.log('\nE2. une clé disparue (items[].price) ⇒ un événement, aucune valeur');
  await scenario(() => ({ status: 200, body: { items: [article(1, { price: undefined, price_numeric: 73.5 }), article(2, { price: undefined, price_numeric: 73.5 })] } }), async (o) => {
    await o.get(WARD);
    const e = Object.values(o.vigie());
    verif(e.length === 1 && e[0].ch === 'cle-disparue:items[].price' && e[0].p === 'annonces', `un événement « cle-disparue:items[].price » (vu : ${e.map((x) => x.ch).join(', ') || 'rien'})`);
    const fi = await o.fiche();
    const vc = (fi && fi.vc) || [];
    verif(vc.length === 1 && vc[0].c === '/api/v2/wardrobe/:id/items' && vc[0].ch === 'cle-disparue:items[].price', 'la fiche porte UN événement, adresse en gabarit');
    verif(vc[0] && vc[0].cles && vc[0].cles.dedans.includes('price_numeric') && vc[0].cles.tete.includes('items'), 'les NOMS des champs vus sont là (price_numeric, items)');
    const fu = fuites({ vc, vigie: o.f.store.vrmVigie });
    verif(fu.length === 0, `aucune valeur inventée ne sort (fuite : ${fu.join(', ') || 'aucune'})`);
    verif(!JSON.stringify(vc).includes(UID + '/'), 'le n° du compte n’est pas dans l’adresse');
  });

  console.log('\nE3. un genre changé (prix devenu un nombre) ⇒ type-change');
  await scenario(() => ({ status: 200, body: { items: [article(1, { price: 73.5 }), article(2, { price: 12 })] } }), async (o) => {
    await o.get(WARD);
    const e = Object.values(o.vigie());
    verif(e.length === 1 && e[0].ch === 'type-change:items[].price:prix>number', `un événement « type-change:items[].price:prix>number » (vu : ${e.map((x) => x.ch).join(', ') || 'rien'})`);
  });

  console.log('\nE4. un 404 sur la boîte ⇒ statut:404');
  await scenario(() => ({ status: 404, body: { code: 404, message: 'introuvable', message_code: 'not_found' } }), async (o) => {
    await o.get('/api/v2/inbox?page=1&per_page=20');
    const e = Object.values(o.vigie());
    verif(e.length === 1 && e[0].ch === 'statut:404' && e[0].p === 'boite', `un événement « statut:404 » sur la boîte (vu : ${e.map((x) => x.p + ' ' + x.ch).join(', ') || 'rien'})`);
  });

  console.log('\nE5. le même changement répété : un événement, une publication par jour');
  await scenario(() => ({ status: 404, body: '' }), async (o) => {
    await o.fiche(); const avant = o.ecritures.length;
    for (let k = 0; k < 6; k++) await o.get('/api/v2/inbox?page=1');
    await new Promise((x) => setTimeout(x, 30));
    const e = Object.values(o.vigie());
    verif(e.length === 1 && e[0].n === 6, `UN événement, vu 6 fois (vu : ${e.length} événement(s), n=${e[0] && e[0].n})`);
    const jour1 = o.ecritures.length - avant;
    verif(jour1 === 1, `UNE publication exprès le même jour (vu : ${jour1})`);
    o.decaler(J + H);
    for (let k = 0; k < 4; k++) await o.get('/api/v2/inbox?page=1');
    await new Promise((x) => setTimeout(x, 30));
    const jour2 = o.ecritures.length - avant - jour1;
    verif(jour2 === 1, `le lendemain : UNE publication de plus (vu : ${jour2})`);
    verif(Object.keys(o.vigie()).length === 1, 'toujours UN événement (même adresse, même changement)');
  });

  console.log('\nE6. le retour à la normale');
  {
    let mode = 'casse';
    await scenario(() => (mode === 'casse' ? { status: 200, body: { items: [article(1, { price: undefined })] } } : mode === 'vide' ? { status: 200, body: { items: [] } } : { status: 200, body: { items: [article(1)] } }), async (o) => {
      await o.get(WARD);
      mode = 'vide'; await o.get(WARD);
      verif(Object.values(o.vigie())[0] && !Object.values(o.vigie())[0].rev, 'une liste VIDE ne vaut pas « revenu » pour une clé disparue');
      mode = 'bon'; await o.get(WARD);
      const e = Object.values(o.vigie())[0];
      verif(e && e.rev > 0, 'la forme entière revue ⇒ « revenu »');
      const fi = await o.fiche();
      verif(fi && fi.vc && fi.vc[0] && fi.vc[0].rev > 0, 'la fiche dit « revenu »');
    });
    let st = 404;
    await scenario(() => (st === 404 ? { status: 404, body: '' } : { status: 200, body: { conversations: [] } }), async (o) => {
      await o.get('/api/v2/inbox?page=1');
      st = 200; await o.get('/api/v2/inbox?page=1');
      const e = Object.values(o.vigie())[0];
      verif(e && e.ch === 'statut:404' && e.rev > 0, 'un 404 puis une réponse JSON normale (même vide) ⇒ « revenu »');
    });
  }

  console.log('\nE7. une adresse par objet : il faut 3 « 404 » de suite');
  {
    const conv = (n) => ({ conversation: { id: n, messages: [{ id: 1, body: 'Bonjour Zorglub' }], opposite_user: { login: 'pseudo_zorglub' }, allow_reply: true } });
    const plan = [];
    await scenario((req) => plan.shift() || { status: 404, body: '' }, async (o) => {
      plan.push({ status: 404, body: '' }, { status: 404, body: '' });
      await o.get('/api/v2/conversations/4455667788'); await o.get('/api/v2/conversations/4455667789');
      verif((await o.fiche()).vc === undefined, '404 ×2 : rien dans la fiche');
      plan.push({ status: 200, body: conv(4455667790) }); await o.get('/api/v2/conversations/4455667790');
      verif(Object.keys(o.vigie()).length === 0, 'une réponse normale entre deux remet le compte à zéro');
      plan.push({ status: 404, body: '' }, { status: 404, body: '' }, { status: 404, body: '' });
      for (const n of [1, 2, 3]) await o.get('/api/v2/conversations/445566779' + n);
      const fi = await o.fiche();
      verif(fi.vc && fi.vc.length === 1 && fi.vc[0].p === 'conversation' && fi.vc[0].c === '/api/v2/conversations/:id' && fi.vc[0].ch === 'statut:404', '404 ×3 de suite ⇒ UN événement, adresse en gabarit');
      verif(fuites(fi.vc).length === 0, 'aucun n° de conversation, aucun texte');
    });
  }

  console.log('\nE8. SA page reçoit une page HTML à la place du JSON');
  await scenario(() => ({ status: 200, body: {} }), async (o) => {
    await o.page('listings', UID, '<!doctype html><html><body>Basket Zorglub 42</body></html>', `https://www.vinted.fr/api/v2/wardrobe/${UID}/items?page=1`);
    const e = Object.values(o.vigie());
    verif(e.length === 1 && e[0].ch === 'pas-json' && e[0].p === 'annonces', `un événement « pas-json » (vu : ${e.map((x) => x.ch).join(', ') || 'rien'})`);
    verif(fuites(o.f.store.vrmVigie).length === 0, 'rien de la page n’est gardé');
    await o.page('listings', UID, JSON.stringify({ items: [article(1, { price: undefined })] }), `https://www.vinted.fr/api/v2/wardrobe/${UID}/items?page=1`);
    verif(Object.values(o.vigie()).some((x) => x.ch === 'cle-disparue:items[].price'), 'la capture de la page juge aussi les champs');
  });

  console.log('\nE9. ce qui n’est PAS un changement de Vinted');
  for (const st of [401, 403, 429, 500]) {
    await scenario(() => ({ status: st, body: { code: st, message: 'non', message_code: 'x' } }), async (o) => {
      await o.get('/api/v2/inbox?page=1');
      verif(Object.keys(o.vigie()).length === 0, `${st} : rien`);
    });
  }
  await scenario(() => ({ status: 404, body: '' }), async (o) => {
    await o.get('/api/v2/catalog/items?search_text=zorglub');
    verif(Object.keys(o.vigie()).length === 0, 'une adresse non surveillée : rien');
  });

  console.log('\nE10. aucune requête de plus vers Vinted');
  await scenario(() => ({ status: 200, body: { items: [article(1, { price: undefined })] } }), async (o) => {
    await o.get(WARD); await o.get(WARD); await o.fiche();
    await new Promise((x) => setTimeout(x, 40));
    verif(o.f.j.vinted.length === 2, `2 lectures demandées, 2 parties (vu : ${o.f.j.vinted.length})`);
  });

  // ── LE SERVEUR ──
  const S = await import(pathToFileURL(SRV).href + '?t=' + Date.now());
  console.log('\nS1. la même liste de points que l’extension');
  {
    const ctx = vm.createContext({});
    const src = fs.readFileSync(SRC, 'utf8');
    const m = /const VIGIE_POINTS = Object\.freeze\(\[([\s\S]*?)\n\]\);/.exec(src);
    const ext = m ? [...m[1].matchAll(/\{ p: '([a-z_]+)', c: '([^']+)'/g)].map((x) => `${x[1]} ${x[2]}`) : [];
    const srv = S.POINTS_VINTED.map((x) => `${x.p} ${x.c}`);
    verif(ext.length >= 10 && JSON.stringify(ext) === JSON.stringify(srv), `${ext.length} points, identiques des deux côtés`);
    const re = /const RE_VIGIE_CH = (\/.+\/);/.exec(src);
    verif(re && re[1] === String(S.RE_CHANGEMENT), 'le motif des changements est le même');
    void ctx;
  }
  const T0 = Date.parse('2026-12-22T10:00:00Z');
  const U = (n) => `${String(n).repeat(8)}-aaaa-4aaa-8aaa-${String(n).repeat(12)}`;
  const PROPRIO = U(1);
  const ev = (o) => Object.assign({ p: 'boite', c: '/api/v2/inbox', ch: 'statut:404', prem: T0 - 5 * H, dern: T0 - H, n: 3, ver: '5.747.0', rev: null }, o);
  const fiches = [
    { owner: U(2), vc: [ev({}), ev({ p: 'annonces', c: '/api/v2/wardrobe/:id/items', ch: 'cle-disparue:items[].price', rev: T0 - 2 * H, dern: T0 - 3 * H, ver: '5.743.0', cles: { tete: ['items', 'pagination'], dedans: ['id', 'price_numeric'] } })] },
    { owner: U(2), vc: [ev({ ver: '5.743.0' })] },              // le même vendeur, un 2e navigateur
    { owner: U(3), vc: [ev({ prem: T0 - 9 * H })] },
    { owner: U(4), vc: [ev({ p: 'profil', c: '/api/v2/users/current', ch: 'pas-json', dern: T0 - 9 * J, prem: T0 - 10 * J })] },   // plus revu depuis 7 jours
    { owner: U(5), vc: [ev({ ch: 'statut:404 Basket Zorglub 42' }), ev({ p: 'inconnu' }), ev({ ch: 'cle-disparue:items[].price', p: 'annonces', cles: { tete: ['items', 'pseudo zorglub', 'zorglub@exemple.test'], dedans: [] }, rev: T0 - 2 * H, dern: T0 - 3 * H })] },
    { owner: '00000000-0000-0000-0000-000000000000', vc: [ev({ ch: 'statut:410' })] },   // le neutre : jamais compté
    { owner: U(6), vc: null },
  ];
  console.log('\nS2. l’addition');
  {
    const a = S.assemblerVinted(fiches, { maintenant: T0 });
    const l = (p, ch) => a.lignes.find((x) => x.p === p && x.ch === ch);
    const boite = l('boite', 'statut:404');
    verif(boite && boite.comptes === 2 && boite.etat === 'en-cours', `boîte 404 : 2 comptes (2 navigateurs du même vendeur = 1), en cours (vu : ${boite && boite.comptes}, ${boite && boite.etat})`);
    verif(boite && JSON.stringify(boite.versions) === '["5.743.0","5.747.0"]', 'versions triées, sans doublon');
    verif(boite && boite.premier === new Date(T0 - 9 * H).toISOString() && boite.dernier === new Date(T0 - H).toISOString(), 'premier vu = le plus ancien, dernier vu = le plus récent');
    const ann = l('annonces', 'cle-disparue:items[].price');
    verif(ann && ann.etat === 'revenu' && ann.revenuLe && ann.comptes === 2, '« revenu normal » une fois la forme revue partout');
    const prof = l('profil', 'pas-json');
    verif(prof && prof.etat === 'plus-vu', 'plus revu depuis 7 jours, sans retour confirmé : « plus-vu » (pas « revenu »)');
    verif(!a.lignes.some((x) => x.ch === 'statut:410'), 'le propriétaire neutre n’est jamais compté');
    verif(a.ouverts === 1 && a.lignes[0].etat === 'en-cours', 'les changements en cours d’abord');
    verif(a.lignes.filter((x) => x.p === 'boite' && x.ch === 'statut:404').length === 1, 'UNE ligne par (adresse, changement)');
    console.log('\nS3. la re-validation : rien d’écrit par un navigateur ne passe tel quel');
    const s = JSON.stringify(a);
    verif(!/Zorglub|zorglub/.test(s), 'un texte glissé dans un code, une clé ou un point inconnu ne sort pas');
    verif(!a.lignes.some((x) => x.p === 'inconnu'), 'un point hors liste est jeté');
    verif(!s.includes(U(2)) && !s.includes(U(3)), 'aucun identifiant de vendeur dans la réponse');
    verif(S.assemblerVinted(null) === null, 'la base n’a pas répondu ⇒ null (pas « tout est normal »)');
    const vide = S.assemblerVinted([{ owner: U(2), vc: [] }], { maintenant: T0 });
    verif(vide && vide.lignes.length === 0 && vide.ouverts === 0 && vide.fiches === 1, 'aucun changement ⇒ une liste vide et le nombre de navigateurs');
  }
  console.log('\nS4. la porte du propriétaire');
  {
    const lus = [];
    const env = { SUPABASE_SERVICE_KEY: 'cle-service-banc', VRM_OWNER_UID: PROPRIO, SUPABASE_URL: 'https://banc.supabase.test' };
    const fetcher = async (u) => { lus.push(String(u)); return { ok: true, status: 200, headers: { get: () => null }, json: async () => (/ext_appareil/.test(u) ? fiches : []) }; };
    S.viderMemoireVinted();
    const non = await S.routeVintedAdmin({ utilisateur: { id: U(2) }, env, fetcher, maintenant: T0 });
    verif(non.code === 403 && lus.length === 0, `un autre compte : 403 et RIEN lu (vu : ${non.code}, ${lus.length} lecture(s))`);
    const sans = await S.routeVintedAdmin({ utilisateur: null, env, fetcher, maintenant: T0 });
    verif(sans.code === 401 && lus.length === 0, 'sans session : 401, rien lu');
    const oui = await S.routeVintedAdmin({ utilisateur: { id: PROPRIO }, env, fetcher, maintenant: T0 });
    verif(oui.code === 200 && oui.corps.ok && oui.corps.vinted && oui.corps.vinted.lignes.length >= 3, 'le propriétaire : 200 et les lignes');
    verif(lus.length === 1 && /select=owner,vc:data->vc/.test(lus[0]) && !/select=data(&|$)|select=\*/.test(lus[0]), 'UNE lecture projetée (owner, vc), jamais `data` entier');
    const non2 = await S.routeVintedAdmin({ utilisateur: { id: U(3) }, env, fetcher, maintenant: T0 + 1000 });
    verif(non2.code === 403 && !non2.corps.vinted, 'après une lecture du propriétaire en mémoire : un autre compte toujours 403, rien rendu');
    console.log('\nS5. la mémoire de 3 minutes, derrière la porte');
    const encore = await S.routeVintedAdmin({ utilisateur: { id: PROPRIO }, env, fetcher, maintenant: T0 + 60e3 });
    verif(encore.corps.memoire === true && lus.length === 1, 'relu dans les 3 minutes : de la mémoire, aucune lecture');
    const frais = await S.routeVintedAdmin({ utilisateur: { id: PROPRIO }, env, fetcher, maintenant: T0 + 61e3, frais: true });
    verif(frais.corps.memoire === false && lus.length === 2, '« Relire » (frais=1) relit');
    const panne = async () => ({ ok: false, status: 522, headers: { get: () => null }, json: async () => null });
    S.viderMemoireVinted();
    const p = await S.routeVintedAdmin({ utilisateur: { id: PROPRIO }, env, fetcher: async (u) => (/vrm_reglages/.test(u) ? fetcher(u) : panne()), maintenant: T0 });
    verif(p.code === 200 && p.corps.vinted === null && p.corps.raisons.vinted === 'base', 'la base injoignable ⇒ « pas su » (null + raison), jamais « tout est normal »');
  }
  console.log('\nS6. aucun e-mail, aucune notification, aucune écriture');
  {
    const s = fs.readFileSync(SRV, 'utf8').replace(/^\s*\/\/.*$/gm, '');
    const imports = [...s.matchAll(/from '([^']+)'/g)].map((x) => x[1]).sort().join(' ');
    verif(imports === './fetch-delai.js ./pilotage.js ./signalement.js', `trois imports de lecture seulement (vu : ${imports})`);
    verif(!/envoyer|alerter|webpush|smtp|sendMail|e-?mail\(|method:\s*'(POST|PATCH|PUT|DELETE)'/i.test(s), 'la route ne fait que lire : aucun envoi, aucune notification, aucune écriture');
    const compte = fs.readFileSync(path.join(RACINE, 'api', 'compte.js'), 'utf8');
    verif(/quoi === 'vinted' \? await routeVintedAdmin\(/.test(compte), '`quoi=vinted` est branché dans api/compte.js, sous `mode=pilotage` (même porte)');
    const ext = fs.readFileSync(SRC, 'utf8');
    const bloc = ext.slice(ext.indexOf('const VIGIE_STORE'), ext.indexOf('function vigiePage('));
    verif(!/'main'|id: 'main'|harvest_\$\{[^}]*\}_main/.test(bloc), 'la vigie n’écrit jamais la ligne `main`');
  }

  console.log(`\n${ko ? '❌' : '✅'} ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
