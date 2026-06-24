// ============================================================
// App - Router & Core Functionality
// ============================================================
const App = (() => {
  let currentPage = 'dashboard';

  function init() {
    // Init demo data on first run
    if (Store.isFirstRun()) {
      Store.initDemoData();
    }

    // Apply theme
    const settings = Store.getSettings();
    document.documentElement.setAttribute('data-theme', settings.theme || 'dark');

    // Setup routing
    window.addEventListener('hashchange', handleRoute);
    handleRoute();

    // Setup sidebar toggle for mobile
    setupMobileMenu();
  }

  function handleRoute() {
    const hash = window.location.hash.replace('#', '') || 'dashboard';
    const [page, ...params] = hash.split('/');
    currentPage = page;

    // Update nav active state
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.page === page);
    });

    // Render page
    const mainContent = document.getElementById('main-content');
    switch (page) {
      case 'dashboard':
        mainContent.innerHTML = Dashboard.render();
        break;
      case 'students':
        mainContent.innerHTML = Students.render();
        break;
      case 'attendance':
        mainContent.innerHTML = Attendance.render();
        break;
      case 'payments':
        mainContent.innerHTML = Payments.render();
        break;
      default:
        mainContent.innerHTML = Dashboard.render();
    }

    // Close mobile menu after navigation
    document.querySelector('.sidebar')?.classList.remove('open');

    // Update payment badge
    updatePaymentBadge();
  }

  function navigate(page) {
    window.location.hash = '#' + page;
  }

  function refreshPage() {
    handleRoute();
  }

  // ---- Theme Toggle ----
  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    Store.updateSettings({ theme: next });

    // Update button text
    const btn = document.getElementById('theme-btn');
    if (btn) {
      btn.innerHTML = `<span class="nav-icon">${next === 'dark' ? '🌙' : '☀️'}</span> ${next === 'dark' ? 'Chế độ tối' : 'Chế độ sáng'}`;
    }
  }

  // ---- Mobile Menu ----
  function setupMobileMenu() {
    const toggle = document.getElementById('sidebar-toggle');
    if (toggle) {
      toggle.addEventListener('click', () => {
        document.querySelector('.sidebar').classList.toggle('open');
      });
    }
    // Close on overlay click
    document.addEventListener('click', (e) => {
      const sidebar = document.querySelector('.sidebar');
      const toggle = document.getElementById('sidebar-toggle');
      if (window.innerWidth <= 768 && sidebar.classList.contains('open')) {
        if (!sidebar.contains(e.target) && e.target !== toggle) {
          sidebar.classList.remove('open');
        }
      }
    });
  }

  // ---- Modal ----
  function showModal(content) {
    const overlay = document.getElementById('modal-overlay');
    const modal = document.getElementById('modal-content');
    modal.innerHTML = content;
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';

    // Close on overlay click
    overlay.onclick = (e) => {
      if (e.target === overlay) closeModal();
    };

    // Close on Escape
    document.addEventListener('keydown', handleEscape);
  }

  function closeModal() {
    const overlay = document.getElementById('modal-overlay');
    overlay.classList.remove('active');
    document.body.style.overflow = '';
    document.removeEventListener('keydown', handleEscape);
  }

  function handleEscape(e) {
    if (e.key === 'Escape') closeModal();
  }

  // ---- Toast Notifications ----
  function toast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const icons = { success: '✅', warning: '⚠️', danger: '❌', info: 'ℹ️' };
    const toastEl = document.createElement('div');
    toastEl.className = `toast toast-${type}`;
    toastEl.innerHTML = `
      <span class="toast-icon">${icons[type] || icons.info}</span>
      <span class="toast-message">${message}</span>
      <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
    `;
    container.appendChild(toastEl);

    // Auto remove after 3s
    setTimeout(() => {
      toastEl.classList.add('toast-out');
      setTimeout(() => toastEl.remove(), 300);
    }, 3000);
  }

  // ---- Class Modal (from Dashboard) ----
  function openClassModal(classId) {
    const cls = classId ? Store.getClassById(classId) : null;
    const isEdit = !!cls;

    showModal(`
      <div class="modal-header">
        <span class="modal-title">${isEdit ? '✏️ Sửa Lớp Học' : '➕ Thêm Lớp Học'}</span>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <form id="class-form" onsubmit="App.saveClass(event, '${classId || ''}')">
          <div class="form-group">
            <label class="form-label">Tên lớp *</label>
            <input class="form-input" name="name" required value="${cls ? cls.name : ''}" placeholder="VD: Lớp Toán 10A">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Học phí (₫/tháng) *</label>
              <input class="form-input" type="number" name="fee" required min="0" step="10000"
                     value="${cls ? cls.fee : ''}" placeholder="500000">
            </div>
            <div class="form-group">
              <label class="form-label">Lịch học</label>
              <input class="form-input" name="schedule" value="${cls ? cls.schedule || '' : ''}"
                     placeholder="VD: T2, T4, T6 - 18:00">
            </div>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="App.closeModal()">Hủy</button>
        <button class="btn btn-primary" onclick="document.getElementById('class-form').requestSubmit()">
          ${isEdit ? 'Cập nhật' : 'Thêm lớp'}
        </button>
      </div>
    `);
  }

  function saveClass(e, classId) {
    e.preventDefault();
    const form = e.target;
    const data = {
      name: form.name.value.trim(),
      fee: parseInt(form.fee.value),
      schedule: form.schedule.value.trim()
    };

    if (classId) {
      Store.updateClass(classId, data);
      toast('Đã cập nhật lớp học!', 'success');
    } else {
      Store.addClass(data);
      toast('Đã thêm lớp học mới!', 'success');
    }
    closeModal();
    refreshPage();
  }

  function deleteClass(classId) {
    const cls = Store.getClassById(classId);
    if (!cls) return;
    const count = Store.getStudentsByClass(classId).length;

    showModal(`
      <div class="modal-body">
        <div class="confirm-body">
          <div class="confirm-icon">⚠️</div>
          <h3>Xóa lớp "${cls.name}"?</h3>
          <p>Lớp có ${count} học sinh. Toàn bộ dữ liệu học sinh, điểm danh và học phí của lớp sẽ bị xóa.</p>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="App.closeModal()">Hủy</button>
        <button class="btn btn-danger" onclick="App.doDeleteClass('${classId}')">Xóa</button>
      </div>
    `);
  }

  function doDeleteClass(classId) {
    Store.deleteClass(classId);
    closeModal();
    toast('Đã xóa lớp học!', 'success');
    refreshPage();
  }

  // ---- Export / Import ----
  function exportData() {
    const data = Store.exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `classroom-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Đã xuất file backup!', 'success');
  }

  function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (Store.importData(ev.target.result)) {
          toast('Đã nhập dữ liệu thành công!', 'success');
          refreshPage();
        } else {
          toast('Lỗi: File không hợp lệ!', 'danger');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }

  // ---- Update badge ----
  function updatePaymentBadge() {
    const now = new Date();
    const summary = Store.getMonthlyPaymentSummary(now.getMonth() + 1, now.getFullYear(), 'all');
    const badge = document.getElementById('payment-badge');
    if (badge) {
      if (summary.unpaidCount > 0) {
        badge.textContent = summary.unpaidCount;
        badge.style.display = '';
      } else {
        badge.style.display = 'none';
      }
    }
  }

  // Public API
  return {
    init, navigate, refreshPage, toggleTheme,
    showModal, closeModal, toast,
    openClassModal, saveClass, deleteClass, doDeleteClass,
    exportData, importData
  };
})();

// Boot
document.addEventListener('DOMContentLoaded', App.init);
