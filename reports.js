// Module de gestion des notes et bulletins
class ReportsManager {
    constructor() {
        this.selectedClassId = null;
        this.selectedPeriod = 'trimestre1';
        this.subjects = ['Lecture', 'Écriture', 'Mathématiques', 'Sciences', 'Histoire', 'Géographie'];
    }

    async render() {
        const classes = await db.getClasses();
        
        return `
            <div class="reports-management">
                <div class="page-header">
                    <h3>Notes et Bulletins</h3>
                    <div class="header-actions">
                        <select id="class-selector">
                            <option value="">Sélectionnez une classe</option>
                            ${classes.map(c => `
                                <option value="${c.id}" ${this.selectedClassId === c.id ? 'selected' : ''}>
                                    ${c.name}
                                </option>
                            `).join('')}
                        </select>
                        <select id="period-selector">
                            <option value="trimestre1">Trimestre 1</option>
                            <option value="trimestre2">Trimestre 2</option>
                            <option value="trimestre3">Trimestre 3</option>
                            <option value="annuel">Annuel</option>
                        </select>
                        <button class="btn btn-primary" id="generate-reports-btn" ${!this.selectedClassId ? 'disabled' : ''}>
                            Générer les bulletins
                        </button>
                    </div>
                </div>

                ${this.selectedClassId ? await this.renderGradesTable() : `
                    <div class="no-class-selected">
                        <p>Veuillez sélectionner une classe pour gérer les notes</p>
                    </div>
                `}
            </div>

            <!-- Modal de saisie des notes -->
            <div id="grades-modal" class="modal">
                <div class="modal-content">
                    <span class="close">&times;</span>
                    <h4>Saisie des notes</h4>
                    <form id="grades-form">
                        <input type="hidden" id="grades-student-id">
                        <input type="hidden" id="grades-period">
                        
                        <div class="grades-form-content" id="grades-form-content">
                            <!-- Contenu dynamique des notes -->
                        </div>
                        
                        <div class="form-actions">
                            <button type="button" class="btn btn-secondary" id="cancel-grades-btn">Annuler</button>
                            <button type="submit" class="btn btn-primary">Enregistrer les notes</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    }

    async renderGradesTable() {
        const students = await db.getStudents();
        const classStudents = students.filter(s => s.classId === this.selectedClassId);
        const grades = await this.getGradesData();

        return `
            <div class="grades-management">
                <div class="grades-table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Matricule</th>
                                <th>Nom</th>
                                <th>Prénom</th>
                                ${this.subjects.map(subject => `<th>${subject}</th>`).join('')}
                                <th>Moyenne</th>
                                <th>Rang</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${classStudents.map((student, index) => {
                                const studentGrades = grades.filter(g => g.studentId === student.id);
                                const averages = this.calculateAverages(studentGrades);
                                
                                return `
                                    <tr>
                                        <td>${student.matricule}</td>
                                        <td>${student.lastName}</td>
                                        <td>${student.firstName}</td>
                                        ${this.subjects.map(subject => `
                                            <td>${this.getSubjectGrade(studentGrades, subject) || '-'}</td>
                                        `).join('')}
                                        <td><strong>${averages.final || '-'}</strong></td>
                                        <td>${index + 1}</td>
                                        <td class="actions">
                                            <button class="btn-icon edit-grades" 
                                                    data-student-id="${student.id}" 
                                                    title="Saisir les notes">
                                                ✏️
                                            </button>
                                            <button class="btn-icon generate-bulletin" 
                                                    data-student-id="${student.id}" 
                                                    title="Générer le bulletin">
                                                📄
                                            </button>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    async getGradesData() {
        try {
            return await db.getAll('grades') || [];
        } catch (error) {
            return [];
        }
    }

    getSubjectGrade(grades, subject) {
        const subjectGrades = grades.filter(g => g.subject === subject && g.period === this.selectedPeriod);
        if (subjectGrades.length === 0) return null;
        
        // Calculer la moyenne de la matière
        const total = subjectGrades.reduce((sum, grade) => sum + grade.score, 0);
        return (total / subjectGrades.length).toFixed(2);
    }

    calculateAverages(grades) {
        const periodGrades = grades.filter(g => g.period === this.selectedPeriod);
        if (periodGrades.length === 0) return {};

        // Grouper par matière
        const subjectAverages = {};
        this.subjects.forEach(subject => {
            const subjectGrades = periodGrades.filter(g => g.subject === subject);
            if (subjectGrades.length > 0) {
                const total = subjectGrades.reduce((sum, grade) => sum + grade.score, 0);
                subjectAverages[subject] = total / subjectGrades.length;
            }
        });

        // Calculer la moyenne générale
        const averages = Object.values(subjectAverages);
        const finalAverage = averages.length > 0 ? 
            averages.reduce((sum, avg) => sum + avg, 0) / averages.length : 0;

        return {
            ...subjectAverages,
            final: finalAverage.toFixed(2)
        };
    }

    initializeEvents() {
        // Sélection de classe
        document.getElementById('class-selector').addEventListener('change', (e) => {
            this.selectedClassId = e.target.value ? parseInt(e.target.value) : null;
            this.refreshGradesTable();
        });

        // Sélection de période
        document.getElementById('period-selector').addEventListener('change', (e) => {
            this.selectedPeriod = e.target.value;
            this.refreshGradesTable();
        });

        // Génération des bulletins
        document.getElementById('generate-reports-btn').addEventListener('click', () => {
            this.generateAllBulletins();
        });

        // Saisie des notes
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('edit-grades')) {
                const studentId = e.target.getAttribute('data-student-id');
                this.showGradesModal(studentId);
            }
        });

        // Génération de bulletin individuel
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('generate-bulletin')) {
                const studentId = e.target.getAttribute('data-student-id');
                this.generateBulletin(studentId);
            }
        });

        // Formulaire de notes
        document.getElementById('grades-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveGrades();
        });

        // Fermeture modal
        document.querySelector('#grades-modal .close').addEventListener('click', () => {
            this.hideGradesModal();
        });

        document.getElementById('cancel-grades-btn').addEventListener('click', () => {
            this.hideGradesModal();
        });
    }

    async refreshGradesTable() {
        const gradesContainer = document.querySelector('.grades-management') || 
                               document.querySelector('.no-class-selected');
        
        if (gradesContainer) {
            gradesContainer.outerHTML = await this.renderGradesTable();
        }

        // Mettre à jour l'état du bouton
        const generateBtn = document.getElementById('generate-reports-btn');
        if (generateBtn) {
            generateBtn.disabled = !this.selectedClassId;
        }
    }

    async showGradesModal(studentId) {
        const modal = document.getElementById('grades-modal');
        const formContent = document.getElementById('grades-form-content');
        
        document.getElementById('grades-student-id').value = studentId;
        document.getElementById('grades-period').value = this.selectedPeriod;

        // Récupérer les notes existantes
        const existingGrades = await this.getGradesData();
        const studentGrades = existingGrades.filter(g => 
            g.studentId === parseInt(studentId) && g.period === this.selectedPeriod
        );

        // Générer le formulaire de saisie
        formContent.innerHTML = this.subjects.map(subject => {
            const existingGrade = studentGrades.find(g => g.subject === subject);
            return `
                <div class="form-group">
                    <label for="grade-${subject}">${subject}</label>
                    <input type="number" id="grade-${subject}" 
                           value="${existingGrade ? existingGrade.score : ''}" 
                           min="0" max="20" step="0.25" 
                           placeholder="Note sur 20">
                </div>
            `;
        }).join('');

        modal.style.display = 'block';
    }

    hideGradesModal() {
        document.getElementById('grades-modal').style.display = 'none';
    }

    async saveGrades() {
        const studentId = parseInt(document.getElementById('grades-student-id').value);
        const period = document.getElementById('grades-period').value;
        
        try {
            // Supprimer les anciennes notes pour cette période
            const existingGrades = await this.getGradesData();
            const gradesToDelete = existingGrades.filter(g => 
                g.studentId === studentId && g.period === period
            );

            for (const grade of gradesToDelete) {
                await db.delete('grades', grade.id);
            }

            // Ajouter les nouvelles notes
            for (const subject of this.subjects) {
                const gradeInput = document.getElementById(`grade-${subject}`);
                const score = parseFloat(gradeInput.value);

                if (!isNaN(score) && score >= 0) {
                    await db.add('grades', {
                        studentId: studentId,
                        subject: subject,
                        period: period,
                        score: score,
                        date: new Date().toISOString()
                    });
                }
            }

            this.hideGradesModal();
            this.refreshGradesTable();
            this.showMessage('Notes enregistrées avec succès', 'success');
        } catch (error) {
            console.error('Erreur lors de la sauvegarde:', error);
            this.showMessage('Erreur lors de la sauvegarde', 'error');
        }
    }

    async generateBulletin(studentId) {
        const student = await db.get('students', studentId);
        const grades = await this.getGradesData();
        const studentGrades = grades.filter(g => g.studentId === studentId);
        const averages = this.calculateAverages(studentGrades);

        const bulletinHTML = `
            <div class="bulletin-print" id="bulletin-content">
                <div class="bulletin-header">
                    <h1>ÉCOLE ELHAJ ABOUBACAR SOW</h1>
                    <h2>BULLETIN SCOLAIRE - ${this.selectedPeriod.toUpperCase()}</h2>
                </div>

                <div class="bulletin-info">
                    <div class="student-info">
                        <p><strong>Élève:</strong> ${student.firstName} ${student.lastName}</p>
                        <p><strong>Matricule:</strong> ${student.matricule}</p>
                        <p><strong>Classe:</strong> ${await this.getClassName(student.classId)}</p>
                    </div>
                    <div class="period-info">
                        <p><strong>Période:</strong> ${this.getPeriodName(this.selectedPeriod)}</p>
                        <p><strong>Année scolaire:</strong> 2024-2025</p>
                    </div>
                </div>

                <table class="bulletin-table">
                    <thead>
                        <tr>
                            <th>Matières</th>
                            <th>Composition 1</th>
                            <th>Composition 2</th>
                            <th>Composition 3</th>
                            <th>Moyenne</th>
                            <th>Appréciation</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.subjects.map(subject => {
                            const subjectGrades = studentGrades.filter(g => 
                                g.subject === subject && g.period === this.selectedPeriod
                            );
                            const average = this.getSubjectGrade(studentGrades, subject);
                            
                            return `
                                <tr>
                                    <td>${subject}</td>
                                    <td>${subjectGrades[0]?.score || '-'}</td>
                                    <td>${subjectGrades[1]?.score || '-'}</td>
                                    <td>${subjectGrades[2]?.score || '-'}</td>
                                    <td><strong>${average || '-'}</strong></td>
                                    <td>${this.getAppreciation(average)}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>

                <div class="bulletin-summary">
                    <div class="summary-item">
                        <strong>Moyenne Générale:</strong> ${averages.final || '-'}/20
                    </div>
                    <div class="summary-item">
                        <strong>Rang:</strong> ${this.calculateRank(studentId)}/???
                    </div>
                </div>

                <div class="bulletin-signatures">
                    <div class="signature-area">
                        <p>Le Directeur</p>
                    </div>
                    <div class="signature-area">
                        <p>Le Professeur Principal</p>
                    </div>
                </div>
            </div>
        `;

        // Ouvrir dans une nouvelle fenêtre pour impression
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Bulletin Scolaire</title>
                <style>
                    ${document.querySelector('style').textContent}
                    .bulletin-print { 
                        width: 100%; 
                        background: white; 
                        color: black; 
                        font-family: 'Times New Roman', serif;
                        padding: 20px;
                    }
                    .bulletin-header { text-align: center; margin-bottom: 30px; }
                    .bulletin-info { display: flex; justify-content: space-between; margin-bottom: 20px; }
                    .bulletin-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                    .bulletin-table th, .bulletin-table td { border: 1px solid #000; padding: 8px; text-align: center; }
                    .bulletin-summary { margin-bottom: 40px; }
                    .bulletin-signatures { display: flex; justify-content: space-around; }
                    .signature-area { text-align: center; border-top: 1px solid #000; padding-top: 50px; width: 200px; }
                    @media print { 
                        body { margin: 0; background: white; }
                        .bulletin-print { padding: 0; }
                    }
                </style>
            </head>
            <body>
                ${bulletinHTML}
                <script>
                    window.onload = function() {
                        window.print();
                        setTimeout(() => window.close(), 500);
                    };
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    }

    async generateAllBulletins() {
        if (!this.selectedClassId) return;

        const students = await db.getStudents();
        const classStudents = students.filter(s => s.classId === this.selectedClassId);

        for (const student of classStudents) {
            // Petite pause pour éviter de surcharger le navigateur
            await new Promise(resolve => setTimeout(resolve, 100));
            this.generateBulletin(student.id);
        }

        this.showMessage('Génération des bulletins en cours...', 'success');
    }

    async getClassName(classId) {
        const classItem = await db.get('classes', classId);
        return classItem ? classItem.name : 'Classe inconnue';
    }

    getPeriodName(period) {
        const periods = {
            'trimestre1': 'Premier Trimestre',
            'trimestre2': 'Deuxième Trimestre',
            'trimestre3': 'Troisième Trimestre',
            'annuel': 'Annuel'
        };
        return periods[period] || period;
    }

    getAppreciation(average) {
        if (!average) return '-';
        const num = parseFloat(average);
        if (num >= 9) return 'Excellent';
        if (num >= 8) return 'Très Bien';
        if (num >= 7) return 'Bien';
        if (num >= 6) return 'Assez Bien';
        if (num >= 5) return 'Passable';
        return 'Insuffisant';
    }

    calculateRank(studentId) {
        // Implémentation simplifiée - à compléter avec la logique de classement réelle
        return '1';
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

// Instance globale du gestionnaire de notes
const reports = new ReportsManager();