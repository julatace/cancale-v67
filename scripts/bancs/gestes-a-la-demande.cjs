// ═══════════════════════════════════════════════════════════════════════════
// BANC : LES GESTES DONT LE CODE ARRIVE AVEC LE TOUCHER (11 déc., lot demarrage-30ko)
//        npm run build && BANC_PORT=$((20000+RANDOM%20000)) node -r ./scripts/bancs/_porte-banc.cjs scripts/bancs/gestes-a-la-demande.cjs
// ═══════════════════════════════════════════════════════════════════════════
// Le lot demarrage-30ko a sorti du démarrage (ce qui part avant le service worker) des
// modules qui ne servent qu'après un geste. Ce banc joue chaque geste sur le VRAI build
// et la base INVENTÉE de scripts/bancs/vitesse.cjs (aucune donnée réelle), et juge :
//   V. « Visuel réseaux » (`vrm:visuels`, src/visuelsReseaux.js) : la feuille [data-visuels]
//      s'ouvre, avec 1 article ; le morceau de src/visuelsReseaux.js n'est PAS demandé avant.
//   L. La loupe (src/rechercheUnique.js, `montantCherche`) : un mot tapé part aux e-mails
//      (/api/email-rattacher … cherche=<mot>) ; un MONTANT (« 52,00 € ») n'y part jamais.
//   C. « Coller un tableau » (src/collerPrixAchat.js, `verifierAvantEcriture`) : Ma journée →
//      « Compléter » → la saisie en série → coller « N° ⇥ prix » → « Enregistrer » ⇒
//      [data-coller-ecrits] = 1 et le prix est écrit sur CE N° (vinted_annonce_numeros).
// 390 tactile et 1512. Jugé sur des data-* et des requêtes. Aucune erreur de page.
// L'impression (src/ecrans/Impression.js) est jouée par imprimer-compte-exact et
// apercu-bordereaux ; « Au comptoir » (ModeRelais) par preparer-relais (R1–R6, hors ligne compris).
// `BANC_CAPTURE=<dossier>` : les captures des feuilles (à REGARDER).
'use strict';
const path = require('path'), fs = require('fs');
if (!process.env.VITESSE_CPU) process.env.VITESSE_CPU = '1';   // on juge des gestes, pas des temps
const V = require('./vitesse.cjs');
const CAPT = process.env.BANC_CAPTURE || '';
if (CAPT) fs.mkdirSync(CAPT, { recursive: true });

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d !== undefined && !c ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); };
const pret = () => document.body.innerText.length > 200 && !!document.querySelector('.vrm-app-header');

async function jouer(b, vp, tab, f) {
  const demandes = [];
  const erreurs = [];
  const r = await V.ouvrir(b, vp, tab, pret, null, {
    memoire: false, deuxieme: false,
    avantGoto: async (pg) => {
      pg.on('request', (q) => demandes.push(q.url()));
      pg.on('pageerror', (e) => erreurs.push(e.message));
    },
    apres: async (pg) => { try { return await f(pg, demandes); } catch (e) { return { erreur: String(e && e.message || e).slice(0, 3000) }; } },
  });
  return { ...(r.apres || {}), erreursPage: erreurs.filter((m) => !/ResizeObserver/.test(m)) };
}

(async () => {
  await V.demarrer();
  const b = await V.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + V.PORT] });
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 900 }]) {
      const W = vp.width;
      // ── V. Visuel réseaux ──
      console.log(`── V. Visuel réseaux · ${W}`);
      const v = await jouer(b, vp, 'journee', async (pg, demandes) => {
        const avant = demandes.filter((u) => /\/assets\/visuelsReseaux-/.test(u)).length;
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:visuels', { detail: { items: [{ id: 990001, title: 'Basket banc bleue', price: { amount: '80.0', currency_code: 'EUR' }, size_title: '42', brand_title: 'Banc', photo: { url: '' } }] } })));
        await pg.waitForSelector('[data-visuels]', { timeout: 20000 });
        const feuille = await pg.evaluate(() => { const e = document.querySelector('[data-visuels]'); return { lot: e.getAttribute('data-visuels-lot'), formats: document.querySelectorAll('[data-visuels-format]').length }; });
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `visuels-${W}.png`) });
        return { avant, apres: demandes.filter((u) => /\/assets\/visuelsReseaux-/.test(u)).length, feuille };
      });
      dit(!v.erreur && v.feuille && v.feuille.lot === '0' && v.feuille.formats >= 2, `${W} V la feuille « Visuel réseaux » s'ouvre au geste (1 article, ses formats)`, v);
      dit(v.avant === 0 && v.apres >= 1, `${W} V son morceau (visuelsReseaux) n'est demandé qu'APRÈS le geste`, { avant: v.avant, apres: v.apres });
      dit(!v.erreursPage.length, `${W} V aucune erreur de page`, v.erreursPage);

      // ── L. La loupe : un mot part aux e-mails, un montant jamais ──
      console.log(`── L. Loupe · ${W}`);
      const l = await jouer(b, vp, 'journee', async (pg, demandes) => {
        const emails = () => demandes.filter((u) => /\/api\/email-rattacher\?[^#]*cherche=/.test(u)).map((u) => decodeURIComponent(/cherche=([^&]*)/.exec(u)[1]));
        await pg.evaluate(() => window.dispatchEvent(new Event('vrm:recherche-ouvrir')));
        await pg.waitForSelector('[data-recherche-champ]', { timeout: 15000 });
        await pg.fill('[data-recherche-champ]', 'dupont');
        for (let i = 0; i < 60 && !emails().includes('dupont'); i++) await pg.waitForTimeout(250);
        const mot = emails();
        await pg.fill('[data-recherche-champ]', '52,00 €');
        await pg.waitForTimeout(2000);
        const apresMontant = emails().filter((m) => /52/.test(m));
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `loupe-${W}.png`) });
        return { mot, apresMontant };
      });
      dit(!l.erreur && Array.isArray(l.mot) && l.mot.includes('dupont'), `${W} L « dupont » tapé dans la loupe part aux e-mails (une requête)`, l);
      dit(!l.erreur && Array.isArray(l.apresMontant) && l.apresMontant.length === 0, `${W} L « 52,00 € » (un montant) ne part jamais aux e-mails`, l);
      dit(!l.erreursPage.length, `${W} L aucune erreur de page`, l.erreursPage);

      // ── C. Coller un tableau ──
      console.log(`── C. Coller un tableau · ${W}`);
      const c = await jouer(b, vp, 'journee', async (pg) => {
        const sansPrix = await pg.evaluate(() => {
          let m = null; try { m = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || 'null'); } catch (_) {}
          if (!m) return null;
          const vus = new Map();
          for (const [id, f] of Object.entries(m)) { if (!f || f.num == null) continue; const k = String(f.num); vus.set(k, (vus.get(k) || []).concat([{ id, prix: f.buyPrice }])); }
          for (const [num, l] of vus) if (l.length === 1 && (l[0].prix == null || l[0].prix === '') && /^\d+$/.test(num)) return { num, id: l[0].id };
          return null;
        });
        if (!sansPrix) return { erreur: 'aucune fiche sans prix d’achat dans la base du banc' };
        await pg.waitForSelector('[data-stock-completer]', { timeout: 20000 });
        await pg.click('[data-stock-completer]');
        await pg.waitForSelector('[data-coller-ouvrir]', { timeout: 20000 });
        await pg.click('[data-coller-ouvrir]');
        await pg.waitForSelector('[data-coller-zone]', { timeout: 15000 });
        await pg.fill('[data-coller-zone]', `${sansPrix.num}\t37,50`);
        await pg.waitForSelector('[data-coller-enregistrer="1"]', { timeout: 10000 });
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `coller-apercu-${W}.png`) });
        await pg.click('[data-coller-enregistrer="1"]');
        await pg.waitForSelector('[data-coller-ecrits]', { timeout: 10000 });
        const ecrits = await pg.evaluate(() => document.querySelector('[data-coller-ecrits]').getAttribute('data-coller-ecrits'));
        const fiche = await pg.evaluate((id) => { try { return (JSON.parse(localStorage.getItem('vinted_annonce_numeros')) || {})[id] || null; } catch (_) { return null; } }, sansPrix.id);
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `coller-fait-${W}.png`) });
        return { sansPrix, ecrits, prix: fiche && fiche.buyPrice };
      });
      dit(!c.erreur && c.ecrits === '1', `${W} C « Enregistrer » écrit 1 prix (vérifié avant écriture)`, c);
      dit(!c.erreur && Number(String(c.prix).replace(',', '.')) === 37.5, `${W} C le prix est sur CE N° (${c.sansPrix && c.sansPrix.num}) : 37,50 €`, c);
      dit(!c.erreursPage.length, `${W} C aucune erreur de page`, c.erreursPage);
    }
  } finally {
    await b.close(); await V.fermer();
  }
  console.log(`\n${ko ? '❌' : '✅'} gestes-a-la-demande : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
