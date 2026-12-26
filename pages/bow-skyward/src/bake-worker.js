// Builds one part at a time off the main thread, saves it on the phone, then hands it over.
import { pack, write } from './bake.js';
import { JOBS } from './bake-jobs.js';

let saves = Promise.resolve();
onmessage = async ({ data: { key, ver, done } }) => {
  if (done) { await saves; return postMessage({ over: true }); }
  try {
    const data = pack(JOBS[key]());
    postMessage({ key, data }); // copy, so the game is not kept waiting by the store
    if (ver) saves = saves.then(() => write(ver, key, data)).catch((e) => console.warn('[skyward] not saved', key, e));
  } catch (e) { postMessage({ bad: key + ': ' + (e?.stack || e) }); }
};
postMessage({ ready: true }); // only now: a message sent while the files still load would be lost
