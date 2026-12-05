import { useEffect } from 'react';
import { createPortal } from 'react-dom';

const LoadingOverlay = ({ visible, message }) => {
  useEffect(() => {
    if (!visible) return;
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [visible]);

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!visible}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity duration-200 motion-reduce:transition-none ${
        visible ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible'
      }`}
    >
      <div className="inline-flex items-center gap-3 rounded-xl px-4 py-3 w-auto max-w-[calc(100%-2rem)] bg-[#000000]/90 shadow-xl">
        <div
          aria-hidden="true"
          className="h-5 w-5 shrink-0 box-border rounded-full border-2 border-white/25 border-t-white animate-spin motion-reduce:animate-none"
        />
        <p className="text-sm text-white whitespace-nowrap">{visible ? message : ''}</p>
      </div>
    </div>,
    document.body
  );
};

export default LoadingOverlay;
