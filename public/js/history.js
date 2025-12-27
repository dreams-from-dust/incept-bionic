window.speechSynthesis.cancel(); // Stop any pending speech immediately on load

// Stop voice when the user closes the tab or refreshes
window.addEventListener('beforeunload', () => {
    window.speechSynthesis.cancel();
});
// Load and display bionic memories
async function loadHistory() {
    const list = document.getElementById('historyList');
    if (!list) return;
    list.innerHTML = "<p style='color:#00d2ff'>Accessing Bionic Memories...</p>";

    try {
        const res = await fetch('http://localhost:5000/api/auth/me', {
            headers: { 'x-auth-token': localStorage.getItem('token') }
        });
        const data = await res.json();

        if (res.ok && data.saveSummaries) {
            list.innerHTML = "";
            
            // We reverse to show newest memories at the top
            // Using reverse() only if the backend doesn't already unshift
            data.saveSummaries.forEach((item, i) => {
                
                // Safety check: ensure we don't display empty cards
                const content = item.content || "No content found for this memory.";
                
                // FIX: Clean up AI asterisks and turn them into bionic bullets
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
        }
    } catch (e) { 
        list.innerHTML = "<p style='color:#ff4444'>Failed to sync memories. Check your connection.</p>"; 
    }
}

// FIX: Stops audio when navigating away
function goBackToHub() {
    window.speechSynthesis.cancel(); // Forces immediate silence
    window.location.href = 'dashboard.html';
}

// Logic to read the summary text using browser TTS
function readAloud(i) {
    const text = document.getElementById(`text-${i}`).innerText;
    window.speechSynthesis.cancel(); 
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9; 
    window.speechSynthesis.speak(utterance);
}

// Delete a specific entry
async function deleteMemory(id) {
    if (!confirm("Delete this memory?")) return;
    const res = await fetch(`http://localhost:5000/api/data/history/${id}`, {
        method: 'DELETE',
        headers: { 'x-auth-token': localStorage.getItem('token') }
    });
    if (res.ok) loadHistory();
}

// Wipe all history
async function clearAllHistory() {
    if (!confirm("This will erase ALL memories. Proceed?")) return;
    const res = await fetch('http://localhost:5000/api/data/clear-history', {
        method: 'DELETE',
        headers: { 'x-auth-token': localStorage.getItem('token') }
    });
    if (res.ok) {
        window.speechSynthesis.cancel();
        loadHistory();
    }
}