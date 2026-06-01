/**
 * Lightweight Analytics Tracker (localStorage-only mode)
 * Stores anonymized events in browser localStorage
 * No server calls needed — fully static deployment
 */
(function() {
  'use strict';

  const STORAGE_KEY = 'pensiun_analytics_events';
  const MAX_EVENTS = 500;
  let isOptedOut = false;

  function shouldTrack() {
    if (isOptedOut) return false;
    if (navigator.doNotTrack === '1') return false;
    if (window.doNotTrack === '1') return false;
    return true;
  }

  function getEvents() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch { return []; }
  }

  function saveEvents(events) {
    if (events.length > MAX_EVENTS) {
      events = events.slice(-MAX_EVENTS);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  }

  function bucket(value, ranges) {
    for (let i = 0; i < ranges.length - 1; i++) {
      if (value < ranges[i + 1]) return ranges[i] + '-' + ranges[i + 1];
    }
    return ranges[ranges.length - 1] + '+';
  }

  function trackEvent(type, data = {}) {
    if (!shouldTrack()) return;

    const event = {
      type,
      data: {
        ...data,
        timestamp: Date.now(),
        url: window.location.pathname,
        sessionId: getSessionId()
      }
    };

    const events = getEvents();
    events.push(event);
    saveEvents(events);
  }

  let _sessionId = null;
  function getSessionId() {
    if (!_sessionId) {
      _sessionId = 'sess_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
    }
    return _sessionId;
  }

  // Public API
  window.AnalyticsTracker = {
    track: trackEvent,
    optOut() { isOptedOut = true; },
    optIn() { isOptedOut = false; },
    isOptedOut: () => isOptedOut,
    bucketSalary: (v) => bucket(v, [0, 50000000, 100000000, 200000000, 500000000, 1000000000]),
    bucketIncome: (v) => bucket(v, [0, 60000000, 120000000, 250000000, 500000000]),
    bucketScore: (v) => {
      if (v < 20) return '0-20';
      if (v < 40) return '20-40';
      if (v < 60) return '40-60';
      if (v < 80) return '60-80';
      return '80-100';
    },
    // Get all events (for dashboard)
    getEvents,
    clearEvents() { localStorage.removeItem(STORAGE_KEY); }
  };

  // Track session start
  trackEvent('page_session', { action: 'start' });

  // Track session end on visibility change
  let sessionStart = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      const duration = Math.round((Date.now() - sessionStart) / 1000);
      trackEvent('page_session', { action: 'end', duration });
    }
  });
})();
