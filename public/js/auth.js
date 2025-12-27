let isLogin = false;

/**
 * Toggles between Sign In and Sign Up modes
 */
function toggleAuth() {
    isLogin = !isLogin;
    document.getElementById('formTitle').innerText = isLogin ? "INCEPT LOGIN" : "INCEPT SIGNUP";
    document.getElementById('name').style.display = isLogin ? 'none' : 'block';
    document.getElementById('name').required = !isLogin;

    document.getElementById('submitBtn').innerText = isLogin ? "Sign In" : "Initialize Incept";
    document.getElementById('toggleLink').innerText = isLogin ? "New here? Create Account" : "Already have an account? Sign In";
}

// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('Incept Bionic: SW registered with scope:', reg.scope))
            .catch(err => console.error('SW failed:', err));
    });
}

/**
 * Form Submission Logic
 */
document.getElementById('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Use relative paths for Vercel compatibility
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';

    const formData = {
        email: document.getElementById('email').value,
        password: document.getElementById('password').value
    };

    if (!isLogin) {
        formData.name = document.getElementById('name').value;
        formData.accessibilityMode = "Universal"; // Default bionic mode
    }

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (response.ok) {
            // CRITICAL: Clear old storage first to avoid 401 token conflicts
            localStorage.clear();

            // Save the new valid token
            localStorage.setItem('token', data.token);
            localStorage.setItem('userName', data.user?.name || "Bionic User");
            localStorage.setItem('userMode', 'Universal');

            // Success Feedback
            const msg = document.getElementById('message');
            msg.style.color = "#00d2ff";
            msg.innerText = "Access Granted! Connecting Hub...";
            
            // Redirect to the dashboard
            setTimeout(() => { window.location.href = 'dashboard.html'; }, 1500);
        } else {
            // Error handling for 401 or 500 status codes
            const msg = document.getElementById('message');
            msg.style.color = "#ff4444";
            msg.innerText = data.msg || "Authentication Failed";
        }
    } catch (err) {
        console.error("Neural Link Error:", err);
        document.getElementById('message').innerText = "Neural Link: Server connection failed.";
    }
});