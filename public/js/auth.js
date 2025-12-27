let isLogin = false;

function toggleAuth() {
    isLogin = !isLogin;
    document.getElementById('formTitle').innerText = isLogin ? "INCEPT LOGIN" : "INCEPT SIGNUP";
    document.getElementById('name').style.display = isLogin ? 'none' : 'block';
    document.getElementById('name').required = !isLogin;

    // Removed the line that tried to hide/show accessibilityMode dropdown

    document.getElementById('submitBtn').innerText = isLogin ? "Sign In" : "Initialize Incept";
    document.getElementById('toggleLink').innerText = isLogin ? "New here? Create Account" : "Already have an account? Sign In";
}

// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(registration => {
                console.log('Incept Bionic: Service Worker registered with scope:', registration.scope);
            })
            .catch(error => {
                console.error('Incept Bionic: Service Worker registration failed:', error);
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
        // Automatically assign 'Universal' since modes are removed
        formData.accessibilityMode = "Universal";
    }

    try {
        // This dynamic URL works on BOTH localhost and Vercel automatically
        const response = await fetch(`${window.location.origin}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('userName', data.user.name);
            // We set a fixed mode for UI consistency
            localStorage.setItem('userMode', 'Universal');

            document.getElementById('message').innerText = "Access Granted! Connecting Hub...";
            setTimeout(() => { window.location.href = 'dashboard.html'; }, 1500);
        } else {
            document.getElementById('message').innerText = data.msg || "Authentication Failed";
        }
    } catch (err) {
        console.error("Connection Error:", err);
        document.getElementById('message').innerText = "Server connection failed.";
    }
});