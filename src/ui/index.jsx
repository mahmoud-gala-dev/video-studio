import React, { useEffect, useMemo, useRef, useState } from 'react';

/* ------------------------------------------------------------------ icons */
const S = ({ children, size = 18, ...p }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...p}
  >
    {children}
  </svg>
);

export const Icon = {
  film: (p) => (
    <S {...p}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" />
    </S>
  ),
  spark: (p) => (
    <S {...p}>
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
      <path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z" />
    </S>
  ),
  wand: (p) => (
    <S {...p}>
      <path d="M15 4V2M15 10V8M11.5 6.5h-2M20.5 6.5h-2M18 3.5l1.5-1.5M12 9.5L9.5 12M4 20l9-9" />
      <path d="M3 21l3-3" />
    </S>
  ),
  copy: (p) => (
    <S {...p}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 5.5A2.5 2.5 0 0012.5 3H6a2 2 0 00-2 2v8.5A2.5 2.5 0 006.5 16" />
    </S>
  ),
  check: (p) => (
    <S {...p}>
      <path d="M20 6L9 17l-5-5" />
    </S>
  ),
  trash: (p) => (
    <S {...p}>
      <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
    </S>
  ),
  plus: (p) => (
    <S {...p}>
      <path d="M12 5v14M5 12h14" />
    </S>
  ),
  settings: (p) => (
    <S {...p}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-2.9 1.2 2 2 0 11-4 0 1.7 1.7 0 00-2.9-1.2l-.1.1a2 2 0 11-2.8-2.8l.1-.1A1.7 1.7 0 003 15a2 2 0 110-4 1.7 1.7 0 001.2-2.9l-.1-.1a2 2 0 112.8-2.8l.1.1A1.7 1.7 0 0010 4.6a2 2 0 114 0A1.7 1.7 0 0016.9 5.8l.1-.1a2 2 0 112.8 2.8l-.1.1A1.7 1.7 0 0021 11a2 2 0 110 4z" />
    </S>
  ),
  sun: (p) => (
    <S {...p}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </S>
  ),
  moon: (p) => (
    <S {...p}>
      <path d="M21 12.8A8.5 8.5 0 1111.2 3a6.5 6.5 0 009.8 9.8z" />
    </S>
  ),
  download: (p) => (
    <S {...p}>
      <path d="M12 3v12M7 11l5 5 5-5M4 20h16" />
    </S>
  ),
  print: (p) => (
    <S {...p}>
      <path d="M6 9V3h12v6M6 18H4v-6h16v6h-2" />
      <rect x="6" y="14" width="12" height="7" rx="1" />
    </S>
  ),
  refresh: (p) => (
    <S {...p}>
      <path d="M21 12a9 9 0 11-3-6.7M21 3v6h-6" />
    </S>
  ),
  up: (p) => (
    <S {...p}>
      <path d="M12 19V5M6 11l6-6 6 6" />
    </S>
  ),
  down: (p) => (
    <S {...p}>
      <path d="M12 5v14M6 13l6 6 6-6" />
    </S>
  ),
  image: (p) => (
    <S {...p}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="M21 16l-5-5-6 6" />
    </S>
  ),
  video: (p) => (
    <S {...p}>
      <rect x="2" y="6" width="14" height="12" rx="2.5" />
      <path d="M16 10l6-3v10l-6-3z" />
    </S>
  ),
  x: (p) => (
    <S {...p}>
      <path d="M18 6L6 18M6 6l12 12" />
    </S>
  ),
  key: (p) => (
    <S {...p}>
      <circle cx="8" cy="15" r="4" />
      <path d="M10.8 12.2L20 3M17 6l2 2M15 8l2 2" />
    </S>
  ),
  alert: (p) => (
    <S {...p}>
      <path d="M12 3l9 16H3z" />
      <path d="M12 9v5M12 17h.01" />
    </S>
  ),
  stop: (p) => (
    <S {...p}>
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </S>
  ),
  list: (p) => (
    <S {...p}>
      <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </S>
  ),
  pen: (p) => (
    <S {...p}>
      <path d="M4 20h4l10-10-4-4L4 16v4z" />
      <path d="M14 6l4 4" />
    </S>
  ),
  folder: (p) => (
    <S {...p}>
      <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
    </S>
  ),
  menu: (p) => (
    <S {...p}>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </S>
  ),
  external: (p) => (
    <S {...p}>
      <path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2h4" />
    </S>
  ),
  bolt: (p) => (
    <S {...p}>
      <path d="M13 2L4 14h6l-1 8 9-12h-6z" />
    </S>
  ),
};

/* ---------------------------------------------------------------- buttons */
export function Btn({ variant = 'default', size, icon, children, className = '', ...props }) {
  const cls = [
    'btn',
    variant === 'primary' ? 'btn-primary' : '',
    variant === 'ghost' ? 'btn-ghost' : '',
    variant === 'danger' ? 'btn-danger' : '',
    size === 'sm' ? 'btn-sm' : '',
    !children ? 'btn-icon' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button type="button" className={cls} {...props}>
      {icon || null}
      {children}
    </button>
  );
}

export function Field({ label, hint, children, className = '', full }) {
  return (
    <div className={`field ${className} ${full ? 'full' : ''}`}>
      {label ? <label>{label}</label> : null}
      {children}
      {hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

export function Select({ value, onChange, options, ...rest }) {
  return (
    <select className="select" value={value || ''} onChange={(e) => onChange(e.target.value)} {...rest}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Badge({ tone, children, title }) {
  return (
    <span className={`badge ${tone || ''}`} title={title}>
      {children}
    </span>
  );
}

export function CopyBtn({ text, label, copiedLabel, size = 'sm', variant = 'ghost' }) {
  const [done, setDone] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    const value = typeof text === 'function' ? text() : text || '';
    try {
      await navigator.clipboard.writeText(value);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch (err) {
        /* ignore */
      }
      document.body.removeChild(ta);
    }
    setDone(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1600);
  };
  return (
    <Btn size={size} variant={variant} icon={done ? <Icon.check size={15} /> : <Icon.copy size={15} />} onClick={copy}>
      {done ? copiedLabel || label : label}
    </Btn>
  );
}

export function Modal({ title, subtitle, onClose, children, footer, width }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={width ? { width: `min(${width}px, 100%)` } : undefined} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div className="grow">
            <h3 style={{ fontSize: 17 }}>{title}</h3>
            {subtitle ? <div className="hint">{subtitle}</div> : null}
          </div>
          <Btn size="sm" variant="ghost" icon={<Icon.x size={16} />} onClick={onClose} aria-label="close" />
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

export function Collapse({ title, children, defaultOpen = false, right }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
      <button
        type="button"
        className="row between"
        onClick={() => setOpen((v) => !v)}
        style={{
          width: '100%',
          padding: '11px 14px',
          background: 'transparent',
          border: 0,
          color: 'var(--text)',
          cursor: 'pointer',
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        <span className="row gap-8 items-center">
          {open ? <Icon.up size={14} /> : <Icon.down size={14} />}
          {title}
        </span>
        {right}
      </button>
      {open ? <div style={{ padding: '0 14px 14px' }}>{children}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------ model picker */
export function ModelPicker({ value, onChange, models, placeholder, emptyText, renderMeta }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const boxRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const selected = useMemo(() => models.find((m) => m.id === value), [models, value]);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = needle
      ? models.filter((m) => m.id.toLowerCase().includes(needle) || m.name.toLowerCase().includes(needle))
      : models;
    return list.slice(0, 120);
  }, [models, q]);

  return (
    <div className="picker" ref={boxRef}>
      <button type="button" className="picker-input" onClick={() => setOpen((v) => !v)}>
        <Icon.bolt size={14} />
        <span className="grow" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selected ? selected.name : value || placeholder}
        </span>
        {selected ? (
          <Badge tone={selected.free ? 'free' : 'paid'}>{selected.free ? 'FREE' : renderMeta ? renderMeta(selected) : ''}</Badge>
        ) : null}
      </button>
      {open ? (
        <div className="picker-list">
          <input
            className="input"
            style={{ marginBottom: 6 }}
            autoFocus
            placeholder="search…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {filtered.length === 0 ? (
            <div className="hint" style={{ padding: 10 }}>
              {emptyText}
            </div>
          ) : null}
          {filtered.map((m) => (
            <button
              type="button"
              key={m.id}
              className={`picker-item ${m.id === value ? 'is-on' : ''}`}
              onClick={() => {
                onChange(m.id);
                setOpen(false);
                setQ('');
              }}
            >
              <span className="grow" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {m.name}
                <br />
                <small>{m.id}</small>
              </span>
              {m.free ? <Badge tone="free">FREE</Badge> : <small>{renderMeta ? renderMeta(m) : ''}</small>}
              {m.hasVideo ? <Badge tone="video">VID</Badge> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function Spinner({ size = 15 }) {
  return <span className="spinner" style={{ width: size, height: size }} />;
}

export function Empty({ icon, title, children }) {
  return (
    <div className="panel panel-quiet center" style={{ padding: '34px 20px' }}>
      <div style={{ color: 'var(--muted)', display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
        {icon || <Icon.film size={26} />}
      </div>
      <h3 style={{ fontSize: 16, marginBottom: 6 }}>{title}</h3>
      <div className="hint" style={{ maxWidth: 460, margin: '0 auto' }}>
        {children}
      </div>
    </div>
  );
}
