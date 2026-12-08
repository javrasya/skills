// Exercise the shared answer UI against local files, as the visual skills open them.
// Run with CHROME=/path/to/chrome node check-drafts.mjs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const chrome = process.env.CHROME || 'google-chrome';
const dir = mkdtempSync(join(tmpdir(), 'grill-drafts-'));
const page = join(dir, 'index.html');
const oldQuestion = 'Which layout?';
const newQuestion = 'When should it retry?';

// steps runs after the answer UI loads, with pick() and type() acting as the user; the button is clicked last.
function open(round, num, question, steps = '') {
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><title>Test, round ${round}</title>
<section class="q" id="q1">
  <p class="qline"><span class="qnum">${num}</span> <span class="qtitle">Review</span>: ${question}</p>
</section>
<script src="grill.js"></script>
<script>
  // Every clipboard write, through the copy-event fallback, and where focus was when it happened.
  const writes = [];
  Object.defineProperty(navigator, 'clipboard', { value: undefined });
  document.execCommand = () => {
    const data = new DataTransfer();
    document.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, cancelable: true }));
    writes.push(data.getData('text/plain'));
    return true;
  };
  const note = document.querySelector('.note-in');
  const pick = (v) => [...document.querySelectorAll('.yn button')].find((b) => b.firstChild.textContent === v).click();
  const type = (v) => { note.focus(); note.value = v; note.dispatchEvent(new Event('input')); };
  ${steps}
  const focused = document.activeElement === note;
  const auto = writes.slice();
  document.querySelector('.copyall').click();
  const output = document.createElement('output');
  output.textContent = JSON.stringify({ note: note.value, choice: document.querySelector('.yn .chosen')?.firstChild.textContent ?? '', copied: writes.at(-1) ?? '', auto, focused });
  document.body.append(output);
</script>`);
  const dom = execFileSync(chrome, [
    '--headless', '--no-first-run', '--disable-background-networking',
    `--user-data-dir=${join(dir, 'profile')}`, '--dump-dom', pathToFileURL(page).href,
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 15000 });
  const output = dom.match(/<output>(.*?)<\/output>/s)?.[1];
  assert.ok(output, 'Chrome did not render the answer UI');
  try {
    return JSON.parse(output);
  } catch (error) {
    throw new Error('Chrome returned an invalid answer snapshot', { cause: error });
  }
}

try {
  copyFileSync(new URL('../assets/grill.js', import.meta.url), join(dir, 'grill.js'));
  const answer = "pick('Yes'); type('Use tabs');";
  const yes = 'Q1 - Review: Yes', filledText = 'Q1 - Review: Yes\nUse tabs';
  const filled = { note: 'Use tabs', choice: 'Yes', copied: filledText, auto: [yes, filledText], focused: true };
  const restored = { note: 'Use tabs', choice: 'Yes', copied: filledText, auto: [], focused: false };
  const blank = { note: '', choice: '', copied: '', auto: [], focused: false };
  const cases = [
    ['each change copies the answers, keeping focus in the note', open(1, 'Q1', oldQuestion, answer), filled],
    ['reload restores the draft without copying it', open(1, 'Q1', oldQuestion), restored],
    ['changed question starts blank even if the card ID is reused', open(2, 'Q2', newQuestion), blank],
    ['next round starts blank even for the same Q number and wording', open(2, 'Q1', oldQuestion), blank],
    ['changed wording starts blank even if the round title and Q number are reused', open(1, 'Q1', newQuestion), blank],
    ['an unchanged block is not copied again, and an empty one never',
      open(3, 'Q1', oldQuestion, "type('a'); type('a '); type(''); type('a'); pick('No'); pick('No');"),
      { note: 'a', choice: '', copied: 'Q1 - Review:\na', auto: ['Q1 - Review:\na', 'Q1 - Review: No\na', 'Q1 - Review:\na'], focused: true }],
  ];
  for (const [name, actual, expected] of cases) {
    console.log(`${JSON.stringify(actual) === JSON.stringify(expected) ? 'PASS' : 'FAIL'}: ${name}`);
  }
  for (const [name, actual, expected] of cases) assert.deepEqual(actual, expected, name);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
