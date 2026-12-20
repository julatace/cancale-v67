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
// Les dépendances sont passées (la porte, l'envoi, la confirmation, la base locale) : scripts/audit-repub-sans-naviguer.cjs
// exécute ce module tel quel, les deux cas.
import { tr } from '../i18n/index.js';
import { demandeSuppression } from '../republierMain.js';

const str = (v) => String(v == null ? '' : v).trim();
// Ce que la carte propose pour CE compte : 'agir' (le bouton Supprimer) · 'toi' (la phrase et le lien vers l'annonce).
export function voieCarte(verdict) { return verdict && verdict.ok === true ? 'agir' : 'toi'; }
export const lienAnnonce = (id) => (/^\d{4,15}$/.test(str(id)) ? 'https://www.vinted.fr/items/' + str(id) : '');

export async function supprimerAncienne({ ancien, uid, numero = '', titre = '', nomCompte = '' } = {}, { agir, envoyer, confirmer, load, save, dire = () => {} } = {}) {
  const id = str(ancien), u = str(uid);
  if (!/^\d{4,15}$/.test(id) || !/^\d{1,15}$/.test(u)) return { fait: false, raison: 'identite' };
  let v = null; try { v = typeof agir === 'function' ? agir('vinted', u, 'supprimer') : null; } catch (_) { v = null; }
  if (voieCarte(v) !== 'agir') { dire(tr('rec.extPasConnectee')); return { fait: false, raison: 'extension' }; }
  const ok = await confirmer({ title: tr('rgm.conf.titre', { num: str(numero) }), desc: [tr('rgm.conf.ext', { compte: str(nomCompte) }), tr('rgm.conf.sansRetour')].join('\n'), ok: tr('rgm.conf.ok'), danger: true, irreversible: true });
  if (!ok) return { fait: false, raison: 'non' };
  const r = await envoyer({ site: 'vinted', compte: u, geste: 'supprimer', distGeste: 'supprimer', args: { id, numero: str(numero), titre: str(titre).slice(0, 120) }, confirme: true, num: str(numero) });
  if (!r || !r.id) { dire(tr('rgm.toast.rate')); return { fait: false, raison: (r && r.raison) || 'envoi' }; }
  const S = (typeof load === 'function' && load('vrm_repub_main', {})) || {};
  const s = S[id] || null;
  const w = s ? demandeSuppression(s, { voie: 'ext', cmd: String(r.id), confirme: true }) : null;
  if (w && typeof save === 'function') save('vrm_repub_main', { ...S, [id]: { ...s, ...w } });
  dire(tr('rgm.toast.ext'));
  return { fait: true, id: String(r.id) };
}
