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

  var submissions = MockData.ensureMockData(campaignId);
  if (submissions.length === 0) {
    alert('暂无提交数据，无法生成报告');
    window.location.href = 'analysis.html?id=' + campaignId;
    return;
  }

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

  var words = allText.replace(/[，。！？、；：""''（）\[\]【】\s]/g, ' ').split(/\s+/).filter(function(w) { return w.length >= 2; });
  var wordCount = {};
  words.forEach(function(w) { wordCount[w] = (wordCount[w] || 0) + 1; });
  var topWords = Object.entries(wordCount).sort(function(a, b) { return b[1] - a[1]; }).slice(0, 10);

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
