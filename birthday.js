// ========================================
// BIRTHDAY VERIFICATION FUNCTIONALITY
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    const monthSelect = document.getElementById('month');
    const daySelect = document.getElementById('day');
    const yearSelect = document.getElementById('year');
    const form = document.getElementById('birthdayForm');

    // ========================================
    // POPULATE DROPDOWNS
    // ========================================

    // Populate days (1-31)
    function populateDays(maxDays = 31) {
        const currentDay = daySelect.value;
        daySelect.innerHTML = '<option value="">Day</option>';

        for (let i = 1; i <= maxDays; i++) {
            const option = document.createElement('option');
            option.value = i;
            option.textContent = i;
            daySelect.appendChild(option);
        }

        // Restore previous selection if valid
        if (currentDay && parseInt(currentDay) <= maxDays) {
            daySelect.value = currentDay;
        }
    }

    // Populate years (current year to 100 years ago)
    function populateYears() {
        const currentYear = new Date().getFullYear();
        const startYear = currentYear - 100;

        for (let year = currentYear; year >= startYear; year--) {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            yearSelect.appendChild(option);
        }
    }

    // Update days based on selected month and year
    function updateDays() {
        const month = parseInt(monthSelect.value);
        const year = parseInt(yearSelect.value) || new Date().getFullYear();

        if (!month) {
            populateDays(31);
            return;
        }

        // Days in each month
        const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

        // Check for leap year
        if (month === 2) {
            const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
            populateDays(isLeapYear ? 29 : 28);
        } else {
            populateDays(daysInMonth[month - 1]);
        }
    }

    // Initialize dropdowns
    populateDays();
    populateYears();

    // Update days when month or year changes
    monthSelect.addEventListener('change', updateDays);
    yearSelect.addEventListener('change', updateDays);

    // ========================================
    // FORM VALIDATION AND SUBMISSION
    // ========================================

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const month = monthSelect.value;
        const day = daySelect.value;
        const year = yearSelect.value;

        // Validate all fields are filled
        if (!month || !day || !year) {
            showNotification('Please fill in all fields!', 'error');

            // Highlight empty fields
            if (!month) monthSelect.style.borderColor = '#ff4444';
            if (!day) daySelect.style.borderColor = '#ff4444';
            if (!year) yearSelect.style.borderColor = '#ff4444';

            // Reset border colors after 2 seconds
            setTimeout(() => {
                monthSelect.style.borderColor = '';
                daySelect.style.borderColor = '';
                yearSelect.style.borderColor = '';
            }, 2000);

            return;
        }

        // Calculate age
        const birthDate = new Date(year, month - 1, day);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();

        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }

        // Validate age (must be at least 13)
        if (age < 13) {
            showNotification('You must be at least 13 years old to use this service.', 'error');
            return;
        }

        // Validate date is not in the future
        if (birthDate > today) {
            showNotification('Birthday cannot be in the future!', 'error');
            return;
        }

        // Store birthday in localStorage (in a real app, this would be sent to a server)
        const birthdayData = {
            month: monthSelect.options[monthSelect.selectedIndex].text,
            day: day,
            year: year,
            age: age
        };

        localStorage.setItem('userBirthday', JSON.stringify(birthdayData));

        // Show success message and redirect to homepage
        showNotification('Birthday verified successfully!', 'success');

        // Redirect to homepage after 1.5 seconds
        setTimeout(() => {
            console.log('Redirecting to homepage...');
            console.log('User age:', age);
            window.location.href = 'homepage.html';
        }, 1500);
    });

    // ========================================
    // NOTIFICATION SYSTEM
    // ========================================

    function showNotification(message, type = 'info') {
        // Remove existing notification if any
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }

        // Create notification
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        document.body.appendChild(notification);

        // Set color based on type
        let backgroundColor, color;
        switch (type) {
            case 'success':
                backgroundColor = 'rgba(46, 213, 115, 0.95)';
                color = '#ffffff';
                break;
            case 'error':
                backgroundColor = 'rgba(255, 71, 87, 0.95)';
                color = '#ffffff';
                break;
            default:
                backgroundColor = 'rgba(255, 255, 255, 0.95)';
                color = '#0f0f0f';
        }

        // Add notification styles
        notification.style.cssText = `
            position: fixed;
            top: 100px;
            right: 30px;
            background: ${backgroundColor};
            color: ${color};
            padding: 1rem 1.5rem;
            border-radius: 12px;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
            font-weight: 500;
            z-index: 10000;
            animation: slideInRight 0.3s ease, slideOutRight 0.3s ease 2.7s;
        `;

        // Add animations if not already added
        if (!document.getElementById('notification-animations')) {
            const animStyle = document.createElement('style');
            animStyle.id = 'notification-animations';
            animStyle.textContent = `
                @keyframes slideInRight {
                    from {
                        transform: translateX(400px);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }

                @keyframes slideOutRight {
                    from {
                        transform: translateX(0);
                        opacity: 1;
                    }
                    to {
                        transform: translateX(400px);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(animStyle);
        }

        // Remove notification after 3 seconds
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    // ========================================
    // ACCESSIBILITY ENHANCEMENTS
    // ========================================

    // Add keyboard navigation for dropdowns
    [monthSelect, daySelect, yearSelect].forEach(select => {
        select.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && select.value) {
                // Move to next field or submit
                const selectOrder = [monthSelect, daySelect, yearSelect];
                const currentIndex = selectOrder.indexOf(select);

                if (currentIndex < selectOrder.length - 1) {
                    selectOrder[currentIndex + 1].focus();
                } else {
                    form.dispatchEvent(new Event('submit'));
                }
            }
        });
    });

    // Auto-focus first field
    setTimeout(() => {
        monthSelect.focus();
    }, 500);

    // ========================================
    // CONSOLE WELCOME MESSAGE
    // ========================================

    console.log('%c🎂 Birthday Verification', 'font-size: 20px; font-weight: bold; color: #4a7fc8;');
    console.log('%cPlease verify your age to continue.', 'font-size: 14px; color: #b0b0b0;');
});
