// 1. Global variables to track the hardware state
let currentFacingMode = "environment";
let track = null;
let activeStream = null;
let visionInterval = null;
let isListening = false;
let activeRecognition = null;

const DEV_MODE = true;

/**
 * 2. INITIALIZATION LOGIC
 * These run first to ensure no "ReferenceErrors" occur
 */
function initDashboard() {
    console.log("Neural Link: Dashboard Initialized.");
    const name = localStorage.getItem('userName') || "User";
    const greeting = document.getElementById('userGreeting');
    if (greeting) {
        greeting.innerText = `Welcome, ${name.split(' ')[0]}`;
    }
}

function triggerVibration(ms = 50) {
    if ("vibrate" in navigator) {
        navigator.vibrate(ms);
    }
}

/**
 * 3. VISION MODULE
 */
async function loadVisionModule() {
    const display = document.getElementById('displayArea');

    // TRIPLE-CHECK FOR MOBILE/HAPTICS:
    // 1. Browser must support vibration
    // 2. UserAgent must be mobile
    // 3. Must be a "coarse" pointer (finger/touch), not a "fine" pointer (mouse)
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
    // THE ULTIMATE FILTER: 
    // Only true if it's NOT a Mac/Windows/Linux machine AND has vibration
    const isDesktop = /Windows|Macintosh|Linux/i.test(navigator.userAgent);
    const canVibrate = ("vibrate" in navigator) && !isDesktop;
    display.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; position: relative;">
            <video id="webcam" autoplay muted playsinline style="width: 100%; max-width: 500px; border-radius: 15px; border: 2px solid #00d2ff;"></video>
            
            ${canVibrate ? `
<div class="haptic-pulse-wrapper" style="margin-top: 15px; display: flex; align-items: center; gap: 12px; background: rgba(0,210,255,0.05); padding: 8px 15px; border-radius: 50px; border: 1px solid rgba(0,210,255,0.3);">
    <span style="color: #00d2ff; font-size: 0.8rem; font-weight: bold; letter-spacing: 1px;">HAPTIC PULSE</span>
    <label class="switch">
        <input type="checkbox" id="hapticToggle">
        <span class="slider round"></span>
    </label>
</div>
` : ''}

            <div style="display: flex; gap: 10px; margin-top: 15px;">
                <button onclick="switchCamera()" class="btn-primary" style="padding: 8px 15px;">
                    <i class="fas fa-sync"></i> Flip Camera
                </button>
                <button onclick="toggleTorch()" id="torchBtn" class="btn-primary" style="padding: 8px 15px;">
                    <i class="fas fa-lightbulb"></i> Flash
                </button>
            </div>
            
            <div style="width: 80%; max-width: 400px; margin-top: 15px;">
                <label style="color: #00d2ff; font-size: 0.8rem;">Zoom Control</label>
                <input type="range" id="zoomRange" min="1" max="3" step="0.1" value="1" style="width: 100%; accent-color: #00d2ff;">
            </div>

            <div id="visionLogs" style="margin-top: 15px; color: #00d2ff; font-weight: bold;">Initializing AI Lens...</div>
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
                    track.applyConstraints({ advanced: [{ zoom: e.target.value }] });
                }
            };
        }

        // Object Detection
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

                        // Check Haptic Toggle
                        const hapticBtn = document.getElementById('hapticToggle');
                        if (hapticBtn && hapticBtn.checked && "vibrate" in navigator) {
                            navigator.vibrate([200, 100, 200]);
                        }

                        saveToHistory(logText, `Neural Link identified a ${item} in physical space.`);
                        window.speechSynthesis.cancel();
                        window.speechSynthesis.speak(new SpeechSynthesisUtterance("I see " + item));
                    }
                }
            }, 4000);
        }
    } catch (e) {
        console.error("Camera Error:", e);
        const area = document.getElementById('displayArea');
        if (area) area.innerHTML = "<p style='color: #ff4444;'>Camera access denied or unsupported.</p>";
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
        alert("Torch/Flash is not supported on this device/browser.");
    }
}

/**
 * 4. AUDIO & AI SUMMARY MODULE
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

    if (DEV_MODE) {
        summarizeBtn.innerHTML = '<i class="fas fa-microchip fa-spin"></i> DEV SYNC...';
        setTimeout(() => {
            const wordCount = transcript.split(' ').length;
            const mockSummary = `• [DEV MODE ACTIVE] Processed ${wordCount} words.<br>• Data packets captured locally.<br>• System stability: 100%.`;
            renderSummaryUI(mockSummary);
            saveToHistory(transcript, mockSummary);
            triggerVibration([100, 50, 100]);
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
            triggerVibration([200, 100, 200]);
        } else {
            summarizeBtn.disabled = false;
            summarizeBtn.innerHTML = '<i class="fas fa-magic"></i> Retry Sync';
            alert("Sync Failed: " + (data.msg || "Unknown Error"));
        }
    } catch (err) {
        alert("Link Interrupted: " + err.message);
        summarizeBtn.disabled = false;
        summarizeBtn.innerHTML = '<i class="fas fa-magic"></i> Retry Sync';
    }
}

function renderSummaryUI(summaryHtml) {
    const logs = document.getElementById('audioLogs');
    const summarizeBtn = document.getElementById('summarizeBtn');
    const originalTranscript = logs.innerText;

    logs.style.height = "auto";
    logs.innerHTML = `
        <div class="raw-transcript-label">> RAW_TRANSCRIPT</div>
        <div style="color: #888; margin-bottom: 15px; font-family: monospace; font-size: 0.8rem; padding: 0 5px;">"${originalTranscript}"</div>
        <div class="summary-container">
            <h3><i class="fas fa-microchip"></i> NEURAL SUMMARY</h3>
            <div class="summary-text">${summaryHtml}</div>
        </div>
    `;

    summarizeBtn.innerHTML = '<i class="fas fa-history"></i> Access Memory Bank';
    summarizeBtn.className = "btn-secondary btn-ai";
    summarizeBtn.onclick = () => window.location.href = 'history.html';
    summarizeBtn.disabled = false;
}

/**
 * 5. CORE SYSTEM UTILITIES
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
}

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
    const btn = document.getElementById('actionBtn');
    if (btn) {
        btn.style.backgroundColor = "";
        btn.innerHTML = '<i class="fas fa-play"></i> Start Listening';
    }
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
    triggerVibration(40);
}

function logout() {
    localStorage.clear();
    window.location.href = 'index.html';
}

// Route Protection
(function protectRoute() {
    const token = localStorage.getItem('token');
    if (!token) { window.location.href = 'index.html'; }
})();

// Cleanup on exit
window.addEventListener('beforeunload', () => { window.speechSynthesis.cancel(); });

// Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('SW Active'))
            .catch(err => console.error('SW Failed', err));
    });
}