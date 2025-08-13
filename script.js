/**
 * ArcSide™ - Professional Welding & Fabrication App
 * Main JavaScript File
 */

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

// Current active tab
let currentTab = 'home';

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

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    console.log('ArcSide™ Application Initializing...');

    // Load settings from localStorage
    loadSettings();

    // Apply saved settings
    applySettings();

    // Initialize event listeners
    initializeEventListeners();

    // Show welcome message
    console.log('ArcSide™ Ready - Professional Welding & Fabrication Tools');
});

// Function to load settings from localStorage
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

// Function to save settings to localStorage
function saveSettings() {
    try {
        localStorage.setItem('arcside_settings', JSON.stringify(appSettings));
    } catch (error) {
        console.warn('Could not save settings to localStorage:', error);
    }
}

// Function to apply settings to the interface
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

// Initialize event listeners
function initializeEventListeners() {
    // Settings event listeners
    const themeSelect = document.getElementById('themeSelect');
    if (themeSelect) {
        themeSelect.addEventListener('change', function() {
            appSettings.theme = this.value;
            applySettings();
            saveSettings();
        });
    }

    const fontSizeSelect = document.getElementById('fontSizeSelect');
    if (fontSizeSelect) {
        fontSizeSelect.addEventListener('change', function() {
            appSettings.fontSize = this.value;
            applySettings();
            saveSettings();
        });
    }

    const unitsSelect = document.getElementById('unitsSelect');
    if (unitsSelect) {
        unitsSelect.addEventListener('change', function() {
            appSettings.units = this.value;
            saveSettings();
        });
    }

    const precisionSelect = document.getElementById('precisionSelect');
    if (precisionSelect) {
        precisionSelect.addEventListener('change', function() {
            appSettings.precision = parseInt(this.value);
            saveSettings();
        });
    }

    // Notification checkboxes
    const emailNotifications = document.getElementById('emailNotifications');
    if (emailNotifications) {
        emailNotifications.addEventListener('change', function() {
            appSettings.notifications.email = this.checked;
            saveSettings();
        });
    }

    const pushNotifications = document.getElementById('pushNotifications');
    if (pushNotifications) {
        pushNotifications.addEventListener('change', function() {
            appSettings.notifications.push = this.checked;
            saveSettings();
        });
    }

    const updateNotifications = document.getElementById('updateNotifications');
    if (updateNotifications) {
        updateNotifications.addEventListener('change', function() {
            appSettings.notifications.updates = this.checked;
            saveSettings();
        });
    }

    // Initialize burger menu functionality
    initializeBurgerMenu();

    // Initialize image preview for technical drawing
    initializeImagePreview();

    // Add click handlers for AI buttons
    setupAIButtonHandlers();
}

// Function to calculate weld settings
function calculateWeldSettings() {
    const materialType = document.getElementById('materialType').value;
    const thickness = parseFloat(document.getElementById('thickness').value);
    const resultsDiv = document.getElementById('weldResults');

    // Validate inputs
    if (!thickness || thickness <= 0) {
        resultsDiv.innerHTML = '<p style="color: var(--error-red);"><strong>Error:</strong> Please enter a valid thickness greater than 0.</p>';
        return;
    }

    if (thickness > 50) {
        resultsDiv.innerHTML = '<p style="color: var(--warning-yellow);"><strong>Warning:</strong> Thickness exceeds recommended range. Please consult a welding engineer.</p>';
        return;
    }

    // Get material constants
    const constants = WELDING_CONSTANTS[materialType];

    // Calculate welding parameters
    const amperage = Math.round(constants.amperage * thickness);
    const voltage = Math.round((constants.baseVoltage + (constants.voltage * thickness)) * 10) / 10;
    const travelSpeed = Math.round(constants.travelSpeed * amperage);
    const penetration = Math.round(thickness * constants.penetration * 10) / 10;

    // Display results
    resultsDiv.innerHTML = `
        <h4>Recommended Settings for ${materialType.charAt(0).toUpperCase() + materialType.slice(1)}</h4>
        <div class="results-grid">
            <div>
                <p><strong>Amperage:</strong> ${amperage} A</p>
                <p><strong>Voltage:</strong> ${voltage} V</p>
                <p><strong>Travel Speed:</strong> ${travelSpeed} mm/min</p>
            </div>
            <div>
                <p><strong>Penetration:</strong> ${penetration} mm</p>
                <p><strong>Material:</strong> ${thickness} mm ${materialType}</p>
            </div>
        </div>
    `;
}

// Other functions (switchTab, calculatePipeLayout, etc.) would go here
// Make sure all functions are properly connected to your HTML elements