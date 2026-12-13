// End-to-end UI test without a real API key: stub OpenRouter in the page, drive the real app
// through script -> prompt -> storyboard, and assert the rendered result.
// Requires a Chrome with --remote-debugging-port and the built app served on PORT.

const PORT = process.env.PORT || 4173;
const CDP = process.env.CDP || 'http://127.0.0.1:9222';
const BASE = `http://localhost:${PORT}/`;

const scriptJson = {
  title: 'E2E_TITLE',
  logline: 'a test logline',
  hook: { text: 'a test hook', why: 'because' },
  format: 'vertical',
  audience_fit: 'testers',
  scenes: [
    { no: 1, duration: 4, vo: 'line one', on_screen: 'A', action: 'a hand lifts a cup', shot_type: 'close-up', camera: 'push-in', sfx: 'steam', transition: 'cut' },
    { no: 2, duration: 5, vo: 'line two', on_screen: 'B', action: 'sunlight on marble', shot_type: 'macro', camera: 'static', sfx: 'birds', transition: 'match cut' },
  ],
  cta: 'buy now',
  notes: 'keep it warm',
};

const promptJson = {
  master_prompt: 'E2E_MASTER a warm kitchen at dawn',
  negative: 'text, watermark',
  spec: { subject: 'a cup', setting: 'kitchen', camera: 'push-in', lens: '50mm', lighting: 'window', grade: 'warm', style: 'photoreal', motion: 'low', audio: 'steam', aspect: '9:16', duration: '30' },
  shots: [
    { no: 1, duration: 4, prompt: 'E2E_SHOT_ONE hand lifts cup', camera: 'push-in', lighting: 'soft', transition: 'cut' },
    { no: 2, duration: 5, prompt: 'E2E_SHOT_TWO marble in sun', camera: 'static', lighting: 'hard', transition: 'match cut' },
  ],
  notes: 'veo likes prose',
};

const boardJson = {
  style_bible: 'E2E_BIBLE warm 35mm grain',
  palette: ['#111111', '#d9a05b'],
  shots: [
    { no: 1, duration: 4, framing: 'close-up', move: 'push-in', action: 'hand lifts cup', dialogue: 'line one', sfx: 'steam', transition: 'cut', keyframe_prompt: 'E2E_KF_ONE a hand lifting a ceramic cup, no text, no watermark, no logo, 9:16' },
    { no: 2, duration: 5, framing: 'macro', move: 'static', action: 'marble in sun', dialogue: 'line two', sfx: 'birds', transition: 'match cut', keyframe_prompt: 'E2E_KF_TWO marble in sunlight, no text, no watermark, no logo, 9:16' },
  ],
  notes: 'match the cup',
};

const stubSource = `
(() => {
  const replies = ${JSON.stringify([scriptJson, promptJson, boardJson])};
  window.__calls = 0;
  const realFetch = window.fetch.bind(window);
  window.fetch = async (url, opts) => {
    const u = String(url);
    if (u.includes('/chat/completions')) {
      const body = JSON.parse((opts && opts.body) || '{}');
      const i = Math.min(window.__calls++, replies.length - 1);
      const text = JSON.stringify(replies[i]);
      const parts = text.match(/[\\s\\S]{1,50}/g) || [text];
      const sse = parts
        .map((p) => 'data: ' + JSON.stringify({ model: body.model, provider: 'stub', choices: [{ delta: { content: p } }] }) + '\\n\\n')
        .join('') + 'data: [DONE]\\n\\n';
      return new Response(sse, { status: 200, headers: { 'content-type': 'text/event-stream' } });
    }
    if (u.includes('/api/v1/key')) {
      return new Response(JSON.stringify({ data: { label: 'stub', is_free_tier: true, usage_monthly: 0, free_model_daily_requests: { used: 1, limit: 50, remaining: 49 } } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    return realFetch(url, opts);
  };
  const settings = {
    apiKey: 'sk-or-v1-stub',
    lang: 'ar',
    theme: 'dark',
    freeOnly: false,
    stream: true,
    temperature: 0.8,
    maxTokens: 4000,
    videoTransport: 'responses',
    models: { script: 'stub/model', prompt: 'stub/model', storyboard: 'stub/model', analysis: 'stub/model', image: '' },
    fallbacks: [],
  };
  localStorage.setItem('vs.settings.v1', JSON.stringify(settings));
  localStorage.setItem(
    'vs.projects.v1',
    JSON.stringify([
      {
        id: 'prj_e2e',
        name: 'E2E project',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        brief: { idea: 'a test idea for the e2e run', platform: 'tiktok', duration: 30, aspect: '9:16', tone: 'cinematic', style: 'cinema', voLang: 'ar-eg', audience: '', music: '', notes: '' },
        reference: { videoUrl: '', imageUrls: '', audioUrl: '', note: '', analysis: null, raw: '', analyzedAt: 0 },
        script: null,
        prompt: null,
        promptTarget: 'veo3',
        storyboard: null,
        stage: 'brief',
        log: [],
      },
    ])
  );
  localStorage.setItem('vs.active.v1', 'prj_e2e');
})();
`;

async function getTarget() {
  for (let i = 0; i < 30; i += 1) {
    try {
      const res = await fetch(`${CDP}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page;
    } catch (e) {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('no chrome target');
}

class Session {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  send(method, params = {}) {
    this.id += 1;
    const id = this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`timeout ${method}`));
        }
      }, 30000);
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || 'eval error');
    return res.result && res.result.value;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(session, predicate, timeout = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    // eslint-disable-next-line no-await-in-loop
    const ok = await session.evaluate(predicate);
    if (ok) return true;
    // eslint-disable-next-line no-await-in-loop
    await sleep(250);
  }
  return false;
}

const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};

async function main() {
  const target = await getTarget();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve);
    ws.addEventListener('error', reject);
  });
  const s = new Session(ws);
  await s.send('Page.enable');
  await s.send('Runtime.enable');
  await s.send('Page.addScriptToEvaluateOnNewDocument', { source: stubSource });
  await s.send('Page.navigate', { url: BASE });
  await sleep(2500);

  const booted = await waitFor(s, "!!document.querySelector('.sidebar')");
  check('app boots with a project', booted);

  const startClicked = await s.evaluate(`
    (() => {
      const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').includes('ابدأ الاستوديو'));
      if (!b) return false;
      b.click();
      return true;
    })()
  `);
  check('brief: generate button is clickable', startClicked);

  const scriptShown = await waitFor(
    s,
    "!!document.querySelector('.title-lg') && document.querySelector('.title-lg').value === 'E2E_TITLE'"
  );
  check('script: generated title renders', scriptShown);
  const sceneShown = await s.evaluate(
    "[...document.querySelectorAll('textarea')].some((t) => t.value.includes('a hand lifts a cup'))"
  );
  check('script: scene action renders', sceneShown);

  const promptClicked = await s.evaluate(`
    (() => {
      const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').includes('التالي: البرومبت'));
      if (!b) return false;
      b.click();
      return true;
    })()
  `);
  check('script -> prompt navigation', promptClicked);
  await sleep(600);

  const buildClicked = await s.evaluate(`
    (() => {
      const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').includes('ابني البرومبت'));
      if (!b) return false;
      b.click();
      return true;
    })()
  `);
  check('prompt: build button is clickable', buildClicked);
  const masterShown = await waitFor(s, "document.body.innerText.includes('E2E_MASTER')");
  check('prompt: master prompt renders', masterShown);
  const formatted = await s.evaluate("document.body.innerText.includes('Negative prompt: text, watermark')");
  check('prompt: Veo-formatted shot includes the negative line', formatted);

  const boardClicked = await s.evaluate(`
    (() => {
      const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').includes('التالي: الستوري بورد'));
      if (!b) return false;
      b.click();
      return true;
    })()
  `);
  check('prompt -> storyboard navigation', boardClicked);
  await sleep(600);

  const drawClicked = await s.evaluate(`
    (() => {
      const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').includes('ارسم الستوري بورد'));
      if (!b) return false;
      b.click();
      return true;
    })()
  `);
  check('storyboard: build button is clickable', drawClicked);
  const boardShown = await waitFor(
    s,
    "[...document.querySelectorAll('textarea')].some((t) => t.value.includes('E2E_BIBLE'))"
  );
  check('storyboard: style bible renders', boardShown);
  const shots = await s.evaluate("document.querySelectorAll('.shot').length");
  const kf = await s.evaluate("document.body.innerHTML.includes('E2E_KF_ONE')");
  check('storyboard: keyframe prompts render', kf);
  check('storyboard: shot cards render', shots === 2, `found ${shots}`);

  const persisted = await waitFor(
    s,
    `(() => {
      const list = JSON.parse(localStorage.getItem('vs.projects.v1') || '[]');
      const p = list.find((x) => x.id === 'prj_e2e');
      return !!(p && p.script && p.prompt && p.storyboard && p.stage === 'storyboard');
    })()`,
    5000
  );
  check('persistence: project saved with all three stages', persisted);

  const errors = await s.evaluate("document.querySelectorAll('.jobbox.error').length");
  check('no error box left on screen', errors === 0);

  await s.send('Page.captureScreenshot', { format: 'png' }).then(async (r) => {
    const fs = await import('node:fs');
    fs.writeFileSync('/downloads/vs/e2e-storyboard.png', Buffer.from(r.data, 'base64'));
  });

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  try { ws.close(); } catch (e) {}
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
