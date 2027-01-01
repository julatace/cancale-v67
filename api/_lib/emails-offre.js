// ── LES E-MAILS SELON L'OFFRE (26 déc.) ─────────────────────────────────────────────────────────────────────────────────
// Julien, écrit : « à partir de 9,99, je veux quand même qu'on puisse avoir le tri des mails, que l'on puisse relier ses mails à
// l'application. » La RÈGLE est `droitsEmails` (plan-regle.js) ; ici, le plan EFFECTIF lu par le serveur, puis ce qui sort de la
// réponse à 9,99 € : le N° VRM lu dans un e-mail (et la raison « N° retrouvé par le titre », qui ne parle que de lui). Les autres
// faits sont ceux de l'e-mail lui-même (son article, son code, son prix) : aucun total, aucun bénéfice n'y a jamais été.
//   · abonnement pas exigé, propriétaire ⇒ tout ;
//   · « pas su » ⇒ `pasSu` : l'app garde sa réponse entière (un hoquet ne bride jamais un abonné) ; l'EXTENSION (`par=extension`)
//     reçoit 503 « réessaie » — une porte qu'on ne sait pas lire n'ouvre pas les e-mails d'un Gratuit ;
//   · Gratuit : l'extension est refusée (403, l'offre à prendre) ; l'app ne change pas (son écran est flouté).
import { fetchAvecDelai } from './fetch-delai.js';
import { entetesVendeur, URL_SUPABASE_SESSION } from './session.js';
import { planServeur } from './offres-serveur.js';
import { droitsEmails, OFFRE_MINIMALE } from './plan-regle.js';

async function accesDe(req, fetcher) {
  try {
    const r = await fetcher(`${URL_SUPABASE_SESSION}/rest/v1/rpc/vrm_acces`, { method: 'POST', headers: { ...entetesVendeur(req), 'Content-Type': 'application/json' }, body: '{}' });
    if (!r.ok) return undefined;
    const j = await r.json();
    return j && typeof j === 'object' && typeof j.acces === 'boolean' ? { obligatoire: j.obligatoire === true, proprietaire: j.proprietaire === true } : undefined;
  } catch (_) { return undefined; }
}
export async function porteEmails(req, owner, { fetcher = fetchAvecDelai, planDe = planServeur } = {}) {
  const tout = { pasSu: false, droits: droitsEmails(null) };
  const acc = await accesDe(req, fetcher);
  if (acc === undefined) return { ...tout, pasSu: true };
  if (acc.proprietaire || !acc.obligatoire) return tout;
  const p = await planDe(owner, { proprietaire: false, obligatoire: true }).catch(() => null);
  if (!p || p.pasSu || !p.plan) return { ...tout, pasSu: !p || !!p.pasSu };
  return { pasSu: false, droits: droitsEmails(p.plan) };
}
// Un e-mail sans le N° VRM (les droits ne l'ouvrent pas). Rend un objet neuf : la ligne lue n'est jamais modifiée.
export function emailSelonDroits(e, droits) {
  if (!e || !droits || droits.numeros !== false || !e.resume || typeof e.resume !== 'object') return e;
  const { n, nt, ...resume } = e.resume;
  if (n === undefined && nt === undefined && resume.av !== 'num-titre') return e;
  const seul = resume.av === 'num-titre';
  if (seul) delete resume.av;
  return { ...e, resume, etat: seul && e.etat === 'a-verifier' ? 'integre' : e.etat };
}
export function reponseSelonDroits(j, droits) {
  if (!j || typeof j !== 'object') return j;
  const r = { ...j, droits };
  // (1er janv. 2027) « Achat via Kops » relie l'e-mail à un achat lu par un bot : Pro et Elite (l'index d'une ancienne offre reste en base).
  const un = (e) => { const x = emailSelonDroits(e, droits); if (!x || !droits || droits.achats !== false || !x.achatOutil) return x; const { achatOutil, ...reste } = x; return reste; };
  if (Array.isArray(j.emails)) r.emails = j.emails.map(un);
  if (j.email) r.email = un(j.email);
  return r;
}
export const refusOffre = () => ({ ok: false, raison: 'offre', offre: OFFRE_MINIMALE.emails });
