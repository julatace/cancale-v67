// ════════════════════════════════════════════════════════════════════════════
//  LA LISTE DES COMMANDES À SON ADRESSE CONNUE D'AVANCE (17 déc., extension 5.684.0)
//
//  Julien (17 déc.) : « C'est pas normal, elle doit être capable de lire toute seule » ; puis « Oui, d'avance » —
//  « pour que les autres n'aient pas à faire ça ». L'adresse de la liste de « Mes commandes »
//  (`/escrow-orders/api/v2/current-user/escrow-orders`, la même pour tout compte) est FOURNIE avec l'extension,
//  sur l'hôte d'API du domaine de l'onglet du compte. Mesuré chez lui (Orion, 17 déc.) : l'essai partait déjà, mais
//  le relais de la page (inject.js) jetait toute adresse ENTIÈRE ⇒ statut 0, ventes et achats jamais relus.
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), valeurs FACTICES (dépôt public), `my_orders` à 404 :
//   1. rien d'appris ⇒ lue quand même à l'adresse connue, sur api.vinted.fr, depuis l'onglet ; ventes rangées ;
//      le robot dit « Relu sur Vinted · Ventes : N » ;
//   2. une adresse APPRISE (Vinted l'a changée : v3) ⇒ c'est ELLE qui part, et l'adresse connue ne repart pas ;
//   3. Vinted rend une autre forme ⇒ rien d'écrit (pas su, jamais []), le robot dit « Vinted a changé ses commandes » ;
//   4. l'adresse connue en 404 ⇒ pause 24 h (plus redemandée au passage suivant) ; SEULEMENT alors « ouvre Mes
//      commandes une fois » ;
//      une panne (500) ne met ni pause ni ce geste ;
//   5. un onglet www.vinted.it ⇒ api.vinted.it seulement, jamais api.vinted.fr ;
//   6. ORION (sans `scripting`, relais de la page) : la requête passe par la VRAIE porte du relais d'inject.js
//      (extraite du fichier et exécutée) — l'adresse connue est relayée et lue ; la porte refuse l'hôte d'API d'un
//      autre domaine, une autre adresse entière, http, un identifiant dans l'adresse.
//  Usage : node scripts/audit-commandes-adresse-connue.cjs [--src f] [--inject f] [--mutation nom] [--prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const ICI = path.join(__dirname, '..');
const MUTATIONS = {
  // l'adresse connue ne partirait que si un modèle a été appris (l'ancien comportement : rien appris ⇒ rien lu)
  avance: ['bg', ["ailleurs.concat(hoteA && !essaiPause ? [", "ailleurs.concat(hoteA && !essaiPause && modeles0.length ? ["]],
  // l'adresse connue passerait AVANT l'adresse apprise (et repartirait après elle)
  ordre: ['bg', ["            if (A.essai && e.pages > 0) continue;", "            if (false) continue;"]],
  // une autre forme ne serait plus dite
  forme: ['bg', ["if (!lot && r && typeof r === 'object' && dernierStatut >= 200 && dernierStatut < 300) e.forme = true;", ""]],
  // le 404 ne mettrait plus en pause
  pause: ['bg', ["    essaiPause: { sold: await listeCmdEnPause('sold'), purchased: await listeCmdEnPause('purchased') },", "    essaiPause: { sold: false, purchased: false },"]],
  // le robot dirait « ouvre Mes commandes » sans 404 de l'adresse connue
  manque: ['bg', ["    else if (e && Number(e.essai) === 404) {", "    else if (e) {"]],
  // l'hôte d'API ne suivrait plus le domaine de l'onglet
  domaine: ['bg', ["    hoteApi: hoteApiCommandes(domain),", "    hoteApi: 'https://api.vinted.fr',"]],
  // le relais d'inject.js jetterait de nouveau toute adresse entière (la panne d'Orion)
  relais: ['inj', ["      if (!id || !(/^\\/(api|web\\/api)\\//.test(p) || okApi)) return;", "      if (!id || !/^\\/(api|web\\/api)\\//.test(p)) return;"]],
  // le relais accepterait l'hôte d'API de n'importe quel domaine
  relaisdomaine: ['inj', ["u.hostname === 'api.vinted.' + m[1]", "/^api\\.vinted\\./.test(u.hostname)"]],
};
function arg(nom) { const i = process.argv.indexOf(nom); return i >= 0 ? process.argv[i + 1] : ''; }
function sources() {
  let bg = cheminSource();
  let inj = arg('--inject') || (arg('--src') ? path.join(path.dirname(path.resolve(arg('--src'))), 'inject.js') : path.join(ICI, 'vinted-sync-extension', 'inject.js'));
  const nom = arg('--mutation');
  if (!nom) return { bg, inj, mutation: '' };
  const m = MUTATIONS[nom];
  if (!m) { console.log(`mutation inconnue : ${nom} (${Object.keys(MUTATIONS).join(', ')})`); process.exit(2); }
  const [cible, [de, vers]] = m;
  const f0 = cible === 'bg' ? bg : inj;
  let s = fs.readFileSync(f0, 'utf8');
  const n = s.split(de).length - 1;
  if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois — la règle a changé de forme, mets la mutation à jour`); process.exit(1); }
  s = s.replace(de, vers);
  const f = path.join(os.tmpdir(), `vrm-mut-cmdconnue-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  return cible === 'bg' ? { bg: f, inj, mutation: nom } : { bg, inj: f, mutation: nom };
}

if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0;
    try { execFileSync(process.execPath, [__filename, '--mutation', nom], { stdio: 'pipe', timeout: 240000 }); } catch (e) { code = e.status || 1; }
    console.log(`${code ? '✅ rouge' : '❌ VERT'} sous la mutation « ${nom} »`);
    if (code) rouges++;
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

const { bg: SRC, inj: INJ, mutation } = sources();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC} · relais : ${path.relative(process.cwd(), INJ) || INJ}${mutation ? ` (mutation « ${mutation} »)` : ''}`);

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ── LA PORTE DU RELAIS D'INJECT.JS, extraite du fichier et EXÉCUTÉE (rien de recopié à la main) ──
function porteRelais() {
  const s = fs.readFileSync(INJ, 'utf8');
  const debut = "      const id = String(d.id || ''), p = String(d.p || '');";
  const fin = '      const h = {};';
  const i = s.indexOf(debut), j = i >= 0 ? s.indexOf(fin, i) : -1;
  if (i < 0 || j < 0) throw new Error('porte du relais introuvable dans inject.js');
  const corps = s.slice(i, j);
  // `d` = la demande de content.js ; `location` = la page qui relaie ; rendu : true = relayée, undefined = jetée.
  return new Function('d', 'location', corps + '\n      return true;');
}

// ── Valeurs FACTICES ──
const UID = '424242', PID = 990001;
const AVANT = '2026-11-22T10:00:00.000Z';
const FINAL = "Commande finalisée - l'acheteur a validé la commande";
const CH = '/escrow-orders/api/v2/current-user/escrow-orders', CH3 = '/escrow-orders/api/v3/current-user/escrow-orders';
const nouvelle = (tx, statut, tus) => ({ transaction_id: tx, escrow_order_id: 880000 + tx, escrow_order_uuid: 'uuid-factice-' + tx, conversation_id: String(660000 + tx),
  title: 'Commande ' + tx, status: statut, transaction_user_status: tus, kind: 'genre_factice', date: '2026-12-16T09:00:00+01:00',
  photo_url: 'https://images1.vinted.net/t/factice/f800/' + tx + '.jpeg', price: { amount: '55.0', currency_code: 'EUR' } });
const page = (l) => ({ my_orders: l, order_details_enabled: true, pagination: { current_page: 1, per_page: 20, total_entries: l.length, total_pages: 1, time: 1765900000 } });
const VENTES = [nouvelle(7101, 'Bordereau envoyé au vendeur', 'needs_action'), nouvelle(7102, FINAL, 'completed'), nouvelle(7103, FINAL, 'completed')];
const ACHATS = [nouvelle(8101, 'Colis disponible au point relais', 'needs_action')];
const article = (id) => ({ id, title: 'Article ' + id, price: { amount: '40.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, photos: [{ url: 'https://images1.vinted.net/t/x/f800/' + id }] });
const ORION = ['alarms', 'downloads', 'windows', 'runtime.onMessageExternal', 'action.openPopup', 'scripting'];

// etat : { domaine, cmd: 'ok'|'forme'|'404', v3: bool (l'adresse apprise répond), orion: bool }
function monter(etat) {
  const domaine = etat.domaine || 'www.vinted.fr';
  const tld = domaine.replace(/^www\.vinted\./, '');
  const lignes = { [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: AVANT, payload: { user: { id: PID, login: 'compte_banc' } } } };
  const reqs = [];   // chaque requête vue par le faux Vinted : { hote, chemin, par: 'page'|'relais' }
  const vinted = (r) => {
    const ch = r.chemin;
    if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
    if (/\/api\/v2\/wardrobe\//.test(ch)) return { status: 200, body: { items: [article(1)], pagination: { total_entries: 1, total_pages: 1 } } };
    if (/\/api\/v2\/my_orders/.test(ch)) return { status: 404, body: { code: 404 } };
    if (ch.startsWith(CH + '?') || ch.startsWith(CH3 + '?')) {
      if (!/^api\.vinted\./.test(r.hote)) return { status: 404, body: { code: 404 } };   // comme le vrai (mesuré le 8 déc.)
      const u = new URL('https://x' + ch), type = u.searchParams.get('type');
      if (ch.startsWith(CH3 + '?') && !etat.v3) return { status: 404, body: { code: 404 } };
      if (ch.startsWith(CH + '?') && etat.cmd === '404') return { status: 404, body: { code: 404 } };
      if (ch.startsWith(CH + '?') && etat.cmd === '500') return { status: 500, body: { code: 500 } };
      if (ch.startsWith(CH + '?') && etat.cmd === 'forme') return { status: 200, body: { orders: { items: type === 'sold' ? VENTES : ACHATS }, meta: {} } };
      return { status: 200, body: page(type === 'sold' ? VENTES : ACHATS) };
    }
    if (/\/api\/v2\/wallet/.test(ch)) return { status: 200, body: {} };
    return { status: 404, body: {} };
  };
  const f = faireFond({ src: SRC, lignes, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: domaine, access_token: 'jeton' }],
    onglets: [{ id: 7, url: `https://${domaine}/member/${PID}`, status: 'complete', active: true, windowId: 1 }],
    retirer: etat.orion ? ORION : [], globales: etat.orion ? { __vrmOrionCompat: true } : undefined,
    vinted: (r) => { reqs.push({ hote: r.hote, chemin: r.chemin, par: 'page' }); return vinted(r); } });
  if (etat.orion) {
    // content.js + inject.js d'Orion : le canal répond, et chaque demande passe par la VRAIE porte du relais.
    const porte = porteRelais();
    f.ctx.chrome.tabs.sendMessage = (tabId, m, cb) => {
      setTimeout(() => {
        if (m && m.vrm === 'canalEtat') { cb({ canal: true, douteux: false, visible: true }); return; }
        if (m && m.vrm === 'fetchPage') {
          const loc = { hostname: domaine, origin: 'https://' + domaine };
          if (porte({ __tag: 'CANCALE_VINTED_REQ', id: m.id, p: m.p, h: m.h }, loc) !== true) { reqs.push({ jetee: true, p: m.p }); cb({ id: m.id, tab: tabId, delai: true }); return; }
          const abs = /^https:\/\//.test(m.p) ? new URL(m.p) : null;
          const r0 = { hote: abs ? abs.hostname : domaine, chemin: abs ? abs.pathname + abs.search : m.p };
          reqs.push(Object.assign({ par: 'relais' }, r0));
          const rep = vinted(r0);
          cb({ id: m.id, tab: tabId, status: rep.status, ok: rep.status >= 200 && rep.status < 300, json: rep.body, origine: 'https://' + domaine });
          return;
        }
        cb(undefined);
      }, 0);
    };
  }
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
  f.ctx.__decalage = 0;
  f.ctx.setTimeout = ((st) => (fn, ms) => st(fn, (ms || 0) >= 1000 ? 5 : Math.min(ms || 0, 2)))(setTimeout);
  f.ctx.domaineVintedOuvert = async () => domaine;
  f.ctx.compteConnecte = async () => UID;
  f.ctx.compteOngletCapte = async () => ({ p: 'vinted', id: UID });
  f.ctx.lienVrmRobot = async () => ({ relie: true });
  const cmdReqs = () => reqs.filter((x) => !x.jetee && x.chemin && /\/escrow-orders\//.test(x.chemin));
  const tx = (type) => ((((f.lignes[`harvest_${UID}_${type}`] || {}).payload || {}).my_orders) || []).map((o) => String(o.transaction_id));
  const journal = () => (Array.isArray(f.store.vrmRobotJournal) ? f.store.vrmRobotJournal : []).filter((e) => e.k === 'commandes');
  const avance = (ms) => { f.ctx.__decalage += ms; };
  return { f, reqs, cmdReqs, tx, journal, avance, tld };
}
let RJ = null;
const texte = (m, e) => (e && RJ ? m.f.ctx.rjEnTexte(RJ.rjPhrase(e), 'fr', Date.now()) : '');
const textes = (m) => m.journal().map((e) => texte(m, e));

(async () => {
  RJ = await import(require('url').pathToFileURL(path.join(ICI, 'src', 'robotJournal.js')).href);

  console.log('\n1. Rien appris de sa page : lue quand même, à l’adresse connue d’avance');
  await essaie('avance', async () => {
    const m = monter({ cmd: 'ok' });
    await m.f.ctx.runActiveUnPassage(); await attendre(80);
    const r = m.cmdReqs();
    dit(r.length > 0 && r.every((x) => x.hote === 'api.vinted.fr' && x.chemin.startsWith(CH + '?')), 'K1 la liste demandée sur api.vinted.fr, à l’adresse connue', JSON.stringify(r));
    dit(r.every((x) => !/[?&]status=/.test(x.chemin)), 'K1 sans filtre de statut deviné', JSON.stringify(r.map((x) => x.chemin)));
    dit(['7101', '7102', '7103'].every((t) => m.tx('orders_sold').includes(t)) && m.tx('orders_purchased').includes('8101'), 'K1 ventes et achats rangés', JSON.stringify([m.tx('orders_sold'), m.tx('orders_purchased')]));
    const t = textes(m);
    dit(t.includes('Relu sur Vinted · Ventes : 3') && t.includes('Relu sur Vinted · Achats : 1'), `K1 le robot : « ${t.join(' » « ') || '(rien)'} »`);
    dit(!t.some((x) => /ouvre Mes commandes|Commandes : pas encore lues/.test(x)), 'K1 jamais « ouvre Mes commandes » quand la liste est lue');
  });

  console.log('\n2. Une adresse apprise (Vinted l’a changée) passe d’abord');
  await essaie('apprise', async () => {
    const m = monter({ cmd: 'ok', v3: true });
    await m.f.ctx.storeHarvest('www.vinted.fr', 'escrow_orders', null, JSON.stringify(page([])), `https://api.vinted.fr${CH3}?page=1&per_page=20&type=sold`, 7, 'GET', 200);
    await m.f.ctx.storeHarvest('www.vinted.fr', 'escrow_orders', null, JSON.stringify(page([])), `https://api.vinted.fr${CH3}?page=1&per_page=20&type=purchased`, 7, 'GET', 200);
    await m.f.ctx.runActiveUnPassage(); await attendre(80);
    const r = m.cmdReqs();
    dit(r.length >= 2 && r.every((x) => x.chemin.startsWith(CH3 + '?') && x.hote === 'api.vinted.fr'), 'K2 seule l’adresse apprise part (l’adresse connue ne repart pas)', JSON.stringify(r.map((x) => x.hote + x.chemin)));
    dit(m.tx('orders_sold').includes('7101'), 'K2 ventes rangées par l’adresse apprise', JSON.stringify(m.tx('orders_sold')));
  });

  console.log('\n3. Vinted rend une autre forme : pas su, et c’est dit');
  await essaie('forme', async () => {
    const m = monter({ cmd: 'forme' });
    await m.f.ctx.runActiveUnPassage(); await attendre(80);
    dit(m.cmdReqs().length > 0, 'K3 la liste a été demandée', JSON.stringify(m.reqs));
    dit(!m.f.lignes[`harvest_${UID}_orders_sold`] && !m.f.lignes[`harvest_${UID}_orders_purchased`], 'K3 rien d’écrit (jamais une liste vide à la place)', JSON.stringify(Object.keys(m.f.lignes)));
    const t = textes(m);
    dit(t.includes('Commandes : réponse de Vinted pas reconnue'), `K3 le robot : « ${t.join(' » « ') || '(rien)'} »`);
    dit(!t.some((x) => /ouvre Mes commandes|Commandes : pas encore lues/.test(x)), 'K3 pas « ouvre Mes commandes » (l’adresse a répondu)');
  });

  console.log('\n4. L’adresse connue en 404 : pause 24 h, et alors seulement « ouvre Mes commandes une fois »');
  await essaie('404', async () => {
    const m = monter({ cmd: '404' });
    await m.f.ctx.runActiveUnPassage(); await attendre(80);
    const n1 = m.cmdReqs().length;
    const t = textes(m);
    dit(n1 > 0, 'K4 la liste a été demandée', JSON.stringify(m.reqs));
    dit(t.includes('Commandes : pas encore lues, VRM réessaie seul'), `K4 le robot : « ${t.join(' » « ') || '(rien)'} »`);
    const p = m.f.store.vrmListeCmdAbsente || {};
    dit(!!(p.sold && p.sold.at) && !!(p.purchased && p.purchased.at), 'K4 la pause est posée (ventes et achats)', JSON.stringify(p));
    m.avance(10 * 60000);
    m.f.ctx.__decalage += 0;
    await m.f.ctx.runActiveUnPassage(); await attendre(80);
    dit(m.cmdReqs().length === n1, `K4 au passage suivant (10 min), l’adresse connue n’est pas redemandée (${m.cmdReqs().length - n1} de plus)`);
    m.avance(25 * 3600000);
    await m.f.ctx.runActiveUnPassage(); await attendre(80);
    dit(m.cmdReqs().length > n1, 'K4 après 24 h, redemandée', JSON.stringify(m.cmdReqs().length));
  });

  console.log('\n4b. L’adresse connue en panne (500) : ni pause ni « ouvre Mes commandes » (ce n’est pas un geste de sa part)');
  await essaie('500', async () => {
    const m = monter({ cmd: '500' });
    await m.f.ctx.runActiveUnPassage(); await attendre(80);
    const t = textes(m);
    dit(m.cmdReqs().length > 0, 'K4b la liste a été demandée');
    dit(!t.some((x) => /ouvre Mes commandes|Commandes : pas encore lues/.test(x)), `K4b pas « ouvre Mes commandes » (« ${t.join(' » « ') || 'rien'} »)`);
    dit(!(m.f.store.vrmListeCmdAbsente || {}).sold, 'K4b aucune pause de 24 h', JSON.stringify(m.f.store.vrmListeCmdAbsente));
  });

  console.log('\n5. Onglet www.vinted.it : l’hôte d’API de CE domaine, jamais celui d’un autre');
  await essaie('domaine', async () => {
    const m = monter({ cmd: 'ok', domaine: 'www.vinted.it' });
    await m.f.ctx.runActiveUnPassage(); await attendre(80);
    const r = m.cmdReqs();
    dit(r.length > 0 && r.every((x) => x.hote === 'api.vinted.it'), 'K5 seulement api.vinted.it', JSON.stringify(r.map((x) => x.hote)));
    // (les chemins relatifs partent de la page elle-même : seule l'adresse entière des commandes nomme un hôte)
    const fr = m.reqs.filter((x) => /escrow-orders/.test(String(x.chemin || '') + String(x.p || '')) && /vinted\.fr/.test(String(x.hote || '') + String(x.p || ''))); dit(!fr.length, 'K5 la liste des commandes jamais vers vinted.fr', JSON.stringify(fr.slice(0, 4)));
  });

  console.log('\n6. Orion : par le relais de la page (la vraie porte d’inject.js)');
  await essaie('orion', async () => {
    const m = monter({ cmd: 'ok', orion: true });
    await m.f.ctx.runActiveUnPassage(); await attendre(120);
    const r = m.cmdReqs();
    dit(r.length > 0 && r.every((x) => x.par === 'relais' && x.hote === 'api.vinted.fr'), 'K6 la liste relayée par la page jusqu’à api.vinted.fr', JSON.stringify(m.reqs.filter((x) => x.jetee || /escrow/.test(String(x.chemin || '')))));
    dit(m.tx('orders_sold').includes('7101'), 'K6 ventes rangées sur Orion', JSON.stringify(m.tx('orders_sold')));
    dit(textes(m).includes('Relu sur Vinted · Ventes : 3'), `K6 le robot : « ${textes(m).join(' » « ') || '(rien)'} »`);
  });
  await essaie('porte', async () => {
    const porte = porteRelais();
    const fr = { hostname: 'www.vinted.fr', origin: 'https://www.vinted.fr' }, it = { hostname: 'www.vinted.it', origin: 'https://www.vinted.it' };
    const d = (p) => ({ __tag: 'CANCALE_VINTED_REQ', id: 'r1', p });
    const cas = [
      ['relatif /api/v2', d('/api/v2/users/current'), fr, true],
      ['adresse connue, même domaine', d(`https://api.vinted.fr${CH}?page=1&per_page=20&type=sold`), fr, true],
      ['adresse connue v3, même domaine', d(`https://api.vinted.it${CH3}?page=1&type=sold`), it, true],
      ['hôte d’API d’un autre domaine (.fr depuis .it)', d(`https://api.vinted.fr${CH}?page=1&type=sold`), it, undefined],
      ['autre adresse entière sur l’hôte d’API', d('https://api.vinted.fr/api/v2/users/current'), fr, undefined],
      ['http', d(`http://api.vinted.fr${CH}?page=1`), fr, undefined],
      ['identifiant dans l’adresse', d(`https://a:b@api.vinted.fr${CH}?page=1`), fr, undefined],
      ['autre site', d(`https://api.vinted.fr.exemple.com${CH}`), fr, undefined],
    ];
    for (const [nom, dd, loc, attendu] of cas) dit(porte(dd, loc) === attendu, `K6 porte : ${nom} ⇒ ${attendu ? 'relayée' : 'jetée'}`);
  });

  console.log(`\n${ok} vérifiés, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
