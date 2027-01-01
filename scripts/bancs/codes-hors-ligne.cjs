// ── BANC : CODES DE RETRAIT HORS LIGNE (G9) ─────────────────────────────────
// Au point relais, le réseau passe mal. Si la base ne répond pas, l'app bascule
// sur BaseInjoignable — et sans ce chantier, il ne voit plus SES codes. On en
// garde une copie LOCALE : phase 1 (base up) les lit → cache écrit ; phase 2
// (base KO) les affiche depuis le cache — dès la panne COURTE (badge « Hors ligne », 21 déc.) comme pendant la panne longue
// (sa carte) ; phase 3 : réseau coupé. Données INVENTÉES (vit dans le dépôt). `BANC_DIST=` : une autre construction.
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const { attendreCoffrePage } = require('./_coffre.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
// (21 déc.) LE DESIGN DE JULIEN, pas le DOM d'échafaudage d'avant le 17 nov. (`vrm_banc_dom_ancien`, posé par _garde-reseau.cjs
// sans ce choix) : c'est dans l'app qu'il ouvre au comptoir que le code doit se lire. (Le « Achats / Achats » vu hors ligne venait
// de ce DOM d'avant, que personne n'ouvre plus.) `BANC_DESIGN_V2=ancien` pour le rejouer.
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const SHOTS_HL = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-codes-hors-ligne');   // captures du démarrage à froid (hors du dépôt)
fs.mkdirSync(SHOTS_HL, { recursive: true });
const PORT = Number(process.env.BANC_PORT || 4376);
const auj = new Date();

const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
// Un colis à retirer, vu par email transporteur : code 1234, Mondial Relay.
// (10 nov., lot AY) La VRAIE forme d'une ligne de suivi (`type`, `subject`, `emailAt`, `arriveLe` — §6.3) :
// sans elles la règle « le sujet d'abord » ne la classe pas à retirer et la copie n'était jamais écrite
// (rouge sur main en phases 1 et 2 pour cette seule raison).
const TRACK = { type: 'suivi', status: 'available', statusLabel: 'Arrivé au point de retrait', code: '1234',
  lieu: 'Phone Cash Cancale', carrier: 'mondialrelay', suivi: 'MR123456', artTitle: 'Nike Air Max 1',
  subject: 'Votre colis MR123456 est disponible', consigne: false, account: 'compte_test',
  receivedAt: auj.toISOString(), emailAt: auj.toISOString(), arriveLe: auj.toISOString() };
// (10 nov., lot AY) La phase « réseau coupé » rouvre l'app À FROID : la porte hors ligne (lot D) ne laisse
// passer qu'une session dont le jeton dit le même compte (`sub`), vérifiée sur l'appareil, avec le dernier
// état de l'abonnement lu. Le banc range donc SA session (un jeton de la forme JWT) et sert
// `/api/compte?mode=abonnement` — avant, la porte refusait (« Vérification indisponible ») : rouge sur main.
const UID = '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const JETON = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: UID, aal: 'aal1', exp: Math.floor(Date.now() / 1000) + 86400 })}.signature-de-banc`;
const SESSION = { access_token: JETON, refresh_token: 'r-codes-hors-ligne', expires_at: Date.now() + 864e5, totp: [], user: { id: UID, email: 'banc@vrm.test', totp: [] } };
const rows = [
  { id: 'main', data: {} },
  { id: 'email_track_mondial_relay_MR123456', data: TRACK },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: auj.toISOString(), payload: { my_orders: [] } } },
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 140)); } };

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul'); process.exit(1); });
srv.listen(PORT);

const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : v;
  }
  return out;
};

async function main() {
  // (1er déc.) La liste des morceaux rangés pour le hors-ligne tient sous la borne du service worker (sinon les derniers ne
  // sont jamais rangés : l'écran rouvert sans réseau tombe sur « Mettre à jour VRM »).
  try {
    const liste = JSON.parse(fs.readFileSync(path.join(DIST, 'hors-ligne-assets.json'), 'utf8'));
    const borne = Number((/const MAX_MORCEAUX_HL = (\d+)/.exec(fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8')) || [])[1]);
    dit(Array.isArray(liste.fichiers) && borne > 0 && liste.fichiers.length <= borne, `les ${liste.fichiers.length} morceaux du hors-ligne tiennent sous la borne du service worker (${borne})`);
  } catch (e) { dit(false, 'la liste des morceaux du hors-ligne se lit', String(e && e.message)); }
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }].filter((v) => !process.env.VUES || String(process.env.VUES).split(',').includes(String(v.width)))) {
      const T = vp.width < 600 ? '📱' : '🖥️';
      await essaie(`${T} hors ligne`, async () => {
        const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
        const pg = await ctx.newPage();
        let baseDown = false;
        await pg.addInitScript(({ sess, uid }) => { try { if (!localStorage.getItem('vrm_session')) { localStorage.setItem('vrm_session', JSON.stringify(sess)); localStorage.setItem('vrm_local_owner', uid); } localStorage.setItem('schema_cloisonne', '1'); } catch (_) {} }, { sess: SESSION, uid: UID });
        // (21 déc.) Aucune requête ne sort du banc (garde réseau : `continue()` joignait la vraie base, auth/v1/settings) ; l'auth est
        // enregistrée APRÈS le filet de l'extérieur — Playwright essaie la DERNIÈRE route d'abord (§6.6), elle passait derrière lui.
        await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
        await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(/\/auth\/v1\/user/.test(r.request().url()) ? SESSION.user : /\/auth\/v1\/settings/.test(r.request().url()) ? { external: {}, disable_signup: false } : { access_token: JETON, refresh_token: SESSION.refresh_token, expires_in: 86400, user: SESSION.user }) }));
        await pg.route('**/rest/v1/**', (route) => {
          if (baseDown) return route.fulfill({ status: 522, contentType: 'text/html', headers: { 'access-control-allow-origin': '*' }, body: '<html>error</html>' });
          const u = decodeURIComponent(metaVersData(route.request().url()));
          const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
          if (route.request().method() !== 'GET') return j([]);
          if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
          if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
          const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
          const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: auj.toISOString(), cap: r.data.capturedAt });
          // (10 nov.) La relecture ENTIÈRE par identités (`id=in.(…)`, la forme de la vraie lecture des suivis) :
          // le banc rendait [] — aucun colis n'arrivait à l'écran.
          const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
          if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
          const eq = /id=eq\.([^&]*)/.exec(u);
          if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
          const lk = /id=like\.([^&]*)/.exec(u);
          if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
          return j([]);
        });
        await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, acces: true, statut: 'active', configure: true }) : '{"pret":true}' }));

        // ── Phase 1 : base UP, on ouvre « À retirer » → le cache s'écrit ───────
        // (1er déc.) « À retirer » vit en tête d'Achats (11 nov., lot DJ3) : `?tab=cat_bord` mène désormais à Ventes, où rien n'est
        // à retirer — le banc était rouge sur main pour cette seule raison.
        await pg.goto(`http://localhost:${PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
        // (3 nov.) On attend l'ÉTAT (la copie écrite), jamais un délai fixe : sous
        // charge l'écran Colis met plus de 2,5 s à publier (le banc était rouge
        // sur main pour cette seule raison).
        // (1er déc., lot retraits-hors-ligne) La copie est CHIFFRÉE par compte (src/coffreHorsLigne.js) : elle se relit avec la
        // clé de CE compte (scripts/bancs/_coffre.cjs) — et le code n'apparaît JAMAIS en clair sur l'appareil.
        const cache = await attendreCoffrePage(pg, UID, 'vrm_codes_hors_ligne', (c) => c && Array.isArray(c.codes) && c.codes.some((x) => x.code === '1234'), 20000);
        dit(cache && Array.isArray(cache.codes) && cache.codes.some((x) => x.code === '1234'), `${T} phase 1 (base up) : le code 1234 est gardé en local`, cache ? JSON.stringify(cache.codes) : 'pas de cache');
        const clair = await pg.evaluate(() => { const t = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); t.push(k + '=' + localStorage.getItem(k)); } return { code: t.some((x) => /^vrm_(codes_hors_ligne|hl_photo_)/.test(x) && /1234|Phone Cash/.test(x)), chiffre: /"c":"c1"/.test(localStorage.getItem('vrm_codes_hors_ligne') || '') }; });
        dit(!clair.code && clair.chiffre, `${T} phase 1 : la copie gardée est chiffrée (ni le code ni le lieu en clair sur l'appareil)`, JSON.stringify(clair));

        // ── Phase 2 : base KO (elle RÉPOND une erreur, 522), on recharge ────
        // (21 déc.) Depuis le 17 déc. (Julien : « exactement pareil, simplement marqué hors ligne »), une panne de MOINS d'une heure n'a
        // plus de carte : le badge « Hors ligne » et un repère caché (`data-base-injoignable="courte"`). Les CODES, eux, doivent rester
        // lisibles dès la première minute — au comptoir, c'est le seul geste (avant : rien pendant une heure). Puis la panne LONGUE.
        baseDown = true;
        const panne = async (heures) => {
          await pg.evaluate((h) => { try { if (h) localStorage.setItem('vrm_base_ko_depuis', new Date(Date.now() - h * 3600e3).toISOString()); else localStorage.removeItem('vrm_base_ko_depuis'); } catch (_) {} }, heures);
          await pg.goto(`http://localhost:${PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
          // On attend l'ÉTAT (la panne mesurée), jamais un délai fixe : sous charge, les trois essais de la sonde dépassent 2,5 s.
          // (31 déc., v19) Une base qui RÉPOND une erreur est du « hors ligne » comme les autres (src/horsLigneRegle.js) : l'écran du jour reste,
          // avec sa ligne ; la carte à part ne vient qu'après une heure. Le code se juge VISIBLE, dans l'écran ou dans la carte.
          await pg.waitForFunction((l) => !!document.querySelector(l ? '[data-base-injoignable="vendeur"],[data-base-injoignable="proprio"]' : '[data-hors-ligne-badge]'), !!heures, { timeout: 20000 }).catch(() => {});
          await pg.waitForFunction(() => /1234/.test(document.body.innerText || ''), null, { timeout: 8000 }).catch(() => {});
          return pg.evaluate(() => {
            const m = document.querySelector('[data-base-injoignable]'), bloc = document.querySelector('[data-codes-hors-ligne]');
            const visible = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
            const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let lu = '';
            while (w.nextNode()) if (/1234/.test(w.currentNode.data) && visible(w.currentNode.parentElement)) { lu = w.currentNode.data; break; }
            return { forme: m ? m.getAttribute('data-base-injoignable') : null, aBloc: visible(bloc), texte: bloc ? bloc.innerText : '', lu, badges: document.querySelectorAll('[data-hors-ligne-badge]').length };
          });
        };
        const courte = await panne(0);
        dit((courte.forme === null || courte.forme === 'courte') && courte.badges === 1, `${T} phase 2 : panne de la base de moins d'une heure — UNE ligne « Hors ligne », pas de carte`, JSON.stringify({ forme: courte.forme, badges: courte.badges }));
        dit(/1234/.test(courte.lu), `${T} phase 2 : le code 1234 est lisible DÈS la panne courte`, courte.lu || 'code absent de l’écran');
        const longue = await panne(2);
        dit(longue.forme === 'vendeur' || longue.forme === 'proprio', `${T} phase 2 : panne de plus d'une heure — la carte de la panne longue`, JSON.stringify({ forme: longue.forme }));
        dit(longue.aBloc && /1234/.test(longue.texte), `${T} phase 2 : le code 1234 reste affiché pendant la panne longue`, longue.aBloc ? longue.texte.replace(/\s+/g, ' ').slice(0, 90) : 'bloc absent');
        await pg.evaluate(() => { try { localStorage.removeItem('vrm_base_ko_depuis'); } catch (_) {} });

        // ── Phase 3 (3 nov.) : le RÉSEAU COUPÉ (mode avion au point relais) ─────
        // Plus aucune requête ne part (ni la base, ni le serveur de l'app) : la
        // page déjà ouverte doit garder les codes, et la page rouverte par le
        // service worker aussi, s'il l'a gardée.
        baseDown = false;
        await pg.goto(`http://localhost:${PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
        await pg.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
        // (1er déc.) Comme sur l'iPhone après une ouverture en ligne : le service worker a rangé TOUS les morceaux de l'app
        // (`rechaufferMorceaux`, 15 s après l'installation) avant que le réseau ne coupe — on attend l'ÉTAT, jamais un délai.
        const compte = () => pg.evaluate(async () => { try { const l = await (await fetch('/hors-ligne-assets.json', { cache: 'no-store' })).json(); const c = await caches.open('vrm-shell-v6');
          let n = 0; for (const f of l.fichiers) if (await c.match(f)) n++; return [n, l.fichiers.length]; } catch (e) { return [0, -1, String(e)]; } }).catch((e) => [0, -2, String(e)]);
        let ranges = 0, etatR = null;
        for (let t0 = Date.now(); Date.now() - t0 < 120000;) { etatR = await compte(); if (etatR[1] > 0 && etatR[0] === etatR[1]) { ranges = etatR[0]; break; } await pg.waitForTimeout(2000); }
        dit(ranges > 0, `${T} phase 3 : tous les morceaux de l'app sont rangés par le service worker avant la coupure`, JSON.stringify(etatR));
        await ctx.setOffline(true);
        await pg.evaluate(() => { try { window.dispatchEvent(new Event('offline')); } catch (_) {} });
        let rouvert = true;
        await pg.reload({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => { rouvert = false; });
        await pg.waitForFunction(() => /1234/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
        const hl = await pg.evaluate(() => ({ code: /1234/.test(document.body.innerText), bloc: !!document.querySelector('[data-codes-hors-ligne]'), t: document.body.innerText.replace(/\s+/g, ' ').slice(0, 160) })).catch(() => ({ code: false, t: 'page morte' }));
        await pg.screenshot({ path: path.join(__dirname, 'captures', `codes-hors-ligne-reseau-${vp.width}.png`) }).catch(() => {});
        dit(rouvert && hl.code, `${T} phase 3 : réseau COUPÉ, app rouverte : le code 1234 est lisible`, hl.t);
        // (1er déc.) « vus à hh:mm » : l'heure de la dernière lecture complète, dite à côté des codes.
        // (21 déc.) Depuis le 17 déc. (Julien : « un petit logo Wi-Fi barré, et c'est tout »), hors ligne l'écran est le VRAI écran (sa
        // copie de l'appareil) et l'heure des dernières informations captées est le « pourquoi » du badge (`title`, nom accessible,
        // `heureVuHorsLigne` : la plus ancienne de `vrm_vu_nuage` et `vrm_copies_vu` de CE vendeur). La carte des codes, si elle est
        // là, garde la sienne. Le banc calcule l'heure attendue sur les mêmes marques et exige qu'elle soit DITE.
        const vuA = await pg.evaluate((uid) => {
          const b = document.querySelector('[data-codes-hors-ligne]'); const v = b && b.querySelector('[data-codes-hl-vu-a]');
          if (b && v) return { ms: Number(b.getAttribute('data-codes-hl-vu')), t: v.innerText, ou: 'codes' };
          const ts = []; for (const k of ['vrm_vu_nuage', 'vrm_copies_vu']) { try { const o = JSON.parse(localStorage.getItem(k) || 'null'); if (o && o.uid === uid && Number.isFinite(o.at)) ts.push(o.at); } catch (_) {} }
          const badge = document.querySelector('[data-hors-ligne-badge]');
          return { ms: ts.length ? Math.min(...ts) : 0, t: badge ? (badge.getAttribute('title') || '') + ' | ' + (badge.getAttribute('aria-label') || '') : '', ou: 'badge' };
        }, UID).catch(() => ({ ms: 0, t: '' }));
        const hh = vuA.ms ? new Date(vuA.ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '?';
        dit(!!vuA.ms && vuA.t.includes(hh), `${T} phase 3 : « vus à ${hh} » dit hors ligne (${vuA.ou === 'codes' ? 'à côté des codes' : 'le « pourquoi » du badge'})`, JSON.stringify(vuA));
        // ── Phase 3 bis (21 déc., Julien : « les codes de retrait dans tous les cas doivent être affichés encore en mode hors ligne »)
        // DÉMARRAGE À FROID sans réseau : l'app fermée puis rouverte au comptoir (une page neuve, téléphone hors ligne depuis le début),
        // sur Aujourd'hui (l'écran d'arrivée) PUIS sur Achats : le code 1234 est lisible sur chacun, sans aucun geste.
        for (const [nom, url] of [['Aujourd’hui', '/'], ['Achats', '/?tab=achats']]) {
          const pf = await ctx.newPage();
          await pf.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort('internetdisconnected'));   // (1er janv.) hors ligne ET sans jamais viser la production
          let ouvert = true;
          await pf.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => { ouvert = false; });
          await pf.waitForFunction(() => /1234/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
          const f = await pf.evaluate(() => ({ code: /1234/.test(document.body.innerText), badge: !!document.querySelector('[data-hors-ligne-badge]'), t: document.body.innerText.replace(/\s+/g, ' ').slice(0, 140),
            h1: [...document.querySelectorAll('h1')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().height > 0).map((e) => e.textContent.trim()),
            h1ou: [...document.querySelectorAll('h1')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height > 0).map((e) => { const l = []; for (let x = e; x && x !== document.body && l.length < 7; x = x.parentElement) l.push(x.tagName.toLowerCase() + (x.className && typeof x.className === 'string' ? '.' + x.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + [...x.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 2).map((a) => '[' + a.name + ']').join('')); return l.join(' < '); }) })).catch(() => ({ code: false, t: 'page morte', h1: [], h1ou: [] }));
          await pf.screenshot({ path: path.join(SHOTS_HL, `froid-${url === '/' ? 'journee' : 'achats'}-${vp.width}.png`) }).catch(() => {});
          dit(ouvert && f.code, `${T} phase 3 bis : démarrage à froid HORS LIGNE sur ${nom} — le code 1234 est lisible`, f.t);
          // (21 déc., revue) UN titre d'écran : jamais « Achats / Achats » (la coque et l'en-tête de l'écran chacun le sien).
          dit(f.h1.length === 1, `${T} phase 3 bis : ${nom} hors ligne — un seul h1 (${f.h1.join(' / ') || 'aucun'})`, JSON.stringify(f.h1ou));
          await pf.close();
        }
        await ctx.setOffline(false);
        // ── Phase 4 (1er déc.) : un AUTRE compte VRM sur cet appareil (la marque `vrm_local_owner` change) ⇒ `wipeLocalData`,
        // la règle de la déconnexion : la copie ET sa clé partent ; la base reste injoignable (rien n'est réécrit).
        baseDown = true;
        await pg.evaluate(() => { try { localStorage.setItem('vrm_local_owner', 'un-autre-compte'); } catch (_) {} });
        await pg.goto(`http://localhost:${PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await pg.waitForFunction(() => localStorage.getItem('vrm_local_owner') !== 'un-autre-compte', null, { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const apres = await pg.evaluate(() => new Promise((ok) => { const reste = !!localStorage.getItem('vrm_codes_hors_ligne'); const vu = /1234/.test(document.body.innerText); try { indexedDB.databases().then((d) => ok({ reste, vu, base: d.some((x) => x.name === 'vrm-coffre') })); } catch (_) { ok({ reste, vu, base: null }); } })).catch(() => ({ reste: null, base: null }));
        dit(apres.reste === false && apres.base !== true && apres.vu === false, `${T} phase 4 : compte changé (règle de la déconnexion) — ni la copie, ni sa clé, ni le code`, JSON.stringify(apres));
        await ctx.close();
      });
    }
  } finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ codes hors ligne : ${ko} rouge(s).` : `\n✅ codes hors ligne : tout est vert`);
  process.exit(ko ? 1 : 0);
}
main();
