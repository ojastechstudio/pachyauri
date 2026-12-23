export default function JourneyLoading() {
  return (
    <div className="animate-pulse bg-ivory py-8 sm:py-12 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="h-3 w-36 rounded bg-stone-linen" />
        <div className="mt-4 border-b border-stone-border pb-6 sm:mt-6 sm:pb-8">
          <div className="h-10 w-64 rounded bg-stone-linen sm:h-12 sm:w-80" />
          <div className="mt-3 h-4 w-full max-w-xl rounded bg-stone-linen" />
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:grid-cols-3 md:grid-cols-5 md:gap-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-[4/4.2] border-[3px] border-white bg-stone-linen shadow" />
          ))}
        </div>
        <div className="mt-10 max-w-5xl space-y-3 border-t border-stone-border pt-8 sm:mt-14 sm:pt-10">
          <div className="h-6 w-2/3 rounded bg-stone-linen" />
          <div className="h-4 w-full rounded bg-stone-linen" />
          <div className="h-4 w-5/6 rounded bg-stone-linen" />
          <div className="h-4 w-4/5 rounded bg-stone-linen" />
        </div>
      </div>
    </div>
  );
}
