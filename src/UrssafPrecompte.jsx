// ════════════════════════════════════════════════════════════════════════════
//  « DÉJÀ PAYÉ PAR LES PLATEFORMES · RESTE À DÉCLARER TOI-MÊME » (22 déc. 2026, précompte URSSAF, eBay et Vinted)
// ════════════════════════════════════════════════════════════════════════════
// La règle : src/urssafPrecompte.js (pure) ; les faits : docs/passation/2026-12-22-urssaf-precompte.md.
// Cette carte (Argent → Déclarer, dans la carte URSSAF) ne s'affiche QUE si un compte eBay PRO (ou au type pas lu)
// a vendu depuis janvier 2027, ou si un prélèvement est recopié : un compte particulier seul ⇒ rien ne change.
// Le prélèvement est LU par lui dans son espace URSSAF et recopié ici sur SON toucher (`vrm_urssaf_precompte`) ;
// pas recopié ⇒ « — ». Aucun taux × CA. Jamais « encaissé ».
import React, { useState } from 'react';
import { C, Bouton, Pourquoi, save, load, fmt, useComptesEbay, useTypesVinted, useLigneSynchro, lireMontantSaisi, tauxUrssaf } from './App.jsx';
import { tr, localeCourante } from './i18n/index.js';
import { CLE_COMPTES_PRO, caEntrepriseDuMois } from './comptesEntreprise.js';   // (22 déc.) les comptes pro reliés à SON entreprise
import { CLE_RELEVE_PRECOMPTE, CLE_RETENUES, DEBUT_PRECOMPTE, PLATEFORMES_PRECOMPTE, typesEbayDuRegistre, lireReleve, poserReleve, retirerReleve, partageMois, statsPrecompte } from './urssafPrecompte.js';

const lireBrut = () => { const v = load(CLE_RELEVE_PRECOMPTE, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };

// Les comptes eBay (types LUS) et le relevé recopié — une lecture, pour la carte, la prévision et le registre.
const lireRetenues = () => { const v = load(CLE_RETENUES, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
export function usePrecompte() {
  const comptes = useComptesEbay();
  const typesVinted = useTypesVinted();   // (22 déc., Vinted comme eBay) le type LU de chaque compte Vinted (src/comptePro.js)
  const [brut, pret] = useLigneSynchro(CLE_RELEVE_PRECOMPTE, lireBrut);
  // (23 déc., train app 5) des valeurs STABLES d'un rendu à l'autre : Comptabilité (toujours montée) ne recalcule pas son
  // précompte à chaque rendu (banc rendus-moteur M3).
  const types = React.useMemo(() => typesEbayDuRegistre(comptes), [comptes]);
  const b = pret ? brut : null;
  const releve = React.useMemo(() => lireReleve(b), [b]);
  // (31 déc., cotisations 2027) SA réponse par compte (« Vinted prélève », taux), relue à chaque réponse.
  const [retenues, pretR] = useLigneSynchro(CLE_RETENUES, lireRetenues);
  const reglage = pretR ? retenues : null;
  const ctx = React.useMemo(() => ({ types, typesVinted, releve, reglage, taux: tauxUrssaf }), [types, typesVinted, releve, reglage]);
  return React.useMemo(() => ({ ...ctx, ctx, brut: b, pret: pret && pretR }), [ctx, b, pret, pretR]);
}

const eur = (c) => (c == null ? '—' : fmt(c / 100));
const nomMois = (ym) => { const [y, m] = String(ym).split('-'); return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString(localeCourante(), { month: 'long', year: 'numeric' }); };
const pct = (x) => (x == null ? '—' : `${Math.round(x * 100)} %`);
const sLigne = { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, fontSize: 15 };
const sChamp = { border: `1px solid ${C.border}`, borderRadius: 12, padding: '0 10px', minHeight: 44, fontSize: 17, background: C.bg, color: C.text, fontFamily: 'inherit', width: '100%', maxWidth: 220, boxSizing: 'border-box' };

export function CartePrecompte({ ligne, maintenant = new Date() }) {
  const { types, typesVinted, releve, brut, pret } = usePrecompte();
  const [form, setForm] = useState(null);   // null | { ym, ca, cot, refus }
  const annee = String(maintenant.getFullYear());
  const S = statsPrecompte({ ligne, types, typesVinted, releve, annee });
  if (!S.concerne && !form) return null;
  // Le mois montré en grand : le plus récent qui est concerné.
  const dernier = S.parMois.length ? S.parMois[S.parMois.length - 1] : null;
  const entree = dernier && ligne && Array.isArray(ligne.mois) ? ligne.mois.find((m) => m && m.ym === dernier.ym) : null;
  const P = entree ? partageMois({ entree, types, typesVinted, releve }) : null;
  const ymNow = `${annee}-${String(maintenant.getMonth() + 1).padStart(2, '0')}`;
  const moisChoix = [];
  for (let d = new Date(maintenant.getFullYear(), maintenant.getMonth() - 1, 1), i = 0; i < 12; i++, d.setMonth(d.getMonth() - 1)) {
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (ym >= DEBUT_PRECOMPTE.eBay && ym < ymNow) moisChoix.push(ym);   // (le même premier mois pour eBay et Vinted)
  }
  const enregistrer = () => {
    const cot = lireMontantSaisi(form.cot), ca = String(form.ca || '').trim() ? lireMontantSaisi(form.ca) : null;
    const nouveau = cot == null || (String(form.ca || '').trim() && ca == null) ? null : poserReleve(brut, form.ym, form.pl || 'eBay', { ca, cotisations: cot });
    if (!nouveau) { setForm((f) => ({ ...f, refus: true })); return; }
    save(CLE_RELEVE_PRECOMPTE, nouveau); setForm(null);
  };
  const reste = P && P.concerne && P.resteC != null ? P : null;
  return (
    <div data-precompte="" data-precompte-etat={P && P.concerne ? P.etat : 'releve'} style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${C.border}`, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="vrm-compta-libelle" style={{ margin: 0 }}>{tr('upc.titre')}{dernier ? <> · <span style={{ textTransform: 'capitalize' }}>{nomMois(dernier.ym)}</span></> : null}</div>
      {P && P.concerne ? (<>
        <div style={sLigne}><span>{tr('upc.dejaPaye')}</span><b data-precompte-deja={P.dejaPayeC == null ? '' : P.dejaPayeC} data-precompte-deja-partiel={P.dejaPayePartiel ? '1' : undefined} style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: P.dejaPayeC == null ? C.muted : C.text }}>{eur(P.dejaPayeC)}</b></div>
        <div style={sLigne}><span>{tr('upc.reste')}{/* (29 déc., revue argent n° 21) une phrase visible par bloc : les explications sous « Pourquoi ? » */} <Pourquoi><span style={{ display: 'block' }}>{tr('upc.reste.sous')}</span>
          {P.dejaPayePartiel ? <span data-precompte-deja-manque="" style={{ display: 'block', marginTop: 6 }}>{tr('upc.dejaPartiel')}</span> : null}
          {P.caDeclareParEbayC != null ? <span data-precompte-ca-ebay={P.caDeclareParEbayC} style={{ display: 'block', marginTop: 6 }}>{tr('upc.caEbay', { x: eur(P.caDeclareParEbayC) })}</span> : null}</Pourquoi></span><b data-precompte-reste={reste ? reste.resteC : ''} data-precompte-partiel={reste && reste.aVerifierC > 0 ? '1' : undefined} style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: reste ? C.text : C.muted }}>{reste ? (reste.aVerifierC > 0 ? tr('upc.auMoins', { x: eur(reste.resteC) }) : eur(reste.resteC)) : '—'}</b></div>
        {reste && reste.aVerifierC > 0 ? <div data-precompte-averifier={reste.aVerifierC} style={{ fontSize: 13, color: C.text }}>{tr('upc.aVerifier', { x: eur(reste.aVerifierC) })}</div> : null}
        {(() => { const E = entree ? caEntrepriseDuMois(entree, load(CLE_COMPTES_PRO, null)) : null;   // (22 déc.) les comptes RELIÉS seuls
          return E ? <div style={sLigne} data-precompte-entreprise={E.caC} data-precompte-entreprise-partiel={E.partiel ? '1' : undefined}><span>{tr('upc.entreprise')}</span><b style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{E.partiel ? tr('upc.auMoins', { x: eur(E.caC) }) : eur(E.caC)}</b></div> : null; })()}
      </>) : null}
      {S.parMois.length ? (
        <div data-precompte-stats="" style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13, color: C.muted }}>
          {/* (29 déc., revue argent n° 9) Le même nombre ne s'écrit jamais deux fois : le cumul égal au « déjà payé » (un seul mois recopié) se tait. */}
          {P && P.concerne && P.dejaPayeC != null && P.dejaPayeC === S.cumulCotC ? null : <div style={sLigne}><span style={{ fontSize: 13 }}>{tr('upc.cumul', { annee })}</span><b data-precompte-cumul={S.cumulCotC == null ? '' : S.cumulCotC} style={{ color: C.text, fontVariantNumeric: 'tabular-nums' }}>{eur(S.cumulCotC)}</b></div>}
          <div style={sLigne}><span style={{ fontSize: 13 }}>{tr('upc.part')}</span><b data-precompte-part={S.partCouverte == null ? '' : S.partCouverte.toFixed(4)} style={{ color: C.text, fontVariantNumeric: 'tabular-nums' }}>{pct(S.partCouverte)}</b></div>
          {S.parMois.map((m) => {
            // (29 déc., revue argent n° 9) Le mois du titre : son montant est déjà en tête (« déjà payé ») ; la rangée garde le mois et « Retirer ».
            const enTete = !!(P && P.concerne && P.dejaPayeC != null && dernier && dernier.ym === m.ym), recopie = !!(releve[m.ym] && Object.keys(releve[m.ym]).length);
            return (
            <div key={m.ym} data-precompte-mois={m.ym} data-precompte-mois-cot={m.cotC == null ? '' : m.cotC} data-precompte-mois-entete={enTete ? '1' : undefined} style={{ ...sLigne, fontSize: 13, alignItems: 'center' }}>
              <span style={{ textTransform: 'capitalize' }}>{nomMois(m.ym)}</span>
              <span style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 6 }}>{enTete ? null : recopie ? Object.entries(releve[m.ym]).map(([pl, x]) => `${pl} ${eur(x.cotC)}`).join(' · ') : eur(null)}{recopie ? <>{enTete ? null : ' · '}<button type="button" className="sb-lien" data-precompte-retirer={m.ym} onClick={() => save(CLE_RELEVE_PRECOMPTE, Object.keys(releve[m.ym]).reduce((b, pl) => retirerReleve(b, m.ym, pl), brut))} style={{ minHeight: 44, minWidth: 44, fontSize: 13 }}>{tr('upc.retirer')}</button></> : null}</span>
            </div>
            ); })}
        </div>
      ) : null}
      {form ? (
        <div data-precompte-form="" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 13, color: C.muted }}>{tr('upc.recopier.titre')}</div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 13, color: C.muted }}>{tr('upc.champ.mois')}
            <select data-precompte-champ-mois="" value={form.ym} onChange={(e) => setForm((f) => ({ ...f, ym: e.target.value, refus: false }))} style={sChamp}>
              {moisChoix.map((ym) => <option key={ym} value={ym}>{nomMois(ym)}</option>)}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 13, color: C.muted }}>{tr('upc.champ.plateforme')}
            <select data-precompte-champ-plateforme="" value={form.pl || 'eBay'} onChange={(e) => setForm((f) => ({ ...f, pl: e.target.value, refus: false }))} style={sChamp}>
              {PLATEFORMES_PRECOMPTE.map((pl) => <option key={pl} value={pl}>{pl}</option>)}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 13, color: C.muted }}>{tr('upc.champ.cot')}
            <input data-precompte-champ-cot="" inputMode="decimal" value={form.cot} onChange={(e) => setForm((f) => ({ ...f, cot: e.target.value, refus: false }))} style={sChamp}/>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 13, color: C.muted }}>{tr('upc.champ.ca')}
            <input data-precompte-champ-ca="" inputMode="decimal" value={form.ca} onChange={(e) => setForm((f) => ({ ...f, ca: e.target.value, refus: false }))} style={sChamp}/>
          </label>
          {form.refus ? <div data-precompte-refus="" role="status" style={{ fontSize: 13, color: C.text }}>{tr('upc.refus')}</div> : null}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Bouton variante="secondaire" data-precompte-enregistrer="" disabled={!form.ym} onClick={enregistrer}>{tr('upc.enregistrer')}</Bouton>
            <Bouton variante="discret" onClick={() => setForm(null)}>{tr('upc.annuler')}</Bouton>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {moisChoix.length && pret ? <Bouton variante="secondaire" icone="doc" data-precompte-recopier="" onClick={() => setForm({ ym: moisChoix[0], pl: P && P.parPlateforme && !P.parPlateforme.eBay && P.parPlateforme.Vinted ? 'Vinted' : 'eBay', ca: '', cot: '', refus: false })}>{tr('upc.recopier')}</Bouton> : null}
          <Pourquoi>{tr('upc.pourquoi')}</Pourquoi>
        </div>
      )}
    </div>
  );
}
