# 专项征集数据分析功能设计

## 背景

当前项目是纯前端静态 HTML/CSS/JS 应用，数据存储在 localStorage。需要补齐以下功能以满足评审要求：
- 征集数据分析（图表）
- AI 报告生成
- 报告导出（图片/PDF）
- 海报生成

## 约束

- 纯前端，不加后端服务器
- 不引入第三方图表库，图表用 Canvas 手写
- 不调 AI API，报告内容用 JS 前端本地分析生成
- 引入 html2canvas + jsPDF（CDN）用于截图和 PDF 导出
- 不需要 Excel 导入功能，数据用 mock 自动生成

## 页面结构

### 现有页面（不动）

| 页面 | 用途 |
|---|---|
| `list.html` | 征集列表（操作列增加"数据分析"按钮） |
| `index.html` | 新建征集 - 步骤1 基础信息 |
| `config.html` | 新建征集 - 步骤2 页面配置 |
| `publish.html` | 新建征集 - 步骤3 发布管理（改造海报生成空壳） |
| `preview.html` | 公开表单（改造提交为真实保存） |

### 新增页面

| 页面 | 用途 |
|---|---|
| `analysis.html` | 数据分析页（Tab: 数据列表 / 统计图表） |
| `report.html` | AI 报告生成（loading → 自动跳转） |
| `report-view.html` | 报告查看与导出 |

### 导航关系

- `list.html` 操作列增加"数据分析"按钮 → `analysis.html?id=xxx`
- `analysis.html` 底部"生成AI报告"按钮 → `report.html?id=xxx`
- `report.html` 生成完毕自动跳转 → `report-view.html?reportId=xxx`

### 新增 JS 文件

| 文件 | 用途 |
|---|---|
| `js/analysis.js` | 数据分析页逻辑（列表、mock 数据生成） |
| `js/report.js` | AI 报告生成逻辑（前端本地分析） |
| `js/charts.js` | 纯 Canvas 图表绘制（饼图、柱状图、折线图） |

### CSS

在现有 `css/style.css` 中追加图表和报告相关样式。

## 数据方案

### preview.html 改造

表单提交改为真实保存到 localStorage，不再弹 alert 演示。

### Mock 数据

代码内置函数，给已发布的征集自动生成 50-100 条模拟提交数据。进入 analysis.html 时，检测 localStorage 中该征集的 submissions 数组是否为空，为空则自动填充（有数据则跳过，不会重复生成）。字段内容根据表单配置动态生成（姓名、建议内容、年龄、身份等）。

### localStorage 存储结构

```
suggestion_submissions → [
  {
    id: "uuid",
    campaignId: "征集ID",
    submitTime: "2026-04-27T10:00:00",
    formData: { "姓名": "张三", "建议内容": "...", ... }
  }
]

suggestion_reports → [
  {
    id: "uuid",
    campaignId: "征集ID",
    generatedAt: "时间戳",
    content: {
      title: "报告标题",
      overview: "总体概述",
      dataAnalysis: "详细数据分析",
      charts: [...],
      issuesAndSuggestions: "发现问题与改进建议",
      conclusion: "核心建议结论与未来展望"
    }
  }
]
```

## 统计图表

### 图表类型（纯 Canvas）

| 类型 | 用途 |
|---|---|
| 饼图 | 身份分布、单选题占比 |
| 柱状图 | 年龄段人数、各选项选择数 |
| 折线图 | 每日提交量趋势 |

### 数据来源

从该征集的提交数据中，根据表单字段配置自动生成：
- 单选/radio/checkbox 类型 → 饼图或柱状图
- 日期/时间字段 → 折线图
- 文本字段 → 不生成图表

### 交互

- 每个图表卡片右上角可切换：饼图/柱状图/折线图
- 鼠标悬停显示数值 tooltip

### 概览卡片

顶部四个数字卡片：回收总量、今日新增、参与人数、总字数。

## AI 报告生成

### 流程

1. `report.html` 接收集合 ID，加载提交数据
2. JS 前端分析：统计各字段分布、提取高频词、生成结构化报告
3. 显示 loading 动画 1-2 秒
4. 自动跳转 `report-view.html`

### 报告结构（严格按评分要求）

- 报告标题（含征集名称）
- 生成日期
- 一、总体概述
- 二、详细数据分析
- 三、发现问题与改进建议
- 四、核心建议结论与未来展望
- 报告内容中穿插图表（复用 charts.js）

### 内容生成逻辑

不调 AI API，纯 JS 文本拼接：
- 用数据统计结果填充模板
- 分析部分按字段逐项生成描述
- 建议部分用预设模板 + 数据驱动的具体数字

## 报告导出

### 图片导出

html2canvas 截图报告区域 → 生成 PNG 下载。

### PDF 导出

html2canvas 截图报告区域 → jsPDF 转 A4 PDF 下载。

## 海报生成

### 改造 publish.html 现有空壳

3 种 HTML 模板：
- 竖版 3:4
- 横版 4:3
- 方形 1:1

模板内容：征集名称 + 发布单位 + 二维码 + 背景装饰（CSS 渐变），颜色跟随征集选的模板主题色（政务蓝/中国红/生态绿）。

选中模板后 html2canvas 截图生成海报图片，提供下载。

## 外部依赖（CDN）

- `html2canvas` — 页面截图
- `jspdf` — PDF 生成
