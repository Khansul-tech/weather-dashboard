
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const message = document.getElementById("message");

const weatherSection = document.getElementById("weatherSection");
const cityName = document.getElementById("cityName");
const weatherDescription = document.getElementById("weatherDescription");
const temperature = document.getElementById("temperature");
const windSpeed = document.getElementById("windSpeed");
const feelsLike = document.getElementById("feelsLike");
const weatherIcon = document.getElementById("weatherIcon");
const forecastCards = document.getElementById("forecastCards");
const recentCities = document.getElementById("recentCities");

// Weather description and icon
function getWeatherInfo(code) {
    const weatherTypes = {
        0: ["Clear Sky", "☀️"],
        1: ["Mainly Clear", "🌤️"],
        2: ["Partly Cloudy", "⛅"],
        3: ["Overcast", "☁️"],
        45: ["Fog", "🌫️"],
        48: ["Depositing Rime Fog", "🌫️"],
        51: ["Light Drizzle", "🌦️"],
        53: ["Moderate Drizzle", "🌦️"],
        55: ["Dense Drizzle", "🌧️"],
        61: ["Slight Rain", "🌧️"],
        63: ["Moderate Rain", "🌧️"],
        65: ["Heavy Rain", "🌧️"],
        71: ["Slight Snow", "❄️"],
        73: ["Moderate Snow", "❄️"],
        75: ["Heavy Snow", "❄️"],
        80: ["Rain Showers", "🌦️"],
        81: ["Moderate Showers", "🌧️"],
        82: ["Violent Showers", "⛈️"],
        95: ["Thunderstorm", "⛈️"]
    };

    return weatherTypes[code] || ["Unknown Weather", "🌡️"];
}

// Show message
function showMessage(text, color = "#fca5a5") {
    message.textContent = text;
    message.style.color = color;
}

// Save recent cities in localStorage
function saveRecentCity(city) {
    let cities = JSON.parse(localStorage.getItem("recentCities")) || [];

    cities = cities.filter(function (item) {
        return item.toLowerCase() !== city.toLowerCase();
    });

    cities.unshift(city);
    cities = cities.slice(0, 5);

    localStorage.setItem("recentCities", JSON.stringify(cities));

    displayRecentCities();
}

// Display recent city buttons
function displayRecentCities() {
    let cities = JSON.parse(localStorage.getItem("recentCities")) || [];

    recentCities.innerHTML = "";

    if (cities.length === 0) {
        recentCities.innerHTML = "<p>No recent searches yet.</p>";
        return;
    }

    cities.forEach(function (city) {
        const button = document.createElement("button");

        button.textContent = city;
        button.type = "button";

        button.addEventListener("click", function () {
            cityInput.value = city;
            getWeather(city);
        });

        recentCities.appendChild(button);
    });
}

// Search city and fetch weather
async function getWeather(city) {
    if (!navigator.onLine) {
        showMessage("❌ No internet connection. Please check your network.");
        return;
    }

    showMessage("⏳ Loading weather data...", "#c4b5fd");

    searchBtn.disabled = true;
    searchBtn.textContent = "Loading...";

    try {
        // Geocoding API
        const geoURL =
            "https://geocoding-api.open-meteo.com/v1/search?name=" +
            encodeURIComponent(city) +
            "&count=1&language=en&format=json";

        const geoResponse = await fetch(geoURL);

        if (!geoResponse.ok) {
            throw new Error("Network error");
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            weatherSection.hidden = true;
            showMessage("❌ City not found. Please enter a valid city.");
            return;
        }

        const location = geoData.results[0];

        // Forecast API
        const weatherURL =
            "https://api.open-meteo.com/v1/forecast" +
            "?latitude=" + location.latitude +
            "&longitude=" + location.longitude +
            "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m" +
            "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
            "&forecast_days=5" +
            "&timezone=auto";

        const weatherResponse = await fetch(weatherURL);

        if (!weatherResponse.ok) {
            throw new Error("Weather data unavailable");
        }

        const weatherData = await weatherResponse.json();

        // Display current weather
        cityName.textContent =
            location.name +
            (location.admin1 ? ", " + location.admin1 : "") +
            (location.country ? ", " + location.country : "");

        const current = weatherData.current;

        const info = getWeatherInfo(current.weather_code);

        weatherDescription.textContent = info[0];
        weatherIcon.textContent = info[1];

        temperature.textContent =
            Math.round(current.temperature_2m) + "°C";

        windSpeed.textContent =
            current.wind_speed_10m + " km/h";

        feelsLike.textContent =
            Math.round(current.apparent_temperature) + "°C";

        // Display 5-day forecast
        forecastCards.innerHTML = "";

        const daily = weatherData.daily;

        for (let i = 0; i < 5; i++) {
            const date = new Date(daily.time[i] + "T12:00:00");

            const dayName = date.toLocaleDateString("en-US", {
                weekday: "short"
            });

            const forecastInfo = getWeatherInfo(daily.weather_code[i]);

            const card = document.createElement("div");
            card.className = "forecast-card";

            card.innerHTML = `
                <p>${dayName}</p>
                <div class="forecast-icon">${forecastInfo[1]}</div>
                <p>${forecastInfo[0]}</p>
                <h3>${Math.round(daily.temperature_2m_max[i])}°</h3>
                <p>Low: ${Math.round(daily.temperature_2m_min[i])}°C</p>
            `;

            forecastCards.appendChild(card);
        }

        weatherSection.hidden = false;

        showMessage("✅ Weather updated successfully!", "#86efac");

        saveRecentCity(location.name);

    } catch (error) {
        weatherSection.hidden = true;

        if (!navigator.onLine) {
            showMessage("❌ No internet connection.");
        } else {
            showMessage("❌ Unable to load weather. Please try again.");
        }

    } finally {
        searchBtn.disabled = false;
        searchBtn.textContent = "Search 🔍";
    }
}

// Form submit
searchForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const city = cityInput.value.trim();

    if (city === "") {
        showMessage("❌ Please enter a city name.");
        return;
    }

    getWeather(city);
});

// Load recent cities on page start
displayRecentCities();

// Internet connection events
window.addEventListener("offline", function () {
    showMessage("❌ Internet connection lost.");
});

window.addEventListener("online", function () {
    showMessage("✅ Internet connection restored.", "#86efac");
});

