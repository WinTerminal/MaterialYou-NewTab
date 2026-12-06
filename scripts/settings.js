/*
 * Material You NewTab
 * Copyright (c) 2023-2025 XengShi
 * Licensed under the GNU General Public License v3.0 (GPL-3.0)
 * You should have received a copy of the GNU General Public License along with this program.
 * If not, see <https://www.gnu.org/licenses/>.
 */

document.addEventListener("DOMContentLoaded", () => {
        const shortcuts = document.getElementById("shortcuts-section");

        /* ------ Proxy ------ */

        /**
         * This function shows the proxy disclaimer.
         */
        function showProxyDisclaimer() {
            const message = translations[currentLanguage]?.ProxyDisclaimer || translations["en"].ProxyDisclaimer;

            return confirm(message);
        }

        /* ------ Event Listeners ------ */
        const searchIconContainer = document.querySelectorAll(".searchIcon");

        const showEngineContainer = () => {
            searchIconContainer[1].style.display = "none";
            searchIconContainer[0].style.display = "block";
            document.getElementById("search-with-container").style.visibility = "visible";
        }

        const hideEngineContainer = () => {
            searchIconContainer[0].style.display = "none";
            searchIconContainer[1].style.display = "block";
            document.getElementById("search-with-container").style.visibility = "hidden";
        }

        const initShortCutSwitch = (element) => {
            if (element.checked) {
                hideEngineContainer();
                localStorage.setItem("showShortcutSwitch", true)
            } else {
                showEngineContainer();
                localStorage.setItem("showShortcutSwitch", false)
            }
        }

        // ---------- Code for Hiding Search Icon And Search With Options for Search switch shortcut --------
        const shortcutSwitchElement = document.getElementById("shortcut_switchcheckbox");
        shortcutSwitchElement.addEventListener("change", (e) => {
            initShortCutSwitch(e.target);
        })

        // Intialize shortcut switch
        if (localStorage.getItem("showShortcutSwitch")) {
            const isShortCutSwitchEnabled = localStorage.getItem("showShortcutSwitch").toString() === "true";
            document.getElementById("shortcut_switchcheckbox").checked = isShortCutSwitchEnabled;

            if (isShortCutSwitchEnabled) {
                hideEngineContainer();
            } else if (!isShortCutSwitchEnabled) {
                showEngineContainer()
            }
        } else {
            localStorage.setItem("showShortcutSwitch", false);
        }

        initShortCutSwitch(shortcutSwitchElement);

        // Add change event listeners for the checkboxes
        shortcutsCheckbox.addEventListener("change", function () {
            saveCheckboxState("shortcutsCheckboxState", shortcutsCheckbox);
            if (shortcutsCheckbox.checked) {
                shortcuts.style.display = "flex";
                saveDisplayStatus("shortcutsDisplayStatus", "flex");
                shortcutEditField.classList.remove("inactive");
                saveActiveStatus("shortcutEditField", "active");
                adaptiveIconField.classList.remove("inactive");
                saveActiveStatus("adaptiveIconField", "active");
            } else {
                shortcuts.style.display = "none";
                saveDisplayStatus("shortcutsDisplayStatus", "none");
                shortcutEditField.classList.add("inactive");
                saveActiveStatus("shortcutEditField", "inactive");
                adaptiveIconField.classList.add("inactive");
                saveActiveStatus("adaptiveIconField", "inactive");
            }
        });

        searchsuggestionscheckbox.addEventListener("change", function () {
            saveCheckboxState("searchsuggestionscheckboxState", searchsuggestionscheckbox);
            if (searchsuggestionscheckbox.checked) {
                proxybypassField.classList.remove("inactive");
                saveActiveStatus("proxybypassField", "active");
            } else {
                proxybypassField.classList.add("inactive");
                saveActiveStatus("proxybypassField", "inactive");
                useproxyCheckbox.checked = false;
                saveCheckboxState("useproxyCheckboxState", useproxyCheckbox);
                proxyinputField.classList.add("inactive");
                saveActiveStatus("proxyinputField", "inactive");
            }
        });

        useproxyCheckbox.addEventListener("change", function () {
            if (useproxyCheckbox.checked) {
                // Show the disclaimer and check the user's choice
                const userConfirmed = showProxyDisclaimer();
                if (userConfirmed) {
                    // Only enable the proxy if the user confirmed
                    saveCheckboxState("useproxyCheckboxState", useproxyCheckbox);
                    proxyinputField.classList.remove("inactive");
                    saveActiveStatus("proxyinputField", "active");
                } else {
                    // Revert the checkbox state if the user did not confirm
                    useproxyCheckbox.checked = false;
                }
            } else {
                // If the checkbox is unchecked, disable the proxy
                saveCheckboxState("useproxyCheckboxState", useproxyCheckbox);
                proxyinputField.classList.add("inactive");
                saveActiveStatus("proxyinputField", "inactive");
            }
        });

        // Load checkbox state
        loadCheckboxState("adaptiveIconToggle", adaptiveIconToggle);
        // Apply CSS based on initial state
        document.head.appendChild(iconStyle);
        iconStyle.textContent = adaptiveIconToggle.checked ? ADAPTIVE_ICON_CSS : "";

        // Add event listener for checkbox
        adaptiveIconToggle.addEventListener("change", function () {
            saveCheckboxState("adaptiveIconToggle", adaptiveIconToggle);
            if (adaptiveIconToggle.checked) {
                iconStyle.textContent = ADAPTIVE_ICON_CSS;
            } else {
                iconStyle.textContent = "";
            }
        });
    
        enableDarkModeCheckbox.addEventListener("change", function () {
            saveCheckboxState("enableDarkModeCheckboxState", enableDarkModeCheckbox);
        });

        hideWeatherCheckbox.addEventListener("change", function () {
            saveCheckboxState("hideWeatherCheckboxState", hideWeatherCheckbox);
        });

        fahrenheitCheckbox.addEventListener("change", function () {
            saveCheckboxState("fahrenheitCheckboxState", fahrenheitCheckbox);
        });

        newShortcutButton.addEventListener("click", () => newShortcut());

        resetShortcutsButton.addEventListener("click", () => resetShortcuts());


        /* ------ Page Transitions & Animations ------ */

        // When clicked, open new page by sliding it in from the right.
        shortcutEditButton.onclick = () => {
            setTimeout(() => {
                shortcutEditPage.style.display = "block"
            });
            requestAnimationFrame(() => {
                overviewPage.style.transform = "translateX(-120%)"
                overviewPage.style.opacity = "0"
            });
            setTimeout(() => {
                requestAnimationFrame(() => {
                    shortcutEditPage.style.transform = "translateX(0)"
                    shortcutEditPage.style.opacity = "1"
                });
            }, 50);
            setTimeout(() => {
                overviewPage.style.display = "none";
            }, 650);
        }

        // Close page by sliding it away to the right.
        backButton.onclick = () => {
            setTimeout(() => {
                overviewPage.style.display = "block"
            });
            requestAnimationFrame(() => {
                shortcutEditPage.style.transform = "translateX(120%)";
                shortcutEditPage.style.opacity = "0";
            });
            setTimeout(() => {
                requestAnimationFrame(() => {
                    overviewPage.style.transform = "translateX(0)";
                    overviewPage.style.opacity = "1";
                });
            }, 50);
            setTimeout(() => {
                shortcutEditPage.style.display = "none";
            }, 650);
        }

        // Rotate reset button when clicked
        const resetButton = document.getElementById("resetButton");
        resetButton.addEventListener("click", () => {
            resetButton.querySelector("svg").classList.toggle("rotateResetButton");
        });

        /* ------ Loading ------ */

        // Load and apply the saved checkbox states and display statuses
        loadCheckboxState("shortcutsCheckboxState", shortcutsCheckbox);
        loadActiveStatus("shortcutEditField", shortcutEditField);
        loadActiveStatus("adaptiveIconField", adaptiveIconField);
        loadCheckboxState("searchsuggestionscheckboxState", searchsuggestionscheckbox);
        loadCheckboxState("useproxyCheckboxState", useproxyCheckbox);
        loadActiveStatus("proxyinputField", proxyinputField);
        loadActiveStatus("proxybypassField", proxybypassField);
        loadCheckboxState("hideWeatherCheckboxState", hideWeatherCheckbox);
        loadDisplayStatus("shortcutsDisplayStatus", shortcuts);
        loadCheckboxState("fahrenheitCheckboxState", fahrenheitCheckbox);
        loadCheckboxState("enableDarkModeCheckboxState", enableDarkModeCheckbox);
        loadShortcuts();
});
