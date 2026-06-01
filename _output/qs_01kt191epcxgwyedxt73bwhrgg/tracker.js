/**
 * Lightweight Analytics Tracker
 * Sends anonymized events to /api/analytics
 * Batches events, respects Do Not Track, no PII
 */
(function() {
  'use strict';

  const ANALYTICS_ENDPOINT = '/api/analytics';
  const BATCH_INTERVAL = 30000; // 30 seconds
  const MAX_BATCH_SIZE = 10;
  let eventQueue = [];
  let sessionId = generateId();
  let sessionStart = Date.now();
  let isOptedOut = false;

  // Check Do Not Track
  function shouldTrack() {
    if (isOptedOut) return false;
    if (navigator.doNotTrack === '1') return false;
    if (window.doNotTrack === '1') return false;
    return true;
  }

  function generateId() {
    return 'sess_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
  }

  // Bucket numeric values to avoid collecting exact data
  function bucket(value, ranges) {
    for (let i = 0; i < ranges.length - 1; i++) {
      if (value < ranges[i + 1]) return ranges[i] + '-' + ranges[i + 1];
    }
    return ranges[ranges.length - 1] + '+';
  }

  function bucketSalary(salary) {
    return bucket(salary, [0, 50000000, 100000000, 200000000, 500000000, 1000000000]);
  }

  function bucketIncome(income) {
    return bucket(income, [0, 60000000, 120000000, 250000000, 500000000]);
  }

  function bucketScore(score) {
    if (score < 20) return '0-20';
    if (score < 40) return '20-40';
    if (score < 60) return '40-60';
    if (score < 80) return '60-80';
    return '80-100';
  }

  function trackEvent(type, data = {}) {
    if (!shouldTrack()) return;

    const event = {
      type,
      data: {
        ...data,
        sessionId,
        timestamp: Date.now(),
        url: window.location.pathname
      }
    };

    eventQueue.push(event);

    if (eventQueue.length >= MAX_BATCH_SIZE) {
      flush();
    }
  }

  function flush() {
    if (eventQueue.length === 0 || !shouldTrack()) return;

    const batch = eventQueue.splice(0, eventQueue.length);

    // Use sendBeacon for reliability on page unload, fallback to fetch
    if (navigator.sendBeacon) {
      const blob = new Blob([JSON.stringify(batch)], { type: 'application/json' });
      navigator.sendBeacon(ANALYTICS_ENDPOINT, blob);
    } else {
      fetch(ANALYTICS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(batch),
        keepalive: true
      }).catch(() => {}); // Silently fail
    }
  }

  // Auto-flush on page unload
  window.addEventListener('beforeunload', flush);
  window.addEventListener('pagehide', flush);

  // Periodic flush
  setInterval(flush, BATCH_INTERVAL);

  // Track session end on visibility change
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      const duration = Math.round((Date.now() - sessionStart) / 1000);
      trackEvent('page_session', { duration });
      flush();
    }
  });

  // Public API
  window.AnalyticsTracker = {
    track: trackEvent,
    flush,
    optOut() { isOptedOut = true; },
    optIn() { isOptedOut = false; },
    isOptedOut: () => isOptedOut,
    bucketSalary,
    bucketIncome,
    bucketScore
  };
})();
