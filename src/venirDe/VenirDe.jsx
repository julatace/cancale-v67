// ── src/venirDe/VenirDe.jsx — « Venir de Vintex ou Bleam » (23 déc., idée 7 de « Les 8 ») ─────────────────────────────────
// Paramètres → Stock et rangement → Importer. Trois temps : COLLER ou CHOISIR un fichier · VOIR l'aperçu (ce qui sera écrit,
// ce qui est gardé, ce qui n'est pas relié et pourquoi) · « Importer » (SON toucher, une confirmation si le rythme va plus vite).
// Rien n'est écrit avant « Importer » ; rien de déjà posé n'est écrasé sans SON choix (« Remplacer ») ; un prix mini ne vise
// qu'une annonce désignée par SON IDENTIFIANT Vinted dans le fichier (jamais par le titre). La règle : ./venirDe.js.
// Lectures : SA base seulement (ses annonces moissonnées, ses réglages) — aucune lecture Vinted. Tout le texte par tr().
import React from 'react';
import { tr } from '../i18n/index.js';
import { Bouton } from '../natif/Bouton.jsx';
import { Segmente } from '../natif/Segmente.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import { lireImport, planImport } from './venirDe.js';
import { ecrirePrixMini, ecrireMessages, ecrireRythme } from './ecrire.js';
import { REGLAGES_AUTO_ID, cadenceDe } from '../reglagesAutoLigne.js';
import { PM_CLE, pmMiniDe } from '../prixMiniPose.js';
import { lireModelesFavoris } from '../favorisModelesLigne.js';
import { modelesInitiaux } from '../favorisModeles.js';
import './venir-de.css';

// dep : { base, headers(), owner(), load(k, d), cleNum, lireAnnonces(compte) ⇒ [{ id, title, price }] | null, confirmer({ title, desc, ok }) ⇒ bool }
const K_RYTHME = ['favorisHeure', 'actionsHeure', 'parJour', 'pauseMin', 'pauseMax'];

export default function VenirDe({ comptes = [], dep }) {
  const liste = (Array.isArray(comptes) ? comptes : []).filter((c) => c && /^\d{1,20}$/.test(String(c.vinted_user_id || '')));
  const [uid, setUid] = React.useState(() => (liste.length === 1 ? String(liste[0].vinted_user_id) : ''));
  const [texte, setTexte] = React.useState('');
  const [nom, setNom] = React.useState('');
  const [ctx, setCtx] = React.useState(null);        // le contexte lu (annonces, modèles, cadence, prix mini) — null : pas encore
  const [choix, setChoix] = React.useState({ prix: 'garder', messages: 'ajouter', rythme: 'garder' });
  const [etat, setEtat] = React.useState('');        // '' · 'lecture' · 'ecriture' · 'fait' · 'ko'
  const [bilan, setBilan] = React.useState(null);
  const lu = React.useMemo(() => lireImport(texte, { nom }), [texte, nom]);
  const plan = React.useMemo(() => (ctx ? planImport(lu, { ...ctx, choix }) : null), [lu, ctx, choix]);
  const opts = () => ({ base: dep.base, headers: dep.headers(), owner: dep.owner(), ownerActuel: dep.owner, uid, local: dep.load('vinted_bleam', null) });

  const voir = async () => {
    if (!uid) return;
    setEtat('lecture'); setBilan(null); setCtx(null);
    const o = opts();
    const [mods, ligne, annonces] = await Promise.all([
      lu.messages.length ? lireModelesFavoris(o).catch(() => undefined) : Promise.resolve(null),
      (async () => { try { const r = await fetch(`${o.base}/rest/v1/app_data?id=eq.${REGLAGES_AUTO_ID}&owner=eq.${encodeURIComponent(o.owner)}&select=data`, { headers: o.headers, cache: 'no-store' }); if (!r.ok) return undefined; const j = await r.json(); return Array.isArray(j) ? ((j[0] && j[0].data) || {}) : undefined; } catch (_) { return undefined; } })(),
      lu.prix.length ? Promise.resolve(dep.lireAnnonces(liste.find((c) => String(c.vinted_user_id) === uid))).catch(() => null) : Promise.resolve(null),
    ]);
    const cles = ligne && ligne.cles ? ligne.cles : null;
    const fiches = dep.load('vinted_annonce_numeros', {}) || {};
    const cadSrc = cles && Object.prototype.hasOwnProperty.call(cles, 'vinted_cadence') ? cles.vinted_cadence : dep.load('vinted_cadence', null);
    setCtx({
      annonces: Array.isArray(annonces) ? new Map(annonces.map((a) => [String(a.id), { prix: a.price && typeof a.price === 'object' ? Number(a.price.amount) : Number(a.price), titre: a.title || '' }])) : null,
      miniDe: ligne === undefined ? null : (id) => { const m = pmMiniDe(fiches[id] || {}, id, cles ? cles[PM_CLE] : null, dep.cleNum); return m && m.min != null ? m.min : null; },
      modeles: mods === undefined ? null : mods === null ? [] : modelesInitiaux(mods.fm, mods.ancien).modeles.map((m) => m.texte),
      modelesAvant: mods && mods !== undefined ? modelesInitiaux(mods.fm, mods.ancien).modeles : [],
      cadence: ligne === undefined ? null : cadenceDe(cadSrc, uid),
    });
    // Une lecture ratée de la ligne : les prix et le rythme sont « pas su » (rien n'y sera écrit).
    if (ligne === undefined) setCtx((c) => c && { ...c, annonces: null });
    setEtat('');
  };

  const importer = async () => {
    if (!plan || plan.rien) return;
    let confirme = false;
    if (plan.rythme.ecrire && plan.rythme.plusVite) {
      confirme = await dep.confirmer({ title: tr('vdi.vite.titre'), desc: tr('vdi.vite.desc'), ok: tr('vdi.vite.oui') });
      if (!confirme) return;
    }
    setEtat('ecriture');
    const o = opts();
    const r = { prix: null, messages: null, rythme: null };
    if (plan.prix.ecrire.length) r.prix = await ecrirePrixMini(o, plan.prix.ecrire, (id) => { const a = ctx.annonces && ctx.annonces.get(id); return a && a.prix > 0 ? a.prix : null; });
    if (plan.messages.ecrire) r.messages = await ecrireMessages(o, plan.messages.ecrire, ctx.modelesAvant);
    if (plan.rythme.ecrire) r.rythme = await ecrireRythme(o, plan.rythme.ecrire, confirme);
    const ko = Object.values(r).filter((x) => x && !x.ok).length;
    setBilan({ prix: r.prix && r.prix.ok ? plan.prix.ecrire.length : r.prix ? -1 : 0, messages: r.messages && r.messages.ok ? plan.messages.ajoutes.length : r.messages ? -1 : 0, rythme: r.rythme ? (r.rythme.ok ? 1 : -1) : 0 });
    setEtat(ko ? 'ko' : 'fait');
    if (!ko) { setCtx(null); }
  };

  const fichier = (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > 2 * 1024 * 1024) { setNom(f.name); setTexte(''); setBilan({ trop: true }); return; }
    const rd = new FileReader(); rd.onload = () => { setNom(f.name); setTexte(String(rd.result || '')); setCtx(null); setBilan(null); setEtat(''); }; rd.readAsText(f);
  };
  const raisonPas = (x) => tr('vdi.pas.' + x.raison, { ligne: x.ligne || '', item: x.item || '', prix: x.prix != null ? x.prix : '', titre: x.titre || '' });

  return (
    <div className="n-vdi" data-venir-de="" data-vdi-forme={lu.forme} data-vdi-etat={etat || (plan ? 'apercu' : 'saisie')}>
      <p className="n-vdi-phrase">{tr('vdi.phrase')}</p>
      <Pourquoi attrs={{ 'data-vdi-pourquoi': '' }}>{tr('vdi.pourquoi')}</Pourquoi>
      {liste.length > 1 ? <Segmente className="rv20-empile" libelle={tr('vdi.compte')} valeur={uid || null} onChange={(v) => { setUid(v); setCtx(null); }}
        options={liste.map((c) => ({ cle: String(c.vinted_user_id), libelle: c.login || String(c.vinted_user_id), attrs: { 'data-vdi-compte': String(c.vinted_user_id) } }))}/> : null}
      {!liste.length ? <p className="n-vdi-note" data-vdi-sans-compte="">{tr('vdi.sansCompte')}</p> : null}
      <label className="n-vdi-champ">
        <span>{tr('vdi.coller')}</span>
        <textarea data-vdi-texte="" rows={6} value={texte} onChange={(e) => { setTexte(e.target.value); setNom(''); setCtx(null); setBilan(null); setEtat(''); }} placeholder={tr('vdi.exemple')}/>
      </label>
      <label className="n-vdi-fichier">
        <input type="file" accept=".csv,.tsv,.txt,.json,text/csv,application/json,text/plain" data-vdi-fichier="" onChange={fichier}/>
        <span>{nom ? tr('vdi.fichierPris', { nom }) : tr('vdi.fichier')}</span>
      </label>
      <p className="n-vdi-note" data-vdi-lu={`${lu.messages.length},${lu.prix.length},${Object.keys(lu.rythme).length},${lu.pasRelies.length}`}>
        {lu.forme === 'vide' ? tr('vdi.rien') : tr('vdi.lu', { m: lu.messages.length, p: lu.prix.length, r: Object.keys(lu.rythme).length })}
      </p>
      {lu.refus.map((x) => <p key={String(x.raison) + ':' + String(x.detail || '')} className="n-vdi-note" data-vdi-refus-lecture={x.raison}>{tr('vdi.refus.' + x.raison, { detail: x.detail || '' })}</p>)}
      {bilan && bilan.trop ? <p className="n-vdi-note" data-vdi-trop="">{tr('vdi.refus.trop-grand')}</p> : null}
      <Bouton variante="teinte" indisponible={!uid || lu.forme === 'vide' || etat === 'lecture'} raison={!uid && liste.length ? tr('vdi.choisirCompte') : ''} chargement={etat === 'lecture'} onClick={voir} attrs={{ 'data-vdi-voir': '' }}>{tr('vdi.voir')}</Bouton>

      {plan ? (
        <div className="n-vdi-apercu" data-vdi-apercu="" data-vdi-rien={plan.rien ? '1' : '0'}>
          {lu.prix.length || plan.pasRelies.length ? (
            <section className="n-vdi-bloc" data-vdi-bloc="prix" data-vdi-ecrire={plan.prix.ecrire.length} data-vdi-garder={plan.prix.garder.length} data-vdi-refus={plan.prix.refus.length} data-vdi-pasrelies={plan.pasRelies.length} data-vdi-passu={plan.prix.passu ? '1' : '0'}>
              <h4>{tr('vdi.prix.titre')}</h4>
              {plan.prix.passu ? <p data-vdi-prix-passu="">{tr('vdi.prix.passu')}</p> : <p>{tr('vdi.prix.resume', { e: plan.prix.ecrire.length, g: plan.prix.garder.length })}</p>}
              {plan.prix.garder.length ? <Segmente className="rv20-empile" libelle={tr('vdi.prix.titre')} valeur={choix.prix} onChange={(v) => setChoix((c) => ({ ...c, prix: v }))}
                options={[{ cle: 'garder', libelle: tr('vdi.garder'), attrs: { 'data-vdi-choix-prix': 'garder' } }, { cle: 'remplacer', libelle: tr('vdi.remplacer'), attrs: { 'data-vdi-choix-prix': 'remplacer' } }]}/> : null}
              <ul className="n-vdi-liste">
                {plan.prix.ecrire.slice(0, 50).map((x) => <li key={'e' + x.item} data-vdi-prix-ecrit={x.item}>{tr('vdi.prix.ligne', { item: x.item, min: x.min, titre: x.titre || '' })}{x.avant != null ? ' · ' + tr('vdi.prix.avant', { avant: x.avant }) : ''}</li>)}
                {plan.prix.refus.map((x) => <li key={'r' + x.item} data-vdi-prix-refus={x.raison}>{raisonPas(x)}</li>)}
                {plan.pasRelies.map((x, i) => <li key={'p' + i} data-vdi-pas-relie={x.raison}>{raisonPas(x)}</li>)}
              </ul>
            </section>) : null}
          {lu.messages.length ? (
            <section className="n-vdi-bloc" data-vdi-bloc="messages" data-vdi-ajoutes={plan.messages.ajoutes.length} data-vdi-refus={plan.messages.refus.length} data-vdi-passu={plan.messages.passu ? '1' : '0'}>
              <h4>{tr('vdi.msg.titre')}</h4>
              {plan.messages.passu ? <p>{tr('vdi.msg.passu')}</p> : <p>{tr('vdi.msg.resume', { a: plan.messages.ajoutes.length, g: plan.messages.garder.length })}</p>}
              {ctx && ctx.modeles && ctx.modeles.length ? <Segmente className="rv20-empile" libelle={tr('vdi.msg.titre')} valeur={choix.messages} onChange={(v) => setChoix((c) => ({ ...c, messages: v }))}
                options={[{ cle: 'ajouter', libelle: tr('vdi.ajouter'), attrs: { 'data-vdi-choix-msg': 'ajouter' } }, { cle: 'remplacer', libelle: tr('vdi.remplacer'), attrs: { 'data-vdi-choix-msg': 'remplacer' } }]}/> : null}
              <ul className="n-vdi-liste">
                {plan.messages.ajoutes.map((t, i) => <li key={'a' + i} data-vdi-msg-ajoute="">{t}</li>)}
                {plan.messages.refus.map((x, i) => <li key={'r' + i} data-vdi-msg-refus={x.raison}>{tr('vdi.msg.refus.' + x.raison, { v: (x.inconnues || []).join(', ') })} — {x.texte.slice(0, 80)}</li>)}
              </ul>
            </section>) : null}
          {Object.keys(lu.rythme).length ? (
            <section className="n-vdi-bloc" data-vdi-bloc="rythme" data-vdi-garder={plan.rythme.garder.length} data-vdi-refus={plan.rythme.refus.length} data-vdi-ecrire={plan.rythme.ecrire ? Object.keys(plan.rythme.ecrire).length : 0}>
              <h4>{tr('vdi.rythme.titre')}</h4>
              {plan.rythme.passu ? <p>{tr('vdi.rythme.passu')}</p> : null}
              {plan.rythme.garder.length || plan.rythme.ecrire ? <Segmente className="rv20-empile" libelle={tr('vdi.rythme.titre')} valeur={choix.rythme} onChange={(v) => setChoix((c) => ({ ...c, rythme: v }))}
                options={[{ cle: 'garder', libelle: tr('vdi.garderMien'), attrs: { 'data-vdi-choix-rythme': 'garder' } }, { cle: 'remplacer', libelle: tr('vdi.prendre'), attrs: { 'data-vdi-choix-rythme': 'remplacer' } }]}/> : null}
              <ul className="n-vdi-liste">
                {Object.entries(plan.rythme.ecrire || {}).map(([k, v]) => <li key={k} data-vdi-rythme-ecrit={k}>{tr('vdi.rythme.' + k, { v })}</li>)}
                {plan.rythme.refus.map((x) => <li key={String(x.champ) + ':' + String(x.raison)} data-vdi-rythme-refus={x.raison}>{tr('vdi.rythme.refus.' + x.raison, { champ: K_RYTHME.includes(x.champ) ? tr('vdi.rythme.nom.' + x.champ) : x.champ, v: x.valeur != null ? x.valeur : '', a: x.bornes ? x.bornes[0] : '', b: x.bornes ? x.bornes[1] : '' })}</li>)}
              </ul>
            </section>) : null}
          <Bouton variante="plein" indisponible={plan.rien || etat === 'ecriture'} raison={plan.rien ? tr('vdi.rienAEcrire') : ''} chargement={etat === 'ecriture'} onClick={importer} attrs={{ 'data-vdi-importer': '' }}>{tr('vdi.importer')}</Bouton>
        </div>) : null}
      {bilan && !bilan.trop ? <p className="n-vdi-bilan" role="status" data-vdi-bilan={etat}>{etat === 'fait' ? tr('vdi.fait', { p: Math.max(0, bilan.prix), m: Math.max(0, bilan.messages) }) : tr('vdi.ko')}</p> : null}
    </div>
  );
}
