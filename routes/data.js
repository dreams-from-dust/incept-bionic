const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User'); 
const { summarizeTranscript } = require('../controllers/aiController');

// 1. CLEAR ALL HISTORY (Fixed for Embedded Array)
router.delete('/clear', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ msg: "User not found" });

        // Empty the array
        user.saveSummaries = []; 
        await user.save();
        
        res.json({ msg: "Neural Core wiped successfully" });
    } catch (err) {
        console.error("Clear Error:", err.message);
        res.status(500).json({ msg: "Server Error during wipe" });
    }
});

// 2. SUMMARIZE & SAVE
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

        const user = await User.findById(req.user.id);
        const newMemory = {
            title: title || `Note ${new Date().toLocaleTimeString()}`,
            content: realSummary, 
            transcript: transcript, // Adding transcript so it shows in history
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

// 3. GET HISTORY
router.get('/history', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('saveSummaries');
        if (!user) return res.status(404).json({ msg: "User not found" });
        
        // Return the array directly
        res.json(user.saveSummaries); 
    } catch (err) {
        console.error("Fetch Error:", err.message);
        res.status(500).json({ msg: "Failed to retrieve neural history." });
    }
}); 

// 4. DELETE SINGLE MEMORY
router.delete('/:id', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        // Filter out the memory with the matching ID
        user.saveSummaries = user.saveSummaries.filter(m => m._id.toString() !== req.params.id);
        await user.save();
        res.json({ msg: "Memory deleted" });
    } catch (err) {
        res.status(500).json({ msg: "Server Error" });
    }
});

module.exports = router;