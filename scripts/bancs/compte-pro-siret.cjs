// ════════════════════════════════════════════════════════════════════════════
//  BANC « BRAVO, TON COMPTE VINTED EST UN COMPTE PRO » → SIRET → REGISTRE OFFICIEL (16 déc.)
//  L'app ENTIÈRE (dist/, harnais du banc `nouveau-vendeur`), base servie à la forme réelle (projections
//  `select=`), valeurs INVENTÉES (dépôt public). La route `/api/compte?mode=entreprise` est servie par la VRAIE
//  règle du serveur (`routeEntreprise`, api/_lib/entreprise.js) nourrie d'une réponse du registre à la forme
//  RÉELLE de recherche-entreprises.api.gouv.fr (mesurée le 16 déc.). Il MESURE (data-*, valeurs écrites, §6.4) :
//   K1  un compte PROUVÉ Pro ⇒ la feuille « Bravo » (une fois) ; « Non merci » ⇒ fermée pour de bon, rien d'autre écrit ;
//   K2  SIRET faux (clé) ⇒ « Chercher » éteint, aucune requête ;
//   K3  la revue : ce que le registre dit (NAF, création, état, EI, TVA calculée), « Source … lu le » ;
//       RIEN écrit avant « C'est bien moi » ;
//   K4  « C'est bien moi » : Ma facture remplie (champs vides), statut micro + 12,4 % posés sur ses réponses ;
//   K5  une saisie à la main (nom, ville) n'est JAMAIS écrasée ;
//   K6  entreprise CESSÉE ⇒ dite, aucun « C'est bien moi », rien écrit ;
//   K7  nom différent du compte Vinted Pro ⇒ dit, rien écrit.
//   (19 déc., bug de Julien : la feuille revenait à chaque ouverture, « ça n'enregistre pas »)
//   R1–R3 « C'est bien moi » puis rechargement, puis un AUTRE navigateur : la feuille ne revient pas ;
//   R4  Ma facture déjà remplie (SIRET valide) ⇒ aucune feuille ; R5 écriture ratée ⇒ dite, jamais « C'est fait » ;
//   K10 « Non merci » tenu dans SON compte (un autre navigateur ne la remontre pas) — 20 déc. : pour de bon (banc entreprise-une-fois).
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
const SCENARIOS = liste('SCENARIOS', 'remplir,saisie,cessee,nom,plustard');   // + recharge,dejaremplie,ratee (19 déc. ; la CI les lance à part)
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
      // (22 déc., finitions — train 5 : « Bravo » s'ouvrait PAR-DESSUS la Déclaration d'Argent) Une feuille est déjà ouverte quand la
      // carte Pro est prête (lue après 4 s) : elle ATTEND (jamais deux feuilles), puis s'ouvre quand l'autre est fermée.
      if (SCENARIOS.includes('empile')) try {
        const b = base(); const o = await ouvrir(nav, W, sombre, b, false);
        await o.pg.waitForTimeout(1200);
        await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:profil-ouvrir')));
        await o.pg.waitForTimeout(9000);
        const pile = await o.pg.evaluate(() => ({ n: window.__vrmFeuilles || 0, dialogues: [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height > 0).length }));
        const pro = await vis(o.pg, '[data-cps-etape="bravo"]');
        await capture(o.pg, `cps-${W}-${theme}-empile`);
        dit(pile.n >= 1 && !pro, `${T('empile')} E1 une feuille ouverte ⇒ « Bravo » attend (jamais deux feuilles)`, { pile, pro });
        // la croix (ou « Terminé ») de la feuille du dessus — le geste du doigt ; Échap seulement s'il n'y en a pas
        const croix = await o.pg.evaluate(() => { const b = document.querySelector('.n-feuille-couche:not([data-n-etat="sortie"]) .n-feuille-croix, .n-feuille-couche:not([data-n-etat="sortie"]) .n-feuille-terminer'); if (b) { b.click(); return true; } return false; }).catch(() => false);
        if (!croix) await o.pg.keyboard.press('Escape').catch(() => {});
        await o.pg.waitForTimeout(800);
        console.log('   apres fermeture', croix ? 'croix' : 'Echap', await o.pg.evaluate(() => window.__vrmFeuilles || 0));
        await o.pg.waitForSelector('[data-cps-etape="bravo"]', { timeout: 8000 }).catch(() => {});
        const apres = await o.pg.evaluate(() => window.__vrmFeuilles || 0);
        dit(await vis(o.pg, '[data-cps-etape="bravo"]') && apres === 1, `${T('empile')} E2 l'autre fermée ⇒ « Bravo » s'ouvre, seule`, { apres });
        await capture(o.pg, `cps-${W}-${theme}-empile-apres`);
        await o.ctx.close();
      } catch (e) { dit(false, `${T('empile')} déroulé`, e && e.message); }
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
        dit(/INSEE\/SIRENE/.test(pied) && new RegExp(new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" }).slice(0, 4)).test(pied), `${T('remplir')} K3 « Source : registre officiel (INSEE/SIRENE), lu le … »`);
        dit(ligne(b, 'vrm_pro_facture') === null, `${T('remplir')} K3 rien écrit avant « C'est bien moi »`, ligne(b, 'vrm_pro_facture'));
        await capture(o.pg, `${W}-${theme}-3-revue`);
        await o.pg.fill('[data-cps-champ="email"] input', 'factures@exemple.fr').catch(() => {});
        await o.pg.waitForTimeout(200).catch(() => {});
        // K7 (retour de main) : un seul anneau au focus du champ — l'input ne dessine aucun cadre à lui.
        const foc = await o.pg.evaluate(() => {
          const i = document.querySelector('[data-cps-champ="email"] input'); if (!i || document.activeElement !== i) return { focus: false };
          const cs = getComputedStyle(i), ln = getComputedStyle(i.closest('.n-champ-ligne'));
          return { focus: true, outline: cs.outlineStyle === 'none' ? 'none' : cs.outlineStyle + ' ' + cs.outlineWidth, ombre: cs.boxShadow, bord: cs.borderTopWidth, ligne: ln.boxShadow };
        }).catch((e) => ({ err: String(e) }));
        // (27 déc.) L'épaisseur est celle du design : 2 px au téléphone, 1 px à l'ordinateur (refonte de l'ordinateur du 26 déc., refonte-ordi.css
        // « .n-champ-ligne:focus-within »). Ce qui compte est jugé en plus : l'anneau n'existe qu'AU focus, et il se voit (contraste ≥ 3:1).
        const repos = await o.pg.evaluate(async () => {
          const i = document.querySelector('[data-cps-champ="email"] input'); if (!i) return null;
          const ln = i.closest('.n-champ-ligne'), nb = (x) => (String(x).match(/rgba?\(([^)]+)\)/) || [, ''])[1].split(',').map(Number);
          const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
          let f = ln, fond = null; while (f && !fond) { const c = nb(getComputedStyle(f).backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] === 1)) fond = c.slice(0, 3); f = f.parentElement; }
          const an = nb(getComputedStyle(ln).boxShadow).slice(0, 3), L = [lum(an), lum(fond || [255, 255, 255])].sort((x, y) => y - x);
          i.blur(); await new Promise((r) => setTimeout(r, 400)); const sans = getComputedStyle(ln).boxShadow; i.focus();
          return { sans, contraste: Math.round((L[0] + 0.05) / (L[1] + 0.05) * 10) / 10 };
        }).catch((e) => ({ err: String(e) }));
        dit(foc.focus && foc.outline === 'none' && (foc.ombre === 'none' || !foc.ombre) && parseFloat(foc.bord) === 0 && (W >= 1000 ? /\b[12]px/ : /2px/).test((foc.ligne || '').replace(/0px/g, '')) && !!repos && repos.sans !== foc.ligne && repos.contraste >= 3,
          `${T('remplir')} K7 champ e-mail au focus : un seul anneau (celui de la ligne), aucun cadre de l'input`, { ...foc, repos });
        await capture(o.pg, `${W}-${theme}-4b-email`);
        // K8 (retour de main) : « Répondre » ouvre les questions sur leur titre, visible en haut sans défiler.
        await o.pg.click('[data-cps-geste="regime"]', { timeout: 1500 }).catch(() => {});
        // (31 déc., CI chargée : jugé à 0,9 s au milieu du défilement doux, titre encore 70 px au-dessus) La question POSÉE se juge : son
        // titre immobile 400 ms, 8 s au plus. Un défilement qui s'arrête ailleurs reste rouge (§6.5).
        await o.pg.evaluate(async () => { const y = () => { const l = document.querySelector('[data-cps-question] legend'); return l ? Math.round(l.getBoundingClientRect().top) : null; };
          await new Promise((r) => setTimeout(r, 900)); let v = y(), t = Date.now(); const t0 = t; while (Date.now() - t0 < 8000 && Date.now() - t < 400) { await new Promise((r) => requestAnimationFrame(r)); const w = y(); if (w !== v) { v = w; t = Date.now(); } } }).catch(() => {});
        const leg = await o.pg.evaluate(() => {
          const l = document.querySelector('[data-cps-question] legend'); if (!l) return { ok: false, raison: 'pas de question' };
          let sc = l.parentElement; while (sc && !(sc.scrollHeight > sc.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
          const r = l.getBoundingClientRect(), z = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight };
          const pied = document.querySelector('[data-cps-cestmoi]'); const bas = pied ? Math.min(z.bottom, pied.getBoundingClientRect().top) : z.bottom;
          return { ok: r.height > 0 && r.top >= z.top - 1 && r.bottom <= bas + 1 && r.top - z.top < 160, haut: Math.round(r.top - z.top), texte: l.textContent };
        }).catch((e) => ({ ok: false, err: String(e) }));
        dit(leg.ok, `${T('remplir')} K8 « Répondre » : le titre de la 1re question visible en haut, sans défiler`, leg);
        await o.pg.click('[data-cps-regime="micro"]').catch(() => {});
        await o.pg.click('[data-cps-tvaregime="franchise"]').catch(() => {});
        await o.pg.waitForTimeout(300).catch(() => {});
        // K9 (retour de main) : aucun texte de la feuille avec un trait d'union élargi (U+2011, ou chiffres à chasse fixe d'Inter).
        const tirets = await o.pg.evaluate(() => {
          const f = document.querySelector('[data-cps-feuille]'); if (!f) return ['pas de feuille'];
          const mal = []; const w = document.createTreeWalker(f, NodeFilter.SHOW_TEXT);
          for (let n = w.nextNode(); n; n = w.nextNode()) {
            const t = n.nodeValue; if (/\u2011|\u2010/.test(t)) { mal.push('U+2011 : ' + t.trim()); continue; }
            if (/\p{L}-\p{L}/u.test(t) && /tabular-nums/.test(getComputedStyle(n.parentElement).fontVariantNumeric)) mal.push('chasse fixe : ' + t.trim());
          }
          return mal;
        }).catch((e) => [String(e)]);
        dit(tirets.length === 0, `${T('remplir')} K9 traits d'union dessinés serrés (« Micro-entreprise », « E-mail »)`, tirets);
        // K9b : la MESURE — « Micro-entreprise » tel que rendu, contre une sonde dans la même police sans chiffres à chasse fixe.
        const sonde = await o.pg.evaluate(() => {
          const t = document.querySelector('[data-cps-regime="micro"]'); if (!t) return { ok: false, raison: 'pas de tuile' };
          const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT); let n = w.nextNode(); while (n && !/-/.test(n.nodeValue)) n = w.nextNode();
          if (!n) return { ok: false, raison: 'pas de trait d’union' };
          const r = document.createRange(); r.selectNodeContents(n); const rendu = r.getBoundingClientRect().width;
          const cs = getComputedStyle(n.parentElement), s = document.createElement('span');
          s.textContent = n.nodeValue; s.style.cssText = `position:fixed;left:-9999px;white-space:pre;font:${cs.font};letter-spacing:${cs.letterSpacing};font-variant-numeric:normal;font-feature-settings:normal`;
          document.body.appendChild(s); const ref = s.getBoundingClientRect().width; s.remove();
          return { ok: Math.abs(rendu - ref) < 1, rendu: Math.round(rendu * 10) / 10, sonde: Math.round(ref * 10) / 10 };
        }).catch((e) => ({ ok: false, err: String(e) }));
        dit(sonde.ok, `${T('remplir')} K9b « Micro-entreprise » mesuré = sonde de la même police (écart < 1 px)`, sonde);
        await capture(o.pg, `${W}-${theme}-4-questions`);
        await o.pg.click('[data-cps-cestmoi]', { timeout: 8000 }).catch(() => {});
        await o.pg.waitForSelector('[data-cps-etape="fait"]', { timeout: 12000 }).catch(() => {});
        await o.pg.waitForTimeout(1500).catch(() => {});
        const f = ligne(b, 'vrm_pro_facture') || {};
        dit(f.siret === SIRET && f.nom === 'ATELIER EXEMPLE SNEAKERS' && f.adresse === '8 RUE DE L’EXEMPLE' && f.codePostal === '35000' && f.ville === 'RENNES' && f.forme === 'EI' && f.tva_regime === 'franchise' && f.email === 'factures@exemple.fr' && !f.tva,
          `${T('remplir')} K4 « C'est bien moi » : Ma facture remplie (franchise ⇒ aucun n° de TVA)`, f);
        const ls = await o.pg.evaluate(() => ({ regime: localStorage.getItem('vinted_regime'), taux: localStorage.getItem('vinted_urssaf_taux'), opts: localStorage.getItem('vrm_micro_options') })); ls.vu = (ligne(b, 'vrm_pro_bravo') || {}).fait;
        dit(/micro/.test(ls.regime || '') && /12\.4/.test(ls.taux || '') && /vente/.test(ls.opts || '') && !!(ls.vu && ls.vu['111']), `${T('remplir')} K4 statut micro, 12,4 % (activité achat-revente) posés sur SES réponses ; « fait » rangé dans SON compte`, ls);
        await capture(o.pg, `${W}-${theme}-5-fait`);
        dit(!o.journal.erreurs.length, `${T('remplir')} aucune erreur JS`, o.journal.erreurs.join(' | '));
        await o.ctx.close().catch(() => {});
      } catch (e) { dit(false, `[${W} ${theme}] le scénario va au bout (un banc ne meurt pas)`, e.message); }
      // K5 (20 déc., « son entreprise demandée UNE fois ») : une « Ma facture » ENTAMÉE ⇒ la feuille ne s'ouvre
      // plus du tout. Sa saisie ne peut donc pas être écrasée par l'écran : la fiche reste identique, aucun appel
      // au registre. La fusion « on garde le tien » reste prouvée sur la règle pure (audit-compte-pro-siret S1–S3).
      if (SCENARIOS.includes('saisie')) try {
        const fiche0 = { nom: 'Mon nom à moi', ville: 'Saint-Malo', tva_regime: 'marge' };
        const b = base({ fiche: { ...fiche0 } }); const o = await ouvrir(nav, W, sombre, b, false);
        await o.pg.waitForTimeout(7000).catch(() => {});
        dit(!(await vis(o.pg, '[data-cps-feuille]')), `${T('saisie')} K5 « Ma facture » entamée : aucune feuille « Bravo »`);
        dit(o.appels.length === 0, `${T('saisie')} K5 aucun appel au registre`, o.appels);
        const f = ligne(b, 'vrm_pro_facture') || {};
        dit(f.nom === fiche0.nom && f.ville === fiche0.ville && f.tva_regime === fiche0.tva_regime && !f.adresse && !f.tva && !f.siret,
          `${T('saisie')} K5 sa saisie reste telle quelle (rien ajouté, rien écrasé)`, f);
        await capture(o.pg, `${W}-${theme}-6-saisie`);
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
        const rep = ligne(b, 'vrm_pro_bravo') || {};
        dit(!!rep.fermee && !rep.reporte && !(await vis(o.pg, '[data-cps-etape]')) && ligne(b, 'vrm_pro_facture') === null, `${T('plustard')} K1 « Non merci » : fermée POUR DE BON dans SON compte (20 déc.), rien d'autre écrit`, rep);
        await o.pg.reload({ waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(7000).catch(() => {});
        dit(!(await vis(o.pg, '[data-cps-feuille]')), `${T('plustard')} K1 une fois : rechargée, la feuille ne revient pas`);
        await o.ctx.close().catch(() => {});
        // K10 (19 déc.) un AUTRE navigateur (autre profil Chrome, autre ordinateur) : le « Plus tard » est dans SON compte.
        const o2 = await ouvrir(nav, W, sombre, b, false);
        await o2.pg.waitForTimeout(7000).catch(() => {});
        dit(!(await vis(o2.pg, '[data-cps-feuille]')), `${T('plustard')} K10 « Plus tard » tenu dans un autre navigateur (rangé dans son compte, pas dans le navigateur)`);
        await o2.ctx.close().catch(() => {});
      } catch (e) { dit(false, `[${W} ${theme}] le scénario va au bout (un banc ne meurt pas)`, e.message); }
      // ── (19 déc., bug de Julien) « Renseigner mon entreprise », C'est bien moi, puis rechargement : la feuille ne revient PLUS.
      if (SCENARIOS.includes('recharge')) try {
        const b = base(); const o = await ouvrir(nav, W, sombre, b, false);
        await o.pg.waitForSelector('[data-cps-feuille]', { timeout: 20000 }).catch(() => {});
        await jusquaRevue(o);
        await o.pg.click('[data-cps-regime="micro"]').catch(() => {});
        await o.pg.click('[data-cps-tvaregime="franchise"]').catch(() => {});
        await o.pg.fill('[data-cps-champ="email"] input', 'factures@exemple.fr').catch(() => {});
        await o.pg.click('[data-cps-cestmoi]', { timeout: 8000 }).catch(() => {});
        await o.pg.waitForSelector('[data-cps-etape="fait"]', { timeout: 12000 }).catch(() => {});
        await o.pg.waitForTimeout(1500).catch(() => {});
        const f = ligne(b, 'vrm_pro_facture') || {};
        dit(f.siret === SIRET && await vis(o.pg, '[data-cps-etape="fait"]'), `${T('recharge')} R1 « C'est bien moi » : Ma facture porte le SIRET, « C'est fait » dit`, f);
        await capture(o.pg, `${W}-${theme}-r1-avant-rechargement`);
        await o.pg.reload({ waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(7500).catch(() => {});
        dit(!(await vis(o.pg, '[data-cps-feuille]')), `${T('recharge')} R2 rechargée : la feuille ne revient pas`);
        await capture(o.pg, `${W}-${theme}-r2-apres-rechargement`);
        await o.ctx.close().catch(() => {});
        // R3 : un autre navigateur (son autre profil Chrome) — rien dans son localStorage, tout dans SON compte.
        const o2 = await ouvrir(nav, W, sombre, b, false);
        await o2.pg.waitForTimeout(7500).catch(() => {});
        dit(!(await vis(o2.pg, '[data-cps-feuille]')), `${T('recharge')} R3 un autre navigateur : la feuille ne revient pas`);
        await o2.ctx.close().catch(() => {});
      } catch (e) { dit(false, `[${W} ${theme}] le scénario recharge va au bout (un banc ne meurt pas)`, e.message); }

      // R4 : « Ma facture » déjà remplie AILLEURS (SIRET valide) ⇒ la feuille ne se montre jamais.
      if (SCENARIOS.includes('dejaremplie')) try {
        const b = base({ fiche: { siret: SIRET, nom: 'ATELIER EXEMPLE SNEAKERS', rev: 3 } }); const o = await ouvrir(nav, W, sombre, b, false);
        await o.pg.waitForTimeout(7500).catch(() => {});
        dit(!(await vis(o.pg, '[data-cps-feuille]')), `${T('dejaremplie')} R4 Ma facture porte déjà un SIRET valide ⇒ aucune feuille`);
        await o.ctx.close().catch(() => {});
      } catch (e) { dit(false, `[${W} ${theme}] le scénario dejaremplie va au bout`, e.message); }

      // R5 : l'enregistrement de Ma facture RATE ⇒ dit dans la feuille, jamais « C'est fait » ; elle reviendra.
      if (SCENARIOS.includes('ratee')) try {
        const b = base(); const o = await ouvrir(nav, W, sombre, b, false);
        await o.pg.route('**/rest/v1/app_data**', (r) => {
          const q = r.request(); const m = q.method(); const u = decodeURIComponent(q.url()); const corps = q.postData() || '';
          if ((m === 'POST' || m === 'PATCH') && (/id=eq\.vrm_pro_facture/.test(u) || /"id":"vrm_pro_facture"/.test(corps))) return r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"panne du banc"}' });
          return r.fallback();
        });
        await o.pg.waitForSelector('[data-cps-feuille]', { timeout: 20000 }).catch(() => {});
        await jusquaRevue(o);
        await o.pg.click('[data-cps-regime="micro"]').catch(() => {});
        await o.pg.click('[data-cps-tvaregime="franchise"]').catch(() => {});
        await o.pg.click('[data-cps-cestmoi]', { timeout: 8000 }).catch(() => {});
        await o.pg.waitForTimeout(2500).catch(() => {});
        // L'erreur doit se VOIR sans défiler (dans la fenêtre, pas en bas de la revue).
        const err = await o.pg.evaluate(() => [...document.querySelectorAll('[data-cps-erreur]')].some((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; })).catch(() => false);
        const fait = await vis(o.pg, '[data-cps-etape="fait"]');
        const etat = ligne(b, 'vrm_pro_bravo') || {};
        dit(err && !fait && !(etat.fait && etat.fait['111']) && ligne(b, 'vrm_pro_facture') === null, `${T('ratee')} R5 écriture ratée : dite dans la feuille, jamais « C'est fait », rien noté « fait »`, { err, fait, etat });
        await capture(o.pg, `${W}-${theme}-r5-ecriture-ratee`);
        await o.ctx.close().catch(() => {});
      } catch (e) { dit(false, `[${W} ${theme}] le scénario ratee va au bout`, e.message); }
    }
  } finally { await nav.close().catch(() => {}); NV.srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
