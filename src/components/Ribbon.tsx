export function Ribbon({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-2 font-head text-xl font-bold">
      <span className="rounded-full border-[3px] border-ink bg-accent px-3 py-0.5 text-base">
        {String(n).padStart(2, "0")}
      </span>
      <span className="rounded-full border-[3px] border-ink bg-surface px-4 py-0.5">
        {children}
      </span>
    </h2>
  );
}
