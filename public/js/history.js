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

    list.innerHTML = "<p>Accessing Bionic Memories...</p>";

    try {
        const res = await fetch('/api/data/history', { 
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });

        // FIX: If the token is bad, tell the user instead of staying stuck
        if (res.status === 401) {
            list.innerHTML = "<p style='color:#ff4444'>Authentication Failed. Please Logout and Login again.</p>";
            return;
        }

        const data = await res.json();
        // ... rest of your code// This is now an array of saveSummaries

        if (res.ok && Array.isArray(data)) {
            list.innerHTML = "";
            data.forEach((item, i) => {
                const content = item.content || "No content found.";
                const formattedText = content.replace(/\*/g, '<br>• ');
                const card = document.createElement('div');
                card.className = "glass-panel";
                card.innerHTML = `
                    <div style="display:flex; justify-content:space-between;">
                        <strong style="color:#00d2ff;">${item.title}</strong>
                        <button class="btn-danger" onclick="deleteMemory('${item._id}')"><i class="fas fa-trash"></i></button>
                    </div>
                    <div class="summary-text" id="text-${i}">${formattedText}</div>
                    <button class="btn-primary" onclick="readAloud(${i})">Read Summary</button>`;
                list.appendChild(card);
            });
        } else {
             list.innerHTML = "<p style='color:#ff4444'>No memories found.</p>";
        }
    } catch (e) { 
        list.innerHTML = "<p style='color:#ff4444'>Sync Error. Check Neural Link.</p>"; 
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

function clearAllHistory() {
    // Check if the Modal/Pop-up exists in your HTML
    const modal = document.getElementById('clearModal');
    if (modal) {
        modal.style.display = 'flex'; // Or 'block'
    } else {
        // Fallback to browser alert if you don't have a custom modal
        if (confirm("Are you sure you want to wipe all Bionic Memories?")) {
            executeClear();
        }
    }
}

function executeClear() {
    fetch('/api/data/clear-history', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    }).then(res => {
        if (res.ok) {
            window.speechSynthesis.cancel();
            loadHistory();
        }
    });
}

// Ensure history loads when page opens
loadHistory();