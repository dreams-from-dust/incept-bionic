// 1. Global variables to track the hardware state
let currentFacingMode = "environment";
let track = null;
let activeStream = null;
let visionInterval = null;
let isListening = false;
let activeRecognition = null;

const DEV_MODE = false; 

/**
 * 2. INITIALIZATION LOGIC
 */
function initDashboard() {
    console.log("Neural Link: Dashboard Initialized.");
    const name = localStorage.getItem('userName') || "User";
    const greeting = document.getElementById('userGreeting');
    if (greeting) {
        greeting.innerText = `Welcome, ${name.split(' ')[0]}`;
    }
}

// Fixed vibration logic: Robust for Android/Chrome
function triggerBionicVibration(pattern = 150) {
    if ("vibrate" in navigator) {
        try {
            navigator.vibrate(pattern);
        } catch (e) {
            console.log("Vibration blocked by hardware.");
        }
    }
}

/**
 * 3. VISION MODULE
 */
async function loadVisionModule() {
    const display = document.getElementById('displayArea');
    // Mobile Check: Only show Flip, Flash, and Zoom on Mobile Devices
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    display.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; position: relative;">
            <video id="webcam" autoplay muted playsinline style="width: 100%; max-width: 500px; border-radius: 15px; border: 2px solid #00d2ff;"></video>
            
            ${isMobile ? `
            <div style="display: flex; gap: 10px; margin-top: 15px;">
                <button onclick="switchCamera()" class="btn-primary" style="padding: 12px 20px;">
                    <i class="fas fa-sync"></i> Flip Camera
                </button>
                <button onclick="toggleTorch()" id="torchBtn" class="btn-primary" style="padding: 12px 20px;">
                    <i class="fas fa-lightbulb"></i> Flash
                </button>
            </div>
            
            <div style="width: 85%; max-width: 400px; margin-top: 20px;">
                <label style="color: #00d2ff; font-size: 0.8rem; letter-spacing: 1px;">ZOOM MAGNIFICATION</label>
                <input type="range" id="zoomRange" min="1" max="3" step="0.1" value="1" style="width: 100%; accent-color: #00d2ff; margin-top: 10px;">
            </div>
            ` : ''}

            <div id="visionLogs" style="margin-top: 20px; color: #00d2ff; font-weight: bold; font-family: 'Orbitron', sans-serif;">AI LENS: CALIBRATING...</div>
        </div>`;

    await startCamera(currentFacingMode);
}

async function startCamera(mode) {
    if (activeStream) {
        activeStream.getTracks().forEach(t => t.stop());
    }

    try {
        activeStream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: mode } 
        });
        
        const videoElement = document.getElementById('webcam');
        if (videoElement) {
            videoElement.srcObject = activeStream;
        }
        track = activeStream.getVideoTracks()[0];

        // Zoom setup
        const zoomRange = document.getElementById('zoomRange');
        if (zoomRange) {
            zoomRange.oninput = (e) => {
                if (track && track.getCapabilities().zoom) {
                    track.applyConstraints({ advanced: [{ zoom: parseFloat(e.target.value) }] });
                }
            };
        }

        // --- OBJECT DETECTION CORE ---
        if (typeof cocoSsd !== 'undefined') {
            const model = await cocoSsd.load();
            if (visionInterval) clearInterval(visionInterval);
            
            visionInterval = setInterval(async () => {
                if (activeStream && activeStream.active && videoElement) {
                    const predictions = await model.detect(videoElement);
                    if (predictions.length > 0) {
                        const item = predictions[0].class;
                        const logText = `DETECTED: ${item.toUpperCase()}`;
                        document.getElementById('visionLogs').innerText = logText;

                        // FIXED VIBRATION: Happens every time an object is identified
                        triggerBionicVibration([150, 50, 150]); 

                        saveToHistory(logText, `Neural Link identified a ${item} in physical space.`);
                        
                        window.speechSynthesis.cancel();
                        const utterance = new SpeechSynthesisUtterance("I see " + item);
                        utterance.rate = 0.9; // Bionic tone
                        window.speechSynthesis.speak(utterance);
                    }
                }
            }, 4000);
        }
    } catch (e) {
        console.error("Camera Error:", e);
        const area = document.getElementById('displayArea');
        if (area) area.innerHTML = "<p style='color: #ff4444;'>Camera Access Error.</p>";
    }
}

async function switchCamera() {
    currentFacingMode = (currentFacingMode === "user") ? "environment" : "user";
    await startCamera(currentFacingMode);
}

async function toggleTorch() {
    if (track && track.getCapabilities().torch) {
        const currentTorch = track.getSettings().torch;
        await track.applyConstraints({ advanced: [{ torch: !currentTorch }] });
    } else {
        alert("Torch is unavailable on this device.");
    }
}

async function saveAndSummarize() {
    const logs = document.getElementById('audioLogs');
    const transcript = logs.innerText;
    const summarizeBtn = document.getElementById('summarizeBtn');

    if (!transcript || transcript.trim() === "" || transcript.includes("Waiting")) {
        alert("No data captured.");
        return;
    }

    summarizeBtn.disabled = true;

    if (DEV_MODE) {
        summarizeBtn.innerHTML = '<i class="fas fa-microchip fa-spin"></i> DEV SYNC...';
        setTimeout(() => {
            const wordCount = transcript.split(' ').length;
            const mockSummary = `• [DEV MODE] Captured ${wordCount} words.<br>• Local buffer sync successful.`;
            renderSummaryUI(mockSummary);
            saveToHistory(transcript, mockSummary); // This will now push to MongoDB
            triggerBionicVibration(80);
        }, 1000);
        return;
    }

    summarizeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> API SYNCING...';

    try {
        const response = await fetch('/api/data/summarize', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ transcript: transcript })
        });

        const data = await response.json();
        if (response.ok && data.summary) {
            const formattedSummary = data.summary.replace(/\*/g, '<br>• ');
            renderSummaryUI(formattedSummary);
            saveToHistory(transcript, formattedSummary); 
            triggerBionicVibration(200);
        } else {
            summarizeBtn.disabled = false;
            summarizeBtn.innerHTML = '<i class="fas fa-magic"></i> Retry Sync';
        }
    } catch (err) {
        summarizeBtn.disabled = false;
        summarizeBtn.innerHTML = '<i class="fas fa-magic"></i> Retry Sync';
    }
}

function renderSummaryUI(summaryHtml) {
    const logs = document.getElementById('audioLogs');
    const summarizeBtn = document.getElementById('summarizeBtn');
    const originalTranscript = logs.innerText;

    logs.innerHTML = `
        <div style="background: rgba(0,210,255,0.1); padding: 15px; border-radius: 10px; border-left: 3px solid #00d2ff;">
            <div style="color: #00d2ff; font-size: 0.7rem; margin-bottom: 5px;">RAW_INPUT</div>
            <div style="color: #888; font-family: monospace; font-size: 0.8rem; margin-bottom: 15px;">"${originalTranscript}"</div>
            <h3 style="color: #00d2ff; font-size: 0.9rem;"><i class="fas fa-microchip"></i> NEURAL SUMMARY</h3>
            <div style="color: #fff; line-height: 1.6;">${summaryHtml}</div>
        </div>
    `;

    summarizeBtn.innerHTML = '<i class="fas fa-history"></i> Access Memories';
    summarizeBtn.className = "btn-secondary";
    summarizeBtn.onclick = () => window.location.href = 'history.html';
    summarizeBtn.disabled = false;
}

/**
 * FIXED SAVE LOGIC:
 * This sends data to MongoDB (Local or Atlas) AND saves locally.
 */
async function saveToHistory(rawText, summary) {
    // 1. Save to Local Storage (Immediate feedback)
    const history = JSON.parse(localStorage.getItem('bionicHistory') || '[]');
    const newEntry = {
        timestamp: new Date().toISOString(),
        type: rawText.includes("DETECTED:") ? "Vision" : "Audio",
        content: rawText,
        summary: summary
    };
    history.unshift(newEntry);
    localStorage.setItem('bionicHistory', JSON.stringify(history));

    // 2. Save to MongoDB (Local/Atlas via your API)
    try {
        await fetch('/api/data/history', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({
                title: rawText.includes("DETECTED") ? "Vision Memory" : "Audio Memory",
                content: summary
            })
        });
        console.log("Database Sync: Success");
    } catch (e) {
        console.error("Database Sync: Failed", e);
    }
}

function activateFeature(feature) {
    stopAllSensors();
    const display = document.getElementById('displayArea');
    display.innerHTML = "<p style='color:#00d2ff'>Initializing...</p>";
    if (feature === 'audio') loadAudioModule();
    else if (feature === 'vision') loadVisionModule();
}

function loadAudioModule() {
    const display = document.getElementById('displayArea');
    display.innerHTML = `<div id="audioLogs" style="background: rgba(0,0,0,0.3); padding: 20px; border-radius: 10px; min-height: 100px; color: #00d2ff;">Waiting for audio link...</div>`;
    document.getElementById('actionBtn').style.display = "block";
    document.getElementById('actionBtn').innerHTML = '<i class="fas fa-microphone"></i> Start Voice Link';
}

function toggleListening() {
    if (!isListening) startSpeechRecognition();
    else stopSpeechRecognition();
}

function startSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return alert("Browser does not support Speech API.");
    activeRecognition = new SpeechRecognition();
    activeRecognition.continuous = true;
    activeRecognition.interimResults = true;
    activeRecognition.onstart = () => {
        isListening = true;
        document.getElementById('actionBtn').innerHTML = '<i class="fas fa-stop"></i> Stop Link';
        document.getElementById('actionBtn').style.backgroundColor = "#ff4444";
        triggerBionicVibration(50);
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
    document.getElementById('actionBtn').innerHTML = '<i class="fas fa-microphone"></i> Start Voice Link';
}

function stopAllSensors() {
    if (activeRecognition) { activeRecognition.stop(); activeRecognition = null; isListening = false; }
    if (activeStream) { activeStream.getTracks().forEach(t => t.stop()); activeStream = null; }
    if (visionInterval) { clearInterval(visionInterval); visionInterval = null; }
    window.speechSynthesis.cancel();
    document.getElementById('actionBtn').style.display = "none";
    document.getElementById('summarizeBtn').style.display = "none";
}

function toggleSidebar() {
    const nav = document.getElementById('sideNav');
    nav.classList.toggle('active');
    triggerBionicVibration(40);
}

function logout() {
    localStorage.clear();
    window.location.href = 'index.html';
}

(function protectRoute() {
    const token = localStorage.getItem('token');
    if (!token) { window.location.href = 'index.html'; }
})();

window.addEventListener('beforeunload', () => { window.speechSynthesis.cancel(); });

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('SW Active'))
            .catch(err => console.error('SW Failed', err));
    });
}