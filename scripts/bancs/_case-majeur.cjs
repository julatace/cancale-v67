// (22 déc., audit-legal) « J'ai 18 ans ou plus » est exigé pour créer un compte (src/ecrans/Connexion.jsx `CaseMajeur`,
// à l'inscription par e-mail ET sur la porte d'un compte neuf Google / Discord). Les bancs dont le sujet n'est PAS
// cette case la cochent comme le ferait la personne, dès qu'elle paraît : `await cocherMajeur(pg)` après `newPage()`.
// Le banc qui juge la case elle-même (six-pieges.cjs) ne l'appelle pas. Sur un build d'avant (sans la case) : rien.
async function cocherMajeur(pg) {
  await pg.addInitScript(() => {
    const cocher = () => { try { document.querySelectorAll('[data-case-majeur="vide"] input[type="checkbox"]:not(:disabled)').forEach((i) => i.click()); } catch (_) {} };
    try { new MutationObserver(cocher).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-case-majeur'] }); } catch (_) {}
  });
}
module.exports = { cocherMajeur };
