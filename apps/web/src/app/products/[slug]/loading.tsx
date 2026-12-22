export default function ProductDetailLoading() {
  return (
    <div className="animate-pulse bg-ivory py-8 sm:py-12 lg:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 h-3 w-56 rounded bg-stone-linen" />
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="aspect-[4/4.4] border border-stone-border bg-stone-linen" />
          </div>
          <div className="flex flex-col justify-center space-y-4 lg:col-span-6">
            <div className="h-3 w-40 rounded bg-stone-linen" />
            <div className="h-12 w-3/4 rounded bg-stone-linen" />
            <div className="h-10 w-48 rounded bg-stone-linen" />
            <div className="h-24 w-full rounded bg-stone-linen" />
            <div className="grid grid-cols-2 gap-3 pt-4">
              <div className="h-12 bg-stone-linen" />
              <div className="h-12 bg-stone-linen" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
