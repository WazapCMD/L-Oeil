'use strict';
// Sombre par défaut. Appliqué avant l’affichage, pour ne jamais voir passer l’autre couleur
try { if (localStorage.getItem('oeil-mode') === 'clair') document.documentElement.classList.add('jour'); } catch { /* stockage refusé : mode sombre */ }
