"use client";

import { LMS } from "@/constants/labels.vi";

export default function LmsError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section
      role="alert"
      className="sticker space-y-3 p-6"
    >
      <h1 className="font-head text-2xl font-bold">{LMS.errorTitle}</h1>
      <p>{LMS.errorBody}</p>
      {error.digest && <p className="font-mono text-sm">{error.digest}</p>}
      <button
        type="button"
        className="pill bg-primary"
        onClick={reset}
      >
        {LMS.errorRetry}
      </button>
    </section>
  );
}
