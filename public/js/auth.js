let isLogin = false;

function toggleAuth() {
    isLogin = !isLogin;
    document.getElementById('formTitle').innerText = isLogin ? "INCEPT LOGIN" : "INCEPT SIGNUP";
    document.getElementById('name').style.display = isLogin ? 'none' : 'block';
    document.getElementById('name').required = !isLogin;

    document.getElementById('submitBtn').innerText = isLogin ? "Sign In" : "Initialize Incept";
    document.getElementById('toggleLink').innerText = isLogin ? "New here? Create Account" : "Already have an account? Sign In";
}

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('Incept Bionic: SW registered'))
            .catch(err => console.error('SW failed:', err));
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
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (response.ok) {
            // Save token for dashboard and history access
            localStorage.setItem('token', data.token);
            localStorage.setItem('userName', data.user?.name || "Bionic User");
            localStorage.setItem('userMode', 'Universal');

            document.getElementById('message').style.color = "#00d2ff";
            document.getElementById('message').innerText = "Access Granted! Connecting Hub...";
            setTimeout(() => { window.location.href = 'dashboard.html'; }, 1500);
        } else {
            document.getElementById('message').style.color = "#ff4444";
            document.getElementById('message').innerText = data.msg || "Authentication Failed";
        }
    } catch (err) {
        document.getElementById('message').innerText = "Neural Link: Server connection failed.";
    }
});