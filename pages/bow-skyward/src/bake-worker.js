// Builds one part at a time off the main thread, saves it on the phone, then hands it over.
import './bake-name.js'; // must stay first
import { pack, write } from './bake.js';
import { JOBS } from './bake-jobs.js';

let saves = Promise.resolve();
onmessage = async ({ data: { key, ver, done } }) => {
  if (done) { await saves; return postMessage({ over: true }); }
  try {
    let made = JOBS[key]();
    if (made?.then) made = await made;
    const data = pack(made);
    postMessage({ key, data }); // copy, so the game is not kept waiting by the store
    if (ver && data !== undefined) saves = saves.then(() => write(ver, key, data)).catch((e) => console.warn('[skyward] not saved', key, e));
  } catch (e) {
    const why = key + ': ' + (e?.stack || e);
    // a part of a big world that fails is built by the game instead; the worker goes on with the rest
    postMessage(key.includes(':') ? { key, why } : { bad: why });
  }
};
postMessage({ ready: true }); // only now: a message sent while the files still load would be lost
