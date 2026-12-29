// ── LES PREUVES D'UN COLIS À RETIRER, ET L'E-MAIL DE CHACUNE (28 déc., lot mailpreuve) ──────────────────
// Julien : « sur les colis à retirer, je veux bien le lien à chaque fois du mail. […] quand on clique dessus et
// qu'on fait détail, mettre le lien du mail qui a permis de voir que c'était bien ça. Comme ça, si on a un doute,
// on vérifie. »
//
// La ligne de suivi porte l'identité de l'e-mail de CHAQUE preuve (api/_lib/preuves-email-colis.js) :
// `emailArrivee` (le colis disponible), `emailCode` (le code montré), `emailFin` (retiré, renvoyé). Une ligne rangée
// avant le 28 déc. n'a que `emailRecu` (le DERNIER e-mail de ce colis) : il est dit tel quel, « dernier e-mail de ce
// colis », jamais présenté comme la preuve d'une étape. Rien n'est cherché par titre, date ou ressemblance : un rôle
// sans identité se dit « e-mail pas gardé », un colis lu par l'extension (conversation Vinted) se dit « lu sur Vinted ».
//
// Rend [{ roles: ['arrivee'|'code'|'fin'|'dernier'], source: 'email'|'extension'|'sms', id: 'email_reception_…'|null }],
// un e-mail une fois (ses rôles réunis), dans l'ordre arrivée → code → fin.
import { ID_RECEPTION_RE } from '../api/_lib/preuves-email-colis.js';

const sur = (v) => (ID_RECEPTION_RE.test(String(v || '')) ? String(v) : null);
const aCode = (c) => String(c == null ? '' : c).replace(/[\s\u00a0-]+/g, '').length >= 3;
const FIN = new Set(['delivered', 'retour']);

export function preuvesDuRetrait(t) {
  if (!t || typeof t !== 'object') return [];
  // Un colis vu par Vinted (la conversation de SA commande, lue par l'extension) : aucun e-mail.
  if (t._o) return [{ roles: aCode(t.code) ? ['arrivee', 'code'] : ['arrivee'], source: 'extension', id: null }];
  if (t.source === 'sms') return [{ roles: aCode(t.code) ? ['arrivee', 'code'] : ['arrivee'], source: 'sms', id: null }];
  const roles = [];
  if (t.status === 'available' || FIN.has(t.status)) roles.push(['arrivee', sur(t.emailArrivee)]);
  // Le code montré vient de la conversation Vinted (il diffère de celui de la ligne) : l'extension, pas un e-mail.
  if (aCode(t.code)) roles.push(['code', t.codeExtension ? 'extension' : sur(t.emailCode)]);
  if (FIN.has(t.status)) roles.push(['fin', sur(t.emailFin)]);
  const connus = roles.filter(([, id]) => id && id !== 'extension');
  // Ligne d'avant le 28 déc. : seul le dernier e-mail de ce colis est gardé — dit tel quel.
  if (!connus.length && sur(t.emailRecu)) {
    const out = [{ roles: ['dernier'], source: 'email', id: sur(t.emailRecu) }];
    if (roles.some(([, id]) => id === 'extension')) out.push({ roles: ['code'], source: 'extension', id: null });
    return out;
  }
  const out = [];
  for (const [role, id] of roles) {
    const source = id === 'extension' ? 'extension' : 'email';
    const cle = id === 'extension' ? null : id;
    const deja = out.find((p) => p.source === source && p.id === cle);
    if (deja) deja.roles.push(role); else out.push({ roles: [role], source, id: cle });
  }
  return out;
}
