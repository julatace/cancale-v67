#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « VALIDER » REFUSÉ OU SANS RÉPONSE À LA SUPPRESSION : LA PAIRE RESTE FINISSABLE (16 déc. 2026, ext. 5.666)
//  Défaut trouvé par une vérification indépendante de la 5.664 (`reprendreRepub`, branche « valider ») : une suppression
//  refusée (403/429) ou sans réponse claire (5xx, rien) laissait `envoi` posé et ne gardait pas SA validation (`publier`) :
//  l'extension et l'app ne disaient plus la même chose, et au 5xx l'ancienne pouvait être partie sans que le brouillon parte.
//  Le VRAI background.js en VM, faux vinted.fr, données INVENTÉES :
//   V  429 / 403 ⇒ « Valider » finit ; 5xx (ancienne partie) ⇒ « Reprendre » relit l'ancienne (404) et met le brouillon en ligne ;
//   I  5xx, l'ancienne TOUJOURS là ⇒ « Reprendre » la relit, la RETIRE d'abord, PUIS le brouillon (jamais deux en ligne) ;
//      la relecture sans réponse ⇒ rien ne part, la raison est dite (jamais zéro en ligne) ;
//   A  la règle de l'app « à valider » (src/agir/BrouillonsAValider.jsx) = celle de l'extension : un geste en vol n'est pas « à valider ».
//  `RACINE_DEPOT=<arbre>` : le code d'avant (rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const RACINE = process.env.RACINE_DEPOT || path.join(__dirname, '..');
const { faireFond } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
const BG = process.env.AUDIT_BG || path.join(RACINE, 'vinted-sync-extension', 'background.js');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };
const info = (m, d) => console.log('  ·  ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : ''));
const JETON = 'jeton-page-banc-0123456789';
const nowISO = () => new Date().toISOString();
const MODELE = { item: { id: 9101, title: 'Nike Air Max 1', description: 'Nickel, boîte d’origine', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1, 7], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 3, assigned_photos: [{ id: 1 }] } };
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_Ka3jojtDMin8/f800/2.jpeg'];

function monter(o = {}) {
  const lignes = { main: { capturedAt: nowISO(), vinted_annonce_numeros: { '9101': { numero: '41' } } }, vinted_item_details: {},
    coffre_111_9101: { id: '9101', title: 'Nike Air Max 1', price: 60, desc: 'Nickel, boîte d’origine', photos: PHOTOS },
    vrm_vinted_modele: { '9101': { corps: JSON.stringify(MODELE), at: nowISO(), uid: '111' } } };
  let n = 500;
  const etat = { ancienneSupprimee: false, enLigne: false };
  const f = faireFond({ src: BG, lignes, store: { __repubRequetes: true, ...(o.store || {}) }, connecte: o.connecte || '111',
    ...(o.onglets ? { onglets: o.onglets } : {}),
    cdn: o.cdn || (() => ({ status: 200 })),
    vinted: (e) => {
      if (o.vinted) { const r = o.vinted(e, etat); if (r) return r; }
      if (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin)) return etat.ancienneSupprimee ? { status: 404, body: {} } : { status: 200, body: MODELE };
      if (e.methode === 'GET' && /\/item_upload\/items\/88001$/.test(e.chemin)) return { status: 200, body: { item: { ...MODELE.item, id: 88001, is_draft: !etat.enLigne, photos: [{ id: 501, url: PHOTOS[0] }, { id: 502, url: PHOTOS[1] }], assigned_photos: [{ id: 501, orientation: 0 }, { id: 502, orientation: 0 }] } } };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) { n++; return { status: 200, body: { id: n, orientation: 0, ai_detected: false, c2pa_read_error: 'other', digital_source_type: [] } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) return { status: 200, body: { draft: { id: 88001 } } };
      if (e.methode === 'POST' && /\/item_upload\/drafts\/\d+\/completion$/.test(e.chemin)) { etat.enLigne = true; return { status: 200, body: { item: { id: 88001 } } }; }
      if (e.methode === 'POST' && /\/items\/9101\/delete$/.test(e.chemin)) { etat.ancienneSupprimee = true; return { status: 200, body: {} }; }
      if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) return { status: 200, body: { items: [{ id: 88001, is_draft: false }] } };
      return { status: 404, body: {} };
    } });
  f.ctx.__vrmPausesVues = [];
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  f.etat = etat;
  return f;
}
const lettre = (v) => v.methode === 'GET' && /item_upload\/items\/9101$/.test(v.chemin) ? 'L' : v.methode === 'GET' && /item_upload\/items\/\d+$/.test(v.chemin) ? 'R' : /attributes$/.test(v.chemin) ? 'A' : /photos$/.test(v.chemin) ? 'P' : /completion$/.test(v.chemin) ? 'M' : /drafts$/.test(v.chemin) ? 'B' : /delete$/.test(v.chemin) ? 'S' : /wardrobe/.test(v.chemin) ? 'W' : '?';
const seq = (f) => f.j.vinted.map(lettre).join('');
const ecr = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');
const vbDe = (f) => (f.lignes.coffre_111_9101 && f.lignes.coffre_111_9101.versBrouillon) || {};
const appel = async (fn) => { try { return await fn(); } catch (e) { return { erreur: String(e && e.stack || e).slice(0, 400) }; } };
const recreer = (f, extra = {}) => appel(() => f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9101', confirme: true, num: '41', ...extra }));
const valider = (f, extra = {}) => appel(() => f.ctx.reprendreRepub({ uid: '111', id: '9101', confirme: true, valider: true, num: '41', ...extra }));
const pauses = (f) => (f.ctx.__vrmPausesVues || []).filter((p) => /^repubpage_/.test(p[0]));
const corpsDe = (f, re) => { const v = f.j.vinted.find((x) => x.methode === 'POST' && re.test(x.chemin)); try { return JSON.parse(v.corps); } catch (_) { return null; } };
const propre = (f) => f.j.vinted.length > 0 && f.j.vinted.every((v) => v.origine === 'page') && ecr(f).every((v) => v.credentials === 'include' && v.entetes && v.entetes['x-csrf-token'] === JETON && !Object.keys(v.entetes).some((k) => /^authorization$/i.test(k)));
const RANGES = { attributs: [150, 260], premierePhoto: [400, 650], photo: [900, 1400], brouillon: [650, 950], suppression: [200, 340], completion: [150, 260], verifier: [8500, 11500] };
const pausesDansPlages = (f) => pauses(f).every(([k, ms]) => { const r = RANGES[k.slice(10)]; return !r || (ms >= r[0] && ms <= r[1] * 2.01); });
const supprimeeSansNouvelle = (f) => f.etat.ancienneSupprimee && !f.etat.enLigne && !(f.store.vrmRepubAttente && Object.keys(f.store.vrmRepubAttente).length);
async function publierMaintenant(f) { const a = f.store.vrmRepubAttente || {}; for (const k of Object.keys(a)) a[k].du = Date.now() - 1; try { await f.ctx.miseEnLigneTick(); } catch (_) {} return (f.store.vrmRepubFins || {})['9101'] || null; }

(async () => {
  console.log('V · « Valider » refusé ou sans réponse à la suppression : la paire reste finissable');
  const cas = [
    ['suppression 429', (e) => /\/items\/9101\/delete$/.test(e.chemin) ? { status: 429, body: {} } : null, 'valider'],
    ['suppression 403', (e) => /\/items\/9101\/delete$/.test(e.chemin) ? { status: 403, body: {} } : null, 'valider'],
    ['suppression 500 (peut-être faite)', (e, s) => /\/items\/9101\/delete$/.test(e.chemin) ? (s.ancienneSupprimee = true, { status: 500, body: {} }) : null, 'reprendre'],
  ];
  for (const [nom, fx, geste] of cas) {
    const f = monter({ vinted: (e, s) => (s.phaseV ? fx(e, s) : null) });
    await recreer(f, { attendreValidation: true });
    f.etat.phaseV = true;
    const r1 = await valider(f);
    const ev = f.ctx.etatRepub(vbDe(f));
    dit(ev.geste === geste, `V ${nom} : le geste dit (${geste}) est celui qui finit`, JSON.stringify({ ev, r1 }));
    f.etat.phaseV = false; f.store.vrmFreinRepub = {}; f.store.vrmPauseVinted = null; f.j.vinted.length = 0;
    const r2 = geste === 'valider' ? await valider(f) : await appel(() => f.ctx.reprendreRepub({ uid: '111', id: '9101', confirme: true, num: '41' }));
    dit(r2 && r2.accepte === true && r2.etape === 'fait' && f.etat.enLigne, `V ${nom} : ce geste met le brouillon en ligne (jamais « déjà fait » / « n'attend rien »)`, JSON.stringify({ seq: seq(f), r2 }));
  }
  console.log('I · suppression sans réponse claire (5xx), l’ancienne TOUJOURS là, ou relecture impossible');
  {
    const f = monter({ vinted: (e, s) => (s.phaseV && /\/items\/9101\/delete$/.test(e.chemin) ? { status: 502, body: {} } : null) });
    await recreer(f, { attendreValidation: true });
    f.etat.phaseV = true;
    const r1 = await valider(f);
    const vb1 = vbDe(f);
    dit(r1 && r1.etape === 'incertain' && !f.etat.ancienneSupprimee && !f.etat.enLigne && vb1.publier === true && f.ctx.etatRepub(vb1).geste === 'reprendre',
      'I1 · 502 à la suppression : « peut-être » dit, SA validation gardée, le geste dit est « Reprendre »', JSON.stringify({ r1, vb1 }));
    f.etat.phaseV = false; f.store.vrmFreinRepub = {}; f.store.vrmPauseVinted = null; f.j.vinted.length = 0;
    const r2 = await appel(() => f.ctx.reprendreRepub({ uid: '111', id: '9101', confirme: true, num: '41' }));
    const s = seq(f);
    dit(r2 && r2.accepte === true && r2.etape === 'fait' && f.etat.ancienneSupprimee && f.etat.enLigne && s.indexOf('L') >= 0 && s.indexOf('L') < s.indexOf('S') && s.indexOf('S') < s.indexOf('M'),
      'I2 · « Reprendre » RELIT l’ancienne (toujours là), la RETIRE, PUIS met le brouillon en ligne — jamais deux en ligne', JSON.stringify({ seq: s, r2 }));
  }
  {
    const f = monter({ vinted: (e, s) => {
      if (s.phaseV && /\/items\/9101\/delete$/.test(e.chemin)) return { status: 500, body: {} };
      if (s.phaseR && e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin)) return { status: 503, body: {} };
      return null; } });
    await recreer(f, { attendreValidation: true });
    f.etat.phaseV = true; await valider(f);
    f.etat.phaseV = false; f.etat.phaseR = true; f.store.vrmFreinRepub = {}; f.store.vrmPauseVinted = null; f.j.vinted.length = 0;
    const r3 = await appel(() => f.ctx.reprendreRepub({ uid: '111', id: '9101', confirme: true, num: '41' }));
    dit(r3 && r3.accepte === false && r3.code === 'ancienne-pas-sure' && ecr(f).length === 0 && !f.etat.enLigne && !f.etat.ancienneSupprimee,
      'I3 · l’ancienne impossible à relire : rien ne part (ni suppression ni mise en ligne), la raison est dite', JSON.stringify({ seq: seq(f), r3 }));
  }
  console.log('A · la règle de l’app « à valider » suit l’état de l’extension');
  {
    // La règle de l'app, telle qu'écrite (le fichier importe React et les écrans : on en prend la constante et la fonction pures).
    let A = null; try { const t = require('fs').readFileSync(path.join(RACINE, 'src', 'agir', 'BrouillonsAValider.jsx'), 'utf8');
      const sel = /export const SELECT_A_VALIDER = [^\n]*;/.exec(t)[0].replace('export ', '');
      const i0 = t.indexOf('export function brouillonAValider'); const i1 = t.indexOf('\n}\n', i0) + 2;
      A = new Function(sel + '\n' + t.slice(i0, i1).replace('export ', '') + '\nreturn { SELECT_A_VALIDER, brouillonAValider };')();
    } catch (e) { info('chargement de la règle de l’app', String(e && e.message || e).slice(0, 200)); }
    const base = { id: 'coffre_111_9101', etat: 'fait', supprime: 'false', publier: 'false', draftId: '88001', nouvelId: null, num: '41', titre: 'x', prix: '60' };
    const f = monter(); const vbExt = (o) => f.ctx.etatRepub({ etat: 'fait', attente: true, draftId: '88001', ...o }).etat === 'a-valider';
    const cas = [{}, { envoi: 'suppression' }, { envoi: 'brouillon' }, { envoi: 'mise-en-ligne' }];
    dit(!!(A && A.brouillonAValider) && cas.every((c) => !!A.brouillonAValider({ ...base, ...c }) === vbExt(c)) && A.SELECT_A_VALIDER.includes('envoi'),
      'A1 · « à valider » dans l’app = « a-valider » de l’extension (un geste en vol n’est jamais proposé à valider)', A ? JSON.stringify(cas.map((c) => [!!A.brouillonAValider({ ...base, ...c }), vbExt(c)])) : 'règle introuvable');
  }
  console.log(`\n${ok}/${ok + ko} contrôles verts`);
  process.exit(ko ? 1 : 0);
})();
