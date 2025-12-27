let isLogin = false;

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
        // FIXED: Using root relative path for broader scope
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('Incept Bionic: Service Worker registered');
            })
            .catch(error => {
                console.error('Incept Bionic: SW registration failed:', error);
            });
    });
}

document.getElementById('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';

    const formData = {
        email: document.getElementById('email').value,
        password: document.getElementById('password').value
    };

    if (!isLogin) {
        formData.name = document.getElementById('name').value;
        formData.accessibilityMode = "Universal";
    }

    try {
        // FIXED: Simplified to relative path for better Vercel routing
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            // Handling potential undefined name during login
            const displayName = data.user.name || "Bionic User";
            localStorage.setItem('userName', displayName);
            localStorage.setItem('userMode', 'Universal');

            document.getElementById('message').style.color = "#00d2ff";
            document.getElementById('message').innerText = "Access Granted! Connecting Hub...";
            setTimeout(() => { window.location.href = 'dashboard.html'; }, 1500);
        } else {
            document.getElementById('message').style.color = "#ff4444";
            document.getElementById('message').innerText = data.msg || "Authentication Failed";
        }
    } catch (err) {
        console.error("Connection Error:", err);
        document.getElementById('message').innerText = "Neural Link: Server connection failed.";
    }
});