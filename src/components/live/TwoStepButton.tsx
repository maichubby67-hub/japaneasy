"use client";

import { useState } from "react";

interface Props {
  confirm: string;
  cancel: string;
  disabled?: boolean;
  className?: string;
  onConfirm: () => void;
  children: React.ReactNode;
}

/** For what cannot be taken back: the first tap asks, the second one does it. */
export function TwoStepButton({ confirm, cancel, disabled, className = "bg-surface", onConfirm, children }: Props) {
  const [isAsking, setIsAsking] = useState(false);
  if (!isAsking) {
    return (
      <button
        type="button"
        className={`pill ${className}`}
        disabled={disabled}
        onClick={() => setIsAsking(true)}
      >
        {children}
      </button>
    );
  }
  return (
    <>
      <button
        type="button"
        className="pill bg-primary"
        disabled={disabled}
        onClick={() => {
          setIsAsking(false);
          onConfirm();
        }}
      >
        {confirm}
      </button>
      <button
        type="button"
        className="pill bg-surface"
        onClick={() => setIsAsking(false)}
      >
        {cancel}
      </button>
    </>
  );
}
