// Module de gestion des classes et matières
class ClassesManager {
    constructor() {
        this.selectedClassId = null;
    }

    async render() {
        const classes = await db.getClasses();
        
        return `
            <div class="classes-management">
                <div class="page-header">
                    <h3>Gestion des classes et matières</h3>
                </div>

                <div class="classes-layout">
                    <div class="classes-sidebar">
                        <h4>Classes</h4>
                        <div class="classes-list">
                            ${classes.map(classItem => `
                                <div class="class-item ${this.selectedClassId === classItem.id ? 'active' : ''}" 
                                     data-class-id="${classItem.id}">
                                    <strong>${classItem.name}</strong>
                                    <span class="class-level">${classItem.level}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <div class="classes-content">
                        ${this.selectedClassId ? await this.renderClassDetails() : `
                            <div class="no-class-selected">
                                <p>Sélectionnez une classe pour gérer ses matières</p>
                            </div>
                        `}
                    </div>
                </div>
            </div>

            <!-- Modal d'ajout de matière -->
            <div id="subject-modal" class="modal">
                <div class="modal-content">
                    <span class="close">&times;</span>
                    <h4>Ajouter une matière</h4>
                    <form id="subject-form">
                        <div class="form-group">
                            <label for="subject-name">Nom de la matière *</label>
                            <input type="text" id="subject-name" required>
                        </div>
                        <div class="form-group">
                            <label for="subject-coefficient">Coefficient</label>
                            <input type="number" id="subject-coefficient" value="1" min="1" max="10">
                        </div>
                        <div class="form-actions">
                            <button type="button" class="btn btn-secondary" id="cancel-subject-btn">Annuler</button>
                            <button type="submit" class="btn btn-primary">Ajouter</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    }

    async renderClassDetails() {
        if (!this.selectedClassId) return '';
        
        const classItem = await db.get('classes', this.selectedClassId);
        const students = await db.getStudents();
        const classStudents = students.filter(s => s.classId === this.selectedClassId);
        
        // Récupérer les matières de la classe (à implémenter dans la base de données)
        const classSubjects = classItem.subjects || [];

        return `
            <div class="class-details">
                <div class="class-header">
                    <h4>${classItem.name} - ${classItem.level}</h4>
                    <div class="class-stats">
                        <span class="stat">${classStudents.length} élèves</span>
                        <span class="stat">${classSubjects.length} matières</span>
                    </div>
                </div>

                <div class="class-sections">
                    <!-- Section Matières -->
                    <div class="class-section">
                        <div class="section-header">
                            <h5>Matières de la classe</h5>
                            <button class="btn btn-primary btn-sm" id="add-subject-btn">Ajouter une matière</button>
                        </div>
                        <div class="subjects-list">
                            ${classSubjects.length > 0 ? 
                                this.renderSubjectsList(classSubjects) : 
                                '<p class="no-data">Aucune matière définie</p>'
                            }
                        </div>
                    </div>

                    <!-- Section Élèves -->
                    <div class="class-section">
                        <div class="section-header">
                            <h5>Élèves de la classe</h5>
                        </div>
                        <div class="students-list">
                            ${classStudents.length > 0 ? 
                                this.renderStudentsList(classStudents) : 
                                '<p class="no-data">Aucun élève dans cette classe</p>'
                            }
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    renderSubjectsList(subjects) {
        return `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Matière</th>
                        <th>Coefficient</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${subjects.map(subject => `
                        <tr>
                            <td>${subject.name}</td>
                            <td>${subject.coefficient || 1}</td>
                            <td class="actions">
                                <button class="btn-icon remove-subject" data-subject="${subject.name}" title="Retirer">
                                    🗑️
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }

    renderStudentsList(students) {
        return `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Matricule</th>
                        <th>Nom</th>
                        <th>Prénom</th>
                        <th>Contact parent</th>
                    </tr>
                </thead>
                <tbody>
                    ${students.map(student => `
                        <tr>
                            <td>${student.matricule}</td>
                            <td>${student.lastName}</td>
                            <td>${student.firstName}</td>
                            <td>${student.parentContact}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }

    initializeEvents() {
        // Sélection de classe
        document.addEventListener('click', (e) => {
            if (e.target.closest('.class-item')) {
                const classItem = e.target.closest('.class-item');
                this.selectedClassId = parseInt(classItem.getAttribute('data-class-id'));
                this.refreshClassDetails();
            }
        });

        // Ajout de matière
        document.addEventListener('click', (e) => {
            if (e.target.id === 'add-subject-btn') {
                this.showSubjectModal();
            }
        });

        // Suppression de matière
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-subject')) {
                const subjectName = e.target.getAttribute('data-subject');
                this.removeSubject(subjectName);
            }
        });

        // Formulaire matière
        document.getElementById('subject-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addSubject();
        });

        // Fermeture modals
        document.querySelector('#subject-modal .close').addEventListener('click', () => {
            this.hideSubjectModal();
        });

        document.getElementById('cancel-subject-btn').addEventListener('click', () => {
            this.hideSubjectModal();
        });
    }

    async refreshClassDetails() {
        const classesContent = document.querySelector('.classes-content');
        classesContent.innerHTML = await this.renderClassDetails();
        
        // Mettre à jour la sélection visuelle
        document.querySelectorAll('.class-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-class-id="${this.selectedClassId}"]`).classList.add('active');
    }

    showSubjectModal() {
        document.getElementById('subject-modal').style.display = 'block';
    }

    hideSubjectModal() {
        document.getElementById('subject-modal').style.display = 'none';
        document.getElementById('subject-form').reset();
    }

    async addSubject() {
        const subjectName = document.getElementById('subject-name').value;
        const coefficient = parseInt(document.getElementById('subject-coefficient').value) || 1;

        if (!this.selectedClassId) {
            this.showMessage('Veuillez sélectionner une classe', 'error');
            return;
        }

        try {
            const classItem = await db.get('classes', this.selectedClassId);
            const subjects = classItem.subjects || [];
            
            // Vérifier si la matière existe déjà
            if (subjects.some(s => s.name === subjectName)) {
                this.showMessage('Cette matière existe déjà', 'error');
                return;
            }

            subjects.push({
                name: subjectName,
                coefficient: coefficient
            });

            await db.update('classes', this.selectedClassId, {
                ...classItem,
                subjects: subjects
            });

            this.hideSubjectModal();
            this.refreshClassDetails();
            this.showMessage('Matière ajoutée avec succès', 'success');
        } catch (error) {
            console.error('Erreur lors de l\'ajout de la matière:', error);
            this.showMessage('Erreur lors de l\'ajout', 'error');
        }
    }

    async removeSubject(subjectName) {
        if (!confirm(`Êtes-vous sûr de vouloir retirer la matière "${subjectName}" ?`)) {
            return;
        }

        try {
            const classItem = await db.get('classes', this.selectedClassId);
            const subjects = classItem.subjects.filter(s => s.name !== subjectName);

            await db.update('classes', this.selectedClassId, {
                ...classItem,
                subjects: subjects
            });

            this.refreshClassDetails();
            this.showMessage('Matière retirée avec succès', 'success');
        } catch (error) {
            console.error('Erreur lors de la suppression:', error);
            this.showMessage('Erreur lors de la suppression', 'error');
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

// Instance globale du gestionnaire de classes
const classes = new ClassesManager();