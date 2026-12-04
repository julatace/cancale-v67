// ════════════════════════════════════════════════════════════════════════════
//  DEUX GESTES DU PANNEAU (30 nov., lot panneau-vc-supprimer, extension 5.470.0 `fichevc` + `supprimervinted`)
//
//  EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs), base et pages INVENTÉES :
//   S. SUPPRIMER UNE ANNONCE VINTED (§3 : jamais automatique, UNE annonce, SON toucher puis SA confirmation) :
//      S1 sans `sansRetour` ⇒ la confirmation « sans retour » rendue, RIEN ne part (aucun onglet, aucune étape) ;
//      S2 sans `confirme` ⇒ refus ; S3 annonce absente du dressing du compte CONNECTÉ, vendue, fermée, brouillon ⇒ refus ;
//      S4 panneau ouvert ailleurs que sur vinted.fr ⇒ refus ; Vinted en pause ⇒ refus (garde stricte) ;
//      S5 confirmé : la page de CETTE annonce, l'étape « supprimer », notée supprimée ; 10 par heure ;
//      S6 pas de réponse claire ⇒ « peut-être », jamais « fait » ; refus de Vinted ⇒ « toujours en ligne ».
//   F. PUBLIER UNE FICHE « EN ATTENTE » SUR VESTIAIRE :
//      F1 panneau ailleurs que sur Vestiaire ⇒ refus ; F2 N° inconnu, retiré, en double, déjà relié ⇒ refus, rien publié ;
//      F3 la fiche passe par l'agent : sa catégorie demandée (questions), rien publié avant ;
//      F4 les photos du N° : adresses internes `vrm-studio:{N°}/{i}` ⇒ les octets de SA ligne studio ; ligne pas lue ⇒ erreur
//         dite ; une adresse interne d'un autre format ⇒ refusée ; la validation de fiche les accepte, rien d'autre de neuf.
//   P. le panneau (vrm-badge.js) : « Supprimer » dans les gestes Vinted, l'action suit le site ; les liens de l'app ouvrent
//      la confirmation (supprimer) ou « Publier le N° » (Vestiaire) — rien n'est envoyé par le lien seul.
//  `--mutation` : la confirmation « sans retour » retirée (copie de background.js) ⇒ le banc DOIT rougir.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = path.join(__dirname, '..');
const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const { faireFond } = require('./_fond-vm.cjs');
let ok = 0, ko = 0;
const dit = (v, t, d = '') => { if (v) { ok++; console.log('  ✅ ' + t); } else { ko++; console.log('  ❌ ' + t + (d ? '  — ' + String(d).slice(0, 300) : '')); } };
const MUTATION = process.argv.includes('--mutation');

(async () => {
  console.log('audit-panneau-fiche-supprimer' + (MUTATION ? ' (MUTATION : confirmation « sans retour » retirée)' : ''));
  let src = BG;
  if (MUTATION) {
    const t = fs.readFileSync(BG, 'utf8'); const a = "if (msg.sansRetour !== true) return { accepte: false, code: 'sans-retour', confirmation: confirmationSupprimerVinted(";
    if (!t.includes(a)) { console.log('❌ mutation introuvable'); process.exit(1); }
    src = path.join(os.tmpdir(), 'bg-supprimer-mut-' + process.pid + '.js'); fs.writeFileSync(src, t.replace(a, 'if (false) return { accepte: false, code: \'sans-retour\', confirmation: confirmationSupprimerVinted('));
  }
  const PNG = 'data:image/jpeg;base64,' + Buffer.from('photo-inventee-' + 'x'.repeat(40)).toString('base64');
  const items = [{ id: 7001, title: 'Nike Dunk T42', photo: { url: 'https://images1.vinted.net/t/a.jpeg' } }, { id: 7002, title: 'Vendue', is_closed: true, item_closing_action: 'sold' },
    { id: 7003, title: 'Retirée', is_closed: true, item_closing_action: 'removed' }, { id: 7004, title: 'Brouillon', is_draft: true }, { id: 7005, title: 'Masquée', is_hidden: true }];
  const fiche = (n, extra = {}) => ({ id: 'f' + n, numero: String(n), origine: 'en-attente', titre: 'Nike Air Max 90 T42', marque: 'Nike', prix: 60, creeAt: new Date().toISOString(), ...extra });
  const lignes = () => ({
    main: { vrm_fiches_neuves: { f217: fiche(217), f218: fiche(218, { retireeAt: new Date().toISOString() }), f219a: fiche(219), f219b: fiche(219, { id: 'f219b' }), f220: fiche(220, { lienVc: { productId: '41234567' } }) } },
    harvest_111_listings: { payload: { items } }, harvest_222_listings: { payload: { items: [{ id: 9001, title: 'Autre compte' }] } },
    studio_photos_217: { photos: [{ id: 'p0', img: PNG }, { id: 'p1', img: PNG }] },
  });
  const nouveau = (o = {}) => {
    const f = faireFond({ src, lignes: lignes(), connecte: o.connecte || '111', lectureKO: o.lectureKO, store: o.store || {},
      comptes: [{ vinted_user_id: '111', login: 'atelier.nord', domain: 'www.vinted.fr', access_token: 'j' }, { vinted_user_id: '222', login: 'b', domain: 'www.vinted.fr', access_token: 'k' }] });
    f.trace = [];
    // Les gestes de la PAGE (onglet de travail, étape « supprimer ») : remplacés par des espions (le reste — gardes, base,
    // confirmation, journal — est le vrai code).
    f.ctx.ongletTravailVinted = async () => { f.trace.push('onglet'); return { tabId: 77 }; };
    f.ctx.naviguerTravail = async (t, url) => { f.trace.push('page:' + url); return true; };
    f.ctx.etapeFormulaire = async (acc, tab, etape, d) => { f.trace.push('etape:' + etape + ':' + (d && d.id)); return o.rep === undefined ? { ok: true, parti: true, rep: { ok: true, status: 200, json: {} } } : o.rep; };
    f.ctx.publierFicheSite = async (m) => { f.trace.push('publier'); f.publie = m; return { accepte: true }; };
    return f;
  };
  const SV = { tab: { id: 7, url: 'https://www.vinted.fr/member/111' } };
  const SL = { tab: { id: 8, url: 'https://www.leboncoin.fr/compte' } };
  const SC = { tab: { id: 9, url: 'https://fr.vestiairecollective.com/' } };
  // ── S
  { const f = nouveau();
    if (typeof f.ctx.supprimerVintedCarte !== 'function') { dit(false, 'S0 · `supprimerVintedCarte` existe dans le fond'); }
    else {
      const r1 = await f.ctx.supprimerVintedCarte({ id: '7001', numero: '217', confirme: true }, SV);
      dit(r1 && r1.accepte === false && r1.code === 'sans-retour' && r1.confirmation && /sans retour/i.test(r1.confirmation.sansRetour) && /Vinted/.test(r1.confirmation.ok) && !f.trace.length,
        'S1 · sans « sans retour » : la confirmation rendue (N°, titre, compte), RIEN ne part', JSON.stringify({ r1, trace: f.trace }));
      const r2 = await f.ctx.supprimerVintedCarte({ id: '7001', sansRetour: true }, SV);
      dit(r2 && r2.accepte === false && r2.code === 'confirmation' && !f.trace.length, 'S2 · sans `confirme` ⇒ refus, rien ne part', JSON.stringify(r2));
      const refus = {};
      for (const id of ['7002', '7003', '7004', '9001', '1234567']) { const r = await f.ctx.supprimerVintedCarte({ id, confirme: true, sansRetour: true }, SV); refus[id] = r && r.accepte === false ? r.code : 'PARTI'; }
      dit(refus['7002'] === 'fermee' && refus['7003'] === 'fermee' && refus['7004'] === 'brouillon' && refus['9001'] === 'inconnue' && refus['1234567'] === 'inconnue' && !f.trace.length,
        'S3 · vendue, retirée, brouillon, annonce d’un AUTRE compte, inconnue ⇒ refus, rien ne part', JSON.stringify({ refus, trace: f.trace }));
      const r4 = await f.ctx.supprimerVintedCarte({ id: '7001', confirme: true, sansRetour: true }, SL);
      dit(r4 && r4.code === 'onglet' && !f.trace.length, 'S4 · panneau sur leboncoin.fr ⇒ refus', JSON.stringify(r4));
      const r5 = await f.ctx.supprimerVintedCarte({ id: '7001', numero: '217', confirme: true, sansRetour: true }, SV);
      const sup = await f.ctx.chrome.storage.local.get('vrmVintedSuppressions');
      dit(r5 && r5.accepte === true && f.trace.join('|') === 'onglet|page:https://www.vinted.fr/items/7001|etape:supprimer:7001' && (sup.vrmVintedSuppressions || []).length === 1,
        'S5 · confirmé : la page de CETTE annonce, l’étape « supprimer », comptée', JSON.stringify({ r5, trace: f.trace, sup }));
      const r5b = await f.ctx.supprimerVintedCarte({ id: '7005', confirme: true, sansRetour: true }, SV);
      dit(r5b && r5b.accepte === true, 'S5 · une annonce MASQUÉE (toujours chez lui) se supprime aussi', JSON.stringify(r5b));
    } }
  { const t = Date.now(); const f = nouveau({ store: { vrmVintedSuppressions: Array.from({ length: 10 }, () => t) } });
    const r = await f.ctx.supprimerVintedCarte({ id: '7001', confirme: true, sansRetour: true }, SV);
    dit(r && r.code === 'plafond' && !f.trace.length, 'S5 · 10 suppressions dans l’heure ⇒ la 11e ne part pas', JSON.stringify(r)); }
  { const f = nouveau({ store: { vrmPauseVinted: { jusqua: Date.now() + 3600e3, at: Date.now(), status: 429 } } });
    const r = await f.ctx.supprimerVintedCarte({ id: '7001', confirme: true, sansRetour: true }, SV);
    dit(r && r.accepte === false && !f.trace.length, 'S4 · Vinted en pause ⇒ rien ne part (garde stricte)', JSON.stringify(r)); }
  { const f = nouveau({ connecte: '222' });
    const r = await f.ctx.supprimerVintedCarte({ id: '7001', confirme: true, sansRetour: true }, SV);
    dit(r && r.code === 'inconnue' && !f.trace.length, 'S3 · onglet connecté sur un AUTRE compte ⇒ son annonce n’est pas dans CE dressing, rien ne part', JSON.stringify(r)); }
  { const f = nouveau({ rep: { ok: true, parti: true, rep: null } });
    const r = await f.ctx.supprimerVintedCarte({ id: '7001', confirme: true, sansRetour: true }, SV);
    dit(r && r.accepte === false && r.code === 'incertaine' && /PEUT-ÊTRE/.test(r.raison), 'S6 · pas de réponse claire ⇒ « peut-être », jamais « fait »', JSON.stringify(r)); }
  { const f = nouveau({ rep: { ok: true, parti: true, rep: { ok: false, status: 403 } } });
    const r = await f.ctx.supprimerVintedCarte({ id: '7001', confirme: true, sansRetour: true }, SV);
    dit(r && r.accepte === false && r.code === 'refus' && /toujours en ligne/.test(r.raison), 'S6 · refus de Vinted ⇒ « toujours en ligne »', JSON.stringify(r)); }
  // ── F
  { const f = nouveau();
    if (typeof f.ctx.publierFicheCarte !== 'function') dit(false, 'F0 · `publierFicheCarte` existe dans le fond');
    else {
      const r1 = await f.ctx.publierFicheCarte({ numero: '217' }, SV);
      dit(r1 && r1.code === 'onglet' && !f.publie, 'F1 · panneau sur vinted.fr ⇒ refus', JSON.stringify(r1));
      const c = {}; for (const n of ['999', '218', '219', '220']) { const r = await f.ctx.publierFicheCarte({ numero: n }, SC); c[n] = r && r.code; }
      dit(c['999'] === 'inconnue' && c['218'] === 'inconnue' && c['219'] === 'deux' && c['220'] === 'deja' && !f.publie, 'F2 · N° inconnu, retiré, en double, déjà relié à Vestiaire ⇒ refus, rien publié', JSON.stringify(c));
      const r3 = await f.ctx.publierFicheCarte({ numero: '217' }, SC);
      dit(r3 && r3.code === 'questions' && (r3.questions || []).some((q) => q.champ === 'categorie') && !f.publie, 'F3 · par l’agent : SA catégorie demandée, rien publié avant ses réponses', JSON.stringify(r3).slice(0, 300));
      const ph = await f.ctx.photosEnOctets(['vrm-studio:217/0', 'vrm-studio:217/1', 'vrm-studio:217/5', 'vrm-studio:999/0', 'vrm-studio:../0'], 10);
      dit(ph[0].b64 && ph[0].b64 === PNG.split(',')[1] && ph[1].b64 && ph[2].erreur && ph[3].erreur && ph[4].erreur && !ph.slice(2).some((x) => x.b64),
        'F4 · photos internes ⇒ les octets de SA ligne studio ; absente, autre N° vide, autre forme ⇒ erreur dite', JSON.stringify(ph.map((x) => x.b64 ? 'b64' : x.erreur)));
      const v1 = f.ctx.ficheAgentValide({ numero: '217', titre: 'Nike', description: 'x VRM-217', prix: 60, photos: ['vrm-studio:217/0'], etat: 'x', marque: 'Nike' }, 'vestiaire', null);
      const v2 = f.ctx.ficheAgentValide({ numero: '217', titre: 'Nike', description: 'x VRM-217', prix: 60, photos: ['data:image/jpeg;base64,AAAA'], etat: 'x', marque: 'Nike' }, 'vestiaire', null);
      dit(v1.code !== 'photos' && v2.code === 'photos', 'F4 · la validation accepte l’adresse interne, jamais une image brute', JSON.stringify({ v1: v1.code || 'ok', v2: v2.code }));
    } }
  { const f = nouveau({ lectureKO: (u) => /studio_photos_217/.test(u) });
    const r = await f.ctx.publierFicheCarte({ numero: '217' }, SC);
    dit(r && r.code === 'lecture' && !f.publie, 'F4 · photos du N° pas lues ⇒ rien publié', JSON.stringify(r)); }
  // ── P (le panneau, lu dans le code)
  { const b = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'vrm-badge.js'), 'utf8');
    dit(/\['republier_direct', 'republier', 'baisser', 'aussi', 'masquer', 'afficher', 'favoris', 'supprimer', 'ouvrir'\]/.test(b) && /pf === 'leboncoin' \? 'supprimerLbcCarte' : pf === 'vestiaire' \? 'supprimerVcCarte' : 'supprimerVintedCarte'/.test(b),
      'P · « Supprimer » dans les gestes Vinted ; l’action suit le site (Leboncoin / Vestiaire, 5.525 / Vinted)');
    dit(/lienPanneau\.action === 'supprimer'[^\n]*demanderSuppression6\(lienPanneau\.ids\)/.test(b) && /lienPanneau\.action === 'publier'[^\n]*vestiairecollective[^\n]*geste6 = \{ k: 'publier', fiche:/.test(b) && /if \(g\.fiche\) \{ envoyer6\(\{ action: 'publierFicheCarte'/.test(b),
      'P · les liens de l’app ouvrent la confirmation (supprimer) ou « Publier le N° » (Vestiaire) — rien envoyé par le lien seul'); }
  if (MUTATION) { try { fs.unlinkSync(src); } catch (_) {} }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  if (MUTATION) { console.log(ko ? '✅ la mutation ROUGIT le banc' : '❌ la mutation passe'); process.exit(ko ? 0 : 1); }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
