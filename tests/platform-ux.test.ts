import assert from 'node:assert/strict';
import { PROGRAMMING_PATHS } from '../src/data/sampleCurriculum';

const expectedPathIds = ['scratch', 'python', 'javascript', 'html_css'];
assert.deepEqual(PROGRAMMING_PATHS.map((path) => path.id), expectedPathIds);
assert.ok(PROGRAMMING_PATHS.every((path) => path.resourceUrl.startsWith('https://')));

const pythonPath = PROGRAMMING_PATHS.find((path) => path.id === 'python');
assert.ok(pythonPath);
assert.match(pythonPath.sampleOutputEn, /^Hello!/);
assert.doesNotMatch(pythonPath.sampleOutputEn, /[\u0600-\u06FF]/);

console.log('Programming paths checks passed.');
