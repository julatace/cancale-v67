// ═══════════════════════════════════════════════════════════════════════════
// BANC : « TOUT ARRÊTER » SE VOIT — D'OÙ, DEPUIS QUAND, MUET, ANCIEN (23 déc., ext. 5.794 `arretvisible`)
//        (node scripts/bancs/arret-fantome.cjs — après `npm run build`)
//        BANC_PORT=… · BANC_DIST=… · BANC_SHOTS=<dossier> pour les captures
// ═══════════════════════════════════════════════════════════════════════════
// Mesuré chez Julien (lecture seule, 23 déc.) : un « Tout arrêter » posé le 21 déc. par un ancien navigateur (5.743, muet
// depuis) bloquait ses favoris ; Aujourd'hui disait « depuis 22:45 », sans le jour ni l'appareil. Les lignes 5.743 ne portent
// PAS d'appareil (`ap` absent : la forme réelle) — l'app dit alors « un autre navigateur ».
// Données INVENTÉES (dépôt public), à la forme de `actions_compte_{uid}_{nav}` (projection SELECT_ACTIONS : `ta`, `pub:data->>at`,
// `v:data->>v`, `ap:data->ap`). L'app de MAINTENANT (dist/, dessin courant ; aucun drapeau d'ancien dessin).
// Il exige, à 390 px tactile (clair, sombre) et 1512 px :
//   Aujourd'hui (feuille « À régler ») : la carte « Tout arrêter » dit le jour (« 21 déc. »), « autre navigateur », muet et
//     ancien (data-tout-ou / -muet / -depasse), « VRM lit toujours » ; l'interrupteur (44 px) lève l'arrêt : `vinted_discretion.tout`
//     écrit { on: false, at > l'arrêt vu } (la levée gagne pour tous les navigateurs) ;
//   Connexions de l'extension : la même carte en tête ;
//   Réglages → Discrétion : le détail sous l'interrupteur ;
//   une ligne d'une version qui publie l'appareil : « Chrome · Mac » ;
//   aucun débordement, aucune erreur, aucun rouge, aucune écriture des lignes de l'extension.
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { ouvrirAlertesJournee } = require('./_alertes-journee.cjs');
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path'), os = require('os');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4467;
const SHOTS = process.env.BANC_SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'arret-fantome-'));
fs.mkdirSync(SHOTS, { recursive: true });

const MAINTENANT = Date.now(), MIN = 60000, H = 3600000;
const TA = MAINTENANT - 46 * H;
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: new Date().toISOString() }];
const rowsDe = ({ sombre, avecAp }) => [
  { id: 'main', data: { vinted_dark: !!sombre } },
  // L'ancien navigateur : muet depuis 31 h, extension 5.743, « Tout arrêter » posé il y a 46 h ; sans appareil (forme réelle).
  { id: 'actions_compte_111_aaaaaaaaaaaaaaaa', data: { uid: '111', nav: 'aaaaaaaaaaaaaaaa', ts: [], max: 50, reserve: 5, at: new Date(MAINTENANT - 31 * H).toISOString(), v: '5.743.0', ta: { on: true, at: TA }, ...(avecAp ? { ap: { nav: 'chrome', sys: 'mac' } } : {}) } },
  // Le navigateur d'aujourd'hui : à jour, n'a rien posé.
  { id: 'actions_compte_111_bbbbbbbbbbbbbbbb', data: { uid: '111', nav: 'bbbbbbbbbbbbbbbb', ts: [], max: 50, reserve: 5, at: new Date(MAINTENANT - 5 * MIN).toISOString(), v: '5.794.0' } },
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).replace(/\s+/g, ' ').slice(0, 600)); } };
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let x = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) x = x == null ? null : x[seg];
    out[alias] = x == null ? null : (/->>/.test(src) && typeof x !== 'object' ? String(x) : x);
  }
  return out;
};
const reDe = (motif) => new RegExp('^' + motif.replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$');

async function preparer(b, vp, { sombre = false, avecAp = false } = {}) {
  const ROWS = rowsDe({ sombre, avecAp });
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', colorScheme: sombre ? 'dark' : 'light', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = [], ecritures = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(([s]) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_apparence', JSON.stringify(s ? 'sombre' : 'clair')); } catch (_) {} }, [sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (/supabase\.co/.test(r.request().url()) ? r.continue() : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') { ecritures.push(req.method() + ' ' + u.slice(0, 120) + ' ' + String(req.postData() || '').slice(0, 300)); return j([]); }
    if (/select=owner/.test(u)) return j([]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: new Date().toISOString(), cap: r.data.capturedAt });
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = reDe(lk[1]); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return { ctx, pg, errs, ecritures };
}
async function sain(pg, ecran, sel) {
  const r = await pg.evaluate((sel) => {
    const rgb = (c) => (/rgba?\(([^)]+)\)/.exec(c) || [, ''])[1].split(',').map((x) => parseFloat(x));
    const rouge = [...document.querySelectorAll(sel)].some((root) => [root, ...root.querySelectorAll('*')].some((x) => { const cs = getComputedStyle(x); return [cs.color, cs.backgroundColor].some((c) => { const [r, g, b2, a] = rgb(c); return a !== 0 && r > 190 && g < 90 && b2 < 90; }); }));
    // Le détail ajouté (5.794) ne déborde pas de sa carte (la page entière est jugée à part).
    const deb = [...document.querySelectorAll(sel + ' [data-tout-detail]')].some((x) => { const c = x.closest('.vrm-gestes-auto'); if (!c) return false; const a = x.getBoundingClientRect(), b = c.getBoundingClientRect(); return a.width > 0 && (a.left < b.left - 1 || a.right > b.right + 1 || x.scrollWidth > x.clientWidth + 2); });
    return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, t: document.body.innerText, rouge, deb };
  }, sel);
  dit(r.sw <= r.cw + 1 && !r.deb, `${ecran} : aucun débordement`, `${r.sw} > ${r.cw}`);
  const m = /n'a pas pu s'afficher|n’a pas pu s’afficher|Cannot access|is not defined/.exec(r.t);
  dit(!m, `${ecran} : l'écran n'est pas tombé sur le garde-fou`, m && m[0]);
  dit(!r.rouge, `${ecran} : aucun rouge (§7)`);
}
const detail = (pg, racine) => pg.evaluate((racine) => {
  const x = document.querySelector(racine + ' [data-tout-detail]');
  if (!x) return null;
  const mots = [...x.querySelectorAll('span')].map((s) => [...s.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join(' ').trim()).filter(Boolean).map((t) => t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length);
  return { ou: x.getAttribute('data-tout-ou'), muet: x.getAttribute('data-tout-muet'), depasse: x.getAttribute('data-tout-depasse'), texte: x.textContent.replace(/\s+/g, ' ').trim(), plusLong: Math.max(0, ...mots) };
}, racine);
const jourTa = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }).format(new Date(TA));

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, true]]) {
      const nom = `${vp.width} px ${sombre ? 'sombre' : 'clair'}`, suf = `${vp.width}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`── ${nom}`);
      const { ctx, pg, errs, ecritures } = await preparer(b, vp, { sombre });
      await essaie('aujourdhui', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-tout-arrete]', { state: 'attached', timeout: 30000 }).catch(() => {});
        await ouvrirAlertesJournee(pg, { attendre: 5000 });
        await pg.waitForSelector('[data-alertes-feuille] [data-tout-detail], [data-tout-arrete] [data-tout-detail]', { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(500);
        const d = await detail(pg, '[data-tout-arrete]');
        dit(d && d.ou === 'extension' && d.muet === '1' && d.depasse === '1', `${nom} · Aujourd’hui : l’arrêt dit d’où (un navigateur), muet et ancien`, JSON.stringify(d));
        dit(d && d.texte.includes(jourTa) && /autre navigateur/.test(d.texte) && /muet/.test(d.texte) && /5\.743\.0/.test(d.texte) && /VRM lit toujours/.test(d.texte), `${nom} · Aujourd’hui : le jour (« ${jourTa} »), « autre navigateur », muet, 5.743.0, « VRM lit toujours »`, d && d.texte);
        dit(d && d.plusLong <= 8, `${nom} · Aujourd’hui : chaque phrase ≤ 8 mots (§7)`, d && String(d.plusLong));
        const el = await pg.$('[data-tout-arrete]'); if (el) await el.screenshot({ path: path.join(SHOTS, `aujourdhui-${suf}.png`) });
        const fois = await pg.evaluate(() => { const d = document.querySelector('[data-tout-arrete] [data-tout-detail]'); const x = d && d.closest('[data-tout-arrete]'); const t = x ? x.textContent : ''; const h = x ? x.getAttribute('data-tout-depuis') || '' : ''; return h ? t.split(h).length - 1 : -1; });
        dit(fois === 1, `${nom} · Aujourd’hui : l’heure de l’arrêt n’est écrite qu’une fois (§7)`, String(fois));
        await sain(pg, `${nom} · Aujourd’hui`, '[data-tout-arrete]');
        if (vp.width === 390 && !sombre) {
          const h = await pg.evaluate(() => { const x = document.querySelector('[data-tout-arrete] [data-tout-reprendre]'); return x ? x.getBoundingClientRect().height : 0; });
          dit(h >= 44, `${nom} · l’interrupteur « Reprendre » fait 44 px`, String(h));
          await pg.click('[data-tout-arrete] [data-tout-reprendre]');
          await pg.waitForTimeout(800);
          const t = await pg.evaluate(() => { try { return (JSON.parse(localStorage.getItem('vinted_discretion') || 'null') || {}).tout; } catch (_) { return null; } });
          dit(t && t.on === false && Number(t.at) > TA_, `${nom} · « Reprendre » : la levée est datée APRÈS l’arrêt vu (elle gagne pour tous les navigateurs)`, JSON.stringify(t));
          const reste = await pg.evaluate(() => !!document.querySelector('[data-tout-arrete]'));
          dit(!reste, `${nom} · après « Reprendre », la carte de l’arrêt s’en va`);
        }
      });
      await essaie('connexions', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=connexions`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-ecran-connexions] [data-tout-detail]', { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(500);
        const d = await detail(pg, '[data-ecran-connexions]');
        const enTete = await pg.evaluate(() => { const p = document.querySelector('[data-ecran-connexions]'); const a = p && p.querySelector('[data-tout-arrete]'); const g = p && p.querySelector('[data-cnx-groupe]'); return !!(a && g && (a.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING)); });
        dit(vp.width === 390 && !sombre ? true : (d && d.ou === 'extension' && d.muet === '1' && enTete), `${nom} · Connexions : la carte de l’arrêt en tête de la page`, JSON.stringify({ d, enTete }));
        if (d) { const el = await pg.$('[data-ecran-connexions] [data-tout-arrete]'); if (el) await el.screenshot({ path: path.join(SHOTS, `connexions-${suf}.png`) }); }
        await sain(pg, `${nom} · Connexions`, '[data-ecran-connexions]');
      });
      dit(!errs.length, `${nom} : aucune erreur de page`, errs.join(' | ').slice(0, 400));
      const autres = ecritures.filter((e) => /actions_compte_|journal_vrm_/.test(e));
      dit(!autres.length, `${nom} : l’app n’écrit jamais les lignes de l’extension`, autres.join(' | ').slice(0, 300));
      await ctx.close();
    }
    await essaie('appareil', async () => {
      console.log('── 1512 px, ligne d’une version qui publie l’appareil');
      const { ctx, pg } = await preparer(b, { width: 1512, height: 950 }, { sombre: false, avecAp: true });
      await pg.goto(`http://localhost:${PORT}/?tab=settings&section=discretion`, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('[data-tout-etat="arrete"] [data-tout-detail]', { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(500);
      const d = await detail(pg, '[data-tout-etat="arrete"]');
      dit(d && /Chrome · Mac/.test(d.texte) && d.ou === 'extension', 'Réglages → Discrétion : « Touché le … sur Chrome · Mac » sous l’interrupteur', d && d.texte);
      const el = await pg.$('[data-tout-etat]'); if (el) await el.screenshot({ path: path.join(SHOTS, `discretion-1512-clair.png`) });
      await sain(pg, 'Réglages → Discrétion', '[data-tout-etat]');
      await ctx.close();
    });
  } catch (e) { dit(false, 'banc', e && e.stack); }
  finally { if (b) await b.close(); srv.close(); console.log(`\nCaptures : ${SHOTS}`); console.log(ko ? `\n❌ arret-fantome : ${ko} rouge(s)` : '\n✅ arret-fantome : tout est vert'); process.exit(ko ? 1 : 0); }
})();
const TA_ = TA;
