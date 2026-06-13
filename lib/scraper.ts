import * as cheerio from 'cheerio';

export async function scrapeUrl(url: string): Promise<{ text: string; title: string }> {
  let html: string;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; DocChatBot/1.0)' },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
    html = await res.text();
  } catch (err) {
    throw new Error(`Failed to fetch URL: ${err instanceof Error ? err.message : String(err)}`);
  }

  const $ = cheerio.load(html);

  const title = $('title').first().text().trim() || new URL(url).hostname;

  $('script, style, nav, footer, header, noscript, iframe, img, svg, form, [aria-hidden="true"]').remove();

  const parts: string[] = [];
  $('h1, h2, h3, h4, h5, h6, p, li, td, th, blockquote, pre, code').each((_, el) => {
    const text = $(el).clone().children().remove().end().text().trim()
      || $(el).text().trim();
    if (text.length > 15) parts.push(text);
  });

  if (parts.length === 0) {
    parts.push($('main, article, body').first().text());
  }

  const text = parts
    .join('\n')
    .replace(/\t/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { text, title };
}
