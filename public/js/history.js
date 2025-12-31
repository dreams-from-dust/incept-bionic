(function protectRoute() {
    if (!localStorage.getItem('token')) { window.location.href = 'index.html'; }
})();

if (window.speechSynthesis) { window.speechSynthesis.cancel(); }

async function loadHistory() {
    const list = document.getElementById('historyList');
    if (!list) return;

    list.innerHTML = `
        <div style="text-align:center; padding: 40px; color: #00d2ff;">
            <i class="fas fa-sync fa-spin fa-2x"></i>
            <p style="margin-top: 15px; font-family: monospace;">SYNCING NEURAL CORE...</p>
        </div>`;

    let localData = JSON.parse(localStorage.getItem('incept_memories') || "[]");

    try {
        const response = await fetch('/api/data/history', {
            headers: { 
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json' 
            }
        });

        if (response.ok) {
            const cloudData = await response.json();
            if (cloudData && cloudData.length > 0) {
                localStorage.setItem('incept_memories', JSON.stringify(cloudData));
                localData = cloudData;
            }
        }
    } catch (error) {
        console.warn("Using offline backup.");
    }

    setTimeout(() => {
        list.innerHTML = "";
        if (localData.length === 0) {
            list.innerHTML = "<p style='color:#888; text-align:center; padding: 20px;'>Neural Core Empty.</p>";
            return;
        }

        localData.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        localData.forEach((item, i) => {
            const card = document.createElement('div');
            card.className = "glass-panel history-card";
            card.style.marginBottom = "15px";
            card.innerHTML = `
                <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                    <strong style="color: #00d2ff; font-size: 0.9rem;">
                        <i class="fas fa-microchip"></i> ${item.title || "Memory Entry"}
                    </strong>
                    <button class="btn-danger" onclick="deleteMemory('${item._id}')" style="width: 30px; height: 30px; border-radius: 5px; border:none; color:white;">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
                <div style="color: #555; font-size: 0.7rem; margin-bottom: 10px;">${item.timestamp || ''}</div>
                <div style="color: #fff; font-size: 0.85rem; line-height: 1.4; margin-bottom: 10px;">
                    ${item.content || ""}
                </div>
                <div id="text-${i}" style="color: #ccc; font-size: 0.8rem; background: rgba(0,0,0,0.2); padding: 8px; border-radius: 5px;">
                    ${item.transcript || ""}
                </div>
                <button class="btn-primary" onclick="readAloud(${i})" style="width: 100%; margin-top: 10px; height: 35px; border:none; color:white; border-radius:5px;">
                    <i class="fas fa-volume-up"></i> Read Memory
                </button>`;
            list.appendChild(card);
        });
    }, 500);
}

// THIS IS THE NEW FIX FOR YOUR BUTTON
async function clearAllHistory() {
    if (!confirm("Wipe ALL memories from storage? This cannot be undone.")) return;

    // 1. Wipe Local Device Immediately
    localStorage.removeItem('incept_memories');

    // 2. Wipe Atlas Cloud
    try {
        const response = await fetch('/api/data/history/clear', {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });

        if (response.ok) {
            alert("Neural Core Wiped Successfully.");
        } else {
            console.error("Cloud wipe failed, check server routes.");
        }
    } catch (e) {
        console.error("Network error during wipe:", e);
    }

    // 3. Refresh UI
    loadHistory();
}

async function deleteMemory(id) {
    if (!confirm("Delete this memory?")) return;
    let localData = JSON.parse(localStorage.getItem('incept_memories') || "[]");
    localData = localData.filter(item => item._id !== id);
    localStorage.setItem('incept_memories', JSON.stringify(localData));

    try {
        await fetch(`/api/data/history/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
    } catch (e) {}
    loadHistory();
}

function readAloud(i) {
    const text = document.getElementById(`text-${i}`)?.innerText;
    if (!text) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

document.addEventListener('DOMContentLoaded', loadHistory);