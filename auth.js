// Module d'authentification simple (client-side seulement)
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.users = [
            {
                username: 'admin',
                password: this.hashPassword('admin123'),
                role: 'admin',
                firstName: 'Admin',
                lastName: 'System'
            },
            {
                username: 'directeur',
                password: this.hashPassword('directeur123'),
                role: 'director',
                firstName: 'Directeur',
                lastName: 'École'
            },
            {
                username: 'enseignant',
                password: this.hashPassword('enseignant123'),
                role: 'teacher',
                firstName: 'Enseignant',
                lastName: 'Test'
            }
        ];
    }

    hashPassword(password) {
        // Hash simple pour la démonstration (non sécurisé pour la production)
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString();
    }

    login(username, password) {
        const user = this.users.find(u => 
            u.username === username && 
            u.password === this.hashPassword(password)
        );

        if (user) {
            this.currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(user));
            return true;
        }
        return false;
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('currentUser');
    }

    isAuthenticated() {
        if (this.currentUser) return true;
        
        const storedUser = localStorage.getItem('currentUser');
        if (storedUser) {
            this.currentUser = JSON.parse(storedUser);
            return true;
        }
        
        return false;
    }

    getCurrentUser() {
        return this.currentUser;
    }

    hasRole(role) {
        return this.currentUser && this.currentUser.role === role;
    }
}

// Instance globale d'authentification
const auth = new AuthManager();