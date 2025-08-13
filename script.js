
/**
 * ==========================================
 * ArcSide™ - Professional Welding & Fabrication App
 * JavaScript Functionality
 * ==========================================
 */

// ==========================================
// GLOBAL VARIABLES AND CONSTANTS
// ==========================================

// Welding constants for calculations
const WELDING_CONSTANTS = {
    steel: {
        amperage: 25,
        voltage: 0.5,
        baseVoltage: 18,
        travelSpeed: 2.5,
        penetration: 0.8
    },
    aluminum: {
        amperage: 35,
        voltage: 0.3,
        baseVoltage: 15,
        travelSpeed: 3.0,
        penetration: 0.6
    },
    stainless: {
        amperage: 20,
        voltage: 0.4,
        baseVoltage: 16,
        travelSpeed: 2.0,
        penetration: 0.7
    }
};

let currentTab = 'home';
let currentSubPage = {
    home: null,
    tools: 'toolsLanding',
    projects: 'projectsLanding',
    converters: 'unitsLanding',
    settings: 'settingsLanding'
};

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

let userSavedProjects = [];
let uploadedBase64Image = null;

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
// API INTEGRATION
// ==========================================

/**
 * Call the local OpenAI API
 */
async function callOpenAIAPI(prompt, systemMessage = '') {
    try {
        const response = await fetch('/api/openai', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                prompt: prompt,
                systemMessage: systemMessage || "You are a helpful welding and fabrication expert assistant."
            })
        });

        if (!response.ok) {
            throw new Error(`API request failed: ${response.statusText}`);
        }

        const data = await response.json();
        return data.content || 'No response generated';
    } catch (error) {
        console.error('Error calling OpenAI API:', error);
        return `AI service temporarily unavailable. Error: ${error.message}`;
    }
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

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
        alert('Failed to copy text.');
    });
}

function setLoadingState(resultsDivId, isLoading, loadingText = 'Loading...') {
    const resultsDiv = document.getElementById(resultsDivId);
    if (resultsDiv) {
        if (isLoading) {
            resultsDiv.innerHTML = `<p class="loading-message"><i class="fas fa-spinner fa-spin"></i> ${loadingText}</p>`;
            resultsDiv.style.display = 'block';
        } else {
            resultsDiv.querySelector('.loading-message')?.remove();
        }
    }
}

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

document.addEventListener('DOMContentLoaded', () => {
    console.log('ArcSide™ Application Initializing...');

    // Load settings and projects
    loadSettings();
    loadUserProjects();
    applySettings();
    initializeCoreEventListeners();
    initializeAIToolsEventListeners();

    // Initialize navigation
    const navButtons = document.querySelectorAll('.nav-button');
    navButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabName = button.dataset.tab;
            if (tabName) {
                switchTab(tabName);
            }
        });
    });

    // Set initial page
    switchTab('home');
    console.log('ArcSide™ Ready - Professional Welding & Fabrication Tools');
});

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

function saveSettings() {
    try {
        localStorage.setItem('arcside_settings', JSON.stringify(appSettings));
    } catch (error) {
        console.warn('Could not save settings to localStorage:', error);
    }
}

function loadUserProjects() {
    try {
        const savedProjects = localStorage.getItem('arcside_user_projects');
        if (savedProjects) {
            userSavedProjects = JSON.parse(savedProjects);
        }
    } catch (error) {
        console.warn('Could not load user projects from localStorage:', error);
    }
    renderUserProjects();
}

function saveUserProjects() {
    try {
        localStorage.setItem('arcside_user_projects', JSON.stringify(userSavedProjects));
    } catch (error) {
        console.warn('Could not save user projects to localStorage:', error);
    }
    renderUserProjects();
}

function applySettings() {
    document.body.classList.remove('theme-light', 'theme-dark');
    document.body.classList.add(`theme-${appSettings.theme}`);

    document.body.classList.remove('font-small', 'font-medium', 'font-large');
    document.body.classList.add(`font-${appSettings.fontSize}`);

    const themeSelect = document.getElementById('themeSelect');
    const fontSizeSelect = document.getElementById('fontSizeSelect');
    const unitsSelect = document.getElementById('unitsSelect');
    const precisionSelect = document.getElementById('precisionSelect');

    if (themeSelect) themeSelect.value = appSettings.theme;
    if (fontSizeSelect) fontSizeSelect.value = appSettings.fontSize;
    if (unitsSelect) unitsSelect.value = appSettings.units;
    if (precisionSelect) precisionSelect.value = appSettings.precision;

    const emailNotifications = document.getElementById('emailNotifications');
    const pushNotifications = document.getElementById('pushNotifications');
    const updateNotifications = document.getElementById('updateNotifications');

    if (emailNotifications) emailNotifications.checked = appSettings.notifications.email;
    if (pushNotifications) pushNotifications.checked = appSettings.notifications.push;
    if (updateNotifications) updateNotifications.checked = appSettings.notifications.updates;
}

function initializeCoreEventListeners() {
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

    document.querySelector('.feedback-form')?.addEventListener('submit', function(e) {
        e.preventDefault();
        handleFeedbackSubmission();
    });
}

// ==========================================
// NAVIGATION FUNCTIONS
// ==========================================

function switchTab(tabName) {
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => {
        page.classList.remove('active');
    });

    const targetPage = document.getElementById(tabName);
    if (targetPage) {
        targetPage.classList.add('active');
    }

    const navButtons = document.querySelectorAll('.nav-button');
    navButtons.forEach(button => {
        button.classList.remove('active');
        if (button.getAttribute('data-tab') === tabName) {
            button.classList.add('active');
        }
    });

    currentTab = tabName;
    showSubPage(currentTab, currentSubPage[currentTab]);
    console.log(`Switched to main tab: ${tabName}`);
}

function showSubPage(mainPageId, subPageId) {
    const mainPageElement = document.getElementById(mainPageId);
    if (!mainPageElement) {
        console.error(`Main page with ID ${mainPageId} not found.`);
        return;
    }

    const subPages = mainPageElement.querySelectorAll('.sub-page');
    subPages.forEach(subPage => {
        subPage.classList.remove('active');
    });

    const targetSubPage = document.getElementById(subPageId);
    if (targetSubPage) {
        targetSubPage.classList.add('active');
        currentSubPage[mainPageId] = subPageId;
        console.log(`Switched to sub-page: ${subPageId} within ${mainPageId}`);

        if (subPageId === 'myProjects') {
            renderUserProjects();
        }
        if (subPageId === 'userStorage') {
            renderUserStorageFiles();
        }
    } else {
        console.warn(`Sub-page with ID ${subPageId} not found within ${mainPageId}.`);
        const landingPageId = mainPageId + 'Landing';
        const landingPage = document.getElementById(landingPageId);
        if (landingPage) {
            landingPage.classList.add('active');
            currentSubPage[mainPageId] = landingPageId;
        }
    }
}

// ==========================================
// WELDING CALCULATOR FUNCTIONS
// ==========================================

function calculateWeldSettings() {
    const materialType = document.getElementById('materialType').value;
    const thickness = parseFloat(document.getElementById('thickness').value);
    const resultsDiv = document.getElementById('weldResults');

    clearResults('weldResults');

    if (!thickness || thickness <= 0) {
        clearResults('weldResults', 'Please enter a valid thickness greater than 0.');
        return;
    }

    if (thickness > 50) {
        clearResults('weldResults', 'Thickness exceeds recommended range. Please consult a welding engineer.', 'warning');
        return;
    }

    const constants = WELDING_CONSTANTS[materialType];
    const amperage = Math.round(constants.amperage * thickness);
    const voltage = Math.round((constants.baseVoltage + (constants.voltage * thickness)) * 10) / 10;
    const travelSpeed = Math.round(constants.travelSpeed * amperage);
    const penetration = Math.round(thickness * constants.penetration * 10) / 10;
    const wireSpeed = Math.round(amperage * 0.8);
    const gasFlow = Math.round(thickness * 2 + 15);
    const heatInput = Math.round((amperage * voltage / travelSpeed) * 10) / 10;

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
                    <li>Use appropriate shielding gas for the material.</li>
                    <li>Ensure proper joint preparation and cleaning.</li>
                    <li>Always perform test welds on scrap material.</li>
                </ul>
            </div>
        </div>
    `;
    resultsDiv.style.display = 'block';
}

function calculatePipeLayout() {
    const outerDiameter = parseFloat(document.getElementById('outerDiameter').value);
    const wallThickness = parseFloat(document.getElementById('wallThickness').value);
    const notchAngle = parseFloat(document.getElementById('notchAngle').value);
    const resultsDiv = document.getElementById('pipeResults');

    clearResults('pipeResults');

    if (!outerDiameter || outerDiameter <= 0 || !wallThickness || wallThickness <= 0 || !notchAngle || notchAngle <= 0) {
        clearResults('pipeResults', 'Please enter valid positive values for all fields.');
        return;
    }

    if (wallThickness * 2 >= outerDiameter) {
        clearResults('pipeResults', 'Wall thickness cannot be greater than or equal to half the outer diameter.');
        return;
    }

    const innerDiameter = outerDiameter - (2 * wallThickness);
    const circumference = Math.PI * outerDiameter;
    const innerCircumference = Math.PI * innerDiameter;
    const crossSectionalArea = Math.PI * (Math.pow(outerDiameter/2, 2) - Math.pow(innerDiameter/2, 2));
    const notchRadians = (notchAngle * Math.PI) / 180;
    const arcLength = (notchAngle / 360) * circumference;
    const chordLength = 2 * (outerDiameter / 2) * Math.sin(notchRadians / 2);
    const sagittalHeight = (outerDiameter / 2) * (1 - Math.cos(notchRadians / 2));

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
        </div>
    `;
    resultsDiv.style.display = 'block';
}

function calculateWeldingCost() {
    const materialCostPerKg = parseFloat(document.getElementById('materialCost').value);
    const materialWeightKg = parseFloat(document.getElementById('materialWeight').value);
    const laborRatePerHour = parseFloat(document.getElementById('laborRate').value);
    const estimatedHours = parseFloat(document.getElementById('estimatedHours').value);
    const gasConsumptionCFH = parseFloat(document.getElementById('gasConsumption').value);
    const gasCostPerCF = parseFloat(document.getElementById('gasCostPerCF').value);
    const resultsDiv = document.getElementById('costResults');

    clearResults('costResults');

    if (isNaN(materialCostPerKg) || isNaN(materialWeightKg) || isNaN(laborRatePerHour) || isNaN(estimatedHours) || isNaN(gasConsumptionCFH) || isNaN(gasCostPerCF) ||
        materialCostPerKg < 0 || materialWeightKg < 0 || laborRatePerHour < 0 || estimatedHours < 0 || gasConsumptionCFH < 0 || gasCostPerCF < 0) {
        clearResults('costResults', 'Please enter valid non-negative numbers for all inputs.');
        return;
    }

    const totalGasCF = (gasConsumptionCFH * estimatedHours);
    const materialCost = materialCostPerKg * materialWeightKg;
    const totalLaborCost = laborRatePerHour * estimatedHours;
    const totalGasCost = totalGasCF * gasCostPerCF;
    const consumablesCost = totalLaborCost * 0.15;
    const equipmentCost = totalLaborCost * 0.05;
    const overheadCost = (totalLaborCost + totalGasCost + consumablesCost + equipmentCost) * 0.20;
    const subtotal = materialCost + totalLaborCost + totalGasCost + consumablesCost + equipmentCost + overheadCost;
    const profitMargin = subtotal * 0.15;
    const totalCost = subtotal + profitMargin;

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
// UNIT CONVERTER FUNCTIONS
// ==========================================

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
// AI TOOLS FUNCTIONALITY
// ==========================================

function initializeAIToolsEventListeners() {
    document.getElementById('analyzeDefectButton')?.addEventListener('click', handleAnalyzeDefect);
    document.getElementById('generateWPSOutlineButton')?.addEventListener('click', handleGenerateWPSOutline);
    document.getElementById('generateWeldAssistantResponseButton')?.addEventListener('click', handleWeldAssistantResponse);
    document.getElementById('explainTerminologyButton')?.addEventListener('click', handleTerminologyExplanation);
    document.getElementById('checkCompatibilityButton')?.addEventListener('click', handleMaterialCompatibility);
    document.getElementById('generateDrawingDescriptionButton')?.addEventListener('click', handleTechnicalDrawingGeneration);
    document.getElementById('imageUpload')?.addEventListener('change', handleImagePreview);
}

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
    const response = await callOpenAIAPI(prompt);

    setLoadingState('defectAnalysisResults', false);
    defectAnalysisResultsDiv.innerHTML = `
        <div class="ai-response-content">
            <h4>Defect Analysis Results:</h4>
            <pre>${response}</pre>
            <button class="copy-button" onclick="copyToClipboard(document.querySelector('#defectAnalysisResults pre').innerText, 'defectAnalysisResults')">Copy to Clipboard</button>
        </div>
    `;
    defectAnalysisResultsDiv.style.display = 'block';
}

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

    Include sections for: General Information, Joints, Base Metals, Filler Metals, Position, Preheat, Post Weld Heat Treatment, Gas, Electrical Characteristics, Technique, and Notes/Remarks. Format the output clearly with headings and bullet points.`;
    
    const response = await callOpenAIAPI(prompt);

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
    const response = await callOpenAIAPI(prompt);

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
    const response = await callOpenAIAPI(prompt);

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
    const response = await callOpenAIAPI(prompt);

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

function handleImagePreview(event) {
    const file = event.target.files[0];
    const imagePreviewContainer = document.getElementById('imagePreviewContainer');
    uploadedBase64Image = null;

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
        if (drawingDescription) {
            prompt += ` Note: Image analysis is not currently available, focusing on text description.`;
        } else {
            prompt = `Note: Image analysis is not currently available. Please provide a text description of your product for drawing specification generation.`;
        }
    }

    const response = await callOpenAIAPI(prompt);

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
        id: Date.now(),
        name: projectName,
        description: projectDescription,
        material: projectMaterial || 'N/A',
        process: projectProcess || 'N/A',
        dateCreated: new Date().toLocaleDateString()
    };

    userSavedProjects.push(newProject);
    saveUserProjects();

    clearResults('newProjectStatus', 'Project "' + projectName + '" created successfully!', 'success');
    document.getElementById('newProjectName').value = '';
    document.getElementById('projectDescription').value = '';
    document.getElementById('projectMaterial').value = '';
    document.getElementById('projectProcess').value = '';
}

function renderUserProjects() {
    const userProjectsListDiv = document.getElementById('userProjectsList');
    if (!userProjectsListDiv) return;

    if (userSavedProjects.length === 0) {
        userProjectsListDiv.innerHTML = '<p class="info-message">No saved projects yet. Create one!</p>';
        return;
    }

    userProjectsListDiv.innerHTML = '';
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

function viewProject(projectId) {
    const project = userSavedProjects.find(p => p.id === projectId);
    if (project) {
        alert(`Viewing Project: ${project.name}\nDescription: ${project.description}\n(In a real app, this would open a detailed project editor)`);
    }
}

function deleteProject(projectId) {
    if (confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
        userSavedProjects = userSavedProjects.filter(p => p.id !== projectId);
        saveUserProjects();
        alert('Project deleted successfully.');
    }
}

// ==========================================
// ACCOUNT AND STORAGE FUNCTIONS
// ==========================================

function handleFeedbackSubmission() {
    const feedbackMessage = document.getElementById('feedbackMessage').value.trim();
    
    if (!feedbackMessage) {
        clearResults('feedbackStatus', 'Please enter your feedback message.');
        return;
    }

    setLoadingState('feedbackStatus', true, 'Sending feedback...');
    setTimeout(() => {
        clearResults('feedbackStatus', 'Thank you for your feedback! We\'ve received your message.', 'success');
        document.getElementById('feedbackMessage').value = '';
    }, 2000);
}

function handleLogout() {
    if (confirm('Are you sure you want to log out?')) {
        alert('You have been logged out.');
    }
}

function handlePrintFiles() {
    alert('Simulating printing all saved files. (In a real app, this would open a print dialog/PDF generation).');
}

function handleExportFiles() {
    alert('Simulating exporting all saved files. (In a real app, this would allow downloading a ZIP or specific file types).');
}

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

function handleClearStorage() {
    if (confirm('Are you sure you want to clear ALL your saved projects and files? This cannot be undone!')) {
        userSavedProjects = [];
        saveUserProjects();
        clearResults('fileList', 'All files cleared from storage.', 'success');
        renderUserStorageFiles();
    }
}

console.log('ArcSide™ JavaScript loaded successfully');
