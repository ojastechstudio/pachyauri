import { Breadcrumbs } from './Breadcrumbs';
import { RichTextRenderer } from './RichTextRenderer';
import { fetchPageBySlug } from '@/lib/api';

export async function EditorialPage({
  slug,
  fallbackTitle,
}: {
  slug: string;
  fallbackTitle: string;
}) {
  const page = await fetchPageBySlug(slug);

  return (
    <article className="bg-ivory py-8 sm:py-12 lg:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: page?.title || fallbackTitle }]} />

        <div className="mt-6 text-center sm:mt-8">
          <h1 className="font-serif text-4xl font-normal text-espresso sm:text-5xl lg:text-6xl">
            {page?.title || fallbackTitle}
          </h1>
          {page?.subtitle ? (
            <p className="mx-auto mt-3 max-w-xl text-xs text-stone-muted sm:mt-4 sm:text-sm">
              {page.subtitle}
            </p>
          ) : null}
        </div>

        {page?.heroImageUrl ? (
          <div className="mt-10 overflow-hidden border border-stone-border bg-stone-linen">
            <img
              src={page.heroImageUrl}
              alt={page.title}
              className="aspect-[16/8] w-full object-cover"
            />
          </div>
        ) : null}

        <div className="mt-10 border-t border-stone-border pt-6">
          {page?.bodyMarkdown ? (
            <RichTextRenderer
              html={page.bodyMarkdown}
              className="text-sm text-espresso/85"
            />
          ) : (
            <p className="text-sm text-stone-muted">
              Content is managed via the Pachhyauri Admin Dashboard.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
