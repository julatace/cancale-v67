// ════════════════════════════════════════════════════════════════════════════
//  L'ENVOI AUTOMATIQUE DES FACTURES PRO (10 nov., lot Q)
// ════════════════════════════════════════════════════════════════════════════
// Appelé par `api/ship-reminders.js?moment=factures` (GitHub, toutes les 30 min :
// .github/workflows/factures-auto.yml ; CRON_SECRET). Aucune nouvelle fonction api/.
//
// ÉTEINT PAR DÉFAUT. Seuls les vendeurs dont la fiche `vrm_pro_facture` porte
// `envoiAuto: true` ET une date `envoiAutoDepuis` (posées par SON geste dans « Ma
// facture ») sont visités. Pour chacun, dans l'ordre :
//   1. la PAUSE, dite et rien envoyé : fiche incomplète (le manque nommé), envoi par
//      VRM sans serveur d'envoi (`RELANCES_SMTP_*`), sans son e-mail (copie et
//      « répondre à »), ou boîte du vendeur pas connectée ;
//   2. les ventes Pro arrivées depuis qu'il a allumé (48 h au plus) : la preuve de
//      l'acheteur relue PAR LE SERVEUR (src/facturePro/rattachement.js) et la règle
//      d'éligibilité (src/facturePro/registre.js `eligibleAuto`) — jamais une
//      adresse devinée, jamais une vente annulée, chaque facture une seule fois ;
//   3. émettre puis envoyer par les MÊMES fonctions que son clic
//      (api/_lib/facture-pro.js : numéro par comparer-et-échanger, preuve relue,
//      plafond de 50 / jour, « en cours » posé avant d'envoyer) ;
//   4. le JOURNAL `vrm_facture_auto` (n° de transaction, issue, raison — aucun
//      e-mail d'acheteur), écrit par comparer-et-échanger ; lecture ratée ⇒ rien.
// Une base muette ⇒ le vendeur est laissé pour le passage suivant (« pas su »).
import { lireLigne, lireListe, lirePreuveEtCommandes, emettre, envoyer, configurationEnvoiVrm, lireBoite, creer, modifierSi, condRev, nouveauRev, ID_AUTO, idFacture } from './facture-pro.js';
import { manquantsVendeur, emailValide, adresseVintedLisible } from '../../src/facturePro/regle.js';
import { etatVentePro, eligibleAuto, AUTO_FENETRE_MS, ventesEnAttente } from '../../src/facturePro/registre.js';
// (11 déc., lot factures-pro-11dec) Le MODE par compte pro (automatique par défaut, « Me demander » au choix) et l'avoir
// automatique d'une vente annulée — src/facturePro/modeEnvoi.js, la même règle que l'app.
import { autoQuelquePart, autoChoisi, debutAuto, modeEnvoiCompte } from '../../src/facturePro/modeEnvoi.js';
import { avoirPiece } from './facture-pro.js';
// (29 nov., lot factures-acheteur-2) Le lien aussi dans la conversation (réglage `convAuto`, éteint par défaut) : une
// COMMANDE déposée pour l'extension, jamais une requête vers Vinted (api/_lib/facture-conversation.js).
import { deposerConvAuto, convAutoAllume } from './facture-conversation.js';
import { creerLien } from './facture-lien.js';
import { classifyOrderStatus } from './ventes-regle.js';
// (7 déc., fix-mails-cycle) L'abonnement du vendeur, la même RPC que toutes les routes (`vrm_acces_pour`).
import { accesVendeur } from './abonnement.js';
import { ordreDuJour, creneauPassage } from './cron-lots.js';

export const MAX_PAR_VENDEUR = 5;
const VISITES_MAX = 40;   // (29 nov.) les ventes lues par passage (attentes comprises), au plus
const ESSAIS_MAX = 100;
const TX_RE = /^\d{4,20}$/;
const capture = () => { const r = { code: 0, corps: null }; r.status = (c) => { r.code = c; return { json: (j) => { r.corps = j; return r; } }; }; return r; };

// Pourquoi rien ne peut partir pour ce vendeur (null = rien n'empêche).
export function pauseAuto(cfg, env, boite) {
  const mv = manquantsVendeur(cfg || {});
  if (mv.length) return { code: 'fiche', texte: `Ta fiche « Ma facture » n'est pas complète : il manque ${mv.map((m) => m.l).join(', ')}. Rien n'est parti.` };
  if (cfg.envoiPar === 'boite') {
    if (boite === undefined) return { code: 'pas-su', texte: "La base n'a pas répondu. Rien n'est parti." };
    if (!boite) return { code: 'boite', texte: "Tu as choisi d'envoyer depuis ta boîte, mais elle n'est pas connectée. Rien n'est parti." };
    return null;
  }
  const conf = configurationEnvoiVrm(env);
  if (!conf.pret) return { code: 'smtp', texte: "L'envoi par VRM n'est pas encore ouvert : rien n'est parti. Choisis « Depuis ma propre boîte » pour envoyer." };
  if (!emailValide(cfg.email)) return { code: 'email', texte: "Ajoute ton e-mail dans « Ma facture » (copie et réponses). Rien n'est parti." };
  return null;
}

async function ecrireJournal(owner, lu, maj) {
  for (let i = 0; i < 3; i++) {
    const base = i === 0 ? lu : await lireLigne(ID_AUTO, owner, 'data');
    if (base === undefined) return false;
    const essais = { ...((base && base.essais) || {}), ...maj.essais };
    const garde = Object.entries(essais).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at))).slice(0, ESSAIS_MAX);
    const data = { v: 1, at: maj.at, pause: maj.pause, essais: Object.fromEntries(garde), rev: nouveauRev() };
    const w = base ? await modifierSi(ID_AUTO, owner, condRev(base.rev), data) : await creer(ID_AUTO, owner, data);
    if (w === 'ok') return true;
    if (w === 'ko') return false;
  }
  return false;
}

// Un vendeur. Rend { fait, envoyees, refusees, pause, raison? }.
// (11 déc., lot factures-pro-11dec) `seulement` : les n° de transaction à traiter TOUT DE SUITE (l'e-mail de vente vient
// d'arriver : api/email-inbound.js) — les MÊMES gardes, le même journal, aucune autre vente touchée.
export async function factureAutoVendeur(owner, { maintenant = Date.now(), env = process.env, seulement = null, acces = accesVendeur } = {}) {
  const [cfg, journal] = await Promise.all([lireLigne('vrm_pro_facture', owner), lireLigne(ID_AUTO, owner, 'data')]);
  if (cfg === undefined || journal === undefined) return { fait: false, raison: 'pas-su' };
  if (!cfg || !autoQuelquePart(cfg)) return { fait: true, envoyees: 0, refusees: 0, eteint: true };
  const at = new Date(maintenant).toISOString();
  // (7 déc., fix-mails-cycle) Abonnement coupé ⇒ PAUSE dite, aucune facture numérotée ni envoyée (avant, elles
  // continuaient de partir par le serveur de VRM). « Pas su » ⇒ rien, le passage suivant relit (§5 « pas su » ≠ « oui »).
  let ouvert = null;
  try { ouvert = await acces(owner); } catch (_) { ouvert = null; }
  if (ouvert !== true && ouvert !== false) return { fait: false, raison: 'pas-su' };
  if (ouvert === false) {
    const pause = { code: 'abonnement', texte: "Ton abonnement VRM est coupé : l'envoi automatique est en pause. Rien n'est parti." };
    await ecrireJournal(owner, journal, { at, pause, essais: {} });
    return { fait: true, envoyees: 0, refusees: 0, pause: pause.code };
  }
  const boite = cfg.envoiPar === 'boite' ? await lireBoite(owner) : null;
  const pause = pauseAuto(cfg, env, boite);
  if (pause) {
    // (11 déc.) Le repli « Me demander » : rien ne part, la raison est écrite (une fois : la même pause n'est pas réécrite à
    // chaque passage), les ventes du moment notées `repli` pour que l'app DEMANDE avec ce qui manque.
    const memePause = journal && journal.pause && journal.pause.code === pause.code && journal.pause.texte === pause.texte;
    const essaisP = {};
    for (const tx of (Array.isArray(seulement) ? seulement : []).filter((t) => TX_RE.test(String(t)))) essaisP[tx] = { issue: 'repli', raison: pause.texte.slice(0, 300), at, repli: true };
    if (!memePause || Object.keys(essaisP).length) await ecrireJournal(owner, journal, { at, pause, essais: essaisP });
    return { fait: pause.code !== 'pas-su', envoyees: 0, refusees: 0, pause: pause.code };
  }
  // Les ventes Pro arrivées depuis qu'un envoi seul vaut, dans la fenêtre (projection scalaire).
  const debut = Date.parse(debutAuto(cfg) || '');
  if (!Number.isFinite(debut)) return { fait: true, envoyees: 0, refusees: 0, eteint: true };
  const depuis = new Date(Math.max(debut, maintenant - AUTO_FENETRE_MS) - 15 * 60 * 1000).toISOString();
  const mails = Array.isArray(seulement) ? [] : await lireListe(`id=like.email_sale_*&data->>pro=eq.true&data->>receivedAt=gte.${encodeURIComponent(depuis)}&select=transaction:data->>transaction,receivedAt:data->>receivedAt`, owner);
  if (mails === undefined) return { fait: false, raison: 'pas-su' };
  // (29 nov., lot factures-acheteur-2) + les ventes qui ATTENDENT leur preuve (notées « pas prouvée » dans leur fenêtre) :
  // aucun verrou définitif — elles partent seules dès que la liste des ventes Vinted est relue (30 jours au plus).
  const txs = Array.isArray(seulement) ? [...new Set(seulement.map(String).filter((t) => TX_RE.test(t)))].slice(0, MAX_PAR_VENDEUR)
    : [...new Set([...mails.map((m) => String((m && m.transaction) || '')), ...ventesEnAttente(journal, maintenant)].filter((t) => TX_RE.test(t)))].slice(0, VISITES_MAX);
  const essais = {};
  let envoyees = 0, refusees = 0, faits = 0, pauseFin = null;
  for (const tx of txs) {
    if (faits >= MAX_PAR_VENDEUR) break;
    const deja = journal && journal.essais && journal.essais[tx];
    const [facture, avoir] = await Promise.all([lireLigne(idFacture(tx), owner, 'id,emiseLe:data->>emiseLe,numero:data->>number,envoi:data->envoi,envois:data->envois,preuve:data->preuve->>tx,transaction:data->>transaction,buyerEmail:data->>buyerEmail'), lireLigne(idFacture(tx, true), owner, 'id,emiseLe:data->>emiseLe')]);
    if (facture === undefined || avoir === undefined) return { fait: false, raison: 'pas-su' };
    // Tentative déjà faite (à la main ou seule) : jamais retentée — sans relire la preuve.
    if (facture && Array.isArray(facture.envois) && facture.envois.length) continue;
    if (deja && deja.issue !== 'pas-prouvee' && deja.repli !== true) continue;
    const lu = await lirePreuveEtCommandes(owner, tx, facture);
    if (lu === undefined) return { fait: false, raison: 'pas-su' };
    const it = etatVentePro({ tx, mails: lu.mails, facture, avoir, commandes: lu.commandes, transactions: lu.transactions || [], classer: classifyOrderStatus, adresseLisible: adresseVintedLisible });
    if (!eligibleAuto(it, { cfg, essai: deja || null, maintenant })) {
      // (29 nov.) Re-noter une attente ne compte pas dans les 5 envois du passage (elle n'envoie rien) ; `premier` garde
      // le jour où elle a commencé d'attendre.
      // (11 déc.) Un compte en « Me demander » n'est jamais noté en attente : c'est l'app qui demande (pop-up).
      if (it.etat === 'pas-prouvee' && modeEnvoiCompte(cfg, 'vinted', it.uid).mode === 'auto' && !(deja && maintenant - (Date.parse(deja.at) || 0) < 2 * 3600 * 1000)) { essais[tx] = { issue: 'pas-prouvee', raison: it.raison, at, premier: (deja && (deja.premier || deja.at)) || at }; }
      continue;
    }
    faits++;
    if (!it.emise) {
      const r1 = capture();
      await emettre(owner, { tx, confirme: true, compte: it.compte }, r1);
      if (r1.code !== 200) {
        // (11 déc.) Mentions ou acheteur incomplets ⇒ repli « Me demander » : la raison dite, avec ce qui manque.
        const mq = r1.corps && Array.isArray(r1.corps.manquants) ? r1.corps.manquants.map((m) => m && m.l).filter(Boolean) : [];
        essais[tx] = { issue: 'pas-emise', raison: String(mq.length ? `il manque ${mq.join(', ')}` : ((r1.corps && r1.corps.message) || 'la facture n’a pas pu être émise')).slice(0, 300), at, ...(r1.code === 409 ? { repli: true } : {}) };
        if (r1.code === 503) break;
        continue;
      }
    }
    const r2 = capture();
    await envoyer(owner, { tx, confirme: true }, r2, env, { auto: true });
    const c = r2.corps || {};
    const numero = String((c.facture && c.facture.numero) || it.numero || '').slice(0, 40);
    if (c.issue === 'envoye') {
      envoyees++; essais[tx] = { issue: 'envoyee', raison: '', at, ...(numero ? { numero } : {}) };
      if (convAutoAllume(cfg)) { try { essais[tx].conv = await deposerConvAuto(owner, cfg, { tx, commandes: lu.commandes, creerLienFn: (o, b, r) => creerLien(o, b, r, env, maintenant), maintenant }); } catch (_) { essais[tx].conv = 'pas-su'; } }
      continue;
    }
    refusees++;
    essais[tx] = { issue: c.issue === 'incertain' ? 'incertaine' : 'refusee', raison: String((c.envoi && c.envoi.message) || c.message || 'pas envoyée').slice(0, 300), at, ...(numero ? { numero } : {}) };
    if (r2.code === 429) { pauseFin = { code: 'plafond', texte: String(c.message || 'Plafond du jour atteint.') }; break; }
    if (r2.code === 503) { pauseFin = c.erreur === 'vrm-smtp' ? { code: 'smtp', texte: "L'envoi par VRM n'est pas encore ouvert : rien n'est parti. Choisis « Depuis ma propre boîte » pour envoyer." } : null; break; }
  }
  // (11 déc.) L'AVOIR d'une vente annulée ou retournée (PROUVÉ : la vente Vinted de CE n° le dit), sur un compte automatique :
  // émis (la même série, jamais deux fois) puis envoyé à l'acheteur de la facture. « Me demander » ⇒ proposé dans l'app.
  if (!Array.isArray(seulement) && !pauseFin) {
    const r = await avoirsAuto(owner, cfg, journal, { maintenant, env, at, reste: Math.max(0, MAX_PAR_VENDEUR - faits) });
    if (r === undefined) { await ecrireJournal(owner, journal, { at, pause: pauseFin, essais }); return { fait: false, raison: 'pas-su' }; }
    Object.assign(essais, r.essais); envoyees += r.envoyees;
  }
  await ecrireJournal(owner, journal, { at, pause: pauseFin, essais });
  return { fait: true, envoyees, refusees, pause: pauseFin ? pauseFin.code : null };
}

export const AVOIR_FENETRE_MS = 60 * 24 * 3600 * 1000;
// undefined = pas su. Clé du journal : `av<tx>` (jamais rejouée après une issue autre que « pas su »).
export async function avoirsAuto(owner, cfg, journal, { maintenant = Date.now(), env = process.env, at = new Date(maintenant).toISOString(), reste = MAX_PAR_VENDEUR } = {}) {
  const out = { essais: {}, envoyees: 0 };
  if (reste <= 0) return out;
  const depuis = new Date(maintenant - AVOIR_FENETRE_MS).toISOString();
  const emises = await lireListe(`id=like.email_invoice_tx*&data->>type=eq.facture_pro&data->>emiseLe=gte.${encodeURIComponent(depuis)}&data->>annuleePar=is.null&select=transaction:data->>transaction,uid:data->preuve->>uid,numero:data->>number`, owner);
  if (emises === undefined) return undefined;
  let faits = 0;
  for (const f of emises) {
    if (faits >= reste) break;
    const tx = String((f && f.transaction) || '');
    if (!TX_RE.test(tx)) continue;
    const deja = journal && journal.essais && journal.essais['av' + tx];
    if (deja && deja.issue !== 'pas-su') continue;
    if (modeEnvoiCompte(cfg, 'vinted', f.uid).mode !== 'auto') continue;
    const lu = await lirePreuveEtCommandes(owner, tx, null);
    if (lu === undefined) return undefined;
    const annulee = (lu.commandes || []).some((c) => c && String(c.transaction_id) === tx && classifyOrderStatus(c.status) === 'cancelled');
    if (!annulee) continue;
    faits++;
    const r1 = capture();
    await avoirPiece(owner, { idF: idFacture(tx), idA: idFacture(tx, true), cle: `av${tx}`, transaction: tx }, r1);
    if (r1.code !== 200) { out.essais['av' + tx] = { issue: r1.code === 503 ? 'pas-su' : 'pas-emise', raison: String((r1.corps && r1.corps.message) || 'l’avoir n’a pas pu être émis').slice(0, 300), at, avoir: true }; if (r1.code === 503) break; continue; }
    const numero = String((r1.corps && r1.corps.avoir && r1.corps.avoir.numero) || '').slice(0, 40);
    const r2 = capture();
    await envoyer(owner, { tx, confirme: true, avoir: true }, r2, env, { auto: true });
    const c = r2.corps || {};
    if (c.issue === 'envoye') { out.envoyees++; out.essais['av' + tx] = { issue: 'envoyee', raison: '', at, numero, avoir: true }; continue; }
    out.essais['av' + tx] = { issue: c.issue === 'incertain' ? 'incertaine' : 'refusee', raison: String((c.envoi && c.envoi.message) || c.message || 'pas envoyé').slice(0, 300), at, numero, avoir: true };
    if (r2.code === 429 || r2.code === 503) break;
  }
  return out;
}

// Le passage : les vendeurs qui ont ALLUMÉ l'envoi automatique, dans le temps donné.
export async function passageFacturesAuto({ lire, maintenant = Date.now(), budgetMs = 100000, env = process.env, exclus = [] } = {}) {
  const debut = Date.now();
  // (11 déc., lot factures-pro-11dec) L'envoi automatique est le DÉFAUT (décision de Julien) : chaque fiche « Ma facture » est
  // visitée ; `factureAutoVendeur` écarte aussitôt celles dont aucun compte n'est en automatique (une lecture, rien d'écrit).
  const rows = await lire('app_data?id=eq.vrm_pro_facture&select=owner');
  if (!Array.isArray(rows)) return { fait: false, raison: 'pas-su' };
  // (5 déc., chantier « milliers de vendeurs ») L'ordre TOURNE à chaque passage : jamais les mêmes vendeurs
  // en dernier, coupés par le budget à chaque fois (api/_lib/cron-lots.js, `ordreDuJour`).
  const owners = ordreDuJour(rows.map((r) => String((r && r.owner) || '')).filter((o) => o && !exclus.includes(o)), 'factures|' + creneauPassage(maintenant, 30 * 60000));
  const bilan = { fait: true, vendeurs: owners.length, traites: 0, envoyees: 0, refusees: 0, pauses: 0, echecs: 0, budgetAtteint: false };
  for (const o of owners) {
    if (Date.now() - debut > budgetMs) { bilan.budgetAtteint = true; break; }
    let r;
    try { r = await factureAutoVendeur(o, { maintenant, env }); } catch (_) { r = { fait: false }; }
    bilan.traites++;
    if (!r.fait) { bilan.echecs++; continue; }
    bilan.envoyees += r.envoyees || 0; bilan.refusees += r.refusees || 0; if (r.pause) bilan.pauses++;
  }
  return bilan;
}
