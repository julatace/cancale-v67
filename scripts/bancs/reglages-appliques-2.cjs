// ════════════════════════════════════════════════════════════════════════════
//  BANC : CE QU'ON RÈGLE DANS PARAMÈTRES EST GARDÉ, PUIS APPLIQUÉ (1er janv. 2027) — l'app RENDUE, données INVENTÉES
//  La fausse base GARDE ce que l'app écrit ; chaque réglage est touché, la page RECHARGÉE, l'effet relu. 390 tactile et 1512.
//   P  prix d'achat : tapé dans la saisie en série ⇒ dans la fiche en base, l'article quitte la liste (le bénéfice : audit-prix-achat-regle, audit-ventes-prix-achat) ;
//   R  restaurer une sauvegarde : fichier coupé refusé, confirmation, N° en place gagnant, rien d’un autre appareil perdu ;
//   M  achat masqué : listé, « Réafficher » l'enlève de la base, et il reste réaffiché ;
//   N  prénom : en base, et dit par l'app après rechargement ;
//   Z  taille du texte et zoom : la page grandit, et reste grande après rechargement ;
//   F  « Cacher les montants » (présentation) : aucun montant lisible dans Ventes, puis ils reviennent ;
//   T  écran d'atelier : s'ouvre et se ferme ;
//   A  appareils : « Déconnecter les autres » demande d'abord, envoie `scope=others` ; 503 ⇒ dit, jamais « fait » ; liste en erreur dite ;
//   C  communauté : éteint au départ, l'allumer demande la ville, l'éteindre part au serveur ; en panne ⇒ ni oui ni non ;
//   B  étiquettes eBay : éteint au départ, allumer écrit le réglage et n'achète rien.
//  PARTIES=P,A · LARGEURS=390 · BANC_DIST=… · SHOTS=dossier
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const P = require('./design-passe.cjs');
const path = require('path');
const voulu = (x) => !process.env.PARTIES || process.env.PARTIES.split(',').includes(x);
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail !== undefined && !bon ? ' — ' + String(detail).slice(0, 260) : ''}`); };
const quand = (pg, f, arg, ms = 15000) => pg.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
const voir = (pg, s, ms = 15000) => pg.locator(s).first().waitFor({ state: 'visible', timeout: ms }).then(() => true).catch(() => false);
const jusqua = async (f, ms = 12000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (f()) return true; await new Promise((r) => setTimeout(r, 200)); } return !!f(); };

async function main() {
  await new Promise((r, x) => { P.srv.once('error', x); if (P.srv.listening) r(); else P.srv.listen(P.PORT, r); });
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  for (const W of (process.env.LARGEURS || '390,1512').split(',').map(Number)) {
    console.log(`\n══ ${W} px`);
    // Une page par partie : `url` d'abord, puis le geste, puis `recharger()`.
    const partie = async (cle, url, { b = P.base(), api = null, auth = null } = {}, f) => {
      if (!voulu(cle)) return;
      b.garderEcritures = true;
      const o = await P.ouvrir(nav, { W, sombre: true, b, url, api }); const { pg } = o;
      const sorties = [];
      await pg.route('**/auth/v1/logout**', (r) => { const u = new URL(r.request().url()); sorties.push(u.searchParams.get('scope')); return r.fulfill({ status: auth ? auth() : 204, body: '' }); });
      try {
        await P.pret(pg);
        await f({ pg, b, main: () => b.main[0].data, sorties, aller: async (u) => { await pg.goto(`http://localhost:${P.PORT}${u}`, { waitUntil: 'domcontentloaded' }); await P.pret(pg); } });
        dit(!o.erreurs.length, `${cle} aucune erreur de page`, o.erreurs[0]);
      } catch (e) { dit(false, `${cle} le scénario va au bout`, String((e && e.message) || e).split('\n')[0]); }
      if (process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, `rga2-${W}-${cle}.png`) }).catch(() => {});
      await o.ctx.close();
    };
    const texte = (pg) => pg.evaluate(() => document.querySelector('.vrm-main').innerText);

    await partie('P', '/?tab=settings&reglage=prixachat', {}, async ({ pg, main, aller }) => {
      const ouvrirSaisie = async () => { await pg.getByText('Prix d’achat', { exact: true }).first().click(); return voir(pg, '[data-fillbuy-feuille]', 20000); };
      dit(await ouvrirSaisie(), 'P1 « Prix d’achat » ouvre la saisie en série');
      const lire = () => pg.evaluate(() => ({ n: document.querySelectorAll('input[data-fillbuy]').length, num: ((document.querySelector('[data-fillbuy="0"]').closest('div[style*="border-radius"]').parentElement.parentElement.innerText.match(/N°(\S+)/)) || [])[1] }));
      await voir(pg, 'input[data-fillbuy="0"]'); const avant = await lire();
      const num = avant.num, sansPrix = JSON.stringify(main().vinted_annonce_numeros);
      await pg.fill('input[data-fillbuy="0"]', '12,50'); await pg.press('input[data-fillbuy="0"]', 'Enter');
      const fiche = () => Object.values(main().vinted_annonce_numeros || {}).filter((x) => x && String(x.numero) === num && /^12[.,]50?$/.test(String(x.buyPrice)));
      dit(await jusqua(() => fiche().length > 0), `P2 le prix tapé (N° ${num}) est dans la fiche, en base`, 'fiche : ' + JSON.stringify(Object.values(main().vinted_annonce_numeros).find((x) => String(x.numero) === num)));
      dit(JSON.stringify(main().vinted_annonce_numeros) !== sansPrix && Object.values(main().vinted_annonce_numeros).filter((x) => /^12[.,]50?$/.test(String(x.buyPrice))).length === fiche().length, 'P3 aucun autre article ne reçoit ce prix');
      await aller('/?tab=settings&reglage=prixachat'); await ouvrirSaisie(); await voir(pg, 'input[data-fillbuy="0"]');
      const apres = await lire();
      dit(apres.n === avant.n - 1 && apres.num !== num, 'P4 rechargé : l’article a quitté la liste « sans prix »', JSON.stringify([avant, apres]));
    });

    // R — « Restaurer une sauvegarde » : un fichier choisi par le vrai bouton ; un autre appareil a posé un N° depuis.
    await partie('R', '/?tab=settings&reglage=restaurer', {}, async ({ pg, main }) => {
      const m = main(), cle = Object.keys(m.vinted_annonce_numeros)[0], enPlace = String(m.vinted_annonce_numeros[cle].numero);
      const fichier = (cles) => ({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(typeof cles === 'string' ? cles : JSON.stringify({ _cancale_backup: 3, exportDate: '2026-12-01T00:00:00Z', keys: cles })) });
      const choisir = async (f) => { const [fc] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 15000 }), pg.getByText('Restaurer', { exact: true }).first().click()]); await fc.setFiles(f); };
      const dits = () => pg.evaluate(() => (document.body.innerText.match(/[^\n]*(fichier|JSON|enregistr|restaurée)[^\n]*/gi) || []).slice(-3).join(' / '));
      const avant = JSON.stringify(m.vinted_annonce_numeros);
      await choisir(fichier('{"_cancale_backup":3,"keys":{'));
      await quand(pg, () => /fichier[^\n]*(valide|lisible|abîmé)|JSON/i.test(document.body.innerText), null, 5000); const t = await dits();
      dit(/fichier/i.test(t) && !/JSON|token|position/i.test(t) && JSON.stringify(main().vinted_annonce_numeros) === avant, 'R1 fichier coupé : refusé, dit en français, rien d’écrit', t);
      const garde = { vrm_numerotation: m.vrm_numerotation, vinted_goal: 4321, vinted_annonce_numeros: { [cle]: { numero: '99998' }, 'inventee-1': { numero: '99999', title: 'Article inventé' } }, vinted_used_numeros: ['99999'] };
      await choisir(fichier(garde)); dit(await pg.getByRole('button', { name: 'Confirmer', exact: true }).last().waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false), 'R2 une confirmation vient avant d’écraser'); dit(main().vinted_goal !== 4321, 'R3 rien n’est écrit avant « Confirmer »');
      main().vinted_annonce_numeros['autre-appareil'] = { numero: '88888', title: 'Posé ailleurs' }; main().rev = (Number(main().rev) || 0) + 1;
      await pg.getByRole('button', { name: 'Confirmer', exact: true }).last().click();
      dit(await jusqua(() => main().vinted_goal === 4321, 25000), 'R4 confirmé : le réglage du fichier est en base', [main().vinted_goal, await dits().catch(() => '')].join(' · '));
      const a = main().vinted_annonce_numeros;
      dit(String(a[cle].numero) === enPlace && a['inventee-1'] && a['autre-appareil'], 'R5 le N° en place gagne, la fiche perdue revient, celle de l’autre appareil reste', JSON.stringify([a[cle], a['inventee-1'], a['autre-appareil']]));
      await P.pret(pg).catch(() => {});
    });

    const bm = P.base(); const achat = (() => { for (const r of bm.rows) if (/_orders_purchased$/.test(r.id)) { const l = ((r.data.payload || {}).my_orders) || []; if (l[0]) return String(l[0].transaction_id); } return '700'; })();
    bm.main[0].data.vinted_purchases_hidden = [achat];
    await partie('M', '/?tab=masques', { b: bm }, async ({ pg, main, aller }) => {
      dit(await voir(pg, '[data-masques-n="1"]'), 'M1 l’achat masqué est listé');
      await pg.getByRole('button', { name: 'Réafficher' }).first().click();
      dit(await jusqua(() => Array.isArray(main().vinted_purchases_hidden) && !main().vinted_purchases_hidden.length), 'M2 « Réafficher » l’enlève de la base', JSON.stringify(main().vinted_purchases_hidden));
      await aller('/?tab=masques'); dit(await voir(pg, '.vrm-masques-vide'), 'M3 rechargé : il reste réaffiché');
    });

    await partie('N', '/?tab=settings&reglage=prenom', {}, async ({ pg, main, aller }) => {
      if (!(await pg.locator('[data-reglage-prenom] input').count())) await pg.getByText('Photo et prénom').first().click();
      await pg.fill('[data-reglage-prenom] input', 'Camille');
      dit(await jusqua(() => main().vrm_prenom === 'Camille'), 'N1 le prénom est en base', main().vrm_prenom);
      await aller('/?tab=journee'); dit(await quand(pg, () => /Camille/.test(document.body.innerText)), 'N2 rechargé : l’app l’appelle par ce prénom');
    });

    const zoom = (pg) => pg.evaluate(() => Number(document.documentElement.style.zoom) || 1);
    await partie('Z', '/?tab=settings&reglage=taille-texte', {}, async ({ pg, aller }) => {
      const z0 = await zoom(pg); const ids = await pg.evaluate(() => [...document.querySelectorAll('[data-taille-texte]')].map((e) => e.getAttribute('data-taille-texte')));
      await pg.click(`[data-taille-texte="${ids[2]}"]`); const z1 = await zoom(pg);
      await aller('/?tab=ventes'); const z2 = await zoom(pg);
      dit(z0 === 1 && z1 > 1 && z2 === z1, 'Z1 « Plus grand » grandit la page, et elle le reste une fois rechargée', [z0, z1, z2].join());
      await aller('/?tab=settings&reglage=taille-texte'); await pg.click('[data-taille-texte="normal"]');
      dit((await zoom(pg)) === 1, 'Z2 « Normal » revient à la taille d’origine');
      if (W > 600) {
        await aller('/?tab=settings&reglage=zoom'); const b = pg.getByText('Grand', { exact: true }).last(); await b.click(); const z3 = await zoom(pg);
        await aller('/?tab=ventes'); dit(z3 !== 1 && (await zoom(pg)) === z3, 'Z3 le zoom de l’ordinateur s’applique et reste', z3);
      }
    });

    await partie('F', '/?tab=ventes', {}, async ({ pg, aller }) => {
      const euros = async () => ((await texte(pg)).match(/\d[\d\s\u202f\u00a0]*(?:,\d\d)?[\s\u202f\u00a0]?€/g) || []).length;
      const basculer = async () => { await aller('/?tab=settings&reglage=presentation'); const i = pg.locator('[data-reglage-presentation]').first(); if (!(await voir(pg, '[data-reglage-presentation]', 2500))) await pg.getByText('Quand tu filmes').first().click(); await i.click(); };
      await quand(pg, () => /\d\s?€/.test(document.querySelector('.vrm-main').innerText)); const avant = await euros();
      await basculer();
      await aller('/?tab=ventes'); await pg.waitForTimeout(2500); const pendant = await euros();
      await basculer();
      await aller('/?tab=ventes'); await quand(pg, () => /\d\s?€/.test(document.querySelector('.vrm-main').innerText)); const apres = await euros();
      dit(avant > 3 && pendant === 0 && apres > 3, 'F1 présentation allumée : aucun montant lisible ; éteinte : ils reviennent', [avant, pendant, apres].join());
    });

    await partie('T', '/?tab=settings&reglage=atelier', {}, async ({ pg }) => {
      await pg.locator('[data-reglage-atelier]').first().click(); dit(await voir(pg, '[data-atelier]'), 'T1 « Écran d’atelier » s’ouvre');
      await pg.click('[data-atelier-fermer]'); dit(await quand(pg, () => !document.querySelector('[data-atelier]')), 'T2 et se ferme');
    });

    const appareils = [{ id: 'aaaaaaaa-0000-4000-8000-000000000001', appareil: 'iPhone · Safari', creeLe: new Date().toISOString(), actifLe: new Date().toISOString(), ici: true }, { id: 'aaaaaaaa-0000-4000-8000-000000000002', appareil: 'Mac · Chrome', creeLe: new Date().toISOString(), actifLe: new Date().toISOString(), ici: false }];
    let panneListe = true, statut = 503;
    await partie('A', '/?tab=settings&reglage=appareils', { auth: () => statut, api: (u) => (/mode=appareils/.test(u) ? (panneListe ? { __status: 503, erreur: 'panne', message: 'Liste pas lue.' } : { appareils }) : null) }, async ({ pg, sorties }) => {
      dit(await voir(pg, '[data-appareils-erreur]') && !(await pg.locator('[data-deconnexion-autres]').count()), 'A1 liste en erreur : dite, aucun « déconnecter » à l’aveugle');
      panneListe = false; await pg.locator('[data-appareils-erreur] button').click();
      dit(await voir(pg, '[data-appareils="2"]'), 'A2 « Réessayer » relit la liste');
      const confirmer = async (oui) => { await pg.click('[data-deconnexion-autres]'); await pg.getByRole('button', { name: oui ? 'Déconnecter' : 'Annuler', exact: true }).last().click(); await pg.waitForTimeout(900); };
      await confirmer(false); dit(!sorties.length, 'A3 « Annuler » n’envoie rien', sorties.join());
      await confirmer(true); const t1 = await pg.evaluate(() => document.body.innerText);
      dit(sorties.join() === 'others' && !/autres appareils sont déconnectés|Autres appareils déconnectés/i.test(t1), 'A4 portée « others » ; le service en panne n’est jamais dit « fait »', sorties.join());
      statut = 204; await confirmer(true);
      dit(sorties.join() === 'others,others' && !!(await pg.evaluate(() => localStorage.getItem('vrm_session'))), 'A5 fait : cet appareil reste connecté', sorties.join());
    });

    const envois = []; let moi = { id: 'x', pseudo: 'camille', ville: 'Ville inventée', lat: 1, lon: 1 }, panneC = false;
    const apiC = (u, req) => { if (!/mode=communaute/.test(u)) return null; const c = JSON.parse(req.postData() || '{}'); if (panneC) return { __status: 503, erreur: 'panne', message: 'Pas lu.' }; if (c.action && c.action !== 'palmares') { envois.push(c.action); if (c.action === 'quitter') moi = null; } return { ok: true, carte: { moi, membres: [], villes: [] }, palmares: { inscrit: false, liste: [] } }; };
    await partie('C', '/?tab=settings&reglage=communaute-visible', { api: apiC }, async ({ pg, aller }) => {
      dit(await voir(pg, '[data-rc-carte="on"], [data-rc-carte="oui"], [data-rc-carte="1"]'), 'C1 inscrit : « sur la carte » est allumé', await pg.evaluate(() => (document.querySelector('[data-rc-carte]') || {}).outerHTML));
      await pg.locator('[data-rc-carte]').first().click(); await pg.getByRole('button', { name: /retirer/i }).last().click();
      dit(await jusqua(() => envois.includes('quitter')), 'C2 l’éteindre (confirmé) retire de la carte au serveur', envois.join());
      await aller('/?tab=settings&reglage=communaute-visible'); await voir(pg, '[data-rc-reglage="lu"]');
      const nAvant = envois.length; await pg.locator('[data-rc-carte]').first().click();
      dit(await voir(pg, '[data-rc-ville]') && envois.length === nAvant, 'C3 l’allumer demande SA ville d’abord, rien ne part avant');
      panneC = true; await aller('/?tab=settings&reglage=communaute-visible');
      dit(await voir(pg, '[data-rc-reglage="pas-su"]') && (await pg.locator('[data-rc-carte]').first().getAttribute('data-rc-carte')) === 'pas-su', 'C4 en panne : ni « oui » ni « non »'); panneC = false;
    });

    const ebay = []; let actif = false;
    const apiE = (u, req) => { if (!/\/api\/ebay/.test(u)) return null; const c = JSON.parse(req.postData() || '{}'), a = c.action || new URL(u, 'http://x').searchParams.get('action') || ''; if (/etiq/i.test(a)) { ebay.push({ ...c, action: a }); if (typeof c.actif === 'boolean') actif = c.actif; return { ok: true, reglage: { actif, depart: {}, colis: {} }, manques: [] }; } return { ok: true }; };
    await partie('B', '/?tab=settings&reglage=ebay-etiquettes', { api: apiE }, async ({ pg }) => {
      await pg.evaluate(() => window.dispatchEvent(new Event('vrm:ebay-etiquettes')));
      dit(await voir(pg, '[data-efi-etq-interrupteur]'), 'B1 la page des étiquettes eBay s’ouvre');
      const etat = () => pg.locator('[data-efi-etq-interrupteur]').first().isChecked();
      dit((await etat()) === false, 'B2 éteint au départ', await etat());
      await pg.locator('[data-efi-etq-interrupteur]').first().click(); await pg.waitForTimeout(600); dit(!actif && !ebay.some((c) => c.action === 'etiqregler'), 'B3a la confirmation vient avant toute écriture');
      await pg.getByRole('button', { name: 'Allumer', exact: true }).last().click(); await pg.waitForTimeout(1200);
      dit(actif === true && (await etat()) === true, 'B3 l’allumer écrit le réglage au serveur', JSON.stringify(ebay));
      dit(!ebay.some((c) => !['etiqlire', 'etiqregler'].includes(c.action)), 'B4 allumer n’achète rien', JSON.stringify(ebay));
    });
  }
  await nav.close(); P.srv.close();
  console.log(ko ? `\n❌ ${ko} rouge(s) sur ${n}` : `\n✅ ${n} contrôles verts`);
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.log('❌ le banc a levé — ' + (e && e.message)); process.exit(1); });
