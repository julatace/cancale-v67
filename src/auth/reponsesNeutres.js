// ── NE JAMAIS DIRE SI UNE ADRESSE A UN COMPTE (16 déc., lot securite-connexion) ─
// Inscription, connexion, mot de passe oublié, lien de connexion : la réponse
// doit être la même qu'un compte existe ou non (sinon un robot teste une liste
// d'adresses et apprend lesquelles sont chez VRM, puis les vise).
//
// Ce que fait déjà Supabase (GoTrue), confirmation d'e-mail ALLUMÉE (mesuré :
// `mailer_autoconfirm: false` dans /auth/v1/settings le 16 déc.) :
//   · /signup d'une adresse déjà inscrite ⇒ 200 avec une fiche factice (neutre) ;
//   · /recover ⇒ 200 que l'adresse existe ou non (neutre) ;
//   · /token (mot de passe) ⇒ « Invalid login credentials » dans les deux cas.
// Ce qu'il ne fait PAS : /otp avec `create_user: false` répond 422
// « Signups not allowed for otp » (code `otp_disabled`) quand l'adresse n'a pas
// de compte. C'est ce refus-là que l'app traite comme un envoi réussi.
export function compteInconnuOtp(r) {
  if (!r || r.ok) return false;
  const code = String(r.code || '');
  const msg = String(r.error || '');
  return code === 'otp_disabled' || code === 'user_not_found' || /signups? not allowed for otp/i.test(msg) || /user not found/i.test(msg);
}
