export function RichTextRenderer({
  html,
  className = '',
  inline = false,
}: {
  html?: string | null;
  className?: string;
  inline?: boolean;
}) {
  if (!html) return null;

  // Lightweight fallback if old markdown string is ever passed
  const looksLikeHtml = /<\/?[a-z][\s\S]*>/i.test(html);
  const rendered = looksLikeHtml
    ? html
    : html
        .replace(/\n\n+/g, '</p><p>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>');

  if (inline) {
    return (
      <span
        className={`rich-text-inline ${className}`}
        dangerouslySetInnerHTML={{ __html: rendered }}
      />
    );
  }

  return (
    <div
      className={`rich-text-content ${className}`}
      dangerouslySetInnerHTML={{ __html: rendered }}
    />
  );
}
