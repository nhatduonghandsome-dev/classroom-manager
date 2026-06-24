// ============================================================
// Dashboard - Trang tổng quan
// ============================================================
const Dashboard = (() => {
  function render() {
    const students = Store.getStudents();
    const classes = Store.getClasses();
    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Today attendance
    const todayAttendance = Store.getAttendanceByDate(today, 'all');
    const presentToday = todayAttendance.filter(a => a.status === 'present' || a.status === 'late').length;

    // Payment summary
    const paymentSummary = Store.getMonthlyPaymentSummary(currentMonth, currentYear, 'all');

    // Alerts
    const alerts = buildAlerts(students, currentMonth, currentYear);

    return `
      <div class="page-header">
        <h1>📊 Tổng Quan</h1>
        <p class="page-subtitle">Xin chào! Hôm nay là ${formatDateVN(today)}</p>
      </div>

      <!-- Stats Cards -->
      <div class="stats-grid">
        <div class="stat-card anim-item">
          <div class="stat-icon primary">👨‍🎓</div>
          <div class="stat-info">
            <div class="stat-value">${students.length}</div>
            <div class="stat-label">Tổng học sinh</div>
          </div>
        </div>
        <div class="stat-card anim-item">
          <div class="stat-icon success">✅</div>
          <div class="stat-info">
            <div class="stat-value">${presentToday}/${students.length}</div>
            <div class="stat-label">Có mặt hôm nay</div>
          </div>
        </div>
        <div class="stat-card anim-item">
          <div class="stat-icon info">💰</div>
          <div class="stat-info">
            <div class="stat-value">${formatMoney(paymentSummary.totalPaid)}</div>
            <div class="stat-label">Thu tháng ${currentMonth}</div>
          </div>
        </div>
        <div class="stat-card anim-item">
          <div class="stat-icon ${paymentSummary.unpaidCount > 0 ? 'danger' : 'success'}">
            ${paymentSummary.unpaidCount > 0 ? '⚠️' : '🎉'}
          </div>
          <div class="stat-info">
            <div class="stat-value">${paymentSummary.unpaidCount}</div>
            <div class="stat-label">Chưa đóng phí</div>
          </div>
        </div>
      </div>

      <!-- Charts & Alerts -->
      <div class="two-col-wide">
        <!-- Attendance Chart -->
        <div class="card anim-item" style="animation-delay:0.2s">
          <div class="card-header">
            <span class="card-title">📈 Điểm danh 7 ngày qua</span>
            <div class="select-wrapper">
              <select id="chart-class-filter" onchange="Dashboard.updateChart()">
                <option value="all">Tất cả lớp</option>
                ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
              </select>
            </div>
          </div>
          <div id="attendance-chart" class="chart-container">
            ${renderChart('all')}
          </div>
        </div>

        <!-- Alerts -->
        <div class="card anim-item" style="animation-delay:0.25s">
          <div class="card-header">
            <span class="card-title">🔔 Cảnh Báo</span>
          </div>
          <div class="alert-list" id="dashboard-alerts">
            ${alerts.length === 0
              ? '<div class="empty-state"><div class="empty-icon">🎉</div><p>Không có cảnh báo nào!</p></div>'
              : alerts.map(a => `
                <div class="alert-item">
                  <div class="alert-dot ${a.type}"></div>
                  <span class="alert-text">${a.text}</span>
                </div>
              `).join('')
            }
          </div>
        </div>
      </div>

      <!-- Quick Info: Classes -->
      <div style="margin-top: var(--space-xl)">
        <div class="card anim-item" style="animation-delay:0.3s">
          <div class="card-header">
            <span class="card-title">📚 Danh Sách Lớp Học</span>
            <button class="btn btn-sm btn-primary" onclick="App.openClassModal()">+ Thêm lớp</button>
          </div>
          ${classes.length === 0
            ? '<div class="empty-state"><div class="empty-icon">📚</div><h3>Chưa có lớp học</h3><p>Hãy thêm lớp học đầu tiên để bắt đầu!</p></div>'
            : `<table class="data-table">
              <thead>
                <tr>
                  <th>Tên lớp</th>
                  <th>Lịch học</th>
                  <th>Học phí</th>
                  <th>Sĩ số</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${classes.map(c => {
                  const count = Store.getStudentsByClass(c.id).length;
                  return `
                    <tr>
                      <td><strong>${c.name}</strong></td>
                      <td style="color:var(--text-secondary)">${c.schedule || '—'}</td>
                      <td class="money">${formatMoney(c.fee)}</td>
                      <td>${count} học sinh</td>
                      <td>
                        <div class="data-actions">
                          <button class="btn btn-ghost btn-icon" onclick="App.openClassModal('${c.id}')" title="Sửa">✏️</button>
                          <button class="btn btn-ghost btn-icon" onclick="App.deleteClass('${c.id}')" title="Xóa">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>`
          }
        </div>
      </div>
    `;
  }

  function renderChart(classId) {
    const data = Store.getAttendanceLast7Days(classId);
    const maxTotal = Math.max(...data.map(d => d.total), 1);

    return `
      <div class="chart-bars">
        ${data.map(d => {
          const pct = d.total ? Math.round((d.present + d.late) / d.total * 100) : 0;
          const height = d.total ? Math.max(8, (d.present + d.late) / maxTotal * 150) : 4;
          return `
            <div class="chart-bar-group">
              <div class="chart-bar-value">${d.total ? pct + '%' : '—'}</div>
              <div class="chart-bar" style="height:${height}px" title="${d.date}: ${d.present + d.late}/${d.total} có mặt"></div>
              <div class="chart-bar-label">${d.dayName}<br><small>${d.dayNum}</small></div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function updateChart() {
    const classId = document.getElementById('chart-class-filter').value;
    document.getElementById('attendance-chart').innerHTML = renderChart(classId);
  }

  function buildAlerts(students, month, year) {
    const alerts = [];

    // Students with low attendance
    students.forEach(s => {
      const stats = Store.getAttendanceStats(s.id);
      if (stats.total >= 5 && stats.rate < 60) {
        alerts.push({
          type: 'danger',
          text: `${s.name} — chuyên cần thấp (${stats.rate}%)`
        });
      }
    });

    // Students who haven't paid
    students.forEach(s => {
      const ps = Store.getStudentPaymentStatus(s.id, month, year);
      if (ps.status === 'unpaid' && ps.fee > 0) {
        alerts.push({
          type: 'warning',
          text: `${s.name} — chưa đóng học phí tháng ${month}`
        });
      }
    });

    // Limit alerts
    return alerts.slice(0, 10);
  }

  // Public
  return { render, updateChart };
})();

// ---- Helper functions (global) ----
function formatMoney(amount) {
  if (!amount && amount !== 0) return '0₫';
  return new Intl.NumberFormat('vi-VN').format(amount) + '₫';
}

function formatDateVN(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  const days = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return `${days[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function formatDateShort(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}
