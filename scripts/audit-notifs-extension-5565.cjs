#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REVUE DES NOTIFICATIONS ET PASTILLES DE L'EXTENSION, 7 DÉC. (5.565)
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs, notifications de Chrome comptées) et, pour l'île
//  « VRM a capté », les vraies fonctions de `vrm-badge.js` avec le vrai `vrm-ui.js` (dictionnaire en 5 langues).
//   N1  Une contre-offre automatique refusée par la garde du prix (palier à 55 €, annonce à 100 €, seuil 40 %) : six
//       passages du moteur ⇒ UNE notification « Offre bloquée », pas trois ; l'offre est close (plus « prévue »), à lui.
//   N2  La garde appelée directement trois fois pour la même écriture ⇒ une notification ; une AUTRE annonce ⇒ la sienne.
//   N3  « Offre bloquée » et « Agent VRM arrêté » : dans la langue du navigateur (de), au nom du compte (login) et de
//       l'article (N°), sans un mot de français ; deux comptes arrêtés ⇒ deux textes différents.
//   N4  Un toucher sur ces notifications ouvre le panneau (`?vrm=panneau`) ; avant, rien.
//   N5  L'île « VRM a capté » (titre, noms, accords, nombres, « Voir ») dans la langue du navigateur ; le français inchangé.
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge) ; `AUDIT_EXT=<dossier>` vrm-badge.js et
//  vrm-ui.js d'un autre arbre. `--prouve` : mutations ⇒ rouge. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), os = require('os');
const { execFileSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const BG = process.env.AUDIT_BG || path.join(RACINE, 'vinted-sync-extension', 'background.js');
const EXT = process.env.AUDIT_EXT || path.dirname(BG);

// ── Les mutations (réaffaiblir la règle ⇒ rouge) ──
const MUTATIONS = [
  ['N2 registre « déjà dit » ignoré', 'background.js', 'if (m[cle]) return true;', 'if (false) return true;'],
  ['N1 offre refusée par la garde remise « prévue »', 'background.js', "if (rc && rc.code === 'garde-prix') {", 'if (false) {'],
  ['N3 notification de l’agent sans le compte', 'background.js', "title: tFond(titre, { qui: qui || 'Vinted' }, l)", "title: tFond(titre, { qui: 'Vinted' }, l)"],
  ['N3 langue du navigateur ignorée', 'background.js', 'const m = NOTIF_FOND[cle]; const lg = l || langueFond();', "const m = NOTIF_FOND[cle]; const lg = 'fr';"],
  ['N4 clic sans effet', 'background.js', "if (/^vrm-(?:(garde|agent|ra)-|sansmini$)/.test(s)) {", 'if (false) {'],
  ['N5 nombres en fr-FR', 'vrm-badge.js', "return Number(n).toLocaleString(LOC_CAPTE[l] || 'fr-FR');", "return Number(n).toLocaleString('fr-FR');"],
  ['N5 titre en dur', 'vrm-badge.js', "const titre = TU(l.relie ? 'cp_t_relie'", "const titre = (l.relie ? 'Compte relié'"],
];
if (process.argv.includes('--prouve')) {
  let rates = 0;
  for (const [nom, f, a, b] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'notifs-5565-'));
    for (const x of ['background.js', 'vrm-badge.js', 'vrm-ui.js', 'vrm-mots.js']) fs.copyFileSync(path.join(RACINE, 'vinted-sync-extension', x), path.join(tmp, x));
    const s = fs.readFileSync(path.join(tmp, f), 'utf8');
    if (!s.includes(a)) { console.log(`❌ mutation « ${nom} » : motif introuvable`); rates++; continue; }
    fs.writeFileSync(path.join(tmp, f), s.split(a).join(b));
    let rouge = false;
    try { execFileSync(process.execPath, [__filename], { stdio: 'pipe', timeout: 300000, env: { ...process.env, AUDIT_BG: path.join(tmp, 'background.js'), AUDIT_EXT: tmp } }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) non détectée(s)` : `\n✅ ${MUTATIONS.length}/${MUTATIONS.length} mutations détectées`);
  process.exit(rates ? 1 : 0);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(-700) : '')); } };
const essai = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' — a levé', e && (e.stack || e.message)); } };
const FRANCAIS = /bloquée|arrêté|Rien n’est parti|rien n’est parti|Regarde le panneau|freiné|Rallume|au lieu de|sous le prix actuel/;
const UID = '111', ITEM = '4455667788', ACC = { vinted_user_id: UID, login: 'shop_un', domain: 'www.vinted.fr', access_token: 'jeton' };

// Un fond où la garde a tout ce qu'il lui faut : seuil 40 %, plancher = prix mini 55 €, annonce à 100 €, login, N°.
function fond(langue) {
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC, { vinted_user_id: '222', login: 'shop_deux', domain: 'www.vinted.fr', access_token: 'jeton' }], notifications: true, langue });
  const c = f.ctx;
  c.seuilGardePrix = async () => 40;
  c.plancherPourGarde = async () => ({ c: 5500, de: 'mini' });
  c.prixAnnonceVintedC = async () => 10000;
  c.loginDe = async (u) => ({ 111: 'shop_un', 222: 'shop_deux' })[String(u)] || '';
  c.donneesInfosPage = async () => ({ fiches: { [ITEM]: { numero: '42' } }, parId: { [ITEM]: { id: ITEM, title: 'Baskets banc', price: { amount: '100.0' } } } });
  c.noterJournal = async () => {};
  return f;
}
const notifsGarde = (f) => (f.j.notifs || []).filter((n) => /^vrm-garde-/.test(n.id));

(async () => {
  console.log('N1. Le moteur des offres : une contre-offre que la garde refuse, six passages');
  await essai('N1', async () => {
    const f = fond('fr'); const c = f.ctx;
    const o = { oid: 'o1', tx: '900001', item: ITEM, conv: '900001', prix: 40, acheteur: '9001', nArticles: 1 }   // (23 déc.) l'acheteur est un n° de membre (5.781 : la liste d'exclusion se juge sur lui);
    const notes = { gardes: 0, interface: 0 };
    c.offreAutoReglages = async () => ({ actif: false, paliers: { actif: true, delais: { min: 3, max: 20 }, msgFinale: [], msgContre: [], messages: [], msgAccepte: [] }, mins: { [ITEM]: 55 }, refuses: {}, achats: {},
      // (14 déc.) la contre-offre automatique passe aussi la garde « vendue ailleurs » (audit-moteur-offres-gardes A) : une garde complète et fraîche qui ne nomme pas l'annonce.
      garde: { v: 1, at: Date.now(), complet: true, items: [] } });
    c.precieuxBloque = async () => false; c.garde = async () => null; c.lireFreinRepub = async () => null; c.facteurPrudence = async () => 1;
    c.offresEnAttente = async () => [Object.assign({}, o)];
    c.palierContreOffre = () => ({ prix: 55, i: 0, tours: 3, plancher: 55, finale: false, raisons: [] });
    c.noteDecisionAuto = async () => ({ decision: 'ok', note: { etoiles: 5, n: 10 } });
    c.relireOffre = async () => ({ etat: 'attend' }); c.secuGeste = async () => null;
    c.prolongerVerrouStock = async () => true;
    c.interfaceVinted = async () => { notes.interface++; return { ok: true }; };
    const g0 = c.gardePrixEcriture; c.gardePrixEcriture = async (x) => { notes.gardes++; return g0(x); };
    // L'offre a déjà été vue : prévue, son heure passée (comme au passage suivant du moteur).
    await c.chrome.storage.local.set({ vrmOffresPrevues: { o1: { at: Date.now() - 60000, uid: UID, quoi: 'contre' } } });
    // Six passages ; entre deux, le temps passe : une offre « prévue » (même replanifiée 3 à 20 min plus tard) est due.
    for (let k = 0; k < 6; k++) {
      await c.autoAccepterOffresUnPassage(UID, 'verrou');
      const pv = f.store.vrmOffresPrevues || {};
      if (pv.o1) await c.chrome.storage.local.set({ vrmOffresPrevues: Object.assign({}, pv, { o1: Object.assign({}, pv.o1, { at: Date.now() - 60000 }) }) });
    }
    const st = f.store;
    dit(notes.interface === 0, 'N1 rien n’est parti chez Vinted (la garde a refusé)', JSON.stringify(notes));
    dit(notifsGarde(f).length === 1, `N1 six passages du moteur ⇒ UNE notification « Offre bloquée » (vu : ${notifsGarde(f).length})`, JSON.stringify(f.j.notifs));
    dit(notes.gardes === 1, `N1 l’offre refusée n’est pas rejouée au passage suivant (garde appelée ${notes.gardes} fois)`, JSON.stringify(notes));
    dit(!(st.vrmOffresPrevues || {}).o1 && !!(st.vrmOffresFaites || {}).o1, 'N1 l’offre est close (à lui), plus « prévue »', JSON.stringify({ pv: st.vrmOffresPrevues, faites: st.vrmOffresFaites }));
  });

  console.log('N2. La garde : la même écriture refusée trois fois');
  await essai('N2', async () => {
    const f = fond('fr'); const c = f.ctx;
    const r = [];
    for (let k = 0; k < 3; k++) r.push(await c.gardePrixEcriture({ sorte: 'offre', site: 'vinted', uid: UID, id: ITEM, prixC: 5500, actuelC: 10000, mode: 'auto' }));
    dit(r.every((x) => x && x.ok === false && x.code === 'garde-prix'), 'N2 chaque essai reste refusé (rien ne part)', JSON.stringify(r.map((x) => x && x.code)));
    dit(notifsGarde(f).length === 1, `N2 la même écriture ⇒ une notification (vu : ${notifsGarde(f).length})`, JSON.stringify(f.j.notifs));
    await c.gardePrixEcriture({ sorte: 'offre', site: 'vinted', uid: UID, id: '4455667799', prixC: 5500, actuelC: 10000, mode: 'auto' });
    dit(notifsGarde(f).length === 2, 'N2 une autre annonce ⇒ sa propre notification', JSON.stringify(f.j.notifs));
    const n = notifsGarde(f)[0] || {};
    dit(/Offre bloquée · Vinted · shop_un/.test(n.titre) && /N° 42/.test(n.message) && /Rien n’est parti/.test(n.message) && /prix mini|Garde du prix/.test(n.message), 'N2 en français : le compte, le N°, « rien n’est parti » et le réglage à changer', JSON.stringify(n));
  });

  console.log('N3. Dans la langue du navigateur (de), au nom du compte');
  await essai('N3', async () => {
    const f = fond('de'); const c = f.ctx;
    await c.gardePrixEcriture({ sorte: 'offre', site: 'vinted', uid: UID, id: ITEM, prixC: 5500, actuelC: 10000, mode: 'auto' });
    const g = notifsGarde(f)[0] || {};
    dit(!!g.id && !FRANCAIS.test(g.titre + ' ' + g.message) && /Angebot blockiert/.test(g.titre) && /shop_un/.test(g.titre) && /Nr\. 42/.test(g.message), '« Offre bloquée » en allemand, avec le compte et le N°, aucun mot français', JSON.stringify(g));
    await c.agentArreter('111', 'pause'); await c.agentArreter('222', 'robot');
    const a = (f.j.notifs || []).filter((n) => /^vrm-agent-/.test(n.id));
    dit(a.length === 2 && a[0].titre !== a[1].titre && /shop_un/.test(a[0].titre) && /shop_deux/.test(a[1].titre), 'deux comptes arrêtés ⇒ deux notifications qui disent lequel', JSON.stringify(a));
    dit(a.length === 2 && a.every((n) => !FRANCAIS.test(n.titre + ' ' + n.message) && /VRM-Agent gestoppt/.test(n.titre)), '« Agent VRM arrêté » en allemand, aucun mot français', JSON.stringify(a));
    dit(a.length === 2 && a[0].message !== a[1].message, 'la raison (ralentir / vérification) est dite', JSON.stringify(a.map((n) => n.message)));
  });

  console.log('N4. Un toucher sur la notification');
  await essai('N4', async () => {
    for (const id of ['vrm-garde-vinted-4455667788', 'vrm-agent-111']) {
      // ⚠️ 29 déc. (Julien : « quand je mets l'extension, ça ouvre directement une nouvelle page Vinted… enlève ça ») : le panneau
      //   s'ouvre SUR PLACE dans un onglet du site ouvert qui répond (message `panneauConnexion`) ; jamais un onglet créé ni rechargé.
      const f = fond('fr'), msgs = [];
      f.ctx.chrome.tabs.query = async () => [{ id: 7, url: 'https://www.vinted.fr/catalog', status: 'complete', active: false, windowId: 1 }];
      f.ctx.chrome.tabs.get = async (t) => ({ id: t, url: 'https://www.vinted.fr/catalog', status: 'complete', windowId: 1 });
      f.ctx.chrome.tabs.sendMessage = (t, m, cb) => { msgs.push({ t, a: m && m.action }); if (typeof cb === 'function') cb({ ok: true }); };
      f.j.clicNotif(id);
      await new Promise((r) => setTimeout(r, 2800));
      const vers = [...(f.j.navigations || []).map((x) => x.url), ...(f.j.ongletsCrees || []).map((x) => x.url)];
      dit(!vers.length && msgs.some((x) => x.t === 7 && x.a === 'panneauConnexion'), `N4 ${id.replace(/-\d+$/, '')} ⇒ le panneau s’ouvre sur place (aucun onglet créé ni rechargé)`, JSON.stringify({ vers, msgs }));
    }
  });

  console.log('N5. L’île « VRM a capté » (vrm-badge.js) dans la langue du navigateur');
  await essai('N5', () => {
    const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
    const i0 = BADGE.indexOf('  const CAPTE_NOMS'), i1 = BADGE.indexOf('  const INTERACTIF');
    const j0 = BADGE.indexOf('  function dessinerCapte('), j1 = BADGE.indexOf('  function demanderCapte(');
    if (i0 < 0 || i1 < i0 || j0 < 0 || j1 < j0) throw new Error('blocs de l’île introuvables');
    const rendre = (langue, lot, vend) => {
      const c = { chrome: { i18n: { getUILanguage: () => langue }, storage: { local: { get: (k, cb) => cb && cb({}) }, onChanged: { addListener() {} } }, runtime: {} }, navigator: { language: langue }, console, URL };
      c.globalThis = c; vm.createContext(c);
      vm.runInContext(fs.readFileSync(path.join(EXT, 'vrm-mots.js'), 'utf8'), c);
      if (vend && c.VRM_MOTS && c.VRM_MOTS.poser) { try { c.VRM_MOTS.poser(vend); } catch (_) {} }
      vm.runInContext(fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8'), c);
      const attrs = {};
      c.__el = { setAttribute: (k, v) => { attrs[k] = String(v); }, removeAttribute: (k) => { delete attrs[k]; }, querySelector: () => null };
      const code = 'const U = globalThis.VRM_UI; const TU = (k, v) => U.T(k, v); const esc = U.esc; const ORIGINE_ICI = "https://www.vinted.fr"; const capteEl = globalThis.__el; const poserHtml = (el, h) => { globalThis.__html = h; }; let capteVoir = "";\n'
        + BADGE.slice(i0, i1) + '\n' + BADGE.slice(j0, j1) + '\nglobalThis.__r = { ph: phrasesCapte(globalThis.__lot), dessine: dessinerCapte(globalThis.__lot) };';
      c.__lot = lot;
      vm.runInContext(code, c);
      return { ph: c.__r.ph, aria: attrs['aria-label'] || '' };
    };
    const LOT = { lot: 'l1', nom: 'shop_banc', n: { ventes: 2, bordereaux: 1, codes: 1, offres: 3, annonces: 1234 }, voir: 'https://www.vinted.fr/vrm' };
    const fr = rendre('fr', LOT);
    dit(fr.ph && fr.ph.titre === 'VRM a capté' && fr.ph.ligne === '2 nouvelles ventes · 1 bordereau · 1 code de retrait · 3 offres reçues · 1 234 nouvelles annonces'.replace(/ (?=234)/, ' '), 'N5 français inchangé', JSON.stringify(fr.ph));
    const frR = rendre('fr', { lot: 'l2', relie: true, n: { ventes: 3, annonces: 14 } });
    dit(frR.ph && frR.ph.titre === 'Compte relié' && frR.ph.ligne === '3 ventes · 14 annonces lues', 'N5 français relié inchangé (« 3 ventes · 14 annonces lues »)', JSON.stringify(frR.ph));
    for (const [lg, titre, mot, nb, lu, voir] of [['de', 'VRM hat erfasst', 'neue Verkäufe', '1.234', 'Anzeigen gelesen', 'Ansehen'], ['en', 'VRM picked up', 'new sales', '1,234', 'listings read', 'View'], ['es', 'VRM ha captado', 'ventas nuevas', '1234', 'anuncios leídos', 'Ver'], ['it', 'VRM ha rilevato', 'nuove vendite', '1234', 'annunci letti', 'Vedi']]) {
      const r = rendre(lg, LOT), rr = rendre(lg, { lot: 'l2', relie: true, n: { ventes: 3, annonces: 14 } });
      const tout = [r.ph && r.ph.titre, r.ph && r.ph.ligne, rr.ph && rr.ph.titre, rr.ph && rr.ph.ligne, r.aria].join(' | ');   // les TEXTES vus (pas les codes `s`)
      dit(r.ph && r.ph.titre === titre && r.ph.ligne.includes('2 ' + mot) && r.ph.ligne.includes(nb) && rr.ph && rr.ph.ligne.endsWith('14 ' + lu) && r.aria.endsWith(' — ' + voir)
        && !/capté|nouvelles|bordereau|reçues|lues|Compte relié|— Voir/.test(tout), `N5 ${lg} : titre, noms, accord, nombres et « ${voir} » traduits`, tout);
    }
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-notifs-extension-5565 : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
