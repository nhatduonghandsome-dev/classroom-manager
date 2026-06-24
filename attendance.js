// ============================================================
// Attendance - Điểm danh
// ============================================================
const Attendance = (() => {
  let selectedDate = new Date().toISOString().split('T')[0];
  let selectedClass = '';
  let viewMode = 'mark'; // 'mark' or 'history'

  function render() {
    const classes = Store.getClasses();
    if (!selectedClass && classes.length > 0) {
      selectedClass = classes[0].id;
    }

    return `
      <div class="page-header">
        <h1>📋 Điểm Danh</h1>
        <p class="page-subtitle">Theo dõi sự hiện diện của học sinh</p>
      </div>

      <div class="toolbar">
        <div class="select-wrapper">
          <select id="att-class" onchange="Attendance.onClassChange(this.value)">
            ${classes.map(c => `<option value="${c.id}" ${selectedClass === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
          </select>
        </div>
        <input type="date" class="form-input" style="width:auto" id="att-date"
               value="${selectedDate}" onchange="Attendance.onDateChange(this.value)">

        <div class="toolbar-spacer"></div>

        <button class="btn ${viewMode === 'mark' ? 'btn-primary' : 'btn-secondary'}"
                onclick="Attendance.switchView('mark')">📝 Điểm danh</button>
        <button class="btn ${viewMode === 'history' ? 'btn-primary' : 'btn-secondary'}"
                onclick="Attendance.switchView('history')">📊 Lịch sử</button>
      </div>

      <div id="attendance-content">
        ${viewMode === 'mark' ? renderMarkView() : renderHistoryView()}
      </div>
    `;
  }

  function renderMarkView() {
    if (!selectedClass) {
      return '<div class="empty-state"><div class="empty-icon">📚</div><h3>Chọn lớp</h3><p>Vui lòng tạo hoặc chọn một lớp học để điểm danh</p></div>';
    }

    const students = Store.getStudentsByClass(selectedClass);
    const existing = Store.getAttendanceByDate(selectedDate, selectedClass);
    const summary = Store.getAttendanceSummaryByDate(selectedDate, selectedClass);

    if (students.length === 0) {
      return '<div class="empty-state"><div class="empty-icon">👨‍🎓</div><h3>Lớp chưa có học sinh</h3><p>Hãy thêm học sinh vào lớp này trước</p></div>';
    }

    const statusMap = {
      present: { label: 'Có mặt', cls: 'active-present' },
      absent: { label: 'Vắng', cls: 'active-absent' },
      late: { label: 'Muộn', cls: 'active-late' },
      excused: { label: 'Có phép', cls: 'active-excused' }
    };

    return `
      <!-- Summary -->
      <div class="stats-grid" style="grid-template-columns: repeat(4, 1fr); margin-bottom:var(--space-lg)">
        <div class="stat-card anim-item">
          <div class="stat-info">
            <div class="stat-value" style="color:var(--success)">${summary.present}</div>
            <div class="stat-label">Có mặt</div>
          </div>
        </div>
        <div class="stat-card anim-item">
          <div class="stat-info">
            <div class="stat-value" style="color:var(--danger)">${summary.absent}</div>
            <div class="stat-label">Vắng</div>
          </div>
        </div>
        <div class="stat-card anim-item">
          <div class="stat-info">
            <div class="stat-value" style="color:var(--warning)">${summary.late}</div>
            <div class="stat-label">Đi muộn</div>
          </div>
        </div>
        <div class="stat-card anim-item">
          <div class="stat-info">
            <div class="stat-value" style="color:var(--info)">${summary.excused}</div>
            <div class="stat-label">Có phép</div>
          </div>
        </div>
      </div>

      <!-- Quick actions -->
      <div style="display:flex;gap:var(--space-sm);margin-bottom:var(--space-lg)">
        <button class="btn btn-success btn-sm" onclick="Attendance.markAll('present')">✅ Tất cả có mặt</button>
        <button class="btn btn-secondary btn-sm" onclick="Attendance.markAll('absent')">❌ Tất cả vắng</button>
      </div>

      <!-- Student List -->
      <div class="table-container">
        <div class="attendance-grid" style="padding:var(--space-sm) 0">
          ${students.map((s, i) => {
            const record = existing.find(r => r.studentId === s.id);
            const currentStatus = record ? record.status : '';
            return `
              <div class="attendance-row" data-student-id="${s.id}">
                <span class="student-num">${i + 1}</span>
                <span class="student-name">${s.name}</span>
                <div class="status-buttons">
                  ${['present', 'absent', 'late', 'excused'].map(status => {
                    const info = statusMap[status];
                    return `<button class="status-btn ${currentStatus === status ? info.cls : ''}"
                              onclick="Attendance.mark('${s.id}', '${status}')">${info.label}</button>`;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderHistoryView() {
    if (!selectedClass) {
      return '<div class="empty-state"><div class="empty-icon">📊</div><h3>Chọn lớp</h3></div>';
    }

    const students = Store.getStudentsByClass(selectedClass);

    // Get last 10 unique dates
    const allAttendance = Store.getAttendance()
      .filter(a => a.classId === selectedClass)
      .sort((a, b) => b.date.localeCompare(a.date));
    const dates = [...new Set(allAttendance.map(a => a.date))].slice(0, 10);

    if (dates.length === 0) {
      return '<div class="empty-state"><div class="empty-icon">📊</div><h3>Chưa có dữ liệu</h3><p>Hãy điểm danh lần đầu tiên</p></div>';
    }

    const statusIcon = { present: '✅', absent: '❌', late: '⏰', excused: '📋' };

    return `
      <div class="table-container" style="overflow-x:auto">
        <table class="data-table">
          <thead>
            <tr>
              <th style="position:sticky;left:0;background:var(--bg-secondary);z-index:1">Học sinh</th>
              <th>Tỷ lệ</th>
              ${dates.map(d => `<th style="text-align:center">${d.slice(5)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${students.map(s => {
              const stats = Store.getAttendanceStats(s.id);
              return `
                <tr>
                  <td style="position:sticky;left:0;background:var(--surface);z-index:1;white-space:nowrap">
                    <strong>${s.name}</strong>
                  </td>
                  <td>
                    <span class="badge ${stats.rate >= 80 ? 'badge-success' : stats.rate >= 60 ? 'badge-warning' : 'badge-danger'}">
                      ${stats.rate}%
                    </span>
                  </td>
                  ${dates.map(d => {
                    const record = allAttendance.find(a => a.studentId === s.id && a.date === d);
                    return `<td style="text-align:center">${record ? statusIcon[record.status] || '—' : '—'}</td>`;
                  }).join('')}
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function onClassChange(classId) {
    selectedClass = classId;
    App.refreshPage();
  }

  function onDateChange(date) {
    selectedDate = date;
    App.refreshPage();
  }

  function switchView(mode) {
    viewMode = mode;
    App.refreshPage();
  }

  function mark(studentId, status) {
    Store.setAttendance(studentId, selectedClass, selectedDate, status);

    // Update UI without full re-render
    const row = document.querySelector(`[data-student-id="${studentId}"]`);
    if (row) {
      row.querySelectorAll('.status-btn').forEach(btn => {
        btn.className = 'status-btn';
      });
      const statusClasses = { present: 'active-present', absent: 'active-absent', late: 'active-late', excused: 'active-excused' };
      const buttons = row.querySelectorAll('.status-btn');
      const idx = ['present', 'absent', 'late', 'excused'].indexOf(status);
      if (idx >= 0 && buttons[idx]) {
        buttons[idx].classList.add(statusClasses[status]);
      }
    }

    // Update summary stats
    updateSummaryStats();
  }

  function markAll(status) {
    Store.bulkSetAttendance(selectedClass, selectedDate, status);
    App.toast(status === 'present' ? 'Đã điểm danh tất cả có mặt!' : 'Đã đánh dấu tất cả vắng!', 'success');
    App.refreshPage();
  }

  function updateSummaryStats() {
    const summary = Store.getAttendanceSummaryByDate(selectedDate, selectedClass);
    const values = document.querySelectorAll('.stats-grid .stat-value');
    if (values.length >= 4) {
      values[0].textContent = summary.present;
      values[1].textContent = summary.absent;
      values[2].textContent = summary.late;
      values[3].textContent = summary.excused;
    }
  }

  return {
    render, onClassChange, onDateChange, switchView,
    mark, markAll
  };
})();
