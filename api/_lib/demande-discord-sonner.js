// ── LA SONNERIE D'UNE DEMANDE DISCORD (18 déc., brouillon 068) ───────────────
// Après une demande réussie (« Veux-tu m'ajouter sur Discord ? »), UNE
// notification chez CELUI QUI LA REÇOIT (ses appareils, ses réglages, sa langue),
// famille « Coucous de la communauté » (le même interrupteur que le coucou).
// SANS le pseudo de celui qui demande : avant le Oui, rien de lui ne sort de
// l'app (ni sur l'écran verrouillé, ni dans la cloche) — on lit qui en ouvrant.
// Qui sonner : `vrm_communaute_discord_a_sonner(demande, moi)` à la CLÉ DE SERVICE,
// avec l'identité VÉRIFIÉE de l'appelant (jamais un champ du corps) ; la base ne
// rend `{a}` que pour SA demande, en attente, de moins de 2 minutes. Le 068 pas
// appliqué, pas de clé, une panne ⇒ rien ne sonne, la demande reste faite.
import { rpcEquipe } from './equipe.js';
import { sbCle } from './cle.js';
import { contexteVendeur } from './owner.js';
import { sendPushToAll, langueDuVendeur } from './push.js';
import { lienNotif } from './lien-notif.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Aucun nom, aucun emoji (la forme des notifications les retire de toute façon).
export const TEXTES_DEMANDE_DISCORD = {
  fr: { title: 'Nouvelle demande Discord', body: 'Un revendeur de la communauté veut t’ajouter. Oui ou non ?' },
  en: { title: 'New Discord request', body: 'A reseller from the community wants to add you. Yes or no?' },
  es: { title: 'Nueva solicitud de Discord', body: 'Un revendedor de la comunidad quiere añadirte. ¿Sí o no?' },
  it: { title: 'Nuova richiesta Discord', body: 'Un rivenditore della community vuole aggiungerti. Sì o no?' },
  de: { title: 'Neue Discord-Anfrage', body: 'Ein Wiederverkäufer aus der Community möchte dich hinzufügen. Ja oder nein?' },
};
export const texteDemandeDiscord = (langue) => TEXTES_DEMANDE_DISCORD[langue] || TEXTES_DEMANDE_DISCORD.fr;

export async function sonnerDemandeDiscord(demande, moi, { cle = process.env.SUPABASE_SERVICE_KEY || '', envoyer = sendPushToAll, langue = langueDuVendeur } = {}) {
  if (!cle || !UUID_RE.test(String(demande || '')) || !UUID_RE.test(String(moi || ''))) return false;
  const r = await rpcEquipe('vrm_communaute_discord_a_sonner', { p_demande: demande, p_de: moi }, sbCle(cle));
  const d = r.etat === 'ok' && r.data && typeof r.data === 'object' ? r.data : null;
  if (!d || !UUID_RE.test(String(d.a || '')) || d.a === moi) return false;
  try {
    return await contexteVendeur.run({ owner: d.a }, async () => {
      const tx = texteDemandeDiscord(await langue());
      const e = await envoyer({ cat: 'coucou', ...tx, tag: 'vrm-demande-discord-' + demande, cle: 'demande-discord-' + demande, url: lienNotif('communaute', { vue: 'carte' }) });
      return !!(e && (e.sent || e.rangee));
    });
  } catch (_) { return false; }
}
