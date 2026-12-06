/*
 * Material You NewTab
 * Copyright (c) 2023-2025 XengShi
 * Licensed under the GNU General Public License v3.0 (GPL-3.0)
 * You should have received a copy of the GNU General Public License along with this program.
 * If not, see <https://www.gnu.org/licenses/>.
 */

// Resolve a city's display name in the interface language. WeatherAPI returns
// English place names even with its `lang` parameter, so reverse-geocode the
// coordinates with a free, key-less service that supports localityLanguage.
// Open-Meteo already returns a localized name, so this is a no-op in that case.
async function setLocalizedLocation(location, language, target) {
    const element = target || document.getElementById("location");
    if (!element) return;

    const original = location.name || "";
    const show = (name) => {
        const maxLength = 10;
        element.textContent = name.length > maxLength ? name.substring(0, maxLength) + "..." : name;
    };

    show(original); // Show the original name immediately, replace it if localized.

    if (!location.lat || !location.lon) return;

    const cacheKey = `localizedCity_${location.lat}_${location.lon}_${language}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) { show(cached); return; }

    try {
        const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${location.lat}&longitude=${location.lon}&localityLanguage=${language}`;
        const response = await fetch(url);
        const data = await response.json();
        const localized = data.city || data.locality || data.principalSubdivision;
        if (localized && localized !== original) {
            localStorage.setItem(cacheKey, localized);
            show(localized);
        }
    } catch (error) {
        // Offline or API error: keep the original name.
        console.error("Location localization failed:", error);
    }
}

window.addEventListener("DOMContentLoaded", async () => {
    // Cache DOM elements
    const userAPIInput = document.getElementById("userAPI");
    const userLocInput = document.getElementById("userLoc");
    const userProxyInput = document.getElementById("userproxy");
    const saveAPIButton = document.getElementById("saveAPI");
    const saveLocButton = document.getElementById("saveLoc");
    const useGPSButton = document.getElementById("useGPS");
    const saveProxyButton = document.getElementById("saveproxy");

    // Load saved data from localStorage
    const savedApiKey = localStorage.getItem("weatherApiKey");
    const savedLocation = localStorage.getItem("weatherLocation");
    const savedProxy = localStorage.getItem("proxy");

    // Pre-fill input fields with saved data
    if (savedLocation) userLocInput.value = savedLocation;
    if (savedApiKey) userAPIInput.value = savedApiKey;

    const defaultProxyURL = "https://mynt-proxy.rhythmcorehq.com"; //Default proxy url
    if (savedProxy && savedProxy !== defaultProxyURL) {
        userProxyInput.value = savedProxy;
    }

    // Function to simulate button click on Enter key press
    function handleEnterPress(event, buttonId) {
        if (event.key === "Enter") {
            document.getElementById(buttonId).click();
        }
    }

    // Add event listeners for handling Enter key presses
    userAPIInput.addEventListener("keydown", (event) => handleEnterPress(event, "saveAPI"));
    userLocInput.addEventListener("keydown", (event) => handleEnterPress(event, "saveLoc"));
    userProxyInput.addEventListener("keydown", (event) => handleEnterPress(event, "saveproxy"));

    // Save API key to localStorage
    saveAPIButton.addEventListener("click", () => {
        const apiKey = userAPIInput.value.trim();
        localStorage.setItem("weatherApiKey", apiKey);
        userAPIInput.value = "";
        location.reload();
    });

    const currentLanguage = getLanguageStatus("selectedLanguage") || "en";

    // Save the proxy to localStorage
    saveProxyButton.addEventListener("click", () => {
        proxyurl = userProxyInput.value.trim();

        // If the input is empty, use the default proxy.
        if (proxyurl === "") {
            proxyurl = defaultProxyURL;
        } else {
            // Validate if input starts with "http://" or "https://"
            if (!(proxyurl.startsWith("http://") || proxyurl.startsWith("https://"))) {
                // Automatically correct input by adding "http://" if not present
                proxyurl = "http://" + proxyurl;
            }

            // Remove trailing slash if exists
            if (proxyurl.endsWith("/")) {
                proxyurl = proxyurl.slice(0, -1);  // Remove the last character ("/")
            }
        }
        // Set the proxy in localStorage, clear the input, and reload the page
        localStorage.setItem("proxy", proxyurl);
        userProxyInput.value = "";
        location.reload();
    });

    // Determine API key and proxy URL to use
    const apiKey = savedApiKey;
    proxyurl = savedProxy || defaultProxyURL;

    // Determine the location to use
    let currentUserLocation = savedLocation;

    // Country code from IP lookup, used by the provider router (filled during init).
    let ipCountry = null;

    // Flag indicating whether to use GPS
    const useGPS = JSON.parse(localStorage.getItem("useGPS"));

    // Fetch weather data based on a location, via the automatically selected provider.
    async function fetchWeather(location) {
        const lang = getLanguageStatus("selectedLanguage") || "en";
        try {
            const providerId = pickProvider({ ipCountry, lang, hasApiKey: !!apiKey });
            const provider = weatherProviders[providerId];

            // Cache keys are provider-scoped so data from different sources never mixes.
            const dataKey = `weatherParsedData_${providerId}`;
            const timeKey = `weatherParsedTime_${providerId}`;
            const locKey = `weatherParsedLocation_${providerId}`;
            const langKey = `weatherParsedLang_${providerId}`;

            let parsedData = JSON.parse(localStorage.getItem(dataKey));
            const weatherParsedTime = parseInt(localStorage.getItem(timeKey));
            const weatherParsedLocation = localStorage.getItem(locKey);
            const weatherParsedLang = localStorage.getItem(langKey);

            const retentionTime = apiKey ? 120000 : 960000; // 2 min with a user key, 16 min otherwise

            const cacheValid = parsedData && ((Date.now() - weatherParsedTime) <= retentionTime) &&
                (weatherParsedLocation === currentUserLocation) && (weatherParsedLang === lang);

            if (!cacheValid) {
                let data = null;
                try {
                    data = await provider.fetchWeather(currentUserLocation, lang, apiKey);
                } catch (primaryError) {
                    // Fall back to the other provider when the preferred one fails.
                    const fallbackId = providerId === "openmeteo" ? "weatherapi" : "openmeteo";
                    const fallback = weatherProviders[fallbackId];
                    console.warn(`Weather provider ${providerId} failed, trying ${fallbackId}:`, primaryError);
                    data = await fallback.fetchWeather(currentUserLocation, lang, apiKey);
                }

                // Extract only the necessary fields before saving.
                parsedData = {
                    location: {
                        name: data.location.name,
                        lat: data.location.lat,
                        lon: data.location.lon,
                    },
                    current: {
                        condition: {
                            text: data.condition.text,
                            icon: data.condition.icon,
                        },
                        temp_c: data.temp_c,
                        temp_f: data.temp_f,
                        humidity: data.humidity,
                        feelslike_c: data.feelslike_c,
                        feelslike_f: data.feelslike_f,
                    },
                };

                localStorage.setItem(dataKey, JSON.stringify(parsedData));
                localStorage.setItem(timeKey, Date.now());
                localStorage.setItem(locKey, currentUserLocation);
                localStorage.setItem(langKey, lang);
                UpdateWeather();
            } else {
                setTimeout(UpdateWeather, 25);
            }

            function UpdateWeather() {
                // Weather data
                const conditionText = parsedData.current.condition.text;
                const tempCelsius = Math.round(parsedData.current.temp_c);
                const tempFahrenheit = Math.round(parsedData.current.temp_f);
                const humidity = parsedData.current.humidity;
                const feelsLikeCelsius = parsedData.current.feelslike_c;
                const feelsLikeFahrenheit = parsedData.current.feelslike_f;

                // Update DOM elements with the weather data
                document.getElementById("conditionText").textContent = conditionText;

                // Localize and display temperature and humidity
                const localizedHumidity = localizeNumbers(humidity.toString(), lang);
                const localizedTempCelsius = localizeNumbers(tempCelsius.toString(), lang);
                const localizedFeelsLikeCelsius = localizeNumbers(feelsLikeCelsius.toString(), lang);
                const localizedTempFahrenheit = localizeNumbers(tempFahrenheit.toString(), lang);
                const localizedFeelsLikeFahrenheit = localizeNumbers(feelsLikeFahrenheit.toString(), lang);

                // Set humidity level
                const humidityLabel = translations[lang]?.humidityLevel || translations["en"].humidityLevel;
                document.getElementById("humidityLevel").textContent = `${humidityLabel} ${localizedHumidity}%`;

                // Event Listener for the Fahrenheit toggle
                const fahrenheitCheckbox = document.getElementById("fahrenheitCheckbox");
                const updateTemperatureDisplay = () => {
                    const tempElement = document.getElementById("temp");
                    const feelsLikeElement = document.getElementById("feelsLike");
                    const feelsLikeLabel = translations[lang]?.feelsLike || translations["en"].feelsLike;

                    if (fahrenheitCheckbox.checked) {
                        tempElement.textContent = localizedTempFahrenheit;
                        const tempUnitF = document.createElement("span");
                        tempUnitF.className = "tempUnit";
                        tempUnitF.textContent = "°F";
                        tempElement.appendChild(tempUnitF);

                        const feelsLikeFUnit = lang === 'cs' ? ' °F' : '°F';
                        feelsLikeElement.textContent = `${feelsLikeLabel} ${localizedFeelsLikeFahrenheit}${feelsLikeFUnit}`;
                    } else {
                        tempElement.textContent = localizedTempCelsius;
                        const tempUnitC = document.createElement("span");
                        tempUnitC.className = "tempUnit";
                        tempUnitC.textContent = "°C";
                        tempElement.appendChild(tempUnitC);

                        const feelsLikeCUnit = lang === 'cs' ? ' °C' : '°C';
                        feelsLikeElement.textContent = `${feelsLikeLabel} ${localizedFeelsLikeCelsius}${feelsLikeCUnit}`;
                    }
                };
                updateTemperatureDisplay();

                // Setting weather icon (Material Symbols ligature)
                const weatherIcon = document.getElementById("wIcon");
                let symbol = parsedData.current.condition.icon;
                // Old cached values were image URLs; fall back to a valid glyph.
                if (!symbol || /^https?:|^\.\//.test(symbol)) symbol = "cloudy";
                weatherIcon.textContent = symbol;

                // Define minimum width for the slider based on the language
                const humidityMinWidth = {
                    idn: "47%",
                    hu: "48%",
                    en: "42%", // Default for English and others
                };
                const slider = document.getElementById("slider");
                slider.style.minWidth = humidityMinWidth[lang] || humidityMinWidth["en"];

                // Set slider width based on humidity
                if (humidity > 40) {
                    slider.style.width = `calc(${humidity}% - 60px)`;
                }

                // Update location (localized to the interface language).
                setLocalizedLocation(parsedData.location, lang);
            }
        } catch (error) {
            console.error("Error fetching weather data:", error);
        }
    }

    // Function to fetch GPS-based location
    async function fetchGPSLocation() {
        try {
            const getLocationFromGPS = () => {
                return new Promise((resolve, reject) => {
                    navigator.geolocation.getCurrentPosition(
                        (position) => {
                            resolve({
                                latitude: position.coords.latitude,
                                longitude: position.coords.longitude,
                            });
                        },
                        (error) => reject(error),
                        { timeout: 4000 }
                    );
                });
            };

            const { latitude, longitude } = await getLocationFromGPS();
            return `${latitude},${longitude}`;
        } catch (error) {
            console.error("GPS Location retrieval failed: ", error);
        }
    }

    // Fetch location dynamically based on user preference
    await (async function initializeLocation() {
        try {
            if (useGPS) {
                try {
                    // Use GPS for dynamic location
                    currentUserLocation = await fetchGPSLocation();
                } catch {
                    // Silent failover
                }
            }

            if (!currentUserLocation) {
                // Fallback to IP-based location if no manual input
                const geoLocation = "https://ipinfo.io/json/";
                const locationData = await fetch(geoLocation);
                const parsedLocation = await locationData.json();
                ipCountry = parsedLocation.country; // used by the provider router
                currentUserLocation = parsedLocation.loc;
            }

            // Fetch weather data
            fetchWeather(currentUserLocation);
        } catch (error) {
            console.error("Failed to determine location:", error);
            currentUserLocation = "auto:ip";
            fetchWeather(currentUserLocation);
        }
    })();

    // Handle "Use GPS" button click
    useGPSButton.addEventListener("click", () => {
        // Set the flag to use GPS dynamically and remove manual location
        localStorage.setItem("useGPS", true);
        localStorage.removeItem("weatherLocation");
        location.reload();
    });

    // Handle manual location input
    saveLocButton.addEventListener("click", () => {
        const userLocation = userLocInput.value.trim();
        localStorage.setItem("weatherLocation", userLocation);
        localStorage.setItem("useGPS", false);
        userLocInput.value = "";
        location.reload();
    });
});
// ---------------------------end of weather stuff--------------------
