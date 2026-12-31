// (26 déc.) L'ONGLET « E-MAILS » DU PANNEAU : relier sa boîte, la boîte triée, un e-mail hostile, les pannes, les offres.
//  Les VRAIS fichiers de l'extension dans une fausse page vinted.fr ; chaque demande va au VRAI bloc du fond puis à la VRAIE route
//  (api/email-rattacher.js) sur une base inventée en mémoire (scripts/_mails-faux.cjs). Aucun appel réel, aucune donnée réelle.
//  node scripts/bancs/ext-mails.cjs [dossier de captures]     W=1440 · 1280 · 390
'use strict';
require('./_garde-reseau.cjs');   // (27 déc.) la garde réseau posée par le banc LUI-MÊME : rien ne joint la vraie base ni le vrai site
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const RACINE = path.join(__dirname, '..', '..'), EXT = path.join(RACINE, 'vinted-sync-extension'), lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const X = require('../_mails-faux.cjs');
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const LG = process.env.LANGUE || 'fr';
const UI = [`try { document.documentElement.lang = '${LG}'; Object.defineProperty(navigator, 'language', { get: () => '${LG}' }); Object.defineProperty(navigator, 'languages', { get: () => ['${LG}'] }); } catch (_) {}`, lire('vrm-ui.js'), lire('vrm-parrainage.js'), lire('vrm-pages.js'), lire('vrm-cloud.js'), lire('vrm-offres.js'), lire('vrm-mails-regles.js').replace('var __vrmMailsRegles =', 'globalThis.__vrmMailsRegles ='), lire('vrm-mails.js'), lire('vrm-pages.js')].join('\n;\n');
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(require('module').createRequire(path.join(__dirname, 'x.cjs')), require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')), UI, fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
const DOS = process.argv[2] || '', LARGEURS = process.env.W ? [Number(process.env.W)] : [1440, 390]; if (DOS) fs.mkdirSync(DOS, { recursive: true });
let rouges = 0; const ok = (c, m, d) => { if (!c) rouges++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400)}`); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-features=IsolateSandboxedIframes'] });
  const appeler = await X.chargerRoute(RACINE);
  for (const W of LARGEURS) {
    const page = async (options) => {
      const m = X.monde(options), F = X.fondMails(RACINE, appeler, m), t = await ouvrir(nav, { scheme: 'dark', largeur: W, hauteur: 900, L: LISTES }), pg = t.pg; m.dem = [];
      m.dehors = []; pg.on('request', (r) => { if (/pisteur|vol\.exemple/.test(r.url())) m.dehors.push(r.url()); }); m.err = []; pg.on('pageerror', (e) => m.err.push(e.message)); pg.on('console', (x) => { if (/\[VRM\]/.test(x.text())) m.err.push(x.text()); });
      await pg.exposeFunction('__mails', async (a, x) => { m.dem.push({ a, x }); return JSON.parse(JSON.stringify(await F[a](x))); });
      await pg.evaluate((plan) => { const s0 = window.chrome.runtime.sendMessage, pro = plan === 'pro'; const a = (m, cb) => s0(m, cb ? (r) => { if (m && m.action === 'etat' && r) r.offre = { etat: 'lu', plan, quotas: null, droits: { plateformes: ['vinted'], kops: pro, numerosVrm: pro, stock: pro, compta: pro, ia: pro }, prix: {}, at: Date.now() }; cb(r); } : undefined); window.chrome.runtime.sendMessage = (m, cb) => { if (m && /^mails/.test(m.action)) { window.__mails(m.action, m).then((r) => cb && cb(r)); return; } return a(m, cb); }; }, (options && options.plan) || 'extension');
      const R = (f, a) => pg.evaluate(new Function('a', `const r = document.getElementById('vrm-badge').shadowRoot, h = r.querySelector('[data-exm]'), s = h && h.shadowRoot, q = (x) => s && s.querySelector(x), qq = (x) => s ? [...s.querySelectorAll(x)] : []; return (${f})(a);`), a);
      const att = (n) => pg.waitForTimeout(n), clic = async (s) => { const v = await R('(s) => { const e = q(s); if (!e) return false; e.click(); return true; }', s); await att(250); return v; };
      const cap = async (n) => { if (DOS) await pg.screenshot({ path: path.join(DOS, `${n}-${W}.png`) }); };
      // Attendre un FAIT, jamais un délai : la machine peut être lente.
      const vu = async (f, max = 25000) => { for (let t = 0; t < max; t += 250) { if (await R(f)) return true; await att(250); } return false; };
      const b = await R("() => { const x = r.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; }"); await pg.mouse.move(...b); await pg.mouse.click(...b); await att(900);
      if (W < 761) await R("() => { const p = r.querySelector('[data-vx-plus]'); if (p) p.click(); }"); await att(150);
      const present = await R("() => { const n = [...r.querySelectorAll('[data-onglet-b=\"emails\"]')].find((x) => x.getClientRects().length); if (!n) return false; n.click(); return true; }"); await vu("() => !!q('.ra, [data-messagerie], [data-exm-etat]')");
      return { m, F, pg, R, vu, clic, cap, att, present, fermer: () => t.ctx.close() };
    };
    console.log(`\n── ${W} px`);
    // ── 1. La boîte triée (Starter)
    { const p = await page({ plan: 'extension' }), { R, clic, cap, att, m, pg } = p;
      ok(p.present, 'E1 « E-mails » est une page du panneau'); await cap('10-boite');
      const rangs = await R("() => qq('[data-exm-rang]').map((x) => x.getAttribute('data-exm-rang') + ':' + (x.querySelector('b') || {}).textContent)");
      ok(rangs.join() === 'tout:16,retirer:2,ventes:2,bordereaux:2,route:2,echanges:2,litiges:4,autres:2', 'E2 les sept rangs et leurs nombres', rangs);
      ok(await R("() => qq('.ra').length === 16 && qq('.ra[data-lu=\"0\"]').length === 16 && !/AUTRE VENDEUR|SECRET/.test(q('.x').innerText)"), 'E3 ses 16 e-mails, non lus ; jamais ceux d’un autre vendeur');
      ok(await R("() => !/N°\\s?\\d|\\b142\\b|\\b87\\b|bénéfice|chiffre d’affaires/i.test(q('.x').innerText)"), 'E4 9,99 € : ni N° VRM, ni bénéfice, ni chiffre d’affaires');
      ok(await R("() => !!q('[data-logo=\"mondialrelay\"]') && !!q('[data-logo=\"vinted\"]') && !!q('[data-logo=\"chronopost\"]') && /Relais du Marché, 12 Rue des Embruns/.test(q('.x').innerText) && !/RELAIS DU MARCHÉ/.test(q('.x').innerText)"), 'E12 les vrais logos, et les adresses en casse normale');
      await clic('[data-exm-rang="retirer"]'); await att(300); await cap('11-a-retirer');
      ok(await R("() => qq('.ra').length === 2 && /418 205/.test(q('.ra').innerText) && /avant le/.test(q('.ra').innerText)"), 'E5 À retirer : le code et la date limite sur la rangée', await R("() => qq('.ra').map((x) => x.innerText)"));
      // E-mail hostile
      await clic('.ra .vo'); await att(700); await cap('12-email-ouvert');
      const f = pg.frames().find((x) => x.parentFrame()); const dans = f ? await f.evaluate(() => ({ t: document.body.innerText, scripts: document.scripts.length, form: document.forms.length, js: document.querySelectorAll('[onerror],a[href^="javascript"]').length, o: String(self.origin) })).catch((e) => String(e)) : null;
      ok(await R("() => { const i = q('iframe'); return !!i && i.getAttribute('sandbox') === 'allow-popups allow-popups-to-escape-sandbox' && i.contentDocument === null; }"), 'H1 le message vit dans un cadre isolé, sans script et sans origine : la page du site ne peut pas le lire');
      ok(!!dans && /RELAIS DU MARCHÉ/.test(dans.t || '') && dans.scripts === 0 && dans.form === 0 && dans.js === 0, 'H2 le message est lisible ; ni script, ni formulaire, ni lien piégé', dans);
      ok((await pg.evaluate(() => window.__pirate)) === undefined && m.dehors.length === 0, 'H3 rien d’exécuté, aucun pisteur chargé', m.dehors);
      ok(await R("() => /1/.test(q('.ms-b').innerText) && !!q('[data-exm-images]') && q('[data-exm-code-grand]').innerText === '418 205'"), 'H4 image distante bloquée, dite ; le code en grand');
      await clic('[data-exm-images]'); await att(400); ok(m.dehors.length === 1, 'H5 l’image ne part que sur SON toucher', m.dehors);
      await clic('[data-exm-bascule]'); ok(await R("() => !q('iframe') && !!q('[data-exm-corps=\"texte\"]') && !q('.tx script')"), 'H6 « Texte seul »'); await clic('[data-exm-bascule]'); await att(300);
      // Le panneau se redessine : l'e-mail ouvert reste ouvert, son cadre n'est pas rechargé.
      const avant = m.dem.length; await R("() => { const i = q('iframe'); i.__garde = 1; }"); await pg.evaluate(() => window.dispatchEvent(new Event('resize'))); await R("() => { const b = r.querySelector('[data-vx-reduire]'); if (b) b.click(); }"); await att(500);
      ok(await R("() => { const i = q('iframe'); return !!i && i.__garde === 1 && q('.ra[data-ouvert]') !== null; }") && m.dem.length === avant, 'E6 un nouveau rendu du panneau ne ferme ni ne recharge l’e-mail ouvert'); await R("() => { const b = r.querySelector('[data-vx-reduire]'); if (b) b.click(); }"); await att(200);
      ok(m.dem.some((d) => d.a === 'mailsLus' && d.x.gestes[0].k === 'lu') && m.lignes.some((l) => l.id === 'vrm_emails_lus' && l.data.lus.length === 1), 'E7 ouvrir marque lu, rangé par le serveur');
      if (W < 761) { ok(await R("() => q('[data-exm-liste]').getClientRects().length === 0 && q('[data-exm-fermer]').getClientRects().length > 0"), 'T1 au téléphone : l’e-mail prend la place, « ‹ » ramène à la liste'); }
      await clic('[data-exm-nonlu]'); await att(200); ok(m.dem.some((d) => d.a === 'mailsLus' && d.x.gestes[0].k === 'nonlu'), 'E8 « Marquer non lu »');
      // Identité
      await clic('[data-exm-rang="ventes"]'); await att(300); await clic('.ra .vo'); await att(400); await cap('13-vente'); ok(await R("() => !!q('[data-exm-a-relier]') && !q('[data-exm-geste]')"), 'I1 une vente sans numéro lu : « À relier », aucun lien deviné');
      await clic('[data-exm-rang="bordereaux"]'); await att(300); await clic('.ra .vo'); await att(400); ok(await R("() => !!q('[data-k=\"colis\"]') && !q('[data-exm-a-relier]')"), 'I2 un bordereau : relié par son n° de transaction'); await clic('[data-k="colis"]'); ok(await R("() => q('[data-exm-geste-dit]').innerText.length > 10"), 'I3 ce numéro n’est pas dans les ventes lues : dit, rien d’autre n’est ouvert');
      await clic('[data-exm-rang="autres"]'); await att(300); await clic('.ra .vo'); await att(400); ok(await R("() => !!q('[data-k=\"pro\"]')"), 'I4 un achat : le lien mène à l’offre Pro'); await cap('14-achat-pro');
      // Recherche, compte
      await clic('[data-exm-rang="tout"]'); await R("() => { const e = q('[data-exm-cherche]'); e.value = 'carhartt'; e.dispatchEvent(new Event('input')); }"); await att(800); ok(await R("() => qq('.ra').length === 1"), 'E9 la recherche'); await R("() => { const e = q('[data-exm-cherche]'); e.value = 'introuvable'; e.dispatchEvent(new Event('input')); }"); await att(800); ok(await R("() => !!q('[data-exm-etat=\"vide\"]')"), 'E10 rien trouvé : dit'); await R("() => { const e = q('[data-exm-cherche]'); e.value = ''; e.dispatchEvent(new Event('input')); }"); await att(700);
      await R(`() => { const e = q('[data-exm-compte]'); e.value = '${X.A2}'; e.dispatchEvent(new Event('change')); }`); await att(500); ok(await R("() => qq('.ra').length === 2"), 'E11 un compte Vinted choisi : ses 2 e-mails');
      const cibles = await R("() => qq('button, a.bt, input, select').filter((e) => e.getClientRects().length && !e.classList.contains('vo')).map((e) => [e.getBoundingClientRect().height, e.outerHTML.slice(0, 60)]).filter((x) => x[0] < 43.5)"); ok(!cibles.length, 'D1 toutes les touches font 44 px', cibles);
      ok(await R("() => q('.x').scrollWidth <= q('.x').clientWidth + 1"), 'D2 rien ne déborde'); ok(!m.err.length, 'aucune erreur dans la page', m.err);
      ok(!JSON.stringify(await pg.evaluate(() => window.__ranges || [])).match(/418205|418 205|Nike Air|marine_35/), 'G1 rien d’un e-mail n’est rangé dans l’extension'); ok((m.vers || []).every((u) => u.startsWith('https://vrm.center/api/email-rattacher?') && /par=extension/.test(u)), 'G2 une seule adresse appelée : la route de VRM');
      await p.fermer(); }
    // ── 2. Relier sa boîte
    { const p = await page({ plan: 'extension', vide: true }), { R, clic, cap, att, m, vu } = p; await vu("() => qq('[data-messagerie]').length === 4");
      ok(await R("() => qq('[data-messagerie]').length === 4"), 'R1 rien reçu : le parcours, Gmail · Outlook · iCloud · autre'); await cap('01-messagerie'); await clic('[data-messagerie="gmail"]');
      const adr = await R("() => q('[data-exm-adresse]').innerText"); ok(/^[a-z0-9]+@recu\.exemple\.test$/.test(adr), 'R2 son adresse VRM', adr); await cap('02-adresse'); await clic('[data-r="suivant"]');
      ok(await R("() => q('[data-exm-lien]').href === 'https://mail.google.com/mail/u/0/#settings/fwdandpop' && q('[data-exm-lien]').target === '_blank'"), 'R3 le lien ouvre la bonne page de Gmail'); await cap('03-ouvrir'); await clic('[data-r="suivant"]'); await cap('04-coller'); await clic('[data-r="suivant"]');
      ok(await R("() => !!q('[data-exm-confirmation=\"attente\"]')"), 'R4 le code : attendu'); m.arrive('code', { fournisseur: 'gmail', code: '482913765', lien: 'https://mail-settings.google.com/mail/vf-banc', source: 'boutique@exemple.test', recuLe: new Date().toISOString(), adresse: adr }); await vu("() => !!q('[data-exm-confirmation=\"recu\"]')");
      ok(await R("() => q('[data-exm-confirmation=\"recu\"] output').innerText.replace(/\\D/g, '') === '482913765'"), 'R5 le code s’affiche seul'); await cap('05-code'); await clic('[data-r="suivant"]');
      ok(await R("() => /Désactiver le transfert/.test(q('.rl').innerText) && !!q('[data-r=\"variante\"]')"), 'R6 par défaut : laisser « Désactiver le transfert » ; toute la boîte en second choix'); await cap('06-pas-toute-la-boite'); await clic('[data-r="suivant"]'); await cap('07-creer-filtre'); await clic('[data-r="suivant"]');
      ok(await R("() => /vinted OR/.test(q('[data-exm-filtre]').innerText) && /laposte\\.fr/.test(q('[data-exm-filtre]').innerText)"), 'R7 la chaîne du filtre'); await cap('08-filtre'); await clic('[data-r="suivant"]'); await clic('[data-r="suivant"]');
      const code = await R("() => q('[data-exm-sujet]').innerText.split(' ').pop()"); ok(/^[A-Z2-9]{4}$/.test(code) && await R("() => !!q('[data-exm-essai-etat=\"attente\"]')"), 'R8 l’e-mail d’essai : guetté', code); await cap('09-essai');
      m.panne = true; await att(5600); ok(await R("() => !!q('[data-exm-essai-etat=\"attente\"]') && !q('[data-exm-recu]')"), 'R9 une lecture ratée ne dit pas « reçu »'); m.panne = false;
      m.arrive('essai', { code: 'ZZZZ', at: new Date().toISOString() }); await att(5600); ok(await R("() => !q('[data-exm-recu]')"), 'R10 un autre code ne compte pas'); m.arrive('essai', { code, at: new Date().toISOString() }); ok(await vu("() => !!q('[data-exm-recu]')"), 'R11 « Reçu » : prouvé par SON code'); await cap('09b-recu');
      ok(await R("() => q('[data-exm-filtre-etat]').getAttribute('data-exm-filtre-etat') === 'attente' && !!q('[data-r=\"voir\"]')"), 'R13 l’essai ne prouve pas le filtre : « en attente », sans bloquer'); m.arrive('vu', { at: new Date().toISOString(), sujet: 'Tu as vendu', de: 'Vinted <no-reply@vinted.fr>' }); ok(await vu("() => q('[data-exm-filtre-etat]').getAttribute('data-exm-filtre-etat') === 'verifie'", 40000), 'R14 le premier e-mail d’un expéditeur du filtre : « Filtre vérifié »'); await cap('09c-filtre-verifie');
      await clic('[data-r="autre"]'); await clic('[data-messagerie="icloud"]'); for (let k = 0; k < 4; k++) await clic('[data-r="suivant"]'); ok(await R("() => qq('[data-regle]').length === 12 && /15 minutes/.test(q('.rl').innerText)"), 'R15 iCloud : une règle par mot, à cocher ; 15 minutes, dit'); await R("() => { for (const m of ['vinted', 'mondialrelay']) { const c = q('[data-regle=\"' + m + '\"]'); c.checked = true; c.dispatchEvent(new Event('change')); } }"); await att(200); ok(await R("() => q('[data-exm-regles]').getAttribute('data-exm-regles') === '2' && q('[data-regle=\"vinted\"]').checked"), 'R16 les règles faites restent cochées'); await cap('09d-icloud');
      ok(await R("() => !q('input[type=password]') && !q('input[type=email]')"), 'R12 aucun mot de passe, aucun identifiant demandé'); ok(!m.err.length, 'aucune erreur dans la page', m.err); await p.fermer(); }
    // ── 3. Pannes et offres
    { const p = await page({ plan: 'extension' }), { R, clic, cap, att, m } = p; m.panne = true; await clic('[data-exm-relire]'); await att(500); ok(await R("() => !!q('[data-exm-etat=\"panne\"]') && !q('[data-exm-etat=\"vide\"]') && !qq('.ra').length"), 'P1 base muette : « pas lus » et la raison, jamais « rien »', await R("() => q('[data-exm-liste]').innerText")); await cap('20-panne'); m.panne = false; m.reseau = true; await clic('[data-exm-reessayer]'); await att(400); ok(await R("() => /connexion/i.test(q('[data-exm-etat=\"panne\"]').innerText)"), 'P2 réseau coupé : dit'); m.reseau = false; await clic('[data-exm-reessayer]'); await att(500); ok(await R("() => qq('.ra').length === 16"), 'P3 « Réessayer » relit'); m.panne = true; await clic('.ra .vo'); await att(500); ok(await R("() => !!q('[data-exm-lecture] [data-exm-etat=\"panne\"]')"), 'P4 un e-mail pas lu : dit, avec « Réessayer »'); await p.fermer(); }
    { const p = await page({ plan: 'gratuit' }), { R, cap, m } = p; ok(await R("() => !!q('[data-exm-etat=\"offre\"]') && !qq('.ra').length") && !m.appels.some((x) => /email_reception/.test(x)), 'O1 Gratuit : l’offre, et aucun e-mail lu en base'); await cap('21-gratuit'); await p.fermer(); }
    { const p = await page({ plan: 'pro' }), { R, clic, att, cap } = p; await clic('[data-exm-rang="bordereaux"]'); await att(300); await clic('.ra .vo'); await att(400); ok(await R("() => (r.querySelector('.plan9') || {}).textContent === 'PRO'"), 'le badge de l’offre est là, sur E-mails aussi'); ok(await R("() => q('[data-exm-num] dd').innerText === '142'"), 'O2 Pro : le N° VRM lu dans l’e-mail'); await cap('22-pro'); await p.fermer(); }
    { const p = await page({ plan: 'extension' }); await p.fermer(); }
  }
  await nav.close(); console.log(rouges ? `\n${rouges} rouge(s)` : '\ntout vert'); process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log(e.stack); process.exit(1); });
