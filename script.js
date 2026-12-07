const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

const searchForm = document.querySelector("#searchForm");
const cityInput = document.querySelector("#cityInput");
const statusMessage = document.querySelector("#statusMessage");
const forecastList = document.querySelector("#forecastList");
const unitButtons = document.querySelectorAll(".unit-button");

let currentUnit = "celsius";
let lastWeather = null;
let lastPlace = null;

const weatherTypes = {
  0: ["Clear sky", "☀"], 1: ["Mainly clear", "🌤"], 2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁"], 45: ["Fog", "🌫"], 48: ["Rime fog", "🌫"],
  51: ["Light drizzle", "🌦"], 53: ["Drizzle", "🌦"], 55: ["Dense drizzle", "🌧"],
  56: ["Freezing drizzle", "🌧"], 57: ["Heavy freezing drizzle", "🌧"],
  61: ["Slight rain", "🌦"], 63: ["Rain", "🌧"], 65: ["Heavy rain", "🌧"],
  66: ["Freezing rain", "🌧"], 67: ["Heavy freezing rain", "🌧"],
  71: ["Slight snow", "🌨"], 73: ["Snow", "❄"], 75: ["Heavy snow", "❄"],
  77: ["Snow grains", "❄"], 80: ["Rain showers", "🌦"], 81: ["Rain showers", "🌧"],
  82: ["Heavy showers", "🌧"], 85: ["Snow showers", "🌨"], 86: ["Heavy snow showers", "❄"],
  95: ["Thunderstorm", "⛈"], 96: ["Thunderstorm with hail", "⛈"], 99: ["Thunderstorm with hail", "⛈"]
};

function weatherInfo(code) {
  return weatherTypes[code] || ["Weather conditions", "🌤"];
}

function toDisplayTemperature(value) {
  if (currentUnit === "fahrenheit") return Math.round(value * 9 / 5 + 32);
  return Math.round(value);
}

function formatDate(dateString, options) {
  return new Intl.DateTimeFormat("en", options).format(new Date(`${dateString}T12:00:00`));
}

async function getPlace(city) {
  const url = `${GEO_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not search for this city.");
  const data = await response.json();
  if (!data.results || data.results.length === 0) throw new Error("City not found. Try another name.");
  return data.results[0];
}

async function getWeather(place) {
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    forecast_days: "5",
    timezone: "auto"
  });
  const response = await fetch(`${WEATHER_URL}?${params}`);
  if (!response.ok) throw new Error("Weather data is temporarily unavailable.");
  return response.json();
}

function renderCurrent(weather) {
  const current = weather.current;
  const [description, icon] = weatherInfo(current.weather_code);
  document.querySelector("#temperature").textContent = `${toDisplayTemperature(current.temperature_2m)}°`;
  document.querySelector("#weatherDescription").textContent = description;
  document.querySelector("#weatherSymbol").textContent = icon;
  document.querySelector("#feelsLike").textContent = `Feels like ${toDisplayTemperature(current.apparent_temperature)}°`;
  document.querySelector("#humidity").textContent = `${current.relative_humidity_2m}%`;
  document.querySelector("#wind").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  document.querySelector("#precipitation").textContent = `${current.precipitation} mm`;
  document.querySelector("#uvIndex").textContent = "See forecast";
  document.querySelector("#updatedAt").textContent =
    `Updated ${new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" }).format(new Date())}`;
}

function renderForecast(weather) {
  forecastList.innerHTML = "";
  const daily = weather.daily;

  daily.time.forEach((date, index) => {
    const [description, icon] = weatherInfo(daily.weather_code[index]);
    const card = document.createElement("article");
    card.className = "forecast-card";

    const day = document.createElement("span");
    day.className = "forecast-day";
    day.textContent = index === 0 ? "TODAY" : formatDate(date, { weekday: "short" }).toUpperCase();

    const symbol = document.createElement("span");
    symbol.className = "forecast-icon";
    symbol.textContent = icon;
    symbol.setAttribute("aria-label", description);

    const high = document.createElement("strong");
    high.className = "forecast-high";
    high.textContent = `${toDisplayTemperature(daily.temperature_2m_max[index])}°`;

    const low = document.createElement("span");
    low.className = "forecast-low";
    low.textContent = `${toDisplayTemperature(daily.temperature_2m_min[index])}°`;

    const rain = document.createElement("span");
    rain.className = "forecast-rain";
    rain.textContent = `${daily.precipitation_probability_max[index] ?? 0}% rain`;

    card.append(day, symbol, high, low, rain);
    forecastList.append(card);
  });
}

function renderWeather() {
  if (!lastWeather || !lastPlace) return;
  document.querySelector("#cityName").textContent =
    `${lastPlace.name}, ${lastPlace.country || lastPlace.admin1 || ""}`.replace(/, $/, "");
  renderCurrent(lastWeather);
  renderForecast(lastWeather);
}

async function searchWeather(city) {
  statusMessage.textContent = "Searching for the city and loading forecast…";
  try {
    const place = await getPlace(city);
    const weather = await getWeather(place);
    lastPlace = place;
    lastWeather = weather;
    renderWeather();
    statusMessage.textContent = `Weather loaded for ${place.name}.`;
  } catch (error) {
    statusMessage.textContent = error.message;
  }
}

searchForm.addEventListener("submit", event => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (city) searchWeather(city);
});

unitButtons.forEach(button => {
  button.addEventListener("click", () => {
    currentUnit = button.dataset.unit;
    unitButtons.forEach(item => item.classList.toggle("is-active", item === button));
    renderWeather();
  });
});

searchWeather("Bishkek");
