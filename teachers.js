// Module de gestion des enseignants
class TeachersManager {
    constructor() {
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.searchTerm = '';
    }

    async render() {
        const teachers = await this.getFilteredTeachers();
        
        return `
            <div class="teachers-management">
                <div class="page-header">
                    <h3>Gestion des enseignants</h3>
                    <button class="btn btn-primary" id="add-teacher-btn">Nouvel enseignant</button>
                </div>

                <div class="filters">
                    <input type="text" id="teacher-search" placeholder="Rechercher un enseignant..." 
                           value="${this.searchTerm}">
                </div>

                <div class="teachers-table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Nom</th>
                                <th>Prénom</th>
                                <th>Matières</th>
                                <th>Classes assignées</th>
                                <th>Contact</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${this.renderTeachersTable(teachers)}
                        </tbody>
                    </table>
                </div>

                ${this.renderPagination(teachers.length)}
            </div>

            <!-- Modal d'ajout/modification -->
            <div id="teacher-modal" class="modal">
                <div class="modal-content">
                    <span class="close">&times;</span>
                    <h4 id="modal-title">Nouvel enseignant</h4>
                    <form id="teacher-form">
                        <input type="hidden" id="teacher-id">
                        <div class="form-group">
                            <label for="teacher-last-name">Nom *</label>
                            <input type="text" id="teacher-last-name" required>
                        </div>
                        <div class="form-group">
                            <label for="teacher-first-name">Prénom *</label>
                            <input type="text" id="teacher-first-name" required>
                        </div>
                        <div class="form-group">
                            <label for="teacher-subjects">Matières *</label>
                            <select id="teacher-subjects" multiple required>
                                <option value="Lecture">Lecture</option>
                                <option value="Écriture">Écriture</option>
                                <option value="Mathématiques">Mathématiques</option>
                                <option value="Sciences">Sciences</option>
                                <option value="Histoire">Histoire</option>
                                <option value="Géographie">Géographie</option>
                                <option value="Morale">Morale</option>
                                <option value="Dessin">Dessin</option>
                                <option value="Musique">Musique</option>
                            </select>
                            <small>Maintenez Ctrl (ou Cmd) pour sélectionner plusieurs matières</small>
                        </div>
                        <div class="form-group">
                            <label for="teacher-classes">Classes assignées</label>
                            <select id="teacher-classes" multiple>
                                <!-- Options des classes seront ajoutées dynamiquement -->
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="teacher-contact">Contact *</label>
                            <input type="tel" id="teacher-contact" required>
                        </div>
                        <div class="form-actions">
                            <button type="button" class="btn btn-secondary" id="cancel-teacher-btn">Annuler</button>
                            <button type="submit" class="btn btn-primary">Enregistrer</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    }

    async getFilteredTeachers() {
        let teachers = await db.getTeachers();
        
        if (this.searchTerm) {
            teachers = teachers.filter(teacher => 
                teacher.lastName.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                teacher.firstName.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                teacher.subjects.some(subject => 
                    subject.toLowerCase().includes(this.searchTerm.toLowerCase())
                )
            );
        }

        return teachers;
    }

    renderTeachersTable(teachers) {
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const paginatedTeachers = teachers.slice(startIndex, startIndex + this.itemsPerPage);

        if (paginatedTeachers.length === 0) {
            return '<tr><td colspan="6" class="no-data">Aucun enseignant trouvé</td></tr>';
        }

        return paginatedTeachers.map(teacher => `
            <tr>
                <td>${teacher.lastName}</td>
                <td>${teacher.firstName}</td>
                <td>${teacher.subjects.join(', ')}</td>
                <td>${this.renderAssignedClasses(teacher.assignedClasses)}</td>
                <td>${teacher.contact}</td>
                <td class="actions">
                    <button class="btn-icon edit-teacher" data-id="${teacher.id}" title="Modifier">
                        ✏️
                    </button>
                    <button class="btn-icon delete-teacher" data-id="${teacher.id}" title="Supprimer">
                        🗑️
                    </button>
                </td>
            </tr>
        `).join('');
    }

    renderAssignedClasses(assignedClasses) {
        if (!assignedClasses || assignedClasses.length === 0) {
            return '<span class="no-data">Non assigné</span>';
        }
        
        // Cette fonction sera complétée quand on aura les données des classes
        return assignedClasses.map(classId => `Classe ${classId}`).join(', ');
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

    initializeEvents() {
        // Recherche
        document.getElementById('teacher-search').addEventListener('input', (e) => {
            this.searchTerm = e.target.value;
            this.currentPage = 1;
            this.refreshTable();
        });

        // Pagination
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-pagination')) {
                this.currentPage = parseInt(e.target.getAttribute('data-page'));
                this.refreshTable();
            }
        });

        // Modal d'ajout
        document.getElementById('add-teacher-btn').addEventListener('click', () => {
            this.showTeacherModal();
        });

        // Édition
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('edit-teacher')) {
                const teacherId = e.target.getAttribute('data-id');
                this.showTeacherModal(teacherId);
            }
        });

        // Suppression
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('delete-teacher')) {
                const teacherId = e.target.getAttribute('data-id');
                this.deleteTeacher(teacherId);
            }
        });

        // Formulaire
        document.getElementById('teacher-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTeacher();
        });

        // Fermeture modal
        document.querySelector('#teacher-modal .close').addEventListener('click', () => {
            this.hideTeacherModal();
        });

        document.getElementById('cancel-teacher-btn').addEventListener('click', () => {
            this.hideTeacherModal();
        });
    }

    async refreshTable() {
        const teachers = await this.getFilteredTeachers();
        document.querySelector('.teachers-table-container tbody').innerHTML = 
            this.renderTeachersTable(teachers);
        
        const paginationContainer = document.querySelector('.pagination');
        if (paginationContainer) {
            paginationContainer.outerHTML = this.renderPagination(teachers.length);
        }
    }

    async showTeacherModal(teacherId = null) {
        const modal = document.getElementById('teacher-modal');
        const form = document.getElementById('teacher-form');
        const title = document.getElementById('modal-title');
        const classes = await db.getClasses();

        // Remplir le select des classes
        const classSelect = document.getElementById('teacher-classes');
        classSelect.innerHTML = classes.map(c => 
            `<option value="${c.id}">${c.name}</option>`
        ).join('');

        if (teacherId) {
            // Mode édition
            title.textContent = 'Modifier l\'enseignant';
            const teacher = await db.get('teachers', parseInt(teacherId));
            
            document.getElementById('teacher-id').value = teacher.id;
            document.getElementById('teacher-last-name').value = teacher.lastName;
            document.getElementById('teacher-first-name').value = teacher.firstName;
            document.getElementById('teacher-contact').value = teacher.contact;

            // Sélectionner les matières
            const subjectSelect = document.getElementById('teacher-subjects');
            Array.from(subjectSelect.options).forEach(option => {
                option.selected = teacher.subjects.includes(option.value);
            });

            // Sélectionner les classes
            if (teacher.assignedClasses) {
                Array.from(classSelect.options).forEach(option => {
                    option.selected = teacher.assignedClasses.includes(parseInt(option.value));
                });
            }
        } else {
            // Mode création
            title.textContent = 'Nouvel enseignant';
            form.reset();
            document.getElementById('teacher-id').value = '';
        }

        modal.style.display = 'block';
    }

    hideTeacherModal() {
        document.getElementById('teacher-modal').style.display = 'none';
    }

    async saveTeacher() {
        const subjectSelect = document.getElementById('teacher-subjects');
        const classSelect = document.getElementById('teacher-classes');
        
        const formData = {
            lastName: document.getElementById('teacher-last-name').value,
            firstName: document.getElementById('teacher-first-name').value,
            contact: document.getElementById('teacher-contact').value,
            subjects: Array.from(subjectSelect.selectedOptions).map(option => option.value),
            assignedClasses: Array.from(classSelect.selectedOptions).map(option => parseInt(option.value))
        };

        const teacherId = document.getElementById('teacher-id').value;
        
        try {
            if (teacherId) {
                await db.updateTeacher(parseInt(teacherId), formData);
            } else {
                await db.addTeacher(formData);
            }
            
            this.hideTeacherModal();
            this.refreshTable();
            
            this.showMessage('Enseignant enregistré avec succès', 'success');
        } catch (error) {
            console.error('Erreur lors de la sauvegarde:', error);
            this.showMessage('Erreur lors de la sauvegarde', 'error');
        }
    }

    async deleteTeacher(teacherId) {
        if (confirm('Êtes-vous sûr de vouloir supprimer cet enseignant ?')) {
            try {
                await db.deleteTeacher(parseInt(teacherId));
                this.refreshTable();
                this.showMessage('Enseignant supprimé avec succès', 'success');
            } catch (error) {
                console.error('Erreur lors de la suppression:', error);
                this.showMessage('Erreur lors de la suppression', 'error');
            }
        }
    }

    showMessage(message, type) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }
}

// Instance globale du gestionnaire d'enseignants
const teachers = new TeachersManager();