(function () {
  "use strict";

  var STORAGE_PREFIX = "habittrack:productivity:";

  var state = {
    email: "",
    store: null,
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

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function uid(prefix) {
    return (prefix || "item") + "-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
  }

  function getStorageKey() {
    return STORAGE_PREFIX + state.email;
  }

  function normalizeTodo(item) {
    var source = item && typeof item === "object" ? item : {};

    return {
      id: source.id || uid("todo"),
      title: typeof source.title === "string" ? source.title.trim() : "",
      notes: typeof source.notes === "string" ? source.notes.trim() : "",
      dueDate: source.dueDate || "",
      priority: source.priority || "medium",
      category: source.category || "Personal",
      status: source.status === "done" ? "done" : "open",
      createdAt: source.createdAt || new Date().toISOString()
    };
  }

  function normalizeReminder(item) {
    var source = item && typeof item === "object" ? item : {};

    return {
      id: source.id || uid("reminder"),
      title: typeof source.title === "string" ? source.title.trim() : "",
      note: typeof source.note === "string" ? source.note.trim() : "",
      dueAt: source.dueAt || "",
      repeat: source.repeat || "once",
      active: source.active !== false,
      createdAt: source.createdAt || new Date().toISOString()
    };
  }

  function normalizeNotification(item) {
    var source = item && typeof item === "object" ? item : {};

    return {
      id: source.id || uid("notification"),
      title: typeof source.title === "string" ? source.title.trim() : "Notification",
      message: typeof source.message === "string" ? source.message.trim() : "",
      type: source.type || "info",
      read: source.read === true,
      fingerprint: source.fingerprint || "",
      createdAt: source.createdAt || new Date().toISOString()
    };
  }

  function normalizeStore(store) {
    var source = store && typeof store === "object" ? store : {};

    return {
      todos: Array.isArray(source.todos) ? source.todos.map(normalizeTodo).filter(function (item) {
        return item.title;
      }) : [],
      reminders: Array.isArray(source.reminders) ? source.reminders.map(normalizeReminder).filter(function (item) {
        return item.title;
      }) : [],
      notifications: Array.isArray(source.notifications) ? source.notifications.map(normalizeNotification) : []
    };
  }

  function loadStore() {
    state.store = normalizeStore(safeParse(localStorage.getItem(getStorageKey()), null));
    saveStore();
  }

  function saveStore() {
    localStorage.setItem(getStorageKey(), JSON.stringify(state.store));
  }

  function toast(message, type) {
    if (window.HabitUI && typeof window.HabitUI.toast === "function") {
      window.HabitUI.toast(message, type || "info");
    }
  }

  function formatDateLabel(value, withTime) {
    if (!value) {
      return "No date";
    }

    var date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "No date";
    }

    return date.toLocaleString(undefined, withTime ? {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    } : {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function formatRelativeDate(value) {
    if (!value) {
      return "No date";
    }

    var date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "No date";
    }

    var now = new Date();
    var diff = date.getTime() - now.getTime();
    var dayDiff = Math.round(diff / (1000 * 60 * 60 * 24));

    if (dayDiff === 0) {
      return "Today";
    }

    if (dayDiff === 1) {
      return "Tomorrow";
    }

    if (dayDiff === -1) {
      return "Yesterday";
    }

    if (dayDiff > 1 && dayDiff < 7) {
      return "In " + dayDiff + " days";
    }

    if (dayDiff < -1 && dayDiff > -7) {
      return Math.abs(dayDiff) + " days ago";
    }

    return formatDateLabel(value, false);
  }

  function isSameLocalDay(leftValue, rightValue) {
    if (!leftValue || !rightValue) {
      return false;
    }

    var left = new Date(leftValue);
    var right = new Date(rightValue);

    if (Number.isNaN(left.getTime()) || Number.isNaN(right.getTime())) {
      return false;
    }

    return left.getFullYear() === right.getFullYear()
      && left.getMonth() === right.getMonth()
      && left.getDate() === right.getDate();
  }

  function startOfToday() {
    var date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  }

  function priorityWeight(priority) {
    if (priority === "high") {
      return 0;
    }

    if (priority === "medium") {
      return 1;
    }

    return 2;
  }

  function pushNotification(payload) {
    var entry = normalizeNotification(payload);

    if (entry.fingerprint) {
      var exists = state.store.notifications.some(function (item) {
        return item.fingerprint === entry.fingerprint;
      });

      if (exists) {
        return false;
      }
    }

    state.store.notifications.unshift(entry);
    state.store.notifications = state.store.notifications.slice(0, 80);
    return true;
  }

  function advanceReminder(reminder, fromDate) {
    var next = new Date(fromDate.getTime());

    if (reminder.repeat === "daily") {
      do {
        next.setDate(next.getDate() + 1);
      } while (next.getTime() <= Date.now());
      reminder.dueAt = next.toISOString();
      return;
    }

    if (reminder.repeat === "weekly") {
      do {
        next.setDate(next.getDate() + 7);
      } while (next.getTime() <= Date.now());
      reminder.dueAt = next.toISOString();
      return;
    }

    reminder.active = false;
  }

  function syncReminderNotifications() {
    var changed = false;

    state.store.reminders.forEach(function (reminder) {
      if (!reminder.active || !reminder.dueAt) {
        return;
      }

      var dueDate = new Date(reminder.dueAt);
      if (Number.isNaN(dueDate.getTime())) {
        return;
      }

      if (dueDate.getTime() > Date.now()) {
        return;
      }

      var didCreate = pushNotification({
        title: "Reminder due",
        message: reminder.title + " is due now.",
        type: "reminder",
        fingerprint: "reminder-due:" + reminder.id + ":" + reminder.dueAt,
        createdAt: new Date().toISOString()
      });

      if (didCreate) {
        changed = true;
      }

      advanceReminder(reminder, dueDate);
      changed = true;
    });

    if (changed) {
      saveStore();
    }
  }

  function getTodoStats() {
    var todos = state.store.todos;
    var today = startOfToday();

    return {
      open: todos.filter(function (item) {
        return item.status !== "done";
      }).length,
      done: todos.filter(function (item) {
        return item.status === "done";
      }).length,
      today: todos.filter(function (item) {
        return item.dueDate && isSameLocalDay(item.dueDate, today);
      }).length
    };
  }

  function getReminderStats() {
    var reminders = state.store.reminders;
    var now = Date.now();
    var tomorrow = now + 1000 * 60 * 60 * 24;

    return {
      active: reminders.filter(function (item) {
        return item.active;
      }).length,
      dueSoon: reminders.filter(function (item) {
        if (!item.active || !item.dueAt) {
          return false;
        }

        var dueTime = new Date(item.dueAt).getTime();
        return !Number.isNaN(dueTime) && dueTime >= now && dueTime <= tomorrow;
      }).length,
      paused: reminders.filter(function (item) {
        return !item.active;
      }).length
    };
  }

  function getNotificationStats() {
    return {
      unread: state.store.notifications.filter(function (item) {
        return !item.read;
      }).length,
      total: state.store.notifications.length,
      reminders: state.store.notifications.filter(function (item) {
        return item.type === "reminder";
      }).length
    };
  }

  function renderTodoPage() {
    var list = state.elements.todoList;
    if (!list) {
      return;
    }

    var statusFilter = state.elements.todoStatusFilter ? state.elements.todoStatusFilter.value : "all";
    var priorityFilter = state.elements.todoPriorityFilter ? state.elements.todoPriorityFilter.value : "all";
    var todos = state.store.todos.slice().sort(function (left, right) {
      if (left.status !== right.status) {
        return left.status === "done" ? 1 : -1;
      }

      if (priorityWeight(left.priority) !== priorityWeight(right.priority)) {
        return priorityWeight(left.priority) - priorityWeight(right.priority);
      }

      return new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime();
    }).filter(function (item) {
      var matchesStatus = statusFilter === "all" || item.status === statusFilter;
      var matchesPriority = priorityFilter === "all" || item.priority === priorityFilter;
      return matchesStatus && matchesPriority;
    });

    list.innerHTML = todos.map(function (item) {
      var dueText = item.dueDate ? formatRelativeDate(item.dueDate) : "Anytime";

      return (
        '<li class="task-item' + (item.status === "done" ? " is-done" : "") + '" data-id="' + item.id + '">' +
        '<div class="task-main">' +
        '<div>' +
        '<h4>' + escapeHtml(item.title) + '</h4>' +
        (item.notes ? '<p class="task-description">' + escapeHtml(item.notes) + '</p>' : "") +
        '<div class="task-meta">' +
        '<span class="task-pill priority-' + item.priority + '">' + escapeHtml(item.priority) + " priority</span>" +
        '<span class="task-pill">' + escapeHtml(item.category) + '</span>' +
        '<span class="task-pill">' + escapeHtml(dueText) + '</span>' +
        '</div>' +
        '</div>' +
        '<div class="task-actions">' +
        '<button type="button" class="btn ' + (item.status === "done" ? "ghost" : "primary") + ' compact" data-action="toggle-todo">' + (item.status === "done" ? "Reopen" : "Done") + '</button>' +
        '<button type="button" class="btn outline compact" data-action="delete-todo">Delete</button>' +
        '</div>' +
        '</div>' +
        '</li>'
      );
    }).join("");

    if (state.elements.todoEmptyState) {
      state.elements.todoEmptyState.hidden = todos.length > 0;
    }

    var stats = getTodoStats();
    if (state.elements.todoOpenCount) {
      state.elements.todoOpenCount.textContent = String(stats.open);
    }
    if (state.elements.todoDoneCount) {
      state.elements.todoDoneCount.textContent = String(stats.done);
    }
    if (state.elements.todoTodayCount) {
      state.elements.todoTodayCount.textContent = String(stats.today);
    }
  }

  function renderRemindersPage() {
    var list = state.elements.reminderList;
    if (!list) {
      return;
    }

    var reminders = state.store.reminders.slice().sort(function (left, right) {
      return new Date(left.dueAt || 0).getTime() - new Date(right.dueAt || 0).getTime();
    });

    list.innerHTML = reminders.map(function (item) {
      return (
        '<li class="task-item reminder-item' + (!item.active ? " is-muted" : "") + '" data-id="' + item.id + '">' +
        '<div class="task-main">' +
        '<div>' +
        '<h4>' + escapeHtml(item.title) + '</h4>' +
        (item.note ? '<p class="task-description">' + escapeHtml(item.note) + '</p>' : "") +
        '<div class="task-meta">' +
        '<span class="task-pill">' + escapeHtml(formatDateLabel(item.dueAt, true)) + '</span>' +
        '<span class="task-pill">' + escapeHtml(item.repeat) + '</span>' +
        '<span class="task-pill">' + (item.active ? "Active" : "Paused") + '</span>' +
        '</div>' +
        '</div>' +
        '<div class="task-actions">' +
        '<button type="button" class="btn ' + (item.active ? "ghost" : "primary") + ' compact" data-action="toggle-reminder">' + (item.active ? "Pause" : "Resume") + '</button>' +
        '<button type="button" class="btn outline compact" data-action="delete-reminder">Delete</button>' +
        '</div>' +
        '</div>' +
        '</li>'
      );
    }).join("");

    if (state.elements.reminderEmptyState) {
      state.elements.reminderEmptyState.hidden = reminders.length > 0;
    }

    var stats = getReminderStats();
    if (state.elements.reminderActiveCount) {
      state.elements.reminderActiveCount.textContent = String(stats.active);
    }
    if (state.elements.reminderDueSoonCount) {
      state.elements.reminderDueSoonCount.textContent = String(stats.dueSoon);
    }
    if (state.elements.reminderPausedCount) {
      state.elements.reminderPausedCount.textContent = String(stats.paused);
    }
  }

  function renderNotificationsPage() {
    var list = state.elements.notificationList;
    if (!list) {
      return;
    }

    var filter = state.elements.notificationFilter ? state.elements.notificationFilter.value : "all";
    var notifications = state.store.notifications.slice().filter(function (item) {
      if (filter === "unread") {
        return !item.read;
      }

      if (filter === "reminder") {
        return item.type === "reminder";
      }

      return true;
    });

    list.innerHTML = notifications.map(function (item) {
      return (
        '<li class="notification-item' + (item.read ? "" : " is-unread") + '" data-id="' + item.id + '">' +
        '<div class="notification-main">' +
        '<div class="notification-topline">' +
        '<strong>' + escapeHtml(item.title) + '</strong>' +
        '<span class="task-pill">' + escapeHtml(item.type) + '</span>' +
        '</div>' +
        '<p>' + escapeHtml(item.message || "System update.") + '</p>' +
        '<span class="notification-time">' + escapeHtml(formatDateLabel(item.createdAt, true)) + '</span>' +
        '</div>' +
        '<div class="task-actions">' +
        (item.read
          ? '<button type="button" class="btn ghost compact" data-action="mark-unread">Unread</button>'
          : '<button type="button" class="btn primary compact" data-action="mark-read">Read</button>') +
        '<button type="button" class="btn outline compact" data-action="delete-notification">Delete</button>' +
        '</div>' +
        '</li>'
      );
    }).join("");

    if (state.elements.notificationEmptyState) {
      state.elements.notificationEmptyState.hidden = notifications.length > 0;
    }

    var stats = getNotificationStats();
    if (state.elements.notificationUnreadCount) {
      state.elements.notificationUnreadCount.textContent = String(stats.unread);
    }
    if (state.elements.notificationAllCount) {
      state.elements.notificationAllCount.textContent = String(stats.total);
    }
    if (state.elements.notificationReminderCount) {
      state.elements.notificationReminderCount.textContent = String(stats.reminders);
    }
  }

  function renderAll() {
    renderTodoPage();
    renderRemindersPage();
    renderNotificationsPage();
  }

  function bindTodoPage() {
    if (state.elements.todoForm) {
      state.elements.todoForm.addEventListener("submit", function (event) {
        event.preventDefault();

        var title = state.elements.todoTitle ? state.elements.todoTitle.value.trim() : "";
        if (!title) {
          toast("Enter a task title first.", "error");
          return;
        }

        state.store.todos.unshift(normalizeTodo({
          title: title,
          notes: state.elements.todoNotes ? state.elements.todoNotes.value.trim() : "",
          dueDate: state.elements.todoDueDate && state.elements.todoDueDate.value
            ? new Date(state.elements.todoDueDate.value).toISOString()
            : "",
          priority: state.elements.todoPriority ? state.elements.todoPriority.value : "medium",
          category: state.elements.todoCategory ? state.elements.todoCategory.value : "Personal"
        }));

        saveStore();
        state.elements.todoForm.reset();
        renderTodoPage();
        toast("Task added to your day.", "success");
      });
    }

    if (state.elements.todoList) {
      state.elements.todoList.addEventListener("click", function (event) {
        var action = event.target.getAttribute("data-action");
        var item = event.target.closest(".task-item");
        if (!action || !item) {
          return;
        }

        var todo = state.store.todos.find(function (entry) {
          return entry.id === item.dataset.id;
        });

        if (!todo) {
          return;
        }

        if (action === "toggle-todo") {
          todo.status = todo.status === "done" ? "open" : "done";
          if (todo.status === "done") {
            pushNotification({
              title: "Task completed",
              message: todo.title + " was completed.",
              type: "success",
              createdAt: new Date().toISOString()
            });
          }
          saveStore();
          renderTodoPage();
          renderNotificationsPage();
          return;
        }

        if (action === "delete-todo") {
          state.store.todos = state.store.todos.filter(function (entry) {
            return entry.id !== todo.id;
          });
          saveStore();
          renderTodoPage();
          toast("Task removed.", "info");
        }
      });
    }

    if (state.elements.todoStatusFilter) {
      state.elements.todoStatusFilter.addEventListener("change", renderTodoPage);
    }

    if (state.elements.todoPriorityFilter) {
      state.elements.todoPriorityFilter.addEventListener("change", renderTodoPage);
    }
  }

  function bindRemindersPage() {
    if (state.elements.reminderForm) {
      state.elements.reminderForm.addEventListener("submit", function (event) {
        event.preventDefault();

        var title = state.elements.reminderTitle ? state.elements.reminderTitle.value.trim() : "";
        var dueAt = state.elements.reminderDateTime ? state.elements.reminderDateTime.value : "";

        if (!title || !dueAt) {
          toast("Add a title and date for the reminder.", "error");
          return;
        }

        var reminder = normalizeReminder({
          title: title,
          note: state.elements.reminderNote ? state.elements.reminderNote.value.trim() : "",
          dueAt: new Date(dueAt).toISOString(),
          repeat: state.elements.reminderRepeat ? state.elements.reminderRepeat.value : "once",
          active: true
        });

        state.store.reminders.unshift(reminder);
        pushNotification({
          title: "Reminder scheduled",
          message: reminder.title + " is scheduled for " + formatDateLabel(reminder.dueAt, true) + ".",
          type: "info",
          fingerprint: "reminder-scheduled:" + reminder.id,
          createdAt: new Date().toISOString()
        });

        saveStore();
        state.elements.reminderForm.reset();
        renderRemindersPage();
        renderNotificationsPage();
        toast("Reminder scheduled.", "success");
      });
    }

    if (state.elements.reminderList) {
      state.elements.reminderList.addEventListener("click", function (event) {
        var action = event.target.getAttribute("data-action");
        var item = event.target.closest(".task-item");
        if (!action || !item) {
          return;
        }

        var reminder = state.store.reminders.find(function (entry) {
          return entry.id === item.dataset.id;
        });

        if (!reminder) {
          return;
        }

        if (action === "toggle-reminder") {
          reminder.active = !reminder.active;
          saveStore();
          renderRemindersPage();
          toast(reminder.active ? "Reminder resumed." : "Reminder paused.", "info");
          return;
        }

        if (action === "delete-reminder") {
          state.store.reminders = state.store.reminders.filter(function (entry) {
            return entry.id !== reminder.id;
          });
          saveStore();
          renderRemindersPage();
          toast("Reminder deleted.", "info");
        }
      });
    }
  }

  function bindNotificationsPage() {
    if (state.elements.notificationFilter) {
      state.elements.notificationFilter.addEventListener("change", renderNotificationsPage);
    }

    if (state.elements.markAllNotificationsRead) {
      state.elements.markAllNotificationsRead.addEventListener("click", function () {
        state.store.notifications.forEach(function (item) {
          item.read = true;
        });
        saveStore();
        renderNotificationsPage();
      });
    }

    if (state.elements.clearNotificationsBtn) {
      state.elements.clearNotificationsBtn.addEventListener("click", function () {
        state.store.notifications = [];
        saveStore();
        renderNotificationsPage();
      });
    }

    if (state.elements.notificationList) {
      state.elements.notificationList.addEventListener("click", function (event) {
        var action = event.target.getAttribute("data-action");
        var item = event.target.closest(".notification-item");
        if (!action || !item) {
          return;
        }

        var notification = state.store.notifications.find(function (entry) {
          return entry.id === item.dataset.id;
        });

        if (!notification) {
          return;
        }

        if (action === "mark-read") {
          notification.read = true;
        } else if (action === "mark-unread") {
          notification.read = false;
        } else if (action === "delete-notification") {
          state.store.notifications = state.store.notifications.filter(function (entry) {
            return entry.id !== notification.id;
          });
        }

        saveStore();
        renderNotificationsPage();
      });
    }
  }

  function cacheElements() {
    return {
      todoForm: document.getElementById("todoForm"),
      todoTitle: document.getElementById("todoTitle"),
      todoNotes: document.getElementById("todoNotes"),
      todoDueDate: document.getElementById("todoDueDate"),
      todoPriority: document.getElementById("todoPriority"),
      todoCategory: document.getElementById("todoCategory"),
      todoStatusFilter: document.getElementById("todoStatusFilter"),
      todoPriorityFilter: document.getElementById("todoPriorityFilter"),
      todoList: document.getElementById("todoList"),
      todoEmptyState: document.getElementById("todoEmptyState"),
      todoOpenCount: document.getElementById("todoOpenCount"),
      todoDoneCount: document.getElementById("todoDoneCount"),
      todoTodayCount: document.getElementById("todoTodayCount"),

      reminderForm: document.getElementById("reminderForm"),
      reminderTitle: document.getElementById("reminderTitle"),
      reminderNote: document.getElementById("reminderNote"),
      reminderDateTime: document.getElementById("reminderDateTime"),
      reminderRepeat: document.getElementById("reminderRepeat"),
      reminderList: document.getElementById("reminderList"),
      reminderEmptyState: document.getElementById("reminderEmptyState"),
      reminderActiveCount: document.getElementById("reminderActiveCount"),
      reminderDueSoonCount: document.getElementById("reminderDueSoonCount"),
      reminderPausedCount: document.getElementById("reminderPausedCount"),

      notificationFilter: document.getElementById("notificationFilter"),
      notificationList: document.getElementById("notificationList"),
      notificationEmptyState: document.getElementById("notificationEmptyState"),
      notificationUnreadCount: document.getElementById("notificationUnreadCount"),
      notificationAllCount: document.getElementById("notificationAllCount"),
      notificationReminderCount: document.getElementById("notificationReminderCount"),
      markAllNotificationsRead: document.getElementById("markAllNotificationsRead"),
      clearNotificationsBtn: document.getElementById("clearNotificationsBtn")
    };
  }

  function init() {
    if (!document.body || !document.body.classList.contains("app-body")) {
      return;
    }

    if (!window.AuthUtils || !window.AuthUtils.requireAuth("login.html")) {
      return;
    }

    state.email = window.AuthUtils.getCurrentUserEmail();
    if (!state.email) {
      return;
    }

    state.elements = cacheElements();
    loadStore();
    syncReminderNotifications();
    bindTodoPage();
    bindRemindersPage();
    bindNotificationsPage();
    renderAll();
  }

  document.addEventListener("DOMContentLoaded", init);

  window.ProductivityModule = {
    init: init,
    getStore: function () {
      return normalizeStore(state.store);
    }
  };
})();
