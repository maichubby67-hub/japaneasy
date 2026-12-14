"use client";

import dynamic from "next/dynamic";

// Client-only: the app reads today's local date, the URL hash and storage.
const App = dynamic(() => import("@/components/App"), { ssr: false });

export default function ClientApp() {
  return <App />;
}
