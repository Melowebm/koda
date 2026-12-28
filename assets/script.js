// ===== GLOBAL ALERT (para sa placeholder buttons) =====
function myFunction() {
  alert("This feature is not available for now.");
}

// ===== DARK MODE HELPERS =====
const STORAGE_KEY = "koda-theme";

function getSavedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "dark" || value === "light" ? value : null;
  } catch {
    return null;
  }
}

function saveTheme(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {}
}

function getSystemPrefersDark() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

function getInitialDark() {
  const saved = getSavedTheme();
  return saved !== null ? saved === "dark" : getSystemPrefersDark();
}

// I-apply agad sa <html> bago mag-paint ang <body> (iwas white flash)
document.documentElement.classList.toggle("dark-mode", getInitialDark());

// ===== MAIN INIT (gumagana sa <head> kahit may o walang `defer`) =====
function initKodaSite() {
  // ===== DARK MODE TOGGLE & SYNC =====
  const themeToggle = document.getElementById("themeToggle");
  const toggleIcon = themeToggle?.querySelector(".toggle-thumb i");
  const toggleText = themeToggle?.querySelector(".toggle-text");

  function applyTheme(isDark) {
    // I-sync pareho ang <html> at <body> para walang ma-stuck na .dark-mode
    document.documentElement.classList.toggle("dark-mode", isDark);
    document.body?.classList.toggle("dark-mode", isDark);

    if (themeToggle) {
      themeToggle.setAttribute("aria-pressed", String(isDark));
    }
    if (toggleIcon) {
      toggleIcon.classList.toggle("fa-sun", !isDark);
      toggleIcon.classList.toggle("fa-moon", isDark);
    }
    if (toggleText) {
      toggleText.textContent = isDark ? "Light Mode" : "Dark Mode";
    }
  }

  applyTheme(getInitialDark());

  themeToggle?.addEventListener("click", () => {
    const nextDark = !document.documentElement.classList.contains("dark-mode");
    applyTheme(nextDark);
    saveTheme(nextDark ? "dark" : "light");
  });

  // Auto-sync kapag nagpalit ng theme sa kabilang tab (hal. index.html <-> weathernow.html)
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    if (event.newValue === "dark") {
      applyTheme(true);
    } else if (event.newValue === "light") {
      applyTheme(false);
    } else {
      applyTheme(getSystemPrefersDark());
    }
  });

  // Sumunod sa OS/browser theme kapag walang manual choice na naka-save
  const colorSchemeQuery = window.matchMedia?.("(prefers-color-scheme: dark)");
  colorSchemeQuery?.addEventListener?.("change", (event) => {
    if (getSavedTheme() === null) {
      applyTheme(event.matches);
    }
  });

  // ===== WEATHERNOW =====
  const weatherForm = document.getElementById("weatherForm");
  const cityInput = document.getElementById("cityInput");
  const weatherTemp = document.getElementById("weatherTemp");
  const weatherCity = document.getElementById("weatherCity");
  const weatherCondition = document.getElementById("weatherCondition");
  const weatherHumidity = document.getElementById("weatherHumidity");
  const weatherWind = document.getElementById("weatherWind");
  const weatherIcon = document.querySelector(".weather-icon i");

  function mapWeatherCode(code) {
    if (code === 0) return { label: "Clear Sky", icon: "fa-sun" };
    if ([1, 2, 3].includes(code)) {
      return { label: "Partly Cloudy", icon: "fa-cloud-sun" };
    }
    if ([45, 48].includes(code)) return { label: "Foggy", icon: "fa-smog" };
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
      return { label: "Rain", icon: "fa-cloud-rain" };
    }
    if ([71, 73, 75, 77, 85, 86].includes(code)) {
      return { label: "Snow", icon: "fa-snowflake" };
    }
    if ([95, 96, 99].includes(code)) {
      return { label: "Thunderstorm", icon: "fa-bolt" };
    }
    return { label: "Weather Update", icon: "fa-cloud" };
  }

  function resetWeatherStats() {
    if (weatherTemp) weatherTemp.textContent = "--°C";
    if (weatherCity) weatherCity.textContent = "--";
    if (weatherHumidity) weatherHumidity.textContent = "--%";
    if (weatherWind) weatherWind.textContent = "-- km/h";
    if (weatherIcon) weatherIcon.className = "fa-solid fa-cloud";
  }

  async function fetchWeather(query) {
    if (!weatherForm || !weatherTemp) return;

    if (weatherCondition) {
      weatherCondition.textContent = "Loading live weather...";
    }

    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        query,
      )}&count=1&language=en&format=json`;
      const geoRes = await fetch(geoUrl);
      if (!geoRes.ok) throw new Error("Geocoding failed");

      const geoData = await geoRes.json();
      const place = geoData.results?.[0];
      if (!place) {
        if (weatherCondition) {
          weatherCondition.textContent = `City not found: "${query}"`;
        }
        resetWeatherStats();
        return;
      }

      const forecastUrl =
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
        `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`;
      const weatherRes = await fetch(forecastUrl);
      if (!weatherRes.ok) throw new Error("Forecast failed");

      const weatherData = await weatherRes.json();
      const current = weatherData.current;
      const mapped = mapWeatherCode(current.weather_code);

      weatherTemp.textContent = `${Math.round(current.temperature_2m)}°C`;
      if (weatherCity) {
        weatherCity.textContent = [place.name, place.country_code]
          .filter(Boolean)
          .join(", ");
      }
      if (weatherCondition) weatherCondition.textContent = mapped.label;
      if (weatherHumidity) {
        weatherHumidity.textContent = `${current.relative_humidity_2m}%`;
      }
      if (weatherWind) {
        weatherWind.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
      }
      if (weatherIcon) {
        weatherIcon.className = `fa-solid ${mapped.icon}`;
      }
    } catch {
      if (weatherCondition) {
        weatherCondition.textContent = "Unable to load weather right now.";
      }
      resetWeatherStats();
    }
  }

  weatherForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = cityInput?.value.trim();
    if (query) {
      fetchWeather(query);
    }
  });

  if (weatherForm) {
    fetchWeather("Labason");
  }

  // ===== AI AGENT (safe kahit wala sa ibang pages) =====
  const toggleBtn = document.getElementById("toggle-chat");
  const closeBtn = document.getElementById("close-chat");
  const clearBtn = document.getElementById("clear-chat");
  const chatBox = document.getElementById("koda-chat-box");
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");
  const chatMessages = document.getElementById("chat-messages");

  if (
    toggleBtn &&
    closeBtn &&
    clearBtn &&
    chatBox &&
    chatForm &&
    chatInput &&
    chatMessages
  ) {
    const SESSION_KEY = "koda_ai_session_id";
    const HISTORY_KEY = "koda_ai_history";
    const sendBtn = chatForm.querySelector('button[type="submit"]');

    function makeSessionId() {
      if (
        typeof crypto !== "undefined" &&
        typeof crypto.randomUUID === "function"
      ) {
        return "sess_" + crypto.randomUUID();
      }
      return (
        "sess_" + Date.now().toString(36) + Math.random().toString(36).slice(2)
      );
    }

    let sessionId = null;
    let history = [];

    try {
      sessionId = localStorage.getItem(SESSION_KEY);
      if (!sessionId) {
        sessionId = makeSessionId();
        localStorage.setItem(SESSION_KEY, sessionId);
      }
      const rawHistory = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      history = Array.isArray(rawHistory) ? rawHistory : [];
    } catch {
      sessionId = makeSessionId();
      history = [];
    }

    function appendBubble(text, role) {
      const el = document.createElement("div");
      el.className = `msg ${role}`;
      el.textContent = text;
      chatMessages.appendChild(el);
      chatMessages.scrollTop = chatMessages.scrollHeight;
      return el;
    }

    function renderHistory() {
      chatMessages.innerHTML = "";
      for (const turn of history) {
        if (!turn) continue;
        const text = turn.parts?.[0]?.text || "";
        appendBubble(text, turn.role === "user" ? "user" : "model");
      }
    }

    renderHistory();

    toggleBtn.addEventListener("click", () =>
      chatBox.classList.toggle("hidden"),
    );
    closeBtn.addEventListener("click", () => chatBox.classList.add("hidden"));

    clearBtn.addEventListener("click", () => {
      history = [];
      sessionId = makeSessionId();
      try {
        localStorage.setItem(SESSION_KEY, sessionId);
        localStorage.setItem(HISTORY_KEY, "[]");
      } catch {}
      renderHistory();
    });

    chatForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const message = chatInput.value.trim();
      if (!message || sendBtn?.disabled) return;

      chatInput.value = "";
      if (sendBtn) sendBtn.disabled = true;

      appendBubble(message, "user");
      const pending = appendBubble("Thinking...", "model");

      const payloadHistory = [
        ...history,
        { role: "user", parts: [{ text: message }] },
      ];

      try {
        const res = await fetch(
          "https://floral-disk-fe48.dubdubanjanvier.workers.dev",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              session_id: sessionId,
              message,
              history: payloadHistory,
            }),
          },
        );

        let data = {};
        try {
          data = await res.json();
        } catch {}

        if (!res.ok || !data.reply) {
          pending.textContent = data.error || "API request failed.";
          return;
        }

        pending.textContent = data.reply;
        history = [
          ...payloadHistory,
          { role: "model", parts: [{ text: data.reply }] },
        ].slice(-20);

        try {
          localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
        } catch {}
      } catch {
        pending.textContent = "Network error reaching Koda AI worker.";
      } finally {
        if (sendBtn) sendBtn.disabled = false;
      }
    });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initKodaSite);
} else {
  initKodaSite();
}








// ===== MOBILE HAMBURGER MENU =====
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");
  const menuIcon = menuToggle?.querySelector("i");

  if (menuToggle && mainNav) {
    function setMenuOpen(isOpen) {
      mainNav.classList.toggle("open", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      if (menuIcon) {
        menuIcon.classList.toggle("fa-bars", !isOpen);
        menuIcon.classList.toggle("fa-xmark", isOpen);
      }
    }

    menuToggle.addEventListener("click", (event) => {
      event.stopPropagation();
      setMenuOpen(!mainNav.classList.contains("open"));
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("click", (event) => {
      if (
        mainNav.classList.contains("open") &&
        !mainNav.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 748) setMenuOpen(false);
    });
  }


  // ===== FADE-UP ON SCROLL (NORMAL SCROLL, NO WHEEL HIJACK) =====
function initScrollFadeUp() {
  const prefersReducedMotion = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (prefersReducedMotion || !("IntersectionObserver" in window)) return;

  const revealTargets = Array.from(
    document.querySelectorAll(
      "#Project .content-title h2, #Project .content-title p, #Project .project-card, #Skills .margin1, #Skills .margin2, #Skills .skills-summary, #Skills .paragraph1, #About .about-title h2, #About .about-title p, #About .my-profile, #About .background, #Contact .contact-title h2, #Contact .contact-title p, #Contact .contact-card",
    ),
  );

  // Ligtas sa weathernow.html, privacy.html, at terms.html (walang gagawin kung walang match)
  if (!revealTargets.length) return;

  const staggerGroups = [
    "#Project .content-title > *",
    "#Project .project-card",
    "#Skills .margin1, #Skills .margin2",
    "#Skills .skills-summary",
    "#About .about-title > *",
    "#About .background",
    "#Contact .contact-title > *",
    "#Contact .contact-card",
  ];

  staggerGroups.forEach((selector) => {
    document.querySelectorAll(selector).forEach((el, index) => {
      el.style.setProperty("--delay", `${index * 0.1}s`);
    });
  });

  revealTargets.forEach((el) => el.classList.add("reveal-up"));

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
        } else if (entry.boundingClientRect.top > 0) {
          // I-reset lang kapag nasa ibaba na ng screen para umulit pag-scroll ulit pababa
          entry.target.classList.remove("is-visible");
        }
      });
    },
    {
      threshold: 0.01,
      rootMargin: "0px 0px 0px 0px",
    },
  );

  revealTargets.forEach((el) => revealObserver.observe(el));

  // Siguraduhing litaw ang pinakababang elements kapag umabot na sa dulo ng page
  window.addEventListener(
    "scroll",
    () => {
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 20
      ) {
        revealTargets.forEach((el) => {
          if (el.getBoundingClientRect().top < window.innerHeight) {
            el.classList.add("is-visible");
          }
        });
      }
    },
    { passive: true },
  );
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initScrollFadeUp);
} else {
  initScrollFadeUp();
}













