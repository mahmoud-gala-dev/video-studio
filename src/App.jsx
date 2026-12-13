import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LangCtx } from './lib/i18n';
import * as OR from './lib/openrouter';
import * as P from './lib/prompts';
import * as store from './lib/storage';
import * as idb from './lib/idb';
import { Icon, Btn, Badge, Spinner } from './ui';
import Settings from './Settings';
import Brief from './steps/Brief';
import Reference from './steps/Reference';
import Script from './steps/Script';
import PromptStep from './steps/Prompt';
import Storyboard from './steps/Storyboard';
import Export from './steps/Export';

const STAGES = ['brief', 'reference', 'script', 'prompt', 'storyboard', 'export'];

export default function App() {
  const [settings, setSettings] = useState(() => store.loadSettings());
  const [projects, setProjects] = useState(() => {
    const list = store.loadProjects();
    return list;
  });
  const [activeId, setActiveId] = useState(() => store.loadActiveId());
  const [stage, setStage] = useState('brief');
  const [models, setModels] = useState([]);
  const [imgModels, setImgModels] = useState([]);
  const [modelsMeta, setModelsMeta] = useState({ loading: true, error: '', ts: 0 });
  const [job, setJob] = useState(null);
  const [toast, setToast] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [frames, setFrames] = useState({});
  const [uploads, setUploads] = useState({ images: [], videos: [], audios: [] });
  const [keyState, setKeyState] = useState({ loading: false, data: null, error: '' });
  const [imgBusy, setImgBusy] = useState(null);
  const abortRef = useRef(null);
  const toastTimer = useRef(null);
  const bootRef = useRef(false);

  const lang = settings.lang || 'ar';
  const t = useCallback((ar, en) => (lang === 'ar' ? ar : en), [lang]);

  /* ------------------------------------------------------------ projects */
  const project = useMemo(() => {
    const found = projects.find((p) => p.id === activeId);
    return found || projects[0] || null;
  }, [projects, activeId]);

  const update = useCallback(
    (patch) => {
      if (!project) return;
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== project.id) return p;
          const next = typeof patch === 'function' ? patch(p) : { ...p, ...patch };
          return { ...next, updatedAt: Date.now() };
        })
      );
    },
    [project]
  );

  const patchProject = useCallback(
    (key, value) => {
      update((p) => ({ ...p, [key]: value }));
    },
    [update]
  );

  /* --------------------------------------------------------------- boot */
  useEffect(() => {
    if (bootRef.current) return;
    bootRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const langParam = params.get('lang');
    const themeParam = params.get('theme');
    if (langParam === 'ar' || langParam === 'en') setSettings((s) => ({ ...s, lang: langParam }));
    if (themeParam === 'dark' || themeParam === 'light') setSettings((s) => ({ ...s, theme: themeParam }));
    const settingsParam = params.get('settings');
    if (settingsParam) setSettingsOpen({ tab: settingsParam });
    const hashStage = window.location.hash.replace('#', '').split('&')[0];
    if (STAGES.includes(hashStage)) setStage(hashStage);
    const wantDemo = params.get('demo') === '1';
    if (wantDemo) {
      const demo = store.demoProject();
      setProjects((prev) => {
        const without = prev.filter((p) => p.id !== 'prj_demo');
        return [demo, ...without];
      });
      setActiveId('prj_demo');
      if (!STAGES.includes(hashStage)) setStage('storyboard');
      return;
    }
    if (projects.length === 0) {
      const fresh = store.emptyProject(lang === 'ar' ? 'مشروع جديد' : 'New project');
      setProjects([fresh]);
      setActiveId(fresh.id);
    } else if (!activeId) {
      setActiveId(projects[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* -------------------------------------------------------------- routing */
  useEffect(() => {
    const onHash = () => {
      const next = window.location.hash.replace('#', '').split('&')[0];
      if (STAGES.includes(next)) setStage(next);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  /* --------------------------------------------------------- persistence */
  useEffect(() => {
    store.saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!projects.length) return;
    const id = setTimeout(() => store.saveProjects(projects), 250);
    return () => clearTimeout(id);
  }, [projects]);

  useEffect(() => {
    if (activeId) store.saveActiveId(activeId);
  }, [activeId]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dataset.theme = settings.theme || 'dark';
  }, [lang, settings.theme]);

  useEffect(() => {
    if (!project) return;
    let alive = true;
    idb.getProjectFrames(project.id).then((map) => {
      if (alive) setFrames(map);
    });
    return () => {
      alive = false;
    };
  }, [project && project.id]);

  /* ------------------------------------------------------------- models */
  const loadModels = useCallback(
    async (force = false) => {
      setModelsMeta((m) => ({ ...m, loading: true, error: '' }));
      try {
        const [res, imgRes] = await Promise.all([
          OR.fetchModels({ force }),
          OR.fetchImageModels({ force }).catch(() => ({ data: [], ts: 0 })),
        ]);
        const infos = (res.data || []).map(OR.modelInfo);
        setModels(infos);
        setImgModels((imgRes.data || []).map(OR.modelInfo));
        setModelsMeta({
          loading: false,
          error: res.staleError || '',
          ts: res.ts,
          cached: !!res.cached,
          count: infos.length,
        });
      } catch (e) {
        setModelsMeta({ loading: false, error: OR.errorText(e, lang), ts: 0 });
      }
    },
    [lang]
  );

  useEffect(() => {
    loadModels(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const modelsById = useMemo(() => {
    const map = new Map();
    models.forEach((m) => map.set(m.id, m));
    return map;
  }, [models]);

  const textModels = useMemo(() => {
    const list = models.filter((m) => m.textOut);
    return settings.freeOnly ? list.filter((m) => m.free) : list;
  }, [models, settings.freeOnly]);

  const videoModels = useMemo(() => {
    const list = models.filter((m) => m.textOut && m.hasVideo);
    return settings.freeOnly ? list.filter((m) => m.free) : list;
  }, [models, settings.freeOnly]);

  const imageModelsList = useMemo(() => {
    const list = imgModels.length ? imgModels : models.filter((m) => m.imageOut);
    return list;
  }, [imgModels, models]);

  /* auto-pick a default model per role when the user has not chosen one */
  useEffect(() => {
    if (!models.length) return;
    const pick = (list, prefer = []) => {
      const scored = [...list].sort((a, b) => {
        const p = (m) => (prefer.some((k) => m.id.includes(k)) ? 1 : 0);
        if (p(b) !== p(a)) return p(b) - p(a);
        if (a.free !== b.free) return a.free ? -1 : 1;
        if (a.ctx !== b.ctx) return b.ctx - a.ctx;
        return 0;
      });
      return scored[0] ? scored[0].id : '';
    };
    const next = { ...settings.models };
    let changed = false;
    const textPool = models.filter((m) => m.textOut && (!settings.freeOnly || m.free));
    if (!next.script && textPool.length) {
      next.script = pick(textPool);
      changed = true;
    }
    if (!next.prompt && textPool.length) {
      next.prompt = next.script || pick(textPool);
      changed = true;
    }
    if (!next.storyboard && textPool.length) {
      next.storyboard = next.script || pick(textPool);
      changed = true;
    }
    const videoPool = models.filter((m) => m.textOut && m.hasVideo && (!settings.freeOnly || m.free));
    if (!next.analysis && videoPool.length) {
      next.analysis = pick(videoPool);
      changed = true;
    }
    if (changed) setSettings((s) => ({ ...s, models: { ...s.models, ...next } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [models.length, settings.freeOnly]);

  /* --------------------------------------------------------------- key */
  const checkKey = useCallback(async () => {
    if (!settings.apiKey) {
      setKeyState({ loading: false, data: null, error: '' });
      return;
    }
    setKeyState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const data = await OR.keyInfo(settings.apiKey);
      setKeyState({ loading: false, data, error: '' });
    } catch (e) {
      setKeyState({ loading: false, data: null, error: OR.errorText(e, lang) });
    }
  }, [settings.apiKey, lang]);

  useEffect(() => {
    if (settings.apiKey) checkKey();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.apiKey]);

  /* -------------------------------------------------------------- toast */
  const showToast = useCallback((message, tone = 'ok') => {
    setToast({ message, tone, id: Date.now() });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4600);
  }, []);

  /* --------------------------------------------------------- generation */
  const resolveChain = useCallback(
    (role) => {
      const primary = settings.models[role];
      const chain = [primary, ...(settings.fallbacks || [])].filter(Boolean);
      const unique = [];
      chain.forEach((id) => {
        if (id && !unique.includes(id)) unique.push(id);
      });
      return unique;
    },
    [settings.models, settings.fallbacks]
  );

  const stop = useCallback(() => {
    if (abortRef.current) abortRef.current.abort();
    setJob(null);
  }, []);

  const runJson = useCallback(
    async ({ kind, role, label, messages, multimodal, normalize, apply, jsonMode }) => {
      if (!settings.apiKey) {
        showToast(t('ضيف مفتاح OpenRouter الأول من الإعدادات.', 'Add your OpenRouter key in Settings first.'), 'warn');
        setSettingsOpen({ tab: 'key' });
        return;
      }
      const chain = resolveChain(role);
      if (!chain.length) {
        showToast(t('اختار نموذج لهذه الخطوة من الإعدادات.', 'Pick a model for this step in Settings.'), 'warn');
        setSettingsOpen({ tab: 'models' });
        return;
      }
      abortRef.current = new AbortController();
      const signal = abortRef.current.signal;
      setJob({ kind, status: 'running', label, model: chain[0], text: '', startedAt: Date.now() });
      try {
        const out = await OR.runChain(
          chain,
          async (model) => {
            const info = modelsById.get(model) || null;
            setJob((j) => ({ ...j, model, status: 'running' }));
            if (multimodal && settings.videoTransport === 'responses' && (multimodal.videos.length || multimodal.audios.length)) {
              const r = await OR.responses({
                key: settings.apiKey,
                model,
                input: OR.responsesInput(multimodal),
                temperature: settings.temperature,
                maxTokens: settings.maxTokens,
                signal,
              });
              setJob((j) => ({ ...j, text: r.text }));
              return { text: r.text, provider: 'responses', model };
            }
            const fn = settings.stream ? OR.chatStream : OR.chat;
            const r = await fn({
              key: settings.apiKey,
              model,
              messages,
              temperature: settings.temperature,
              maxTokens: settings.maxTokens,
              jsonMode: jsonMode !== false && !!(info && info.jsonMode),
              info,
              signal,
              onDelta: settings.stream
                ? (piece, full) => setJob((j) => (j ? { ...j, text: full } : j))
                : undefined,
            });
            return { text: r.text, provider: r.provider, model };
          },
          {
            onAttempt: (model, i) => {
              if (i > 0) setJob((j) => (j ? { ...j, text: '', model, attempt: i + 1 } : j));
            },
          }
        );
        const parsed = OR.extractJson(out.text);
        if (!parsed) {
          throw new OR.ORError(
            t(
              'ردّ النموذج لم يكن JSON صالحًا. جرّب نموذجًا أقوى أو أعد المحاولة.',
              'The model reply was not valid JSON. Try a stronger model or retry.'
            ),
            { status: 0, retryable: false }
          );
        }
        const data = normalize(parsed);
        apply(data, out);
        setJob({ kind, status: 'done', label, model: out.model, text: '', startedAt: Date.now() });
        showToast(t('تم التوليد ✔', 'Generated ✔'), 'ok');
        setTimeout(() => setJob((j) => (j && j.status === 'done' ? null : j)), 1400);
      } catch (e) {
        if (e && e.name === 'AbortError') {
          setJob(null);
          return;
        }
        setJob((j) => ({
          ...(j || {}),
          kind,
          label,
          status: 'error',
          error: OR.errorText(e, lang),
          attempts: e.attempts || [],
          text: '',
        }));
      }
    },
    [settings, resolveChain, modelsById, showToast, t, lang]
  );

  /* ---------------------------------------------------------- step calls */
  const goStage = useCallback(
    (next) => {
      setStage(next);
      update((p) => ({ ...p, stage: next }));
      setSidebarOpen(false);
      if (window.location.hash.replace('#', '') !== next) {
        try {
          history.replaceState(null, '', `#${next}`);
        } catch (e) {
          window.location.hash = next;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [update]
  );

  const generateScript = useCallback(
    (instruction) => {
      const messages = P.scriptMessages(project.brief, { analysis: project.reference && project.reference.analysis, instruction });
      runJson({
        kind: 'script',
        role: 'script',
        label: t('كتابة السكربت', 'Writing the script'),
        messages,
        normalize: P.normalizeScript,
        apply: (data) => {
          update({ script: data });
          goStage('script');
        },
      });
    },
    [project, runJson, update, goStage, t]
  );

  const generatePrompt = useCallback(
    (instruction) => {
      if (!project.script) {
        showToast(t('اعمل السكربت الأول.', 'Generate the script first.'), 'warn');
        return;
      }
      const messages = P.promptMessages(project.brief, project.script, {
        analysis: project.reference && project.reference.analysis,
        instruction,
      });
      runJson({
        kind: 'prompt',
        role: 'prompt',
        label: t('بناء البرومبت الاحترافي', 'Building the pro prompt'),
        messages,
        normalize: (raw) => P.normalizePromptPack(raw, project.script),
        apply: (data) => {
          update({ prompt: data });
          goStage('prompt');
        },
      });
    },
    [project, runJson, update, goStage, t, showToast]
  );

  const generateStoryboard = useCallback(
    (instruction) => {
      if (!project.script) {
        showToast(t('اعمل السكربت الأول.', 'Generate the script first.'), 'warn');
        return;
      }
      const messages = P.storyboardMessages(project.brief, project.script, project.prompt, {
        analysis: project.reference && project.reference.analysis,
        instruction,
      });
      runJson({
        kind: 'storyboard',
        role: 'storyboard',
        label: t('رسم الستوري بورد', 'Drawing the storyboard'),
        messages,
        normalize: (raw) => P.normalizeStoryboard(raw, project.prompt),
        apply: (data) => {
          update({ storyboard: data });
          goStage('storyboard');
        },
      });
    },
    [project, runJson, update, goStage, t, showToast]
  );

  const analyzeReference = useCallback(
    (instruction) => {
      const refs = project.reference || {};
      const urls = String(refs.imageUrls || '')
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter((s) => /^https?:\/\//.test(s));
      const images = [...urls, ...uploads.images.map((u) => u.dataUrl)];
      const videos = [refs.videoUrl, ...uploads.videos.map((u) => u.dataUrl)].filter((v) => v && /^(https?:\/\/|data:)/.test(v));
      const audios = [
        ...(refs.audioUrl && /^https?:\/\//.test(refs.audioUrl) ? [{ url: refs.audioUrl }] : []),
        ...uploads.audios.map((u) => ({ data: u.base64, format: u.format })),
      ];
      if (!images.length && !videos.length && !audios.length) {
        showToast(t('حط لينك فيديو أو صورة أو ارفع ملف الأول.', 'Add a video link, an image, or upload a file first.'), 'warn');
        return;
      }
      const { system, text } = P.analysisMessages(project.brief, refs, instruction);
      const messages = [
        { role: 'system', content: system },
        {
          role: 'user',
          content: [
            { type: 'text', text },
            ...images.map((url) => ({ type: 'image_url', image_url: { url } })),
            ...videos.map((url) => ({ type: 'video_url', video_url: { url } })),
            ...audios.map((a) =>
              a.url
                ? { type: 'input_audio', input_audio: { data: a.url, format: 'url' } }
                : { type: 'input_audio', input_audio: { data: a.data, format: a.format } }
            ),
          ],
        },
      ];
      runJson({
        kind: 'analysis',
        role: 'analysis',
        label: t('تحليل المرجع', 'Analysing the reference'),
        messages,
        multimodal: {
          text,
          images,
          videos,
          audios: audios.filter((a) => a.data),
        },
        normalize: P.normalizeAnalysis,
        apply: (data, out) => {
          update((p) => ({
            ...p,
            reference: { ...p.reference, analysis: data, analyzedAt: Date.now(), model: out.model },
          }));
        },
      });
    },
    [project, uploads, runJson, update, t, showToast]
  );

  const revise = useCallback(
    (kind, current, instruction) => {
      if (!instruction || !instruction.trim()) return;
      const messages = P.reviseMessages(kind, current, instruction, project.brief);
      const normalizers = {
        script: P.normalizeScript,
        prompt: (raw) => P.normalizePromptPack(raw, project.script),
        storyboard: (raw) => P.normalizeStoryboard(raw, project.prompt),
        analysis: P.normalizeAnalysis,
      };
      const roles = { script: 'script', prompt: 'prompt', storyboard: 'storyboard', analysis: 'analysis' };
      runJson({
        kind,
        role: roles[kind],
        label: t('تعديل بالتعليمات', 'Revising with your instruction'),
        messages,
        normalize: normalizers[kind],
        apply: (data) => {
          if (kind === 'analysis') update((p) => ({ ...p, reference: { ...p.reference, analysis: data } }));
          else if (kind === 'prompt') update({ prompt: data });
          else update({ [kind]: data });
        },
      });
    },
    [project, runJson, update, t]
  );

  /* ------------------------------------------------------------- images */
  const imageModelId = settings.models.image || (imageModelsList[0] ? imageModelsList[0].id : '');

  const genKeyframe = useCallback(
    async (shotIndex, silent) => {
      if (!settings.apiKey) {
        showToast(t('ضيف مفتاح OpenRouter الأول.', 'Add your OpenRouter key first.'), 'warn');
        setSettingsOpen({ tab: 'key' });
        return;
      }
      if (!project || !project.storyboard || !project.storyboard.shots[shotIndex]) return;
      if (!imageModelId) {
        showToast(t('اختار نموذج صور من الإعدادات.', 'Pick an image model in Settings.'), 'warn');
        setSettingsOpen({ tab: 'models' });
        return;
      }
      const shot = project.storyboard.shots[shotIndex];
      const prompt = shot.keyframe_prompt || P.fallbackKeyframePrompt(shot, project.prompt, project.brief);
      const key = `i${shotIndex}`;
      setImgBusy(key);
      try {
        const { dataUrl } = await OR.generateImage({
          key: settings.apiKey,
          model: imageModelId,
          prompt,
          aspectRatio: project.brief.aspect || '16:9',
        });
        const small = await idb.shrinkDataUrl(dataUrl, 1280, 0.82);
        const ok = await idb.putFrame(project.id, key, small);
        setFrames((f) => ({ ...f, [key]: small }));
        if (!ok && !silent) showToast(t('تم التوليد لكن التخزين المحلي ممتلئ.', 'Generated, but local storage is full.'), 'warn');
        if (!silent) showToast(t('تم توليد الكادر ✔', 'Keyframe generated ✔'), 'ok');
        return small;
      } catch (e) {
        if (!silent) showToast(OR.errorText(e, lang), 'err');
        throw e;
      } finally {
        setImgBusy(null);
      }
    },
    [settings.apiKey, project, imageModelId, showToast, t, lang]
  );

  const genAllKeyframes = useCallback(async () => {
    if (!project || !project.storyboard) return;
    const shots = project.storyboard.shots || [];
    for (let i = 0; i < shots.length; i += 1) {
      if (frames[`i${i}`]) continue;
      try {
        // eslint-disable-next-line no-await-in-loop
        await genKeyframe(i, true);
      } catch (e) {
        showToast(OR.errorText(e, lang), 'err');
        break;
      }
    }
    showToast(t('خلصنا كل الكادرات ✔', 'All keyframes done ✔'), 'ok');
  }, [project, frames, genKeyframe, showToast, t, lang]);

  /* --------------------------------------------------------- project ops */
  const newProject = useCallback(() => {
    const fresh = store.emptyProject(t('مشروع جديد', 'New project'));
    setProjects((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setStage('brief');
    setFrames({});
  }, [t]);

  const duplicateProject = useCallback(() => {
    if (!project) return;
    const copy = JSON.parse(JSON.stringify(project));
    copy.id = store.uid('prj');
    copy.name = `${project.name} ${t('(نسخة)', '(copy)')}`;
    copy.createdAt = Date.now();
    copy.updatedAt = Date.now();
    delete copy.demo;
    setProjects((prev) => [copy, ...prev]);
    setActiveId(copy.id);
    showToast(t('تم نسخ المشروع', 'Project duplicated'), 'ok');
  }, [project, t, showToast]);

  const deleteProject = useCallback(
    (id) => {
      const target = projects.find((p) => p.id === id);
      if (!target) return;
      const ok = window.confirm(
        t(`تحذف مشروع "${target.name}"؟ مفيش رجوع.`, `Delete "${target.name}"? This cannot be undone.`)
      );
      if (!ok) return;
      idb.deleteProjectFrames(id);
      setProjects((prev) => {
        const next = prev.filter((p) => p.id !== id);
        if (next.length === 0) {
          const fresh = store.emptyProject(t('مشروع جديد', 'New project'));
          setActiveId(fresh.id);
          setStage('brief');
          return [fresh];
        }
        if (id === activeId) setActiveId(next[0].id);
        return next;
      });
      showToast(t('تم الحذف', 'Deleted'), 'ok');
    },
    [projects, activeId, t, showToast]
  );

  const importProject = useCallback(
    (file) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result));
          const incoming = Array.isArray(data) ? data : [data];
          const cleaned = incoming
            .filter((p) => p && p.brief)
            .map((p) => ({ ...p, id: store.uid('prj'), name: p.name || t('مشروع مستورد', 'Imported project') }));
          if (!cleaned.length) throw new Error('bad file');
          setProjects((prev) => [...cleaned, ...prev]);
          setActiveId(cleaned[0].id);
          setStage(cleaned[0].stage || 'brief');
          showToast(t('تم استيراد المشروع ✔', 'Project imported ✔'), 'ok');
        } catch (e) {
          showToast(t('الملف مش مشروع صالح.', 'That file is not a valid project.'), 'err');
        }
      };
      reader.readAsText(file);
    },
    [t, showToast]
  );

  /* ------------------------------------------------------------- render */
  const hasKey = !!settings.apiKey;
  const keyRemaining =
    keyState.data && keyState.data.free_model_daily_requests
      ? keyState.data.free_model_daily_requests
      : null;

  const stageDone = {
    brief: !!project && !!project.brief.idea,
    reference: !!(project && project.reference && project.reference.analysis),
    script: !!(project && project.script),
    prompt: !!(project && project.prompt),
    storyboard: !!(project && project.storyboard),
    export: false,
  };

  const stageLabels = {
    brief: t('الفكرة والبريف', 'Idea & brief'),
    reference: t('تحليل مرجع', 'Reference'),
    script: t('السكربت', 'Script'),
    prompt: t('البرومبت', 'Pro prompt'),
    storyboard: t('الستوري بورد', 'Storyboard'),
    export: t('التصدير', 'Export'),
  };

  if (!project) return null;

  const stepsNav = STAGES.map((s, i) => (
    <button
      key={s}
      type="button"
      className={`step-btn ${stage === s ? 'is-active' : ''} ${stageDone[s] ? 'is-done' : ''}`}
      onClick={() => goStage(s)}
    >
      <span className="step-num">{stageDone[s] && stage !== s ? '✓' : i + 1}</span>
      <span className="step-label">{stageLabels[s]}</span>
    </button>
  ));

  const settingsTab = settingsOpen && settingsOpen.tab;

  return (
    <LangCtx.Provider value={{ lang, t, setLang: (l) => setSettings((s) => ({ ...s, lang: l })) }}>
      <div className="app">
        <aside className={`sidebar ${sidebarOpen ? 'is-open' : ''}`}>
          <div className="brand">
            <div className="brand-mark">
              <Icon.film size={20} />
            </div>
            <div className="brand-text">
              <span className="brand-title">{t('استوديو الفيديو', 'Video Studio')}</span>
              <span className="brand-sub">script · prompt · board</span>
            </div>
          </div>

          <div className="project-switch">
            <select
              className="select"
              value={project.id}
              onChange={(e) => {
                const id = e.target.value;
                const p = projects.find((x) => x.id === id);
                setActiveId(id);
                setStage((p && p.stage) || 'brief');
                setFrames({});
              }}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name || t('بدون اسم', 'Untitled')}
                </option>
              ))}
            </select>
            <Btn size="sm" variant="ghost" icon={<Icon.plus size={16} />} onClick={newProject} title={t('مشروع جديد', 'New project')} />
          </div>

          <nav className="steps">{stepsNav}</nav>

          <div className="sidebar-foot">
            <button type="button" className="key-chip" onClick={() => setSettingsOpen({ tab: 'key' })}>
              <span className={`dot ${hasKey ? (keyState.error ? 'bad' : 'ok') : 'warn'}`} />
              <span className="grow" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {hasKey
                  ? keyRemaining
                    ? t(`فاضي ${keyRemaining.remaining}/${keyRemaining.limit} طلب مجاني`, `${keyRemaining.remaining}/${keyRemaining.limit} free left`)
                    : t('المفتاح متسجل', 'Key saved')
                  : t('ضيف مفتاح OpenRouter', 'Add OpenRouter key')}
              </span>
              <Icon.key size={14} />
            </button>
            <Btn variant="ghost" size="sm" icon={<Icon.settings size={15} />} onClick={() => setSettingsOpen({ tab: 'models' })} className="btn-block">
              {t('الإعدادات والنماذج', 'Settings & models')}
            </Btn>
          </div>
        </aside>

        {sidebarOpen ? <div className="scrim" onClick={() => setSidebarOpen(false)} /> : null}

        <main className="main">
          <header className="topbar">
            <Btn
              size="sm"
              variant="ghost"
              icon={<Icon.menu size={17} />}
              onClick={() => setSidebarOpen((v) => !v)}
              className="no-print menu-btn"
            />
            <div className="topbar-title">
              <input
                className="project-name-input"
                value={project.name}
                onChange={(e) => patchProject('name', e.target.value)}
                aria-label={t('اسم المشروع', 'Project name')}
              />
              <span className="topbar-meta">
                {stageLabels[stage]} · {project.brief.duration || 30}s · {project.brief.aspect || '9:16'} ·{' '}
                {t('يُحفظ تلقائيًا', 'autosaved')}
              </span>
            </div>
            <div className="row gap-6 no-print">
              <Btn
                size="sm"
                variant="ghost"
                onClick={() => setSettings((s) => ({ ...s, lang: lang === 'ar' ? 'en' : 'ar' }))}
                title={t('اللغة', 'Language')}
              >
                {lang === 'ar' ? 'EN' : 'ع'}
              </Btn>
              <Btn
                size="sm"
                variant="ghost"
                icon={settings.theme === 'light' ? <Icon.moon size={16} /> : <Icon.sun size={16} />}
                onClick={() => setSettings((s) => ({ ...s, theme: s.theme === 'light' ? 'dark' : 'light' }))}
                title={t('الوضع', 'Theme')}
              />
            </div>
          </header>

          {job ? (
            <div className="content no-print" style={{ paddingBottom: 0 }}>
              <div className={`jobbox ${job.status}`}>
                <div className="jobbox-head">
                  {job.status === 'running' ? <Spinner /> : job.status === 'error' ? <Icon.alert size={15} /> : <Icon.check size={15} />}
                  <span className="grow">
                    {job.status === 'running'
                      ? `${job.label}…`
                      : job.status === 'error'
                      ? t('فشل التوليد', 'Generation failed')
                      : t('تم', 'Done')}
                    {job.model ? <span className="mono tiny muted"> · {job.model}</span> : null}
                  </span>
                  {job.status === 'running' ? (
                    <Btn size="sm" variant="ghost" icon={<Icon.stop size={14} />} onClick={stop}>
                      {t('إيقاف', 'Stop')}
                    </Btn>
                  ) : (
                    <Btn size="sm" variant="ghost" icon={<Icon.x size={14} />} onClick={() => setJob(null)} />
                  )}
                </div>
                {job.status === 'error' ? (
                  <div className="small" style={{ color: 'var(--danger)', lineHeight: 1.7 }}>
                    {job.error}
                    {job.attempts && job.attempts.length > 1 ? (
                      <div className="hint mt-8">
                        {job.attempts.map((a, i) => (
                          <div key={i}>
                            <span className="mono">{a.model}</span>: {a.status || ''} {a.message}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
                {job.status === 'running' && job.text ? <div className="stream">{job.text.slice(-4000)}</div> : null}
              </div>
            </div>
          ) : null}

          <div className="content">
            {stage === 'brief' ? (
              <Brief
                project={project}
                update={update}
                onGenerate={generateScript}
                goStage={goStage}
                hasKey={hasKey}
                openSettings={setSettingsOpen}
                modelsMeta={modelsMeta}
              />
            ) : null}
            {stage === 'reference' ? (
              <Reference
                project={project}
                update={update}
                uploads={uploads}
                setUploads={setUploads}
                onAnalyze={analyzeReference}
                onRevise={(instr) => revise('analysis', project.reference && project.reference.analysis, instr)}
                goStage={goStage}
                videoModels={videoModels}
                running={!!job && job.status === 'running' && job.kind === 'analysis'}
              />
            ) : null}
            {stage === 'script' ? (
              <Script
                project={project}
                update={update}
                onGenerate={generateScript}
                onRevise={(instr) => revise('script', project.script, instr)}
                goStage={goStage}
                running={!!job && job.status === 'running' && (job.kind === 'script' || (job.kind === 'script' && job.revise))}
              />
            ) : null}
            {stage === 'prompt' ? (
              <PromptStep
                project={project}
                update={update}
                onGenerate={generatePrompt}
                onRevise={(instr) => revise('prompt', project.prompt, instr)}
                goStage={goStage}
                running={!!job && job.status === 'running' && job.kind === 'prompt'}
              />
            ) : null}
            {stage === 'storyboard' ? (
              <Storyboard
                project={project}
                update={update}
                onGenerate={generateStoryboard}
                onRevise={(instr) => revise('storyboard', project.storyboard, instr)}
                goStage={goStage}
                running={!!job && job.status === 'running' && job.kind === 'storyboard'}
                frames={frames}
                genKeyframe={genKeyframe}
                genAllKeyframes={genAllKeyframes}
                imgBusy={imgBusy}
                imageModelId={imageModelId}
                openSettings={setSettingsOpen}
              />
            ) : null}
            {stage === 'export' ? (
              <Export project={project} frames={frames} goStage={goStage} duplicateProject={duplicateProject} deleteProject={deleteProject} importProject={importProject} newProject={newProject} />
            ) : null}
          </div>

          <div className="mobile-bar no-print">{stepsNav}</div>
        </main>

        {settingsOpen ? (
          <Settings
            settings={settings}
            setSettings={setSettings}
            tab={settingsTab}
            setTab={(tab) => setSettingsOpen({ tab })}
            onClose={() => setSettingsOpen(null)}
            models={models}
            textModels={textModels}
            videoModels={videoModels}
            imageModels={imageModelsList}
            modelsMeta={modelsMeta}
            reloadModels={() => loadModels(true)}
            keyState={keyState}
            checkKey={checkKey}
            projects={projects}
            setProjects={setProjects}
            setActiveId={setActiveId}
            showToast={showToast}
          />
        ) : null}

        {toast ? (
          <div className="toast-wrap">
            <div className={`toast ${toast.tone}`}>
              {toast.tone === 'err' ? <Icon.alert size={16} /> : toast.tone === 'warn' ? <Icon.alert size={16} /> : <Icon.check size={16} />}
              <span>{toast.message}</span>
            </div>
          </div>
        ) : null}
      </div>
    </LangCtx.Provider>
  );
}
