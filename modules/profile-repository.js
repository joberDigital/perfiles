// --- CLIENT-SIDE PROFILE REPOSITORY (MODEL) ---
// This file is now ONLY used client-side to hold the profile data structure 
// and logic for rendering. It does NOT manage the global store (the server does).

const UTILITY_PACKAGE = {
    // Utility function needed for DOM construction (mocked here, but imported in your original setup)
    createStyledElement: (tag, classString, content = '') => {
        const element = document.createElement(tag);
        if (classString) element.className = classString;
        if (content) element.innerHTML = content;
        return element;
    }
};

const FIELD_MAP = [
    [0, 'id'], [1, 'title'], [2, 'body'], [3, 'imageUrl'], [4, 'buttonText'],
    [5, 'cardBgClasses'], [6, 'imageContainerClasses'], [7, 'titleClasses'],
    [8, 'bodyClasses'], [9, 'buttonClasses'],
];

const DOM_BUILDER_MAP = {
    'image-container': (profileInstance) => {
        const utils = UTILITY_PACKAGE;
        const styleMap = profileInstance.getStyleMap();
        
        const imageContainer = utils.createStyledElement('div', styleMap.imageContainer);
        const image = utils.createStyledElement('img', 'w-full h-full object-cover', '');
        image.src = profileInstance.imageUrl;
        image.alt = profileInstance.title;

        imageContainer.appendChild(image);
        return imageContainer;
    },

    'title-text': (profileInstance) => {
        const utils = UTILITY_PACKAGE;
        const styleMap = profileInstance.getStyleMap();
        return utils.createStyledElement('h1', styleMap.title, profileInstance.title);
    },

    'body-text': (profileInstance) => {
        const utils = UTILITY_PACKAGE;
        const styleMap = profileInstance.getStyleMap();
        const utils1 = utils.createStyledElement('p', styleMap.body, profileInstance.body);
        
        utils1.onclick = (e) => {
            e.stopPropagation();
            // This event is now purely for local feedback
            console.log(`[Client Event] Clicked body for ID: ${profileInstance.id}`);
        };
        return utils1
    },
    
    'action-button': (profileInstance) => {
        const utils = UTILITY_PACKAGE;
        const styleMap = profileInstance.getStyleMap();
        
        const button = utils.createStyledElement('button', styleMap.button, profileInstance.buttonText);
        
        button.onclick = (e) => {
            e.stopPropagation();
            console.log(`[Client Event] Clicked action button for ID: ${profileInstance.id}`);
        };
        return button;
    },
};


export class ProfileRepository {
    /**
     * Constructs a Profile object from a raw data array.
     * @param {Array<any>} dataArray 
     */
    constructor(dataArray) {
        if (!Array.isArray(dataArray) || dataArray.length !== FIELD_MAP.length) {
            console.error('Invalid profile data array passed to client model.', dataArray);
            // Throwing an error here is safer, but returning allows the app to continue trying
            return; 
        }

        for (const [index, propertyName] of FIELD_MAP) {
            this[propertyName] = dataArray[index];
        }
    }

    /**
     * Renders a specific component of the profile card.
     * @param {string} componentName 
     * @returns {HTMLElement|null}
     */
    renderComponent(componentName) {
        if (!DOM_BUILDER_MAP[componentName]) {
            console.warn(`[DOM Builder] Component map '${componentName}' not found.`);
            return null;
        }
        // Pass the profile instance itself to the builder map
        return DOM_BUILDER_MAP[componentName](this);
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

}
