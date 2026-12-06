/*
 * Material You NewTab
 * Copyright (c) 2023-2025 XengShi
 * Licensed under the GNU General Public License v3.0 (GPL-3.0)
 * You should have received a copy of the GNU General Public License along with this program.
 * If not, see <https://www.gnu.org/licenses/>.
 */

const isChrome = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor);
const isFirefox = typeof browser !== "undefined";
// const isFirefox = navigator.userAgent.toLowerCase().indexOf("firefox") > -1;
const isEdge = /Edg/.test(navigator.userAgent);
const isBrave = navigator.brave && navigator.brave.isBrave; // Detect Brave
const isDesktop = !/Android|iPhone|iPad|iPod/.test(navigator.userAgent); // Check if the device is not mobile

let proxyurl;
