// ── CHANGER SON MOT DE PASSE : LE CODE PAR E-MAIL (16 déc., lot securite-reauth) ──
// Julien : « qu'on ne puisse pas hacker VRM ». Sans ce code, quelqu'un qui tient
// une session ouverte (ordinateur prêté, téléphone déverrouillé) pouvait changer
// le mot de passe et garder le compte. Supabase sait l'empêcher : « Secure password
// change » (`security_update_password_require_reauthentication`). Quand la session
// a plus de 24 h, `PUT /auth/v1/user { password }` est refusé
// (`error_code: reauthentication_needed`) ; `GET /auth/v1/reauthenticate` envoie
// alors un code à 6 chiffres à l'adresse du compte (modèle
// `supabase/templates/reauthentication.html`), et le même `PUT` passe avec
// `nonce: <code>`. Un code faux ou périmé : `reauthentication_not_valid`.
//
// Ce module est PUR (aucun fetch) : `put(password, nonce?)` et `envoyerCode()` sont
// donnés par l'app. Il est exécuté par `scripts/audit-securite-reauth.cjs`.
//
// Rend une étape :
//   { etape: 'fait' }
//   { etape: 'code', envoye: true }                  le code vient de partir
//   { etape: 'code', attente: n }                    un code est parti il y a peu : « Renvoyer » dans n s
//   { etape: 'code', faux: true }                    code faux ou périmé (on reste sur le code)
//   { etape: 'erreur', error }                       tout le reste (le message de `put`)

export const CODE_REAUTH_RE = /^\d{6}$/;

// La réponse brute de GoTrue à `PUT /user` → 'ok' · 'reauth' · 'codeFaux' · 'autre'.
export function classerReponseMdp(status, json) {
  const code = String((json && json.error_code) || '');
  const msg = String((json && (json.msg || json.message || json.error_description)) || '');
  if (status >= 200 && status < 300) return 'ok';
  if (code === 'reauthentication_needed' || /requires reauthentication/i.test(msg)) return 'reauth';
  if (code === 'reauthentication_not_valid' || /valid nonce|nonce has expired|invalid nonce/i.test(msg)) return 'codeFaux';
  return 'autre';
}

export async function changerMotDePasse({ put, envoyerCode }, { password, code } = {}) {
  const nonce = code == null || code === '' ? null : String(code).replace(/\D/g, '');
  if (nonce !== null && !CODE_REAUTH_RE.test(nonce)) return { etape: 'code', faux: true };
  const r = await put(password, nonce);
  if (r && r.ok) return { etape: 'fait' };
  if (r && r.reauth) {
    // Un code tapé et pourtant « réauthentification nécessaire » : on n'envoie pas en boucle, c'est un code faux.
    if (nonce) return { etape: 'code', faux: true };
    const e = await envoyerCode();
    if (e && e.ok) return { etape: 'code', envoye: true };
    if (e && e.attente) return { etape: 'code', attente: e.attente };
    return { etape: 'erreur', error: (e && e.error) || '' };
  }
  if (r && r.codeFaux) return { etape: 'code', faux: true };
  return { etape: 'erreur', error: (r && r.error) || '' };
}

// « Renvoyer le code » : `{ etape: 'code', envoye }` ou `{ etape: 'code', attente }` ou erreur.
export async function renvoyerCode({ envoyerCode }) {
  const e = await envoyerCode();
  if (e && e.ok) return { etape: 'code', envoye: true };
  if (e && e.attente) return { etape: 'code', attente: e.attente };
  return { etape: 'erreur', error: (e && e.error) || '' };
}
