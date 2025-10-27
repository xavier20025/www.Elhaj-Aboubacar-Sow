// Routeur principal de l'application
class App {
    constructor() {
        this.currentPage = 'dashboard';
        this.init();
    }

    async init() {
        // Initialiser la base de données
        await db.init();
        
        // Vérifier l'authentification
        if (!auth.isAuthenticated()) {
            this.showLogin();
            return;
        }

        // Initialiser les données de démonstration si nécessaire
        await this.checkSeedData();
        
        // Configurer les événements
        this.setupEventListeners();
        
        // Charger la page initiale
        this.loadPage(this.currentPage);
    }

    async checkSeedData() {
        const hasData = await db.hasData();
        if (!hasData) {
            await seed.initializeSampleData();
        }
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = e.target.getAttribute('data-page');
                this.loadPage(page);
            });
        });

        // Menu mobile
        document.getElementById('menu-toggle').addEventListener('click', () => {
            document.getElementById('sidebar').classList.toggle('active');
        });

        // Déconnexion
        document.getElementById('logout-btn').addEventListener('click', () => {
            auth.logout();
            this.showLogin();
        });
    }

    async loadPage(pageName) {
        this.currentPage = pageName;
        
        // Mettre à jour la navigation active
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('data-page') === pageName) {
                link.classList.add('active');
            }
        });

        // Mettre à jour le titre de la page
        document.getElementById('page-title').textContent = this.getPageTitle(pageName);

        // Charger le contenu de la page
        const pageContent = document.getElementById('page-content');
        
        try {
            let content = '';
            
            switch(pageName) {
                case 'dashboard':
                    content = await this.renderDashboard();
                    break;
                case 'students':
                    content = await students.render();
                    break;
                case 'teachers':
                    content = await teachers.render();
                    break;
                case 'classes':
                    content = await classes.render();
                    break;
                case 'timetable':
                    content = await timetable.render();
                    break;
                case 'finance':
                    content = await finance.render();
                    break;
                case 'attendance':
                    content = await attendance.render();
                    break;
                case 'reports':
                    content = await reports.render();
                    break;
                case 'settings':
                    content = this.renderSettings();
                    break;
                default:
                    content = '<p>Page non trouvée</p>';
            }
            
            pageContent.innerHTML = content;
            
            // Initialiser les composants spécifiques à la page
            this.initializePageComponents(pageName);
            
        } catch (error) {
            console.error('Erreur lors du chargement de la page:', error);
            pageContent.innerHTML = '<p>Erreur lors du chargement de la page</p>';
        }
    }

    getPageTitle(pageName) {
        const titles = {
            dashboard: 'Tableau de bord',
            students: 'Gestion des élèves',
            teachers: 'Gestion des enseignants',
            classes: 'Classes et matières',
            timetable: 'Emploi du temps',
            finance: 'Gestion financière',
            attendance: 'Gestion des présences',
            reports: 'Notes et bulletins',
            settings: 'Paramètres'
        };
        return titles[pageName] || 'Page';
    }

    async renderDashboard() {
        const stats = await this.getDashboardStats();
        
        return `
            <div class="dashboard">
                <div class="stats-grid">
                    <div class="stat-card">
                        <h3>Élèves inscrits</h3>
                        <div class="number">${stats.totalStudents}</div>
                    </div>
                    <div class="stat-card">
                        <h3>Enseignants</h3>
                        <div class="number">${stats.totalTeachers}</div>
                    </div>
                    <div class="stat-card">
                        <h3>Classes actives</h3>
                        <div class="number">${stats.activeClasses}</div>
                    </div>
                    <div class="stat-card">
                        <h3>Recettes du mois</h3>
                        <div class="number">${stats.monthlyRevenue.toLocaleString()} fcfa</div>
                    </div>
                    <div class="stat-card">
                        <h3>Montants impayés</h3>
                        <div class="number">${stats.unpaidAmount.toLocaleString()} fcfa</div>
                    </div>
                </div>

                <div class="chart-container">
                    <canvas id="enrollmentChart" width="400" height="200"></canvas>
                </div>

                <div class="alerts-container">
                    <h3>Alertes récentes</h3>
                    ${this.renderAlerts(stats.alerts)}
                </div>
            </div>
        `;
    }

    async getDashboardStats() {
        const students = await db.getStudents();
        const teachers = await db.getTeachers();
        const classes = await db.getClasses();
        const payments = await db.getPayments();
        
        const currentMonth = new Date().getMonth();
        const monthlyRevenue = payments
            .filter(p => new Date(p.date).getMonth() === currentMonth)
            .reduce((sum, p) => sum + p.amount, 0);

        return {
            totalStudents: students.length,
            totalTeachers: teachers.length,
            activeClasses: classes.length,
            monthlyRevenue: monthlyRevenue,
            unpaidAmount: 0, // À calculer selon la logique métier
            alerts: this.generateAlerts(students, payments)
        };
    }

    generateAlerts(students, payments) {
        const alerts = [];
        
        // Vérifier les élèves sans paiement récent
        students.forEach(student => {
            const hasRecentPayment = payments.some(p => 
                p.studentId === student.id && 
                new Date(p.date) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            );
            
            if (!hasRecentPayment) {
                alerts.push({
                    type: 'warning',
                    message: `${student.firstName} ${student.lastName} n'a pas de paiement récent`
                });
            }
        });

        return alerts;
    }

    renderAlerts(alerts) {
        if (alerts.length === 0) {
            return '<p class="no-alerts">Aucune alerte pour le moment</p>';
        }

        return alerts.map(alert => `
            <div class="alert-item">
                <strong>${alert.type === 'warning' ? '⚠️' : 'ℹ️'}</strong>
                ${alert.message}
            </div>
        `).join('');
    }

    initializePageComponents(pageName) {
        switch(pageName) {
            case 'dashboard':
                this.initializeDashboardCharts();
                break;
            case 'students':
                students.initializeEvents();
                break;
            case 'teachers':
                teachers.initializeEvents();
                break;
            // ... autres initialisations
        }
    }

    initializeDashboardCharts() {
        const ctx = document.getElementById('enrollmentChart').getContext('2d');
        
        // Données d'exemple pour le graphique
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
                datasets: [{
                    label: 'Inscriptions par jour',
                    data: [12, 19, 3, 5, 2, 3, 8],
                    borderColor: '#1A3E72',
                    tension: 0.1
                }, {
                    label: 'Paiements du mois',
                    data: [5, 8, 12, 6, 9, 4, 7],
                    borderColor: '#FF6B35',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Activité récente'
                    }
                }
            }
        });
    }

    showLogin() {
        document.body.innerHTML = `
            <div class="login-container">
                <div class="login-form">
                    <h2>Connexion</h2>
                    <form id="login-form">
                        <input type="text" id="username" placeholder="Nom d'utilisateur" required>
                        <input type="password" id="password" placeholder="Mot de passe" required>
                        <button type="submit">Se connecter</button>
                    </form>
                </div>
            </div>
        `;

        document.getElementById('login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            if (auth.login(username, password)) {
                location.reload();
            } else {
                alert('Identifiants incorrects');
            }
        });
    }

    renderSettings() {
        return `
            <div class="settings">
                <h3>Paramètres de l'application</h3>
                <div class="setting-group">
                    <h4>Gestion des données</h4>
                    <button id="reset-data" class="btn btn-danger">Réinitialiser les données</button>
                    <button id="export-data" class="btn btn-secondary">Exporter les données</button>
                    <button id="import-data" class="btn btn-secondary">Importer les données</button>
                </div>
                <div class="setting-group">
                    <h4>Configuration</h4>
                    <label>
                        <input type="checkbox" id="auto-save"> Sauvegarde automatique
                    </label>
                </div>
            </div>
        `;
    }
}

// Démarrer l'application lorsque la page est chargée
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});