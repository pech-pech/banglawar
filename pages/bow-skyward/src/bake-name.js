// The first import of bake-worker.js: says which world to build, before worlds/pick.js is read. The game gives the worker the name "redrock@1.1".
// Not in the worker's address: the service worker answers bake-worker.js from its cache whatever the address words say, and the worker then sees only those of the saved file.
if (self.name) globalThis.__SKY_WORLD = self.name;
