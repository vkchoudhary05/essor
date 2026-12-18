import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

/** Copies text to the clipboard; falls back to a hidden textarea where the Clipboard API is blocked (older phones, http). */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the fallback */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Small "Copy" button for reference numbers. Shows "Copied" for two seconds.
 * `label` is read out by screen readers, e.g. "Copy reference number".
 */
export const CopyButton: React.FC<{ text: string; label?: string; className?: string; tone?: 'light' | 'dark' }> = ({
  text,
  label = 'Copy',
  className = '',
  tone = 'light'
}) => {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onClick = async () => {
    const ok = await copyText(text);
    setState(ok ? 'copied' : 'failed');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 2000);
  };

  const colors =
    tone === 'dark'
      ? { background: state === 'copied' ? '#2F8F3A' : 'rgba(255,255,255,0.14)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.3)' }
      : { background: state === 'copied' ? '#2F8F3A' : '#FFFFFF', color: state === 'copied' ? '#FFFFFF' : '#012B53', borderColor: state === 'copied' ? '#2F8F3A' : '#CBD5E1' };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}: ${text}`}
      className={`inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E7D25] ${className}`}
      style={colors}
    >
      {state === 'copied' ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
      {state === 'copied' ? 'Copied' : state === 'failed' ? 'Select & copy' : 'Copy'}
      <span className="sr-only" aria-live="polite">{state === 'copied' ? 'Copied to clipboard' : ''}</span>
    </button>
  );
};
