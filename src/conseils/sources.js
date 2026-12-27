// ══════════════════════════════════════════════════════════════════════════════
//  LE ROBOT QUI CONSEILLE — LES SOURCES (11 déc. 2026, robot-conseiller)
// ══════════════════════════════════════════════════════════════════════════════
//  PUR : met en forme ce que l'app a DÉJÀ (les publications des écrans propriétaires, le centre de notifications de la
//  coque, les chiffres de `ChiffreConseil`) pour les règles de src/conseils/regles.js. AUCUN calcul neuf, aucune lecture :
//  tout arrive en paramètre (scripts/audit-robot-conseiller.cjs l'exécute sur des jeux fictifs).
//  Trois états par source (§5) : `undefined` en cours · `null` pas su · la valeur lue.
//
//  ing = {
//    pret,            // le nuage est arrivé (`isCloudReady`) : avant, une publication absente est EN COURS, après, PAS SUE
//    aposter,         // la ligne `vrm_colis_aposter` (Ma journée) — crue 12 h (`publicationColisFraiche`)
//    retirer,         // la ligne `vrm_colis_retirer` (Achats) — crue 12 h
//    notifs,          // le centre de notifications de la coque (`notifItems`) ; `undefined` tant qu'il n'est pas calculé
//    pubs,            // `lirePublications(localStorage, uid)` (`vrm_a_trancher`, src/aTrancher.js)
//    comptes,         // `comptesARelireDe(liveStats)` (undefined · null · [{ login, jours }])
//    chiffres,        // `lireChiffres()` (src/accompagnement.js) : `coque.extension`, `annonces.prixMini`, `robot.offres`, `robot.repub`
//    extensionPosee,  // la coque a eu le temps d'entendre l'extension (sinon « absente » n'est pas encore su)
//  }
// ══════════════════════════════════════════════════════════════════════════════
import { colisSurs, ventesFraichesSauf } from '../robot/parole.js';
export const FRAIS_MS = 12 * 3600e3;
const fini = (x) => Number.isFinite(Number(x));
const frais = (pub, maintenant) => !!pub && typeof pub === 'object' && fini(pub.at) && maintenant - Number(pub.at) < FRAIS_MS && maintenant - Number(pub.at) > -FRAIS_MS;
const jourIso = (x) => (typeof x === 'string' && /^\d{4}-\d{2}-\d{2}/.test(x) ? x.slice(0, 10) : null);

// Une publication absente ou trop vieille : en cours tant que le nuage n'est pas là, pas sue ensuite (jamais « 0 »).
const absente = (ing) => (ing.pret ? null : undefined);

export function sourceColisEnvoyer(pub, ing, maintenant) {
  if (!frais(pub, maintenant)) return absente(ing);
  if (!Number.isInteger(pub.total) || pub.total < 0) return null;
  // La date limite la plus proche, LUE (l'e-mail du bordereau) ; une limite estimée n'est jamais dite (§5 : un plancher).
  const lues = (Array.isArray(pub.liste) ? pub.liste : []).filter((x) => x && jourIso(x.jour) && !x.estimee)
    .sort((a, b) => `${a.jour}${a.heure || '99'}`.localeCompare(`${b.jour}${b.heure || '99'}`));
  const p = lues[0] || null;
  // (26 déc., <robot-parle-vrai>) ce qui PRESSE à coup sûr : les colis des comptes dont les ventes sont relues du jour. eBay et les
  // autres sites ne sont pas dans la liste (leur retard est lu chez eux) : ce qui reste de `enRetard` une fois la liste retirée.
  const surs = colisSurs(pub, ventesFraichesSauf(ing.comptes));
  const presse = surs.filter((x) => jourIso(x.jour) && !x.estimee).sort((a, b) => jourIso(a.jour).localeCompare(jourIso(b.jour)))[0] || null;
  const retardListe = (Array.isArray(pub.liste) ? pub.liste : []).filter((x) => x && x.retard === true).length;
  const enRetardSur = Math.max(0, (Number.isInteger(pub.enRetard) ? pub.enRetard : 0) - retardListe) + surs.filter((x) => x.retard === true).length;
  return { n: pub.total, enRetardSur, jourSur: presse ? jourIso(presse.jour) : null, enRetard: Number.isInteger(pub.enRetard) ? pub.enRetard : 0, premier: p ? { jour: jourIso(p.jour), heure: p.heure || '', estimee: false } : null };
}

export function sourceColisRetirer(pub, ing, maintenant) {
  if (!frais(pub, maintenant)) return absente(ing);
  if (!Number.isInteger(pub.total) || pub.total < 0) return null;
  // Le premier jour limite des colis comptés (le tuple publié : [date limite, arrivée, …]).
  const jours = (Array.isArray(pub.colis) ? pub.colis : []).map((t) => (Array.isArray(t) ? jourIso(t[0]) : null)).filter(Boolean).sort();
  return { n: pub.total, urgents: Number.isInteger(pub.urgents) ? pub.urgents : 0, premier: jours[0] || null };
}

// Le centre de notifications : `dv: 'num'` = deux annonces sous un N° ; `dv: true` = vendu, encore en ligne ailleurs ;
// `job: 'urssaf'` = le rappel URSSAF (`rappelUrssaf`). Une liste calculée sans ces lignes = « rien » (lu).
export function sourcesNotifs(notifs) {
  if (notifs === undefined) return { numerosDouble: undefined, venduesEnLigne: undefined, urssaf: undefined };
  if (!Array.isArray(notifs)) return { numerosDouble: null, venduesEnLigne: null, urssaf: null };
  const dbl = notifs.filter((x) => x && x.dv === 'num');
  const ail = notifs.filter((x) => x && x.dv === true && Number.isInteger(x.n) && x.n > 0);
  const u = notifs.find((x) => x && x.job === 'urssaf' && x.urssaf);
  const nDbl = dbl.reduce((t, x) => t + (Number.isInteger(x.n) ? x.n : 0), 0);
  const nAil = ail.reduce((t, x) => t + x.n, 0);
  return {
    numerosDouble: { n: nDbl, nums: [] },
    venduesEnLigne: { n: nAil, vieux: ail.length > 0 && ail.every((x) => x.vieux === true), tab: ail[0] ? ail[0].tab || null : null, sig: ail.map((x) => `${x.tab}:${x.n}`).join(',') },
    urssaf: u ? { aFaire: true, label: u.urssaf.label, dueIso: u.urssaf.dueIso, proche: !!u.urssaf.proche, daysLeft: u.urssaf.daysLeft } : { aFaire: false },
  };
}

// `vrm_a_trancher` : un nombre par source, cru 12 h (la règle de src/aTrancher.js) ; absent ⇒ pas su sur cet appareil.
export function sourceATrancher(pubs, cle, maintenant) {
  if (pubs === undefined) return undefined;
  const p = pubs && pubs[cle];
  if (!p || !frais(p, maintenant) || !Number.isInteger(p.n)) return null;
  return { n: p.n };
}

const chiffre = (chiffres, cle) => (chiffres && Object.prototype.hasOwnProperty.call(chiffres, cle) ? chiffres[cle] : undefined);

export function donneesRobot(ing = {}, maintenant = Date.now()) {
  const n = sourcesNotifs(ing.notifs);
  const ext = chiffre(ing.chiffres, 'coque.extension');
  const pm = chiffre(ing.chiffres, 'annonces.prixMini');
  return {
    colisEnvoyer: sourceColisEnvoyer(ing.aposter, ing, maintenant),
    colisRetirer: sourceColisRetirer(ing.retirer, ing, maintenant),
    numerosDouble: n.numerosDouble,
    venduesEnLigne: n.venduesEnLigne,
    urssaf: n.urssaf,
    prixAchat: sourceATrancher(ing.pubs, 'achats-sans-prix', maintenant),
    comptes: ing.comptes,
    extension: ext === undefined || (ext === 'absente' && !ing.extensionPosee) ? undefined : ext,
    prixMini: pm === undefined ? undefined : pm,
    offres: chiffre(ing.chiffres, 'robot.offres'),
    repub: chiffre(ing.chiffres, 'robot.repub'),
  };
}
