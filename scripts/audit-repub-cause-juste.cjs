#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER : CHAQUE ARRÊT DE VRM DIT SA CAUSE, JAMAIS « LE SITE A REFUSÉ » (<cause-arret-vrm-regle>, 29 déc.)
//
//  Julien, 29 déc. : « est-ce que l'extension republie parfaitement ? » — le 28 au soir, six republications sur onze finies sur
//  « La republication n'a pas abouti. Le site a refusé. », alors qu'AUCUNE écriture n'était partie chez Vinted (aucune trace
//  `repub_trace_*` ce soir-là : l'arrêt était dans VRM). Le 28 déc., `session-vinted` et `description-absente` ont reçu leur
//  cause ; les autres arrêts de VRM AVANT tout envoi tombaient toujours dans « le site a refusé » (`causeRetour`, défaut) :
//  la base VRM pas lue ou pas écrite (coffre, fiche, format — la base est tombée le 27 déc.), l'annonce LUE chez Vinted à qui
//  il manque une information (couleur, taille, photos…), une republication d'avant de CET article pas finie.
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) :
//   C1  la sauvegarde de l'annonce (coffre) ne se lit pas ⇒ rien ne part chez Vinted ; le retour dit « VRM n'a pas répondu »,
//       « rien n'a bougé », jamais « Le site a refusé »
//   C2  (30 déc., <copie-pure-regle>) l'annonce lue chez Vinted n'a pas de couleur ⇒ elle part TELLE QUELLE (une BD n'en a pas) :
//       jamais un arrêt « il manque la couleur » de VRM ; seul un refus réel de Vinted arrête
//   C3  chaque code d'arrêt de VRM (base, annonce incomplète, republication d'avant) a sa cause ; « refus-deja-vu » (une VRAIE
//       réponse de Vinted, déjà vue) reste « le site a refusé »
//   C4  les deux phrases existent dans vrm-ui.js en cinq langues, et l'app en a la copie (textes.gen.js)
//   C5  la base VRM n'écrit pas la sauvegarde (le cas du 27 déc. : deux lectures chez Vinted, puis plus rien) ⇒ aucune écriture
//       chez Vinted ; l'arrêt porte SON code (`coffre-ecriture`) ⇒ « VRM n'a pas répondu », « rien n'a bougé » — avant : sans
//       code, « Le site n'a pas répondu » et « je ne sais pas »
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). `--mutation=nom` ; `--prouve` : chaque mutation
//  doit rendre l'audit rouge. Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const UI = process.env.AUDIT_UI || path.join(__dirname, '..', 'vinted-sync-extension', 'vrm-ui.js');
const MUTATIONS = {
  'base-refus': ["  if (['coffre-lecture', 'coffre-ecriture', 'fiche-lecture', 'modele-lecture'].includes(c)) return 'vrm';", ''],
  'fiche-refus': ["  if (['recette-absente', 'incomplet', 'couleur-absente', 'photos-absentes', 'forme-annonce'].includes(c)) return 'fiche';", ''],
  'attend-refus': ["  if (['recreer-incertaine', 'a-reprendre', 'brouillon-attend'].includes(c)) return 'attend';", ''],
  'coffre-sans-code': ["return fin({ accepte: true, etape: 'echec', code: 'coffre-ecriture', raison: \"VRM n'a pas pu enregistrer", "return fin({ accepte: true, etape: 'echec', raison: \"VRM n'a pas pu enregistrer"],
  'pas-avant-envoi': ["  'coffre-lecture', 'coffre-ecriture', 'fiche-lecture', 'modele-lecture', 'recette-absente', 'incomplet', 'couleur-absente', 'photos-absentes', 'forme-annonce', 'brouillon-attend'];", '  ];'],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: { ...process.env } });
    const rouge = r.status === 1 && /❌ C\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-repub-cause-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const JETON = 'jeton-page-banc-0123456789';
const nowISO = () => new Date().toISOString();
const DESC = 'Très bon état, portées deux fois, boîte d’origine';
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_Ka3jojtDMin8/f800/2.jpeg'];
// La forme que la page « Modifier » de Vinted rend pour une annonce en ligne (clés mesurées dans `repub_trace_*`, 27 déc.).
const ANNONCE = { id: 9101, title: 'Nike Air Max 1', description: DESC, price: { amount: '60.0', currency_code: 'EUR' }, currency: 'EUR', catalog_id: 1234, brand_id: 53,
  brand_dto: { id: 53, title: 'Nike' }, color1_id: 1, color2_id: null, item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1,
  isbn: null, imei: null, manufacturer: null, manufacturer_labelling: null, measurement_length: null, measurement_width: null, shipment_prices: { domestic: null }, is_draft: false,
  photos: PHOTOS.map((u, i) => ({ id: 700 + i, url: u, full_size_url: u })) };

function monter(o = {}) {
  const coffre = { id: '9101', title: 'Nike Air Max 1', price: 60, photos: PHOTOS, desc: DESC };
  const lignes = { main: { capturedAt: nowISO(), vinted_annonce_numeros: { '9101': { numero: '41' } } }, vinted_item_details: {}, coffre_111_9101: coffre };
  let n = 500;
  const f = faireFond({ src: BG, lignes, store: { __repubRequetes: true }, cdn: () => ({ status: 200 }),
    lectureKO: (id) => !!(o.coffreKO && /coffre_111_9101/.test(String(id))),
    ecritureKO: (id) => !!(o.coffreEcritureKO && /coffre_111_9101/.test(String(id))),
    vinted: (e) => {
      if (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin)) return { status: 200, body: { item: o.annonce || ANNONCE } };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) { n++; return { status: 200, body: { id: n, orientation: 0 } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) return { status: 200, body: { draft: { id: 88001 } } };
      if (e.methode === 'POST' && /\/items\/9101\/delete$/.test(e.chemin)) return { status: 200, body: {} };
      if (e.methode === 'GET' && /\/item_upload\/catalogs/.test(e.chemin)) return { status: 200, body: { catalogs: [] } };
      if (e.methode === 'GET' && /\/item_upload\/colors/.test(e.chemin)) return { status: 200, body: { colors: [] } };
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  return f;
}
const ecr = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');
async function republier(f, extra = {}) {
  try { return await f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9101', prix: 60, titre: 'Nike Air Max 1', confirme: true, ...extra }); } catch (e) { return { erreur: String(e && e.message || e) }; }
}
const ui = fs.readFileSync(UI, 'utf8');
const motFr = (cle) => { const m = new RegExp(cle + ': \\{ fr: "([^"]+)"').exec(ui); return m ? m[1] : ''; };
const REFUS = motFr('rt_c_refus');

(async () => {
  console.log('C1 · la sauvegarde de l’annonce ne se lit pas (base VRM muette)');
  { const f = monter({ coffreKO: true }); const r = await republier(f);
    const ret = f.ctx.echecRassurant('republier', { code: String((r && r.code) || 'sans-reponse') });
    dit(ecr(f).length === 0 && r && r.accepte === false && r.code === 'coffre-lecture', 'C1 rien ne part chez Vinted, code `coffre-lecture`', JSON.stringify(r).slice(0, 300));
    dit(ret.cause === 'vrm' && ret.etat === 'intact', 'C1 le retour dit « VRM n’a pas répondu » et « rien n’a bougé », jamais « le site a refusé »', JSON.stringify(ret)); }

  console.log('C2 · l’annonce lue chez Vinted n’a pas de couleur');
  { const f = monter({ annonce: { ...ANNONCE, color1_id: null, color2_id: null } }); const r = await republier(f);
    const ret = f.ctx.echecRassurant('republier', { code: String((r && r.code) || 'sans-reponse') });
    void ret; dit(ecr(f).some((v) => /item_upload\/drafts$/.test(v.chemin)) && r && r.accepte === true && !['couleur-absente', 'recette-absente', 'incomplet'].includes(String(r.code)), 'C2 sans couleur chez Vinted : la republication part telle quelle (brouillon envoyé), aucun arrêt de VRM', JSON.stringify(r).slice(0, 300));
    const cb = (() => { const v = ecr(f).find((x) => /item_upload\/drafts$/.test(x.chemin)); try { return JSON.parse(v.corps).draft; } catch (_) { return null; } })();
    dit(cb && Array.isArray(cb.color_ids) && cb.color_ids.length === 0, 'C2 aucune couleur inventée dans le brouillon', JSON.stringify(cb && cb.color_ids)); }

  console.log('C3 · chaque arrêt de VRM a sa cause');
  { const f = monter(); const c = f.ctx;
    const attendu = { 'coffre-lecture': 'vrm', 'coffre-ecriture': 'vrm', 'fiche-lecture': 'vrm', 'modele-lecture': 'vrm', 'recette-absente': 'fiche', incomplet: 'fiche', 'couleur-absente': 'fiche',
      'photos-absentes': 'fiche', 'forme-annonce': 'fiche', 'recreer-incertaine': 'attend', 'a-reprendre': 'attend', 'brouillon-attend': 'attend' };
    const faux = Object.keys(attendu).filter((k) => c.causeRetour(k) !== attendu[k]);
    dit(!faux.length, 'C3 base VRM ⇒ « VRM n’a pas répondu », annonce incomplète ⇒ « il manque une information », republication d’avant ⇒ « attend »', faux.map((k) => `${k}=${c.causeRetour(k)}`).join(' '));
    const pasIntacts = ['coffre-lecture', 'fiche-lecture', 'modele-lecture', 'recette-absente', 'couleur-absente', 'photos-absentes', 'forme-annonce', 'incomplet', 'brouillon-attend', 'coffre-ecriture']
      .filter((k) => c.echecRassurant('republier', { code: k }).etat !== 'intact');
    dit(!pasIntacts.length, 'C3 ces arrêts partent AVANT tout envoi chez Vinted : « rien n’a bougé »', pasIntacts.join(' '));
    const re = c.echecRassurant('republier', { code: 'a-reprendre', etape: 'supprimee' });
    dit(re.cause === 'attend' && re.etat === 'change' && re.geste === 'reprendre', 'C3 republication d’avant déjà supprimée : « attend », l’état dit le changement, geste « Reprendre »', JSON.stringify(re));
    dit(c.causeRetour('refus-deja-vu') === 'refus' && c.causeRetour('refus') === 'refus', 'C3 une vraie réponse de Vinted reste « le site a refusé »', c.causeRetour('refus-deja-vu')); }

  console.log('C4 · les phrases');
  { const gen = fs.readFileSync(path.join(__dirname, '..', 'src', 'retourAction', 'textes.gen.js'), 'utf8');
    const cinq = (cle) => { const m = new RegExp(cle + ': \\{ fr: "[^"]+", en: "[^"]+", es: "[^"]+", it: "[^"]+", de: "[^"]+" \\}').exec(ui); return !!m; };
    dit(cinq('rt_c_fiche') && cinq('rt_c_attend') && cinq('rt_c_vrm'), 'C4 « il manque une information », « une republication d’avant attend », « VRM n’a pas répondu » en cinq langues');
    dit(/"rt_c_fiche":/.test(gen) && /"rt_c_attend":/.test(gen), 'C4 l’app a la copie (textes.gen.js)');
    dit(!!REFUS && motFr('rt_c_fiche') !== REFUS && motFr('rt_c_attend') !== REFUS, 'C4 aucune des deux ne dit « Le site a refusé »'); }

  console.log('C5 · la sauvegarde de l’annonce ne s’écrit pas (base VRM qui tombe, 27 déc.)');
  { const f = monter({ coffreEcritureKO: true }); const r = await republier(f);
    const ret = f.ctx.echecRassurant('republier', { code: String((r && r.code) || 'sans-reponse') });
    dit(ecr(f).length === 0 && r && r.code === 'coffre-ecriture', 'C5 aucune écriture chez Vinted, l’arrêt porte son code `coffre-ecriture`', `${ecr(f).map((v) => v.chemin).join(',')} ${JSON.stringify(r).slice(0, 300)}`);
    dit(ret.cause === 'vrm' && ret.etat === 'intact', 'C5 le retour dit « VRM n’a pas répondu », « rien n’a bougé » (jamais « le site »)', JSON.stringify(ret)); }

  console.log(`\n${ko ? '❌' : '✅'} republication, cause des arrêts de VRM : ${ok} vérifications, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
