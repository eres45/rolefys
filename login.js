import { auth } from './firebase-config.js';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, GoogleAuthProvider, signInWithPopup } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const togglePasswordBtn = document.querySelector('.toggle-password');
    const googleBtn = document.getElementById('googleLogin');
    const appleBtn = document.getElementById('appleLogin');
    const formTitle = document.querySelector('.login-header h1');
    const formSubtitle = document.querySelector('.login-header p');
    const submitBtn = document.querySelector('.login-btn');
    const toggleAuthLink = document.getElementById('toggleAuth');
    const toggleText = document.getElementById('toggleText');

    let isLoginMode = true;

    // Check if user is already logged in
    onAuthStateChanged(auth, (user) => {
        if (user) {
            console.log('User is signed in:', user.email);
            window.location.href = 'homepage.html';
        }
    });

    // Toggle Password Visibility
    if (togglePasswordBtn) {
        togglePasswordBtn.addEventListener('click', () => {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);

            // Toggle icon
            if (type === 'text') {
                togglePasswordBtn.innerHTML = `
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                        <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                `;
            } else {
                togglePasswordBtn.innerHTML = `
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                `;
            }
        });
    }

    // Toggle Auth Mode
    if (toggleAuthLink) {
        toggleAuthLink.addEventListener('click', (e) => {
            e.preventDefault();
            isLoginMode = !isLoginMode;

            if (isLoginMode) {
                formTitle.textContent = 'Welcome back';
                formSubtitle.textContent = 'Enter your details to sign in to your account';
                submitBtn.textContent = 'Sign in';
                if (toggleText) toggleText.textContent = 'Don\'t have an account?';
                toggleAuthLink.textContent = 'Sign up';
            } else {
                formTitle.textContent = 'Create account';
                formSubtitle.textContent = 'Enter your details to create a new account';
                submitBtn.textContent = 'Sign up';
                if (toggleText) toggleText.textContent = 'Already have an account?';
                toggleAuthLink.textContent = 'Sign in';
            }
        });
    }

    // Handle Form Submission
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const email = emailInput.value.trim();
            const password = passwordInput.value;

            if (!email || !password) {
                showError('Please fill in all fields');
                return;
            }

            // Show loading state
            const originalBtnText = submitBtn.textContent;
            submitBtn.textContent = 'Processing...';
            submitBtn.disabled = true;

            try {
                if (isLoginMode) {
                    // Sign In
                    await signInWithEmailAndPassword(auth, email, password);
                    // Redirect handled by onAuthStateChanged
                } else {
                    // Sign Up
                    await createUserWithEmailAndPassword(auth, email, password);
                    // Redirect handled by onAuthStateChanged
                }
            } catch (error) {
                console.error('Auth Error:', error);
                let errorMessage = 'Authentication failed. Please try again.';

                if (error.code === 'auth/invalid-email') errorMessage = 'Invalid email address.';
                if (error.code === 'auth/user-disabled') errorMessage = 'User account has been disabled.';
                if (error.code === 'auth/user-not-found') errorMessage = 'No account found with this email.';
                if (error.code === 'auth/wrong-password') errorMessage = 'Incorrect password.';
                if (error.code === 'auth/email-already-in-use') errorMessage = 'Email is already in use.';
                if (error.code === 'auth/weak-password') errorMessage = 'Password should be at least 6 characters.';

                showError(errorMessage);
                submitBtn.textContent = originalBtnText;
                submitBtn.disabled = false;
            }
        });
    }

    // Google Login
    if (googleBtn) {
        googleBtn.addEventListener('click', async () => {
            const provider = new GoogleAuthProvider();
            try {
                await signInWithPopup(auth, provider);
                // Redirect handled by onAuthStateChanged
            } catch (error) {
                console.error('Google Auth Error:', error);
                showError('Google Sign-In failed. Please try again.');
            }
        });
    }

    // Apple Login (Still Mocked)
    if (appleBtn) {
        appleBtn.addEventListener('click', () => {
            showError('Apple Sign-In coming soon!');
        });
    }

    // Helper to show errors
    function showError(message) {
        // Remove existing error
        const existingError = document.querySelector('.error-message');
        if (existingError) existingError.remove();

        // Create new error
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = message;
        errorDiv.style.color = '#ff4757';
        errorDiv.style.fontSize = '0.9rem';
        errorDiv.style.marginTop = '0.5rem';
        errorDiv.style.textAlign = 'center';

        if (submitBtn && submitBtn.parentNode) {
            submitBtn.parentNode.insertBefore(errorDiv, submitBtn);
        }

        // Shake animation
        if (loginForm) {
            loginForm.classList.add('shake');
            setTimeout(() => loginForm.classList.remove('shake'), 500);
        }
    }

    // Navbar Sign Up Button
    const signupBtn = document.getElementById('signupBtn');
    if (signupBtn) {
        signupBtn.addEventListener('click', () => {
            document.querySelector('.login-card').scrollIntoView({ behavior: 'smooth' });
        });
    }

    // Footer Links
    const footerLinks = document.querySelectorAll('.privacy-notice .link');
    footerLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            showError('Legal pages coming soon!');
        });
    });

    // Add shake animation style
    const style = document.createElement('style');
    style.textContent = `
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
            20%, 40%, 60%, 80% { transform: translateX(5px); }
        }
        .shake { animation: shake 0.5s; }
    `;
    document.head.appendChild(style);
});
