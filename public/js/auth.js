let isLogin = false;

// Global Toggles
window.toggleAuth = function() {
    isLogin = !isLogin;
    const formTitle = document.getElementById('formTitle');
    const nameInput = document.getElementById('name');
    const submitBtn = document.getElementById('submitBtn');
    const toggleLink = document.getElementById('toggleLink');
    const msg = document.getElementById('message');

    if (msg) msg.innerText = ""; 

    formTitle.innerText = isLogin ? "INCEPT LOGIN" : "INCEPT SIGNUP";
    nameInput.style.display = isLogin ? 'none' : 'block';
    nameInput.required = !isLogin;
    submitBtn.innerText = isLogin ? "Sign In" : "Initialize Incept";
    toggleLink.innerText = isLogin ? "New here? Create Account" : "Already have an account? Sign In";
};

window.togglePasswordVisibility = function() {
    const passwordInput = document.getElementById('password');
    const eyeIcon = document.getElementById('eyeIcon');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        eyeIcon.setAttribute('data-lucide', 'eye-off');
    } else {
        passwordInput.type = 'password';
        eyeIcon.setAttribute('data-lucide', 'eye');
    }
    if (window.lucide) lucide.createIcons();
};

// Form Event Listener
document.addEventListener('DOMContentLoaded', () => {
    const authForm = document.getElementById('authForm');
    if (!authForm) return;

    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const msg = document.getElementById('message');
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;

        // Validation Rules
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

        let errors = [];

        // 1. Check Email format
        if (!emailRegex.test(email)) {
            errors.push("Email is missing @ or invalid");
        }

        // 2. Check Password format (Only if in Signup mode)
        if (!isLogin && !passwordRegex.test(password)) {
            errors.push("Password too weak (needs Upper, Lower, Num, Symbol)");
        }

        // 3. IF BOTH ARE INVALID, SHOW BOTH AT ONCE
        if (errors.length > 0) {
            msg.style.color = "#ff4444";
            msg.innerText = "Error: " + errors.join(" & ");
            return; 
        }

        msg.style.color = "#00d2ff";
        msg.innerText = "Connecting...";

        try {
            const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    email, 
                    password, 
                    name: isLogin ? undefined : document.getElementById('name').value 
                })
            });

            const data = await response.json();
            if (response.ok) {
                localStorage.setItem('token', data.token);
                window.location.href = 'dashboard.html';
            } else {
                msg.style.color = "#ff4444";
                msg.innerText = data.msg;
            }
        } catch (err) {
            msg.style.color = "#ff4444";
            msg.innerText = "Server Error: Link failed.";
        }
    });
});