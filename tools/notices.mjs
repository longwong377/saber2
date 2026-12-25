// Writes THIRD_PARTY_NOTICES from src/licences.js. Run it when something that is shipped changes.
import { writeFileSync } from 'node:fs'; import { notices } from '../src/licences.js';
writeFileSync(new URL('../THIRD_PARTY_NOTICES', import.meta.url), notices()); console.log('THIRD_PARTY_NOTICES');
