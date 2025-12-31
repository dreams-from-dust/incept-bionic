const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User'); 
const { summarizeTranscript } = require('../controllers/aiController');

router.post('/summarize', auth, async (req, res) => {
    try {
        const { transcript, title } = req.body;
        
        if (!transcript || transcript.trim() === "") {
            return res.status(400).json({ msg: "No neural data provided." });
        }

        const realSummary = await summarizeTranscript(transcript);

        if (realSummary === "QUOTA_EXCEEDED") {
            return res.status(429).json({ msg: "Neural Link Limit Reached. Please wait 60 seconds." });
        }

        if (!realSummary) {
            return res.status(500).json({ msg: "AI failed to generate a summary." });
        }

        const user = await User.findById(req.user.id);
        const newMemory = {
            title: title || `Note ${new Date().toLocaleTimeString()}`,
            content: realSummary, 
            date: new Date()
        };

        user.saveSummaries.unshift(newMemory); 
        await user.save();

        return res.json({ success: true, summary: realSummary });

    } catch (err) {
        console.error("Backend Error:", err.message);
        res.status(500).json({ msg: "Neural Link Sync failed." });
    }
});


// GET user history (This is what history.html needs!)
router.get('/history', auth, async (req, res) => {
    try {
        // Find the user by ID and only return the saveSummaries array
        const user = await User.findById(req.user.id).select('saveSummaries');
        
        if (!user) {
            return res.status(404).json({ msg: "User not found" });
        }

        res.json(user.saveSummaries); // Send the memories back to the frontend
    } catch (err) {
        console.error("Fetch Error:", err.message);
        res.status(500).json({ msg: "Failed to retrieve neural history." });
    }
}); 

// Add this to your routes/data.js
router.delete('/clear', authMiddleware, async (req, res) => {
    try {
        await Memory.deleteMany({ userId: req.user.id });
        res.json({ msg: "All memories deleted" });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

module.exports = router;