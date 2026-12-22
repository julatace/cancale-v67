// ════════════════════════════════════════════════════════════════════════════
//  BANC « ON NE LUI REDEMANDE JAMAIS SON ENTREPRISE » (20 déc.)
//  Julien : « Ça m'a encore proposé de renseigner mon entreprise. C'est pas possible. » (§2.10 « pas chiant »)
//  L'app ENTIÈRE (dist/, harnais du banc `nouveau-vendeur`), base servie à la forme réelle : la fiche « Ma facture »
//  est la ligne `vrm_pro_facture` telle que FacturePro l'écrit (VIDE de src/facturePro/fiche.js + ses champs, `rev`),
//  le profil Vinted Pro `harvest_{uid}_profile` (payload.user.business…). Valeurs INVENTÉES (dépôt public).
//  Il MESURE (data-*, lignes écrites, §6.4) :
//   E1  Ma facture ENTAMÉE (nom, adresse, e-mail — SANS SIRET) ⇒ aucune invitation, ni au démarrage ni sur Aujourd'hui ;
//   E2  « Non merci » ⇒ ne revient pas après rechargement, ni dans un AUTRE navigateur, ni 30 jours plus tard ;
//   E3  deux comptes Vinted Pro : « Non merci » sur la première ⇒ aucune deuxième invitation (une par vendeur) ;
//   E4  témoin : rien rempli, rien fermé ⇒ l'invitation se montre UNE fois (sinon les autres scénarios ne prouvent rien).
//   (22 déc., Julien : « dès que je me connecte sur mon ordi, ça me demande de renseigner mon entreprise, au moins 10 fois »)
//   E5  un NOUVEAU navigateur (aucun drapeau local), entreprise renseignée dans le nuage ⇒ aucune invitation ; idem quand la
//       lecture de la fiche est LENTE (au-delà de sa borne) ou RATÉE (500) ;
//   E6  son entreprise sous une ANCIENNE clé (réglages de reçu de `main`) ⇒ aucune invitation, rien réécrit ;
//   E7  « Non merci » dont l'écriture est REFUSÉE (réseau) ⇒ ne revient pas au rechargement, et la ligne est écrite dès que
//       le réseau revient (ouverture suivante).
//  `SHOTS=dossier` : captures (à REGARDER, §6.2). `THEMES` (sombre), `LARGEURS` (390). Un banc ne meurt pas.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || String(9600 + Math.floor(Math.random() * 300));
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const THEMES = liste('THEMES', 'sombre');
const LARGEURS = liste('LARGEURS', '390').map(Number);
const SCENARIOS = liste('SCENARIOS', 'temoin,entamee,fermee,deuxcomptes,deuxieme,ancienne,ecritureratee');
const SHOTS = process.env.SHOTS || '';
const ATTENTE = 7500;   // la feuille lit 4 s après l'ouverture (DELAI_LECTURE_MS) : on attend au-delà
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();

// La fiche « Ma facture » à la forme écrite par FacturePro (VIDE + saisie partielle, sans SIRET).
const FICHE_ENTAMEE = { nom: 'Atelier Banc', forme: '', siret: '', adresse: '8 rue de l’Exemple', codePostal: '35000', ville: 'Rennes', tva_regime: '', tva_taux: '', tva: '',
  rcs: '', capital: '', email: 'factures@exemple.fr', telephone: '', prefixe: 'FA', couleur: '#16181D', logo: '', note: '', message: '', mentionPaiement: '', envoiPar: 'vrm',
  copie: true, envoiAuto: false, messageConv: '', messageConvLangue: '', convAuto: false, rev: 4 };
const profil = (uid, login) => ({ id: `harvest_${uid}_profile`, data: { uid: String(uid), capturedAt: iso(0.01), payload: { user: { id: uid, login, business: true, business_account_id: uid + 1, business_account: { id: uid + 1 } } } } });
// (22 déc.) Une fiche COMPLÈTE (forme réelle de FacturePro), valeurs inventées : SIRET à la clé de Luhn juste.
const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; };
const SIRET_BANC = (() => { for (let k = 10; k < 100000; k++) { const s = '91234567' + '9' + String(k).padStart(5, '0'); if (luhn(s)) return s; } })();
const FICHE_COMPLETE = { ...FICHE_ENTAMEE, forme: 'EI', siret: SIRET_BANC, tva_regime: 'franchise', rev: 7 };
const base = ({ fiche = null, deux = false, main = {} } = {}) => ({ comptes: [{ ...NV.JEU_COMPTES[0], login: 'atelier.banc' }], ecritures: 0, lignes: [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z' }, vrm_configuration: { etat: 'plusTard', at: iso(1), statut: null, version: 1 }, ...main } },
  profil(111, 'atelier.banc'),
  ...(deux ? [profil(222, 'atelier.deux')] : []),
  ...(fiche ? [{ id: 'vrm_pro_facture', data: fiche }] : []),
] });

const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const ligne = (b, id) => { const r = b.lignes.find((x) => x.id === id); return r ? r.data : null; };
const vis = async (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => e.getClientRects().length), sel).catch(() => false);
// Une invitation à renseigner son entreprise, où qu'elle soit (la feuille Pro, ou un bouton qui y mène).
const invitation = (pg) => vis(pg, '[data-cps-feuille], [data-cps-etape], [data-cps-renseigner]');
// « 30 jours plus tard » : chaque date de la ligne reculée de 30 jours (ce que le temps ferait).
const vieillir = (b, id, jours) => {
  const r = b.lignes.find((x) => x.id === id); if (!r) return;
  const rec = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v) ? new Date(Date.parse(v) - jours * 86400000).toISOString()
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, rec(x)])) : v);
  r.data = rec(r.data);
};

(async () => {
  await new Promise((r) => NV.srv.listen(Number(process.env.BANC_PORT), r));
  const nav = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] } : {});
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      const sombre = theme === 'sombre'; const T = (s) => `[${W} ${theme} ${s}]`;
      if (SCENARIOS.includes('temoin')) try {
        const b = base(); const o = await NV.ouvrir(nav, { W, sombre, base: b, tab: 'journee' });
        await o.pg.waitForSelector('[data-cps-feuille]', { timeout: 20000 }).catch(() => {});
        await o.pg.waitForTimeout(600).catch(() => {});
        dit(await vis(o.pg, '[data-cps-etape="bravo"]') && await vis(o.pg, '[data-cps-une-fois]'), `${T('temoin')} E4 rien rempli, rien fermé ⇒ l'invitation se montre, et dit qu'elle ne reviendra pas`);
        await capture(o.pg, `${W}-${theme}-e4-invitation-une-fois`);
        await o.ctx.close().catch(() => {});
      } catch (e) { dit(false, `${T('temoin')} le scénario va au bout (un banc ne meurt pas)`, e.message); }

      if (SCENARIOS.includes('entamee')) try {
        const b = base({ fiche: { ...FICHE_ENTAMEE } }); const o = await NV.ouvrir(nav, { W, sombre, base: b, tab: 'journee' });
        await o.pg.waitForTimeout(ATTENTE).catch(() => {});
        dit(!(await invitation(o.pg)), `${T('entamee')} E1 Ma facture entamée (sans SIRET) ⇒ aucune invitation au démarrage, sur Aujourd'hui`);
        await capture(o.pg, `${W}-${theme}-e1-entamee-aujourdhui`);
        dit(ligne(b, 'vrm_pro_bravo') === null && JSON.stringify(ligne(b, 'vrm_pro_facture')) === JSON.stringify(FICHE_ENTAMEE), `${T('entamee')} E1 rien écrit (ni la fiche, ni la ligne de la feuille)`, { bravo: ligne(b, 'vrm_pro_bravo') });
        await o.ctx.close().catch(() => {});
      } catch (e) { dit(false, `${T('entamee')} le scénario va au bout (un banc ne meurt pas)`, e.message); }

      if (SCENARIOS.includes('fermee')) try {
        const b = base(); const o = await NV.ouvrir(nav, { W, sombre, base: b, tab: 'journee' });
        await o.pg.waitForSelector('[data-cps-feuille]', { timeout: 20000 }).catch(() => {});
        await o.pg.click('[data-cps-plus-tard]', { timeout: 8000 }).catch(() => {});
        await o.pg.waitForTimeout(1500).catch(() => {});
        const etat = ligne(b, 'vrm_pro_bravo');
        dit(!!(etat && etat.fermee) && !(await invitation(o.pg)), `${T('fermee')} E2 « Non merci » : fermée, rangée dans SON compte`, etat);
        await o.pg.reload({ waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(ATTENTE).catch(() => {});
        dit(!(await invitation(o.pg)), `${T('fermee')} E2 rechargée : ne revient pas`);
        await capture(o.pg, `${W}-${theme}-e2-apres-rechargement`);
        await o.ctx.close().catch(() => {});
        const o2 = await NV.ouvrir(nav, { W, sombre, base: b, tab: 'journee' });
        await o2.pg.waitForTimeout(ATTENTE).catch(() => {});
        dit(!(await invitation(o2.pg)), `${T('fermee')} E2 un autre navigateur (autre profil Chrome, autre appareil) : ne revient pas`);
        await o2.ctx.close().catch(() => {});
        vieillir(b, 'vrm_pro_bravo', 30);
        const o3 = await NV.ouvrir(nav, { W, sombre, base: b, tab: 'journee' });
        await o3.pg.waitForTimeout(ATTENTE).catch(() => {});
        dit(!(await invitation(o3.pg)), `${T('fermee')} E2 30 jours plus tard : ne revient toujours pas`, ligne(b, 'vrm_pro_bravo'));
        await o3.ctx.close().catch(() => {});
      } catch (e) { dit(false, `${T('fermee')} le scénario va au bout (un banc ne meurt pas)`, e.message); }

      if (SCENARIOS.includes('deuxcomptes')) try {
        const b = base({ deux: true }); const o = await NV.ouvrir(nav, { W, sombre, base: b, tab: 'journee' });
        await o.pg.waitForSelector('[data-cps-feuille]', { timeout: 20000 }).catch(() => {});
        await o.pg.click('[data-cps-plus-tard]', { timeout: 8000 }).catch(() => {});
        await o.pg.waitForTimeout(2500).catch(() => {});
        dit(!(await invitation(o.pg)), `${T('deuxcomptes')} E3 deux comptes Pro : « Non merci » ⇒ aucune deuxième invitation tout de suite`);
        await o.pg.reload({ waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(ATTENTE).catch(() => {});
        dit(!(await invitation(o.pg)), `${T('deuxcomptes')} E3 ni après rechargement (une invitation par vendeur, pas par compte)`, ligne(b, 'vrm_pro_bravo'));
        await capture(o.pg, `${W}-${theme}-e3-deux-comptes`);
        await o.ctx.close().catch(() => {});
      } catch (e) { dit(false, `${T('deuxcomptes')} le scénario va au bout (un banc ne meurt pas)`, e.message); }

      if (SCENARIOS.includes('deuxieme')) try {
        // Un appareil neuf : contexte de navigateur vierge (aucun drapeau, aucune attente), la fiche est dans le nuage.
        for (const [cas, avant] of [
          ['neuf', null],
          ['lente', (pg) => pg.route(/rest\/v1\/app_data\?id=eq\.vrm_pro_facture/, async (r) => { await new Promise((ok) => setTimeout(ok, 20000)); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ data: FICHE_COMPLETE }]) }).catch(() => {}); })],
          ['ratee', (pg) => pg.route(/rest\/v1\/app_data\?id=eq\.vrm_pro_facture/, (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"panne du banc"}' }))],
        ]) {
          const b = base({ fiche: { ...FICHE_COMPLETE } }); const o = await NV.ouvrir(nav, { W, sombre, base: b, tab: 'journee', avant });
          await o.pg.waitForTimeout(ATTENTE + (cas === 'lente' ? 16000 : 0)).catch(() => {});
          dit(!(await invitation(o.pg)), `${T('deuxieme')} E5 nouveau navigateur, entreprise dans le nuage, lecture ${cas} ⇒ aucune invitation`);
          dit(ligne(b, 'vrm_pro_bravo') === null && JSON.stringify(ligne(b, 'vrm_pro_facture')) === JSON.stringify(FICHE_COMPLETE), `${T('deuxieme')} E5 (${cas}) rien écrit`, { bravo: ligne(b, 'vrm_pro_bravo') });
          await capture(o.pg, `${W}-${theme}-e5-deuxieme-${cas}`);
          await o.ctx.close().catch(() => {});
        }
      } catch (e) { dit(false, `${T('deuxieme')} le scénario va au bout (un banc ne meurt pas)`, e.message); }

      if (SCENARIOS.includes('ancienne')) try {
        const anc = { companyName: 'Atelier Ancien', companyType: 'EI', companyAddress: '8 rue de l’Exemple 35000 Rennes', siret: SIRET_BANC, footer: 'Merci pour votre achat !' };
        const b = base({ main: { vinted_invoice_settings: anc } }); const o = await NV.ouvrir(nav, { W, sombre, base: b, tab: 'journee' });
        await o.pg.waitForTimeout(ATTENTE).catch(() => {});
        dit(!(await invitation(o.pg)), `${T('ancienne')} E6 entreprise sous l'ancienne clé (réglages de reçu) ⇒ aucune invitation`);
        dit(ligne(b, 'vrm_pro_bravo') === null && ligne(b, 'vrm_pro_facture') === null, `${T('ancienne')} E6 rien réécrit à sa place`);
        await capture(o.pg, `${W}-${theme}-e6-ancienne-cle`);
        await o.ctx.close().catch(() => {});
      } catch (e) { dit(false, `${T('ancienne')} le scénario va au bout (un banc ne meurt pas)`, e.message); }

      if (SCENARIOS.includes('ecritureratee')) try {
        const b = base(); let refuser = true;
        const refuse = (pg) => pg.route(/rest\/v1\/app_data/, (r) => { const q = r.request(); const corps = q.postData() || ''; if (refuser && (q.method() === 'POST' || q.method() === 'PATCH') && /vrm_pro_bravo/.test(corps + q.url())) return r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"réseau du banc"}' }); return r.fallback(); });
        const o = await NV.ouvrir(nav, { W, sombre, base: b, tab: 'journee', avant: refuse });
        await o.pg.waitForSelector('[data-cps-feuille]', { timeout: 20000 }).catch(() => {});
        await o.pg.click('[data-cps-plus-tard]', { timeout: 8000 }).catch(() => {});
        await o.pg.waitForTimeout(12000).catch(() => {});     // les 3 essais (0, 2 s, 8 s) passent tous en refus
        dit(ligne(b, 'vrm_pro_bravo') === null, `${T('ecritureratee')} E7 l'écriture de « Non merci » est bien refusée (sinon le scénario ne prouve rien)`, ligne(b, 'vrm_pro_bravo'));
        await o.pg.reload({ waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(ATTENTE).catch(() => {});
        dit(!(await invitation(o.pg)), `${T('ecritureratee')} E7 rechargée, écriture toujours refusée ⇒ ne revient pas`);
        await capture(o.pg, `${W}-${theme}-e7-ecriture-refusee`);
        refuser = false;                                       // le réseau revient
        await o.pg.reload({ waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(ATTENTE).catch(() => {});
        // Sous charge, l'app monte lentement : on attend l'ÉCRITURE elle-même (au plus 20 s), jamais un délai fixe (§6.5).
        for (let i = 0; i < 40 && !(ligne(b, 'vrm_pro_bravo') || {}).fermee; i++) await o.pg.waitForTimeout(500).catch(() => {});
        const etat = ligne(b, 'vrm_pro_bravo');
        dit(!!(etat && etat.fermee) && !(await invitation(o.pg)), `${T('ecritureratee')} E7 réseau revenu : son « Non merci » est renvoyé dans SON compte (tenu sur tout autre appareil)`, etat);
        await o.ctx.close().catch(() => {});
        const o2 = await NV.ouvrir(nav, { W, sombre, base: b, tab: 'journee' });
        await o2.pg.waitForTimeout(ATTENTE).catch(() => {});
        dit(!(await invitation(o2.pg)), `${T('ecritureratee')} E7 puis un autre navigateur : ne revient pas`);
        await o2.ctx.close().catch(() => {});
      } catch (e) { dit(false, `${T('ecritureratee')} le scénario va au bout (un banc ne meurt pas)`, e.message); }
    }
  } finally { await nav.close().catch(() => {}); NV.srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
