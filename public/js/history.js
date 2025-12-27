// Add this to the very top of dashboard.js and history.js
(function protectRoute() {
    const token = localStorage.getItem('token');
    if (!token) {
        // No token found? Redirect to login
        window.location.href = 'index.html'; 
    }
})();

window.speechSynthesis.cancel(); 

window.addEventListener('beforeunload', () => {
    window.speechSynthesis.cancel();
});

async function loadHistory() {
    const list = document.getElementById('historyList');
    if (!list) return;
    list.innerHTML = "<p style='color:#00d2ff'>Accessing Bionic Memories...</p>";

    try {
        // FIXED: Removed localhost and used relative path
        const res = await fetch('/api/auth/me', {
            headers: { 
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json'
            }
        });
        
        const data = await res.json();

        if (res.ok && data.saveSummaries) {
            list.innerHTML = "";
            
            data.saveSummaries.forEach((item, i) => {
                const content = item.content || "No content found for this memory.";
                const formattedText = content.replace(/\*/g, '<br>• ');

                const card = document.createElement('div');
                card.className = "glass-panel";
                card.style.textAlign = "left"; 
                card.style.marginBottom = "20px";
                card.style.borderLeft = "4px solid #00d2ff";

                card.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:10px;">
                        <strong style="color:#00d2ff; font-size:1.1rem;">${item.title}</strong>
                        <button class="btn-danger" onclick="deleteMemory('${item._id}')" style="padding:5px 10px; font-size:0.8rem;">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                    <div class="summary-text" id="text-${i}" style="margin: 15px 0; color: #fff; line-height: 1.6; font-size:1rem;">
                        ${formattedText}
                    </div>
                    <button class="btn-primary" onclick="readAloud(${i})" style="width:100%; text-transform:uppercase; letter-spacing:1px;">
                        <i class="fas fa-volume-up"></i> Read Summary
                    </button>
                `;
                list.appendChild(card);
            });
        } else {
             list.innerHTML = "<p style='color:#ff4444'>No memories found in the neural link.</p>";
        }
    } catch (e) { 
        console.error("Sync Error:", e);
        list.innerHTML = "<p style='color:#ff4444'>Failed to sync memories. Check your connection.</p>"; 
    }
}

function goBackToHub() {
    window.speechSynthesis.cancel(); 
    window.location.href = 'dashboard.html';
}

function readAloud(i) {
    const text = document.getElementById(`text-${i}`).innerText;
    window.speechSynthesis.cancel(); 
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9; 
    window.speechSynthesis.speak(utterance);
}

async function deleteMemory(id) {
    if (!confirm("Delete this memory?")) return;
    // FIXED: Removed localhost
    const res = await fetch(`/api/data/history/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if (res.ok) loadHistory();
}

async function clearAllHistory() {
    if (!confirm("This will erase ALL memories. Proceed?")) return;
    // FIXED: Removed localhost
    const res = await fetch('/api/data/clear-history', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if (res.ok) {
        window.speechSynthesis.cancel();
        loadHistory();
    }
}

// Ensure history loads when page opens
loadHistory();