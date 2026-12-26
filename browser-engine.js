const urlField = document.getElementById('url-field');
const renderEngine = document.getElementById('web-render-engine');
const tabStrip = document.getElementById('tab-strip');
const newTabBtn = document.getElementById('new-tab-btn');
const refreshBtn = document.getElementById('refresh-btn');

// --- HELPER FUNCTION: SWITCH TO A TAB ---
function activateTab(tabElement, pageUrl, cleanDisplayUrl, tabTitleText) {
    const currentActive = document.querySelector('.tab.active');
    if (currentActive) {
        currentActive.classList.remove('active');
    }
    tabElement.classList.add('active');
    renderEngine.src = pageUrl;
    urlField.value = cleanDisplayUrl;
    tabElement.querySelector('.tab-title').textContent = tabTitleText;
}

// --- HELPER FUNCTION: CHECK IF ANY TABS ARE LEFT ---
// If zero tabs remain, this closes the app when running on desktop!
function checkEmptyBrowser() {
    const remainingTabs = document.querySelectorAll('.tab');

    if (remainingTabs.length === 0) {
        console.log("No tabs remaining. Initiating application shutdown sequence...");

        // THE DESKTOP CLOSE HOOK:
        // When running inside Electron at home, this safely shuts down the real app window.
        if (window.process && window.process.type === 'renderer') {
            const { ipcRenderer } = require('electron');
            ipcRenderer.send('close-active-window');
        } else {
            // Fallback for school simulation so you can see it working
            alert("NOCTURN Engine: Last tab closed. Application would exit here on desktop!");
            renderEngine.src = "about:blank";
            urlField.value = "";
        }
    }
}

// --- FUNCTION 1: PROTOCOL ROUTING ENGINE (ENTER KEY) ---
urlField.addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
        let inputUrl = urlField.value.trim();
        const activeTab = document.querySelector('.tab.active');

        if (inputUrl.toLowerCase() === 'nocturn://homepage') {
            activateTab(activeTab, "home.html", "NOCTURN://HomePage", "NOCTURN Homepage");
        } else if (inputUrl.toLowerCase() === 'nocturn://newtab') {
            activateTab(activeTab, "newtab.html", "NOCTURN://NewTab", "NOCTURN New Tab");
        } else {
            renderEngine.src = inputUrl;
            if (activeTab) {
                activeTab.querySelector('.tab-title').textContent = inputUrl;
            }
        }
    }
});

// --- FUNCTION 2: REFRESH TRIGGER ---
refreshBtn.addEventListener('click', function() {
    const currentSrc = renderEngine.src;
    renderEngine.src = '';
    renderEngine.src = currentSrc;
});

// --- FUNCTION 3: CONNECTING THE VERY FIRST DEFAULT TAB ---
const defaultTab = document.querySelector('.tab');
if (defaultTab) {
    defaultTab.addEventListener('click', function() {
        activateTab(defaultTab, "home.html", "NOCTURN://HomePage", "NOCTURN Homepage");
    });

    defaultTab.querySelector('.close-tab-btn').addEventListener('click', function(e) {
        e.stopPropagation();
        defaultTab.remove();
        // Check if that was our only tab
        checkEmptyBrowser();
    });
}

// --- FUNCTION 4: NEW TAB INJECTOR WITH SWITCHING & EXIT BRAINS ---
newTabBtn.addEventListener('click', function() {
    const newTab = document.createElement('div');
    newTab.className = 'tab';
    newTab.innerHTML = `
        <span class="tab-title">NOCTURN New Tab</span>
        <button class="close-tab-btn">×</button>
    `;

    tabStrip.insertBefore(newTab, newTabBtn);
    activateTab(newTab, "newtab.html", "NOCTURN://NewTab", "NOCTURN New Tab");

    newTab.addEventListener('click', function() {
        if (newTab.classList.contains('active')) return;

        if (urlField.value === "NOCTURN://HomePage") {
            activateTab(newTab, "home.html", "NOCTURN://HomePage", "NOCTURN Homepage");
        } else {
            activateTab(newTab, "newtab.html", "NOCTURN://NewTab", "NOCTURN New Tab");
        }
    });

    newTab.querySelector('.close-tab-btn').addEventListener('click', function(e) {
        e.stopPropagation();
        const wasActive = newTab.classList.contains('active');
        newTab.remove();

        // First, check if there are absolutely no tabs left
        const tabs = document.querySelectorAll('.tab');
        if (tabs.length === 0) {
            checkEmptyBrowser();
            return;
        }

        // If tabs are left, automatically select the last remaining one
        if (wasActive) {
            tabs[tabs.length - 1].click();
        }
    });
});
