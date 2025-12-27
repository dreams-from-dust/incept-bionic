// Add this to the very top of dashboard.js and history.js
(function protectRoute() {
    const token = localStorage.getItem('token');
    if (!token) {
        // No token found? Redirect to login
        window.location.href = 'index.html'; 
    }
})();

window.speechSynthesis.cancel(); // Stop any pending speech immediately on load

// Stop voice when the user closes the tab or refreshes
window.addEventListener('beforeunload', () => {
    window.speechSynthesis.cancel();
});

// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('Incept Bionic: Service Worker registered with scope:', registration.scope);
            })
            .catch(error => {
                console.error('Incept Bionic: Service Worker registration failed:', error);
            });
    });
} 

// --- CONFIGURATION ---
// CHANGED: Set to false for Vercel deployment
const DEV_MODE = false; 

let activeRecognition = null;
let activeStream = null;
let visionInterval = null;
let isListening = false;

/**
 * Initializes the dashboard and checks for device features
 */
function initDashboard() {
    const name = localStorage.getItem('userName');
    if (name) {
        document.getElementById('userName').innerText = name.trim();
        const userGreeting = document.getElementById('userGreeting');
        if (userGreeting) {
            userGreeting.innerText = `Welcome, ${name.split(' ')[0]}`;
        }
    }
    checkDeviceFeatures();
}

function stopAllSensors() {
    if (activeRecognition) { activeRecognition.stop(); activeRecognition = null; isListening = false; }
    if (activeStream) { activeStream.getTracks().forEach(t => t.stop()); activeStream = null; }
    if (visionInterval) { clearInterval(visionInterval); visionInterval = null; }
    window.speechSynthesis.cancel();
    document.getElementById('actionBtn').style.display = "none";
    document.getElementById('summarizeBtn').style.display = "none";
}

/**
 * Mobile-Only Haptic Pulse Logic
 */
function checkDeviceFeatures() {
    const hapticBtn = document.getElementById('hapticPulseBtn');
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

    if (hapticBtn) {
        if (isMobile && "vibrate" in navigator) {
            hapticBtn.style.display = "block";
        } else {
            hapticBtn.style.display = "none";
        }
    }
}

/**
 * Universal History Saver for Vision and Audio (Local Backup)
 */
function saveToHistory(rawText, summary) {
    const history = JSON.parse(localStorage.getItem('bionicHistory') || '[]');
    const newEntry = {
        timestamp: new Date().toISOString(),
        type: rawText.includes("DETECTED:") ? "Vision" : "Audio",
        content: rawText,
        summary: summary
    };

    history.unshift(newEntry);
    localStorage.setItem('bionicHistory', JSON.stringify(history));
    console.log("System: Entry archived in local Memory Bank.");
}

function renderSummaryUI(summaryHtml) {
    const logs = document.getElementById('audioLogs');
    const summarizeBtn = document.getElementById('summarizeBtn');

    const originalTranscript = logs.innerText;

    logs.style.height = "auto";
    logs.style.maxHeight = "none";
    logs.style.overflow = "visible";

    logs.innerHTML = `
        <div class="raw-transcript-label">> RAW_TRANSCRIPT</div>
        <div style="color: #888; margin-bottom: 15px; font-family: monospace; font-size: 0.8rem; padding: 0 5px;">
            "${originalTranscript}"
        </div>
        <div class="summary-container">
            <h3><i class="fas fa-microchip"></i> NEURAL SUMMARY</h3>
            <div class="summary-text">
                ${summaryHtml}
            </div>
        </div>
    `;

    summarizeBtn.innerHTML = '<i class="fas fa-history"></i> Access Memory Bank';
    summarizeBtn.className = "btn-secondary btn-ai";
    summarizeBtn.style.display = "flex";
    summarizeBtn.disabled = false;
    summarizeBtn.onclick = () => window.location.href = 'history.html';
}

/*
 AI SYNC LOGIC: Handles Dev Mode vs Production API
 */
async function saveAndSummarize() {
    const logs = document.getElementById('audioLogs');
    const transcript = logs.innerText;
    const summarizeBtn = document.getElementById('summarizeBtn');

    if (!transcript || transcript.trim() === "" || transcript.includes("Waiting")) {
        alert("Neural Link Error: No data to summarize.");
        return;
    }

    summarizeBtn.disabled = true;

    // --- DEV MODE PATHWAY ---
    if (DEV_MODE) {
        summarizeBtn.innerHTML = '<i class="fas fa-microchip fa-spin"></i> DEV SYNC...';
        setTimeout(() => {
            const wordCount = transcript.split(' ').length;
            const mockSummary = `• [DEV MODE ACTIVE] Processed ${wordCount} words.<br>• Data packets captured locally.<br>• System stability: 100%.`;
            renderSummaryUI(mockSummary);
            saveToHistory(transcript, mockSummary);
            if ("vibrate" in navigator) navigator.vibrate([100, 50, 100]);
        }, 1000);
        return;
    }

    // --- PRODUCTION API PATHWAY ---
    summarizeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> API SYNCING...';

    try {
        // CHANGED: Use relative path for Vercel deployment
        const response = await fetch('/api/data/summarize', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                // CHANGED: Using Standard Authorization header
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({
                transcript: transcript,
                title: "Bionic Note: " + new Date().toLocaleTimeString()
            })
        });

        if (response.status === 429) {
            summarizeBtn.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Quota Full';
            summarizeBtn.disabled = false;
            const errorDiv = document.createElement('div');
            errorDiv.style.color = "#ff4444";
            errorDiv.style.marginTop = "10px";
            errorDiv.style.fontSize = "0.8rem";
            errorDiv.style.fontFamily = "monospace";
            errorDiv.innerHTML = `[SYSTEM ERROR]: API Quota Exceeded. Please wait 60s.`;
            logs.appendChild(errorDiv);
            return;
        }

        const data = await response.json();

        if (response.ok && data.summary) {
            const formattedSummary = data.summary.replace(/\*/g, '<br>• ');
            renderSummaryUI(formattedSummary);
            saveToHistory(transcript, formattedSummary); // Backup to local
            if ("vibrate" in navigator) navigator.vibrate([200, 100, 200]);
        } else {
            summarizeBtn.innerHTML = '<i class="fas fa-magic"></i> Retry Sync';
            summarizeBtn.disabled = false;
            alert("Sync Failed: " + (data.msg || "Unknown Error"));
        }
    } catch (err) {
        alert("Link Interrupted: " + err.message);
        summarizeBtn.disabled = false;
        summarizeBtn.innerHTML = '<i class="fas fa-magic"></i> Retry Sync';
    }
}

// ... Rest of the functions (loadVisionModule, activateFeature, etc.) remain the same ...

/*
  MODULE: VISION (Incept-Sight)
 */

async function loadVisionModule() {
    const display = document.getElementById('displayArea');
    display.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center;">
            <video id="webcam" autoplay muted playsinline style="width: 100%; max-width: 500px; border-radius: 15px; border: 2px solid #00d2ff;"></video>
            <div id="visionLogs" style="margin-top: 15px; color: #00d2ff; font-weight: bold;">Initializing AI Lens...</div>
        </div>`;

    try {
        activeStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        document.getElementById('webcam').srcObject = activeStream;
        if (typeof cocoSsd !== 'undefined') {
            const model = await cocoSsd.load();
            visionInterval = setInterval(async () => {
                if (activeStream) {
                    const predictions = await model.detect(document.getElementById('webcam'));
                    if (predictions.length > 0) {
                        const item = predictions[0].class;
                        const logText = `DETECTED: ${item.toUpperCase()}`;
                        document.getElementById('visionLogs').innerText = logText;
                        // Automatically save every detection to history
                        saveToHistory(logText, `Neural Link identified a ${item} in physical space.`);
                        window.speechSynthesis.cancel();
                        window.speechSynthesis.speak(new SpeechSynthesisUtterance("I see " + item));
                    }
                }
            }, 4000);
        }
    } catch (e) {
        display.innerHTML = "<p style='color: #ff4444;'>Camera access denied.</p>";
    }
}

// --- HELPER FUNCTIONS ---

function activateFeature(feature) {
    stopAllSensors();
    const display = document.getElementById('displayArea');
    display.innerHTML = "<p style='color:#00d2ff'>Initializing Neural Link...</p>";
    if (feature === 'audio') loadAudioModule();
    else if (feature === 'vision') loadVisionModule();
}

function loadAudioModule() {
    const display = document.getElementById('displayArea');
    display.innerHTML = `<p style="color:#00d2ff">PureVoice Active.</p><div id="audioLogs">Waiting to start...</div>`;
    document.getElementById('actionBtn').style.display = "block";
    document.getElementById('actionBtn').innerHTML = '<i class="fas fa-play"></i> Start Listening';
}

function toggleListening() {
    if (!isListening) startSpeechRecognition();
    else stopSpeechRecognition();
}

function startSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return alert("Speech recognition not supported.");
    activeRecognition = new SpeechRecognition();
    activeRecognition.continuous = true;
    activeRecognition.interimResults = true;
    activeRecognition.onstart = () => {
        isListening = true;
        document.getElementById('actionBtn').innerHTML = '<i class="fas fa-stop"></i> Stop Listening';
        document.getElementById('actionBtn').style.backgroundColor = "#ff4444";
    };
    activeRecognition.onresult = (event) => {
        const transcript = Array.from(event.results).map(r => r[0].transcript).join('');
        document.getElementById('audioLogs').innerText = transcript;
        if (transcript.length > 5) document.getElementById('summarizeBtn').style.display = "block";
    };
    activeRecognition.start();
}

function stopSpeechRecognition() {
    if (activeRecognition) { activeRecognition.stop(); isListening = false; }
    document.getElementById('actionBtn').style.backgroundColor = "";
    document.getElementById('actionBtn').innerHTML = '<i class="fas fa-play"></i> Start Listening';
}

function toggleSidebar() {
    const nav = document.getElementById('sideNav');
    nav.classList.toggle('active');
    if ("vibrate" in navigator) navigator.vibrate(40);
}

function logout() {
    localStorage.clear();
    window.location.href = 'index.html';
}