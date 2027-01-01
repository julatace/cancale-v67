// ═══════════════════════════════════════════════════════════════════════════
// LES CRÉATEURS PARTENAIRES — STRIPE CONNECT ET LE PASSAGE DU MATIN (22 déc.)
// ═══════════════════════════════════════════════════════════════════════════
// La règle (pure) : api/_lib/partenaires-suivi.js (`decisionPassageAcces`, `decisionVersementAuto`, `issueTransfert`,
// `connectPret`). Ici, seulement les lectures, les écritures et les appels Stripe que fait le serveur avec SES clés
// (`STRIPE_SECRET_KEY`, `SUPABASE_SERVICE_KEY`). Aucun appel ne vient d'un outil de session : tout passe par ce code.
//   · `lienConnectCreateur(jeton)` : le créateur ouvre (ou reprend) son compte Express ; Stripe fait la vérification
//     d'identité. Connect pas activé chez Julien ⇒ Stripe refuse la création ⇒ « pas encore ouvert », rien d'écrit.
//   · `lienConnectParrain(owner)` : la même chose pour un parrain (session), mode virement.
//   · `passagePartenaires()` (cron du matin, api/ship-reminders.js) : la règle du premier mois (préavis à J-7, fermeture
//     et pause du code à l'échéance), puis les versements automatiques — SEULEMENT si `partenaire_versement_auto` vaut
//     '1'. Un versement : une ligne `prepare` (clé unique, une seule en suspens par bénéficiaire), le transfert avec
//     cette clé d'idempotence, puis « Versé » noté sur les mois couverts. Une réponse pas sûre ⇒ 'a-verifier' ; un
//     refus ⇒ 'refuse' : dit à Julien, rien n'est retenté en boucle (la ligne en suspens bloque le suivant).
// ═══════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { stripeApi, stripePret } from './stripe.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { chiffresPartenaire, moisParis, typePartenaire } from './partenaires-regle.js';
import { decisionPassageAcces, decisionVersementAuto, issueTransfert, connectPret, PHRASES_PREVENIR } from './partenaires-suivi.js';
import { lireReglages, partenaireDuJeton, ORIGINE } from './partenaires.js';
import { tm, langueMail, dateMail } from './mail-textes.js';
import { paiementsOuverts } from './ouverture-paiements.js';
import { virementsAutoPermis } from './affiliation-reglages.js';   // (23 déc.) l'interrupteur maître (variable d'environnement)

const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const service = () => process.env.SUPABASE_SERVICE_KEY || '';
const enc = encodeURIComponent;
const ABSENT = /PGRST205|PGRST204|42P01|42703|does not exist|schema cache/i;
async function lireT(chemin) {
  if (!service()) return { ok: false, absent: false };
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { headers: sbCle(service()) });
    if (!r.ok) { const t = await r.text().catch(() => ''); return { ok: false, absent: r.status === 404 || (r.status === 400 && ABSENT.test(t)) }; }
    const j = await r.json().catch(() => null);
    return Array.isArray(j) ? { ok: true, lignes: j } : { ok: false, absent: false };
  } catch (_) { return { ok: false, absent: false }; }
}
// (23 déc., chasse-bugs) TOUT, par pages de 1 000 avec un ORDRE stable (Supabase coupe à 1 000 lignes sans le dire, §4.5) :
// le montant d'un virement se calcule sur TOUTES les commissions et TOUS les versements — une page coupée ⇒ argent faux.
// Une page ratée ⇒ { ok: false } (rien n'est versé sur une lecture partielle).
async function lireTout(chemin, ordre) {
  const tout = [];
  for (let page = 0; page < 200; page++) {
    const r = await lireT(`${chemin}&order=${ordre}&limit=1000&offset=${page * 1000}`);
    if (!r.ok) return r;
    tout.push(...r.lignes);
    if (r.lignes.length < 1000) return { ok: true, lignes: tout };
  }
  return { ok: false, absent: false };
}
async function ecrire(methode, chemin, corps, prefer) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { method: methode, headers: { ...sbCle(service()), 'Content-Type': 'application/json', Prefer: prefer || 'return=minimal' }, body: JSON.stringify(corps) });
    const t = await r.text().catch(() => '');
    let j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {}
    return { ok: r.ok, status: r.status, texte: t, json: j };
  } catch (_) { return { ok: false, status: 0, texte: '', json: null }; }
}
// Le retour de Stripe après l'inscription : la page du partenaire (le jeton reste dans SON navigateur, jamais chez Stripe).
export const RETOUR_CONNECT = `${ORIGINE}/?espace-partenaire=retour`;
export const RETOUR_CONNECT_PARRAIN = `${ORIGINE}/?parrainage=connect`;

// Ouvre le compte Express (une fois : clé d'idempotence par bénéficiaire) puis un lien d'inscription. Rend { http, corps }.
async function lienExpress({ compteExistant, cleCreation, metadata, ranger, retour }) {
  if (!stripePret()) return { http: 409, corps: { ok: false, raison: 'stripe' } };
  let acct = compteExistant;
  if (!acct) {
    const r = await stripeApi('POST', 'accounts', { type: 'express', country: 'FR', capabilities: { transfers: { requested: true } }, metadata }, cleCreation);
    if (!r.ok || !r.data || !/^acct_[A-Za-z0-9]+$/.test(String(r.data.id || ''))) {
      // Connect pas activé sur le compte de Julien (ou refus) : rien d'écrit, la raison dite.
      return { http: 409, corps: { ok: false, raison: 'connect-inactif', message: "Les versements automatiques ne sont pas encore ouverts : rien n'a été créé." } };
    }
    acct = r.data.id;
    if (!(await ranger(acct))) return { http: 503, corps: { ok: false, raison: 'ecriture' } };
  }
  const l = await stripeApi('POST', 'account_links', { account: acct, refresh_url: retour, return_url: retour, type: 'account_onboarding' });
  if (!l.ok || !l.data || !/^https:\/\/connect\.stripe\.com\//.test(String(l.data.url || ''))) return { http: 502, corps: { ok: false, raison: 'stripe' } };
  return { http: 200, corps: { ok: true, url: l.data.url } };
}
export async function lienConnectCreateur(jeton) {
  const lu = await partenaireDuJeton(jeton);
  if (!lu.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  const p = lu.p;
  if (!p) return { http: 404, corps: { ok: false, raison: 'lien' } };
  if (lu.v069 === false) return { http: 409, corps: { ok: false, raison: 'sans-069' } };
  if (typePartenaire(p) === 'interne') return { http: 400, corps: { ok: false, raison: 'interne' } };
  return lienExpress({
    compteExistant: p.connect_compte || null, cleCreation: `vrm-connect-pt-${p.id}`, metadata: { vrm_partenaire: p.id }, retour: RETOUR_CONNECT,
    ranger: async (acct) => { const w = await ecrire('PATCH', `partenaires?id=eq.${enc(p.id)}&connect_compte=is.null`, { connect_compte: acct, connect_pret: false, connect_maj: new Date().toISOString() }, 'return=representation'); return w.ok && Array.isArray(w.json) && w.json.length === 1; },
  });
}
export async function lienConnectParrain(owner) {
  if (!UUID.test(String(owner || ''))) return { http: 401, corps: { ok: false, raison: 'session' } };
  const r = await lireT(`parrainage_connect?parrain=eq.${enc(owner)}&select=connect_compte,connect_pret&limit=1`);
  if (!r.ok) return r.absent ? { http: 409, corps: { ok: false, raison: 'sans-069' } } : { http: 503, corps: { ok: false, raison: 'pas-su' } };
  return lienExpress({
    compteExistant: r.lignes[0] ? r.lignes[0].connect_compte : null, cleCreation: `vrm-connect-pr-${owner}`, metadata: { vrm_parrain: owner }, retour: RETOUR_CONNECT_PARRAIN,
    ranger: async (acct) => (await ecrire('POST', 'parrainage_connect?on_conflict=parrain', [{ parrain: owner, connect_compte: acct, connect_pret: false, maj: new Date().toISOString() }], 'resolution=ignore-duplicates,return=minimal')).ok,
  });
}
// L'état d'un compte Express, relu chez Stripe : true (prêt) · false · null (pas su).
export async function compteExpressPret(acct) {
  if (!stripePret() || !/^acct_[A-Za-z0-9]+$/.test(String(acct || ''))) return null;
  const r = await stripeApi('GET', `accounts/${enc(acct)}`);
  if (!r.ok || !r.data) return null;
  return connectPret(r.data);
}
// Le compte Express d'un parrain (pour son écran) : 'aucun' · 'a-finir' · 'pret' · null (pas su / 069 absente).
export async function etatConnectParrain(owner) {
  const r = await lireT(`parrainage_connect?parrain=eq.${enc(owner)}&select=connect_compte,connect_pret&limit=1`);
  if (!r.ok) return null;
  const l = r.lignes[0];
  if (!l) return 'aucun';
  if (l.connect_pret) return 'pret';
  const pret = await compteExpressPret(l.connect_compte);
  if (pret === true) { await ecrire('PATCH', `parrainage_connect?parrain=eq.${enc(owner)}`, { connect_pret: true, maj: new Date().toISOString() }); return 'pret'; }
  return 'a-finir';
}

// ── UN VERSEMENT AUTOMATIQUE ─────────────────────────────────────────────────
// `sorte` : 'pt' (créateur) · 'pr' (parrain). `noter(transfertId)` range « Versé » sur les mois couverts (rend ok).
async function executerVersement({ sorte, idBenef, acct, verser, noter, maintenant }) {
  const table = sorte === 'pt' ? 'partenaire_transferts' : 'parrainage_transferts';
  const col = sorte === 'pt' ? 'partenaire' : 'parrain';
  const at = new Date(maintenant).toISOString();
  // 1. La ligne `prepare` d'abord : l'index « une seule en suspens » refuse un second passage concurrent.
  const p = await ecrire('POST', table, [{ cle: verser.cle, [col]: idBenef, centimes: verser.centimes, mois: verser.mois, etat: 'prepare', cree: at, maj: at }], 'return=minimal');
  if (!p.ok) return { fait: false, raison: p.status === 409 ? 'deja-en-cours' : 'ecriture' };
  // 2. Le transfert, avec la clé d'idempotence ; `transfer_group` = la clé (retrouvable si la réponse se perd).
  const r = await stripeApi('POST', 'transfers', { amount: verser.centimes, currency: 'eur', destination: acct, transfer_group: verser.cle, description: 'VRM · commissions', metadata: { vrm_cle: verser.cle } }, verser.cle);
  const issue = issueTransfert(r);
  const maj = (champs) => ecrire('PATCH', `${table}?cle=eq.${enc(verser.cle)}&etat=eq.prepare`, { ...champs, maj: new Date().toISOString() });
  if (issue.etat !== 'envoye') { await maj({ etat: issue.etat, erreur: issue.erreur }); return { fait: false, raison: issue.etat }; }
  // 3. « Versé » noté sur les mois couverts ; raté ⇒ 'a-verifier' (l'argent est parti : Julien le voit, rien ne repart).
  const note = await noter(issue.transfert);
  if (!note) { await maj({ etat: 'a-verifier', erreur: `note-ratee:${issue.transfert}`.slice(0, 160) }); return { fait: false, raison: 'note-ratee' }; }
  await maj({ etat: 'envoye', transfert: issue.transfert, erreur: null });
  return { fait: true, centimes: verser.centimes };
}
const jourParis = (ms) => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));

// Julien regarde un versement en suspens : 'refuse' ⇒ abandonné (le prochain passage peut repartir) ; 'a-verifier' ⇒
// cherché chez Stripe par sa clé : trouvé ⇒ « Versé » noté et 'envoye' ; pas trouvé ⇒ abandonné. Pas su ⇒ rien.
export async function reglerTransfertSuspens(cle, maintenant = Date.now()) {
  const sorte = /^vrm-pt-/.test(String(cle || '')) ? 'pt' : /^vrm-pr-/.test(String(cle || '')) ? 'pr' : '';
  if (!sorte) return { http: 400, corps: { ok: false, raison: 'cle' } };
  const table = sorte === 'pt' ? 'partenaire_transferts' : 'parrainage_transferts';
  const col = sorte === 'pt' ? 'partenaire' : 'parrain';
  const r = await lireT(`${table}?cle=eq.${enc(cle)}&select=cle,${col},centimes,mois,etat,erreur&limit=1`);
  if (!r.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  const t = r.lignes[0];
  if (!t) return { http: 404, corps: { ok: false, raison: 'inconnu' } };
  if (!['refuse', 'a-verifier', 'prepare'].includes(t.etat)) return { http: 409, corps: { ok: false, raison: 'pas-en-suspens' } };
  let trouve = null;
  if (t.etat !== 'refuse') {
    const dejaParti = /^note-ratee:(tr_[A-Za-z0-9]+)$/.exec(String(t.erreur || ''));
    if (dejaParti) trouve = dejaParti[1];
    else {
      if (!stripePret()) return { http: 409, corps: { ok: false, raison: 'stripe' } };
      const s = await stripeApi('GET', 'transfers', { transfer_group: cle, limit: 1 });
      if (!s.ok || !s.data || !Array.isArray(s.data.data)) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
      trouve = s.data.data[0] && /^tr_/.test(String(s.data.data[0].id || '')) ? s.data.data[0].id : null;
    }
  }
  if (trouve) {
    const ok = await noterVerse({ sorte, idBenef: t[col], mois: t.mois, centimes: t.centimes, cle, maintenant });
    if (!ok) return { http: 503, corps: { ok: false, raison: 'ecriture' } };
    const w = await ecrire('PATCH', `${table}?cle=eq.${enc(cle)}`, { etat: 'envoye', transfert: trouve, erreur: null, maj: new Date(maintenant).toISOString() });
    return w.ok ? { http: 200, corps: { ok: true, etat: 'envoye' } } : { http: 503, corps: { ok: false, raison: 'ecriture' } };
  }
  const w = await ecrire('PATCH', `${table}?cle=eq.${enc(cle)}`, { etat: 'abandonne', maj: new Date(maintenant).toISOString() });
  return w.ok ? { http: 200, corps: { ok: true, etat: 'abandonne' } } : { http: 503, corps: { ok: false, raison: 'ecriture' } };
}
// « Versé » : une ligne par mois couvert (créateur), une ligne (parrain). Idempotent par la clé (créateur : une ligne
// déjà marquée de cette clé n'est pas réécrite).
async function noterVerse({ sorte, idBenef, mois, centimes, cle, maintenant }) {
  const le = jourParis(maintenant), at = new Date(maintenant).toISOString();
  if (sorte === 'pt') {
    const deja = await lireT(`partenaire_versements?transfert_cle=eq.${enc(cle)}&select=id&limit=1`);
    if (!deja.ok) return false;
    if (deja.lignes.length) return true;
    const lignes = (Array.isArray(mois) ? mois : []).map((m) => ({ partenaire: idBenef, mois: m.mois, montant_centimes: m.centimes, verse_le: le, cree: at, transfert_cle: cle }));
    if (!lignes.length) return false;
    return (await ecrire('POST', 'partenaire_versements', lignes)).ok;
  }
  return (await ecrire('POST', 'parrainage_versements', [{ parrain: idBenef, montant_centimes: centimes, verse_le: le, cree: at }])).ok;
}

// (23 déc., international-ebay) Le préavis dans la langue du COMPTE qui le reçoit (inconnue ⇒ français, `langueMail`).
// Sans `quoi` connu, le texte reçu part tel quel. Pur : le banc l'exécute dans les cinq langues.
export function mailPartenaire({ sujet, texte, quoi, langue }) {
  if (!quoi || !['j7', 'j0'].includes(quoi.cle)) return { sujet, texte };
  const L = langueMail(langue), ms = quoi.echeance ? Date.parse(quoi.echeance) : NaN;
  return { sujet: tm(L, `part.${quoi.cle}.s`), texte: tm(L, `part.${quoi.cle}.p`, { date: Number.isFinite(ms) ? dateMail(ms, L) : '' }), langue: L };
}

// ── LE PRÉAVIS (une phrase sobre, par e-mail à l'adresse de SON compte VRM) ──
async function prevenirCreateur(p, sorte, envoyerMail, envoyerMailCle = null) {
  if (!p.acces_compte) return false;
  // (23 déc.) Dans la langue de SON compte quand l'appelant sait le faire (les mêmes phrases, en 5 langues).
  // (1er janv. 2027) Caisse fermée : la phrase sans « Tu peux t'abonner » (`part.j0.p`, 5 langues).
  if (envoyerMailCle) { try { return !!(await envoyerMailCle(p.acces_compte, `aff.${sorte}.sujet`, sorte === 'j0' && !paiementsOuverts() ? 'part.j0.p' : `aff.${sorte}.texte`, { date: p.acces_echeance || null, code: p.code })); } catch (_) { return false; } }
  if (!envoyerMail) return false;
  const date = p.acces_echeance ? new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long' }).format(new Date(p.acces_echeance)) : '';
  const texte = PHRASES_PREVENIR[sorte].replace('{date}', date);
  // (23 déc., international-ebay) Le 4e argument dit QUEL préavis : l'envoi le réécrit dans la langue du compte (`part.*`, api/_lib/mail-textes.js) ;
  // le français ci-dessus n'est plus qu'un repli.
  try { return !!(await envoyerMail(p.acces_compte, sorte === 'j7' ? 'Ton accès VRM partenaire' : 'Ton accès VRM partenaire est fermé', texte, { cle: sorte, echeance: p.acces_echeance || null })); } catch (_) { return false; }
}

// ── LE PASSAGE DU MATIN ──────────────────────────────────────────────────────
// Rend des NOMBRES (jamais un nom). `envoyerMail(owner, sujet, texte)` ⇒ true si parti (ou peut-être parti).
// `listeParrains()` ⇒ { ok, parrains: [{ parrain, centimes }] } (les gains « à verser » du parrainage, même règle).
// (23 déc.) `envoyerMailCle(owner, cleSujet, cleTexte, vars)` : un e-mail dans la langue du compte qui reçoit (le relevé après
// un virement, l'échec au créateur ET à Julien) ; vars = { centimes, mois, code, raison } mis en forme par l'appelant.
export async function passagePartenaires({ maintenant = Date.now(), envoyerMail = null, listeParrains = null, envoyerMailCle = null } = {}) {
  const out = { fait: false, fermes: 0, prevenus: 0, versements: 0, verseCentimes: 0, suspens: 0, refus: 0, reportes: 0, aReprendre: 0, verrou: false };
  if (!service()) return { ...out, raison: 'sans-cle' };
  const reg0 = await lireReglages();
  if (!reg0.ok) return { ...out, raison: 'pas-su' };
  // (23 déc.) Les virements automatiques ne partent que si l'interrupteur de l'Administration est allumé ET si la
  // variable AFFILIATION_VIREMENTS_AUTO vaut '1' (posée par Julien quand Connect est activé chez Stripe).
  const maitre = virementsAutoPermis();
  if (reg0.versementAuto && !maitre) out.verrou = true;
  const reg = { ...reg0, versementAuto: !!reg0.versementAuto && maitre };
  const proprio = await lireT('vrm_reglages?cle=eq.proprietaire&select=valeur&limit=1');
  const julien = proprio.ok && proprio.lignes[0] && UUID.test(String(proprio.lignes[0].valeur || '')) ? String(proprio.lignes[0].valeur) : '';
  const dire = async (owner, cs, ct, vars) => { if (!envoyerMailCle || !UUID.test(String(owner || ''))) return false; try { return !!(await envoyerMailCle(owner, cs, ct, vars)); } catch (_) { return false; } };
  const ps = await lireTout('partenaires?id=not.is.null&select=id,code,type,pause_le,acces_compte,acces_echeance,acces_ferme_le,acces_raison,prevenu_j7_le,prevenu_j0_le,connect_compte,connect_pret', 'id.asc');
  if (!ps.ok) return { ...out, fait: ps.absent, raison: ps.absent ? 'sans-069' : 'pas-su' };
  for (const p of ps.lignes) {
    if (typePartenaire(p) === 'interne') continue;
    const [com, ver, trs] = await Promise.all([
      lireTout(`partenaire_commissions?partenaire=eq.${enc(p.id)}&select=facture,partenaire,filleul,mois,montant_centimes,facture_centimes,rembourse_centimes,paye_le,due_le,annulee_le,annulee_raison`, 'facture.asc'),
      lireTout(`partenaire_versements?partenaire=eq.${enc(p.id)}&select=mois,montant_centimes,verse_le`, 'id.asc'),
      lireTout(`partenaire_transferts?partenaire=eq.${enc(p.id)}&select=cle,etat`, 'cle.asc'),
    ]);
    if (!com.ok) continue;                              // pas su ⇒ rien d'écrit pour lui (demain)
    // 1. La règle du premier mois.
    const d = decisionPassageAcces(p, com.lignes, maintenant);
    if (d.prevenir) {
      const parti = await prevenirCreateur(p, d.prevenir, envoyerMail, envoyerMailCle);
      if (parti) { await ecrire('PATCH', `partenaires?id=eq.${enc(p.id)}`, { [d.prevenir === 'j7' ? 'prevenu_j7_le' : 'prevenu_j0_le']: new Date(maintenant).toISOString() }); out.prevenus++; }
    }
    if (d.fermer) {
      const at = new Date(maintenant).toISOString();
      const w = await ecrire('PATCH', `partenaires?id=eq.${enc(p.id)}&acces_ferme_le=is.null`, { acces_ferme_le: at, acces_raison: 'premier-mois', pause_le: p.pause_le || at }, 'return=representation');
      if (w.ok && Array.isArray(w.json) && w.json.length) out.fermes++;
    }
    // 2. Le versement automatique (interrupteur, Stripe, compte prêt, lectures sûres, rien en suspens, seuil).
    if (!reg.versementAuto) continue;
    let pret = p.connect_pret === true;
    if (p.connect_compte && !pret) {
      const lu = await compteExpressPret(p.connect_compte);
      if (lu === true) { pret = true; await ecrire('PATCH', `partenaires?id=eq.${enc(p.id)}`, { connect_pret: true, connect_maj: new Date(maintenant).toISOString() }); }
    }
    const ch = ver.ok ? chiffresPartenaire({ commissions: com.lignes, versements: ver.lignes, maintenant }) : null;
    const v = decisionVersementAuto({ allume: reg.versementAuto, stripe: stripePret(), seuilCentimes: reg.seuilCentimes, maintenant,
      beneficiaire: { type: 'createur', id: p.id, connect_compte: p.connect_compte, connect_pret: pret },
      mois: ch ? ch.mois.map((m) => ({ mois: m.mois, resteCentimes: m.resteCentimes })) : null, transferts: trs.ok ? trs.lignes : null });
    if (v.rien === 'en-suspens') out.suspens++;
    if (v.rien === 'sous-seuil') out.reportes++;            // sous 50 € : reporté au mois suivant
    if (v.rien === 'a-reprendre') out.aReprendre++;         // remboursé après versement : repris sur les suivants
    if (!v.verser) continue;
    const e = await executerVersement({ sorte: 'pt', idBenef: p.id, acct: p.connect_compte, verser: v.verser, maintenant,
      noter: () => noterVerse({ sorte: 'pt', idBenef: p.id, mois: v.verser.mois, centimes: v.verser.centimes, cle: v.verser.cle, maintenant }) });
    const dernierMois = v.verser.mois.length ? v.verser.mois[v.verser.mois.length - 1].mois : moisParis(maintenant);
    if (e.fait) {
      out.versements++; out.verseCentimes += e.centimes;
      await dire(p.acces_compte, 'aff.releve.sujet', 'aff.releve.texte', { centimes: e.centimes, mois: dernierMois, code: p.code });
    } else {
      if (e.raison === 'refuse') out.refus++; else out.suspens++;
      if (e.raison === 'refuse' || e.raison === 'a-verifier' || e.raison === 'note-ratee') {
        await dire(p.acces_compte, 'aff.echec.sujet', 'aff.echec.texte', { centimes: v.verser.centimes, mois: dernierMois, code: p.code });
        await dire(julien, 'aff.echecAdmin.sujet', 'aff.echecAdmin.texte', { centimes: v.verser.centimes, mois: dernierMois, code: p.code, raison: e.raison });
      }
    }
  }
  // 3. Les parrains (« les petits ») en mode virement : la même décision, le même chemin, le même interrupteur.
  if (reg.versementAuto && listeParrains) {
    const lp = await listeParrains();
    const cx = await lireTout('parrainage_connect?parrain=not.is.null&select=parrain,connect_compte,connect_pret', 'parrain.asc');
    const trs = await lireTout('parrainage_transferts?cle=not.is.null&select=cle,parrain,etat', 'cle.asc');
    if (lp && lp.ok && cx.ok && trs.ok) {
      const comptes = new Map(cx.lignes.map((x) => [String(x.parrain), x]));
      for (const x of lp.parrains || []) {
        const c = comptes.get(String(x.parrain));
        if (!c) continue;
        let pret = c.connect_pret === true;
        if (!pret) { const lu = await compteExpressPret(c.connect_compte); if (lu === true) { pret = true; await ecrire('PATCH', `parrainage_connect?parrain=eq.${enc(x.parrain)}`, { connect_pret: true, maj: new Date(maintenant).toISOString() }); } }
        const v = decisionVersementAuto({ allume: reg.versementAuto, stripe: stripePret(), seuilCentimes: reg.seuilCentimes, maintenant,
          beneficiaire: { type: 'parrain', id: x.parrain, connect_compte: c.connect_compte, connect_pret: pret },
          mois: [{ mois: moisParis(maintenant), resteCentimes: Number(x.centimes) || 0 }], transferts: trs.lignes.filter((t) => String(t.parrain) === String(x.parrain)) });
        if (v.rien === 'en-suspens') out.suspens++;
        if (!v.verser) continue;
        const e = await executerVersement({ sorte: 'pr', idBenef: x.parrain, acct: c.connect_compte, verser: v.verser, maintenant,
          noter: () => noterVerse({ sorte: 'pr', idBenef: x.parrain, mois: v.verser.mois, centimes: v.verser.centimes, cle: v.verser.cle, maintenant }) });
        if (e.fait) { out.versements++; out.verseCentimes += e.centimes; } else if (e.raison === 'refuse') out.refus++; else out.suspens++;
      }
    }
  }
  return { ...out, fait: true };
}
