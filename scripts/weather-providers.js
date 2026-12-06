/*
 * Material You NewTab
 * Copyright (c) 2023-2025 XengShi
 * Licensed under the GNU General Public License v3.0 (GPL-3.0)
 * You should have received a copy of the GNU General Public License along with this program.
 * If not, see <https://www.gnu.org/licenses/>.
 */

/* ------ Weather providers ------
 * Each provider fetches current conditions and returns a normalized object:
 * { location: {name, lat, lon}, condition: {text, code, icon},
 *   temp_c, temp_f, humidity, feelslike_c, feelslike_f }
 */

// WMO code -> text in the interface language (populated from locale weatherCodes).
function weatherCodeToText(code, lang) {
    const table = (typeof currentWeatherCodes !== "undefined" && currentWeatherCodes) || {};
    return table[lang]?.[code] || table["en"]?.[code] || "—";
}

function fahrenheitFromCelsius(c) {
    return Math.round(((c * 9) / 5 + 32) * 10) / 10;
}

// Map WMO weather codes to Material Symbols (Outlined) icon names.
const WMO_TO_MATERIAL_SYMBOL = {
    0: "sunny",                  // Clear sky
    1: "sunny",                  // Mainly clear
    2: "partly_cloudy_day",      // Partly cloudy
    3: "cloudy",                 // Overcast
    45: "foggy",                 // Fog
    48: "foggy",                 // Depositing rime fog
    51: "rainy",                 // Light drizzle
    53: "rainy",                 // Moderate drizzle
    55: "rainy",                 // Dense drizzle
    56: "weather_mix",            // Light freezing drizzle
    57: "weather_mix",            // Dense freezing drizzle
    61: "rainy",                 // Slight rain
    63: "rainy",                 // Moderate rain
    65: "rainy",                 // Heavy rain
    66: "weather_mix",            // Light freezing rain
    67: "weather_mix",            // Heavy freezing rain
    71: "weather_snowy",          // Slight snowfall
    73: "weather_snowy",          // Moderate snowfall
    75: "weather_snowy",          // Heavy snowfall
    77: "weather_snowy",          // Snow grains
    80: "rainy",                 // Slight rain showers
    81: "rainy",                 // Moderate rain showers
    82: "rainy",                 // Violent rain showers
    85: "weather_snowy",          // Slight snow showers
    86: "weather_snowy",          // Heavy snow showers
    95: "thunderstorm",          // Thunderstorm
    96: "weather_hail",           // Thunderstorm with slight hail
    97: "thunderstorm",          // Heavy thunderstorm
    99: "weather_hail",           // Thunderstorm with heavy hail
};

function weatherCodeToIcon(code) {
    return WMO_TO_MATERIAL_SYMBOL[Number(code)] || "cloudy";
}

// Provider: Open-Meteo (free, no key, accurate in China).
const openMeteoProvider = {
    id: "openmeteo",

    async fetchWeather(location, lang) {
        let lat, lon, name = location;

        // Accept "lat,lon" coordinates directly, otherwise geocode the place name.
        const coordMatch = String(location).trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
        if (coordMatch) {
            lat = parseFloat(coordMatch[1]);
            lon = parseFloat(coordMatch[2]);
            name = location;
        } else {
            // Try the interface language first, then Chinese (users often keep a
            // Chinese city name saved while switching the UI to English), then
            // English as a last resort. Language only affects the returned name;
            // coordinates are language-independent.
            const languages = [lang, "zh", "en"].filter((v, i, a) => a.indexOf(v) === i);
            let place = null;
            for (const geoLang of languages) {
                const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1&language=${geoLang}&format=json`;
                const geoResponse = await fetch(geoUrl);
                const geoData = await geoResponse.json();
                if (geoData.results?.[0]) { place = geoData.results[0]; break; }
            }
            if (!place) throw new Error(`Location not found: ${location}`);
            lat = place.latitude;
            lon = place.longitude;
            name = place.name;
        }

        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code&timezone=auto`;
        const response = await fetch(url);
        const data = await response.json();
        const current = data.current;
        if (!current || current.temperature_2m === undefined) {
            throw new Error(data.reason || "Open-Meteo returned no current weather");
        }

        const code = current.weather_code;
        const tempC = current.temperature_2m;
        const feelsC = current.apparent_temperature ?? tempC;
        return {
            location: { name, lat, lon },
            condition: { text: weatherCodeToText(code, lang), code, icon: weatherCodeToIcon(code) },
            temp_c: tempC,
            temp_f: fahrenheitFromCelsius(tempC),
            humidity: current.relative_humidity_2m ?? 0,
            feelslike_c: feelsC,
            feelslike_f: fahrenheitFromCelsius(feelsC),
        };
    },
};

// Map WeatherAPI condition codes to Material Symbols (Outlined) icon names.
const WEATHERAPI_TO_MATERIAL_SYMBOL = {
    1000: "sunny", 1003: "partly_cloudy_day", 1006: "cloudy", 1009: "cloudy",
    1030: "foggy", 1063: "rainy", 1066: "weather_snowy", 1069: "weather_snowy", 1071: "weather_mix",
    1087: "thunderstorm", 1114: "weather_snowy", 1117: "weather_snowy", 1134: "foggy", 1137: "foggy",
    1150: "rainy", 1153: "rainy", 1168: "rainy", 1171: "rainy", 1180: "rainy",
    1183: "rainy", 1186: "rainy", 1189: "rainy", 1192: "rainy", 1195: "rainy",
    1198: "rainy", 1201: "rainy", 1204: "weather_snowy", 1207: "weather_snowy", 1210: "weather_snowy",
    1213: "weather_snowy", 1216: "weather_snowy", 1219: "weather_snowy", 1222: "weather_snowy", 1225: "weather_snowy",
    1234: "weather_snowy", 1237: "weather_snowy", 1240: "rainy", 1243: "rainy", 1246: "rainy",
    1249: "rainy", 1252: "rainy", 1255: "weather_snowy", 1258: "weather_snowy", 1261: "weather_snowy",
    1264: "weather_snowy", 1273: "rainy", 1276: "rainy", 1279: "rainy", 1282: "rainy",
};

function weatherApiCodeToIcon(code) {
    return WEATHERAPI_TO_MATERIAL_SYMBOL[Number(code)] || "cloudy";
}

// Provider: WeatherAPI (existing behavior, needs a valid key).
const weatherApiProvider = {
    id: "weatherapi",

    async fetchWeather(location, lang, apiKey) {
        if (!apiKey) throw new Error("WeatherAPI requires an API key");
        const url = `https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${encodeURIComponent(location)}&aqi=no&lang=${lang}`;
        const response = await fetch(url);
        const data = await response.json();
        if (data.error) throw new Error(data.error.message || "WeatherAPI error");
        const conditionCode = data.current.condition.code;
        return {
            location: {
                name: data.location.name,
                lat: data.location.lat,
                lon: data.location.lon,
            },
            condition: {
                text: data.current.condition.text,
                code: conditionCode,
                icon: weatherApiCodeToIcon(conditionCode),
            },
            temp_c: data.current.temp_c,
            temp_f: data.current.temp_f,
            humidity: data.current.humidity,
            feelslike_c: data.current.feelslike_c,
            feelslike_f: data.current.feelslike_f,
        };
    },
};

const weatherProviders = {
    openmeteo: openMeteoProvider,
    weatherapi: weatherApiProvider,
};

const CHINA_TIMEZONES = [
    "Asia/Shanghai", "Asia/Chongqing", "Asia/Urumqi", "Asia/Hong_Kong", "Asia/Macau", "Asia/Taipei",
];

// Decide whether to prefer the China-friendly provider. Any single strong
// signal is enough; timezone is the most trustworthy (IP can be behind VPN).
function isChinaRegion(ipCountry, lang) {
    let timezone = "";
    try { timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { /* ignore */ }
    return CHINA_TIMEZONES.includes(timezone) || ipCountry === "CN" || lang === "zh";
}

// Fully automatic provider selection. Returns a provider id.
function pickProvider(context) {
    const { ipCountry, lang, hasApiKey } = context || {};
    if (isChinaRegion(ipCountry, lang)) return "openmeteo";
    if (hasApiKey) return "weatherapi";
    return "openmeteo"; // Built-in keys are mostly exhausted; keyless is safer.
}
