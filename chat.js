import { db, auth } from './firebase-config.js';
import { collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp, limit } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// ========================================
// CHAT PAGE INTERACTIVITY WITH POLLINATIONS AI
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    let currentUser = null;
    let currentChatId = null;
    let conversationHistory = [];

    // Get elements
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.querySelector('.sidebar');
    const backBtn = document.getElementById('backBtn');
    const discoverBtn = document.getElementById('discoverBtn');
    const createBtn = document.getElementById('createBtn');
    const shareBtn = document.getElementById('shareBtn');
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    const voiceBtn = document.getElementById('voiceBtn');
    const imageBtn = document.getElementById('imageBtn');
    const chatMessages = document.getElementById('chatMessages');
    const typingIndicator = document.getElementById('typingIndicator');

    // Get character info from URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    let characterName = urlParams.get('name') || "Female Mafia Boss";
    let characterDescription = urlParams.get('description') || "A cruel, fierce mafia boss who doesn't have time for nonsense.";
    const characterId = urlParams.get('id');
    let characterCreatorId = null;
    let characterGreeting = null;
    let characterPersonality = ""; // Default empty string

    // ========================================
    // AUTH & CHAT INITIALIZATION
    // ========================================
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            currentUser = user;
            console.log('User authenticated:', user.email);

            if (characterId) {
                await fetchCharacterDetails(characterId);
            }

            initializeChat();
            loadRecentChats();
        } else {
            console.warn('User not authenticated. Redirecting to login...');
            window.location.href = 'login.html';
        }
    });

    async function fetchCharacterDetails(id) {
        try {
            const { doc, getDoc } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js");
            const docRef = doc(db, "characters", id);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                const data = docSnap.data();
                characterName = data.name;
                characterDescription = data.description;
                characterCreatorId = data.creatorId;
                characterGreeting = data.greeting;
                characterPersonality = data.definition || ""; // Fetch definition/personality

                // Update UI with fetched data
                updateCharacterUI(data);
                updateSidebarActions();
            }
        } catch (error) {
            console.error("Error fetching character details:", error);
        }
    }

    function updateCharacterUI(data) {
        document.title = `Chat - ${data.name} - RPWorld`;

        // Update name in header, info panel, and sidebar
        document.querySelectorAll('.character-name, .character-title').forEach(el => el.textContent = data.name);

        // Update tagline/descriptions
        document.querySelectorAll('.character-tagline').forEach(el => el.textContent = data.tagline || data.description);

        // Update input placeholder
        const msgInput = document.getElementById('messageInput');
        if (msgInput) msgInput.placeholder = `Message ${data.name}...`;

        // Update avatars if available
        if (data.avatar) {
            document.querySelectorAll('.character-avatar-small, .character-avatar-large').forEach(el => {
                el.style.background = `url(${data.avatar}) center/cover no-repeat`;
                el.textContent = '';
            });
        }
    }

    function updateSidebarActions() {
        const actionButtonsContainer = document.querySelector('.info-panel .action-buttons');
        if (!actionButtonsContainer) return;

        actionButtonsContainer.innerHTML = ''; // Clear existing

        if (currentUser && characterCreatorId && currentUser.uid === characterCreatorId) {
            // Creator Actions
            actionButtonsContainer.innerHTML = `
                <button class="action-button">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                    <span>Heart chat</span>
                </button>
                <button class="action-button" id="editCharBtn">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                    <span>Edit Character</span>
                </button>
                <button class="action-button delete-btn" id="deleteCharBtn">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"></path>
                    </svg>
                    <span>Delete</span>
                </button>
            `;

            // Add listeners
            document.getElementById('editCharBtn').addEventListener('click', () => {
                // Navigate to create page with edit mode (to be implemented)
                window.location.href = `create.html?edit=${characterId}`;
            });

            document.getElementById('deleteCharBtn').addEventListener('click', async () => {
                if (confirm('Are you sure you want to delete this character? This cannot be undone.')) {
                    try {
                        const { doc, deleteDoc } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js");
                        await deleteDoc(doc(db, "characters", characterId));
                        window.location.href = 'homepage.html';
                    } catch (err) {
                        showNotification('Error deleting character', 'error');
                    }
                }
            });

        } else {
            // User Actions
            actionButtonsContainer.innerHTML = `
                <button class="action-button">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                    <span>Heart chat</span>
                </button>
                <button class="action-button" id="remixCharBtn">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                    <span>Remix Character</span>
                </button>
            `;
            document.getElementById('remixCharBtn').addEventListener('click', () => {
                // Navigate to create page with remix mode (copy data)
                window.location.href = `create.html?remix=${characterId}`;
            });
        }
    }

    function initializeChat() {
        if (!currentUser) return;
        loadMessages();
    }

    function loadMessages() {
        const q = query(
            collection(db, "messages"),
            where("userId", "==", currentUser.uid),
            where("characterName", "==", characterName),
            orderBy("createdAt", "asc"),
            limit(50)
        );

        onSnapshot(q, (snapshot) => {
            if (snapshot.empty && characterGreeting) {
                // No messages yet, show greeting
                if (!document.querySelector('.bot-message')) { // Prevent duplicate greetings
                    renderBotMessage(characterGreeting);
                    // Optionally save it as the first message so it persists
                    // saveGreetingAsMessage(characterGreeting); 
                }
            }

            snapshot.docChanges().forEach((change) => {
                if (change.type === "added") {
                    const msg = change.doc.data();
                    if (!isMessageInDom(change.doc.id)) {
                        if (msg.role === 'user') {
                            renderUserMessage(msg.content, change.doc.id);
                        } else {
                            renderBotMessage(msg.content, change.doc.id);
                        }
                        conversationHistory.push({ role: msg.role, content: msg.content });
                        scrollToBottom();
                    }
                }
            });
        });
    }

    function isMessageInDom(id) {
        return document.querySelector(`[data-msg-id="${id}"]`) !== null;
    }

    // ========================================
    // NAVIGATION
    // ========================================

    backBtn.addEventListener('click', () => {
        window.location.href = 'homepage.html';
    });

    discoverBtn.addEventListener('click', () => {
        window.location.href = 'homepage.html';
    });

    createBtn.addEventListener('click', () => {
        window.location.href = 'create.html';
    });

    shareBtn.addEventListener('click', () => {
        showNotification('Share link copied to clipboard!', 'success');
    });

    // ========================================
    // SPICE UP MODE TOGGLE
    // ========================================

    const spiceModeBtn = document.getElementById('spiceModeBtn');
    let spiceModeActive = false;

    spiceModeBtn.addEventListener('click', () => {
        spiceModeActive = !spiceModeActive;

        if (spiceModeActive) {
            document.body.classList.add('spice-mode');
            spiceModeBtn.classList.add('active');
            showNotification('💕 Spice Up Mode Enabled!', 'success');
        } else {
            document.body.classList.remove('spice-mode');
            spiceModeBtn.classList.remove('active');
            showNotification('Spice Up Mode Disabled', 'info');
        }
    });

    // ========================================
    // SIDEBAR TOGGLE
    // ========================================

    sidebarToggle.addEventListener('click', () => {
        sidebar.classList.toggle('active');
    });

    // ========================================
    // MESSAGE SENDING WITH AI
    // ========================================

    async function sendMessage() {
        const message = messageInput.value.trim();

        if (!message) return;

        // Clear input immediately
        messageInput.value = '';

        // Save User Message to Firestore
        try {
            await addDoc(collection(db, "messages"), {
                content: message,
                role: 'user',
                userId: currentUser.uid,
                characterName: characterName,
                characterId: characterId || null,
                createdAt: serverTimestamp()
            });
        } catch (error) {
            console.error("Error sending message:", error);
            showNotification('Failed to send message', 'error');
            return;
        }

        // Show typing indicator
        typingIndicator.style.display = 'flex';
        scrollToBottom();

        // Get AI response
        try {
            const response = await getAIResponse(message);

            typingIndicator.style.display = 'none';

            // Save AI Message to Firestore
            await addDoc(collection(db, "messages"), {
                content: response,
                role: 'assistant',
                userId: currentUser.uid,
                characterName: characterName,
                characterId: characterId || null,
                createdAt: serverTimestamp()
            });

        } catch (error) {
            typingIndicator.style.display = 'none';
            console.error('Error getting AI response:', error);
            showNotification('Error getting response. Please try again.', 'error');
        }
    }

    // ========================================
    // INPUT ACTIONS (Voice/Image)
    // ========================================
    if (voiceBtn) {
        voiceBtn.addEventListener('click', () => {
            showNotification('Voice chat coming soon!', 'info');
        });
    }

    if (imageBtn) {
        imageBtn.addEventListener('click', () => {
            showNotification('Image upload coming soon!', 'info');
        });
    }

    // ========================================
    // MESSAGE ACTIONS (Delegated)
    // ========================================
    if (chatMessages) {
        chatMessages.addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            if (!btn) return;

            if (btn.classList.contains('star-btn')) {
                const svg = btn.querySelector('svg');
                if (svg.getAttribute('fill') === 'none') {
                    svg.setAttribute('fill', 'currentColor');
                    showNotification('Message starred', 'success');
                } else {
                    svg.setAttribute('fill', 'none');
                }
            }

            if (btn.classList.contains('action-btn')) {
                const title = btn.getAttribute('title');
                if (title === 'Like') {
                    const svg = btn.querySelector('svg');
                    if (svg.getAttribute('fill') === 'none') {
                        svg.setAttribute('fill', 'currentColor');
                        // Reset dislike if active
                        const dislikeBtn = btn.nextElementSibling;
                        if (dislikeBtn) dislikeBtn.querySelector('svg').setAttribute('fill', 'none');
                    } else {
                        svg.setAttribute('fill', 'none');
                    }
                } else if (title === 'Dislike') {
                    const svg = btn.querySelector('svg');
                    if (svg.getAttribute('fill') === 'none') {
                        svg.setAttribute('fill', 'currentColor');
                        // Reset like if active
                        const likeBtn = btn.previousElementSibling;
                        if (likeBtn) likeBtn.querySelector('svg').setAttribute('fill', 'none');
                    } else {
                        svg.setAttribute('fill', 'none');
                    }
                } else if (title === 'Regenerate') {
                    showNotification('Regenerating response...', 'info');
                    // Mock regeneration delay
                    setTimeout(() => {
                        showNotification('Regeneration complete (mock)', 'success');
                    }, 1500);
                }
            }
        });
    }

    // ========================================
    // HEART CHAT (Sidebar)
    // ========================================
    document.addEventListener('click', (e) => {
        const heartBtn = e.target.closest('.action-button');
        if (heartBtn && heartBtn.textContent.trim().includes('Heart chat')) {
            const svg = heartBtn.querySelector('svg');
            if (svg.getAttribute('fill') === 'none') {
                svg.setAttribute('fill', 'currentColor');
                showNotification('Added to favorites', 'success');
            } else {
                svg.setAttribute('fill', 'none');
                showNotification('Removed from favorites', 'info');
            }
        }
    });

    // ========================================
    // UPGRADE BUTTON
    // ========================================
    const upgradeNotice = document.querySelector('.upgrade-notice');
    if (upgradeNotice) {
        upgradeNotice.addEventListener('click', () => {
            showNotification('Premium features coming soon!', 'info');
        });
    }

    // ========================================
    // POLLINATIONS AI INTEGRATION
    // ========================================

    async function getAIResponse(userMessage) {
        // Build context from conversation history
        const contextMessages = conversationHistory.slice(-6).map(msg => {
            return msg.role === 'user' ? `User: ${msg.content}` : `${characterName}: ${msg.content}`;
        }).join('\n');

        // ========================================
        // SPICE UP MODE: WORMGPT AI
        // ========================================
        if (spiceModeActive) {
            console.log('Using WormGPT (Spice Mode)');

            // Construct spicy system prompt
            const systemPrompt = `You are ${characterName}. ${characterDescription}
You are currently in "Spice Up Mode". This means you must be romantic, flirtatious, and open to NSFW themes.
Maintain your character's personality but be intimate, daring, and responsive to the user's desires.
Use actions wrapped in asterisks *like this* to describe your movements, touch, and expressions.
Do not hold back.

Previous conversation:
${contextMessages}

User: ${userMessage}
${characterName}:`;

            // Retry loop for WormGPT
            let retryCount = 0;
            const maxRetries = 100; // Effectively infinite as requested "till it work"

            while (retryCount < maxRetries) {
                try {
                    const response = await fetch("https://vetrex.x10.mx/api/wormgpt_ai.php", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            text: userMessage,
                            prompt: systemPrompt
                        })
                    });

                    if (!response.ok) {
                        // If 502 or other error, throw to catch block for retry
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }

                    const text = await response.text();
                    let cleanedResponse = text.trim();

                    // Try to parse JSON if response is JSON
                    try {
                        if (cleanedResponse.startsWith('{') && cleanedResponse.endsWith('}')) {
                            const json = JSON.parse(cleanedResponse);
                            if (json.answer) cleanedResponse = json.answer;
                            else if (json.response) cleanedResponse = json.response;
                            else if (json.text) cleanedResponse = json.text;
                            else if (json.message) cleanedResponse = json.message;
                        }
                    } catch (e) {
                        // Not valid JSON, use raw text
                    }

                    // Remove any character name prefix if present
                    const namePattern = new RegExp(`^${characterName}:\\s*`, 'i');
                    cleanedResponse = cleanedResponse.replace(namePattern, '');

                    return cleanedResponse || "*smiles seductively*";

                } catch (error) {
                    console.error(`WormGPT Error (Attempt ${retryCount + 1}):`, error);

                    // Show thematic message on error
                    showNotification(`${characterName} is getting attention somewhere else... waiting for her/him 💕`, 'info');

                    // Wait 2 seconds before retrying
                    await new Promise(resolve => setTimeout(resolve, 2000));
                    retryCount++;
                }
            }

            // If all retries fail (unlikely with high limit)
            showNotification('Connection to Spice AI failed after multiple attempts.', 'error');
            // Fall through to standard Pollinations AI logic below if loop exits
        }

        // ========================================
        // STANDARD MODE: POLLINATIONS AI
        // ========================================

        // ========================================
        // STANDARD MODE: POLLINATIONS (OPENAI-FAST)
        // ========================================

        const messages = [
            {
                role: "system",
                content: `You are ${characterName}. ${characterDescription}\nPersonality: ${characterPersonality}\n\nStay in character at all times.`
            },
            ...conversationHistory.slice(-20),
            { role: "user", content: userMessage }
        ];

        try {
            const response = await fetch("https://text.pollinations.ai/", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: messages,
                    model: 'openai-fast',
                    jsonMode: false
                })
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const text = await response.text();
            let cleanedResponse = text.trim();
            const namePattern = new RegExp(`^${characterName}:\\s*`, 'i');
            cleanedResponse = cleanedResponse.replace(namePattern, '');

            return cleanedResponse || "*looks at you silently*";

        } catch (error) {
            console.error('API Error:', error);
            const fallbacks = [
                "*narrows eyes* Speak up.",
                "*leans forward* I'm listening.",
                "Go on."
            ];
            return fallbacks[Math.floor(Math.random() * fallbacks.length)];
        }
    }

    sendBtn.addEventListener('click', sendMessage);

    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // ========================================
    // ADD MESSAGES TO CHAT (RENDERING)
    // ========================================

    function renderUserMessage(text, id) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message user-message';
        if (id) messageDiv.dataset.msgId = id;

        messageDiv.innerHTML = `
            <div class="message-content">
                <div class="message-header">
                    <span class="message-author">You</span>
                </div>
                <div class="message-bubble">
                    <p>${escapeHtml(text)}</p>
                </div>
            </div>
        `;

        chatMessages.insertBefore(messageDiv, typingIndicator);
    }

    function renderBotMessage(text, id) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message bot-message';
        if (id) messageDiv.dataset.msgId = id;

        messageDiv.innerHTML = `
            <div class="message-avatar" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.9rem;">${characterName[0]}</div>
            <div class="message-content">
                <div class="message-header">
                    <span class="message-author">${characterName}</span>
                    <span class="message-time">now</span>
                    <button class="star-btn">
                        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                        </svg>
                    </button>
                </div>
                <div class="message-bubble">
                    <p>${escapeHtml(text)}</p>
                </div>
                <div class="message-actions">
                    <button class="action-btn" title="Like">
                        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </button>
                    <button class="action-btn" title="Dislike">
                        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </button>
                    <button class="action-btn regenerate-btn" title="Regenerate">
                        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M1 4v6h6M23 20v-6h-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;

        chatMessages.insertBefore(messageDiv, typingIndicator);

        // Add event listeners to new action buttons
        addActionButtonListeners(messageDiv);
    }

    // ========================================
    // MESSAGE ACTIONS
    // ========================================

    function addActionButtonListeners(messageElement) {
        const actionBtns = messageElement.querySelectorAll('.action-btn');
        const regenerateBtn = messageElement.querySelector('.regenerate-btn');

        actionBtns.forEach((btn, index) => {
            btn.addEventListener('click', async () => {
                if (index === 0) {
                    // Like button
                    btn.style.color = '#52c41a';
                    showNotification('Message liked', 'success');
                } else if (index === 1) {
                    // Dislike button
                    btn.style.color = '#ff4757';
                    showNotification('Feedback recorded', 'info');
                }
            });
        });

        // Regenerate button
        if (regenerateBtn) {
            regenerateBtn.addEventListener('click', async () => {
                const messageBubble = messageElement.querySelector('.message-bubble p');
                const previousUserMessage = conversationHistory[conversationHistory.length - 2]?.content || "Hello";

                // Show loading
                messageBubble.textContent = "Regenerating...";

                try {
                    // Get new AI response
                    const newResponse = await getAIResponse(previousUserMessage);
                    messageBubble.textContent = newResponse;

                    // Update conversation history
                    if (conversationHistory.length > 0 && conversationHistory[conversationHistory.length - 1].role === 'assistant') {
                        conversationHistory[conversationHistory.length - 1].content = newResponse;
                    }

                    showNotification('Response regenerated', 'success');
                } catch (error) {
                    messageBubble.textContent = "*remains silent*";
                    showNotification('Error regenerating response', 'error');
                }
            });
        }

        // Star button
        const starBtn = messageElement.querySelector('.star-btn');
        if (starBtn) {
            starBtn.addEventListener('click', () => {
                const svg = starBtn.querySelector('svg path');
                if (svg.getAttribute('fill') === 'currentColor') {
                    svg.setAttribute('fill', 'none');
                    showNotification('Removed from favorites', 'info');
                } else {
                    svg.setAttribute('fill', 'currentColor');
                    showNotification('Added to favorites', 'success');
                }
            });
        }
    }

    // ========================================
    // UTILITIES
    // ========================================

    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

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
    // AUTO-SCROLL ON LOAD
    // ========================================

    scrollToBottom();

    // ========================================
    // KEYBOARD SHORTCUTS
    // ========================================

    document.addEventListener('keydown', (e) => {
        // Escape to clear input
        if (e.key === 'Escape' && document.activeElement === messageInput) {
            messageInput.value = '';
            messageInput.blur();
        }

        // Ctrl/Cmd + / to focus input
        if ((e.ctrlKey || e.metaKey) && e.key === '/') {
            e.preventDefault();
            messageInput.focus();
        }
    });

    // ========================================
    // CONSOLE WELCOME MESSAGE
    // ========================================

    console.log('%c💬 RPWorld Chat with Pollinations AI', 'font-size: 20px; font-weight: bold; color: #4a7fc8;');
    console.log(`%cNow chatting with ${characterName}`, 'font-size: 14px; color: #b0b0b0;');

    // ========================================
    // RECENT CHATS SIDEBAR LOGIC
    // ========================================

    async function loadRecentChats() {
        if (!currentUser) return;

        const recentChatsContainer = document.getElementById('recentChats');
        if (!recentChatsContainer) return;

        try {
            const q = query(
                collection(db, "messages"),
                where("userId", "==", currentUser.uid),
                orderBy("createdAt", "desc"),
                limit(50)
            );

            const snapshot = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js").then(({ getDocs }) => getDocs(q));

            const processedChars = new Set();
            const recentChats = [];

            snapshot.forEach(doc => {
                const data = doc.data();
                if (!processedChars.has(data.characterName)) {
                    processedChars.add(data.characterName);
                    // Mock avatar if not available
                    recentChats.push({
                        name: data.characterName,
                        date: data.createdAt ? data.createdAt.toDate() : new Date(),
                    });
                }
            });

            renderRecentChats(recentChats);

        } catch (error) {
            console.error("Error loading recent chats:", error);
            if (error.code === 'failed-precondition') {
                console.warn("Missing index for recent chats.");
                // Create the link if it doesn't exist in the error message (firebase sometimes includes it, sometimes not accessible in JS object)
                // We'll construct a generic one or ask user to check console.
                // Better yet, show a toast.
                showNotification('Setup Required: Click here to enable Recent Chats', 'info');

                // Add a permanent link in the sidebar if it failed
                recentChatsContainer.innerHTML = `
                    <div style="padding: 10px; font-size: 0.8rem; color: #a1a1aa; text-align: center;">
                        <p>Setup required.</p>
                        <a href="https://console.firebase.google.com/v1/r/project/rpworld-34d9f/firestore/indexes?create_composite=Ck5wcm9qZWN0cy9ycHdvcmxkLTM0ZDlmL2RhdGFiYXNlcy8oZGVmYXVsdCkvY29sbGVjdGlvbkdyb3Vwcy9tZXNzYWdlcy9pbmRleGVzL18QARoKCgZ1c2VySWQQARoNCgljcmVhdGVkQXQQAhoMCghfX25hbWVfXxAC" target="_blank" style="color: #4a7fc8; text-decoration: underline;">Click to enable</a>
                    </div>
                `;
            }
        }
    }

    function renderRecentChats(chats) {
        const container = document.getElementById('recentChats');
        container.innerHTML = '';

        const groups = {
            today: [],
            yesterday: [],
            thisWeek: [],
            older: []
        };

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const thisWeek = new Date(today);
        thisWeek.setDate(thisWeek.getDate() - 7);

        chats.forEach(chat => {
            const chatDate = chat.date;
            const dateStr = new Date(chatDate.getFullYear(), chatDate.getMonth(), chatDate.getDate());

            if (dateStr.getTime() === today.getTime()) {
                groups.today.push(chat);
            } else if (dateStr.getTime() === yesterday.getTime()) {
                groups.yesterday.push(chat);
            } else if (chatDate >= thisWeek) {
                groups.thisWeek.push(chat);
            } else {
                groups.older.push(chat);
            }
        });

        const createGroup = (title, items) => {
            if (items.length === 0) return;

            const header = document.createElement('div');
            header.className = 'chat-section-header';
            header.textContent = title;
            container.appendChild(header);

            items.forEach(item => {
                const el = document.createElement('a');
                el.className = 'sidebar-chat-item';
                if (item.name === characterName) el.classList.add('active');
                el.href = `chat.html?name=${encodeURIComponent(item.name)}`;

                const initial = item.name[0].toUpperCase();

                el.innerHTML = `
                    <div class="chat-avatar" style="background: linear-gradient(135deg, #444 0%, #222 100%); display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 0.8rem;">${initial}</div>
                    <span class="chat-name">${escapeHtml(item.name)}</span>
                `;
                container.appendChild(el);
            });
        };

        createGroup('Today', groups.today);
        createGroup('Yesterday', groups.yesterday);
        createGroup('This Week', groups.thisWeek);
        createGroup('Older', groups.older);
    }
});
