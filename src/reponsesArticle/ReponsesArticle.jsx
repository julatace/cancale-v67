// ── src/reponsesArticle/ReponsesArticle.jsx — LES RÉPONSES DE CHAQUE ARTICLE, SUR SA FICHE (23 déc., ext. 5.783 `reponsesarticle`) ──
// Julien (« vas-y fais tout », idée 1) : ce qu'IL a noté pour un article (taille, mesures, boîte, défauts…), rangé par IDENTITÉ
// (le numéro de l'annonce Vinted, jamais un titre — §5) dans la ligne dédiée `vrm_reponses_article` (comparer-et-échanger,
// `modifierLigne` ; jamais `main`). La règle : src/reponsesArticle.js (le même bloc que l'extension). L'extension les propose
// dans la conversation de CET article et la réponse automatique les utilise d'abord, mot pour mot. Rien n'est inventé.
// Trois états : undefined (on lit) · null (pas su : « — » et pourquoi, aucune saisie) · la ligne lue.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Bouton } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { AUTH, CLOISONNE, SUPABASE_URL, sbAuth, withOwner } from '../App.jsx';
import { lireLigne, modifierLigne } from '../ligneCas.js';
import { RART_LIGNE, RART_SUJETS, RART_TEXTE_MAX, rartNote, rartNotesDe, rartAvecNote } from '../reponsesArticle.js';

const ctxLigne = () => ({ url: SUPABASE_URL, entetes: sbAuth, avecOwner: withOwner, owner: AUTH.user && AUTH.user.id, cloisonne: CLOISONNE });
const idNote = () => 'n' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);

export default function ReponsesArticle({ articles = [] }) {
  const ids = (Array.isArray(articles) ? articles : []).filter((a) => a && /^[1-9]\d{3,19}$/.test(String(a.id || '')));
  const [ligne, setLigne] = React.useState(undefined);
  const [form, setForm] = React.useState(null);   // { id, sujet, texte }
  const [msg, setMsg] = React.useState('');
  const [enVol, setEnVol] = React.useState(false);
  React.useEffect(() => { let vivant = true; lireLigne(RART_LIGNE, ctxLigne()).then((l) => { if (vivant) setLigne(l ? (l.data || {}) : null); }); return () => { vivant = false; }; }, []);
  if (!ids.length) return null;
  const ecrire = async (item, note, retirerId) => {
    setEnVol(true); setMsg('');
    const w = await modifierLigne(RART_LIGNE, (d) => rartAvecNote(d, item, note, retirerId), ctxLigne());
    setEnVol(false);
    if (w === null) { setMsg(tr('rart.base')); return false; }
    if (w.ok === false && note) { setMsg(tr('rart.plein')); setLigne(w.data || {}); return false; }
    setLigne(w.data || {});
    return true;
  };
  return <div data-rart-fiche={ids.length}>
    {ids.map((a) => {
      const item = String(a.id);
      const notes = ligne === undefined ? undefined : rartNotesDe(ligne, item);
      const f = form && form.id === item ? form : null;
      const titre = ids.length > 1 && a.titre ? tr('rart.titreDe', { titre: a.titre }) : tr('rart.titre');
      return <Groupe key={item} titre={titre} attrs={{ 'data-rart-article': item, 'data-rart-n': Array.isArray(notes) ? notes.length : notes === null ? 'pas-su' : 'lecture' }}>
        {notes === undefined ? <Rangee titre="…"/> : notes === null ? <Rangee titre={tr('rart.passu')}/> : null}
        {Array.isArray(notes) && !notes.length && !f ? <Rangee titre={tr('rart.vide')}/> : null}
        {Array.isArray(notes) ? notes.map((n) => <Rangee key={n.id} titre={tr('rart.s.' + n.sujet)} sousTitre={n.texte} sousLignes={2} attrs={{ 'data-rart-note': n.id, 'data-rart-sujet': n.sujet }}
          pied={<Bouton taille="compact" indisponible={enVol} onClick={() => ecrire(item, null, n.id)} attrs={{ 'data-rart-retirer': n.id }}>{tr('rart.retirer')}</Bouton>}/>) : null}
        {Array.isArray(notes) && f ? <div className="rart-form" data-rart-form={item} style={{ display: 'grid', gap: 8, padding: '8px 16px 12px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span>{tr('rart.sujet')}</span>
            <select className="n-champ-saisie" value={f.sujet} onChange={(e) => setForm({ ...f, sujet: e.target.value })} data-rart-sujet-choix="">
              {RART_SUJETS.map((k) => <option key={k} value={k}>{tr('rart.s.' + k)}</option>)}
            </select></label>
          <textarea className="n-champ-saisie" rows={3} maxLength={RART_TEXTE_MAX} aria-label={tr('rart.texte')} placeholder={tr('rart.texte')} value={f.texte} onChange={(e) => setForm({ ...f, texte: e.target.value })} data-rart-texte=""/>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Bouton indisponible={enVol || !rartNote({ id: 'aaaa', sujet: f.sujet, texte: f.texte })} attrs={{ 'data-rart-ranger': '' }}
              onClick={async () => { const n = rartNote({ id: idNote(), sujet: f.sujet, texte: f.texte, at: Date.now() }); if (n && await ecrire(item, n)) setForm(null); }}>{tr('rart.ranger')}</Bouton>
            <Bouton variante="texte" onClick={() => setForm(null)} attrs={{ 'data-rart-annuler': '' }}>{tr('rart.annuler')}</Bouton>
          </div>
        </div> : null}
        {Array.isArray(notes) && !f ? <Rangee titre={'+ ' + tr('rart.noter')} onClick={() => { setMsg(''); setForm({ id: item, sujet: 'taille', texte: '' }); }} attrs={{ 'data-rart-ouvrir': item }}/> : null}
      </Groupe>;
    })}
    {msg ? <p className="n-note" role="status" data-rart-msg="">{msg}</p> : null}
    <Pourquoi attrs={{ 'data-rart-pourquoi': '' }}>{tr('rart.pourquoi')}</Pourquoi>
  </div>;
}
