import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
const basePath = '/lan-remote-website/';
const siteOrigin = 'https://itcastwsy.github.io';
const errors = [];
const externalLinks = new Set();
let internalReferences = 0;
let externalReferences = 0;

if (!fs.existsSync(dist)) {
  console.error('dist 不存在，请先运行 npm run build。');
  process.exit(1);
}

function walk(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(fullPath));
    else files.push(fullPath);
  }
  return files;
}

function decodeHtml(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>');
}

function attributes(tag) {
  const result = {};
  const pattern = /([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  for (const match of tag.matchAll(pattern)) result[match[1]] = match[2] ?? match[3] ?? match[4];
  return result;
}

function routeForFile(file) {
  const relative = path.relative(dist, file).replaceAll('\\', '/');
  if (relative === 'index.html') return '';
  if (relative.endsWith('/index.html')) return relative.slice(0, -'index.html'.length);
  return relative.replace(/\.html$/, '/');
}

function resolveDistPath(pathname) {
  let relative = pathname.startsWith(basePath) ? pathname.slice(basePath.length) : null;
  if (relative === null) return null;
  const clean = decodeURIComponent(relative);
  if (clean === '404' || clean === '404/') return path.join(dist, '404.html');
  const candidates = clean === ''
    ? ['index.html']
    : clean.endsWith('/')
      ? [path.join(clean, 'index.html')]
      : [clean, path.join(clean, 'index.html'), `${clean}.html`];
  for (const candidate of candidates) {
    const fullPath = path.resolve(dist, candidate);
    if (fullPath.startsWith(path.resolve(dist)) && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
      return fullPath;
    }
  }
  return null;
}

const htmlFiles = walk(dist).filter((file) => file.endsWith('.html'));
const idsByFile = new Map();
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const ids = new Set([...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map((match) => decodeHtml(match[1])));
  idsByFile.set(file, ids);
}

for (const file of htmlFiles) {
  const relative = path.relative(dist, file).replaceAll('\\', '/');
  const route = routeForFile(file);
  const currentUrl = new URL(basePath + route, siteOrigin);
  const html = fs.readFileSync(file, 'utf8');
  const h1Count = (html.match(/<h1[\s>]/g) || []).length;
  if (h1Count !== 1) errors.push(`${relative} 的 H1 数量为 ${h1Count}`);

  const canonical = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i)?.[1];
  if (!canonical) errors.push(`${relative} 缺少 canonical`);
  else {
    try {
      const canonicalUrl = new URL(canonical);
      if (canonicalUrl.origin !== siteOrigin || !canonicalUrl.pathname.startsWith(basePath)) {
        errors.push(`${relative} canonical 未使用项目子路径：${canonical}`);
      }
    } catch {
      errors.push(`${relative} canonical 无效：${canonical}`);
    }
  }

  const expectedRobots = process.env.PUBLIC_SITE_MODE === 'production' && relative !== '404.html' ? 'index, follow' : 'noindex, nofollow';
  const robots = html.match(/<meta\s+name=["']robots["']\s+content=["']([^"']+)["']/i)?.[1];
  if (robots !== expectedRobots) errors.push(`${relative} robots 应为 ${expectedRobots}，实际为 ${robots || '缺失'}`);

  for (const tagMatch of html.matchAll(/<(?:a|link|img|source|script)\b[^>]*>/gi)) {
    const attrs = attributes(tagMatch[0]);
    const values = [attrs.href, attrs.src].filter(Boolean);
    if (attrs.srcset) {
      for (const candidate of attrs.srcset.split(',')) values.push(candidate.trim().split(/\s+/)[0]);
    }
    for (const rawValue of values) {
      const value = decodeHtml(rawValue);
      if (!value || value.startsWith('#') || value.startsWith('data:') || value.startsWith('mailto:') || value.startsWith('tel:')) continue;
      if (value.startsWith('javascript:')) {
        errors.push(`${relative} 包含不安全的 javascript 链接`);
        continue;
      }

      let resolved;
      try {
        resolved = new URL(value, currentUrl);
      } catch {
        errors.push(`${relative} 包含无效链接：${value}`);
        continue;
      }

      if (resolved.origin !== siteOrigin) {
        if (/^https?:$/.test(resolved.protocol)) {
          externalLinks.add(resolved.href);
          externalReferences += 1;
        }
        continue;
      }

      internalReferences += 1;
      if (!resolved.pathname.startsWith(basePath)) {
        errors.push(`${relative} 内部链接缺少 base：${value}`);
        continue;
      }
      const targetFile = resolveDistPath(resolved.pathname);
      if (!targetFile) {
        errors.push(`${relative} 内部链接不存在：${value}`);
        continue;
      }
      if (resolved.hash) {
        const hash = decodeURIComponent(resolved.hash.slice(1));
        if (!idsByFile.get(targetFile)?.has(hash)) errors.push(`${relative} 锚点不存在：${value}`);
      }
    }
  }
}

const sitemapFiles = walk(dist).filter((file) => /sitemap-\d+\.xml$/.test(file));
const sitemapUrls = new Set();
for (const file of sitemapFiles) {
  const xml = fs.readFileSync(file, 'utf8');
  for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const url = decodeHtml(match[1]);
    const resolved = new URL(url);
    sitemapUrls.add(resolved.href);
    const target = resolveDistPath(resolved.pathname);
    if (!target) errors.push(`sitemap URL 不存在：${url}`);
  }
}
for (const file of htmlFiles) {
  const relative = path.relative(dist, file).replaceAll('\\', '/');
  if (relative === '404.html') continue;
  const expected = new URL(`${basePath}${routeForFile(file)}`, siteOrigin).href;
  if (!sitemapUrls.has(expected)) errors.push(`页面未进入 sitemap：${relative}`);
}

async function checkExternalLinks() {
  if (process.env.CHECK_EXTERNAL !== '1') return;
  let checked = 0;
  for (const url of externalLinks) {
    checked += 1;
    try {
      let response = await fetch(url, {
        method: 'HEAD',
        redirect: 'follow',
        signal: AbortSignal.timeout(15_000),
        headers: { 'user-agent': 'LanRemote-Website-Link-Checker/1.0' },
      });
      if (response.status === 405 || response.status === 501) {
        response = await fetch(url, {
          method: 'GET',
          redirect: 'follow',
          signal: AbortSignal.timeout(20_000),
          headers: { 'user-agent': 'LanRemote-Website-Link-Checker/1.0' },
        });
      }
      if (!response.ok) errors.push(`外链返回 HTTP ${response.status}：${url}`);
    } catch (error) {
      errors.push(`外链检查失败：${url}（${error.message}）`);
    }
  }
  console.log(`外链检查完成：${checked} 个唯一地址。`);
}

await checkExternalLinks();

if (errors.length) {
  console.error('链接与 SEO 检查失败：');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`链接与 SEO 检查通过：${htmlFiles.length} 个 HTML，${internalReferences} 个内部引用，${externalReferences} 个外链引用。`);
