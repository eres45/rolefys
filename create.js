import { db, auth } from './firebase-config.js';
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const avatarInput = document.getElementById('avatarInput');
    const avatarPreview = document.getElementById('avatarPreview');
    const avatarPlaceholder = document.getElementById('avatarPlaceholder');
    const avatarWrapper = document.getElementById('avatarWrapper');
    const editAvatarBtn = document.getElementById('editAvatarBtn');

    const charName = document.getElementById('charName');
    const charTagline = document.getElementById('charTagline');
    const charDescription = document.getElementById('charDescription');
    const charGreeting = document.getElementById('charGreeting');
    const charDefinition = document.getElementById('charDefinition');
    const charTags = document.getElementById('charTags');

    const moreOptionsBtn = document.getElementById('moreOptionsBtn');
    const moreOptionsContent = document.getElementById('moreOptionsContent');

    const visibilitySelect = document.getElementById('visibilitySelect');
    const visibilityOptions = visibilitySelect.querySelector('.select-options');
    const visibilityTrigger = visibilitySelect.querySelector('.select-trigger span');

    const generateBtn = document.getElementById('generateBtn');
    const saveBtn = document.getElementById('saveBtn');

    let currentUser = null;
    let selectedVisibility = 'public';
    let avatarBase64 = null;

    // Auth Check
    onAuthStateChanged(auth, (user) => {
        if (user) {
            currentUser = user;
        } else {
            window.location.href = 'login.html';
        }
    });

    // ==========================================
    // AVATAR HANDLING (Base64)
    // ==========================================
    function handleImageUpload(file) {
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                avatarBase64 = e.target.result;
                avatarPreview.src = avatarBase64;
                avatarPreview.style.display = 'block';
                avatarPlaceholder.style.display = 'none';
            };
            reader.readAsDataURL(file);
        }
    }

    avatarWrapper.addEventListener('click', () => avatarInput.click());
    editAvatarBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        avatarInput.click();
    });

    avatarInput.addEventListener('change', (e) => {
        handleImageUpload(e.target.files[0]);
        setTimeout(saveDraft, 100); // Wait for base64 conversion
    });

    // ==========================================
    // CHARACTER COUNTERS
    // ==========================================
    function updateCount(input, max) {
        const counter = input.nextElementSibling;
        if (counter && counter.classList.contains('char-count')) {
            counter.textContent = `${input.value.length}/${max}`;
        }
    }

    // ==========================================
    // DRAFT SAVING (LOCAL STORAGE)
    // ==========================================
    const DRAFT_KEY = 'rpworld_char_draft';

    function saveDraft() {
        const draft = {
            name: charName.value,
            tagline: charTagline.value,
            description: charDescription.value,
            greeting: charGreeting.value,
            definition: charDefinition.value,
            tags: charTags.value,
            visibility: selectedVisibility,
            avatar: avatarBase64
        };
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    }

    function loadDraft() {
        // Check for URL params first (Edit/Remix mode takes precedence over draft)
        const urlParams = new URLSearchParams(window.location.search);
        const editId = urlParams.get('edit');
        const remixId = urlParams.get('remix');

        if (editId || remixId) {
            const docId = editId || remixId;
            loadCharacterData(docId, !!editId); // Pass true if editing
            return; // Skip loading draft
        }

        const saved = localStorage.getItem(DRAFT_KEY);
        if (saved) {
            try {
                const draft = JSON.parse(saved);
                if (draft.name) charName.value = draft.name;
                if (draft.tagline) charTagline.value = draft.tagline;
                if (draft.description) charDescription.value = draft.description;
                if (draft.greeting) charGreeting.value = draft.greeting;
                if (draft.definition) charDefinition.value = draft.definition;
                if (draft.tags) charTags.value = draft.tags;

                if (draft.visibility) {
                    selectedVisibility = draft.visibility;
                    // Update visibility UI (simplified for now, just text)
                    if (visibilityTrigger) {
                        visibilityTrigger.textContent = selectedVisibility.charAt(0).toUpperCase() + selectedVisibility.slice(1);
                    }
                }

                if (draft.avatar) {
                    avatarBase64 = draft.avatar;
                    avatarPreview.src = avatarBase64;
                    avatarPreview.style.display = 'block';
                    avatarPlaceholder.style.display = 'none';
                }

                // Update counters
                [charName, charTagline, charDescription, charGreeting, charDefinition].forEach(input => {
                    if (input) updateCount(input, input.getAttribute('maxlength'));
                });
            } catch (e) {
                console.error('Error loading draft:', e);
            }
        }
    }

    async function loadCharacterData(id, isEdit) {
        try {
            const { doc, getDoc } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js");
            const docRef = doc(db, "characters", id);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                const data = docSnap.data();

                // Populate form
                charName.value = data.name || "";
                charTagline.value = data.tagline || "";
                charDescription.value = data.description || "";
                charGreeting.value = data.greeting || "";
                charDefinition.value = data.definition || "";
                charTags.value = data.tags ? data.tags.join(', ') : "";

                if (data.visibility) {
                    selectedVisibility = data.visibility;
                    if (visibilityTrigger) {
                        visibilityTrigger.textContent = selectedVisibility.charAt(0).toUpperCase() + selectedVisibility.slice(1);
                    }
                }

                if (data.avatar) {
                    avatarBase64 = data.avatar;
                    avatarPreview.src = avatarBase64;
                    avatarPreview.style.display = 'block';
                    avatarPlaceholder.style.display = 'none';
                }

                // Update counters
                [charName, charTagline, charDescription, charGreeting, charDefinition].forEach(input => {
                    if (input) updateCount(input, input.getAttribute('maxlength'));
                });

                if (isEdit) {
                    saveBtn.textContent = 'Save Changes';
                    saveBtn.dataset.editId = id; // Store ID for save handler
                    document.title = `Edit ${data.name} - RPWorld`;
                } else {
                    // Remix mode: It's a new character based on this one
                    saveBtn.textContent = 'Create Remix';
                    document.title = `Remix ${data.name} - RPWorld`;
                }

            } else {
                // showNotification('Character not found', 'error');
                console.error('Character not found');
            }
        } catch (error) {
            console.error("Error loading character:", error);
            // showNotification('Error loading character data', 'error');
        }
    }

    // Load draft on startup
    loadDraft();

    // Save on input
    [charName, charTagline, charDescription, charGreeting, charDefinition, charTags].forEach(input => {
        if (input) {
            input.addEventListener('input', () => {
                updateCount(input, input.getAttribute('maxlength'));
                saveDraft();
            });
        }
    });

    // Save visibility change
    const originalVisibilityHandler = (e) => { /* ... */ }; // We need to hook into existing listener or add new one

    // ==========================================
    // GREETING HELPERS
    // ==========================================
    const addGreetingBtn = document.querySelector('.add-greeting-btn');
    if (addGreetingBtn) {
        addGreetingBtn.addEventListener('click', () => {
            const greetings = document.querySelectorAll('textarea[id^="charGreeting"]');
            if (greetings.length >= 5) {
                showNotification('Maximum 5 greetings allowed', 'info');
                return;
            }

            const newGreeting = document.createElement('div');
            newGreeting.className = 'form-group';
            newGreeting.innerHTML = `
                <label>Greeting ${greetings.length + 1}</label>
                <textarea id="charGreeting${greetings.length + 1}" 
                    placeholder="Another way your character might start a conversation..." 
                    rows="4" maxlength="4096"></textarea>
                <div class="char-count">0/4096</div>
            `;

            // Insert before the button
            addGreetingBtn.parentNode.insertBefore(newGreeting, addGreetingBtn);

            // Add listener to new textarea
            const textarea = newGreeting.querySelector('textarea');
            textarea.addEventListener('input', () => {
                updateCount(textarea, 4096);
                saveDraft();
            });
        });
    }

    // ==========================================
    // VOICE & OPTIONS
    // ==========================================
    const voiceSelect = document.querySelector('.select-input');
    if (voiceSelect) {
        voiceSelect.addEventListener('click', () => {
            showNotification('Voice selection coming soon!', 'info');
        });
    }

    const bestPracticesLink = document.querySelector('.link');
    if (bestPracticesLink && bestPracticesLink.textContent.includes('Best practices')) {
        bestPracticesLink.addEventListener('click', (e) => {
            e.preventDefault();
            showNotification('Guide coming soon!', 'info');
        });
    }

    // ==========================================
    // MESSAGE HELPERS
    // ==========================================
    const msgBtns = document.querySelectorAll('.msg-btn');
    msgBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const text = btn.textContent.trim();
            const definition = document.getElementById('charDefinition');
            let insertText = '';

            if (text.includes('User message')) insertText = '{{user}}: ';
            else if (text.includes('Character message')) insertText = '{{char}}: ';
            else if (text.includes('End of dialog')) insertText = '\nEND_OF_DIALOG\n';

            if (definition && insertText) {
                const start = definition.selectionStart;
                const end = definition.selectionEnd;
                const value = definition.value;

                definition.value = value.substring(0, start) + insertText + value.substring(end);
                definition.focus();
                definition.selectionStart = definition.selectionEnd = start + insertText.length;

                updateCount(definition, 32000);
                saveDraft();
            }
        });
    });


    // ==========================================
    // MORE OPTIONS TOGGLE
    // ==========================================
    moreOptionsBtn.addEventListener('click', () => {
        moreOptionsBtn.classList.toggle('active');
        moreOptionsContent.classList.toggle('show');
    });

    // ==========================================
    // VISIBILITY DROPDOWN
    // ==========================================
    visibilitySelect.addEventListener('click', () => {
        visibilitySelect.classList.toggle('open');
    });

    document.querySelectorAll('.option').forEach(option => {
        option.addEventListener('click', (e) => {
            e.stopPropagation();
            selectedVisibility = option.dataset.value;

            // Update UI
            const icon = option.querySelector('svg').cloneNode(true);
            const text = option.textContent.trim();

            const trigger = visibilitySelect.querySelector('.select-trigger');
            trigger.innerHTML = '';
            trigger.appendChild(icon);
            const span = document.createElement('span');
            span.textContent = text;
            trigger.appendChild(span);

            const arrow = document.createElement('div');
            arrow.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="arrow"><path d="M6 9l6 6 6-6"/></svg>`;
            trigger.appendChild(arrow.firstChild);

            visibilitySelect.classList.remove('open');
            saveDraft();
        });
    });

    document.addEventListener('click', (e) => {
        if (!visibilitySelect.contains(e.target)) {
            visibilitySelect.classList.remove('open');
        }
    });

    // ==========================================
    // GENERATE WITH AI - IMPROVED VERSION
    // ==========================================
    generateBtn.addEventListener('click', async () => {
        // Create modal for character info
        const modal = createModal();
        document.body.appendChild(modal);

        const modalName = modal.querySelector('#modalCharName');
        const modalOrigin = modal.querySelector('#modalOrigin');
        const modalContinue = modal.querySelector('#modalContinue');
        const modalCancel = modal.querySelector('#modalCancel');

        modalContinue.addEventListener('click', async () => {
            const characterName = modalName.value.trim();
            const origin = modalOrigin.value.trim();

            if (!characterName) {
                alert('Please enter a character name');
                return;
            }

            // Show loading state in modal
            const modalContent = modal.querySelector('div');
            modalContent.innerHTML = `
                <div class="ai-loader-container">
                    <div class="ai-loader">
                        <div class="ai-loader-ring"></div>
                        <div class="ai-loader-core"></div>
                    </div>
                    <div class="loading-text">Generating ${characterName}...</div>
                    <div class="loading-subtext">Crafting personality, backstory, and dialogue style based on ${origin || 'your request'}.</div>
                </div>
            `;

            await generateCharacterWithAI(characterName, origin);
            modal.remove();
        });

        modalCancel.addEventListener('click', () => {
            modal.remove();
        });
    });

    function createModal() {
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
        `;

        modal.innerHTML = `
            <div style="
                background: #1a1a1a;
                border: 1px solid #3f3f46;
                border-radius: 12px;
                padding: 2rem;
                max-width: 500px;
                width: 90%;
            ">
                <h2 style="margin-bottom: 1.5rem; font-size: 1.25rem;">Generate Character with AI</h2>
                
                <div style="margin-bottom: 1.5rem;">
                    <label style="display: block; margin-bottom: 0.5rem; font-size: 0.875rem; font-weight: 600;">Character Name</label>
                    <input type="text" id="modalCharName" placeholder="e.g. Naruto Uzumaki" style="
                        width: 100%;
                        background: transparent;
                        border: 1px solid #27272a;
                        border-radius: 8px;
                        padding: 0.75rem 1rem;
                        color: white;
                        font-family: inherit;
                    ">
                </div>

                <div style="margin-bottom: 2rem;">
                    <label style="display: block; margin-bottom: 0.5rem; font-size: 0.875rem; font-weight: 600;">Origin / Source</label>
                    <input type="text" id="modalOrigin" placeholder="e.g. Naruto anime, Marvel Comics, real person" style="
                        width: 100%;
                        background: transparent;
                        border: 1px solid #27272a;
                        border-radius: 8px;
                        padding: 0.75rem 1rem;
                        color: white;
                        font-family: inherit;
                    ">
                    <p style="font-size: 0.75rem; color: #a1a1aa; margin-top: 0.5rem;">Helps AI understand the character better (anime, game, movie, real person, etc.)</p>
                </div>

                <div style="display: flex; gap: 1rem; justify-content: flex-end;">
                    <button id="modalCancel" style="
                        background: transparent;
                        border: 1px solid #3f3f46;
                        padding: 0.625rem 1.25rem;
                        border-radius: 8px;
                        color: white;
                        cursor: pointer;
                        font-weight: 500;
                    ">Cancel</button>
                    <button id="modalContinue" style="
                        background: white;
                        border: none;
                        padding: 0.625rem 1.25rem;
                        border-radius: 8px;
                        color: black;
                        cursor: pointer;
                        font-weight: 600;
                    ">Continue</button>
                </div>
            </div>
        `;

        return modal;
    }

    async function generateCharacterWithAI(characterName, origin) {
        generateBtn.disabled = true;
        generateBtn.innerHTML = 'Generating...';

        try {
            const prompt = `You are a character data generator. Generate detailed, accurate information for the character "${characterName}"${origin ? ` from ${origin}` : ''}.

Based on your knowledge of this character, create:
1. A short tagline (max 50 chars) that captures their essence
2. A description (max 500 chars) in first-person, as if the character is describing themselves
3. A greeting message (max 200 chars) that sounds exactly like how this character would speak
4. A detailed definition (max 1000 chars) including:
   - Their personality traits and quirks
   - How they talk and mannerisms
   - Key backstory elements
   - Example dialogue that shows their speech pattern

Make it as authentic as possible to how this character actually is. Return ONLY valid JSON in this exact format:
{
  "tagline": "short tagline here",
  "description": "first person description here",
  "greeting": "character's greeting here",
  "definition": "detailed backstory and personality here"
}`;

            const response = await fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`);
            const text = await response.text();

            console.log('AI Response:', text);

            // Try to parse JSON from response
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const data = JSON.parse(jsonMatch[0]);

                // Fill in the form fields
                charName.value = characterName;
                charTagline.value = data.tagline || '';
                charDescription.value = data.description || '';
                charGreeting.value = data.greeting || '';
                charDefinition.value = data.definition || '';

                // Update counters
                [charName, charTagline, charDescription, charGreeting, charDefinition].forEach(input => {
                    updateCount(input, input.getAttribute('maxlength'));
                });

                // Auto-generate avatar if none exists
                if (!avatarBase64) {
                    const avatarUrl = `https://image.pollinations.ai/prompt/anime%20style%20portrait%20of%20${encodeURIComponent(characterName)}${origin ? '%20from%20' + encodeURIComponent(origin) : ''}?width=300&height=300&nologo=true`;

                    try {
                        const imgResp = await fetch(avatarUrl);
                        const blob = await imgResp.blob();
                        handleImageUpload(blob);
                    } catch (err) {
                        console.error('Avatar generation failed:', err);
                    }
                }

                showNotification('Character generated successfully!', 'success');
                saveDraft();
            } else {
                throw new Error('Invalid AI response format');
            }

        } catch (error) {
            console.error('AI Generation Error:', error);
            showNotification('Failed to generate character. Please try again or fill manually.', 'error');
        } finally {
            generateBtn.disabled = false;
            generateBtn.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
                Generate with AI
            `;
        }
    }

    function showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 24px;
            right: 24px;
            background: ${type === 'success' ? '#52c41a' : type === 'error' ? '#ff4757' : '#4a7fc8'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            z-index: 10000;
            animation: slideIn 0.3s ease;
        `;
        document.body.appendChild(notification);

        setTimeout(() => notification.remove(), 3000);
    }

    // ==========================================
    // SAVE CHARACTER
    // ==========================================
    // ==========================================
    // SAVE CHARACTER
    // ==========================================
    saveBtn.addEventListener('click', async () => {
        if (!currentUser) {
            showNotification('You must be logged in to create a character.', 'error');
            return;
        }

        if (!charName.value || !charDescription.value || !charGreeting.value) {
            showNotification('Please fill in Name, Description, and Greeting.', 'error');
            return;
        }

        const isEdit = !!saveBtn.dataset.editId;
        saveBtn.disabled = true;
        saveBtn.textContent = isEdit ? 'Saving...' : 'Creating...';

        try {
            const characterData = {
                name: charName.value,
                tagline: charTagline.value,
                description: charDescription.value,
                greeting: charGreeting.value,
                definition: charDefinition.value,
                tags: charTags.value.split(',').map(t => t.trim()).filter(t => t),
                visibility: selectedVisibility,
                avatar: avatarBase64,
                updatedAt: serverTimestamp()
            };

            if (!isEdit) {
                // New character fields
                characterData.creatorId = currentUser.uid;
                characterData.creatorName = currentUser.email.split('@')[0];
                characterData.createdAt = serverTimestamp();
                characterData.stats = { chats: 0, likes: 0 };
            }

            if (isEdit) {
                const { doc, updateDoc } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js");
                const docRef = doc(db, "characters", saveBtn.dataset.editId);
                await updateDoc(docRef, characterData);
                showNotification('Character updated successfully!', 'success');
            } else {
                await addDoc(collection(db, "characters"), characterData);
                showNotification('Character created successfully!', 'success');
            }

            localStorage.removeItem(DRAFT_KEY); // Clear draft
            setTimeout(() => {
                window.location.href = 'homepage.html';
            }, 1000);

        } catch (error) {
            console.error("Error saving character:", error);
            showNotification('Error saving character: ' + error.message, 'error');
            saveBtn.disabled = false;
            saveBtn.textContent = isEdit ? 'Save Changes' : 'Create Character';
        }
    });
});
