// --- CLIENT-SIDE DOM UTILS ---
// Used for creating elements, but its logic is now mocked inside profile-repository.js and main.js
// since they don't share a single UTILITY_PACKAGE object across modules easily in a vanilla setup.

// Keeping the file structure for completeness.

export function getElementById(id) {
    return document.getElementById(id);
}

export function createStyledElement(tag, classString, content = '') {
    const element = document.createElement(tag);
    if (classString) {
        element.className = classString;
    }
    if (content) {
        element.innerHTML = content;
    }
    return element;
}
