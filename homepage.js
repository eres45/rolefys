import { db, auth } from './firebase-config.js';
import { collection, getDocs, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// ========================================
// HOMEPAGE INTERACTIVITY
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    // Get elements
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.querySelector('.sidebar');
    const createBtn = document.getElementById('createBtn');
    const searchBtn = document.getElementById('searchBtn');
    const themeToggle = document.getElementById('themeToggle');
    const sidebarSearch = document.getElementById('sidebarSearch');
    const characterCardsContainer = document.querySelector('.cards-row'); // Assuming first row is for characters
    const sceneCards = document.querySelectorAll('.scene-card');
    const bookmarks = document.querySelectorAll('.bookmark-icon');

    // Auth State
    onAuthStateChanged(auth, (user) => {
        if (user) {
            console.log('User authenticated:', user.email);
            updateUserProfile(user);
        } else {
            console.warn('User not authenticated. Redirecting to login...');
            window.location.href = 'login.html';
        }
    });

    function updateUserProfile(user) {
        const userNameElements = document.querySelectorAll('.user-name');
        const userAvatarElements = document.querySelectorAll('.user-avatar');

        userNameElements.forEach(el => el.textContent = user.email.split('@')[0]);
        userAvatarElements.forEach(el => el.textContent = user.email[0].toUpperCase());
    }

    // ========================================
    // FETCH CHARACTERS FROM FIRESTORE
    // ========================================
    async function fetchCharacters() {
        try {
            const q = query(collection(db, "characters"), orderBy("createdAt", "desc"), limit(20));
            const querySnapshot = await getDocs(q);

            // Clear existing static cards if any (optional, or append)
            // characterCardsContainer.innerHTML = ''; 

            querySnapshot.forEach((doc) => {
                const char = doc.data();
                const card = createCharacterCard(char, doc.id);
                characterCardsContainer.prepend(card); // Add new ones to the top
            });

            // Re-attach event listeners to new cards
            attachCardListeners();

        } catch (error) {
            console.error("Error fetching characters:", error);
            showNotification('Error loading characters', 'error');
        }
    }

    function createCharacterCard(char, id) {
        const card = document.createElement('div');
        card.className = 'character-card';
        card.dataset.id = id;

        // Use default image if no avatar
        const imageUrl = char.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + char.name;

        card.innerHTML = `
            <img src="${imageUrl}" alt="${char.name}" class="card-image" loading="lazy">
            <div class="card-content">
                <h3 class="card-title">${char.name}</h3>
                <p class="card-description">${char.tagline || char.description}</p>
                <div class="card-footer">
                    <span class="creator">@${char.creatorName || 'user'}</span>
                    <div class="stats">
                        <svg class="icon-small" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                        </svg>
                        ${formatNumber(char.stats?.chats || 0)}
                    </div>
                </div>
            </div>
        `;
        return card;
    }

    // Call fetch
    fetchCharacters();

    // ========================================
    // SIDEBAR TOGGLE
    // ========================================
    sidebarToggle.addEventListener('click', () => {
        sidebar.classList.toggle('collapsed');
    });

    // Mobile sidebar toggle
    if (window.innerWidth <= 968) {
        const menuBtn = document.createElement('button');
        menuBtn.className = 'mobile-menu-btn';
        menuBtn.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none">
                <path d="M3 12h18M3 6h18M3 18h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
        `;
        document.querySelector('.top-bar').prepend(menuBtn);

        menuBtn.addEventListener('click', () => {
            sidebar.classList.toggle('active');
        });
    }

    // ========================================
    // SIDEBAR NAVIGATION
    // ========================================
    const discoverBtn = document.querySelector('.nav-btn.active'); // Currently "Discover"
    if (discoverBtn) {
        discoverBtn.addEventListener('click', () => {
            // Refresh feed or reload page
            window.location.reload();
        });
    }

    const aelinBtn = document.querySelectorAll('.nav-btn')[2]; // "AelinFR"
    if (aelinBtn) {
        aelinBtn.addEventListener('click', () => {
            showNotification('AelinFR profile coming soon!', 'info');
        });
    }

    // ========================================
    // DROPDOWN ITEMS
    // ========================================
    const dropdownItems = document.querySelectorAll('.dropdown-item');
    dropdownItems.forEach(item => {
        const text = item.querySelector('span')?.textContent;
        if (text === 'Settings' || text === 'Policies') {
            item.addEventListener('click', () => {
                showNotification(`${text} feature coming soon!`, 'info');
            });
        }
    });

    // ========================================
    // CREATE BUTTON
    // ========================================
    createBtn.addEventListener('click', () => {
        window.location.href = 'create.html';
    });

    // ========================================
    // SEARCH FUNCTIONALITY
    // ========================================
    searchBtn.addEventListener('click', () => {
        sidebarSearch.focus();
    });

    sidebarSearch.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const cards = document.querySelectorAll('.character-card');

        cards.forEach(card => {
            const title = card.querySelector('.card-title').textContent.toLowerCase();
            if (title.includes(query)) {
                card.style.display = 'block';
            } else {
                card.style.display = 'none';
            }
        });
    });

    // ========================================
    // THEME TOGGLE
    // ========================================
    themeToggle.addEventListener('click', () => {
        showNotification('Theme switching coming soon!', 'info');
    });

    // ========================================
    // CHARACTER CARDS INTERACTION
    // ========================================
    function attachCardListeners() {
        const characterCards = document.querySelectorAll('.character-card');

        characterCards.forEach(card => {
            // Remove old listeners to prevent duplicates if called multiple times
            const newCard = card.cloneNode(true);
            card.parentNode.replaceChild(newCard, card);

            newCard.addEventListener('click', (e) => {
                if (!e.target.closest('.bookmark-icon')) {
                    const title = newCard.querySelector('.card-title').textContent;
                    const description = newCard.querySelector('.card-description')?.textContent || '';

                    showNotification(`Opening chat with ${title}...`, 'success');

                    setTimeout(() => {
                        const params = new URLSearchParams({
                            name: title,
                            description: description,
                            id: newCard.dataset.id || ''
                        });
                        window.location.href = `chat.html?${params.toString()}`;
                    }, 500);
                }
            });

            newCard.addEventListener('mouseenter', () => {
                newCard.style.transform = 'translateY(-4px) scale(1.01)';
            });

            newCard.addEventListener('mouseleave', () => {
                newCard.style.transform = '';
            });
        });
    }

    // Initial attachment for static cards
    attachCardListeners();

    // ========================================
    // SCENE CARDS INTERACTION
    // ========================================
    sceneCards.forEach(card => {
        card.addEventListener('click', (e) => {
            if (!e.target.closest('.bookmark-icon')) {
                const title = card.querySelector('.scene-title').textContent;
                showNotification(`Opening scene: ${title}...`, 'success');

                setTimeout(() => {
                    window.location.href = 'chat.html';
                }, 500);
            }
        });
    });

    // ========================================
    // BOOKMARK FUNCTIONALITY
    // ========================================
    bookmarks.forEach(bookmark => {
        bookmark.addEventListener('click', (e) => {
            e.stopPropagation();
            bookmark.classList.toggle('filled');

            const isFilled = bookmark.classList.contains('filled');
            const svg = bookmark.querySelector('svg');

            if (isFilled) {
                svg.setAttribute('fill', 'currentColor');
                showNotification('Added to bookmarks', 'success');
            } else {
                svg.setAttribute('fill', 'none');
                showNotification('Removed from bookmarks', 'info');
            }
        });
    });

    // ========================================
    // NOTIFICATION SYSTEM
    // ========================================
    function showNotification(message, type = 'info') {
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }

        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        document.body.appendChild(notification);

        let backgroundColor, color;
        switch (type) {
            case 'success':
                backgroundColor = 'rgba(82, 196, 26, 0.95)';
                color = '#ffffff';
                break;
            case 'error':
                backgroundColor = 'rgba(255, 71, 87, 0.95)';
                color = '#ffffff';
                break;
            default:
                backgroundColor = 'rgba(74, 127, 200, 0.95)';
                color = '#ffffff';
        }

        notification.style.cssText = `
            position: fixed;
            top: 24px;
            right: 24px;
            background: ${backgroundColor};
            color: ${color};
            padding: 1rem 1.5rem;
            border-radius: 12px;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
            font-weight: 500;
            z-index: 10000;
            animation: slideInRight 0.3s ease, slideOutRight 0.3s ease 2.7s;
            max-width: 400px;
        `;

        if (!document.getElementById('notification-animations')) {
            const animStyle = document.createElement('style');
            animStyle.id = 'notification-animations';
            animStyle.textContent = `
                @keyframes slideInRight {
                    from { transform: translateX(400px); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes slideOutRight {
                    from { transform: translateX(0); opacity: 1; }
                    to { transform: translateX(400px); opacity: 0; }
                }
            `;
            document.head.appendChild(animStyle);
        }

        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    // ========================================
    // LAZY LOADING FOR IMAGES
    // ========================================
    const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.style.opacity = '1';
                imageObserver.unobserve(img);
            }
        });
    });

    document.querySelectorAll('.card-image').forEach(img => {
        img.style.opacity = '0';
        img.style.transition = 'opacity 0.3s ease';
        imageObserver.observe(img);
    });

    // ========================================
    // SMOOTH SCROLL
    // ========================================
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // ========================================
    // KEYBOARD SHORTCUTS
    // ========================================
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            sidebarSearch.focus();
        }
        if (e.key === 'Escape' && document.activeElement === sidebarSearch) {
            sidebarSearch.value = '';
            sidebarSearch.blur();
        }
    });

    // ========================================
    // WELCOME ANIMATION
    // ========================================
    const sections = document.querySelectorAll('.section');
    sections.forEach((section, index) => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';

        setTimeout(() => {
            section.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
            section.style.opacity = '1';
            section.style.transform = 'translateY(0)';
        }, index * 100);
    });

    // ========================================
    // CONSOLE WELCOME MESSAGE
    // ========================================
    console.log('%c🚀 RPWorld Homepage', 'font-size: 20px; font-weight: bold; color: #4a7fc8;');
    console.log('%cWelcome to your personalized character discovery feed!', 'font-size: 14px; color: #b0b0b0;');

    // ========================================
    // PROFILE DROPDOWN
    // ========================================
    const userInfoToggle = document.getElementById('userInfoToggle');
    const profileDropdown = document.getElementById('profileDropdown');
    const logoutBtn = document.getElementById('logoutBtn');

    if (userInfoToggle && profileDropdown) {
        userInfoToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            profileDropdown.classList.toggle('show');
            userInfoToggle.classList.toggle('active');
        });

        document.addEventListener('click', (e) => {
            if (!profileDropdown.contains(e.target) && !userInfoToggle.contains(e.target)) {
                profileDropdown.classList.remove('show');
                userInfoToggle.classList.remove('active');
            }
        });

        // Logout functionality
        if (logoutBtn) {
            logoutBtn.addEventListener('click', async () => {
                showNotification('Logging out...', 'info');
                try {
                    await signOut(auth);
                    window.location.href = 'login.html';
                } catch (error) {
                    console.error('Logout Error:', error);
                    showNotification('Error logging out', 'error');
                }
            });
        }
    }
});

// ========================================
// UTILITY FUNCTIONS
// ========================================

function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'm';
    }
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
}
