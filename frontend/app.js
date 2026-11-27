// HabitPulse Frontend Application
(function () {
  'use strict';

  // State
  let currentDate = getTodayDateString();
  let allHabits = [];
  let weeklyStats = null;
  let activeCategory = 'all';
  let activeStatus = 'all';
  let searchQuery = '';
  let chartInstance = null;
  let selectedColor = '#6366F1';
  let selectedIcon = 'check-circle';

  // DOM Elements
  const currentDateLabel = document.getElementById('currentDateLabel');
  const datePickerTrigger = document.getElementById('datePickerTrigger');
  const hiddenDatePicker = document.getElementById('hiddenDatePicker');
  const prevDayBtn = document.getElementById('prevDayBtn');
  const nextDayBtn = document.getElementById('nextDayBtn');
  const todayBtn = document.getElementById('todayBtn');
  const habitsListContainer = document.getElementById('habitsListContainer');
  const emptyStateContainer = document.getElementById('emptyStateContainer');
  const emptyStateMsg = document.getElementById('emptyStateMsg');
  const habitSearchInput = document.getElementById('habitSearchInput');
  const statusFilterSelect = document.getElementById('statusFilterSelect');
  const categoryChips = document.getElementById('categoryChips');
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeIcon = document.getElementById('themeIcon');
  const toastContainer = document.getElementById('toastContainer');

  // Summary Metrics
  const todayPercent = document.getElementById('todayPercent');
  const todayCounts = document.getElementById('todayCounts');
  const progressCircle = document.getElementById('progressCircle');
  const todayProgressBar = document.getElementById('todayProgressBar');
  const completionStatusBadge = document.getElementById('completionStatusBadge');
  const topActiveStreak = document.getElementById('topActiveStreak');
  const topStreakHabit = document.getElementById('topStreakHabit');
  const weeklyConsistencyRate = document.getElementById('weeklyConsistencyRate');
  const weeklyCompletionsSummary = document.getElementById('weeklyCompletionsSummary');
  const perfectDaysCount = document.getElementById('perfectDaysCount');

  // Modals
  const habitModal = document.getElementById('habitModal');
  const modalTitle = document.getElementById('modalTitle');
  const habitForm = document.getElementById('habitForm');
  const formHabitId = document.getElementById('formHabitId');
  const habitName = document.getElementById('habitName');
  const habitDescription = document.getElementById('habitDescription');
  const habitCategory = document.getElementById('habitCategory');
  const habitFrequency = document.getElementById('habitFrequency');
  const habitTarget = document.getElementById('habitTarget');
  const habitUnit = document.getElementById('habitUnit');
  const openNewHabitBtn = document.getElementById('openNewHabitBtn');
  const closeHabitModalBtn = document.getElementById('closeHabitModalBtn');
  const cancelHabitBtn = document.getElementById('cancelHabitBtn');
  const emptyCreateBtn = document.getElementById('emptyCreateBtn');

  // Log Modal
  const logModal = document.getElementById('logModal');
  const logForm = document.getElementById('logForm');
  const logHabitId = document.getElementById('logHabitId');
  const logModalTitle = document.getElementById('logModalTitle');
  const logHabitSubtitle = document.getElementById('logHabitSubtitle');
  const logCountInput = document.getElementById('logCountInput');
  const logUnitLabel = document.getElementById('logUnitLabel');
  const logNotesInput = document.getElementById('logNotesInput');
  const logTargetHelper = document.getElementById('logTargetHelper');
  const closeLogModalBtn = document.getElementById('closeLogModalBtn');
  const cancelLogBtn = document.getElementById('cancelLogBtn');
  const decLogBtn = document.getElementById('decLogBtn');
  const incLogBtn = document.getElementById('incLogBtn');

  // Backup Modal
  const backupModal = document.getElementById('backupModal');
  const exportModalBtn = document.getElementById('exportModalBtn');
  const closeBackupModalBtn = document.getElementById('closeBackupModalBtn');
  const exportJsonBtn = document.getElementById('exportJsonBtn');
  const importJsonFileInput = document.getElementById('importJsonFileInput');
  const reseedDemoBtn = document.getElementById('reseedDemoBtn');

  // Tabs
  const tabButtons = document.querySelectorAll('.tab-btn');
  const habitsTab = document.getElementById('habitsTab');
  const statsTab = document.getElementById('statsTab');
  const habitsFilterRow = document.getElementById('habitsFilterRow');

  // Helpers
  function getTodayDateString() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatDateFriendly(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const todayStr = getTodayDateString();

    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    const formatted = dateObj.toLocaleDateString('en-US', options);

    if (dateStr === todayStr) {
      return `Today, ${formatted}`;
    }
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth()+1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    if (dateStr === yesterdayStr) {
      return `Yesterday, ${formatted}`;
    }
    return formatted;
  }

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const iconName = type === 'success' ? 'check-circle-2' : 'alert-circle';
    toast.innerHTML = `<i data-lucide="${iconName}"></i><span>${message}</span>`;
    toastContainer.appendChild(toast);
    lucide.createIcons();

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  // Theme Handling
  function initTheme() {
    const saved = localStorage.getItem('habitpulse_theme') || 'theme-dark';
    document.body.className = saved;
    updateThemeIcon(saved);
  }

  function toggleTheme() {
    const isDark = document.body.classList.contains('theme-dark');
    const newTheme = isDark ? 'theme-light' : 'theme-dark';
    document.body.className = newTheme;
    localStorage.setItem('habitpulse_theme', newTheme);
    updateThemeIcon(newTheme);
  }

  function updateThemeIcon(theme) {
    if (themeIcon) {
      if (theme === 'theme-light') {
        themeIcon.setAttribute('data-lucide', 'moon');
      } else {
        themeIcon.setAttribute('data-lucide', 'sun');
      }
      lucide.createIcons();
    }
  }

  // API Calls
  async function loadData() {
    try {
      currentDateLabel.textContent = formatDateFriendly(currentDate);
      hiddenDatePicker.value = currentDate;

      const [habitsRes, statsRes] = await Promise.all([
        fetch(`/api/habits?date=${currentDate}`),
        fetch(`/api/stats/weekly?date=${currentDate}`)
      ]);

      if (!habitsRes.ok || !statsRes.ok) throw new Error('Failed to load habit data');

      allHabits = await habitsRes.json();
      weeklyStats = await statsRes.json();

      renderHabits();
      renderSummaryCards();
    } catch (err) {
      console.error(err);
      showToast('Error loading habits: ' + err.message, 'error');
    }
  }

  // Render Habits
  function renderHabits() {
    habitsListContainer.innerHTML = '';

    let filtered = allHabits.filter(h => {
      if (activeCategory !== 'all' && h.category.toLowerCase() !== activeCategory.toLowerCase()) {
        return false;
      }
      if (activeStatus === 'pending' && h.completed_today) return false;
      if (activeStatus === 'completed' && !h.completed_today) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchName = h.name.toLowerCase().includes(q);
        const matchDesc = (h.description || '').toLowerCase().includes(q);
        if (!matchName && !matchDesc) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      emptyStateContainer.classList.remove('hidden');
      if (allHabits.length === 0) {
        emptyStateMsg.textContent = 'Start building momentum by creating your first daily habit.';
      } else {
        emptyStateMsg.textContent = 'No habits match your active filters or search.';
      }
      return;
    } else {
      emptyStateContainer.classList.add('hidden');
    }

    filtered.forEach(habit => {
      const card = document.createElement('div');
      card.className = `habit-card ${habit.completed_today ? 'is-completed' : ''}`;

      let dotsHtml = '';
      const dates = Object.keys(habit.recent_history || {}).sort();
      dates.forEach(d => {
        const isDone = habit.recent_history[d];
        const isTodayDot = (d === currentDate);
        dotsHtml += `<span class="day-dot ${isDone ? 'completed' : ''} ${isTodayDot ? 'today-ring' : ''}" title="${d}: ${isDone ? 'Completed' : 'Missed'}"></span>`;
      });

      card.innerHTML = `
        <div class="habit-accent-strip" style="background: ${habit.color || '#6366F1'};"></div>
        
        <div class="habit-card-top">
          <button class="habit-check-btn ${habit.completed_today ? 'checked' : ''}" data-id="${habit.id}" title="${habit.completed_today ? 'Mark Incomplete' : 'Mark Complete'}">
            <i data-lucide="check"></i>
          </button>
          
          <div class="habit-info">
            <div class="habit-badge-row">
              <span class="category-tag">${habit.category}</span>
              <span class="frequency-tag">• ${habit.frequency === 'daily' ? 'Daily' : habit.frequency}</span>
            </div>
            <h3 class="habit-name">${escapeHtml(habit.name)}</h3>
            ${habit.description ? `<p class="habit-desc">${escapeHtml(habit.description)}</p>` : ''}
          </div>

          <div class="habit-actions-menu">
            <button class="btn-icon-menu menu-toggle" data-id="${habit.id}">
              <i data-lucide="more-vertical"></i>
            </button>
            <div class="dropdown-menu hidden" id="menu-${habit.id}">
              <button class="dropdown-item log-btn" data-id="${habit.id}">
                <i data-lucide="edit-3"></i> Log Value / Notes
              </button>
              <button class="dropdown-item edit-btn" data-id="${habit.id}">
                <i data-lucide="sliders"></i> Edit Habit
              </button>
              <button class="dropdown-item danger-text delete-btn" data-id="${habit.id}">
                <i data-lucide="trash-2"></i> Delete
              </button>
            </div>
          </div>
        </div>

        <div class="habit-card-bottom">
          <div class="streak-badges">
            <span class="streak-pill ${habit.current_streak > 0 ? 'active' : 'inactive'}">
              <i data-lucide="flame"></i> ${habit.current_streak}d streak
            </span>
            <span class="streak-pill best" title="Longest streak recorded">
              <i data-lucide="award"></i> Best: ${habit.longest_streak}d
            </span>
          </div>

          <div class="history-dots" title="Last 7 days status">
            ${dotsHtml}
          </div>
        </div>
      `;

      habitsListContainer.appendChild(card);
    });

    lucide.createIcons();
    attachCardListeners();
  }

  function attachCardListeners() {
    document.querySelectorAll('.habit-check-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const hid = btn.getAttribute('data-id');
        await toggleHabit(hid);
      });
    });

    document.querySelectorAll('.menu-toggle').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const hid = btn.getAttribute('data-id');
        const menu = document.getElementById(`menu-${hid}`);
        document.querySelectorAll('.dropdown-menu').forEach(m => {
          if (m !== menu) m.classList.add('hidden');
        });
        menu.classList.toggle('hidden');
      });
    });

    document.querySelectorAll('.edit-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllMenus();
        const hid = parseInt(btn.getAttribute('data-id'));
        openEditModal(hid);
      });
    });

    document.querySelectorAll('.log-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllMenus();
        const hid = parseInt(btn.getAttribute('data-id'));
        openLogModal(hid);
      });
    });

    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        closeAllMenus();
        const hid = parseInt(btn.getAttribute('data-id'));
        if (confirm('Are you sure you want to delete this habit and all its history?')) {
          await deleteHabit(hid);
        }
      });
    });
  }

  function closeAllMenus() {
    document.querySelectorAll('.dropdown-menu').forEach(m => m.classList.add('hidden'));
  }

  window.addEventListener('click', () => closeAllMenus());

  // Toggle habit completion
  async function toggleHabit(habitId) {
    try {
      const res = await fetch(`/api/habits/${habitId}/toggle?date=${currentDate}`, {
        method: 'POST'
      });
      if (!res.ok) throw new Error('Failed to toggle habit');
      const updatedHabit = await res.json();
      await loadData();
      showToast(`"${updatedHabit.name}" updated! Streak: ${updatedHabit.current_streak} days 🔥`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Summary Cards Render
  function renderSummaryCards() {
    const total = allHabits.length;
    const completed = allHabits.filter(h => h.completed_today).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    todayPercent.textContent = `${pct}%`;
    todayCounts.textContent = `${completed} of ${total} habits completed`;
    todayProgressBar.style.width = `${pct}%`;
    progressCircle.setAttribute('stroke-dasharray', `${pct}, 100`);

    if (pct === 100 && total > 0) {
      completionStatusBadge.textContent = 'All Complete! 🌟';
      completionStatusBadge.style.background = 'rgba(16, 185, 129, 0.2)';
      completionStatusBadge.style.color = '#10B981';
    } else if (pct > 0) {
      completionStatusBadge.textContent = 'In Progress';
      completionStatusBadge.style.background = 'rgba(99, 102, 241, 0.15)';
      completionStatusBadge.style.color = '#6366F1';
    } else {
      completionStatusBadge.textContent = 'Not Started';
      completionStatusBadge.style.background = 'var(--bg-tertiary)';
      completionStatusBadge.style.color = 'var(--text-muted)';
    }

    let bestHabit = null;
    let maxStreak = 0;
    allHabits.forEach(h => {
      if (h.current_streak > maxStreak) {
        maxStreak = h.current_streak;
        bestHabit = h;
      }
    });

    topActiveStreak.textContent = maxStreak;
    topStreakHabit.textContent = bestHabit ? bestHabit.name : 'No active habits yet';

    if (weeklyStats) {
      weeklyConsistencyRate.textContent = `${weeklyStats.overall_completion_percentage}%`;
      weeklyCompletionsSummary.textContent = `${weeklyStats.total_completions} check-ins this week`;
      perfectDaysCount.textContent = weeklyStats.perfect_days;
    }
  }

  // Date Navigator Actions
  function shiftDate(days) {
    const [y, m, d] = currentDate.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    dateObj.setDate(dateObj.getDate() + days);

    const newYear = dateObj.getFullYear();
    const newMonth = String(dateObj.getMonth() + 1).padStart(2, '0');
    const newDay = String(dateObj.getDate()).padStart(2, '0');
    currentDate = `${newYear}-${newMonth}-${newDay}`;
    loadData();
  }

  prevDayBtn.addEventListener('click', () => shiftDate(-1));
  nextDayBtn.addEventListener('click', () => shiftDate(1));
  todayBtn.addEventListener('click', () => {
    currentDate = getTodayDateString();
    loadData();
  });

  datePickerTrigger.addEventListener('click', () => {
    hiddenDatePicker.showPicker ? hiddenDatePicker.showPicker() : hiddenDatePicker.focus();
  });

  hiddenDatePicker.addEventListener('change', (e) => {
    if (e.target.value) {
      currentDate = e.target.value;
      loadData();
    }
  });

  categoryChips.addEventListener('click', (e) => {
    if (e.target.classList.contains('chip')) {
      categoryChips.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      e.target.classList.add('active');
      activeCategory = e.target.getAttribute('data-category');
      renderHabits();
    }
  });

  statusFilterSelect.addEventListener('change', (e) => {
    activeStatus = e.target.value;
    renderHabits();
  });

  habitSearchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderHabits();
  });

  function openCreateModal() {
    modalTitle.textContent = 'Create New Habit';
    formHabitId.value = '';
    habitForm.reset();
    selectedColor = '#6366F1';
    selectedIcon = 'check-circle';
    updatePickerUI();
    habitModal.classList.remove('hidden');
    habitName.focus();
  }

  function openEditModal(habitId) {
    const habit = allHabits.find(h => h.id === habitId);
    if (!habit) return;

    modalTitle.textContent = 'Edit Habit';
    formHabitId.value = habit.id;
    habitName.value = habit.name;
    habitDescription.value = habit.description || '';
    habitCategory.value = habit.category || 'General';
    habitFrequency.value = habit.frequency || 'daily';
    habitTarget.value = habit.target_count || 1;
    habitUnit.value = habit.unit || 'times';
    selectedColor = habit.color || '#6366F1';
    selectedIcon = habit.icon || 'check-circle';
    updatePickerUI();
    habitModal.classList.remove('hidden');
  }

  function closeHabitModal() {
    habitModal.classList.add('hidden');
  }

  function updatePickerUI() {
    document.querySelectorAll('.color-dot').forEach(d => {
      d.classList.toggle('active', d.getAttribute('data-color') === selectedColor);
    });
    document.querySelectorAll('.icon-option').forEach(i => {
      i.classList.toggle('active', i.getAttribute('data-icon') === selectedIcon);
    });
  }

  document.getElementById('colorPickerGrid').addEventListener('click', (e) => {
    if (e.target.classList.contains('color-dot')) {
      selectedColor = e.target.getAttribute('data-color');
      updatePickerUI();
    }
  });

  document.getElementById('iconPickerGrid').addEventListener('click', (e) => {
    const opt = e.target.closest('.icon-option');
    if (opt) {
      selectedIcon = opt.getAttribute('data-icon');
      updatePickerUI();
    }
  });

  openNewHabitBtn.addEventListener('click', openCreateModal);
  emptyCreateBtn.addEventListener('click', openCreateModal);
  closeHabitModalBtn.addEventListener('click', closeHabitModal);
  cancelHabitBtn.addEventListener('click', closeHabitModal);

  habitForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = formHabitId.value;
    const payload = {
      name: habitName.value.trim(),
      description: habitDescription.value.trim(),
      category: habitCategory.value,
      frequency: habitFrequency.value,
      target_count: parseInt(habitTarget.value) || 1,
      unit: habitUnit.value.trim() || 'times',
      color: selectedColor,
      icon: selectedIcon
    };

    try {
      let res;
      if (id) {
        res = await fetch(`/api/habits/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch('/api/habits', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      if (!res.ok) throw new Error('Failed to save habit');
      closeHabitModal();
      showToast(id ? 'Habit updated successfully' : 'New habit created!');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  async function deleteHabit(habitId) {
    try {
      const res = await fetch(`/api/habits/${habitId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete habit');
      showToast('Habit deleted');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function openLogModal(habitId) {
    const habit = allHabits.find(h => h.id === habitId);
    if (!habit) return;

    logHabitId.value = habit.id;
    logModalTitle.textContent = `Log: ${habit.name}`;
    logHabitSubtitle.textContent = `Date: ${formatDateFriendly(currentDate)}`;
    logCountInput.value = habit.today_count || 1;
    logUnitLabel.textContent = habit.unit;
    logTargetHelper.textContent = `Daily Target: ${habit.target_count} ${habit.unit}`;
    logNotesInput.value = habit.today_notes || '';

    logModal.classList.remove('hidden');
    logCountInput.focus();
  }

  function closeLogModal() {
    logModal.classList.add('hidden');
  }

  closeLogModalBtn.addEventListener('click', closeLogModal);
  cancelLogBtn.addEventListener('click', closeLogModal);
  decLogBtn.addEventListener('click', () => {
    const val = Math.max(0, parseInt(logCountInput.value || 0) - 1);
    logCountInput.value = val;
  });
  incLogBtn.addEventListener('click', () => {
    const val = parseInt(logCountInput.value || 0) + 1;
    logCountInput.value = val;
  });

  logForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const hid = logHabitId.value;
    const countVal = parseInt(logCountInput.value) || 0;
    const habit = allHabits.find(h => h.id === parseInt(hid));
    const target = habit ? habit.target_count : 1;

    const payload = {
      date: currentDate,
      completed: countVal >= target,
      count: countVal,
      notes: logNotesInput.value.trim()
    };

    try {
      const res = await fetch(`/api/habits/${hid}/log`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to record progress');
      closeLogModal();
      showToast('Progress and notes updated!');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  exportModalBtn.addEventListener('click', () => backupModal.classList.remove('hidden'));
  closeBackupModalBtn.addEventListener('click', () => backupModal.classList.add('hidden'));

  exportJsonBtn.addEventListener('click', async () => {
    try {
      const res = await fetch('/api/export');
      if (!res.ok) throw new Error('Export failed');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `habits_backup_${currentDate}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Habits backup downloaded successfully!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  importJsonFileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const jsonData = JSON.parse(text);

      const res = await fetch('/api/import?clear_existing=false', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(jsonData)
      });

      if (!res.ok) throw new Error('Import failed');
      backupModal.classList.add('hidden');
      showToast('Data restored from JSON backup successfully!');
      await loadData();
    } catch (err) {
      showToast('Import error: ' + err.message, 'error');
    } finally {
      e.target.value = '';
    }
  });

  reseedDemoBtn.addEventListener('click', async () => {
    if (confirm('This will load realistic sample habits and 14 days of streak history. Continue?')) {
      try {
        const res = await fetch('/api/seed?force=true', { method: 'POST' });
        if (!res.ok) throw new Error('Reseed failed');
        backupModal.classList.add('hidden');
        showToast('Sample habits loaded!');
        await loadData();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });

  themeToggleBtn.addEventListener('click', toggleTheme);

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
    });
  }

  initTheme();
  loadData();
})();
