---
title: 更新与卸载
description: 了解 Windows 安装版自动更新、便携版手动更新和本地文件清理方式。
id: uninstall
order: 6
---

### Windows 安装版

安装版支持通过 `electron-updater` 检查 GitHub Releases 中的 `latest.yml` 和安装包。更新检查会访问 GitHub；是否下载和安装以应用提示及用户操作为准。当前 Windows 包未进行代码签名，系统可能显示 SmartScreen 提示。

### Windows 便携版

便携版不需要安装，但不使用安装版自动更新链路。请从 GitHub Releases 下载新的便携包，解压到新的目录后运行。更新前先退出旧进程，并备份便携目录中的配置和本地文件。

### 卸载与数据清理

Windows 安装版可在系统“应用和已安装的应用”中卸载；便携版退出后删除其目录即可。鸿蒙端可在系统应用管理中卸载。

卸载不一定会自动删除用户主动生成的截图、录屏、接收文件和诊断日志。请检查“下载 / LanRemote”以及应用设置中显示的其他保存位置，按需清理。
