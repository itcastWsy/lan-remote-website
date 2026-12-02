export const basePath = import.meta.env.BASE_URL.replace(/\/?$/, '/');

export const site = {
  name: 'LanRemote',
  displayName: 'LanRemote 局域网远控',
  origin: 'https://itcastWsy.github.io',
  url: 'https://itcastWsy.github.io/lan-remote-website/',
  description: 'Windows 控制 Windows 与鸿蒙 PC/2in1 的局域网远程控制工具，支持实时画面、键鼠、文件互传和剪贴板同步。',
  releases: 'https://github.com/itcastWsy/lan-remote-releases/releases/latest',
  releasesRepository: 'https://github.com/itcastWsy/lan-remote-releases',
  sourceVisibility: 'private',
  author: '万少',
  subject: import.meta.env.SUBJECT_NAME || '万少',
  contactEmail: import.meta.env.CONTACT_EMAIL || 'yeah126139163@163.com',
  contactGithub: import.meta.env.CONTACT_GITHUB || 'https://github.com/itcastWsy',
  personalSite: import.meta.env.PERSONAL_SITE || 'https://blog.zbztb.cn',
  legalEffectiveDate: import.meta.env.LEGAL_EFFECTIVE_DATE || '2026-11-24',
  icpNumber: import.meta.env.ICP_NUMBER || '',
  harmonyStoreUrl: import.meta.env.HARMONY_STORE_URL || '',
  macosStatus: 'planned',
} as const;

export function sitePath(path = ''): string {
  return `${basePath}${path.replace(/^\/+/, '')}`;
}

export function canonicalUrl(path: string): string {
  return new URL(path.replace(/^\/+/, ''), site.url).href;
}
