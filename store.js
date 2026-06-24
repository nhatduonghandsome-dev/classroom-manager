// ============================================================
// Store - Quản lý dữ liệu localStorage
// ============================================================
const Store = (() => {
  const KEYS = {
    classes: 'cm_classes',
    students: 'cm_students',
    attendance: 'cm_attendance',
    payments: 'cm_payments',
    settings: 'cm_settings'
  };

  // ---- Helpers ----
  function _get(key) {
    return JSON.parse(localStorage.getItem(key) || '[]');
  }
  function _getObj(key, defaults = {}) {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(defaults));
  }
  function _set(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }
  function _genId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
  }
  function _today() {
    return new Date().toISOString().split('T')[0];
  }

  // ================================================================
  // CLASSES
  // ================================================================
  function getClasses() { return _get(KEYS.classes); }

  function getClassById(id) {
    return getClasses().find(c => c.id === id);
  }

  function addClass(data) {
    const list = getClasses();
    const cls = { id: _genId(), ...data, createdAt: new Date().toISOString() };
    list.push(cls);
    _set(KEYS.classes, list);
    return cls;
  }

  function updateClass(id, data) {
    const list = getClasses();
    const idx = list.findIndex(c => c.id === id);
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...data };
      _set(KEYS.classes, list);
    }
    return list[idx];
  }

  function deleteClass(id) {
    _set(KEYS.classes, getClasses().filter(c => c.id !== id));
    _set(KEYS.students, getStudents().filter(s => s.classId !== id));
    _set(KEYS.attendance, getAttendance().filter(a => a.classId !== id));
    _set(KEYS.payments, getPayments().filter(p => p.classId !== id));
  }

  // ================================================================
  // STUDENTS
  // ================================================================
  function getStudents() { return _get(KEYS.students); }

  function getStudentById(id) {
    return getStudents().find(s => s.id === id);
  }

  function getStudentsByClass(classId) {
    if (!classId || classId === 'all') return getStudents();
    return getStudents().filter(s => s.classId === classId);
  }

  function addStudent(data) {
    const list = getStudents();
    const student = { id: _genId(), ...data, createdAt: new Date().toISOString() };
    list.push(student);
    _set(KEYS.students, list);
    return student;
  }

  function updateStudent(id, data) {
    const list = getStudents();
    const idx = list.findIndex(s => s.id === id);
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...data };
      _set(KEYS.students, list);
    }
    return list[idx];
  }

  function deleteStudent(id) {
    _set(KEYS.students, getStudents().filter(s => s.id !== id));
    _set(KEYS.attendance, getAttendance().filter(a => a.studentId !== id));
    _set(KEYS.payments, getPayments().filter(p => p.studentId !== id));
  }

  function searchStudents(query) {
    const q = query.toLowerCase().trim();
    if (!q) return getStudents();
    return getStudents().filter(s =>
      s.name.toLowerCase().includes(q) ||
      (s.phone && s.phone.includes(q)) ||
      (s.email && s.email.toLowerCase().includes(q))
    );
  }

  // ================================================================
  // ATTENDANCE
  // ================================================================
  function getAttendance() { return _get(KEYS.attendance); }

  function getAttendanceByDate(date, classId) {
    return getAttendance().filter(a =>
      a.date === date && (!classId || classId === 'all' || a.classId === classId)
    );
  }

  function setAttendance(studentId, classId, date, status) {
    const list = getAttendance();
    const idx = list.findIndex(a => a.studentId === studentId && a.date === date);
    if (idx !== -1) {
      list[idx].status = status;
      list[idx].updatedAt = new Date().toISOString();
    } else {
      list.push({
        id: _genId(),
        studentId,
        classId,
        date,
        status,
        createdAt: new Date().toISOString()
      });
    }
    _set(KEYS.attendance, list);
  }

  function bulkSetAttendance(classId, date, status) {
    const students = getStudentsByClass(classId);
    students.forEach(s => setAttendance(s.id, classId, date, status));
  }

  function getStudentAttendance(studentId, limit) {
    const records = getAttendance()
      .filter(a => a.studentId === studentId)
      .sort((a, b) => b.date.localeCompare(a.date));
    return limit ? records.slice(0, limit) : records;
  }

  function getAttendanceStats(studentId) {
    const records = getAttendance().filter(a => a.studentId === studentId);
    const total = records.length;
    const present = records.filter(r => r.status === 'present').length;
    const absent = records.filter(r => r.status === 'absent').length;
    const late = records.filter(r => r.status === 'late').length;
    const excused = records.filter(r => r.status === 'excused').length;
    const rate = total ? Math.round(((present + late) / total) * 100) : 0;
    return { total, present, absent, late, excused, rate };
  }

  function getAttendanceSummaryByDate(date, classId) {
    const records = getAttendanceByDate(date, classId);
    return {
      total: records.length,
      present: records.filter(r => r.status === 'present').length,
      absent: records.filter(r => r.status === 'absent').length,
      late: records.filter(r => r.status === 'late').length,
      excused: records.filter(r => r.status === 'excused').length
    };
  }

  // Get attendance data for last N days (for chart)
  function getAttendanceLast7Days(classId) {
    const result = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
      const summary = getAttendanceSummaryByDate(dateStr, classId);
      result.push({
        date: dateStr,
        dayName: dayNames[d.getDay()],
        dayNum: d.getDate(),
        ...summary
      });
    }
    return result;
  }

  // ================================================================
  // PAYMENTS
  // ================================================================
  function getPayments() { return _get(KEYS.payments); }

  function addPayment(data) {
    const list = getPayments();
    const payment = {
      id: _genId(),
      ...data,
      createdAt: new Date().toISOString()
    };
    list.push(payment);
    _set(KEYS.payments, list);
    return payment;
  }

  function deletePayment(id) {
    _set(KEYS.payments, getPayments().filter(p => p.id !== id));
  }

  function getStudentPayments(studentId) {
    return getPayments()
      .filter(p => p.studentId === studentId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  function getPaymentsByMonth(month, year, classId) {
    return getPayments().filter(p =>
      p.month === month && p.year === year &&
      (!classId || classId === 'all' || p.classId === classId)
    );
  }

  function getStudentPaymentStatus(studentId, month, year) {
    const student = getStudentById(studentId);
    if (!student) return { paid: 0, fee: 0, status: 'unknown', remaining: 0 };
    const cls = getClassById(student.classId);
    const fee = cls ? (cls.fee || 0) : 0;
    const payments = getPayments().filter(p =>
      p.studentId === studentId && p.month === month && p.year === year
    );
    const paid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    let status = 'unpaid';
    if (paid >= fee && fee > 0) status = 'paid';
    else if (paid > 0) status = 'partial';
    return { paid, fee, status, remaining: Math.max(0, fee - paid) };
  }

  function getMonthlyPaymentSummary(month, year, classId) {
    const students = classId && classId !== 'all'
      ? getStudentsByClass(classId)
      : getStudents();
    let totalFee = 0;
    let totalPaid = 0;
    let paidCount = 0;
    let partialCount = 0;
    let unpaidCount = 0;

    students.forEach(s => {
      const ps = getStudentPaymentStatus(s.id, month, year);
      totalFee += ps.fee;
      totalPaid += ps.paid;
      if (ps.status === 'paid') paidCount++;
      else if (ps.status === 'partial') partialCount++;
      else unpaidCount++;
    });

    return { totalFee, totalPaid, paidCount, partialCount, unpaidCount, totalStudents: students.length };
  }

  // ================================================================
  // SETTINGS
  // ================================================================
  function getSettings() {
    return _getObj(KEYS.settings, { theme: 'dark' });
  }

  function updateSettings(data) {
    const settings = { ...getSettings(), ...data };
    _set(KEYS.settings, settings);
    return settings;
  }

  // ================================================================
  // EXPORT / IMPORT
  // ================================================================
  function exportData() {
    return JSON.stringify({
      version: '1.0',
      classes: getClasses(),
      students: getStudents(),
      attendance: getAttendance(),
      payments: getPayments(),
      settings: getSettings(),
      exportedAt: new Date().toISOString()
    }, null, 2);
  }

  function importData(jsonStr) {
    try {
      const data = JSON.parse(jsonStr);
      if (data.classes) _set(KEYS.classes, data.classes);
      if (data.students) _set(KEYS.students, data.students);
      if (data.attendance) _set(KEYS.attendance, data.attendance);
      if (data.payments) _set(KEYS.payments, data.payments);
      if (data.settings) _set(KEYS.settings, data.settings);
      return true;
    } catch (e) {
      console.error('Import failed:', e);
      return false;
    }
  }

  function clearAll() {
    Object.values(KEYS).forEach(key => localStorage.removeItem(key));
  }

  // ================================================================
  // DEMO DATA
  // ================================================================
  function isFirstRun() {
    return !localStorage.getItem(KEYS.classes);
  }

  function initDemoData() {
    const classes = [
      { id: 'cls1', name: 'Lớp Toán 10A', fee: 500000, schedule: 'T2, T4, T6 - 18:00', createdAt: '2026-01-15T08:00:00Z' },
      { id: 'cls2', name: 'Lớp Anh Văn B1', fee: 600000, schedule: 'T3, T5, T7 - 19:00', createdAt: '2026-01-15T08:00:00Z' },
      { id: 'cls3', name: 'Lớp Lý 11', fee: 450000, schedule: 'T2, T4 - 19:30', createdAt: '2026-02-01T08:00:00Z' }
    ];
    _set(KEYS.classes, classes);

    const ho = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ'];
    const dem = ['Văn', 'Thị', 'Hoàng', 'Minh', 'Thanh', 'Quốc', 'Ngọc', 'Anh'];
    const ten = ['An', 'Bình', 'Cường', 'Dũng', 'Em', 'Phúc', 'Giang', 'Hải', 'Khoa', 'Linh',
                 'Mai', 'Nam', 'Oanh', 'Phong', 'Quân', 'Sơn', 'Tâm', 'Uyên', 'Vinh', 'Xuân'];

    const students = [];
    let sid = 1;
    const classCounts = { cls1: 8, cls2: 7, cls3: 6 };
    classes.forEach(cls => {
      const count = classCounts[cls.id] || 6;
      for (let i = 0; i < count; i++) {
        const h = ho[(sid + i) % ho.length];
        const d = dem[(sid + i * 2) % dem.length];
        const t = ten[(sid + i * 3) % ten.length];
        const gender = (d === 'Thị' || d === 'Ngọc') ? 'Nữ' : 'Nam';
        students.push({
          id: 'stu' + sid,
          name: `${h} ${d} ${t}`,
          dob: `200${8 + (i % 3)}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
          gender,
          phone: `09${String(10000000 + sid * 1234).slice(0, 8)}`,
          email: '',
          parentName: `${h} Văn ${ten[(sid + 5) % ten.length]}`,
          parentPhone: `09${String(20000000 + sid * 5678).slice(0, 8)}`,
          classId: cls.id,
          notes: '',
          createdAt: '2026-01-20T08:00:00Z'
        });
        sid++;
      }
    });
    _set(KEYS.students, students);

    // Attendance - last 14 days
    const attendance = [];
    const today = new Date();
    for (let d = 0; d < 14; d++) {
      const dt = new Date(today);
      dt.setDate(dt.getDate() - d);
      if (dt.getDay() === 0) continue;
      const dateStr = dt.toISOString().split('T')[0];
      students.forEach(stu => {
        const rand = Math.random();
        let status;
        if (rand < 0.72) status = 'present';
        else if (rand < 0.84) status = 'late';
        else if (rand < 0.92) status = 'excused';
        else status = 'absent';
        attendance.push({
          id: _genId(), studentId: stu.id, classId: stu.classId,
          date: dateStr, status, createdAt: dt.toISOString()
        });
      });
    }
    _set(KEYS.attendance, attendance);

    // Payments - current & last month
    const payments = [];
    const cm = today.getMonth() + 1;
    const cy = today.getFullYear();
    const lm = cm === 1 ? 12 : cm - 1;
    const ly = cm === 1 ? cy - 1 : cy;
    students.forEach(stu => {
      const cls = classes.find(c => c.id === stu.classId);
      // Last month
      if (Math.random() < 0.9) {
        payments.push({
          id: _genId(), studentId: stu.id, classId: stu.classId,
          amount: cls.fee, month: lm, year: ly,
          date: `${ly}-${String(lm).padStart(2, '0')}-${String(Math.floor(Math.random() * 15) + 1).padStart(2, '0')}`,
          notes: '', createdAt: new Date(ly, lm - 1, 10).toISOString()
        });
      }
      // Current month
      const r = Math.random();
      if (r < 0.45) {
        payments.push({
          id: _genId(), studentId: stu.id, classId: stu.classId,
          amount: cls.fee, month: cm, year: cy,
          date: `${cy}-${String(cm).padStart(2, '0')}-${String(Math.floor(Math.random() * 15) + 1).padStart(2, '0')}`,
          notes: '', createdAt: new Date(cy, cm - 1, 5).toISOString()
        });
      } else if (r < 0.6) {
        payments.push({
          id: _genId(), studentId: stu.id, classId: stu.classId,
          amount: Math.round(cls.fee * 0.5), month: cm, year: cy,
          date: `${cy}-${String(cm).padStart(2, '0')}-${String(Math.floor(Math.random() * 10) + 1).padStart(2, '0')}`,
          notes: 'Đóng trước một phần', createdAt: new Date(cy, cm - 1, 3).toISOString()
        });
      }
    });
    _set(KEYS.payments, payments);
    _set(KEYS.settings, { theme: 'dark' });
  }

  // ================================================================
  // PUBLIC API
  // ================================================================
  return {
    // Classes
    getClasses, getClassById, addClass, updateClass, deleteClass,
    // Students
    getStudents, getStudentById, getStudentsByClass, addStudent, updateStudent, deleteStudent, searchStudents,
    // Attendance
    getAttendance, getAttendanceByDate, setAttendance, bulkSetAttendance,
    getStudentAttendance, getAttendanceStats, getAttendanceSummaryByDate, getAttendanceLast7Days,
    // Payments
    getPayments, addPayment, deletePayment, getStudentPayments,
    getPaymentsByMonth, getStudentPaymentStatus, getMonthlyPaymentSummary,
    // Settings
    getSettings, updateSettings,
    // Export/Import
    exportData, importData, clearAll,
    // Init
    isFirstRun, initDemoData
  };
})();
