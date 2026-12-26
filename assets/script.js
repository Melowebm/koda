function myFunction() {
  alert("This feature is not available for now.");
}

const themeToggle = document.getElementById("themeToggle");
const toggleIcon = themeToggle?.querySelector(".toggle-thumb i");
const toggleText = themeToggle?.querySelector(".toggle-text");
const STORAGE_KEY = "koda-theme";

function applyTheme(isDark) {
  document.body.classList.toggle("dark-mode", isDark);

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

// I-load ang naka-save na theme, o sundin ang system preference kung wala pa
const savedTheme = localStorage.getItem(STORAGE_KEY);
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
const initialDark = savedTheme !== null ? savedTheme === "dark" : prefersDark;

applyTheme(initialDark);

themeToggle?.addEventListener("click", () => {
  const nextDark = !document.body.classList.contains("dark-mode");
  applyTheme(nextDark);
  localStorage.setItem(STORAGE_KEY, nextDark ? "dark" : "light");
});

// WeatherNow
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
  if ([1, 2, 3].includes(code))
    return { label: "Partly Cloudy", icon: "fa-cloud-sun" };
  if ([45, 48].includes(code)) return { label: "Foggy", icon: "fa-smog" };
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
    return { label: "Rain", icon: "fa-cloud-rain" };
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return { label: "Snow", icon: "fa-snowflake" };
  }
  if ([95, 96, 99].includes(code))
    return { label: "Thunderstorm", icon: "fa-bolt" };
  return { label: "Weather Update", icon: "fa-cloud" };
}

async function fetchWeather(query) {
  if (!weatherForm || !weatherTemp) return;

  weatherCondition.textContent = "Loading live weather...";

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      query,
    )}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl);
    if (!geoRes.ok) throw new Error("Geocoding failed");

    const geoData = await geoRes.json();
    const place = geoData.results?.[0];
    if (!place) {
      weatherCondition.textContent = `City not found: "${query}"`;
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
    weatherCity.textContent = [place.name, place.country_code]
      .filter(Boolean)
      .join(", ");
    weatherCondition.textContent = mapped.label;
    weatherHumidity.textContent = `${current.relative_humidity_2m}%`;
    weatherWind.textContent = `${Math.round(current.wind_speed_10m)} km/h`;

    if (weatherIcon) {
      weatherIcon.className = `fa-solid ${mapped.icon}`;
    }
  } catch (err) {
    weatherCondition.textContent = "Unable to load weather right now.";
  }
}

weatherForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = cityInput?.value.trim();
  if (query) {
    fetchWeather(query);
  }
});

// Auto-load sa Labason kapag bumukas ang weathernow.html
if (weatherForm) {
  fetchWeather("Labason");
}


//AI agent
const toggleBtn = document.getElementById("toggle-chat");
  const closeBtn = document.getElementById("close-chat");
  const clearBtn = document.getElementById("clear-chat");
  const chatBox = document.getElementById("koda-chat-box");
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");
  const chatMessages = document.getElementById("chat-messages");

  const SESSION_KEY = "koda_ai_session_id";
  const HISTORY_KEY = "koda_ai_history";

  let sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = "sess_" + crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, sessionId);
  }

  let history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");

  function renderHistory() {
    chatMessages.innerHTML = "";
    for (const turn of history) {
      const text = turn.parts?.[0]?.text || "";
      appendBubble(text, turn.role === "user" ? "user" : "model");
    }
  }

  function appendBubble(text, role) {
    const el = document.createElement("div");
    el.className = `msg ${role}`;
    el.textContent = text;
    chatMessages.appendChild(el);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return el;
  }

  renderHistory();

  toggleBtn.addEventListener("click", () => chatBox.classList.toggle("hidden"));
  closeBtn.addEventListener("click", () => chatBox.classList.add("hidden"));

  clearBtn.addEventListener("click", () => {
    history = [];
    sessionId = "sess_" + crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, sessionId);
    localStorage.setItem(HISTORY_KEY, "[]");
    renderHistory();
  });

  chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const message = chatInput.value.trim();
    if (!message) return;

    chatInput.value = "";
    appendBubble(message, "user");
    const pending = appendBubble("Thinking...", "model");

    const payloadHistory = [...history, { role: "user", parts: [{ text: message }] }];

    try {
      const res = await fetch("https://floral-disk-fe48.dubdubanjanvier.workers.dev", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          message,
          history: payloadHistory
        })
      });

      const data = await res.json();
      if (!res.ok || !data.reply) {
        pending.textContent = data.error || "API request failed.";
        return;
      }

      pending.textContent = data.reply;
      history = [
        ...payloadHistory,
        { role: "model", parts: [{ text: data.reply }] }
      ].slice(-20);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      pending.textContent = "Network error reaching Koda AI worker.";
    }
  });