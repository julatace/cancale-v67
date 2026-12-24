// ════════════════════════════════════════════════════════════════════════════
//  L'HORLOGE SERVEUR DES ANNONCES eBAY « PRÉVUES » (23 déc. 2026, décision de Julien : « oui fais tout »)
// ════════════════════════════════════════════════════════════════════════════
// Une annonce « Prévue » (Nouvel article → Programmer, quand la programmation d'eBay est payante, pas sue, ou au-delà de
// 3 semaines : src/ebay/programmationEbay.js) n'était publiée que par l'app, onglet eBay ouvert (`traiterPrevuesEbay`). Ce
// passage la publie MÊME APP FERMÉE : `/api/ship-reminders?moment=ebayprevues`, toutes les 5 minutes (pg_cron, migration
// supabase/migrations/075-prevues-ebay-cron.sql — PAS appliquée par une session : Julien la relit et l'applique), protégé
// par le secret serveur de la route (`cronAutorise`).
// Les règles sont celles de l'app (src/ebay/prevuesHorloge.js, src/ebay/programmationEbay.js) ; les appels à eBay passent
// par la route eBay elle-même (`actionEbayServeur`, api/ebay.js : `pubverify`, `programmer`, `quantiteslire`), avec ses
// gardes (offre, eBay ouvert, N°, frais revérifiés, une annonce par N° relue chez eBay, identifiant d'envoi).
// Jamais publiée deux fois :
//   · l'identifiant d'envoi (UUID, 32 hex) est RANGÉ dans le brouillon AVANT le premier envoi, et réutilisé ensuite (eBay refuse
//     un second ajout qui le porte — 488 — et la route retrouve alors l'annonce déjà créée) ; la route refuse aussi un N° déjà
//     en vente chez eBay (`deja-…`, son ItemID rendu) ;
//   · une prévue partie est réécrite (prevu retiré, `programme.itemId` posé) : le passage suivant n'a plus rien à envoyer ;
//   · un seul passage à la fois (le bail de la route, `prendreBail`).
// Une lecture qui rate n'écrit RIEN et n'envoie RIEN (la ligne n'est pas relue ⇒ on passe au vendeur suivant).
// Un refus est rangé (`prevu.err`) et n'est jamais rejoué seul : « Pas publiée · raison · Réessayer » est dit UNE fois
// (`prevu.errNotifie` écrit AVANT l'envoi), et c'est SON toucher (eBay → Annonces) qui réessaie. Une réponse muette d'eBay
// est retentée au passage suivant, avec le même identifiant d'envoi, au plus ESSAIS_MAX_PREVUE fois.
// « En ligne sur eBay · titre (N° 12) » est dit UNE fois (`programme.notifie` écrit AVANT l'envoi) : à l'instant où VRM
// l'a publiée, ou, pour une annonce programmée chez eBay, après SON heure de début, l'annonce relue ACTIVE chez eBay.
// La réponse du passage ne porte que des NOMBRES.
// ════════════════════════════════════════════════════════════════════════════
import {
  prevueAEnvoyer, gestePrevue, echeanceMiseEnLigne, echecADire, prochaineEcheanceEbay, codeEchec, ESSAIS_MAX_PREVUE,
} from '../../src/ebay/prevuesHorloge.js';
// (24 déc.) La phrase du refus, en clair, pour la notification ci-dessous (déplacée de src/ebay/prevuesHorloge.js).
const RAISONS = Object.freeze({
  frais: 'frais d’eBay à accepter', manque: 'à compléter', refus: 'refusée par eBay', incertain: 'eBay n’a pas répondu',
  offre: 'pas dans ton offre', bientot: 'eBay pas encore ouvert', abonnement: 'abonnement coupé', compte: 'compte eBay à reconnecter',
});
export function raisonEchec(err) {
  const { code, detail } = codeEchec(err);
  return (code === 'refus' && detail ? detail : RAISONS[code]).slice(0, 90);
}

export const LIGNE_BROUILLONS = 'ebay_brouillons';
const objet = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
// Les lignes DUES : `data.prochaine` (ms, 13 chiffres jusqu'en 2286 : la comparaison de texte de PostgREST suit l'ordre des
// nombres) passée. Projeté (`owner` seul), jamais `select=data` sur toutes les lignes.
export const cheminDus = (maintenant) => `app_data?id=eq.${LIGNE_BROUILLONS}&data->>prochaine=lte.${String(Math.floor(maintenant)).padStart(13, '0')}&select=owner&limit=1000`;
export const LIEN_ANNONCES = '/?tab=plat_ebay&section=annonces';

const titreDe = (br) => String((br && (br.titre || (br.prevu && br.prevu.item && br.prevu.item.title))) || 'eBay').replace(/\s+/g, ' ').trim().slice(0, 60);
const numeroDe = (br) => (br && br.numero != null && String(br.numero).trim() ? ` (N° ${String(br.numero).trim()})` : '');
export const notifEnLigne = (br, itemId) => ({
  cat: 'enligne', title: `En ligne sur eBay · ${titreDe(br)}${numeroDe(br)}`.slice(0, 110), body: 'Touche pour voir tes annonces eBay.',
  tag: 'vrm-ebay-enligne-' + String(itemId), cle: 'ebay-enligne:' + String(itemId), url: LIEN_ANNONCES,
});
export const notifEchec = (br, id) => ({
  cat: 'enligne', title: `Pas publiée sur eBay · ${titreDe(br)}${numeroDe(br)}`.slice(0, 110), body: `${raisonEchec(br && br.prevu && br.prevu.err)} · Réessayer`,
  tag: 'vrm-ebay-prevue-' + String(id), cle: 'ebay-prevue-echec:' + String(id) + ':' + String((br && br.prevu && br.prevu.errAt) || ''), url: LIEN_ANNONCES,
});

// L'issue d'une réponse de la route : 'ok' · 'muet' (eBay ou la base n'ont pas répondu : retenter, même identifiant) · 'refus'.
export function issue(r) {
  if (!r || !Number.isFinite(r.status) || r.status === 0) return 'muet';
  const j = r.body || {};
  if (j.ok) return 'ok';
  if (r.status >= 500 || j.reason === 'incertain' || j.reason === 'pas-su' || j.reason === 'numerotation-pas-su' || j.reason === 'marche-pas-su') return 'muet';
  return 'refus';
}
// Le code rangé d'un refus de la route (les codes de src/ebay/prevuesHorloge.js `CODES_ECHEC`).
export function codeRefus(r) {
  const j = (r && r.body) || {};
  const reason = String(j.reason || '');
  if (reason === 'offre' || reason === 'offre-plateforme') return 'offre';
  if (reason === 'bientot') return 'bientot';
  if (reason === 'abonnement') return 'abonnement';
  if (/^(not-connected|reconnecter|compte)/.test(reason) || r.status === 401) return 'compte';
  if (reason === 'champs' || reason === 'numero' || reason === 'parametres') return 'manque';
  return 'refus';
}
const texteErr = (code, detail) => (code + (detail ? ' · ' + String(detail).replace(/\s+/g, ' ').trim().slice(0, 160) : ''));

// `d` : { lire(chemin) → rows|null, lireDonnee(id, owner) → data|null|undefined, modifierDonnee(id, owner, fn) → true|false|null,
//         ebay(owner, compte, action, corps) → { status, body }, pousser(owner, notif), uuid() → 32 HEX, maintenant(), budgetMs, exclus }
export async function passagePrevuesEbay(d) {
  const horloge = d.maintenant || (() => Date.now());
  const debut = horloge(), budgetMs = d.budgetMs || 200000;
  const rows = await d.lire(cheminDus(debut));
  if (!Array.isArray(rows)) return { fait: false, raison: 'pas-su' };
  const b = { fait: true, dus: rows.length, vendeurs: 0, publiees: 0, programmees: 0, enLigneDites: 0, echecsDits: 0, refusees: 0, muettes: 0, echecs: 0, budgetAtteint: false };
  const exclus = new Set((d.exclus || []).map(String)), vus = new Set();
  for (const row of rows) {
    if (horloge() - debut > budgetMs) { b.budgetAtteint = true; break; }
    const owner = row && row.owner;
    if (typeof owner !== 'string' || !owner || exclus.has(owner) || vus.has(owner)) continue;
    vus.add(owner); b.vendeurs++;
    try { await passerVendeur(owner, d, b, horloge); } catch (_) { b.echecs++; }
  }
  return b;
}

// Écrire UN brouillon par comparer-et-échanger : `changer(br)` rend le brouillon neuf, ou undefined (rien à écrire). L'échéance
// de la ligne est recalculée à chaque écriture. ⇒ { ecrit: bool, w: true|false|null } (w null = lecture ratée : rien écrit).
async function ecrireBrouillon(d, owner, id, changer, horloge) {
  let ecrit = false;
  const w = await d.modifierDonnee(LIGNE_BROUILLONS, owner, (cur) => {
    ecrit = false;
    const items = objet(cur) && objet(cur.items) ? cur.items : null;
    if (!items || !objet(items[id])) return undefined;
    const neuf = changer(items[id]);
    if (neuf === undefined) return undefined;
    const it2 = { ...items, [id]: neuf };
    ecrit = true;
    return { ...cur, items: it2, majAt: horloge(), prochaine: prochaineEcheanceEbay(it2, horloge()) };
  });
  return { ecrit: w === true && ecrit, w };
}

async function passerVendeur(owner, d, b, horloge) {
  const data = await d.lireDonnee(LIGNE_BROUILLONS, owner);
  if (data === undefined) { b.echecs++; return; }          // pas su ⇒ rien n'est envoyé, rien n'est écrit
  const items = objet(data) && objet(data.items) ? data.items : {};
  const pousser = async (n) => { try { await d.pousser(owner, n); return true; } catch (_) { b.echecs++; return false; } };
  for (const [id, br] of Object.entries(items)) {
    if (!objet(br)) continue;
    const t = horloge();
    if (prevueAEnvoyer(br)) {
      const g = gestePrevue({ ms: br.prevu.ms, gratuit: br.prevu.gratuit, maintenant: t });
      if (g !== 'attendre') await envoyerPrevue(owner, id, br, g, d, b, horloge, pousser);
      continue;
    }
    const e = echeanceMiseEnLigne(br, t);
    if (e != null && e <= t) await direMiseEnLigne(owner, id, br, d, b, horloge, pousser);
    const f = echecADire(br, t);
    if (f != null && f <= t) {
      const r = await ecrireBrouillon(d, owner, id, (c) => (c.prevu && c.prevu.err && !c.prevu.errNotifie ? { ...c, prevu: { ...c.prevu, errNotifie: horloge() } } : undefined), horloge);
      if (r.ecrit && await pousser(notifEchec(br, id))) b.echecsDits++;
    }
  }
  // L'échéance relue (rien écrit si la lecture rate, ni si elle n'a pas bougé).
  await d.modifierDonnee(LIGNE_BROUILLONS, owner, (cur) => {
    if (!objet(cur)) return undefined;
    const t = horloge(), p = prochaineEcheanceEbay(cur.items, t), avant = cur.prochaine == null ? null : Number(cur.prochaine);
    const due = (x) => x != null && x <= t;
    if (avant === p || (due(avant) && due(p))) return undefined;
    return { ...cur, prochaine: p };
  });
}

async function envoyerPrevue(owner, id, br, geste, d, b, horloge, pousser) {
  const p = br.prevu, compte = p.compte || 'principal';
  const toujoursLa = (c) => prevueAEnvoyer(c) && Number(c.prevu.ms) === Number(p.ms);
  // 1. L'identifiant d'envoi STABLE, rangé AVANT tout envoi (celui que l'app a déjà rangé est repris tel quel).
  let uuid = String(br.uuid || '');
  if (!uuid) {
    const neuf = String(d.uuid());
    let repris = '', encore = false;
    const r = await ecrireBrouillon(d, owner, id, (c) => {
      encore = toujoursLa(c); repris = '';
      if (!encore) return undefined;
      if (c.uuid) { repris = String(c.uuid); return undefined; }
      return { ...c, uuid: neuf };
    }, horloge);
    if (r.w !== true) { b.echecs++; return; }            // lecture KO / écriture ratée ⇒ rien n'est envoyé
    if (!encore) return;                                  // annulée ou partie entre-temps
    uuid = repris || (r.ecrit ? neuf : '');
    if (!uuid) { b.echecs++; return; }
  }
  const scheduleTime = geste === 'programmer' ? new Date(Number(p.ms)).toISOString() : '';
  const ranger = async (code, detail) => {
    const r = await ecrireBrouillon(d, owner, id, (c) => (toujoursLa(c) ? { ...c, prevu: { ...c.prevu, err: texteErr(code, detail), errAt: horloge(), errNotifie: horloge() } } : undefined), horloge);
    if (r.ecrit) { b.refusees++; if (await pousser(notifEchec({ ...br, prevu: { ...p, err: texteErr(code, detail), errAt: horloge() } }, id))) b.echecsDits++; }
  };
  const muette = async () => {
    b.muettes++;
    const essais = (Number(p.essais) || 0) + 1;
    if (essais >= ESSAIS_MAX_PREVUE) { await ranger('incertain', ''); return; }
    await ecrireBrouillon(d, owner, id, (c) => (toujoursLa(c) ? { ...c, prevu: { ...c.prevu, essais } } : undefined), horloge);
  };
  // 2. La vérification d'eBay (frais lus) — l'annonce envoyée est CELLE qu'il a vérifiée en la programmant (`prevu.item`).
  const v = await d.ebay(owner, compte, 'pubverify', { item: p.item, scheduleTime });
  const iv = issue(v);
  if (iv === 'muet') { await muette(); return; }
  if (iv === 'refus') { await ranger(codeRefus(v), (v.body && v.body.error) || ''); return; }
  const fees = typeof v.body.fees === 'number' && Number.isFinite(v.body.fees) ? v.body.fees : null;
  // Des frais > 0 (ou pas annoncés) ne partent jamais sans SON accord du montant (`prevu.fraisOk`).
  if (fees == null || (fees > 0.004 && !(typeof p.fraisOk === 'number' && Math.abs(p.fraisOk - fees) < 0.005))) {
    await ranger('frais', fees == null ? '' : fees.toFixed(2).replace('.', ',') + ' €'); return;
  }
  // 3. L'envoi, avec l'identifiant rangé.
  const r = await d.ebay(owner, compte, 'programmer', { confirme: true, uuid, fraisVus: fees, scheduleTime, item: p.item, numerotation: p.numerotation });
  let j = (r && r.body) || {};
  // « Déjà chez eBay » ne vaut « partie » que si un envoi de CETTE prévue a déjà pu avoir lieu (identifiant rangé avant ce passage,
  // ou un essai resté muet) : sinon c'est une AUTRE annonce de ce N°, et c'est un refus dit (jamais l'ItemID d'une autre annonce).
  const dejaEnvoyee = !!br.uuid || Number(p.essais) > 0;
  if (!j.ok && r && r.status === 409 && /^deja-/.test(String(j.reason || '')) && j.itemId && dejaEnvoyee) j = { ok: true, itemId: String(j.itemId), retrouvee: true };
  if (j.ok && j.itemId) {
    const prog = !!scheduleTime && j.enLigneMaintenant !== true;
    const t = horloge();
    const w = await ecrireBrouillon(d, owner, id, (c) => {
      if (objet(c.programme) && c.programme.itemId) return undefined;          // l'app l'a déjà rangée : rien à réécrire
      const { prevu: _p, ...reste } = c;
      return { ...reste, etatBrouillon: prog ? 'programmee' : 'en-ligne',
        programme: { itemId: String(j.itemId), debut: j.debut || (prog ? scheduleTime : null), fin: j.fin || null, demande: prog ? scheduleTime : null, sku: j.sku || '',
          enLigneMaintenant: !prog, at: t, compte, pseudo: '', depuisPrevue: Number(p.ms), par: 'serveur', ...(prog ? {} : { notifie: t }) },
        envoi: { ok: true, at: t } };
    }, horloge);
    if (prog) { if (w.ecrit) b.programmees++; else b.echecs++; return; }
    if (!w.ecrit) { b.echecs++; return; }                // pas rangée : le passage suivant la retrouve (même identifiant)
    b.publiees++;
    if (await pousser(notifEnLigne(br, j.itemId))) b.enLigneDites++;
    return;
  }
  if (issue(r) === 'muet' || j.ok) { await muette(); return; }
  await ranger(codeRefus(r), j.error || '');
}

async function direMiseEnLigne(owner, id, br, d, b, horloge, pousser) {
  const pr = br.programme, itemId = String(pr.itemId);
  let marque = horloge();
  // Programmée chez eBay : relue ACTIVE chez eBay avant d'être dite (une programmation annulée sur eBay n'est pas « en ligne »).
  if (pr.demande && pr.enLigneMaintenant !== true) {
    const q = await d.ebay(owner, pr.compte || br.compte || 'principal', 'quantiteslire', { itemId });
    if (issue(q) !== 'ok') return;                         // pas su ⇒ redemandé au passage suivant
    const statut = String((q.body && q.body.statut) || '');
    if (statut && statut !== 'Active') marque = 'pas-en-ligne:' + statut.slice(0, 20);
    else if (!statut) return;
  }
  const r = await ecrireBrouillon(d, owner, id, (c) => (objet(c.programme) && String(c.programme.itemId) === itemId && !c.programme.notifie ? { ...c, programme: { ...c.programme, notifie: marque } } : undefined), horloge);
  if (r.ecrit && typeof marque === 'number' && await pousser(notifEnLigne(br, itemId))) b.enLigneDites++;
}
