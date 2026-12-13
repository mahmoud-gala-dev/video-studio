import React, { useRef } from 'react';
import { Icon, Btn, Badge, CopyBtn } from '../ui';
import { useT } from '../lib/i18n';
import { packageMarkdown, srtFromScript, shotCsv } from '../lib/prompts';

function download(filename, text, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const slug = (s) =>
  String(s || 'video')
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'video';

function ExportCard({ icon, title, hint, children }) {
  return (
    <div className="export-card">
      <div className="row gap-12 items-start">
        <div className="export-icon">{icon}</div>
        <div className="grow" style={{ minWidth: 0 }}>
          <strong style={{ fontSize: 14 }}>{title}</strong>
          <div className="hint">{hint}</div>
        </div>
      </div>
      <div className="row gap-6 wrap">{children}</div>
    </div>
  );
}

export default function Export({ project, frames, goStage, duplicateProject, deleteProject, importProject, newProject }) {
  const { t, lang } = useT();
  const fileRef = useRef(null);
  const md = packageMarkdown(project, lang);
  const srt = project.script ? srtFromScript(project.script) : '';
  const csv = shotCsv(project);
  const base = slug(project.script && project.script.title ? project.script.title : project.name);

  const shots = (project.storyboard && project.storyboard.shots) || [];
  const frameCount = shots.filter((_, i) => frames[`i${i}`]).length;

  const exportJson = (withFrames) => {
    const data = { ...project };
    if (withFrames) {
      data._frames = {};
      shots.forEach((s, i) => {
        if (frames[`i${i}`]) data._frames[`i${i}`] = frames[`i${i}`];
      });
    }
    download(`${base}.json`, JSON.stringify(data, null, 2), 'application/json');
  };

  const ready = [
    [t('بريف', 'Brief'), !!(project.brief && project.brief.idea)],
    [t('سكربت', 'Script'), !!project.script],
    [t('برومبت', 'Prompt'), !!project.prompt],
    [t('ستوري بورد', 'Storyboard'), !!project.storyboard],
    [t('كادرات', 'Keyframes'), frameCount > 0],
  ];

  return (
    <div className="stack">
      <div className="section-head">
        <div className="grow">
          <h1>{t('٦ · التصدير', '6 · Export')}</h1>
          <div className="section-sub">
            {t(
              'خد الحزمة كاملة: سكربت، برومبتات، ستوري بورد، ملف ترجمة، وقائمة لقطات. كل حاجة على جهازك.',
              'Take the whole package: script, prompts, storyboard, subtitles and a shot list. All on your device.'
            )}
          </div>
        </div>
        <Badge tone="accent">{project.name}</Badge>
      </div>

      <div className="card card-pad">
        <div className="row gap-12 wrap">
          {ready.map(([label, ok]) => (
            <span key={label} className="row gap-6 items-center small">
              <span className={`dot ${ok ? 'ok' : ''}`} />
              {label}
            </span>
          ))}
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
        <ExportCard
          icon={<Icon.pen size={20} />}
          title={t('الحزمة الكاملة (Markdown)', 'Full package (Markdown)')}
          hint={t('سكربت + برومبت + ستوري بورد في ملف واحد يتحط في Notion أو أي محرر.', 'Script, prompt and storyboard in one file for Notion or any editor.')}
        >
          <CopyBtn text={md} label={t('انسخ', 'Copy')} copiedLabel={t('اتنسخ', 'Copied')} />
          <Btn size="sm" variant="primary" icon={<Icon.download size={14} />} onClick={() => download(`${base}.md`, md, 'text/markdown;charset=utf-8')}>
            .md
          </Btn>
        </ExportCard>

        <ExportCard
          icon={<Icon.folder size={20} />}
          title={t('المشروع (JSON)', 'Project (JSON)')}
          hint={t('يفتح تاني على أي جهاز من الاستيراد.', 'Re-import it on any device.')}
        >
          <Btn size="sm" icon={<Icon.download size={14} />} onClick={() => exportJson(false)}>
            JSON
          </Btn>
          <Btn size="sm" variant="ghost" onClick={() => exportJson(true)} disabled={!frameCount}>
            + {t('كادرات', 'frames')}
          </Btn>
        </ExportCard>

        <ExportCard
          icon={<Icon.list size={20} />}
          title={t('ترجمة SRT', 'Subtitles (SRT)')}
          hint={t('جاهز لـ CapCut أو Premiere، مبني على توقيتات التعليق.', 'Ready for CapCut or Premiere, built from the voice-over timings.')}
        >
          <CopyBtn text={srt} label={t('انسخ', 'Copy')} copiedLabel={t('اتنسخ', 'Copied')} />
          <Btn size="sm" icon={<Icon.download size={14} />} onClick={() => download(`${base}.srt`, srt)} disabled={!srt}>
            .srt
          </Btn>
        </ExportCard>

        <ExportCard
          icon={<Icon.video size={20} />}
          title={t('قائمة اللقطات (CSV)', 'Shot list (CSV)')}
          hint={t('لجدول إنتاج أو Google Sheets.', 'For a production sheet or Google Sheets.')}
        >
          <Btn size="sm" icon={<Icon.download size={14} />} onClick={() => download(`${base}-shots.csv`, csv, 'text/csv;charset=utf-8')} disabled={!shots.length}>
            .csv
          </Btn>
        </ExportCard>

        <ExportCard
          icon={<Icon.print size={20} />}
          title={t('طباعة الستوري بورد', 'Print the storyboard')}
          hint={t('اطبع أو احفظ PDF من نافذة الطباعة (الستوري بورد بس).', 'Print or save as PDF from the print dialog (storyboard only).')}
        >
          <Btn size="sm" icon={<Icon.print size={14} />} onClick={() => window.print()} disabled={!shots.length}>
            PDF
          </Btn>
        </ExportCard>
      </div>

      <div className="card card-pad stack">
        <h2 style={{ fontSize: 16 }}>{t('إدارة المشاريع', 'Project management')}</h2>
        <div className="row gap-8 wrap">
          <Btn size="sm" icon={<Icon.plus size={14} />} onClick={newProject}>
            {t('مشروع جديد', 'New project')}
          </Btn>
          <Btn size="sm" icon={<Icon.copy size={14} />} onClick={duplicateProject}>
            {t('نسخة', 'Duplicate')}
          </Btn>
          <Btn size="sm" icon={<Icon.download size={14} />} onClick={() => fileRef.current && fileRef.current.click()}>
            {t('استيراد', 'Import')}
          </Btn>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => e.target.files && e.target.files[0] && importProject(e.target.files[0])}
          />
          <Btn size="sm" variant="danger" icon={<Icon.trash size={14} />} onClick={() => deleteProject(project.id)} className="row-end">
            {t('حذف المشروع', 'Delete project')}
          </Btn>
        </div>
        <div className="hint">
          {t(
            'المشاريع بتتخزن في المتصفح. نزّل JSON قبل أي مسح للكاش أو تغيير جهاز.',
            'Projects live in this browser. Download the JSON before clearing cache or changing device.'
          )}
        </div>
      </div>

      <div className="row between wrap gap-8">
        <Btn variant="ghost" onClick={() => goStage('storyboard')}>
          {t('رجوع', 'Back')}
        </Btn>
        <Btn variant="ghost" icon={<Icon.spark size={16} />} onClick={() => goStage('brief')}>
          {t('فيديو جديد من نفس الفكرة', 'New video from the same idea')}
        </Btn>
      </div>
    </div>
  );
}
