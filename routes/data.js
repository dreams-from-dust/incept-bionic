const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User'); 
const { summarizeTranscript } = require('../controllers/aiController');

// 1. CLEAR ALL HISTORY (MUST BE ABOVE /:id)
router.delete('/history/clear', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ msg: "User not found" });

        user.saveSummaries = []; 
        await user.save();
        res.json({ msg: "Neural Core wiped successfully" });
    } catch (err) {
        console.error("Clear Error:", err.message);
        res.status(500).json({ msg: "Server Error during wipe" });
    }
});

// 2. GET user history
router.get('/history', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('saveSummaries');
        if (!user) return res.status(404).json({ msg: "User not found" });
        res.json(user.saveSummaries); 
    } catch (err) {
        res.status(500).json({ msg: "Failed to retrieve neural history." });
    }
}); 

// 3. SUMMARIZE & SAVE
router.post('/summarize', auth, async (req, res) => {
    try {
        const { transcript, title } = req.body;
        if (!transcript) return res.status(400).json({ msg: "No neural data." });

        const realSummary = await summarizeTranscript(transcript);

        if (realSummary === "QUOTA_EXCEEDED") {
            return res.status(429).json({ msg: "Limit Reached. Wait 60s." });
        }

        const user = await User.findById(req.user.id);
        user.saveSummaries.unshift({
            title: title || `Note ${new Date().toLocaleTimeString()}`,
            content: realSummary || "Summary unavailable", 
            transcript: transcript, // Included for the 'Read' function
            date: new Date()
        }); 

        await user.save();
        return res.json({ success: true, summary: realSummary });
    } catch (err) {
        res.status(500).json({ msg: "Neural Link Sync failed." });
    }
});

// 4. DELETE SINGLE MEMORY
router.delete('/history/:id', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        user.saveSummaries = user.saveSummaries.filter(m => m._id.toString() !== req.params.id);
        await user.save();
        res.json({ msg: "Memory deleted" });
    } catch (err) {
        res.status(500).json({ msg: "Delete failed" });
    }
});

module.exports = router;