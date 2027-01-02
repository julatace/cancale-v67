#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  29 déc. (robot-anim) — LE ROBOT NE CRIE JAMAIS AU LOUP.
//  Julien : « Le robot doit arrêter d'annoncer des blocages côté Vinted quand c'est pas vrai, il doit rassurer le client. »
//  Une phrase « Vinted a refusé / demandé de ralentir / bloqué » ne sort que d'un VRAI signal de CE compte (un 403/429 reçu, qui
//  pose la pause ; un drapeau lu chez Vinted). Nos propres limites (50/h, 15/h, jour, discrétion), le sas des favoris (VRM qui
//  garde la main), une pause de cause inconnue, un onglet fermé, une session à renouveler : jamais dits comme un blocage de Vinted.
//  On EXÉCUTE les vraies règles de l'app (src/robotJournal.js + ses textes) et le vrai `background.js` (scripts/_fond-vm.cjs).
//    node scripts/audit-robot-pas-de-faux-blocage.cjs [--arbre <dossier>]   (--arbre : le code d'avant, il doit être ROUGE)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
const R = arg('--arbre') ? path.resolve(arg('--arbre')) : path.join(__dirname, '..');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
let ko = 0, n = 0;
const dit = (ok, quoi, detail) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? `\n     ${detail}` : ''}`); };
// « Vinted » nommé comme l'auteur d'un frein ou d'un blocage, dans les 5 langues.
const ACCUSE = /vinted|bloqu|block|bloque|blocc|sperr|gesperrt/i;
// Un refus, un frein ou un blocage dits (« Vinted vient d'être ouvert » n'accuse personne).
const REFUS = /refus|refused|rechaz|rifiut|abgelehnt|ralentir|slow down|despacio|rallentare|langsamer|bloqu|block|sperr|freine|frena|bremst/i;
const BLOCAGE = /bloqu|blocked|bloquead|bloccat|gesperrt|Sperre(?! deines)|freine|frena|bremst|rallenta(?!re)/i;

(async () => {
  const imp = (p) => import(pathToFileURL(path.join(R, p)).href);
  const RJ = await imp('src/robotJournal.js');
  const TAB = {};
  for (const l of LANGUES) {
    TAB[l] = Object.assign({}, (await imp(`src/i18n/langues/${l}/robotJournal.js`)).default, (await imp(`src/i18n/langues/${l}/robotFavoris15dec.js`)).default);
  }
  const T0 = Date.UTC(2026, 11, 29, 9, 0, 0);
  const tr = (l) => (k, v) => { const t = TAB[l][k]; return typeof t === 'string' ? t.replace(/\{(\w+)\}/g, (m, x) => (v && v[x] != null ? String(v[x]) : m)) : k; };
  const texte = (faits, l = 'fr') => { const m = RJ.rjMaintenant(faits, T0); return { cle: m.cle, t: RJ.rjTexte(m, tr(l), l === 'fr' ? 'fr-FR' : l, T0) }; };
  const base = { site: 'vinted', relie: true, ta: 0, file: { pause: '', cours: null, prochain: null, n: 0 } };

  // ── A. « Maintenant » du robot : nos limites et un « pas su » ne nomment jamais Vinted ─────────────────────────────────────
  const propres = {
    'A1 limite de l’heure (nos 50/h)': Object.assign({}, base, { sante: { raison: 'plafond_heure', reprise: T0 + 1800e3 }, pause: null }),
    'A2 limite du jour': Object.assign({}, base, { sante: { raison: 'plafond_jour' }, pause: null }),
    'A3 pause posée sans statut lu (cause pas sue)': Object.assign({}, base, { sante: { raison: 'ok' }, pause: { jusqua: T0 + 900e3, statut: 0 } }),
    'A4 prudence de VRM': Object.assign({}, base, { sante: { raison: 'prudence', jusqua: T0 + 3600e3 }, pause: null }),
    'A5 rien de lu (pas su)': { site: 'vinted' },
    'A6 extension pas reliée': Object.assign({}, base, { relie: false }),
  };
  for (const [quoi, f] of Object.entries(propres)) {
    for (const l of LANGUES) {
      const { cle, t } = texte(f, l);
      if (!ACCUSE.test(t)) continue;
      dit(false, `${quoi} [${l}] ne nomme ni Vinted ni un blocage`, `${cle} → « ${t} »`);
    }
    dit(LANGUES.every((l) => !ACCUSE.test(texte(f, l).t)), `${quoi} : ni « Vinted » ni « bloqué » (5 langues)`, LANGUES.map((l) => texte(f, l).t).join(' | '));
  }
  // ── B. Un VRAI 403 / 429 : la pause est dite, avec Vinted nommé, sans « bloqué », et « rien à faire » ───────────────────────
  for (const st of [403, 429]) {
    const f = Object.assign({}, base, { sante: { raison: 'ok' }, pause: { jusqua: T0 + 900e3, statut: st } });
    const r = texte(f, 'fr');
    dit(r.cle === 'm_pause_' + st && /Vinted/.test(r.t) && /reprise à \d/.test(r.t) && !/discrétion/.test(r.t) && /rien à faire/.test(r.t), `B ${st} réel : Vinted nommé + l’heure de reprise + rien à faire (2 janv. : plus « pause de discrétion »)`, r.t);
    dit(LANGUES.every((l) => !BLOCAGE.test(texte(f, l).t)), `B ${st} réel : jamais « bloqué » ni « freine » (5 langues)`, LANGUES.map((l) => texte(f, l).t).join(' | '));
  }
  // ── C. Les arrêts des favoris qui sont NOS limites ne parlent pas d'un refus de Vinted ───────────────────────────────────────
  const NOS = ['arret_quota', 'arret_quota_0', 'arret_quota_n', 'arret_actions_n', 'arret_jour', 'arret_onglet', 'arret_attente_ouverture', 'arret_attente_autre', 'arret_attente_serie', 'arret_attente_pause', 'arret_attente_pause_0'];
  for (const l of LANGUES) {
    const fautes = NOS.map((k) => ['robotfav.' + k, TAB[l]['robotfav.' + k]]).filter(([, t]) => typeof t === 'string' && REFUS.test(t));
    dit(!fautes.length, `C [${l}] nos limites des favoris ne parlent ni d’un refus ni d’un blocage`, fautes.map(([k, t]) => `${k} : ${t}`).join(' | '));
  }
  // ── D. Aucune phrase de pause du robot ne dit « bloqué » / « freine » (le blocage se lit : m_banni, m_restreint seuls) ─────────
  for (const l of LANGUES) {
    const fautes = Object.entries(TAB[l]).filter(([k, t]) => /^(rj\.(e|m|d)_pause|robotfav\.arret_vinted)/.test(k) && BLOCAGE.test(String(t)));
    dit(!fautes.length, `D [${l}] les pauses se disent « pause », jamais « bloqué » ni « freine »`, fautes.map(([k, t]) => `${k} : ${t}`).join(' | '));
  }
  // ── E. Les phrases de la pause de cause inconnue ne l'attribuent pas à Vinted ──────────────────────────────────────────────
  for (const l of LANGUES) {
    const fautes = ['rj.e_pause', 'rj.e_pause_0', 'rj.m_pause'].filter((k) => /vinted/i.test(String(TAB[l][k] || '')));
    dit(!fautes.length, `E [${l}] pause sans statut lu : pas attribuée à Vinted`, fautes.map((k) => `${k} : ${TAB[l][k]}`).join(' | '));
  }

  // ── F. L'extension (le VRAI background.js) ──────────────────────────────────────────────────────────────────────────────
  const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
  const F = faireFond({ src: path.join(R, 'vinted-sync-extension', 'background.js') });
  const X = F.ctx;
  // F1. Le sas des favoris (VRM garde la main pendant un envoi) : la requête est retenue, rien ne part — et ce N'EST PAS Vinted.
  X.sasFavorisActif = async () => true;
  let partis = 0;
  const rs = await X.requeteVinted('api', async () => { partis++; return { status: 200, ok: true, json: {} }; }, { vinted_user_id: '111', domain: 'www.vinted.fr' });
  dit(rs && rs.pause === true && rs.sas === true && partis === 0, 'F1 sas des favoris : retenue, rien ne part (garde-fou inchangé)', JSON.stringify(rs));
  const s1 = X.distSens(Object.assign({}, rs, { accepte: undefined }));
  dit(s1 && s1.code !== 'vinted-pause' && s1.etat === 'attendre', 'F2 sas des favoris : la commande ATTEND, jamais « pause de Vinted »', JSON.stringify(s1));
  dit(!/ralentir|bloqu|freine/i.test(String(s1 && s1.raison)), 'F3 sas des favoris : la raison ne dit ni « ralentir » ni « bloqué »', String(s1 && s1.raison));
  // F4. Un VRAI 403 de Vinted : la pause est POSÉE (garde-fou inchangé), la suivante est retenue, dite comme une pause de discrétion.
  X.sasFavorisActif = async () => false;
  const r403 = await X.requeteVinted('api', async () => ({ status: 403, ok: false, json: null }), { vinted_user_id: '111', domain: 'www.vinted.fr' });
  await new Promise((r) => setTimeout(r, 30));
  const pv = await X.pauseVinted();
  dit(r403 && r403.status === 403 && pv && Number(pv.statut) === 403 && pv.resteMs > 0, 'F4 vrai 403 : la pause est posée (garde-fou intact)', JSON.stringify(pv));
  let partis2 = 0;
  const rp = await X.requeteVinted('api', async () => { partis2++; return { status: 200, ok: true }; }, { vinted_user_id: '111', domain: 'www.vinted.fr' });
  dit(rp && rp.pause === true && !rp.sas && partis2 === 0, 'F5 pendant la pause : rien ne part', JSON.stringify(rp));
  const s2 = X.distSens(Object.assign({}, rp, { rienParti: true, accepte: undefined }));   // (le geste la note « rien n'est parti », comme le sas)
  dit(s2 && s2.code === 'vinted-pause' && s2.etat === 'attendre', 'F6 pendant la vraie pause : « pause de Vinted », la commande attend', JSON.stringify(s2));
  dit(/Vinted a refusé une demande/.test(String(rp.raison)) && /pause/i.test(String(rp.raison)) && !/bloqu|freine|ralentir/i.test(String(rp.raison)), 'F7 la raison d’un 403 dit ce qui s’est passé (une demande refusée), calmement', String(rp.raison));
  // F8. Un délai / un réseau muet n'est jamais une pause de Vinted.
  const pAvant = JSON.stringify(await X.lirePauseVinted());
  await X.chrome.storage.local.set({ vrmPauseVinted: {} });
  const rr = await X.requeteVinted('api', async () => ({ status: 0, ok: false, json: null }), { vinted_user_id: '111', domain: 'www.vinted.fr' });
  const pv2 = await X.pauseVinted();
  dit(!pv2 && rr && !rr.pause, 'F8 réseau muet (statut 0) : aucune pause posée, rien d’attribué à Vinted', `${pAvant} → ${JSON.stringify(pv2)}`);
  const s3 = X.distSens({ ok: false, status: 0, rienParti: true, accepte: undefined });
  dit(s3.code !== 'vinted-pause', 'F9 rien de parti sans pause : jamais « pause de Vinted »', JSON.stringify(s3));

  console.log(`\n${ko ? '❌' : '✅'} robot-pas-de-faux-blocage : ${n - ko}/${n}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ audit-robot-pas-de-faux-blocage :', e && e.stack || e); process.exit(1); });
