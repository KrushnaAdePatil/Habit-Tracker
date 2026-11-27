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

  function playSuccessSound() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {
      // AudioContext may be restricted before user gesture
    }
  }

  function triggerCelebration() {
    if (typeof confetti === 'function') {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#6366F1', '#10B981', '#F59E0B', '#EC4899']
      });
    }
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
    if (chartInstance && weeklyStats) {
      renderWeeklyChart(weeklyStats);
    }
  }

  function updateThemeIcon(theme) {
    if (theme === 'theme-light') {
      themeIcon.setAttribute('data-lucide', 'moon');
    } else {
      themeIcon.setAttribute('data-lucide', 'sun');
    }
    lucide.createIcons();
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
      if (document.getElementById('statsTab').classList.contains('active')) {
        renderAnalyticsTab();
      }
    } catch (err) {
      console.error(err);
      showToast('Error loading habits: ' + err.message, 'error');
    }
  }

  // Render Habits
  function renderHabits() {
    habitsListContainer.innerHTML = '';

    // Apply Filter & Search
    let filtered = allHabits.filter(h => {
      // Category filter
      if (activeCategory !== 'all' && h.category.toLowerCase() !== activeCategory.toLowerCase()) {
        return false;
      }
      // Status filter
      if (activeStatus === 'pending' && h.completed_today) return false;
      if (activeStatus === 'completed' && !h.completed_today) return false;
      // Search query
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

      // 7-day sparkline dots
      let dotsHtml = '';
      const dates = Object.keys(habit.recent_history || {}).sort();
      dates.forEach(d => {
        const isDone = habit.recent_history[d];
        const isTodayDot = (d === currentDate);
        dotsHtml += `<span class="day-dot ${isDone ? 'completed' : ''} ${isTodayDot ? 'today-ring' : ''}" title="${d}: ${isDone ? 'Completed' : 'Missed'}"></span>`;
      });

      // Target progress text
      const progressLabel = habit.target_count > 1 
        ? `${habit.today_count} / ${habit.target_count} ${habit.unit}`
        : `${habit.unit}`;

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
    // Checkbox toggles
    document.querySelectorAll('.habit-check-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const hid = btn.getAttribute('data-id');
        await toggleHabit(hid);
      });
    });

    // Menus
    document.querySelectorAll('.menu-toggle').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const hid = btn.getAttribute('data-id');
        const menu = document.getElementById(`menu-${hid}`);
        // Close others
        document.querySelectorAll('.dropdown-menu').forEach(m => {
          if (m !== menu) m.classList.add('hidden');
        });
        menu.classList.toggle('hidden');
      });
    });

    // Action buttons inside menu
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

      if (updatedHabit.completed_today) {
        playSuccessSound();
      }

      await loadData();

      // Check if 100% complete today
      const allDone = allHabits.length > 0 && allHabits.every(h => h.completed_today);
      if (allDone && updatedHabit.completed_today) {
        triggerCelebration();
        showToast('All daily habits completed! Outstanding consistency! 🔥', 'success');
      } else if (updatedHabit.completed_today) {
        showToast(`"${updatedHabit.name}" completed! Streak: ${updatedHabit.current_streak} days 🔥`);
      }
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

    // Circular SVG dasharray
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

    // Top active streak
    let bestHabit = null;
    let maxStreak = 0;
    allHabits.forEach(h => {
      if (h.current_streak > maxStreak) {
        maxStreak = h.current_streak;
        bestHabit = h;
      }
    });

    topActiveStreak.textContent = maxStreak;
    topStreakHabit.textContent = bestHabit ? bestHabit.name : 'No active streaks yet';

    // Weekly summary
    if (weeklyStats) {
      weeklyConsistencyRate.textContent = `${weeklyStats.overall_completion_percentage}%`;
      weeklyCompletionsSummary.textContent = `${weeklyStats.total_completions} check-ins this week`;
      perfectDaysCount.textContent = weeklyStats.perfect_days;
    }
  }

  // Analytics View Tab
  function renderAnalyticsTab() {
    if (!weeklyStats) return;

    document.getElementById('weekRangeLabel').textContent = 
      `${formatDateFriendly(weeklyStats.start_date)} — ${formatDateFriendly(weeklyStats.end_date)}`;
    document.getElementById('chartOverallBadge').textContent = 
      `Weekly Consistency: ${weeklyStats.overall_completion_percentage}%`;

    renderWeeklyChart(weeklyStats);
    renderStreaksLeaderboard(weeklyStats.streaks_leaderboard);
    renderCategoryBreakdown(weeklyStats.category_breakdown);
    renderInsights(weeklyStats);
  }

  // Chart.js Weekly Bar Chart
  function renderWeeklyChart(stats) {
    const ctx = document.getElementById('weeklyBarChart').getContext('2d');
    if (chartInstance) {
      chartInstance.destroy();
    }

    const isDark = document.body.classList.contains('theme-dark');
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)';

    const labels = stats.daily_stats.map(d => `${d.day_name} (${d.completed_count}/${d.total_habits})`);
    const dataValues = stats.daily_stats.map(d => d.percentage);
    const backgroundColors = stats.daily_stats.map(d => {
      if (d.percentage === 100) return '#10B981';
      if (d.percentage >= 60) return '#6366F1';
      if (d.percentage > 0) return '#F59E0B';
      return isDark ? '#334155' : '#CBD5E1';
    });

    chartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Daily Completion %',
          data: dataValues,
          backgroundColor: backgroundColors,
          borderRadius: 8,
          borderSkipped: false,
          maxBarThickness: 45
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => `Completion: ${context.parsed.y}%`
            }
          }
        },
        scales: {
          y: {
            min: 0,
            max: 100,
            ticks: {
              stepSize: 25,
              color: textColor,
              callback: val => `${val}%`
            },
            grid: { color: gridColor }
          },
          x: {
            ticks: { color: textColor },
            grid: { display: false }
          }
        }
      }
    });
  }

  // Leaderboard
  function renderStreaksLeaderboard(leaderboard) {
    const container = document.getElementById('streaksLeaderboardContainer');
    container.innerHTML = '';

    if (!leaderboard || leaderboard.length === 0) {
      container.innerHTML = '<p class="helper-text">No habits logged yet.</p>';
      return;
    }

    leaderboard.slice(0, 6).forEach((item, idx) => {
      const el = document.createElement('div');
      el.className = 'leaderboard-item';

      let rankClass = '';
      if (idx === 0) rankClass = 'gold';
      else if (idx === 1) rankClass = 'silver';
      else if (idx === 2) rankClass = 'bronze';

      el.innerHTML = `
        <div class="lb-left">
          <span class="lb-rank ${rankClass}">#${idx + 1}</span>
          <div>
            <div class="lb-title">${escapeHtml(item.name)}</div>
            <div class="lb-cat">${escapeHtml(item.category)} • 7d rate: ${item.weekly_rate}%</div>
          </div>
        </div>
        <div class="lb-right">
          <div class="lb-streak" title="Current streak">
            <i data-lucide="flame"></i> ${item.current_streak}d
          </div>
        </div>
      `;
      container.appendChild(el);
    });

    lucide.createIcons();
  }

  // Category Breakdown
  function renderCategoryBreakdown(categories) {
    const container = document.getElementById('categoryBreakdownContainer');
    container.innerHTML = '';

    const keys = Object.keys(categories || {});
    if (keys.length === 0) {
      container.innerHTML = '<p class="helper-text">No category data available.</p>';
      return;
    }

    keys.forEach(cat => {
      const data = categories[cat];
      const el = document.createElement('div');
      el.className = 'cat-bar-item';
      el.innerHTML = `
        <div class="cat-bar-meta">
          <span>${escapeHtml(cat)} (${data.habit_count} ${data.habit_count === 1 ? 'habit' : 'habits'})</span>
          <span>${data.percentage}%</span>
        </div>
        <div class="cat-bar-track">
          <div class="cat-bar-fill" style="width: ${data.percentage}%;"></div>
        </div>
      `;
      container.appendChild(el);
    });
  }

  // Insights
  function renderInsights(stats) {
    const container = document.getElementById('insightsContent');
    container.innerHTML = '';

    const pct = stats.overall_completion_percentage;
    let encouragement = '';
    let icon = 'award';
    let iconColor = '#10B981';

    if (pct >= 85) {
      encouragement = "Phenomenal discipline! You're performing in the top tier of consistency.";
      icon = 'zap';
      iconColor = '#F59E0B';
    } else if (pct >= 60) {
      encouragement = "Great momentum! Keep anchoring your daily cues to maintain this trajectory.";
      icon = 'flame';
      iconColor = '#6366F1';
    } else {
      encouragement = "Every small step counts. Focus on ticking off just 1 or 2 core habits today!";
      icon = 'compass';
      iconColor = '#06B6D4';
    }

    const items = [
      {
        icon: icon,
        color: iconColor,
        text: encouragement
      },
      {
        icon: 'calendar-check',
        color: '#10B981',
        text: `You recorded <strong>${stats.perfect_days} perfect days</strong> this week where 100% of habits were checked off.`
      },
      {
        icon: 'trending-up',
        color: '#8B5CF6',
        text: `Total check-ins this week: <strong>${stats.total_completions}</strong> across ${stats.total_active_habits} active habits.`
      }
    ];

    items.forEach(it => {
      const pill = document.createElement('div');
      pill.className = 'insight-pill';
      pill.innerHTML = `
        <i data-lucide="${it.icon}" style="color: ${it.color};"></i>
        <div>${it.text}</div>
      `;
      container.appendChild(pill);
    });

    lucide.createIcons();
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

  // Category and Status Filters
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

  // Tab Switching
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.getAttribute('data-tab');

      if (tab === 'habitsTab') {
        habitsTab.classList.add('active');
        statsTab.classList.remove('active');
        habitsFilterRow.style.display = 'flex';
        renderHabits();
      } else {
        habitsTab.classList.remove('active');
        statsTab.classList.add('active');
        habitsFilterRow.style.display = 'none';
        renderAnalyticsTab();
      }
    });
  });

  // Create & Edit Habit Modal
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

  // Color & Icon Picker clicks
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

  // Delete Habit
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

  // Log Modal Handling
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

  // Backup & Restore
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

  // Theme & Device Mode
  const deviceStage = document.getElementById('deviceStage');
  const modeTabletPortraitBtn = document.getElementById('modeTabletPortraitBtn');
  const modeTabletLandscapeBtn = document.getElementById('modeTabletLandscapeBtn');
  const modeMobileBtn = document.getElementById('modeMobileBtn');
  const modeFullscreenBtn = document.getElementById('modeFullscreenBtn');
  const statusClock = document.getElementById('statusClock');
  const statusDateSub = document.getElementById('statusDateSub');

  function initDeviceMode() {
    const saved = localStorage.getItem('habitpulse_device_mode') || 'mode-tablet-portrait';
    setDeviceMode(saved);

    if (modeTabletPortraitBtn) {
      modeTabletPortraitBtn.addEventListener('click', () => setDeviceMode('mode-tablet-portrait'));
    }
    if (modeTabletLandscapeBtn) {
      modeTabletLandscapeBtn.addEventListener('click', () => setDeviceMode('mode-tablet-landscape'));
    }
    if (modeMobileBtn) {
      modeMobileBtn.addEventListener('click', () => setDeviceMode('mode-mobile'));
    }
    if (modeFullscreenBtn) {
      modeFullscreenBtn.addEventListener('click', () => setDeviceMode('mode-fullscreen'));
    }
  }

  function setDeviceMode(mode) {
    if (!deviceStage) return;
    deviceStage.className = `device-stage ${mode}`;
    localStorage.setItem('habitpulse_device_mode', mode);

    const buttons = [
      { el: modeTabletPortraitBtn, mode: 'mode-tablet-portrait' },
      { el: modeTabletLandscapeBtn, mode: 'mode-tablet-landscape' },
      { el: modeMobileBtn, mode: 'mode-mobile' },
      { el: modeFullscreenBtn, mode: 'mode-fullscreen' }
    ];

    buttons.forEach(b => {
      if (b.el) b.el.classList.toggle('active', b.mode === mode);
    });

    setTimeout(() => {
      if (chartInstance && weeklyStats) {
        chartInstance.resize();
      }
    }, 360);
  }

  function startLiveStatusClock() {
    function tick() {
      const now = new Date();
      if (statusClock) {
        statusClock.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
      if (statusDateSub) {
        statusDateSub.textContent = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
      }
    }
    tick();
    setInterval(tick, 1000);
  }

  // Initialize
  initTheme();
  initDeviceMode();
  startLiveStatusClock();
  loadData();
})();
