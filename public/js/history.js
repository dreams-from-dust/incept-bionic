/** 1. SECURITY **/
(function protectRoute() {
    if (!localStorage.getItem('token')) { window.location.href = 'index.html'; }
})();

if (window.speechSynthesis) { window.speechSynthesis.cancel(); }

/** 2. THE SYNC & LOAD LOGIC **/
async function loadHistory() {
    const list = document.getElementById('historyList');
    if (!list) return;

    // Show loading state
    list.innerHTML = `
        <div style="text-align:center; padding: 40px; color: #00d2ff;">
            <i class="fas fa-sync fa-spin fa-2x"></i>
            <p style="margin-top: 15px; font-family: monospace;">SYNCING WITH ATLAS...</p>
        </div>`;

    let localData = JSON.parse(localStorage.getItem('incept_memories') || "[]");

    try {
        // 1. Force a fetch from Atlas
        const response = await fetch('/api/data/history', {
            headers: { 
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json' 
            }
        });

        if (response.ok) {
            const cloudData = await response.json();
            
            // 2. If Atlas has data, OVERWRITE local storage on this device (the phone)
            if (cloudData && cloudData.length > 0) {
                localStorage.setItem('incept_memories', JSON.stringify(cloudData));
                localData = cloudData; // Use the fresh data from the cloud
                console.log("Phone synchronized with Atlas cloud.");
            }
        }
    } catch (error) {
        console.warn("Cloud sync failed. Showing local backup only.");
    }

    // 3. Render the data
    setTimeout(() => {
        list.innerHTML = "";
        
        if (localData.length === 0) {
            list.innerHTML = "<p style='color:#888; text-align:center; padding: 20px;'>No memories found. Try recording something on your PC first.</p>";
            return;
        }

        // Sort: Newest first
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
                    <button class="btn-danger" onclick="deleteMemory('${item._id}')" style="width: 30px; height: 30px; border-radius: 5px;">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
                <div style="color: #555; font-size: 0.7rem; margin-bottom: 10px;">TIMESTAMP: ${item.timestamp || 'N/A'}</div>
                <div style="color: #fff; font-size: 0.85rem; line-height: 1.4; margin-bottom: 10px; padding-left: 10px; border-left: 2px solid #00d2ff;">
                    ${item.content || ""}
                </div>
                <div id="text-${i}" style="color: #ccc; font-size: 0.8rem; background: rgba(0,0,0,0.2); padding: 8px; border-radius: 5px;">
                    ${item.transcript || ""}
                </div>
                <button class="btn-primary" onclick="readAloud(${i})" style="width: 100%; margin-top: 10px; height: 35px; font-size: 0.8rem;">
                    <i class="fas fa-volume-up"></i> Read
                </button>`;
            
            list.appendChild(card);
        });
        applyHistoryHoverEffects();
    }, 500);
}

/** 3. UI & HELPERS **/
function applyHistoryHoverEffects() {
    const btns = document.querySelectorAll('.btn-primary, .btn-danger');
    btns.forEach(btn => {
        btn.onmouseover = () => { btn.style.transform = "scale(1.02)"; };
        btn.onmouseout = () => { btn.style.transform = "scale(1)"; };
    });
}

async function deleteMemory(id) {
    if (!confirm("Delete from Neural Core?")) return;
    
    // Remove locally
    let localData = JSON.parse(localStorage.getItem('incept_memories') || "[]");
    localData = localData.filter(item => item._id !== id);
    localStorage.setItem('incept_memories', JSON.stringify(localData));

    // Remove from Atlas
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
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
}

document.addEventListener('DOMContentLoaded', loadHistory);