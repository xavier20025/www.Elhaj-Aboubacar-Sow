// Wrapper IndexedDB pour la persistance des données
class Database {
    constructor() {
        this.dbName = 'SchoolManagementDB';
        this.version = 1;
        this.db = null;
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.version);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // Créer les object stores (tables)
                if (!db.objectStoreNames.contains('students')) {
                    const studentsStore = db.createObjectStore('students', { keyPath: 'id', autoIncrement: true });
                    studentsStore.createIndex('classId', 'classId', { unique: false });
                }

                if (!db.objectStoreNames.contains('teachers')) {
                    const teachersStore = db.createObjectStore('teachers', { keyPath: 'id', autoIncrement: true });
                    teachersStore.createIndex('subject', 'subjects', { unique: false, multiEntry: true });
                }

                if (!db.objectStoreNames.contains('classes')) {
                    db.createObjectStore('classes', { keyPath: 'id', autoIncrement: true });
                }

                if (!db.objectStoreNames.contains('payments')) {
                    const paymentsStore = db.createObjectStore('payments', { keyPath: 'id', autoIncrement: true });
                    paymentsStore.createIndex('studentId', 'studentId', { unique: false });
                    paymentsStore.createIndex('date', 'date', { unique: false });
                }

                if (!db.objectStoreNames.contains('attendance')) {
                    const attendanceStore = db.createObjectStore('attendance', { keyPath: 'id', autoIncrement: true });
                    attendanceStore.createIndex('studentId', 'studentId', { unique: false });
                    attendanceStore.createIndex('date', 'date', { unique: false });
                }

                if (!db.objectStoreNames.contains('grades')) {
                    const gradesStore = db.createObjectStore('grades', { keyPath: 'id', autoIncrement: true });
                    gradesStore.createIndex('studentId', 'studentId', { unique: false });
                }

                if (!db.objectStoreNames.contains('timetable')) {
                    db.createObjectStore('timetable', { keyPath: 'id', autoIncrement: true });
                }
            };
        });
    }

    // Méthodes génériques CRUD
    async add(storeName, data) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.add(data);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async get(storeName, id) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.get(id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAll(storeName) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async update(storeName, id, data) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.put({ ...data, id });

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async delete(storeName, id) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.delete(id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Méthodes spécifiques pour chaque entité
    async getStudents() {
        return this.getAll('students');
    }

    async addStudent(student) {
        // Générer un matricule unique
        const students = await this.getStudents();
        const lastMatricule = students.length > 0 ? 
            Math.max(...students.map(s => parseInt(s.matricule) || 0)) : 0;
        student.matricule = (lastMatricule + 1).toString().padStart(6, '0');
        
        return this.add('students', student);
    }

    async updateStudent(id, student) {
        return this.update('students', id, student);
    }

    async deleteStudent(id) {
        return this.delete('students', id);
    }

    async getTeachers() {
        return this.getAll('teachers');
    }

    async addTeacher(teacher) {
        return this.add('teachers', teacher);
    }

    async updateTeacher(id, teacher) {
        return this.update('teachers', id, teacher);
    }

    async deleteTeacher(id) {
        return this.delete('teachers', id);
    }

    async getClasses() {
        return this.getAll('classes');
    }

    async getPayments() {
        return this.getAll('payments');
    }

    async addPayment(payment) {
        return this.add('payments', payment);
    }

    async hasData() {
        const students = await this.getStudents();
        return students.length > 0;
    }

    // Export/Import des données
    async exportData() {
        const stores = ['students', 'teachers', 'classes', 'payments', 'attendance', 'grades', 'timetable'];
        const data = {};
        
        for (const store of stores) {
            data[store] = await this.getAll(store);
        }
        
        return data;
    }

    async importData(data) {
        const transaction = this.db.transaction(
            ['students', 'teachers', 'classes', 'payments', 'attendance', 'grades', 'timetable'], 
            'readwrite'
        );

        for (const [storeName, items] of Object.entries(data)) {
            const store = transaction.objectStore(storeName);
            store.clear();
            
            for (const item of items) {
                store.add(item);
            }
        }

        return new Promise((resolve, reject) => {
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
        });
    }
}

// Instance globale de la base de données
const db = new Database();