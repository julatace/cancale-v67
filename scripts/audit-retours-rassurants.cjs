// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LE RETOUR D'UNE ACTION RASSURE SUR L'ÉTAT RÉEL (11 déc., ext. 5.599 `retourrassurant`)
//         node scripts/audit-retours-rassurants.cjs [--recopie] [--prouve] [--src background.js]
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « quand une action ne réussit pas sur l'extension, on a un pop-up […] que ça rassure bien la personne en
// disant que l'annonce est toujours bien en ligne ». Mais « toujours en ligne » ne se dit QUE si c'est PROUVÉ (§5 : mieux
// vaut un blanc qu'un faux). Cet audit EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) :
//   1. la règle `echecRassurant` : les trois issues (intact · changé · pas su) pour chaque action et chaque étape ;
//      une relecture ratée ne dit JAMAIS « toujours en ligne », « prix inchangé », « toujours visible » (balayage) ;
//   2. le vrai écouteur : une action du panneau qui échoue (republication à chaque étape, masquer, prix rangé) reçoit
//      SON retour, rangé dans `vrmRetours`, avec la phrase de l'état RELU (faux Vinted : en ligne · 500 · 404) ;
//   3. les moteurs : une commande de VRM (`retourDistance`) et la fin d'une série de favoris (`retourFinFavoris`) ;
//      un « rangé » (prix mis en file) n'est JAMAIS un « réussi » ;
//   4. l'app : `retoursAMontrer` (jamais un geste automatique, jamais « en cours »), une commande sans retour à plat ⇒
//      aucun retour (jamais « réussi » deviné de `etat: fait`) ;
//   5. les mots : chaque phrase rendue existe en cinq langues ; aucune ne dit « paire » ; la copie de l'app
//      (src/retourAction/textes.gen.js) est celle de vrm-ui.js (`--recopie` la refabrique).
// `--prouve` : trois mutations ⇒ chacune doit rendre l'audit ROUGE : « toujours en ligne » sans relecture ; un rangé
// dit « réussi » ; l'app qui montre un retour automatique.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const recopie = require('./_retours-recopie.cjs');
const R = path.join(__dirname, '..');

const UID = '4242', ID = '777001', ID2 = '777002';

async function juger(src, opts = {}) {
  let ko = 0;
  const dit = (c, m) => { if (!c) ko++; if (!opts.muet) console.log((c ? '  ✅ ' : '  ❌ ') + m); };

  // ── 1. LA RÈGLE (pure) ─────────────────────────────────────────────────────────────────────────────────────────
  const f0 = faireFond({ src, connecte: UID });
  const E = (a, c) => f0.ctx.echecRassurant(a, c);
  const cas = [
    ['republier coffre + relue en ligne', E('republier', { code: 'reseau', etape: 'coffre', lu: { enLigne: true } }), 'intact', 'intact_enligne', 'reessayer'],
    ['republier coffre, relecture ratée', E('republier', { code: 'reseau', etape: 'coffre', lu: null }), 'intact', 'intact_rien_article'],
    ['republier brouillon + ancienne relue en ligne', E('republier', { code: 'reseau', etape: 'brouillon', lu: { enLigne: true } }), 'change', 'change_brouillon', 'reprendre'],
    ['republier brouillon, relecture ratée', E('republier', { code: 'reseau', etape: 'brouillon', lu: null }), 'inconnu', 'inconnu', 'reprendre'],
    ['republier supprimée', E('republier', { code: 'reseau', etape: 'supprimee' }), 'change', 'change_supprimee', 'reprendre'],
    ['republier geste en vol', E('republier', { code: 'reseau', etape: 'brouillon', enVol: true, lu: { enLigne: true } }), 'inconnu', 'inconnu', 'reprendre'],
    ['republier refusée avant tout envoi (onglet)', E('republier', { code: 'onglet' }), 'intact', 'intact_rien_article', 'ouvrir'],
    ['prix relu inchangé', E('prix', { code: 'refus', prixAvant: 50, prixVoulu: 45, lu: { prix: 50 } }), 'intact', 'intact_prix'],
    ['prix relu changé', E('prix', { code: 'reseau', prixAvant: 50, prixVoulu: 45, lu: { prix: 45 } }), 'change', 'change_prix'],
    ['prix relecture ratée', E('prix', { code: 'reseau', prixAvant: 50, prixVoulu: 45, lu: null }), 'inconnu', 'inconnu'],
    ['masquer : Vinted relit visible', E('masquer', { code: 'pas-applique', lu: { cache: false } }), 'intact', 'intact_visible'],
    ['masquer : relue masquée', E('masquer', { code: 'reseau', lu: { cache: true } }), 'change', 'change_masquee'],
    ['masquer : pas relue', E('masquer', { code: 'reseau' }), 'inconnu', 'inconnu'],
    ['favoris : plafond, 0 parti, reprise', E('favoris', { code: 'plafond', n: 0, m: 5, reprise: Date.now() + 3600e3 }), 'intact', 'intact_reprise', 'aucun'],
    ['favoris : 12 partis, 3 restent (captcha)', E('favoris', { code: 'captcha', n: 12, m: 3 }), 'change', 'captcha_file', 'ouvrir'],
    ['favoris : messages pas sûrs', E('favoris', { code: 'reseau', n: 4, m: 2, incertains: 1 }), 'inconnu', 'inconnu_messages'],
    ['offre : relue en attente', E('offre', { code: 'refus', lu: { enAttente: true } }), 'intact', 'intact_offre'],
    ['offre : relecture ratée', E('offre', { code: 'reseau' }), 'inconnu', 'inconnu'],
    ['publier Leboncoin : relecture impossible', E('publier', { code: 'reseau', site: 'leboncoin' }), 'inconnu', 'inconnu_site'],
    ['bordereau : une lecture ne change rien', E('bordereau', { code: 'reseau' }), 'intact', 'intact_vente'],
  ];
  for (const [nom, r, etat, phrase, geste] of cas) dit(r && r.etat === etat && r.phrase === phrase && (!geste || r.geste === geste), `règle · ${nom} ⇒ ${etat} · ${phrase}${geste ? ' · ' + geste : ''} (rendu : ${r && r.etat} · ${r && r.phrase} · ${r && r.geste})`);

  // Balayage : AUCUNE combinaison sans relecture réussie ne dit « toujours en ligne / visible / prix inchangé / offre en attente ».
  const PREUVE = { intact_enligne: (c) => c.lu && c.lu.enLigne === true, intact_visible: (c) => (c.lu && c.lu.cache === false) || c.envoye === false || ['onglet', 'compte', 'session', 'plafond', 'pause', 'captcha'].includes(c.code),
    intact_masquee: (c) => (c.lu && c.lu.cache === true) || c.envoye === false || ['onglet', 'compte', 'session', 'plafond', 'pause', 'captcha'].includes(c.code),
    intact_prix: (c) => (c.lu && c.lu.prix === c.prixAvant) || c.envoye === false || ['onglet', 'compte', 'session', 'plafond', 'pause', 'captcha'].includes(c.code),
    intact_offre: (c) => (c.lu && c.lu.enAttente === true) || c.envoye === false || ['onglet', 'compte', 'session', 'plafond', 'pause', 'captcha'].includes(c.code) };
  let faux = [];
  const codes = ['reseau', 'refus', 'erreur', 'incertain', 'onglet', 'plafond', 'captcha', 'session', ''];
  const lus = [undefined, null, {}, { partie: true }, { enLigne: false }, { enLigne: true }, { cache: true }, { cache: false }, { prix: 45 }, { prix: 50 }, { enAttente: false }, { enAttente: true }];
  for (const a of ['republier', 'prix', 'masquer', 'afficher', 'offre', 'message', 'publier', 'favoris']) for (const code of codes) for (const lu of lus) for (const etape of ['', 'coffre', 'brouillon', 'supprimee']) for (const envoye of [undefined, true]) {
    const c = { code, lu, etape, envoye, prixAvant: 50, prixVoulu: 45 };
    const r = E(a, c);
    const p = r && r.phrase;
    const base = p === 'intact_reprise' ? null : p;
    if (base && PREUVE[base] && !PREUVE[base](c)) faux.push(`${a}/${code}/${JSON.stringify(lu)}/${etape}/${envoye} ⇒ ${p}`);
    if (r && r.etat === 'intact' && r.geste === 'reprendre') faux.push(`${a} intact mais « Reprendre »`);
    if (r && r.etat !== 'intact' && r.geste === 'reessayer') faux.push(`${a}/${code} ${r.etat} mais « Réessayer » (un geste a pu partir)`);
  }
  dit(faux.length === 0, `balayage : ${8 * codes.length * lus.length * 8} contextes — aucune phrase rassurante sans sa preuve, « Réessayer » seulement si rien n'a bougé${faux.length ? ' — ' + faux.slice(0, 4).join(' | ') : ''}`);

  // ── 2. LE VRAI ÉCOUTEUR (panneau) ─────────────────────────────────────────────────────────────────────────────
  const onglet = { id: 7, url: 'https://www.vinted.fr/member/' + UID, status: 'complete' };
  const sender = { id: 'ext-banc', tab: onglet, url: onglet.url };
  async function scenario({ vintedItem, etape, reponse, action = 'repubReprendre', msg = {} }) {
    const f = faireFond({ src, connecte: UID, onglets: [onglet], vinted: () => ({ status: 404, body: {} }) });
    const c = f.ctx;
    try { c.chrome.runtime.id = 'ext-banc'; } catch (_) {}
    c.compteConnecte = async () => UID;
    c.notifierApp = async () => {};
    c.getStoredAccounts = async () => [{ vinted_user_id: UID, name: 'banc' }];
    c.gardeLecture = async () => null;
    c.avecVinted = (fn) => fn();
    let relu = 0;
    c.vintedPage = async (acc, m, chemin) => { relu++; const v = vintedItem; if (!v) return { ok: false, status: 500, json: null }; if (v === 404) return { ok: false, status: 404, json: null }; return { ok: true, status: 200, json: { item: v } }; };
    c.etatRepubDeBase = async () => (etape ? { derniere: etape, enVol: false } : null);
    c.repubReprendrePanneau = async () => reponse;
    c.masquerCarte = async () => reponse;
    c.changerPrixCarte = async () => reponse;
    const r = await f.envoyer(Object.assign({ from: 'vrm-badge', action }, msg), sender);
    const l = (await c.chrome.storage.local.get('vrmRetours')).vrmRetours || [];
    return { r, l, relu, f };
  }
  const EN_LIGNE = { id: Number(ID), is_draft: false, is_closed: false, is_hidden: false, price: { amount: '50.0' } };
  let s = await scenario({ etape: 'coffre', vintedItem: EN_LIGNE, reponse: { ok: false, code: 'reseau' }, msg: { id: ID } });
  dit(s.r && s.r.retour && s.r.retour.phrase === 'intact_enligne' && s.relu === 1 && s.l.length === 1 && s.l[0].origine === 'clic', `écouteur · republier arrêtée au coffre, annonce RELUE en ligne ⇒ « toujours en ligne » (relu ${s.relu}×, rangé ${s.l.length})`);
  s = await scenario({ etape: 'coffre', vintedItem: null, reponse: { ok: false, code: 'reseau' }, msg: { id: ID } });
  dit(s.r && s.r.retour && s.r.retour.phrase === 'intact_rien_article' && s.r.retour.phrase !== 'intact_enligne', `écouteur · republier au coffre, relecture 500 ⇒ « rien n'est parti » (jamais « toujours en ligne » : ${s.r && s.r.retour && s.r.retour.phrase})`);
  s = await scenario({ etape: 'brouillon', vintedItem: EN_LIGNE, reponse: { ok: false, code: 'reseau' }, msg: { id: ID } });
  dit(s.r && s.r.retour && s.r.retour.phrase === 'change_brouillon' && s.r.retour.geste === 'reprendre', `écouteur · brouillon créé, ancienne relue en ligne ⇒ « l'ancienne est en ligne, le brouillon gardé » · Reprendre`);
  s = await scenario({ etape: 'brouillon', vintedItem: 404, reponse: { ok: false, code: 'reseau' }, msg: { id: ID } });
  dit(s.r && s.r.retour && s.r.retour.etat === 'inconnu', `écouteur · brouillon créé, ancienne relue absente (404) ⇒ « pas pu vérifier » (${s.r && s.r.retour && s.r.retour.phrase})`);
  s = await scenario({ etape: 'supprimee', vintedItem: EN_LIGNE, reponse: { ok: false, code: 'reseau' }, msg: { id: ID } });
  dit(s.r && s.r.retour && s.r.retour.phrase === 'change_supprimee' && s.relu === 0, `écouteur · ancienne supprimée (étape datée) ⇒ « touche Reprendre », sans relecture inutile (${s.relu})`);
  s = await scenario({ etape: 'enligne', reponse: { ok: true, nouvelId: 888 }, msg: { id: ID } });
  dit(s.r && s.r.retour && s.r.retour.issue === 'ok' && s.r.ok === true && s.r.nouvelId === 888, `écouteur · réussi PROUVÉ (nouvel identifiant lu) ⇒ « Republiée », la réponse d'origine intacte`);
  s = await scenario({ action: 'masquerCarte', reponse: { ok: false, faits: [{ id: ID, ok: false, code: 'pas-applique', relu: false }] }, msg: { ids: [ID], voulu: true } });
  dit(s.r && s.r.retour && s.r.retour.phrase === 'intact_visible' && s.relu === 0, `écouteur · masquer : Vinted a relu l'état d'avant ⇒ « toujours visible »`);
  s = await scenario({ action: 'masquerCarte', vintedItem: null, reponse: { ok: false, faits: [{ id: ID, ok: false, code: 'reseau' }] }, msg: { ids: [ID], voulu: true } });
  dit(s.r && s.r.retour && s.r.retour.etat === 'inconnu' && s.relu === 1, `écouteur · masquer, relecture ratée ⇒ « pas pu vérifier » (${s.r && s.r.retour && s.r.retour.phrase})`);
  s = await scenario({ action: 'prixCarte', reponse: { ok: true, range: true }, msg: { id: ID, prix: 45 } });
  dit(s.r && !s.r.retour && s.l.length === 0, `écouteur · prix RANGÉ en file ⇒ aucun « réussi » (l'issue viendra de son moteur)`);
  s = await scenario({ action: 'repubReprendre', reponse: { ok: false, code: 'confirmation' }, msg: { id: ID } });
  dit(s.r && !s.r.retour && s.l.length === 0, `écouteur · une question posée (confirmation) ⇒ aucun pop-up`);
  s = await scenario({ action: 'masquerCarte', reponse: { ok: false, code: 'plafond', jusqua: Date.now() + 1800e3, faits: [] }, msg: { ids: [ID], voulu: true } });
  dit(s.r && s.r.retour && s.r.retour.phrase === 'intact_reprise' && s.r.retour.vars.heure > Date.now(), `écouteur · plafond ⇒ « rien n'est perdu, ça reprend à HH:MM »`);

  // ── 3. LES MOTEURS ────────────────────────────────────────────────────────────────────────────────────────────
  const fm = faireFond({ src, connecte: UID });
  const cm = fm.ctx; cm.notifierApp = async () => {};
  cm.relireAnnoncePourRetour = async () => null;
  let d = await cm.retourDistance({ geste: 'prix', site: 'vinted', compte: UID, args: { id: ID, prix: 45 } }, { avant: 50 }, 'refuse', { code: 'refus', apres: 50 });
  dit(d && d.phrase === 'intact_prix' && d.vars.prix === 50, `commande de VRM · prix refusé, prix RELU 50 € ⇒ « toujours à 50 € »`);
  d = await cm.retourDistance({ geste: 'prix', site: 'vinted', compte: UID, args: { id: ID, prix: 45 } }, { avant: 50 }, 'incertain', { code: '' });
  dit(d && d.etat === 'inconnu', `commande de VRM · prix sans réponse, relecture ratée ⇒ « pas pu vérifier »`);
  d = await cm.retourDistance({ geste: 'masquer', site: 'vinted', compte: UID, args: { id: ID } }, {}, 'perimee', {});
  dit(d && d.etat === 'intact', `commande de VRM · jamais prise (périmée) ⇒ intact (rien n'est parti)`);
  const plat = cm.retourAPlat(d);
  dit(plat.retourPhrase === d.phrase && Object.values(plat).every((v) => typeof v === 'string' && v.length <= 600), `commande de VRM · retour À PLAT (scalaires ≤ 600 : lus par meta->>)`);
  const st = (envoyes, total, raison, prochain = 0) => ({ uid: UID, total, prochain, file: { envoyes, refuses: 1, ignores: 1, incertains: 0, total } });
  let fv = await cm.retourFinFavoris('fini', st(13, 15));
  dit(fv && fv.issue === 'ok' && fv.vars.n === 13 && fv.vars.s === 2, `favoris · série finie ⇒ UNE info « 13 envoyés, 2 sautés »`);
  fv = await cm.retourFinFavoris('plafond', st(10, 15, 'plafond', Date.now() + 3600e3));
  dit(fv && fv.issue === 'ok' && fv.phrase === 'ok_favoris_reste' && fv.vars.n === 10 && fv.vars.m === 3 && fv.vars.heure > Date.now(), `favoris · plafond, 10 partis ⇒ une info « 10 envoyés · 3 restent pour HH:MM » (la file reprend seule)`);
  fv = await cm.retourFinFavoris('plafond', st(0, 15, 'plafond', Date.now() + 3600e3));
  dit(fv && fv.issue === 'echec' && fv.etat === 'intact' && fv.phrase === 'intact_reprise', `favoris · plafond, rien parti ⇒ « Rien n'est perdu, ça reprend à HH:MM »`);
  fv = await cm.retourFinFavoris('captcha', st(12, 15, 'captcha'));
  dit(fv && fv.issue === 'echec' && fv.phrase === 'captcha_file' && fv.vars.n === 12 && fv.geste === 'ouvrir', `favoris · vérification du site ⇒ « 12 envoyés, 1 restent en file. Rien n'est perdu. » · Ouvrir (SON geste attendu)`);
  const pourApp = await cm.retoursPourApp();
  dit(Array.isArray(pourApp) && pourApp.length === 4 && pourApp.every((x) => !('refaire' in x) && x.v === 1), `l'app relit les retours (etatPourApp) sans le message d'origine`);

  // ── 4. L'APP ─────────────────────────────────────────────────────────────────────────────────────────────────
  const am = await import(opts.aMontrer || path.join(R, 'src', 'retourAction', 'aMontrer.js'));
  const t = Date.now();
  const base = { v: 1, action: 'republier', etat: 'intact', phrase: 'intact_enligne', geste: 'aucun', vars: {}, at: t - 1000 };
  const l = am.retoursAMontrer([{ ...base, id: 'a', issue: 'echec', origine: 'auto' }, { ...base, id: 'b', issue: 'cours', origine: 'clic' }, { ...base, id: 'c', issue: 'echec', origine: 'app', vu: true },
    { ...base, id: 'd', issue: 'ok', origine: 'clic', vu: true }, { ...base, id: 'e', issue: 'ok', origine: 'app' }, { ...base, id: 'f', issue: 'echec', origine: 'clic', at: t - 90000e3 }], ['x'], t);
  dit(l.map((x) => x.id).join(',') === 'c,e', `app · montrés : l'échec (même déjà vu dans la page) et le réussi pas encore dit ; jamais l'automatique, « en cours », ni plus de 24 h (${l.map((x) => x.id).join(',')})`);
  const ad = await import(opts.aDistance || path.join(R, 'src', 'aDistance.js'));
  const v1 = ad.vueCommandeDistance({ id: 'cmd_dist_abc12345', etat: 'fait', geste: 'prix', demandeLe: String(t) }, t);
  const v2 = ad.vueCommandeDistance({ id: 'cmd_dist_abc12345', etat: 'refuse', geste: 'prix', demandeLe: String(t), ...plat }, t);
  dit(v1 && v1.retour === null && v2 && v2.retour && v2.retour.phrase === d.phrase, `app · une commande « fait » SANS retour de l'extension ⇒ aucun retour deviné ; avec ⇒ la phrase de l'extension`);
  dit(/retourPhrase:meta->>retourPhrase/.test(ad.SELECT_DISTANCE) && !/(^|,)data(,|$)/.test(ad.SELECT_DISTANCE), `app · la commande se relit en scalaires (meta->>), jamais select=data`);

  // ── 5. LES MOTS ──────────────────────────────────────────────────────────────────────────────────────────────
  const ui = recopie.chargerUi(recopie.lireSource());
  const MOTS = ui.MOTS;
  const phrases = new Set();
  for (const [, r] of cas) phrases.add(r.phrase);
  for (const p of ['intact_masquee', 'change_visible', 'change_offre', 'intact_message', 'change_publier_brouillon', 'change_retirer', 'intact_enligne_sites', 'intact_lecture', 'change_enligne', 'intact_favoris', 'intact_aucun', 'change_favoris', 'change_favoris_tous',
    'ok_republier', 'ok_republier_sans', 'ok_prix', 'ok_prix_sans', 'ok_masquer', 'ok_afficher', 'ok_favoris', 'ok_favoris_reste', 'ok_favoris_sautes', 'ok_offre', 'ok_message', 'ok_publier', 'ok_retirer', 'ok_bordereau', 'cours_etape', 'cours_n']) phrases.add(p);
  const manque = [...phrases].filter((p) => !MOTS['rt_' + p] || ['fr', 'en', 'es', 'it', 'de'].some((lg) => !MOTS['rt_' + p][lg]));
  dit(manque.length === 0, `mots · ${phrases.size} phrases, chacune en cinq langues${manque.length ? ' — manquent : ' + manque.join(', ') : ''}`);
  const rt = Object.keys(MOTS).filter((k) => k.startsWith('rt_'));
  const paire = rt.filter((k) => /\bpaires?\b/i.test(MOTS[k].fr));
  dit(paire.length === 0, `mots · « article », jamais « paire » (décision du 11 déc.)${paire.length ? ' — ' + paire.join(', ') : ''}`);
  const longues = rt.filter((k) => String(MOTS[k].fr).length > 110);
  dit(longues.length === 0, `mots · aucune phrase longue (≤ 110 signes : trois lignes au plus)${longues.length ? ' — ' + longues.join(', ') : ''}`);
  const gen = fs.readFileSync(recopie.CIBLE, 'utf8');
  dit(gen === recopie.fabriquer(recopie.lireSource()), `mots · src/retourAction/textes.gen.js est la copie de vrm-ui.js (sinon : --recopie)`);
  return ko;
}

(async () => {
  if (process.argv.includes('--recopie')) { fs.writeFileSync(recopie.CIBLE, recopie.fabriquer(recopie.lireSource())); console.log('✍️  ' + path.relative(R, recopie.CIBLE) + ' refabriqué'); }
  const src = cheminSource();
  console.log('Retours rassurants — ' + path.relative(R, src));
  const ko = await juger(src);
  if (process.argv.includes('--prouve')) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'retours-'));
    const texte = fs.readFileSync(src, 'utf8');
    const muter = (nom, a, b, fichier = 'bg') => {
      if (fichier === 'bg') { if (!texte.includes(a)) throw new Error('mutation introuvable : ' + nom); const p = path.join(tmp, nom + '.js'); fs.writeFileSync(p, texte.replace(a, b)); return { src: p }; }
      const orig = fs.readFileSync(fichier, 'utf8'); if (!orig.includes(a)) throw new Error('mutation introuvable : ' + nom);
      const p = path.join(tmp, nom + '.mjs'); fs.writeFileSync(p, orig.replace(a, b)); return { src, aMontrer: p };
    };
    const muts = [
      ['enligne-sans-relecture', "if (lu && lu.enLigne === true) intact('intact_enligne'); else if (e === 'coffre' || sansEnvoi) intact('intact_rien_article');", "intact('intact_enligne');"],
      ['range-dit-reussi', 'if (d.file) return null;', ''],
      ['app-montre-auto', "&& x.origine !== 'auto'", '', path.join(R, 'src', 'retourAction', 'aMontrer.js')],
    ];
    let rouge = 0;
    for (const [nom, a, b, fichier] of muts) {
      const m = muter(nom, a, b, fichier);
      const k = await juger(m.src, { muet: true, aMontrer: m.aMontrer });
      console.log((k > 0 ? '  ✅ ' : '  ❌ ') + `mutation « ${nom} » ⇒ ${k > 0 ? k + ' contrôle(s) rouge(s)' : 'RESTE VERT'}`);
      if (k > 0) rouge++;
    }
    if (rouge !== muts.length) { console.log('❌ une mutation passe : le contrôle ne prouve rien'); process.exit(1); }
  }
  console.log(ko ? `❌ ${ko} contrôle(s) en échec` : '✅ retours rassurants : tout est prouvé');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
