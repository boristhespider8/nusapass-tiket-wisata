export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#0D1418]">
      <div className="h-16 border-b border-[#E5E2DC] bg-white/80 dark:border-[#24323A] dark:bg-[#131C22]" />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-[#E5E2DC] dark:bg-[#1F2C34]" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-2xl border border-[#E5E2DC] bg-white dark:border-[#24323A] dark:bg-[#162026]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
