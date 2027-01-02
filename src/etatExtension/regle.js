// ═══════════════════════════════════════════════════════════════════════════
// LE VOYANT DE L'EXTENSION — la règle PURE (19 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (19 déc.) : « on ne voit pas quand l'extension est connectée, ce n'est pas très visuel, et on ne peut pas vraiment
// savoir les actions qu'on peut faire. Améliore ça. » — et : « mettre le temps : ça fait 24 h que ça n'a pas été connecté ».
//
// UNE vérité, LA PORTE : chaque tuile « ce que je peux faire » est le verdict de `peutAgir` (src/agir/peutAgir.js) pour CE
// geste sur CE compte — la même fonction que le bouton qui partirait. Le voyant ne peut donc JAMAIS promettre ce que le
// bouton refuserait (scripts/audit-voyant-extension.cjs le vérifie sur 4 000 cas inventés).
//
// Quatre états, jamais un cinquième (« pas su » ne vaut pas « oui », §5, §8) :
//   connecte  une extension connectée à CE compte VRM est vue maintenant (présence < 3 min, ou ce navigateur l'a) ;
//   retard    elle est vue, mais sa version est sous celle qu'attend l'app (le geste : la mettre à jour) ;
//   eteint    aucune n'est vue maintenant (ordinateur éteint, navigateur fermé) — depuis quand, si on le sait ;
//   passu     les présences n'ont pas pu être lues (ou pas encore).
// Par compte : ouvert maintenant (oui · non · pas su), vu pour la dernière fois, lu pour la dernière fois (`capturedAt`,
// jamais `updated_at`, §4.3), et les tuiles.
// Aucune lecture, aucun rendu, aucune langue.
// ═══════════════════════════════════════════════════════════════════════════
import { peutAgir } from '../agir/peutAgir.js';
import { cmpVersion, etatNavigateur, nomAppareil } from '../extension/peutFaire.js';
import { familleCourte } from '../agir/court.js';

export const VOYANT_ALLUME_MS = 3 * 60000 + 60000;   // la présence (écrite chaque minute, « allumée » < 3 min) + 1 min de tolérance
export const ETATS_VOYANT = Object.freeze(['connecte', 'retard', 'eteint', 'passu']);

// Les tuiles, par site : le geste de la PORTE (clé de GESTES_AGIR) et son icône. « Lire » n'est pas un geste de la porte :
// il est vrai quand l'extension a CE compte ouvert maintenant (elle le relit à chaque passage).
export const TUILES_VOYANT = Object.freeze({
  vinted: Object.freeze([
    { id: 'republier', geste: 'republier', icone: 'sync' },
    { id: 'favoris', geste: 'favoris', icone: 'heart' },
    { id: 'prix', geste: 'prix', icone: 'tag' },
    { id: 'offres', geste: 'offre', icone: 'chat' },
    { id: 'bordereaux', geste: 'bordereau', icone: 'printer' },
    { id: 'lire', geste: '', icone: 'eye' },
  ]),
  leboncoin: Object.freeze([
    { id: 'republier', geste: 'republier', icone: 'sync' },
    { id: 'favoris', geste: 'favoris', icone: 'heart' },
    { id: 'prix', geste: 'prix', icone: 'tag' },
    { id: 'offres', geste: 'offre', icone: 'chat' },
    { id: 'lire', geste: '', icone: 'eye' },
  ]),
  vestiaire: Object.freeze([
    { id: 'favoris', geste: 'favoris', icone: 'heart' },
    { id: 'prix', geste: 'prix', icone: 'tag' },
    { id: 'offres', geste: 'offre', icone: 'chat' },
    { id: 'lire', geste: '', icone: 'eye' },
  ]),
});

const str = (v) => String(v == null ? '' : v).trim();
const idDe = (site, c) => (site === 'leboncoin' ? str(c).replace(/^lbc-account:/i, '') : str(c));
const versionOk = (v) => /^\d{1,3}\.\d{1,4}\.\d{1,4}$/.test(str(v));

// Le navigateur ICI a-t-il CE compte dans son onglet (le cookie lu à l'instant) ? Vinted seulement.
function ouvertIci(F, site, id) {
  if (site !== 'vinted') return false;
  const e = F.ext || {};
  let code = '';
  try { code = etatNavigateur({ ...F, telephone: false }).code; } catch (_) { code = ''; }
  if (code !== 'ok' && code !== 'maj') return false;
  const u = str(e.etat && e.etat.vinted && e.etat.vinted.uid);
  return !!u && u === id && !(e.etat && e.etat.vintedPasSu);
}

// L'état d'UN compte. `captures` : { 'site:id': ms } — la dernière lecture rangée (undefined = pas su).
export function etatCompteVoyant(F, { site, id, nom = '' }, { captures, maintenant }) {
  const s = str(site), i = idDe(s, id);
  const presences = F.presences;
  const tient = (p) => p && Array.isArray(p.comptes) && p.comptes.some((c) => c && c.site === s && idDe(s, c.id) === i);
  const ici = ouvertIci(F, s, i);
  let vuAt = ici ? maintenant : null;
  let ouvert = ici ? true : null;
  if (Array.isArray(presences)) {
    const avec = presences.filter((p) => tient(p) && Number(p.atMs) > 0);
    for (const p of avec) if (!vuAt || Number(p.atMs) > vuAt) vuAt = Math.min(Number(p.atMs), maintenant);
    if (!ici) ouvert = avec.some((p) => maintenant - Number(p.atMs) < VOYANT_ALLUME_MS && Number(p.atMs) <= maintenant + 120000);
  }
  const k = s + ':' + i;
  // `captures.__sites` : les sites dont la lecture est connue ; un autre site ⇒ « pas su » (jamais « jamais lu »).
  const connu = captures && (!Array.isArray(captures.__sites) || captures.__sites.includes(s));
  const lu = !connu ? undefined : Number.isFinite(captures[k]) ? captures[k] : null;
  const tuiles = (TUILES_VOYANT[s] || []).map((t) => {
    if (!t.geste) return { id: t.id, icone: t.icone, geste: '', ok: ouvert === true, verdict: null, famille: ouvert === true ? '' : ouvert === false ? 'connexion' : 'lecture' };
    const v = peutAgir(F, { site: s, compte: i, geste: t.geste });
    return { id: t.id, icone: t.icone, geste: t.geste, ok: !!v.ok, verdict: v, famille: familleCourte(v) };
  });
  const premierNon = tuiles.find((t) => !t.ok && t.verdict);
  const agit = tuiles.some((t) => t.ok && t.geste);
  // Un compte qui agit mais dont un geste attend la mise à jour garde CE geste (« Mets l'extension à jour ») : une tuile éteinte sans son geste ne sert à rien.
  const majNon = tuiles.find((t) => !t.ok && t.verdict && t.famille === 'maj');
  const etat = agit ? 'agit' : ouvert === null ? 'passu' : premierNon && premierNon.famille === 'maj' ? 'retard' : ouvert ? 'lecture' : 'ferme';
  return { site: s, id: i, nom: str(nom) || i, ouvert, vuAt, lu, etat, tuiles, raison: agit ? (majNon ? majNon.verdict : null) : premierNon ? premierNon.verdict : null };
}

// (1er janv. 2027, v25-direct) La liste des présences n'a pas pu être relue depuis plus de 4 min (réseau coupé, onglet resté caché) : aucun
// ordinateur n'y paraît allumé, et pourtant rien n'a été constaté. « Hors ligne » ne se dit que sur une liste relue. `presencesA` absent
// (appelant d'avant) : la règle d'avant.
export const presencesVieilles = (f, maintenant = Date.now()) => Number(f && f.presencesA) > 0 && maintenant - Number(f.presencesA) >= VOYANT_ALLUME_MS;

// L'ÉTAT GÉNÉRAL et les comptes. `comptes` : [{ site, id, nom }] (les identités lues, jamais un nom ressemblant).
export function etatVoyant(F, { comptes = [], captures = undefined, maintenant = Date.now() } = {}) {
  const f = F && typeof F === 'object' ? F : null;
  if (!f) return { niveau: 'passu', vuAt: null, version: '', attendue: '', comptes: [] };
  const presences = f.presences;
  const ext = f.ext || {};
  const attendue = str(f.attendue);
  let navCode = '';
  try { navCode = etatNavigateur({ ...f, telephone: false }).code; } catch (_) { navCode = ''; }
  const iciVivante = navCode === 'ok' || navCode === 'maj' || navCode === 'retard';
  const allumees = Array.isArray(presences) ? presences.filter((p) => p && Number(p.atMs) > 0 && maintenant - Number(p.atMs) < VOYANT_ALLUME_MS && Number(p.atMs) <= maintenant + 120000) : [];
  const toutes = Array.isArray(presences) ? presences.filter((p) => p && Number(p.atMs) > 0) : [];
  const dernier = toutes.reduce((m, p) => Math.max(m, Math.min(Number(p.atMs), maintenant)), 0) || null;
  // La version : celle de CE navigateur s'il la dit, sinon la plus récente des extensions allumées.
  const verIci = iciVivante && versionOk(ext.version) ? str(ext.version) : '';
  const verAil = allumees.map((p) => str(p.ver)).filter(versionOk).sort(cmpVersion).pop() || '';
  const version = verIci || verAil;
  const lignes = (Array.isArray(comptes) ? comptes : []).filter((c) => c && TUILES_VOYANT[str(c.site)] && str(c.id))
    .map((c) => etatCompteVoyant(f, c, { captures, maintenant }));
  let niveau;
  if (iciVivante || allumees.length) {
    const enRetard = navCode === 'retard' || (version && versionOk(attendue) && cmpVersion(version, attendue) < 0);
    niveau = enRetard ? 'retard' : 'connecte';
  } else if (presences === undefined || presences === null || presencesVieilles(f, maintenant)) niveau = 'passu';
  else niveau = 'eteint';
  return { niveau, vuAt: niveau === 'connecte' || niveau === 'retard' ? maintenant : dernier, version, attendue, comptes: lignes,
    nAgit: lignes.filter((l) => l.etat === 'agit').length };
}

// L'unique geste qui débloque un compte (un code ; l'écran le traduit). '' = aucun ici.
export function gesteDeblocage(l) {
  if (!l) return '';
  if (l.etat === 'agit') return l.raison && l.raison.geste === 'mettre-a-jour' ? 'maj' : '';
  const g = l.raison && l.raison.geste;
  if (g === 'mettre-a-jour') return 'maj';
  if (g === 'ouvrir-site' || g === 'ouvrir-comptes') return 'ouvrir';
  if (g === 'reprendre') return 'reprendre';
  if (g === 'brancher') return 'brancher';
  if (l.ouvert === false) return 'ouvrir';
  return '';
}

// ── (31 déc., v19-extfeuille) LA SITUATION, en un code : LA phrase de la feuille et SON geste. ─────────────────────────────────
// Julien, sur son iPhone : « éteinte » alors que l'extension tournait sous un AUTRE compte VRM. Ce que l'extension de CE navigateur
// dit passe devant (autre compte VRM, muette, deux copies…) SAUF si un autre ordinateur est allumé sur ce compte : alors elle est « en
// marche », et l'écart d'ici est rendu à part (`ici`). De l'autre compte VRM, RIEN n'est rendu (ni adresse, ni nom, ni donnée).
//   code  : lecture · passu · arret · autre-vrm · sans-vrm · plusieurs · perime · muette · retard · marche · eteint · jamais
//   geste : '' · reprendre · brancher · page · recharger · maj · ouvrir (ce navigateur a l'extension) · ordinateur · installer
export const CODES_SITUATION = Object.freeze(['lecture', 'passu', 'arret', 'autre-vrm', 'sans-vrm', 'plusieurs', 'perime', 'muette', 'retard', 'marche', 'eteint', 'jamais']);
const ICI = { 'autre-vrm': ['autre-vrm', 'brancher'], vrm: ['sans-vrm', 'brancher'], plusieurs: ['plusieurs', 'page'], perime: ['perime', 'page'], muette: ['muette', 'recharger'], 'vrm-passu': ['muette', 'recharger'] };

// Les navigateurs connus de ce compte VRM : une présence (5.436) ou une ligne d'appareil (plus ancienne), par identifiant, le plus frais d'abord.
export function navigateursConnus(F, maintenant = Date.now()) {
  const par = new Map();
  const poser = (id, x) => { const at = Number(x && x.atMs) || 0; const k = String(id || '').replace(/^ext_appareil_/, ''); if (!k || !(at > 0)) return; const v = par.get(k);
    if (!v || at > v.atMs) par.set(k, { id: k, atMs: Math.min(at, maintenant), nom: nomAppareil(x) || (v ? v.nom : ''), ver: versionOk(x.ver) ? str(x.ver) : v ? v.ver : '', allume: false }); };
  for (const p of Array.isArray(F && F.presences) ? F.presences : []) if (p) poser(p.id, p);
  const presents = new Map([...par].map(([k, v]) => [k, v.atMs]));
  // (1er janv. 2027) Les comptes que CE navigateur avait ouverts à son dernier signe, par identifiant (`site:id`).
  const tenus = new Map((Array.isArray(F && F.presences) ? F.presences : []).filter(Boolean).map((p) => [str(p.id).replace(/^ext_appareil_/, ''), (Array.isArray(p.comptes) ? p.comptes : []).filter((c) => c && str(c.site) && str(c.id)).map((c) => str(c.site) + ':' + idDe(str(c.site), c.id))]));
  for (const a of Array.isArray(F && F.appareils) ? F.appareils : []) if (a) poser(a.id, a);
  for (const v of par.values()) v.comptes = tenus.get(v.id) || [];
  for (const v of par.values()) v.allume = presents.has(v.id) && maintenant - presents.get(v.id) < VOYANT_ALLUME_MS;   // « allumé » : la présence seule le prouve
  return [...par.values()].sort((a, b) => b.atMs - a.atMs);
}

// (1er janv. 2027, capture de Julien : six « Chrome (Mac) » pour un seul Chrome) Chaque dossier d'extension installé crée une identité de
// plus : l'ancienne reste, muette. Un navigateur ÉTEINT dont un autre du MÊME nom, vu plus tard, a une version STRICTEMENT plus récente est
// rangé à part (`anciens`), jamais effacé. Allumé, sans nom, sans version ou à version égale : il reste en vue — rien n'est deviné.
export function rangerNavigateurs(navs) {
  const l = Array.isArray(navs) ? navs : [];
  const depasse = (x) => !x.allume && !!x.nom && !!x.ver && l.some((y) => y !== x && y.nom === x.nom && y.ver && y.atMs >= x.atMs && cmpVersion(y.ver, x.ver) > 0);
  return { principaux: l.filter((x) => !depasse(x)), anciens: l.filter(depasse) };
}

export function situationVoyant(F, e, maintenant = Date.now()) {
  const vide = { code: 'passu', geste: '', ici: '', vuAt: null, nav: '', version: '', attendue: '', ouverts: 0, allumes: 0, navigateurs: [] };
  if (!F) return { ...vide, code: 'lecture' };
  const navs = navigateursConnus(F, maintenant), dernier = navs[0] || null;
  let nc = ''; try { nc = etatNavigateur({ ...F, telephone: false }).code; } catch (_) { nc = ''; }
  const present = !!(F.ext && (F.ext.present || F.ext.installeeIci));
  const ici = present && ICI[nc] ? ICI[nc] : null;
  // Le navigateur d'ICI, passé à un autre compte VRM, garde quelques minutes sa présence d'avant : elle ne compte pas.
  const moi = str(F.ext && F.ext.etat && F.ext.etat.ici && F.ext.etat.ici.appareil);
  const allumee = navs.some((x) => x.allume && x.id !== moi);
  // « En marche » nomme le navigateur ALLUMÉ (celui d'ici d'abord) et SA version : jamais le dernier vu, ni la version d'un autre.
  const vifs = navs.filter((x) => x.allume), vif = vifs.find((x) => x.id === moi) || vifs[0] || null;
  const base = { ...vide, allumes: vifs.length, navigateurs: navs, vuAt: dernier ? dernier.atMs : null, nav: vif ? vif.nom : dernier ? dernier.nom : '', version: (e && e.niveau !== 'retard' && vif && vif.ver) || (e && e.version) || '', attendue: (e && e.attendue) || '',
    ouverts: ((e && e.comptes) || []).filter((c) => c.ouvert === true).length };
  if (F.toutArrete && F.toutArrete.on === true) return { ...base, code: 'arret', geste: 'reprendre' };
  const niveau = e ? e.niveau : 'passu';
  if (ici && !allumee) return { ...base, code: ici[0], geste: ici[1], ici: ici[0] };
  if (niveau === 'connecte' || niveau === 'retard') return { ...base, code: niveau === 'retard' ? 'retard' : 'marche', geste: niveau === 'retard' ? 'maj' : '', ici: ici ? ici[0] : '' };
  if (niveau === 'passu') return { ...base, ...(F.presences === undefined ? { code: 'lecture' } : { code: 'passu', geste: 'recharger' }) };   // « pas su » a toujours une issue : relire
  if (!dernier) return { ...base, code: 'jamais', geste: F.telephone ? 'ordinateur' : 'installer' };
  return { ...base, code: 'eteint', geste: present ? 'ouvrir' : 'ordinateur' };
}

// Les gestes, dits UNE fois pour tous les comptes (jamais une grille par compte) : un geste est possible si AU MOINS UN compte passe la porte.
export function gestesEnsemble(e) {
  const l = (e && e.comptes) || [], par = new Map();
  for (const c of l) for (const t of c.tuiles) { const x = par.get(t.id) || { id: t.id, icone: t.icone, n: 0, sur: 0 }; x.sur++; if (t.ok) x.n++; par.set(t.id, x); }
  return { gestes: [...par.values()].map((x) => ({ ...x, ok: x.n > 0 })) };
}
