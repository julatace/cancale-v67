// ════════════════════════════════════════════════════════════════════════
//  L'ATELIER REPUBLIER QUI FINIT ET MONTRE CE QUI PART (12 déc., ext. 5.621 — `repubclair`)
//  Julien (12 déc., 09:00, 5.620) : « Vérification de chaque annonce chez Vinted… » restait affiché sans fin, « Republier
//  maintenant » restait gris ; « on n'a même pas le rendu de la photo modifiée ». Le VRAI background.js dans un vm
//  (scripts/_fond-vm.cjs), par SON écouteur de messages (la route du panneau) :
//   C1. la vérification dont la lecture chez Vinted ne revient JAMAIS rend une réponse en `ATELIER_VERIF_DELAI` :
//       chaque article « pas vérifié » avec la raison, le départ PERMIS (vérifié au départ, comme avant) ;
//   C2. ce qui a été jugé avant l'échéance est GARDÉ (une « à corriger » reste à corriger : le départ reste fermé) ;
//   C3. après l'échéance, `verifierRepub` ne lance AUCUNE nouvelle lecture chez Vinted ;
//   C4. une vérification qui répond garde sa forme d'avant (ok, `lancer` permis) ;
//   C5. l'aperçu (`atelierApercuPhoto`) rend EXACTEMENT les octets de `photoReglee(photo, reglagesPhotoSurs(SES réglages))`
//       — la fonction de l'envoi ; un réglage (miroir) change les octets ; « Modifier les photos » éteint ⇒ réglages neutres ;
//   C6. seule une photo de Vinted (images*.vinted.net) est lue ; rien n'est écrit ; aucune requête au site Vinted.
//  Les gardes de la vérification (onglet vinted.fr, compte de l'onglet) restent : C7.
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE. Données INVENTÉES.
// ════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const args = process.argv.slice(2);
const BG0 = process.env.BG_SRC ? path.resolve(process.env.BG_SRC) : cheminSource();
const MUTATIONS = {
  sansEcheance: ['  let r = await Promise.race([Promise.resolve().then(() => verifierRepub({ uid: String(uid), ids, reponses: reps, total: tous.length, recu, fin })).catch(() => null), delai]);', '  let r = await verifierRepub({ uid: String(uid), ids, reponses: reps, total: tous.length, recu, fin });'],
  perdFaites: ['ok({ accepte: true, etape: \'delai\', paires: recu.slice(), delai: true })', 'ok({ accepte: true, etape: \'delai\', paires: [], delai: true })'],
  litApres: ["    if (!arret && fin && Date.now() >= fin) arret = RAISON_VERIF_DELAI;\n", ''],
  apercuNeutre: ['  const reglages = msg.photos === false ? reglagesPhotoSurs(null) : reglagesPhotoSurs(msg.photo);', '  const reglages = reglagesPhotoSurs(null);'],
  apercuAutre: ['  try { sortie = await photoReglee(blob, reglages); }', '  try { sortie = blob; }'],
  apercuPartout: ["  if (!/^https:\\/\\/images\\d*\\.vinted\\.net\\/[^\\s\"'<>]{1,400}$/i.test(url)) return { ok: false, code: 'adresse', raison: 'photo introuvable' };\n", ''],
};
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, `--mutation=${m}`], { stdio: 'pipe', timeout: 120000 }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`); if (!rouge) rates++;
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) non détectée(s)` : `\n✅ ${Object.keys(MUTATIONS).length}/${Object.keys(MUTATIONS).length} mutations détectées`);
  process.exit(rates ? 1 : 0);
}
let BG = BG0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) {
  const [a, b] = MUTATIONS[mut]; const s = fs.readFileSync(BG0, 'utf8');
  if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  BG = path.join(os.tmpdir(), `rc-${mut}-${process.pid}.js`); fs.writeFileSync(BG, s.split(a).join(b));
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 500) : '')); } };
const UID = '111';
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/member/111' } };
// Une fausse toile qui ÉCRIT ses gestes dans le fichier produit : deux rendus égaux ⇔ mêmes gestes sur la même photo.
function toile(ctx) {
  ctx.createImageBitmap = async (b) => ({ width: 120, height: 160, src: Buffer.from(await b.arrayBuffer()).toString('hex').slice(0, 24), close() {} });
  ctx.OffscreenCanvas = class { constructor(w, h) { this.w = w; this.h = h; this.ops = []; }
    getContext() { const ops = this.ops; let f = 'none'; return { set fillStyle(v) { ops.push('fs:' + v); }, fillRect(...a) { ops.push('fr:' + a); }, get filter() { return f; }, set filter(v) { f = v; ops.push('f:' + v); }, translate(...a) { ops.push('t:' + a); }, rotate(a) { ops.push('r:' + a); }, scale(...a) { ops.push('s:' + a); }, drawImage(bm, ...a) { ops.push('d:' + bm.src + ':' + a); } }; }
    async convertToBlob(o) { return new Blob([`${this.w}x${this.h}|` + this.ops.join(';')], { type: o.type }); } };
}
// Toute réponse attendue au plus 4 s : un fond qui ne répond jamais rend « PAS DE RÉPONSE » (rouge), jamais un audit pendu.
const borne = (p) => Promise.race([p, new Promise((ok2) => setTimeout(() => ok2('PAS DE RÉPONSE'), 4000))]);
(async () => {
  try {
    // ── C1 : la lecture ne revient jamais.
    {
      const f = faireFond({ src: BG, connecte: UID, onglets: [{ id: 7, url: 'https://www.vinted.fr/member/111', status: 'complete' }] });
      const C = f.ctx; try { vm.runInContext('ATELIER_VERIF_DELAI.ms = 400', C); } catch (_) {}
      let appels = 0; C.verifierRepub = () => { appels++; return new Promise(() => {}); };
      const t = Date.now();
      const r = await Promise.race([f.envoyer({ from: 'vrm-badge', action: 'atelierVerifier', ids: ['1001', '1002'], tous: ['1001', '1002'] }, ONGLET), new Promise((ok2) => setTimeout(() => ok2('PAS DE RÉPONSE'), 4000))]);
      const ms = Date.now() - t;
      dit(r && r.ok === true && ms < 3000 && appels === 1, 'C1 la vérification qui ne revient jamais RÉPOND en ATELIER_VERIF_DELAI (le panneau n\'attend plus sans fin)', { r, ms });
      dit(r && r.paires && ['1001', '1002'].every((id) => r.paires[id] && r.paires[id].etat === 'pas-verifie' && /à temps/.test(r.paires[id].raison)) && r.lancer && r.lancer.ok === true, 'C1 chaque article « pas vérifié » AVEC la raison ; le départ reste permis (vérifié à son départ)', r);
      dit(f.j.diags.includes('repub_verif_delai'), 'C1 l\'échéance est comptée (repub_verif_delai)', f.j.diags.slice(-5));
    }
    // ── C2 : ce qui est jugé avant l'échéance est gardé.
    {
      const f = faireFond({ src: BG, connecte: UID, onglets: [{ id: 7, url: 'https://www.vinted.fr/member/111', status: 'complete' }] });
      const C = f.ctx; try { vm.runInContext('ATELIER_VERIF_DELAI.ms = 400', C); } catch (_) {}
      C.verifierRepub = (m) => { m.recu.push({ id: '1001', etat: 'a-corriger', corrections: [], manque: ['la taille'], question: null }); return new Promise(() => {}); };
      const r = await borne(f.envoyer({ from: 'vrm-badge', action: 'atelierVerifier', ids: ['1001', '1002'], tous: ['1001', '1002'] }, ONGLET));
      dit(r && r.ok && r.paires['1001'] && r.paires['1001'].etat === 'a-corriger' && r.paires['1002'] && r.paires['1002'].etat === 'pas-verifie' && r.lancer && r.lancer.ok === false && r.lancer.raison === 'a-corriger', 'C2 l\'article jugé « à corriger » avant l\'échéance est GARDÉ (départ fermé, dit) ; le reste « pas vérifié »', r);
    }
    // ── C3 : après l'échéance, aucune nouvelle lecture.
    {
      const f = faireFond({ src: BG, connecte: UID, onglets: [{ id: 7, url: 'https://www.vinted.fr/member/111', status: 'complete' }] });
      const C = f.ctx; let lectures = 0;
      C.apprendreRecetteVinted = async () => { lectures++; return { raison: 'banc' }; };
      C.gardeStricte = async () => null; C.lecturesFaitesHeure = async () => 0;
      const r = await C.verifierRepub({ uid: UID, ids: ['1001', '1002', '1003'], recu: [], fin: Date.now() - 1 });
      dit(r && r.accepte === true && lectures === 0 && r.paires.length === 3 && r.paires.every((p) => p.etat === 'pas-verifie' && /à temps/.test(p.raison)), 'C3 après l\'échéance, verifierRepub ne lit plus RIEN chez Vinted (chaque article « pas vérifié », dit)', { lectures, r });
      const r2 = await C.verifierRepub({ uid: UID, ids: ['1001'], recu: [], fin: Date.now() + 60000 });
      dit(lectures === 1 && r2.paires.length === 1, 'C3 avant l\'échéance, la lecture part comme avant', { lectures, r2 });
    }
    // ── C4 : une vérification qui répond garde sa forme.
    {
      const f = faireFond({ src: BG, connecte: UID, onglets: [{ id: 7, url: 'https://www.vinted.fr/member/111', status: 'complete' }] });
      const C = f.ctx;
      C.verifierRepub = async (m) => { const p = { id: '1001', etat: 'ok', corrections: [], manque: [] }; m.recu.push(p); return { accepte: true, etape: 'fait', paires: m.recu }; };
      const r = await borne(f.envoyer({ from: 'vrm-badge', action: 'atelierVerifier', ids: ['1001'], tous: ['1001'] }, ONGLET));
      dit(r && r.ok && r.paires['1001'].etat === 'ok' && r.lancer.ok === true && r.resume && r.resume.ok === 1 && !f.j.diags.includes('repub_verif_delai'), 'C4 une vérification qui répond : « ok », départ permis, aucune échéance comptée', r);
    }
    // ── C5 / C6 : l'aperçu = la sortie de photoReglee.
    {
      const f = faireFond({ src: BG, connecte: UID });
      const C = f.ctx; toile(C);
      const IMG = Buffer.from('IMAGE-INVENTEE-175', 'utf8');
      const vus = []; const f0 = C.fetch;
      C.fetch = async (u, o) => { vus.push(String(u)); if (/^https:\/\/images1\.vinted\.net\//.test(String(u))) return { ok: true, status: 200, blob: async () => new Blob([IMG], { type: 'image/webp' }) }; return f0(u, o); };
      const URLP = 'https://images1.vinted.net/t/test/f800/175.webp';
      const attendu = async (reg) => Buffer.from(await (await C.photoReglee(new Blob([IMG], { type: 'image/webp' }), C.reglagesPhotoSurs(reg))).arrayBuffer()).toString('base64');
      const miroir = { flipH: true, crop: '1:1', rot: 0, bright: 1, contrast: 1, sat: 1, zoom: 1 };
      const r1 = await borne(f.envoyer({ from: 'vrm-badge', action: 'atelierApercuPhoto', url: URLP, photo: miroir, photos: true }, ONGLET));
      const a1 = await attendu(miroir), a0 = await attendu(null);
      dit(r1 && r1.ok && r1.b64 === a1 && r1.type === 'image/jpeg', 'C5 l\'aperçu rend EXACTEMENT les octets de photoReglee(photo, reglagesPhotoSurs(SES réglages)) — la fonction de l\'envoi', { r1: r1 && { ok: r1.ok, n: r1.b64 && r1.b64.length, type: r1.type }, egal: r1 && r1.b64 === a1 });
      dit(r1 && r1.b64 !== a0 && /s:-1/.test(Buffer.from(r1.b64, 'base64').toString()) && r1.neutre === false, 'C5 le miroir change ce qui part (l\'après diffère de la photo d\'origine)', r1 && Buffer.from(r1.b64, 'base64').toString().slice(0, 200));
      const r2 = await borne(f.envoyer({ from: 'vrm-badge', action: 'atelierApercuPhoto', url: URLP, photo: miroir, photos: false }, ONGLET));
      dit(r2 && r2.ok && r2.b64 === a0 && r2.neutre === true, 'C5 « Modifier les photos » éteint ⇒ l\'aperçu est la photo telle qu\'elle part sans réglage (comme atelierPreparer)', r2 && { neutre: r2.neutre });
      const r3 = await borne(f.envoyer({ from: 'vrm-badge', action: 'atelierApercuPhoto', url: 'https://exemple.invalid/x.jpg', photo: miroir }, ONGLET));
      dit(r3 && r3.ok === false && r3.code === 'adresse' && !vus.some((u) => /exemple\.invalid/.test(u)), 'C6 seule une photo de Vinted est lue (une autre adresse : refusée, rien lu)', { r3, vus });
      dit(!f.j.vinted || !f.j.vinted.length, 'C6 aucune requête au site Vinted, aucune écriture', f.j.vinted);
    }
    // ── C7 : les gardes de la vérification restent.
    {
      const f = faireFond({ src: BG, connecte: UID });
      const r = await borne(f.envoyer({ from: 'vrm-badge', action: 'atelierVerifier', ids: ['1001'] }, { tab: { id: 9, url: 'https://www.leboncoin.fr/' } }));
      dit(r && r.ok === false && r.code === 'onglet', 'C7 hors de l\'onglet vinted.fr : refusé (garde inchangée)', r);
      const g = faireFond({ src: BG, connecte: null });
      const r2 = await borne(g.envoyer({ from: 'vrm-badge', action: 'atelierVerifier', ids: ['1001'] }, ONGLET));
      dit(r2 && r2.ok === false && r2.code === 'compte', 'C7 compte de l\'onglet pas lu : refusé (garde inchangée)', r2);
    }
  } catch (e) { ko++; console.log('❌ audit arrêté : ' + (e && e.stack || e)); }
  console.log(ko ? `\n❌ audit-republier-clair : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-republier-clair : ${ok} verts`);
  if (BG !== BG0) { try { fs.unlinkSync(BG); } catch (_) {} }
  process.exit(ko ? 1 : 0);
})();
