// Tiny event bus. A listener that throws is logged and never blocks the others.
export function createBus() {
  const map = new Map();
  return {
    on(name, fn) {
      if (!map.has(name)) map.set(name, []);
      map.get(name).push(fn);
      return () => this.off(name, fn);
    },
    off(name, fn) {
      const l = map.get(name);
      if (l) map.set(name, l.filter(f => f !== fn));
    },
    emit(name, data) {
      const l = map.get(name);
      if (!l) return;
      for (let i = 0; i < l.length; i++) {
        try { l[i](data); } catch (e) { console.error('bus ' + name, e); }
      }
    }
  };
}
