# Paper Nickname for Zotero（论文专属彩色绰号标记）

> **给每篇论文起一个独一无二的专属彩色绰号标记，直接显示在 Zotero 标题最前方。**  
> **Give every paper in Zotero a unique colored nickname badge displayed right before its title — independent of native tags.**

[![Zotero 7-10+](https://img.shields.io/badge/Zotero-7%20--%2010%2B-cc2936.svg)](https://www.zotero.org/)

---

## 为什么做这个插件？ / Motivation

读文献时，我们往往会用两三个字给熟悉的论文起一个**专属“绰号”或代称**（例如：`嗅觉`、`压感`、`sensor code`、`蒲公英`、`Transformer`、`小波去噪`），方便在几百篇长英文标题里一眼认出它。

但 Zotero 原生标签（Tag）并不适合用来起“每篇论文独有的绰号”：
- 给每篇论文建专属 Tag 会把左下角标签栏彻底撑爆；
- Zotero 原生彩色标签最多只支持 **9 种颜色**；
- 常见美化插件（如 Ethereal Style）标题前的彩色标签仍依赖原生 Tag。

**Paper Nickname（论文专属彩色绰号标记）** 彻底解决了这个痛点：它为**每篇论文提供完全独立、无限配色、直接显示在标题最前方的彩色文字标记**。

---

## 核心特性 / Features

- **每篇论文专属绰号**：与 Zotero 原生 Tag 完全解耦，绝不污染左下角标签栏。
- **标题前彩色胶囊标记**：直接渲染在文献列表每篇论文标题的最前方，视觉辨识度极高。
- **无限自由配色**：内置 12 种高对比度精选色板 + 按词语自动哈希配色 + 任意自定义取色器（自动计算文字黑白对比度）。
- **天然支持云同步 & 检索**：数据以 `Nickname: 蒲公英 | #10b981` 的形式存储在条目的 `Extra` 字段中（也兼容 `Badge:`），不影响参考文献引用格式，随 Zotero 原生同步多端生效，且可直接被 Zotero 搜索框检索。
- **轻量热加载 & 批量设置**：支持单篇或多篇论文右键一键设置，安装即生效，无需重启 Zotero，完美适配深色/浅色主题。
- **版本兼容**：支持 Zotero 7、8、9、10+。

---

## 安装方式 / Installation

1. 前往 [Releases](https://github.com/QinXuNuo/zotero-paper-nickname/releases/latest) 下载最新的 `zotero-paper-nickname.xpi`；
2. 打开 Zotero → **工具（Tools）→ 插件（Plugins）**；
3. 点击右上角齿轮图标 ⚙ → **Install Add-on From File...（从文件安装插件）**；
4. 选择下载的 `.xpi` 文件即可立即生效。

---

## 使用方法 / Usage

1. 在 Zotero 文献列表中**右键点击**任意一篇（或多篇）论文；
2. 点击菜单最底部的 **`设置论文绰号标记 (Paper Nickname)...`**；
3. 输入简短绰号（如 `嗅觉`、`压感`、`sensor code`、`蒲公英`），选择「自动配色」或任意颜色，按回车保存即可立即在标题最前方看到彩色标记。

也可以直接在右侧信息栏的 **Extra（其他）** 字段手动编写：
```text
Nickname: 蒲公英
```
或指定十六进制颜色：
```text
Nickname: 蒲公英 | #10b981
```

---

## 本地构建 / Build from Source

```powershell
.\build.ps1
```

构建产物位于 `dist/zotero-paper-nickname.xpi` 与 `dist/update.json`。

---

## 关键词 / Keywords

Zotero 插件、论文绰号、专属彩色标记、标题前彩色标签、独立于原生 Tag、论文别名、短标题徽章、per-paper nickname、colored badge before title、custom paper label、Zotero 7、Zotero 10。
