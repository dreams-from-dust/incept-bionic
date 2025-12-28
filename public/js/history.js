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
    // This only replaces dashes (-) and asterisks (*) if they are at the start of a line
const formattedText = content
    .replace(/^\s*[\*\-]\s*/gm, '<br>• ') // Targets * or - at start of lines only
    .replace(/^(<br>• )/, '• '); // Removes the very first line break for a clean top look
    
    const card = document.createElement('div');
    card.className = "glass-panel";
    
    // Updated structure to align Title and Delete button to the edges
    card.innerHTML = `
        <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
            <strong style="color: #00d2ff; font-size: 0.9rem;">
                <i class="fas fa-microchip"></i> ${item.title || "Incept Note"}
            </strong>
            <button class="btn-danger" onclick="deleteMemory('${item._id}')" 
                    style="width: 35px; height: 35px; padding: 0; display: flex; align-items: center; justify-content: center; border-radius: 5px;">
                <i class="fas fa-trash" style="font-size: 0.8rem;"></i>
            </button>
        </div>
        <div class="summary-text" id="text-${i}">${formattedText}</div>
        <button class="btn-primary" onclick="readAloud(${i})" style="width: 100%; height: 40px; margin-top: 10px;">
            Read Summary
        </button>
    `;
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

// Ensure history loads when page opens
loadHistory();