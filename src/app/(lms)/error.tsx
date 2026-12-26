"use client";

import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { LMS } from "@/constants/labels.vi";

export default function LmsError({ error, reset }: { error: Error; reset: () => void }) {
  const { reset: clearFailedQueries } = useQueryErrorResetBoundary();
  return (
    <section
      role="alert"
      className="sticker space-y-3 p-6"
    >
      <h1 className="font-head text-2xl font-bold">{LMS.errorTitle}</h1>
      <p>{LMS.errorBody}</p>
      <p className="break-words font-mono text-sm">{error.message}</p>
      <button
        type="button"
        className="pill bg-primary"
        onClick={() => {
          clearFailedQueries();
          reset();
        }}
      >
        {LMS.errorRetry}
      </button>
    </section>
  );
}
