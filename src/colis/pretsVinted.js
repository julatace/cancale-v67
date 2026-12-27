// ════════════════════════════════════════════════════════════════════════════
//  « PRÊTS, D'APRÈS VINTED » (26 déc. 2026) — module PUR (exécuté par scripts/audit-prets-vinted.cjs, avec mutations).
//  Julien : « dans les achats, on voit jamais les à retirer ». MESURÉ (lecture seule) : 8 achats que Vinted dit « prêts à être retirés
//  au point relais » n'avaient aucun n° de suivi lu ; la règle du 21 déc. (« que les numéros », src/colis/retraitsNumeros.js) les
//  cachait. Elle reste vraie pour les CARTES de retrait ; ces achats-là se voient et se comptent à part, sans carte vide.
//   1. Un achat (SON n° de transaction) que Vinted dit au point (`isAtRelayStatus`), sans n° ni code ni QR lu. Un n° ou un code lu ⇒ il
//      devient une vraie carte et sort d'ici (`montres`) : jamais les deux à la fois.
//   2. Fini (retiré, reparti, coché) ⇒ absent.
//   3. Plus de 20 jours après l'arrivée ⇒ « à vérifier », hors du compte. L'arrivée : lue, sinon au plus tard la lecture qui le disait
//      déjà au point ; sinon l'achat lui-même (20 jours + 10 de transport).
//   4. PEUT-ÊTRE EN DOUBLE (la règle de src/retraitPreuves.js) : un colis compté que RIEN ne relie à un achat est peut-être l'un de ceux-ci.
//      Un colis en cache au plus un : on compte `achats − colis non reliés` du même compte (compte pas su : retiré du total), et l'écran
//      dit combien sont peut-être déjà au-dessus. Aucun achat n'est désigné comme étant ce colis. Lequel n'est pas compté deux fois : d'abord
//      celui que l'e-mail de CE n° nomme, puis un achat arrivé à la MÊME rue (lue des deux côtés), sinon le plus ancien.
//   LE COMPTE, en une phrase : « À retirer » = les colis à n° (cartes) + les achats que Vinted dit prêts, MOINS un achat par colis qu'aucune
//      identité ne relie. Chaque colis est donc compté une fois au plus ; il peut en manquer si un colis non relié n'est aucun de ces achats.
// ════════════════════════════════════════════════════════════════════════════
export const JOURS_MAX = 20, JOURS_TRANSPORT = 10, LECTURE_FRAICHE_MS = 24 * 3600000;
const J = 86400000;
const plat = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// La rue écrite dans un lieu (« ACCUEIL …, 2 RUE DU PORT, 35000 VILLE » ⇒ « 2 rue du port ») ; pas de rue lue ⇒ '' (jamais le nom ni la ville seuls).
export const rueDuLieu = (lieu) => { for (const m of String(lieu || '').split(',').map(plat)) if (/^(?:\d+ (?:bis |ter )?)?(?:rue|avenue|av|bd|boulevard|place|pl|quai|route|chemin|impasse|allee|cours|square|la basse|lieu dit|za|zac|zi) /.test(m + ' ') && m.split(' ').length > 1) return m; return ''; };
export const memeNom = (a, b) => !!plat(a) && plat(a) === plat(b);
const pos = (v) => (Number.isFinite(v) && v > 0 ? v : null);

// Après quel instant cet achat passe « à vérifier » (null = aucune date lue : pas su, il reste compté).
export function finPret(x) {
  const a = pos(x.arriveeMs); if (a) return a + JOURS_MAX * J;
  const b = pos(x.borneMs), c = pos(x.achatMs);
  const f = [b && b + JOURS_MAX * J, c && c + (JOURS_MAX + JOURS_TRANSPORT) * J].filter(Boolean);
  return f.length ? Math.min(...f) : null;
}

// achats    : [{ tx, uid, achatMs, arriveeMs, borneMs, luMs }] — au point d'après Vinted, sans n° ni code ;
// finis     : Set de tx (retiré, reparti, coché) · montres : Set de tx (déjà une carte) ;
// douteux  : Set de tx (un colis du même point, fini APRÈS la lecture de Vinted, est peut-être le leur) ⇒ « à vérifier », jamais compté ;
// orphelins : [uid | '' | { uid, lieu, nom, cle }] — un par colis COMPTÉ qu'aucune identité ne relie à un achat ('' = compte pas su).
// Rend { prets: [{ …, compte, fin }], vieux, n, doubles, luMs } — `n` = ceux qui comptent.
export function pretsVinted({ achats = [], finis = null, montres = null, douteux = null, orphelins = [], maintenant = Date.now() } = {}) {
  const vus = new Set(), prets = [], vieux = [];
  for (const a of achats || []) {
    const tx = String((a && a.tx) || ''); if (!tx || vus.has(tx)) continue;
    if ((finis && finis.has(tx)) || (montres && montres.has(tx))) continue;
    vus.add(tx);
    const fin = finPret(a);
    if ((douteux && douteux.has(tx)) || (fin != null && maintenant > fin)) vieux.push({ ...a, tx, fin, compte: false }); else prets.push({ ...a, tx, fin, compte: true });
  }
  prets.sort((a, b) => (b.achatMs || 0) - (a.achatMs || 0));
  const retirer = (l, o) => {
    const libres = l.filter((x) => x.compte); if (!libres.length) return false;
    const rue = rueDuLieu(o.lieu), nomme = o.nom ? libres.filter((x) => memeNom(x.nom, o.nom)) : [], ici = rue ? libres.filter((x) => rueDuLieu(x.lieu) === rue) : [];
    const x = nomme.length === 1 ? nomme[0] : ici.length ? ici[ici.length - 1] : libres[libres.length - 1];
    // (27 déc. soir, Julien : « mon ensemble tailleur est « à vérifier » alors qu'il n'est pas retiré ») Il reste À RETIRER : `avec` = le colis
    // sans identité qui est déjà compté au MÊME point. L'écran le montre DANS la carte de ce colis, avec sa photo ; un carton, une carte.
    x.compte = false; if (o.coche) { x.coche = true; return true; }
    x.dejaVu = nomme.length === 1 || ici.length > 0; if (x.dejaVu) x.avec = String(o.cle || ''); return true; };
  const orph = (orphelins || []).map((o) => (o && typeof o === 'object' ? o : { uid: o || '', lieu: '', nom: '', cle: '', coche: false }));
  // Ceux qui disent quelque chose d'abord (un nom, une rue), pour que le tirage par défaut ne prenne pas l'achat d'un autre.
  const force = (o) => { const l = prets.filter((x) => !o.uid || String(x.uid) === String(o.uid)); return (o.nom && l.filter((x) => memeNom(x.nom, o.nom)).length === 1 ? 2 : 0) || (rueDuLieu(o.lieu) && l.some((x) => rueDuLieu(x.lieu) === rueDuLieu(o.lieu)) ? 1 : 0); };
  for (const o of orph.map((x) => [x, force(x)]).sort((a, b) => b[1] - a[1] || (b[0].uid ? 1 : 0) - (a[0].uid ? 1 : 0)).map((x) => x[0])) retirer(o.uid ? prets.filter((x) => String(x.uid) === String(o.uid)) : prets, o);
  // (27 déc., audit : « je touche Retiré, le nombre ne baisse pas et un autre achat réapparaît ») Un colis sans achat qu'il a marqué « Retiré » (`coche`)
  // garde sa place : l'achat qu'il couvrait reste hors du compte, « à vérifier », tant que Vinted n'a rien dit.
  for (let i = prets.length - 1; i >= 0; i--) if (prets[i].coche) { vieux.push(prets[i]); prets.splice(i, 1); }
  const n = prets.filter((x) => x.compte).length;
  const lus = prets.map((x) => pos(x.luMs)).filter(Boolean);
  return { prets, vieux, n, doubles: prets.length - n, luMs: lus.length ? Math.min(...lus) : null };
}
// L'âge de la lecture à dire en tête du groupe : null si elle a moins de 24 h (ou n'est pas sue), sinon le nombre de jours (≥ 1).
export const ageLecture = (luMs, maintenant = Date.now()) => (pos(luMs) && maintenant - luMs > LECTURE_FRAICHE_MS ? Math.max(1, Math.round((maintenant - luMs) / J)) : null);

