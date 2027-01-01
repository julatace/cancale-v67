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
//  `--prouve` : chaque mutation (compteur deviné, lot lancé malgré le quota, verrou absent, site ouvert hors offre, capsule,
//  diode, jauge, source des offres, « Ton prix », aide coupée, deux offres, dégradé hors écrin) ⇒ rouge.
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
// (24 déc.) Les prix des offres : depuis le 23 déc. le panneau les LIT du serveur (`offres.{extension,pro,illimite}.texte`, textes
// de Stripe, api/compte.js `abonnement`) et n'en recopie aucun. On sert cette forme, les montants tirés de la source unique
// (_prix-offres.cjs). `OFFRES_FERMEES` : Stripe pas prêt ⇒ `ouvert:false, texte:null` — la carte ne dit alors AUCUN prix.
const PRIX = require('./_prix-offres.cjs');
const offreOuverte = (x) => ({ ouvert: true, texte: x.texte, annuel: null });
const OFFRES_OUVERTES = { extension: offreOuverte(PRIX.EXTENSION), pro: offreOuverte(PRIX.PRO), illimite: offreOuverte(PRIX.ILLIMITE) };
const OFFRES_FERMEES = { extension: { ouvert: false, texte: null, annuel: null }, pro: { ouvert: false, texte: null, annuel: null }, illimite: { ouvert: false, texte: null, annuel: null } };
const TEXTE_PRIX = { extension: PRIX.EXTENSION.texte, pro: PRIX.PRO.texte };
// Le nom de chaque offre : celui que l'extension écrit (clé `of_<plan>` de SA table, vrm-ui.js, en français) — depuis le 23 déc.
// l'offre `extension` s'y appelle « Essentiel » ; on juge l'identité (data-offre = le plan, le nom = celui de CE plan, trois
// noms distincts), jamais un libellé recopié ici.
const NOMS_OFFRE = (() => { const ui = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8'); const r = {};
  for (const k of ['gratuit', 'extension', 'pro']) { const m = new RegExp(`\\bof_${k}:\\s*\\{\\s*fr:\\s*(["'])(.*?)\\1`).exec(ui); r[k] = m ? m[2] : null; }
  return r; })();
const SCENARIOS = {
  gratuit: { body: { ok: true, obligatoire: true, proprietaire: false, plan: 'gratuit', droits: DROITS.gratuit, quotas: { republication: q(2, 5, 'mois', 'M2026-12'), offre: q(1, 2, 'jour', 'D2026-12-21'), favori: q(3, 10, 'mois', 'M2026-12') }, comptesVinted: { plafond: 1, utilises: 1 }, offres: OFFRES_OUVERTES },
    attendu: { republication: 3, favori: 7, offre: 1, comptes: 1 } },
  'gratuit-zero': { body: { ok: true, obligatoire: true, proprietaire: false, plan: 'gratuit', droits: DROITS.gratuit, quotas: { republication: q(5, 5, 'mois', 'M2026-12'), offre: q(2, 2, 'jour', 'D2026-12-21'), favori: q(10, 10, 'mois', 'M2026-12') }, comptesVinted: { plafond: 1, utilises: 1 }, offres: OFFRES_OUVERTES },
    attendu: { republication: 0, favori: 0, offre: 0, comptes: 1, repart: { republication: '2027-01-01', offre: '2026-12-22' } } },
  'gratuit-pas-lu': { body: { ok: true, obligatoire: true, proprietaire: false, plan: 'gratuit', droits: DROITS.gratuit, quotas: { republication: q(null, 5, 'mois', 'M2026-12'), offre: q(null, 2, 'jour', 'D2026-12-21'), favori: q(null, 10, 'mois', 'M2026-12') }, comptesVinted: { plafond: 1, utilises: null }, offres: OFFRES_FERMEES },
    attendu: { republication: null, favori: null, offre: null, comptes: null } },
  extension: { body: { ok: true, obligatoire: true, proprietaire: false, plan: 'extension', droits: DROITS.extension, quotas: null, comptesVinted: { plafond: 5, utilises: 4 }, offres: OFFRES_OUVERTES }, attendu: { comptes: 4 } },
  pro: { body: { ok: true, obligatoire: true, proprietaire: false, plan: 'pro', droits: DROITS.pro, quotas: null, comptesVinted: null, offres: OFFRES_OUVERTES }, attendu: {} },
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
  // LES SITES : Leboncoin et Vestiaire sont FERMÉS à tout le monde (Julien, 23 déc. : « Arrive bientôt ») : aucune offre n'écoute leurs scripts ; Vinted, lui, répond.
  for (const [nom, site, from, ferme] of [['gratuit', 'leboncoin', 'cancale-lbc', true], ['extension', 'vestiaire', 'cancale-vc', true], ['pas-su', 'leboncoin', 'cancale-lbc', true], ['pro', 'leboncoin', 'cancale-lbc', true], ['libre', 'vestiaire', 'cancale-vc', true]]) {
    const { f } = fond(nom);
    const url = site === 'leboncoin' ? 'https://www.leboncoin.fr/compte/mes-annonces' : 'https://www.vestiairecollective.com/account/items';
    const r = await f.envoyer({ from, action: from === 'cancale-lbc' ? 'lbcFil' : 'vcAnnonces', conv: 'c1', fil: [], moi: '' }, { tab: { id: 8, url }, frameId: 0, id: f.ctx.chrome.runtime.id });
    dit(ferme && r && r.code === 'offre-plateforme' && r.raison === 'bientot' && r.rienParti === true, `${site} ${nom} : le script du site n’est pas écouté, quelle que soit l’offre (rien capté, rien envoyé)`, r);
    const rv = await f.envoyer({ from: 'vrm-badge', action: 'etat' }, { tab: { id: 7, url: 'https://www.vinted.fr/catalog' }, frameId: 0, id: f.ctx.chrome.runtime.id });
    dit(rv && rv.code !== 'offre-plateforme', `vinted ${nom} : Vinted reste écouté`, rv && rv.code);
  }
  // Une page eBay (site OUVERT) : la porte de l'offre, elle seule, décide — écoutée si le site est dans SON offre, jamais sur un « pas su ».
  for (const [nom, attendu] of [['extension', 'offre'], ['pas-su', 'pas-su']]) {
    const { f } = fond(nom);
    const r = await f.envoyer({ from: 'vrm-badge', action: 'favorisCarte', quoi: 'vue', uid: '111' }, { tab: { id: 9, url: 'https://www.ebay.fr/sh/lst/active' }, frameId: 0, id: f.ctx.chrome.runtime.id });
    dit(r && r.code === 'offre-plateforme' && r.raison === attendu, `ebay ${nom} : pas écouté (${attendu === 'offre' ? 'hors de son offre' : 'offre pas lue'})`, r);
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
const BADGE = require('./_badge-source.cjs').toutEnUn(EXT, ['vrm-ui.js']);   // (1er janv. 2027, v21) tous les fichiers, comme dans Chrome
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
// (23 déc., train ext 16) La tranche de grand-panneau appelle `require('./_marque-banc.cjs')` (879ccbf3a4, marque de plusieurs
//    mots) : une `new Function` n'a pas `require` ⇒ le banc plantait au démarrage (« require is not defined »). On lui passe
//    celui de CE fichier, qui est dans le même dossier que grand-panneau (mêmes chemins relatifs).
const { ouvrir, LISTES, ETAT } = new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES, ETAT };')(BADGE, UI, LOGO, require);
const ETAT0 = JSON.parse(JSON.stringify(ETAT));
const ONGLETS = ['accueil', 'favoris', 'annonces', 'ventes', 'achats', 'messages', 'parametres', 'automatisations'];
const PHRASES_OFFRE = /restante?s? (ce mois|aujourd’hui)|Plus de (republications|messages)|Plus d’offres/;

async function panneau(nav, { offre, plan, site, scheme, largeur, hauteur, mobile, nom }) {
  Object.keys(ETAT).forEach((k) => delete ETAT[k]); Object.assign(ETAT, JSON.parse(JSON.stringify(ETAT0)));
  if (offre) ETAT.offre = JSON.parse(JSON.stringify(offre)); else delete ETAT.offre;
  if (site) { ETAT.plateforme = site; ETAT.site = { id: 'lbc-account:77', nom: 'Sophie Pro', choix: 'oui' }; }
  const achats = { ok: true, connecte: true, ici: '111', groupes: [{ id: '111', nom: 'shop_sophie', ici: true, lecture: { etat: 'lu', at: Date.now() - 600000 }, achats: [], total: 0 }], kops: { etat: plan === 'pro' ? 'oui' : (offre && offre.etat === 'lu' ? 'non' : 'pas-su'), lu: 'jamais', aDesDonnees: false, seuls: [] } };
  const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, L: LISTES, reponses: { carteAchats: achats }, apparence: scheme === 'light' ? 'clair' : 'sombre', url: site === 'leboncoin' ? 'https://www.leboncoin.fr/compte/mes-annonces' : 'https://www.vinted.fr/catalog' });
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
        plan9: q('[data-plan9]').map((e) => [e.getAttribute('data-plan9'), e.textContent.trim()]), avec: q('[data-mz-avec]').filter(vis).map((e) => [...e.querySelectorAll('[data-mz-avec-case]')].filter((x) => x.getAttribute('data-offres-ouvrir') === 'pro').length), avecChiffre: q('[data-mz-avec]').some((e) => /\d/.test(e.textContent)), verrouAchats: q('[data-achats] .ac9-seg [data-verrou-case="achats"][data-offres-ouvrir="pro"]').filter(vis).length, comptesAchats: q('[data-achats-sans-compte]').length, verrous: q('[data-verrou]').filter(vis).map((e) => e.getAttribute('data-verrou')), passer: q('[data-offre-passer]').filter(vis).map((e) => [e.getAttribute('data-offre-passer'), e.getAttribute('href')]),
        site: q('[data-offre-site]').map((e) => [e.getAttribute('data-offre-site'), e.getAttribute('data-offre-raison'), e.textContent.trim()]), listes: q('[data-listes]').length, finPasser: q('[data-upsell][data-offre-quota] [data-offre-passer]').filter(vis).map((e) => e.getAttribute('data-offre-passer')),
        pleins: q('.vu-plein, .sb-btn-plein').filter(vis).length, kopsErreur: q('[data-achats-erreur]').length, kopsVieux: q('[data-kops="offre"]').length,
        phrasesOffre: lignes.filter((l) => /restante?s? (ce mois|aujourd’hui)|Plus de (republications|messages)|Plus d’offres/.test(l)),
        // 21 déc. : plus de capsule — un contrôle plus large que haut dont le rayon atteint la moitié de sa hauteur est une capsule.
        capsules: q('button, a, summary, [role="tab"], .filtre5, .pu6, .fl-puce, .compte6, .cherche5, .et6, .et5, .st5').filter(vis).filter((e) => !e.matches('[role="switch"], .sw7, [aria-checked]') && !e.closest('.fv29-r'))   /* (29 déc.) les quatre FAITS de « Favoris automatiques » sont des étiquettes rondes : pas un bouton d'action */.filter((e) => { const x = e.getBoundingClientRect(); const rr = parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0; return x.height >= 24 && x.width > x.height * 1.4 && rr >= x.height / 2 - 2; }).map((e) => (e.textContent || e.getAttribute('aria-label') || e.className).trim().slice(0, 30)),
        choisis: q('.filtre5[aria-pressed="true"], .pu6[aria-pressed="true"], .fl-puce[aria-pressed="true"], .seg6 button[aria-pressed="true"], .seg6 button[aria-selected="true"], .vu-seg button[aria-selected="true"], .vu-seg button[aria-pressed="true"]').filter(vis).map((e) => e.className + '|' + e.textContent.trim().slice(0, 20)),
        choisisSansDiode: q('.filtre5[aria-pressed="true"], .pu6[aria-pressed="true"], .fl-puce[aria-pressed="true"], .seg6 button[aria-pressed="true"], .seg6 button[aria-selected="true"], .vu-seg button[aria-selected="true"], .vu-seg button[aria-pressed="true"]').filter(vis).filter((e) => { const z = getComputedStyle(e); const mot = innerWidth > 760 && parseFloat(z.borderBottomWidth) >= 2 && !/, 0\)|transparent/.test(z.borderBottomColor) && /, 0\)|transparent/.test(z.backgroundColor); 
          // (30 déc., planche validée) le choix se voit par UNE marque — diode, mot souligné, filet ou texte à la couleur d'accent — et son fond reste un voile (≤ 15 %), jamais un aplat.
          const rvb = (c) => { const v = (String(c).match(/[\d.]+/g) || []).map(Number), k = /^color\(/.test(c) ? 255 : 1; return { r: v[0] * k, g: v[1] * k, b: v[2] * k, a: v.length > 3 ? v[3] : 1 }; };
          const accent = (c) => { const x = rvb(c); return x.a > 0.3 && Math.max(x.r, x.g, x.b) - Math.min(x.r, x.g, x.b) > 40; };
          const marque = /radial-gradient/.test(z.backgroundImage) || mot || (parseFloat(z.borderTopWidth) >= 1 && accent(z.borderTopColor)) || accent(z.color);
          return !marque || rvb(z.backgroundColor).a > 0.15; }).map((e) => e.textContent.trim().slice(0, 30)),
        carte: q('.of6-carte [data-offre-quota]').map((e) => { const b = e.querySelector('[data-offre-barre]'); return [e.getAttribute('data-offre-quota'), e.getAttribute('data-reste'), b ? b.getAttribute('data-offre-barre') : null, b ? Math.round(b.getBoundingClientRect().width / b.parentElement.getBoundingClientRect().width * 100) : null, e.textContent.trim()]; }),
        cartePasser: q('.of6-carte [data-offre-passer]').filter(vis).length, cartePlein: q('.of6-carte .vu-plein').length,
        upsells: q('[data-upsell]').filter(vis).filter((e) => !e.closest('[data-upsell-feuille]')).map((e) => [e.getAttribute('data-upsell'), e.hasAttribute('data-upsell-rangee') ? 'rangee' : 'carte', e.getAttribute('data-upsell-cible') || '']),
        ctas: q('[data-vf-plein]').filter(vis).filter((e) => !e.closest('[data-upsell-feuille]')).length,
        // Le dégradé et le liseré de la vitrine : SEULEMENT sous [data-offres-vitrine] (rendu, pas le texte du code).
        vtHors: q('*').filter((e) => !e.closest('[data-offres-vitrine]')).filter((e) => { const st = getComputedStyle(e); return /rgba?\((34, 211, 238|52, 211, 153|45, 212, 191)/.test(st.backgroundImage + st.backgroundColor + st.boxShadow + st.color + st.borderColor); }).map((e) => e.className || e.tagName).slice(0, 5),
        // Un texte d'aide de champ se lit en entier (mesuré dans la police du champ).
        aidesCoupees: q('input[placeholder], textarea[placeholder]').filter(vis).filter((e) => { const st = getComputedStyle(e); const c = document.createElement('canvas').getContext('2d'); c.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; e.__m = [Math.round(c.measureText(e.placeholder).width), e.clientWidth, st.paddingLeft, st.paddingRight, st.width]; return c.measureText(e.placeholder).width > e.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight) + 1; }).map((e) => e.placeholder + ' ' + JSON.stringify(e.__m)),
        offresTete: q('[data-offres]').filter(vis).filter((e) => !e.closest('[data-volet-conv]')).length,
        filtreOffres: (() => { const b = r.querySelector('[data-msg-f="offre"] b'); return b ? b.getAttribute('data-n') : null; })(),
        fond: (() => { const c = r.querySelector('.carte'); return c ? getComputedStyle(c).backgroundColor : null; })(),
        debord: corps ? corps.scrollWidth - corps.clientWidth : null, coupes, pasSu: texte.includes('Offre pas lue'), tirets: q('[data-reste="pas-su"]').length,
      };
    });
    pages[k] = lu;
    await t.pg.screenshot({ path: path.join(SORTIE, `${nom}-${k}.png`) });
    // (1er janv. 2027) « Ton prix » vit dans la conversation de l'offre, derrière « Contre-offre » : sans ces touchers, il n'était plus jamais jugé.
    if (k === 'messages') {
      await clic('[data-msg-f="offre"]');
      for (let n = 0; n < 6 && !(await R(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-offre-contre-ouvrir]'))); n++) await R((i) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-conv-b]')[i]; if (e) e.click(); }, n).then(() => t.pg.waitForTimeout(500));
      await clic('[data-offre-contre-ouvrir][aria-expanded="false"]');
      lu.contre = await R(() => {
        { const a = document.getElementById('vrm-badge').shadowRoot.activeElement; if (a) a.blur(); }   // le contour au repos, jamais l'anneau du clavier
        const r = document.getElementById('vrm-badge').shadowRoot, q = (s) => [...r.querySelectorAll(s)], vis = (e) => { const x = e.getBoundingClientRect(); return x.width > 0 && x.height > 0; };
        return q('[data-offre-contre-prix]').filter(vis).map((e) => { const st = getComputedStyle(e); let p = e.parentElement, bg = 'rgba(0, 0, 0, 0)'; while (p && /rgba\(0, 0, 0, 0\)|transparent/.test(bg = getComputedStyle(p).backgroundColor)) p = p.parentElement || (p.getRootNode() && p.getRootNode().host);
          const g = e.closest('.contre6'); return { groupe: !!(g && g.querySelector('[data-offre-quoi="contre"]')), trait: (/inset/.test(st.boxShadow) && !/0px 0px 0px 0px/.test(st.boxShadow)) || (parseFloat(st.borderTopWidth) >= 1 && !/, 0\)$|transparent/.test(st.borderTopColor)), fondDiff: st.backgroundColor !== bg }; });
      });
      await t.pg.screenshot({ path: path.join(SORTIE, `${nom}-ton-prix.png`) });
    }
  }
  // LA FEUILLE : le chevron d'une rangée verrouillée ouvre LA carte (dégradé, prix, bienfaits), × la ferme.
  let feuille = null;
  if (pages.accueil && pages.accueil.upsells.some((u) => u[1] === 'rangee') && await clic('[data-onglet-b="accueil"]')) {
    await clic('[data-upsell-ouvrir]'); await t.pg.waitForTimeout(400);
    feuille = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const f = r.querySelector('[data-upsell-feuille]'); if (!f) return null; const c = f.querySelector('[data-vf-plein]'); const x = c && c.getBoundingClientRect();
      return { raison: f.getAttribute('data-upsell-feuille'), cta: c ? c.getAttribute('data-offre-passer') : null, degrade: c ? /gradient/.test(getComputedStyle(c).backgroundImage) : false, prix: (f.querySelector('.vt6-n span') || {}).textContent || '', prixEl: f.querySelectorAll('[data-upsell-prix]').length, tete: ((f.querySelector('.vt6-n') || {}).textContent || '').trim(), bienfaits: f.querySelectorAll('.vt6-b li').length, voir: !!f.querySelector('[data-upsell-voir]'), dedans: x ? x.left >= 0 && x.right <= innerWidth && x.bottom <= innerHeight : false }; });
    await t.pg.screenshot({ path: path.join(SORTIE, `${nom}-feuille.png`) });
    await clic('[data-upsell-fermer]'); await t.pg.waitForTimeout(250);
    if (feuille) feuille.fermee = await R(() => !document.getElementById('vrm-badge').shadowRoot.querySelector('[data-upsell-feuille]'));
  }
  await t.ctx.close();
  return { pages, erreurs: t.erreurs, feuille };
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
    dit(!l.aidesCoupees.length, `${tag} ${k} : chaque texte d’aide de champ se lit en entier`, l.aidesCoupees);
    dit(l.upsells.length <= 1, `${tag} ${k} : au plus UNE proposition d’offre au-dessus`, l.upsells);
    dit(!l.vtHors.length, `${tag} ${k} : le dégradé de la vitrine ne vit que sous [data-offres-vitrine]`, l.vtHors);
    dit(!l.capsules.length, `${tag} ${k} : aucune capsule (rayon 12 / 10)`, l.capsules);
    dit(!l.choisisSansDiode.length, `${tag} ${k} : un filtre choisi porte UNE marque (diode, souligné, filet ou texte d’accent), jamais un aplat`, l.choisisSansDiode);
    { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(l.fond || ''); const lum = m ? (+m[1] + +m[2] + +m[3]) / 3 : null; const clair = /-light-/.test(tag + '-');
      dit(lum !== null && (clair ? lum > 200 : lum < 60), `${tag} ${k} : ${clair ? 'clair = vraiment clair' : 'sombre = sombre'} (fond ${l.fond})`, l.fond); }
  }
  // Ventes : « Ton prix » est un vrai champ (filet, fond distinct de la carte), collé à « Contre-offre ».
  const contres = Object.values(pg).flatMap((l) => l.contre || []), choisis = Object.values(pg).flatMap((l) => l.choisis);
  dit(contres.length > 0 && contres.every((c) => c.groupe && c.trait && c.fondDiff), `${tag} : « Ton prix » (ouvert par « Contre-offre ») se lit comme un champ, avec SON geste`, contres);
  dit(choisis.length > 0, `${tag} : au moins un filtre choisi a été jugé`, choisis);
  // La feuille de l'offre au-dessus (ouverte du chevron de la rangée de l'Accueil).
  if (p.feuille !== undefined && plan === 'gratuit' && offre.etat === 'lu' && !(a.republication === 0)) { const f = p.feuille, cible = plan === 'gratuit' ? 'extension' : 'pro';
    dit(f && f.cta === cible && f.degrade && f.bienfaits >= 2 && f.bienfaits <= 3 && f.voir && f.dedans && f.fermee, `${tag} : le chevron ouvre LA carte (${cible}, 2–3 bienfaits, dégradé, « Voir les offres »), × la ferme`, f);
    // Le prix : celui que le SERVEUR écrit, tel quel ; offre fermée (prix pas su) ⇒ aucun prix, ni vide, ni « 0 ».
    const ouverte = sc.body && sc.body.offres && sc.body.offres[cible] && sc.body.offres[cible].ouvert === true;
    if (ouverte) dit(f && f.prixEl === 1 && f.prix === TEXTE_PRIX[cible], `${tag} : la carte dit le prix du serveur (« ${TEXTE_PRIX[cible]} »)`, f && { prix: f.prix, n: f.prixEl });
    else dit(f && f.prixEl === 0 && !/\d/.test(f.tete) && f.tete === NOMS_OFFRE[cible], `${tag} : prix pas su ⇒ la carte se tait (ni vide, ni 0)`, f && { tete: f.tete, n: f.prixEl }); }
  // Messages : « Offres » a UNE source (les offres en attente lues) : le filtre dit leur nombre, aucune carte en tête ne le redit.
  if (pg.messages) { const n = String(new Set((LISTES.offres || []).map((o) => String(o.conv))).size);
    dit(pg.messages.offresTete === 0 && pg.messages.filtreOffres === n, `${tag} messages : « Offres ${n} » une fois, aucune carte en tête qui le redit`, { tete: pg.messages.offresTete, filtre: pg.messages.filtreOffres }); }
  // Ce qui reste : là où ça compte, le nombre du FOND, jamais le plafond quand rien n'est lu.
  const ou = { favoris: 'favori', annonces: 'republication', automatisations: 'favori' };   // Automatismes s'ouvre sur « Messages aux favoris » : c'est son compteur
  for (const [page, action] of Object.entries(ou)) {
    if (!pg[page]) continue;
    const vu = pg[page].quotas.filter((x) => x[0] === action);
    if (plan === 'gratuit') {
      const att = a[action];
      dit(vu.length === 1 && vu[0][1] === (att === null ? 'pas-su' : String(att)), `${tag} ${page} : « ${action} » montre ${att === null ? '—' : att} (le fond)`, vu);
      if (att === null) dit(vu[0] && /—/.test(vu[0][2]) && !/\d+ (republications|messages)/.test(vu[0][2]), `${tag} ${page} : pas lu ⇒ « — », aucun nombre`, vu);
      if (att === 0) dit(vu[0] && /Repart le/.test(vu[0][2]) && pg[page].finPasser.join() === 'extension' && pg[page].upsells.length === 1 && pg[page].upsells[0][1] === 'carte', `${tag} ${page} : à zéro ⇒ LA carte de l’offre au-dessus, le jour où ça repart, « Passer à Extension »`, { vu, fin: pg[page].finPasser });
      if (att > 0) dit(vu[0] && vu[0][2].includes(String(att)) && !vu[0][2].includes(String(SCENARIOS[nomS].body.quotas[action].plafond) + ' '), `${tag} ${page} : « ${vu[0] && vu[0][2]} »`, vu);
    } else dit(vu.length === 0, `${tag} ${page} : aucun compteur (${plan || offre && offre.etat || 'rien'})`, vu);
  }
  // L'Accueil : SON offre, ou « — » une fois ; rien quand aucune offre n'est exigée.
  const acc = pg.accueil;
  if (acc) {
    if (!offre || offre.etat === 'pas-su') dit(acc.offre.join() === 'pas-su' && acc.pasSu, `${tag} accueil : offre pas lue ⇒ « — », dit une fois`, acc);
    else if (offre.etat === 'libre') dit(acc.offre.length === 0 && acc.quotas.length === 0, `${tag} accueil : aucune offre exigée ⇒ rien n’est dit`, acc);
    // (26 déc.) Starter et Pro : l'Accueil ne porte plus de carte d'offre. SON offre est l'étiquette à côté de VRM ; à Starter, « Avec Pro » (quatre
    //    cases, aucun chiffre, chacune ouvre les offres) est LA proposition ; à Pro, aucune.
    else if (plan !== 'gratuit') {
      dit(acc.plan9.length === 1 && acc.plan9[0][0] === plan && acc.plan9[0][1].toLowerCase() === String(NOMS_OFFRE[plan]).toLowerCase() && new Set(Object.values(NOMS_OFFRE)).size === 3 && acc.offre.length === 0, `${tag} accueil : « ${acc.plan9[0] && acc.plan9[0][1]} » (le nom de l’offre ${plan}), une fois`, { p: acc.plan9, o: acc.offre });
      dit(acc.upsells.length === 0 && acc.cartePasser === 0 && !acc.verrous.includes('tout') && acc.avec.join() === (plan === 'pro' ? '' : '4') && !acc.avecChiffre, `${tag} accueil : ${plan === 'pro' ? 'aucune proposition' : 'UNE proposition, « Avec Pro », quatre cases vers les offres, aucun chiffre'}`, { u: acc.upsells, a: acc.avec });
    } else {
      dit(acc.offre.join() === plan && !!NOMS_OFFRE[plan] && acc.nomOffre === NOMS_OFFRE[plan] && new Set(Object.values(NOMS_OFFRE)).size === 3, `${tag} accueil : « ${acc.nomOffre} » (le nom de l’offre ${plan})`, { offre: acc.offre, nom: acc.nomOffre, noms: NOMS_OFFRE });
      if ('comptes' in a) dit(acc.comptes.length === 1 && acc.comptes[0][0] === (a.comptes === null ? 'pas-su' : String(a.comptes)), `${tag} accueil : comptes ${acc.comptes[0] && acc.comptes[0][1]}`, acc.comptes);
      // La carte : une jauge par quota (« 3 restantes sur 5 », barre = ce qui reste), vide à zéro avec le jour, « — » sans barre si pas lu.
      if (plan === 'gratuit') for (const k of ['republication', 'favori', 'offre']) {
        const qq = SCENARIOS[nomS].body.quotas[k], g = acc.carte.find((x) => x[0] === k), att = a[k];
        if (att === null) dit(g && g[1] === 'pas-su' && g[2] === null && /—/.test(g[4]) && !/\d+ restant/.test(g[4]), `${tag} accueil : jauge ${k} pas lue ⇒ « — », aucune barre`, g);
        else { const pct = Math.round(att / qq.plafond * 100);
          dit(g && g[2] === String(pct) && Math.abs(g[3] - pct) <= 2 && g[4].includes(`${att} restant`) && g[4].includes(`sur ${qq.plafond}`), `${tag} accueil : jauge ${k} « ${att} … sur ${qq.plafond} », barre ${pct} %`, g);
          if (att === 0) dit(/Repart le/.test(g[4]), `${tag} accueil : jauge ${k} vide ⇒ le jour où ça repart`, g); }
      }
      const zeroA = a.republication === 0 || a.favori === 0 || a.offre === 0;
      dit(acc.cartePasser === 0 && acc.cartePlein === 0 && acc.upsells.length === (plan === 'pro' ? 0 : 1) && (plan === 'pro' || acc.upsells[0][1] === (zeroA ? 'carte' : 'rangee')), `${tag} accueil : ${plan === 'pro' ? 'aucune proposition' : zeroA ? 'UNE proposition : la carte du quota épuisé' : 'UNE proposition : la rangée vers l’offre au-dessus'}`, { p: acc.cartePasser, u: acc.upsells });
      dit((plan === 'pro' || zeroA) === !acc.verrous.includes('tout'), `${tag} accueil : la rangée « Avec … » ${plan === 'pro' ? 'absente' : zeroA ? 'cède la place à la carte' : 'une rangée'}`, acc.verrous);
    }
    for (const k of Object.keys(pg)) if (k !== 'accueil') dit(!pg[k].pasSu, `${tag} ${k} : « offre pas lue » n’est dit que sur l’Accueil`, k);
  }
  // Les fonctions de Tout VRM : UNE rangée verrouillée, jamais une erreur ni l'ancienne phrase.
  //    (27 déc.) « À relier » est l'onglet fermé d'Achats (un cadenas, il ouvre les offres) ; offre pas lue ⇒ aucun cadenas (jamais une supposition).
  if (pg.achats) dit(pg.achats.verrouAchats === (plan && plan !== 'pro' && offre.etat === 'lu' ? 1 : 0) && pg.achats.kopsVieux === 0 && !pg.achats.verrous.includes('kops'), `${tag} achats : « À relier » ${plan && plan !== 'pro' ? '= UN onglet fermé, vers les offres' : 'sans cadenas'}`, { v: pg.achats.verrouAchats, k: pg.achats.verrous });
  if (pg.achats) dit(pg.achats.comptesAchats === 0, `${tag} achats : le compte de l’onglet est lu, jamais « Aucun compte relié »`, pg.achats.comptesAchats);
  if (pg.annonces) dit(plan && plan !== 'pro' ? pg.annonces.verrous.filter((v) => v === 'filigrane').length === (a.republication === 0 ? 0 : 1) : !pg.annonces.verrous.includes('filigrane'), `${tag} annonces : « N° suivi » ${plan && plan !== 'pro' ? 'verrouillé (une rangée)' : 'sans verrou'}`, pg.annonces.verrous);
}

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  if (process.env.MUTATIONS && process.argv.includes('--prouve')) { prouver(); console.log(`\n${ko ? '❌' : '✅'} ext-offres-panneau (mutations) : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0); }   // MUTATIONS=<motif> : ces mutations seules
  const offres = await partieFond();
  if (process.argv.includes('--fond')) { console.log(`\n${ko ? '❌' : '✅'} ext-offres-panneau (fond) : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0); }
  console.log('— 2. le vrai panneau, chaque offre, chaque onglet');
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const VUES = RAPIDE ? [['dark', 1512, 1000, false]] : [['dark', 1512, 1000, false], ['light', 1512, 1000, false], ['light', 390, 844, true], ['dark', 390, 844, true]];
  const NOMS = process.env.OFFRES ? process.env.OFFRES.split(',') : RAPIDE ? ['gratuit', 'gratuit-zero', 'gratuit-pas-lu', 'extension', 'pas-su'] : Object.keys(SCENARIOS);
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
          const l = s.pages.accueil;
          // (23 déc.) fermé à TOUS, rien à vendre : UNE ligne « bientôt », aucun bouton d'offre, aucune liste.
          if (offre && offre.etat === 'libre') dit(l.site.length === 0, `${tag} leboncoin : aucune offre exigée ⇒ la ligne d’offre ne se montre pas`, l.site);
          else dit(l.site.length === 1 && /Leboncoin et Vestiaire : bientôt/.test(l.site[0][2]) && l.listes === 0 && l.passer.length === 0 && l.ctas === 0 && l.pleins === 0 && (!s.pages.annonces || s.pages.annonces.site.length === 1), `${tag} leboncoin : UNE ligne calme « bientôt », rien à acheter, rien d’autre`, l);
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
    ['« À relier » ouvert hors Tout VRM (sans cadenas)', 'vrm-badge.js', '<button type="button" data-verrou-case="achats" data-offres-ouvrir="pro" data-offres-sujet="achats"', '<button type="button" data-ac9-onglet="relier"', false],
    ['un abonné Pro voit Leboncoin ouvert', 'vrm-badge.js', "if (o && o.etat === 'lu' && o.proprietaire !== true && U.plateformeCachee", "if (false && U.plateformeCachee", false, 'pro'],
    ['« Avec Pro » retiré de l’Accueil à Starter', 'vrm-accueil.js', '<section class="mz-c mz-12 mz-avec" data-mz-avec>', '<section class="mz-c mz-12 mz-avec">', false, 'extension'],
    ['le filtre choisi redevient un aplat', 'vrm-badge.js', '  .vt6-voile .vt6 { margin: 0 !important; }', '  .vt6-voile .vt6 { margin: 0 !important; }\n  .carte :is(#z9, button)[aria-pressed="true"], .carte :is(#z9, button)[aria-selected="true"] { background: #5EC8CF !important; }', false],
    ['site hors offre montré comme ouvert', 'vrm-badge.js', "    if (!e || !['leboncoin', 'vestiaire'].includes(e.plateforme)) return null;", '    return null;', false],
    ['quota à zéro sans la carte d’offre', 'vrm-badge.js', "return upsellCarteHtml(action, { titre: TU('of_0_' + action), petit: quand, attrs: ` data-offre-quota=\"${action}\" data-reste=\"0\" role=\"status\"` }) || ", 'return ', false],
    ['l’étiquette d’état redevient une pilule', 'vrm-ui.js', 'background-color: transparent !important; box-shadow: none !important; border-radius: 0 !important; padding: 0 0 0 12px !important;', 'background-color: transparent !important; box-shadow: none !important; padding: 0 0 0 12px !important;', false],
    ['le plein redevient une capsule', 'vrm-ui.js', 'border-radius: 12px !important; font-weight: 600 !important;', 'border-radius: 999px !important; font-weight: 600 !important;', false],
    ['le filtre choisi perd toute marque', 'vrm-badge.js', '  .vt6-voile .vt6 { margin: 0 !important; }', '  .vt6-voile .vt6 { margin: 0 !important; }\n  .carte :is(#z9, button)[aria-pressed="true"], .carte :is(#z9, button)[aria-selected="true"] { background: none !important; border-color: transparent !important; color: #F4F5F7 !important; }', false],
    ['la jauge compte ce qui est utilisé', 'vrm-badge.js', 'Math.round(n / max * 100)', 'Math.round((max - n) / max * 100)', false],
    ['le filtre « Offres » compte une autre source', 'vrm-badge.js', 'offre: offresConvs6() ? offresConvs6().size : lu ?', 'offre: lu ?', false],
    ['« Ton prix » sans contour (bouton éteint)', 'vrm-badge-css.js', 'background-color: var(--n-fond) !important; box-shadow: inset 0 0 0 1px var(--n-trait) !important; border-radius: 12px !important; color: var(--n-encre) !important; }', 'background-color: transparent !important; box-shadow: none !important; border-radius: 12px !important; color: var(--n-encre) !important; }', false],
    ['texte d’aide trop long à 390', 'vrm-ui.js', "f6_chercher: { fr: 'Article ou acheteur',", "f6_chercher: { fr: 'Chercher un article, un acheteur, un numéro ou une marque',", false],
    ['prix de la carte jamais écrit', 'vrm-badge.js', "return t; };\n  const UPSELL6", "return ''; };\n  const UPSELL6", false],
    ['prix pas su écrit « 0 € »', 'vrm-badge.js', "return t; };\n  const UPSELL6", "return t || '0 €'; };\n  const UPSELL6", false],
    ['l’Accueil nomme une autre offre', 'vrm-badge.js', "const NOM_OFFRE = { gratuit: 'of_gratuit', extension: 'of_extension',", "const NOM_OFFRE = { gratuit: 'of_gratuit', extension: 'of_pro',", false],
    ['deux offres sur un écran', 'vrm-badge.js', "const u = UPSELL6[raison]; if (!u || upsell6Vu) return ''; upsell6Vu = true;", "const u = UPSELL6[raison]; if (!u) return '';", false],
    ['le dégradé de la vitrine hors de son écrin', 'vrm-badge.js', '  .vt6-voile .vt6 { max-width: none !important; }', '  .vt6-voile .vt6 { max-width: none !important; }\n  .carte .vu-plein { background-image: linear-gradient(90deg, #22D3EE, #34D399) !important; }', false],
  ];
  const seules = process.env.MUTATIONS ? new RegExp(process.env.MUTATIONS) : null;
  for (const [nom, fichier, avant, apres, fondSeul, offres] of MUT.filter((m) => !seules || seules.test(m[0]))) {
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-offres-mut-'));
    fs.cpSync(EXT, dossier, { recursive: true });
    const src = fs.readFileSync(path.join(dossier, fichier), 'utf8');
    if (!src.includes(avant)) { dit(false, `mutation « ${nom} » : le texte visé existe`, avant.slice(0, 80)); continue; }
    fs.writeFileSync(path.join(dossier, fichier), src.replace(avant, apres));
    const r = spawnSync(process.execPath, [__filename, ...(fondSeul ? ['--fond'] : [])], { env: Object.assign({}, process.env, { MUTATIONS: '', BANC_EXT: dossier, BANC_RAPIDE: '1', OFFRES: offres || 'gratuit,gratuit-zero,gratuit-pas-lu,extension', BANC_CAPTURES: path.join(dossier, 'cap') }), encoding: 'utf8', timeout: 600000 });
    dit(r.status !== 0, `mutation « ${nom} » ⇒ rouge`, (r.stdout || '').split('\n').filter((l) => /❌|✅ ext/.test(l)).slice(-3).join(' | '));
    fs.rmSync(dossier, { recursive: true, force: true });
  }
}
