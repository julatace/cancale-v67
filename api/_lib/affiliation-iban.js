// ═══════════════════════════════════════════════════════════════════════════
// L'IBAN D'UN BÉNÉFICIAIRE, POUR LES VIREMENTS DU MOIS (23 déc. 2026, décision de Julien 15 h 36)
// ═══════════════════════════════════════════════════════════════════════════
// Julien paie lui-même, depuis sa banque, la liste mensuelle préparée par VRM. Le créateur (ou l'utilisateur qui a choisi
// « Recevoir en argent ») saisit SON IBAN lui-même ; VRM le garde :
//   · CHIFFRÉ côté serveur (AES-256-GCM, clé `AFFILIATION_IBAN_CLE` : 32 octets en base64 ou hex, posée sur Vercel,
//     jamais dans le dépôt). Sans clé valable : rien n'est accepté, rien n'est lu, l'écran le dit ;
//   · table `affiliation_iban` (072), RLS fermée, aucune politique : seule la clé de service la lit ;
//   · à l'écran de Julien : MASQUÉ (« FR76 •••• 0189 », les 4 derniers caractères) ; « Copier » le lit à la demande, pour
//     LUI seul (le délégué ne le voit jamais, même masqué), et chaque lecture est écrite au journal ;
//   · le bénéficiaire ne le relit jamais en entier (masqué aussi) ; il peut le remplacer ou le retirer.
// Pourquoi le garder plutôt que le demander à chaque paiement : Julien paie une liste chaque mois ; un IBAN redemandé à
// chaque virement serait recopié par e-mail ou par message, en clair, ce qui est pire qu'un IBAN chiffré au repos.
// ═══════════════════════════════════════════════════════════════════════════
import crypto from 'node:crypto';

const BENEF_RE = /^(pr|pt)-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const beneficiaireDe = (sorte, id) => { const b = `${sorte === 'parrain' ? 'pr' : 'pt'}-${String(id || '').toLowerCase()}`; return BENEF_RE.test(b) ? b : ''; };

// La clé : 32 octets, en base64 (44 signes) ou en hex (64 signes). Sinon null (fermé).
export function cleIban(env = process.env) {
  const t = String(env.AFFILIATION_IBAN_CLE || '').trim();
  let b = null;
  if (/^[0-9a-f]{64}$/i.test(t)) b = Buffer.from(t, 'hex');
  else if (/^[A-Za-z0-9+/]{43}=$/.test(t)) b = Buffer.from(t, 'base64');
  return b && b.length === 32 ? b : null;
}
// L'IBAN propre (majuscules, sans espace) s'il est valable (longueur du pays et clé modulo 97), sinon ''.
const LONGUEURS = { FR: 27, MC: 27, BE: 16, LU: 20, DE: 22, ES: 24, IT: 27, PT: 25, NL: 18, AT: 20, CH: 21, IE: 22, GB: 22, FI: 18, GR: 27, PL: 28, SE: 24, DK: 18, NO: 15, LT: 20, LV: 21, EE: 20, SK: 24, SI: 19, CZ: 24, HR: 21, RO: 24, BG: 22, HU: 28, CY: 28, MT: 31 };
export function ibanPropre(brut) {
  const t = String(brut == null ? '' : brut).replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,30}$/.test(t)) return '';
  const pays = t.slice(0, 2);
  if (LONGUEURS[pays] && t.length !== LONGUEURS[pays]) return '';
  const r = (t.slice(4) + t.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let m = 0;
  for (const ch of r) m = (m * 10 + Number(ch)) % 97;
  return m === 1 ? t : '';
}
export const ibanMasque = (fin4, pays = '') => (fin4 ? `${pays || '••'}•• •••• ${fin4}` : null);
export const titulairePropre = (t) => { const s = String(t == null ? '' : t).normalize('NFC').replace(/\s+/g, ' ').trim(); return s.length >= 2 && s.length <= 70 && !/[<>{}]/.test(s) ? s : ''; };

export function chiffrer(clair, cle) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', cle, iv);
  const corps = Buffer.concat([c.update(String(clair), 'utf8'), c.final()]);
  return `v1.${iv.toString('base64')}.${c.getAuthTag().toString('base64')}.${corps.toString('base64')}`;
}
export function dechiffrer(enveloppe, cle) {
  try {
    const [v, iv, tag, corps] = String(enveloppe || '').split('.');
    if (v !== 'v1') return null;
    const d = crypto.createDecipheriv('aes-256-gcm', cle, Buffer.from(iv, 'base64'));
    d.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([d.update(Buffer.from(corps, 'base64')), d.final()]).toString('utf8');
  } catch (_) { return null; }
}
// La ligne à écrire (jamais l'IBAN en clair). Rend { ligne } ou { raison }.
export function ligneIban({ beneficiaire, iban, titulaire, env = process.env, maintenant = Date.now() }) {
  const cle = cleIban(env);
  if (!cle) return { raison: 'ferme' };
  if (!BENEF_RE.test(String(beneficiaire || ''))) return { raison: 'beneficiaire' };
  const i = ibanPropre(iban);
  if (!i) return { raison: 'iban' };
  const t = titulairePropre(titulaire);
  if (!t) return { raison: 'titulaire' };
  return { ligne: { beneficiaire, chiffre: chiffrer(JSON.stringify({ iban: i, titulaire: t }), cle), pays: i.slice(0, 2), fin4: i.slice(-4), maj: new Date(maintenant).toISOString() } };
}
