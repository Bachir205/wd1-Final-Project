// Load and display listings from Firestore on homepage
// This file should be added to index.html

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getFirestore, collection, query, orderBy, limit, getDocs, where } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Load listings when page loads
document.addEventListener('DOMContentLoaded', () => {
    loadListings();
});

async function loadListings(filters = {}) {
    const cardList = document.querySelector('.card-list');
    
    if (!cardList) {
        console.error('Card list element not found');
        return;
    }

    // Show loading state
    cardList.innerHTML = '<div class="loading">Loading listings...</div>';

    try {
        // Build query
        let q = query(
            collection(db, 'listings'),
            where('status', '==', 'active'),
            orderBy('createdAt', 'desc'),
            limit(20)
        );

        // Apply filters if provided
        if (filters.category) {
            q = query(
                collection(db, 'listings'),
                where('status', '==', 'active'),
                where('category', '==', filters.category),
                orderBy('createdAt', 'desc'),
                limit(20)
            );
        }

        if (filters.location) {
            q = query(
                collection(db, 'listings'),
                where('status', '==', 'active'),
                where('location', '==', filters.location),
                orderBy('createdAt', 'desc'),
                limit(20)
            );
        }

        const querySnapshot = await getDocs(q);

        // Clear loading message
        cardList.innerHTML = '';

        if (querySnapshot.empty) {
            cardList.innerHTML = `
                <div class="no-listings">
                    <p>No listings found. Be the first to post!</p>
                </div>
            `;
            return;
        }

        // Display each listing
        querySnapshot.forEach((doc) => {
            const listing = doc.data();
            const listingId = doc.id;
            
            const card = createListingCard(listing, listingId);
            cardList.appendChild(card);
        });

    } catch (error) {
        console.error('Error loading listings:', error);
        cardList.innerHTML = `
            <div class="error-message">
                <p>Error loading listings. Please refresh the page.</p>
            </div>
        `;
    }
}

function createListingCard(listing, listingId) {
    const card = document.createElement('div');
    card.className = 'card';
    
    card.innerHTML = `
        <a href="./src/pages/product-detail.html?id=${listingId}">
            <img src="${listing.imageUrl || 'https://via.placeholder.com/207x165'}" alt="${listing.title}">
            <div class="card_price">
                <a href="./src/pages/product-detail.html?id=${listingId}">${formatPrice(listing.price)} CFA</a>
            </div>
            <div class="card_description">
                <a href="./src/pages/product-detail.html?id=${listingId}">${listing.title}</a>
            </div>
            <div class="card_location">${listing.location}</div>
        </a>
    `;
    
    return card;
}

function formatPrice(price) {
    return new Intl.NumberFormat('fr-FR').format(price);
}

// Filter functionality
function setupFilters() {
    const categorySelect = document.getElementById('category');
    const locationSelect = document.getElementById('localisation');
    const applyButton = document.getElementById('apply');
    const resetButton = document.getElementById('reset');

    if (applyButton) {
        applyButton.addEventListener('click', () => {
            const filters = {
                category: categorySelect?.value || '',
                location: locationSelect?.value || ''
            };
            loadListings(filters);
        });
    }

    if (resetButton) {
        resetButton.addEventListener('click', () => {
            if (categorySelect) categorySelect.value = '';
            if (locationSelect) locationSelect.value = '';
            loadListings();
        });
    }
}

// Search functionality
function setupSearch() {
    const searchInput = document.getElementById('research');
    
    if (searchInput) {
        searchInput.addEventListener('keypress', async (e) => {
            if (e.key === 'Enter') {
                const searchTerm = searchInput.value.trim().toLowerCase();
                if (searchTerm) {
                    await searchListings(searchTerm);
                }
            }
        });
    }
}

async function searchListings(searchTerm) {
    const cardList = document.querySelector('.card-list');
    cardList.innerHTML = '<div class="loading">Searching...</div>';

    try {
        const querySnapshot = await getDocs(collection(db, 'listings'));
        const results = [];

        querySnapshot.forEach((doc) => {
            const listing = doc.data();
            const title = listing.title.toLowerCase();
            const description = listing.description.toLowerCase();
            
            if (title.includes(searchTerm) || description.includes(searchTerm)) {
                results.push({ id: doc.id, ...listing });
            }
        });

        cardList.innerHTML = '';

        if (results.length === 0) {
            cardList.innerHTML = `
                <div class="no-listings">
                    <p>No listings found for "${searchTerm}"</p>
                </div>
            `;
            return;
        }

        results.forEach((listing) => {
            const card = createListingCard(listing, listing.id);
            cardList.appendChild(card);
        });

    } catch (error) {
        console.error('Error searching:', error);
        cardList.innerHTML = '<div class="error-message">Search error. Please try again.</div>';
    }
}

// Initialize filters and search
setupFilters();
setupSearch();

// Export functions for use in other scripts
export { loadListings, createListingCard };