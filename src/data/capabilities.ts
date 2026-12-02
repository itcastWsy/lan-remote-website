export type CapabilityStatus = 'verified' | 'store-pending' | 'planned' | 'unsupported';

export const statusLabels: Record<CapabilityStatus, string> = {
  verified: '已验证',
  'store-pending': '上架准备中',
  planned: '开发中',
  unsupported: '暂不支持',
};

export const capabilities = [
  {
    platform: 'Windows 10/11 x64',
    control: 'verified',
    controlled: 'verified',
    distribution: 'GitHub Releases',
    note: '控制端与被控端均已验证；ARM64 尚未提供验证版本。',
  },
  {
    platform: '鸿蒙 PC / 2in1',
    control: 'unsupported',
    controlled: 'store-pending',
    distribution: '华为 AppGallery',
    note: '当前作为被控端；商店链接将在正式上架后开放。',
  },
  {
    platform: '手机 / 平板',
    control: 'unsupported',
    controlled: 'unsupported',
    distribution: '暂不分发',
    note: '现有 Electron 运行时无法在手机上启动被控服务，不提供手机远控入口。',
  },
  {
    platform: 'macOS',
    control: 'planned',
    controlled: 'planned',
    distribution: '暂不分发',
    note: '目前只有界面壳，远控注入与正式签名尚未完成。',
  },
] as const;

export const features = [
  {
    title: '自动发现与直连',
    description: '同一可信局域网内自动发现设备；Windows 与鸿蒙 PC 也支持通过 HDC 调试通道 USB 直连。',
    icon: 'network',
    tag: '连接',
  },
  {
    title: '实时画面与键鼠',
    description: '查看远程桌面，发送鼠标、键盘、滚轮和组合键；鸿蒙端使用 H.264，并提供 JPEG 回退。',
    icon: 'mouse',
    tag: '控制',
  },
  {
    title: '缩放与画面调整',
    description: '适应窗口、倍率缩放、边缘拖动与中键平移，按自己的操作习惯调整远程画面。',
    icon: 'zoom',
    tag: '观看',
  },
  {
    title: '双向文件互传',
    description: '支持发送、取回、取消与断点续传；接收目录和完成状态清楚可见。',
    icon: 'files',
    tag: '文件',
  },
  {
    title: '剪贴板同步',
    description: '连接后可双向同步文本和图片；默认开启，可随时关闭。',
    icon: 'clipboard',
    tag: '协同',
  },
  {
    title: '截图与录屏',
    description: '保存全分辨率截图或将远程画面录制为 MP4；鸿蒙端支持可选系统声音录制。',
    icon: 'camera',
    tag: '记录',
  },
] as const;
