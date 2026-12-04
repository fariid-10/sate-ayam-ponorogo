"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  labelledBy?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export default function Modal({
  open,
  onClose,
  labelledBy,
  maxWidthClass = "max-w-md",
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className={`p-0 rounded-xl border border-neutral-200 bg-white shadow-xl w-full ${maxWidthClass} m-auto`}
    >
      {children}
    </dialog>
  );
}
