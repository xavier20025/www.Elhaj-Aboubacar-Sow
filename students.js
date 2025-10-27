// Module de gestion des élèves
class StudentsManager {
    constructor() {
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.searchTerm = '';
        this.sortField = 'lastName';
        this.sortDirection = 'asc';
    }

    async render() {
        const students = await this.getFilteredStudents();
        
        return `
            <div class="students-management">
                <div class="page-header">
                    <h3>Gestion des élèves</h3>
                    <button class="btn btn-primary" id="add-student-btn">Nouvel élève</button>
                </div>

                <div class="filters">
                    <input type="text" id="student-search" placeholder="Rechercher un élève..." 
                           value="${this.searchTerm}">
                    <select id="class-filter">
                        <option value="">Toutes les classes</option>
                        <!-- Options des classes seront ajoutées dynamiquement -->
                    </select>
                </div>

                <div class="students-table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th data-sort="matricule">Matricule</th>
                                <th data-sort="lastName">Nom</th>
                                <th data-sort="firstName">Prénom</th>
                                <th data-sort="birthDate">Date de naissance</th>
                                <th data-sort="className">Classe</th>
                                <th>Contact parent</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${this.renderStudentsTable(students)}
                        </tbody>
                    </table>
                </div>

                ${this.renderPagination(students.length)}
            </div>

            <!-- Modal d'ajout/modification -->
            <div id="student-modal" class="modal">
                <div class="modal-content">
                    <span class="close">&times;</span>
                    <h4 id="modal-title">Nouvel élève</h4>
                    <form id="student-form">
                        <input type="hidden" id="student-id">
                        <div class="form-group">
                            <label for="last-name">Nom *</label>
                            <input type="text" id="last-name" required>
                        </div>
                        <div class="form-group">
                            <label for="first-name">Prénom *</label>
                            <input type="text" id="first-name" required>
                        </div>
                        <div class="form-group">
                            <label for="birth-date">Date de naissance *</label>
                            <input type="date" id="birth-date" required>
                        </div>
                        <div class="form-group">
                            <label for="student-class">Classe *</label>
                            <select id="student-class" required>
                                <!-- Options des classes -->
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="parent-contact">Contact parent *</label>
                            <input type="tel" id="parent-contact" required>
                        </div>
                        <div class="form-group">
                            <label for="student-photo">Photo</label>
                            <input type="file" id="student-photo" accept="image/*">
                        </div>
                        <div class="form-actions">
                            <button type="button" class="btn btn-secondary" id="cancel-btn">Annuler</button>
                            <button type="submit" class="btn btn-primary">Enregistrer</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    }

    async getFilteredStudents() {
        let students = await db.getStudents();
        const classes = await db.getClasses();

        // Appliquer la recherche
        if (this.searchTerm) {
            students = students.filter(student => 
                student.lastName.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                student.firstName.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                student.matricule.includes(this.searchTerm)
            );
        }

        // Appliquer le tri
        students.sort((a, b) => {
            let aValue = a[this.sortField];
            let bValue = b[this.sortField];

            if (this.sortField === 'className') {
                aValue = classes.find(c => c.id === a.classId)?.name || '';
                bValue = classes.find(c => c.id === b.classId)?.name || '';
            }

            if (aValue < bValue) return this.sortDirection === 'asc' ? -1 : 1;
            if (aValue > bValue) return this.sortDirection === 'asc' ? 1 : -1;
            return 0;
        });

        return students;
    }

    renderStudentsTable(students) {
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const paginatedStudents = students.slice(startIndex, startIndex + this.itemsPerPage);

        if (paginatedStudents.length === 0) {
            return '<tr><td colspan="7" class="no-data">Aucun élève trouvé</td></tr>';
        }

        return paginatedStudents.map(student => `
            <tr>
                <td>${student.matricule}</td>
                <td>${student.lastName}</td>
                <td>${student.firstName}</td>
                <td>${this.formatDate(student.birthDate)}</td>
                <td>${student.className || 'Non assigné'}</td>
                <td>${student.parentContact}</td>
                <td class="actions">
                    <button class="btn-icon edit-student" data-id="${student.id}" title="Modifier">
                        ✏️
                    </button>
                    <button class="btn-icon delete-student" data-id="${student.id}" title="Supprimer">
                        🗑️
                    </button>
                </td>
            </tr>
        `).join('');
    }

    renderPagination(totalItems) {
        const totalPages = Math.ceil(totalItems / this.itemsPerPage);
        
        if (totalPages <= 1) return '';

        return `
            <div class="pagination">
                <button class="btn-pagination" ${this.currentPage === 1 ? 'disabled' : ''} 
                        data-page="${this.currentPage - 1}">Précédent</button>
                
                ${Array.from({length: totalPages}, (_, i) => i + 1).map(page => `
                    <button class="btn-pagination ${page === this.currentPage ? 'active' : ''}" 
                            data-page="${page}">${page}</button>
                `).join('')}
                
                <button class="btn-pagination" ${this.currentPage === totalPages ? 'disabled' : ''} 
                        data-page="${this.currentPage + 1}">Suivant</button>
            </div>
        `;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR');
    }

    initializeEvents() {
        // Recherche
        document.getElementById('student-search').addEventListener('input', (e) => {
            this.searchTerm = e.target.value;
            this.currentPage = 1;
            this.refreshTable();
        });

        // Tri des colonnes
        document.querySelectorAll('th[data-sort]').forEach(th => {
            th.addEventListener('click', () => {
                const field = th.getAttribute('data-sort');
                if (this.sortField === field) {
                    this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
                } else {
                    this.sortField = field;
                    this.sortDirection = 'asc';
                }
                this.refreshTable();
            });
        });

        // Pagination
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-pagination')) {
                this.currentPage = parseInt(e.target.getAttribute('data-page'));
                this.refreshTable();
            }
        });

        // Modal d'ajout
        document.getElementById('add-student-btn').addEventListener('click', () => {
            this.showStudentModal();
        });

        // Édition
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('edit-student')) {
                const studentId = e.target.getAttribute('data-id');
                this.showStudentModal(studentId);
            }
        });

        // Suppression
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('delete-student')) {
                const studentId = e.target.getAttribute('data-id');
                this.deleteStudent(studentId);
            }
        });

        // Formulaire
        document.getElementById('student-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveStudent();
        });

        // Fermeture modal
        document.querySelector('.close').addEventListener('click', () => {
            this.hideStudentModal();
        });

        document.getElementById('cancel-btn').addEventListener('click', () => {
            this.hideStudentModal();
        });
    }

    async refreshTable() {
        const students = await this.getFilteredStudents();
        document.querySelector('.students-table-container tbody').innerHTML = 
            this.renderStudentsTable(students);
        
        const paginationContainer = document.querySelector('.pagination');
        if (paginationContainer) {
            paginationContainer.outerHTML = this.renderPagination(students.length);
        }
    }

    async showStudentModal(studentId = null) {
        const modal = document.getElementById('student-modal');
        const form = document.getElementById('student-form');
        const title = document.getElementById('modal-title');
        const classes = await db.getClasses();

        // Remplir le select des classes
        const classSelect = document.getElementById('student-class');
        classSelect.innerHTML = classes.map(c => 
            `<option value="${c.id}">${c.name}</option>`
        ).join('');

        if (studentId) {
            // Mode édition
            title.textContent = 'Modifier l\'élève';
            const student = await db.get('students', parseInt(studentId));
            
            document.getElementById('student-id').value = student.id;
            document.getElementById('last-name').value = student.lastName;
            document.getElementById('first-name').value = student.firstName;
            document.getElementById('birth-date').value = student.birthDate;
            document.getElementById('student-class').value = student.classId;
            document.getElementById('parent-contact').value = student.parentContact;
        } else {
            // Mode création
            title.textContent = 'Nouvel élève';
            form.reset();
            document.getElementById('student-id').value = '';
        }

        modal.style.display = 'block';
    }

    hideStudentModal() {
        document.getElementById('student-modal').style.display = 'none';
    }

    async saveStudent() {
        const formData = {
            lastName: document.getElementById('last-name').value,
            firstName: document.getElementById('first-name').value,
            birthDate: document.getElementById('birth-date').value,
            classId: parseInt(document.getElementById('student-class').value),
            parentContact: document.getElementById('parent-contact').value
        };

        const studentId = document.getElementById('student-id').value;
        
        try {
            if (studentId) {
                await db.updateStudent(parseInt(studentId), formData);
            } else {
                await db.addStudent(formData);
            }
            
            this.hideStudentModal();
            this.refreshTable();
            
            // Afficher un message de succès
            this.showMessage('Élève enregistré avec succès', 'success');
        } catch (error) {
            console.error('Erreur lors de la sauvegarde:', error);
            this.showMessage('Erreur lors de la sauvegarde', 'error');
        }
    }

    async deleteStudent(studentId) {
        if (confirm('Êtes-vous sûr de vouloir supprimer cet élève ?')) {
            try {
                await db.deleteStudent(parseInt(studentId));
                this.refreshTable();
                this.showMessage('Élève supprimé avec succès', 'success');
            } catch (error) {
                console.error('Erreur lors de la suppression:', error);
                this.showMessage('Erreur lors de la suppression', 'error');
            }
        }
    }

    showMessage(message, type) {
        // Implémentation d'un système de notification simple
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }
}

// Instance globale du gestionnaire d'élèves
const students = new StudentsManager();