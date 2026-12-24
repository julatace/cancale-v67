require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « LE SUPPORT, SUITE » (24 déc., propositions 55-59, 75, 100) — RENDU, faux serveur (tout inventé ici) :
//    S1 « Écrire au support » : le délai annoncé (56) ; la fiche d'aide qui répond déjà pendant qu'il écrit (57) ;
//    S2 Paramètres → « Mes demandes » (client) : la demande répondue montre la réponse de VRM, l'autre le délai (55, 56) ;
//       l'accès du support : « Ouvrir 30 min » DEMANDE confirmation, puis poste `acces-ouvrir` ; le journal se lit (75) ;
//    S3 « Boîte à idées » : les idées triées, « voter » poste `voter` (100) ;
//    S4 le propriétaire : « Demandes d'aide » montre la réponse déjà faite, une réponse type remplit le champ, « Envoyer »
//       poste `repondre` (55, 58) ; les accès ouverts, la liste des lignes du client, puis UNE ligne en lecture seule (75).
//  390 px tactile (clair ET sombre) et 1512 px ; rien ne déborde ; aucune erreur de page ; captures à regarder.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const H = require('./_ux-harnais.cjs');
let DEJA_IDS = [];
try { DEJA_IDS = JSON.parse(require('child_process').execFileSync(process.execPath, ['-e', "import(process.argv[1]).then((N)=>console.log(JSON.stringify(N.NOUVEAUTES.map((n)=>n.id))))", require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'nouveautes.js')).href], { encoding: 'utf8' })); } catch (_) {}
const dejaVus = () => ({ vrm_aides_accueil: { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} }, vrm_nouveau_feuille: { ids: DEJA_IDS, at: new Date(Date.now() - 864e5).toISOString() }, vrm_nouveautes_vues: { vues: Object.fromEntries(DEJA_IDS.map((i) => [i, new Date(Date.now() - 864e5).toISOString()])) } });
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (26200 + Math.floor(Math.random() * 400));
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-support-plus');
fs.mkdirSync(CAPTURES, { recursive: true });
let ko = 0, ok = 0; const captures = [];
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 220) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 200)); } };
const capture = async (pg, nom) => { const f = path.join(CAPTURES, nom + '.png'); await pg.screenshot({ path: f }).catch(() => {}); captures.push(f); };
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const C = '22222222-2222-4222-8222-222222222222';
const ilYa = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const MIENNES = { ok: true, demandes: [
  { id: 'demande_aide_2026122409_1', texte: 'Mes ventes ne remontent plus depuis ce matin.', ecran: 'ventes', at: ilYa(3), delai: null, reponses: [{ texte: 'Bonjour, ta session Vinted a expiré. Ouvre vinted.fr et reconnecte-toi.', at: ilYa(1) }] },
  { id: 'demande_aide_2026122410_1', texte: 'Comment changer mon adresse de retour ?', ecran: 'settings', at: ilYa(0.5), delai: null, reponses: [] },
] };
const ACCES_FERME = { ok: true, ouvert: false, ouvertLe: null, finLe: null, fermeLe: null, journal: [] };
const ACCES_OUVERT = { ok: true, ouvert: true, ouvertLe: ilYa(0.1), finLe: new Date(Date.now() + 24 * 60e3).toISOString(), fermeLe: null, journal: [{ at: ilYa(0.05), quoi: 'ligne', id: 'vinted_ventes' }, { at: ilYa(0.08), quoi: 'liste' }, { at: ilYa(0.1), quoi: 'ouvert' }] };
const IDEES = { ok: true, proprietaire: false, idees: [
  { id: 'i_aaaaaa01', texte: 'Exporter mes ventes en tableur chaque mois', at: ilYa(30), statut: 'prevue', votes: 12, jaiVote: true, mienne: false },
  { id: 'i_aaaaaa02', texte: 'Un mode sombre plus contrasté', at: ilYa(5), statut: '', votes: 3, jaiVote: false, mienne: true },
] };
const LISTE_PROPRIO = { ok: true, nonTraitees: 1, ecartees: 0, demandes: [
  { de: C, id: 'demande_aide_2026122410_1', texte: '¿Cómo cambio mi dirección de devolución?', version: '', extension: '5.643.0', ecran: 'settings', navigateur: 'Chrome', depuis: 'reglages', extEtat: 'a-jour', langue: 'es', plan: 'pro', capture: '', at: ilYa(0.5), traitee: false, repondre: 'client@exemple.test', reponses: [] },
  { de: C, id: 'demande_aide_2026122409_1', texte: 'Mes ventes ne remontent plus.', version: '', extension: null, ecran: 'ventes', navigateur: 'Chrome', depuis: 'reglages', extEtat: '', langue: 'fr', plan: '', capture: '', at: ilYa(3), traitee: true, repondre: 'client@exemple.test', reponses: [{ texte: 'Bonjour, ta session Vinted a expiré.', at: ilYa(1) }] },
] };
const ACCES_PROPRIO = { ok: true, acces: [{ de: C, ouvertLe: ilYa(0.1), finLe: new Date(Date.now() + 24 * 60e3).toISOString(), adresse: 'client@exemple.test' }] };
const LIGNES = { ok: true, lignes: [{ id: 'label_123', lourde: true, capturedAt: null, n: null, creeeLe: ilYa(40) }, { id: 'vinted_ventes', lourde: false, capturedAt: ilYa(2), n: 42, creeeLe: ilYa(400) }, { id: 'vrm_reglages', lourde: false, capturedAt: null, n: null, creeeLe: ilYa(400) }] };
const LIGNE = { ok: true, id: 'vinted_ventes', data: { nItems: 42, capturedAt: ilYa(2), payload: [{ id: 1, title: 'Article 1' }] } };

async function ouvrir(nav, { W = 390, sombre = false, proprio = false, acces = ACCES_FERME }) {
  const posts = [];
  const o = await H.ouvrir(nav, { PORT, W, sombre, tab: 'settings', base: { lignes: [H.MAIN({ ...dejaVus(), vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: H.iso(1), at: H.iso(1) }, vrm_je_vends: { choix: 'sneakers', at: H.iso(1) } })] },
    api: (u) => (/mode=idees/.test(u) ? { body: { ...IDEES, proprietaire: proprio } }
      : /mode=aide/.test(u) ? (/vue=miennes/.test(u) ? { body: MIENNES } : /vue=mon-acces/.test(u) ? { body: acces } : /vue=acces/.test(u) ? { body: ACCES_PROPRIO } : /vue=lire/.test(u) ? { body: /ligne=/.test(u) ? LIGNE : LIGNES } : /vue=config/.test(u) ? { body: { ok: true, communaute: null, relais: false } } : { body: proprio ? LISTE_PROPRIO : { ok: false } , status: proprio ? 200 : 403 })
      : /mode=abonnement/.test(u) ? { body: { ok: true, proprietaire: proprio, configure: true, actif: true, acces: true, statut: 'active' } } : null) });
  o.pg.on('request', (q) => { if (/mode=(aide|idees)/.test(q.url()) && q.method() === 'POST') { try { posts.push(JSON.parse(q.postData() || '{}')); } catch (_) {} } });
  return { ...o, posts };
}
async function ouvrirReglage(o, attr) {
  await H.attendre(o.pg, async () => !!(await o.pg.$(`[${attr}]`)), 20000);
  await o.pg.locator('[data-categorie-ouvrir="aide"]').first().click().catch(() => {});
  await o.pg.waitForTimeout(500);
  await o.pg.locator(`[${attr}]:visible`).first().scrollIntoViewIfNeeded().catch(() => {});
  await o.pg.locator(`[${attr}]:visible`).first().click().catch(() => {});
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ pas de dist/ (npm run build)'); process.exit(1); }
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const formats = [[390, false], [390, true], [1512, false]];
  try {
    console.log('\n── S1 « Écrire au support » : délai et fiche qui répond');
    for (const [W, sombre] of formats) {
      await essaie('feuille ' + W, async () => {
        const o = await ouvrir(nav, { W, sombre });
        await ouvrirReglage(o, 'data-reglage-support');
        const vu = await H.attendre(o.pg, async () => !!(await o.pg.$('[data-support-texte]')), 15000);
        const delai = await o.pg.getAttribute('[data-support-delai]', 'data-support-delai').catch(() => null);
        dit(vu && delai === 'avant', `${W} px : la feuille annonce le délai avant l’envoi`, String(delai));
        await o.pg.fill('[data-support-texte]', 'Je veux une notification sur mon telephone');
        const fiche = await H.attendre(o.pg, async () => !!(await o.pg.$('[data-support-fiche]')), 5000);
        dit(fiche, '  la fiche d’aide qui répond déjà est proposée');
        dit((await deborde(o.pg)) <= 0, '  rien ne déborde');
        await capture(o.pg, `s1-feuille-${W}-${sombre ? 'sombre' : 'clair'}`);
        dit(!o.journal.erreurs.length, '  aucune erreur de page', o.journal.erreurs.join(' | '));
        await o.ctx.close();
      });
    }
    console.log('\n── S2 « Mes demandes » et l’accès du support');
    for (const [W, sombre] of formats) {
      await essaie('mes demandes ' + W, async () => {
        const o = await ouvrir(nav, { W, sombre });
        await ouvrirReglage(o, 'data-reglage-mes-demandes');
        const vu = await H.attendre(o.pg, async () => !!(await o.pg.$('[data-mes-demandes="2"]')), 12000);
        const r = await o.pg.evaluate(() => ({ rep: document.querySelectorAll('[data-ma-reponse]').length, delai: document.querySelectorAll('[data-ma-demande-repondue="0"] [data-support-delai]').length, acces: document.querySelector('[data-acces-support]') && document.querySelector('[data-acces-support]').getAttribute('data-acces-support') }));
        dit(vu && r.rep === 1 && r.delai === 1 && r.acces === 'ferme', `${W} px : la réponse de VRM se lit, l’autre demande montre le délai, accès fermé`, JSON.stringify(r));
        await o.pg.locator('[data-mes-demandes]').first().scrollIntoViewIfNeeded().catch(() => {});
        await capture(o.pg, `s2-mes-demandes-${W}-${sombre ? 'sombre' : 'clair'}`);
        await o.pg.locator('[data-acces-ouvrir]').scrollIntoViewIfNeeded().catch(() => {});
        await o.pg.click('[data-acces-ouvrir]'); await o.pg.waitForTimeout(200);
        dit(!o.posts.some((p) => p.action === 'acces-ouvrir') && !!(await o.pg.$('[data-acces-confirmer]')), '  « Ouvrir 30 min » demande confirmation, rien n’est posté avant');
        await capture(o.pg, `s2-acces-confirmer-${W}-${sombre ? 'sombre' : 'clair'}`);
        await o.pg.click('[data-acces-confirmer]'); await o.pg.waitForTimeout(600);
        dit(o.posts.some((p) => p.action === 'acces-ouvrir'), '  confirmé : `acces-ouvrir` posté');
        dit((await deborde(o.pg)) <= 0, '  rien ne déborde');
        dit(!o.journal.erreurs.length, '  aucune erreur de page', o.journal.erreurs.join(' | '));
        await o.ctx.close();
      });
    }
    await essaie('accès ouvert', async () => {
      const o = await ouvrir(nav, { W: 390, acces: ACCES_OUVERT });
      await ouvrirReglage(o, 'data-reglage-mes-demandes');
      const vu = await H.attendre(o.pg, async () => !!(await o.pg.$('[data-acces-support="ouvert"]')), 12000);
      const n = await o.pg.$$eval('[data-journal-quoi]', (l) => l.map((x) => x.getAttribute('data-journal-quoi')));
      dit(vu && n.join(',') === 'ligne,liste,ouvert' && !!(await o.pg.$('[data-acces-fermer]')), 'accès ouvert : le journal (3 lignes) et « Fermer l’accès »', n.join(','));
      await o.pg.locator('[data-acces-support]').scrollIntoViewIfNeeded().catch(() => {});
      await capture(o.pg, 's2-acces-ouvert-390-clair');
      await o.pg.click('[data-acces-fermer]'); await o.pg.waitForTimeout(500);
      dit(o.posts.some((p) => p.action === 'acces-fermer'), '  « Fermer l’accès » poste `acces-fermer`');
      await o.ctx.close();
    });
    console.log('\n── S3 la boîte à idées');
    for (const [W, sombre] of formats) {
      await essaie('idées ' + W, async () => {
        const o = await ouvrir(nav, { W, sombre });
        await ouvrirReglage(o, 'data-reglage-boite-idees');
        const vu = await H.attendre(o.pg, async () => !!(await o.pg.$('[data-boite-idees="2"]')), 12000);
        const h = await o.pg.$$eval('[data-idee-voter]', (l) => Math.min(...l.map((x) => x.getBoundingClientRect().height)));
        dit(vu && h >= 44, `${W} px : 2 idées, « voter » ≥ 44 px (${h})`);
        await o.pg.locator('[data-boite-idees]').scrollIntoViewIfNeeded().catch(() => {});
        await capture(o.pg, `s3-idees-${W}-${sombre ? 'sombre' : 'clair'}`);
        await o.pg.click('[data-idee="i_aaaaaa02"] [data-idee-voter]'); await o.pg.waitForTimeout(500);
        dit(o.posts.some((p) => p.action === 'voter' && p.id === 'i_aaaaaa02' && p.vote === true), '  « voter » poste `voter`');
        dit((await deborde(o.pg)) <= 0, '  rien ne déborde');
        dit(!o.journal.erreurs.length, '  aucune erreur de page', o.journal.erreurs.join(' | '));
        await o.ctx.close();
      });
    }
    console.log('\n── S4 le propriétaire');
    for (const [W, sombre] of [[1512, false], [1512, true], [390, false]]) {
      await essaie('propriétaire ' + W, async () => {
        const o = await ouvrir(nav, { W, sombre, proprio: true });
        await ouvrirReglage(o, 'data-reglage-demandes-aide');
        const vu = await H.attendre(o.pg, async () => !!(await o.pg.$('[data-acces-proprio="1"]')), 12000);
        const r = await o.pg.evaluate(() => ({ rep: document.querySelectorAll('[data-demande-reponse]').length, repondre: document.querySelectorAll('[data-repondre-demande]').length }));
        dit(vu && r.repondre >= 1, `${W} px : les accès ouverts et « Répondre dans VRM »`, JSON.stringify(r));
        await o.pg.locator('[data-acces-proprio]').scrollIntoViewIfNeeded().catch(() => {});
        await capture(o.pg, `s4-proprio-${W}-${sombre ? 'sombre' : 'clair'}`);
        await o.pg.locator('[data-repondre-ouvrir]').first().click();
        await o.pg.locator('[data-reponse-type="session"]').first().click(); await o.pg.waitForTimeout(150);
        const t = await o.pg.locator('[data-repondre-texte]').first().inputValue();
        dit(/vinted\.fr/.test(t), '  une réponse type remplit le champ', t.slice(0, 80));
        await o.pg.locator('[data-repondre-demande]').first().scrollIntoViewIfNeeded().catch(() => {});
        await capture(o.pg, `s4-repondre-${W}-${sombre ? 'sombre' : 'clair'}`);
        await o.pg.locator('[data-repondre-envoyer]').first().click(); await o.pg.waitForTimeout(500);
        dit(o.posts.some((p) => p.action === 'repondre' && p.de === C && /vinted\.fr/.test(p.texte)), '  « Envoyer la réponse » poste `repondre`');
        await o.pg.click('[data-acces-voir]');
        const vl = await H.attendre(o.pg, async () => !!(await o.pg.$('[data-acces-lignes="3"]')), 6000);
        dit(vl && !(await o.pg.$('[data-acces-ligne="label_123"]')), '  la liste des lignes du client ; une ligne lourde n’est pas ouvrable');
        await o.pg.click('[data-acces-ligne="vinted_ventes"]');
        const vd = await H.attendre(o.pg, async () => !!(await o.pg.$('[data-acces-donnees="vinted_ventes"]')), 6000);
        dit(vd, '  une ligne en lecture seule (aucun champ modifiable)');
        dit(!(await o.pg.$('[data-acces-proprio] input, [data-acces-proprio] textarea')), '  aucun champ de saisie dans la vue du client');
        await o.pg.locator('[data-acces-proprio]').scrollIntoViewIfNeeded().catch(() => {});
        await capture(o.pg, `s4-lecture-${W}-${sombre ? 'sombre' : 'clair'}`);
        dit((await deborde(o.pg)) <= 0, '  rien ne déborde');
        dit(!o.journal.erreurs.length, '  aucune erreur de page', o.journal.erreurs.join(' | '));
        await o.ctx.close();
      });
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e).slice(0, 160)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} ✅ · ${ko} ❌\ncaptures : ${CAPTURES}`);
  process.exit(ko ? 1 : 0);
})();
