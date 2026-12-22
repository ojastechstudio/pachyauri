export default function CollectionsLoading() {
  return (
    <div className="animate-pulse bg-ivory py-8 sm:py-12 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="h-3 w-40 rounded bg-stone-linen" />
        <div className="mt-4 h-10 w-64 rounded bg-stone-linen" />
        <div className="mt-6 h-14 w-full border border-stone-border bg-white" />
        <div className="mt-5 flex gap-2 overflow-hidden">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-9 w-28 flex-shrink-0 bg-stone-linen" />
          ))}
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="space-y-3 border border-stone-border bg-white p-3">
              <div className="aspect-[4/4.1] bg-stone-linen" />
              <div className="h-4 w-2/3 rounded bg-stone-linen" />
              <div className="h-3 w-1/3 rounded bg-stone-linen" />
              <div className="h-8 w-full rounded bg-stone-linen" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
