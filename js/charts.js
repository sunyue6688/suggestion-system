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

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();

    ctx.fillStyle = '#1c1c1c';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(total, cx, cy - 8);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#8e8e8e';
    ctx.fillText('总计', cx, cy + 12);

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

      ctx.fillStyle = '#1c1c1c';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.value, x + barW / 2, y - 6);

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

    var gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
    gradient.addColorStop(0, 'rgba(26, 95, 180, 0.2)');
    gradient.addColorStop(1, 'rgba(26, 95, 180, 0)');

    var points = data.map(function(item, idx) {
      return {
        x: padding.left + stepX * idx,
        y: padding.top + chartH - (item.value / maxVal) * chartH
      };
    });

    ctx.beginPath();
    ctx.moveTo(points[0].x, padding.top + chartH);
    points.forEach(function(p) { ctx.lineTo(p.x, p.y); });
    ctx.lineTo(points[points.length - 1].x, padding.top + chartH);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.forEach(function(p) { ctx.lineTo(p.x, p.y); });
    ctx.strokeStyle = '#1a5fb4';
    ctx.lineWidth = 2;
    ctx.stroke();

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
