#!/usr/bin/env node
// ── audit-ext-arrive-bientot — Leboncoin et Vestiaire « J'arrive bientôt » (24 déc., train ext 18, `arrivebientot`) ──
// Julien : « si on la connecte à Vestiaire Collective ou Le Bon Coin, le robot met "J'arrive bientôt", qu'on puisse quand
// même se connecter ». Exécute les VRAIES fonctions (extraites telles quelles) :
//   B1 `siteBientot` (background.js) : fermé SEULEMENT si le serveur l'a dit (offre lue, `ouvertes` lue, site absent) ;
//      pas su (offre pas lue, liste absente) ⇒ false ; Vinted jamais « bientôt » ; un site ouvert (propriétaire) ⇒ false ;
//   B2 `offreDeReponse` lit `ouvertes` du serveur, filtre l'inconnu, absente ⇒ null ;
//   B3 l'Accueil (vrm-accueil.js, rendu réel) : la ligne du site dit « J'arrive bientôt », garde son lien (se connecter),
//      le compte connecté reste nommé ; « Ici, je peux » sur ce site ne promet AUCUN geste ;
//   B4 `accueilEtat` pose `bientot` par `siteBientot` sur l'offre du panneau ; B5 les textes existent dans les 5 langues.
//   node scripts/audit-ext-arrive-bientot.cjs [--prouve]   (--prouve : chaque mutation doit rougir)
const path = require('path'), fs = require('fs'), vm = require('vm');
const R = path.join(__dirname, '..');
const FOND = 'vinted-sync-extension/background.js', ACC = 'vinted-sync-extension/vrm-accueil.js', UI = 'vinted-sync-extension/vrm-ui.js';
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');

function juger(src, bavard) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + m + (!c && d != null ? ' — ' + String(d).slice(0, 300) : '')); };
  const fond = src[FOND];
  // B1
  const mB = /\nfunction siteBientot\(o, site\) \{[\s\S]*?\n\}\n/.exec(fond);
  let SB = null;
  // eslint-disable-next-line no-new-func
  try { SB = mB ? new Function(mB[0] + '\nreturn siteBientot;')() : null; } catch (_) { SB = null; }
  dit(!!SB, 'B1 siteBientot existe');
  if (SB) {
    const client = { etat: 'lu', ouvertes: ['vinted'] }, proprio = { etat: 'lu', ouvertes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] };
    dit(SB(client, 'leboncoin') === true && SB(client, 'vestiaire') === true, 'B1 client (Vinted seul) : Leboncoin et Vestiaire « bientôt »');
    dit(SB(client, 'vinted') === false && SB({ etat: 'lu', ouvertes: [] }, 'vinted') === false, 'B1 Vinted n’est jamais « bientôt » (même une liste vide ne le ferme pas)');
    dit(SB(proprio, 'leboncoin') === false && SB(proprio, 'vestiaire') === false, 'B1 un site ouvert à ce compte (propriétaire) n’est pas « bientôt »');
    dit(SB(null, 'leboncoin') === false && SB({ etat: 'pas-su' }, 'leboncoin') === false && SB({ etat: 'lu', ouvertes: null }, 'leboncoin') === false && SB({ etat: 'libre', plan: null }, 'vestiaire') === false,
      'B1 pas su (offre pas lue, liste absente, libre) ⇒ jamais « bientôt » sur une supposition');
  }
  // B2
  const mL = /\nfunction plateformesDeReponse\(j\) \{[\s\S]*?\n\}\n/.exec(fond), mO = /\nfunction offreDeReponse\(j, at\) \{[\s\S]*?\n\}\n/.exec(fond);
  let OD = null;
  // eslint-disable-next-line no-new-func
  // 5.802 (`apercuapp`) : offreDeReponse lit aussi la portée de l'app — le VRAI bloc du fond (PORTEES_APP … apercuAppDe) est posé avec elle.
  const mP = /\nconst PORTEES_APP = [\s\S]*?\nfunction apercuAppDe\(j\) \{[\s\S]*?\n\}\n/.exec(fond);
  try { OD = mO ? new Function('OFFRE_PLANS', 'planTout', 'OFFRE_ACTIONS', 'entierOuNull', 'offreRepart', 'VUES_VOIR_COMME_EXT', 'GARDES_APP', (mP ? mP[0] : '') + (mL ? mL[0] : '') + mO[0] + '\nreturn offreDeReponse;')(['gratuit', 'extension', 'pro', 'illimite'], () => true, [], (x) => (Number.isInteger(x) ? x : null), () => null, [], require('../src/abonnement/lectureSeule.js')) : null; } catch (_) { OD = null; }
  if (!OD) dit(false, 'B2 offreDeReponse existe');
  else {
    const base = { ok: true, plan: 'pro', droits: { plateformes: ['vinted'] } };
    const a = OD({ ...base, ouvertes: ['vinted', 'bidule', 'leboncoin'] }, 1), b = OD(base, 1);
    dit(a && JSON.stringify(a.ouvertes) === '["vinted","leboncoin"]' && b && b.ouvertes === null, 'B2 `ouvertes` lue du serveur (l’inconnu écarté) ; absente ⇒ null', JSON.stringify({ a: a && a.ouvertes, b: b && b.ouvertes }));
  }
  // B3 — l'Accueil, rendu réel
  const ctx = { globalThis: null, document: { documentElement: { lang: 'fr' } }, navigator: { language: 'fr' }, matchMedia: () => ({ matches: false }), chrome: { runtime: {} }, console };
  ctx.globalThis = ctx; ctx.window = ctx; ctx.self = ctx;
  let A = null;
  try { vm.createContext(ctx); vm.runInContext(src[UI], ctx); vm.runInContext(src[ACC], ctx); A = ctx.VRM_ACCUEIL; } catch (e) { A = null; }
  if (!A) dit(false, 'B3 l’Accueil se charge');
  else {
    const e = { t: 1, lien: { etat: 'connecte' }, sites: [{ site: 'vinted', onglets: 1, compte: { id: '1', nom: 'banc' } }, { site: 'leboncoin', onglets: 1, compte: { id: 'lbc:9', nom: 'vendeur_lbc' }, autorise: true, bientot: true }, { site: 'vestiaire', onglets: 0, compte: null, autorise: true, bientot: true }] };
    let h = ''; try { h = A.html(e, e, { site: 'leboncoin', telephone: false }); } catch (_) { h = ''; }
    const bloc = (s) => { const m = new RegExp('<(?:a|div) class="ac-rg"[^>]*data-ac-site="' + s + '"[\\s\\S]*?</(?:a|div)>').exec(h); return m ? m[0] : ''; };
    const lbc = bloc('leboncoin'), vc = bloc('vestiaire'), vin = bloc('vinted');
    dit(/data-ac-bientot/.test(lbc) && /J’arrive bientôt/.test(lbc) && /vendeur_lbc/.test(lbc) && /href="https:\/\/www\.leboncoin\.fr/.test(lbc), 'B3 Leboncoin : « J’arrive bientôt », le compte connecté nommé, le lien gardé (se connecter)', lbc);
    dit(/data-ac-bientot/.test(vc) && /J’arrive bientôt/.test(vc) && /href="https:\/\/fr\.vestiairecollective\.com/.test(vc), 'B3 Vestiaire pas connecté : « J’arrive bientôt », le lien gardé', vc);
    dit(!/data-ac-bientot/.test(vin) && !/J’arrive bientôt/.test(vin), 'B3 Vinted : sa ligne d’avant');
    const peux = (/<section class="ac-sec" data-ac-peux="leboncoin"[\s\S]*?<\/section>/.exec(h) || [''])[0];
    dit(/data-ac-bientot/.test(peux) && !/data-ac-peut=/.test(peux), 'B3 « Ici, je peux » sur Leboncoin : aucun geste promis, « J’arrive bientôt »', peux);
    let h2 = ''; try { h2 = A.html(e, e, { site: 'vinted', telephone: false }); } catch (_) { h2 = ''; }
    dit(/data-ac-peut="p_republier"/.test(h2), 'B3 sur Vinted, « Ici, je peux » garde ses gestes');
    const e3 = { ...e, sites: e.sites.map((x) => (x.site === 'vestiaire' ? { ...x, autorise: false } : x)) };
    let h3 = ''; try { h3 = A.html(e3, e3); } catch (_) { h3 = ''; }
    const vc3 = (new RegExp('<div class="ac-rg" data-ac-site="vestiaire"[\\s\\S]*?</div>').exec(h3) || [''])[0];
    dit(/data-ac-autoriser="vestiaire"/.test(vc3) && /J’arrive bientôt/.test(vc3), 'B3 pas autorisé : « Autoriser » reste (se connecter reste possible), dit « J’arrive bientôt »', vc3);
  }
  // B4
  const mA = /\nasync function accueilEtat\(\) \{[\s\S]*?\n\}\n/.exec(fond);
  dit(mA && /for \(const x of sites\) if \(siteBientot\(o, x\.site\)\) x\.bientot = true;/.test(mA[0]) && /o = await offrePanneau\(\)/.test(mA[0]), 'B4 accueilEtat pose `bientot` par siteBientot sur l’offre du panneau');
  // B5
  const T = src[ACC];
  const langues = ['bientot', 'bientot_nom', 'bientot_peux'].every((k) => { const m = new RegExp(`\\n\\s*${k}: \\{([^\\n]*)\\}`).exec(T); return m && ['fr', 'en', 'es', 'it', 'de'].every((l) => new RegExp(`\\b${l}: '`).test(m[1])); });
  dit(langues, 'B5 les trois textes existent dans les 5 langues');
  return ko;
}

const MUTATIONS = {
  'passu-ferme': [FOND, "  if (!o || o.etat !== 'lu' || !Array.isArray(o.ouvertes)) return false;", "  if (!o || o.etat !== 'lu' || !Array.isArray(o.ouvertes)) return true;"],
  'vinted-bientot': [FOND, "  if (s === 'vinted' || !['leboncoin', 'vestiaire', 'ebay'].includes(s)) return false;", "  if (!['vinted', 'leboncoin', 'vestiaire', 'ebay'].includes(s)) return false;"],
  'ouvertes-ignorees': [FOND, "  const ouvertes = Array.isArray(j.ouvertes) ?", "  const ouvertes = false ?"],
  'peux-promis': [ACC, "    if (fiche && fiche.bientot === true) return", "    if (false) return"],
  'lien-retire': [ACC, "      const sous = x.bientot ? (x.compte ? T('bientot_nom', { c: nom }) : T('bientot'))", "      if (x.bientot) return '';\n      const sous = x.bientot ? (x.compte ? T('bientot_nom', { c: nom }) : T('bientot'))"],
  'accueil-sans': [FOND, "for (const x of sites) if (siteBientot(o, x.site)) x.bientot = true;", "for (const x of sites) if (false) x.bientot = true;"],
};

const args = process.argv.slice(2);
const src0 = { [FOND]: lire(FOND), [ACC]: lire(ACC), [UI]: lire(UI) };
const ko = juger(src0, true);
let rouges = 0;
if (args.includes('--prouve')) {
  console.log('── mutations (chacune doit rougir) ──');
  for (const [nom, [f, avant, apres]] of Object.entries(MUTATIONS)) {
    const src = { ...src0 };
    if (!src[f].includes(avant)) { console.log(`❌ mutation ${nom} : ancre introuvable`); continue; }
    src[f] = src[f].replace(avant, apres);
    const r = juger(src, false) > 0;
    if (r) rouges++;
    console.log(`${r ? '✅' : '❌'} mutation ${nom} ⇒ ${r ? 'rouge' : 'encore vert'}`);
  }
  console.log(`${rouges === Object.keys(MUTATIONS).length ? '✅' : '❌'} ${rouges}/${Object.keys(MUTATIONS).length} mutations rougissent`);
}
console.log(ko ? `❌ audit-ext-arrive-bientot : ${ko} rouge(s)` : '✅ audit-ext-arrive-bientot : tout est vert');
process.exit(ko || (args.includes('--prouve') && rouges !== Object.keys(MUTATIONS).length) ? 1 : 0);
