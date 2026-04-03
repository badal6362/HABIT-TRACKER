(function () {
  "use strict";

  var STORAGE_KEYS = {
    theme: "habittrack:theme",
    themeVersion: "habittrack:themeVersion",
    sidebarCollapsed: "habittrack:sidebarCollapsed",
    activePanel: "habittrack:activePanel"
  };
  var THEME_VERSION = "2026-04-light-reset";

  function ensureThemeState() {
    if (localStorage.getItem(STORAGE_KEYS.themeVersion) !== THEME_VERSION) {
      localStorage.setItem(STORAGE_KEYS.theme, "light");
      localStorage.setItem(STORAGE_KEYS.themeVersion, THEME_VERSION);
      return "light";
    }

    return localStorage.getItem(STORAGE_KEYS.theme) === "dark" ? "dark" : "light";
  }

  function getTheme() {
    return ensureThemeState();
  }

  function setTheme(theme) {
    var normalized = theme === "dark" ? "dark" : "light";
    localStorage.setItem(STORAGE_KEYS.theme, normalized);
    localStorage.setItem(STORAGE_KEYS.themeVersion, THEME_VERSION);
    document.documentElement.setAttribute("data-theme", normalized);
    document.dispatchEvent(
      new CustomEvent("habittrack:themechange", {
        detail: { theme: normalized }
      })
    );
  }

  function toggleTheme() {
    var next = getTheme() === "dark" ? "light" : "dark";
    setTheme(next);
    return next;
  }

  function updateThemeToggleLabel(button) {
    if (!button) {
      return;
    }

    var isDark = getTheme() === "dark";
    button.textContent = isDark ? "Light mode" : "Dark mode";
    button.setAttribute("aria-pressed", isDark ? "true" : "false");
  }

  function initThemeToggle(button) {
    if (!button) {
      return;
    }

    updateThemeToggleLabel(button);
    button.addEventListener("click", function () {
      toggleTheme();
      updateThemeToggleLabel(button);
    });

    document.addEventListener("habittrack:themechange", function () {
      updateThemeToggleLabel(button);
    });
  }

  function initSidebar(layoutElement, toggleButton) {
    if (!layoutElement || !toggleButton) {
      return;
    }

    var media = window.matchMedia("(max-width: 1080px)");

    function updateToggleA11y() {
      var collapsed = layoutElement.classList.contains("sidebar-collapsed");
      toggleButton.setAttribute("aria-expanded", collapsed ? "false" : "true");
      toggleButton.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
    }

    function syncSidebarByViewport() {
      if (media.matches) {
        layoutElement.classList.remove("sidebar-collapsed");
        updateToggleA11y();
        return;
      }

      var collapsed = localStorage.getItem(STORAGE_KEYS.sidebarCollapsed) === "true";
      layoutElement.classList.toggle("sidebar-collapsed", collapsed);
      updateToggleA11y();
    }

    syncSidebarByViewport();

    toggleButton.addEventListener("click", function () {
      if (media.matches) {
        return;
      }

      layoutElement.classList.toggle("sidebar-collapsed");
      localStorage.setItem(
        STORAGE_KEYS.sidebarCollapsed,
        layoutElement.classList.contains("sidebar-collapsed") ? "true" : "false"
      );
      updateToggleA11y();
    });

    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", syncSidebarByViewport);
    } else if (typeof media.addListener === "function") {
      media.addListener(syncSidebarByViewport);
    }
  }

  function initPanelTabs(tabButtons, panels, onChange) {
    if (!Array.isArray(tabButtons) || !Array.isArray(panels) || tabButtons.length === 0) {
      return;
    }

    function showPanel(panelName, options) {
      if (!panelName) {
        return;
      }

      var silent = options && options.silent;

      tabButtons.forEach(function (button) {
        button.classList.toggle("active", button.dataset.panelTarget === panelName);
      });

      panels.forEach(function (panel) {
        panel.classList.toggle("active", panel.dataset.panel === panelName);
      });

      localStorage.setItem(STORAGE_KEYS.activePanel, panelName);

      if (!silent && typeof onChange === "function") {
        onChange(panelName);
      }
    }

    tabButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        if (!button.dataset.panelTarget) {
          return;
        }
        showPanel(button.dataset.panelTarget);
      });
    });

    var initiallyActive = tabButtons.find(function (button) {
      return button.classList.contains("active") && button.dataset.panelTarget;
    });
    var savedPanel = localStorage.getItem(STORAGE_KEYS.activePanel);
    var hasSavedPanel = tabButtons.some(function (button) {
      return button.dataset.panelTarget === savedPanel;
    });
    var initialPanel = hasSavedPanel
      ? savedPanel
      : (initiallyActive ? initiallyActive.dataset.panelTarget : tabButtons[0].dataset.panelTarget);

    // Avoid firing onChange before downstream modules finish initializing.
    showPanel(initialPanel, { silent: true });
  }

  function bindDropdown(trigger, menu) {
    if (!trigger || !menu || menu.dataset.dropdownBound === "true") {
      return;
    }

    menu.dataset.dropdownBound = "true";
    trigger.setAttribute("aria-haspopup", "menu");
    trigger.setAttribute("aria-expanded", menu.hidden ? "false" : "true");
    menu.classList.remove("is-open");
    var closeTimer = null;

    function closeDropdown() {
      if (menu.hidden && !menu.classList.contains("is-open")) {
        return;
      }

      window.clearTimeout(closeTimer);
      menu.classList.remove("is-open");
      trigger.setAttribute("aria-expanded", "false");
      closeTimer = window.setTimeout(function () {
        menu.hidden = true;
      }, 180);
    }

    function openDropdown() {
      window.clearTimeout(closeTimer);
      menu.hidden = false;
      window.requestAnimationFrame(function () {
        menu.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
      });
    }

    trigger.addEventListener("click", function (event) {
      event.stopPropagation();

      if (menu.hidden || !menu.classList.contains("is-open")) {
        openDropdown();
      } else {
        closeDropdown();
      }
    });

    menu.addEventListener("click", function (event) {
      if (event.target.closest("button, a")) {
        closeDropdown();
      }
    });

    document.addEventListener("click", function (event) {
      if (!menu.hidden && !menu.contains(event.target) && !trigger.contains(event.target)) {
        closeDropdown();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !menu.hidden) {
        closeDropdown();
      }
    });
  }

  function openModal(modalElement) {
    if (!modalElement) {
      return;
    }

    modalElement.hidden = false;
    modalElement.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal(modalElement) {
    if (!modalElement) {
      return;
    }

    modalElement.hidden = true;
    modalElement.setAttribute("aria-hidden", "true");

    var anyOpen = document.querySelector(".modal-backdrop:not([hidden]), .focus-mode:not([hidden])");
    if (!anyOpen) {
      document.body.style.overflow = "";
    }
  }

  function bindModalDismiss(modalElement) {
    if (!modalElement || modalElement.dataset.modalBound === "true") {
      return;
    }

    modalElement.dataset.modalBound = "true";

    modalElement.addEventListener("click", function (event) {
      var closeTarget = event.target.closest("[data-close-modal]");
      if (closeTarget) {
        closeModal(modalElement);
        return;
      }

      if (event.target === modalElement) {
        closeModal(modalElement);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !modalElement.hidden) {
        closeModal(modalElement);
      }
    });
  }

  function toast(message, type, timeout) {
    if (!message) {
      return;
    }

    var container = document.getElementById("toastContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "toastContainer";
      container.className = "toast-container";
      container.setAttribute("aria-live", "polite");
      container.setAttribute("aria-atomic", "true");
      document.body.appendChild(container);
    }

    var toastElement = document.createElement("div");
    toastElement.className = "toast " + (type || "info");
    toastElement.textContent = message;

    container.appendChild(toastElement);

    var delay = typeof timeout === "number" ? timeout : 2500;
    window.setTimeout(function () {
      toastElement.remove();
    }, delay);
  }

  function markPageReady() {
    if (document.body) {
      document.body.classList.add("page-ready");
      window.setTimeout(function () {
        if (document.body) {
          document.body.classList.remove("page-enter");
        }
      }, 240);
    }
  }

  document.addEventListener("DOMContentLoaded", markPageReady);

  window.HabitUI = {
    getTheme: getTheme,
    setTheme: setTheme,
    toggleTheme: toggleTheme,
    initThemeToggle: initThemeToggle,
    initSidebar: initSidebar,
    initPanelTabs: initPanelTabs,
    bindDropdown: bindDropdown,
    openModal: openModal,
    closeModal: closeModal,
    bindModalDismiss: bindModalDismiss,
    toast: toast
  };
})();
