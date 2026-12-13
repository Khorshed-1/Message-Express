// ==================== Configuration ====================
const CONFIG = {
  WA_NUMBER: "201550564589",
  SLIDE_INTERVAL: 5000,
  SCROLL_THRESHOLD: 300,
  HEADER_SCROLL_THRESHOLD: 100,
};

// ==================== State Management ====================
const state = {
  slideIndex: 0,
  selectedCompany: "",
  selectedLogo: "",
  trackModalLastFocus: null,
  lastScrollY: window.scrollY,
};

// ==================== Initialize on DOM Load ====================
document.addEventListener("DOMContentLoaded", function () {
  initSlider();
  initScrollEvents();
  initContactForm();
  initSmoothScroll();
  initTrackingSystem();
  initMobileMenu();
  initHeaderScroll();
  initFormValidation();
  initSoonModal();
  initTrackModal();
  logWelcome();
});

// ==================== "Coming soon" Modal ====================
function initSoonModal() {
  const modal = document.getElementById("soonModal");
  const opener = document.getElementById("facebookBox");
  if (!modal || !opener) return;

  let lastFocused = null;

  const open = () => {
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.querySelector(".modal-close")?.focus();
  };

  const close = () => {
    modal.hidden = true;
    document.body.style.overflow = "";
    lastFocused?.focus();
  };

  opener.addEventListener("click", open);
  document.getElementById("soonModalClose")?.addEventListener("click", close);
  document.getElementById("soonModalDismiss")?.addEventListener("click", close);

  // Click the backdrop to dismiss
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });

  // Escape to dismiss
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) close();
  });
}

// ==================== Hero Slider ====================
function initSlider() {
  const slides = document.querySelectorAll(".slide");
  if (slides.length === 0) return;

  setInterval(() => {
    slides[state.slideIndex]?.classList.remove("active");
    state.slideIndex = (state.slideIndex + 1) % slides.length;
    slides[state.slideIndex]?.classList.add("active");
  }, CONFIG.SLIDE_INTERVAL);
}

// ==================== Mobile Menu ====================
function initMobileMenu() {
  const menuToggle = document.querySelector(".mobile-menu-toggle");
  const navMenu = document.querySelector("nav ul");

  if (!menuToggle || !navMenu) return;

  const resetHamburger = () => {
    const spans = menuToggle.querySelectorAll("span");
    spans[0].style.transform = "";
    spans[1].style.opacity = "";
    spans[2].style.transform = "";
  };

  const closeMenu = () => {
    navMenu.classList.remove("active");
    menuToggle.setAttribute("aria-expanded", "false");
    resetHamburger();
    // Collapse any open dropdown submenu
    navMenu.querySelectorAll(".has-dropdown.open").forEach((item) => {
      item.classList.remove("open");
      const toggle = item.querySelector(".dropdown-toggle");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    });
  };

  // Toggle menu on button click
  menuToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    const willOpen = !navMenu.classList.contains("active");
    if (willOpen) {
      // Always open with every submenu collapsed — never inherit a stale
      // .open left behind by an earlier interaction.
      navMenu.querySelectorAll(".has-dropdown.open").forEach((item) => {
        item.classList.remove("open");
        const toggle = item.querySelector(".dropdown-toggle");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      });
      navMenu.classList.add("active");
      menuToggle.setAttribute("aria-expanded", "true");

      // Animate hamburger icon
      const spans = menuToggle.querySelectorAll("span");
      spans[0].style.transform = "rotate(45deg) translateY(8px)";
      spans[1].style.opacity = "0";
      spans[2].style.transform = "rotate(-45deg) translateY(-8px)";
    } else {
      closeMenu();
    }
  });

  // Dropdown parents ("الوارد" / "الأسعار"): on mobile, first tap expands
  // the submenu instead of navigating away; on desktop the link works as normal.
  navMenu.querySelectorAll(".dropdown-toggle").forEach((dropdownToggle) => {
    dropdownToggle.addEventListener("click", (e) => {
      if (!navMenu.classList.contains("active")) return;
      e.preventDefault();
      const parent = dropdownToggle.closest(".has-dropdown");
      // Close any other open submenu first
      navMenu.querySelectorAll(".has-dropdown.open").forEach((item) => {
        if (item !== parent) {
          item.classList.remove("open");
          const t = item.querySelector(".dropdown-toggle");
          if (t) t.setAttribute("aria-expanded", "false");
        }
      });
      const isOpen = parent.classList.toggle("open");
      dropdownToggle.setAttribute("aria-expanded", String(isOpen));
    });
  });

  // Close menu when clicking on a link (except the dropdown toggle above)
  navMenu.querySelectorAll("a").forEach((link) => {
    if (link.classList.contains("dropdown-toggle")) return;
    link.addEventListener("click", closeMenu);
  });

  // Close menu when clicking outside
  document.addEventListener("click", (e) => {
    if (!menuToggle.contains(e.target) && !navMenu.contains(e.target)) {
      closeMenu();
    }
  });
}

// ==================== Header Scroll Effect ====================
function initHeaderScroll() {
  const header = document.querySelector("header");
  if (!header) return;

  const handleScroll = throttle(() => {
    const currentScrollY = window.scrollY;

    // Add scrolled class for styling
    header.classList.toggle("scrolled", currentScrollY > 50);

    // Hide/show header based on scroll direction
    if (
      currentScrollY > state.lastScrollY &&
      currentScrollY > CONFIG.HEADER_SCROLL_THRESHOLD
    ) {
      header.style.transform = "translateY(-100%)";
    } else {
      header.style.transform = "translateY(0)";
    }

    state.lastScrollY = currentScrollY;
  }, 100);

  window.addEventListener("scroll", handleScroll, { passive: true });
}

// ==================== Tracking System ====================
function initTrackingSystem() {
  document.addEventListener("click", function (event) {
    const wrapper = document.querySelector(".custom-select-wrapper");
    const optionsList = document.getElementById("options-list");

    if (wrapper && optionsList && !wrapper.contains(event.target)) {
      optionsList.style.display = "none";
    }
  });
}

function toggleOptions() {
  const list = document.getElementById("options-list");
  const button = document.querySelector(".custom-select");

  if (!list || !button) return;

  const isVisible = list.style.display === "block";
  list.style.display = isVisible ? "none" : "block";
  button.setAttribute("aria-expanded", !isVisible);
}

function selectCompany(name, logo) {
  state.selectedCompany = name;
  state.selectedLogo = logo;

  const selectedLogo = document.getElementById("selected-logo");
  if (selectedLogo) {
    selectedLogo.src = logo;
    selectedLogo.alt =
      document.documentElement.lang === "en" ? `${name} logo` : `شعار ${name}`;
    // Stop i18n from overwriting the chosen carrier's alt text on language switch
    selectedLogo.removeAttribute("data-i18n-alt");
  }

  const optionsList = document.getElementById("options-list");
  if (optionsList) optionsList.style.display = "none";

  const trackingInput = document.getElementById("trackingInput");
  if (trackingInput) trackingInput.style.display = "block";

  // Clear any previous SkyNet data-only result when the carrier changes
  const skynetBox = document.getElementById("skynetResult");
  if (skynetBox) {
    skynetBox.innerHTML = "";
    skynetBox.hidden = true;
  }
  lastSkynetData = null;
  lastSkynetError = null;

  // Focus on tracking number input (desktop only: on phones the delayed
  // programmatic focus selects the box without opening the keyboard, and
  // tapping the already-focused box then does nothing — let the tap do it)
  const trackingNumberInput = document.getElementById("trackingNumber");
  if (
    trackingNumberInput &&
    window.matchMedia("(min-width: 769px)").matches
  ) {
    setTimeout(() => trackingNumberInput.focus(), 100);
  }
}

function trackShipment() {
  const trackingNumberInput = document.getElementById("trackingNumber");
  if (!trackingNumberInput) return;

  const trackingNumber = trackingNumberInput.value.trim();

  if (!trackingNumber) {
    showNotification(t("msg.enterTracking"), "error");
    trackingNumberInput.focus();
    return;
  }

  // SkyNet: data-only result rendered inside the page (no modal, no carrier site)
  if (state.selectedCompany === "SkyNet") {
    trackSkynet(trackingNumber);
    return;
  }

  const trackingUrls = {
    DHL: `https://mydhl.express.dhl/eg/en/tracking.html#/results?id=${trackingNumber}`,
    UPS: `https://www.ups.com/track?loc=en_US&requester=ST&tracknum=${trackingNumber}`,
    FedEx: `https://www.fedex.com/fedextrack/?trknbr=${trackingNumber}`,
    Aramex: `https://www.aramex.com/in/en/track/shipments?ShipmentNumber=${trackingNumber}`,
  };

  if (trackingUrls[state.selectedCompany]) {
    openTrackModal(
      state.selectedCompany,
      state.selectedLogo,
      trackingNumber,
      trackingUrls[state.selectedCompany],
    );
  } else {
    showNotification(t("msg.selectCompany"), "error");
  }
}

// ==================== SkyNet Data-Only Tracking ====================
// SkyNet results render as DATA ONLY inside the page (status + timeline),
// fetched server-side from SkyNet's public FrontierForce portal via
// /api/track-skynet. No iframe, no SkyNet page, no account, no API key.
// NOTE: unofficial scraping — if FrontierForce redesigns its results page
// the parser may break and lookups return not_found/unavailable.
let lastSkynetData = null;
let lastSkynetError = null;

function escHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

function skynetLang() {
  return document.documentElement.lang === "en" ? "en" : "ar";
}

function fmtSkynetDate(iso) {
  if (!iso) return "—";
  try {
    const s = new Date(iso).toLocaleString(
      skynetLang() === "ar" ? "ar-EG" : "en-GB",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      },
    );
    // Keep the Arabic AM/PM marker (ص/م) glued to the time so it never
    // wraps alone onto its own line on narrow screens. The non-breaking
    // space renders as a normal space; wording and data are unchanged.
    return s.replace(/ ([صم])$/, " $1");
  } catch (e) {
    return iso;
  }
}

function renderSkynetResult(d) {
  lastSkynetData = d;
  lastSkynetError = null;
  const box = document.getElementById("skynetResult");
  if (!box) return;
  const ar = skynetLang() === "ar";
  const headCls = d.delivered ? " delivered" : "";
  const dateLine =
    d.delivered && d.deliveredDate
      ? `<p>${escHtml(t("skynet.deliveredOn"))}: <b>${escHtml(fmtSkynetDate(d.deliveredDate))}</b></p>`
      : "";
  const items = (d.events || [])
    .map(
      (e) =>
        `<li class="done"><div class="ev-time"><span class="nowrap">${escHtml(e.displayDate)}</span> — <span class="nowrap">${escHtml(e.displayTime)}</span></div>` +
        `<div class="ev-status">${escHtml(ar ? e.eventAr : e.event)}</div>` +
        `<div class="ev-loc">${escHtml(e.location)}</div>` +
        (e.notes ? `<div class="ev-notes">${escHtml(e.notes)}</div>` : "") +
        `</li>`,
    )
    .join("");
  box.innerHTML =
    `<div class="track-result"><div class="result-head${headCls}"><h3>${escHtml(ar ? d.statusLabelAr : d.status)}</h3>` +
    `<p dir="ltr">${escHtml(d.trackingNumber)}</p>${dateLine}</div>` +
    `<div class="result-meta"><span><b>${escHtml(t("skynet.carrier"))}:</b> SkyNet Worldwide Express</span></div>` +
    `<h4 class="timeline-title">${escHtml(t("skynet.timeline"))}</h4><ol class="timeline">${items}</ol></div>`;
  box.hidden = false;
}

function renderSkynetError(code) {
  lastSkynetError = code;
  lastSkynetData = null;
  const box = document.getElementById("skynetResult");
  if (!box) return;
  const msg =
    code === "not_found"
      ? t("skynet.notFound")
      : code === "invalid_number"
        ? t("skynet.invalid")
        : t("skynet.unavailable");
  box.innerHTML = `<div class="track-error"><h3>${escHtml(msg)}</h3></div>`;
  box.hidden = false;
}

async function trackSkynet(number) {
  const box = document.getElementById("skynetResult");
  if (!box) return;
  if (!/^\d{10,13}$/.test(number)) {
    renderSkynetError("invalid_number");
    return;
  }
  box.hidden = false;
  box.innerHTML = `<div class="track-loading">${escHtml(t("skynet.loading"))}</div>`;
  try {
    const res = await fetch(
      "/api/track-skynet?number=" + encodeURIComponent(number),
    );
    const data = await res.json();
    if (data && data.ok) renderSkynetResult(data);
    else renderSkynetError(data && data.code ? data.code : "unavailable");
  } catch (e) {
    renderSkynetError("unavailable");
  }
}

// Re-render a shown SkyNet result in the newly selected language
document.addEventListener("languagechange", () => {
  if (lastSkynetData) renderSkynetResult(lastSkynetData);
  else if (lastSkynetError) renderSkynetError(lastSkynetError);
});

// ==================== Tracking Confirmation Modal ====================
function openTrackModal(carrier, logo, number, url) {
  const modal = document.getElementById("trackModal");
  if (!modal) {
    // Fallback for any page without the modal markup
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }

  const logoEl = document.getElementById("trackModalLogo");
  if (logoEl && logo) {
    logoEl.src = logo;
    logoEl.alt = carrier;
  }
  document.getElementById("trackModalCarrier").textContent = carrier;
  document.getElementById("trackModalNumber").textContent = number;

  const go = document.getElementById("trackModalGo");
  go.setAttribute("href", url);

  // Reset the copy button label each time the modal opens
  const copyBtn = document.getElementById("trackModalCopy");
  if (copyBtn) copyBtn.textContent = t("track.modal.copy");

  state.trackModalLastFocus = document.activeElement;
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  go.focus();
}

function closeTrackModal() {
  const modal = document.getElementById("trackModal");
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.style.overflow = "";
  state.trackModalLastFocus?.focus();
}

function initTrackModal() {
  const modal = document.getElementById("trackModal");
  if (!modal) return;

  document
    .getElementById("trackModalClose")
    ?.addEventListener("click", closeTrackModal);
  document
    .getElementById("trackModalCancel")
    ?.addEventListener("click", closeTrackModal);

  // Close once the user has gone through to the carrier
  document.getElementById("trackModalGo")?.addEventListener("click", () => {
    setTimeout(closeTrackModal, 150);
  });

  // Copy the tracking number
  const copyBtn = document.getElementById("trackModalCopy");
  copyBtn?.addEventListener("click", async () => {
    const number = document.getElementById("trackModalNumber").textContent;
    try {
      await navigator.clipboard.writeText(number);
    } catch (e) {
      // Clipboard API blocked (insecure context or permissions) — fall back
      const tmp = document.createElement("textarea");
      tmp.value = number;
      tmp.setAttribute("readonly", "");
      tmp.style.position = "absolute";
      tmp.style.left = "-9999px";
      document.body.appendChild(tmp);
      tmp.select();
      try {
        document.execCommand("copy");
      } catch (err) {
        /* nothing more we can do */
      }
      document.body.removeChild(tmp);
    }
    copyBtn.textContent = t("track.modal.copied");
    setTimeout(() => (copyBtn.textContent = t("track.modal.copy")), 2000);
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeTrackModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeTrackModal();
  });
}

// ==================== WhatsApp Quote Form ====================
function sendWhatsAppQuote() {
  const form = document.getElementById("quoteForm");
  if (!form) return;

  const formData = {
    name: form.name.value.trim(),
    phone: form.phone.value.trim(),
    shipDirection: form.shipDirection.value,
    shipType: form.shipType.value,
    weight: form.weight.value.trim(),
    from: form.from.value.trim(),
    to: form.to.value.trim(),
    desc: form.desc.value.trim(),
  };

  // Validate required fields
  if (
    !formData.name ||
    !formData.phone ||
    !formData.shipDirection ||
    !formData.shipType ||
    !formData.from ||
    !formData.to
  ) {
    showNotification(t("msg.fillRequired"), "error");
    return;
  }

  // Validate phone number (Egyptian format)
  if (!isValidPhone(formData.phone)) {
    showNotification(t("msg.invalidPhone"), "error");
    return;
  }

  // Map stored values back to readable labels in the active language
  const directionLabel = t(
    formData.shipDirection === "import"
      ? "quote.directionImport"
      : "quote.directionExport",
  );
  const shipTypeKeys = {
    air: "quote.shipAir",
    sea: "quote.shipSea",
    land: "quote.shipLand",
    advise: "quote.shipAdvise",
  };
  const shipTypeLabel = t(shipTypeKeys[formData.shipType] || "quote.shipAdvise");

  // Build WhatsApp message
  const message = `${t("msg.waQuoteIntro")}

• ${t("msg.waName")}: ${formData.name}
• ${t("msg.waPhone")}: ${formData.phone}
• ${t("msg.waDirection")}: ${directionLabel}
• ${t("msg.waShipType")}: ${shipTypeLabel}
• ${t("msg.waFrom")}: ${formData.from}
• ${t("msg.waTo")}: ${formData.to}
• ${t("msg.waWeight")}: ${formData.weight || t("msg.waNotSet")}
• ${t("msg.waDesc")}: ${formData.desc || t("msg.waNone")}`;

  const waURL = `https://wa.me/${CONFIG.WA_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(waURL, "_blank", "noopener,noreferrer");

  // Reset form
  form.reset();
  showNotification(t("msg.waOpening"), "success");
}

// ==================== Contact Form Handler ====================
function initContactForm() {
  const contactForm = document.getElementById("contactForm");
  if (!contactForm) return;

  contactForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const formData = {
      name: event.target.name.value.trim(),
      email: event.target.email.value.trim(),
      phone: event.target.phone.value.trim(),
      message: event.target.message.value.trim(),
    };

    // Validate
    if (
      !formData.name ||
      !formData.email ||
      !formData.phone ||
      !formData.message
    ) {
      showNotification(t("msg.fillAll"), "error");
      return;
    }

    if (!isValidEmail(formData.email)) {
      showNotification(t("msg.invalidEmail"), "error");
      return;
    }

    // No server endpoint exists for this form, so send it the same way as
    // the quote form: open WhatsApp with the visitor's details prefilled.
    const message = `${t("msg.waGreeting")}\n\n📝 ${t("msg.waName")}: ${formData.name}\n📧 ${t("msg.waEmail")}: ${formData.email}\n📞 ${t("msg.waPhone")}: ${formData.phone}\n💬 ${t("msg.waMessage")}: ${formData.message}`;

    const waURL = `https://wa.me/${CONFIG.WA_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(waURL, "_blank", "noopener,noreferrer");

    // Reset form
    event.target.reset();
    showNotification(t("msg.waOpening"), "success");
  });
}

// ==================== Form Validation ====================
function initFormValidation() {
  // Real-time validation for email fields
  document.querySelectorAll('input[type="email"]').forEach((input) => {
    input.addEventListener("blur", function () {
      if (this.value && !isValidEmail(this.value)) {
        this.style.borderColor = "#d32f2f";
        showNotification(t("msg.invalidEmail"), "error");
      } else {
        this.style.borderColor = "";
      }
    });
  });

  // Real-time validation for phone fields
  document.querySelectorAll('input[type="tel"]').forEach((input) => {
    input.addEventListener("blur", function () {
      if (this.value && !isValidPhone(this.value)) {
        this.style.borderColor = "#d32f2f";
        showNotification(t("msg.invalidPhone"), "error");
      } else {
        this.style.borderColor = "";
      }
    });
  });
}

// ==================== Smooth Scroll ====================
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      const href = this.getAttribute("href");

      // Re-check at click time, not just at bind time. An anchor can start as
      // href="#" (so it matches the selector here) and later be pointed at a
      // real URL — e.g. the tracking modal's button. Without this guard we
      // would preventDefault() an external link and silently kill it.
      if (!href || href === "#" || !href.startsWith("#")) return;

      // Dropdown parents ("الوارد") expand their submenu on mobile instead
      // of navigating — don't smooth-scroll the page behind the open menu.
      if (
        this.classList.contains("dropdown-toggle") &&
        document.querySelector("nav ul.active")
      ) {
        return;
      }

      const targetSection = document.querySelector(href);
      if (!targetSection) return;

      e.preventDefault();

      const header = document.querySelector("header");
      const headerHeight = header?.offsetHeight || 0;
      // Temporary holiday greeting bar sits above the header when installed.
      const barHeight =
        document.querySelector(".holiday-bar")?.offsetHeight || 0;
      const targetPosition =
        targetSection.offsetTop - headerHeight - barHeight - 20;

      window.scrollTo({
        top: targetPosition,
        behavior: "smooth",
      });
    });
  });
}

// ==================== Scroll Events ====================
function initScrollEvents() {
  const scrollTopBtn = document.getElementById("scrollTopBtn");
  if (!scrollTopBtn) return;

  const handleScroll = throttle(() => {
    scrollTopBtn.classList.toggle(
      "show",
      window.scrollY > CONFIG.SCROLL_THRESHOLD,
    );
  }, 100);

  window.addEventListener("scroll", handleScroll, { passive: true });

  scrollTopBtn.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  });
}

// ==================== Utility Functions ====================
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function isValidPhone(phone) {
  // Egyptian phone numbers: 01xxxxxxxxx (11 digits)
  const phoneRegex = /^(01)[0-9]{9}$/;
  return phoneRegex.test(phone.replace(/[\s-]/g, ""));
}

function showNotification(message, type = "info") {
  // Simple alert for now - can be replaced with custom notification
  alert(message);
}

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

function throttle(func, limit) {
  let inThrottle;
  return function (...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

// ==================== Lazy Loading Images ====================
if ("IntersectionObserver" in window) {
  const imageObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const img = entry.target;
        if (img.dataset.src) {
          img.src = img.dataset.src;
          img.removeAttribute("data-src");
        }
        observer.unobserve(img);
      }
    });
  });

  document.querySelectorAll("img[data-src]").forEach((img) => {
    imageObserver.observe(img);
  });
}

// ==================== Console Welcome ====================
function logWelcome() {
  const styles = [
    "color: #0baf05",
    "font-size: 20px",
    "font-weight: bold",
    "text-shadow: 2px 2px 4px rgba(0,0,0,0.2)",
  ].join(";");

  console.log("%c🚚 مرحباً بك في Message Express للشحن الدولي", styles);
  console.log(
    "%c✨ تم تطوير الموقع باحترافية عالية",
    "color: #003399; font-size: 14px;",
  );
  console.log(
    "%c📞 للاستفسار: +20 155 056 4589",
    "color: #555; font-size: 12px;",
  );
}

// ==================== Performance Monitoring ====================
if ("PerformanceObserver" in window) {
  try {
    const perfObserver = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        if (entry.loadTime > 3000) {
          console.warn(`Slow resource detected: ${entry.name}`);
        }
      });
    });
    perfObserver.observe({ entryTypes: ["resource"] });
  } catch (e) {
    // Silently fail if not supported
  }
}

// ==================== Service Worker Registration ====================
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    // Uncomment when you have a service worker file
    // navigator.serviceWorker.register('/sw.js')
    //     .then(reg => console.log('Service Worker registered'))
    //     .catch(err => console.log('Service Worker registration failed'));
  });
}

// ==================== Error Handling ====================
window.addEventListener("error", (event) => {
  console.error("Global error:", event.error);
  // TODO: Send to error tracking service
});

window.addEventListener("unhandledrejection", (event) => {
  console.error("Unhandled promise rejection:", event.reason);
  // TODO: Send to error tracking service
});

// ==================== Holiday effects (temporary: New Year / Christmas) ====================
// Added 2026-12-11 at Youssef's request. Remove this whole block after New Year,
// together with the holiday CSS block in styles.css and the holiday.greeting
// keys in i18n.js.
(function initHolidayEffects() {
  function buildLights(container) {
    container.innerHTML = "";
    var count = Math.max(12, Math.ceil(window.innerWidth / 30) + 2);
    for (var i = 0; i < count; i++) {
      var bulb = document.createElement("span");
      bulb.className = "holiday-bulb c" + (i % 5);
      bulb.style.animationDelay = (Math.random() * 1.6).toFixed(2) + "s";
      container.appendChild(bulb);
    }
  }

  function startSnow() {
    var canvas = document.createElement("canvas");
    canvas.className = "holiday-snow";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    var flakes = [];
    var running = true;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      var count = Math.min(90, Math.max(30, Math.floor(window.innerWidth / 14)));
      flakes = [];
      for (var i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: 1 + Math.random() * 2.2,
          speed: 0.4 + Math.random() * 1.0,
          drift: Math.random() * Math.PI * 2,
          sway: 0.3 + Math.random() * 0.7,
          opacity: 0.45 + Math.random() * 0.45
        });
      }
    }

    function tick() {
      if (!running) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ffffff";
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.speed;
        f.drift += 0.008;
        f.x += Math.sin(f.drift) * f.sway * 0.4;
        if (f.y > canvas.height + 4) {
          f.y = -4;
          f.x = Math.random() * canvas.width;
        }
        if (f.x > canvas.width + 4) f.x = -4;
        if (f.x < -4) f.x = canvas.width + 4;
        ctx.globalAlpha = f.opacity;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(tick);
    }

    resize();
    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 200);
    });
    document.addEventListener("visibilitychange", function () {
      running = !document.hidden;
      if (running) requestAnimationFrame(tick);
    });
    requestAnimationFrame(tick);
  }

  function start() {
    if (document.querySelector(".holiday-bar")) return;

    var bar = document.createElement("div");
    bar.className = "holiday-bar";
    var greeting = document.createElement("span");
    greeting.className = "holiday-greeting";
    greeting.setAttribute("data-i18n", "holiday.greeting");
    greeting.textContent =
      typeof t === "function" ? t("holiday.greeting") : "Happy New Year";
    bar.appendChild(greeting);
    var lights = document.createElement("div");
    lights.className = "holiday-lights";
    lights.setAttribute("aria-hidden", "true");
    bar.appendChild(lights);
    document.body.insertBefore(bar, document.body.firstChild);
    buildLights(lights);
    var lightsTimer;
    window.addEventListener("resize", function () {
      clearTimeout(lightsTimer);
      lightsTimer = setTimeout(function () {
        buildLights(lights);
      }, 200);
    });

    var logo = document.querySelector(".logo");
    if (logo) {
      var hat = document.createElement("span");
      hat.className = "holiday-hat";
      hat.setAttribute("aria-hidden", "true");
      hat.innerHTML =
        '<svg viewBox="0 0 64 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M10 40 C16 20 32 10 50 8 C42 18 38 28 40 40 Z" fill="#d32f2f"/><circle cx="51" cy="8" r="6" fill="#ffffff"/><rect x="6" y="38" width="40" height="9" rx="4.5" fill="#ffffff"/></svg>';
      logo.appendChild(hat);
    }

    // The header hides/shows on scroll via an inline transform. A transformed
    // ancestor becomes the containing block for fixed descendants, so once the
    // visitor scrolls, the hamburger toggle and the mobile nav panel (both
    // fixed, inside the header) would measure their top from the header's top
    // edge instead of the viewport — landing 36px (the greeting bar height)
    // too low. While the transform is present, use the pre-holiday offsets;
    // the header's own 36px shift then puts them back in the right place.
    var header = document.querySelector("header");
    var toggle = document.querySelector(".mobile-menu-toggle");
    var nav = document.querySelector("header nav");
    if (header && (toggle || nav)) {
      var syncOffsets = function () {
        var shifted = !!header.style.transform;
        if (toggle) toggle.style.top = shifted ? "21px" : "";
        if (nav) {
          nav.style.top = shifted
            ? window.innerWidth <= 480
              ? "65px"
              : "70px"
            : "";
        }
      };
      new MutationObserver(syncOffsets).observe(header, {
        attributes: true,
        attributeFilter: ["style"]
      });
      window.addEventListener("resize", syncOffsets);
      syncOffsets();
    }

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      startSnow();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
