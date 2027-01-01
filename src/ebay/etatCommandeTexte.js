// (29 déc., revue ebay-commandes) L'état d'une commande eBay dans la langue de l'app : la `cle` de LA règle
// (api/_lib/ebay-etat-commande.js `etatCommandeEbay`), traduite (`ebcmd.etat.<cle>`) ; son français (le `label` du serveur) en repli.
import { trOu } from '../i18n/index.js';
export const libelleEtatEbay = (etat) => (etat && etat.cle ? trOu('ebcmd.etat.' + etat.cle, etat.label || '') : (etat && etat.label) || '');
