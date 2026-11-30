"use client";

import { useEffect, useId, useRef } from "react";

type ModalProps = {
  title: string;
  description?: string;
  children: React.ReactNode;
  dismissable?: boolean;
  onClose?: () => void;
};

export function Modal({
  title,
  description,
  children,
  dismissable = true,
  onClose,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && dismissable) onCloseRef.current?.();
    }

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [dismissable]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6">
      {dismissable ? (
        <button
          type="button"
          aria-label="Fechar"
          className="absolute inset-0 bg-black/75"
          onClick={() => onClose?.()}
        />
      ) : (
        <div className="absolute inset-0 bg-black/75" />
      )}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="relative z-10 max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-line bg-card p-5 shadow-2xl sm:p-6"
      >
        <h2 id={titleId} className="text-lg font-semibold tracking-tight text-ink">
          {title}
        </h2>
        {description ? (
          <p id={descriptionId} className="mt-2 text-sm leading-6 text-muted">
            {description}
          </p>
        ) : null}
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}
