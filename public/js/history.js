/** 1. SECURITY & INITIALIZATION **/
(function protectRoute() {
    if (!localStorage.getItem('token')) { 
        window.location.href = 'index.html'; 
    }
})();

if (window.speechSynthesis) { 
    window.speechSynthesis.cancel(); 
}

/** 2. DATA LOADING LOGIC (Hybrid: Cloud + Local) **/
async function loadHistory() {
    const list = document.getElementById('historyList');
    if (!list) return;

    list.innerHTML = `
        <div style="text-align:center; padding: 40px; color: #00d2ff;">
            <i class="fas fa-sync fa-spin fa-2x"></i>
            <p style="margin-top: 15px; font-family: monospace; letter-spacing: 1px;">SYNCING NEURAL CORE...</p>
        </div>`;

    let cloudData = [];
    let localData = JSON.parse(localStorage.getItem('incept_memories') || "[]");

    // Attempt to fetch from MongoDB Atlas
    try {
        const response = await fetch('/api/data/history', {
            headers: { 
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json' 
            }
        });
        if (response.ok) {
            cloudData = await response.json();
        }
    } catch (error) {
        console.warn("Cloud sync unavailable. Accessing local backup.");
    }

    // --- SMART MERGE LOGIC ---
    // Combine cloud and local data, avoiding duplicates using _id
    const combinedData = [...cloudData];
    
    localData.forEach(localItem => {
        // Only add local item if it's not already in the cloud list
        const isDuplicate = combinedData.some(cloudItem => cloudItem._id === localItem._id);
        if (!isDuplicate) {
            combinedData.push(localItem);
        }
    });

    // Sort by timestamp (most recent first)
    combinedData.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    setTimeout(() => {
        list.innerHTML = "";
        
        if (combinedData.length === 0) {
            list.innerHTML = "<p style='color:#888; text-align:center; padding: 20px;'>No memories found in the Neural Core.</p>";
            return;
        }
        
        combinedData.forEach((item, i) => {
            const summaryKeywords = item.content || "";
            const fullTranscript = item.transcript || "No transcript available.";
            
            const card = document.createElement('div');
            card.className = "glass-panel history-card";
            card.style.marginBottom = "15px";
            
            card.innerHTML = `
                <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                    <strong style="color: #00d2ff; font-size: 0.9rem;">
                        <i class="fas fa-microchip"></i> ${item.title || "Memory Entry"}
                    </strong>
                    <button class="btn-danger" onclick="deleteMemory('${item._id}')" 
                            style="width: 35px; height: 35px; border-radius: 5px; display: flex; align-items: center; justify-content: center;">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
                <div style="color: #555; font-size: 0.7rem; margin-top: -10px; margin-bottom: 10px;">TIMESTAMP: ${item.timestamp || 'N/A'}</div>
                
                <div style="color: #00d2ff; font-size: 0.75rem; margin-bottom: 5px; font-weight: bold;">ANALYSIS:</div>
                <div style="color: #fff; font-size: 0.85rem; line-height: 1.4; margin-bottom: 15px; padding-left: 10px; border-left: 2px solid #00d2ff;">
                    ${summaryKeywords}
                </div>

                <div style="color: #00d2ff; font-size: 0.75rem; margin-bottom: 5px; font-weight: bold;">FULL TRANSCRIPT:</div>
                <div class="summary-text" id="text-${i}" style="color: #ccc; font-size: 0.9rem; line-height: 1.5; background: rgba(0,0,0,0.2); padding: 10px; border-radius: 5px;">
                    ${fullTranscript}
                </div>

                <button class="btn-primary" id="read-btn-${i}" onclick="readAloud(${i})" style="width: 100%; height: 40px; margin-top: 15px; font-weight: bold;">
                    <i class="fas fa-volume-up"></i> Read Transcript
                </button>`;
            
            list.appendChild(card);
        });
        
        applyHistoryHoverEffects();
    }, 400);
}

/** 3. UI EFFECTS **/
function applyHistoryHoverEffects() {
    const btns = document.querySelectorAll('.btn-primary, .btn-danger');
    btns.forEach(btn => {
        btn.onmouseover = () => { btn.style.transform = "scale(1.03)"; btn.style.filter = "brightness(1.2)"; };
        btn.onmouseout = () => { btn.style.transform = "scale(1)"; btn.style.filter = "brightness(1)"; };
    });
}

/** 4. ACTIONS (Cloud + Local Delete) **/
async function deleteMemory(id) {
    if (!confirm("Permanently delete this memory?")) return;

    // 1. Delete from LocalStorage
    let localData = JSON.parse(localStorage.getItem('incept_memories') || "[]");
    localData = localData.filter(item => item._id !== id);
    localStorage.setItem('incept_memories', JSON.stringify(localData));

    // 2. Delete from MongoDB Atlas
    try {
        await fetch(`/api/data/history/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
    } catch (e) {
        console.warn("Cloud deletion failed. Local record removed.");
    }

    loadHistory();
}

/** THE FIX: ENHANCED ROMAN URDU PRONUNCIATION **/
function readAloud(i) {
    const btn = document.getElementById(`read-btn-${i}`);
    const text = document.getElementById(`text-${i}`)?.innerText;
    if (!text) return;

    if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        btn.innerHTML = '<i class="fas fa-volume-up"></i> Read Transcript';
        btn.style.background = "";
    } else {
        const utterance = new SpeechSynthesisUtterance(text);
        
        const hasUrduScript = /[\u0600-\u06FF]/.test(text);
        const romanUrduKeywords = /\b(maine|logon|ko|aksar|kahate|hue|suna|hai|unhen|kaisa|kar|raha)\b/i;

        if (hasUrduScript) {
            utterance.lang = 'ur-PK';
            utterance.rate = 0.8;
        } else if (romanUrduKeywords.test(text)) {
            utterance.lang = 'en-IN'; 
            utterance.rate = 0.75; 
            utterance.pitch = 0.9; 
        } else {
            utterance.lang = 'en-US';
            utterance.rate = 1.0;
        }

        const voices = window.speechSynthesis.getVoices();
        const regionalVoice = voices.find(v => v.lang.includes('IN') || v.lang.includes('PK'));
        if (regionalVoice) { utterance.voice = regionalVoice; }

        utterance.onstart = () => {
            btn.innerHTML = '<i class="fas fa-stop"></i> Stop Reading';
            btn.style.background = "#ff4444";
        };
        utterance.onend = () => {
            btn.innerHTML = '<i class="fas fa-volume-up"></i> Read Transcript';
            btn.style.background = "";
        };
        
        window.speechSynthesis.speak(utterance);
    }
}

document.addEventListener('DOMContentLoaded', loadHistory);