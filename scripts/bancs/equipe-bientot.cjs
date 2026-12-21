require('./_reglages-compat.cjs');   // Paramètres en catégories : la catégorie d'une rangée touchée avant elle
// ═══════════════════════════════════════════════════════════════════════════
// BANC « MODE ÉQUIPE : BIENTÔT » (20 déc. 2026, décision de Julien : « mets-le arrive bientôt ») — l'app RENDUE.
// ═══════════════════════════════════════════════════════════════════════════
// Le mode équipe est fermé (src/modeEquipe.js). À 390 px tactile et 1512 px, clair :
//   E1 un appareil qui se croit membre d'une équipe (cache + vue d'un vendeur rangés) et une base qui sert des
//      invitations ⇒ SA boutique s'ouvre : ni invitations, ni colis d'un vendeur, AUCUNE requête `mode=equipe` ;
//   E2 Paramètres → Mon compte → Équipe et aidants : la rangée « Équipe » est visible, badge « Bientôt », pas un
//      bouton ; la toucher n'ouvre rien (aucun panneau, aucun champ d'invitation) ;
//   E3 le lien `?tab=settings&reglage=equipe` n'ouvre aucun panneau d'équipe ;
//   E4 aucune erreur JS.
// Données INVENTÉES (celles de nouveau-vendeur.cjs). `SHOTS=dossier` : captures à regarder.
// Le code gardé (le mode rouvert) a ses bancs : equipe.cjs et vendeurs-differents.cjs (crochet `__vrmBancEquipe`).
'use strict';
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const { lancer } = require('./_navigateur.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const UID = 'ffffffff-0000-4000-8000-000000000001';   // un vendeur inventé dont l'appareil se croirait membre

let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 300) : ''}`); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
async function capture(pg, nom) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: false }).catch(() => {});
}

// Un navigateur dont l'appareil se croit membre d'une équipe et dont la base sert des invitations.
function navEquipe(nav, compte) {
  return {
    newContext: async (opts) => {
      const ctx = await nav.newContext(opts);
      // L'uid de la session de nouveau-vendeur.cjs (la page la range juste après ce script).
      await ctx.addInitScript(([vendeur, moi]) => {
        try {
          if (!localStorage.getItem('vrm_configuration')) localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 }));
          if (!sessionStorage.getItem('eb_init')) {
            localStorage.setItem('vrm_equipe_vue_' + moi, vendeur);
            localStorage.setItem('vrm_equipe_cache_' + moi, JSON.stringify({ membreDe: [{ id: 'm1', vendeur, de: 'vendeur@exemple.test' }], aBoutique: false }));
            sessionStorage.setItem('eb_init', '1');
          }
        } catch (_) {}
      }, [UID, '7a1e0c55-2b1d-4c3e-9f00-0000000000aa']);
      const np = ctx.newPage.bind(ctx);
      ctx.newPage = async () => {
        const pg = await np();
        const orig = pg.route.bind(pg);
        pg.route = async (motif, f) => {
          if (String(motif) === '**/api/**') return orig(motif, (r) => {
            const u = r.request().url();
            if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: false, acces: true }) });
            if (/mode=equipe/.test(u)) {
              compte.equipe++;
              return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, equipe: [], invitations: [{ id: 'i1', vendeur: UID, de: 'vendeur@exemple.test' }], membreDe: [{ id: 'm1', vendeur: UID, de: 'vendeur@exemple.test', acces: true }], aBoutique: false }) });
            }
            return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
          });
          return orig(motif, f);
        };
        return pg;
      };
      return ctx;
    },
  };
}

const etatEquipe = (pg) => pg.evaluate(() => ({
  main: !!document.querySelector('.vrm-main'),
  invitations: !!document.querySelector('[data-equipe-invitations]'),
  sansAcces: !!document.querySelector('[data-equipe-sans-acces]'),
  propre: !!document.querySelector('[data-equipe-propre]'),
  reglage: !!document.querySelector('[data-equipe-reglage]'),
  inviter: !!document.querySelector('[data-equipe-inviter],[data-equipe-email]'),
}));

(async () => {
  await new Promise((r) => NV.srv.listen(NV.PORT, r));
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const cle = String(W);
      const compte = { equipe: 0 };
      const base = { lignes: JSON.parse(JSON.stringify(NV.JEU_LIGNES)), comptes: NV.JEU_COMPTES, ecritures: 0 };
      const { ctx, pg, journal } = await NV.ouvrir(navEquipe(nav, compte), { W, sombre: false, base, tab: 'settings' });
      await attendre(4000);
      // E1 — la porte de l'aide
      const e1 = await etatEquipe(pg);
      dit(e1.main && !e1.invitations && !e1.sansAcces && !e1.propre, `E1 ${cle} un appareil « membre » + des invitations servies ⇒ SA boutique, aucun écran d'équipe`, JSON.stringify(e1));
      await capture(pg, `porte-${cle}`);
      // E2 — Paramètres → Mon compte → Équipe et aidants
      // Le chemin du vendeur : « Mon compte » (sur téléphone, la carte du profil), puis « Équipe et aidants ».
      const visible = (sel) => pg.evaluate((q) => [...document.querySelectorAll(q)].some((x) => x.getClientRects().length > 0), sel);
      if (!(await visible('[data-sous-ouvrir="equipe-aide"]'))) { await pg.click('[data-categorie-ouvrir="compte"]', { timeout: 8000 }).catch(() => {}); await attendre(1000); }
      await pg.click('[data-sous-ouvrir="equipe-aide"]', { timeout: 8000 }).catch(() => {});
      await attendre(1200);
      const r = await pg.evaluate(() => {
        const e = [...document.querySelectorAll('[data-reglage-id="equipe"]')].find((x) => x.getClientRects().length > 0);
        if (!e) return null;
        const b = e.querySelector('[data-bientot-badge]');
        return { tag: e.tagName, bientot: e.getAttribute('data-bientot'), aria: e.getAttribute('aria-disabled'), badge: b ? b.textContent.trim() : null, sous: e.hasAttribute('data-sous-ouvrir'), bouton: !!e.closest('button') || !!e.querySelector('button') };
      });
      dit(!!r && r.tag === 'DIV' && r.bientot === 'equipe' && r.aria === 'true' && r.badge === 'Bientôt' && !r.sous && !r.bouton, `E2 ${cle} la rangée « Équipe » : visible, badge « Bientôt », pas un bouton`, JSON.stringify(r));
      await capture(pg, `reglages-equipe-${cle}`);
      await pg.click('[data-reglage-id="equipe"]', { force: true, timeout: 3000 }).catch(() => {});
      await attendre(1200);
      const e2 = await etatEquipe(pg);
      const ouvert = await pg.evaluate(() => !!document.querySelector('[data-sous-retour]') && /Équipe/.test((document.querySelector('[data-sous-retour]') || {}).textContent || '') && !!document.querySelector('[data-equipe-reglage]'));
      dit(!e2.reglage && !e2.inviter && !ouvert, `E2 ${cle} toucher la rangée n'ouvre rien (aucun panneau, aucune invitation)`, JSON.stringify(e2));
      await capture(pg, `reglages-equipe-touche-${cle}`);
      // E3 — le lien direct
      await pg.goto(new URL('/?tab=settings&reglage=equipe', pg.url()).href, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('.vrm-main', { timeout: 20000 }).catch(() => {});
      await attendre(3500);
      const e3 = await etatEquipe(pg);
      dit(e3.main && !e3.reglage && !e3.inviter && !e3.invitations, `E3 ${cle} le lien ?reglage=equipe n'ouvre aucun panneau d'équipe`, JSON.stringify(e3));
      await capture(pg, `lien-reglage-equipe-${cle}`);
      dit(compte.equipe === 0, `E1 ${cle} aucune requête « mode=equipe » (la porte ne lit plus l'équipe)`, String(compte.equipe));
      dit(journal.erreurs.length === 0, `E4 ${cle} aucune erreur JS`, journal.erreurs.join(' | '));
      await ctx.close();
    }
  } finally {
    await nav.close().catch(() => {});
    NV.srv.close();
  }
  console.log(ko ? `\n❌ banc equipe-bientot : ${ko} rouge(s)` : '\n✅ banc equipe-bientot : tout est vert');
  process.exitCode = ko ? 1 : 0;
})();
