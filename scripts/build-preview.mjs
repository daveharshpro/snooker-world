// Inlines design/tokens.css into the preview so it opens as one file.
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync('design/preview.src.html', 'utf8');
const tokens = readFileSync('design/tokens.css', 'utf8');
writeFileSync('design/design-system-preview.html', src.replace('/*TOKENS*/', tokens));
console.log('wrote design/design-system-preview.html');
