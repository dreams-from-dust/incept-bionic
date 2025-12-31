require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose'); 
const cors = require('cors');
const path = require('path');

const app = express();

// --- QUOTA SAFETY LOGIC ---
let globalQuotaCooldown = false;
app.use((req, res, next) => {
    if (req.path === '/api/data/summarize' && globalQuotaCooldown) {
        return res.status(429).json({ msg: "Neural Link is cooling down. Please wait 60s." });
    }
    next();
});
// --------------------------

const dbURI = process.env.MONGO_URI || "mongodb://localhost:27017/inceptDB";

mongoose.connect(dbURI)
    .then(() => console.log(`Connected to: ${process.env.MONGO_URI ? 'MongoDB Atlas' : 'Local MongoDB'}`))
    .catch(err => console.error("Database connection error:", err));

app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/data', require('./routes/data'));

// Route for summarizing logic to handle cooldown (placed before standard routes)
app.post('/api/data/summarize/status', (req, res) => {
    if (req.body.errorType === 'QUOTA_EXCEEDED') {
        globalQuotaCooldown = true;
        console.log("API QUOTA REACHED. Cooling down system for 60s...");
        setTimeout(() => { globalQuotaCooldown = false; }, 60000);
    }
    res.sendStatus(200);
});

app.get('/auth.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'auth.html'));
});

app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`Incept Server active`);
        console.log(`Local Link: http://localhost:${PORT}`);
    });
}

module.exports = app;