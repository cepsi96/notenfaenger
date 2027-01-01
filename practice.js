/* Notenfänger – offline learning-time snapshots, independent of quiz scores. */
(function (root) {
  'use strict';
  const KEY = 'notenfaenger.practice.v1';
  const FORMAT = 'notenfaenger-practice-v1';
  const DAY_MS = 86400000;
  const MAX_GAP = 60000;

  const dayKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // Count only time between answers within the same visible practice session.
  function activeGapMs(previous, next) {
    if (!previous || previous.day !== next.day) return 0;
    const gap = next.tick - previous.tick;
    return gap > 0 && gap <= MAX_GAP ? Math.floor(gap) : 0;
  }
  function tracker(storage, makeId, clock) {
    let last = null, available = true;
    const fallback = { deviceId: makeId(), days: {} };
    function read() {
      try {
        const raw = storage.getItem(KEY);
        if (!available || !raw) return fallback;
        const saved = JSON.parse(raw);
        if (typeof saved.deviceId !== 'string' || !saved.days || typeof saved.days !== 'object' || Array.isArray(saved.days)) return fallback;
        return saved;
      } catch (_) { available = false; return fallback; }
    }
    function write(data) {
      // Retain a recoverable in-memory snapshot even if storage is blocked.
      Object.assign(fallback, data);
      try { storage.setItem(KEY, JSON.stringify(data)); available = true; }
      catch (_) { available = false; }
    }
    const now = () => ({ day: dayKey(clock.date()), tick: clock.tick() });
    return {
      answer() {
        const next = now(), gap = activeGapMs(last, next);
        last = next;
        const data = read();
        data.days[next.day] = Math.min(DAY_MS, Math.max(0, Number(data.days[next.day]) || 0) + gap);
        write(data);
      },
      pause() { last = null; },
      snapshot(limit = 400) {
        const data = read();
        // Keep all local history; a snapshot has a bounded size.
        return { format: FORMAT, deviceId: data.deviceId, days: Object.keys(data.days).sort().slice(-limit)
          .map(day => ({ day, seconds: Math.floor(Math.max(0, Math.min(DAY_MS, Number(data.days[day]) || 0)) / 1000) }))
          .filter(row => row.seconds > 0) };
      },
      todaySeconds() {
        return Math.floor(Math.max(0, Math.min(DAY_MS, Number(read().days[dayKey(clock.date())]) || 0)) / 1000);
      },
      storageAvailable() { return available; },
    };
  }
  const api = { activeGapMs, tracker, dayKey, FORMAT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.NotenfaengerPractice = api;
})(typeof window !== 'undefined' ? window : null);
