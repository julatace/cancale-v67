// ══════════════════════════════════════════════════════════════════════════════
//  « ANCIENNE ENCORE EN LIGNE → SUPPRIMER » (20 déc. 2026, lot repub-reconnu-20dec)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (20 déc.) : « ça n'a pas du tout reconnu l'ancienne annonce que j'ai republiée … Ça m'a pas dit de la supprimer. »
// Puis, sa règle : « le bouton supprimer ne marchera que si l'extension est allumée, sinon ça lui dira bien : il faudra que tu
// ailles supprimer manuellement ».
//   · La carte (l'île « Reconnu par VRM », src/reconnu/annoncer.js) ne s'ouvre que si la marque LUE désigne UN dossier et que la
//     lecture COMPLÈTE du compte (< 24 h) montre l'ancienne en ligne (src/reconnu/ancienne.js <ancienne-regle>) — jamais un titre.
//   · « Supprimer » N'AGIT QUE si la porte `peutAgir` (src/agir/) dit oui pour CE compte (l'extension connectée, ce compte dans
//     un onglet, à jour) : alors SA confirmation « sans retour », puis la commande à l'extension (le même geste que « Republier à
//     la main », `supprimervinted`), et son suivi note la suppression demandée (`demandeSuppression`).
//   · Sinon RIEN ne part : la carte dit « Extension pas connectée : supprime-la toi-même sur Vinted » et ouvre l'annonce.
// Les dépendances sont passées (la porte, l'envoi, la confirmation, la base locale) : scripts/audit-repub-carte-ancienne.cjs
// exécute ce module tel quel, les deux cas.
import { tr } from '../i18n/index.js';
import { demandeSuppression } from '../republierMain.js';
import { terminerSurEbay } from '../ebayParite.js';

const str = (v) => String(v == null ? '' : v).trim();
// (20 déc., Julien : « ça doit marcher sur tous les sites », §2.11) LES QUATRE SITES, le même geste : « Supprimer » par l'extension
// quand la porte le permet pour CE compte (la commande `supprimer` de la file : Vinted `supprimervinted`, Leboncoin `lbcsupprime`) ;
// sinon la phrase et le lien de SON annonce. Vestiaire : la suppression n'existe que par le panneau (geste appris, aucune commande de
// file) ; eBay : aucune suppression par l'extension (la fin d'une annonce eBay reste SON clic chez eBay) — la carte le dit, avec le geste.
// (21 déc., décision n° 3 de Julien : « oui ») eBay : « Supprimer » TERMINE l'annonce par la route serveur de toujours (`terminerSurEbay`,
// src/ebayParite.js — SA confirmation « sans retour » d'abord, PUIS l'appel `terminerannonce`, jamais l'inverse) ; seulement sur SON
// toucher de la carte, jamais tout seul. Aucune extension n'y est pour rien (`api`) : la porte de l'extension ne la juge pas ; la route
// est absente (page sans eBay) ⇒ rien ne part, la phrase « termine-la toi-même » et le lien, comme avant.
export const SITES_CARTE = Object.freeze({
  vinted: { file: true, id: /^\d{4,15}$/, lien: (id) => 'https://www.vinted.fr/items/' + id, toi: 'rec.extPasConnectee' },
  leboncoin: { file: true, id: /^\d{4,15}$/, lien: (id) => 'https://www.leboncoin.fr/ad/x/' + id, toi: 'rec.extPasConnecteeLbc' },
  vestiaire: { file: false, id: /^[\w-]{1,40}$/, lien: () => 'https://fr.vestiairecollective.com/members/profile/', toi: 'rec.toiVc' },
  ebay: { file: false, api: true, id: /^\d{6,15}$/, lien: (id) => 'https://www.ebay.fr/itm/' + id, toi: 'rec.toiEbay' },
});
const siteDe = (s) => (SITES_CARTE[str(s)] ? str(s) : 'vinted');
// Ce que la carte propose pour CE compte : 'agir' (le bouton Supprimer) · 'toi' (la phrase et le lien vers l'annonce).
export function voieCarte(verdict, site = 'vinted') { const S = SITES_CARTE[siteDe(site)]; return S.api ? 'agir' : S.file && verdict && verdict.ok === true ? 'agir' : 'toi'; }
export const lienAnnonce = (id, site = 'vinted') => { const S = SITES_CARTE[siteDe(site)]; return S.id.test(str(id)) ? S.lien(str(id)) : ''; };
export const phraseToi = (site = 'vinted') => tr(SITES_CARTE[siteDe(site)].toi);

export async function supprimerAncienne({ ancien, uid, numero = '', titre = '', nomCompte = '', site = 'vinted' } = {}, { agir, envoyer, confirmer, load, save, dire = () => {}, appelEbay = null, corpsEbay = null } = {}) {
  const st = siteDe(site), id = str(ancien), u = str(uid);
  if (!SITES_CARTE[st].id.test(id) || !u) return { fait: false, raison: 'identite' };
  if (st === 'ebay') {
    // La route eBay de toujours : `terminerSurEbay` demande SA confirmation, et n'appelle la route qu'après son « Oui ».
    if (typeof appelEbay !== 'function' || typeof corpsEbay !== 'function' || typeof confirmer !== 'function') { dire(phraseToi(st)); return { fait: false, raison: 'route' }; }
    let r = null;
    try { r = await terminerSurEbay({ site: 'ebay', id, titre: str(titre).slice(0, 120), compte: u }, { appel: appelEbay, confirmer, corps: corpsEbay, t: tr }); } catch (_) { r = { etat: 'incertain', texte: tr('ebpar.incertain') }; }
    if (r && r.texte) dire(r.texte);
    return r && r.etat === 'ok' ? { fait: true, id } : { fait: false, raison: (r && r.etat) || 'envoi' };
  }
  let v = null; try { v = typeof agir === 'function' ? agir(st, u, 'supprimer', 'file') : null; } catch (_) { v = null; }
  if (voieCarte(v, st) !== 'agir') { dire(phraseToi(st)); return { fait: false, raison: 'extension' }; }
  const ok = await confirmer(st === 'vinted' ? { title: tr('rgm.conf.titre', { num: str(numero) }), desc: [tr('rgm.conf.ext', { compte: str(nomCompte) }), tr('rgm.conf.sansRetour')].join('\n'), ok: tr('rgm.conf.ok'), danger: true, irreversible: true }
    : { title: tr('rec.confLbc'), desc: tr('rec.confLbcSous'), ok: tr('rec.supprimer'), danger: true, irreversible: true });
  if (!ok) return { fait: false, raison: 'non' };
  const r = await envoyer({ site: st, compte: u, geste: 'supprimer', distGeste: 'supprimer', args: { id, numero: str(numero), titre: str(titre).slice(0, 120) }, confirme: true, num: str(numero) });
  if (!r || !r.id) { dire(tr('rgm.toast.rate')); return { fait: false, raison: (r && r.raison) || 'envoi' }; }
  const S = (st === 'vinted' && typeof load === 'function' && load('vrm_repub_main', {})) || {};
  const s = S[id] || null;
  const w = s ? demandeSuppression(s, { voie: 'ext', cmd: String(r.id), confirme: true }) : null;
  if (w && typeof save === 'function') save('vrm_repub_main', { ...S, [id]: { ...s, ...w } });
  dire(tr('rgm.toast.ext'));
  return { fait: true, id: String(r.id) };
}
