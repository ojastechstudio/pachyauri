export default function JourneyLoading() {
  return (
    <div className="animate-pulse bg-ivory py-10 lg:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="h-3 w-36 rounded bg-stone-linen" />
        <div className="mx-auto mt-6 h-10 w-64 rounded bg-stone-linen" />
        <div className="mx-auto mt-8 grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-[4/4.3] border-2 border-white bg-stone-linen shadow" />
          ))}
        </div>
        <div className="mx-auto mt-10 max-w-3xl space-y-3 border-t border-stone-border pt-8">
          <div className="h-6 w-2/3 rounded bg-stone-linen" />
          <div className="h-4 w-full rounded bg-stone-linen" />
          <div className="h-4 w-5/6 rounded bg-stone-linen" />
          <div className="h-4 w-4/5 rounded bg-stone-linen" />
        </div>
      </div>
    </div>
  );
}
