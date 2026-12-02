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

  // Toggle menu on button click
  menuToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    navMenu.classList.toggle("active");
    const isExpanded = navMenu.classList.contains("active");
    menuToggle.setAttribute("aria-expanded", isExpanded);

    // Animate hamburger icon
    const spans = menuToggle.querySelectorAll("span");
    if (isExpanded) {
      spans[0].style.transform = "rotate(45deg) translateY(8px)";
      spans[1].style.opacity = "0";
      spans[2].style.transform = "rotate(-45deg) translateY(-8px)";
    } else {
      spans[0].style.transform = "";
      spans[1].style.opacity = "";
      spans[2].style.transform = "";
    }
  });

  // Close menu when clicking on a link
  navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navMenu.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");

      // Reset hamburger icon
      const spans = menuToggle.querySelectorAll("span");
      spans[0].style.transform = "";
      spans[1].style.opacity = "";
      spans[2].style.transform = "";
    });
  });

  // Close menu when clicking outside
  document.addEventListener("click", (e) => {
    if (!menuToggle.contains(e.target) && !navMenu.contains(e.target)) {
      navMenu.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");

      // Reset hamburger icon
      const spans = menuToggle.querySelectorAll("span");
      spans[0].style.transform = "";
      spans[1].style.opacity = "";
      spans[2].style.transform = "";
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

  // Focus on tracking number input
  const trackingNumberInput = document.getElementById("trackingNumber");
  if (trackingNumberInput) {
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

  const trackingUrls = {
    DHL: `https://mydhl.express.dhl/eg/en/tracking.html#/results?id=${trackingNumber}`,
    UPS: `https://www.ups.com/track?loc=en_US&requester=ST&tracknum=${trackingNumber}`,
    FedEx: `https://www.fedex.com/fedextrack/?trknbr=${trackingNumber}`,
    Aramex: `https://www.aramex.com/in/en/track/shipments?ShipmentNumber=${trackingNumber}`,
    SkyNet: `https://www.skynet.net/tracking_public?skybill=${trackingNumber}`,
  };

  if (trackingUrls[state.selectedCompany]) {
    openTrackModal(
      state.selectedCompany,
      state.selectedLogo,
      trackingNumber,
      trackingUrls[state.selectedCompany],
    );
    // DHL only (trial): fetch the organised result from our own server
    // function instead of sending the customer to the DHL site. Every
    // other carrier keeps the old confirmation modal + external link.
    if (state.selectedCompany === "DHL") loadDhlResult(trackingNumber);
  } else {
    showNotification(t("msg.selectCompany"), "error");
  }
}

// ==================== DHL organised tracking result ====================
// Calls our own /api/track-dhl (which holds the DHL API key server-side)
// and renders the result as a timeline inside the modal. Any failure —
// key not configured yet, number not found, carrier error — leaves the
// modal exactly as it was: summary + link to the DHL site.
async function loadDhlResult(number) {
  const results = document.getElementById("trackModalResults");
  const loading = document.getElementById("trackModalResultsLoading");
  const body = document.getElementById("trackModalResultsBody");
  const errorEl = document.getElementById("trackModalResultsError");
  if (!results || !loading || !body || !errorEl) return;

  const requestId = (state.trackRequestId = (state.trackRequestId || 0) + 1);
  results.hidden = false;
  loading.hidden = false;
  body.hidden = true;
  errorEl.hidden = true;

  let res;
  try {
    res = await fetch(`/api/track-dhl?number=${encodeURIComponent(number)}`);
  } catch (e) {
    if (requestId !== state.trackRequestId) return;
    results.hidden = true; // offline: fall back to the plain modal
    return;
  }
  if (requestId !== state.trackRequestId) return; // modal reopened/closed

  if (res.status === 503) {
    // DHL key not configured yet — plain modal, no error shown
    results.hidden = true;
    return;
  }

  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    /* fall through to the generic error below */
  }

  if (!res.ok || !data || !data.status) {
    loading.hidden = true;
    errorEl.textContent =
      res.status === 404
        ? t("track.results.notFound")
        : t("track.results.error");
    errorEl.hidden = false;
    return;
  }

  renderDhlResult(data);
}

function formatTrackTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(
    document.documentElement.lang === "ar" ? "ar-EG" : "en-GB",
    { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" },
  );
}

function renderDhlResult(data) {
  const loading = document.getElementById("trackModalResultsLoading");
  const body = document.getElementById("trackModalResultsBody");
  const errorEl = document.getElementById("trackModalResultsError");
  if (!loading || !body || !errorEl) return;

  const statusKey = `track.status.${data.status.code || "unknown"}`;
  const statusLabel = t(statusKey) === statusKey ? data.status.label : t(statusKey);

  const badge = document.getElementById("trackModalStatusBadge");
  badge.textContent = statusLabel;
  badge.dataset.code = data.status.code || "unknown";

  const desc = document.getElementById("trackModalStatusDesc");
  desc.textContent = data.status.description || data.status.label || "";
  const when = formatTrackTime(data.status.timestamp);
  if (when && data.status.location) {
    desc.textContent += ` — ${data.status.location}، ${when}`;
  } else if (when) {
    desc.textContent += ` — ${when}`;
  }

  const route = document.getElementById("trackModalRoute");
  route.textContent =
    data.origin && data.destination
      ? `${t("track.results.from")} ${data.origin} ← ${t("track.results.to")} ${data.destination}`
      : "";

  const eta = document.getElementById("trackModalEta");
  if (data.estimatedDelivery) {
    eta.textContent = `${t("track.results.eta")}: ${formatTrackTime(data.estimatedDelivery)}`;
    eta.hidden = false;
  } else {
    eta.hidden = true;
  }

  const timeline = document.getElementById("trackModalTimeline");
  timeline.textContent = "";
  (data.events || []).forEach((ev) => {
    const li = document.createElement("li");
    const time = document.createElement("span");
    time.className = "track-event-time";
    time.dir = "ltr";
    time.textContent = formatTrackTime(ev.timestamp);
    const text = document.createElement("span");
    text.className = "track-event-text";
    text.textContent =
      ev.location && ev.description
        ? `${ev.description} — ${ev.location}`
        : ev.description || ev.location || "";
    li.appendChild(time);
    li.appendChild(text);
    timeline.appendChild(li);
  });

  // The result is now shown inline, so the "opens on the carrier site"
  // note no longer applies for this DHL lookup.
  const note = document.getElementById("trackModalNote");
  if (note) note.hidden = true;

  loading.hidden = true;
  errorEl.hidden = true;
  body.hidden = false;
}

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

  // Reset the DHL results section each time the modal opens (it is only
  // filled in again for DHL lookups via loadDhlResult)
  const results = document.getElementById("trackModalResults");
  if (results) results.hidden = true;
  const note = document.getElementById("trackModalNote");
  if (note) note.hidden = false;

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
  // Invalidate any DHL result still loading, so a late response cannot
  // fill the modal after it was closed or reopened for another number.
  state.trackRequestId = (state.trackRequestId || 0) + 1;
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

📝 ${t("msg.waName")}: ${formData.name}
📞 ${t("msg.waPhone")}: ${formData.phone}
🔁 ${t("msg.waDirection")}: ${directionLabel}
✈️ ${t("msg.waShipType")}: ${shipTypeLabel}
📦 ${t("msg.waFrom")}: ${formData.from}
📍 ${t("msg.waTo")}: ${formData.to}
⚖️ ${t("msg.waWeight")}: ${formData.weight || t("msg.waNotSet")}
📋 ${t("msg.waDesc")}: ${formData.desc || t("msg.waNone")}`;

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

      const targetSection = document.querySelector(href);
      if (!targetSection) return;

      e.preventDefault();

      const header = document.querySelector("header");
      const headerHeight = header?.offsetHeight || 0;
      const targetPosition = targetSection.offsetTop - headerHeight - 20;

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
