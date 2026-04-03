(function () {
  "use strict";

  var STORAGE_KEYS = {
    users: "habittrack:users",
    legacyUser: "user",
    loggedIn: "loggedIn",
    currentUser: "habittrack:currentUser",
    profilePrefix: "habittrack:profile:",
    habitsPrefix: "habittrack:habits:"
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

  function notify(message, type) {
    if (window.HabitUI && typeof window.HabitUI.toast === "function") {
      window.HabitUI.toast(message, type || "info");
      return;
    }

    window.alert(message);
  }

  function getUsers() {
    var users = safeParse(localStorage.getItem(STORAGE_KEYS.users), []);
    if (Array.isArray(users) && users.length > 0) {
      return users;
    }

    // One-time migration path for older builds that used a single "user" object.
    var legacy = safeParse(localStorage.getItem(STORAGE_KEYS.legacyUser), null);
    if (legacy && legacy.email && legacy.password) {
      users = [
        {
          email: legacy.email,
          password: legacy.password,
          createdAt: legacy.createdAt || new Date().toISOString()
        }
      ];
      localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
      return users;
    }

    return [];
  }

  function saveUsers(users) {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  }

  function getCurrentUserEmail() {
    var stored = localStorage.getItem(STORAGE_KEYS.currentUser);
    if (stored) {
      return stored;
    }

    var legacy = safeParse(localStorage.getItem(STORAGE_KEYS.legacyUser), null);
    if (legacy && legacy.email) {
      localStorage.setItem(STORAGE_KEYS.currentUser, legacy.email);
      return legacy.email;
    }

    return "";
  }

  function getProfileStorageKey(email) {
    return STORAGE_KEYS.profilePrefix + email;
  }

  function getHabitsStorageKey(email) {
    return STORAGE_KEYS.habitsPrefix + email;
  }

  function ensureProfile(email) {
    if (!email) {
      return;
    }

    var key = getProfileStorageKey(email);
    var existing = safeParse(localStorage.getItem(key), null);

    if (!existing || typeof existing !== "object") {
      localStorage.setItem(
        key,
        JSON.stringify({
          username: deriveUsername(email),
          avatarColor: "#2563eb",
          joinedAt: new Date().toISOString(),
          badges: []
        })
      );
      return;
    }

    var normalized = {
      username: existing.username || deriveUsername(email),
      avatarColor: existing.avatarColor || "#2563eb",
      joinedAt: existing.joinedAt || new Date().toISOString(),
      badges: Array.isArray(existing.badges) ? existing.badges : []
    };

    localStorage.setItem(key, JSON.stringify(normalized));
  }

  function migrateLegacyHabits(email) {
    if (!email) {
      return;
    }

    var userHabitsKey = getHabitsStorageKey(email);
    var existing = safeParse(localStorage.getItem(userHabitsKey), null);
    if (Array.isArray(existing)) {
      return;
    }

    var legacyHabits = safeParse(localStorage.getItem("habits"), null);
    if (Array.isArray(legacyHabits)) {
      localStorage.setItem(userHabitsKey, JSON.stringify(legacyHabits));
    }
  }

  function setSession(email) {
    // Session and per-user storage are separated so habits/profile stay scoped by account.
    localStorage.setItem(STORAGE_KEYS.loggedIn, "true");
    localStorage.setItem(STORAGE_KEYS.currentUser, email);
    ensureProfile(email);
    migrateLegacyHabits(email);
  }

  function register() {
    var emailInput = document.getElementById("regEmail");
    var passwordInput = document.getElementById("regPassword");

    var email = emailInput ? emailInput.value.trim().toLowerCase() : "";
    var password = passwordInput ? passwordInput.value.trim() : "";

    if (!email || !password) {
      notify("All fields are required.", "error");
      return;
    }

    if (password.length < 6) {
      notify("Use at least 6 characters for password.", "error");
      return;
    }

    var users = getUsers();
    var existing = users.find(function (user) {
      return user.email === email;
    });

    if (existing) {
      notify("An account with this email already exists.", "error");
      return;
    }

    users.push({
      email: email,
      password: password,
      createdAt: new Date().toISOString()
    });

    saveUsers(users);

    // Backward compatibility with older builds that used a single user key.
    localStorage.setItem(
      STORAGE_KEYS.legacyUser,
      JSON.stringify({
        email: email,
        password: password,
        createdAt: new Date().toISOString()
      })
    );

    ensureProfile(email);
    notify("Registration successful. Please login.", "success");
    window.location.href = "login.html";
  }

  function login() {
    var emailInput = document.getElementById("loginEmail");
    var passwordInput = document.getElementById("loginPassword");

    var email = emailInput ? emailInput.value.trim().toLowerCase() : "";
    var password = passwordInput ? passwordInput.value.trim() : "";

    if (!email || !password) {
      notify("Enter email and password.", "error");
      return;
    }

    var users = getUsers();
    var user = users.find(function (item) {
      return item.email === email && item.password === password;
    });

    if (!user) {
      var legacyUser = safeParse(localStorage.getItem(STORAGE_KEYS.legacyUser), null);
      if (legacyUser && legacyUser.email === email && legacyUser.password === password) {
        user = legacyUser;
        users.push({
          email: legacyUser.email,
          password: legacyUser.password,
          createdAt: legacyUser.createdAt || new Date().toISOString()
        });
        saveUsers(users);
      }
    }

    if (!user) {
      notify("Invalid credentials.", "error");
      return;
    }

    setSession(email);
    window.location.href = "dashboard.html";
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEYS.loggedIn);
    localStorage.removeItem(STORAGE_KEYS.currentUser);
    window.location.href = "welcome.html";
  }

  function requireAuth(redirectPath) {
    if (localStorage.getItem(STORAGE_KEYS.loggedIn) !== "true") {
      window.location.href = redirectPath || "login.html";
      return false;
    }

    var email = getCurrentUserEmail();
    if (!email) {
      localStorage.removeItem(STORAGE_KEYS.loggedIn);
      window.location.href = redirectPath || "login.html";
      return false;
    }

    ensureProfile(email);
    migrateLegacyHabits(email);
    return true;
  }

  window.register = register;
  window.login = login;
  window.logout = logout;

  window.AuthUtils = {
    safeParse: safeParse,
    getUsers: getUsers,
    getCurrentUserEmail: getCurrentUserEmail,
    getProfileStorageKey: getProfileStorageKey,
    getHabitsStorageKey: getHabitsStorageKey,
    ensureProfile: ensureProfile,
    requireAuth: requireAuth,
    deriveUsername: deriveUsername
  };
})();
