// This data file is now used by the Node.js server to initialize its memory.
module.exports = {
    cards: [
        // DATA ARRAY STRUCTURE (10 fields - required for CREATE/STORAGE)
        // [id, title, body, imageUrl, buttonText, cardBgClasses, imageContainerClasses, titleClasses, bodyClasses, buttonClasses]
        { data: [
            'p-101', 
            'The Innovator', 
            'Dedicated to building scalable and sustainable open-source solutions.', 
            'https://placehold.co/400x300/10b981/ffffff?text=Profile+1', 
            'View Portfolio', 
            'bg-green-100 border-green-400 border-2', 
            'h-48 overflow-hidden rounded-t-lg', 
            'text-2xl font-semibold text-green-700 mt-4', 
            'text-gray-600 my-2', 
            'control-button bg-green-500 hover:bg-green-600 text-white rounded-full py-2 px-6 mt-4'
        ]},
        { data: [
            'p-102', 
            'Creative Strategist', 
            'Focused on blending aesthetic design with effective marketing goals.', 
            'https://placehold.co/400x300/3b82f6/ffffff?text=Profile+2', 
            'Connect Now', 
            'bg-blue-100 border-blue-400 border-2', 
            'h-48 overflow-hidden rounded-t-lg', 
            'text-2xl font-semibold text-blue-700 mt-4', 
            'text-gray-600 my-2', 
            'control-button bg-blue-500 hover:bg-blue-600 text-white rounded-full py-2 px-6 mt-4'
        ]},
    ]
};
