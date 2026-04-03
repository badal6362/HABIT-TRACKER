(function () {
  "use strict";

  var PROFILE_PREFIX = "habittrack:profile:";

  var state = {
    email: "",
    profile: null,
    statsProvider: function () {
      return {
        totalHabits: 0,
        totalCompleted: 0,
        longestStreak: 0,
        productivity: 0,
        level: 1,
        xp: 0
      };
    },
    elements: {}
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

  function deriveUsername(email) {
    if (!email || typeof email !== "string") {
      return "Habit User";
    }

    return email.split("@")[0] || "Habit User";
  }

  function getStorageKey() {
    return PROFILE_PREFIX + state.email;
  }

  function normalizeProfile(profile) {
    var source = profile && typeof profile === "object" ? profile : {};

    return {
      username: source.username || deriveUsername(state.email),
      avatarColor: source.avatarColor || "#2563eb",
      bio: typeof source.bio === "string" ? source.bio.trim() : "",
      dailyTarget: Math.max(1, Number(source.dailyTarget) || 3),
      weeklyFocusGoal: Math.max(15, Number(source.weeklyFocusGoal) || 120),
      preferredMode: source.preferredMode || "Balanced",
      joinedAt: source.joinedAt || new Date().toISOString(),
      badges: Array.isArray(source.badges) ? source.badges : []
    };
  }

  function loadProfile() {
    state.profile = normalizeProfile(safeParse(localStorage.getItem(getStorageKey()), null));
    saveProfile();
  }

  function saveProfile() {
    localStorage.setItem(getStorageKey(), JSON.stringify(state.profile));
  }

  function formatDate(isoString) {
    if (!isoString) {
      return "-";
    }

    var date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
      return "-";
    }

    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }

  function updateAvatarVisuals() {
    var profile = state.profile || normalizeProfile(null);
    var button = state.elements.profileMenuBtn;
    var initial = state.elements.avatarInitial;
    var preview = state.elements.avatarColorPreview;
    var largeInitial = state.elements.profileHeroInitial;

    if (button) {
      button.style.background = profile.avatarColor;
    }

    if (initial) {
      initial.textContent = profile.username.charAt(0).toUpperCase();
    }

    if (preview) {
      preview.style.background = profile.avatarColor;
    }

    if (largeInitial) {
      largeInitial.style.background = profile.avatarColor;
      largeInitial.textContent = profile.username.charAt(0).toUpperCase();
    }
  }

  function renderIdentityFields() {
    if (state.elements.profileMenuBtn) {
      state.elements.profileMenuBtn.setAttribute("aria-label", "Open profile menu for " + state.profile.username);
      state.elements.profileMenuBtn.title = state.profile.username;
    }

    if (state.elements.profileMenuName) {
      state.elements.profileMenuName.textContent = state.profile.username;
    }

    if (state.elements.profileMenuEmail) {
      state.elements.profileMenuEmail.textContent = state.email || "No email found";
    }

    if (state.elements.profileEmail) {
      state.elements.profileEmail.value = state.email || "";
    }

    if (state.elements.profileHeroName) {
      state.elements.profileHeroName.textContent = state.profile.username;
    }

    if (state.elements.profileHeroEmail) {
      state.elements.profileHeroEmail.textContent = state.email || "No email found";
    }
  }

  function renderHeaderText() {
    if (state.elements.headerGreeting && state.elements.headerGreeting.hasAttribute("data-personalized-greeting")) {
      state.elements.headerGreeting.textContent = "Welcome back, " + state.profile.username;
    }
  }

  function renderBadges() {
    var badges = state.profile.badges;
    var targets = [state.elements.badgeStrip, state.elements.profileBadges];

    targets.forEach(function (container) {
      if (!container) {
        return;
      }

      container.innerHTML = "";

      if (!badges.length) {
        var placeholder = document.createElement("span");
        placeholder.className = "badge-placeholder";
        placeholder.textContent = "No achievements unlocked yet.";
        container.appendChild(placeholder);
        return;
      }

      badges.forEach(function (badge) {
        var chip = document.createElement("span");
        chip.className = "badge-pill";
        chip.title = badge.description || badge.title;
        chip.textContent = badge.title;
        container.appendChild(chip);
      });
    });
  }

  function updateStatsInModal() {
    if (!state.profile) {
      return;
    }

    var stats = state.statsProvider();

    if (state.elements.profileJoined) {
      state.elements.profileJoined.textContent = formatDate(state.profile.joinedAt);
    }

    if (state.elements.profileTotalHabits) {
      state.elements.profileTotalHabits.textContent = String(stats.totalHabits || 0);
    }

    if (state.elements.profileTotalCompleted) {
      state.elements.profileTotalCompleted.textContent = String(stats.totalCompleted || 0);
    }

    if (state.elements.profileLongestStreak) {
      state.elements.profileLongestStreak.textContent = String(stats.longestStreak || 0);
    }

    if (state.elements.profileProductivity) {
      state.elements.profileProductivity.textContent = String(stats.successRate || stats.productivity || 0) + "%";
    }

    if (state.elements.profileLevel) {
      state.elements.profileLevel.textContent = String(stats.level || 1);
    }

    if (state.elements.profileXp) {
      state.elements.profileXp.textContent = String(stats.xp || 0) + " XP";
    }

    if (state.elements.profileCurrentStreak) {
      state.elements.profileCurrentStreak.textContent = String(stats.dailyStreak || 0) + " days";
    }

    if (state.elements.profileAchievementCount) {
      state.elements.profileAchievementCount.textContent = String((state.profile.badges || []).length);
    }

    if (state.elements.profileFocusMinutes) {
      state.elements.profileFocusMinutes.textContent = String(stats.weeklyFocusMinutes || 0) + " min";
    }

    if (state.elements.profileBioPreview) {
      state.elements.profileBioPreview.textContent = state.profile.bio || "Add a short note about how you work best.";
    }

    if (state.elements.profilePreferredModeLabel) {
      state.elements.profilePreferredModeLabel.textContent = state.profile.preferredMode || "Balanced";
    }

    if (state.elements.profileHabitGoalLabel) {
      state.elements.profileHabitGoalLabel.textContent = (stats.completedToday || 0) + " / " + state.profile.dailyTarget + " habits today";
    }

    if (state.elements.profileHabitGoalFill) {
      state.elements.profileHabitGoalFill.style.width = Math.min(100, Math.round(((stats.completedToday || 0) / state.profile.dailyTarget) * 100)) + "%";
    }

    if (state.elements.profileFocusGoalLabel) {
      state.elements.profileFocusGoalLabel.textContent = (stats.weeklyFocusMinutes || 0) + " / " + state.profile.weeklyFocusGoal + " min this week";
    }

    if (state.elements.profileFocusGoalFill) {
      state.elements.profileFocusGoalFill.style.width = Math.min(100, Math.round(((stats.weeklyFocusMinutes || 0) / state.profile.weeklyFocusGoal) * 100)) + "%";
    }
  }

  function renderFormValues() {
    if (state.elements.profileName) {
      state.elements.profileName.value = state.profile.username;
    }

    if (state.elements.avatarColor) {
      state.elements.avatarColor.value = state.profile.avatarColor;
    }

    if (state.elements.profileBio) {
      state.elements.profileBio.value = state.profile.bio || "";
    }

    if (state.elements.profileDailyTarget) {
      state.elements.profileDailyTarget.value = String(state.profile.dailyTarget || 3);
    }

    if (state.elements.profileWeeklyFocusGoal) {
      state.elements.profileWeeklyFocusGoal.value = String(state.profile.weeklyFocusGoal || 120);
    }

    if (state.elements.profilePreferredMode) {
      state.elements.profilePreferredMode.value = state.profile.preferredMode || "Balanced";
    }

    updateAvatarVisuals();
    renderIdentityFields();
    updateStatsInModal();
    renderBadges();
  }

  function openProfileModal(event) {
    if (!state.elements.profileModal || !state.elements.profileForm) {
      return;
    }

    if (event && typeof event.preventDefault === "function") {
      event.preventDefault();
    }

    renderFormValues();
    if (window.HabitUI && typeof window.HabitUI.openModal === "function") {
      window.HabitUI.openModal(state.elements.profileModal);
    }
  }

  function saveForm(event) {
    event.preventDefault();

    var username = state.elements.profileName ? state.elements.profileName.value.trim() : "";
    var avatarColor = state.elements.avatarColor ? state.elements.avatarColor.value : "#2563eb";
    var bio = state.elements.profileBio ? state.elements.profileBio.value.trim() : "";
    var dailyTarget = state.elements.profileDailyTarget ? Math.max(1, Number(state.elements.profileDailyTarget.value) || 3) : 3;
    var weeklyFocusGoal = state.elements.profileWeeklyFocusGoal ? Math.max(15, Number(state.elements.profileWeeklyFocusGoal.value) || 120) : 120;
    var preferredMode = state.elements.profilePreferredMode ? state.elements.profilePreferredMode.value : "Balanced";

    if (!username) {
      if (window.HabitUI) {
        window.HabitUI.toast("Username cannot be empty.", "error");
      }
      return;
    }

    state.profile.username = username;
    state.profile.avatarColor = avatarColor;
    state.profile.bio = bio;
    state.profile.dailyTarget = dailyTarget;
    state.profile.weeklyFocusGoal = weeklyFocusGoal;
    state.profile.preferredMode = preferredMode || "Balanced";
    saveProfile();

    renderHeaderText();
    updateAvatarVisuals();
    renderIdentityFields();
    updateStatsInModal();

    if (window.HabitUI) {
      window.HabitUI.toast("Profile updated.", "success");
      window.HabitUI.closeModal(state.elements.profileModal);
    }
  }

  function bindEvents() {
    if (window.HabitUI) {
      window.HabitUI.bindDropdown(state.elements.profileMenuBtn, state.elements.profileDropdown);
      window.HabitUI.bindModalDismiss(state.elements.profileModal);
    }

    if (state.elements.openProfileBtn) {
      state.elements.openProfileBtn.addEventListener("click", openProfileModal);
    }

    if (state.elements.openProfileNavBtn) {
      state.elements.openProfileNavBtn.addEventListener("click", openProfileModal);
    }

    if (state.elements.profileForm) {
      state.elements.profileForm.addEventListener("submit", saveForm);
    }

    if (state.elements.avatarColor) {
      state.elements.avatarColor.addEventListener("change", function () {
        state.profile.avatarColor = state.elements.avatarColor.value;
        updateAvatarVisuals();
      });
    }

    if (state.elements.logoutBtn) {
      state.elements.logoutBtn.addEventListener("click", function () {
        if (typeof window.logout === "function") {
          window.logout();
        }
      });
    }

    if (state.elements.logoutNavBtn) {
      state.elements.logoutNavBtn.addEventListener("click", function () {
        if (typeof window.logout === "function") {
          window.logout();
        }
      });
    }
  }

  function unlockBadge(badge) {
    if (!state.profile || !badge || !badge.id || !badge.title) {
      return false;
    }

    var exists = state.profile.badges.some(function (item) {
      return item.id === badge.id;
    });

    if (exists) {
      return false;
    }

    state.profile.badges.push({
      id: badge.id,
      title: badge.title,
      description: badge.description || "",
      unlockedAt: new Date().toISOString()
    });

    saveProfile();
    renderBadges();
    return true;
  }

  function getProfile() {
    if (!state.profile) {
      return normalizeProfile(null);
    }

    return {
      username: state.profile.username,
      avatarColor: state.profile.avatarColor,
      bio: state.profile.bio,
      dailyTarget: state.profile.dailyTarget,
      weeklyFocusGoal: state.profile.weeklyFocusGoal,
      preferredMode: state.profile.preferredMode,
      joinedAt: state.profile.joinedAt,
      badges: state.profile.badges.slice()
    };
  }

  function setStatsProvider(provider) {
    if (typeof provider === "function") {
      state.statsProvider = provider;
      updateStatsInModal();
    }
  }

  function init(config) {
    state.email = config.email || "";
    state.elements = config.elements || {};
    state.statsProvider = typeof config.statsProvider === "function" ? config.statsProvider : state.statsProvider;

    loadProfile();
    bindEvents();
    renderHeaderText();
    renderIdentityFields();
    renderFormValues();
  }

  window.ProfileModule = {
    init: init,
    unlockBadge: unlockBadge,
    getProfile: getProfile,
    updateStatsInModal: updateStatsInModal,
    renderBadges: renderBadges,
    setStatsProvider: setStatsProvider
  };
})();
