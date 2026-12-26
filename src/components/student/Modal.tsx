"use client";

import { X } from "lucide-react";
import { REWARDS } from "@/constants/labels.vi";

interface Props {
  label: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** Native dialog, open for as long as it is rendered. Closes on Esc, the button or a tap outside. */
export function Modal({ label, onClose, children }: Props) {
  return (
    <dialog
      ref={(dialog) => {
        if (dialog && !dialog.open) dialog.showModal();
      }}
      aria-label={label}
      className="modal"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative p-4 pt-6 md:p-6">
        <button
          type="button"
          aria-label={REWARDS.close}
          title={REWARDS.close}
          className="absolute right-2 top-2 grid size-11 place-items-center rounded-full hover:bg-stripe"
          onClick={onClose}
        >
          <X aria-hidden />
        </button>
        {children}
      </div>
    </dialog>
  );
}
