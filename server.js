require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose'); 
const cors = require('cors');
const path = require('path');

const app = express();

// 1. DATABASE CONNECTION SWITCH
const dbURI = process.env.MONGO_URI || "mongodb://localhost:27017/inceptDB";

mongoose.connect(dbURI)
    .then(() => console.log(`Connected to: ${process.env.MONGO_URI ? 'MongoDB Atlas (Cloud)' : 'Local MongoDB'}`))
    .catch(err => console.error("Database connection error:", err));

// 2. MIDDLEWARE
app.use(express.json());
app.use(cors());

// 3. STATIC FILES (CSS, JS, Images) - MUST BE ABOVE ROUTES
app.use(express.static(path.join(__dirname, 'public')));

// 4. API ROUTES
app.use('/api/auth', require('./routes/auth'));
app.use('/api/data', require('./routes/data'));

// 5. THE "NOT FOUND" & FRONTEND ROUTING
// Fixed route for auth.html
app.get('/auth.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'auth.html'));
});

// FIXED CATCH-ALL: Using (.*) instead of just * to prevent the PathError crash
app.get('/:any*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Incept Server active on port: ${PORT}`));