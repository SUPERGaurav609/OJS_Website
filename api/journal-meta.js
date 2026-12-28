import fs from 'fs';
import path from 'path';

const JOURNAL_TITLE = 'Praxis Journal of Society, Behaviour and Institutional Studies';
const JOURNAL_ISSN = '2839-9226';

const escapeHtml = (str) => {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
};

const cleanNumber = (val, prefixRegex, fallback = '1') => {
  if (!val || val === '-') return fallback;
  const cleaned = String(val).replace(prefixRegex, '').trim();
  return cleaned || fallback;
};

const formatCitationDate = (journal) => {
  const dateSource = journal.publishDate || journal.createdAt || journal.updatedAt;
  if (dateSource) {
    const d = new Date(dateSource);
    if (!Number.isNaN(d.getTime())) {
      const year = journal.publicationYear ? String(journal.publicationYear).trim() : d.getUTCFullYear();
      const month = String(d.getUTCMonth() + 1).padStart(2, '0');
      const day = String(d.getUTCDate()).padStart(2, '0');
      return `${year}/${month}/${day}`;
    }
  }
  if (journal.publicationYear) {
    return String(journal.publicationYear).trim();
  }
  return '';
};

const buildPdfUrl = (mainFilePath, origin) => {
  if (!mainFilePath) return '';
  const normalized = String(mainFilePath).replace(/\\/g, '/').trim();
  const uploadsMatch = normalized.match(/\/?(uploads\/.*)$/i);
  if (uploadsMatch) {
    return `${origin}/${uploadsMatch[1]}`;
  }
  if (normalized.startsWith('http://') || normalized.startsWith('https://')) {
    return normalized;
  }
  return `${origin}/${normalized.replace(/^\/+/, '')}`;
};

const getBaseHtml = async (origin) => {
  const distIndexPath = path.join(process.cwd(), 'dist', 'index.html');
  if (fs.existsSync(distIndexPath)) {
    return fs.readFileSync(distIndexPath, 'utf-8');
  }

  try {
    const res = await fetch(`${origin}/index.html`);
    if (res.ok) {
      return await res.text();
    }
  } catch {
    // Fallback below if fetch fails
  }

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Praxis | ${JOURNAL_TITLE}</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`;
};

export default async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'www.praxis.org.in';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const origin = `${proto}://${host}`;
  const { id } = req.query;

  let html = await getBaseHtml(origin);

  if (id) {
    const apiBase = (process.env.VITE_API_URL || 'https://api.praxis.org.in/api').replace(/\/+$/, '');
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      const apiRes = await fetch(`${apiBase}/journals/public/${encodeURIComponent(id)}`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (apiRes.ok) {
        const journal = await apiRes.json();
        const authors = [];
        const primaryAuthor = journal.primaryAuthorName || journal.primaryAuthorId?.name;
        if (primaryAuthor && String(primaryAuthor).trim()) {
          authors.push(String(primaryAuthor).trim());
        }
        if (journal.coAuthors && String(journal.coAuthors).trim()) {
          String(journal.coAuthors)
            .split(/[,;]/)
            .map((a) => a.trim())
            .filter(Boolean)
            .forEach((a) => authors.push(a));
        }

        const pubDate = formatCitationDate(journal);
        const volume = cleanNumber(journal.volume, /^(vol(ume)?\.?\s*)/i, '1');
        const issue = cleanNumber(journal.issue, /^(iss(ue)?\.?\s*)/i, '1');
        const pdfUrl = buildPdfUrl(journal.mainFilePath, origin);
        const articleUrl = `${origin}/journals/${journal._id || id}`;
        const abstractSnippet = journal.abstract ? String(journal.abstract).replace(/\s+/g, ' ').trim().slice(0, 260) : '';

        const metaLines = [
          `<meta name="citation_journal_title" content="${escapeHtml(JOURNAL_TITLE)}" />`,
          `<meta name="citation_issn" content="${JOURNAL_ISSN}" />`,
          `<meta name="DC.Identifier.ISSN" content="${JOURNAL_ISSN}" />`,
          `<meta name="citation_title" content="${escapeHtml(journal.title || '')}" />`,
          `<meta name="DC.Title" content="${escapeHtml(journal.title || '')}" />`,
          ...authors.map((author) => `<meta name="citation_author" content="${escapeHtml(author)}" />`),
          ...authors.map((author) => `<meta name="DC.Creator" content="${escapeHtml(author)}" />`),
          pubDate ? `<meta name="citation_publication_date" content="${escapeHtml(pubDate)}" />` : '',
          `<meta name="citation_volume" content="${escapeHtml(volume)}" />`,
          `<meta name="citation_issue" content="${escapeHtml(issue)}" />`,
          pdfUrl ? `<meta name="citation_pdf_url" content="${escapeHtml(pdfUrl)}" />` : '',
          `<meta name="citation_abstract_html_url" content="${escapeHtml(articleUrl)}" />`,
          journal.doi && journal.doi !== '-' ? `<meta name="citation_doi" content="${escapeHtml(journal.doi)}" />` : '',
          journal.language ? `<meta name="citation_language" content="${escapeHtml(journal.language)}" />` : '',
          abstractSnippet ? `<meta name="description" content="${escapeHtml(abstractSnippet)}" />` : '',
        ].filter(Boolean);

        if (journal.title) {
          html = html.replace(
            /<title>[\s\S]*?<\/title>/i,
            `<title>${escapeHtml(journal.title)} | ${JOURNAL_TITLE}</title>`
          );
        }

        html = html.replace('</head>', `    ${metaLines.join('\n    ')}\n  </head>`);
      }
    } catch {
      // Serve base HTML if backend request fails or times out
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
  return res.status(200).send(html);
}
