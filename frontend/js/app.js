
// API base URL
const API_BASE_URL = 'http://localhost:8000';

// DOM elements
const productListEl = document.getElementById('product-list');
const cartCountEl = document.getElementById('cart-count');
const homeBtn = document.getElementById('home-btn');
const cartBtn = document.getElementById('cart-btn');
const loginBtn = document.getElementById('login-btn');
const registerBtn = document.getElementById('register-btn');
const logoutBtn = document.getElementById('logout-btn');
const mainContent = document.getElementById('main-content');

// State
let currentUser = null;
let cartItems = [];

// Initialize app
function initApp() {
    loadProducts();
    updateCartCount();
    
    // Event listeners
    homeBtn.addEventListener('click', showHome);
    cartBtn.addEventListener('click', showCart);
    loginBtn.addEventListener('click', showLogin);
    registerBtn.addEventListener('click', showRegister);
    logoutBtn.addEventListener('click', logout);
}

// Load products from API
async function loadProducts() {
    try {
        const response = await fetch(`${API_BASE_URL}/products/`);
        const products = await response.json();
        renderProducts(products);
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

// Render products to the page
function renderProducts(products) {
    productListEl.innerHTML = '<div class="product-grid"></div>';
    const grid = productListEl.querySelector('.product-grid');
    
    products.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        productCard.innerHTML = `
            <img src="${product.image_url}" alt="${product.name}">
            <h3>${product.name}</h3>
            <p>${product.description}</p>
            <div class="product-price">$${product.price.toFixed(2)}</div>
            <button class="add-to-cart-btn" data-product-id="${product.id}">Add to Cart</button>
        `;
        grid.appendChild(productCard);
    });
    
    // Add event listeners to add to cart buttons
    document.querySelectorAll('.add-to-cart-btn').forEach(button => {
        button.addEventListener('click', (e) => {
            const productId = parseInt(e.target.dataset.productId);
            addToCart(productId);
        });
    });
}

// Add item to cart
async function addToCart(productId) {
    if (!currentUser) {
        alert('Please log in to add items to your cart');
        showLogin();
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/cart/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({
                product_id: productId,
                quantity: 1
            })
        });
        
        if (response.ok) {
            updateCartCount();
            alert('Item added to cart!');
        } else {
            alert('Failed to add item to cart');
        }
    } catch (error) {
        console.error('Error adding to cart:', error);
    }
}

// Update cart count in header
async function updateCartCount() {
    if (!currentUser) {
        cartCountEl.textContent = '0';
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/cart/`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        const items = await response.json();
        cartItems = items;
        cartCountEl.textContent = items.reduce((sum, item) => sum + item.quantity, 0);
    } catch (error) {
        console.error('Error updating cart count:', error);
    }
}

// Show home page
function showHome() {
    loadProducts();
}

// Show cart page
async function showCart() {
    if (!currentUser) {
        alert('Please log in to view your cart');
        showLogin();
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/cart/`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        const items = await response.json();
        
        let cartHTML = '<h2>Your Cart</h2><div id="cart-items"></div>';
        cartHTML += `<button class="checkout-btn" id="checkout-btn">Checkout</button>`;
        
        mainContent.innerHTML = cartHTML;
        
        const cartItemsEl = document.getElementById('cart-items');
        if (items.length === 0) {
            cartItemsEl.innerHTML = '<p>Your cart is empty</p>';
        } else {
            items.forEach(item => {
                // Need to get product details for each item
                fetch(`${API_BASE_URL}/products/${item.product_id}`)
                    .then(res => res.json())
                    .then(product => {
                        const itemEl = document.createElement('div');
                        itemEl.className = 'cart-item';
                        itemEl.innerHTML = `
                            <div>
                                <strong>${product.name}</strong> x ${item.quantity}
                            </div>
                            <div>$${(product.price * item.quantity).toFixed(2)}</div>
                        `;
                        cartItemsEl.appendChild(itemEl);
                    });
            });
        }
        
        document.getElementById('checkout-btn').addEventListener('click', checkout);
    } catch (error) {
        console.error('Error loading cart:', error);
    }
}

// Checkout process
async function checkout() {
    if (!currentUser) {
        alert('Please log in to checkout');
        showLogin();
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/checkout/`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (response.ok) {
            alert('Order placed successfully!');
            showHome();
        } else {
            alert('Failed to place order');
        }
    } catch (error) {
        console.error('Error during checkout:', error);
    }
}

// Show login form
function showLogin() {
    mainContent.innerHTML = `
        <div class="login-form">
            <h2>Login</h2>
            <form id="login-form">
                <div class="form-group">
                    <label for="username">Username:</label>
                    <input type="text" id="username" required>
                </div>
                <div class="form-group">
                    <label for="password">Password:</label>
                    <input type="password" id="password" required>
                </div>
                <button type="submit">Login</button>
            </form>
        </div>
    `;
    
    document.getElementById('login-form').addEventListener('submit', handleLogin);
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                username: username,
                password: password
            })
        });
        
        if (response.ok) {
            const data = await response.json();
            localStorage.setItem('token', data.access_token);
            currentUser = { username: username };
            
            loginBtn.style.display = 'none';
            registerBtn.style.display = 'none';
            logoutBtn.style.display = 'inline-block';
            
            alert('Login successful!');
            showHome();
        } else {
            alert('Login failed. Please check your credentials.');
        }
    } catch (error) {
        console.error('Login error:', error);
    }
}

// Show register form
function showRegister() {
    mainContent.innerHTML = `
        <div class="register-form">
            <h2>Register</h2>
            <form id="register-form">
                <div class="form-group">
                    <label for="reg-username">Username:</label>
                    <input type="text" id="reg-username" required>
                </div>
                <div class="form-group">
                    <label for="reg-email">Email:</label>
                    <input type="email" id="reg-email" required>
                </div>
                <div class="form-group">
                    <label for="reg-password">Password:</label>
                    <input type="password" id="reg-password" required>
                </div>
                <button type="submit">Register</button>
            </form>
        </div>
    `;
    
    document.getElementById('register-form').addEventListener('submit', handleRegister);
}

// Handle registration
async function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('reg-username').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/users/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                username: username,
                email: email,
                password: password
            })
        });
        
        if (response.ok) {
            alert('Registration successful! Please log in.');
            showLogin();
        } else {
            alert('Registration failed. Username may already be taken.');
        }
    } catch (error) {
        console.error('Registration error:', error);
    }
}

// Logout
function logout() {
    localStorage.removeItem('token');
    currentUser = null;
    
    loginBtn.style.display = 'inline-block';
    registerBtn.style.display = 'inline-block';
    logoutBtn.style.display = 'none';
    
    updateCartCount();
    showHome();
}

// Check if user is logged in on page load
function checkAuthStatus() {
    const token = localStorage.getItem('token');
    if (token) {
        // Simple validation - in real app you'd decode the JWT or make an API call
        // For now, just assume the user is logged in if there's a token
        const storedUsername = localStorage.getItem('username');
        if (storedUsername) {
            currentUser = { username: storedUsername };
            loginBtn.style.display = 'none';
            registerBtn.style.display = 'none';
            logoutBtn.style.display = 'inline-block';
        }
    }
}

// Initialize the app when the page loads
window.onload = function() {
    checkAuthStatus();
    initApp();
};
