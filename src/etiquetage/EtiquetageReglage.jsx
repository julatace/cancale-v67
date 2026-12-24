// ── PARAMÈTRES → STOCK → MÉTHODE D'ÉTIQUETAGE (19 nov. 2026, lot stock-etiquetage) ─────────
// Julien : « À la création du compte, et même après, qu'on puisse choisir la méthode d'étiquetage que l'on veut. »
// Le même choix que Ma configuration (src/configurationDepart.js, étape « numero ») : qui numérote, la forme des
// PROCHAINS numéros, l'étiquette (écrite à la main ou imprimée) et son format. Design natif (listes groupées, coches).
// Les écritures sont celles de src/etiquetage/methode.js (`ecrituresMethode`, trois clés, seulement ce qui change) ;
// l'écran ne touche à AUCUN numéro (§5) : `ecrire` est fourni par Réglages et n'écrit que ces clés.
// Props : lire() → { numeroEcrit, prefixe, etiquetage } (bruts) · archive (la lettre des anciens N°) ·
//         ecrire(ecritures) → Promise<bool> · onNumeros() (où VRM lit le N° que tu écris) · onImprimer() | null · Icon
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee } from '../natif/index.js';
import { methodeDe, ecrituresMethode, FORMATS } from './methode.js';
import { lireModele, ecrituresModele, lireDepart, reponseDepart } from './modeles.js';   // (24 déc.) les modèles de N° et le départ
import ChoixModele from './ChoixModele.jsx';
import { numerosVrmPermis } from '../abonnement/numerosOffre.js';
import { reglePlanCourante } from '../abonnement/planVentes.js';
import './etiquetage.css';

export default function EtiquetageReglage({ lire, archive = '', ecrire, onNumeros = null, onImprimer = null }) {
  const [brut, setBrut] = React.useState(() => lire());
  const m = methodeDe(brut);
  const [refus, setRefus] = React.useState(null);
  const [rate, setRate] = React.useState(false);
  const appliquer = async (choix) => {
    const { ecritures, refus: r } = ecrituresMethode(brut, choix, { archive });
    setRefus(r);
    if (!ecritures.length) return;
    const ok = await ecrire(ecritures);
    setRate(!ok);
    if (ok) setBrut(lire());
  };
  const [refusModele, setRefusModele] = React.useState(null);
  const permisNum = (() => { try { return numerosVrmPermis((reglePlanCourante() || {}).plan); } catch (_) { return false; } })();
  const choisirModele = async (choix) => {
    const r = ecrituresModele(choix, { archive: archive || 'B' });
    setRefusModele(r.refus);
    if (r.refus) return;
    const ok = await ecrire(r.ecritures);
    setRate(!ok);
    if (ok) setBrut(lire());
  };
  const numeroterMaintenant = async () => {
    const ok = await ecrire([{ cle: 'vrm_etiquetage_depart', valeur: reponseDepart(true, brut.depart) }]);
    setRate(!ok);
    if (ok) setBrut(lire());
  };
  // Même règle que NumeroEcritSetting (13 déc., constat 24) : `methodeDe(...).qui` — jamais choisi ⇒ « aucun », dit tel quel.
  const quiVu = m.qui === 'moi' ? 'moi' : m.qui === 'vrm' ? 'vrm' : 'aucun';
  const coche = (vrai) => (vrai ? 'coche' : null);
  const fmt = (f) => tr('etq.format.' + f.v);
  return (
    <div className="etq" data-etiquetage-reglage={m.qui || 'aucun'} data-etiquetage-serie={m.serie} data-etiquetage-support={m.support || 'aucun'}>
      {/* (12 déc., lot parametres-propres) UN seul « Qui numérote ? » : le choix vit dans Paramètres → Numéros
          (NumeroEcritSetting). Ici, la même valeur, lue par la même règle (`vrm_numero_ecrit.actif`), mène à lui. */}
      {/* (20 déc.) Sans Paramètres derrière (« Bien démarrer » ne passe pas `onNumeros`), la rangée ne menait nulle part : un
          vendeur neuf restait sur « Pas encore choisi » et l'étape 4 ne pouvait plus se cocher. Là, les deux choix, sur la
          MÊME clé (`vrm_numero_ecrit`, `ecrituresMethode`) : le réglage reste un seul, lu et écrit au même endroit. */}
      {onNumeros ? (
        <Groupe>
          <Rangee titre={tr('etq.qui.titre')} sousTitre={tr(quiVu === 'moi' ? 'etq.qui.moi' : quiVu === 'vrm' ? 'etq.qui.vrm' : 'etq.qui.aucun')} fin="chevron" onClick={onNumeros}
            attrs={{ 'data-etiquetage-qui-lien': quiVu, 'data-qui-numerote-vu': quiVu }}/>
        </Groupe>
      ) : (
        <Groupe titre={tr('etq.qui.titre')} attrs={{ 'data-qui-numerote-vu': quiVu }}>
          <Rangee titre={tr('etq.qui.vrm')} sousTitre={tr('etq.qui.vrm.sous')} sousLignes={2} fin={coche(m.qui === 'vrm')} onClick={() => appliquer({ qui: 'vrm' })} attrs={{ 'data-etiquetage-choix': 'qui:vrm', 'aria-pressed': m.qui === 'vrm' ? 'true' : 'false' }}/>
          <Rangee titre={tr('etq.qui.moi')} sousTitre={tr('etq.qui.moi.sous')} sousLignes={2} fin={coche(m.qui === 'moi')} onClick={() => appliquer({ qui: 'moi' })} attrs={{ 'data-etiquetage-choix': 'qui:moi', 'aria-pressed': m.qui === 'moi' ? 'true' : 'false' }}/>
        </Groupe>
      )}
      {/* (24 déc., etiquetage-depart) LA PANOPLIE des modèles (src/etiquetage/ChoixModele.jsx) remplace « chiffres / lettre » : la lettre
          reste un modèle (et écrit toujours `vrm_num_prefixe`) ; un modèle ne vaut que pour les N° NEUFS. Puis « Numéroter mes articles
          maintenant » : SA réponse au départ (« Oui »), si elle n'a pas encore été donnée — aucun N° écrit ici. */}
      {m.qui !== 'moi' ? <ChoixModele valeur={lireModele(brut.modele, brut.prefixe)} archive={archive || 'B'} onChange={choisirModele}/> : null}
      {m.qui !== 'moi' && permisNum ? (
        <Groupe titre={tr('edp.reglage.titre')}>
          {lireDepart(brut.depart).choix === 'oui'
            ? <Rangee titre={tr('edp.reglage.deja')} fin="coche" attrs={{ 'data-depart-reglage': 'oui' }}/>
            : <Rangee titre={tr('edp.reglage.numeroter')} fin="chevron" onClick={numeroterMaintenant} attrs={{ 'data-depart-reglage': lireDepart(brut.depart).choix || 'aucun' }}/>}
        </Groupe>) : null}
      {refusModele ? <p className="etq-refus" role="alert" data-modele-refus-reglage={refusModele}>{tr('edp.refus.' + refusModele, { l: archive || 'B' })}</p> : null}
      {refus ? <p className="etq-refus" role="alert" data-etiquetage-refus={refus}>{tr('etq.refus.' + refus, { l: archive })}</p> : null}
      <Groupe titre={tr('etq.support.titre')}>
        <Rangee titre={tr('etq.support.main')} sousTitre={tr('etq.support.main.sous')} sousLignes={2} fin={coche(m.support === 'main')} onClick={() => appliquer({ support: 'main' })} attrs={{ 'data-etiquetage-choix': 'support:main' }}/>
        <Rangee titre={tr('etq.support.imprimee')} sousTitre={tr('etq.support.imprimee.sous')} sousLignes={2} fin={coche(m.support === 'imprimee')} onClick={() => appliquer({ support: 'imprimee' })} attrs={{ 'data-etiquetage-choix': 'support:imprimee' }}/>
      </Groupe>
      {m.support === 'imprimee' ? (
        <Groupe titre={tr('etq.format.titre')}>
          {FORMATS.map((f) => <Rangee key={f.v} titre={fmt(f)} fin={coche(m.format === f.v)} onClick={() => appliquer({ format: f.v })} attrs={{ 'data-etiquetage-choix': 'format:' + f.v }}/>)}
          <Rangee titre={tr('etq.format.titreArticle')} interrupteur={{ actif: m.titre, onChange: (v) => appliquer({ titre: !!v }) }} attrs={{ 'data-etiquetage-titre': m.titre ? '1' : '0' }}/>
          {onImprimer ? <Rangee titre={tr('etq.imprimer')} fin="chevron" onClick={onImprimer} attrs={{ 'data-etiquetage-imprimer': '' }}/> : null}
        </Groupe>) : null}
      {rate ? <p className="etq-refus" role="alert" data-etiquetage-rate="">{tr('etq.rate')}</p> : null}
    </div>
  );
}
