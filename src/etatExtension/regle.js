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
import { cmpVersion, etatNavigateur } from '../extension/peutFaire.js';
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
  } else if (presences === undefined || presences === null) niveau = 'passu';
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
