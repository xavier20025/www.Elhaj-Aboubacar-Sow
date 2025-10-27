// Module de pré-remplissage des données d'exemple
class DataSeeder {
    constructor() {
        this.sampleData = {
            classes: [
                { id: 1, name: 'Petite Section', level: 'Maternelle' },
                { id: 2, name: 'Moyenne Section', level: 'Maternelle' },
                { id: 3, name: 'Grande Section', level: 'Maternelle' },
                { id: 4, name: 'CI', level: 'Primaire' },
                { id: 5, name: 'CP', level: 'Primaire' },
                { id: 6, name: 'CE1', level: 'Primaire' },
                { id: 7, name: 'CE2', level: 'Primaire' },
                { id: 8, name: 'CM1', level: 'Primaire' },
                { id: 9, name: 'CM2', level: 'Primaire' }
            ],
            subjects: [
                'Lecture', 'Écriture', 'Mathématiques', 'Sciences', 
                'Histoire', 'Géographie', 'Morale', 'Dessin', 'Musique'
            ]
        };
    }

    async initializeSampleData() {
        try {
            // Créer les classes
            for (const classData of this.sampleData.classes) {
                await db.add('classes', classData);
            }

            // Créer les enseignants
            await this.createSampleTeachers();

            // Créer les élèves
            await this.createSampleStudents();

            // Créer quelques paiements
            await this.createSamplePayments();

            console.log('Données d\'exemple initialisées avec succès');
        } catch (error) {
            console.error('Erreur lors de l\'initialisation des données:', error);
        }
    }

    async createSampleTeachers() {
        const teachers = [
            {
                firstName: 'Mariam',
                lastName: 'Diallo',
                subjects: ['Lecture', 'Écriture'],
                assignedClasses: [1, 2],
                contact: '624123456'
            },
            {
                firstName: 'Ousmane',
                lastName: 'Camara',
                subjects: ['Mathématiques', 'Sciences'],
                assignedClasses: [3, 4],
                contact: '624789012'
            },
            {
                firstName: 'Fatoumata',
                lastName: 'Bangura',
                subjects: ['Histoire', 'Géographie'],
                assignedClasses: [5, 6],
                contact: '624345678'
            },
            {
                firstName: 'Ibrahim',
                lastName: 'Sow',
                subjects: ['Morale', 'Dessin'],
                assignedClasses: [7, 8],
                contact: '624901234'
            }
        ];

        for (const teacher of teachers) {
            await db.addTeacher(teacher);
        }
    }

    async createSampleStudents() {
        const firstNames = [
            'Aïcha', 'Mariam', 'Fatoumata', 'Kadiatou', 'Hawa', 'Binta', 'Aminata', 'Nafissatou',
            'Moussa', 'Abdoulaye', 'Mamadou', 'Ibrahim', 'Boubacar', 'Sékou', 'Alpha', 'Oumar'
        ];
        
        const lastNames = [
            'Diallo', 'Camara', 'Sow', 'Bangura', 'Touré', 'Keita', 'Konaté', 'Sylla',
            'Traoré', 'Barry', 'Bah', 'Cissé', 'Dramé', 'Doumbia', 'Coulibaly'
        ];

        for (let i = 0; i < 50; i++) {
            const student = {
                firstName: this.getRandomElement(firstNames),
                lastName: this.getRandomElement(lastNames),
                birthDate: this.generateRandomBirthDate(),
                classId: this.getRandomElement([1, 2, 3, 4, 5, 6, 7, 8, 9]),
                parentContact: `624${this.generateRandomNumber(100000, 999999)}`,
                enrollmentDate: new Date().toISOString()
            };

            await db.addStudent(student);
        }
    }

    async createSamplePayments() {
        const students = await db.getStudents();
        const paymentTypes = ['Inscription', 'Scolarité', 'Cantine', 'Uniforme'];
        const paymentMethods = ['Espèces', 'Mobile Money', 'Carte'];

        for (let i = 0; i < 30; i++) {
            const student = this.getRandomElement(students);
            const payment = {
                studentId: student.id,
                amount: this.getRandomElement([150000, 200000, 250000, 300000]),
                type: this.getRandomElement(paymentTypes),
                method: this.getRandomElement(paymentMethods),
                date: this.generateRandomDate(new Date(2024, 0, 1), new Date()),
                status: 'Complété'
            };

            await db.addPayment(payment);
        }
    }

    // Méthodes utilitaires
    getRandomElement(array) {
        return array[Math.floor(Math.random() * array.length)];
    }

    generateRandomNumber(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    generateRandomBirthDate() {
        const start = new Date(2005, 0, 1);
        const end = new Date(2018, 11, 31);
        const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
        return date.toISOString().split('T')[0];
    }

    generateRandomDate(start, end) {
        const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
        return date.toISOString().split('T')[0];
    }
}

// Instance globale du seed
const seed = new DataSeeder();