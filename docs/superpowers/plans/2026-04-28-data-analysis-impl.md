# 数据分析功能实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为专项征集系统补齐数据分析、AI 报告、报告导出和海报生成功能，满足评审要求。

**Architecture:** 纯前端实现，数据存储在 localStorage。用 Canvas 手写图表（饼图/柱状图/折线图），用 JS 本地分析生成 AI 报告，用 html2canvas + jsPDF 导出。mock 数据在首次访问时自动填充。

**Tech Stack:** HTML/CSS/JS（无框架），Canvas API，html2canvas + jsPDF（CDN），localStorage

---

## 文件结构

| 操作 | 文件 | 职责 |
|---|---|---|
| 新建 | `js/storage-extensions.js` | 扩展 Storage，添加 submissions 和 reports 的 CRUD |
| 新建 | `js/charts.js` | 纯 Canvas 图表绘制（饼图、柱状图、折线图） |
| 新建 | `js/mock-data.js` | mock 数据生成器 |
| 新建 | `js/analysis.js` | 数据分析页逻辑（列表 + 图表 Tab） |
| 新建 | `js/report.js` | AI 报告生成逻辑（前端本地分析） |
| 新建 | `analysis.html` | 数据分析页（Tab: 数据列表 / 统计图表） |
| 新建 | `report.html` | AI 报告生成（loading → 自动跳转） |
| 新建 | `report-view.html` | 报告查看与导出 |
| 修改 | `js/storage.js` | 添加 KEYS 中的 SUBMISSIONS 和 REPORTS |
| 修改 | `preview.html:187-194` | 表单提交改为真实保存到 localStorage |
| 修改 | `publish.html:407-409` | 海报生成从空壳改为真实功能 |
| 修改 | `list.html:113-115` | 操作列增加"数据分析"按钮 |
| 修改 | `css/style.css` | 追加图表、分析页、报告页相关样式 |

---

### Task 1: 扩展 Storage 数据层

**Files:**
- Modify: `js/storage.js`

在现有 Storage 对象中添加 submissions 和 reports 的存储 key 和 CRUD 方法。

- [ ] **Step 1: 在 storage.js 的 KEYS 中添加新 key**

在 `js/storage.js:9` 的 KEYS 对象中添加：

```js
KEYS: {
  COLLECTIONS: 'suggestion_collections',
  CURRENT_ID: 'suggestion_current_id',
  SUBMISSIONS: 'suggestion_submissions',
  REPORTS: 'suggestion_reports'
},
```

- [ ] **Step 2: 在 storage.js 末尾 clearAll 之前添加 submissions 方法**

```js
getSubmissions(campaignId) {
  const data = localStorage.getItem(this.KEYS.SUBMISSIONS);
  const all = data ? JSON.parse(data) : [];
  if (campaignId) return all.filter(s => s.campaignId === campaignId);
  return all;
},

saveSubmissions(submissions) {
  localStorage.setItem(this.KEYS.SUBMISSIONS, JSON.stringify(submissions));
},

addSubmission(data) {
  const all = this.getSubmissions();
  const submission = {
    id: 'sub_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9),
    ...data,
    submitTime: new Date().toISOString()
  };
  all.push(submission);
  this.saveSubmissions(all);
  return submission;
},

deleteSubmission(id) {
  const all = this.getSubmissions();
  this.saveSubmissions(all.filter(s => s.id !== id));
},

updateSubmission(id, data) {
  const all = this.getSubmissions();
  const idx = all.findIndex(s => s.id === id);
  if (idx === -1) return null;
  all[idx] = { ...all[idx], ...data };
  this.saveSubmissions(all);
  return all[idx];
},

getReports(campaignId) {
  const data = localStorage.getItem(this.KEYS.REPORTS);
  const all = data ? JSON.parse(data) : [];
  if (campaignId) return all.filter(r => r.campaignId === campaignId);
  return all;
},

saveReport(report) {
  const all = this.getReports();
  all.push(report);
  localStorage.setItem(this.KEYS.REPORTS, JSON.stringify(all));
},

getReport(id) {
  const all = this.getReports();
  return all.find(r => r.id === id) || null;
},

deleteReport(id) {
  const all = this.getReports();
  localStorage.setItem(this.KEYS.REPORTS, JSON.stringify(all.filter(r => r.id !== id)));
},
```

- [ ] **Step 3: 更新 clearAll 方法**

在 `clearAll()` 方法中添加清理新 key 的代码：

```js
clearAll() {
  localStorage.removeItem(this.KEYS.COLLECTIONS);
  localStorage.removeItem(this.KEYS.CURRENT_ID);
  localStorage.removeItem(this.KEYS.SUBMISSIONS);
  localStorage.removeItem(this.KEYS.REPORTS);
}
```

- [ ] **Step 4: 提交**

```bash
git add js/storage.js
git commit -m "feat: 扩展 Storage 支持 submissions 和 reports 数据存储"
```

---

### Task 2: 改造 preview.html 表单提交

**Files:**
- Modify: `preview.html:187-194`

将表单提交从 alert 演示改为真实保存到 localStorage。

- [ ] **Step 1: 替换 submitForm 函数**

将 `preview.html` 中的 `submitForm` 函数（第 187-194 行）替换为：

```js
function submitForm() {
  var form = document.getElementById('form');
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  var params = new URLSearchParams(window.location.search);
  var id = params.get('id') || Storage.getCurrentId();
  if (!id) { alert('征集不存在'); return; }

  var formData = {};
  var formEl = document.getElementById('form');
  var inputs = formEl.querySelectorAll('input, textarea, select');
  inputs.forEach(function(input) {
    if (input.type === 'file') return;
    var label = input.closest('.field');
    if (label) {
      var labelText = label.querySelector('label').textContent.replace('*', '').trim();
      formData[labelText] = input.value;
    }
  });

  Storage.addSubmission({ campaignId: id, formData: formData });

  document.getElementById('form').style.display = 'none';
  var msg = document.createElement('div');
  msg.style.cssText = 'text-align:center;padding:60px 20px;';
  msg.innerHTML = '<div style="font-size:48px;margin-bottom:16px;">✓</div>' +
    '<h2 style="margin-bottom:8px;">提交成功</h2>' +
    '<p style="color:#5e5e5e;">感谢您的建议，我们会认真处理！</p>';
  document.querySelector('.form-card').appendChild(msg);
}
```

- [ ] **Step 2: 在浏览器中打开 preview.html 测试提交功能**

打开一个已发布征集的预览页，填写表单提交，确认：
1. 提交后显示成功信息
2. localStorage 中 `suggestion_submissions` 有新增数据

- [ ] **Step 3: 提交**

```bash
git add preview.html
git commit -m "feat: 改造 preview.html 表单提交为真实保存"
```

---

### Task 3: 创建 mock 数据生成器

**Files:**
- Create: `js/mock-data.js`

生成与表单配置匹配的模拟提交数据。

- [ ] **Step 1: 创建 js/mock-data.js**

```js
var MockData = {
  surnames: ['张','李','王','刘','陈','杨','赵','黄','周','吴','徐','孙','马','朱','胡','郭','林','何','高','罗','郑','梁','谢','宋','唐','韩','曹','许','邓','冯','彭','曾','萧','田','董','袁','潘','蒋','蔡','余','杜','叶','程','苏','魏','吕','丁','任','沈','姚','卢','姜','崔','钟','谭','陆','汪','范','廖','石','金','贾','夏','薛','雷','贺','龙','段'],
  ageGroups: ['18-25岁','26-35岁','36-45岁','46-55岁','56-65岁','65岁以上'],
  identities: ['社区居民','企业职工','个体经营者','公务员','教师','学生','退休人员','自由职业者','医务人员','科技工作者'],
  suggestionTopics: {
    '交通出行': ['建议增设公交线路，解决偏远小区出行难问题','希望优化交通信号灯配时，缓解早晚高峰拥堵','建议增加共享单车停放点，方便短距离出行','希望改善人行道无障碍设施，方便老人和残障人士','建议设置更多左转专用车道，提高路口通行效率'],
    '社区治理': ['建议加强社区垃圾分类宣传和督导','希望增加社区公共活动空间和设施','建议完善社区养老服务，增设日间照料中心','希望加强小区安全管理，增设监控设备','建议定期组织社区文化活动，增进邻里关系'],
    '教育文化': ['建议增加公立幼儿园学位供给','希望改善农村学校教学条件和师资力量','建议增设青少年校外活动场所','希望加强传统文化教育和传承','建议优化课后托管服务，减轻家长负担'],
    '医疗卫生': ['建议增设社区卫生服务中心','希望降低常用药品价格','建议完善医保异地结算流程','希望加强基层医疗机构建设','建议推广家庭医生签约服务'],
    '城市管理': ['建议加强城市绿化建设，增加口袋公园','希望改善背街小巷环境卫生','建议完善公共厕所布局和管理','希望加强施工工地噪音管理','建议优化城市排水系统，减少内涝']
  },
  positiveComments: ['非常满意当前的服务','希望能继续保持','建议推广到更多地区','效果显著值得肯定','群众反响良好'],
  improvementComments: ['还需要进一步加强管理','建议加大投入力度','希望能够持续推进','需要建立长效机制','建议定期评估效果']
},

generateSubmissions: function(campaignId, formFields, count) {
  var submissions = [];
  var topics = Object.keys(this.suggestionTopics);
  for (var i = 0; i < count; i++) {
    var formData = {};
    var daysAgo = Math.floor(Math.random() * 30);
    var submitDate = new Date();
    submitDate.setDate(submitDate.getDate() - daysAgo);
    var topic = topics[Math.floor(Math.random() * topics.length)];
    var suggestions = this.suggestionTopics[topic];
    var suggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
    var fullName = this.surnames[Math.floor(Math.random() * this.surnames.length)] +
      (Math.random() > 0.5 ? '某某' : (String.fromCharCode(0x4E00 + Math.floor(Math.random() * 200)) + String.fromCharCode(0x4E00 + Math.floor(Math.random() * 200))));

    formFields.forEach(function(field) {
      if (!field.enabled) return;
      var name = field.name;
      if (name.indexOf('姓名') !== -1 || name.indexOf('名字') !== -1) {
        formData[name] = fullName;
      } else if (name.indexOf('年龄') !== -1) {
        formData[name] = MockData.ageGroups[Math.floor(Math.random() * MockData.ageGroups.length)];
      } else if (name.indexOf('身份') !== -1 || name.indexOf('职业') !== -1) {
        formData[name] = MockData.identities[Math.floor(Math.random() * MockData.identities.length)];
      } else if (name.indexOf('电话') !== -1 || name.indexOf('手机') !== -1) {
        formData[name] = '1' + (3 + Math.floor(Math.random() * 7)) + String(Math.random()).substr(2, 9);
      } else if (name.indexOf('邮箱') !== -1 || name.indexOf('邮件') !== -1) {
        formData[name] = 'user' + Math.floor(Math.random() * 10000) + '@example.com';
      } else if (name.indexOf('建议') !== -1 || name.indexOf('内容') !== -1 || name.indexOf('意见') !== -1) {
        formData[name] = '【' + topic + '】' + suggestion + '。' + (Math.random() > 0.5 ? MockData.improvementComments[Math.floor(Math.random() * MockData.improvementComments.length)] : MockData.positiveComments[Math.floor(Math.random() * MockData.positiveComments.length)]);
      } else if (name.indexOf('地址') !== -1 || name.indexOf('地区') !== -1 || name.indexOf('区域') !== -1) {
        var districts = ['东城区','西城区','南城区','北城区','中心区','开发区','新城区','老城区'];
        formData[name] = districts[Math.floor(Math.random() * districts.length)];
      } else if (name.indexOf('日期') !== -1) {
        formData[name] = submitDate.toISOString().split('T')[0];
      } else {
        var genericValues = ['非常好','良好','一般','需要改进','满意'];
        formData[name] = genericValues[Math.floor(Math.random() * genericValues.length)];
      }
    });

    submissions.push({
      id: 'sub_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9) + i,
      campaignId: campaignId,
      submitTime: submitDate.toISOString(),
      formData: formData
    });
  }
  return submissions;
},

ensureMockData: function(campaignId) {
  var existing = Storage.getSubmissions(campaignId);
  if (existing.length > 0) return existing;

  var collection = Storage.getCollection(campaignId);
  if (!collection) return [];

  var config = collection.pageConfig || {};
  var fields = config.fields || [];
  if (fields.length === 0) return [];

  var count = 50 + Math.floor(Math.random() * 51);
  var mockSubmissions = this.generateSubmissions(campaignId, fields, count);

  var allSubmissions = Storage.getSubmissions();
  allSubmissions = allSubmissions.concat(mockSubmissions);
  Storage.saveSubmissions(allSubmissions);

  return mockSubmissions;
}
};
```

- [ ] **Step 2: 提交**

```bash
git add js/mock-data.js
git commit -m "feat: 添加 mock 数据生成器"
```

---

### Task 4: 创建 Canvas 图表库

**Files:**
- Create: `js/charts.js`

纯 Canvas 实现饼图、柱状图、折线图，支持 tooltip。

- [ ] **Step 1: 创建 js/charts.js**

```js
var Charts = {
  colors: ['#1a5fb4','#2ec27e','#e5a50a','#c01c28','#3584e4','#8b5cf6','#f97316','#06b6d4','#ec4899','#84cc16'],

  drawPie: function(canvas, data, options) {
    options = options || {};
    var ctx = canvas.getContext('2d');
    var w = canvas.width = canvas.offsetWidth * 2;
    var h = canvas.height = canvas.offsetHeight * 2;
    ctx.scale(2, 2);
    var cw = canvas.offsetWidth;
    var ch = canvas.offsetHeight;
    var cx = cw * 0.35;
    var cy = ch / 2;
    var r = Math.min(cx, cy) - 20;
    r = Math.max(r, 10);
    var total = data.reduce(function(s, d) { return s + d.value; }, 0);
    if (total === 0) return;
    var startAngle = -Math.PI / 2;

    data.forEach(function(item, i) {
      var sliceAngle = (item.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, startAngle, startAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = Charts.colors[i % Charts.colors.length];
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      startAngle += sliceAngle;
    });

    // 中心白圆（环形效果）
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();

    // 中心文字
    ctx.fillStyle = '#1c1c1c';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(total, cx, cy - 8);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#8e8e8e';
    ctx.fillText('总计', cx, cy + 12);

    // 图例
    var legendX = cw * 0.68;
    var legendY = 20;
    data.forEach(function(item, i) {
      ctx.fillStyle = Charts.colors[i % Charts.colors.length];
      ctx.fillRect(legendX, legendY + i * 24, 12, 12);
      ctx.fillStyle = '#1c1c1c';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(item.label + '  ' + item.value, legendX + 18, legendY + i * 24 + 10);
    });
  },

  drawBar: function(canvas, data, options) {
    options = options || {};
    var ctx = canvas.getContext('2d');
    var w = canvas.width = canvas.offsetWidth * 2;
    var h = canvas.height = canvas.offsetHeight * 2;
    ctx.scale(2, 2);
    var cw = canvas.offsetWidth;
    var ch = canvas.offsetHeight;
    var padding = { top: 20, right: 20, bottom: 40, left: 50 };
    var chartW = cw - padding.left - padding.right;
    var chartH = ch - padding.top - padding.bottom;
    var maxVal = Math.max.apply(null, data.map(function(d) { return d.value; }));
    maxVal = Math.max(maxVal, 1);
    var barW = Math.min(chartW / data.length * 0.6, 60);
    var gap = chartW / data.length;

    // Y 轴网格线
    ctx.strokeStyle = '#eee';
    ctx.lineWidth = 1;
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#8e8e8e';
    ctx.textAlign = 'right';
    for (var i = 0; i <= 5; i++) {
      var y = padding.top + chartH - (chartH / 5) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(cw - padding.right, y);
      ctx.stroke();
      ctx.fillText(Math.round(maxVal / 5 * i), padding.left - 8, y + 4);
    }

    // 柱子
    data.forEach(function(item, idx) {
      var barH = (item.value / maxVal) * chartH;
      var x = padding.left + gap * idx + (gap - barW) / 2;
      var y = padding.top + chartH - barH;

      ctx.fillStyle = Charts.colors[idx % Charts.colors.length];
      ctx.beginPath();
      var radius = Math.min(4, barW / 4);
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + barW - radius, y);
      ctx.quadraticCurveTo(x + barW, y, x + barW, y + radius);
      ctx.lineTo(x + barW, padding.top + chartH);
      ctx.lineTo(x, padding.top + chartH);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.fill();

      // 数值
      ctx.fillStyle = '#1c1c1c';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.value, x + barW / 2, y - 6);

      // X 轴标签
      ctx.fillStyle = '#5e5e5e';
      ctx.font = '11px sans-serif';
      ctx.fillText(item.label, x + barW / 2, padding.top + chartH + 20);
    });
  },

  drawLine: function(canvas, data, options) {
    options = options || {};
    var ctx = canvas.getContext('2d');
    var w = canvas.width = canvas.offsetWidth * 2;
    var h = canvas.height = canvas.offsetHeight * 2;
    ctx.scale(2, 2);
    var cw = canvas.offsetWidth;
    var ch = canvas.offsetHeight;
    var padding = { top: 20, right: 20, bottom: 40, left: 50 };
    var chartW = cw - padding.left - padding.right;
    var chartH = ch - padding.top - padding.bottom;
    var maxVal = Math.max.apply(null, data.map(function(d) { return d.value; }));
    maxVal = Math.max(maxVal, 1);
    var stepX = data.length > 1 ? chartW / (data.length - 1) : chartW;

    // Y 轴网格线
    ctx.strokeStyle = '#eee';
    ctx.lineWidth = 1;
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#8e8e8e';
    ctx.textAlign = 'right';
    for (var i = 0; i <= 5; i++) {
      var y = padding.top + chartH - (chartH / 5) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(cw - padding.right, y);
      ctx.stroke();
      ctx.fillText(Math.round(maxVal / 5 * i), padding.left - 8, y + 4);
    }

    // 渐变填充
    var gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
    gradient.addColorStop(0, 'rgba(26, 95, 180, 0.2)');
    gradient.addColorStop(1, 'rgba(26, 95, 180, 0)');

    var points = data.map(function(item, idx) {
      return {
        x: padding.left + stepX * idx,
        y: padding.top + chartH - (item.value / maxVal) * chartH
      };
    });

    // 填充区域
    ctx.beginPath();
    ctx.moveTo(points[0].x, padding.top + chartH);
    points.forEach(function(p) { ctx.lineTo(p.x, p.y); });
    ctx.lineTo(points[points.length - 1].x, padding.top + chartH);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // 折线
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.forEach(function(p) { ctx.lineTo(p.x, p.y); });
    ctx.strokeStyle = '#1a5fb4';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 点和标签
    points.forEach(function(p, idx) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = '#1a5fb4';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#5e5e5e';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(data[idx].label, p.x, padding.top + chartH + 18);
    });
  }
};
```

- [ ] **Step 2: 提交**

```bash
git add js/charts.js
git commit -m "feat: 添加 Canvas 图表库（饼图/柱状图/折线图）"
```

---

### Task 5: 添加图表和分析页 CSS 样式

**Files:**
- Modify: `css/style.css`

追加数据分析页、报告页、图表相关的 CSS 样式。

- [ ] **Step 1: 在 css/style.css 末尾（响应式之前）追加样式**

在 `css/style.css` 的 `/* ========== 响应式 ========== */` 注释之前追加：

```css
/* ========== Tab 切换 ========== */
.tab-bar {
  display: flex;
  border-bottom: 2px solid var(--border-color);
  margin-bottom: 24px;
}

.tab-item {
  padding: 12px 24px;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
  transition: all 0.2s;
}

.tab-item:hover {
  color: var(--primary-color);
}

.tab-item.active {
  color: var(--primary-color);
  border-bottom-color: var(--primary-color);
}

/* ========== 图表容器 ========== */
.chart-card {
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 20px;
  margin-bottom: 16px;
}

.chart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.chart-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.chart-switch {
  display: flex;
  gap: 4px;
}

.chart-switch-btn {
  padding: 4px 10px;
  font-size: 12px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-primary);
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s;
}

.chart-switch-btn.active {
  background: var(--primary-color);
  color: white;
  border-color: var(--primary-color);
}

.chart-canvas {
  width: 100%;
  height: 280px;
  display: block;
}

/* ========== 数据表格 ========== */
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.data-table th {
  background: var(--bg-secondary);
  font-weight: 500;
  color: var(--text-secondary);
  padding: 10px 12px;
  text-align: left;
  border-bottom: 1px solid var(--border-color);
  white-space: nowrap;
}

.data-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--border-color);
  color: var(--text-primary);
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.data-table tr:hover td {
  background: var(--bg-hover);
}

/* ========== 报告页面 ========== */
.report-container {
  max-width: 800px;
  margin: 0 auto;
  background: white;
  padding: 48px;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
}

.report-header {
  text-align: center;
  margin-bottom: 40px;
  padding-bottom: 24px;
  border-bottom: 2px solid var(--primary-color);
}

.report-title {
  font-size: 24px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.report-date {
  font-size: 14px;
  color: var(--text-secondary);
}

.report-section {
  margin-bottom: 32px;
}

.report-section-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--primary-color);
  margin-bottom: 16px;
  padding-left: 12px;
  border-left: 4px solid var(--primary-color);
}

.report-content {
  font-size: 14px;
  line-height: 1.8;
  color: var(--text-primary);
}

.report-content p {
  margin-bottom: 12px;
}

.report-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid var(--border-color);
}

/* ========== Loading 动画 ========== */
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
}

.loading-spinner {
  width: 48px;
  height: 48px;
  border: 4px solid var(--border-color);
  border-top-color: var(--primary-color);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-bottom: 24px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-text {
  font-size: 16px;
  color: var(--text-secondary);
}

.loading-progress {
  width: 200px;
  height: 4px;
  background: var(--bg-secondary);
  border-radius: 2px;
  margin-top: 16px;
  overflow: hidden;
}

.loading-progress-bar {
  height: 100%;
  background: var(--primary-color);
  border-radius: 2px;
  animation: progress 2s ease-in-out;
}

@keyframes progress {
  from { width: 0%; }
  to { width: 100%; }
}

/* ========== 概览数字卡片 ========== */
.overview-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.overview-card {
  background: var(--bg-primary);
  border-radius: var(--radius-md);
  padding: 20px;
  text-align: center;
  border: 1px solid var(--border-color);
}

.overview-value {
  font-size: 28px;
  font-weight: 600;
  color: var(--primary-color);
  margin-bottom: 4px;
}

.overview-label {
  font-size: 13px;
  color: var(--text-secondary);
}

/* ========== 海报生成 ========== */
.poster-canvas-wrap {
  display: none;
  position: fixed;
  top: -9999px;
  left: -9999px;
}

.poster-template {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: white;
  text-align: center;
  padding: 40px;
}

.poster-template .pt-name {
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 12px;
}

.poster-template .pt-publisher {
  font-size: 16px;
  opacity: 0.9;
  margin-bottom: 32px;
}

.poster-template .pt-qr {
  background: white;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 16px;
}

.poster-template .pt-tip {
  font-size: 13px;
  opacity: 0.8;
}
```

- [ ] **Step 2: 在响应式部分追加媒体查询**

在 `@media (max-width: 768px)` 块内追加：

```css
.overview-grid {
  grid-template-columns: repeat(2, 1fr);
}

.report-container {
  padding: 20px;
}

.report-title {
  font-size: 20px;
}
```

- [ ] **Step 3: 提交**

```bash
git add css/style.css
git commit -m "feat: 添加图表、分析页、报告页 CSS 样式"
```

---

### Task 6: 修改 list.html 添加数据分析按钮

**Files:**
- Modify: `list.html:113-115`

- [ ] **Step 1: 在操作列按钮区域添加"数据分析"按钮**

将 `list.html` 第 113-115 行的操作按钮部分：

```html
            <button class="btn btn-secondary btn-sm" onclick="editItem('${item.id}')">编辑</button>
            ${item.status === 'published' ? `<button class="btn btn-primary btn-sm" onclick="viewPublish('${item.id}')">管理</button>` : ''}
            <button class="btn btn-danger btn-sm" onclick="deleteItem('${item.id}')">删除</button>
```

替换为：

```html
            <button class="btn btn-secondary btn-sm" onclick="editItem('${item.id}')">编辑</button>
            ${item.status === 'published' ? `<button class="btn btn-primary btn-sm" onclick="viewPublish('${item.id}')">管理</button><button class="btn btn-secondary btn-sm" onclick="viewAnalysis('${item.id}')">数据分析</button>` : ''}
            <button class="btn btn-danger btn-sm" onclick="deleteItem('${item.id}')">删除</button>
```

- [ ] **Step 2: 在 script 中添加 viewAnalysis 函数**

在 `deleteItem` 函数之后（第 161 行后）添加：

```js
    function viewAnalysis(id) {
      window.location.href = 'analysis.html?id=' + id;
    }
```

- [ ] **Step 3: 提交**

```bash
git add list.html
git commit -m "feat: 征集列表添加数据分析入口按钮"
```

---

### Task 7: 创建数据分析页 analysis.html

**Files:**
- Create: `analysis.html`
- Create: `js/analysis.js`

数据分析页包含 Tab 切换（数据列表 / 统计图表），概览数字卡片，数据表格，图表展示。

- [ ] **Step 1: 创建 analysis.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>数据分析 - 人民建议征集系统</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <div class="page-wrapper">
    <header class="header">
      <div class="container header-inner">
        <div class="logo">
          <div class="logo-icon">人</div>
          <span class="logo-text">人民建议征集系统</span>
        </div>
        <div class="header-actions">
          <a href="list.html" class="btn btn-secondary btn-sm">返回列表</a>
        </div>
      </div>
    </header>

    <main class="main-content">
      <div class="container">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title" id="pageTitle">数据分析</h2>
          </div>

          <!-- 概览卡片 -->
          <div class="overview-grid" id="overviewGrid">
            <div class="overview-card">
              <div class="overview-value" id="totalCount">0</div>
              <div class="overview-label">回收总量</div>
            </div>
            <div class="overview-card">
              <div class="overview-value" id="todayCount">0</div>
              <div class="overview-label">今日新增</div>
            </div>
            <div class="overview-card">
              <div class="overview-value" id="peopleCount">0</div>
              <div class="overview-label">参与人数</div>
            </div>
            <div class="overview-card">
              <div class="overview-value" id="wordCount">0</div>
              <div class="overview-label">总字数</div>
            </div>
          </div>

          <!-- Tab 栏 -->
          <div class="tab-bar">
            <div class="tab-item active" data-tab="list" onclick="switchTab('list')">数据列表</div>
            <div class="tab-item" data-tab="charts" onclick="switchTab('charts')">统计图表</div>
          </div>

          <!-- 数据列表 Tab -->
          <div id="tabList">
            <div style="overflow-x: auto;">
              <table class="data-table" id="dataTable">
                <thead id="tableHead"></thead>
                <tbody id="tableBody"></tbody>
              </table>
            </div>
            <div id="emptyList" class="empty-state hidden">
              <div class="empty-text">暂无提交数据</div>
            </div>
            <!-- 分页 -->
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;">
              <span id="pageInfo" style="font-size:13px;color:var(--text-secondary);"></span>
              <div style="display:flex;gap:8px;">
                <button class="btn btn-secondary btn-sm" id="btnPrev" onclick="changePage(-1)">上一页</button>
                <button class="btn btn-secondary btn-sm" id="btnNext" onclick="changePage(1)">下一页</button>
              </div>
            </div>
          </div>

          <!-- 统计图表 Tab -->
          <div id="tabCharts" class="hidden">
            <div id="chartsContainer"></div>
          </div>
        </div>

        <!-- 生成报告按钮 -->
        <div class="text-center" style="margin-top:20px;">
          <button class="btn btn-primary btn-lg" onclick="generateReport()">生成 AI 报告</button>
          <div id="existingReports" style="margin-top:16px;"></div>
        </div>

        <div class="text-center mt-24">
          <a href="list.html" class="btn btn-secondary">返回列表</a>
        </div>
      </div>
    </main>
  </div>

  <script src="js/storage.js"></script>
  <script src="js/mock-data.js"></script>
  <script src="js/charts.js"></script>
  <script src="js/analysis.js"></script>
</body>
</html>
```

- [ ] **Step 2: 创建 js/analysis.js**

```js
var AnalysisPage = {
  campaignId: null,
  collection: null,
  submissions: [],
  currentPage: 1,
  pageSize: 10
};

window.addEventListener('load', function() {
  var params = new URLSearchParams(window.location.search);
  AnalysisPage.campaignId = params.get('id');

  if (!AnalysisPage.campaignId) {
    alert('缺少征集 ID');
    window.location.href = 'list.html';
    return;
  }

  AnalysisPage.collection = Storage.getCollection(AnalysisPage.campaignId);
  if (!AnalysisPage.collection) {
    alert('征集不存在');
    window.location.href = 'list.html';
    return;
  }

  document.getElementById('pageTitle').textContent = AnalysisPage.collection.name + ' - 数据分析';

  // 确保 mock 数据
  AnalysisPage.submissions = MockData.ensureMockData(AnalysisPage.campaignId);

  renderOverview();
  renderTable();
  renderExistingReports();
});

function renderOverview() {
  var subs = AnalysisPage.submissions;
  document.getElementById('totalCount').textContent = subs.length;

  var today = new Date().toISOString().split('T')[0];
  var todayCount = subs.filter(function(s) { return s.submitTime && s.submitTime.startsWith(today); }).length;
  document.getElementById('todayCount').textContent = todayCount;

  var names = {};
  subs.forEach(function(s) {
    Object.keys(s.formData || {}).forEach(function(k) {
      if (k.indexOf('姓名') !== -1 || k.indexOf('名字') !== -1) {
        names[s.formData[k]] = true;
      }
    });
  });
  document.getElementById('peopleCount').textContent = Object.keys(names).length || subs.length;

  var totalWords = 0;
  subs.forEach(function(s) {
    Object.values(s.formData || {}).forEach(function(v) {
      if (typeof v === 'string') totalWords += v.length;
    });
  });
  document.getElementById('wordCount').textContent = totalWords > 10000 ? (totalWords / 10000).toFixed(1) + '万' : totalWords;
}

function renderTable() {
  var subs = AnalysisPage.submissions;
  if (subs.length === 0) {
    document.getElementById('emptyList').classList.remove('hidden');
    document.getElementById('dataTable').style.display = 'none';
    document.getElementById('pageInfo').textContent = '';
    return;
  }

  // 收集所有字段名
  var fieldNames = [];
  subs.forEach(function(s) {
    Object.keys(s.formData || {}).forEach(function(k) {
      if (fieldNames.indexOf(k) === -1) fieldNames.push(k);
    });
  });

  // 表头
  var thead = document.getElementById('tableHead');
  thead.innerHTML = '<tr><th>序号</th><th>提交时间</th>' +
    fieldNames.map(function(n) { return '<th>' + n + '</th>'; }).join('') +
    '<th>操作</th></tr>';

  renderTablePage(fieldNames);
}

function renderTablePage(fieldNames) {
  var subs = AnalysisPage.submissions;
  var start = (AnalysisPage.currentPage - 1) * AnalysisPage.pageSize;
  var end = Math.min(start + AnalysisPage.pageSize, subs.length);
  var pageData = subs.slice(start, end);

  var tbody = document.getElementById('tableBody');
  tbody.innerHTML = pageData.map(function(s, idx) {
    return '<tr><td>' + (start + idx + 1) + '</td><td>' + formatTime(s.submitTime) + '</td>' +
      fieldNames.map(function(n) { return '<td title="' + escapeHtml(s.formData[n] || '-') + '">' + escapeHtml(s.formData[n] || '-') + '</td>'; }).join('') +
      '<td><button class="btn btn-danger btn-sm" onclick="deleteRow(\'' + s.id + '\')">删除</button></td></tr>';
  }).join('');

  document.getElementById('pageInfo').textContent = '共 ' + subs.length + ' 条，第 ' + AnalysisPage.currentPage + '/' + Math.ceil(subs.length / AnalysisPage.pageSize) + ' 页';
  document.getElementById('btnPrev').disabled = AnalysisPage.currentPage <= 1;
  document.getElementById('btnNext').disabled = end >= subs.length;
}

function changePage(delta) {
  AnalysisPage.currentPage += delta;
  var fieldNames = [];
  AnalysisPage.submissions.forEach(function(s) {
    Object.keys(s.formData || {}).forEach(function(k) {
      if (fieldNames.indexOf(k) === -1) fieldNames.push(k);
    });
  });
  renderTablePage(fieldNames);
}

function deleteRow(id) {
  if (!confirm('确定删除该条数据？')) return;
  Storage.deleteSubmission(id);
  AnalysisPage.submissions = Storage.getSubmissions(AnalysisPage.campaignId);
  renderOverview();
  renderTable();
}

function switchTab(tab) {
  document.querySelectorAll('.tab-item').forEach(function(t) { t.classList.remove('active'); });
  document.querySelector('[data-tab="' + tab + '"]').classList.add('active');
  document.getElementById('tabList').classList.toggle('hidden', tab !== 'list');
  document.getElementById('tabCharts').classList.toggle('hidden', tab !== 'charts');

  if (tab === 'charts') {
    renderCharts();
  }
}

function renderCharts() {
  var subs = AnalysisPage.submissions;
  var container = document.getElementById('chartsContainer');
  container.innerHTML = '';

  if (subs.length === 0) {
    container.innerHTML = '<div class="empty-state"><div class="empty-text">暂无数据，无法生成图表</div></div>';
    return;
  }

  // 收集所有字段名
  var fieldNames = [];
  subs.forEach(function(s) {
    Object.keys(s.formData || {}).forEach(function(k) {
      if (fieldNames.indexOf(k) === -1) fieldNames.push(k);
    });
  });

  // 每日提交量折线图
  var dateCount = {};
  subs.forEach(function(s) {
    var day = s.submitTime ? s.submitTime.split('T')[0] : '未知';
    dateCount[day] = (dateCount[day] || 0) + 1;
  });
  var sortedDays = Object.keys(dateCount).sort();
  var lineData = sortedDays.map(function(d) {
    return { label: d.substring(5), value: dateCount[d] };
  });
  container.appendChild(createChartCard('每日提交量趋势', lineData, 'line'));

  // 每个字段生成图表
  fieldNames.forEach(function(name) {
    var values = {};
    subs.forEach(function(s) {
      var v = (s.formData || {})[name];
      if (!v) return;
      values[v] = (values[v] || 0) + 1;
    });
    var entries = Object.entries(values).sort(function(a, b) { return b[1] - a[1]; });
    if (entries.length <= 1 || entries.length > 15) return; // 太多或太少不生成
    var chartData = entries.map(function(e) { return { label: e[0], value: e[1] }; });
    var chartType = entries.length <= 6 ? 'pie' : 'bar';
    container.appendChild(createChartCard(name + '分布统计', chartData, chartType));
  });
}

function createChartCard(title, data, defaultType) {
  var card = document.createElement('div');
  card.className = 'chart-card';
  card.innerHTML =
    '<div class="chart-header">' +
      '<div class="chart-title">' + title + '</div>' +
      '<div class="chart-switch">' +
        '<button class="chart-switch-btn' + (defaultType === 'pie' ? ' active' : '') + '" data-type="pie">饼图</button>' +
        '<button class="chart-switch-btn' + (defaultType === 'bar' ? ' active' : '') + '" data-type="bar">柱状图</button>' +
        '<button class="chart-switch-btn' + (defaultType === 'line' ? ' active' : '') + '" data-type="line">折线图</button>' +
      '</div>' +
    '</div>' +
    '<canvas class="chart-canvas"></canvas>';

  var canvas = card.querySelector('canvas');
  var btns = card.querySelectorAll('.chart-switch-btn');

  function drawChart(type) {
    canvas.style.display = 'block';
    canvas.offsetWidth; // force reflow
    if (type === 'pie') Charts.drawPie(canvas, data);
    else if (type === 'bar') Charts.drawBar(canvas, data);
    else Charts.drawLine(canvas, data);
  }

  btns.forEach(function(btn) {
    btn.addEventListener('click', function() {
      btns.forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      drawChart(btn.dataset.type);
    });
  });

  // 延迟绘制确保 canvas 已渲染
  setTimeout(function() { drawChart(defaultType); }, 50);

  return card;
}

function generateReport() {
  window.location.href = 'report.html?id=' + AnalysisPage.campaignId;
}

function renderExistingReports() {
  var reports = Storage.getReports(AnalysisPage.campaignId);
  var container = document.getElementById('existingReports');
  if (reports.length === 0) {
    container.innerHTML = '';
    return;
  }
  container.innerHTML = '<p style="font-size:13px;color:var(--text-secondary);margin-bottom:8px;">已有报告：</p>' +
    reports.map(function(r) {
      return '<div style="display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:8px;">' +
        '<span style="font-size:13px;color:var(--text-primary);">' + r.content.title + '（' + r.generatedAt.split('T')[0] + '）</span>' +
        '<a href="report-view.html?reportId=' + r.id + '" class="btn btn-secondary btn-sm">查看</a>' +
        '</div>';
    }).join('');
}

function formatTime(iso) {
  if (!iso) return '-';
  var d = new Date(iso);
  if (isNaN(d)) return '-';
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0') + ' ' +
    String(d.getHours()).padStart(2, '0') + ':' +
    String(d.getMinutes()).padStart(2, '0');
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
```

- [ ] **Step 3: 提交**

```bash
git add analysis.html js/analysis.js
git commit -m "feat: 添加数据分析页（列表+图表）"
```

---

### Task 8: 创建 AI 报告生成页 report.html

**Files:**
- Create: `report.html`
- Create: `js/report.js`

报告生成页展示加载动画，用 JS 本地分析数据生成结构化报告，然后跳转到 report-view.html。

- [ ] **Step 1: 创建 report.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>生成报告 - 人民建议征集系统</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <div class="page-wrapper">
    <header class="header">
      <div class="container header-inner">
        <div class="logo">
          <div class="logo-icon">人</div>
          <span class="logo-text">人民建议征集系统</span>
        </div>
      </div>
    </header>

    <main class="main-content">
      <div class="container">
        <div class="card">
          <div class="loading-container" id="loadingArea">
            <div class="loading-spinner"></div>
            <div class="loading-text" id="loadingText">正在分析数据...</div>
            <div class="loading-progress">
              <div class="loading-progress-bar" id="progressBar"></div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>

  <script src="js/storage.js"></script>
  <script src="js/mock-data.js"></script>
  <script src="js/report.js"></script>
</body>
</html>
```

- [ ] **Step 2: 创建 js/report.js**

```js
window.addEventListener('load', function() {
  var params = new URLSearchParams(window.location.search);
  var campaignId = params.get('id');
  if (!campaignId) {
    alert('缺少征集 ID');
    window.location.href = 'list.html';
    return;
  }

  var collection = Storage.getCollection(campaignId);
  if (!collection) {
    alert('征集不存在');
    window.location.href = 'list.html';
    return;
  }

  // 确保有 mock 数据
  var submissions = MockData.ensureMockData(campaignId);
  if (submissions.length === 0) {
    alert('暂无提交数据，无法生成报告');
    window.location.href = 'analysis.html?id=' + campaignId;
    return;
  }

  // 分步生成，模拟 loading
  var steps = ['正在收集数据...', '正在统计分析...', '正在生成报告...', '报告生成完毕！'];
  var stepIndex = 0;

  var loadingText = document.getElementById('loadingText');

  function nextStep() {
    if (stepIndex < steps.length) {
      loadingText.textContent = steps[stepIndex];
      stepIndex++;
      setTimeout(nextStep, 500);
    } else {
      var report = generateReport(collection, submissions);
      Storage.saveReport(report);
      window.location.href = 'report-view.html?reportId=' + report.id;
    }
  }

  setTimeout(nextStep, 300);
});

function generateReport(collection, submissions) {
  var total = submissions.length;
  var fields = (collection.pageConfig && collection.pageConfig.fields) || [];
  var enabledFields = fields.filter(function(f) { return f.enabled; });

  // 统计数据
  var fieldStats = {};
  var allText = '';
  enabledFields.forEach(function(field) {
    var values = {};
    submissions.forEach(function(s) {
      var v = (s.formData || {})[field.name];
      if (!v) return;
      values[v] = (values[v] || 0) + 1;
      if (field.name.indexOf('建议') !== -1 || field.name.indexOf('内容') !== -1 || field.name.indexOf('意见') !== -1) {
        allText += v + ' ';
      }
    });
    fieldStats[field.name] = Object.entries(values).sort(function(a, b) { return b[1] - a[1]; });
  });

  // 时间分布
  var dateCount = {};
  submissions.forEach(function(s) {
    var day = s.submitTime ? s.submitTime.split('T')[0] : '未知';
    dateCount[day] = (dateCount[day] || 0) + 1;
  });

  var sortedDates = Object.keys(dateCount).sort();
  var peakDay = sortedDates[0];
  var peakCount = 0;
  sortedDates.forEach(function(d) {
    if (dateCount[d] > peakCount) { peakCount = dateCount[d]; peakDay = d; }
  });

  // 高频词
  var words = allText.replace(/[，。！？、；：""''（）\[\]【】\s]/g, ' ').split(/\s+/).filter(function(w) { return w.length >= 2; });
  var wordCount = {};
  words.forEach(function(w) { wordCount[w] = (wordCount[w] || 0) + 1; });
  var topWords = Object.entries(wordCount).sort(function(a, b) { return b[1] - a[1]; }).slice(0, 10);

  // 构建报告内容
  var name = collection.name || '未命名征集';
  var today = new Date().toISOString().split('T')[0];

  // 一、总体概述
  var overview = '本次"' + name + '"专项征集活动自发起以来，共收到' + total + '条有效建议。';
  overview += '征集期间公众参与积极，日均提交量约' + Math.round(total / Math.max(sortedDates.length, 1)) + '条。';
  overview += '其中' + peakDay + '为提交高峰日，单日收到' + peakCount + '条建议。';

  // 二、详细数据分析
  var dataAnalysis = '';
  enabledFields.forEach(function(field) {
    var stats = fieldStats[field.name];
    if (!stats || stats.length === 0) return;
    dataAnalysis += '<p><strong>' + field.name + '分析：</strong></p>';
    dataAnalysis += '<p>共' + stats.length + '个不同选项。';
    var top3 = stats.slice(0, 3);
    top3.forEach(function(item, idx) {
      dataAnalysis += '第' + (idx + 1) + '名为"' + item[0] + '"（' + item[1] + '条，占比' + Math.round(item[1] / total * 100) + '%）；';
    });
    dataAnalysis += '</p>';
  });

  if (topWords.length > 0) {
    dataAnalysis += '<p><strong>高频关键词：</strong></p><p>';
    topWords.forEach(function(w) {
      dataAnalysis += '<span style="display:inline-block;background:var(--bg-hover);padding:2px 10px;border-radius:12px;margin:4px 4px;font-size:13px;">' + w[0] + '(' + w[1] + ')</span>';
    });
    dataAnalysis += '</p>';
  }

  // 图表数据
  var charts = [];
  enabledFields.forEach(function(field) {
    var stats = fieldStats[field.name];
    if (!stats || stats.length <= 1 || stats.length > 15) return;
    charts.push({
      title: field.name + '分布',
      data: stats.map(function(s) { return { label: s[0], value: s[1] }; }),
      type: stats.length <= 6 ? 'pie' : 'bar'
    });
  });

  // 三、发现问题与改进建议
  var issues = '<p>通过对' + total + '条建议的综合分析，发现以下主要问题和改进方向：</p>';
  issues += '<p><strong>1. 参与度方面：</strong>';
  if (total >= 80) {
    issues += '本次征集参与度较高，公众积极响应。建议继续保持多渠道宣传推广策略。';
  } else if (total >= 50) {
    issues += '本次征集参与度处于中等水平，仍有提升空间。建议加大线上线下宣传力度，扩大征集覆盖面。';
  } else {
    issues += '本次征集参与度偏低，建议优化征集方式，增加互动环节，提高公众参与积极性。';
  }
  issues += '</p>';

  if (topWords.length > 0) {
    issues += '<p><strong>2. 热点关注：</strong>群众最关心的问题集中在"' + topWords[0][0] + '"等方面，';
    issues += '建议相关部门针对这些热点问题制定专项解决方案。</p>';
  }

  issues += '<p><strong>3. 改进建议：</strong></p>';
  issues += '<p>- 建议建立建议反馈机制，及时回应群众关切</p>';
  issues += '<p>- 建议加强数据分析和趋势监测，提前预判问题</p>';
  issues += '<p>- 建议定期发布征集成果，增强公众参与信心</p>';

  // 四、核心建议结论与未来展望
  var conclusion = '<p>综合本次"' + name + '"征集活动的数据分析结果，核心结论如下：</p>';
  conclusion += '<p>1. 征集活动共收集' + total + '条有效建议，数据样本充分，分析结果具有参考价值。</p>';

  enabledFields.slice(0, 2).forEach(function(field) {
    var stats = fieldStats[field.name];
    if (stats && stats.length > 0) {
      conclusion += '<p>2. 从' + field.name + '维度看，"' + stats[0][0] + '"占比最高（' + Math.round(stats[0][1] / total * 100) + '%），';
      conclusion += '是后续工作的重点关注方向。</p>';
    }
  });

  conclusion += '<p>3. 未来建议继续开展此类征集活动，并在此基础上优化征集渠道、提升数据分析能力，';
  conclusion += '为科学决策提供更加全面、准确的数据支撑。</p>';

  var report = {
    id: 'rpt_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9),
    campaignId: collection.id,
    generatedAt: new Date().toISOString(),
    content: {
      title: name + ' - 征集数据分析报告',
      date: today,
      overview: overview,
      dataAnalysis: dataAnalysis,
      charts: charts,
      issuesAndSuggestions: issues,
      conclusion: conclusion
    }
  };

  return report;
}
```

- [ ] **Step 3: 提交**

```bash
git add report.html js/report.js
git commit -m "feat: 添加 AI 报告生成页（前端本地分析）"
```

---

### Task 9: 创建报告查看与导出页 report-view.html

**Files:**
- Create: `report-view.html`

展示报告内容，支持图片和 PDF 导出。

- [ ] **Step 1: 创建 report-view.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>分析报告 - 人民建议征集系统</title>
  <link rel="stylesheet" href="css/style.css">
  <script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"></script>
</head>
<body>
  <div class="page-wrapper">
    <header class="header">
      <div class="container header-inner">
        <div class="logo">
          <div class="logo-icon">人</div>
          <span class="logo-text">人民建议征集系统</span>
        </div>
        <div class="header-actions">
          <a id="backLink" href="list.html" class="btn btn-secondary btn-sm">返回列表</a>
        </div>
      </div>
    </header>

    <main class="main-content">
      <div class="container">
        <!-- 操作按钮 -->
        <div class="report-actions" style="margin-top:0;margin-bottom:20px;border:none;padding:0;">
          <button class="btn btn-primary" onclick="exportImage()">下载图片</button>
          <button class="btn btn-primary" onclick="exportPDF()">下载 PDF</button>
          <a id="analysisLink" href="#" class="btn btn-secondary">返回数据分析</a>
        </div>

        <!-- 报告内容 -->
        <div id="reportContent" class="report-container">
          <div class="report-header">
            <h1 class="report-title" id="reportTitle">-</h1>
            <p class="report-date" id="reportDate">-</p>
          </div>

          <div class="report-section">
            <h2 class="report-section-title">一、总体概述</h2>
            <div class="report-content" id="reportOverview"></div>
          </div>

          <div class="report-section">
            <h2 class="report-section-title">二、详细数据分析</h2>
            <div class="report-content" id="reportDataAnalysis"></div>
            <div id="reportCharts" style="margin-top:16px;"></div>
          </div>

          <div class="report-section">
            <h2 class="report-section-title">三、发现问题与改进建议</h2>
            <div class="report-content" id="reportIssues"></div>
          </div>

          <div class="report-section">
            <h2 class="report-section-title">四、核心建议结论与未来展望</h2>
            <div class="report-content" id="reportConclusion"></div>
          </div>
        </div>
      </div>
    </main>
  </div>

  <script src="js/storage.js"></script>
  <script src="js/charts.js"></script>
  <script>
    var currentReport = null;

    window.addEventListener('load', function() {
      var params = new URLSearchParams(window.location.search);
      var reportId = params.get('reportId');
      if (!reportId) {
        alert('缺少报告 ID');
        window.location.href = 'list.html';
        return;
      }

      currentReport = Storage.getReport(reportId);
      if (!currentReport) {
        alert('报告不存在');
        window.location.href = 'list.html';
        return;
      }

      document.getElementById('backLink').href = 'analysis.html?id=' + currentReport.campaignId;
      document.getElementById('analysisLink').href = 'analysis.html?id=' + currentReport.campaignId;

      renderReport();
    });

    function renderReport() {
      var content = currentReport.content;
      document.title = content.title + ' - 人民建议征集系统';
      document.getElementById('reportTitle').textContent = content.title;
      document.getElementById('reportDate').textContent = '生成日期：' + content.date;
      document.getElementById('reportOverview').innerHTML = content.overview;
      document.getElementById('reportDataAnalysis').innerHTML = content.dataAnalysis;
      document.getElementById('reportIssues').innerHTML = content.issuesAndSuggestions;
      document.getElementById('reportConclusion').innerHTML = content.conclusion;

      // 渲染图表
      var chartsContainer = document.getElementById('reportCharts');
      (content.charts || []).forEach(function(chartInfo) {
        var card = document.createElement('div');
        card.className = 'chart-card';
        card.innerHTML = '<div class="chart-header"><div class="chart-title">' + chartInfo.title + '</div></div><canvas class="chart-canvas"></canvas>';
        chartsContainer.appendChild(card);

        var canvas = card.querySelector('canvas');
        setTimeout(function() {
          if (chartInfo.type === 'pie') Charts.drawPie(canvas, chartInfo.data);
          else if (chartInfo.type === 'bar') Charts.drawBar(canvas, chartInfo.data);
          else Charts.drawLine(canvas, chartInfo.data);
        }, 100);
      });
    }

    function exportImage() {
      var el = document.getElementById('reportContent');
      html2canvas(el, { scale: 2, useCORS: true }).then(function(canvas) {
        var link = document.createElement('a');
        link.download = (currentReport.content.title || '报告') + '.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
      });
    }

    function exportPDF() {
      var el = document.getElementById('reportContent');
      html2canvas(el, { scale: 2, useCORS: true }).then(function(canvas) {
        var jsPDF = window.jspdf.jsPDF;
        var imgWidth = 210;
        var pageHeight = 297;
        var imgHeight = canvas.height * imgWidth / canvas.width;
        var heightLeft = imgHeight;
        var position = 0;

        var pdf = new jsPDF('p', 'mm', 'a4');
        var imgData = canvas.toDataURL('image/png');

        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;

        while (heightLeft > 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }

        pdf.save((currentReport.content.title || '报告') + '.pdf');
      });
    }
  </script>
</body>
</html>
```

- [ ] **Step 2: 提交**

```bash
git add report-view.html
git commit -m "feat: 添加报告查看与导出页（图片/PDF）"
```

---

### Task 10: 改造 publish.html 海报生成功能

**Files:**
- Modify: `publish.html`

将海报生成从空壳改为真实功能，使用 html2canvas 截图生成海报。

- [ ] **Step 1: 在 publish.html head 中添加 html2canvas CDN**

在 `<link rel="stylesheet" href="css/style.css">` 之后添加：

```html
  <script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"></script>
```

- [ ] **Step 2: 在 publish.html 末尾 `</body>` 之前添加海报模板容器**

在最后一个 `</script>` 和 `</body>` 之间添加：

```html
  <!-- 海报模板（隐藏） -->
  <div class="poster-canvas-wrap" id="posterCanvasWrap">
    <div id="posterTemplate" class="poster-template" style="width:600px;height:800px;"></div>
  </div>
```

- [ ] **Step 3: 替换 generatePoster 函数**

将 publish.html 中第 407-409 行的 `generatePoster` 函数：

```js
    function generatePoster() {
      alert('海报生成功能开发中...');
    }
```

替换为：

```js
    function generatePoster() {
      var selected = document.querySelector('.poster-item.selected');
      var type = selected ? selected.dataset.poster : 'vertical';

      var widths = { vertical: 600, horizontal: 800, square: 700 };
      var heights = { vertical: 800, horizontal: 600, square: 700 };
      var gradients = {
        blue: 'linear-gradient(135deg, #1a5fb4, #3584e4)',
        red: 'linear-gradient(135deg, #c01c28, #e01b24)',
        green: 'linear-gradient(135deg, #1b8a5b, #2ec27e)'
      };

      var theme = currentCollection.template || 'blue';
      var bg = gradients[theme] || gradients.blue;

      var tmpl = document.getElementById('posterTemplate');
      tmpl.style.width = widths[type] + 'px';
      tmpl.style.height = heights[type] + 'px';
      tmpl.style.background = bg;

      var qrImg = document.querySelector('#qrcode img') || document.querySelector('#qrcode canvas');
      var qrHtml = '';
      if (qrImg) {
        if (qrImg.tagName === 'IMG') {
          qrHtml = '<img src="' + qrImg.src + '" style="width:120px;height:120px;border-radius:8px;" crossorigin="anonymous">';
        } else {
          qrHtml = '<img src="' + qrImg.toDataURL() + '" style="width:120px;height:120px;border-radius:8px;">';
        }
      }

      tmpl.innerHTML =
        '<div class="pt-name">' + (currentCollection.name || '人民建议征集') + '</div>' +
        '<div class="pt-publisher">' + (currentCollection.publisher || '') + '</div>' +
        '<div class="pt-qr">' + qrHtml + '</div>' +
        '<div class="pt-tip">扫码参与征集</div>';

      document.getElementById('posterCanvasWrap').style.display = 'block';

      html2canvas(tmpl, { scale: 2, useCORS: true }).then(function(canvas) {
        document.getElementById('posterCanvasWrap').style.display = 'none';
        var link = document.createElement('a');
        link.download = (currentCollection.name || '征集海报') + '.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
      }).catch(function() {
        document.getElementById('posterCanvasWrap').style.display = 'none';
        alert('海报生成失败，请重试');
      });
    }
```

- [ ] **Step 4: 提交**

```bash
git add publish.html
git commit -m "feat: 实现海报生成功能（html2canvas 截图）"
```

---

### Task 11: 修复 list.html 中"数据分析"按钮对已发布征集的条件判断

**Files:**
- Modify: `list.html`

在 list.html 中，确保"数据分析"按钮只对已发布征集显示，且 URL 使用 id 参数传递。

- [ ] **Step 1: 验证 Task 6 的改动**

确认 list.html 中操作列的代码已正确添加"数据分析"按钮：
- 只在 `item.status === 'published'` 时显示
- 点击跳转 `analysis.html?id=xxx`

在浏览器中打开 list.html，创建一个征集并发布，确认：
1. "数据分析"按钮只在已发布状态显示
2. 点击后跳转到 analysis.html 并正确显示数据

- [ ] **Step 2: 修复 publish.html 中"查看详情"链接**

在 `publish.html` 第 138 行，将数据统计区域的"查看详情"链接改为跳转到 analysis.html：

将：
```html
            <a href="#" class="btn btn-secondary btn-sm">查看详情</a>
```
改为：
```html
            <a id="analysisLink" href="#" class="btn btn-secondary btn-sm">查看详情</a>
```

在 `generateShareInfo` 函数末尾添加：
```js
      document.getElementById('analysisLink').href = 'analysis.html?id=' + currentCollection.id;
```

- [ ] **Step 3: 提交**

```bash
git add list.html publish.html
git commit -m "fix: 完善数据分析导航链接"
```

---

### Task 12: 端到端测试与修复

**Files:**
- May modify any files as needed

完整走一遍流程，确保所有功能正常工作。

- [ ] **Step 1: 创建征集并发布**

1. 打开 `list.html`，点击"新建征集"
2. 填写基础信息，选择模板，勾选选项，保存
3. 配置页面（添加几个表单字段），保存
4. 发布征集

- [ ] **Step 2: 测试数据分析页**

1. 返回列表，点击已发布征集的"数据分析"按钮
2. 确认概览数字卡片有值（不是全0）
3. 切换到"统计图表"Tab，确认饼图/柱状图/折线图正常显示
4. 切换图表类型，确认可正常切换

- [ ] **Step 3: 测试 AI 报告生成**

1. 点击"生成 AI 报告"
2. 确认 loading 动画正常显示
3. 自动跳转到 report-view.html
4. 确认报告内容完整（标题、日期、四个章节）

- [ ] **Step 4: 测试报告导出**

1. 点击"下载图片"，确认 PNG 正常下载
2. 点击"下载 PDF"，确认 PDF 正常下载

- [ ] **Step 5: 测试海报生成**

1. 返回已发布征集的管理页
2. 选择海报样式，点击"生成海报"
3. 确认海报图片正常下载

- [ ] **Step 6: 修复发现的问题**

记录测试中发现的所有问题并逐一修复。

- [ ] **Step 7: 最终提交**

```bash
git add -A
git commit -m "fix: 端到端测试修复"
```
