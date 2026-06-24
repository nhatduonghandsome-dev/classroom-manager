// ============================================================
// Payments - Quản lý học phí
// ============================================================
const Payments = (() => {
  const now = new Date();
  let selectedMonth = now.getMonth() + 1;
  let selectedYear = now.getFullYear();
  let selectedClass = 'all';

  function render() {
    const classes = Store.getClasses();
    const summary = Store.getMonthlyPaymentSummary(selectedMonth, selectedYear, selectedClass);
    const students = selectedClass === 'all' ? Store.getStudents() : Store.getStudentsByClass(selectedClass);

    return `
      <div class="page-header">
        <h1>💰 Quản Lý Học Phí</h1>
        <p class="page-subtitle">Theo dõi và ghi nhận thanh toán học phí</p>
      </div>

      <div class="toolbar">
        <div class="select-wrapper">
          <select id="pay-class" onchange="Payments.onClassChange(this.value)">
            <option value="all" ${selectedClass === 'all' ? 'selected' : ''}>Tất cả lớp</option>
            ${classes.map(c => `<option value="${c.id}" ${selectedClass === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
          </select>
        </div>
        <div class="select-wrapper">
          <select id="pay-month" onchange="Payments.onMonthChange(this.value)">
            ${Array.from({length: 12}, (_, i) => i + 1).map(m =>
              `<option value="${m}" ${selectedMonth === m ? 'selected' : ''}>Tháng ${m}</option>`
            ).join('')}
          </select>
        </div>
        <div class="select-wrapper">
          <select id="pay-year" onchange="Payments.onYearChange(this.value)">
            ${[2025, 2026, 2027].map(y =>
              `<option value="${y}" ${selectedYear === y ? 'selected' : ''}>${y}</option>`
            ).join('')}
          </select>
        </div>
        <div class="toolbar-spacer"></div>
        <button class="btn btn-primary" onclick="Payments.openPaymentModal()">+ Ghi nhận thanh toán</button>
      </div>

      <!-- Summary Cards -->
      <div class="stats-grid">
        <div class="stat-card anim-item">
          <div class="stat-icon info">📊</div>
          <div class="stat-info">
            <div class="stat-value">${formatMoney(summary.totalFee)}</div>
            <div class="stat-label">Tổng cần thu</div>
          </div>
        </div>
        <div class="stat-card anim-item">
          <div class="stat-icon success">💵</div>
          <div class="stat-info">
            <div class="stat-value">${formatMoney(summary.totalPaid)}</div>
            <div class="stat-label">Đã thu</div>
          </div>
        </div>
        <div class="stat-card anim-item">
          <div class="stat-icon ${summary.totalFee - summary.totalPaid > 0 ? 'danger' : 'success'}">
            ${summary.totalFee - summary.totalPaid > 0 ? '📉' : '✅'}
          </div>
          <div class="stat-info">
            <div class="stat-value">${formatMoney(Math.max(0, summary.totalFee - summary.totalPaid))}</div>
            <div class="stat-label">Còn thiếu</div>
          </div>
        </div>
        <div class="stat-card anim-item">
          <div class="stat-icon primary">📈</div>
          <div class="stat-info">
            <div class="stat-value">${summary.paidCount}/${summary.totalStudents}</div>
            <div class="stat-label">Đã đóng đủ</div>
          </div>
        </div>
      </div>

      <!-- Student Payment Table -->
      <div class="table-container">
        ${students.length === 0
          ? '<div class="table-empty"><div class="empty-icon">💰</div><p>Không có học sinh nào</p></div>'
          : `<table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Học sinh</th>
                <th>Lớp</th>
                <th>Học phí</th>
                <th>Đã đóng</th>
                <th>Còn nợ</th>
                <th>Trạng thái</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${students.map((s, i) => {
                const cls = Store.getClassById(s.classId);
                const ps = Store.getStudentPaymentStatus(s.id, selectedMonth, selectedYear);
                const statusLabels = { paid: 'Đã đóng đủ', partial: 'Đóng một phần', unpaid: 'Chưa đóng' };
                const statusBadges = { paid: 'badge-success', partial: 'badge-warning', unpaid: 'badge-danger' };
                return `
                  <tr>
                    <td style="color:var(--text-muted)">${i + 1}</td>
                    <td><strong>${s.name}</strong></td>
                    <td><span class="badge badge-primary">${cls ? cls.name : '—'}</span></td>
                    <td class="money">${formatMoney(ps.fee)}</td>
                    <td class="money positive">${formatMoney(ps.paid)}</td>
                    <td class="money ${ps.remaining > 0 ? 'negative' : ''}">${formatMoney(ps.remaining)}</td>
                    <td>
                      <span class="badge ${statusBadges[ps.status]}">${statusLabels[ps.status]}</span>
                    </td>
                    <td>
                      <div class="data-actions">
                        <button class="btn btn-ghost btn-icon" onclick="Payments.openPaymentModal('${s.id}')" title="Ghi nhận thanh toán">💵</button>
                        <button class="btn btn-ghost btn-icon" onclick="Students.showDetail('${s.id}')" title="Xem chi tiết">👁️</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>`
        }
      </div>
    `;
  }

  function onClassChange(classId) {
    selectedClass = classId;
    App.refreshPage();
  }

  function onMonthChange(month) {
    selectedMonth = parseInt(month);
    App.refreshPage();
  }

  function onYearChange(year) {
    selectedYear = parseInt(year);
    App.refreshPage();
  }

  // ---- Payment Modal ----
  function openPaymentModal(studentId) {
    const students = Store.getStudents();
    const student = studentId ? Store.getStudentById(studentId) : null;
    const cls = student ? Store.getClassById(student.classId) : null;
    const suggestedAmount = cls ? cls.fee : '';

    App.showModal(`
      <div class="modal-header">
        <span class="modal-title">💵 Ghi Nhận Thanh Toán</span>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <form id="payment-form" onsubmit="Payments.savePayment(event)">
          <div class="form-group">
            <label class="form-label">Học sinh *</label>
            <select class="form-select" name="studentId" required ${studentId ? 'disabled' : ''} onchange="Payments.onStudentSelect(this.value)">
              <option value="">— Chọn học sinh —</option>
              ${students.map(s => {
                const c = Store.getClassById(s.classId);
                return `<option value="${s.id}" ${studentId === s.id ? 'selected' : ''}>${s.name} (${c ? c.name : ''})</option>`;
              }).join('')}
            </select>
            ${studentId ? `<input type="hidden" name="studentId" value="${studentId}">` : ''}
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Số tiền (₫) *</label>
              <input class="form-input" type="number" name="amount" required min="1000" step="1000"
                     id="payment-amount" value="${suggestedAmount}" placeholder="500000">
              ${cls ? `<div class="form-hint">Học phí lớp: ${formatMoney(cls.fee)}</div>` : '<div class="form-hint" id="fee-hint"></div>'}
            </div>
            <div class="form-group">
              <label class="form-label">Ngày thanh toán</label>
              <input class="form-input" type="date" name="date" value="${new Date().toISOString().split('T')[0]}">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Tháng</label>
              <select class="form-select" name="month">
                ${Array.from({length: 12}, (_, i) => i + 1).map(m =>
                  `<option value="${m}" ${selectedMonth === m ? 'selected' : ''}>Tháng ${m}</option>`
                ).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Năm</label>
              <select class="form-select" name="year">
                ${[2025, 2026, 2027].map(y =>
                  `<option value="${y}" ${selectedYear === y ? 'selected' : ''}>${y}</option>`
                ).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Ghi chú</label>
            <textarea class="form-textarea" name="notes" placeholder="Ghi chú thêm..."></textarea>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="App.closeModal()">Hủy</button>
        <button class="btn btn-primary" onclick="document.getElementById('payment-form').requestSubmit()">Xác nhận</button>
      </div>
    `);
  }

  function onStudentSelect(studentId) {
    if (!studentId) return;
    const student = Store.getStudentById(studentId);
    if (!student) return;
    const cls = Store.getClassById(student.classId);
    if (cls) {
      const amountInput = document.getElementById('payment-amount');
      if (amountInput && !amountInput.value) {
        amountInput.value = cls.fee;
      }
      const hint = document.getElementById('fee-hint');
      if (hint) {
        hint.textContent = `Học phí lớp: ${formatMoney(cls.fee)}`;
      }
    }
  }

  function savePayment(e) {
    e.preventDefault();
    const form = e.target;
    const studentId = form.querySelector('[name="studentId"]:not([disabled])') ?
      form.querySelector('[name="studentId"]:not([disabled])').value :
      form.querySelector('input[name="studentId"]').value;

    const student = Store.getStudentById(studentId);
    if (!student) {
      App.toast('Vui lòng chọn học sinh!', 'danger');
      return;
    }

    const data = {
      studentId: studentId,
      classId: student.classId,
      amount: parseInt(form.amount.value),
      date: form.date.value,
      month: parseInt(form.month.value),
      year: parseInt(form.year.value),
      notes: form.notes.value.trim()
    };

    Store.addPayment(data);
    App.closeModal();
    App.toast(`Đã ghi nhận ${formatMoney(data.amount)} từ ${student.name}!`, 'success');
    App.refreshPage();
  }

  function deletePayment(paymentId, studentId) {
    App.showModal(`
      <div class="modal-body">
        <div class="confirm-body">
          <div class="confirm-icon">⚠️</div>
          <h3>Xóa thanh toán?</h3>
          <p>Bạn có chắc muốn xóa bản ghi thanh toán này?</p>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="App.closeModal()">Hủy</button>
        <button class="btn btn-danger" onclick="Payments.doDeletePayment('${paymentId}', '${studentId}')">Xóa</button>
      </div>
    `);
  }

  function doDeletePayment(paymentId, studentId) {
    Store.deletePayment(paymentId);
    App.closeModal();
    App.toast('Đã xóa bản ghi thanh toán!', 'success');
    if (studentId) {
      Students.showDetail(studentId);
    } else {
      App.refreshPage();
    }
  }

  return {
    render, onClassChange, onMonthChange, onYearChange,
    openPaymentModal, onStudentSelect, savePayment,
    deletePayment, doDeletePayment
  };
})();
