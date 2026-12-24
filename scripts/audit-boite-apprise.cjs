// ════════════════════════════════════════════════════════════════════════════
//  LA BOÎTE DE MESSAGES APPRISE DE SA PAGE (16 déc., extension 5.676.0, `boiteapprise`)
//
//  L'alerte du 16 déc. : « Les messages ne sont plus lus depuis le 14 déc. : Vinted a
//  changé une adresse (/api/v2/inbox répond 404 sur 3 comptes). » La nouvelle adresse
//  n'est PAS devinée : la page de ses messages la demande elle-même ; l'extension
//  l'apprend de cette réponse et s'en sert ensuite. On EXÉCUTE le vrai `background.js`
//  (`_fond-vm.cjs`) et le vrai `inject.js` + `content.js` (Chromium) :
//   A1. l'ancienne adresse répond 404 (lecture KO, écriture OK) : la boîte rangée reste
//       ENTIÈRE (« rien lu » ≠ « rien »), le 404 est noté et posé (§4.9) ;
//   A2. la visite suivante ne redemande RIEN (ni l'ancienne, ni une adresse devinée) ;
//       la raison dite : « Ouvre tes messages sur vinted.fr une fois » ;
//   A3. SA page reçoit sa boîte à une autre adresse, d'une autre forme : la boîte est
//       rangée (comprise défensivement) et l'adresse APPRISE (hôte, chemin de mots,
//       noms des paramètres — aucune valeur) ;
//   A4. la visite suivante lit la boîte à l'adresse apprise, plus jamais l'ancienne ;
//   A5. une réponse d'une forme inconnue : rien rangé, `null` (jamais une liste vide),
//       la FORME notée (clés et types, aucune valeur) ;
//   A6. l'adresse apprise répond 404 : elle est oubliée (la page la réapprendra) ;
//   A7. la relecture demandée par l'app (Messages) : rien d'appris et l'ancienne morte
//       ⇒ rien ne part, la raison rendue ;
//   A8. ce qui ne s'apprend jamais : les notifications, un chemin avec un n° ou un uuid,
//       un autre site, l'ancienne adresse ;
//   B.  inject.js + content.js (Chromium) : sur la page de SES messages, la réponse de la
//       boîte part au fond comme la boîte ; ailleurs, ou les notifications, non.
//  Données et adresses INVENTÉES (le dépôt est public ; `/messagerie-banc/…` n'est pas
//  une adresse de Vinted : le banc prouve qu'on apprend CE QUE LA PAGE DEMANDE).
//  Usage : node scripts/audit-boite-apprise.cjs [--src background.js] [--mutation nom] [--sans-navigateur]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // l'ancienne adresse morte serait redemandée à chaque visite (on martèle)
  pause: [[`return !!(s && s.at) && age >= 0 && age < BOITE_PAUSE_MS;`, `return false;`]],
  // la page révélerait l'adresse sans qu'elle soit apprise
  apprendre: [[`    if (routeBoiteDepuis(sourceUrl)) await apprendreRouteBoite(sourceUrl, parsed);`, `    if (false) await apprendreRouteBoite(sourceUrl, parsed);`]],
  // une forme inconnue deviendrait une boîte vide
  vide: [[`  if (!t) return null;
  const pag`, `  if (!t) return { conversations: [] };
  const pag`]],
  // les notifications pourraient être apprises comme la boîte
  notif: [[` || segs.some((s) => /notification/i.test(s))) return null;`, `) return null;`]],
  // la route apprise ne serait jamais oubliée sur un 404
  // 5.681 (revue F4) : un objet numéroté quelconque (modèles de messages) redeviendrait une conversation de la boîte
  conv: [[`return !!idConvBoite(c) && personneBoite(c) && ['updated_at', 'unread', 'description', 'last_message'].some((k) => c[k] !== undefined);`, `return !!idConvBoite(c);`]],
  oubli: [[`    if (adr.appris) { await oublierRouteBoite(); noterDiag('lecture_boite_apprise_' + st); }`, `    if (adr.appris) { noterDiag('lecture_boite_apprise_' + st); }`]],
};
function sourceAJuger() {
  const src = cheminSource();
  const i = process.argv.indexOf('--mutation');
  if (i < 0) return { src, mutation: '' };
  const nom = process.argv[i + 1];
  const regles = MUTATIONS[nom];
  if (!regles) { console.log(`mutation inconnue : ${nom} (${Object.keys(MUTATIONS).join(', ')})`); process.exit(2); }
  let s = fs.readFileSync(src, 'utf8');
  for (const [de, vers] of regles) {
    const n = s.split(de).length - 1;
    if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois — la règle a changé de forme, mets la mutation à jour`); process.exit(1); }
    s = s.replace(de, vers);
  }
  const f = path.join(os.tmpdir(), `vrm-mut-boite-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  return { src: f, mutation: nom };
}
const { src: SRC, mutation } = sourceAJuger();
const DOSSIER_EXT = path.dirname(SRC.includes('vrm-mut-') ? cheminSource() : SRC);
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };

const UID = '515151', PID = 880001;
const AVANT = '2026-12-13T09:00:00.000Z';
const SECRET = 'texte-prive-du-banc';
const NOUVELLE = 'https://www.vinted.fr/messagerie-banc/v9/fils?page=1&limit=20';
const U1 = '0b7c1f9e-1111-4a2b-9c3d-000000000001', U2 = '0b7c1f9e-2222-4a2b-9c3d-000000000002';
// La boîte rangée avant la panne (forme d'avant, mesurée le 8 déc. : id numérique, unread, updated_at, description…).
const ancienne = (id) => ({ id, description: 'Paire ' + id, unread: false, updated_at: AVANT, opposite_user: { id: 1, login: 'acheteur_banc', photo: null }, item_photos: [] });
// La boîte d'une AUTRE forme (inventée) : la liste n'est plus sous `conversations`, l'identité est l'uuid + `core_id_deprecated`.
const neuve = (u, core, quand) => ({ id: u, core_id_deprecated: core, updated_at: quand, unread: true, description: 'Fil ' + core, opposite_user: { id: 2, login: 'acheteur_neuf', photo: null } });

function monter(etat) {
  const lignes = {
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: AVANT, payload: { user: { id: PID, login: 'compte_banc' } } },
    [`harvest_${UID}_inbox`]: { type: 'inbox', uid: UID, domain: 'www.vinted.fr', capturedAt: AVANT, nItems: 2, payload: { conversations: [ancienne(4001), ancienne(4002)] } },
  };
  // (23 déc., ext. 5.794 `arretvisible`) La nouvelle boîte (`api.vinted.fr/messaging/main/inbox`) est maintenant dans la table
  //    intégrée : ce banc juge le cas où ELLE AUSSI est morte (posée « morte » à l'instant, comme après son 404) — alors tout
  //    se passe comme le 16 déc. Le cas « nouvelle vivante » est jugé par scripts/audit-arret-fantome.cjs (D1-D3).
  const f = faireFond({ src: SRC, lignes, connecte: UID, store: etat.nouvelleVivante ? {} : { vrmBoiteNouvelleMorte: { at: Date.now(), st: 404 } }, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
    onglets: [{ id: 7, url: 'https://www.vinted.fr/member/' + PID, status: 'complete' }],
    vinted: (r) => {
      const ch = r.chemin;
      if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
      if (/\/api\/v2\/wardrobe\//.test(ch)) return { status: 200, body: { items: [], pagination: { total_entries: 0, total_pages: 1 } } };
      if (/\/api\/v2\/inbox/.test(ch)) return { status: 404, body: { code: 404, message: 'Not found' } };
      if (/^\/messagerie-banc\/v9\/fils/.test(ch)) {
        if (etat.nouvelle404) return { status: 404, body: { code: 404 } };
        if (etat.formeInconnue) return { status: 200, body: { autre: { truc: SECRET, n: 3 } } };
        return { status: 200, body: { resultat: { fils: [neuve(U2, 4003, '2026-12-16T08:00:00.000Z'), neuve(U1, 4001, '2026-12-15T08:00:00.000Z')] }, pagination: { current_page: 1 } } };
      }
      return { status: 404, body: {} };
    } });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
  f.ctx.__decalage = 0;
  f.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
  const avance = (ms) => { f.ctx.__decalage += ms; };
  const req = (re) => f.j.vinted.filter((x) => re.test(x.chemin)).length;
  const boite = () => (((f.lignes[`harvest_${UID}_inbox`] || {}).payload || {}).conversations || []);
  const ids = () => boite().map((c) => String(c.id)).sort().join(',');
  return { f, avance, req, boite, ids };
}
const PHRASE = /Ouvre tes messages sur vinted\.fr une fois/;

(async () => {
  console.log('\n── A1-A2. L’ancienne adresse répond 404, rien d’appris');
  const m = monter({});
  await essaie('A1-A2', async () => {
    await m.f.ctx.runActiveUnPassage();
    const n1 = m.req(/\/api\/v2\/inbox/);
    dit(n1 >= 1, 'la moisson a demandé l’ancienne boîte une fois', `${n1} requête(s)`);
    dit(m.ids() === '4001,4002' && (m.f.lignes[`harvest_${UID}_inbox`] || {}).capturedAt === AVANT, 'A1. la boîte rangée reste ENTIÈRE, date inchangée (rien lu ≠ rien)', `${m.ids()} · ${(m.f.lignes[`harvest_${UID}_inbox`] || {}).capturedAt}`);
    const st = m.f.store.vrmBoiteAbsente || null;
    dit(!!(st && st.st === 404) && m.f.j.diags.includes('lecture_boite_absente'), 'A1. le 404 est NOTÉ et posé dans chrome.storage.local (§4.9)', JSON.stringify(st));
    m.avance(30 * 60000);
    const avant = m.f.j.vinted.length;
    await m.f.ctx.runActiveUnPassage();
    const apres = m.f.j.vinted.slice(avant);
    dit(m.req(/\/api\/v2\/inbox/) === n1, 'A2. < 24 h : l’ancienne adresse n’est PLUS redemandée', `${m.req(/\/api\/v2\/inbox/) - n1} de plus`);
    dit(!apres.some((x) => /inbox|messag|conversation|thread|fils/i.test(x.chemin)), 'A2. aucune adresse de boîte DEVINÉE n’est essayée', JSON.stringify(apres.map((x) => x.chemin)));
    let a = null; try { a = await m.f.ctx.adresseBoite('www.vinted.fr', 1, 30); } catch (e) { a = { erreur: String(e) }; }
    dit(!!(a && !a.chemin && PHRASE.test(String(a.raison || ''))), 'A2. la raison dite : « Ouvre tes messages sur vinted.fr une fois »', JSON.stringify(a));
  });

  console.log('\n── A7. La relecture demandée par l’app pendant la panne');
  await essaie('A7', async () => {
    const avant = m.f.j.vinted.length;
    let r = null; try { r = await m.f.ctx.lireBoitePourApp({ vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' }, '/api/v2/inbox?page=1&per_page=20', UID); } catch (e) { r = { erreur: String(e) }; }
    dit(!!(r && r.ok === false && PHRASE.test(String(r.raison || '')) && m.f.j.vinted.length === avant), 'A7. rien ne part, la raison est rendue à l’app', JSON.stringify(r));
  });

  console.log('\n── A3-A4. SA page reçoit sa boîte ailleurs, d’une autre forme');
  await essaie('A3-A4', async () => {
    const corps = { resultat: { fils: [neuve(U2, 4003, '2026-12-16T07:00:00.000Z'), neuve(U1, 4001, '2026-12-15T07:00:00.000Z')] }, pagination: { current_page: 1 } };
    await m.f.ctx.storeHarvest('www.vinted.fr', 'inbox', null, JSON.stringify(corps), NOUVELLE, 7, 'GET', 200);
    dit(m.ids() === '4001,4002,4003', 'A3. la boîte de la page est RANGÉE (comprise par son identité, fusionnée)', m.ids());
    const c3 = m.boite().find((c) => String(c.id) === '4003') || {};
    dit(c3.uuid === U2, 'A3. l’uuid de la conversation est gardé à côté de son n°', JSON.stringify(c3));
    const rt = m.f.store.vrmRouteBoite || null;
    dit(!!(rt && rt.hote === 'www' && rt.chemin === '/messagerie-banc/v9/fils' && rt.page === 'page' && rt.parPage === 'limit'), 'A3. l’adresse est APPRISE (hôte, chemin, noms des paramètres)', JSON.stringify(rt));
    dit(!/4003|acheteur|Fil |0b7c1f9e/.test(JSON.stringify(rt || {})), 'A3. aucune valeur dans ce qui est appris (clés et types seulement)', JSON.stringify(rt || {}).slice(0, 200));
    m.avance(30 * 60000);
    const n0 = m.req(/\/api\/v2\/inbox/), nn = m.req(/^\/messagerie-banc\/v9\/fils/);
    await m.f.ctx.runActiveUnPassage();
    const lus = m.f.j.vinted.filter((x) => /^\/messagerie-banc\/v9\/fils/.test(x.chemin)).slice(nn);
    dit(lus.length >= 1 && /[?&]page=1(&|$)/.test(lus[0].chemin) && /[?&]limit=30(&|$)/.test(lus[0].chemin), 'A4. la visite suivante lit la boîte à l’adresse APPRISE', JSON.stringify(lus.map((x) => x.chemin)));
    dit(m.req(/\/api\/v2\/inbox/) === n0, 'A4. l’ancienne adresse n’est plus demandée', `${m.req(/\/api\/v2\/inbox/) - n0} de plus`);
    const c3b = m.boite().find((c) => String(c.id) === '4003') || {};
    dit(c3b.updated_at === '2026-12-16T08:00:00.000Z', 'A4. la boîte relue à l’adresse apprise est rangée', JSON.stringify(c3b));
  });

  console.log('\n── A5. Une forme inconnue');
  await essaie('A5', async () => {
    const m5 = monter({ formeInconnue: true });
    const avant = m5.ids();
    let n = 'pas appelé'; try { n = m5.f.ctx.boiteNormalisee({ autre: { truc: SECRET, n: 3 } }); } catch (e) { n = String(e); }
    dit(n === null, 'A5. une réponse pas comprise rend `null`, jamais une liste vide', JSON.stringify(n));
    await m5.f.ctx.storeHarvest('www.vinted.fr', 'inbox', null, JSON.stringify({ autre: { truc: SECRET, n: 3 } }), NOUVELLE, 7, 'GET', 200);
    dit(m5.ids() === avant, 'A5. rien n’est rangé : la boîte d’avant reste entière', m5.ids());
    const fo = m5.f.store.vrmFormeBoite || null;
    dit(!!(fo && Array.isArray(fo.forme) && fo.forme.some((k) => /autre\.truc:string/.test(k))), 'A5. sa FORME est notée (clés et types)', JSON.stringify(fo));
    dit(!JSON.stringify(fo || {}).includes(SECRET) && !m5.f.store.vrmRouteBoite, 'A5. aucune valeur notée, rien appris d’une forme pas comprise', JSON.stringify(fo || {}).slice(0, 200));
  });

  console.log('\n── A6. L’adresse apprise répond 404 à son tour');
  await essaie('A6', async () => {
    const e = {};
    const m6 = monter(e);
    await m6.f.ctx.storeHarvest('www.vinted.fr', 'inbox', null, JSON.stringify({ resultat: { fils: [neuve(U1, 4001, '2026-12-15T07:00:00.000Z')] } }), NOUVELLE, 7, 'GET', 200);
    dit(!!m6.f.store.vrmRouteBoite, 'apprise d’abord');
    e.nouvelle404 = true;
    m6.avance(30 * 60000);
    await m6.f.ctx.runActiveUnPassage();
    dit(!m6.f.store.vrmRouteBoite && m6.f.j.diags.includes('lecture_boite_apprise_404'), 'A6. elle est OUBLIÉE (la page la réapprendra), et c’est noté', JSON.stringify(m6.f.store.vrmRouteBoite || null));
  });

  console.log('\n── A8. Ce qui ne s’apprend jamais');
  await essaie('A8', async () => {
    const R = (u) => { try { return m.f.ctx.routeBoiteDepuis(u); } catch (e) { return 'erreur'; } };
    dit(R('https://www.vinted.fr/inbox-notifications/v1/notifications?page=1') === null, 'A8. les notifications (la cloche) ne sont pas la boîte');
    dit(R('https://api.vinted.fr/messaging/main/conversations/' + U1) === null && R('https://www.vinted.fr/inbox/123456') === null, 'A8. un chemin avec un uuid ou un n° (une conversation) n’est pas la boîte');
    dit(R('https://www.exemple.com/messagerie-banc/v9/fils') === null && R('http://www.vinted.fr/messagerie-banc/v9/fils') === null, 'A8. un autre site, ou sans https, jamais');
    dit(R('https://www.vinted.fr/api/v2/inbox?page=1') === null, 'A8. l’ancienne adresse n’est pas une adresse apprise');
    dit(!!(R(NOUVELLE) && R(NOUVELLE).chemin === '/messagerie-banc/v9/fils'), 'A8. l’adresse que la page a demandée, oui', JSON.stringify(R(NOUVELLE)));
  });

  console.log('\n── A9. (5.681, revue F4) Des objets numérotés qui ne sont PAS des conversations');
  await essaie('A9', async () => {
    const m9 = monter({});
    const modeles = { message_templates: [{ id: 5, title: 'Merci', body: 'Merci pour ton achat !' }, { id: 6, title: 'Envoi', body: 'Envoyé demain' }] };
    let n = 'pas appelé'; try { n = m9.f.ctx.boiteNormalisee(modeles); } catch (e) { n = String(e); }
    dit(n === null, 'A9. des modèles de messages (n°, sans personne en face) ne sont pas la boîte : `null`', JSON.stringify(n));
    let n2 = 'pas appelé'; try { n2 = m9.f.ctx.boiteNormalisee([{ id: 7, opposite_user: { id: 3 } }]); } catch (e) { n2 = String(e); }
    dit(n2 === null, 'A9. un objet avec une personne mais aucun champ de fil (ni date, ni « lu », ni description) : `null`', JSON.stringify(n2));
    const avant = m9.ids();
    await m9.f.ctx.storeHarvest('www.vinted.fr', 'inbox', null, JSON.stringify(modeles), 'https://www.vinted.fr/api/v2/message_templates', 7, 'GET', 200);
    dit(!m9.f.store.vrmRouteBoite && m9.ids() === avant, 'A9. rien n’est appris ni rangé (la boîte d’avant reste entière)', JSON.stringify(m9.f.store.vrmRouteBoite || null));
  });

  if (!process.argv.includes('--sans-navigateur') && !mutation) await essaie('B', async () => {
    console.log('\n── B. inject.js + content.js : la boîte que la page reçoit part au fond');
    const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
    const INJ = fs.readFileSync(path.join(DOSSIER_EXT, 'inject.js'), 'utf8');
    const REL = fs.readFileSync(path.join(DOSSIER_EXT, 'content.js'), 'utf8');
    const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
    try {
      const essai = async (pagePath) => {
        const ctx = await nav.newContext(); const pg = await ctx.newPage();
        await pg.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>page</body></html>' }));
        await pg.route('**/messagerie-banc/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ resultat: { fils: [neuve(U1, 4001, AVANT)] } }) }));
        await pg.route('**/api/v2/message_templates**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message_templates: [{ id: 5, title: 'Merci', body: 'Merci pour ton achat !' }] }) }));
        await pg.route('**/inbox-notifications/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ notifications: [{ id: 99, body: 'x' }] }) }));
        await pg.goto('https://www.vinted.fr' + pagePath, { waitUntil: 'domcontentloaded' });
        await pg.evaluate(() => { window.__recu = []; window.chrome = { runtime: { getURL: (f) => 'about:blank#' + f, sendMessage: (m) => { window.__recu.push(m); }, id: 'banc' } }; });
        await pg.addScriptTag({ content: REL });
        await pg.addScriptTag({ content: INJ });
        await pg.evaluate(async () => {
          try { await (await fetch('/messagerie-banc/v9/fils?page=1&limit=20')).text(); } catch (_) {}
          try { await (await fetch('/inbox-notifications/v1/notifications?page=1')).text(); } catch (_) {}
          try { await (await fetch('/api/v2/message_templates')).text(); } catch (_) {}
          await new Promise((res) => { const x = new XMLHttpRequest(); x.open('GET', '/messagerie-banc/v9/fils?page=2&limit=20'); x.onloadend = res; x.send(); });
        });
        await pg.waitForTimeout(600);
        const recu = (await pg.evaluate(() => window.__recu || [])).filter((m) => m && m.kind === 'harvest');
        await ctx.close();
        return recu;
      };
      const surInbox = await essai('/inbox');
      const boites = surInbox.filter((m) => m.type === 'inbox' && /messagerie-banc/.test(m.url));
      dit(boites.length >= 2, 'B. sur la page de SES messages, la boîte part au fond comme la boîte (fetch ET XHR)', JSON.stringify(surInbox.map((m) => [m.type, m.url])));
      dit(!!(boites[0] && boites[0].from === 'cancale-content' && boites[0].httpStatus === 200 && boites[0].method === 'GET'), 'B. elle traverse content.js, avec son statut et sa méthode', JSON.stringify(boites[0] ? { from: boites[0].from, st: boites[0].httpStatus, m: boites[0].method } : null));
      dit(!surInbox.some((m) => m.type === 'inbox' && /notification/.test(m.url)), 'B. les notifications ne partent pas comme la boîte');
      dit(!surInbox.some((m) => m.type === 'inbox' && /message_templates/.test(m.url)), 'B. (5.681, revue F4) des modèles de messages ne partent pas comme la boîte', JSON.stringify(surInbox.map((m) => [m.type, m.url])));
      const ailleurs = await essai('/member/' + PID);
      dit(!ailleurs.some((m) => m.type === 'inbox'), 'B. hors de la page des messages, rien n’est pris pour la boîte', JSON.stringify(ailleurs.map((m) => [m.type, m.url])));
    } finally { await nav.close(); }
  });

  console.log(`\n${ko ? '❌' : '✅'} ${ok} contrôle(s) bon(s), ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
