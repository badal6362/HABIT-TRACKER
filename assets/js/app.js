(function () {
  "use strict";

  function debounce(callback, wait) {
    var timer = null;

    return function () {
      var args = arguments;
      var context = this;

      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        callback.apply(context, args);
      }, wait);
    };
  }

  function cacheElements() {
    return {
      appLayout: document.getElementById("appLayout"),
      sidebarToggle: document.getElementById("sidebarToggle"),
      themeToggle: document.getElementById("themeToggle"),
      navButtons: Array.from(document.querySelectorAll("[data-panel-target]")),
      panels: Array.from(document.querySelectorAll(".panel[data-panel]")),

      headerGreeting: document.getElementById("headerGreeting"),
      headerSubcopy: document.getElementById("headerSubcopy"),
      openFocusModeBtn: document.getElementById("openFocusModeBtn"),
      openFocusModeNav: document.getElementById("openFocusModeNav"),
      launchFocusModeInline: document.getElementById("launchFocusModeInline"),

      profileMenuBtn: document.getElementById("profileMenuBtn"),
      avatarInitial: document.getElementById("avatarInitial"),
      profileDropdown: document.getElementById("profileDropdown"),
      profileMenuName: document.getElementById("profileMenuName"),
      profileMenuEmail: document.getElementById("profileMenuEmail"),
      openProfileBtn: document.getElementById("openProfileBtn"),
      openProfileNavBtn: document.getElementById("openProfileNavBtn"),
      logoutBtn: document.getElementById("logoutBtn"),
      logoutNavBtn: document.getElementById("logoutNavBtn"),
      profileThemeToggle: document.getElementById("profileThemeToggle"),

      coachHeadline: document.getElementById("coachHeadline"),
      coachSubheadline: document.getElementById("coachSubheadline"),
      coachList: document.getElementById("coachList"),
      levelValue: document.getElementById("levelValue"),
      xpValue: document.getElementById("xpValue"),
      levelProgressFill: document.getElementById("levelProgressFill"),
      levelProgressText: document.getElementById("levelProgressText"),
      rewardMilestones: document.getElementById("rewardMilestones"),

      totalHabits: document.getElementById("totalHabits"),
      completedToday: document.getElementById("completedToday"),
      successRate: document.getElementById("successRate"),
      longestStreak: document.getElementById("longestStreak"),

      habitForm: document.getElementById("habitForm"),
      habitId: document.getElementById("habitId"),
      habitInput: document.getElementById("habitInput"),
      categorySelect: document.getElementById("categorySelect"),
      colorSelect: document.getElementById("colorSelect"),
      timeSelect: document.getElementById("timeSelect"),
      difficultySelect: document.getElementById("difficultySelect"),
      tagsInput: document.getElementById("tagsInput"),
      notesInput: document.getElementById("notesInput"),
      addBtn: document.getElementById("addBtn"),
      cancelEditBtn: document.getElementById("cancelEditBtn"),
      habitSearch: document.getElementById("habitSearch"),
      habitFilter: document.getElementById("habitFilter"),
      statusFilter: document.getElementById("statusFilter"),
      habitList: document.getElementById("habitList"),
      emptyState: document.getElementById("emptyState"),

      bundleNameInput: document.getElementById("bundleNameInput"),
      bundleColorSelect: document.getElementById("bundleColorSelect"),
      bundleHabitOptions: document.getElementById("bundleHabitOptions"),
      createBundleBtn: document.getElementById("createBundleBtn"),
      bundleList: document.getElementById("bundleList"),
      bundleEmptyState: document.getElementById("bundleEmptyState"),

      moodButtons: document.getElementById("moodButtons"),
      todayMoodSummary: document.getElementById("todayMoodSummary"),
      moodHistoryList: document.getElementById("moodHistoryList"),
      moodFeedbackBanner: document.getElementById("moodFeedbackBanner"),
      focusReadyCount: document.getElementById("focusReadyCount"),
      focusPreviewList: document.getElementById("focusPreviewList"),
      smartInsightList: document.getElementById("smartInsightList"),
      moodInsightList: document.getElementById("moodInsightList"),
      badgeStrip: document.getElementById("badgeStrip"),
      bestDayPerformance: document.getElementById("bestDayPerformance"),
      worstHabitValue: document.getElementById("worstHabitValue"),
      completionTrendValue: document.getElementById("completionTrendValue"),
      habitDNAProfile: document.getElementById("habitDNAProfile"),
      habitDNADescription: document.getElementById("habitDNADescription"),
      timeLeakAlert: document.getElementById("timeLeakAlert"),

      analyticsLongestStreak: document.getElementById("analyticsLongestStreak"),
      analyticsTotalCompleted: document.getElementById("analyticsTotalCompleted"),
      analyticsSuccessRate: document.getElementById("analyticsSuccessRate"),
      analyticsBestWeekday: document.getElementById("analyticsBestWeekday"),
      weeklyCompletionChart: document.getElementById("weeklyCompletionChart"),
      completionRatioChart: document.getElementById("completionRatioChart"),
      heatmapGrid: document.getElementById("heatmapGrid"),
      heatmapLegend: document.getElementById("heatmapLegend"),
      analyticsSmartInsights: document.getElementById("analyticsSmartInsights"),
      analyticsMoodInsights: document.getElementById("analyticsMoodInsights"),

      deleteModal: document.getElementById("deleteModal"),
      deleteModalText: document.getElementById("deleteModalText"),
      confirmDeleteBtn: document.getElementById("confirmDeleteBtn"),

      profileModal: document.getElementById("profileModal"),
      profileForm: document.getElementById("profileForm"),
      profileName: document.getElementById("profileName"),
      profileEmail: document.getElementById("profileEmail"),
      avatarColor: document.getElementById("avatarColor"),
      avatarColorPreview: document.getElementById("avatarColorPreview"),
      profileHeroInitial: document.getElementById("profileHeroInitial"),
      profileHeroName: document.getElementById("profileHeroName"),
      profileHeroEmail: document.getElementById("profileHeroEmail"),
      profileBio: document.getElementById("profileBio"),
      profileDailyTarget: document.getElementById("profileDailyTarget"),
      profileWeeklyFocusGoal: document.getElementById("profileWeeklyFocusGoal"),
      profilePreferredMode: document.getElementById("profilePreferredMode"),
      profileJoined: document.getElementById("profileJoined"),
      profileTotalHabits: document.getElementById("profileTotalHabits"),
      profileTotalCompleted: document.getElementById("profileTotalCompleted"),
      profileLongestStreak: document.getElementById("profileLongestStreak"),
      profileProductivity: document.getElementById("profileProductivity"),
      profileLevel: document.getElementById("profileLevel"),
      profileXp: document.getElementById("profileXp"),
      profileCurrentStreak: document.getElementById("profileCurrentStreak"),
      profileAchievementCount: document.getElementById("profileAchievementCount"),
      profileFocusMinutes: document.getElementById("profileFocusMinutes"),
      profileBioPreview: document.getElementById("profileBioPreview"),
      profilePreferredModeLabel: document.getElementById("profilePreferredModeLabel"),
      profileHabitGoalLabel: document.getElementById("profileHabitGoalLabel"),
      profileHabitGoalFill: document.getElementById("profileHabitGoalFill"),
      profileFocusGoalLabel: document.getElementById("profileFocusGoalLabel"),
      profileFocusGoalFill: document.getElementById("profileFocusGoalFill"),
      profileBadges: document.getElementById("profileBadges"),

      focusConfigModal: document.getElementById("focusConfigModal"),
      focusConfigForm: document.getElementById("focusConfigForm"),
      focusConfigDuration: document.getElementById("focusConfigDuration"),
      focusConfigSound: document.getElementById("focusConfigSound"),
      focusConfigBreak: document.getElementById("focusConfigBreak"),

      focusMode: document.getElementById("focusMode"),
      closeFocusModeBtn: document.getElementById("closeFocusModeBtn"),
      focusTimerDisplay: document.getElementById("focusTimerDisplay"),
      focusTimerStartBtn: document.getElementById("focusTimerStartBtn"),
      focusTimerPauseBtn: document.getElementById("focusTimerPauseBtn"),
      focusTimerResetBtn: document.getElementById("focusTimerResetBtn"),
      focusTimerPreset: document.getElementById("focusTimerPreset"),
      focusHabitList: document.getElementById("focusHabitList"),
      focusEmptyState: document.getElementById("focusEmptyState"),

      exportBtn: document.getElementById("exportBtn"),
      importBtn: document.getElementById("importBtn"),
      importFileInput: document.getElementById("importFileInput")
    };
  }

  function renderSimpleList(container, items, emptyMessage) {
    if (!container) {
      return;
    }

    container.innerHTML = "";

    if (!items || !items.length) {
      var empty = document.createElement("li");
      empty.textContent = emptyMessage || "No insights yet.";
      container.appendChild(empty);
      return;
    }

    items.forEach(function (item) {
      var row = document.createElement("li");
      row.textContent = item;
      container.appendChild(row);
    });
  }

  function updateMainStats(elements, stats) {
    if (elements.totalHabits) {
      elements.totalHabits.textContent = String(stats.totalHabits || 0);
    }

    if (elements.completedToday) {
      elements.completedToday.textContent = String(stats.completedToday || 0);
    }

    if (elements.successRate) {
      elements.successRate.textContent = String(stats.successRate || 0) + "%";
    }

    if (elements.longestStreak) {
      elements.longestStreak.textContent = String(stats.longestStreak || 0) + " days";
    }

    if (elements.levelValue) {
      elements.levelValue.textContent = String(stats.level || 1);
    }

    if (elements.xpValue) {
      elements.xpValue.textContent = String(stats.xp || 0) + " XP";
    }

    if (elements.levelProgressFill) {
      elements.levelProgressFill.style.width = String(stats.levelProgress || 0) + "%";
    }

    if (elements.levelProgressText) {
      elements.levelProgressText.textContent = String(stats.xpToNextLevel || 0) + " XP to next level";
    }

    if (elements.rewardMilestones) {
      elements.rewardMilestones.innerHTML = (stats.rewardMilestones || []).map(function (milestone) {
        return '<span class="reward-pill' + (milestone.unlocked ? " is-unlocked" : "") + '">' + milestone.title + "</span>";
      }).join("");
    }

    if (elements.coachHeadline) {
      elements.coachHeadline.textContent = stats.coach ? stats.coach.headline : "Your routine is gaining shape.";
    }

    if (elements.coachSubheadline) {
      elements.coachSubheadline.textContent = stats.coach ? stats.coach.subheadline : "";
    }

    renderSimpleList(elements.coachList, stats.coach ? stats.coach.items : [], "Add habits to activate coach suggestions.");
    renderSimpleList(elements.smartInsightList, stats.smartInsights, "Complete habits to unlock behavior insights.");
    renderSimpleList(elements.moodInsightList, stats.moodInsights, "Log mood to unlock mood correlations.");

    if (elements.bestDayPerformance) {
      elements.bestDayPerformance.textContent = stats.bestDayPerformance || "No pattern yet";
    }

    if (elements.worstHabitValue) {
      elements.worstHabitValue.textContent = stats.worstHabit || "No weak habit yet";
    }

    if (elements.completionTrendValue) {
      elements.completionTrendValue.textContent = stats.completionTrend || "Flat vs last week";
    }

    if (elements.habitDNAProfile) {
      elements.habitDNAProfile.textContent = stats.habitDNA ? stats.habitDNA.title : "Fresh Starter";
    }

    if (elements.habitDNADescription) {
      elements.habitDNADescription.textContent = stats.habitDNA ? stats.habitDNA.description : "";
    }

    if (elements.timeLeakAlert) {
      elements.timeLeakAlert.textContent = stats.timeLeakAlert || "No time leaks detected yet.";
    }

    if (elements.headerSubcopy) {
      elements.headerSubcopy.textContent = stats.mood
        ? "Today's mood is " + stats.mood.label + ". You perform best on " + stats.bestWeekday + "."
        : "Your system is learning how consistency, mood, and routines interact.";
    }
  }

  function resetHabitForm(elements) {
    elements.habitId.value = "";
    elements.habitForm.reset();
    elements.categorySelect.value = "Health";
    elements.colorSelect.value = "blue";
    elements.timeSelect.value = "anytime";
    elements.difficultySelect.value = "medium";
    elements.addBtn.textContent = "Add Habit";
    elements.cancelEditBtn.hidden = true;
  }

  function populateHabitForm(elements, habit) {
    if (!habit) {
      return;
    }

    elements.habitId.value = habit.id;
    elements.habitInput.value = habit.name;
    elements.categorySelect.value = habit.category;
    elements.colorSelect.value = habit.color;
    elements.timeSelect.value = habit.timeOfDay;
    elements.difficultySelect.value = habit.difficulty;
    elements.tagsInput.value = (habit.tags || []).join(", ");
    elements.notesInput.value = habit.notes || "";
    elements.addBtn.textContent = "Save Habit";
    elements.cancelEditBtn.hidden = false;
    elements.habitInput.focus();
    elements.habitInput.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function initFocusMode(elements, habitsModule, ui) {
    var FOCUS_CONFIG_KEY = "habittrack:focusConfig";
    var isFocusPage = document.body.classList.contains("focus-page");
    var timerState = {
      intervalId: null,
      remainingSeconds: 25 * 60
    };

    function safeParse(value, fallback) {
      if (!value) {
        return fallback;
      }

      try {
        return JSON.parse(value);
      } catch (error) {
        return fallback;
      }
    }

    function getSelectedFocusMinutes() {
      var presetValue = elements.focusTimerPreset ? elements.focusTimerPreset.value : "25";
      return Math.max(1, parseInt(presetValue, 10) || 25);
    }

    function applySavedConfig() {
      var savedConfig = safeParse(window.localStorage ? localStorage.getItem(FOCUS_CONFIG_KEY) : "", {});
      var duration = String(Math.max(1, Number(savedConfig.duration) || 25));

      if (elements.focusConfigDuration) {
        elements.focusConfigDuration.value = duration;
      }

      if (elements.focusTimerPreset) {
        elements.focusTimerPreset.value = duration;
      }

      if (elements.focusConfigSound) {
        elements.focusConfigSound.checked = savedConfig.playSound !== false;
      }

      if (elements.focusConfigBreak) {
        elements.focusConfigBreak.checked = Boolean(savedConfig.autoBreak);
      }
    }

    function formatTime(totalSeconds) {
      var minutes = Math.floor(totalSeconds / 60);
      var seconds = totalSeconds % 60;
      return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
    }

    function updateDisplay() {
      if (elements.focusTimerDisplay) {
        elements.focusTimerDisplay.textContent = formatTime(timerState.remainingSeconds);
      }

      updateTimerButtons();
    }

    function updateTimerButtons() {
      if (elements.focusTimerStartBtn) {
        elements.focusTimerStartBtn.disabled = Boolean(timerState.intervalId);
        if (timerState.intervalId) {
          elements.focusTimerStartBtn.textContent = "Running";
        } else if (timerState.remainingSeconds <= 0) {
          elements.focusTimerStartBtn.textContent = "Restart";
        } else {
          elements.focusTimerStartBtn.textContent = "Start";
        }
      }

      if (elements.focusTimerPauseBtn) {
        elements.focusTimerPauseBtn.disabled = !timerState.intervalId;
      }
    }

    function syncBodyScrollLock() {
      var anyOpen = document.querySelector(".modal-backdrop:not([hidden]), .focus-mode:not([hidden])");
      document.body.style.overflow = anyOpen ? "hidden" : "";
    }

    function stopTimer() {
      if (timerState.intervalId) {
        window.clearInterval(timerState.intervalId);
        timerState.intervalId = null;
      }

      updateTimerButtons();
    }

    function resetTimer() {
      stopTimer();
      timerState.remainingSeconds = getSelectedFocusMinutes() * 60;
      requestAnimationFrame(updateDisplay);
    }

    function openFocusMode() {
      if (!elements.focusMode) {
        if (!isFocusPage) {
          window.location.href = "focus.html";
        }
        return;
      }

      elements.focusMode.hidden = false;
      elements.focusMode.setAttribute("aria-hidden", "false");
      elements.focusMode.classList.add("is-open", "perf-layer");
      elements.focusMode.style.transform = "translateZ(0)";
      elements.focusMode.style.contain = "layout style paint";
      syncBodyScrollLock();
      resetTimer();
    }

    function closeFocusMode() {
      if (isFocusPage) {
        window.location.href = "dashboard.html";
        return;
      }

      if (!elements.focusMode) {
        return;
      }

      stopTimer();
      timerState.remainingSeconds = getSelectedFocusMinutes() * 60;
      elements.focusMode.hidden = true;
      elements.focusMode.setAttribute("aria-hidden", "true");
      elements.focusMode.classList.remove("is-open", "perf-layer");
      syncBodyScrollLock();
      updateDisplay();
    }

    function openFocusConfig() {
      if (window.HabitUI && elements.focusConfigModal) {
        window.HabitUI.openModal(elements.focusConfigModal);
        if (elements.focusConfigModal.querySelector(".modal")) {
          elements.focusConfigModal.querySelector(".modal").classList.add("perf-layer");
        }
        return;
      }

      openFocusMode();
    }

    if (elements.openFocusModeBtn) {
      elements.openFocusModeBtn.addEventListener("click", openFocusConfig);
    }

    if (elements.openFocusModeNav) {
      elements.openFocusModeNav.addEventListener("click", openFocusConfig);
    }

    if (elements.launchFocusModeInline) {
      elements.launchFocusModeInline.addEventListener("click", openFocusConfig);
    }

    if (elements.focusConfigForm) {
      elements.focusConfigForm.addEventListener("submit", function (event) {
        event.preventDefault();

        var duration = Math.max(1, parseInt(elements.focusConfigDuration && elements.focusConfigDuration.value, 10) || 25);
        var playSound = elements.focusConfigSound ? elements.focusConfigSound.checked : true;
        var autoBreak = elements.focusConfigBreak ? elements.focusConfigBreak.checked : false;

        if (window.localStorage) {
          localStorage.setItem(
            FOCUS_CONFIG_KEY,
            JSON.stringify({
              duration: duration,
              playSound: playSound,
              autoBreak: autoBreak
            })
          );
        }

        if (elements.focusTimerPreset) {
          elements.focusTimerPreset.value = String(duration);
        }

        if (window.HabitUI && elements.focusConfigModal) {
          window.HabitUI.closeModal(elements.focusConfigModal);
        }

        openFocusMode();
      });
    }

    if (elements.closeFocusModeBtn) {
      elements.closeFocusModeBtn.addEventListener("click", closeFocusMode);
    }

    if (elements.focusTimerPreset) {
      elements.focusTimerPreset.addEventListener("change", resetTimer);
    }

    if (elements.focusTimerStartBtn) {
      elements.focusTimerStartBtn.addEventListener("click", function () {
        if (timerState.intervalId) {
          return;
        }

        if (timerState.remainingSeconds <= 0) {
          resetTimer();
        }

        timerState.intervalId = window.setInterval(function () {
          timerState.remainingSeconds -= 1;

          if (timerState.remainingSeconds <= 0) {
            stopTimer();
            timerState.remainingSeconds = 0;
            updateDisplay();
            var completedMinutes = getSelectedFocusMinutes();
            habitsModule.recordFocusSession(completedMinutes);
            ui.toast("Focus session complete! +" + completedMinutes + " min logged.", "success");
            return;
          }

          requestAnimationFrame(updateDisplay);
        }, 1000);
        updateTimerButtons();
      });
    }

    if (elements.focusTimerPauseBtn) {
      elements.focusTimerPauseBtn.addEventListener("click", stopTimer);
    }

    if (elements.focusTimerResetBtn) {
      elements.focusTimerResetBtn.addEventListener("click", resetTimer);
    }

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && elements.focusMode && !elements.focusMode.hidden) {
        closeFocusMode();
      }
    });

    applySavedConfig();
    resetTimer();
  }

  function initDashboard() {
    if (!document.body.classList.contains("app-body")) {
      return;
    }

    if (!window.AuthUtils || !window.AuthUtils.requireAuth("login.html")) {
      return;
    }

    var currentUserEmail = window.AuthUtils.getCurrentUserEmail();
    if (!currentUserEmail) {
      window.location.href = "login.html";
      return;
    }

    var elements = cacheElements();
    var ui = window.HabitUI;
    var profileModule = window.ProfileModule;
    var habitsModule = window.HabitsModule;
    var analyticsModule = window.AnalyticsModule;
    var habitsReady = false;

    ui.initThemeToggle(elements.themeToggle);
    ui.initThemeToggle(elements.profileThemeToggle);
    ui.initSidebar(elements.appLayout, elements.sidebarToggle);
    ui.bindModalDismiss(elements.deleteModal);
    ui.bindModalDismiss(elements.profileModal);
    ui.bindModalDismiss(elements.focusConfigModal);
    ui.initPanelTabs(elements.navButtons, elements.panels, function (panelName) {
      if (panelName === "analytics" && habitsReady) {
        analyticsModule.render(habitsModule.getStats().analytics);
        window.requestAnimationFrame(function () {
          analyticsModule.resize();
        });
      }
    });

    analyticsModule.init({
      elements: {
        weeklyChart: elements.weeklyCompletionChart,
        completionRatioChart: elements.completionRatioChart,
        analyticsLongestStreak: elements.analyticsLongestStreak,
        analyticsTotalCompleted: elements.analyticsTotalCompleted,
        analyticsSuccessRate: elements.analyticsSuccessRate,
        analyticsBestWeekday: elements.analyticsBestWeekday,
        heatmapGrid: elements.heatmapGrid,
        heatmapLegend: elements.heatmapLegend,
        analyticsSmartInsights: elements.analyticsSmartInsights,
        analyticsMoodInsights: elements.analyticsMoodInsights
      }
    });

    function syncAchievements(stats, shouldNotify) {
      (stats.achievementCandidates || []).forEach(function (candidate) {
        var unlocked = profileModule.unlockBadge(candidate);
        if (unlocked && shouldNotify) {
          ui.toast("Achievement unlocked: " + candidate.title, "achievement", 3600);
        }
      });
    }

    function onStatsChanged(stats) {
      updateMainStats(elements, stats);
      analyticsModule.render(stats.analytics);
      profileModule.updateStatsInModal();
      syncAchievements(stats, false);
    }

    habitsModule.init({
      email: currentUserEmail,
      elements: {
        habitList: elements.habitList,
        emptyState: elements.emptyState,
        bundleHabitOptions: elements.bundleHabitOptions,
        bundleList: elements.bundleList,
        bundleEmptyState: elements.bundleEmptyState,
        moodButtons: elements.moodButtons,
        todayMoodSummary: elements.todayMoodSummary,
        moodHistoryList: elements.moodHistoryList,
        moodFeedbackBanner: elements.moodFeedbackBanner,
        focusPreviewList: elements.focusPreviewList,
        focusReadyCount: elements.focusReadyCount,
        focusHabitList: elements.focusHabitList,
        focusEmptyState: elements.focusEmptyState
      },
      onToast: function (message, type) {
        ui.toast(message, type);
      },
      onStatsChange: onStatsChanged,
      onDeleteRequested: function (habit) {
        if (elements.deleteModal && elements.deleteModalText) {
          elements.deleteModalText.textContent = 'Delete "' + habit.name + '"? This action cannot be undone.';
          ui.openModal(elements.deleteModal);
          return;
        }

        if (window.confirm('Delete "' + habit.name + '"? This action cannot be undone.')) {
          habitsModule.confirmDelete();
        } else {
          habitsModule.cancelDelete();
        }
      },
      onProgress: function (payload) {
        if (payload.kind === "bundle") {
          ui.toast(payload.bundleName + " completed. +" + payload.xpAwarded + " XP.", "success");
        } else {
          ui.toast(payload.habitName + " completed. +" + payload.xpAwarded + " XP.", "success");
        }

        if (payload.streak >= 2) {
          ui.toast(payload.habitName + " streak: " + payload.streak + " days.", "info");
        }

        if (payload.levelUp) {
          ui.toast("Level " + payload.level + " unlocked.", "achievement", 3800);
        }

        syncAchievements(payload.stats, true);
      },
      onEditRequested: function (habit) {
        if (elements.habitForm && elements.habitInput) {
          populateHabitForm(elements, habit);
          return;
        }

        window.location.href = "habits.html";
      }
    });
    habitsReady = true;

    profileModule.init({
      email: currentUserEmail,
      elements: {
        headerGreeting: elements.headerGreeting,
        profileMenuBtn: elements.profileMenuBtn,
        avatarInitial: elements.avatarInitial,
        profileDropdown: elements.profileDropdown,
        profileMenuName: elements.profileMenuName,
        profileMenuEmail: elements.profileMenuEmail,
        openProfileBtn: elements.openProfileBtn,
        openProfileNavBtn: elements.openProfileNavBtn,
        logoutBtn: elements.logoutBtn,
        logoutNavBtn: elements.logoutNavBtn,
        profileModal: elements.profileModal,
        profileForm: elements.profileForm,
        profileName: elements.profileName,
        profileEmail: elements.profileEmail,
        avatarColor: elements.avatarColor,
        avatarColorPreview: elements.avatarColorPreview,
        profileHeroInitial: elements.profileHeroInitial,
        profileHeroName: elements.profileHeroName,
        profileHeroEmail: elements.profileHeroEmail,
        profileBio: elements.profileBio,
        profileDailyTarget: elements.profileDailyTarget,
        profileWeeklyFocusGoal: elements.profileWeeklyFocusGoal,
        profilePreferredMode: elements.profilePreferredMode,
        profileJoined: elements.profileJoined,
        profileTotalHabits: elements.profileTotalHabits,
        profileTotalCompleted: elements.profileTotalCompleted,
        profileLongestStreak: elements.profileLongestStreak,
        profileProductivity: elements.profileProductivity,
        profileLevel: elements.profileLevel,
        profileXp: elements.profileXp,
        profileCurrentStreak: elements.profileCurrentStreak,
        profileAchievementCount: elements.profileAchievementCount,
        profileFocusMinutes: elements.profileFocusMinutes,
        profileBioPreview: elements.profileBioPreview,
        profilePreferredModeLabel: elements.profilePreferredModeLabel,
        profileHabitGoalLabel: elements.profileHabitGoalLabel,
        profileHabitGoalFill: elements.profileHabitGoalFill,
        profileFocusGoalLabel: elements.profileFocusGoalLabel,
        profileFocusGoalFill: elements.profileFocusGoalFill,
        profileBadges: elements.profileBadges,
        badgeStrip: elements.badgeStrip
      },
      statsProvider: function () {
        return habitsModule.getStats();
      }
    });

    initFocusMode(elements, habitsModule, ui);

    if (elements.habitForm && elements.habitInput) {
      elements.habitForm.addEventListener("submit", function (event) {
        event.preventDefault();

        var saved = habitsModule.upsertHabit({
          id: elements.habitId.value,
          name: elements.habitInput.value,
          category: elements.categorySelect.value,
          color: elements.colorSelect.value,
          timeOfDay: elements.timeSelect.value,
          difficulty: elements.difficultySelect.value,
          tags: elements.tagsInput.value,
          notes: elements.notesInput.value
        });

        if (saved) {
          resetHabitForm(elements);
          elements.habitInput.focus();
        }
      });
    }

    if (elements.cancelEditBtn) {
      elements.cancelEditBtn.addEventListener("click", function () {
        resetHabitForm(elements);
      });
    }

    if (elements.habitSearch) {
      elements.habitSearch.addEventListener("input", debounce(function (event) {
        habitsModule.setSearchTerm(event.target.value);
      }, 120));
    }

    if (elements.habitFilter) {
      elements.habitFilter.addEventListener("change", function (event) {
        habitsModule.setCategoryFilter(event.target.value);
      });
    }

    if (elements.statusFilter) {
      elements.statusFilter.addEventListener("change", function (event) {
        habitsModule.setStatusFilter(event.target.value);
      });
    }

    if (elements.createBundleBtn && elements.bundleHabitOptions) {
      elements.createBundleBtn.addEventListener("click", function () {
        var checked = Array.from(elements.bundleHabitOptions.querySelectorAll('input[type="checkbox"]:checked')).map(function (input) {
          return input.value;
        });

        var created = habitsModule.createBundle({
          name: elements.bundleNameInput ? elements.bundleNameInput.value : "",
          color: elements.bundleColorSelect ? elements.bundleColorSelect.value : "teal",
          habitIds: checked
        });

        if (created) {
          if (elements.bundleNameInput) {
            elements.bundleNameInput.value = "";
          }
          elements.bundleHabitOptions.querySelectorAll('input[type="checkbox"]').forEach(function (input) {
            input.checked = false;
          });
        }
      });
    }

    if (elements.confirmDeleteBtn && elements.deleteModal) {
      elements.confirmDeleteBtn.addEventListener("click", function () {
        habitsModule.confirmDelete();
        ui.closeModal(elements.deleteModal);
      });
    }

    if (elements.deleteModal) {
      elements.deleteModal.addEventListener("click", function (event) {
        var closeControl = event.target.closest('[data-close-modal="deleteModal"]');
        if (closeControl || event.target === elements.deleteModal) {
          habitsModule.cancelDelete();
        }
      });
    }

    if (elements.exportBtn) {
      elements.exportBtn.addEventListener("click", function () {
        var data = habitsModule.exportData();
        var file = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        var url = URL.createObjectURL(file);
        var anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "habittrack-behavior-system-" + Date.now() + ".json";
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(url);
        ui.toast("Behavior system exported.", "success");
      });
    }

    if (elements.importBtn && elements.importFileInput) {
      elements.importBtn.addEventListener("click", function () {
        elements.importFileInput.click();
      });

      elements.importFileInput.addEventListener("change", function (event) {
        var file = event.target.files && event.target.files[0];
        if (!file) {
          return;
        }

        var reader = new FileReader();
        reader.onload = function () {
          try {
            habitsModule.importData(reader.result);
            if (elements.habitForm) {
              resetHabitForm(elements);
            }
          } catch (error) {
            ui.toast(error.message || "Import failed.", "error");
          } finally {
            elements.importFileInput.value = "";
          }
        };
        reader.readAsText(file);
      });
    }

    document.addEventListener("habittrack:themechange", function () {
      analyticsModule.render(habitsModule.getStats().analytics);
      window.requestAnimationFrame(function () {
        analyticsModule.resize();
      });
    });

    var initialStats = habitsModule.getStats();
    updateMainStats(elements, initialStats);
    analyticsModule.render(initialStats.analytics);
    syncAchievements(initialStats, false);
    profileModule.updateStatsInModal();
    if (elements.habitForm) {
      resetHabitForm(elements);
    }

    // If Chart.js loads late (async CDN), refresh analytics once it becomes available.
    if (elements.weeklyCompletionChart || elements.completionRatioChart) {
      var chartReadyPoll = window.setInterval(function () {
        if (window.Chart) {
          window.clearInterval(chartReadyPoll);
          analyticsModule.render(habitsModule.getStats().analytics);
          analyticsModule.resize();
        }
      }, 350);
      window.setTimeout(function () {
        window.clearInterval(chartReadyPoll);
      }, 7000);
    }
  }

  document.addEventListener("DOMContentLoaded", initDashboard);
})();
