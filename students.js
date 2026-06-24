// ============================================================
// Students - Quản lý học sinh
// ============================================================
const Students = (() => {
  let currentFilter = 'all';
  let searchQuery = '';

  function render() {
    const classes = Store.getClasses();
    const students = getFilteredStudents();

    return `
      <div class="page-header">
        <h1>👨‍🎓 Quản Lý Học Sinh</h1>
        <p class="page-subtitle">Danh sách và thông tin chi tiết học sinh</p>
      </div>

      <div class="toolbar">
        <div class="search-box">
          <span class="search-icon">🔍</span>
          <input type="text" id="student-search" placeholder="Tìm theo tên, SĐT..."
                 value="${searchQuery}" oninput="Students.onSearch(this.value)">
        </div>
        <div class="select-wrapper">
          <select id="student-class-filter" onchange="Students.onFilterClass(this.value)">
            <option value="all" ${currentFilter === 'all' ? 'selected' : ''}>Tất cả lớp</option>
            ${classes.map(c => `<option value="${c.id}" ${currentFilter === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
          </select>
        </div>
        <div class="toolbar-spacer"></div>
        <button class="btn btn-primary" onclick="Students.openModal()">+ Thêm học sinh</button>
      </div>

      <div class="table-container">
        ${students.length === 0
          ? `<div class="table-empty">
              <div class="empty-icon">👨‍🎓</div>
              <p>${searchQuery ? 'Không tìm thấy học sinh phù hợp' : 'Chưa có học sinh nào. Hãy thêm học sinh đầu tiên!'}</p>
            </div>`
          : `<table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Họ và tên</th>
                <th>Lớp</th>
                <th>Giới tính</th>
                <th>SĐT</th>
                <th>Chuyên cần</th>
                <th>Học phí</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${students.map((s, i) => {
                const cls = Store.getClassById(s.classId);
                const stats = Store.getAttendanceStats(s.id);
                const now = new Date();
                const ps = Store.getStudentPaymentStatus(s.id, now.getMonth() + 1, now.getFullYear());
                return `
                  <tr style="cursor:pointer" onclick="Students.showDetail('${s.id}')">
                    <td style="color:var(--text-muted)">${i + 1}</td>
                    <td><strong>${s.name}</strong></td>
                    <td><span class="badge badge-primary">${cls ? cls.name : '—'}</span></td>
                    <td>${s.gender || '—'}</td>
                    <td style="color:var(--text-secondary)">${s.phone || '—'}</td>
                    <td>
                      <span class="badge ${stats.rate >= 80 ? 'badge-success' : stats.rate >= 60 ? 'badge-warning' : 'badge-danger'}">
                        ${stats.total > 0 ? stats.rate + '%' : '—'}
                      </span>
                    </td>
                    <td>
                      <div class="payment-status">
                        <span class="payment-dot ${ps.status}"></span>
                        <span>${ps.status === 'paid' ? 'Đã đóng' : ps.status === 'partial' ? 'Một phần' : 'Chưa đóng'}</span>
                      </div>
                    </td>
                    <td>
                      <div class="data-actions">
                        <button class="btn btn-ghost btn-icon" onclick="event.stopPropagation(); Students.openModal('${s.id}')" title="Sửa">✏️</button>
                        <button class="btn btn-ghost btn-icon" onclick="event.stopPropagation(); Students.confirmDelete('${s.id}')" title="Xóa">🗑️</button>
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

  function getFilteredStudents() {
    let students = Store.getStudentsByClass(currentFilter);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      students = students.filter(s =>
        s.name.toLowerCase().includes(q) ||
        (s.phone && s.phone.includes(q))
      );
    }
    return students;
  }

  function onSearch(query) {
    searchQuery = query;
    App.refreshPage();
  }

  function onFilterClass(classId) {
    currentFilter = classId;
    App.refreshPage();
  }

  // ---- Student Detail View ----
  function showDetail(studentId) {
    const s = Store.getStudentById(studentId);
    if (!s) return;
    const cls = Store.getClassById(s.classId);
    const stats = Store.getAttendanceStats(s.id);
    const recentAttendance = Store.getStudentAttendance(s.id, 20);
    const payments = Store.getStudentPayments(s.id);
    const now = new Date();
    const ps = Store.getStudentPaymentStatus(s.id, now.getMonth() + 1, now.getFullYear());
    const initials = s.name.split(' ').pop().charAt(0).toUpperCase();

    const content = `
      <button class="back-btn" onclick="App.navigate('students')">← Quay lại danh sách</button>

      <div class="detail-header">
        <div class="detail-avatar">${initials}</div>
        <div class="detail-info">
          <h2>${s.name}</h2>
          <p>${cls ? cls.name : 'Chưa phân lớp'} ${s.gender ? '• ' + s.gender : ''}</p>
        </div>
        <div style="margin-left:auto; display:flex; gap:var(--space-sm)">
          <button class="btn btn-secondary btn-sm" onclick="Students.openModal('${s.id}')">✏️ Sửa</button>
          <button class="btn btn-danger btn-sm" onclick="Students.confirmDelete('${s.id}')">🗑️ Xóa</button>
        </div>
      </div>

      <div class="detail-grid">
        <div class="detail-field">
          <div class="field-label">Ngày sinh</div>
          <div class="field-value">${s.dob ? formatDateShort(s.dob) : '—'}</div>
        </div>
        <div class="detail-field">
          <div class="field-label">Số điện thoại</div>
          <div class="field-value">${s.phone || '—'}</div>
        </div>
        <div class="detail-field">
          <div class="field-label">Email</div>
          <div class="field-value">${s.email || '—'}</div>
        </div>
        <div class="detail-field">
          <div class="field-label">Phụ huynh</div>
          <div class="field-value">${s.parentName || '—'}</div>
        </div>
        <div class="detail-field">
          <div class="field-label">SĐT Phụ huynh</div>
          <div class="field-value">${s.parentPhone || '—'}</div>
        </div>
        <div class="detail-field">
          <div class="field-label">Chuyên cần</div>
          <div class="field-value">
            <span class="badge ${stats.rate >= 80 ? 'badge-success' : stats.rate >= 60 ? 'badge-warning' : 'badge-danger'}">
              ${stats.total > 0 ? stats.rate + '%' : 'Chưa có dữ liệu'}
            </span>
          </div>
        </div>
      </div>

      ${s.notes ? `<div class="card" style="margin-bottom:var(--space-lg);padding:var(--space-md)"><strong>Ghi chú:</strong> ${s.notes}</div>` : ''}

      <!-- Tabs -->
      <div class="tabs">
        <button class="tab-btn active" onclick="Students.switchDetailTab('attendance', '${s.id}')">📋 Điểm danh</button>
        <button class="tab-btn" onclick="Students.switchDetailTab('payments', '${s.id}')">💰 Học phí</button>
      </div>

      <div id="detail-tab-content">
        ${renderAttendanceTab(s, stats, recentAttendance)}
      </div>
    `;

    document.getElementById('main-content').innerHTML = content;
  }

  function renderAttendanceTab(student, stats, records) {
    const statusMap = {
      present: { label: 'Có mặt', badge: 'badge-success', icon: '✅' },
      absent: { label: 'Vắng', badge: 'badge-danger', icon: '❌' },
      late: { label: 'Đi muộn', badge: 'badge-warning', icon: '⏰' },
      excused: { label: 'Có phép', badge: 'badge-info', icon: '📋' }
    };

    return `
      <div class="two-col">
        <div>
          <div class="stats-grid" style="grid-template-columns: repeat(2, 1fr); margin-bottom:var(--space-lg)">
            <div class="stat-card">
              <div class="stat-info">
                <div class="stat-value" style="color:var(--success)">${stats.present}</div>
                <div class="stat-label">Có mặt</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-info">
                <div class="stat-value" style="color:var(--danger)">${stats.absent}</div>
                <div class="stat-label">Vắng</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-info">
                <div class="stat-value" style="color:var(--warning)">${stats.late}</div>
                <div class="stat-label">Đi muộn</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-info">
                <div class="stat-value" style="color:var(--info)">${stats.excused}</div>
                <div class="stat-label">Có phép</div>
              </div>
            </div>
          </div>
        </div>
        <div>
          <div class="card">
            <div class="card-title" style="margin-bottom:var(--space-md)">Lịch sử gần đây</div>
            ${records.length === 0
              ? '<p style="color:var(--text-muted)">Chưa có dữ liệu điểm danh</p>'
              : records.map(r => {
                const s = statusMap[r.status] || statusMap.present;
                return `
                  <div style="display:flex;align-items:center;gap:var(--space-md);padding:6px 0;border-bottom:1px solid var(--border)">
                    <span>${s.icon}</span>
                    <span style="flex:1;font-size:0.85rem">${formatDateShort(r.date)}</span>
                    <span class="badge ${s.badge}">${s.label}</span>
                  </div>
                `;
              }).join('')
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderPaymentsTab(student) {
    const payments = Store.getStudentPayments(student.id);
    const cls = Store.getClassById(student.classId);
    const now = new Date();
    const ps = Store.getStudentPaymentStatus(student.id, now.getMonth() + 1, now.getFullYear());

    return `
      <div class="card" style="margin-bottom:var(--space-lg)">
        <div style="display:flex;align-items:center;gap:var(--space-lg);flex-wrap:wrap">
          <div>
            <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;font-weight:600">Học phí/tháng</div>
            <div class="money" style="font-size:1.2rem">${formatMoney(cls ? cls.fee : 0)}</div>
          </div>
          <div>
            <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;font-weight:600">Đã đóng tháng ${now.getMonth() + 1}</div>
            <div class="money positive" style="font-size:1.2rem">${formatMoney(ps.paid)}</div>
          </div>
          <div>
            <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;font-weight:600">Còn lại</div>
            <div class="money ${ps.remaining > 0 ? 'negative' : ''}" style="font-size:1.2rem">${formatMoney(ps.remaining)}</div>
          </div>
          <div style="margin-left:auto">
            <button class="btn btn-primary btn-sm" onclick="Payments.openPaymentModal('${student.id}')">+ Ghi nhận thanh toán</button>
          </div>
        </div>
      </div>

      <div class="table-container">
        ${payments.length === 0
          ? '<div class="table-empty"><div class="empty-icon">💰</div><p>Chưa có lịch sử thanh toán</p></div>'
          : `<table class="data-table">
            <thead>
              <tr>
                <th>Ngày</th>
                <th>Tháng</th>
                <th>Số tiền</th>
                <th>Ghi chú</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${payments.map(p => `
                <tr>
                  <td>${formatDateShort(p.date)}</td>
                  <td>Tháng ${p.month}/${p.year}</td>
                  <td class="money positive">${formatMoney(p.amount)}</td>
                  <td style="color:var(--text-secondary)">${p.notes || '—'}</td>
                  <td>
                    <div class="data-actions">
                      <button class="btn btn-ghost btn-icon" onclick="Payments.deletePayment('${p.id}', '${student.id}')" title="Xóa">🗑️</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>`
        }
      </div>
    `;
  }

  function switchDetailTab(tab, studentId) {
    const student = Store.getStudentById(studentId);
    if (!student) return;

    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    const container = document.getElementById('detail-tab-content');
    if (tab === 'attendance') {
      const stats = Store.getAttendanceStats(student.id);
      const records = Store.getStudentAttendance(student.id, 20);
      container.innerHTML = renderAttendanceTab(student, stats, records);
    } else {
      container.innerHTML = renderPaymentsTab(student);
    }
  }

  // ---- Modal: Add/Edit Student ----
  function openModal(studentId) {
    const student = studentId ? Store.getStudentById(studentId) : null;
    const classes = Store.getClasses();
    const isEdit = !!student;

    App.showModal(`
      <div class="modal-header">
        <span class="modal-title">${isEdit ? '✏️ Sửa Học Sinh' : '➕ Thêm Học Sinh'}</span>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <form id="student-form" onsubmit="Students.saveStudent(event, '${studentId || ''}')">
          <div class="form-group">
            <label class="form-label">Họ và tên *</label>
            <input class="form-input" name="name" required value="${student ? student.name : ''}" placeholder="Nguyễn Văn A">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Ngày sinh</label>
              <input class="form-input" type="date" name="dob" value="${student ? student.dob || '' : ''}">
            </div>
            <div class="form-group">
              <label class="form-label">Giới tính</label>
              <select class="form-select" name="gender">
                <option value="">— Chọn —</option>
                <option value="Nam" ${student && student.gender === 'Nam' ? 'selected' : ''}>Nam</option>
                <option value="Nữ" ${student && student.gender === 'Nữ' ? 'selected' : ''}>Nữ</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Lớp *</label>
            <select class="form-select" name="classId" required>
              <option value="">— Chọn lớp —</option>
              ${classes.map(c => `<option value="${c.id}" ${student && student.classId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Số điện thoại</label>
              <input class="form-input" name="phone" value="${student ? student.phone || '' : ''}" placeholder="0912345678">
            </div>
            <div class="form-group">
              <label class="form-label">Email</label>
              <input class="form-input" type="email" name="email" value="${student ? student.email || '' : ''}" placeholder="email@example.com">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Tên phụ huynh</label>
              <input class="form-input" name="parentName" value="${student ? student.parentName || '' : ''}">
            </div>
            <div class="form-group">
              <label class="form-label">SĐT phụ huynh</label>
              <input class="form-input" name="parentPhone" value="${student ? student.parentPhone || '' : ''}">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Ghi chú</label>
            <textarea class="form-textarea" name="notes" placeholder="Ghi chú thêm...">${student ? student.notes || '' : ''}</textarea>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="App.closeModal()">Hủy</button>
        <button class="btn btn-primary" onclick="document.getElementById('student-form').requestSubmit()">
          ${isEdit ? 'Cập nhật' : 'Thêm học sinh'}
        </button>
      </div>
    `);
  }

  function saveStudent(e, studentId) {
    e.preventDefault();
    const form = e.target;
    const data = {
      name: form.name.value.trim(),
      dob: form.dob.value,
      gender: form.gender.value,
      classId: form.classId.value,
      phone: form.phone.value.trim(),
      email: form.email.value.trim(),
      parentName: form.parentName.value.trim(),
      parentPhone: form.parentPhone.value.trim(),
      notes: form.notes.value.trim()
    };

    if (studentId) {
      Store.updateStudent(studentId, data);
      App.toast('Đã cập nhật học sinh!', 'success');
    } else {
      Store.addStudent(data);
      App.toast('Đã thêm học sinh mới!', 'success');
    }
    App.closeModal();
    App.refreshPage();
  }

  function confirmDelete(studentId) {
    const student = Store.getStudentById(studentId);
    if (!student) return;

    App.showModal(`
      <div class="modal-body">
        <div class="confirm-body">
          <div class="confirm-icon">⚠️</div>
          <h3>Xóa học sinh?</h3>
          <p>Bạn có chắc muốn xóa <strong>${student.name}</strong>? Toàn bộ dữ liệu điểm danh và học phí cũng sẽ bị xóa.</p>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="App.closeModal()">Hủy</button>
        <button class="btn btn-danger" onclick="Students.doDelete('${studentId}')">Xóa</button>
      </div>
    `);
  }

  function doDelete(studentId) {
    Store.deleteStudent(studentId);
    App.closeModal();
    App.toast('Đã xóa học sinh!', 'success');
    App.navigate('students');
  }

  return {
    render, onSearch, onFilterClass,
    showDetail, switchDetailTab,
    openModal, saveStudent, confirmDelete, doDelete
  };
})();
