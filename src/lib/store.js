function storage(name) {
  const pending = new Map();
  return {
    get(key, fallback) {
      try {
        const raw = pending.has(key) ? pending.get(key) : globalThis[name].getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      let raw;
      try {
        raw = JSON.stringify(value);
      } catch {
        return;
      }
      if (raw === undefined) return;

      try {
        globalThis[name].setItem(key, raw);
        pending.delete(key);
      } catch {
        // Keep choices usable during the visit if storage is blocked or full.
        pending.set(key, raw);
      }
    },
  };
}

export const store = storage('localStorage');
export const session = storage('sessionStorage');
