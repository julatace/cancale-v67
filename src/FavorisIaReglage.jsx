// ── PARAMÈTRES → MESSAGES AUX FAVORIS → « ÉCRIRE AVEC L'IA » (1er déc.) ──
// Julien : « un endroit où on peut connecter une clé API (Gemini, Claude, ChatGPT), comme ça les messages aux favoris
// se créent automatiquement ». §2.9 : c'est la clé DU VENDEUR (collée par lui, rangée chiffrée sur le serveur, jamais
// relue par le navigateur) qui paie. Ici : choisir le fournisseur, coller la clé, « Tester », l'interrupteur, le ton,
// le plafond du jour, « Essayer ». Une fois rangée, la clé n'est plus montrée : « •••• 4 derniers caractères ».
// Le contrat de la route : api/_lib/favoris-ia.js ; la règle : scripts/audit-favoris-ia.cjs ; le rendu : banc favoris-ia.
import React from 'react';
import { tr, ajouterTextes } from './i18n/index.js';
// (2 déc.) Les textes de cet écran partent AVEC lui (comme /tarifs) : ni le démarrage ni le français différé
// (fr-reste, lu par Ma journée) ne s'alourdissent. `audit-traduction` les lit comme les autres (dictionnaires à part).
import fr from './i18n/langues/fr/favorisIa.js';
import en from './i18n/langues/en/favorisIa.js';
import es from './i18n/langues/es/favorisIa.js';
import it from './i18n/langues/it/favorisIa.js';
import de from './i18n/langues/de/favorisIa.js';
import { Groupe, Rangee, Segmente, Bouton, Actions, Pourquoi } from './natif/index.js';
import { FOURNISSEURS, TONS, EXEMPLE, nomFournisseur, lireFavorisIa, appelFavorisIa, cleRaison } from './favorisIa.js';

ajouterTextes({ fr, en, es, it, de });

const phraseDe = (j, defaut = 'favia.raison.pas-su') => {
  const code = (j && (j.detail || j.raison || j.erreur || j.essai || j.verif)) || '';
  const k = cleRaison(code);
  return k ? tr(k) : (j && j.message) || tr(defaut);
};
const dateCourte = (iso) => { const t = Date.parse(iso || ''); if (!Number.isFinite(t)) return ''; try { return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); } catch (_) { return ''; } };

export default function FavorisIaReglage({ entetes = () => ({}), Icon = null }) {
  const [etat, setEtat] = React.useState(undefined);   // undefined en cours · null pas su · objet du serveur
  const [choix, setChoix] = React.useState('claude');
  const [cle, setCle] = React.useState('');
  const [remplacer, setRemplacer] = React.useState(false);
  const [msg, setMsg] = React.useState(null);           // { ton: 'ok' | 'attention', texte }
  const [essai, setEssai] = React.useState(null);       // la réponse de « Essayer »
  const ic = (n) => (Icon ? <Icon name={n} size={18}/> : null);

  const relire = React.useCallback(async () => { const j = await lireFavorisIa(entetes()); setEtat(j); if (j && j.fournisseur) setChoix(j.fournisseur); }, [entetes]);
  React.useEffect(() => { relire(); }, [relire]);

  const appliquer = (r, okTexte) => {
    if (r.code === 200 && r.j && r.j.ok) { setEtat(r.j); if (r.j.fournisseur) setChoix(r.j.fournisseur); setMsg(okTexte ? { ton: r.j.avertissement ? 'attention' : 'ok', texte: r.j.avertissement ? tr('favia.posee.avert', { raison: phraseDe({ raison: r.j.verif }) }) : okTexte } : null); return true; }
    setMsg({ ton: 'attention', texte: r.code === 0 ? tr('favia.raison.injoignable-vrm') : phraseDe(r.j) });
    return false;
  };
  const poser = async () => {
    const r = await appelFavorisIa(entetes(), { action: 'poser', fournisseur: choix, cle: cle.trim() });
    if (appliquer(r, tr('favia.posee.ok'))) { setCle(''); setRemplacer(false); }
  };
  const tester = async () => {
    const r = await appelFavorisIa(entetes(), { action: 'tester' });
    if (r.code === 200 && r.j && r.j.ok) { setEtat(r.j); setMsg({ ton: r.j.essai === 'ok' ? 'ok' : 'attention', texte: r.j.essai === 'ok' ? tr('favia.raison.ok') : phraseDe({ raison: r.j.essai }) }); return; }
    setMsg({ ton: 'attention', texte: r.code === 0 ? tr('favia.raison.injoignable-vrm') : phraseDe(r.j) });
  };
  const retirer = async () => { const r = await appelFavorisIa(entetes(), { action: 'retirer', confirme: true }); if (appliquer(r, tr('favia.retiree'))) { setEssai(null); } };
  const regler = async (corps) => { const r = await appelFavorisIa(entetes(), { action: 'reglages', ...corps }); appliquer(r, null); };
  const essayer = async () => {
    const r = await appelFavorisIa(entetes(), { action: 'generer', ...EXEMPLE });
    if (r.code === 200 && r.j && r.j.ok) { setEssai(r.j); setMsg(null); relire(); return; }
    setEssai(null); setMsg({ ton: 'attention', texte: r.code === 0 ? tr('favia.raison.injoignable-vrm') : phraseDe(r.j) });
  };

  if (etat === undefined) return <p data-favia="lecture" className="n-texte-second" style={{ margin: '8px 0' }}>{tr('favia.lecture')}</p>;
  if (etat === null) return (
    <div data-favia="pas-su">
      <p style={{ margin: '8px 0' }}>{tr('favia.raison.pas-su')}</p>
      <Actions elements={[{ cle: 'relire', icone: ic('sync'), libelle: tr('favia.relire'), onClick: relire }]}/>
    </div>
  );

  const posee = etat.etat === 'posee';
  const saisie = !posee || remplacer;
  const f = FOURNISSEURS.find((x) => x.cle === choix) || FOURNISSEURS[0];
  return (
    <div data-favia={etat.etat} data-favia-actif={etat.actif ? '1' : '0'} data-favia-fournisseur={etat.fournisseur || ''}>
      <p style={{ margin: '4px 0 12px', padding: '0 16px', fontSize: 15 }}>{tr('favia.phrase')}</p>

      {!etat.coffre && <p data-favia-coffre="absent" style={{ margin: '0 0 12px', padding: '0 16px', fontWeight: 600 }}>{tr('favia.raison.coffre')}</p>}

      {(posee && !remplacer) || etat.etat === 'illisible' ? <Groupe titre={tr('favia.g.cle')}>
        {posee && !remplacer && (
          <Rangee titre={tr('favia.posee', { fin: etat.fin || '' })} sousTitre={tr('favia.poseeLe', { nom: nomFournisseur(etat.fournisseur), date: dateCourte(etat.at) })}
            valeur={etat.verif === 'ok' ? tr('favia.verif.marche') : etat.verif && etat.verif !== 'pas-su' ? tr('favia.verif.probleme') : null}
            attrs={{ 'data-favia-cle': 'posee', 'data-favia-fin': etat.fin || '', 'data-favia-verif': etat.verif || '' }}/>
        )}
        {etat.etat === 'illisible' && <Rangee titre={tr('favia.raison.illisible')} lignes={2} attrs={{ 'data-favia-cle': 'illisible' }}/>}
      </Groupe> : null}

      {saisie && (
        <div data-favia-saisie="" style={{ margin: '4px 0 12px', padding: '0 16px' }}>
          <Segmente libelle={tr('favia.fournisseur')} valeur={choix} onChange={setChoix}
            options={FOURNISSEURS.map((x) => ({ cle: x.cle, libelle: x.nom, attrs: { 'data-favia-choix': x.cle } }))}/>
          <label style={{ display: 'block', margin: '12px 0 6px', fontWeight: 600, fontSize: 15 }} htmlFor="favia-cle">{tr('favia.cle.label', { nom: f.nom })}</label>
          <input id="favia-cle" type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} value={cle}
            onChange={(e) => { setCle(e.target.value); setMsg(null); }} placeholder={tr('favia.cle.placeholder')} data-favia-champ=""
            style={{ width: '100%', boxSizing: 'border-box', minHeight: 44, fontSize: 16, padding: '10px 12px', borderRadius: 12, border: '1px solid var(--n-filet, #ccc)', background: 'var(--n-carte, #fff)', color: 'inherit', fontFamily: 'ui-monospace, monospace' }}/>
          <p className="n-texte-second" style={{ margin: '6px 0 12px', fontSize: 14 }} data-favia-ou-cle={f.cle}>{tr(`favia.ouCle.${f.cle}`)}</p>
          <Actions elements={[
            { cle: 'enregistrer', icone: ic('check'), libelle: tr('favia.enregistrer'), plein: true, onClick: poser, indisponible: cle.trim().length < 20 || !etat.coffre, raison: !etat.coffre ? tr('favia.raison.coffre') : cle.trim() ? tr('favia.cle.courte') : '' },
            remplacer && { cle: 'annuler', icone: ic('close'), libelle: tr('favia.annuler'), onClick: () => { setRemplacer(false); setCle(''); setMsg(null); } },
          ]}/>
        </div>
      )}

      {posee && !remplacer && (
        <Actions elements={[
          { cle: 'remplacer', icone: ic('pencil'), libelle: tr('favia.remplacer'), onClick: () => { setRemplacer(true); setMsg(null); } },
          { cle: 'retirer', icone: ic('trash'), libelle: tr('favia.retirer'), onClick: retirer },
        ]}/>
      )}
      {msg && <p role="status" data-favia-msg={msg.ton} style={{ margin: '10px 0', padding: '0 16px', fontWeight: msg.ton === 'attention' ? 600 : 400 }}>{msg.texte}</p>}

      {posee && (
        <>
          <Groupe titre={tr('favia.g.ecriture')}>
            <Rangee titre={tr('favia.actif')} lignes={2} interrupteur={{ actif: !!etat.actif, onChange: (v) => regler({ actif: !!v }) }} attrs={{ 'data-favia-interrupteur': etat.actif ? '1' : '0' }}/>
          </Groupe>
          <div style={{ margin: '8px 0 4px', padding: '0 16px' }} data-favia-ton={etat.ton}>
            <p style={{ margin: '0 0 6px', fontWeight: 600, fontSize: 15 }}>{tr('favia.ton')}</p>
            <Segmente libelle={tr('favia.ton')} valeur={etat.ton} onChange={(t) => regler({ ton: t })}
              options={TONS.map((t) => ({ cle: t, libelle: tr(`favia.ton.${t}`), attrs: { 'data-favia-ton-choix': t } }))}/>
            <p className="n-texte-second" style={{ margin: '6px 0 0', fontSize: 14 }}>{tr('favia.langue')}</p>
          </div>
          <Groupe titre={tr('favia.g.plafond')}>
            <Rangee titre={tr('favia.plafond')} valeur={String(etat.plafond)} attrs={{ 'data-favia-plafond': etat.plafond }}
/>
            <Rangee titre={tr('favia.utilises')} valeur={etat.utilises == null ? '—' : tr('favia.utilisesN', { n: etat.utilises, max: etat.plafond })} attrs={{ 'data-favia-utilises': etat.utilises == null ? '' : etat.utilises }}/>
          </Groupe>
          <Actions elements={[
            { cle: 'moins', icone: ic('minus'), libelle: tr('favia.plafond.moins'), onClick: () => regler({ plafond: Math.max(1, etat.plafond - 10) }), indisponible: etat.plafond <= 1, raison: '' },
            { cle: 'plus', icone: ic('plus'), libelle: tr('favia.plafond.plus'), onClick: () => regler({ plafond: Math.min(etat.plafondMax, etat.plafond + 10) }), indisponible: etat.plafond >= etat.plafondMax, raison: etat.plafond >= etat.plafondMax ? tr('favia.plafond.max', { max: etat.plafondMax }) : '' },
          ]}/>
          <Actions elements={[
            { cle: 'tester', icone: ic('check'), libelle: tr('favia.tester'), onClick: tester },
            { cle: 'essayer', icone: ic('eclair'), libelle: tr('favia.essayer'), onClick: essayer, indisponible: !etat.actif, raison: !etat.actif ? tr('favia.raison.eteint') : '' },
          ]}/>
          {essai && (
            <div data-favia-essai="" style={{ margin: '10px 0', padding: '0 16px' }}>
              <p className="n-texte-second" style={{ margin: '0 0 6px', fontSize: 14 }}>{tr('favia.essai.exemple')}</p>
              <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {[essai.message, ...(essai.variantes || [])].map((t, i) => <li key={t} data-favia-essai-message={i} style={{ padding: '12px 14px', margin: '0 0 8px', borderRadius: 14, background: 'var(--n-carte, transparent)', border: '1px solid var(--n-filet, rgba(128,128,128,.25))', fontSize: 16, lineHeight: 1.4 }}>{t}</li>)}
              </ol>
            </div>
          )}
        </>
      )}
      <Pourquoi>{tr('favia.pourquoi')}</Pourquoi>
    </div>
  );
}
