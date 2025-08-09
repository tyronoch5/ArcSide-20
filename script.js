/**
 * ==========================================
 * ArcSide™ - Professional Welding & Fabrication App
 * JavaScript Functionality
 * 
 * This file contains all the interactive functionality for the ArcSide™ app
 * including tab navigation, welding calculators, and utility functions.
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

// ==========================================
// INITIALIZATION
// ==========================================

/**
 * Initialize the application when DOM is loaded
 */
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
    
    // Auto-focus on first input in tools (for better UX)
    setTimeout(() => {
        const firstInput = document.querySelector('#tools input');
        if (firstInput && currentTab === 'tools') {
            firstInput.focus();
        }
    }, 100);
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
 * Initialize event listeners for settings
 */
function initializeEventListeners() {
    // Settings event listeners
    const themeSelect = document.getElementById('themeSelect');
    const fontSizeSelect = document.getElementById('fontSizeSelect');
    const unitsSelect = document.getElementById('unitsSelect');
    const precisionSelect = document.getElementById('precisionSelect');
    
    if (themeSelect) {
        themeSelect.addEventListener('change', function() {
            appSettings.theme = this.value;
            applySettings();
            saveSettings();
        });
    }
    
    if (fontSizeSelect) {
        fontSizeSelect.addEventListener('change', function() {
            appSettings.fontSize = this.value;
            applySettings();
            saveSettings();
        });
    }
    
    if (unitsSelect) {
        unitsSelect.addEventListener('change', function() {
            appSettings.units = this.value;
            saveSettings();
        });
    }
    
    if (precisionSelect) {
        precisionSelect.addEventListener('change', function() {
            appSettings.precision = parseInt(this.value);
            saveSettings();
        });
    }
    
    // Notification checkboxes
    const emailNotifications = document.getElementById('emailNotifications');
    const pushNotifications = document.getElementById('pushNotifications');
    const updateNotifications = document.getElementById('updateNotifications');
    
    if (emailNotifications) {
        emailNotifications.addEventListener('change', function() {
            appSettings.notifications.email = this.checked;
            saveSettings();
        });
    }
    
    if (pushNotifications) {
        pushNotifications.addEventListener('change', function() {
            appSettings.notifications.push = this.checked;
            saveSettings();
        });
    }
    
    if (updateNotifications) {
        updateNotifications.addEventListener('change', function() {
            appSettings.notifications.updates = this.checked;
            saveSettings();
        });
    }
    
    // Feedback form
    const feedbackForm = document.querySelector('.feedback-form');
    if (feedbackForm) {
        feedbackForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleFeedbackSubmission();
        });
    }
}

// ==========================================
// NAVIGATION FUNCTIONS
// ==========================================

/**
 * Switch between tabs/pages
 * @param {string} tabName - The name of the tab to switch to
 */
function switchTab(tabName) {
    // Hide all pages
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => {
        page.classList.remove('active');
    });
    
    // Show target page
    const targetPage = document.getElementById(tabName);
    if (targetPage) {
        targetPage.classList.add('active');
    }
    
    // Update navigation buttons
    const navButtons = document.querySelectorAll('.nav-button');
    navButtons.forEach(button => {
        button.classList.remove('active');
        if (button.getAttribute('data-tab') === tabName) {
            button.classList.add('active');
        }
    });
    
    // Update current tab
    currentTab = tabName;
    
    // Log for debugging
    console.log(`Switched to tab: ${tabName}`);
    
    // Focus management for accessibility
    if (tabName === 'tools') {
        setTimeout(() => {
            const firstInput = document.querySelector('#tools input');
            if (firstInput) firstInput.focus();
        }, 100);
    }
}

// ==========================================
// WELDING CALCULATOR FUNCTIONS
// ==========================================

/**
 * Calculate welding settings based on material type and thickness
 */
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
    
    // Calculate additional parameters
    const wireSpeed = Math.round(amperage * 0.8); // Approximate wire speed for GMAW
    const gasFlow = Math.round(thickness * 2 + 15); // CFH for shielding gas
    const heatInput = Math.round((amperage * voltage / travelSpeed) * 10) / 10; // kJ/mm
    
    // Display results
    resultsDiv.innerHTML = `
        <h4>Recommended Settings for ${materialType.charAt(0).toUpperCase() + materialType.slice(1)}</h4>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-top: 1rem;">
            <div>
                <p><strong>Amperage:</strong> ${amperage} A</p>
                <p><strong>Voltage:</strong> ${voltage} V</p>
                <p><strong>Travel Speed:</strong> ${travelSpeed} mm/min</p>
            </div>
            <div>
                <p><strong>Wire Speed:</strong> ${wireSpeed} ipm</p>
                <p><strong>Gas Flow:</strong> ${gasFlow} CFH</p>
                <p><strong>Heat Input:</strong> ${heatInput} kJ/mm</p>
            </div>
            <div>
                <p><strong>Penetration:</strong> ${penetration} mm</p>
                <p><strong>Material:</strong> ${thickness} mm ${materialType}</p>
                <p><strong>Process:</strong> ${materialType === 'aluminum' ? 'GMAW (MIG)' : 'SMAW/GMAW'}</p>
            </div>
        </div>
        <div style="margin-top: 1rem; padding: 1rem; background: var(--background-light); border-radius: var(--radius-md); border-left: 4px solid var(--success-green);">
            <p><strong>Note:</strong> These are recommended starting parameters. Always perform test welds and adjust settings based on actual welding conditions and requirements.</p>
        </div>
    `;
}

// ==========================================
// PIPE LAYOUT CALCULATOR FUNCTIONS
// ==========================================

/**
 * Calculate pipe layout parameters
 */
function calculatePipeLayout() {
    const outerDiameter = parseFloat(document.getElementById('outerDiameter').value);
    const wallThickness = parseFloat(document.getElementById('wallThickness').value);
    const notchAngle = parseFloat(document.getElementById('notchAngle').value);
    const resultsDiv = document.getElementById('pipeResults');
    
    // Validate inputs
    if (!outerDiameter || outerDiameter <= 0) {
        resultsDiv.innerHTML = '<p style="color: var(--error-red);"><strong>Error:</strong> Please enter a valid outer diameter greater than 0.</p>';
        return;
    }
    
    if (!wallThickness || wallThickness <= 0) {
        resultsDiv.innerHTML = '<p style="color: var(--error-red);"><strong>Error:</strong> Please enter a valid wall thickness greater than 0.</p>';
        return;
    }
    
    if (!notchAngle || notchAngle <= 0 || notchAngle > 180) {
        resultsDiv.innerHTML = '<p style="color: var(--error-red);"><strong>Error:</strong> Please enter a valid notch angle between 1 and 180 degrees.</p>';
        return;
    }
    
    if (wallThickness >= outerDiameter / 2) {
        resultsDiv.innerHTML = '<p style="color: var(--error-red);"><strong>Error:</strong> Wall thickness cannot be greater than or equal to radius.</p>';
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
    
    // Calculate material removal
    const notchArea = (notchRadians / 2) * Math.pow(outerDiameter/2, 2) - (outerDiameter/2) * Math.cos(notchRadians/2) * (outerDiameter/2) * Math.sin(notchRadians/2);
    const materialRemoved = notchArea * wallThickness; // Approximate for complex geometry
    
    // Format results with precision
    const precision = appSettings.precision;
    
    resultsDiv.innerHTML = `
        <h4>Pipe Layout Calculations</h4>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-top: 1rem;">
            <div>
                <h5 style="color: var(--primary-blue); margin-bottom: 0.5rem;">Pipe Dimensions</h5>
                <p><strong>Outer Diameter:</strong> ${outerDiameter.toFixed(precision)} mm</p>
                <p><strong>Inner Diameter:</strong> ${innerDiameter.toFixed(precision)} mm</p>
                <p><strong>Wall Thickness:</strong> ${wallThickness.toFixed(precision)} mm</p>
                <p><strong>Circumference:</strong> ${circumference.toFixed(precision)} mm</p>
            </div>
            <div>
                <h5 style="color: var(--primary-blue); margin-bottom: 0.5rem;">Notch Calculations</h5>
                <p><strong>Notch Angle:</strong> ${notchAngle.toFixed(precision)}°</p>
                <p><strong>Arc Length:</strong> ${arcLength.toFixed(precision)} mm</p>
                <p><strong>Chord Length:</strong> ${chordLength.toFixed(precision)} mm</p>
                <p><strong>Sagitta Height:</strong> ${sagittalHeight.toFixed(precision)} mm</p>
            </div>
            <div>
                <h5 style="color: var(--primary-blue); margin-bottom: 0.5rem;">Material Data</h5>
                <p><strong>Cross-Section Area:</strong> ${crossSectionalArea.toFixed(precision)} mm²</p>
                <p><strong>Material Removed:</strong> ${materialRemoved.toFixed(precision)} mm³</p>
                <p><strong>Weight per Meter:</strong> ${(crossSectionalArea * 0.00785).toFixed(precision)} kg/m</p>
                <p><strong>Inside Area:</strong> ${(Math.PI * Math.pow(innerDiameter/2, 2)).toFixed(precision)} mm²</p>
            </div>
        </div>
        <div style="margin-top: 1rem; padding: 1rem; background: var(--background-light); border-radius: var(--radius-md); border-left: 4px solid var(--primary-blue);">
            <p><strong>Layout Tips:</strong></p>
            <ul style="margin-left: 1rem; margin-top: 0.5rem;">
                <li>Use the chord length for measuring cut lines</li>
                <li>Mark the arc length for precise positioning</li>
                <li>Consider material expansion during welding</li>
                <li>Add 1-2mm for grinding and finishing</li>
            </ul>
        </div>
    `;
}

// ==========================================
// CONVERSION CALCULATOR FUNCTIONS
// ==========================================

/**
 * Convert length between mm and inches
 * @param {string} fromUnit - The unit to convert from ('mm' or 'inch')
 */
function convertLength(fromUnit) {
    const mmInput = document.getElementById('mmInput');
    const inchInput = document.getElementById('inchInput');
    
    if (fromUnit === 'mm') {
        const mmValue = parseFloat(mmInput.value);
        if (!isNaN(mmValue) && mmValue !== '') {
            const inchValue = mmValue / 25.4;
            inchInput.value = inchValue.toFixed(appSettings.precision);
        } else {
            inchInput.value = '';
        }
    } else if (fromUnit === 'inch') {
        const inchValue = parseFloat(inchInput.value);
        if (!isNaN(inchValue) && inchValue !== '') {
            const mmValue = inchValue * 25.4;
            mmInput.value = mmValue.toFixed(appSettings.precision);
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
    
    if (fromUnit === 'kg') {
        const kgValue = parseFloat(kgInput.value);
        if (!isNaN(kgValue) && kgValue !== '') {
            const lbsValue = kgValue * 2.20462;
            lbsInput.value = lbsValue.toFixed(appSettings.precision);
        } else {
            lbsInput.value = '';
        }
    } else if (fromUnit === 'lbs') {
        const lbsValue = parseFloat(lbsInput.value);
        if (!isNaN(lbsValue) && lbsValue !== '') {
            const kgValue = lbsValue / 2.20462;
            kgInput.value = kgValue.toFixed(appSettings.precision);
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
    
    if (fromUnit === 'c') {
        const celsiusValue = parseFloat(celsiusInput.value);
        if (!isNaN(celsiusValue) && celsiusValue !== '') {
            const fahrenheitValue = (celsiusValue * 9/5) + 32;
            fahrenheitInput.value = fahrenheitValue.toFixed(appSettings.precision);
        } else {
            fahrenheitInput.value = '';
        }
    } else if (fromUnit === 'f') {
        const fahrenheitValue = parseFloat(fahrenheitInput.value);
        if (!isNaN(fahrenheitValue) && fahrenheitValue !== '') {
            const celsiusValue = (fahrenheitValue - 32) * 5/9;
            celsiusInput.value = celsiusValue.toFixed(appSettings.precision);
        } else {
            celsiusInput.value = '';
        }
    }
}

// ==========================================
// WELDING COST CALCULATOR FUNCTIONS
// ==========================================

/**
 * Calculate total welding cost
 */
function calculateWeldingCost() {
    const materialCost = parseFloat(document.getElementById('materialCost').value);
    const gasCost = parseFloat(document.getElementById('gasCost').value);
    const laborRate = parseFloat(document.getElementById('laborRate').value);
    const estimatedHours = parseFloat(document.getElementById('estimatedHours').value);
    const resultsDiv = document.getElementById('costResults');
    
    // Validate inputs
    if (!materialCost || materialCost < 0) {
        resultsDiv.innerHTML = '<p style="color: var(--error-red);"><strong>Error:</strong> Please enter a valid material cost.</p>';
        return;
    }
    
    if (!gasCost || gasCost < 0) {
        resultsDiv.innerHTML = '<p style="color: var(--error-red);"><strong>Error:</strong> Please enter a valid gas cost.</p>';
        return;
    }
    
    if (!laborRate || laborRate < 0) {
        resultsDiv.innerHTML = '<p style="color: var(--error-red);"><strong>Error:</strong> Please enter a valid labor rate.</p>';
        return;
    }
    
    if (!estimatedHours || estimatedHours <= 0) {
        resultsDiv.innerHTML = '<p style="color: var(--error-red);"><strong>Error:</strong> Please enter valid estimated hours.</p>';
        return;
    }
    
    // Calculate costs
    const totalLaborCost = laborRate * estimatedHours;
    const totalGasCost = gasCost * estimatedHours;
    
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
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-top: 1rem;">
            <div>
                <h5 style="color: var(--primary-blue); margin-bottom: 0.5rem;">Direct Costs</h5>
                <p><strong>Materials:</strong> ${formatCurrency(materialCost)}</p>
                <p><strong>Labor (${estimatedHours}h @ ${formatCurrency(laborRate)}/h):</strong> ${formatCurrency(totalLaborCost)}</p>
                <p><strong>Shielding Gas:</strong> ${formatCurrency(totalGasCost)}</p>
                <p><strong>Consumables:</strong> ${formatCurrency(consumablesCost)}</p>
            </div>
            <div>
                <h5 style="color: var(--primary-blue); margin-bottom: 0.5rem;">Indirect Costs</h5>
                <p><strong>Equipment Wear:</strong> ${formatCurrency(equipmentCost)}</p>
                <p><strong>Overhead (20%):</strong> ${formatCurrency(overheadCost)}</p>
                <p><strong>Profit Margin (15%):</strong> ${formatCurrency(profitMargin)}</p>
                <p><strong>Subtotal:</strong> ${formatCurrency(subtotal)}</p>
            </div>
            <div>
                <h5 style="color: var(--primary-blue); margin-bottom: 0.5rem;">Summary</h5>
                <p style="font-size: 1.2em; font-weight: bold; color: var(--success-green);"><strong>Total Cost:</strong> ${formatCurrency(totalCost)}</p>
                <p><strong>Cost per Hour:</strong> ${formatCurrency(totalCost / estimatedHours)}</p>
                <p><strong>Material %:</strong> ${((materialCost / totalCost) * 100).toFixed(1)}%</p>
                <p><strong>Labor %:</strong> ${((totalLaborCost / totalCost) * 100).toFixed(1)}%</p>
            </div>
        </div>
        <div style="margin-top: 1rem; padding: 1rem; background: var(--background-light); border-radius: var(--radius-md); border-left: 4px solid var(--accent-orange);">
            <p><strong>Cost Factors:</strong></p>
            <ul style="margin-left: 1rem; margin-top: 0.5rem;">
                <li>Add 10-20% contingency for complex projects</li>
                <li>Consider transportation and setup costs</li>
                <li>Include inspection and testing fees if required</li>
                <li>Factor in weather delays for outdoor work</li>
            </ul>
        </div>
    `;
}

// ==========================================
// SUPPORT AND FEEDBACK FUNCTIONS
// ==========================================

/**
 * Handle feedback form submission
 */
function handleFeedbackSubmission() {
    const textarea = document.querySelector('.feedback-form textarea');
    const submitButton = document.querySelector('.submit-button');
    
    if (!textarea.value.trim()) {
        alert('Please enter your feedback before submitting.');
        return;
    }
    
    // Simulate form submission
    submitButton.disabled = true;
    submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
    
    setTimeout(() => {
        // Reset form
        textarea.value = '';
        submitButton.disabled = false;
        submitButton.innerHTML = '<i class="fas fa-paper-plane"></i> Send Feedback';
        
        // Show success message
        const successDiv = document.createElement('div');
        successDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--success-green);
            color: white;
            padding: 1rem 2rem;
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-lg);
            z-index: 1001;
            animation: slideIn 0.3s ease-out;
        `;
        successDiv.innerHTML = '<i class="fas fa-check"></i> Thank you for your feedback!';
        document.body.appendChild(successDiv);
        
        // Remove success message after 3 seconds
        setTimeout(() => {
            successDiv.remove();
        }, 3000);
        
        // Log feedback (in a real app, this would be sent to a server)
        console.log('Feedback submitted:', textarea.value);
    }, 2000);
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

/**
 * Format number with proper precision
 * @param {number} value - The number to format
 * @param {number} precision - Number of decimal places
 * @returns {string} Formatted number
 */
function formatNumber(value, precision = appSettings.precision) {
    if (isNaN(value)) return '0';
    return parseFloat(value).toFixed(precision);
}

/**
 * Convert units based on app settings
 * @param {number} value - The value to convert
 * @param {string} fromUnit - Unit to convert from
 * @param {string} toUnit - Unit to convert to
 * @returns {number} Converted value
 */
function convertUnits(value, fromUnit, toUnit) {
    const conversions = {
        'mm_to_inch': 0.0393701,
        'inch_to_mm': 25.4,
        'kg_to_lbs': 2.20462,
        'lbs_to_kg': 0.453592,
        'c_to_f': (c) => (c * 9/5) + 32,
        'f_to_c': (f) => (f - 32) * 5/9
    };
    
    const conversionKey = `${fromUnit}_to_${toUnit}`;
    const conversion = conversions[conversionKey];
    
    if (typeof conversion === 'function') {
        return conversion(value);
    } else if (typeof conversion === 'number') {
        return value * conversion;
    }
    
    return value; // No conversion needed
}

/**
 * Show notification message
 * @param {string} message - The message to display
 * @param {string} type - The type of notification (success, error, warning, info)
 */
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    
    const colors = {
        success: 'var(--success-green)',
        error: 'var(--error-red)',
        warning: 'var(--warning-yellow)',
        info: 'var(--primary-blue)'
    };
    
    const icons = {
        success: 'fas fa-check',
        error: 'fas fa-exclamation-triangle',
        warning: 'fas fa-exclamation-circle',
        info: 'fas fa-info-circle'
    };
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${colors[type]};
        color: white;
        padding: 1rem 2rem;
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow-lg);
        z-index: 1001;
        animation: slideInRight 0.3s ease-out;
        max-width: 400px;
    `;
    
    notification.innerHTML = `<i class="${icons[type]}"></i> ${message}`;
    document.body.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-in';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 5000);
}

// ==========================================
// KEYBOARD SHORTCUTS AND ACCESSIBILITY
// ==========================================

/**
 * Handle keyboard shortcuts
 */
document.addEventListener('keydown', function(e) {
    // Alt + number keys for tab navigation
    if (e.altKey && !e.ctrlKey && !e.shiftKey) {
        switch(e.key) {
            case '1':
                e.preventDefault();
                switchTab('home');
                break;
            case '2':
                e.preventDefault();
                switchTab('tools');
                break;
            case '3':
                e.preventDefault();
                switchTab('projects');
                break;
            case '4':
                e.preventDefault();
                switchTab('support');
                break;
            case '5':
                e.preventDefault();
                switchTab('settings');
                break;
        }
    }
    
    // Enter key to trigger calculations when focused on input
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
        const toolCard = e.target.closest('.tool-card');
        if (toolCard) {
            const button = toolCard.querySelector('.tool-button');
            if (button) {
                button.click();
            }
        }
    }
});

// ==========================================
// PERFORMANCE OPTIMIZATION
// ==========================================

/**
 * Debounce function for performance optimization
 * @param {function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {function} Debounced function
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Add debounced event listeners for conversion inputs
document.addEventListener('DOMContentLoaded', function() {
    const conversionInputs = document.querySelectorAll('.conversion-section input');
    conversionInputs.forEach(input => {
        // Remove existing oninput attributes and add debounced listeners
        input.removeAttribute('oninput');
        
        if (input.id === 'mmInput') {
            input.addEventListener('input', debounce(() => convertLength('mm'), 300));
        } else if (input.id === 'inchInput') {
            input.addEventListener('input', debounce(() => convertLength('inch'), 300));
        } else if (input.id === 'kgInput') {
            input.addEventListener('input', debounce(() => convertWeight('kg'), 300));
        } else if (input.id === 'lbsInput') {
            input.addEventListener('input', debounce(() => convertWeight('lbs'), 300));
        } else if (input.id === 'celsiusInput') {
            input.addEventListener('input', debounce(() => convertTemperature('c'), 300));
        } else if (input.id === 'fahrenheitInput') {
            input.addEventListener('input', debounce(() => convertTemperature('f'), 300));
        }
    });
});

// ==========================================
// SERVICE WORKER REGISTRATION (Future PWA Support)
// ==========================================

/**
 * Register service worker for PWA functionality (when implemented)
 */
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        // Service worker registration will be implemented in future updates
        console.log('Service Worker support detected - PWA features coming soon!');
    });
}

// ==========================================
// DEVELOPMENT AND DEBUG FUNCTIONS
// ==========================================

/**
 * Debug function to test all calculators
 */
function debugTestCalculators() {
    console.log('Testing ArcSide™ Calculators...');
    
    // Test weld settings
    document.getElementById('materialType').value = 'steel';
    document.getElementById('thickness').value = '6';
    calculateWeldSettings();
    
    // Test pipe layout
    document.getElementById('outerDiameter').value = '100';
    document.getElementById('wallThickness').value = '5';
    document.getElementById('notchAngle').value = '45';
    calculatePipeLayout();
    
    // Test cost calculator
    document.getElementById('materialCost').value = '150';
    document.getElementById('gasCost').value = '8';
    document.getElementById('laborRate').value = '75';
    document.getElementById('estimatedHours').value = '4';
    calculateWeldingCost();
    
    console.log('Calculator tests completed successfully!');
}

// Make debug function available in console
window.debugTestCalculators = debugTestCalculators;

// ==========================================
// FINAL INITIALIZATION
// ==========================================

// Log successful script load
console.log('ArcSide™ JavaScript loaded successfully');
console.log('Available functions: switchTab(), calculateWeldSettings(), calculatePipeLayout(), calculateWeldingCost()');
console.log('Debug function: debugTestCalculators()');
console.log('Keyboard shortcuts: Alt+1-5 for tab navigation, Enter to calculate');
// Check if Service Worker is supported for future PWA features
if ('serviceWorker' in navigator) {
    console.log('Service Worker support detected - PWA features coming soon!');
}
