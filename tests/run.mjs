// Pure-logic tests for the studio: JSON extraction, normalisers, target formatting, exports.
import assert from 'node:assert/strict';
import { extractJson, modelInfo, formatPrice } from '../src/lib/openrouter.js';
import {
  normalizeScript,
  normalizePromptPack,
  normalizeStoryboard,
  normalizeAnalysis,
  formatShot,
  masterPromptText,
  srtFromScript,
  shotCsv,
  packageMarkdown,
  fallbackKeyframePrompt,
  TARGETS,
} from '../src/lib/prompts.js';
import { demoProject, emptyProject, DEFAULT_SETTINGS } from '../src/lib/storage.js';

let pass = 0;
const test = (name, fn) => {
  try {
    fn();
    pass += 1;
    console.log(`ok   ${name}`);
  } catch (e) {
    console.error(`FAIL ${name}`);
    console.error(e);
    process.exitCode = 1;
  }
};

test('extractJson: plain object', () => {
  assert.deepEqual(extractJson('{"a":1}'), { a: 1 });
});

test('extractJson: fenced json', () => {
  assert.deepEqual(extractJson('```json\n{"a": [1,2]}\n```'), { a: [1, 2] });
});

test('extractJson: prose around the object', () => {
  const t = 'Sure! Here is the script:\n{"title":"x","scenes":[{"no":1}]}\nHope it helps.';
  assert.equal(extractJson(t).title, 'x');
});

test('extractJson: braces inside strings', () => {
  const t = '{"a":"}{ not json }","b":2}';
  assert.deepEqual(extractJson(t), { a: '}{ not json }', b: 2 });
});

test('extractJson: trailing comma repair', () => {
  assert.deepEqual(extractJson('{"a":1,}'), { a: 1 });
});

test('extractJson: garbage returns null', () => {
  assert.equal(extractJson('no json here at all'), null);
  assert.equal(extractJson(''), null);
});

test('normalizeScript: retimes scenes and keeps numbers', () => {
  const s = normalizeScript({
    title: 'T',
    scenes: [
      { duration: '3', vo: 'one' },
      { duration: 4.5, vo: 'two' },
      { duration: 2, vo: 'three' },
    ],
  });
  assert.equal(s.scenes.length, 3);
  assert.deepEqual(s.scenes.map((x) => x.no), [1, 2, 3]);
  assert.deepEqual(s.scenes.map((x) => x.start), [0, 3, 7.5]);
});

test('normalizeScript: handles string hook and missing fields', () => {
  const s = normalizeScript({ hook: 'opening line' });
  assert.equal(s.hook.text, 'opening line');
  assert.deepEqual(s.scenes, []);
});

test('normalizePromptPack: fills shots from script when absent', () => {
  const script = normalizeScript({ scenes: [{ duration: 3, action: 'walk' }, { duration: 2, action: 'sit' }] });
  const p = normalizePromptPack({ master_prompt: 'M', spec: { aspect: '9:16' } }, script);
  assert.equal(p.shots.length, 2);
  assert.equal(p.shots[1].prompt, 'sit');
  assert.equal(p.spec.aspect, '9:16');
});

test('normalizeStoryboard: palette normalisation', () => {
  const b = normalizeStoryboard({ palette: ['0f0e0c', '#fff', 'not-a-colour'], shots: [{ framing: 'wide' }] });
  assert.deepEqual(b.palette, ['#0f0e0c', '#fff']);
  assert.equal(b.shots.length, 1);
});

test('normalizeAnalysis: arrays survive strings', () => {
  const a = normalizeAnalysis({ summary: 's', what_to_reuse: 'one thing' });
  assert.deepEqual(a.what_to_reuse, ['one thing']);
});

test('formatShot: every target yields text with the aspect ratio', () => {
  const pack = {
    master: 'Master look.',
    negative: 'text, watermark',
    spec: { aspect: '9:16', style: 'photoreal', lighting: 'soft window', grade: 'warm', lens: '50mm', camera: 'push-in', audio: 'steam' },
    shots: [],
  };
  const shot = { no: 1, duration: 4, prompt: 'A hand lifts a cup on marble', camera: 'push-in', lighting: 'soft', negative: 'text' };
  for (const t of TARGETS) {
    const out = formatShot(t.id, shot, pack, { aspect: '9:16' });
    assert.ok(out && out.length > 30, `${t.id} too short`);
    assert.ok(/9:16/.test(out), `${t.id} missing aspect`);
  }
});

test('formatShot: kling and veo include the negative prompt', () => {
  const pack = { negative: 'text, logo', spec: {}, shots: [] };
  const shot = { no: 1, duration: 4, prompt: 'x' };
  assert.match(formatShot('veo3', shot, pack, {}), /Negative prompt: text, logo/);
  assert.match(formatShot('kling', shot, pack, {}), /Negative prompt: text, logo/);
  assert.doesNotMatch(formatShot('runway4', shot, pack, {}), /Negative prompt/);
});

test('masterPromptText: includes grade and aspect', () => {
  const out = masterPromptText({ master: 'A quiet kitchen', spec: { grade: 'warm', aspect: '16:9' }, negative: 'text' }, { aspect: '16:9' }, 'generic');
  assert.match(out, /A quiet kitchen\./);
  assert.match(out, /16:9/);
});

test('fallbackKeyframePrompt: ends with the no-text guard', () => {
  const out = fallbackKeyframePrompt({ action: 'a cup', framing: 'macro' }, { spec: { lighting: 'sun' } }, { aspect: '9:16' });
  assert.match(out, /no text, no watermark, no logo/);
});

test('srtFromScript: cue numbering and timecodes', () => {
  const script = normalizeScript({
    scenes: [
      { duration: 3, vo: 'first line' },
      { duration: 2.5, vo: '' },
      { duration: 4, vo: 'second line' },
    ],
  });
  const srt = srtFromScript(script);
  assert.match(srt, /^1\n00:00:00,000 --> 00:00:03,000\nfirst line/);
  assert.match(srt, /2\n00:00:05,500 --> 00:00:09,500\nsecond line/);
});

test('shotCsv: quotes and escapes', () => {
  const csv = shotCsv({ storyboard: { shots: [{ no: 1, duration: 3, action: 'say "hi", then go' }] } });
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.match(lines[1], /"say ""hi"", then go"/);
});

test('packageMarkdown: has every section for the demo project', () => {
  const md = packageMarkdown(demoProject(), 'ar');
  assert.match(md, /## السكربت/);
  assert.match(md, /## البرومبت الاحترافي/);
  assert.match(md, /## الستوري بورد/);
  assert.match(md, /## تحليل المرجع/);
});

test('demo project: durations add up and shots exist', () => {
  const d = demoProject();
  const total = d.script.scenes.reduce((a, s) => a + s.duration, 0);
  assert.equal(total, d.brief.duration);
  assert.equal(d.storyboard.shots.length, d.script.scenes.length);
  d.storyboard.shots.forEach((s) => assert.ok(s.keyframe_prompt.length > 60));
});

test('empty project: has the keys the UI reads', () => {
  const p = emptyProject('x');
  ['brief', 'reference', 'script', 'prompt', 'storyboard', 'stage'].forEach((k) => assert.ok(k in p, k));
  assert.ok(p.brief.duration > 0);
});

test('modelInfo: free detection and capabilities', () => {
  const m = modelInfo({
    id: 'meta/muse-ember-1.1:free',
    name: 'Free model',
    context_length: 1000,
    pricing: { prompt: '0', completion: '0' },
    architecture: { input_modalities: ['text', 'image', 'video'], output_modalities: ['text'] },
    supported_parameters: ['response_format'],
  });
  assert.equal(m.free, true);
  assert.equal(m.hasVideo, true);
  assert.equal(m.jsonMode, true);
  assert.equal(formatPrice(m), 'free');
  const paid = modelInfo({ id: 'x/y', pricing: { prompt: '0.000002', completion: '0.000004' }, architecture: { input_modalities: ['text'], output_modalities: ['text'] } });
  assert.equal(paid.free, false);
  assert.equal(formatPrice(paid), '$2.0/M');
});

test('default settings: model slots exist', () => {
  ['script', 'prompt', 'storyboard', 'analysis', 'image'].forEach((k) => assert.ok(k in DEFAULT_SETTINGS.models, k));
});

console.log(`\n${pass} tests passed`);
