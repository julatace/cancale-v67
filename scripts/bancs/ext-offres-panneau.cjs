// ════════════════════════════════════════════════════════════════════════
//  BANC « L'EXTENSION POUR CHAQUE OFFRE » (21 déc., ext. 5.746 `offresplan`)
//
//  Julien : « améliore l'extension pour toutes les offres ». Trois offres (Gratuit, Extension 10 €, Tout VRM 20 €), plus
//  « pas su » (rien lu), « compteurs pas lus » et « libre » (aucune offre exigée). TOUT est inventé (le dépôt est public).
//
//  1. LE VRAI background.js (`_fond-vm.cjs`) lit la réponse À LA FORME RÉELLE de `/api/compte?mode=abonnement` et rend
//     `offrePanneau()` : ce qui reste = plafond − utilisé LU ; « pas lu » ⇒ null, jamais le plafond ; le jour où ça repart
//     vient de la clé de période du serveur. Puis les portes : un lot de favoris / une série de republications plus grand que
//     ce qui reste est refusé ENTIER, avant tout (ni onglet de travail, ni appel à VRM) ; Leboncoin / Vestiaire / eBay hors
//     offre (ou offre pas lue) : leurs scripts ne sont pas écoutés.
//  2. LE VRAI vrm-badge.js (grand panneau, harnais de grand-panneau.cjs) montre `etat.offre` = la réponse du vrai fond, sur
//     chaque onglet (Accueil, Favoris, Annonces, Ventes, Achats, Messages, Paramètres), à 1512 (clair, sombre) et 390 (clair,
//     sombre), et la page Leboncoin. On mesure : le nombre montré = celui du fond ; « pas su » = « — », dit une fois ; à zéro :
//     une ligne + le bouton ; Kops et N° suivi : UNE rangée verrouillée hors Tout VRM ; Leboncoin hors offre : une ligne calme
//     et le bouton, rien d'autre ; au plus un bouton plein ; aucune phrase d'offre deux fois ; rien ne déborde ; aucune erreur.
//  Captures : $BANC_CAPTURES/ext-offres-panneau. `BANC_EXT=<dossier>` juge une autre copie (preuve sur le code d'avant).
//  `--prouve` : chaque mutation (compteur deviné, lot lancé malgré le quota, verrou absent, site ouvert hors offre) ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), { spawnSync } = require('child_process');
let pw; try { require('./_porte-banc.cjs'); pw = require('playwright'); } catch (_) { pw = require(path.join(process.env.PW_RACINE || '/home/user/cancale-v67', 'node_modules', 'playwright')); }
const { faireFond } = require('../_fond-vm.cjs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const RAPIDE = process.env.BANC_RAPIDE === '1';
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-offres-panneau') : path.join(__dirname, 'captures', 'ext-offres-panneau');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; if (!RAPIDE) console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };

// ── Les réponses du serveur, À LA FORME de api/compte.js `abonnement` (plan, droits, quotas, comptesVinted) ─────────────
const DROITS = {
  gratuit: { comptesVinted: 1, kops: false, crm: false, filigrane: false, numerosVrm: false, achatsRelies: false, plateformes: ['vinted'] },
  extension: { comptesVinted: 5, kops: false, crm: false, filigrane: false, numerosVrm: false, achatsRelies: false, plateformes: ['vinted'] },
  pro: { comptesVinted: null, kops: true, crm: true, filigrane: true, numerosVrm: true, achatsRelies: true, plateformes: null },
};
const q = (utilise, plafond, periode, cle) => ({ utilise, plafond, periode, cle });
const SCENARIOS = {
  gratuit: { body: { ok: true, obligatoire: true, proprietaire: false, plan: 'gratuit', droits: DROITS.gratuit, quotas: { republication: q(2, 5, 'mois', 'M2026-12'), offre: q(1, 2, 'jour', 'D2026-12-21'), favori: q(3, 10, 'mois', 'M2026-12') }, comptesVinted: { plafond: 1, utilises: 1 } },
    attendu: { republication: 3, favori: 7, offre: 1, comptes: 1 } },
  'gratuit-zero': { body: { ok: true, obligatoire: true, proprietaire: false, plan: 'gratuit', droits: DROITS.gratuit, quotas: { republication: q(5, 5, 'mois', 'M2026-12'), offre: q(2, 2, 'jour', 'D2026-12-21'), favori: q(10, 10, 'mois', 'M2026-12') }, comptesVinted: { plafond: 1, utilises: 1 } },
    attendu: { republication: 0, favori: 0, offre: 0, comptes: 1, repart: { republication: '2027-01-01', offre: '2026-12-22' } } },
  'gratuit-pas-lu': { body: { ok: true, obligatoire: true, proprietaire: false, plan: 'gratuit', droits: DROITS.gratuit, quotas: { republication: q(null, 5, 'mois', 'M2026-12'), offre: q(null, 2, 'jour', 'D2026-12-21'), favori: q(null, 10, 'mois', 'M2026-12') }, comptesVinted: { plafond: 1, utilises: null } },
    attendu: { republication: null, favori: null, offre: null, comptes: null } },
  extension: { body: { ok: true, obligatoire: true, proprietaire: false, plan: 'extension', droits: DROITS.extension, quotas: null, comptesVinted: { plafond: 5, utilises: 4 } }, attendu: { comptes: 4 } },
  pro: { body: { ok: true, obligatoire: true, proprietaire: false, plan: 'pro', droits: DROITS.pro, quotas: null, comptesVinted: null }, attendu: {} },
  'pas-su': { reseau: true, attendu: {} },
  libre: { body: { ok: true, obligatoire: false, proprietaire: false, plan: null, droits: DROITS.pro, quotas: null, comptesVinted: null }, attendu: {} },
};

function fond(nom) {
  const sc = SCENARIOS[nom];
  const f = faireFond({ src: path.join(EXT, 'background.js'), connecte: '111',
    vrm: (req) => {
      if (req.mode === 'abonnement') return sc.reseau ? { reseau: true } : { status: 200, body: sc.body };
      // La porte des sites (`plateformeDansOffre`, sorte 'plateforme') : la règle du serveur (plan-regle.js) sur CE plan.
      if (req.mode === 'permis' && req.corps && req.corps.sorte === 'plateforme') {
        if (sc.reseau) return { reseau: true };
        const pf = sc.body.obligatoire === false ? null : (sc.body.droits || {}).plateformes;
        return Array.isArray(pf) && !pf.includes(req.corps.site) ? { status: 403, body: { ok: false, plan: sc.body.plan, raison: 'plateforme' } } : { status: 200, body: { ok: true, plan: sc.body.plan, quota: null } };
      }
      return null;
    } });
  const appels = { travail: 0 };
  f.ctx.compteVintedDeLOnglet = async () => ({ uid: '111', dom: 'www.vinted.fr', tabId: 7 });
  f.ctx.sansSessionPourEcrire = async () => false;
  f.ctx.travailDabord = async () => { appels.travail++; return { tabId: 99 }; };
  f.ctx.atelierVerifLue = async () => ({ uid: '111', paires: {} });
  return { f, appels };
}

async function partieFond() {
  console.log('— 1. le vrai fond : offrePanneau(), les portes');
  const offres = {};
  for (const nom of Object.keys(SCENARIOS)) {
    const { f } = fond(nom);
    if (typeof f.ctx.offrePanneau !== 'function') { dit(false, `${nom} : le fond sait dire SON offre (offrePanneau)`, 'absente'); offres[nom] = null; continue; }
    const o = JSON.parse(JSON.stringify(await f.ctx.offrePanneau()));
    offres[nom] = o;
    const a = SCENARIOS[nom].attendu;
    if (nom === 'pas-su') { dit(o.etat === 'pas-su' && o.plan === null, 'pas-su : rien lu ⇒ « pas su », aucun plan deviné', o); continue; }
    if (nom === 'libre') { dit(o.etat === 'libre' && !o.quotas, 'libre : aucune offre exigée ⇒ rien de limité, rien à compter', o); continue; }
    dit(o.etat === 'lu' && o.plan === SCENARIOS[nom].body.plan, `${nom} : l’offre lue du serveur`, o);
    for (const k of ['republication', 'favori', 'offre']) if (k in a) dit(o.quotas && o.quotas[k] && o.quotas[k].reste === a[k], `${nom} : ${k} restant = ${a[k] === null ? '« pas lu » (null, jamais le plafond)' : a[k]}`, o.quotas && o.quotas[k]);
    if (!('republication' in a)) dit(!o.quotas, `${nom} : aucun compteur (sans limite)`, o.quotas);
    if ('comptes' in a) dit(o.comptes && o.comptes.utilises === a.comptes, `${nom} : comptes Vinted = ${a.comptes === null ? '« pas lu »' : a.comptes} sur ${SCENARIOS[nom].body.comptesVinted.plafond}`, o.comptes);
    if (a.repart) for (const [k, d] of Object.entries(a.repart)) dit(o.quotas[k].repart === d, `${nom} : ${k} repart le ${d} (la période du serveur)`, o.quotas[k]);
  }
  // La copie gardée 24 h : plan et droits, mais plus aucun compteur (« — »).
  { const { f, j } = (() => { const x = fond('gratuit'); return { f: x.f, j: x.f.j }; })(); void j;
    if (typeof f.ctx.offrePanneau === 'function') {
      await f.ctx.offrePanneau();
      const memo = (await f.ctx.chrome.storage.local.get('vrmOffrePanneau')).vrmOffrePanneau;
      memo.at = Date.now() - 10 * 60000; await f.ctx.chrome.storage.local.set({ vrmOffrePanneau: memo });
      SCENARIOS.gratuit.reseau = true;
      const o = await f.ctx.offrePanneau();
      delete SCENARIOS.gratuit.reseau;
      dit(o.plan === 'gratuit' && o.ancien === true && o.quotas.favori.reste === null && o.quotas.republication.reste === null, 'serveur muet, copie de 10 min : le plan reste, les compteurs deviennent « — » (jamais un vieux nombre)', o);
    } else dit(false, 'copie gardée : offrePanneau absente');
  }
  // LA PORTE DES SÉRIES : un lot de 8 favoris quand il en reste 7 ⇒ refusé entier, avant tout.
  for (const [nom, n, refuse] of [['gratuit', 8, true], ['gratuit', 7, false], ['gratuit-zero', 1, true], ['extension', 30, false], ['pas-su', 8, false]]) {
    const { f, appels } = fond(nom);
    const sel = Array.from({ length: n }, (_, i) => 'notif' + i);
    const r = await f.ctx.favorisCarte({ from: 'vrm-badge', action: 'favorisCarte', quoi: 'lancer', uid: '111', confirme: true, selection: sel, reglages: { version: 1 } }, { tab: { id: 7, url: 'https://www.vinted.fr/catalog' }, frameId: 0 }).catch((e) => ({ ok: false, code: 'exception', raison: String(e) }));
    const favApi = f.j.vrmApi.filter((x) => x.mode === 'favoris').length;
    if (refuse) dit(r && r.ok === false && r.code === 'quota' && appels.travail === 0 && favApi === 0 && /rien n’est parti/.test(r.raison || ''), `favoris ${nom} : lot de ${n} ⇒ refusé ENTIER, ni onglet de travail ni appel à VRM, la raison dite`, { r, travail: appels.travail, favApi });
    else dit(!(r && r.code === 'quota'), `favoris ${nom} : lot de ${n} ⇒ pas refusé par la porte de l’offre (le serveur décide chaque message)`, r);
  }
  for (const [nom, n, refuse] of [['gratuit', 4, true], ['gratuit', 3, false], ['gratuit-pas-lu', 1, true], ['pro', 20, false]]) {
    const { f } = fond(nom);
    const ids = Array.from({ length: n }, (_, i) => String(7000 + i));
    const r = typeof f.ctx.atelierPreparer === 'function' ? await f.ctx.atelierPreparer({ ids, espacement: { mode: 'fixe', min: 5, max: 5 } }, '111').catch((e) => ({ ok: false, code: 'exception', raison: String(e) })) : null;
    if (refuse) dit(r && r.ok === false && /^quota/.test(r.code || ''), `republier ${nom} : ${n} choisies ⇒ rien ne part (pas une moitié)`, r);
    else dit(r && r.ok === true, `republier ${nom} : ${n} choisies ⇒ la série se prépare`, r);
  }
  // LES SITES : un message du script Leboncoin / Vestiaire n'est écouté que si SON offre les ouvre.
  for (const [nom, site, from, ferme] of [['gratuit', 'leboncoin', 'cancale-lbc', true], ['extension', 'vestiaire', 'cancale-vc', true], ['pas-su', 'leboncoin', 'cancale-lbc', true], ['pro', 'leboncoin', 'cancale-lbc', false], ['libre', 'vestiaire', 'cancale-vc', false]]) {
    const { f } = fond(nom);
    const url = site === 'leboncoin' ? 'https://www.leboncoin.fr/compte/mes-annonces' : 'https://www.vestiairecollective.com/account/items';
    const r = await f.envoyer({ from, action: from === 'cancale-lbc' ? 'lbcFil' : 'vcAnnonces', conv: 'c1', fil: [], moi: '' }, { tab: { id: 8, url }, frameId: 0, id: f.ctx.chrome.runtime.id });
    if (ferme) dit(r && r.code === 'offre-plateforme', `${site} ${nom} : le script du site n’est pas écouté (rien capté, rien envoyé)`, r);
    else dit(!(r && r.code === 'offre-plateforme'), `${site} ${nom} : le script du site est écouté comme avant`, r);
  }
  // Le PANNEAU sur une page Leboncoin hors offre : son état passe la porte (lecture de l'extension) et porte l'offre lue,
  // pour qu'il dise SA ligne calme au lieu d'un panneau vide.
  for (const nom of ['gratuit', 'pas-su']) {
    const { f } = fond(nom);
    const r = await f.envoyer({ from: 'vrm-badge', action: 'etat' }, { tab: { id: 8, url: 'https://www.leboncoin.fr/compte/mes-annonces' }, frameId: 0, id: f.ctx.chrome.runtime.id });
    dit(r && r.code !== 'offre-plateforme' && r.offre && r.offre.etat === (nom === 'pas-su' ? 'pas-su' : 'lu'), `panneau sur Leboncoin (${nom}) : l’état passe et porte l’offre`, r && { code: r.code, offre: r.offre && r.offre.etat });
  }
  return offres;
}

// ── 2. LE PANNEAU ─────────────────────────────────────────────────────────────────────────────────────────────────────
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
const { ouvrir, LISTES, ETAT } = new Function('BADGE', 'UI', 'LOGO', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES, ETAT };')(BADGE, UI, LOGO);
const ETAT0 = JSON.parse(JSON.stringify(ETAT));
const ONGLETS = ['accueil', 'favoris', 'annonces', 'ventes', 'achats', 'messages', 'parametres', 'automatisations'];
const PHRASES_OFFRE = /restante?s? (ce mois|aujourd’hui)|Plus de (republications|messages)|Plus d’offres/;

async function panneau(nav, { offre, plan, site, scheme, largeur, hauteur, mobile, nom }) {
  Object.keys(ETAT).forEach((k) => delete ETAT[k]); Object.assign(ETAT, JSON.parse(JSON.stringify(ETAT0)));
  if (offre) ETAT.offre = JSON.parse(JSON.stringify(offre)); else delete ETAT.offre;
  if (site) { ETAT.plateforme = site; ETAT.site = { id: 'lbc-account:77', nom: 'Sophie Pro', choix: 'oui' }; }
  const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, L: LISTES, url: site === 'leboncoin' ? 'https://www.leboncoin.fr/compte/mes-annonces' : 'https://www.vinted.fr/catalog' });
  const achats = { ok: true, connecte: true, groupes: [{ id: '111', nom: 'shop_sophie', ici: true, lecture: { etat: 'lu', at: Date.now() - 600000 }, achats: [], total: 0 }], kops: { etat: plan === 'pro' ? 'oui' : (offre && offre.etat === 'lu' ? 'non' : 'pas-su'), lu: 'jamais', aDesDonnees: false } };
  await t.pg.evaluate((achats) => { const avant = window.chrome.runtime.sendMessage; window.chrome.runtime.sendMessage = (msg, cb) => { if (msg && msg.action === 'carteAchats') { setTimeout(() => cb && cb(JSON.parse(JSON.stringify(achats))), 0); return; } return avant(msg, cb); }; }, achats);
  const R = (fn, arg) => t.pg.evaluate(fn, arg);
  const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  await t.pg.mouse.move(5, 5); await t.pg.mouse.move(b.x, b.y); await t.pg.mouse.click(b.x, b.y); await t.pg.waitForTimeout(500);
  const clic = async (sel) => { const fait = await R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); return !!e; }, sel); await t.pg.waitForTimeout(350); return fait; };
  const pages = {};
  for (const k of site ? ['accueil', 'annonces'] : ONGLETS) {
    let fait = await clic(`[data-onglet-b="${k}"]`);
    if (!fait && mobile) { await clic('[data-vx-plus]'); fait = await clic(`[data-onglet-b="${k}"]`); }
    if (!fait) continue;
    if (k === 'achats') await t.pg.waitForTimeout(300);
    const lu = await R(() => {
      const r = document.getElementById('vrm-badge').shadowRoot;
      const q = (s) => [...r.querySelectorAll(s)];
      const vis = (e) => { const x = e.getBoundingClientRect(); const st = getComputedStyle(e); return x.width > 0 && x.height > 0 && st.visibility !== 'hidden' && st.display !== 'none'; };
      const corps = r.querySelector('.corps6') || r.querySelector('.carte');
      const texte = corps ? corps.innerText : '';
      const lignes = texte.split('\n').map((x) => x.trim()).filter(Boolean);
      const coupes = q('.of6-fin b, .of6-v b, .of6-site b, .of6-q, .of6 .rg6 b, .of6-b').filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2 && getComputedStyle(e).overflow === 'hidden').map((e) => e.textContent.trim());
      return {
        page: (r.querySelector('.vx6') || { getAttribute: () => null }).getAttribute('data-page'),
        quotas: q('[data-offre-quota]').filter(vis).map((e) => [e.getAttribute('data-offre-quota'), e.getAttribute('data-reste'), e.textContent.trim()]),
        comptes: q('[data-offre-comptes]').map((e) => [e.getAttribute('data-offre-comptes'), e.textContent.trim()]),
        offre: q('[data-offre]').map((e) => e.getAttribute('data-offre')), nomOffre: (r.querySelector('[data-offre-nom]') || { textContent: '' }).textContent.trim(),
        verrous: q('[data-verrou]').filter(vis).map((e) => e.getAttribute('data-verrou')), passer: q('[data-offre-passer]').filter(vis).map((e) => [e.getAttribute('data-offre-passer'), e.getAttribute('href')]),
        site: q('[data-offre-site]').map((e) => [e.getAttribute('data-offre-site'), e.getAttribute('data-offre-raison'), e.textContent.trim()]), listes: q('[data-listes]').length, finPasser: q('.of6-fin [data-offre-passer]').filter(vis).map((e) => e.getAttribute('data-offre-passer')),
        pleins: q('.vu-plein, .sb-btn-plein').filter(vis).length, kopsErreur: q('[data-achats-erreur]').length, kopsVieux: q('[data-kops="offre"]').length,
        phrasesOffre: lignes.filter((l) => /restante?s? (ce mois|aujourd’hui)|Plus de (republications|messages)|Plus d’offres/.test(l)),
        debord: corps ? corps.scrollWidth - corps.clientWidth : null, coupes, pasSu: texte.includes('Offre pas lue'), tirets: q('[data-reste="pas-su"]').length,
      };
    });
    pages[k] = lu;
    await t.pg.screenshot({ path: path.join(SORTIE, `${nom}-${k}.png`) });
  }
  await t.ctx.close();
  return { pages, erreurs: t.erreurs };
}

function jugerPanneau(nomS, sc, offre, p, tag) {
  const pg = p.pages, a = sc.attendu, plan = offre && offre.plan;
  dit(!p.erreurs.length, `${tag} : aucune erreur de page`, p.erreurs);
  for (const [k, l] of Object.entries(pg)) {
    dit(l.debord === 0, `${tag} ${k} : rien ne déborde`, l.debord);
    dit(l.pleins <= 1, `${tag} ${k} : au plus un bouton plein`, l.pleins);
    dit(!l.coupes.length, `${tag} ${k} : aucun texte d’offre coupé`, l.coupes);
    const vus = l.phrasesOffre; dit(new Set(vus).size === vus.length, `${tag} ${k} : aucune phrase d’offre deux fois`, vus);
    dit(l.kopsErreur === 0, `${tag} ${k} : aucune erreur montrée`, l.kopsErreur);
  }
  // Ce qui reste : là où ça compte, le nombre du FOND, jamais le plafond quand rien n'est lu.
  const ou = { favoris: 'favori', annonces: 'republication', automatisations: 'favori' };   // Automatismes s'ouvre sur « Messages aux favoris » : c'est son compteur
  for (const [page, action] of Object.entries(ou)) {
    if (!pg[page]) continue;
    const vu = pg[page].quotas.filter((x) => x[0] === action);
    if (plan === 'gratuit') {
      const att = a[action];
      dit(vu.length === 1 && vu[0][1] === (att === null ? 'pas-su' : String(att)), `${tag} ${page} : « ${action} » montre ${att === null ? '—' : att} (le fond)`, vu);
      if (att === null) dit(vu[0] && /—/.test(vu[0][2]) && !/\d+ (republications|messages)/.test(vu[0][2]), `${tag} ${page} : pas lu ⇒ « — », aucun nombre`, vu);
      if (att === 0) dit(vu[0] && /Repart le/.test(vu[0][2]) && pg[page].finPasser.join() === 'extension', `${tag} ${page} : à zéro ⇒ une ligne, le jour où ça repart, « Passer à Extension » DANS la ligne`, { vu, fin: pg[page].finPasser });
      if (att > 0) dit(vu[0] && vu[0][2].includes(String(att)) && !vu[0][2].includes(String(SCENARIOS[nomS].body.quotas[action].plafond) + ' '), `${tag} ${page} : « ${vu[0] && vu[0][2]} »`, vu);
    } else dit(vu.length === 0, `${tag} ${page} : aucun compteur (${plan || offre && offre.etat || 'rien'})`, vu);
  }
  // L'Accueil : SON offre, ou « — » une fois ; rien quand aucune offre n'est exigée.
  const acc = pg.accueil;
  if (acc) {
    if (!offre || offre.etat === 'pas-su') dit(acc.offre.join() === 'pas-su' && acc.pasSu, `${tag} accueil : offre pas lue ⇒ « — », dit une fois`, acc);
    else if (offre.etat === 'libre') dit(acc.offre.length === 0 && acc.quotas.length === 0, `${tag} accueil : aucune offre exigée ⇒ rien n’est dit`, acc);
    else {
      dit(acc.offre.join() === plan && acc.nomOffre === { gratuit: 'Gratuit', extension: 'Extension', pro: 'Tout VRM' }[plan], `${tag} accueil : « ${acc.nomOffre} »`, acc.offre);
      if ('comptes' in a) dit(acc.comptes.length === 1 && acc.comptes[0][0] === (a.comptes === null ? 'pas-su' : String(a.comptes)), `${tag} accueil : comptes ${acc.comptes[0] && acc.comptes[0][1]}`, acc.comptes);
      dit((plan === 'pro') === !acc.verrous.includes('tout'), `${tag} accueil : « Avec Tout VRM » ${plan === 'pro' ? 'absent' : 'une rangée'}`, acc.verrous);
    }
    for (const k of Object.keys(pg)) if (k !== 'accueil') dit(!pg[k].pasSu, `${tag} ${k} : « offre pas lue » n’est dit que sur l’Accueil`, k);
  }
  // Les fonctions de Tout VRM : UNE rangée verrouillée, jamais une erreur ni l'ancienne phrase.
  if (pg.achats) dit(plan && plan !== 'pro' && offre.etat === 'lu' ? pg.achats.verrous.join() === 'kops' && pg.achats.kopsVieux === 0 : !pg.achats.verrous.includes('kops'), `${tag} achats : Kops ${plan && plan !== 'pro' ? '= UNE rangée verrouillée' : 'sans verrou'}`, pg.achats.verrous);
  if (pg.annonces) dit(plan && plan !== 'pro' ? pg.annonces.verrous.filter((v) => v === 'filigrane').length === 1 : !pg.annonces.verrous.includes('filigrane'), `${tag} annonces : « N° suivi » ${plan && plan !== 'pro' ? 'verrouillé (une rangée)' : 'sans verrou'}`, pg.annonces.verrous);
}

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const offres = await partieFond();
  if (process.argv.includes('--fond')) { console.log(`\n${ko ? '❌' : '✅'} ext-offres-panneau (fond) : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0); }
  console.log('— 2. le vrai panneau, chaque offre, chaque onglet');
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const VUES = RAPIDE ? [['dark', 1512, 1000, false]] : [['dark', 1512, 1000, false], ['light', 1512, 1000, false], ['light', 390, 844, true], ['dark', 390, 844, true]];
  const NOMS = RAPIDE ? ['gratuit', 'gratuit-zero', 'gratuit-pas-lu', 'extension', 'pas-su'] : Object.keys(SCENARIOS);
  try {
    for (const nomS of NOMS) {
      const offre = offres[nomS];
      for (const [scheme, largeur, hauteur, mobile] of VUES) {
        const tag = `${nomS}-${scheme}-${largeur}`;
        const p = await panneau(nav, { offre, plan: offre && offre.plan, scheme, largeur, hauteur, mobile, nom: tag });
        jugerPanneau(nomS, SCENARIOS[nomS], offre, p, tag);
        // La page Leboncoin, pour chaque offre.
        if (largeur === 1512 || nomS === 'gratuit') {
          const s = await panneau(nav, { offre, plan: offre && offre.plan, site: 'leboncoin', scheme, largeur, hauteur, mobile, nom: tag + '-lbc' });
          const fermee = !offre || offre.etat === 'pas-su' || (offre.etat === 'lu' && offre.plan !== 'pro');
          const l = s.pages.accueil;
          if (fermee) dit(l.site.length === 1 && /Leboncoin et Vestiaire : avec Tout VRM/.test(l.site[0][2]) && l.site[0][1] === (offre && offre.etat === 'lu' ? 'plan' : 'pas-su') && l.listes === 0 && l.passer.length === 1 && l.passer[0][0] === 'pro' && l.pleins === 1 && (!s.pages.annonces || s.pages.annonces.site.length === 1), `${tag} leboncoin : UNE ligne calme + « Passer à Tout VRM », rien d’autre`, l);
          else dit(l.site.length === 0, `${tag} leboncoin : ouvert (${offre.plan || offre.etat})`, l.site);
          dit(!s.erreurs.length && l.debord === 0, `${tag} leboncoin : aucune erreur, rien ne déborde`, { e: s.erreurs, d: l.debord });
        }
      }
    }
  } catch (err) { dit(false, 'le banc a tourné', err && err.stack); }
  await nav.close();
  if (process.argv.includes('--prouve')) prouver();
  console.log(`\n${ko ? '❌' : '✅'} ext-offres-panneau : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();

// ── LES MUTATIONS : chaque règle réaffaiblie dans une copie de l'extension ⇒ le banc doit rougir ────────────────────────
function prouver() {
  console.log('— 3. mutations (chacune doit rougir)');
  const MUT = [
    ['compteur deviné (pas lu ⇒ le plafond)', 'background.js', 'reste: plafond != null && utilise != null ? Math.max(0, plafond - utilise) : null', 'reste: plafond != null ? Math.max(0, plafond - (utilise || 0)) : null', true],
    ['lot de favoris lancé malgré le quota', 'background.js', "{ const rq = sel.length ? await refusSerieOffre('favori', sel.length) : null; if (rq) return Object.assign(rq, { ids: sel.slice(0, FAVORIS_CARTE_TOUS) }); }", '', true],
    ['série de republications lancée malgré le quota', 'background.js', "{ const rq = await refusSerieOffre('republication', ids.length); if (rq) return rq; }", '', true],
    ['Leboncoin écouté hors offre', 'background.js', 'const site = sender && sender.id === chrome.runtime.id && sender.tab ? siteDeHote(sender.tab.url || sender.url) : null;', 'const site = null;', true],
    ['« pas su » vaut oui pour les sites', 'background.js', 'if (pm && pm.ok) return { ok: true };', "if (!pm || pm.ok || pm.raison === 'pas-su') return { ok: true };", true],
    ['état du panneau refusé sur Leboncoin (panneau vide)', 'background.js', "if (msg && msg.from === 'vrm-badge' && msg.action === 'etat') return brut(msg, sender, sendResponse);", '', true],
    ['Kops sans rangée verrouillée (rien, ou l’erreur d’avant)', 'vrm-badge.js', "return verrouOffreHtml('kops') || (", 'return (', false],
    ['site hors offre montré comme ouvert', 'vrm-badge.js', "return o && o.etat === 'lu' ? 'plan' : 'pas-su';", 'return null;', false],
    ['quota à zéro sans le bouton', 'vrm-badge.js', "${quand ? `<small>${esc(quand)}</small>` : ''}</p>${passerOffre('extension')}</div>", "${quand ? `<small>${esc(quand)}</small>` : ''}</p></div>", false],
  ];
  for (const [nom, fichier, avant, apres, fondSeul] of MUT) {
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-offres-mut-'));
    for (const f of ['background.js', 'vrm-badge.js', 'vrm-ui.js']) fs.copyFileSync(path.join(EXT, f), path.join(dossier, f));
    const src = fs.readFileSync(path.join(dossier, fichier), 'utf8');
    if (!src.includes(avant)) { dit(false, `mutation « ${nom} » : le texte visé existe`, avant.slice(0, 80)); continue; }
    fs.writeFileSync(path.join(dossier, fichier), src.replace(avant, apres));
    const r = spawnSync(process.execPath, [__filename, ...(fondSeul ? ['--fond'] : [])], { env: Object.assign({}, process.env, { BANC_EXT: dossier, BANC_RAPIDE: '1', BANC_CAPTURES: path.join(dossier, 'cap') }), encoding: 'utf8', timeout: 600000 });
    dit(r.status !== 0, `mutation « ${nom} » ⇒ rouge`, (r.stdout || '').split('\n').filter((l) => /❌|✅ ext/.test(l)).slice(-3).join(' | '));
    fs.rmSync(dossier, { recursive: true, force: true });
  }
}
