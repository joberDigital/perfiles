// --- CRITICAL CONFIGURATION ---
// 🚨 CRÍTICO: La URL ahora se lee desde la variable de entorno VITE_APP_SCRIPT_URL.
// ¡Asegúrate de que esta variable esté configurada en Vercel y tu .env!
const API_URL = import.meta.env.VITE_APP_SCRIPT_URL; 

// This stores the array of raw profile data retrieved from the server.
let clientProfilesData = [];
let currentCardIndex = 0;


// --- DOM UTILS (Moved to main.js for single file compatibility) ---

function getElementById(id) {
    return document.getElementById(id);
}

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


// --- PROFILE MODEL & REPOSITORY LOGIC (Combined) ---

const FIELD_MAP = [
    // [Index, PropertyName]
    [0, 'id'],         
    [1, 'title'],       
    [2, 'body'],          
    [3, 'imageUrl'],          
    [4, 'buttonText'],       
    [5, 'cardBgClasses'],      
    [6, 'imageContainerClasses'],      
    [7, 'titleClasses'],      
    [8, 'bodyClasses'],    
    [9, 'buttonClasses'],
];

const DOM_BUILDER_MAP = {
    'image-container': (profileInstance) => {
        const styleMap = profileInstance.getStyleMap();
        
        const imageContainer = createStyledElement('div', styleMap.imageContainer);
        
        const image = createStyledElement('img', 'w-full h-full object-cover', '');
        image.src = profileInstance.imageUrl;
        image.alt = profileInstance.title;

        imageContainer.appendChild(image);
        return imageContainer;
    },

    'title-text': (profileInstance) => {
        const styleMap = profileInstance.getStyleMap();
        return createStyledElement('h1', styleMap.title, profileInstance.title);
    },

    'body-text': (profileInstance) => {
        const styleMap = profileInstance.getStyleMap();
        const utils1 = createStyledElement('p', styleMap.body, profileInstance.body);
        utils1.onclick = (e) => {
            e.stopPropagation();
            console.log(`Action: ${profileInstance.body} for ${profileInstance.body}`);
        };
        return utils1
    },

    'action-button': (profileInstance) => {
        const styleMap = profileInstance.getStyleMap();
        
        const button = createStyledElement('button', styleMap.button, profileInstance.buttonText);
        
        button.onclick = (e) => {
             e.stopPropagation();
             console.log(`Action: ${profileInstance.buttonText} for ${profileInstance.title}`);
        };
        return button;
    },
};


class ProfileCardModel {
    constructor(dataArray) {
        if (!Array.isArray(dataArray) || dataArray.length !== FIELD_MAP.length) {
            throw new Error(`Profile data structure invalid: expected array of length ${FIELD_MAP.length}.`);
        }

        for (const [index, propertyName] of FIELD_MAP) {
            this[propertyName] = dataArray[index];
        }
    }

    getStyleMap() {
        return {
            cardBg: this.cardBgClasses,
            imageContainer: this.imageContainerClasses,
            title: this.titleClasses,
            body: this.bodyClasses,
            button: this.buttonClasses
        };
    }

    renderComponent(componentName) {
        if (!DOM_BUILDER_MAP[componentName]) {
            console.warn(`[DOM Builder] Component map '${componentName}' not found.`);
            return null;
        }
        // Pass the instance itself to the builder map function
        return DOM_BUILDER_MAP[componentName](this);
    }
}


// --- UI and Status Management ---

/**
 * Utility to update the status message on the UI.
 */
function updateStatus(message, bgColor = 'bg-gray-100') {
    const statusEl = getElementById('status-message');
    const parentEl = statusEl.parentElement;
    statusEl.textContent = message;
    
    // Reset background colors
    parentEl.className = parentEl.className.replace(/bg-(red|green|yellow)-\d+/g, ''); 
    parentEl.classList.add(bgColor);
    parentEl.classList.add('bg-gray-100');
}

/**
 * Renders the profile card at the current global index from clientProfilesData.
 */
function renderProfileCard(cardIndex) {
    const container = getElementById("profile-cards-container");
    const indexDisplay = getElementById('index-display');
    container.innerHTML = ''; 

    if (clientProfilesData.length === 0) {
         container.innerHTML = '<p class="text-gray-500 text-center">No profiles found on server.</p>';
         indexDisplay.textContent = 'Índice: N/A';
         return;
    }

    // Ensure index is within bounds
    if (cardIndex < 0 || cardIndex >= clientProfilesData.length) {
        currentCardIndex = 0;
        cardIndex = 0;
    }
    
    // 1. Read the raw data array
    const rawDataArray = clientProfilesData[cardIndex];
    
    // 2. Create a ProfileCardModel instance for rendering
    let profile;
    try {
        profile = new ProfileCardModel(rawDataArray); 
    } catch (e) {
        console.error("Error creating ProfileCardModel:", e.message, rawDataArray);
        container.innerHTML = '<p class="text-red-600 text-center">Error de datos: estructura de perfil inválida.</p>';
        return;
    }


    const styleMap = profile.getStyleMap();
    
    // 3. Create the main card container
    const cardDiv = createStyledElement('div', `max-w-sm mx-auto p-6 text-center rounded-xl shadow-2xl transition-all duration-300 ${styleMap.cardBg}`, '');

    // 4. Render and append components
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
    indexDisplay.textContent = `Índice: ${currentCardIndex + 1} (ID: ${profile.id}) / Total: ${clientProfilesData.length}`;
}

// --- CORE CRUD OPERATIONS ---

/**
 * R (Read): Fetches all profiles from the Google Sheets App Script (using GET).
 */
async function fetchProfilesAndRender(renderIndex = 0) {
    if (!API_URL || API_URL === 'undefined' || API_URL === "") {
        updateStatus('Error: API_URL no está configurada. Verifica tu archivo .env o la configuración de Vercel.', 'bg-red-400');
        return;
    }

    updateStatus('Conectando a Google Sheet App Script...', 'bg-gray-200');
    try {
        // READ: Use GET request
        const response = await fetch(API_URL, { method: 'GET' });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const jsonResponse = await response.json(); 
        
        // The server returns data in the 'data' field of the JSON payload
        clientProfilesData = jsonResponse.data || []; 
        
        updateStatus(`Carga exitosa: ${clientProfilesData.length} perfiles desde Google Sheet.`, 'bg-green-200');
        renderProfileCard(renderIndex);

    } catch (error) {
        console.error('Fetch failed:', error);
        updateStatus(`Fallo de conexión. ¿Está el App Script desplegado correctamente?`, 'bg-red-200');
    }
}


/**
 * C (Create): Handles form data submission and sends to the App Script.
 */
async function handleCreateNewProfile(formData) {
    updateStatus('Creando nuevo perfil vía POST...', 'bg-yellow-200');

    // 1. Convert form data into the required POST body structure (action and data payload)
    const postBody = { action: 'CREATE', data: {} };
    for (const [key, value] of formData.entries()) {
        // Exclude the submit button itself
        if (key !== 'submit') { 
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
        
        if (!result.success) throw new Error(`Server script failed: ${result.message}`);
        
        updateStatus(`Perfil creado exitosamente (ID: ${result.id}).`, 'bg-green-200');
        
        // 3. Re-fetch all data and render the new card (which will be the last one)
        // Pass a large index to ensure it lands on the new record
        await fetchProfilesAndRender(clientProfilesData.length); 

    } catch (error) {
        console.error("CREATE failed:", error);
        updateStatus(`Fallo al CREAR. Detalles: ${error.message}`, 'bg-red-200');
    }
}

/**
 * D (Delete): Deletes the currently displayed profile.
 */
async function handleDeleteCurrentProfile() {
    if (clientProfilesData.length === 0) {
        updateStatus("No se puede eliminar: No hay tarjetas disponibles.", 'bg-yellow-200');
        return;
    }

    const profileToDelete = clientProfilesData[currentCardIndex];
    const profileIdToDelete = profileToDelete[0]; // ID is always the first element (index 0)

    if (!profileIdToDelete) {
        updateStatus("Error: No se encontró ID válido para eliminar.", 'bg-red-400');
        return;
    }

    updateStatus(`Solicitando eliminación para ID: ${profileIdToDelete}...`, 'bg-red-300');

    try {
        // 1. Execute the DELETE operation via HTTP POST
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
        if (!result.success) throw new Error(`Fallo de eliminación: ${result.message}`);

        // 2. Determine the index to render after deletion
        let nextIndexToRender = currentCardIndex;
        if (nextIndexToRender >= clientProfilesData.length - 1) {
            // If the deleted item was the last one, render the new last one, or 0 if empty
            nextIndexToRender = Math.max(0, clientProfilesData.length - 2); 
        }
        
        updateStatus(`Perfil eliminado exitosamente (ID: ${result.id}).`, 'bg-red-200');
        
        // 3. Re-fetch all data and render the next appropriate card
        await fetchProfilesAndRender(nextIndexToRender);

    } catch (error) {
        console.error("DELETE failed:", error);
        updateStatus(`Fallo al ELIMINAR. Detalles: ${error.message}`, 'bg-red-200');
    }
}


// --- Navigation Handlers ---

function showNextCard() {
    let nextIndex = currentCardIndex + 1;
    if (nextIndex >= clientProfilesData.length) {
        nextIndex = 0; // Loop back to the start
    }
    renderProfileCard(nextIndex);
    updateStatus(`Mostrando perfil en índice ${nextIndex + 1}.`, 'bg-gray-100');
}

function showPreviousCard() {
    let prevIndex = currentCardIndex - 1;
    if (prevIndex < 0) {
        prevIndex = clientProfilesData.length - 1; // Loop to the end
    }
    renderProfileCard(prevIndex);
    updateStatus(`Mostrando perfil en índice ${prevIndex + 1}.`, 'bg-gray-100');
}


// --- App Initialization and DOM Wiring ---

window.onload = () => {
    // Wire up buttons 
    getElementById('create-modal-btn').onclick = () => getElementById('create-modal').classList.remove('hidden');
    getElementById('delete-btn').onclick = handleDeleteCurrentProfile;
    getElementById('prev-btn').onclick = showPreviousCard;
    getElementById('next-btn').onclick = showNextCard;
    getElementById('cancel-btn').onclick = () => getElementById('create-modal').classList.add('hidden');

    // Wire up the CREATE form submission
    getElementById('create-form').onsubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        await handleCreateNewProfile(formData);
        getElementById('create-modal').classList.add('hidden');
        e.target.reset(); // Clear the form
    };

    // Initial data fetch (R - Read)
    fetchProfilesAndRender();
};
