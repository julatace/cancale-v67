// UN ZÉRO SE PROUVE (1er janv. 2027, v19-vrai-2) — CLAUDE.md §5 : « rien lu » ne vaut pas « rien ».
// Le 1er janvier à 0 h, la dernière lecture des ventes datait du 31 décembre à midi : « 0,00 € vendu en janvier · 0 vente » ne se savait pas.
// Une période EN COURS qui ne compte rien n'est un 0 que si une liste de ventes a été lue DEPUIS son début ; sinon « — », « pas relu depuis ».
// Un montant connu (une vente vue par e-mail, une vente d'un autre site) reste écrit. `luAt` inconnu (vendeur sans Vinted, publication
// d'avant ce champ) ⇒ la règle d'avant. Une seule règle : l'app (carteChiffres.js), le panneau de l'extension (gestionExt), le widget (api/).
let _f = null;
export const moisLu = (t) => { const n = Number(t); if (!(n > 0)) return ''; try { return (_f || (_f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }))).format(new Date(n)).slice(0, 7); } catch (_) { return ''; } };
// `valeur` de la période qui commence à `de` (ms) et finit à `a` (ms, null = maintenant) ; vrai = ce 0 n'est pas su.
export const zeroPasSu = ({ valeur, luAt, de, a = null, maintenant = Date.now() }) => Number(valeur) === 0 && Number(luAt) > 0 && Number.isFinite(de) && de <= maintenant && (a == null || a > maintenant) && Number(luAt) < de;
// La même règle par MOIS ('2027-01') ou ANNÉE ('2027') : `luDepuis` = le mois de la dernière lecture ('2026-12').
export const zeroPasSuPeriode = (valeur, luDepuis, periode) => Number(valeur) === 0 && /^\d{4}-\d{2}$/.test(String(luDepuis || '')) && String(luDepuis).slice(0, String(periode).length) < String(periode);
