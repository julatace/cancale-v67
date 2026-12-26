// ════════════════════════════════════════════════════════════════════════
//  BANC « ONGLET ACHATS DU PANNEAU » (21 déc., ext. 5.744 `ongletachats`)
//
//  Julien : « dans l'extension les favoris, les annonces, les ventes et les achats […] un onglet achat dédié, avec
//  déjà tous les achats des comptes ». La réponse est fabriquée par le VRAI background.js (`carteAchats`, sur la
//  fausse base de `_onglet-achats-donnees.cjs`, tout inventé) puis montrée par le VRAI vrm-badge.js (grand panneau,
//  1512 px sombre et clair, et 390 px au téléphone).
//  On mesure : l'onglet existe dans la barre ; les groupes dans l'ordre (onglet d'abord) ; « jamais lu » dit le geste
//  et jamais « aucun achat » ; le point relais montre SON code ; Kops relié montré sur la rangée, un compte vu
//  seulement par Kops a son groupe ; offre Extension ⇒ aucun bloc Kops ; offre pas lue ⇒ « Kops masqué » ;
//  le bandeau « Autorise VRM à lire tes comptes d'achat » n'est plus sur l'Accueil (le droit manquant le posait).
//  Captures : $BANC_CAPTURES/ext-onglet-achats. `BANC_EXT=<dossier>` juge une autre copie (preuve sur le code d'avant).
// ════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
let pw; try { require('./_porte-banc.cjs'); pw = require('playwright'); } catch (_) { pw = require(path.join(process.env.PW_RACINE || '/home/user/cancale-v67', 'node_modules', 'playwright')); }
const { fondAchats } = require('./_onglet-achats-donnees.cjs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-onglet-achats') : path.join(__dirname, 'captures', 'ext-onglet-achats');
fs.mkdirSync(SORTIE, { recursive: true });
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES };')(require, BADGE, UI, LOGO);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
// Le droit Kops manquant, l'outil déjà ouvert : ce qui posait le bandeau sur CHAQUE page avant la 5.744.
const TIERS = { ok: true, sait: true, permis: false, mode: 'ouverture', vuOutil: true };

async function panneau(nav, { scheme, largeur, hauteur, mobile, rep, nom, repApres, geste }) {
  const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, L: LISTES });
  await t.pg.evaluate(({ rep, tiers, repApres }) => {
    const avant = window.chrome.runtime.sendMessage;
    window.__lier = [];
    window.chrome.runtime.sendMessage = (msg, cb) => {
      if (msg && msg.action === 'achatsLier') { window.__lier.push(JSON.parse(JSON.stringify(msg))); setTimeout(() => cb && cb({ ok: true }), 0); return; }
      if (msg && msg.action === 'carteAchats') { window.__envoyes.push(JSON.parse(JSON.stringify(msg))); const v = window.__lier.length && repApres ? repApres : rep; setTimeout(() => cb && cb(JSON.parse(JSON.stringify(v))), 0); return; }
      if (msg && msg.action === 'tiers') { setTimeout(() => cb && cb(JSON.parse(JSON.stringify(tiers))), 0); return; }
      return avant(msg, cb);
    };
  }, { rep, tiers: TIERS, repApres: repApres || null });
  const R = (fn, arg) => t.pg.evaluate(fn, arg);
  const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  await t.pg.mouse.move(5, 5); await t.pg.mouse.move(b.x, b.y); await t.pg.mouse.click(b.x, b.y); await t.pg.waitForTimeout(500);
  const clic = async (sel) => { const fait = await R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); return !!e; }, sel); await t.pg.waitForTimeout(350); return fait; };
  // L'Accueil d'abord (le bandeau d'avant s'y posait). L'état de l'outil n'est relu qu'au-delà de 5 s (`lireTiers`) : on attend
  //  qu'il soit relu par NOTRE réponse (droit manquant, outil vu), puis on rend l'Accueil deux fois.
  await t.pg.waitForTimeout(5300);
  await clic('[data-onglet-b="accueil"]'); await t.pg.waitForTimeout(300); await clic('[data-onglet-b="accueil"]');
  const bandeau = await R(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-tt-bandeau]'));
  if (mobile) await clic('[data-vx-plus]');
  const tab = await clic('[data-onglet-b="achats"]');
  await t.pg.waitForTimeout(300);
  // 26 déc. (5.806) : Achats en ONGLETS. « À retirer » s'ouvre d'abord s'il y a un colis au point : son code y est ; la liste entière est sous « Tous ».
  const retirer = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const v = r.querySelector('[data-achats]'), c = r.querySelector('[data-achat-retirer="5001001"] [data-achat-code]'); return { vue: v ? v.getAttribute('data-ac9-vue') : null, code: c ? c.getAttribute('data-achat-code') : null, onglets: [...r.querySelectorAll('[data-ac9-onglet]')].map((x) => x.getAttribute('data-ac9-onglet')) }; });
  await t.pg.screenshot({ path: path.join(SORTIE, `${nom}-a-retirer.png`) });
  await clic('[data-ac9-onglet="tous"]');
  // SON toucher (scénario « relier ») : « Relier » sur la suggestion, la réponse d'après est celle du VRAI fond après `achatsLier`.
  let avantGeste = null;
  if (geste) {
    avantGeste = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return { relie: !!r.querySelector('[data-achat="5001004"][data-achat-relie="kops"]'), lier: window.__lier.length }; });
    await clic(geste); await t.pg.waitForTimeout(500);
  }
  const lu = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot;
    const q = (s) => [...r.querySelectorAll(s)];
    const at = (e, a) => (e ? e.getAttribute(a) : null);
    const corps = r.querySelector('.corps6'); const cb = corps ? corps.getBoundingClientRect() : null;
    return { page: at(r.querySelector('.vx6'), 'data-page'), groupes: q('[data-achats-compte]').map((e) => [at(e, 'data-achats-compte'), at(e, 'data-lecture'), at(e, 'data-ici')]),
      geste: q('[data-achats-compte="333"] [data-achats-geste]').length, vide333: q('[data-achats-compte="333"] [data-achats-vide]').length,
      lecture333: (r.querySelector('[data-achats-compte="333"] [data-achats-lecture]') || { textContent: '' }).textContent.trim(),
      code: at(r.querySelector('[data-achat="5001001"] [data-achat-code]'), 'data-achat-code'), etat1: at(r.querySelector('[data-achat="5001001"]'), 'data-achat-etat'),
      relies: q('[data-achat-relie="kops"]').map((e) => at(e, 'data-achat')), kopsBloc: q('[data-kops-bloc]').length, kopsSeuls: q('[data-achats-kops-compte]').map((e) => at(e, 'data-achats-kops-compte')),
      kopsPasSu: q('[data-kops="pas-su"]').length, kopsDroit: q('[data-achats] [data-kops="droit"] [data-tt-autoriser]').length, offre: at(r.querySelector('[data-achats]'), 'data-kops-offre'),
      sugg: q('[data-achat-suggestion]').map((e) => at(e, 'data-achat-suggestion')), possibles: q('[data-achat-possibles]').map((e) => at(e, 'data-achat-possibles')),
      boutonsSugg: q('[data-achat-suggestion] [data-achats-lier]').map((e) => at(e, 'data-achats-lier')), parToi: q('[data-achat-kops="clic"]').length, lier: window.__lier,
      titreSeuls: (r.querySelector('[data-achats-compte="111"] .ac9-st') || { textContent: '' }).textContent.trim(),
      debord: corps ? corps.scrollWidth - corps.clientWidth : null, largeurCorps: cb ? cb.width : null, texte: (r.querySelector('[data-achats]') || { textContent: '' }).textContent };
  });
  await t.pg.screenshot({ path: path.join(SORTIE, `${nom}.png`) });
  await R(() => { const c = document.getElementById('vrm-badge').shadowRoot.querySelector('.corps6'); if (c) c.scrollTop = c.scrollHeight; });
  await t.pg.waitForTimeout(200);
  await t.pg.screenshot({ path: path.join(SORTIE, `${nom}-bas.png`) });
  await t.ctx.close();
  return { bandeau, tab, lu, retirer, erreurs: t.erreurs, avantGeste };
}

(async () => {
  const fpro = await fondAchats({ plan: 'pro' });
  const pro = fpro.rep;
  // Ce que le VRAI fond rend après SON « Relier » (clé Kops tx:5009998 → achat 5001004).
  await fpro.f.ctx.achatsLier({ kops: 'tx:5009998', tx: '5001004', decision: 'relier' });
  const proRelie = await fpro.lire();
  const ext = (await fondAchats({ plan: 'extension' })).rep;
  const muet = (await fondAchats({ plan: 'muet' })).rep;
  if (!pro || !pro.ok) { dit(false, 'le fond rend `carteAchats`', pro); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [scheme, largeur, hauteur, mobile] of [['dark', 1512, 1000, false], ['light', 1512, 1000, false], ['dark', 390, 844, true]]) {
      const nom = `pro-${scheme}-${largeur}`;
      console.log('— ' + nom);
      const p = await panneau(nav, { scheme, largeur, hauteur, mobile, rep: pro, nom });
      dit(p.tab, `${nom} : l’onglet Achats est dans la barre`);
      dit(p.lu.page === 'achats', `${nom} : la page Achats s’ouvre`, p.lu.page);
      dit(p.lu.groupes.map((g) => g[0]).join(',') === '111,222,333' && p.lu.groupes[0][2] === 'oui', `${nom} : le compte de l’onglet d’abord, puis chaque autre compte`, p.lu.groupes);
      dit(p.lu.groupes[2] && p.lu.groupes[2][1] === 'jamais' && p.lu.geste === 1 && p.lu.vide333 === 0, `${nom} : « jamais lu » dit le geste, jamais « aucun achat »`, p.lu);
      dit(p.retirer.vue === 'retirer' && p.retirer.code === '482913' && p.retirer.onglets.join(',') === 'retirer,route,relier,tous', `${nom} : s’ouvre sur « À retirer », le colis au point avec SON code`, p.retirer);
      dit(p.lu.etat1 === 'relais' && p.lu.code === '482913', `${nom} : le point relais montre SON code`, p.lu);
      dit(p.lu.relies.sort().join(',') === '5001002,5002001' && p.lu.kopsBloc === 1 && p.lu.kopsSeuls.includes('id:444'), `${nom} : Kops relié par identité sur 2 rangées, un compte vu seulement par Kops`, p.lu);
      dit(p.lu.sugg.join(',') === '5001004' && p.lu.boutonsSugg.join(',') === 'relier,non' && !p.lu.relies.includes('5001004'), `${nom} : « Même achat que celui au-dessus ? » (Relier / Non) sur la ligne Kops qui ressemble à UN achat, rien de relié avant son toucher`, p.lu);
      dit(p.lu.possibles.join(',') === '2' && !p.lu.relies.includes('5001001') && !p.lu.relies.includes('5001003'), `${nom} : ressemble à DEUX achats ⇒ aucune question, « 2 achats possibles »`, p.lu.possibles);
      dit(p.lu.titreSeuls === 'Dans Kops, pas encore relié', `${nom} : la section s’appelle « Dans Kops, pas encore relié »`, p.lu.titreSeuls);
      dit(!p.bandeau, `${nom} : plus de bandeau « Autorise VRM à lire tes comptes d’achat » sur l’Accueil`);
      dit(p.lu.debord === 0, `${nom} : aucun débord horizontal`, p.lu.debord);
      dit(!p.erreurs.length, `${nom} : aucune erreur de page`, p.erreurs);
    }
    console.log('— Kops : le droit de lecture manque (le seul endroit où il se demande)');
    const droit = JSON.parse(JSON.stringify(pro)); droit.kops.permis = false;
    const d = await panneau(nav, { scheme: 'dark', largeur: 1512, hauteur: 1000, mobile: false, rep: droit, nom: 'kops-droit-dark-1512' });
    dit(d.lu.kopsDroit === 1 && !d.bandeau, 'le droit Kops se demande UNE fois, sur la ligne Kops de l’onglet Achats, jamais en bandeau', d.lu);
    console.log('— SON toucher « Relier »');
    const rl = await panneau(nav, { scheme: 'dark', largeur: 1512, hauteur: 1000, mobile: false, rep: pro, repApres: proRelie, nom: 'relier-dark-1512', geste: '[data-achat-suggestion="5001004"] [data-achats-lier="relier"]' });
    dit(rl.avantGeste && !rl.avantGeste.relie && rl.avantGeste.lier === 0, 'avant le toucher : rien de relié, rien d’envoyé', rl.avantGeste);
    dit(rl.lu.lier.length === 1 && rl.lu.lier[0].kops === 'tx:5009998' && rl.lu.lier[0].tx === '5001004' && rl.lu.lier[0].decision === 'relier', 'SON toucher envoie « relier » pour CETTE paire (clé Kops → n° de transaction)', rl.lu.lier);
    dit(rl.lu.relies.includes('5001004') && rl.lu.parToi === 1 && !rl.lu.sugg.length, 'après : la ligne Kops se fond dans l’achat Vinted (« Kops : Payé · relié par toi »), la question est partie', rl.lu);
    console.log('— offre Extension, offre pas lue');
    const e = await panneau(nav, { scheme: 'dark', largeur: 1512, hauteur: 1000, mobile: false, rep: ext, nom: 'extension-dark-1512' });
    dit(e.lu.offre === 'non' && e.lu.kopsBloc === 0 && !e.lu.relies.length, 'offre Extension : aucun bloc Kops, aucune rangée reliée', e.lu);
    const m = await panneau(nav, { scheme: 'light', largeur: 1512, hauteur: 1000, mobile: false, rep: muet, nom: 'offre-pas-lue-light-1512' });
    dit(m.lu.offre === 'pas-su' && m.lu.kopsPasSu === 1 && !m.lu.relies.length, 'offre pas lue : « Kops masqué », rien de relié', m.lu);
  } catch (err) { dit(false, 'le banc a tourné', err && err.stack); }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} onglet Achats (panneau) : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
