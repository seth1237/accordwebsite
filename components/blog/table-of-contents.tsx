export function TableOfContents({ headings }: { headings: { id: string; text: string }[] }) {
  if (headings.length < 2) return null
  return (
    <nav className="blog-toc" aria-label="Table of contents">
      <p>On this page</p>
      <ol>
        {headings.map((heading) => (
          <li key={heading.id}>
            <a href={`#${heading.id}`}>{heading.text}</a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
