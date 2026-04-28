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

  var fieldNames = [];
  subs.forEach(function(s) {
    Object.keys(s.formData || {}).forEach(function(k) {
      if (fieldNames.indexOf(k) === -1) fieldNames.push(k);
    });
  });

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
    if (entries.length <= 1 || entries.length > 15) return;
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
    canvas.offsetWidth;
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
