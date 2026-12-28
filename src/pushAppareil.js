// LES NOTIFICATIONS DE CET APPAREIL (28 déc., audit 5.818)
//  · « Désactiver » se RETIENT (`vrm_push_coupe`, gardé au changement de compte) : l'ouverture suivante ne réabonne plus.
//  · « Se déconnecter » retire l'appareil AVANT de fermer la session : le téléphone ne reçoit plus les ventes du compte quitté.
export const CLE_PUSH_COUPE = 'vrm_push_coupe';
export const pushCoupeIci = () => { try { return localStorage.getItem(CLE_PUSH_COUPE) === '1'; } catch (_) { return false; } };
export const poserPushCoupe = (oui) => { try { if (oui) localStorage.setItem(CLE_PUSH_COUPE, '1'); else localStorage.removeItem(CLE_PUSH_COUPE); } catch (_) {} };
// Cet appareil a-t-il pu être abonné ? (sinon rien à retirer : la déconnexion n'attend rien)
export const appareilPeutSonner = () => { try { return typeof Notification !== 'undefined' && Notification.permission === 'granted' && 'serviceWorker' in navigator; } catch (_) { return false; } };
const auPlus = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);
// Le serveur oublie l'appareil (`tous` : tous ceux du compte), puis le navigateur se désabonne. Jamais plus de `ms` :
// une panne ne garde personne connecté ; désabonné dans le navigateur, l'appareil ne sonne plus même si le serveur n'a pas répondu.
export async function quitterPush({ fetch: f, jeton, tous = false, ms = 2500 }) {
  const appel = (corps) => f('/api/push', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jeton}` }, body: JSON.stringify({ action: 'unsubscribe', ...corps }) }).catch(() => null);
  const travail = (async () => {
    let sub = null;
    if (appareilPeutSonner()) { try { const reg = await navigator.serviceWorker.getRegistration(); sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null; } catch (_) { sub = null; } }
    const envois = [];
    if (jeton && (tous || sub)) envois.push(appel(tous ? { tous: true } : { endpoint: sub.endpoint }));
    if (sub) envois.push(Promise.resolve(sub.unsubscribe()).catch(() => null));
    await Promise.all(envois);
    return true;
  })().catch(() => null);
  return auPlus(travail, ms);
}
