
// Retrieve JWT token from localStorage
const token = localStorage.getItem('token');

// Redirect to sign-in if token doesn't exist
if (!token) {
    window.location.href = 'sign-in.html';
}

const API_URL = 'http://localhost:3000/expenses';

// NEW: Payment API URL
const PAYMENT_API_URL = 'http://localhost:3000/payment';

const expenseForm = document.getElementById('expenseForm');
const expenseList = document.getElementById('expenseList');
const submitButton = expenseForm.querySelector('button[type="submit"]');

// NEW: Premium plan buttons
const monthlyPlanBtn = document.getElementById('monthlyPlanBtn');
const yearlyPlanBtn = document.getElementById('yearlyPlanBtn');
const premiumStatus = document.getElementById('premiumStatus');

const statusMessage = document.createElement('p');
statusMessage.setAttribute('role', 'status');
expenseForm.after(statusMessage);

let editingExpenseId = null;


// Common headers containing JWT token
function getAuthHeaders() {
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}


// UPDATED: Handle unauthorized responses
function checkAuth(response) {
    // Only 401 means authentication failed.
    // 403 can mean free plan expense limit reached.
    if (response.status === 401) {
        localStorage.removeItem('token');
        window.location.href = 'sign-in.html';
        return false;
    }

    return true;
}


// Existing expense form listener
expenseForm.addEventListener('submit', handleFormSubmit);

// NEW: Premium plan button listeners
if (monthlyPlanBtn) {
    monthlyPlanBtn.addEventListener('click', () => {
        startPremiumCheckout('monthly', monthlyPlanBtn);
    });
}

if (yearlyPlanBtn) {
    yearlyPlanBtn.addEventListener('click', () => {
        startPremiumCheckout('yearly', yearlyPlanBtn);
    });
}


// Load expenses
loadExpenses();

// NEW: Check whether user has returned from Cashfree checkout
handlePaymentReturn();


// LOAD EXPENSES
async function loadExpenses() {
    try {
        const response = await fetch(API_URL, {
            method: 'GET',
            headers: getAuthHeaders()
        });

        if (!checkAuth(response)) return;

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || result.error || 'Could not load expenses.');
        }

        renderExpenses(result.expenses);

    } catch (error) {
        showMessage(`${error.message} Make sure the backend is running on port 3000.`);
    }
}


// HANDLE EXPENSE FORM SUBMIT
async function handleFormSubmit(event) {
    event.preventDefault();

    if (!token) {
        window.location.href = 'sign-in.html';
        return;
    }

    const expense = {
        expenseAmount: Number(expenseForm.elements.expenseAmount.value),
        description: expenseForm.elements.description.value.trim(),
        category: expenseForm.elements.category.value
    };

    if (
        !Number.isFinite(expense.expenseAmount) ||
        expense.expenseAmount <= 0 ||
        !expense.description
    ) {
        showMessage('Enter an amount greater than zero and a description.');
        return;
    }

    const isEditing = editingExpenseId !== null;

    const url = isEditing
        ? `${API_URL}/${encodeURIComponent(editingExpenseId)}`
        : `${API_URL}/add`;

    const method = isEditing ? 'PUT' : 'POST';

    submitButton.disabled = true;

    try {
        const response = await fetch(url, {
            method,
            headers: getAuthHeaders(),
            body: JSON.stringify(expense)
        });

        if (!checkAuth(response)) return;

        const result = await response.json();

        if (!response.ok) {
            // UPDATED: Display backend message, including free-plan limit
            throw new Error(result.message || result.error || 'Could not save expense.');
        }

        resetForm();
        await loadExpenses();

        showMessage(isEditing ? 'Expense updated.' : 'Expense added.');

    } catch (error) {
        showMessage(error.message);

    } finally {
        submitButton.disabled = false;
    }
}


// RENDER EXPENSES
function renderExpenses(expenses) {
    expenseList.replaceChildren();

    expenses.forEach((expense) => {
        const item = document.createElement('li');

        item.append(
            document.createTextNode(
                `${expense.expenseAmount} - ${expense.category} - ${expense.description} `
            )
        );

        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.textContent = 'Edit';

        editButton.addEventListener('click', () => startEditing(expense));

        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.textContent = 'Delete';

        deleteButton.addEventListener('click', () =>
            deleteExpense(expense.id, deleteButton)
        );

        item.append(editButton, deleteButton);
        expenseList.append(item);
    });
}


// START EDITING
function startEditing(expense) {
    editingExpenseId = expense.id;

    expenseForm.elements.expenseAmount.value = expense.expenseAmount;
    expenseForm.elements.description.value = expense.description;
    expenseForm.elements.category.value = expense.category;

    submitButton.textContent = 'Save Changes';

    showMessage(`Editing expense #${expense.id}.`);

    expenseForm.elements.expenseAmount.focus();
}


// DELETE EXPENSE
async function deleteExpense(id, button) {
    button.disabled = true;

    try {
        const response = await fetch(
            `${API_URL}/${encodeURIComponent(id)}`,
            {
                method: 'DELETE',
                headers: getAuthHeaders()
            }
        );

        if (!checkAuth(response)) return;

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || result.error || 'Could not delete expense.');
        }

        if (editingExpenseId === id) {
            resetForm();
        }

        await loadExpenses();

        showMessage('Expense deleted.');

    } catch (error) {
        showMessage(error.message);
        button.disabled = false;
    }
}


// RESET FORM
function resetForm() {
    expenseForm.reset();
    editingExpenseId = null;
    submitButton.textContent = 'Add Expense';
}


// SHOW MESSAGE
function showMessage(message) {
    statusMessage.textContent = message;
}


// ========================================
// NEW: CASHFREE PREMIUM PAYMENT FUNCTIONS
// ========================================


// CREATE ORDER AND OPEN CASHFREE CHECKOUT
async function startPremiumCheckout(plan, button) {

    if (!token) {
        window.location.href = 'sign-in.html';
        return;
    }

    // Check whether Cashfree SDK is loaded
    if (typeof Cashfree !== 'function') {
        showMessage('Cashfree SDK not loaded. Please refresh the page.');
        return;
    }

    // Disable both buttons during payment order creation
    monthlyPlanBtn.disabled = true;
    yearlyPlanBtn.disabled = true;

    try {

        // Step 1: Create order through backend
        const response = await fetch(`${PAYMENT_API_URL}/create-order`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ plan })
        });

        if (!checkAuth(response)) return;

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Could not create payment order.');
        }

        // Step 2: Initialize Cashfree in Sandbox mode
        const cashfree = Cashfree({
            mode: 'sandbox'
        });

        // Step 3: Open Cashfree hosted checkout
        showMessage('Opening Cashfree checkout...');

        const checkoutResult = await cashfree.checkout({
            paymentSessionId: data.paymentSessionId,
            redirectTarget: '_self'
        });

        // Handle checkout errors
        if (checkoutResult && checkoutResult.error) {
            showMessage(
                checkoutResult.error.message || 'Payment checkout failed.'
            );
        }

    } catch (error) {
        console.error('Payment error:', error);
        showMessage(error.message || 'Unable to start payment.');

    } finally {
        monthlyPlanBtn.disabled = false;
        yearlyPlanBtn.disabled = false;
    }
}


// VERIFY PAYMENT AFTER RETURNING FROM CASHFREE
async function handlePaymentReturn() {

    const params = new URLSearchParams(window.location.search);

    const orderId = params.get('order_id');

    // No order ID means user did not return from checkout
    if (!orderId) return;

    // Remove order ID from browser URL
    window.history.replaceState(
        {},
        document.title,
        window.location.pathname
    );

    try {

        showMessage('Verifying your payment...');

        // Ask backend to verify payment directly with Cashfree
        const response = await fetch(`${PAYMENT_API_URL}/verify`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ orderId })
        });

        if (!checkAuth(response)) return;

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Payment verification failed.');
        }

        // Update Premium status only after backend verification
        if (premiumStatus) {
            premiumStatus.textContent = 'Current Plan: Premium';
        }

        showMessage('Payment successful! Premium activated.');

        // Refresh expense list
        await loadExpenses();

    } catch (error) {
        console.error('Verification error:', error);
        showMessage(error.message);
    }
}
