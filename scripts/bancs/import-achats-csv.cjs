require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  ACHATS → MENU → « IMPORTER UN FICHIER » : les achats d'un autre outil (CSV) — 3 déc. 2026, lot import-achats-csv
//  Base et fichier INVENTÉS (dépôt public). La ligne `vrm_achats_importes` est tenue par CE banc (POST / PATCH gardé
//  par `data->>rev`, comme la vraie base) : l'écriture passe par le vrai chemin (lire-fusionner-réécrire).
//  Mesures RENDUES (data-* et nombres) — 1512 et 390, sombre et clair :
//    I1 le menu d'Achats porte « Importer » ; la feuille s'ouvre sur le dépôt du fichier ;
//    I2 l'aperçu : 5 nouveaux · 1 déjà connu (capté par l'extension, même transaction) · 4 écartés (sans identité,
//       autre devise, devise pas dite, une vente) — chaque raison comptée ; aucune écriture avant « Importer » ;
//    I3 « Importer » écrit 6 achats (ligne relue, rev 1) ; rien de « Adressé à » dans la ligne ;
//    I4 Achats montre les 5 importés (marqués « importé »), le capté UNE fois et non marqué ; deux articles au même titre
//       = deux lignes ; l'achat « à retirer » est dans « À retirer » avec son transporteur ;
//    I5 réimport du même fichier : 0 nouveau, 6 déjà connus ; la ligne n'est PAS réécrite ;
//    I6 la feuille : aucun nom d'outil tiers, ≤ 8 mots par bloc, le chiffre des nouveaux à l'accent (vert la nuit),
//       ni bleu, ni violet, ni orange ; la page ne défile pas en largeur au téléphone ; aucune erreur de page.
//  `BANC_DIST=<dist d'avant>` pour le juger sur l'ancien build (il DOIT rougir) ; `SHOTS=` les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-import-achats-csv');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '1512,390').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const H = 3600000, J = 24 * H, NOW = Date.now();
const iso = (ms) => new Date(NOW + ms).toISOString();

// ── Le fichier FACTICE (les libellés français du dialogue d'export) ──────────────────────
const ENTETES = ['ID de commande', 'ID de transaction', 'Rôle', 'Compte', 'ID du compte', 'Adressé à', 'Article', "Nombre d'articles", 'ID des articles', 'URL de la photo',
  'Prix', 'Devise', 'Total', 'Statut', 'Groupe de statut', 'Formulation de Vinted', 'Disponible le', 'Transporteur', 'Numéro de suivi', 'Point relais', 'Adresse du point relais', 'Commandée le'];
const ADRESSE = 'Personne Fictive 12 rue Imaginaire';
const L = (o) => ['', o.tx || '', o.role || 'Acheteur', 'compte_achat_demo', '900001', ADRESSE, o.titre, o.nb || '1', o.items || '', `https://images1.vinted.net/t/imp${o.tx || o.items}/f800/p.jpeg`,
  o.prix, o.devise == null ? 'EUR' : o.devise, o.total || '', '', o.groupe || '', o.form || '', o.dispo || '', o.transp || '', o.suivi || '', o.point || '', o.adr || '', o.date || iso(-3 * J)];
const LIGNES = [
  L({ tx: '7100000001', items: '6100000001', titre: 'Nike Air Max 90 banc import 42', prix: '45.50', total: '52.38', groupe: 'À retirer', form: 'Le colis est disponible au point relais', transp: 'Mondial Relay', suivi: '88540001', point: 'TABAC FICTIF', adr: '1 PLACE INVENTEE, 99002 VILLEDEMO', dispo: iso(-20 * H), date: iso(-4 * J) }),
  L({ tx: '7100000002', items: '6100000002', titre: 'Adidas Samba banc import 41', prix: '60.00', total: '64.20', groupe: 'Terminées', form: 'Commande finalisée', date: iso(-20 * J) }),
  L({ tx: '7100000003', items: '6100000003', titre: 'Adidas Samba banc import 41', prix: '58.00', total: '62.10', groupe: 'En livraison', transp: 'Vinted Go', suivi: 'VG88540003', date: iso(-2 * J) }),
  L({ tx: '7100000004', items: '6100000041|6100000042|6100000043', nb: '3', titre: 'Lot de 3 paires banc import', prix: '120.00', total: '126.50', groupe: 'Terminées', form: 'Commande finalisée', date: iso(-30 * J) }),
  L({ titre: 'Sans identité', prix: '10.00' }),
  L({ tx: '7100000006', items: '6100000006', titre: 'Article en livres', prix: '30.00', devise: 'GBP' }),
  L({ tx: '7100000007', items: '6100000007', titre: 'Ma vente', prix: '80.00', role: 'Vendeur' }),
  L({ items: '6100000008', titre: 'Puma sans transaction banc import', prix: '20.00', groupe: 'Préparation', date: iso(-1 * J) }),
  L({ tx: '7100000010', items: '6100000010', titre: 'Devise absente', prix: '15.00', devise: '' }),
  L({ tx: '7100000011', items: '6100000011', titre: 'Titre du fichier', prix: '33.00', groupe: 'En livraison', transp: 'Chronopost', suivi: 'XY88540011FR', date: iso(-5 * J) }),
];
const q = (c) => (/[",\n]/.test(c) ? '"' + String(c).replace(/"/g, '""') + '"' : c);
const CSV = Buffer.from([ENTETES, ...LIGNES].map((r) => r.map(q).join(',')).join('\r\n') + '\r\n', 'utf8');

function baseImport() {
  const b = base();
  const uid = b.accounts[0].vinted_user_id;
  const ligne = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`);
  ligne.data.capturedAt = iso(-H);
  // L'achat DÉJÀ capté par l'extension (même n° de transaction que la dernière ligne du fichier).
  ligne.data.payload.my_orders.unshift({ transaction_id: 7100000011, conversation_id: 81000011, title: 'Titre capté par l’extension banc', price: { amount: '33.0', currency_code: 'EUR' },
    status: "Commande expédiée et en cours d'acheminement ! ", transaction_user_status: 'waiting', date: iso(-5 * J), photo: { url: 'https://images1.vinted.net/t/capte11/f800/p.jpeg' } });
  ligne.data.nItems = ligne.data.payload.my_orders.length;   // le compteur scalaire suit la liste (vraie forme : l'app le lit d'abord)
  return b;
}
// La ligne `vrm_achats_importes`, tenue ici comme la vraie base : POST (création), PATCH gardé par `data->>rev`.
function brancherLigne(pg, b, journal) {
  return pg.route('**/rest/v1/app_data**', async (r) => {
    const req = r.request(), m = req.method(), u = decodeURIComponent(req.url());
    if (!/vrm_achats_importes/.test(u + (req.postData() || ''))) return r.fallback();
    const ligne = () => b.rows.find((x) => x.id === 'vrm_achats_importes');
    if (m === 'GET') {
      const l = ligne();
      journal.push('GET');
      if (/select=achats:data->achats/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(l ? [{ achats: l.data.achats }] : []) });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(l ? [{ id: l.id, data: l.data }] : []) });
    }
    if (m === 'POST') {
      journal.push('POST');
      if (ligne()) return r.fulfill({ status: 409, contentType: 'application/json', body: '{}' });
      const corps = JSON.parse(req.postData() || '{}'); const row = Array.isArray(corps) ? corps[0] : corps;
      b.rows.push({ id: row.id, data: row.data });
      return r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify([{ id: row.id }]) });
    }
    if (m === 'PATCH') {
      journal.push('PATCH');
      const l = ligne(); const rev = (/data->>rev=eq\.(\d+)/.exec(u) || [])[1];
      if (!l || String(l.data.rev) !== String(rev)) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      l.data = JSON.parse(req.postData() || '{}').data;
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: l.id }]) });
    }
    return r.fallback();
  });
}
async function monter(nav, W, th, b, journal) {
  const o = await ouvrir(nav, { W, sombre: th === 'sombre', b, url: '/?tab=achats', dsf: W < 600 ? 2 : 1 });
  await brancherLigne(o.pg, b, journal);
  if (process.env.DBG) o.pg.on('response', async (r) => { const u = decodeURIComponent(r.url()); if (/orders_purchased|achats_importes/.test(u)) { let t = ''; try { t = (await r.text()).slice(0, 160); } catch (_) {} console.log('DBG', r.request().method(), r.status(), u.slice(u.indexOf('/rest/'), u.indexOf('/rest/') + 220), '=>', t); } });
  await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_tableau_achats'); localStorage.removeItem('vrm_filtres_achats'); localStorage.setItem('vrm_achats_onglet', 'toutes'); } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  return o;
}
const ouvrirImport = async (pg) => {
  await attendre(pg, () => [...document.querySelectorAll('[data-achats-plus]')].some((e) => e.getClientRects().length), 45000);
  const etat = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-achats-plus]')].find((e) => e.getClientRects().length); return b ? b.getAttribute('data-achats-plus') : ''; });
  if (etat !== 'ouvert') await pg.locator('[data-achats-plus]').filter({ visible: true }).first().click({ timeout: 15000 }).catch(async (e) => { await pg.screenshot({ path: path.join(SHOTS, 'clic-plus-rate.png') }); throw e; });
  await attendre(pg, () => !!document.querySelector('[data-aso-ouvrir="importer"]'), 10000);
  await pg.click('[data-aso-ouvrir="importer"]');
  return attendre(pg, () => !!document.querySelector('[data-aic]'), 10000);
};
const mesureFeuille = (pg) => pg.evaluate(() => {
  const f = document.querySelector('[data-aic]'); if (!f) return null;
  const blocs = [...f.querySelectorAll('p, span, h1, h2, h3, button, label > span')].filter((e) => e.getClientRects().length && ![...e.children].some((c) => c.textContent.trim()) && !e.closest('[data-aic-nom]'))
    .map((e) => e.textContent.trim()).filter(Boolean);
  const mots = blocs.map((t) => ({ t, n: t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length }));
  const ch = f.querySelector('.vrm-aic-tuile:first-child .vrm-aic-chiffre') || f.querySelector('.vrm-aic-fait .vrm-aic-chiffre');
  const couleurs = [...f.querySelectorAll('*')].filter((e) => e.getClientRects().length).flatMap((e) => { const s = getComputedStyle(e); return [s.color, s.backgroundColor]; });
  return { texte: f.textContent, trop: mots.filter((x) => x.n > 8), chiffre: ch ? getComputedStyle(ch).color : '', couleurs: [...new Set(couleurs)] };
});
// ni bleu, ni violet, ni orange/ambre : teinte d'une couleur saturée
const teinte = (c) => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c); if (!m) return null; const [r, g, b] = [m[1], m[2], m[3]].map((x) => x / 255); const a = m[4] == null ? 1 : Number(m[4]); if (a < 0.2) return null;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn < 0.18) return null; let h; if (mx === r) h = ((g - b) / (mx - mn)) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4; return (h * 60 + 360) % 360; };

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const W of LARG) for (const th of THEMES) {
      console.log(`\n── Achats · Importer un fichier · ${W} · ${th}`);
      const b = baseImport(); const journal = [];
      const { ctx, pg, erreurs } = await monter(nav, W, th, b, journal);
      // Les achats déjà captés doivent être LUS avant l'aperçu (sinon « déjà connus » n'a rien à comparer) : comme Julien,
      // on attend la liste ; vide, on touche « Rafraîchir » du tableau.
      const nLignes = () => attendre(pg, () => document.querySelectorAll('[data-achats-tableau] [data-tt-ligne]').length > 0, 20000);
      if (!await nLignes()) { await pg.locator('[data-achats-tableau] [data-tt-rafraichir]').filter({ visible: true }).first().click({ timeout: 15000 }).catch(() => {}); await nLignes(); }
      const vu = await ouvrirImport(pg);
      dit(vu && await pg.evaluate(() => !!document.querySelector('[data-aic="choisir"] [data-aic-fichier]')), 'I1 Achats → menu → « Importer » ouvre la feuille sur le dépôt du fichier');
      if (!vu) { await pg.screenshot({ path: path.join(SHOTS, `rate-${W}-${th}.png`) }); await ctx.close(); continue; }
      await pg.waitForTimeout(500);
      await pg.screenshot({ path: path.join(SHOTS, `choisir-${W}-${th}.png`) });
      const M0 = await mesureFeuille(pg);
      await pg.setInputFiles('[data-aic-fichier]', { name: 'commandes-export.csv', mimeType: 'text/csv', buffer: CSV });
      const ap = await attendre(pg, () => !!document.querySelector('[data-aic-resume]'), 10000);
      const A = await pg.evaluate(() => { const r = document.querySelector('[data-aic-resume]'); const g = (k) => Number(r.getAttribute(k));
        return { nouveaux: g('data-aic-nouveaux'), connus: g('data-aic-connus'), ecartees: g('data-aic-ecartees'), ventes: g('data-aic-ventes'),
          raisons: Object.fromEntries([...document.querySelectorAll('[data-aic-raison]')].map((e) => [e.getAttribute('data-aic-raison'), Number(e.getAttribute('data-aic-n'))])),
          captes: document.querySelector('[data-aic]').getAttribute('data-aic-captes'), bouton: (document.querySelector('[data-aic-importer]') || { getAttribute: () => '' }).getAttribute('data-aic-importer'), manquantes: (document.querySelector('[data-aic-manquantes]') || { getAttribute: () => '' }).getAttribute('data-aic-manquantes') }; });
      dit(ap && A.nouveaux === 5 && A.connus === 1 && A.ecartees === 3 && A.ventes === 1, `I2 aperçu : ${A.nouveaux} nouveaux · ${A.connus} déjà connu · ${A.ecartees} écartés + ${A.ventes} vente`, A);
      dit(A.raisons['sans-identite'] === 1 && A.raisons['autre-devise'] === 1 && A.raisons['devise-inconnue'] === 1 && A.raisons.vente === 1, 'I2 chaque raison est comptée (sans n°, autre devise, devise pas dite, vente)', A.raisons);
      dit(A.manquantes === '', 'I2 aucune colonne utile ne manque : rien n’est nommé « absent »', A.manquantes);
      dit(!journal.includes('POST') && !journal.includes('PATCH'), 'I2 rien n’est écrit avant « Importer »', journal);
      const M1 = await mesureFeuille(pg);
      await pg.waitForTimeout(300);
      await pg.screenshot({ path: path.join(SHOTS, `apercu-${W}-${th}.png`) });
      await pg.click('[data-aic-importer]');
      const fait = await attendre(pg, () => !!document.querySelector('[data-aic-fait]'), 15000);
      const l = b.rows.find((x) => x.id === 'vrm_achats_importes');
      dit(fait && l && Object.keys(l.data.achats).length === 6 && l.data.rev === 1, `I3 « Importer » écrit 6 achats (rev ${l && l.data.rev})`, l && Object.keys(l.data.achats));
      dit(l && !JSON.stringify(l.data).includes('Fictive') && !JSON.stringify(l.data).includes('Imaginaire'), 'I3 rien de « Adressé à » dans la ligne écrite');
      await pg.screenshot({ path: path.join(SHOTS, `fait-${W}-${th}.png`) });
      await pg.click('[data-aic-fermer]'); await pg.waitForTimeout(600);
      const listes = await attendre(pg, () => document.querySelectorAll('[data-achats-tableau] [data-achat-importe="1"]').length >= 1, 20000);
      await pg.waitForTimeout(800);
      // La liste montre 100 lignes à la fois : on cherche comme Julien (« banc », dans le champ de recherche du tableau).
      const chercher = async (t) => { const c = pg.locator('[data-achats-tableau] [data-tt-recherche] input').first(); await c.fill(t).catch(() => {}); await pg.waitForTimeout(600); };
      await chercher('banc');
      const T = await pg.evaluate(() => { const lig = [...document.querySelectorAll('[data-achats-tableau] [data-tt-ligne]')];
        const de = (k) => lig.filter((e) => e.getAttribute('data-tt-ligne') === k);
        return { importes: lig.filter((e) => e.getAttribute('data-achat-importe') === '1').map((e) => e.getAttribute('data-tt-ligne')),
          capte: de('7100000011').map((e) => ({ imp: e.getAttribute('data-achat-importe'), titre: e.textContent.includes('capté par l’extension') })),
          samba: lig.filter((e) => /Samba banc import/.test(e.textContent)).length, pastille: lig.some((e) => e.getAttribute('data-achat-importe') === '1' && /importé/.test(e.textContent)) }; });
      dit(listes && T.importes.length === 5 && ['7100000001', '7100000002', '7100000003', '7100000004', 'item-6100000008'].every((k) => T.importes.includes(k)), `I4 Achats montre les 5 importés (${T.importes.join(', ')})`, T);
      dit(T.pastille, 'I4 la ligne d’un importé dit « importé »', T);
      dit(T.capte.length === 1 && T.capte[0].imp !== '1' && T.capte[0].titre, 'I4 l’achat déjà capté : une ligne, son titre capté, pas marqué « importé »', T.capte);
      dit(T.samba === 2, 'I4 deux articles au même titre ⇒ deux lignes', T.samba);
      await pg.screenshot({ path: path.join(SHOTS, `achats-importes-${W}-${th}.png`) });
      await pg.click('[data-ak-onglet="retirer"]').catch(() => {}); await pg.waitForTimeout(500);
      const Rt = await pg.evaluate(() => { const e = document.querySelector('[data-achats-tableau] [data-tt-ligne="7100000001"]'); return e ? { onglet: e.getAttribute('data-achat-onglet'), transp: (e.querySelector('[data-achat-transporteur]') || { getAttribute: () => '' }).getAttribute('data-achat-transporteur'), texte: e.textContent } : null; });
      dit(Rt && Rt.onglet === 'retirer' && /mondial/i.test(Rt.transp || Rt.texte), 'I4 l’achat « à retirer » est dans « À retirer », avec son transporteur', Rt);
      await pg.screenshot({ path: path.join(SHOTS, `retirer-importe-${W}-${th}.png`) });
      await pg.click('[data-ak-onglet="toutes"]').catch(() => {}); await chercher(''); await pg.waitForTimeout(300);
      // I5 — réimport
      const nPatch = journal.filter((x) => x === 'PATCH' || x === 'POST').length;
      await ouvrirImport(pg);
      await pg.setInputFiles('[data-aic-fichier]', { name: 'commandes-export.csv', mimeType: 'text/csv', buffer: CSV });
      await attendre(pg, () => !!document.querySelector('[data-aic-resume]'), 10000);
      const B = await pg.evaluate(() => { const r = document.querySelector('[data-aic-resume]'); return { nouveaux: Number(r.getAttribute('data-aic-nouveaux')), connus: Number(r.getAttribute('data-aic-connus')), captes: document.querySelector('[data-aic]').getAttribute('data-aic-captes') }; });
      dit(B.nouveaux === 0 && B.connus === 6, `I5 réimport : ${B.nouveaux} nouveau, ${B.connus} déjà connus`, B);
      await pg.click('[data-aic-importer]'); await attendre(pg, () => !!document.querySelector('[data-aic-fait]'), 15000);
      const l2 = b.rows.find((x) => x.id === 'vrm_achats_importes');
      dit(journal.filter((x) => x === 'PATCH' || x === 'POST').length === nPatch && l2.data.rev === 1 && Object.keys(l2.data.achats).length === 6, 'I5 le réimport ne réécrit pas la ligne (aucun doublon, rev inchangée)', { journal, rev: l2.data.rev });
      await pg.click('[data-aic-fermer]').catch(() => {});
      // I6
      const tout = [M0, M1].filter(Boolean);
      dit(tout.length === 2 && tout.every((x) => !/kops|v-?tools/i.test(x.texte)), 'I6 aucun nom d’outil tiers dans la feuille');
      dit(tout.every((x) => !x.trop.length), 'I6 ≤ 8 mots par bloc', tout.map((x) => x.trop));
      const hues = [...new Set(tout.flatMap((x) => x.couleurs))].map((c) => ({ c, h: teinte(c) })).filter((x) => x.h != null);
      const interdites = hues.filter((x) => (x.h >= 15 && x.h < 65) || (x.h >= 190 && x.h < 330));
      dit(!interdites.length, 'I6 ni bleu, ni violet, ni orange, ni ambre', interdites);
      // (6 déc.) l'accent se lit dans le jeton de l'app (`--n-accent`), pas en dur : la palette de nuit a changé depuis.
      const accent = await pg.evaluate(() => { const t = document.querySelector('.vrm-aic') || document.body; const p = document.createElement('span'); p.style.color = 'var(--n-accent, var(--n-encre))'; t.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; });
      dit(th === 'sombre' ? !!(M1 && M1.chiffre) && M1.chiffre === accent : true, `I6 le chiffre des nouveaux à l’accent (${M1 && M1.chiffre} / ${accent})`);
      if (W < 600) { const largeur = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); dit(largeur <= 0, `I6 tél. : la page ne défile pas en largeur (${largeur})`); }
      dit(erreurs.length === 0, `aucune erreur de page (${erreurs.length})`, erreurs);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a levé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} import-achats-csv : ${ok} vert(s), ${ko} rouge(s) — captures ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
