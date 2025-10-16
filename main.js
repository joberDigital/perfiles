import { ProfileRepository } from './modules/profile-repository.js'; // The client-side instance
import { initializeProfileDisplay } from './modules/profile-app-core.js'; 

// 🚨 CRITICAL: REPLACE THIS PLACEHOLDER with the Web App URL from Step 1 deployment.
const API_URL = VITE_APP_SCRIPT_URL; 

// This stores the array of raw profile data retrieved from the server.
let clientProfilesData = [];
let currentCardIndex = 0;

initializeProfileDisplay()
/**
 * Utility to update the status message on the UI.
 */
export function updateStatus(message, bgColor = 'bg-gray-100') {
    const statusEl = document.getElementById('status-message');
    const parentEl = statusEl.parentElement;
    statusEl.textContent = message;
    
    // Reset background colors
    parentEl.className = parentEl.className.replace(/bg-(red|green|yellow)-\d+/, '');
    parentEl.classList.add(bgColor);
    parentEl.classList.add('bg-gray-100');
}

/**
 * Renders the profile card at the current global index from clientProfilesData.
 */
export function renderProfileCard(cardIndex) {
    const container = document.getElementById("profile-cards-container");
    const indexDisplay = document.getElementById('index-display');
    container.innerHTML = ''; 

    if (clientProfilesData.length === 0) {
         container.innerHTML = '<p class="text-gray-500 text-center">No profiles found on server.</p>';
         indexDisplay.textContent = 'Index: N/A';
         return;
    }

    // Ensure index is within bounds
    if (cardIndex < 0 || cardIndex >= clientProfilesData.length) {
        currentCardIndex = 0;
        cardIndex = 0;
    }
    
    // 1. Read the raw data array
    const rawDataArray = clientProfilesData[cardIndex];
    // 2. Create a temporary client-side ProfileRepository instance for rendering
    const profile = new ProfileRepository(rawDataArray); 

    if (!profile) return; // Should not happen with valid data

    const styleMap = profile.getStyleMap();
    
    // 3. Create the main card container
    const cardDiv = createStyledElement('div', `max-w-sm mx-auto p-6 text-center rounded-xl shadow-2xl transition-all duration-300 ${styleMap.cardBg}`, '');

    // 4. Render and append components using the client-side instance
    const imageComponent = profile.renderComponent('image-container');
    if (imageComponent) cardDiv.appendChild(imageComponent);

    const titleComponent = profile.renderComponent('title-text');
    if (titleComponent) cardDiv.appendChild(titleComponent);

    const bodyComponent = profile.renderComponent('body-text');
    if (bodyComponent) cardDiv.appendChild(bodyComponent);

    const actionButton = profile.renderComponent('action-button');
    if (actionButton) cardDiv.appendChild(actionButton);
    
    // 5. Append card to DOM
    container.appendChild(cardDiv);

    // 6. Update UI state
    currentCardIndex = cardIndex;
    indexDisplay.textContent = `Index: ${currentCardIndex} (ID: ${profile.id}) / Total: ${clientProfilesData.length}`;
}

/**
 * Fetches all profiles from the Google Sheets App Script (using GET).
 */
async function fetchProfilesAndRender(renderIndex = 0) {
    updateStatus('Connecting to Google Sheet App Script...', 'bg-gray-200');
    try {
        // READ: Use GET request
        const response = await fetch(API_URL, { method: 'GET' });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const jsonResponse = await response.json(); 
        
        // The server returns data in the 'data' field of the JSON payload
        clientProfilesData = jsonResponse.data || []; 
        
        updateStatus(`Successfully loaded ${clientProfilesData.length} profiles from Google Sheet.`, 'bg-green-200');
        renderProfileCard(renderIndex);

    } catch (error) {
        console.error('Fetch failed:', error);
        updateStatus(`Failed to connect to App Script. Did you deploy it?`, 'bg-red-200');
    }
}


// --- CRUD Implementation Functions ---

/**
 * 1. OBTAINS DATA: Reads data from the HTML form.
 * 2. CALLS CREATE: Sends data to the App Script via POST with action: 'CREATE'.
 * 3. UPDATES VIEW: Re-fetches all data and renders the new card.
 */
export async function handleCreateNewProfile(formData) {
    updateStatus('Creating new profile via POST...', 'bg-yellow-200');

    // 1. Convert form data object into a simple object (ID is generated on the server)
    const postBody = { action: 'CREATE' };
    postBody.data = {};
    for (const [key, value] of formData.entries()) {
        if (key !== 'cardBgClasses' && key !== 'imageContainerClasses' && key !== 'titleClasses' && key !== 'bodyClasses' && key !== 'buttonClasses') {
            postBody.data[key] = value;
        } else {
            // Keep CSS classes as strings
            postBody.data[key] = value;
        }
    }


    try {
        // 2. Execute the CREATE operation via HTTP POST
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postBody)
        });

        if (!response.ok) throw new Error(`Server error! Status: ${response.status}`);

        const result = await response.json();
        
        if (!result.data || !result.success) throw new Error(`Server script failed: ${result.message}`);
        
        updateStatus(`Profile created successfully (ID: ${result.id}).`, 'bg-green-200');
        
        // 3. Re-fetch all data to get the new profile and then render the last one
        await fetchProfilesAndRender(clientProfilesData.length);

    } catch (error) {
        console.error("CREATE failed:", error);
        updateStatus(`CREATE failed. Details: ${error.message}`, 'bg-red-200');
    }
}

/**
 * 1. Gets the current profile ID.
 * 2. Calls the App Script via POST with action: 'DELETE'.
 * 3. Updates the view.
 */
export async function handleDeleteCurrentProfile() {
    if (clientProfilesData.length === 0) {
        updateStatus("Cannot delete: No cards available.", 'bg-yellow-200');
        return;
    }

    const profileToDelete = clientProfilesData[currentCardIndex];
    const profileIdToDelete = profileToDelete[0]; // ID is always the first element

    updateStatus(`Requesting delete for ID: ${profileIdToDelete}...`, 'bg-red-300');

    try {
        // 2. Execute the DELETE operation via HTTP POST
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'DELETE',
                id: profileIdToDelete
            })
        });

        if (!response.ok) throw new Error(`Server error! Status: ${response.status}`);
        
        const result = await response.json();
        if (!result.success) throw new Error(`Delete failed: ${result.message}`);

        // Determine the index to render next
        let nextIndexToRender = currentCardIndex;
        if (nextIndexToRender >= clientProfilesData.length - 1) {
            nextIndexToRender = Math.max(0, clientProfilesData.length - 2); 
        }
        
        updateStatus(`Successfully deleted profile ID: ${result.id}.`, 'bg-red-200');
        
        // 3. Re-fetch all data and render the next appropriate card
        await fetchProfilesAndRender(nextIndexToRender);

    } catch (error) {
        console.error("DELETE failed:", error);
        updateStatus(`DELETE failed. Details: ${error.message}`, 'bg-red-200');
    }
}


// --- Navigation Handlers ---

export function showNextCard() {
    let nextIndex = currentCardIndex + 1;
    if (nextIndex >= clientProfilesData.length) {
        nextIndex = 0; // Loop back to the start
    }
    renderProfileCard(nextIndex);
    updateStatus(`Showing profile at index ${nextIndex}.`, 'bg-gray-100');
}

export function showPreviousCard() {
    let prevIndex = currentCardIndex - 1;
    if (prevIndex < 0) {
        prevIndex = clientProfilesData.length - 1; // Loop to the end
    }
    renderProfileCard(prevIndex);
    updateStatus(`Showing profile at index ${prevIndex}.`, 'bg-gray-100');
}


// --- App Initialization and DOM Wiring ---

function createStyledElement(tag, classString, content = '') {
    const element = document.createElement(tag);
    if (classString) {
        element.className = classString;
    }
    if (content) {
        element.innerHTML = content;
    }
    return element;
}

window.onload = () => {
    // Wire up buttons (same as before)
    document.getElementById('create-modal-btn').onclick = () => document.getElementById('create-modal').classList.remove('hidden');
    document.getElementById('delete-btn').onclick = handleDeleteCurrentProfile;
    document.getElementById('prev-btn').onclick = showPreviousCard;
    document.getElementById('next-btn').onclick = showNextCard;
    document.getElementById('cancel-btn').onclick = () => document.getElementById('create-modal').classList.add('hidden');

    // Wire up the CREATE form submission
    document.getElementById('create-form').onsubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        await handleCreateNewProfile(formData);
        document.getElementById('create-modal').classList.add('hidden');
        e.target.reset(); // Clear the form
    };

    // Initial data fetch
    fetchProfilesAndRender();
};
