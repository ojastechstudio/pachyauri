export default function RootLoading() {
  return (
    <div className="animate-pulse bg-ivory">
      <div className="h-[68svh] bg-espresso/90 lg:h-[560px]" />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto h-8 w-52 rounded bg-stone-linen" />
        <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-3 border border-stone-border bg-white p-3">
              <div className="aspect-[4/4.2] bg-stone-linen" />
              <div className="h-4 w-3/4 rounded bg-stone-linen" />
              <div className="h-3 w-1/2 rounded bg-stone-linen" />
              <div className="h-8 w-full rounded bg-stone-linen" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
