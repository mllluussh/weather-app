
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

const searchForm = document.querySelector("#searchForm");
const cityInput = document.querySelector("#cityInput");
const statusMessage = document.querySelector("#statusMessage");
const forecastList = document.querySelector("#forecastList");
const unitButtons = document.querySelectorAll(".unit-button");

const favoriteButton = document.querySelector("#favoriteButton");
const favoritesList = document.querySelector("#favoritesList");

const umbrellaCard = document.querySelector("#umbrellaCard");
const umbrellaTitle = document.querySelector("#umbrellaTitle");
const umbrellaText = document.querySelector("#umbrellaText");

const cityPhoto = document.querySelector("#cityPhoto");
const photoCaption = document.querySelector("#photoCaption");

let currentUnit = "celsius";
let lastWeather = null;
let lastPlace = null;

let searchRequest = 0;

// Избранные города
let favorites = [];

try {
  favorites = JSON.parse(
    localStorage.getItem("skylineFavorites") || "[]"
  );

  if (!Array.isArray(favorites)) favorites = [];
} catch {
  favorites = [];
}


// Погодные условия
const weatherTypes = {
  0: ["Clear sky", "☀"],
  1: ["Mainly clear", "🌤"],
  2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁"],
  45: ["Fog", "🌫"],
  48: ["Rime fog", "🌫"],
  51: ["Light drizzle", "🌦"],
  53: ["Drizzle", "🌦"],
  55: ["Dense drizzle", "🌧"],
  56: ["Freezing drizzle", "🌧"],
  57: ["Heavy freezing drizzle", "🌧"],
  61: ["Slight rain", "🌦"],
  63: ["Rain", "🌧"],
  65: ["Heavy rain", "🌧"],
  66: ["Freezing rain", "🌧"],
  67: ["Heavy freezing rain", "🌧"],
  71: ["Slight snow", "🌨"],
  73: ["Snow", "❄"],
  75: ["Heavy snow", "❄"],
  77: ["Snow grains", "❄"],
  80: ["Rain showers", "🌦"],
  81: ["Rain showers", "🌧"],
  82: ["Heavy showers", "🌧"],
  85: ["Snow showers", "🌨"],
  86: ["Heavy snow showers", "❄"],
  95: ["Thunderstorm", "⛈"],
  96: ["Thunderstorm with hail", "⛈"],
  99: ["Thunderstorm with hail", "⛈"]
};


// Получение описания погоды
function weatherInfo(code) {
  return weatherTypes[code] || ["Weather conditions", "🌤"];
}


// Перевод температуры
function toDisplayTemperature(value) {
  if (currentUnit === "fahrenheit") {
    return Math.round(value * 9 / 5 + 32);
  }

  return Math.round(value);
}


// Единица температуры
function getTemperatureUnit() {
  return currentUnit === "celsius" ? "°C" : "°F";
}


// Форматирование даты
function formatDate(dateString, options) {
  return new Intl.DateTimeFormat("en", options)
    .format(new Date(`${dateString}T12:00:00`));
}


// Поиск города
async function getPlace(city) {
  const url =
    `${GEO_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Could not search for this city.");
  }

  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error("City not found. Try another name.");
  }

  return data.results[0];
}


// Получение погоды
async function getWeather(place) {
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,

    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,uv_index",

    hourly:
      "precipitation_probability,precipitation",

    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",

    forecast_days: "5",
    timezone: "auto"
  });

  const response = await fetch(`${WEATHER_URL}?${params}`);

  if (!response.ok) {
    throw new Error("Weather data is temporarily unavailable.");
  }

  return response.json();
}


// Отображение текущей погоды
function renderCurrent(weather) {
  const current = weather.current;

  const [description, icon] =
    weatherInfo(current.weather_code);

  document.querySelector("#temperature").textContent =
    `${toDisplayTemperature(current.temperature_2m)}${getTemperatureUnit()}`;

  document.querySelector("#weatherDescription").textContent =
    description;

  document.querySelector("#weatherSymbol").textContent =
    icon;

  document.querySelector("#feelsLike").textContent =
    `Feels like ${toDisplayTemperature(current.apparent_temperature)}${getTemperatureUnit()}`;

  document.querySelector("#humidity").textContent =
    `${current.relative_humidity_2m}%`;

  document.querySelector("#wind").textContent =
    `${Math.round(current.wind_speed_10m)} km/h`;

  document.querySelector("#precipitation").textContent =
    `${current.precipitation} mm`;

  document.querySelector("#uvIndex").textContent =
    current.uv_index ?? "--";

  document.querySelector("#updatedAt").textContent =
    `Updated ${new Intl.DateTimeFormat("en", {
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date())}`;
}


// Прогноз на 5 дней
function renderForecast(weather) {
  forecastList.innerHTML = "";

  const daily = weather.daily;

  daily.time.forEach((date, index) => {
    const [description, icon] =
      weatherInfo(daily.weather_code[index]);

    const card = document.createElement("article");
    card.className = "forecast-card";

    const day = document.createElement("span");
    day.className = "forecast-day";

    day.textContent =
      index === 0
        ? "TODAY"
        : formatDate(date, {
            weekday: "short"
          }).toUpperCase();

    const symbol = document.createElement("span");
    symbol.className = "forecast-icon";
    symbol.textContent = icon;
    symbol.setAttribute("aria-label", description);

    const high = document.createElement("strong");
    high.className = "forecast-high";

    high.textContent =
      `${toDisplayTemperature(daily.temperature_2m_max[index])}°`;

    const low = document.createElement("span");
    low.className = "forecast-low";

    low.textContent =
      `${toDisplayTemperature(daily.temperature_2m_min[index])}°`;

    const rain = document.createElement("span");
    rain.className = "forecast-rain";

    rain.textContent =
      `${daily.precipitation_probability_max[index] ?? 0}% rain`;

    card.append(day, symbol, high, low, rain);

    forecastList.append(card);
  });
}


// СОВЕТ: БРАТЬ ЛИ ЗОНТИК
function renderUmbrella(weather) {
  const hourly = weather.hourly;

  const currentTime = weather.current.time;

  let startIndex = hourly.time.findIndex(time =>
    time >= currentTime
  );

  if (startIndex < 0) startIndex = 0;

  const nextHours = hourly.time.slice(
    startIndex,
    startIndex + 12
  );

  const probabilities =
    hourly.precipitation_probability.slice(
      startIndex,
      startIndex + 12
    );

  const precipitations =
    hourly.precipitation.slice(
      startIndex,
      startIndex + 12
    );

  const maxProbability = Math.max(
    0,
    ...probabilities.map(value => value ?? 0)
  );

  const totalPrecipitation = precipitations.reduce(
    (sum, value) => sum + (value ?? 0),
    0
  );

  umbrellaCard.classList.remove(
    "rain-advice",
    "sun-advice"
  );

  if (
    maxProbability >= 60 ||
    totalPrecipitation >= 1
  ) {
    umbrellaTitle.textContent = "Take an umbrella! ☔";

    umbrellaText.textContent =
      `Rain probability is up to ${maxProbability}% in the next 12 hours.`;

    umbrellaCard.classList.add("rain-advice");

  } else if (
    maxProbability >= 30 ||
    totalPrecipitation > 0
  ) {
    umbrellaTitle.textContent =
      "An umbrella might be useful 🌂";

    umbrellaText.textContent =
      `Rain probability is up to ${maxProbability}%. Be prepared.`;

    umbrellaCard.classList.add("rain-advice");

  } else {
    umbrellaTitle.textContent =
      "No umbrella needed! ☀";

    umbrellaText.textContent =
      "No significant precipitation is expected in the next 12 hours.";

    umbrellaCard.classList.add("sun-advice");
  }
}


// ОТОБРАЖЕНИЕ ГОРОДА
function renderWeather() {
  if (!lastWeather || !lastPlace) return;

  document.querySelector("#cityName").textContent =
    `${lastPlace.name}, ${lastPlace.country || lastPlace.admin1 || ""}`.replace(/, $/, "");

  renderCurrent(lastWeather);
  renderForecast(lastWeather);
  renderUmbrella(lastWeather);

  updateFavoriteButton();
}


// ПОИСК ПОГОДЫ
async function searchWeather(city) {
  const requestId = ++searchRequest;

  statusMessage.textContent =
    "Searching for the city and loading forecast…";

  try {
    const place = await getPlace(city);
    const weather = await getWeather(place);

    if (requestId !== searchRequest) return;

    lastPlace = place;
    lastWeather = weather;

    renderWeather();

    renderFavorites();

    loadCityPhoto(place);

    statusMessage.textContent =
      `Weather loaded for ${place.name}.`;

  } catch (error) {
    if (requestId !== searchRequest) return;

    statusMessage.textContent = error.message;
  }
}


// ИЗБРАННОЕ: ПРОВЕРКА ГОРОДА
function isFavorite(place) {
  return favorites.some(city =>
    city.name === place.name &&
    city.country === place.country
  );
}


// ДОБАВЛЕНИЕ И УДАЛЕНИЕ ИЗБРАННОГО
favoriteButton.addEventListener("click", () => {
  if (!lastPlace) return;

  if (isFavorite(lastPlace)) {
    favorites = favorites.filter(city =>
      !(
        city.name === lastPlace.name &&
        city.country === lastPlace.country
      )
    );
  } else {
    favorites.push({
      name: lastPlace.name,
      country: lastPlace.country || "",
      latitude: lastPlace.latitude,
      longitude: lastPlace.longitude,
      admin1: lastPlace.admin1 || ""
    });
  }

  localStorage.setItem(
    "skylineFavorites",
    JSON.stringify(favorites)
  );

  renderFavorites();
  updateFavoriteButton();
});


// ОБНОВЛЕНИЕ КНОПКИ ИЗБРАННОГО
function updateFavoriteButton() {
  if (!lastPlace) return;

  if (isFavorite(lastPlace)) {
    favoriteButton.textContent = "★ In favorites";
  } else {
    favoriteButton.textContent = "☆ Add to favorites";
  }
}


// ОТОБРАЖЕНИЕ ИЗБРАННЫХ ГОРОДОВ
function renderFavorites() {
  favoritesList.innerHTML = "";

  favorites.forEach(city => {
    const button = document.createElement("button");

    button.className = "favorite-city";
    button.type = "button";

    button.textContent = `★ ${city.name}`;

    button.addEventListener("click", () => {
      cityInput.value = city.name;
      searchWeather(city.name);
    });

    favoritesList.append(button);
  });
}


// ФОТО ГОРОДА ИЗ WIKIPEDIA
async function loadCityPhoto(place) {
  cityPhoto.style.display = "none";

  photoCaption.textContent =
    "Loading city photo...";

  const cityName = place.name;
  const country = place.country || "";

  try {
    const searchUrl =
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cityName + " " + country)}&format=json&origin=*`;

    const searchResponse = await fetch(searchUrl);

    if (!searchResponse.ok) {
      throw new Error("Photo search failed");
    }

    const searchData = await searchResponse.json();

    const result = searchData.query?.search?.[0];

    if (!result) {
      throw new Error("Photo not found");
    }

    const summaryUrl =
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(result.title)}`;

    const summaryResponse = await fetch(summaryUrl);

    if (!summaryResponse.ok) {
      throw new Error("Photo unavailable");
    }

    const summary = await summaryResponse.json();

    const image =
      summary.originalimage?.source ||
      summary.thumbnail?.source;

    if (!image) {
      throw new Error("Photo not found");
    }

    cityPhoto.onload = () => {
      cityPhoto.style.display = "block";
    };

    cityPhoto.onerror = () => {
      cityPhoto.style.display = "none";
      photoCaption.textContent =
        "City photo is unavailable.";
    };

    cityPhoto.src = image;

    photoCaption.textContent =
      summary.description || `Explore ${cityName}`;

  } catch (error) {
    cityPhoto.style.display = "none";

    photoCaption.textContent =
      "Photo of this city is currently unavailable.";
  }
}


// ПОИСК ЧЕРЕЗ ФОРМУ
searchForm.addEventListener("submit", event => {
  event.preventDefault();

  const city = cityInput.value.trim();

  if (city) {
    searchWeather(city);
  }
});


// ПЕРЕКЛЮЧЕНИЕ °C / °F
unitButtons.forEach(button => {
  button.addEventListener("click", () => {
    currentUnit = button.dataset.unit;

    unitButtons.forEach(item => {
      item.classList.toggle(
        "is-active",
        item === button
      );
    });

    renderWeather();
  });
});


// ЗАПУСК ПРИЛОЖЕНИЯ
renderFavorites();

searchWeather("Bishkek");
