// Set Loading Screen Color before Everything Loads
document.documentElement.style.setProperty('--Loading-Screen-Color',localStorage.getItem('LoadingScreenColor') || "#bbd6fd");

// Resolve the initial language before any script reads it. On first run, or when
// the user picked "Auto" in the language selector, follow the browser language.
(function initializeLanguage() {
    if (localStorage.getItem('selectedLanguage') && localStorage.getItem('languageAuto') !== 'true') return;

    // Primary tags of the 21 locales shipped in locales/
    const supported = ['en','az','bn','zh','cs','fr','hi','hu','idn','it','ja','ko','mr','np','pt','ru','sl','es','tr','uz','vi'];
    const aliases = { id: 'idn', ne: 'np' }; // Indonesian, Nepali

    const preferences = (navigator.languages && navigator.languages.length)
        ? navigator.languages
        : [navigator.language].filter(Boolean);

    let detected = 'en';
    for (const preference of preferences) {
        const primary = String(preference).toLowerCase().split('-')[0];
        const code = aliases[primary] || primary;
        if (supported.includes(code)) { detected = code; break; }
    }

    localStorage.setItem('languageAuto', 'true');
    localStorage.setItem('selectedLanguage', detected);
})();
