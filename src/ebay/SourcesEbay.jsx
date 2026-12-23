// ════════════════════════════════════════════════════════════════════════════
//  eBAY › PUBLICATION AUTOMATIQUE › LES COMPTES SOURCES (22 déc. 2026 soir, lot ebay-fini)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « tous les articles de ce compte-là, particulièrement Vinted, tu les mets tous sur eBay, et pas les autres…
// ça peut être un seul, ou deux, trois ». Une rangée par compte Vinted, un interrupteur « Mettre ses articles sur eBay »,
// TOUS éteints par défaut. Allumé : ses NOUVELLES annonces partent par la publication automatique (catégorie,
// caractéristiques, prix selon SON choix, plancher) ; ses annonces DÉJÀ en ligne ne partent que sur SA confirmation
// (aperçu : prêtes · à compléter · déjà sur eBay), par lots, dans le budget d'appels — le reste est dit et repris.
// Un compte Vinted publie vers UN compte eBay : l'allumer ici l'éteint sur l'autre (dit avant).
// Porte : l'offre avec Vinted ET eBay (`deuxPlateformesDansOffre`) ; le serveur refuse aussi (route `autoregler`).
// Tout texte par tr() (efi.src.*). Règles : src/ebay/automatismes.js (sources), src/ebay/vintedVersEbay.js (choix, aperçu).
// ════════════════════════════════════════════════════════════════════════════
import React, { useState } from 'react';
import { tr, nombre } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Groupe, Rangee, Bouton, Feuille } from '../natif/index.js';
import { sourcesFermeesIci } from '../abonnement/plateformeOffre.js';

// `sources` : la liste servie par `autolire` (sources: true) — [{ uid, enLigne, ailleurs, apercu? }] · null pas su · undefined en cours.
// `R` : les réglages de CE compte eBay ; `noms` : { uid: pseudo } ; `onRelire(apercuUid?)` relit la page.
export default function SourcesEbay({ compte = 'principal', R, sources, noms = {}, nomsEbay = {}, headers, confirm, dernier = null, onReglages, onRelire, abo = undefined }) {
  const corpsCompte = compte && compte !== 'principal' ? { compte } : {};
  const [message, setMessage] = useState('');
  const [feuille, setFeuille] = useState(null);    // uid dont l'aperçu du stock est ouvert
  const ferme = sourcesFermeesIci(abo);
  const allumees = (R && R.vinted && R.vinted.sources) || {};
  const stock = (R && R.vinted && R.vinted.stock) || {};
  const nom = (uid) => noms[uid] || tr('efi.src.compte', { uid });

  const basculer = async (s, v) => {
    if (v && confirm) {
      const ok = await confirm({ title: tr('efi.src.conf.titre', { nom: nom(s.uid) }),
        desc: tr(s.ailleurs ? 'efi.src.conf.descAilleurs' : 'efi.src.conf.desc', { ailleurs: nomsEbay[s.ailleurs] || s.ailleurs || '' }), ok: tr('efi.src.conf.ok') });
      if (!ok) return;
    }
    try {
      const r = await appelerEbay('autoregler', { ...corpsCompte, reglages: { vinted: { sources: { [s.uid]: !!v } } }, confirme: v ? true : undefined }, headers, { write: true });
      if (onReglages) onReglages(r.reglages);
      setMessage('');
      if (v) onRelire && onRelire(s.uid);
    } catch (e) { setMessage(e.message || tr('eauto.erreur')); }
  };
  const confirmerStock = async (s) => {
    const a = s.apercu;
    if (!a || !a.prets) return '';
    const r = await appelerEbay('autoregler', { ...corpsCompte, reglages: {}, stock: s.uid, confirme: true }, headers, { write: true });
    if (onReglages) onReglages(r.reglages);
    setFeuille(null);
    return tr('efi.src.stock.fait', { n: nombre(a.prets) });
  };

  if (ferme) return (
    <Groupe titre={tr('efi.src.titre')} pied={tr('efi.src.offre')} attrs={{ 'data-eauto-groupe': 'sources', 'data-efi-sources': 'offre' }}>
      <Rangee titre={tr('efi.src.offre.lib')} ton="neutre" attrs={{ 'data-efi-sources-offre': '' }}/>
    </Groupe>
  );
  const enAttente = dernier && Number(dernier.stockAttente) > 0 ? Number(dernier.stockAttente) : 0;
  const ouverte = feuille ? (sources || []).find((s) => s.uid === feuille) : null;
  return (
    <>
      <Groupe titre={tr('efi.src.titre')} pied={enAttente ? tr('efi.src.reste', { n: nombre(enAttente) }) : tr('efi.src.pied')} attrs={{ 'data-eauto-groupe': 'sources', 'data-efi-sources': sources === undefined ? 'lecture' : sources === null ? 'passu' : String(sources.length) }}>
        {sources === undefined ? <Rangee titre={tr('eauto.lecture')}/> : null}
        {sources === null ? <Rangee titre={tr('efi.src.passu')} fin="chevron" onClick={() => onRelire && onRelire()} attrs={{ 'data-efi-sources-passu': '' }}/> : null}
        {Array.isArray(sources) && !sources.length ? <Rangee titre={tr('efi.src.aucun')}/> : null}
        {(sources || []).map((s) => {
          const on = !!allumees[s.uid];
          const sous = on ? (stock[s.uid] ? tr('efi.src.sous.tout') : tr('efi.src.sous.nouvelles'))
            : s.ailleurs ? tr('efi.src.sous.ailleurs', { ebay: nomsEbay[s.ailleurs] || s.ailleurs }) : tr('efi.src.sous.eteint');
          return (
            <React.Fragment key={s.uid}>
              <Rangee titre={nom(s.uid)} sousTitre={sous} sousLignes={2} lignes={1}
                valeur={s.enLigne != null ? tr('efi.src.enLigne', { n: nombre(s.enLigne) }) : '—'}
                interrupteur={{ actif: on, onChange: (v) => basculer(s, v), libelle: tr('efi.src.lib', { nom: nom(s.uid) }) }}
                attrs={{ 'data-efi-source': s.uid, 'data-efi-source-actif': on ? '1' : '0' }}/>
              {on && !stock[s.uid] && s.enLigne ? (
                <Rangee titre={tr('efi.src.stock.lib', { n: nombre(s.enLigne) })} fin="chevron"
                  onClick={() => { setFeuille(s.uid); if (!s.apercu) onRelire && onRelire(s.uid); }} attrs={{ 'data-efi-stock': s.uid }}/>
              ) : null}
            </React.Fragment>
          );
        })}
      </Groupe>
      {message ? <p className="eauto-message" role="status" data-efi-sources-message="">{message}</p> : null}
      {ouverte ? (
        <Feuille onFermer={() => setFeuille(null)} titre={tr('efi.src.stock.titre', { nom: nom(ouverte.uid) })} attrs={{ 'data-efi-stock-feuille': ouverte.uid }}>
          {ouverte.apercu === undefined ? <Groupe><Rangee titre={tr('eauto.lecture')}/></Groupe>
            : ouverte.apercu === null ? <Groupe pied={tr('efi.src.stock.passuPied')}><Rangee titre={tr('efi.src.stock.passu')}/></Groupe>
              : (
                <Groupe pied={tr('efi.src.stock.pied')} attrs={{ 'data-efi-apercu': JSON.stringify(ouverte.apercu) }}>
                  <Rangee titre={tr('efi.src.stock.prets')} valeur={nombre(ouverte.apercu.prets)} attrs={{ 'data-efi-apercu-prets': String(ouverte.apercu.prets) }}/>
                  <Rangee titre={tr('efi.src.stock.completer')} sousTitre={tr('efi.src.stock.completerSous')} sousLignes={2} valeur={nombre(ouverte.apercu.aCompleter)}/>
                  <Rangee titre={tr('efi.src.stock.deja')} valeur={nombre(ouverte.apercu.deja)}/>
                </Groupe>
              )}
          <div className="eauto-pied-feuille">
            <Bouton variante="plein" large indisponible={!(ouverte.apercu && ouverte.apercu.prets)} raison={tr('efi.src.stock.rien')}
              onClick={() => confirmerStock(ouverte)} attrs={{ 'data-efi-stock-confirmer': ouverte.apercu ? String(ouverte.apercu.prets) : '0' }}>
              {tr('efi.src.stock.ok', { n: nombre((ouverte.apercu && ouverte.apercu.prets) || 0) })}
            </Bouton>
          </div>
        </Feuille>
      ) : null}
    </>
  );
}
