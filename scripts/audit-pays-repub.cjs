// ════════════════════════════════════════════════════════════════════════════
//  PAYS EN EUROS + REPUBLICATION À 30 PAR JOUR (23 déc., décisions de Julien : « Oui, pays en euros », « 30 par défaut »)
//  Le VRAI background.js EXÉCUTÉ (scripts/_fond-vm.cjs) :
//   P1 un onglet vinted.be (et .si, .lv, .ee) est reconnu : pays pris, compte de l'onglet (cookie de vinted.be), filtre
//      d'onglet `ongletEstVinted` vrai ;
//   P2 vinted.pl (et .co.uk, .cz) : rien ne s'y lit (`ongletEstVinted` faux, compte jamais pris) et la fenêtre le DIT
//      (message `paysOnglet` ⇒ pris: false, la monnaie) ;
//   P3 une seule liste : `scripts/pays-vinted.cjs --verifie` vert (manifeste, filtres, Orion, app) ;
//   R1 sans réglage : 29 republications du jour ⇒ la 30ᵉ passe ; 30 ⇒ la 31ᵉ refusée (« 30 … republiés ») ;
//   R2 SA cadence à 50 : 30 ⇒ la 31ᵉ passe ; 50 ⇒ refusée ;
//   R3 le réglage : monter à 50 sans confirmation ⇒ « confirmation » (repub: true), rien d'écrit ; avec ⇒ posé ; un nombre
//      déjà posé (45) n'est jamais changé par une demande qui ne le porte pas, et le garder ne redemande rien ;
//   R4 la règle de départ des programmations : 30 par défaut, SON plafond sinon.
//  `--src <ancien background.js>` : la preuve sur le code d'avant (doit être rouge). `--mutation` : chaque garde affaiblie
//  sur une COPIE doit rendre le contrôle rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const UID = '4242', UID_BE = '5151';

async function juger(src) {
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const monter = (o = {}) => faireFond({ src, connecte: UID, onglets: o.onglets || [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], store: o.store || {} });
  let f;
  try { f = monter(); } catch (e) { return ['montage : ' + String(e && e.message || e)]; }
  const C = f.ctx;
  const lex = (n) => { try { return vm.runInContext(n, f.ctx); } catch (_) { return undefined; } };   // une `const` du fichier
  const ongletEstVinted = lex('ongletEstVinted');
  // P1 / P2 — reconnaissance des pays.
  try {
    for (const p of ['be', 'hr', 'gr', 'es', 'fr']) {
      const r = C.paysVintedDe(`https://www.vinted.${p}/items/1`);
      ok(r && r.pris === true && r.pays === p, `P1 vinted.${p} pas reconnu (${JSON.stringify(r)})`);
      ok(ongletEstVinted({ id: 3, url: `https://www.vinted.${p}/member/1` }) === true, `P1 onglet vinted.${p} pas pris pour un onglet Vinted`);
    }
    // Train ext 16 : vinted.si/.lv/.ee RETIRÉS (ni site joint ni source officielle de Vinted) ⇒ jamais « pris ».
    for (const p of ['si', 'lv', 'ee']) {
      const r = C.paysVintedDe(`https://www.vinted.${p}/items/1`);
      ok(!(r && r.pris === true), `P1 vinted.${p} pris alors qu'il n'est pas prouvé (${JSON.stringify(r)})`);
    }
    for (const [p, mo] of [['pl', 'PLN'], ['co.uk', 'GBP'], ['cz', 'CZK'], ['se', 'SEK']]) {
      const r = C.paysVintedDe(`https://www.vinted.${p}/`);
      ok(r && r.pris === false && r.monnaie === mo, `P2 vinted.${p} pas dit hors euro (${JSON.stringify(r)})`);
      ok(ongletEstVinted({ id: 3, url: `https://www.vinted.${p}/` }) === false, `P2 onglet vinted.${p} lu comme un onglet Vinted`);
    }
    ok(C.paysVintedDe('https://evil-vinted.pl.example.com/') === null && C.paysVintedDe('https://vinted.be.example.com/') === null, 'P2 un faux hôte pris pour Vinted');
  } catch (e) { pb.push('P1/P2 : ' + String(e && e.message || e)); }
  // P1 — le compte de l'onglet vinted.be (identité = l'uid de SON cookie, jamais le domaine seul).
  try {
    const g = faireFond({ src, connecte: UID, onglets: [{ id: 9, url: 'https://www.vinted.be/', status: 'complete' }] });
    const cookies = { 'www.vinted.be': UID_BE, 'www.vinted.fr': UID };
    g.ctx.activeAccountId = async (d) => cookies[d] || null;   // le compte de SON cookie, par domaine
    const u = await g.ctx.compteConnecte('www.vinted.fr');
    ok(String(u) === UID_BE, `P1 seul vinted.be ouvert : le compte n'est pas celui de son cookie (${u})`);
    const h = faireFond({ src, connecte: UID, onglets: [{ id: 9, url: 'https://www.vinted.pl/', status: 'complete' }] });
    h.ctx.activeAccountId = async (d) => ({ 'www.vinted.pl': '999', 'www.vinted.fr': UID })[d] || null;
    ok(String(await h.ctx.compteConnecte('www.vinted.fr')) !== '999', 'P2 un onglet vinted.pl donne son compte');
  } catch (e) { pb.push('P1 compte : ' + String(e && e.message || e)); }
  // P2 — la fenêtre de l'icône.
  try {
    const snd = { id: 'ext-banc', url: 'chrome-extension://ext-banc/popup.html' };
    const r = await f.envoyer({ from: 'cancale-popup', action: 'paysOnglet', url: 'https://www.vinted.pl/catalog' }, snd);
    ok(r && r.ok && r.pris === false && r.pays === 'pl' && r.monnaie === 'PLN', `P2 la fenêtre ne dit pas vinted.pl hors euro (${JSON.stringify(r)})`);
    const r2 = await f.envoyer({ from: 'cancale-popup', action: 'paysOnglet', url: 'https://www.vinted.be/' }, snd);
    ok(r2 && r2.ok && r2.pris === true, `P2 la fenêtre dit vinted.be hors euro (${JSON.stringify(r2)})`);
  } catch (e) { pb.push('P2 fenêtre : ' + String(e && e.message || e)); }
  // R1 / R2 — le plafond du jour.
  const jour = async (n, cadence) => {
    const t = Date.now();
    const store = { vrmRepubJour: { [UID]: Array.from({ length: n }, (_, i) => t - 1000 * (i + 1)) } };
    if (cadence !== undefined) store.vrmCadenceLue = { at: t, v: cadence };
    const g = monter({ store });
    return g.ctx.gardeJourRepub(UID);
  };
  try {
    ok(await jour(29) === null, 'R1 sans réglage : 29 republiées, la 30ᵉ refusée');
    const r30 = await jour(30);
    ok(r30 && r30.code === 'quota-jour' && /^30 /.test(String(r30.raison || '')), `R1 sans réglage : la 31ᵉ n'est pas refusée à 30 (${JSON.stringify(r30)})`);
    ok(await jour(30, { v: 1, comptes: { [UID]: { repubJour: 50 } } }) === null, 'R2 SA cadence à 50 : la 31ᵉ refusée');
    const r50 = await jour(50, { v: 1, comptes: { [UID]: { repubJour: 50 } } });
    ok(r50 && r50.code === 'quota-jour', 'R2 SA cadence à 50 : la 51ᵉ passe');
    ok(await jour(30, { v: 1, comptes: { [UID]: { repubJour: 80 } } }) !== null, 'R2 une cadence hors bornes (80) relève le plafond');
    ok(await jour(30, { v: 1, comptes: { '9999': { repubJour: 50 } } }) !== null, 'R2 la cadence d’un AUTRE compte relève celui-ci');
    // La cadence pas lue (panne) ⇒ 30, jamais plus ; une valeur hors bornes qui arriverait quand même ⇒ 30.
    const g = monter(); g.ctx.cadenceCompte = async () => { throw new Error('panne'); };
    ok(await g.ctx.plafondRepubJour(UID) === 30, 'R2 cadence pas lue : le plafond n’est pas 30');
    g.ctx.cadenceCompte = async () => ({ repubJour: 80 });
    ok(await g.ctx.plafondRepubJour(UID) === 30, 'R2 une cadence à 80 passe les bornes');
  } catch (e) { pb.push('R1/R2 : ' + String(e && e.stack || e)); }
  // R3 — le réglage.
  try {
    const N = C.reglageAutoNormalise;
    const a = N('vinted_cadence', { uid: UID, repubJour: 50 }, null, false, 1);
    ok(a && a.ok === false && a.code === 'confirmation' && a.repub === true, `R3 monter à 50 sans confirmation passe (${JSON.stringify(a)})`);
    const b = N('vinted_cadence', { uid: UID, repubJour: 50 }, null, true, 1);
    ok(b && b.ok && b.valeur.comptes[UID].repubJour === 50, 'R3 monter à 50 confirmé : pas posé');
    ok(N('vinted_cadence', { uid: UID, repubJour: 51 }, null, true, 1).ok === false, 'R3 51 accepté');
    const deja = { v: 1, comptes: { [UID]: { repubJour: 45, actionsHeure: 50, at: 1 } } };
    const c = N('vinted_cadence', { uid: UID, actionsHeure: 40 }, deja, false, 2);
    ok(c && c.ok && c.valeur.comptes[UID].repubJour === 45, `R3 un nombre déjà posé (45) changé par une demande qui ne le porte pas (${JSON.stringify(c)})`);
    const d = N('vinted_cadence', { uid: UID, repubJour: 45, actionsHeure: 40 }, deja, false, 2);
    ok(d && d.ok, 'R3 garder SON 45 redemande une confirmation');
    ok(C.cadenceDe(null, UID).repubJour === 30, 'R3 le défaut n’est pas 30');
  } catch (e) { pb.push('R3 : ' + String(e && e.stack || e)); }
  // R4 — la règle des programmations.
  try {
    const G = lex('GARDES_APP');
    const cd = G && G.conditionsDepart;
    if (typeof cd !== 'function') pb.push('R4 conditionsDepart absente');
    else {
      const base = { prog: { uid: UID, action: 'recreer', ids: ['1'] }, ext: { present: true, capOk: true, uidOnglet: UID, repub: { onglet: true, frein: null } }, jauge: { n: 0, pourApp: 50 }, occupe: false };
      ok(cd({ ...base, jour: 29 }).ok === true, 'R4 29 + 1 refusé par défaut');
      ok(cd({ ...base, jour: 30 }).manques.some((m) => m.cle === 'jour'), 'R4 30 + 1 accepté par défaut');
      ok(cd({ ...base, jour: 30, plafondJour: 50 }).ok === true, 'R4 SON plafond 50 ignoré');
    }
  } catch (e) { pb.push('R4 : ' + String(e && e.message || e)); }
  return pb;
}

(async () => {
  const src = cheminSource();
  let pb = await juger(src);
  if (!process.argv.includes('--src')) {
    try { execFileSync(process.execPath, [path.join(__dirname, 'pays-vinted.cjs'), '--verifie'], { stdio: 'pipe' }); }
    catch (e) { pb.push('P3 une copie de la liste des pays diffère : ' + String(e.stderr || e.message).split('\n')[0]); }
  }
  if (process.argv.includes('--mutation')) {
    const bg = fs.readFileSync(src, 'utf8');
    const M = [
      ['30 → 50 par défaut', (s) => s.replace('const REPUB_PAR_JOUR = 30;', 'const REPUB_PAR_JOUR = 50;')],
      ['défaut de la cadence à 50', (s) => s.replace('pauseMin: 20, pauseMax: 60, repubJour: 30 };', 'pauseMin: 20, pauseMax: 60, repubJour: 50 };')],
      ['plafond du compte ignoré', (s) => s.replace('const plafond = await plafondRepubJour(uid);', 'const plafond = REPUB_PAR_JOUR;')],
      ['bornes de la cadence lâchées', (s) => s.replace('v >= 1 && v <= REPUB_PAR_JOUR_MAX ? v : REPUB_PAR_JOUR;', 'v >= 1 ? v : REPUB_PAR_JOUR;')],
      ['hausse sans confirmation', (s) => s.replace("|| (c.parJour != null && c.parJour > 200) || repubPlus;", '|| (c.parJour != null && c.parJour > 200);')],
      ['réglage posé oublié', (s) => s.replace('if (c.repubJour == null && repAvant != null) c.repubJour = repAvant;', '')],
      ['vinted.hr retiré', (s) => s.replace("'gr', 'hr'];", "'gr'];")],
      ['vinted.si remis sans preuve', (s) => s.replace("'gr', 'hr'];", "'gr', 'hr', 'si'];")],
      ['pl dans les filtres', (s) => s.replace(/(const VINTED_HOTE = \/\(\^\|\\\.\)vinted\\\.\()/, '$1pl|')],
      ['hors euro dit pris', (s) => s.replace("return { pays: p, pris: false, monnaie: VINTED_PAYS_HORS_EURO[p] };", 'return { pays: p, pris: true };')],
      ['programmation sans SON plafond', (s) => s.replace(/const pj = Number\.isInteger\(Number\(plafondJour\)\)[^;]*;/, 'const pj = REPUB_PAR_JOUR;')],
    ];
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pays-repub-'));
    for (const [nom, mut] of M) {
      const s2 = mut(bg);
      if (s2 === bg) { pb.push(`mutation « ${nom} » : rien n’a changé`); continue; }
      const p = path.join(dir, 'background.js'); fs.writeFileSync(p, s2);
      const r = await juger(p);
      if (!r.length) pb.push(`mutation « ${nom} » : le contrôle reste vert`); else console.log(`  mutation « ${nom} » : rouge (${r[0]})`);
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  if (pb.length) { console.error('✗ audit-pays-repub\n  - ' + pb.join('\n  - ')); process.exit(1); }
  console.log('✓ audit-pays-repub : pays en euros reconnus, hors euro dit et jamais lu, 30 republications par jour par défaut, 50 confirmé, réglage posé gardé');
})();
