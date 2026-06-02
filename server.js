```javascript
/**
 * 📊 SONDAGE TEMPS RÉEL - GÉNIE INFORMATIQUE
 * Serveur Node.js complet (HTTP, WebSockets & Persistance locale)
 * Idéal pour un déploiement direct et rapide sur Render.com
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

// --- INITIALISATION AUTOMATIQUE DES CONFIGURATIONS ---
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

// --- BASE DE DONNÉES LOCALE (PERSISTANTE) ---
// Chargement ou initialisation avec les données par défaut de ton groupe (Roger, Gaby, Champion, Frédéric, etc.)
let projects = [
    { id: "1", title: "Assistant Medical IA", author: "Roger", voters: ["Roger"] },
    { id: "2", title: "AdminFacile-GA", author: "Gaby", voters: ["Gaby", "Pierre"] },
    { id: "3", title: "Centralisation des opportunités", author: "Champion", voters: [] },
    { id: "4", title: "Gestion Stages", author: "Frédéric", voters: ["Frédéric", "Hans", "David"] }
];

if (fs.existsSync(DATA_FILE)) {
    try {
        projects = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    } catch (e) {
        console.error("Erreur de lecture du fichier data.json. Utilisation des valeurs par défaut.", e);
    }
} else {
    saveDatabase();
}

function saveDatabase() {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(projects, null, 2), 'utf8');
    } catch (e) {
        console.error("Impossible d'écrire dans data.json", e);
    }
}

// --- SERVEUR WEB (HTTP) ---
// Ce serveur fournit l'interface HTML/CSS/JavaScript directement aux téléphones et ordinateurs
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(htmlContent);
});

// --- SERVEUR DE COMMUNICATION LIVE (WEBSOCKETS) ---
const wss = new WebSocket.Server({ server });

// Envoi d'une mise à jour de la liste à tout le monde
function broadcast(data) {
    const message = JSON.stringify(data);
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    });
}

wss.on('connection', (ws) => {
    // Dès qu'un membre du groupe se connecte, il reçoit l'état exact des votes
    ws.send(JSON.stringify({ type: 'SYNC', projects }));

    ws.on('message', (message) => {
        try {
            const packet = JSON.parse(message);
            
            if (packet.type === 'ADD_PROJECT') {
                const newProj = {
                    id: String(Date.now()),
                    title: packet.title,
                    author: packet.author,
                    voters: []
                };
                projects.push(newProj);
                saveDatabase();
                broadcast({ type: 'SYNC', projects });
            } 
            else if (packet.type === 'TOGGLE_VOTE') {
                const project = projects.find(p => p.id === packet.projectId);
                if (project) {
                    const idx = project.voters.indexOf(packet.user);
                    if (idx === -1) {
                        project.voters.push(packet.user);
                    } else {
                        project.voters.splice(idx, 1);
                    }
                    saveDatabase();
                    broadcast({ type: 'SYNC', projects });
                }
            }
        } catch (err) {
            console.error("Erreur de traitement réseau :", err);
        }
    });
});

// Lancement du serveur
server.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 SERVEUR ACTIF SUR LE PORT : ${PORT}`);
    console.log(`👉 Accès local : http://localhost:${PORT}`);
    console.log(`====================================================`);
});

// --- CODE DE L'INTERFACE APPLICATION WEB COMPLÈTE ---
const htmlContent = `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sondage Projets - GI</title>
    <style>
        /* --- DESIGN SYSTEM TELEGRAM DARK --- */
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
            font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
        }

        body {
            background: linear-gradient(135deg, #090d16 0%, #111129 100%);
            color: #f8fafc;
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 15px;
        }

        .card {
            background: rgba(22, 28, 45, 0.85);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 24px;
            width: 100%;
            max-width: 520px;
            padding: 30px;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
        }

        /* --- ÉCRAN DE CONNEXION NOM --- */
        #loginScreen {
            text-align: center;
        }

        .logo-icon {
            font-size: 3.5rem;
            margin-bottom: 15px;
            display: inline-block;
        }

        h2 {
            font-size: 1.6rem;
            margin-bottom: 8px;
            color: #f1f5f9;
            font-weight: 700;
        }

        .subtitle {
            color: #94a3b8;
            font-size: 0.9rem;
            margin-bottom: 25px;
            line-height: 1.4;
        }

        .input-group {
            text-align: left;
            margin-bottom: 20px;
        }

        label {
            display: block;
            font-size: 0.75rem;
            color: #38bdf8;
            text-transform: uppercase;
            letter-spacing: 1.2px;
            margin-bottom: 8px;
            font-weight: 700;
        }

        input[type="text"] {
            width: 100%;
            background: rgba(10, 15, 30, 0.7);
            border: 2px solid rgba(255, 255, 255, 0.08);
            border-radius: 12px;
            padding: 14px;
            color: #fff;
            font-size: 1rem;
            transition: all 0.25s ease;
        }

        input[type="text"]:focus {
            outline: none;
            border-color: #6366f1;
            box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.25);
        }

        .btn {
            width: 100%;
            background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%);
            color: white;
            border: none;
            border-radius: 12px;
            padding: 14px;
            font-size: 1rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
            box-shadow: 0 4px 15px rgba(59, 130, 246, 0.3);
        }

        .btn:hover {
            transform: translateY(-1px);
            box-shadow: 0 6px 20px rgba(59, 130, 246, 0.4);
        }

        .btn:active {
            transform: translateY(1px);
        }

        /* --- ÉCRAN PRINCIPAL DU SONDAGE --- */
        #appScreen {
            display: none;
        }

        /* Entête d'identité utilisateur connecté */
        .user-bar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: rgba(10, 15, 30, 0.5);
            padding: 10px 15px;
            border-radius: 14px;
            margin-bottom: 20px;
            border: 1px solid rgba(255, 255, 255, 0.05);
        }

        .user-info {
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .user-avatar {
            width: 32px;
            height: 32px;
            background: linear-gradient(135deg, #3b82f6, #8b5cf6);
            color: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            font-size: 0.9rem;
        }

        .user-name {
            font-weight: 600;
            color: #f1f5f9;
            font-size: 0.9rem;
        }

        .status-dot {
            width: 8px;
            height: 8px;
            background-color: #10b981;
            border-radius: 50%;
            display: inline-block;
            margin-left: 6px;
            box-shadow: 0 0 8px #10b981;
            animation: pulse-green 2s infinite;
        }

        @keyframes pulse-green {
            0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
            70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(16, 185, 129, 0); }
            100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }

        /* Formulaire d'ajout */
        .project-form {
            background: rgba(10, 15, 30, 0.3);
            border-radius: 14px;
            padding: 15px;
            margin-bottom: 20px;
            border: 1px solid rgba(255, 255, 255, 0.05);
        }

        .form-row {
            display: flex;
            gap: 10px;
        }

        .form-row input {
            flex-grow: 1;
            padding: 11px;
            font-size: 0.9rem;
        }

        .btn-add {
            background: #3b82f6;
            color: white;
            border: none;
            border-radius: 10px;
            padding: 0 16px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.2s;
        }

        .btn-add:hover {
            background: #2563eb;
        }

        /* Container du sondage style Telegram */
        .poll-container {
            background: rgba(10, 15, 30, 0.4);
            border-radius: 18px;
            padding: 20px;
            border: 1px solid rgba(255, 255, 255, 0.04);
        }

        .poll-question {
            font-size: 1.15rem;
            font-weight: 700;
            margin-bottom: 6px;
            color: #f1f5f9;
        }

        .poll-sub {
            font-size: 0.8rem;
            color: #64748b;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .poll-list {
            list-style: none;
            display: flex;
            flex-direction: column;
            gap: 15px;
        }

        .poll-item {
            cursor: pointer;
            position: relative;
        }

        .poll-item-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 6px;
            position: relative;
            z-index: 2;
        }

        .poll-item-left {
            display: flex;
            align-items: center;
            gap: 12px;
        }

        .poll-radio {
            width: 22px;
            height: 22px;
            border: 2px solid rgba(255, 255, 255, 0.2);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s ease;
        }

        .poll-item.voted .poll-radio {
            border-color: #38bdf8;
            background: #38bdf8;
        }

        .poll-item.voted .poll-radio::after {
            content: "✓";
            color: #090d16;
            font-size: 0.8rem;
            font-weight: bold;
        }

        .poll-project-title {
            font-weight: 600;
            font-size: 0.95rem;
            color: #e2e8f0;
        }

        .poll-item.voted .poll-project-title {
            color: #38bdf8;
        }

        .poll-author {
            font-size: 0.75rem;
            color: #64748b;
        }

        /* Compteurs & Avatars cumulés */
        .poll-right-area {
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .avatar-pile {
            display: flex;
            align-items: center;
        }

        .mini-avatar {
            width: 18px;
            height: 18px;
            background: #3b82f6;
            color: white;
            border-radius: 50%;
            border: 1px solid #111129;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 0.6rem;
            font-weight: bold;
            margin-left: -5px;
        }

        .mini-avatar:first-child {
            margin-left: 0;
        }

        .poll-votes-count {
            font-size: 0.85rem;
            font-weight: 700;
            color: #94a3b8;
        }

        .poll-item.voted .poll-votes-count {
            color: #38bdf8;
        }

        /* Barre de vote */
        .progress-bar-container {
            width: 100%;
            height: 8px;
            background: rgba(255, 255, 255, 0.04);
            border-radius: 4px;
            overflow: hidden;
        }

        .progress-bar-fill {
            height: 100%;
            background: rgba(255, 255, 255, 0.15);
            width: 0%;
            border-radius: 4px;
            transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .poll-item.voted .progress-bar-fill {
            background: linear-gradient(90deg, #38bdf8, #818cf8);
        }

        .voters-list {
            font-size: 0.75rem;
            color: #94a3b8;
            margin-top: 5px;
            padding-left: 34px;
            display: block;
            font-style: italic;
        }
    </style>
</head>
<body>

    <div class="card">
        <!-- ÉCRAN 1 : FORMULAIRE D'ENTRÉE NOM -->
        <div id="loginScreen">
            <span class="logo-icon">🔥</span>
            <h2>Sondage GI Live</h2>
            <p class="subtitle">Indique ton nom pour te connecter au sondage du groupe en direct.</p>
            <div class="input-group">
                <label>Ton nom / pseudo</label>
                <input type="text" id="usernameInput" placeholder="Ex: Gaby, Champion, Roger, Pierre..." autocomplete="off">
            </div>
            <button class="btn" id="loginBtn">Se connecter au sondage</button>
        </div>

        <!-- ÉCRAN 2 : ZONE SONDAGE ACTIF (STYLE TELEGRAM) -->
        <div id="appScreen">
            <div class="user-bar">
                <div class="user-info">
                    <div class="user-avatar" id="avatarLetter">?</div>
                    <div>
                        <p style="font-size: 0.7rem; color: #64748b;">Synchronisé en direct <span class="status-dot"></span></p>
                        <p class="user-name" id="currentUserName">Utilisateur</p>
                    </div>
                </div>
            </div>

            <div class="project-form">
                <label>Proposer ton projet au vote</label>
                <div class="form-row">
                    <input type="text" id="projectTitleInput" placeholder="Sujet de ton projet..." autocomplete="off">
                    <button class="btn-add" id="addProjectBtn">Proposer</button>
                </div>
            </div>

            <div class="poll-container">
                <h3 class="poll-question">On prend le projet de qui ?</h3>
                <div class="poll-sub"><span id="totalVotersText">0 vote au total</span></div>
                <ul class="poll-list" id="pollList"></ul>
            </div>
        </div>
    </div>

    <!-- LOGIQUE LOGICIELLE FRONTEND DYNAMIQUE -->
    <script>
        let ws;
        let currentUser = "";
        let projects = [];

        const loginScreen = document.getElementById('loginScreen');
        const appScreen = document.getElementById('appScreen');
        const usernameInput = document.getElementById('usernameInput');
        const loginBtn = document.getElementById('loginBtn');
        const avatarLetter = document.getElementById('avatarLetter');
        const currentUserName = document.getElementById('currentUserName');
        const projectTitleInput = document.getElementById('projectTitleInput');
        const addProjectBtn = document.getElementById('addProjectBtn');
        const pollList = document.getElementById('pollList');
        const totalVotersText = document.getElementById('totalVotersText');

        // Étape de connexion nom
        function login() {
            const name = usernameInput.value.trim();
            if(!name) return alert("S'il te plaît, entre ton nom pour continuer !");
            
            currentUser = name;
            avatarLetter.textContent = currentUser.charAt(0).toUpperCase();
            currentUserName.textContent = currentUser;

            loginScreen.style.display = "none";
            appScreen.style.display = "block";

            // Établissement de la liaison WebSocket automatique
            connectWebSocket();
        }

        // Connexion WebSocket en fonction du serveur d'hébergement
        function connectWebSocket() {
            const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
            const host = window.location.host;
            ws = new WebSocket(protocol + "//" + host);

            ws.onmessage = (event) => {
                const packet = JSON.parse(event.data);
                if (packet.type === 'SYNC') {
                    projects = packet.projects;
                    renderPoll();
                }
            };

            ws.onclose = () => {
                // Reconnexion automatique si perte de réseau
                setTimeout(connectWebSocket, 1500);
            };
        }

        // Action de vote en direct
        function toggleVote(projectId) {
            ws.send(JSON.stringify({
                type: 'TOGGLE_VOTE',
                projectId: projectId,
                user: currentUser
            }));
        }

        // Action d'ajout de projet en direct
        function addProject() {
            const title = projectTitleInput.value.trim();
            if(!title) return;

            ws.send(JSON.stringify({
                type: 'ADD_PROJECT',
                title: title,
                author: currentUser
            }));

            projectTitleInput.value = "";
        }

        // Dessin complet de l'interface en direct
        function renderPoll() {
            pollList.innerHTML = "";

            const allUniqueVoters = new Set();
            let maxVotes = 0;

            projects.forEach(p => {
                p.voters.forEach(v => allUniqueVoters.add(v));
                if (p.voters.length > maxVotes) maxVotes = p.voters.length;
            });

            totalVotersText.textContent = `${allUniqueVoters.size} personne(s) ont voté`;

            projects.forEach(project => {
                const hasVoted = project.voters.includes(currentUser);
                const voteCount = project.voters.length;
                const percent = maxVotes > 0 ? (voteCount / maxVotes) * 100 : 0;

                // Génération des petits avatars superposés
                let avatarHTML = "";
                project.voters.slice(0, 3).forEach(v => {
                    const letter = v.charAt(0).toUpperCase();
                    avatarHTML += `<div class="mini-avatar">${letter}</div>`;
                });

                const li = document.createElement('li');
                li.className = `poll-item ${hasVoted ? 'voted' : ''}`;
                li.onclick = () => toggleVote(project.id);

                li.innerHTML = `
                    <div class="poll-item-header">
                        <div class="poll-item-left">
                            <div class="poll-radio"></div>
                            <div>
                                <span class="poll-project-title">${project.title}</span>
                                <span class="poll-author">(par ${project.author})</span>
                            </div>
                        </div>
                        <div class="poll-right-area">
                            <div class="avatar-pile">${avatarHTML}</div>
                            <span class="poll-votes-count">${voteCount}</span>
                        </div>
                    </div>
                    <div class="progress-bar-container">
                        <div class="progress-bar-fill" style="width: ${percent}%"></div>
                    </div>
                    ${voteCount > 0 ? `<span class="voters-list">Voté par : ${project.voters.join(', ')}</span>` : ''}
                `;
                pollList.appendChild(li);
            });
        }

        loginBtn.addEventListener('click', login);
        usernameInput.addEventListener('keypress', (e) => { if(e.key === 'Enter') login(); });
        addProjectBtn.addEventListener('click', addProject);
        projectTitleInput.addEventListener('keypress', (e) => { if(e.key === 'Enter') addProject(); });
    </script>
</body>
</html>
`;

```
