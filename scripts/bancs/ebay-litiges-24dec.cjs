require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  eBAY : LITIGES DANS VRM, LITIGE ACCEPTÉ, « EN DIRECT » À LA CONNEXION, TRANSPORTEUR ET PAYS (24 déc. 2026, lot ebay-litiges)
//  Audit serveur : scripts/audit-ebay-litiges-24dec.cjs. Ici l'app RENDUE (dist/), base INVENTÉE (`aujourdhui-moins-texte`
//  + un compte eBay inventé ; dépôt public), FAUX /api/ebay. Il juge (data-* et boîtes rendues) :
//    R  RÉPONDRE — Ma journée → « À répondre sur eBay » : le retour et le litige de paiement portent `data-eav-ou="vrm"`, le
//                  « cas » `ebay` ; toucher le retour ouvre eBay › Clients sur LA feuille de CE retour (`data-crm-feuille-litige`) ;
//    A  ACCEPTER — la feuille du litige de paiement relit eBay (`crmlitige`) ; « Accepter » ⇒ une confirmation ; « Annuler »
//                  n'envoie RIEN ; confirmer envoie `crmaccepter` confirmé avec le montant VU ; une pièce demandée ⇒ pas d'« Accepter » ;
//    D  DIRECT   — au retour de la connexion (`?ebay=connecte`), « Ventes eBay en direct » est DANS la feuille, état lu ; SON toucher
//                  envoie `directregler` (actif, confirmé) ;
//    E  LIVRAISON — Réglages de vente → Livraison : « Ajouter un transporteur » (liste d'eBay) puis SON prix, « Pays exclus » ;
//                  « Enregistrer » confirmé envoie `expeditionmodifier` avec `ajouter` (prix > 0) et `exclure` ; jamais « offert » ;
//    C  CIBLES   — rangées ≥ 44 px, aucun débordement, aucune erreur de page.
//  Réglages : `BANC_DIST` (l'AVANT : rouge attendu), `LARGEURS`, `THEMES`, `SHOTS=<dossier>` (captures à REGARDER, §6.2).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'Europe/Paris';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { baseCapture } = require('./aujourdhui-moins-texte.cjs');
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] == null ? d : process.env[v]).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number), THEMES = liste('THEMES', 'clair,sombre');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const H = 3600000;
const DANS = (j) => new Date(Date.now() + j * 24 * H).toISOString();
const LIM_RETOUR = DANS(3), LIM_LITIGE = DANS(2), LIM_CAS = DANS(4);
const RT = '5000000001', PD = 'PD-000001', PD2 = 'PD-000002', CAS = '9000000001';

function base() {
  const b = baseCapture();
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique_test', principal: true }] } });
  b.rows.push({ id: 'ebay_listings', data: { capturedAt: new Date(Date.now() - H).toISOString(), complet: true, items: [] } });
  b.rows.push({ id: 'ebay_orders', data: { capturedAt: new Date(Date.now() - H).toISOString(), complet: true, orders: [] } });
  return b;
}
const COMPTE = { cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique_test', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null };
const POLITIQUE = { id: '6200000001', nom: 'Standard', delai: 2, services: [{ code: 'FR_ColissimoLabel', nom: 'Colissimo Label', international: false, prixC: 650, offert: false, relais: false }], international: false, relais: false, portOffert: false, calcule: false, retraitMain: false, exclus: ['PO_BOX'] };
const CHOIX = { ok: true, services: [{ code: 'FR_ColissimoLabel', international: false, nom: 'Colissimo domicile', transporteur: 'Colissimo' }, { code: 'FR_MondialRelay', international: false, nom: 'Mondial Relay', transporteur: 'Mondial Relay' }, { code: 'FR_ColissimoInternational', international: true, nom: 'Colissimo international', transporteur: 'Colissimo' }],
  pays: [{ code: 'RU', nom: 'Russie', region: 'Europe de l’Est' }, { code: 'BR', nom: 'Brésil', region: 'Amérique du Sud' }] };

const envois = [];
const api = (u, req) => {
  if (!/\/api\/ebay/.test(u)) return null;
  let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
  const a = body.action;
  if (process.env.BANC_DEBUG) console.log('    api', a);
  envois.push(body);
  if (a === 'status') return { ok: true, connected: true, comptes: [COMPTE] };
  if (a === 'retours') return { ok: true, retours: [{ returnId: RT, orderId: '12-00001-00001', itemId: '330000000201', titre: 'Asics Gel 1130 argent', etat: 'RETURN_REQUESTED', limite: LIM_RETOUR }] };
  if (a === 'litiges') return { ok: true, paiement: [{ id: PD, etat: 'ACTION_NEEDED', repondreAvant: LIM_LITIGE, orderId: '12-00003-00003' }], reclamations: [], cas: [{ id: CAS, etat: 'WAITING_SELLER_RESPONSE', repondreAvant: LIM_CAS, orderId: '12-00004-00004' }] };
  if (a === 'crmavis') return { ok: true, avis: [] };
  if (a === 'crmlitiges') return { ok: true, manque: [], scopePaiement: false, litiges: [
    { sorte: 'paiement', id: PD, orderId: '12-00003-00003', etat: 'ACTION_NEEDED', ouvert: true, limite: LIM_LITIGE, montant: { value: '89.00', currency: 'EUR' }, titre: '' },
    { sorte: 'paiement', id: PD2, orderId: '12-00005-00005', etat: 'ACTION_NEEDED', ouvert: true, limite: DANS(5), montant: { value: '42.00', currency: 'EUR' }, titre: '' },
    { sorte: 'retour', id: RT, orderId: '12-00001-00001', etat: 'RETURN_REQUESTED', ouvert: true, limite: LIM_RETOUR, montant: { value: '60.00', currency: 'EUR' }, rembourse: false, titre: 'Asics Gel 1130 argent' },
  ] };
  if (a === 'crmlitige') return body.id === PD ? { ok: true, litige: { id: PD, etat: 'ACTION_NEEDED', choix: ['ACCEPT', 'CONTEST'], pieces: 0, revision: 4, montant: { value: '89.00', currency: 'EUR' }, acceptable: true, raison: '' } }
    : { ok: true, litige: { id: PD2, etat: 'ACTION_NEEDED', choix: ['ACCEPT', 'CONTEST'], pieces: 1, revision: 2, montant: { value: '42.00', currency: 'EUR' }, acceptable: false, raison: 'pieces' } };
  if (a === 'crmaccepter') return { ok: true, accepte: true, verifie: true };
  if (a === 'crmreglages') return { ok: true, reglages: { auto: {}, modeles: [] } };
  if (a === 'directlire') return { ok: true, pret: true, actif: envois.some((e) => e.action === 'directregler'), choix: null, derniers: [] };
  if (a === 'directregler') return { ok: true, actif: true };
  if (a === 'expeditionlire') return { ok: true, regles: [POLITIQUE], offertPermis: false };
  if (a === 'expeditionchoix') return CHOIX;
  if (a === 'expeditionmodifier') return { ok: true, fait: true, envoye: true };
  return { ok: true };
};
const CIBLES = (portee) => {
  const r = { debord: document.documentElement.scrollWidth > innerWidth + 1, petits: [] };
  for (const e of document.querySelectorAll(portee)) { const b = (e.querySelector('button') || e).getBoundingClientRect(); if (b.width && b.height < 43.5) r.petits.push((e.textContent || '').trim().slice(0, 30) + ' ' + Math.round(b.height)); }
  return r;
};
const shot = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); };
const confirmer = async (pg, motOk) => { const b = pg.getByRole('button', { name: motOk }).filter({ visible: true }).last(); await b.waitFor({ timeout: 10000 }); return b; };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      const nom = `${W}-${theme}`, sombre = theme === 'sombre';
      console.log(`\n▶ ${nom}`);
      // ── R + A : Ma journée → À répondre → CE retour / CE litige dans VRM ──
      {
        envois.length = 0;
        const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b: base(), url: '/?tab=journee', api, ls: { vrm_design_v2: '1', vrm_banc_dom_ancien: '' } });
        try {
          await pg.waitForFunction(() => document.querySelector('[data-cm-ligne="ebayRepondre"] button'), null, { timeout: 60000 }).catch(() => {});
          await pg.locator('[data-cm-ligne="ebayRepondre"] button').first().click({ timeout: 15000 });
          await pg.waitForSelector('[data-eav-feuille="repondre"] [data-eav-ligne]', { timeout: 15000 });
          const l = await pg.evaluate(() => [...document.querySelectorAll('[data-eav-feuille="repondre"] [data-eav-ligne]')].map((e) => ({ sorte: e.getAttribute('data-eav-ligne'), ou: e.getAttribute('data-eav-ou'), h: Math.round((e.querySelector('button') || e).getBoundingClientRect().height) })));
          const de = (s) => l.find((x) => x.sorte === s) || {};
          dit(de('retour').ou === 'vrm' && de('paiement').ou === 'vrm' && de('cas').ou === 'ebay' && l.every((x) => x.h >= 44), 'R retour et litige de paiement ⇒ dans VRM ; le « cas » ⇒ eBay ; 44 px', l);
          await shot(pg, `litiges-repondre-${nom}`);
          await pg.locator(`[data-eav-feuille="repondre"] [data-eav-ligne="retour"]`).first().click();
          await pg.waitForSelector(`[data-crm-feuille-litige="${RT}"]`, { timeout: 30000 }).catch(() => {});
          const f = await pg.evaluate((rt) => { const e = document.querySelector(`[data-crm-feuille-litige="${rt}"]`); return e ? { gestes: [...e.querySelectorAll('[data-crm-geste]')].map((x) => x.getAttribute('data-crm-geste')), vue: document.querySelector('[data-crm-ebay]') && document.querySelector('[data-crm-ebay]').getAttribute('data-crm-ebay') } : null; }, RT);
          dit(f && f.vue === 'suivi' && f.gestes.includes('accepter') && f.gestes.includes('rembourser'), 'R le toucher ouvre eBay › Clients sur LA feuille de CE retour (accepter, rembourser)', f);
          await shot(pg, `litiges-retour-dans-vrm-${nom}`);
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
          // A : le litige de paiement, relu, accepté sur SON clic confirmé.
          await pg.locator(`[data-crm-litige="paiement:${PD}"]`).first().click({ timeout: 10000 });
          await pg.waitForSelector('[data-crm-geste="accepter-litige"]', { timeout: 15000 }).catch(() => {});
          dit(envois.some((e) => e.action === 'crmlitige' && e.id === PD) && (await pg.$('[data-crm-geste="accepter-litige"]')), 'A la feuille relit le litige chez eBay et propose « Accepter » (aucune pièce demandée)');
          await shot(pg, `litiges-paiement-${nom}`);
          await pg.locator('[data-crm-geste="accepter-litige"]').first().click();
          const annuler = await confirmer(pg, /^Annuler$/);
          const dlg = await pg.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].pop(); return d ? d.innerText.replace(/\s+/g, ' ') : ''; });
          dit(/89,00/.test(dlg) && /garde l’article/.test(dlg) && /plus contester/.test(dlg), 'A la confirmation dit le montant et les conséquences', dlg.slice(0, 300));
          await shot(pg, `litiges-accepter-confirmation-${nom}`);
          await annuler.click(); await pg.waitForTimeout(500);
          dit(!envois.some((e) => e.action === 'crmaccepter'), 'A « Annuler » n’envoie RIEN');
          await pg.locator('[data-crm-geste="accepter-litige"]').first().click();
          await (await confirmer(pg, /^Accepter$/)).click(); await pg.waitForTimeout(800);
          const acc = envois.filter((e) => e.action === 'crmaccepter');
          dit(acc.length === 1 && acc[0].id === PD && acc[0].confirme === true && acc[0].montantVu && acc[0].montantVu.value === '89.00', 'A confirmer envoie `crmaccepter` confirmé, avec le montant VU', acc);
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
          await pg.locator(`[data-crm-litige="paiement:${PD2}"]`).first().click({ timeout: 10000 });
          await pg.waitForSelector('[data-crm-accepter]', { timeout: 15000 }).catch(() => {});
          dit((await pg.getAttribute('[data-crm-accepter]', 'data-crm-accepter').catch(() => '')) === 'non:pieces' && !(await pg.$('[data-crm-geste="accepter-litige"]')), 'A une pièce demandée ⇒ pas d’« Accepter », la raison dite');
          await shot(pg, `litiges-pieces-${nom}`);
          const c = await pg.evaluate(CIBLES, '[data-crm-litige]');
          dit(!c.debord && !c.petits.length, 'C aucun débordement, rangées ≥ 44 px', c);
          dit(!erreurs.length, 'C aucune erreur de page (R, A)', erreurs);
        } catch (e) { dit(false, 'R/A a levé', String(e && e.message).slice(0, 300)); } finally { await ctx.close(); }
      }
      // ── D : « Ventes eBay en direct » dans la feuille de connexion ──
      {
        envois.length = 0;
        const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b: base(), url: '/?ebay=connecte&compte=boutique_test', api, ls: { vrm_design_v2: '1', vrm_banc_dom_ancien: '' } });
        try {
          await pg.waitForSelector('[data-ecx-direct] [data-edirect]', { timeout: 45000 }).catch(() => {});
          const d = await pg.evaluate(() => { const e = document.querySelector('[data-ecx-direct] [data-edirect]'); return e ? { etat: e.getAttribute('data-edirect'), compte: e.getAttribute('data-edirect-compte'), dansFeuille: !!e.closest('[data-ecx-feuille="retour"]') } : null; });
          dit(d && d.etat === 'eteint' && d.compte === 'principal' && d.dansFeuille, 'D « Ventes eBay en direct » est dans la feuille de connexion, état lu chez eBay', d);
          await pg.locator('[data-ecx-direct] [data-edirect-rangee]').first().scrollIntoViewIfNeeded().catch(() => {});
          await shot(pg, `litiges-direct-connexion-${nom}`);
          await pg.locator('[data-ecx-direct] [data-edirect-interrupteur]').first().click({ timeout: 10000 });
          await pg.waitForTimeout(1200);
          const r = envois.filter((e) => e.action === 'directregler');
          dit(r.length === 1 && r[0].actif === true && r[0].confirme === true, 'D SON toucher envoie `directregler` (allumer, confirmé)', r);
          dit((await pg.getAttribute('[data-ecx-direct] [data-edirect]', 'data-edirect').catch(() => '')) === 'actif', 'D « fait » seulement relu : l’état relu dit « allumé »');
          dit(!erreurs.length, 'C aucune erreur de page (D)', erreurs);
        } catch (e) { dit(false, 'D a levé', String(e && e.message).slice(0, 300)); } finally { await ctx.close(); }
      }
      // ── E : transporteur ajouté, pays exclus ──
      {
        envois.length = 0;
        const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b: base(), url: '/?tab=settings', api, ls: { vrm_design_v2: '1', vrm_banc_dom_ancien: '' } });
        try {
          await pg.waitForTimeout(2500);
          await pg.evaluate(() => window.dispatchEvent(new Event('vrm:ebay-vente')));
          await pg.waitForSelector('[data-eexp="1"]', { timeout: 30000 });
          await pg.click('[data-eexp-regle="6200000001"]');
          await pg.waitForSelector('[data-eexp-ajouter]', { timeout: 10000 });
          await pg.click('[data-eexp-ajouter]');
          await pg.waitForSelector('[data-eexp-choix="D:FR_MondialRelay"]', { timeout: 10000 });
          const ch = await pg.$$eval('[data-eexp-choix]', (l) => l.map((x) => x.getAttribute('data-eexp-choix')));
          dit(ch.join(',') === 'D:FR_MondialRelay', 'E « Ajouter » liste les transporteurs d’eBay absents de la règle', ch);
          await shot(pg, `litiges-transporteurs-${nom}`);
          await pg.click('[data-eexp-choix="D:FR_MondialRelay"]');
          await pg.waitForSelector('[data-eexp-prix-ajout-champ]', { timeout: 10000 });
          dit(!(await pg.$('[data-eexp-offrir]')), 'E aucun « offert » pour un transporteur ajouté (§2.8)');
          await pg.fill('[data-eexp-prix-ajout-champ]', '4,50');
          await pg.click('[data-eexp-prix-ajout-ok]'); await pg.waitForTimeout(400);
          await pg.click('[data-eexp-pays]');
          await pg.waitForSelector('[data-eexp-pays-ligne="RU"]', { timeout: 10000 });
          await pg.click('[data-eexp-pays-ligne="RU"]'); await pg.waitForTimeout(300);
          dit((await pg.getAttribute('[data-eexp-pays-ligne="RU"]', 'data-eexp-exclu')) === '1', 'E la Russie est cochée exclue');
          await shot(pg, `litiges-pays-${nom}`);
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
          dit((await pg.$('[data-eexp-ajout="D:FR_MondialRelay"]')) && (await pg.getAttribute('[data-eexp-enregistrer]', 'data-eexp-enregistrer')) === '1', 'E le transporteur ajouté s’affiche, « Enregistrer » s’allume');
          await shot(pg, `litiges-livraison-${nom}`);
          await pg.click('[data-eexp-enregistrer]');
          await (await confirmer(pg, /^Enregistrer$/)).click(); await pg.waitForTimeout(900);
          const m = envois.filter((e) => e.action === 'expeditionmodifier');
          const c0 = m[0] && m[0].changements;
          dit(m.length === 1 && m[0].confirme === true && c0 && c0.ajouter && c0.ajouter['D:FR_MondialRelay'] === 450 && Array.isArray(c0.exclure) && c0.exclure.join(',') === 'RU' && !m[0].offertConfirme && Array.isArray(m[0].avantVu.exclus),
            'E « Enregistrer » confirmé envoie l’ajout (4,50 €) et la Russie exclue, avec ce qu’il a VU ; jamais « offert »', m);
          dit(!erreurs.length, 'C aucune erreur de page (E)', erreurs);
        } catch (e) { dit(false, 'E a levé', String(e && e.message).slice(0, 300)); } finally { await ctx.close(); }
      }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ebay-litiges-24dec : ${ok} ok, ${ko} ko`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
