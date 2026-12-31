// ── CE QUE LE TAMPON DOIT AVOIR LU AVANT D'ÉCRIRE (31 déc. 2026) ─────────────────────────────────────────────────────────────────
// Julien, sur ses bordereaux : « je n'ai toujours pas les numéros ». Le N° d'un article dépend de deux lectures : l'OFFRE (la réponse du
// serveur : a-t-il les N° de VRM ?) et l'IDENTITÉ de la vente (transaction → annonce → fiche). Au téléphone, le PDF du lot est préparé
// 0,6 s après l'arrivée sur Ventes : souvent avant la réponse de l'offre. Il portait alors le titre seul, et comme sa signature ne disait
// rien de l'offre, CE PDF-là s'ouvrait au toucher — des étiquettes sans N°, sans un mot.
// Ici, la règle seule (pure) : ce qui manque encore, et l'attente bornée. scripts/audit-tampon-attend.cjs l'exécute et la mute.
import { offreLuePourTampon, numerosVrmPermis } from '../abonnement/numerosOffre.js';

export const ATTENTE_TAMPON_MS = 8000;
// '' (tout est lu) · 'offre' · 'numeros' (l'offre donne des N°, une vente Vinted du lot n'en a pas encore et ses sources ne sont pas toutes lues).
// Un N° ABSENT une fois tout lu n'est pas attendu : l'aperçu et l'étiquette disent « N° ? ».
export function manqueAuTampon({ plan, reponse, lignes = [], identitesLues = true } = {}) {
  if (!offreLuePourTampon(plan, reponse)) return 'offre';
  if (!numerosVrmPermis(plan) || identitesLues) return '';
  return lignes.some((l) => l && l.site === 'vinted' && !(Array.isArray(l.nums) ? l.nums.length > 0 && l.nums.every(Boolean) : l.num)) ? 'numeros' : '';
}
// Ce qui, de l'offre, change le PDF : un PDF préparé avant la réponse n'est plus le bon après.
export const empreinteOffre = (plan, reponse) => (offreLuePourTampon(plan, reponse) ? (numerosVrmPermis(plan) ? 'num' : 'sans') : 'pas-lue');
// Il a répondu « Imprimer sans numéro » : les étapes suivantes de CETTE impression n'attendent pas une seconde fois (1 min).
let accepteLe = 0;
export const noterSansNumero = () => { accepteLe = Date.now(); };
export const attendreOffre = (lue) => (Date.now() - accepteLe < 60000 ? Promise.resolve(lue() ? '' : 'offre') : attendreLectures(() => (lue() ? '' : 'offre')));
// Attend que `manque()` rende '' — au plus `ms`. Rend '' (lu) ou ce qui manque toujours : à DIRE avant d'imprimer.
export async function attendreLectures(manque, { ms = ATTENTE_TAMPON_MS, pas = 150, maintenant = () => Date.now(), dormir = (n) => new Promise((r) => setTimeout(r, n)) } = {}) {
  const fin = maintenant() + ms;
  for (;;) { const m = manque(); if (!m || maintenant() >= fin) return m; await dormir(pas); }
}
