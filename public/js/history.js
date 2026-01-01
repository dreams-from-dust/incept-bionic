(function protectRoute() {
    if (!localStorage.getItem('token')) { window.location.href = 'index.html'; }
})();

if (window.speechSynthesis) { window.speechSynthesis.cancel(); }

async function deleteMemory(id) {
    if (!confirm("Delete this memory?")) return;
    
    // 1. UI FEEDBACK: Get local data and filter out the selected memory
    const localData = JSON.parse(localStorage.getItem('incept_memories') || "[]");
    const updatedData = localData.filter(item => {
        const memoryId = item._id || item.timestamp;
        return memoryId !== id;
    });
    
    // 2. PERMANENT REMOVAL FROM STORAGE
    localStorage.setItem('incept_memories', JSON.stringify(updatedData));

    // 3. CLOUD SYNC: Ensure deletion propagates to other devices
    try {
        await fetch(`/api/data/history/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
    } catch(err) { console.log("Cloud delete pending sync."); }
    
    // 4. REFRESH UI
    loadHistory(); 
}

async function loadHistory() {
    const list = document.getElementById('historyList');
    if (!list) return;

    list.innerHTML = `<div style="text-align:center; padding: 40px; color: #00d2ff;"><i class="fas fa-sync fa-spin fa-2x"></i></div>`;

    // SYNC: Pull latest cloud data first for cross-device updates
    try {
        const response = await fetch('/api/data/history', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (response.ok) {
            const atlasData = await response.json();
            localStorage.setItem('incept_memories', JSON.stringify(atlasData));
        }
    } catch (e) { console.log("Offline mode."); }

    let localData = JSON.parse(localStorage.getItem('incept_memories') || "[]");

    setTimeout(() => {
        list.innerHTML = "";
        if (localData.length === 0) {
            list.innerHTML = "<p style='color:#888; text-align:center;'>Neural Core Empty.</p>";
            return;
        }

        // Ensure proper sorting by timestamp
        localData.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        localData.forEach((item, i) => {
            const card = document.createElement('div');
            card.className = "glass-panel history-card";
            card.style.marginBottom = "15px";
            
            // Generate a consistent ID for deletion
            const memoryId = item._id || item.timestamp;
            
            const timeDisplay = new Date(item.timestamp).toLocaleString();

            card.innerHTML = `
                <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                    <strong style="color: #00d2ff; font-size: 0.9rem;"><i class="fas fa-microchip"></i> ${item.title || "Memory Entry"}</strong>
                    <button class="btn-danger" onclick="deleteMemory('${memoryId}')" style="width: 30px; height: 30px; border-radius: 5px; border:none; color:white; cursor:pointer;">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
                <div style="color: #00d2ff; font-size: 0.7rem; margin-bottom: 10px; font-family: monospace;">${timeDisplay}</div>
                <div style="color: #fff; font-size: 0.85rem; line-height: 1.4; margin-bottom: 10px;">${item.content || ""}</div>
                <div id="text-${i}" style="color: #ccc; font-size: 0.8rem; background: rgba(0,0,0,0.2); padding: 8px; border-radius: 5px;">${item.transcript || ""}</div>
                <button class="btn-primary" onclick="readAloud(${i})" style="width: 100%; margin-top: 10px; height: 35px; border:none; color:white; border-radius:5px; cursor:pointer;">
                    <i class="fas fa-volume-up"></i> Read Memory
                </button>`;
            list.appendChild(card);
        });
    }, 500);
}

async function clearAllHistory() {
    if (!confirm("Wipe ALL memories from storage? This cannot be undone.")) return;

    // Permanent Wipe
    localStorage.setItem('incept_memories', JSON.stringify([]));
    try {
        await fetch('/api/data/history', {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
    } catch(err) { console.log("Wipe failed."); }

    loadHistory();
}

function readAloud(i) {
    const text = document.getElementById(`text-${i}`)?.innerText;
    if (!text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    
    utterance.lang = 'hi-IN';
    utterance.rate = 0.9
    utterance.pitch = 1.1;
    
    window.speechSynthesis.speak(utterance);
}

document.addEventListener('DOMContentLoaded', loadHistory);