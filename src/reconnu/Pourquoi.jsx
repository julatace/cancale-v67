// (16 déc., repub-reconnu — src/reconnu/pourquoi.js <pourquoi-regle>) « N° 117 · relié par le filigrane de la photo » dans la
// fiche du N° : une ligne par annonce Vinted de la paire (ses identifiants, jamais un titre), la raison ÉCRITE au moment où le
// N° a été posé ; et, seulement quand c'est vrai, « Recharge la page pour confirmer » / « Mets l'extension à jour ».
import React from 'react';
import { tr } from '../i18n/index.js';
import { pourquoiAnnonce, clesPourquoi, lueDe } from './pourquoi.js';

// (17 déc., tablette — relecture) `surPlaque` : la FICHE montre déjà le N° sur sa plaque ; le même nombre ne s'écrit pas deux fois
// (CLAUDE.md §7). La raison seule (« Nouveau numéro », « Relié par la photo identique »…, clés `rel.f.*`) ; un N° d'avant ce lot
// (raison inconnue, `rel.numero`) : rien. La RÈGLE (pourquoi.js) et le robot de l'extension ne changent pas.
// (17 déc., argent-fiche-achats) `plaqueVisible` : la plaque du N° est à côté (la fiche) — une ligne qui ne dirait QUE « N° 96 » (aucune raison,
// aucun conseil) se tait : le N° n'est écrit qu'une fois.
export default function PourquoiNumero({ ids = [], numeros = {}, majDue = false, max = 3, surPlaque = false, plaqueVisible = false }) {
  const lignes = [];
  for (const id of ids) {
    const f = numeros && numeros[String(id)];
    if (!f || !String(f.numero || '').trim()) continue;
    const p = pourquoiAnnonce({ item: id, fiche: f, lueMs: lueDe(f.accountId), majDue });
    if (plaqueVisible && clesPourquoi(p).t0 === 'rel.numero' && !clesPourquoi(p).t1) continue;
    lignes.push(p);
    if (lignes.length >= max) break;
  }
  if (!lignes.length) return null;
  return (
    <div className="rec-pourquoi" data-pourquoi-liste={lignes.length} style={{ display: 'grid', gap: 6, margin: '6px 0 0' }}>
      {lignes.map((p) => {
        const k = clesPourquoi(p);
        const t0 = surPlaque ? (p.raison ? tr('rel.f.' + p.raison) : '') : tr(k.t0, { n: p.numero });
        if (!t0 && !k.t1) return null;
        return (
          <div key={p.item} className="rec-pourquoi-ligne" data-pourquoi={p.item} data-pourquoi-raison={p.raison || 'avant'} data-pourquoi-conseil={p.conseil || ''} style={{ display: 'grid', gap: 2 }}>
            {t0 ? <span className="rec-pourquoi-t0" style={{ fontSize: 13, color: 'var(--n-encre-2, #555)' }}>{t0}</span> : null}
            {/* Dans l'app, recharger VRM ne confirme rien : c'est la lecture de son dressing par l'extension qui confirme. */}
            {k.t1 ? <span className="rec-pourquoi-t1" style={{ fontSize: 13, fontWeight: 600, color: 'var(--n-encre, #16181D)' }}>{tr(k.t1 === 'rel.recharger' ? 'rel.confirmerApp' : k.t1)}</span> : null}
          </div>
        );
      })}
    </div>
  );
}
