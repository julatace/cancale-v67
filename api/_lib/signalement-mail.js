// api/_lib/signalement-mail.js
// ════════════════════════════════════════════════════════════════════════════
// « SIGNALER UN PROBLÈME » PAR E-MAIL À L'ÉDITEUR (21 déc., lot emails-signaler).
// Récit : docs/passation/2026-12-21-emails-signaler.md.
// Le signalement est d'abord RANGÉ (chez le propriétaire de l'installation, et une copie chez celui qui signale :
// api/_lib/signalement.js) ; cet e-mail n'est qu'un avis de plus, appelé UNE fois par id rangé.
// ⚠️ LE CHEMIN DES E-MAILS EXISTANT : la configuration des relances (`RELANCES_SMTP_*`, `RELANCES_EXPEDITEUR`,
//    api/_lib/relances-essai.js) et le gabarit du kit (api/_lib/mail-gabarit.js). Pas configuré ⇒ « non-configure »,
//    RIEN ne part, rien ne lève (le signalement reste rangé et visible dans Réglages → Signalements).
// ⚠️ À QUI : `SIGNALEMENTS_EMAIL` (si posé, une adresse) sinon l'adresse de connexion du PROPRIÉTAIRE de l'installation
//    (lue chez Supabase Auth) ; jamais une adresse venue du corps. Pas su ⇒ « destinataire-inconnu ».
// ⚠️ CE QUI PART : exactement l'objet normalisé (le même que l'aperçu montré à la personne : `normaliserSignalement`),
//    l'identifiant de son compte VRM, l'heure, et la capture en pièce jointe s'il l'a gardée. Jamais un jeton, un cookie,
//    une clé : le corps ne contient que des champs fermés ou masqués (`masquer`) — `audit-signaler-probleme` le vérifie.
// ════════════════════════════════════════════════════════════════════════════
import { envoyerSmtp, emailSur } from './smtp.js';
import { gabaritMail, SITE } from './mail-gabarit.js';
import { configurationRelances, adresseDuCompte } from './relances-essai.js';
import { lignesApercu } from './signalement.js';

const extrait = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

// Le message (pur) : { sujet, texte, html, pieces }.
export function mailSignalement({ id, s }) {
  const lignes = lignesApercu(s).filter(([k]) => k !== 'Ton message');
  const chiffres = [...lignes, ['Compte VRM', String(s.de || '—')], ['Heure', String(s.at || '—')], ['Réf.', String(id)]].map(([l, v]) => [l, String(v == null ? '—' : v)]);
  const pieces = [];
  const m = /^data:image\/(jpeg|png);base64,(.+)$/.exec(String(s.capture || ''));
  if (m) pieces.push({ nom: `capture-${String(id).slice(-20)}.${m[1] === 'png' ? 'png' : 'jpg'}`, type: `image/${m[1]}`, octets: Buffer.from(m[2], 'base64') });
  const erreurs = (s.plantages || []).slice(-8).map((p) => `${p.message}${p.ecran ? ` · ${p.ecran}` : ''}${p.at ? ` · ${p.at}` : ''}`);
  const { texte, html } = gabaritMail({
    titre: 'Problème signalé',
    paras: [`« ${s.texte} »`],
    chiffres,
    liste: erreurs,
    suite: [m ? 'La capture de son écran est en pièce jointe (zones sensibles masquées).' : 'Pas de capture jointe.'],
    bouton: { mot: 'Ouvrir dans VRM', url: `${SITE}/?tab=settings&section=signalements` },
    langue: 'fr', famille: 'compte',
  });
  return { sujet: `Signalement VRM · ${s.ecran || 'écran ?'} · ${extrait(s.texte, 60)}`, texte, html, pieces };
}

// L'envoi réel (route) : rend 'envoye' · 'refuse' · 'incertain' · 'non-configure' · 'destinataire-inconnu'.
export function mailerSignalement({ env = process.env, envoyer = envoyerSmtp, adresse = adresseDuCompte } = {}) {
  return async ({ id, s, proprio }) => {
    const cfg = configurationRelances(env);
    if (!cfg.pret) return 'non-configure';
    let a = String(env.SIGNALEMENTS_EMAIL || '').trim();
    if (!emailSur(a)) { const x = await adresse(proprio).catch(() => null); a = x && x.etat === 'ok' ? x.email : ''; }
    if (!emailSur(a)) return 'destinataire-inconnu';
    const m = mailSignalement({ id, s });
    const r = await envoyer({ hote: env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: env.RELANCES_SMTP_UTILISATEUR, motDePasse: env.RELANCES_SMTP_MOT_DE_PASSE,
      de: env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a, sujet: m.sujet, texte: m.texte, html: m.html, pieces: m.pieces,
      entetes: { 'Auto-Submitted': 'auto-generated' } });
    return ['envoye', 'refuse', 'incertain'].includes(r && r.issue) ? r.issue : 'incertain';
  };
}
