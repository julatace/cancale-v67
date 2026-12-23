#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT — ESSENTIEL LÉGER (23 déc. 2026, décisions de Julien relayées par le coordinateur)
//   E1 les flux hors offre (relevés, versements, porte-monnaie, avis laissés) : le VRAI background.js (scripts/_fond-vm.cjs)
//      ne les écrit pas quand le serveur dit Gratuit ou 9,99 € sans compta ; il les écrit à 19,99 €, en « pas su », sans
//      droits lus ; les autres lignes du même envoi partent toujours ; `_profile`, `_feedbacks`, `_membres` jamais coupés.
//   E2 les trois listes de motifs disent la même chose : la règle (plan-regle `FLUX_HORS_OFFRE`), l'extension, la migration 073
//      (écrite, PAS appliquée : BEFORE ⇒ NULL, jamais un DELETE).
//   E3 le Stock : fermé au Gratuit et à 9,99 €, ouvert à 19,99 €, 24,99 €, ancien solo, propriétaire ; « pas su » ⇒ ouvert ;
//      pas encore lu ⇒ attente (`stockDansOffreApp`).
//   E4 SA règle « où est mon numéro » : préfixe, dernier tiret, marques ; un prix n'est jamais un N° ; deux N° ⇒ ambigu ;
//      deux annonces présentes sous le même N° écrit ⇒ rien posé (`numerosAPoser`) ; titre et description contraires ⇒ rien.
//   E5 l'extension lit la description avec SA règle (`lectureNumeroDescription`, motif retenu de `main`).
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');
const BG = path.join(R, 'vinted-sync-extension', 'background.js');
const NE = path.join(R, 'src', 'numeroEcrit.js');
const SO = path.join(R, 'src', 'abonnement', 'stockOffre.js');

const MUTATIONS = {
  'flux-jamais-coupes': [BG, "  if (!fluxCoupesParOffre(o)) return list;\n", '  return list;\n'],
  'pas-su-coupe': [BG, "return !!(o && o.etat === 'lu' && (o.plan === 'gratuit' || o.plan === 'extension') && o.droits && o.droits.compta === false);", "return !!(o && (o.plan === 'gratuit' || o.plan === 'extension' || o.etat !== 'lu'));"],
  'profil-coupe': [BG, "  /^harvest_[1-9]\\d{0,19}_avis_laisses$/,\n", "  /^harvest_[1-9]\\d{0,19}_avis_laisses$/,\n  /^harvest_[1-9]\\d{0,19}_profile$/,\n"],
  'stock-ouvert': [SO, "return x.droits.stock ? { etat: 'oui', raison: null } : { etat: 'non', raison: 'offre' };", "return { etat: 'oui', raison: null };"],
  'stock-plan-ignore': [SO, "  return stockOuvert(plan) ? { etat: 'oui', raison: null } : { etat: 'non', raison: 'offre' };", "  return { etat: 'oui', raison: null };"],
  'doublons-poses': [NE, "    if (douteux.has(String(l.site || 'vinted') + ':' + String(l.id))) continue;\n", ''],
  'motif-ignore-ext': [BG, "VRM_NUMERO_ECRIT.lireNumeroTexte(texte.slice(0, 20000), 'description', _motifNumeroEcrit)", "VRM_NUMERO_ECRIT.lireNumeroTexte(texte.slice(0, 20000), 'description')"],
};

const copieMutee = (fichier, a, b, nom) => {
  const s = fs.readFileSync(fichier, 'utf8');
  if (!s.includes(a)) throw new Error('mutation non applicable : ' + nom);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-essentiel-'));
  // les imports relatifs d'un module ES : on recopie l'arbre utile (src + api/_lib) pour les fichiers de l'app.
  if (fichier === BG) { const p = path.join(dir, 'background.js'); fs.writeFileSync(p, s.replace(a, b)); return { bg: p }; }
  fs.cpSync(path.join(R, 'src'), path.join(dir, 'src'), { recursive: true, filter: (x) => !/node_modules/.test(x) });
  fs.cpSync(path.join(R, 'api', '_lib'), path.join(dir, 'api', '_lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, path.relative(R, fichier)), s.replace(a, b));
  return { racine: dir };
};

async function juger(mutation) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (!mutation) console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400))); };
  let bg = BG, racine = R;
  if (mutation) { const [f, a, b] = MUTATIONS[mutation]; const r = copieMutee(f, a, b, mutation); if (r.bg) bg = r.bg; if (r.racine) racine = r.racine; }
  const imp = (rel) => import(pathToFileURL(path.join(racine, rel)).href + (mutation ? '?m=' + mutation : ''));

  // ── E1 : le vrai background.js ─────────────────────────────────────────────────────────────────────────────────
  const U = '4242';
  const lignesEnvoi = () => [
    { id: `harvest_${U}_billing`, data: { capturedAt: 1, payload: { solde: 1 } } },
    { id: `harvest_${U}_releve_2026-12`, data: { capturedAt: 1, payload: [] } },
    { id: `harvest_${U}_versement_99`, data: { capturedAt: 1, payload: {} } },
    { id: `harvest_${U}_avis_laisses`, data: { capturedAt: 1, payload: [] } },
    { id: `harvest_${U}_profile`, data: { capturedAt: 1, payload: { login: 'x' } } },
    { id: `harvest_${U}_feedbacks`, data: { capturedAt: 1, payload: [] } },
    { id: `harvest_${U}_orders_sold`, data: { capturedAt: 1, payload: [] } },
  ];
  const HORS = [`harvest_${U}_billing`, `harvest_${U}_releve_2026-12`, `harvest_${U}_versement_99`, `harvest_${U}_avis_laisses`];
  const TOUJOURS = [`harvest_${U}_profile`, `harvest_${U}_feedbacks`, `harvest_${U}_orders_sold`];
  const droits = (compta) => ({ plateformes: ['vinted'], kops: false, filigrane: false, numerosVrm: false, compta, stock: compta });
  const envoyer = async (abonnement) => {
    const f = faireFond({ src: bg, vrm: async (e) => (e.mode === 'abonnement' ? abonnement : null) });
    let r = null;
    try { r = await f.ctx.supabaseUpsert('app_data', lignesEnvoi(), 'id'); } catch (e) { r = 'err:' + e.message; }
    return { ecrites: Object.keys(f.lignes), r };
  };
  const cas = [
    ['Gratuit', { status: 200, body: { ok: true, obligatoire: true, plan: 'gratuit', droits: droits(false), quotas: {} } }, true],
    ['Essentiel 9,99 €', { status: 200, body: { ok: true, obligatoire: true, plan: 'extension', droits: droits(false) } }, true],
    ['Tout VRM 19,99 €', { status: 200, body: { ok: true, obligatoire: true, plan: 'pro', droits: droits(true) } }, false],
    ['9,99 € sans le droit compta lu (vieux serveur)', { status: 200, body: { ok: true, obligatoire: true, plan: 'extension', droits: { plateformes: ['vinted'] } } }, false],
    ['serveur muet (pas su)', { reseau: true }, false],
    ['abonnement pas encore exigé', { status: 200, body: { ok: true, obligatoire: false, plan: null } }, false],
  ];
  for (const [nom, ab, coupe] of cas) {
    const { ecrites, r } = await envoyer(ab);
    const horsEcrites = HORS.filter((id) => ecrites.includes(id));
    const toujours = TOUJOURS.every((id) => ecrites.includes(id));
    dit(toujours && (coupe ? horsEcrites.length === 0 : horsEcrites.length === HORS.length),
      `E1 ${nom} : ${coupe ? 'relevés, versements, porte-monnaie et avis laissés NON écrits' : 'tout est écrit (rien coupé)'} ; profil, avis reçus, ventes toujours écrits`, { ecrites, r });
  }

  // ── E2 : trois listes, une règle ───────────────────────────────────────────────────────────────────────────────
  const P = await imp('api/_lib/plan-regle.js');
  const ids = ['billing', 'forme_releve', 'releve_2026-12', 'versement_12', 'avis_laisses', 'profile', 'feedbacks', 'membres', 'orders_sold', 'billingx', 'releve_'].map((x) => `harvest_${U}_${x}`).concat(['vinted_main', 'harvest_x_billing']);
  // la liste de l'extension, telle qu'écrite dans background.js (une `const`, hors du contexte du fond) : évaluée telle quelle.
  const blocExt = (/const FLUX_HORS_OFFRE_EXT = (\[[^]*?\]);/.exec(fs.readFileSync(bg, 'utf8')) || [])[1] || '[]';
  const listeExt = new Function('return ' + blocExt)();
  const sql = fs.readFileSync(path.join(R, 'supabase', 'migrations', '073-flux-legers.sql'), 'utf8');
  const motifsSql = [...sql.matchAll(/new\.id ~ '([^']+)'/g)].map((m) => new RegExp(m[1]));
  const vRegle = ids.map((id) => P.familleFluxHorsOffre(id) != null && P.fluxHorsOffre('extension', id) && P.fluxHorsOffre('gratuit', id) && !P.fluxHorsOffre('pro', id) && !P.fluxHorsOffre(null, id)), vExt = ids.map((id) => listeExt.some((re) => re.test(id))), vSql = ids.map((id) => motifsSql.some((re) => re.test(id)));
  dit(motifsSql.length >= 1 && JSON.stringify(vRegle) === JSON.stringify(vExt) && JSON.stringify(vRegle) === JSON.stringify(vSql) && JSON.stringify(vRegle.slice(0, 5)) === '[true,true,true,true,true]' && !vRegle.slice(5).some(Boolean),
    'E2 la règle, l’extension et la migration 073 coupent les mêmes lignes (et jamais profil, avis reçus, membres, ventes)', { vRegle, vExt, vSql });
  dit(/before insert or update on public\.app_data/i.test(sql) && /return null;/i.test(sql) && !/\bdelete\s+from\b/i.test(sql.replace(/--.*$/gm, '')) && /obligatoire/.test(sql),
    'E2 migration 073 : BEFORE ⇒ NULL (rien n’est écrit, rien n’est supprimé), seulement une fois l’abonnement exigé');

  // ── E3 : le Stock ──────────────────────────────────────────────────────────────────────────────────────────────
  const S = await imp('src/abonnement/stockOffre.js');
  const ab = (plan, extra = {}) => ({ ok: true, obligatoire: true, plan, ...extra });
  const st = (x) => { const r = S.stockDansOffreApp(x); return r && typeof r === 'object' ? r.etat : r; };
  const v3 = {
    gratuit: st(ab('gratuit', { droits: { stock: false } })), extension: st(ab('extension', { droits: { stock: false } })),
    extensionSansDroits: st(ab('extension')), pro: st(ab('pro', { droits: { stock: true } })), illimite: st(ab('illimite')),
    solo: st(ab('solo')), proprio: st({ ok: true, proprietaire: true, plan: 'extension' }), pasSu: st(null), attente: st(undefined),
  };
  dit(v3.gratuit === 'non' && v3.extension === 'non' && v3.extensionSansDroits === 'non' && v3.pro === 'oui' && v3.illimite === 'oui' && v3.solo === 'oui' && v3.proprio === 'oui' && v3.pasSu === 'oui' && v3.attente === 'attente',
    'E3 Stock : fermé au Gratuit et à 9,99 € ; ouvert à 19,99 €, 24,99 €, ancien solo, propriétaire ; pas su ⇒ ouvert ; pas lu ⇒ attente', v3);

  // ── E4 : SA règle ──────────────────────────────────────────────────────────────────────────────────────────────
  const N = await imp('src/numeroEcrit.js');
  const lt = (t, motif) => N.lireNumeroTexte(t, 'titre', motif);
  const a1 = lt('Air Max 90 SKU: 214', { type: 'prefixe', prefixe: 'SKU' }), a2 = lt('Air Max 90 - 214', { type: 'apresTiret' }), a3 = lt('Air Max 90 - 42 €', { type: 'apresTiret' }),
    a4 = lt('SKU 12 SKU 13', { type: 'prefixe', prefixe: 'SKU' }), a5 = lt('Air Max 90 N° 77', null), a6 = lt('Air Max 90 214', null);
  dit(a1.etat === 'lu' && a1.cle === '214' && a2.etat === 'lu' && a2.cle === '214' && a3.etat !== 'lu' && a4.etat === 'ambigu' && a5.etat === 'lu' && a5.cle === '77' && a6.etat !== 'lu' && N.motifValide({ type: 'prefixe', prefixe: '' }) === null,
    'E4 SA règle : après le préfixe, après le dernier tiret, les marques ; un prix n’est jamais un N° ; deux N° ⇒ ambigu', [a1, a2, a3, a4, a5, a6].map((x) => x.etat + ':' + (x.cle || '')));
  const c1 = N.lireNumeroEcrit({ titre: 'Nike N° 12', descriptionLue: { etat: 'lu', cle: '13', source: 'description' }, ou: ['titre', 'description'] });
  dit(c1.etat !== 'lu', 'E4 titre et description contraires ⇒ rien n’est lu', c1);
  const lignes = [
    { id: 'a', site: 'vinted', titre: 'Paire A N° 50', lecture: N.lireNumeroEcrit({ titre: 'Paire A N° 50' }), presente: true, numerotable: true },
    { id: 'b', site: 'vinted', titre: 'Paire B N° 50', lecture: N.lireNumeroEcrit({ titre: 'Paire B N° 50' }), presente: true, numerotable: true },
    { id: 'c', site: 'vinted', titre: 'Paire C N° 51', lecture: N.lireNumeroEcrit({ titre: 'Paire C N° 51' }), presente: true, numerotable: true },
  ];
  const ap = N.apercuNumeroEcrit(lignes, { reprenable: () => true });
  let poses = null; try { poses = N.numerosAPoser(ap); } catch (e) { poses = 'err:' + e.message; }
  const posesIds = Array.isArray(poses) ? poses.map((p) => p.id) : poses && typeof poses === 'object' ? Object.keys(poses) : poses;
  dit(ap.doublons.length === 1 && Array.isArray(posesIds) && !posesIds.includes('a') && !posesIds.includes('b') && posesIds.includes('c'),
    'E4 deux annonces présentes sous le même N° écrit ⇒ rien posé pour elles (« à vérifier ») ; l’autre l’est', { doublons: ap.doublons, posesIds });

  // ── E5 : l'extension lit la description avec SA règle ──────────────────────────────────────────────────────────
  const f5 = faireFond({ src: bg });
  f5.ctx.numeroEcritAllume({ vrm_numero_ecrit: { actif: true, ou: ['description'], motif: { type: 'prefixe', prefixe: 'ART' } } });
  const l5 = f5.ctx.lectureNumeroDescription('Très bonne paire.\nART 318');
  const f6 = faireFond({ src: bg });
  const l6 = f6.ctx.lectureNumeroDescription('Très bonne paire.\nART 318');
  dit(l5 && l5.etat === 'lu' && l5.cle === '318' && !(l6 && l6.etat === 'lu' && l6.cle === '318'),
    'E5 l’extension lit la description avec SA règle (retenue de `main`) ; sans règle, « ART 318 » n’est pas pris', { l5, l6 });

  return ko;
}

(async () => {
  if (process.argv.includes('--prouve')) {
    let rate = 0;
    for (const m of Object.keys(MUTATIONS)) {
      let ko; try { ko = await juger(m); } catch (e) { ko = 'erreur: ' + e.message; }
      const rouge = typeof ko === 'number' ? ko > 0 : !/non applicable/.test(String(ko));
      console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${typeof ko === 'number' ? ko + ' rouge(s)' : ko}`);
      if (!rouge) rate++;
    }
    console.log(rate ? `\n❌ ${rate} mutation(s) restée(s) verte(s)` : '\n✅ chaque mutation rend l’audit rouge');
    process.exit(rate ? 1 : 0);
  }
  const ko = await juger(null);
  console.log(ko ? `\n❌ audit-essentiel-leger : ${ko} rouge(s)` : '\n✅ audit-essentiel-leger : tout est vert');
  process.exit(ko ? 1 : 0);
})();
