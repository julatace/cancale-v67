require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — 5.495 (2 déc., lot achats-kops) : LE CODE DE RETRAIT QUE LA PAGE REÇOIT
//  (node scripts/audit-code-retrait-page.cjs [--src background.js] [--mutation nom | --prouve])
//
//  Julien : « même les codes de retrait, affiche-les » ; « donc l'extension doit capter tout ça ». MESURÉ (lecture seule,
//  `panel_formes_suivi.code`, 14 nov.) : la réponse de `GET /api/v2/transactions/{id}/shipment/parcel_collection_code`
//  que charge la page d'une commande porte `parcel_collection_code.code` (texte) et `parcel_collection_code.image_url`
//  (texte). Jusqu'à la 5.494, seule sa FORME était rangée. On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`) et le vrai
//  bloc d'inject.js qui lit la réponse :
//    C1  la forme mesurée, un ACHAT du compte de l'onglet, canal sûr ⇒ le code (et le QR fourni) rangés dans
//        `panel_colis_relais` sous SON n° de transaction ; le lieu déjà lu dans la conversation reste ; aucune requête ;
//    C2  la transaction n'est pas un achat de ce compte (une vente) ⇒ rien rangé ;
//    C3  canal douteux (inject.js posé par la page) ⇒ rien rangé ;
//    C4  une autre forme (pas d'`image_url`) ⇒ rien rangé, la forme seule ;
//    C5  la relecture de `panel_colis_relais` ratée ⇒ rien écrit (on n'efface pas les codes déjà lus) ;
//    C6  inject.js : un code mal formé n'est pas pris ; un QR qui n'est pas en https n'est pas pris ; jamais un QR sans code.
//  Valeurs INVENTÉES (dépôt public). `--src` : la preuve sur le code d'AVANT (§6.1).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const iS = process.argv.indexOf('--src');
const SRC = iS > 0 ? path.resolve(process.argv[iS + 1]) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const INJ = path.join(path.dirname(SRC), 'inject.js');
let bg = fs.readFileSync(SRC, 'utf8');
const MUTATIONS = {
  canal: ["    if (msg.canal !== 'sur') { noterDiag('code_page_canal_douteux'); return false; }", ''],
  achat: ["    if (!achats.has(String(id))) { noterDiag('code_page_pas_un_achat'); return false; }", ''],
  forme: ["    if (!code || !formeCodeMesuree(forme)) { noterDiag('code_page_sans_code'); return false; }", "    if (!code) { noterDiag('code_page_sans_code'); return false; }"],
  lieu: ["    if (r.depuisPage) { const { depuisPage, ...reste } = r; r = avant ? { ...avant, ...reste } : reste; }", "    if (r.depuisPage) { const { depuisPage, ...reste } = r; r = reste; }"],
  capte: ["      return await noterCodeRetraitPage(uid, id, msg, forme);", '      return false;'],
};
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation', m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌ /.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
const iM = process.argv.indexOf('--mutation');
const MUT = iM > 0 ? process.argv[iM + 1] : '';
if (MUT) {
  const m = MUTATIONS[MUT]; if (!m) { console.log('mutation inconnue : ' + MUT); process.exit(2); }
  const n = bg.split(m[0]).length - 1; if (n !== 1) { console.log(`❌ mutation ${MUT} : ancre trouvée ${n} fois`); process.exit(1); }
  bg = bg.replace(m[0], m[1]); console.log(`(mutation « ${MUT} »)`);
}
const BG = path.join(os.tmpdir(), `vrm-code-page-${process.pid}.js`);
fs.writeFileSync(BG, bg);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det != null ? ' — ' + String(det).slice(0, 300) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const T = fs.readFileSync(INJ, 'utf8');
// La règle de la page (formeSuivi) et le VRAI bloc d'inject.js qui lit le code (5.495) — absent du code d'avant.
const RI = (() => { const i = T.indexOf('// <suivi-regle>'), j = T.indexOf('// </suivi-regle>'); return vm.runInContext(T.slice(i, j) + '\n;({ formeSuivi })', vm.createContext({ console })); })();
const blocCode = (() => {
  const i = T.indexOf("if (quoi === 'code') { const pc"); if (i < 0) return null;
  const j = T.indexOf('msg.qrRetrait = qv; }', i); if (j < 0) return null;
  return vm.runInContext(`(function (quoi, j, msg) { ${T.slice(i, j + 'msg.qrRetrait = qv; }'.length)} return msg; })`, vm.createContext({}));
})();
const UID = '111', TX = '31900000001', AUTRE = '31900000099';
const H = (h) => new Date(Date.now() - h * 3600000).toISOString();
const commande = (tx) => ({ transaction_id: Number(tx), title: 'Achat banc', status: "La livraison n'a pas encore eu lieu - colis déposé en point relais", transaction_user_status: 'needs_action', date: H(30), conversation_id: 900001 });
const reponse = (o = {}) => ({ code: 0, parcel_collection_code: Object.assign({ code: '482913', image_url: 'https://images.exemple.test/qr/482913.png' }, o) });
const msgCode = (tx, j, canal = 'sur') => {
  const m = { from: 'cancale-content', domain: 'www.vinted.fr', kind: 'suivi', quoi: 'code', id: tx, forme: RI.formeSuivi(j), canal };
  return blocCode ? blocCode('code', j, m) : m;
};
const TAB = { tab: { id: 7, url: 'https://www.vinted.fr/transaction/1' }, url: 'https://www.vinted.fr/transaction/1' };
const base = () => ({ [`harvest_${UID}_orders_purchased`]: { type: 'orders_purchased', payload: { my_orders: [commande(TX)] } },
  panel_colis_relais: { [TX]: { tx: TX, lieu: 'TABAC BANC, 1 RUE DEMO, 99002 VILLEDEMO', code: '', titre: 'Achat banc', conv: '900001', at: H(2) } } });
const rel = (l) => (l.panel_colis_relais || {})[TX] || null;
(async () => {
  try {
    console.log('── C6. inject.js lit le code et le QR fourni');
    dit(typeof blocCode === 'function', 'le bloc qui lit `parcel_collection_code` existe dans inject.js');
    if (blocCode) {
      const m1 = blocCode('code', reponse(), {});
      dit(m1.codeRetrait === '482913' && m1.qrRetrait === 'https://images.exemple.test/qr/482913.png', 'code et QR (https) pris', JSON.stringify(m1));
      const m2 = blocCode('code', reponse({ code: '48 29<b>' }), {});
      dit(!m2.codeRetrait && !m2.qrRetrait, 'un code mal formé n’est pas pris, ni son QR', JSON.stringify(m2));
      const m3 = blocCode('code', reponse({ image_url: 'http://images.exemple.test/qr.png' }), {});
      dit(m3.codeRetrait === '482913' && !m3.qrRetrait, 'un QR qui n’est pas en https n’est pas pris', JSON.stringify(m3));
      const m4 = blocCode('journey', reponse(), {});
      dit(!m4.codeRetrait, 'une autre réponse que le code n’est pas lue', JSON.stringify(m4));
    }
    console.log('\n── C1. Forme mesurée, achat de CE compte, canal sûr');
    await essaie('C1', async () => {
      const l = base(); const f = faireFond({ src: BG, lignes: l });
      await f.envoyer(msgCode(TX, reponse()), TAB); await pause(300);
      const r = rel(l);
      dit(!!r && r.code === '482913', 'le code est rangé sous SON n° de transaction', JSON.stringify(r));
      dit(!!r && r.qr === 'https://images.exemple.test/qr/482913.png', 'le QR fourni est rangé', r && r.qr);
      dit(!!r && /TABAC BANC/.test(r.lieu || '') && r.conv === '900001', 'le lieu et la conversation déjà lus restent', JSON.stringify(r));
      dit(f.j.vinted.length === 0, 'aucune requête Vinted (la page a reçu la réponse)', f.j.vinted.length);
      const fo = (l.panel_formes_suivi || {}).code; dit(!!fo && fo.etat === 'reconnue', 'la forme est rangée « reconnue »', JSON.stringify(fo && fo.etat));
    });
    console.log('\n── C2. Une transaction qui n’est pas un achat de ce compte');
    await essaie('C2', async () => {
      const l = base(); const f = faireFond({ src: BG, lignes: l });
      await f.envoyer(msgCode(AUTRE, reponse()), TAB); await pause(300);
      dit(!(l.panel_colis_relais || {})[AUTRE] && rel(l).code === '', 'rien rangé', JSON.stringify(l.panel_colis_relais));
    });
    console.log('\n── C3. Canal douteux');
    await essaie('C3', async () => {
      const l = base(); const f = faireFond({ src: BG, lignes: l });
      await f.envoyer(msgCode(TX, reponse(), 'douteux'), TAB); await pause(300);
      dit(rel(l).code === '', 'rien rangé', JSON.stringify(rel(l)));
    });
    console.log('\n── C4. Une autre forme');
    await essaie('C4', async () => {
      const l = base(); const f = faireFond({ src: BG, lignes: l });
      const j = { code: 0, parcel_collection_code: { code: '482913' } };
      await f.envoyer(msgCode(TX, j), TAB); await pause(300);
      dit(rel(l).code === '', 'rien rangé (forme non mesurée)', JSON.stringify(rel(l)));
    });
    console.log('\n── C5. Lecture de panel_colis_relais ratée');
    await essaie('C5', async () => {
      const l = base(); const f = faireFond({ src: BG, lignes: l, lectureKO: (u) => /panel_colis_relais/.test(u) });
      await f.envoyer(msgCode(TX, reponse()), TAB); await pause(300);
      dit(rel(l).code === '' && /TABAC/.test(rel(l).lieu), 'rien écrit, rien effacé', JSON.stringify(rel(l)));
    });
  } finally {
    try { fs.unlinkSync(BG); } catch (_) {}
    console.log(`\n${ko ? '❌' : '✅'} audit-code-retrait-page : ${ok} vert(s), ${ko} rouge(s)`);
    process.exit(ko ? 1 : 0);
  }
})();
