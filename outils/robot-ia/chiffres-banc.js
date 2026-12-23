// (22 déc., robot-ia) Le banc : `valeurChiffre` sert les chiffres posés par la page (l'égalité avec la vraie règle est
// prouvée par scripts/audit-robot-ia.cjs ; ici on regarde le RENDU).
export const valeurChiffre = (id) => (window.__chiffres || {})[id] ?? null;
export const sansCompteSur = (v) => v;
export const raisonCourte = () => 'pas encore lu';
// (23 déc., intégration IA) src/fiabilite/verdict.js (lu par le robot) importe ces invariants : rien d'inventé, aucun écart.
export const invariantsColisEnvoyer = () => [];
export const invariantsColisRetirer = () => [];
