export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderDocument({ title, description, url, indexable, jsonLd, author, body }) {
  const embedded = JSON.stringify(jsonLd).replaceAll('<', '\\u003c');
  const authorTags = author
    ? `  <meta name="author" content="${escapeHtml(author.name)}">\n  <link rel="author" href="${escapeHtml(author.url)}">\n`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="${indexable ? 'index,follow' : 'noindex,follow'}">
  <link rel="canonical" href="${escapeHtml(url)}">
${authorTags}  <title>${escapeHtml(title)}</title>
  <script type="application/ld+json">${embedded}</script>
  <style>
    :root { color-scheme: light dark; font-family: ui-sans-serif, system-ui, sans-serif; }
    body { margin: 0; background: #f4f4ef; color: #17201c; }
    main { max-width: 52rem; margin: 0 auto; padding: clamp(2rem, 7vw, 6rem) 1.25rem; }
    h1 { font-size: clamp(2.4rem, 7vw, 5rem); letter-spacing: -.05em; margin: .2em 0; }
    h2 { margin-top: 2.5rem; }
    a { color: #075b4b; }
    .eyebrow { text-transform: uppercase; letter-spacing: .12em; font-size: .78rem; font-weight: 700; }
    .summary { font-size: 1.2rem; line-height: 1.6; max-width: 46rem; }
    article { border-top: 1px solid #b7beb9; padding: 1rem 0; }
    footer { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid #b7beb9; font-size: .9rem; }
    @media (prefers-color-scheme: dark) { body { background: #111714; color: #e9eee9; } a { color: #7ddcc7; } }
  </style>
</head>
<body>
  <main>
${body}
  </main>
</body>
</html>
`;
}
