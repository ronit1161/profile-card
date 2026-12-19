(function () {
  var STORAGE_KEY = "profile-card-theme";
  var root = document.documentElement;
  var toggle = document.getElementById("theme-toggle");
  var label = document.getElementById("theme-label");
  var meta = document.getElementById("theme-color-meta");

  function applyTheme(theme) {
    var isDark = theme === "dark";
    root.setAttribute("data-theme", theme);
    toggle.setAttribute("aria-checked", String(isDark));
    toggle.setAttribute(
      "title",
      isDark ? "Switch to light mode" : "Switch to dark mode"
    );
    label.textContent = isDark ? "Dark" : "Light";
    if (meta) {
      meta.setAttribute("content", isDark ? "#0a0a0a" : "#e7e9e2");
    }
  }

  var initialTheme = "dark";
  try {
    var savedTheme = localStorage.getItem(STORAGE_KEY);
    if (savedTheme === "light" || savedTheme === "dark") {
      initialTheme = savedTheme;
    }
  } catch (e) {
    // Fallback to dark mode if storage is unavailable
  }

  applyTheme(initialTheme);

  var activeThemeTransitions = 0;
  var prefersReducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  toggle.addEventListener("click", function () {
    var current = root.getAttribute("data-theme");
    var next = current === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (e) {
      // Theme still switches cleanly for the current session
    }

    var canCircularReveal =
      typeof document.startViewTransition === "function" &&
      (!prefersReducedMotion || !prefersReducedMotion.matches);

    if (!canCircularReveal) {
      applyTheme(next);
      return;
    }

    var rect = toggle.getBoundingClientRect();
    var x = rect.left + rect.width / 2;
    var y = rect.top + rect.height / 2;
    var maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    activeThemeTransitions += 1;
    root.classList.add("theme-transitioning");

    var transition = document.startViewTransition(function () {
      applyTheme(next);
    });

    transition.ready
      .then(function () {
        document.documentElement.animate(
          {
            clipPath: [
              "circle(0px at " + x + "px " + y + "px)",
              "circle(" + maxRadius + "px at " + x + "px " + y + "px)",
            ],
          },
          {
            duration: 540,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(function () {
        // Theme already applied if view transition animation is skipped
      });

    function finishThemeTransition() {
      activeThemeTransitions -= 1;
      if (activeThemeTransitions <= 0) {
        activeThemeTransitions = 0;
        root.classList.remove("theme-transitioning");
      }
    }

    transition.finished.then(finishThemeTransition, finishThemeTransition);
  });

  /* ---------- Subtle Multi-Layer Mouse Parallax ---------- */
  var finePointer = window.matchMedia
    ? window.matchMedia("(pointer: fine) and (hover: hover)")
    : null;
  var targetX = 0;
  var targetY = 0;
  var currentX = 0;
  var currentY = 0;
  var rafId = null;

  function parallaxAllowed() {
    return (
      (!finePointer || finePointer.matches) &&
      (!prefersReducedMotion || !prefersReducedMotion.matches)
    );
  }

  function stepParallax() {
    currentX += (targetX - currentX) * 0.085;
    currentY += (targetY - currentY) * 0.085;
    root.style.setProperty("--mx", currentX.toFixed(4));
    root.style.setProperty("--my", currentY.toFixed(4));

    if (
      Math.abs(targetX - currentX) > 0.002 ||
      Math.abs(targetY - currentY) > 0.002
    ) {
      rafId = window.requestAnimationFrame(stepParallax);
    } else {
      currentX = targetX;
      currentY = targetY;
      root.style.setProperty("--mx", currentX.toFixed(4));
      root.style.setProperty("--my", currentY.toFixed(4));
      rafId = null;
    }
  }

  function kickParallax() {
    if (rafId === null && window.requestAnimationFrame) {
      rafId = window.requestAnimationFrame(stepParallax);
    }
  }

  document.addEventListener("pointermove", function (event) {
    if (!parallaxAllowed()) {
      return;
    }
    var w = window.innerWidth || 1;
    var h = window.innerHeight || 1;
    targetX = Math.max(-1, Math.min(1, (event.clientX / w - 0.5) * 2));
    targetY = Math.max(-1, Math.min(1, (event.clientY / h - 0.5) * 2));
    kickParallax();
  }, { passive: true });

  document.addEventListener("pointerleave", function () {
    targetX = 0;
    targetY = 0;
    kickParallax();
  });

  window.addEventListener("blur", function () {
    targetX = 0;
    targetY = 0;
    kickParallax();
  });

  /* ---------- Contact Form Panel Logic ---------- */
  // Replace with your real email address for the email-app fallback link
  var CONTACT_EMAIL = "your.email@example.com";
  var layout = document.getElementById("layout");
  var contactToggle = document.getElementById("contact-toggle");
  var contactHint = document.getElementById("contact-hint");
  var contactPanel = document.getElementById("contact-panel");
  var contactClose = document.getElementById("contact-close");
  var contactBackdrop = document.getElementById("contact-backdrop");
  var form = document.getElementById("contact-form");
  var formSuccess = document.getElementById("form-success");
  var successTitle = document.getElementById("success-title");
  var mailtoFallback = document.getElementById("mailto-fallback");
  var sendAnother = document.getElementById("send-another");
  var nameInput = document.getElementById("sender-name");
  var emailInput = document.getElementById("sender-email");
  var messageInput = document.getElementById("sender-message");
  var errorName = document.getElementById("error-name");
  var errorEmail = document.getElementById("error-email");
  var errorMessage = document.getElementById("error-message");
  var isDesktopQuery = window.matchMedia
    ? window.matchMedia("(min-width: 940px)")
    : null;

  function syncBodyLock(isOpen) {
    var isOverlay = !isDesktopQuery || !isDesktopQuery.matches;
    document.body.classList.toggle("modal-open", isOpen && isOverlay);
  }

  function setContactOpen(open, restoreFocus) {
    layout.classList.toggle("is-contact-open", open);
    contactToggle.setAttribute("aria-expanded", String(open));
    contactToggle.setAttribute(
      "aria-label",
      open ? "Close contact form" : "Open contact form"
    );
    contactPanel.setAttribute("aria-hidden", String(!open));
    contactHint.textContent = open ? "close form" : "get in touch";
    syncBodyLock(open);

    if (open) {
      window.setTimeout(function () {
        if (!form.hidden) {
          nameInput.focus({ preventScroll: true });
        } else {
          sendAnother.focus({ preventScroll: true });
        }
      }, 80);
    } else if (restoreFocus) {
      contactToggle.focus({ preventScroll: true });
    }
  }

  function clearFieldError(input, errorEl) {
    input.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
    errorEl.textContent = "";
  }

  function setFieldError(input, errorEl, message) {
    input.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");
    errorEl.textContent = message;
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  }

  contactToggle.addEventListener("click", function () {
    var isOpen = layout.classList.contains("is-contact-open");
    setContactOpen(!isOpen, false);
  });

  contactClose.addEventListener("click", function () {
    setContactOpen(false, true);
  });

  contactBackdrop.addEventListener("click", function () {
    setContactOpen(false, true);
  });

  document.addEventListener("keydown", function (event) {
    if (
      event.key === "Escape" &&
      layout.classList.contains("is-contact-open")
    ) {
      setContactOpen(false, true);
    }
  });

  if (isDesktopQuery) {
    var handleViewportChange = function () {
      syncBodyLock(layout.classList.contains("is-contact-open"));
    };
    if (typeof isDesktopQuery.addEventListener === "function") {
      isDesktopQuery.addEventListener("change", handleViewportChange);
    } else if (typeof isDesktopQuery.addListener === "function") {
      isDesktopQuery.addListener(handleViewportChange);
    }
  }

  [
    [nameInput, errorName],
    [emailInput, errorEmail],
    [messageInput, errorMessage],
  ].forEach(function (pair) {
    pair[0].addEventListener("input", function () {
      clearFieldError(pair[0], pair[1]);
    });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var name = nameInput.value.trim();
    var email = emailInput.value.trim();
    var message = messageInput.value.trim();
    var firstInvalid = null;

    clearFieldError(nameInput, errorName);
    clearFieldError(emailInput, errorEmail);
    clearFieldError(messageInput, errorMessage);

    if (!name) {
      setFieldError(nameInput, errorName, "Please enter your name.");
      firstInvalid = firstInvalid || nameInput;
    }
    if (!email || !isValidEmail(email)) {
      setFieldError(emailInput, errorEmail, "Please enter a valid email address.");
      firstInvalid = firstInvalid || emailInput;
    }
    if (!message) {
      setFieldError(messageInput, errorMessage, "Please write a short message.");
      firstInvalid = firstInvalid || messageInput;
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    var firstName = name.split(/\s+/)[0];
    var subject = encodeURIComponent("Message from " + name);
    var body = encodeURIComponent(
      "Hi Ronit,\n\n" + message + "\n\n— " + name + " (" + email + ")"
    );
    mailtoFallback.setAttribute(
      "href",
      "mailto:" + CONTACT_EMAIL + "?subject=" + subject + "&body=" + body
    );
    successTitle.textContent = "Thanks, " + firstName + "!";
    form.hidden = true;
    formSuccess.hidden = false;
    sendAnother.focus();
  });

  sendAnother.addEventListener("click", function () {
    form.reset();
    clearFieldError(nameInput, errorName);
    clearFieldError(emailInput, errorEmail);
    clearFieldError(messageInput, errorMessage);
    formSuccess.hidden = true;
    form.hidden = false;
    nameInput.focus();
  });
})();
