/* État fonctionnel volontaire, jamais de réponses persistées ou mesurées. */
(function () {
  'use strict';
  const PREFIX = 'monchai_autodiagnostic_';
  window.MonChaiDiagnosticPrivacy = {
    sessionRemember(kind, days) {
      try { sessionStorage.setItem(PREFIX + kind, String(Date.now() + days * 86400000)); return true; }
      catch (_) { return false; }
    },
    remember(kind, days) {
      try { localStorage.setItem(PREFIX + kind, String(Date.now() + days * 86400000)); return true; }
      catch (_) { return false; }
    },
    remembered(kind) {
      try {
        const value = Number(sessionStorage.getItem(PREFIX + kind));
        if (value > Date.now() && value <= Date.now() + 366 * 86400000) return true;
        sessionStorage.removeItem(PREFIX + kind);
      } catch (_) { /* Préférence de fermeture indisponible. */ }
      try {
        const value = Number(localStorage.getItem(PREFIX + kind));
        if (value > Date.now() && value <= Date.now() + 366 * 86400000) return true;
        localStorage.removeItem(PREFIX + kind);
      } catch (_) { /* Stockage facultatif. */ }
      return false;
    },
    forget(kind) {
      let ok = true;
      for (const k of (kind ? [kind] : ['closed', 'completed'])) {
        try { sessionStorage.removeItem(PREFIX + k); } catch (_) { /* Facultatif. */ }
        try { localStorage.removeItem(PREFIX + k); } catch (_) { ok = false; }
      }
      return ok;
    },
    measure(config, name, extra = {}) {
      if (!config || config.enabled !== true) return;
      if (!window.monchaiConsent || window.monchaiConsent.audience !== true) return;
      const entry = {event: 'autodiagnostic_' + name, diagnostic_version: config.version,
        diagnostic_variante: config.popup.variant};
      // Liste blanche : ni réponse, ni dimension, ni priorité, ni identité.
      if (Number.isInteger(extra.question)) entry.diagnostic_question = extra.question;
      if (typeof extra.destination === 'string' && window.MonChaiDiagnostic.safeLink(extra.destination)) {
        entry.diagnostic_destination = extra.destination.split(/[?#]/)[0];
      }
      (window.dataLayer = window.dataLayer || []).push(entry);
    }
  };
}());
