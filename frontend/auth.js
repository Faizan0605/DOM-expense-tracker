
const API_URL = 'http://localhost:3000/user';

// SIGNUP
const signupForm = document.getElementById('sign-up');

if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;

        // NEW: Get phone number
        const phone = document.getElementById('phone').value;

        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (password !== confirmPassword) {
            alert('Passwords do not match');
            return;
        }

        // NEW: Validate 10-digit phone number
        if (!/^[0-9]{10}$/.test(phone)) {
            alert('Please enter a valid 10-digit phone number');
            return;
        }

        try {
            const response = await fetch(`${API_URL}/signup`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name,
                    email,
                    phone, // NEW: Send phone number to backend
                    password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || 'Signup failed');
                return;
            }

            alert('Signup successful!');
            window.location.href = 'sign-in.html';

        } catch (err) {
            console.error(err);
            alert('Something went wrong');
        }
    });
}


// SIGNIN
const signinForm = document.getElementById('sign-in');

if (signinForm) {
    signinForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        try {
            const response = await fetch(`${API_URL}/signin`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email,
                    password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || 'Signin failed');
                return;
            }

            // Store JWT token
            localStorage.setItem('token', data.token);

            alert('Signin successful!');
            window.location.href = 'index.html';

        } catch (err) {
            console.error(err);
            alert('Something went wrong');
        }
    });
}


// Signup button redirect
const signupBtn = document.getElementById('signup-btn');

// UPDATED: Check whether button exists before adding listener
if (signupBtn) {
    signupBtn.addEventListener('click', () => {
        window.location.href = 'sign-up.html';
    });
}
