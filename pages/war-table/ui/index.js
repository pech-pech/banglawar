// All screens, by name. Each module exports render(root, app) and optionally leave().
import * as start from './start.js';
import * as draft from './draft.js';
import * as battle from './battle.js';
import * as result from './result.js';
import * as end from './end.js';
import * as kingdom from './kingdom.js';
import * as settings from './settings.js';

export const SCREENS = { start, draft, battle, result, end, kingdom, settings };
