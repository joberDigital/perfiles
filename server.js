const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid'); // To generate unique IDs
const initialData = require('./data/profile-data.js'); // Initial data load

const app = express();
const PORT = 3000;

// Enable CORS for client-side access (running on a different port/host)
app.use(cors());
// Middleware to parse JSON body for POST/PUT requests
app.use(express.json());

// --- SERVER-SIDE Data Store ---
// We will use the initial data structure and modify it in memory
let profilesDataStore = initialData.cards.map(card => card.data);

const FIELD_MAP = [
    [0, 'id'], [1, 'title'], [2, 'body'], [3, 'imageUrl'], [4, 'buttonText'],
    [5, 'cardBgClasses'], [6, 'imageContainerClasses'], [7, 'titleClasses'],
    [8, 'bodyClasses'], [9, 'buttonClasses'],
];


// --- API Endpoints (CRUD) ---

// READ All Profiles (GET /api/profiles)
app.get('/api/profiles', (req, res) => {
    // Send the raw data store back to the client
    res.json(profilesDataStore);
});

// CREATE Profile (POST /api/profiles)
app.post('/api/profiles', (req, res) => {
    // The client sends the body data in req.body
    const clientData = req.body; 

    // 1. Validate incoming data (Must have 9 fields: all except ID)
    if (!clientData || Object.keys(clientData).length !== FIELD_MAP.length - 1) {
        return res.status(400).json({ error: 'Invalid data structure. Expected 9 fields.' });
    }

    // 2. Obtain Data and Construct the final Array
    // We use the FIELD_MAP to ensure order and generate the ID (uuid)
    const newId = uuidv4(); 
    const dataArray = [newId]; // Start with the generated ID

    // Append the 9 client-provided fields in the correct order
    for (let i = 1; i < FIELD_MAP.length; i++) {
        const propName = FIELD_MAP[i][1];
        dataArray.push(clientData[propName]);
    }

    // 3. Perform the Server-Side CREATE
    profilesDataStore.push(dataArray);

    console.log(`[CRUD] Created profile ID: ${newId}. Total: ${profilesDataStore.length}`);
    
    // 4. Respond with the newly created profile data
    res.status(201).json({ 
        message: 'Profile created successfully',
        data: dataArray,
        id: newId
    });
});

// DELETE Profile (DELETE /api/profiles/:id)
app.delete('/api/profiles/:id', (req, res) => {
    const profileIdToDelete = req.params.id;
    
    // Find the index of the profile with the matching ID (index 0 in the data array)
    const indexToDelete = profilesDataStore.findIndex(data => data[0] === profileIdToDelete);

    if (indexToDelete === -1) {
        return res.status(404).json({ error: 'Profile not found.' });
    }

    // Perform the Server-Side DELETE
    profilesDataStore.splice(indexToDelete, 1);

    console.log(`[CRUD] Deleted profile ID: ${profileIdToDelete}. Total remaining: ${profilesDataStore.length}`);
    res.json({ message: 'Profile deleted successfully', id: profileIdToDelete });
});


// Start the server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`API endpoints: http://localhost:${PORT}/api/profiles`);
});
