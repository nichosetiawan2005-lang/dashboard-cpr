// ---------- Thesis version: no sign-in, data is kept only in this browser ----------
// Same shape as the online database (doc(path).get/set/update/delete and collection(path).get),
// but every document is stored in this browser (IndexedDB), so nothing is sent to the online database.
async function makeLocalDb() {
  const ask = (q) => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const mem = new Map();
  let idb = null;
  try {
    const open = indexedDB.open("cpr-skripsi", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("docs");
    idb = await ask(open);
    const store = idb.transaction("docs").objectStore("docs");
    const keys = await ask(store.getAllKeys()), values = await ask(store.getAll());
    keys.forEach((k, i) => mem.set(k, values[i]));
  } catch { idb = null; }   // private window: the data stays until the page is closed
  const keep = (path, data) => {
    if (!idb) return;
    try { const t = idb.transaction("docs", "readwrite"); data === undefined ? t.objectStore("docs").delete(path) : t.objectStore("docs").put(data, path); } catch {}
  };
  const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const snap = (id, data) => ({ id, exists: data !== undefined, data: () => data });
  const doc = (path) => ({
    id: path.split("/").pop(), path,
    get: async () => snap(path.split("/").pop(), copy(mem.get(path))),
    set: async (data) => { const v = copy(data); mem.set(path, v); keep(path, v); },
    update: async (data) => { if (!mem.has(path)) throw { code: "invalid_argument", message: "document does not exist" }; await doc(path).set({ ...mem.get(path), ...data }); },
    delete: async () => { mem.delete(path); keep(path, undefined); }
  });
  return {
    doc,
    collection: (cp) => ({
      doc: (id) => doc(cp + "/" + id),
      get: async () => {
        const depth = cp.split("/").length + 1;
        const docs = [...mem.keys()].filter((k) => k.startsWith(cp + "/") && k.split("/").length === depth).sort().map((k) => snap(k.split("/").pop(), copy(mem.get(k))));
        return { docs, size: docs.length, empty: !docs.length };
      }
    })
  };
}
