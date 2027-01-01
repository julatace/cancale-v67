// Les NOMS des familles de taille (src/famillesTaille.js) : les mêmes mots que Statistiques, les cinq langues.
import { tr } from './i18n/index.js';
import { sansAucuneTaille } from './famillesTaille.js';
export const nomFamille = (sec) => (sec === 'autres' || !sec ? tr('va.fam.autres') : tr(sec === 'chaussures' ? 'pmasse.mod.f.chaussures' : 'gx.f.' + sec));
// Le nom d'une valeur : la taille ou la catégorie LUE ; une catégorie sans nom lu ⇒ celui de sa famille.
export const nomValeur = (o) => (o && o.libelle ? String(o.libelle).replace(/^(\d{1,3})\.(\d{1,2})$/, '$1,$2') : nomFamille(o && o.sec));   // « 38,5 », comme partout dans VRM
// Le titre du bloc : « Taille », ou « Catégorie » quand rien de ce qu'il vend n'a de taille.
export const titreTaille = (sections) => tr(sansAucuneTaille(sections) ? 'gx.n.categorie' : 'v4a.f.taille');
