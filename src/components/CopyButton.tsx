import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  onCopied?: () => void;
}

export function CopyButton({
  text,
  label = 'คัดลอกข้อความ',
  copiedLabel = 'คัดลอกแล้ว',
  variant = 'secondary',
  disabled = false,
  onCopied,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text.trim() || disabled) return;
    let success = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '0';
      textarea.style.left = '0';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      try {
        success = document.execCommand('copy');
      } catch {
        success = false;
      }
      document.body.removeChild(textarea);
    }

    if (success) {
      setCopied(true);
      onCopied?.();
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const baseClass =
    'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9D3B4F] disabled:opacity-45 disabled:cursor-not-allowed';

  const styleClass =
    variant === 'primary'
      ? 'bg-[#9D3B4F] text-white hover:bg-[#832F40]'
      : 'bg-white text-[#1C1917] border border-[#E7E2DC] hover:bg-[#F3F0EC]';

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={disabled || !text.trim()}
      className={`${baseClass} ${styleClass}`}
      aria-label={label}
    >
      {copied ? <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
