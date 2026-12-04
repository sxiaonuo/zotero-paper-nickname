# Paper Badge for Zotero

在 Zotero 文献列表的**每篇论文标题最前方**显示该论文独有的彩色文字徽章（例如 `嗅觉`、`压感`、`sensor code`、`蒲公英`）。

## 特性

- **每篇论文独立**：不同于 Zotero 原生 Tag，不会污染左下角标签栏，也不受原生彩色标签 9 色上限限制。
- **不破坏引用 & 原生云同步**：数据以 `Badge: 蒲公英` 或 `Badge: 蒲公英 | #10b981` 的形式存储在条目的 `Extra` 字段中，天然支持 Zotero 多端同步与搜索。
- **热加载 & 轻量弹窗**：右键论文 → `设置论文徽章 (Paper Badge)...` 即可输入词语、实时预览、选择自动配色或任意自定义颜色。
- **兼容性**：支持 Zotero 7 ~ 10+。

## 构建打包

在项目根目录运行：

```powershell
.\build.ps1
```

生成的安装包位于 `dist/paper-badge.xpi`。

## 安装方式

1. 打开 Zotero → **工具（Tools）→ 插件（Plugins）**；
2. 点击右上角齿轮 ⚙ → **Install Add-on From File...（从文件安装插件）**；
3. 选择 `dist/paper-badge.xpi` 即可立即生效。
