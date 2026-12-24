// ════════════════════════════════════════════════════════════════════════════
// « TOUS LES RÉGLAGES eBAY » (11 nov., lot `ebay-complet`). Une feuille, deux
// usages : `mode="annonce"` (cette annonce, depuis Vendre sur eBay) et
// `mode="defauts"` (Paramètres → Plateformes → Comptes eBay : ce que chaque nouvelle annonce
// reprend). Les règles vivent dans src/ebay/parametres.js (pures) ; ici, le
// dessin. Le serveur relit TOUT (api/_lib/ebay-parametres.js) : cette feuille
// n'est jamais la seule garde.
//
// Ce qui ne bouge pas (§2.8) : la livraison est GÉRÉE par eBay — l'acheteur paie
// le port, eBay fournit l'étiquette. La feuille le dit et n'offre aucun port,
// aucun transporteur, aucune « livraison gratuite ».
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Interrupteur as InterrupteurVRM } from '../natif/Interrupteur.jsx';
import { tr, localeCourante } from '../i18n/index.js';
import { PAYS_OBJET, lieuDepuisEmplacement } from './justesse.js';   // (24 déc., ebay-p0) le pays de l'objet, prérempli par son emplacement eBay
import { BoutonBase } from '../composants/Bouton.jsx';
import { cfgFiche } from '../facturePro/fiche.js';   // (24 déc., ebay-finitions2, point 47) le régime de TVA de « Ma facture »
import { DUREES_ENCHERE, DELAIS_ENVOI, JOURS_RETOUR, SOUS_TITRE_MAX, DEFAUTS_USINE, COLIS_BORNES, coutsOptions, tauxSponsorLu } from './parametres.js';

function Groupe({ id, C, children }) {
  return (
    <section data-ebay-param-groupe={id} style={{ marginTop: 18 }}>
      <h3 style={{ fontSize: 12, fontWeight: 600, letterSpacing: 0.6, textTransform:'none', color: C.muted, margin: '0 0 8px' }}>{tr(`ebay.groupe.${id}`)}</h3>
      <div style={{ border: `1px solid ${C.border}`, borderRadius: 14, background: C.card, overflow: 'hidden' }}>{children}</div>
    </section>
  );
}
function Ligne({ cle, C, children, aide = true, payant = false, attr = {} }) {
  return (
    <div data-ebay-param={cle} {...attr} style={{ padding: '12px 14px', borderTop: `1px solid ${C.border}`, marginTop: -1 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 160px', minWidth: 0 }}>
          <div style={{ fontSize: 15, color: C.text, fontWeight: 600 }}>{tr(`ebay.param.${cle}`)}{payant ? <span data-ebay-param-payant style={{ marginLeft: 8, fontSize: 11, fontWeight: 600, color: C.muted, border: `1px solid ${C.border}`, borderRadius: 999, padding: '1px 7px' }}>{tr('ebay.param.payant')}</span> : null}</div>
          {aide ? <div style={{ fontSize: 12, color: C.muted, marginTop: 2, lineHeight: 1.4 }}>{tr(`ebay.param.${cle}.aide`)}</div> : null}
        </div>
        <div style={{ flex: '0 1 auto', minWidth: 0, maxWidth: '100%' }}>{children}</div>
      </div>
    </div>
  );
}
// (17 déc., finitions) L'interrupteur partagé (src/natif/Interrupteur.jsx) : piste 51 × 31, zone de 44.
const Interrupteur = ({ on, onChange, label, disabled, attr = {} }) => (
  <InterrupteurVRM element="bouton" on={!!on} onChange={onChange} label={label} disabled={disabled} attrs={attr}/>
);
function Choix({ valeur, options, onChange, C, label, attr = {} }) {
  return (
    <div role="group" aria-label={label} {...attr} style={{ display: 'inline-flex', gap: 4, padding: 3, borderRadius: 12, background: C.card2 || C.bg, flexWrap: 'wrap' }}>
      {options.map(([v, lib]) => (
        <button key={String(v)} type="button" aria-pressed={valeur === v} data-ebay-choix={String(v)} onClick={() => onChange(v)}
          style={{ minHeight: 44, minWidth: 44, border: 'none', borderRadius: 10, background: valeur === v ? C.card : 'transparent', boxShadow: valeur === v ? '0 1px 3px rgba(0,0,0,.12)' : 'none', color: C.text, fontSize: 15, fontWeight: valeur === v ? 600 : 500, padding: '0 12px', cursor: 'pointer', fontFamily: 'inherit' }}>{lib}</button>
      ))}
    </div>
  );
}

// (28 nov., ebay-livraison) Un champ du colis : la frappe reste locale, la valeur part au départ du champ si elle est dans
// les bornes (`COLIS_BORNES`) — sinon le champ revient à la valeur gardée (jamais une valeur inventée).
function ChampColis({ cle, valeur, onValider, style }) {
  const [t, setT] = React.useState(String(valeur));
  React.useEffect(() => { setT(String(valeur)); }, [valeur]);
  const valider = () => { const n = Number(t); const [a, b] = COLIS_BORNES[cle]; if (Number.isInteger(n) && n >= a && n <= b) { if (n !== valeur) onValider(n); } else setT(String(valeur)); };
  return <input aria-label={tr('ebay.param.colis.' + cle)} data-ebay-colis-champ={cle} inputMode="numeric" value={t}
    onChange={(e) => setT(e.target.value.replace(/[^0-9]/g, '').slice(0, 5))} onBlur={valider} onKeyDown={(e) => { if (e.key === 'Enter') valider(); }} style={style}/>;
}

// `valeurs` : les réglages fusionnés (défauts + annonce). `compte` : la partie
// `compte` de l'action `parametres` (undefined en cours · null pas lue · objet).
// `typeCompte` : 'pro' | 'particulier' | '' (pas su).
export default function FeuilleParametresEbay({ Feuille, C, mode = 'annonce', valeurs, onChange, onClose, compte, typeCompte = '', devise = 'EUR', onProgrammer = null, onUsine = null }) {
  const v = valeurs || DEFAUTS_USINE;
  const set = (patch) => onChange({ ...v, ...patch });
  const inp = { boxSizing: 'border-box', border: `1px solid ${C.border}`, background: C.card2 || C.card, color: C.text, borderRadius: 12, padding: '9px 11px', fontSize: 17, fontFamily: 'inherit', outline: 'none', minHeight: 44 };
  const pro = typeCompte === 'pro';
  const enchere = v.format === 'enchere';
  const couts = coutsOptions(v);
  const pol = compte && typeof compte === 'object' ? compte : null;
  // (24 déc., ebay-p0) SON emplacement eBay (lu par `parametres`) préremplit ville, code postal et pays restés VIDES — jamais
  // une saisie écrasée ; deux emplacements différents ⇒ rien (il choisit). Le pays manque encore ⇒ la ligne le demande.
  const empl = pol && Array.isArray(pol.emplacements) ? pol.emplacements : null;
  React.useEffect(() => { const patch = empl ? lieuDepuisEmplacement(v, empl) : null; if (patch) set(patch); }, [empl]);   // eslint-disable-line react-hooks/exhaustive-deps
  const nomPays = (c) => { try { return new Intl.DisplayNames([localeCourante()], { type: 'region' }).of(c) || c; } catch (_) { return c; } };
  const selPol = (k) => {
    const l = pol ? pol[k] : undefined;
    if (compte === undefined) return <span style={{ fontSize: 13, color: C.muted }}>…</span>;
    if (!Array.isArray(l)) return <span data-ebay-pol-passu={k} style={{ fontSize: 13, color: C.muted }}>{tr('ebay.param.politiques.passu')}</span>;
    if (!l.length) return <span data-ebay-pol-vide={k} style={{ fontSize: 13, color: C.muted }}>{tr('ebay.param.politiques.aucune')}</span>;
    return (
      <select aria-label={tr(`ebay.param.politique.${k}`)} data-ebay-pol={k} value={(v.politiques || {})[k] || ''} onChange={(e) => set({ politiques: { ...(v.politiques || {}), [k]: e.target.value } })} style={{ ...inp, maxWidth: 230 }}>
        <option value="">{tr('ebay.param.politiques.celleDeLAnnonce')}</option>
        {l.map((p) => <option key={p.id} value={p.id}>{p.nom || p.id}</option>)}
      </select>
    );
  };
  return (
    <Feuille onClose={onClose} titre={tr(mode === 'defauts' ? 'ebay.param.titreDefauts' : 'ebay.param.titre')} sousTitre={tr(mode === 'defauts' ? 'ebay.param.sousTitreDefauts' : 'ebay.param.sousTitreFeuille')} data-ebay-parametres={mode} maxWidth={560}>
      <Groupe id="vente" C={C}>
        <Ligne cle="format" C={C}>
          <Choix C={C} label={tr('ebay.param.format')} valeur={v.format} onChange={(x) => set({ format: x })} options={[['fixe', tr('ebay.param.format.fixe')], ['enchere', tr('ebay.param.format.enchere')]]} attr={{ 'data-ebay-format': v.format }}/>
        </Ligne>
        {enchere && (<>
          <Ligne cle="dureeJours" C={C} aide={false}>
            <select aria-label={tr('ebay.param.dureeJours')} data-ebay-duree value={v.dureeJours} onChange={(e) => set({ dureeJours: Number(e.target.value) })} style={inp}>
              {DUREES_ENCHERE.map((d) => <option key={d} value={d}>{tr('ebay.param.jours', { n: d })}</option>)}
            </select>
          </Ligne>
          {mode === 'annonce' && <Ligne cle="achatImmediat" C={C}>
            <input aria-label={tr('ebay.param.achatImmediat')} inputMode="decimal" value={v.achatImmediat || ''} onChange={(e) => set({ achatImmediat: e.target.value })} placeholder={devise} style={{ ...inp, width: 120 }}/>
          </Ligne>}
          {mode === 'annonce' && <Ligne cle="prixReserve" C={C} payant>
            <input aria-label={tr('ebay.param.prixReserve')} inputMode="decimal" value={v.prixReserve || ''} onChange={(e) => set({ prixReserve: e.target.value })} placeholder={devise} style={{ ...inp, width: 120 }}/>
          </Ligne>}
        </>)}
        {!enchere && <Ligne cle="offres" C={C}>
          <Interrupteur C={C} on={v.offres} onChange={(x) => set({ offres: x })} label={tr('ebay.param.offres')} attr={{ 'data-ebay-offres': v.offres ? 'oui' : 'non' }}/>
        </Ligne>}
      </Groupe>

      <Groupe id="envoi" C={C}>
        <Ligne cle="livraison" C={C} attr={{ 'data-ebay-livraison': 'geree' }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{tr('ebay.param.livraison.geree')}</span>
        </Ligne>
        {/* (28 nov., ebay-livraison) Le colis d'une boîte à chaussures, réglé une fois : eBay en tire le port de SA livraison
            gérée, que l'acheteur paie (§2.8). Aucun port, aucun transporteur ici. */}
        <Ligne cle="colis" C={C} attr={{ 'data-ebay-colis': v.colis && v.colis.actif === false ? 'non' : 'oui' }}>
          <Interrupteur C={C} on={!(v.colis && v.colis.actif === false)} onChange={(x) => set({ colis: { ...(v.colis || DEFAUTS_USINE.colis), actif: x } })} label={tr('ebay.param.colis')}/>
        </Ligne>
        {!(v.colis && v.colis.actif === false) && (
          <Ligne cle="colis.mesures" C={C} aide={false}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              {[['poids', 'g', 86], ['longueur', 'cm', 70], ['largeur', 'cm', 70], ['hauteur', 'cm', 70]].map(([k, u, w]) => (
                <label key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13, color: C.muted }}>
                  <ChampColis cle={k} valeur={(v.colis || DEFAUTS_USINE.colis)[k]} style={{ ...inp, width: w }}
                    onValider={(n) => set({ colis: { ...(v.colis || DEFAUTS_USINE.colis), [k]: n } })}/>{u}
                </label>
              ))}
            </div>
          </Ligne>
        )}
        <Ligne cle="delaiEnvoi" C={C}>
          <select aria-label={tr('ebay.param.delaiEnvoi')} data-ebay-delai value={v.delaiEnvoi} onChange={(e) => set({ delaiEnvoi: Number(e.target.value) })} style={inp}>
            {DELAIS_ENVOI.map((d) => <option key={d} value={d}>{d === 0 ? tr('ebay.param.delai.jour') : tr('ebay.param.jours', { n: d })}</option>)}
          </select>
        </Ligne>
        <Ligne cle="lieu" C={C}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <input aria-label={tr('ebay.param.lieu.ville')} value={v.lieu || ''} onChange={(e) => set({ lieu: e.target.value.slice(0, 45) })} placeholder={tr('ebay.param.lieu.ville')} style={{ ...inp, width: 150 }}/>
            <input aria-label={tr('ebay.param.lieu.cp')} value={v.codePostal || ''} onChange={(e) => set({ codePostal: e.target.value.slice(0, 12) })} placeholder={tr('ebay.param.lieu.cp')} inputMode="numeric" style={{ ...inp, width: 130 }}/>
            <select aria-label={tr('ebp0.pays')} data-ebay-pays={v.pays || ''} value={v.pays || ''} onChange={(e) => set({ pays: e.target.value })} style={{ ...inp, maxWidth: 200 }}>
              <option value="">{tr('ebp0.pays.site')}</option>
              {PAYS_OBJET.map((c) => <option key={c} value={c}>{nomPays(c)}</option>)}
            </select>
          </div>
          {!v.pays ? <div data-ebay-pays-manque="" style={{ fontSize: 12, color: C.muted, marginTop: 6 }}>{tr('ebp0.pays.demande')}</div> : null}
        </Ligne>
      </Groupe>

      <Groupe id="retours" C={C}>
        <Ligne cle="retours" C={C} attr={{ 'data-ebay-retours': v.retours && v.retours.acceptes === false ? 'non' : 'oui' }}>
          <Interrupteur C={C} on={!(v.retours && v.retours.acceptes === false)} disabled={pro && !(v.retours && v.retours.acceptes === false)} onChange={(x) => set({ retours: { ...(v.retours || DEFAUTS_USINE.retours), acceptes: x } })} label={tr('ebay.param.retours')}/>
        </Ligne>
        {pro && <div data-ebay-retours-pro style={{ padding: '0 14px 10px', fontSize: 12, color: C.muted }}>{tr('ebay.param.retours.pro')}</div>}
        {!(v.retours && v.retours.acceptes === false) && (<>
          <Ligne cle="retours.jours" C={C} aide={false}>
            <Choix C={C} label={tr('ebay.param.retours.jours')} valeur={(v.retours || {}).jours} onChange={(x) => set({ retours: { ...(v.retours || DEFAUTS_USINE.retours), jours: x } })} options={JOURS_RETOUR.map((j) => [j, tr('ebay.param.jours', { n: j })])}/>
          </Ligne>
          <Ligne cle="retours.payePar" C={C} aide={false}>
            <Choix C={C} label={tr('ebay.param.retours.payePar')} valeur={(v.retours || {}).payePar} onChange={(x) => set({ retours: { ...(v.retours || DEFAUTS_USINE.retours), payePar: x } })} options={[['Buyer', tr('ebay.param.retours.acheteur')], ['Seller', tr('ebay.param.retours.moi')]]}/>
          </Ligne>
        </>)}
      </Groupe>

      <Groupe id="compte" C={C}>
        <Ligne cle="politiques" C={C} attr={{ 'data-ebay-politiques': compte === undefined ? 'charge' : !pol ? 'passu' : pol.politiquesActivees === true ? 'oui' : pol.politiquesActivees === false ? 'non' : 'passu' }}>
          {pol && pol.politiquesActivees === false ? <span style={{ fontSize: 13, color: C.muted }}>{tr('ebay.param.politiques.non')}</span> : null}
        </Ligne>
        {pol && pol.politiquesActivees !== false && (<>
          <Ligne cle="politique.paiement" C={C} aide={false}>{selPol('paiement')}</Ligne>
          <Ligne cle="politique.retour" C={C} aide={false}>{selPol('retour')}</Ligne>
        </>)}
        {pro ? (
          <Ligne cle="tva" C={C}>
            <input aria-label={tr('ebay.param.tva')} data-ebay-tva inputMode="decimal" value={v.tva || ''} onChange={(e) => set({ tva: e.target.value })} placeholder="%" style={{ ...inp, width: 90 }}/>
            {/* (24 déc., point 47) En franchise (« Ma facture »), un taux saisi est une erreur : dit, jamais effacé en silence. */}
            {(cfgFiche() || {}).tva_regime === 'franchise' ? <span data-ebay-tva-franchise={Number(String(v.tva || '').replace(',', '.')) > 0 ? 'erreur' : 'vide'} style={{ fontSize: 13, color: C.muted }}>{tr(Number(String(v.tva || '').replace(',', '.')) > 0 ? 'ebf2.tva.franchise.erreur' : 'ebf2.tva.franchise')}</span> : null}
          </Ligne>
        ) : null}
      </Groupe>

      <Groupe id="visibilite" C={C}>
        <Ligne cle="programmation" C={C}>
          {mode === 'annonce' && onProgrammer ? <BoutonBase taille="petit" onClick={onProgrammer} data-ebay-programmer>{tr('ebay.param.programmation.ouvrir')}</BoutonBase> : null}
        </Ligne>
        {!enchere && <Ligne cle="sponsorisee" C={C} payant attr={{ 'data-ebay-sponsor': v.sponsorisee ? 'oui' : 'non' }}>
          <Interrupteur C={C} on={v.sponsorisee} onChange={(x) => set({ sponsorisee: x })} label={tr('ebay.param.sponsorisee')}/>
        </Ligne>}
        {!enchere && v.sponsorisee && (
          <div style={{ padding: '0 14px 12px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: C.text }}>
              {tr('ebay.param.sponsorisee.taux')}
              <input aria-label={tr('ebay.param.sponsorisee.taux')} data-ebay-sponsor-taux inputMode="decimal" value={String(v.tauxSponsor == null ? '' : v.tauxSponsor)} onChange={(e) => set({ tauxSponsor: e.target.value })} style={{ ...inp, width: 80 }}/>%
            </label>
            <div data-ebay-sponsor-cout style={{ fontSize: 12, color: tauxSponsorLu(v.tauxSponsor) ? C.muted : C.warn, marginTop: 6, lineHeight: 1.4 }}>{tauxSponsorLu(v.tauxSponsor) ? tr('ebay.param.sponsorisee.cout', { n: tauxSponsorLu(v.tauxSponsor) }) : tr('ebay.param.sponsorisee.borne')}</div>
          </div>
        )}
        {mode === 'annonce' && <Ligne cle="sousTitre" C={C} payant>
          <input aria-label={tr('ebay.param.sousTitre')} value={v.sousTitre || ''} maxLength={SOUS_TITRE_MAX} onChange={(e) => set({ sousTitre: e.target.value })} style={{ ...inp, width: 220, maxWidth: '100%' }}/>
        </Ligne>}
        {mode === 'annonce' && <Ligne cle="categorie2" C={C} payant>
          <input aria-label={tr('ebay.param.categorie2')} inputMode="numeric" value={v.categorie2 || ''} onChange={(e) => set({ categorie2: e.target.value.replace(/\D/g, '').slice(0, 9) })} placeholder="15709" style={{ ...inp, width: 110 }}/>
        </Ligne>}
        <Ligne cle="privee" C={C}>
          <Interrupteur C={C} on={v.privee} onChange={(x) => set({ privee: x })} label={tr('ebay.param.privee')}/>
        </Ligne>
      </Groupe>

      {couts.length > 0 && (
        <p data-ebay-couts={couts.map((c) => c.cle).join(',')} style={{ fontSize: 13, color: C.text, margin: '14px 2px 0', lineHeight: 1.45 }}>
          {tr('ebay.param.couts', { liste: couts.map((c) => tr(`ebay.param.${c.cle}`)).join(', ') })}
        </p>
      )}
      <div className="vrm-fs-pied" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
        {onUsine && <BoutonBase onClick={onUsine} data-ebay-param-usine>{tr('ebay.param.usine')}</BoutonBase>}
        <BoutonBase variante="primaire" onClick={onClose} data-ebay-param-fini>{tr('ebay.param.fini')}</BoutonBase>
      </div>
    </Feuille>
  );
}
