// ════════════════════════════════════════════════════════════════════════════
//  BANC « BRAVO, TON COMPTE VINTED EST UN COMPTE PRO » → SIRET → REGISTRE OFFICIEL (16 déc.)
//  L'app ENTIÈRE (dist/, harnais du banc `nouveau-vendeur`), base servie à la forme réelle (projections
//  `select=`), valeurs INVENTÉES (dépôt public). La route `/api/compte?mode=entreprise` est servie par la VRAIE
//  règle du serveur (`routeEntreprise`, api/_lib/entreprise.js) nourrie d'une réponse du registre à la forme
//  RÉELLE de recherche-entreprises.api.gouv.fr (mesurée le 16 déc.). Il MESURE (data-*, valeurs écrites, §6.4) :
//   K1  un compte PROUVÉ Pro ⇒ la feuille « Bravo » (une fois) ; « Plus tard » ⇒ noté vu, rien d'autre écrit ;
//   K2  SIRET faux (clé) ⇒ « Chercher » éteint, aucune requête ;
//   K3  la revue : ce que le registre dit (NAF, création, état, EI, TVA calculée), « Source … lu le » ;
//       RIEN écrit avant « C'est bien moi » ;
//   K4  « C'est bien moi » : Ma facture remplie (champs vides), statut micro + 12,4 % posés sur ses réponses ;
//   K5  une saisie à la main (nom, ville) n'est JAMAIS écrasée ;
//   K6  entreprise CESSÉE ⇒ dite, aucun « C'est bien moi », rien écrit ;
//   K7  nom différent du compte Vinted Pro ⇒ dit, rien écrit.
//  `SHOTS=dossier` : captures (à REGARDER, §6.2). `THEMES` (clair,sombre), `LARGEURS` (390,1512). Un banc ne meurt pas.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || String(9300 + Math.floor(Math.random() * 300));
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const THEMES = liste('THEMES', 'clair,sombre');
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const SCENARIOS = liste('SCENARIOS', 'remplir,saisie,cessee,nom,plustard');
const SHOTS = process.env.SHOTS || '';
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };

const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; };
const SIREN = ['912345670', '912345671', '912345672', '912345673', '912345674', '912345675', '912345676', '912345677', '912345678', '912345679'].find(luhn);
const SIRET = (() => { for (let k = 10; k < 100000; k++) { const s = SIREN + String(k).padStart(5, '0'); if (luhn(s)) return s; } })();
const FAUX = SIRET.slice(0, 13) + String((Number(SIRET[13]) + 1) % 10);
const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();

// La réponse du registre, forme RÉELLE (clés relevées sur une vraie réponse le 16 déc.), valeurs inventées.
const registre = (cessee) => {
  const siege = { siret: SIRET, adresse: '8 RUE DE L’EXEMPLE 35000 RENNES', code_postal: '35000', libelle_commune: 'RENNES', etat_administratif: cessee ? 'F' : 'A',
    activite_principale: '47.91B', activite_principale_registre_metier: null, est_siege: true, date_creation: '2021-03-15', liste_enseignes: null, nom_commercial: null };
  return { results: [{ siren: SIREN, siren_conserve: null, nom_complet: 'ATELIER EXEMPLE SNEAKERS', nom_raison_sociale: null, sigle: null, nombre_etablissements: 1, nombre_etablissements_ouverts: cessee ? 0 : 1,
    siege, activite_principale: '47.91B', section_activite_principale: 'G', categorie_entreprise: 'PME', date_creation: '2021-03-15', date_fermeture: cessee ? '2025-06-30' : null,
    etat_administratif: cessee ? 'C' : 'A', nature_juridique: '1000', matching_etablissements: [siege], finances: null, complements: { est_entrepreneur_individuel: true }, tva: null }],
  total_results: 1, page: 1, per_page: 5, total_pages: 1 };
};

const base = ({ ba = { id: 77 }, fiche = null } = {}) => ({ comptes: [{ ...NV.JEU_COMPTES[0], login: 'atelier.banc' }], ecritures: 0, lignes: [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z' }, vrm_configuration: { etat: 'plusTard', at: iso(1), statut: null, version: 1 } } },
  { id: 'harvest_111_profile', data: { uid: '111', capturedAt: iso(0.01), payload: { user: { id: 111, login: 'atelier.banc', business: true, business_account_id: 77, business_account: ba } } } },
  ...(fiche ? [{ id: 'vrm_pro_facture', data: fiche }] : []),
] });

const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const ligne = (b, id) => { const r = b.lignes.find((x) => x.id === id); return r ? r.data : null; };
const vis = async (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => e.getClientRects().length), sel).catch(() => false);

async function ouvrir(nav, W, sombre, b, cessee) {
  const S = await import(pathToFileURL(path.join(__dirname, '..', '..', 'api', '_lib', 'entreprise.js')).href);
  const o = await NV.ouvrir(nav, { W, sombre, base: b, tab: 'journee' });
  o.appels = [];
  await o.pg.route(/\/api\/compte\?mode=entreprise/, async (r) => {
    const u = new URL(r.request().url()); o.appels.push(u.searchParams.get('siret'));
    const sortants = [];
    const rep = await S.routeEntreprise(u.searchParams.get('siret'), async (x) => { sortants.push(x); return { ok: true, json: async () => registre(cessee) }; });
    o.sortants = sortants;
    return r.fulfill({ status: rep.status, contentType: 'application/json', body: JSON.stringify(rep.body) });
  });
  return o;
}
async function jusquaRevue(o) {
  await o.pg.click('[data-cps-renseigner]', { timeout: 8000 }).catch(() => {});
  await o.pg.waitForSelector('[data-cps-siret]', { timeout: 8000 }).catch(() => {});
  await o.pg.fill('[data-cps-siret]', SIRET).catch(() => {});
  await o.pg.click('[data-cps-chercher]', { timeout: 8000 }).catch(() => {});
  await o.pg.waitForSelector('[data-cps-etape="revue"]', { timeout: 12000 }).catch(() => {});
  await o.pg.waitForTimeout(800).catch(() => {});
}

(async () => {
  await new Promise((r) => NV.srv.listen(Number(process.env.BANC_PORT), r));
  const nav = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] } : {});
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      const sombre = theme === 'sombre'; const T = (s) => `[${W} ${theme} ${s}]`;
      if (SCENARIOS.includes('remplir')) try {
        const b = base(); const o = await ouvrir(nav, W, sombre, b, false);
        await o.pg.waitForSelector('[data-cps-feuille]', { timeout: 20000 }).catch(() => {});
        dit(await vis(o.pg, '[data-cps-etape="bravo"]'), `${T('remplir')} K1 compte Vinted PROUVÉ Pro ⇒ la feuille « Bravo »`);
        await o.pg.waitForTimeout(600).catch(() => {}); await capture(o.pg, `${W}-${theme}-1-bravo`);
        await o.pg.click('[data-cps-renseigner]', { timeout: 8000 }).catch(() => {});
        await o.pg.waitForSelector('[data-cps-siret]', { timeout: 8000 }).catch(() => {});
        await o.pg.fill('[data-cps-siret]', FAUX).catch(() => {});
        await o.pg.waitForTimeout(300).catch(() => {});
        const etatFaux = await o.pg.getAttribute('[data-cps-siret-etat]', 'data-cps-siret-etat').catch(() => null);
        await o.pg.click('[data-cps-chercher]', { timeout: 1500, force: true }).catch(() => {});
        await o.pg.waitForTimeout(600).catch(() => {});
        dit(etatFaux === 'cle' && o.appels.length === 0, `${T('remplir')} K2 SIRET à la clé fausse : dit, aucune requête`, { etatFaux, appels: o.appels });
        await capture(o.pg, `${W}-${theme}-2-siret-faux`);
        await o.pg.fill('[data-cps-siret]', SIRET).catch(() => {});
        await o.pg.click('[data-cps-chercher]', { timeout: 8000 }).catch(() => {});
        await o.pg.waitForSelector('[data-cps-etape="revue"]', { timeout: 12000 }).catch(() => {});
        await o.pg.waitForTimeout(900).catch(() => {});
        const montre = await o.pg.evaluate(() => [...document.querySelectorAll('[data-cps-montre]')].map((e) => [e.getAttribute('data-cps-montre'), e.textContent.replace(/\s+/g, ' ').trim()]));
        const m = Object.fromEntries(montre);
        dit(o.appels.length === 1 && o.sortants && o.sortants.length === 1 && new URL(o.sortants[0]).host === 'recherche-entreprises.api.gouv.fr', `${T('remplir')} K3 une requête, au seul registre officiel`, { appels: o.appels, sortants: o.sortants });
        dit(/47\.91B/.test(m.naf || '') && /2021/.test(m.creation || '') && !!m.etat && !!m.ei && /FR\d{2}912345/.test(m.tva || ''), `${T('remplir')} K3 la revue dit NAF, création, état, EI, TVA calculée`, m);
        const pied = await o.pg.evaluate(() => (document.querySelector('[data-cps-etape="revue"]') || document.body).innerText);
        dit(/INSEE\/SIRENE/.test(pied) && /2026/.test(pied), `${T('remplir')} K3 « Source : registre officiel (INSEE/SIRENE), lu le … »`);
        dit(ligne(b, 'vrm_pro_facture') === null, `${T('remplir')} K3 rien écrit avant « C'est bien moi »`, ligne(b, 'vrm_pro_facture'));
        await capture(o.pg, `${W}-${theme}-3-revue`);
        await o.pg.click('[data-cps-regime="micro"]').catch(() => {});
        await o.pg.click('[data-cps-tvaregime="franchise"]').catch(() => {});
        await o.pg.fill('[data-cps-champ="email"] input', 'factures@exemple.fr').catch(() => {});
        await o.pg.waitForTimeout(300).catch(() => {});
        await capture(o.pg, `${W}-${theme}-4-questions`);
        await o.pg.click('[data-cps-cestmoi]', { timeout: 8000 }).catch(() => {});
        await o.pg.waitForSelector('[data-cps-etape="fait"]', { timeout: 12000 }).catch(() => {});
        await o.pg.waitForTimeout(1500).catch(() => {});
        const f = ligne(b, 'vrm_pro_facture') || {};
        dit(f.siret === SIRET && f.nom === 'ATELIER EXEMPLE SNEAKERS' && f.adresse === '8 RUE DE L’EXEMPLE' && f.codePostal === '35000' && f.ville === 'RENNES' && f.forme === 'EI' && f.tva_regime === 'franchise' && f.email === 'factures@exemple.fr' && !f.tva,
          `${T('remplir')} K4 « C'est bien moi » : Ma facture remplie (franchise ⇒ aucun n° de TVA)`, f);
        const ls = await o.pg.evaluate(() => ({ regime: localStorage.getItem('vinted_regime'), taux: localStorage.getItem('vinted_urssaf_taux'), opts: localStorage.getItem('vrm_micro_options'), vu: localStorage.getItem('vrm_pro_bravo_vu') }));
        dit(/micro/.test(ls.regime || '') && /12\.4/.test(ls.taux || '') && /vente/.test(ls.opts || '') && /111/.test(ls.vu || ''), `${T('remplir')} K4 statut micro, 12,4 % (activité achat-revente) posés sur SES réponses ; compte noté vu`, ls);
        await capture(o.pg, `${W}-${theme}-5-fait`);
        dit(!o.journal.erreurs.length, `${T('remplir')} aucune erreur JS`, o.journal.erreurs.join(' | '));
        await o.ctx.close().catch(() => {});
      } catch (e) { dit(false, `[${W} ${theme}] le scénario va au bout (un banc ne meurt pas)`, e.message); }
      if (SCENARIOS.includes('saisie')) try {
        const b = base({ fiche: { nom: 'Mon nom à moi', ville: 'Saint-Malo', tva_regime: 'marge' } }); const o = await ouvrir(nav, W, sombre, b, false);
        await o.pg.waitForSelector('[data-cps-feuille]', { timeout: 20000 }).catch(() => {});
        await jusquaRevue(o);
        const cas = await o.pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-cps-champ]')].map((e) => [e.getAttribute('data-cps-champ'), e.getAttribute('data-cps-cas')])));
        dit(cas.nom === 'garde' && cas.ville === 'garde' && cas.adresse === 'vide', `${T('saisie')} K5 la revue dit « on garde le tien » (nom, ville)`, cas);
        dit(!(await vis(o.pg, '[data-cps-question="tva"]')), `${T('saisie')} K5 régime de TVA déjà choisi : la question n'est pas reposée`);
        await capture(o.pg, `${W}-${theme}-6-saisie`);
        await o.pg.click('[data-cps-cestmoi]', { timeout: 8000 }).catch(() => {});
        await o.pg.waitForSelector('[data-cps-etape="fait"]', { timeout: 12000 }).catch(() => {});
        await o.pg.waitForTimeout(1200).catch(() => {});
        const f = ligne(b, 'vrm_pro_facture') || {};
        dit(f.nom === 'Mon nom à moi' && f.ville === 'Saint-Malo' && f.adresse === '8 RUE DE L’EXEMPLE' && f.tva_regime === 'marge' && /^FR\d{2}912345/.test(f.tva || ''),
          `${T('saisie')} K5 sa saisie reste, les champs vides sont remplis (marge ⇒ n° de TVA écrit)`, f);
        dit(!o.journal.erreurs.length, `${T('saisie')} aucune erreur JS`, o.journal.erreurs.join(' | '));
        await o.ctx.close().catch(() => {});
      } catch (e) { dit(false, `[${W} ${theme}] le scénario va au bout (un banc ne meurt pas)`, e.message); }
      if (SCENARIOS.includes('cessee')) try {
        const b = base(); const o = await ouvrir(nav, W, sombre, b, true);
        await o.pg.waitForSelector('[data-cps-feuille]', { timeout: 20000 }).catch(() => {});
        await jusquaRevue(o);
        const etat = await o.pg.getAttribute('[data-cps-etape="revue"]', 'data-cps-etat').catch(() => null);
        dit(etat === 'ferme' && await vis(o.pg, '[data-cps-refus="ferme"]') && !(await vis(o.pg, '[data-cps-cestmoi]')), `${T('cessee')} K6 entreprise cessée : dite, aucun « C'est bien moi »`, etat);
        await capture(o.pg, `${W}-${theme}-7-cessee`);
        dit(ligne(b, 'vrm_pro_facture') === null, `${T('cessee')} K6 rien écrit`);
        await o.ctx.close().catch(() => {});
      } catch (e) { dit(false, `[${W} ${theme}] le scénario va au bout (un banc ne meurt pas)`, e.message); }
      if (SCENARIOS.includes('nom')) try {
        const b = base({ ba: { id: 77, legal_name: 'Boutique Tout Autre' } }); const o = await ouvrir(nav, W, sombre, b, false);
        await o.pg.waitForSelector('[data-cps-feuille]', { timeout: 20000 }).catch(() => {});
        await jusquaRevue(o);
        const etat = await o.pg.getAttribute('[data-cps-etape="revue"]', 'data-cps-etat').catch(() => null);
        dit(etat === 'nom-different' && !(await vis(o.pg, '[data-cps-cestmoi]')), `${T('nom')} K7 nom différent du compte Vinted Pro : dit, rien à valider`, etat);
        await capture(o.pg, `${W}-${theme}-8-nom-different`);
        dit(ligne(b, 'vrm_pro_facture') === null, `${T('nom')} K7 rien écrit`);
        await o.ctx.close().catch(() => {});
      } catch (e) { dit(false, `[${W} ${theme}] le scénario va au bout (un banc ne meurt pas)`, e.message); }
      if (SCENARIOS.includes('plustard')) try {
        const b = base(); const o = await ouvrir(nav, W, sombre, b, false);
        await o.pg.waitForSelector('[data-cps-feuille]', { timeout: 20000 }).catch(() => {});
        await o.pg.click('[data-cps-plus-tard]', { timeout: 8000 }).catch(() => {});
        await o.pg.waitForTimeout(1500).catch(() => {});
        const vu = await o.pg.evaluate(() => localStorage.getItem('vrm_pro_bravo_vu'));
        dit(/111/.test(vu || '') && !(await vis(o.pg, '[data-cps-etape]')) && ligne(b, 'vrm_pro_facture') === null, `${T('plustard')} K1 « Plus tard » : fermée, compte noté vu, rien d'autre écrit`, vu);
        await o.pg.reload({ waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(7000).catch(() => {});
        dit(!(await vis(o.pg, '[data-cps-feuille]')), `${T('plustard')} K1 une fois : rechargée, la feuille ne revient pas`);
        await o.ctx.close().catch(() => {});
      } catch (e) { dit(false, `[${W} ${theme}] le scénario va au bout (un banc ne meurt pas)`, e.message); }
    }
  } finally { await nav.close().catch(() => {}); NV.srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
