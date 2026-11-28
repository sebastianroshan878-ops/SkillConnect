import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Universal Responsive Modal Component
 * Features:
 *  - Rendered via React Portal directly into document.body (immune to parent stacking contexts, transforms, or overflow).
 *  - Safe Centering with `items-start` and `my-auto`: Prevents CSS flexbox overflow bug where tall modals clip into negative Y space.
 *  - Always pins the header and close button within visible viewport.
 *  - Smooth internal vertical scrolling for dialog contents.
 *  - Esc key & backdrop click support.
 */
const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = 'max-w-xl',
  showCloseButton = true
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  const modalContent = (
    <div className="fixed inset-0 z-[9999] overflow-y-auto overscroll-contain">
      {/* Soft Ambient Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 dark:bg-black/85 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Safe Top-Aligned Centering Container: Header is guaranteed to be 100% visible inside viewport */}
      <div className="flex min-h-full items-start justify-center p-3 sm:p-6 pt-6 sm:pt-10 pb-8 sm:pb-12 text-center pointer-events-none">
        {/* Modal Dialog Window */}
        <div
          className={`w-full ${maxWidth} max-h-[calc(100vh-4rem)] sm:max-h-[calc(100vh-5rem)] flex flex-col rounded-3xl bg-white dark:bg-[#111827] text-left shadow-2xl z-10 border border-slate-200/90 dark:border-[#1F2E45] relative overflow-hidden pointer-events-auto`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Subtle top ambient purple-blue accent bar */}
          <div className="h-1 w-full bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500 flex-shrink-0" />

          {/* Sticky Modal Header (Pinned - ALWAYS visible inside viewport) */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-[#1F2E45] flex-shrink-0 bg-white dark:bg-[#111827] z-20">
            <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight truncate pr-4">
              {title}
            </h3>
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-white rounded-full p-2 hover:bg-slate-100 dark:hover:bg-[#151F32] transition flex-shrink-0 cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Smooth Vertical Scroll Body */}
          <div className="p-6 overflow-y-auto overscroll-contain flex-1 text-slate-700 dark:text-slate-300">
            {children}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

export default Modal;
