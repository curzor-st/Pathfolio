const TOKEN_KEY = 'pathfolio_token';
const USER_KEY = 'pathfolio_user';

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

function saveSession(token, user, profile, rememberMe = true) {
  const payload = JSON.stringify({ user, profile });
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);

  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, token);
  storage.setItem(USER_KEY, payload);
}

async function checkExistingSession() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('logout') === '1') {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    return;
  }

  const token = getStoredToken();
  if (!token) return;

  try {
    const res = await fetch('/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      window.location.replace('/dashboard.html');
    } else {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Keep user on login screen if offline
  }
}

document.addEventListener('DOMContentLoaded', () => {
  checkExistingSession();

  const signinView = document.getElementById('signin-view');
  const signupView = document.getElementById('signup-view');
  const toggleBtn = document.getElementById('toggle-auth-mode-btn');
  const switchPrompt = document.getElementById('auth-switch-prompt');

  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error-banner');
  const loginSubmitBtn = document.getElementById('login-submit-btn');

  const signupForm = document.getElementById('signup-form');
  const signupError = document.getElementById('signup-error-banner');
  const signupSubmitBtn = document.getElementById('signup-submit-btn');

  const pwInput = document.getElementById('login-password');
  const pwToggle = document.getElementById('toggle-login-pw');

  const modalOverlay = document.getElementById('auth-modal-overlay');
  const modalTitle = document.getElementById('auth-modal-title');
  const modalBody = document.getElementById('auth-modal-body');
  const modalClose = document.getElementById('auth-modal-close');

  let isSignupMode = false;

  function openModal(title, htmlContent) {
    modalTitle.textContent = title;
    modalBody.innerHTML = htmlContent;
    modalOverlay.hidden = false;
  }

  function closeModal() {
    modalOverlay.hidden = true;
    modalBody.innerHTML = '';
  }

  modalClose.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });

  // Toggle Sign In / Create Account
  toggleBtn.addEventListener('click', () => {
    isSignupMode = !isSignupMode;
    signinView.hidden = isSignupMode;
    signupView.hidden = !isSignupMode;
    switchPrompt.textContent = isSignupMode ? 'Already a member?' : 'New here?';
    toggleBtn.textContent = isSignupMode ? 'Sign in' : 'Create an account';
    loginError.hidden = true;
    signupError.hidden = true;
  });

  // Password visibility toggle
  pwToggle.addEventListener('click', () => {
    const isPassword = pwInput.type === 'password';
    pwInput.type = isPassword ? 'text' : 'password';
    pwToggle.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
  });

  // Email + Password Login
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.hidden = true;

    const email = document.getElementById('login-email').value.trim();
    const password = pwInput.value;
    const rememberMe = document.getElementById('remember-me').checked;

    if (!email || !password) {
      loginError.textContent = 'Please enter both your email address and password.';
      loginError.hidden = false;
      return;
    }

    loginSubmitBtn.disabled = true;
    loginSubmitBtn.textContent = 'Signing in...';

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error?.message || json?.message || 'Invalid email or password');
      }

      const token = json?.data?.session?.accessToken;
      if (!token) {
        throw new Error('Authentication did not return a session token.');
      }

      saveSession(token, json.data.user, json.data.profile, rememberMe);
      window.location.href = '/dashboard.html';
    } catch (err) {
      loginError.textContent = err.message;
      loginError.hidden = false;
    } finally {
      loginSubmitBtn.disabled = false;
      loginSubmitBtn.textContent = 'Sign in to your account';
    }
  });

  // Create Account
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    signupError.hidden = true;

    const firstName = document.getElementById('signup-first').value.trim();
    const lastName = document.getElementById('signup-last').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const role = document.getElementById('signup-role').value;

    signupSubmitBtn.disabled = true;
    signupSubmitBtn.textContent = 'Creating account...';

    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, email, password, role }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = json?.error?.details?.[0]?.message || json?.error?.message || json?.message;
        throw new Error(detail || 'Could not create account');
      }

      const token = json?.data?.session?.accessToken;
      if (token) {
        saveSession(token, json.data.user, json.data.profile, true);
        window.location.href = '/dashboard.html';
      } else {
        toggleBtn.click();
        document.getElementById('login-email').value = email;
      }
    } catch (err) {
      signupError.textContent = err.message;
      signupError.hidden = false;
    } finally {
      signupSubmitBtn.disabled = false;
      signupSubmitBtn.textContent = 'Create Pathfolio account';
    }
  });

  // Continue with Google
  document.getElementById('google-auth-btn').addEventListener('click', () => {
    openModal(
      'Continue with Google',
      `
        <p>Choose your Google account to sign in to Pathfolio, or sign in with another Google email.</p>
        <button type="button" class="google-account-option" data-email="saran@pathfolio.dev" data-name="Saran Kumar">
          <img src="/images/avatar-saran.jpg" alt="Saran" class="google-avatar" />
          <div>
            <div style="font-weight: 600; font-size: 14px;">Saran Kumar</div>
            <div style="font-size: 12px; color: rgba(255,255,255,0.68);">saran@pathfolio.dev</div>
          </div>
        </button>
        <button type="button" class="google-account-option" data-email="alex.rivera@example.com" data-name="Alex Rivera">
          <div class="google-avatar" style="background:#7c3aed;display:flex;align-items:center;justify-content:center;font-weight:700;">A</div>
          <div>
            <div style="font-weight: 600; font-size: 14px;">Alex Rivera</div>
            <div style="font-size: 12px; color: rgba(255,255,255,0.68);">alex.rivera@example.com</div>
          </div>
        </button>
        <div class="modal-divider"></div>
        <form id="custom-google-form">
          <div class="field-group">
            <label for="google-custom-email" class="field-label">Or use another Google email</label>
            <input type="email" id="google-custom-email" class="field-input" placeholder="yourname@gmail.com" required />
          </div>
          <div class="field-group">
            <label for="google-custom-name" class="field-label">Display name</label>
            <input type="text" id="google-custom-name" class="field-input" placeholder="Your Full Name" />
          </div>
          <button type="submit" class="btn-primary-lime">Continue with Google</button>
        </form>
      `
    );

    const handleGoogleSignIn = async (email, name) => {
      const rememberMe = document.getElementById('remember-me').checked;
      const res = await fetch('/api/v1/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, rememberMe }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error?.message || 'Google sign-in failed');
      }
      if (json?.data?.oauthUrl) {
        window.location.href = json.data.oauthUrl;
        return;
      }
      saveSession(json.data.session.accessToken, json.data.user, json.data.profile, rememberMe);
      window.location.href = '/dashboard.html';
    };

    modalBody.querySelectorAll('.google-account-option').forEach((btn) => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        try {
          await handleGoogleSignIn(btn.dataset.email, btn.dataset.name);
        } catch (err) {
          alert(err.message);
          btn.disabled = false;
        }
      });
    });

    document.getElementById('custom-google-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const email = document.getElementById('google-custom-email').value.trim();
      const name = document.getElementById('google-custom-name').value.trim();
      if (!email) return;
      try {
        await handleGoogleSignIn(email, name || undefined);
      } catch (err) {
        alert(err.message);
      }
    });
  });

  // Forgot Password
  document.getElementById('forgot-password-btn').addEventListener('click', () => {
    const prefill = document.getElementById('login-email').value.trim();
    openModal(
      'Reset Password',
      `
        <p>Enter your account email address to receive a 6-digit password reset code.</p>
        <form id="forgot-form">
          <div class="field-group">
            <label for="forgot-email" class="field-label">Email address</label>
            <input type="email" id="forgot-email" class="field-input" value="${prefill}" placeholder="you@example.com" required />
          </div>
          <button type="submit" class="btn-primary-lime">Send verification code</button>
        </form>
        <div id="reset-step-2" hidden style="margin-top:16px;">
          <div id="reset-code-hint" class="demo-box"></div>
          <form id="reset-confirm-form">
            <div class="field-group">
              <label for="reset-code" class="field-label">6-digit code</label>
              <input type="text" id="reset-code" class="field-input" placeholder="123456" required />
            </div>
            <div class="field-group">
              <label for="reset-new-pw" class="field-label">New password</label>
              <input type="password" id="reset-new-pw" class="field-input" placeholder="Min 8 chars, A-z, 0-9" required />
            </div>
            <button type="submit" class="btn-primary-lime">Update Password</button>
          </form>
        </div>
      `
    );

    let resetEmail = prefill;

    document.getElementById('forgot-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      resetEmail = document.getElementById('forgot-email').value.trim();
      const res = await fetch('/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(json?.error?.message || 'Unable to generate reset code');
        return;
      }
      const step2 = document.getElementById('reset-step-2');
      const hint = document.getElementById('reset-code-hint');
      hint.innerHTML = json?.data?.devResetCode
        ? `Dev verification code: <code>${json.data.devResetCode}</code>`
        : json.message;
      if (json?.data?.devResetCode) {
        document.getElementById('reset-code').value = json.data.devResetCode;
      }
      step2.hidden = false;
    });

    document.getElementById('reset-confirm-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const code = document.getElementById('reset-code').value.trim();
      const newPassword = document.getElementById('reset-new-pw').value;
      const res = await fetch('/api/v1/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail, code, newPassword }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(json?.error?.details?.[0]?.message || json?.error?.message || 'Failed to reset password');
        return;
      }
      closeModal();
      document.getElementById('login-email').value = resetEmail;
      pwInput.value = '';
      loginError.hidden = true;
    });
  });

  // Help Modal (with quick fill for Saran's seeded account)
  document.getElementById('help-btn').addEventListener('click', () => {
    openModal(
      'Pathfolio Help & Demo Access',
      `
        <p>Sign in with your Pathfolio account, create a new account, or use the pre-seeded student portfolio for Saran:</p>
        <div class="demo-box">
          <div>Email: <code>saran@pathfolio.dev</code></div>
          <div style="margin-top:4px;">Password: <code>Saran@123</code></div>
        </div>
        <button type="button" id="fill-demo-btn" class="btn-primary-lime">Fill Saran's Credentials</button>
      `
    );

    document.getElementById('fill-demo-btn').addEventListener('click', () => {
      if (isSignupMode) toggleBtn.click();
      document.getElementById('login-email').value = 'saran@pathfolio.dev';
      pwInput.value = 'Saran@123';
      closeModal();
    });
  });

  // Privacy Modal
  document.getElementById('privacy-btn').addEventListener('click', () => {
    openModal(
      'Privacy & Security',
      `
        <p>Pathfolio protects your portfolio credentials with signed JWT sessions, bcrypt password hashing, strict ownership checks, and per-item visibility controls.</p>
        <p>You choose what projects, skills, certificates, and contact details are visible to recruiters and the public.</p>
      `
    );
  });
});

