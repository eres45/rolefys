// ========================================
// PROFILE PAGE INTERACTIVITY
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    // Tab Switching Logic
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all buttons and contents
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            // Add active class to clicked button
            btn.classList.add('active');

            // Show corresponding content
            const tabId = btn.getAttribute('data-tab');
            const content = document.getElementById(tabId);
            if (content) {
                content.classList.add('active');
            }
        });
    });

    // Edit Profile Button (Mock)
    const editBtn = document.querySelector('.edit-profile-btn');
    if (editBtn) {
        editBtn.addEventListener('click', () => {
            // In a real app, this would open a modal or redirect to settings
            const notification = document.createElement('div');
            notification.className = 'notification notification-info';
            notification.textContent = 'Edit profile feature coming soon!';
            notification.style.cssText = `
                position: fixed;
                top: 24px;
                right: 24px;
                background: rgba(74, 127, 200, 0.95);
                color: white;
                padding: 1rem 1.5rem;
                border-radius: 12px;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
                font-weight: 500;
                z-index: 10000;
                animation: slideInRight 0.3s ease;
            `;
            document.body.appendChild(notification);

            setTimeout(() => {
                notification.style.opacity = '0';
                notification.style.transform = 'translateX(100%)';
                notification.style.transition = 'all 0.3s ease';
                setTimeout(() => notification.remove(), 300);
            }, 3000);
        });
    }

    // Create Character Button (Empty State)
    const createCharBtn = document.querySelector('.create-char-btn');
    if (createCharBtn) {
        createCharBtn.addEventListener('click', () => {
            window.location.href = 'create.html';
        });
    }

    // Sidebar AelinFR Button
    const aelinBtn = document.querySelectorAll('.nav-btn')[2]; // "AelinFR"
    if (aelinBtn) {
        aelinBtn.addEventListener('click', () => {
            // Reusing the notification style from editBtn if available, or creating new one
            const notification = document.createElement('div');
            notification.className = 'notification notification-info';
            notification.textContent = 'AelinFR profile coming soon!';
            notification.style.cssText = `
                position: fixed;
                top: 24px;
                right: 24px;
                background: rgba(74, 127, 200, 0.95);
                color: white;
                padding: 1rem 1.5rem;
                border-radius: 12px;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
                font-weight: 500;
                z-index: 10000;
                animation: slideInRight 0.3s ease;
            `;
            document.body.appendChild(notification);
            setTimeout(() => notification.remove(), 3000);
        });
    }

    console.log('Profile page loaded');
});
