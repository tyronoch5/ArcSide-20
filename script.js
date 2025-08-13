/**
 * ==========================================
 * ArcSide™ - Professional Welding & Fabrication App
 * JavaScript Functionality
 * * This file contains all the interactive functionality for the ArcSide™ app
 * including tab navigation, welding calculators, and utility functions,
 * now enhanced with AI-powered tools via Gemini API and a new Burger Menu navigation.
 * ==========================================
 */

// ==========================================
// GLOBAL VARIABLES AND CONSTANTS
// ==========================================

// Welding constants for calculations
const WELDING_CONSTANTS = {
    steel: {
        amperage: 25, // Amps per mm of thickness
        voltage: 0.5, // Voltage per mm of thickness (base + calculation)
        baseVoltage: 18, // Base voltage
        travelSpeed: 2.5, // mm/min per amp
        penetration: 0.8 // Penetration factor
    },
    aluminum: {
        amperage: 35, // Amps per mm of thickness
        voltage: 0.3,
        baseVoltage: 15,
        travelSpeed: 3.0,
        penetration: 0.6
    },
    stainless: {
        amperage: 20, // Amps per mm of thickness
        voltage: 0.4,
        baseVoltage: 16,
        travelSpeed: 2.0,
        penetration: 0.7
    }
};

// Current active tab (main page)
let currentTab = 'home';
// Current active sub-page within the main tab
let currentSubPage = {
    home: null, // Home doesn't have sub-pages in this context
    tools: 'toolsLanding',
    projects: 'projectsLanding',
    converters: 'unitsLanding',
    settings: 'settingsLanding'
};

// Settings from localStorage
let appSettings = {
    theme: 'light',
    fontSize: 'medium',
    units: 'metric',
    precision: 2,
    notifications: {
        email: true,
        push: false,
        updates: true
    }
};

let userSavedProjects = []; // Array to store user-created projects
let uploadedBase64Image = null; // To store the base64 image data for Technical Drawing Assistant

// Burger Menu Configuration (dynamically populated)
const burgerMenuConfig = {
    home: [
        { text: 'Home', action: "switchTab('home')" },
        { text: 'Tools', action: "switchTab('tools')" },
        { text: 'Projects', action: "switchTab('projects')" },
        { text: 'Units', action: "switchTab('converters')" },
        { text: 'Settings', action: "switchTab('settings')" },
    ],
    tools: [
        { text: 'Home', action: "switchTab('home')" },
        { text: 'Tools Landing', action: "showSubPage('tools', 'toolsLanding')" },
        { text: 'Calculators', action: "showSubPage('tools', 'calculators')" },
        { text: 'Weld Defect Analyzer', action: "showSubPage('tools', 'weldDefectAnalyzer')" },
        { text: 'WPS Generator', action: "showSubPage('tools', 'wpsGenerator')" },
        { text: 'AI Assist', action: "showSubPage('tools', 'aiAssist')" },
    ],
    projects: [
        { text: 'Home', action: "switchTab('home')" },
        { text: 'Projects Landing', action: "showSubPage('projects', 'projectsLanding')" },
        { text: 'Default Sample Projects', action: "showSubPage('projects', 'defaultSampleProjects')" },
        { text: 'Create Project', action: "showSubPage('projects', 'createProjects')" },
        { text: 'My Projects', action: "showSubPage('projects', 'myProjects')" },
    ],
    converters: [
        { text: 'Home', action: "switchTab('home')" },
        { text: 'Units Landing', action: "showSubPage('converters', 'unitsLanding')" },
        { text: 'Length Converter', action: "showSubPage('converters', 'lengthConverter')" },
        { text: 'Weight Converter', action: "showSubPage('converters', 'weightConverter')" },
        { text: 'Temperature Converter', action: "showSubPage('converters', 'temperatureConverter')" },
    ],
    settings: [
        { text: 'Home', action: "switchTab('home')" },
        { text: 'Settings Landing', action: "showSubPage('settings', 'settingsLanding')" },
        { text: 'Application Settings', action: "showSubPage('settings', 'appSettings')" },
        { text: 'Account', action: "showSubPage('settings', 'accountSettings')" },
        { text: 'User Storage', action: "showSubPage('settings', 'userStorage')" },
    ]
};


// ==========================================
// GEMINI API INTEGRATION
// ==========================================

/**
 * Centralized function to call the Gemini API.
 * @param {string} prompt - The text prompt for the AI.
 * @param {string|null} imageData - Base64 encoded image data (e.g., "data:image/png;base64,...").
 * @returns {Promise<string>} - The AI generated response.
 */
async function callGeminiAPI(prompt, imageData = null) {
    try {
        let contents = [{ role: "user", parts: [{ text: prompt }] }];
        if (imageData) {
            contents[0].parts.push({
                inlineData: {
                    mimeType: imageData.substring(imageData.indexOf(':') + 1, imageData.indexOf(';')),
                    data: imageData.split(',')[1]
                }
            });
        }

        const payload = { contents: contents };
        // IMPORTANT: Replace with your actual Gemini API key or ensure your environment injects it.
        const apiKey = ""; // Canvas will provide this at runtime if empty.
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`Gemini API Error: HTTP Status ${response.status}`, errorText);
            let errorMessage = `API request failed: ${response.statusText || 'Unknown Error'}.`;
            if (response.status === 401) {
                errorMessage += " This usually means your API key is invalid or unauthorized. Please check your API key.";
            } else {
                errorMessage += ` Response: ${errorText}`;
            }
            throw new Error(errorMessage);
        }

        let result;
        try {
            result = await response.json();
        } catch (jsonError) {
            const rawText = await response.text();
            console.error("Error parsing JSON response from Gemini API:", jsonError, "Raw response:", rawText);
            throw new Error(`Invalid JSON response from API. Raw: ${rawText.substring(0, 200)}...`);
        }

        if (result.candidates && result.candidates.length > 0 &&
            result.candidates[0].content && result.candidates[0].content.parts &&
            result.candidates[0].content.parts.length > 0) {
            return result.candidates[0].content.parts[0].text;
        }
        return "Could not get a response. Please try again.";
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        return `An error occurred: ${error.message}. Please check your internet connection or API key/quota.`;
    }
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

/**
 * Function to copy text to clipboard.
 * @param {string} text - The text to copy.
 * @param {string} targetElementId - The ID of the element where the success message should appear.
 */
function copyToClipboard(text, targetElementId) {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
        const targetElement = document.getElementById(targetElementId);
        if (targetElement) {
            const successMessageDiv = document.createElement('p');
            successMessageDiv.className = 'copy-success-message';
            successMessageDiv.innerText = 'Copied to clipboard!';
            targetElement.appendChild(successMessageDiv);
            setTimeout(() => {
                successMessageDiv.remove();
            }, 2000);
        }
    }).catch(err => {
        console.error('Failed to copy text: ', err);
        alert('Failed to copy text.'); // Fallback alert
    });
}

/**
 * Displays a loading state in the target results div.
 * @param {string} resultsDivId - The ID of the div to display loading message in.
 * @param {boolean} isLoading - True to show loading, false to hide.
 * @param {string} loadingText - Text to display during loading.
 */
function setLoadingState(resultsDivId, isLoading, loadingText = 'Loading...') {
    const resultsDiv = document.getElementById(resultsDivId);
    if (resultsDiv) {
        if (isLoading) {
            resultsDiv.innerHTML = `<p class="loading-message"><i class="fas fa-spinner fa-spin"></i> ${loadingText}</p>`;
            resultsDiv.style.display = 'block'; // Ensure it's visible
        } else {
            // Clear loading message, actual content will be set by the tool function
            resultsDiv.querySelector('.loading-message')?.remove();
        }
    }
}

/**
 * Clears the results and optionally shows an error message.
 * @param {string} resultsDivId - The ID of the div to clear.
 * @param {string} [message] - Optional message to display (error, info, etc.).
 * @param {string} [type='error'] - Type of message ('error', 'info', 'warning', 'success').
 */
function clearResults(resultsDivId, message = '', type = 'error') {
    const resultsDiv = document.getElementById(resultsDivId);
    if (resultsDiv) {
        if (message) {
            resultsDiv.innerHTML = `<p class="${type}-message"><strong>${type.charAt(0).toUpperCase() + type.slice(1)}:</strong> ${message}</p>`;
            resultsDiv.style.display = 'block';
        } else {
            resultsDiv.innerHTML = '';
            resultsDiv.style.display = 'none';
        }
    }
}

// ==========================================
// INITIALIZATION
// ==========================================

/**
 * Initialize the application when DOM is loaded
 */
document.addEventListener('DOMContentLoaded', () => {

    const navButtons = document.querySelectorAll('.nav-button');
    const statItems = document.querySelectorAll('.stat-item');

    // Combine all clickable elements into a single array
    const clickableItems = [...navButtons, ...statItems];

    // This is the core function that handles page switching
    function activatePage(pageId) {
        // Remove 'active' class from all pages to hide them
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });
        // Add 'active' class to the target page to show it
        document.getElementById(pageId).classList.add('active');

        // Update the active state of the bottom navigation buttons
        navButtons.forEach(button => {
            if (button.dataset.page === pageId) {
                button.classList.add('active');
            } else {
                button.classList.remove('active');
            }
        });

        // Scroll to the top of the main content area for a consistent experience
        document.querySelector('.main-content').scrollTop = 0;
    }

    // Loop through all our clickable items and add a click event listener
    clickableItems.forEach(item => {
        item.addEventListener('click', () => {
            const pageId = item.dataset.page;
            if (pageId) {
                activatePage(pageId);
            }
        });
    });

    // Set the initial page to 'home' when the app first loads
    activatePage('home');
});

/**
 * Load settings from localStorage
 */
function loadSettings() {
    try {
        const savedSettings = localStorage.getItem('arcside_settings');
        if (savedSettings) {
            appSettings = { ...appSettings, ...JSON.parse(savedSettings) };
        }
    } catch (error) {
        console.warn('Could not load settings from localStorage:', error);
    }
}

/**
 * Save settings to localStorage
 */
function saveSettings() {
    try {
        localStorage.setItem('arcside_settings', JSON.stringify(appSettings));
    } catch (error) {
        console.warn('Could not save settings to localStorage:', error);
    }
}

/**
 * Load user projects from localStorage
 */
function loadUserProjects() {
    try {
        const savedProjects = localStorage.getItem('arcside_user_projects');
        if (savedProjects) {
            userSavedProjects = JSON.parse(savedProjects);
        }
    } catch (error) {
        console.warn('Could not load user projects from localStorage:', error);
    }
    renderUserProjects(); // Render projects after loading
}

/**
 * Save user projects to localStorage
 */
function saveUserProjects() {
    try {
        localStorage.setItem('arcside_user_projects', JSON.stringify(userSavedProjects));
    } catch (error) {
        console.warn('Could not save user projects to localStorage:', error);
    }
    renderUserProjects(); // Re-render projects after saving
}

/**
 * Apply loaded settings to the interface
 */
function applySettings() {
    // Apply theme
    document.body.classList.remove('theme-light', 'theme-dark');
    document.body.classList.add(`theme-${appSettings.theme}`);

    // Apply font size
    document.body.classList.remove('font-small', 'font-medium', 'font-large');
    document.body.classList.add(`font-${appSettings.fontSize}`);

    // Update form controls
    const themeSelect = document.getElementById('themeSelect');
    const fontSizeSelect = document.getElementById('fontSizeSelect');
    const unitsSelect = document.getElementById('unitsSelect');
    const precisionSelect = document.getElementById('precisionSelect');

    if (themeSelect) themeSelect.value = appSettings.theme;
    if (fontSizeSelect) fontSizeSelect.value = appSettings.fontSize;
    if (unitsSelect) unitsSelect.value = appSettings.units;
    if (precisionSelect) precisionSelect.value = appSettings.precision;

    // Update checkboxes
    const emailNotifications = document.getElementById('emailNotifications');
    const pushNotifications = document.getElementById('pushNotifications');
    const updateNotifications = document.getElementById('updateNotifications');

    if (emailNotifications) emailNotifications.checked = appSettings.notifications.email;
    if (pushNotifications) pushNotifications.checked = appSettings.notifications.push;
    if (updateNotifications) updateNotifications.checked = appSettings.notifications.updates;
}

/**
 * Initialize event listeners for core app settings and features.
 */
function initializeCoreEventListeners() {
    // Burger menu listeners
    document.getElementById('burgerIcon')?.addEventListener('click', openBurgerMenu);
    document.getElementById('closeBurger')?.addEventListener('click', closeBurgerMenu);
    document.getElementById('overlay')?.addEventListener('click', closeBurgerMenu);

    // Settings event listeners
    document.getElementById('themeSelect')?.addEventListener('change', function() {
        appSettings.theme = this.value;
        applySettings();
        saveSettings();
    });

    document.getElementById('fontSizeSelect')?.addEventListener('change', function() {
        appSettings.fontSize = this.value;
        applySettings();
        saveSettings();
    });

    document.getElementById('unitsSelect')?.addEventListener('change', function() {
        appSettings.units = this.value;
        saveSettings();
    });

    document.getElementById('precisionSelect')?.addEventListener('change', function() {
        appSettings.precision = parseInt(this.value);
        saveSettings();
    });

    // Notification checkboxes
    document.getElementById('emailNotifications')?.addEventListener('change', function() {
        appSettings.notifications.email = this.checked;
        saveSettings();
    });

    document.getElementById('pushNotifications')?.addEventListener('change', function() {
        appSettings.notifications.push = this.checked;
        saveSettings();
    });

    document.getElementById('updateNotifications')?.addEventListener('change', function() {
        appSettings.notifications.updates = this.checked;
        saveSettings();
    });

    // Feedback form
    document.querySelector('.feedback-form')?.addEventListener('submit', function(e) {
        e.preventDefault();
        handleFeedbackSubmission();
    });
}

// ==========================================
// NAVIGATION FUNCTIONS
// ==========================================

/**
 * Opens the burger menu.
 */
function openBurgerMenu() {
    document.getElementById('burgerMenu').classList.add('active');
    document.getElementById('overlay').classList.add('active');
    populateBurgerMenu(); // Populate menu when opened
}

/**
 * Closes the burger menu.
 */
function closeBurgerMenu() {
    document.getElementById('burgerMenu').classList.remove('active');
    document.getElementById('overlay').classList.remove('active');
}

/**
 * Dynamically populates the burger menu based on the current main tab.
 */
function populateBurgerMenu() {
    const burgerMenuItems = document.getElementById('burgerMenuItems');
    burgerMenuItems.innerHTML = ''; // Clear existing items

    const menuItems = burgerMenuConfig[currentTab];
    if (menuItems) {
        menuItems.forEach(item => {
            const li = document.createElement('li');
            const button = document.createElement('button');
            button.className = 'burger-menu-item-button';
            button.textContent = item.text;
            button.onclick = () => {
                // Execute the action and then close the menu
                eval(item.action); // Use eval carefully, or refactor actions to direct function calls
                closeBurgerMenu();
            };
            li.appendChild(button);
            burgerMenuItems.appendChild(li);
        });
    }
}

/**
 * Switch between main tabs/pages
 * @param {string} tabName - The ID of the main tab to switch to (e.g., 'home', 'tools')
 */
function switchTab(tabName) {
    // Hide all main pages
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => {
        page.classList.remove('active');
    });

    // Show target main page
    const targetPage = document.getElementById(tabName);
    if (targetPage) {
        targetPage.classList.add('active');
    }

    // Update bottom navigation buttons
    const navButtons = document.querySelectorAll('.nav-button');
    const statItems = document.querySelectorAll('.stat-item');
    // Combine all clickable elements into a single array
    const clickableItems = [...navButtons, ...statItems];
    navButtons.forEach(button => {
        button.classList.remove('active');
        if (button.getAttribute('data-tab') === tabName) {
            button.classList.add('active');
        }
    });

    currentTab = tabName; // Update current main tab

    // Show the appropriate landing page or previously active sub-page for the new main tab
    showSubPage(currentTab, currentSubPage[currentTab]);

    // Log for debugging
    console.log(`Switched to main tab: ${tabName}`);
    closeBurgerMenu(); // Close burger menu on tab switch
}

/**
 * Shows a specific sub-page within a main page.
 * @param {string} mainPageId - The ID of the main page (e.g., 'tools', 'projects')
 * @param {string} subPageId - The ID of the sub-page to show (e.g., 'toolsLanding', 'calculators')
 */
function showSubPage(mainPageId, subPageId) {
    const mainPageElement = document.getElementById(mainPageId);
    if (!mainPageElement) {
        console.error(`Main page with ID ${mainPageId} not found.`);
        return;
    }

    // Hide all sub-pages within the current main page
    const subPages = mainPageElement.querySelectorAll('.sub-page');
    subPages.forEach(subPage => {
        subPage.classList.remove('active');
    });

    // Show the target sub-page
    const targetSubPage = document.getElementById(subPageId);
    if (targetSubPage) {
        targetSubPage.classList.add('active');
        currentSubPage[mainPageId] = subPageId; // Update the active sub-page
        console.log(`Switched to sub-page: ${subPageId} within ${mainPageId}`);
        closeBurgerMenu(); // Close burger menu after sub-page navigation

        // Specific actions for certain sub-pages
        if (subPageId === 'myProjects') {
            renderUserProjects(); // Refresh user projects list
        }
        if (subPageId === 'userStorage') {
            renderUserStorageFiles(); // Refresh user storage files
        }
    } else {
        console.warn(`Sub-page with ID ${subPageId} not found within ${mainPageId}.`);
        // Fallback: If sub-page not found, show the landing page for the current main tab.
        // This ensures something is always displayed.
        const landingPageId = mainPageId + 'Landing';
        const landingPage = document.getElementById(landingPageId);
        if (landingPage) {
            landingPage.classList.add('active');
            currentSubPage[mainPageId] = landingPageId;
        }
    }
}


// ==========================================
// WELDING CALCULATOR FUNCTIONS (Existing)
// ==========================================

/**
 * Calculate welding settings based on material type and thickness
 */
function calculateWeldSettings() {
    const materialType = document.getElementById('materialType').value;
    const thickness = parseFloat(document.getElementById('thickness').value);
    const resultsDiv = document.getElementById('weldResults');

    clearResults('weldResults'); // Clear previous results

    // Validate inputs
    if (!thickness || thickness <= 0) {
        clearResults('weldResults', 'Please enter a valid thickness greater than 0.');
        return;
    }

    if (thickness > 50) {
        clearResults('weldResults', 'Thickness exceeds recommended range. Please consult a welding engineer.', 'warning');
        return;
    }

    // Get material constants
    const constants = WELDING_CONSTANTS[materialType];

    // Calculate welding parameters
    const amperage = Math.round(constants.amperage * thickness);
    const voltage = Math.round((constants.baseVoltage + (constants.voltage * thickness)) * 10) / 10;
    const travelSpeed = Math.round(constants.travelSpeed * amperage);
    const penetration = Math.round(thickness * constants.penetration * 10) / 10;

    // Calculate additional parameters
    const wireSpeed = Math.round(amperage * 0.8); // Approximate wire speed for GMAW
    const gasFlow = Math.round(thickness * 2 + 15); // CFH for shielding gas
    const heatInput = Math.round((amperage * voltage / travelSpeed) * 10) / 10; // kJ/mm

    // Display results
    resultsDiv.innerHTML = `
        <h4>Recommended Settings for ${materialType.charAt(0).toUpperCase() + materialType.slice(1)}</h4>
        <div class="settings-output-grid">
            <div><strong>Amperage:</strong> ${amperage} Amps</div>
            <div><strong>Voltage:</strong> ${voltage} Volts</div>
            <div><strong>Wire Speed (GMAW):</strong> ${wireSpeed} IPM</div>
            <div><strong>Gas Flow:</strong> ${gasFlow} CFH</div>
            <div><strong>Travel Speed:</strong> ${travelSpeed} mm/min</div>
            <div><strong>Penetration:</strong> ${penetration} mm</div>
            <div><strong>Heat Input:</strong> ${heatInput} kJ/mm</div>
            <div class="notes-section">
                <strong>Notes:</strong>
                <ul>
                    <li>Use appropriate shielding gas for the material (e.g., Argon for Aluminum, Argon/CO2 mix for Steel).</li>
                    <li>Ensure proper joint preparation and cleaning.</li>
                    <li>Always perform test welds on scrap material.</li>
                </ul>
            </div>
        </div>
    `;
    resultsDiv.style.display = 'block';
}

/**
 * Calculate pipe layout parameters
 */
function calculatePipeLayout() {
    const outerDiameter = parseFloat(document.getElementById('outerDiameter').value);
    const wallThickness = parseFloat(document.getElementById('wallThickness').value);
    const notchAngle = parseFloat(document.getElementById('notchAngle').value);
    const resultsDiv = document.getElementById('pipeResults');

    clearResults('pipeResults'); // Clear previous results

    if (!outerDiameter || outerDiameter <= 0 || !wallThickness || wallThickness <= 0 || !notchAngle || notchAngle <= 0) {
        clearResults('pipeResults', 'Please enter valid positive values for all fields.');
        return;
    }

    if (wallThickness * 2 >= outerDiameter) {
        clearResults('pipeResults', 'Wall thickness cannot be greater than or equal to half the outer diameter.');
        return;
    }

    // Calculate pipe parameters
    const innerDiameter = outerDiameter - (2 * wallThickness);
    const circumference = Math.PI * outerDiameter;
    const innerCircumference = Math.PI * innerDiameter;
    const crossSectionalArea = Math.PI * (Math.pow(outerDiameter/2, 2) - Math.pow(innerDiameter/2, 2));

    // Calculate notch parameters
    const notchRadians = (notchAngle * Math.PI) / 180;
    const arcLength = (notchAngle / 360) * circumference;
    const chordLength = 2 * (outerDiameter / 2) * Math.sin(notchRadians / 2);
    const sagittalHeight = (outerDiameter / 2) * (1 - Math.cos(notchRadians / 2));

    // Calculate material removal (approximate for complex geometry)
    const notchArea = (notchRadians / 2) * Math.pow(outerDiameter/2, 2) - (outerDiameter/2) * Math.cos(notchRadians/2) * (outerDiameter/2) * Math.sin(notchRadians/2);
    const materialRemoved = notchArea * wallThickness; 

    // Format results with precision
    const precision = appSettings.precision;
    resultsDiv.innerHTML = `
        <h4>Pipe Layout Calculations</h4>
        <div class="settings-output-grid">
            <div><strong>Inner Diameter:</strong> ${innerDiameter.toFixed(precision)} mm</div>
            <div><strong>Circumference:</strong> ${circumference.toFixed(precision)} mm</div>
            <div><strong>Inner Circ.:</strong> ${innerCircumference.toFixed(precision)} mm</div>
            <div><strong>Cross-Sectional Area:</strong> ${crossSectionalArea.toFixed(precision)} mm²</div>
            <div><strong>Notch Arc Length:</strong> ${arcLength.toFixed(precision)} mm</div>
            <div><strong>Notch Chord Length:</strong> ${chordLength.toFixed(precision)} mm</div>
            <div><strong>Notch Sagittal Height:</strong> ${sagittalHeight.toFixed(precision)} mm</div>
            <div class="notes-section">
                <strong>Notes:</strong>
                <ul>
                    <li>These calculations provide basic dimensions. For critical applications, consult detailed engineering drawings.</li>
                    <li>Material removal is an approximation.</li>
                </ul>
            </div>
        </div>
    `;
    resultsDiv.style.display = 'block';
}

/**
 * Calculate welding project cost
 */
function calculateWeldingCost() {
    const materialCostPerKg = parseFloat(document.getElementById('materialCost').value);
    const materialWeightKg = parseFloat(document.getElementById('materialWeight').value);
    const laborRatePerHour = parseFloat(document.getElementById('laborRate').value);
    const estimatedHours = parseFloat(document.getElementById('estimatedHours').value);
    const gasConsumptionCFH = parseFloat(document.getElementById('gasConsumption').value); // CFH
    const gasCostPerCF = parseFloat(document.getElementById('gasCostPerCF').value); // Cost per cubic foot
    const resultsDiv = document.getElementById('costResults');

    clearResults('costResults'); // Clear previous results

    if (isNaN(materialCostPerKg) || isNaN(materialWeightKg) || isNaN(laborRatePerHour) || isNaN(estimatedHours) || isNaN(gasConsumptionCFH) || isNaN(gasCostPerCF) ||
        materialCostPerKg < 0 || materialWeightKg < 0 || laborRatePerHour < 0 || estimatedHours < 0 || gasConsumptionCFH < 0 || gasCostPerCF < 0) {
        clearResults('costResults', 'Please enter valid non-negative numbers for all inputs.');
        return;
    }

    // Convert CFH to total CF over estimated hours
    const totalGasCF = (gasConsumptionCFH * estimatedHours); // Assuming CFH is for actual welding time within estimated hours

    const materialCost = materialCostPerKg * materialWeightKg;
    const totalLaborCost = laborRatePerHour * estimatedHours;
    const totalGasCost = totalGasCF * gasCostPerCF;

    // Additional cost estimates
    const consumablesCost = totalLaborCost * 0.15; // Approximate 15% of labor for consumables
    const equipmentCost = totalLaborCost * 0.05; // Approximate 5% for equipment wear
    const overheadCost = (totalLaborCost + totalGasCost + consumablesCost + equipmentCost) * 0.20; // 20% overhead

    const subtotal = materialCost + totalLaborCost + totalGasCost + consumablesCost + equipmentCost + overheadCost;
    const profitMargin = subtotal * 0.15; // 15% profit margin
    const totalCost = subtotal + profitMargin;

    // Format currency with precision
    const precision = appSettings.precision;
    const formatCurrency = (value) => `$${value.toFixed(precision)}`;

    resultsDiv.innerHTML = `
        <h4>Welding Cost Breakdown</h4>
        <div class="settings-output-grid">
            <div><h5 style="color: var(--primary-blue); margin-bottom: 0.5rem;">Direct Costs</h5></div>
            <div><strong>Materials:</strong> ${formatCurrency(materialCost)}</div>
            <div><strong>Labor:</strong> ${formatCurrency(totalLaborCost)}</div>
            <div><strong>Shielding Gas:</strong> ${formatCurrency(totalGasCost)}</div>
            <div><strong>Consumables:</strong> ${formatCurrency(consumablesCost)}</div>
            <div><strong>Equipment Wear:</strong> ${formatCurrency(equipmentCost)}</div>
            <div><h5 style="color: var(--primary-blue); margin-top: 1rem; margin-bottom: 0.5rem;">Indirect Costs & Profit</h5></div>
            <div><strong>Overhead:</strong> ${formatCurrency(overheadCost)}</div>
            <div><strong>Profit Margin:</strong> ${formatCurrency(profitMargin)}</div>
            <div><h4 style="color: var(--success-green); margin-top: 1rem;">Total Estimated Cost: ${formatCurrency(totalCost)}</h4></div>
        </div>
    `;
    resultsDiv.style.display = 'block';
}

// ==========================================
// UNIT CONVERTER FUNCTIONS (Existing)
// ==========================================

/**
 * Convert length between mm and inches
 * @param {string} fromUnit - The unit to convert from ('mm' or 'inch')
 */
function convertLength(fromUnit) {
    const mmInput = document.getElementById('mmInput');
    const inchInput = document.getElementById('inchInput');
    const precision = appSettings.precision;

    if (fromUnit === 'mm') {
        const mmValue = parseFloat(mmInput.value);
        if (!isNaN(mmValue) && mmInput.value !== '') {
            const inchValue = mmValue / 25.4;
            inchInput.value = inchValue.toFixed(precision);
        } else {
            inchInput.value = '';
        }
    } else if (fromUnit === 'inch') {
        const inchValue = parseFloat(inchInput.value);
        if (!isNaN(inchValue) && inchInput.value !== '') {
            const mmValue = inchValue * 25.4;
            mmInput.value = mmValue.toFixed(precision);
        } else {
            mmInput.value = '';
        }
    }
}

/**
 * Convert weight between kg and lbs
 * @param {string} fromUnit - The unit to convert from ('kg' or 'lbs')
 */
function convertWeight(fromUnit) {
    const kgInput = document.getElementById('kgInput');
    const lbsInput = document.getElementById('lbsInput');
    const precision = appSettings.precision;

    if (fromUnit === 'kg') {
        const kgValue = parseFloat(kgInput.value);
        if (!isNaN(kgValue) && kgInput.value !== '') {
            const lbsValue = kgValue * 2.20462;
            lbsInput.value = lbsValue.toFixed(precision);
        } else {
            lbsInput.value = '';
        }
    } else if (fromUnit === 'lbs') {
        const lbsValue = parseFloat(lbsInput.value);
        if (!isNaN(lbsValue) && lbsInput.value !== '') {
            const kgValue = lbsValue / 2.20462;
            kgInput.value = kgValue.toFixed(precision);
        } else {
            kgInput.value = '';
        }
    }
}

/**
 * Convert temperature between Celsius and Fahrenheit
 * @param {string} fromUnit - The unit to convert from ('c' or 'f')
 */
function convertTemperature(fromUnit) {
    const celsiusInput = document.getElementById('celsiusInput');
    const fahrenheitInput = document.getElementById('fahrenheitInput');
    const precision = appSettings.precision;

    if (fromUnit === 'c') {
        const celsiusValue = parseFloat(celsiusInput.value);
        if (!isNaN(celsiusValue) && celsiusInput.value !== '') {
            const fahrenheitValue = (celsiusValue * 9/5) + 32;
            fahrenheitInput.value = fahrenheitValue.toFixed(precision);
        } else {
            fahrenheitInput.value = '';
        }
    } else if (fromUnit === 'f') {
        const fahrenheitValue = parseFloat(fahrenheitInput.value);
        if (!isNaN(fahrenheitValue) && fahrenheitInput.value !== '') {
            const celsiusValue = (fahrenheitValue - 32) * 5/9;
            celsiusInput.value = celsiusValue.toFixed(precision);
        } else {
            celsiusInput.value = '';
        }
    }
}

// ==========================================
// FEEDBACK FUNCTIONS (Existing)
// ==========================================

/**
 * Handle feedback form submission
 */
function handleFeedbackSubmission() {
    const feedbackMessage = document.getElementById('feedbackMessage').value.trim();
    const feedbackStatusDiv = document.getElementById('feedbackStatus');

    if (!feedbackMessage) {
        clearResults('feedbackStatus', 'Please enter your feedback message.');
        return;
    }

    // Simulate sending feedback
    setLoadingState('feedbackStatus', true, 'Sending feedback...');
    setTimeout(() => {
        clearResults('feedbackStatus', 'Thank you for your feedback! We\'ve received your message.', 'success');
        document.getElementById('feedbackMessage').value = ''; // Clear input
    }, 2000); // Simulate network request delay
}

// ==========================================
// AI TOOLS FUNCTIONALITY
// ==========================================

/**
 * Initialize event listeners for all AI tools.
 */
function initializeAIToolsEventListeners() {
    // Weld Defect Analyzer
    document.getElementById('analyzeDefectButton')?.addEventListener('click', handleAnalyzeDefect);

    // WPS Outline Generator
    document.getElementById('generateWPSOutlineButton')?.addEventListener('click', handleGenerateWPSOutline);

    // Weld Assistant
    document.getElementById('generateWeldAssistantResponseButton')?.addEventListener('click', handleWeldAssistantResponse);

    // Terminology Helper
    document.getElementById('explainTerminologyButton')?.addEventListener('click', handleTerminologyExplanation);

    // Material Compatibility Checker
    document.getElementById('checkCompatibilityButton')?.addEventListener('click', handleMaterialCompatibility);

    // Technical Drawing Assistant
    document.getElementById('generateDrawingDescriptionButton')?.addEventListener('click', handleTechnicalDrawingGeneration);
    document.getElementById('imageUpload')?.addEventListener('change', handleImagePreview);
}

/**
 * Weld Defect Analyzer: Handles analysis of weld defect description.
 */
async function handleAnalyzeDefect() {
    const defectDescriptionInput = document.getElementById('defectDescription');
    const defectAnalysisResultsDiv = document.getElementById('defectAnalysisResults');
    const defectDescription = defectDescriptionInput.value.trim();

    clearResults('defectAnalysisResults');

    if (!defectDescription) {
        clearResults('defectAnalysisResults', "Please describe the weld defect.");
        return;
    }

    setLoadingState('defectAnalysisResults', true, 'Analyzing defect...');

    const prompt = `As a highly experienced welding inspector, analyze the following weld defect: "${defectDescription}". Provide a concise explanation of its most probable causes and actionable solutions to prevent or rectify it. Format as: "Defect: [Name]\nCauses:\n- ...\nSolutions:\n- ..."`;
    const response = await callGeminiAPI(prompt);

    setLoadingState('defectAnalysisResults', false); // Hide loading
    defectAnalysisResultsDiv.innerHTML = `
        <div class="ai-response-content">
            <h4>Defect Analysis Results:</h4>
            <pre>${response}</pre>
            <button class="copy-button" onclick="copyToClipboard(document.querySelector('#defectAnalysisResults pre').innerText, 'defectAnalysisResults')">Copy to Clipboard</button>
        </div>
    `;
    defectAnalysisResultsDiv.style.display = 'block';
}

/**
 * WPS Outline Generator: Handles generation of WPS outline.
 */
async function handleGenerateWPSOutline() {
    const wpsMethod = document.getElementById('wpsMethod').value;
    const wpsMaterial = document.getElementById('wpsMaterial').value;
    const wpsJointType = document.getElementById('wpsJointType').value;
    const wpsThickness = document.getElementById('wpsThickness').value;
    const wpsOutlineResultsDiv = document.getElementById('wpsOutlineResults');

    clearResults('wpsOutlineResults');

    if (!wpsMethod || !wpsMaterial || !wpsJointType || !wpsThickness) {
        clearResults('wpsOutlineResults', "Please fill in all WPS parameters.");
        return;
    }

    setLoadingState('wpsOutlineResults', true, 'Generating WPS outline...');

    const prompt = `Generate a comprehensive outline for a Welding Procedure Specification (WPS) based on the following parameters:
    Welding Method: ${wpsMethod}
    Base Material: ${wpsMaterial}
    Joint Type: ${wpsJointType}
    Material Thickness: ${wpsThickness}

    Include sections for:
    1.  General Information (Company, WPS No., Revision No., Date)
    2.  Joints (Joint design, Backing, Back Gouging)
    3.  Base Metals (P-No., Group No., Specification, Thickness Range)
    4.  Filler Metals (Specification, Classification, F-No., A-No., Size)
    5.  Position (Welding Position, Progression)
    6.  Preheat (Preheat Temp., Interpass Temp.)
    7.  Post Weld Heat Treatment (Temp. Range, Time)
    8.  Gas (Shielding Gas, Flow Rate, Backing Gas, Flow Rate)
    9.  Electrical Characteristics (Current Type/Polarity, Amps Range, Volts Range, Wire Feed Speed Range (if applicable), Tungsten Electrode Type/Size (if applicable))
    10. Technique (Travel Speed, Weave/Stringer, Multi-pass/Single-pass, Cleaning)
    11. Notes/Remarks (Any special instructions or considerations).

    Format the output clearly with headings and bullet points.`;
    const response = await callGeminiAPI(prompt);

    setLoadingState('wpsOutlineResults', false);
    wpsOutlineResultsDiv.innerHTML = `
        <div class="ai-response-content">
            <h4>Generated WPS Outline:</h4>
            <pre>${response}</pre>
            <button class="copy-button" onclick="copyToClipboard(document.querySelector('#wpsOutlineResults pre').innerText, 'wpsOutlineResults')">Copy to Clipboard</button>
        </div>
    `;
    wpsOutlineResultsDiv.style.display = 'block';
}

/**
 * Weld Assistant: Provides troubleshooting advice for general welding problems.
 */
async function handleWeldAssistantResponse() {
    const weldProblemInput = document.getElementById('weldProblemInput');
    const weldAssistantResultsDiv = document.getElementById('weldAssistantResults');
    const problemDescription = weldProblemInput.value.trim();

    clearResults('weldAssistantResults');

    if (!problemDescription) {
        clearResults('weldAssistantResults', "Please describe your welding problem.");
        return;
    }

    setLoadingState('weldAssistantResults', true, 'Getting advice...');

    const prompt = `As a highly experienced welding expert, provide concise, actionable troubleshooting advice for the following welding problem: "${problemDescription}". Structure your answer with 'Possible Causes:' and 'Solutions:' sections.`;
    const response = await callGeminiAPI(prompt);

    setLoadingState('weldAssistantResults', false);
    weldAssistantResultsDiv.innerHTML = `
        <div class="ai-response-content">
            <h4>Weld Assistant Advice:</h4>
            <pre>${response}</pre>
            <button class="copy-button" onclick="copyToClipboard(document.querySelector('#weldAssistantResults pre').innerText, 'weldAssistantResults')">Copy to Clipboard</button>
        </div>
    `;
    weldAssistantResultsDiv.style.display = 'block';
}

/**
 * Terminology Helper: Explains welding terms.
 */
async function handleTerminologyExplanation() {
    const terminologyInput = document.getElementById('terminologyInput');
    const terminologyResultsDiv = document.getElementById('terminologyResults');
    const term = terminologyInput.value.trim();

    clearResults('terminologyResults');

    if (!term) {
        clearResults('terminologyResults', "Please enter a welding term to explain.");
        return;
    }

    setLoadingState('terminologyResults', true, 'Explaining term...');

    const prompt = `Explain the welding term "${term}" concisely and clearly, suitable for both professional and hobbyist welders. Keep it to 2-3 sentences.`;
    const response = await callGeminiAPI(prompt);

    setLoadingState('terminologyResults', false);
    terminologyResultsDiv.innerHTML = `
        <div class="ai-response-content">
            <h4>Terminology Explanation:</h4>
            <pre>${response}</pre>
            <button class="copy-button" onclick="copyToClipboard(document.querySelector('#terminologyResults pre').innerText, 'terminologyResults')">Copy to Clipboard</button>
        </div>
    `;
    terminologyResultsDiv.style.display = 'block';
}

/**
 * Material Compatibility Checker: Checks weldability between two materials.
 */
async function handleMaterialCompatibility() {
    const material1Input = document.getElementById('material1');
    const material2Input = document.getElementById('material2');
    const compatibilityResultsDiv = document.getElementById('compatibilityResults');
    const material1 = material1Input.value.trim();
    const material2 = material2Input.value.trim();

    clearResults('compatibilityResults');

    if (!material1 || !material2) {
        clearResults('compatibilityResults', "Please enter both materials to check compatibility.");
        return;
    }

    setLoadingState('compatibilityResults', true, 'Checking compatibility...');

    const prompt = `Assess the weldability compatibility between "${material1}" and "${material2}". Provide a compatibility rating (e.g., Excellent, Good, Fair, Poor) and briefly explain why, including any special considerations or recommended filler materials/processes.`;
    const response = await callGeminiAPI(prompt);

    setLoadingState('compatibilityResults', false);
    compatibilityResultsDiv.innerHTML = `
        <div class="ai-response-content">
            <h4>Material Compatibility Results:</h4>
            <pre>${response}</pre>
            <button class="copy-button" onclick="copyToClipboard(document.querySelector('#compatibilityResults pre').innerText, 'compatibilityResults')">Copy to Clipboard</button>
        </div>
    `;
    compatibilityResultsDiv.style.display = 'block';
}


/**
 * Technical Drawing Assistant: Handles image preview for uploaded images.
 */
function handleImagePreview(event) {
    const file = event.target.files[0];
    const imagePreviewContainer = document.getElementById('imagePreviewContainer');
    uploadedBase64Image = null; // Reset previous image

    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            uploadedBase64Image = e.target.result;
            imagePreviewContainer.innerHTML = `<p class="image-preview-label">Image Preview:</p><img src="${uploadedBase64Image}" alt="Uploaded product" class="uploaded-image">`;
            imagePreviewContainer.style.display = 'block';
        };
        reader.readAsDataURL(file);
    } else {
        imagePreviewContainer.innerHTML = '';
        imagePreviewContainer.style.display = 'none';
    }
}

/**
 * Technical Drawing Assistant: Generates textual specifications for technical drawings.
 */
async function handleTechnicalDrawingGeneration() {
    const drawingDescriptionInput = document.getElementById('drawingDescription');
    const drawingResultsDiv = document.getElementById('drawingResults');
    const drawingDescription = drawingDescriptionInput.value.trim();

    clearResults('drawingResults');

    if (!drawingDescription && !uploadedBase64Image) {
        clearResults('drawingResults', "Please provide a description or upload an image to generate the drawing specification.");
        return;
    }

    setLoadingState('drawingResults', true, 'Generating drawing specification...');

    let prompt = "";
    if (drawingDescription) {
        prompt += `Generate a detailed textual specification for a technical drawing based on the following product description: "${drawingDescription}".`;
    }
    if (uploadedBase64Image) {
        // If there's also a description, combine the prompt
        if (drawingDescription) {
            prompt += ` Also, analyze the provided image of a product and incorporate its visual information into the technical drawing specification.`;
        } else {
            prompt += `Analyze the provided image of a product and generate a detailed textual specification for a technical drawing based on its visual information.`;
        }
    }

    const response = await callGeminiAPI(prompt, uploadedBase64Image);

    setLoadingState('drawingResults', false);
    drawingResultsDiv.innerHTML = `
        <div class="ai-response-content">
            <h4>Generated Drawing Specification:</h4>
            <pre>${response}</pre>
            <button class="copy-button" onclick="copyToClipboard(document.querySelector('#drawingResults pre').innerText, 'drawingResults')">Copy to Clipboard</button>
        </div>
    `;
    drawingResultsDiv.style.display = 'block';
}

// ==========================================
// PROJECTS MANAGEMENT FUNCTIONS
// ==========================================

/**
 * Handles creation of a new project.
 */
function createNewProject() {
    const projectName = document.getElementById('newProjectName').value.trim();
    const projectDescription = document.getElementById('projectDescription').value.trim();
    const projectMaterial = document.getElementById('projectMaterial').value.trim();
    const projectProcess = document.getElementById('projectProcess').value.trim();
    const newProjectStatusDiv = document.getElementById('newProjectStatus');

    clearResults('newProjectStatus');

    if (!projectName || !projectDescription) {
        clearResults('newProjectStatus', 'Project name and description are required.');
        return;
    }

    const newProject = {
        id: Date.now(), // Unique ID based on timestamp
        name: projectName,
        description: projectDescription,
        material: projectMaterial || 'N/A',
        process: projectProcess || 'N/A',
        dateCreated: new Date().toLocaleDateString()
    };

    userSavedProjects.push(newProject);
    saveUserProjects(); // Save to localStorage and re-render

    clearResults('newProjectStatus', 'Project "' + projectName + '" created successfully!', 'success');
    // Clear form
    document.getElementById('newProjectName').value = '';
    document.getElementById('projectDescription').value = '';
    document.getElementById('projectMaterial').value = '';
    document.getElementById('projectProcess').value = '';
}

/**
 * Renders the list of user's saved projects.
 */
function renderUserProjects() {
    const userProjectsListDiv = document.getElementById('userProjectsList');
    if (!userProjectsListDiv) return;

    if (userSavedProjects.length === 0) {
        userProjectsListDiv.innerHTML = '<p class="info-message">No saved projects yet. Create one!</p>';
        return;
    }

    userProjectsListDiv.innerHTML = ''; // Clear previous list
    userSavedProjects.forEach(project => {
        const projectCard = document.createElement('div');
        projectCard.className = 'project-card';
        projectCard.innerHTML = `
            <div class="project-header">
                <i class="fas fa-folder-open"></i>
                <h3>${project.name}</h3>
            </div>
            <div class="project-details">
                <p><strong>Created:</strong> ${project.dateCreated}</p>
                <p><strong>Material:</strong> ${project.material}</p>
                <p><strong>Process:</strong> ${project.process}</p>
                <p><strong>Description:</strong> ${project.description.substring(0, 100)}${project.description.length > 100 ? '...' : ''}</p>
            </div>
            <div class="project-actions">
                <button class="tool-button" onclick="viewProject(${project.id})">View/Edit</button>
                <button class="tool-button ai-button-red" onclick="deleteProject(${project.id})">Delete</button>
            </div>
        `;
        userProjectsListDiv.appendChild(projectCard);
    });
}

/**
 * Simulate viewing/editing a project.
 * @param {number} projectId - The ID of the project to view.
 */
function viewProject(projectId) {
    const project = userSavedProjects.find(p => p.id === projectId);
    if (project) {
        alert(`Viewing Project: ${project.name}\nDescription: ${project.description}\n(In a real app, this would open a detailed project editor)`);
        // In a real application, you'd navigate to a detailed project view/edit page
    }
}

/**
 * Deletes a project from the user's saved projects.
 * @param {number} projectId - The ID of the project to delete.
 */
function deleteProject(projectId) {
    if (confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
        userSavedProjects = userSavedProjects.filter(p => p.id !== projectId);
        saveUserProjects(); // Save updated list and re-render
        alert('Project deleted successfully.');
    }
}

// ==========================================
// ACCOUNT AND STORAGE FUNCTIONS
// ==========================================

/**
 * Simulate user logout.
 */
function handleLogout() {
    if (confirm('Are you sure you want to log out?')) {
        alert('You have been logged out.');
        // In a real app, clear session/token, redirect to login page
        // For this demo, we just alert
    }
}

/**
 * Simulate printing files.
 */
function handlePrintFiles() {
    alert('Simulating printing all saved files. (In a real app, this would open a print dialog/PDF generation).');
    // In a real app: iterate through saved files, generate printable view or PDF
}

/**
 * Simulate exporting files.
 */
function handleExportFiles() {
    alert('Simulating exporting all saved files. (In a real app, this would allow downloading a ZIP or specific file types).');
    // In a real app: package files for download
}

/**
 * Renders the list of files in user storage (currently, just user projects).
 */
function renderUserStorageFiles() {
    const fileListDiv = document.getElementById('fileList');
    if (!fileListDiv) return;

    if (userSavedProjects.length === 0) {
        fileListDiv.innerHTML = '<p class="info-message">No files in storage. Saved projects will appear here.</p>';
        return;
    }

    fileListDiv.innerHTML = '<h4>Your Projects:</h4>';
    userSavedProjects.forEach(project => {
        const fileItem = document.createElement('div');
        fileItem.className = 'storage-file-item';
        fileItem.innerHTML = `
            <span><i class="fas fa-file-alt"></i> ${project.name}.arcside (${project.dateCreated})</span>
            <button onclick="viewProject(${project.id})" title="View Project Details"><i class="fas fa-eye"></i></button>
            <button onclick="deleteProject(${project.id})" title="Delete Project"><i class="fas fa-trash"></i></button>
        `;
        fileListDiv.appendChild(fileItem);
    });
}


/**
 * Simulate clearing all user storage.
 */
function handleClearStorage() {
    if (confirm('Are you sure you want to clear ALL your saved projects and files? This cannot be undone!')) {
        userSavedProjects = [];
        saveUserProjects(); // Clear from localStorage and re-render
        clearResults('fileList', 'All files cleared from storage.', 'success');
        renderUserStorageFiles(); // Update display
    }
}