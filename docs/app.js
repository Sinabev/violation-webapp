// Original sample records from the April 2025 HTML, retained for offline viewing.
const preloadedErrors = [
    {time: "12:34:56", date: "05/03/2025", duration: "02:45"},
    {time: "14:22:30", date: "05/03/2025", duration: "03:10"},
    {time: "09:15:45", date: "06/03/2025", duration: "01:30"},
    {time: "17:50:22", date: "06/03/2025", duration: "04:20"}
];
let errors = preloadedErrors.map(error => {
    const [day, month, year] = error.date.split('/').map(Number);
    const [hour, minute, second] = error.time.split(':').map(Number);
    return {...error, timestamp: new Date(year, month - 1, day, hour, minute, second).getTime()};
});
let currentPage = 'home';
const live = Boolean(window.DULDUL_FIREBASE_CONFIG);
const openedAt = Date.now();
const twoHours = 2 * 60 * 60 * 1000;

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.style.left = sidebar.style.left === '0px' ? '-250px' : '0px';
}

function loadPage(page) {
    currentPage = page;
    const content = document.getElementById('content');
    if (page === 'home') {
        content.innerHTML = '<div id="error-container"></div>';
        showErrors(true);
    } else if (page === 'history') {
        content.innerHTML = '<h1>📜 History</h1><p>Errors grouped by day:</p><div id="error-container"></div>';
        showErrors(false, true);
    } else if (page === 'about') {
        content.innerHTML = `<h1>ℹ️ About Us</h1>
        <p>Walkway Non-Compliance Detection System is an affordable, reliable solution designed for startups and emerging companies to safeguard their employees from potential hazards.</p>
        <p>The application alerts employers by highlighting errors and discrepancies, ensuring they remain informed about the current state of their workplace.</p>
        <h2>👨‍💼👩‍💼 DÜLDÜL Company Team Members:</h2>
        <ul style="list-style-type: none; padding: 0;">
            <li>✅ Furkan Akkoyun</li><li>✅ Emre Ant</li><li>✅ Yusuf Baran</li>
            <li>✅ Elif Çağla Tay</li><li>✅ Şevket Ege Yeşilyurt</li><li>✅ Sina Zehtaban</li>
        </ul>`;
    }
    document.getElementById('sidebar').style.left = '-250px';
}

function sendSupportEmail() {
    // The historical contact address is no longer maintained.
    alert('For project information, see About Us and the repository documentation.');
}

function createErrorBox(error, container) {
    const errorBox = document.createElement('div');
    errorBox.classList.add('error-box');
    // Build the card with text nodes, not HTML from database entries.
    const title = document.createElement('h2');
    title.textContent = 'A New Error Detected!';
    errorBox.appendChild(title);
    for (const [label, value] of [['Time:', `${error.time} -- ${error.date}`], ['Duration of Error:', error.duration]]) {
        const line = document.createElement('p');
        const strong = document.createElement('strong');
        strong.textContent = label;
        line.append(strong, ` ${value}`);
        errorBox.appendChild(line);
    }
    container.appendChild(errorBox);
}

function showErrors(autoDelete, groupByDate = false) {
    const container = document.getElementById('error-container');
    if (!container) return;
    container.replaceChildren();
    let lastDate = '';
    const now = Date.now();
    const records = errors.filter(error => !autoDelete || (live ? now - error.timestamp < twoHours : now - openedAt < twoHours))
        .sort((a, b) => b.timestamp - a.timestamp);
    if (!records.length) {
        container.textContent = 'No recent errors.';
        return;
    }
    for (const error of records) {
        if (groupByDate && error.date !== lastDate) {
            const heading = document.createElement('div');
            heading.className = 'date-header';
            heading.textContent = error.date;
            container.appendChild(heading);
            lastDate = error.date;
        }
        createErrorBox(error, container);
    }
}

function fromDatabase(records) {
    return Object.values(records || {}).flatMap(record => {
        if (!record || typeof record !== 'object' || record.timestamp == null) return [];
        const timestamp = new Date(record.timestamp).getTime();
        if (!Number.isFinite(timestamp)) return [];
        const date = new Date(timestamp);
        const duration = Number(record.violation_duration);
        return [{timestamp, date: date.toLocaleDateString('en-GB'), time: date.toLocaleTimeString('en-GB'),
            duration: record.violation_duration != null && Number.isFinite(duration) && duration >= 0 ? `${duration.toFixed(2)} sec` : 'N/A'}];
    });
}

function script(src) {
    return new Promise((resolve, reject) => {
        const node = document.createElement('script');
        node.src = src;
        node.onload = resolve;
        node.onerror = reject;
        document.head.appendChild(node);
    });
}

async function startFirebase() {
    // Opt-in deployment mode: no SDK requests or credentials in the archived interface.
    const base = 'https://www.gstatic.com/firebasejs/9.23.0/';
    await script(base + 'firebase-app-compat.js');
    await script(base + 'firebase-auth-compat.js');
    await script(base + 'firebase-database-compat.js');
    firebase.initializeApp(window.DULDUL_FIREBASE_CONFIG);
    const auth = firebase.auth();
    await new Promise(resolve => {
        const unsubscribe = auth.onAuthStateChanged(() => {unsubscribe(); resolve();});
    });
    if (!auth.currentUser) {
        location.href = './login.html';
        return;
    }
    firebase.database().ref('violations').on('value', snapshot => {
        errors = fromDatabase(snapshot.val());
        if (currentPage === 'home') showErrors(true);
        if (currentPage === 'history') showErrors(false, true);
    }, error => {
        console.error(error);
        const container = document.getElementById('error-container');
        if (container) container.textContent = 'Unable to read violation logs.';
    });
}

document.addEventListener('DOMContentLoaded', () => {
    if (live) errors = [];
    loadPage('home');
    if (live) startFirebase().catch(error => {
        console.error(error);
        const container = document.getElementById('error-container');
        if (container) container.textContent = 'Unable to load violation logs.';
    });
    setInterval(() => {if (currentPage === 'home') showErrors(true);}, 60000);
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
        navigator.serviceWorker.register('./service-worker.js').catch(console.error);
    }
});
