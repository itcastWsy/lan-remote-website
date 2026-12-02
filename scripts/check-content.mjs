import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const errors = [];
const production = process.env.PUBLIC_SITE_MODE === 'production';
const requiredPages = ['index.astro', 'download.astro', 'guide.astro', 'privacy.astro', 'terms.astro', '404.astro'];

function walk(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(fullPath));
    else files.push(fullPath);
  }
  return files;
}

for (const page of requiredPages) {
  const pagePath = path.join(root, 'src', 'pages', page);
  if (!fs.existsSync(pagePath)) errors.push(`缺少页面：src/pages/${page}`);
  else {
    const source = fs.readFileSync(pagePath, 'utf8');
    if (!/<h1[\s>]/.test(source) && page !== 'privacy.astro' && page !== 'terms.astro') {
      errors.push(`页面缺少 H1：${page}`);
    }
  }
}

const sourceRoots = ['src/pages', 'src/components', 'src/data', 'src/content', 'astro.config.mjs', 'package.json'];
const textFiles = sourceRoots.flatMap((relative) => {
  const fullPath = path.join(root, relative);
  if (!fs.existsSync(fullPath)) return [];
  return fs.statSync(fullPath).isDirectory() ? walk(fullPath) : [fullPath];
}).filter((file) => /\.(?:astro|ts|md|mjs|json)$/.test(file));

const forbiddenClaims = [
  [/(?<!不)(?:支持|提供|具备|内置)手机远控/, '不得声称支持手机远控'],
  [/鸿蒙(?: PC)?[^\n。]{0,10}(?:控制|远控)[^\n。]{0,10}Windows/i, '不得声称鸿蒙控制 Windows'],
  [/(?<!不)(?:支持|提供|具备) macOS(?: 正式)?远控/, '不得声称 macOS 已支持远控'],
  [/(?<!不)(?:支持|提供|内置|具备)公网穿透/, '不得声称提供公网穿透'],
  [/(?<!不)(?:支持|提供|具备|使用)传输加密/, '不得声称传输已加密'],
  [/(?<!不)(?:支持|提供|具备)设备配对/, '不得声称支持设备配对'],
  [/(?<!不)(?:支持|提供|具备)多显示器/, '不得声称支持多显示器'],
  [/(?<!不)(?:实现|达到|保证)零延迟/, '不得承诺零延迟'],
  [/任何数据都不落盘|零数据落盘/, '不得声称任何数据都不落盘'],
];

for (const file of textFiles) {
  const relative = path.relative(root, file).replaceAll('\\', '/');
  const source = fs.readFileSync(file, 'utf8');

  if (production && /<[^>]+>\s*(?:TODO|TBD|FIXME)\b|\bTODO\s*[:：]|\bTBD\b/.test(source)) {
    errors.push(`${relative} 包含未完成占位`);
  }
  const claimSource = source.replace(/[^。！？\n]*[？?][^。！？\n]*/g, '');
  for (const [pattern, message] of forbiddenClaims) {
    if (pattern.test(claimSource)) errors.push(`${relative}：${message}`);
  }
  if (/https?:\/\/(?!itcastWsy\.github\.io|github\.com\/itcastWsy|blog\.zbztb\.cn|beian\.miit\.gov\.cn|schema\.org)/.test(source)) {
    const matches = source.match(/https?:\/\/(?!itcastWsy\.github\.io|github\.com\/itcastWsy|blog\.zbztb\.cn|beian\.miit\.gov\.cn|schema\.org)[^\s"'<>]+/g);
    if (matches) errors.push(`${relative} 包含未审核外部域名：${matches.join(', ')}`);
  }
}

if (production) {
  const subject = (process.env.SUBJECT_NAME || '').trim();
  const effectiveDate = (process.env.LEGAL_EFFECTIVE_DATE || '').trim();
  const contactEmail = (process.env.CONTACT_EMAIL || '').trim();
  const contactGithub = (process.env.CONTACT_GITHUB || '').trim();
  const placeholder = /^(?:TODO|TBD|待填写|待确认|placeholder)$/i;
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail);
  let validGithub = false;
  try {
    const contactUrl = new URL(contactGithub);
    validGithub = contactUrl.protocol === 'https:'
      && contactUrl.hostname === 'github.com'
      && contactUrl.pathname.split('/').filter(Boolean).length === 1;
  } catch {}

  if (!subject || placeholder.test(subject)) errors.push('生产内容缺少已确认的 SUBJECT_NAME，不得使用占位值');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate) || Number.isNaN(Date.parse(effectiveDate))) {
    errors.push('生产内容缺少有效 LEGAL_EFFECTIVE_DATE，请在部署环境显式设置已确认的生效日期');
  }
  if (!validEmail && !validGithub) errors.push('生产内容缺少真实联系方式，请设置有效 CONTACT_EMAIL 或 GitHub 个人主页 CONTACT_GITHUB');
}

const forbiddenAsset = /(?:^|[/\\])(?:lanremote-connected[^/\\]*|_privacy-safe[^/\\]*|_crop-[^/\\]*|\.box-agent-scratch)(?:[/\\]|$)|\.(?:log|hap|app|exe|dmg|p12|p7b|cer|key|env)$/i;
for (const directory of ['src', 'public']) {
  const fullPath = path.join(root, directory);
  for (const file of walk(fullPath)) {
    const relative = path.relative(root, file).replaceAll('\\', '/');
    if (forbiddenAsset.test(relative)) errors.push(`公开素材包含禁用文件：${relative}`);
    const size = fs.statSync(file).size;
    if (/\.(?:png|jpe?g|webp|gif)$/i.test(file) && size > 2 * 1024 * 1024) {
      errors.push(`公开图片超过 2 MB：${relative}`);
    }
  }
}

if (errors.length) {
  console.error('内容检查失败：');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`内容检查通过：${textFiles.length} 个文本文件，${requiredPages.length} 个页面。`);
