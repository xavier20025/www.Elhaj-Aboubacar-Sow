// Module de gestion financière - VERSION COMPLÈTEMENT RECODÉE
class FinanceManager {
    constructor() {
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.searchTerm = '';
        this.filterType = '';
        this.filterStatus = '';
    }

    async render() {
        console.log('🔧 FinanceManager.render() appelé');
        
        const payments = await this.getFilteredPayments();
        const stats = await this.getFinanceStats();
        
        const html = `
            <div class="finance-management">
                <div class="page-header">
                    <h3>Gestion financière</h3>
                    <button class="btn btn-primary" onclick="finance.handleAddPayment()">Nouveau paiement</button>
                </div>

                <!-- Cartes statistiques -->
                <div class="stats-grid">
                    <div class="stat-card">
                        <h3>Recettes du mois</h3>
                        <div class="number">${stats.monthlyRevenue.toLocaleString()} FCFA</div>
                    </div>
                    <div class="stat-card">
                        <h3>Impayés totaux</h3>
                        <div class="number">${stats.totalUnpaid.toLocaleString()} FCFA</div>
                    </div>
                    <div class="stat-card">
                        <h3>Paiements ce mois</h3>
                        <div class="number">${stats.paymentsThisMonth}</div>
                    </div>
                    <div class="stat-card">
                        <h3>Solde total</h3>
                        <div class="number">${stats.totalBalance.toLocaleString()} FCFA</div>
                    </div>
                </div>

                <div class="filters">
                    <input type="text" id="payment-search" placeholder="Rechercher un élève ou un type..." 
                           value="${this.searchTerm}" oninput="finance.handleSearch(event)">
                    <select id="type-filter" onchange="finance.handleTypeFilter(event)">
                        <option value="">Tous les types</option>
                        <option value="Inscription" ${this.filterType === 'Inscription' ? 'selected' : ''}>Inscription</option>
                        <option value="Scolarité" ${this.filterType === 'Scolarité' ? 'selected' : ''}>Scolarité</option>
                        <option value="Cantine" ${this.filterType === 'Cantine' ? 'selected' : ''}>Cantine</option>
                        <option value="Uniforme" ${this.filterType === 'Uniforme' ? 'selected' : ''}>Uniforme</option>
                    </select>
                    <select id="status-filter" onchange="finance.handleStatusFilter(event)">
                        <option value="">Tous les statuts</option>
                        <option value="Complété" ${this.filterStatus === 'Complété' ? 'selected' : ''}>Complété</option>
                        <option value="En attente" ${this.filterStatus === 'En attente' ? 'selected' : ''}>En attente</option>
                        <option value="Annulé" ${this.filterStatus === 'Annulé' ? 'selected' : ''}>Annulé</option>
                    </select>
                </div>

                <div class="payments-table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Élève</th>
                                <th>Type</th>
                                <th>Montant</th>
                                <th>Méthode</th>
                                <th>Statut</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="payments-table-body">
                            ${this.renderPaymentsTable(payments)}
                        </tbody>
                    </table>
                </div>

                <div id="finance-pagination">
                    ${this.renderPagination(payments.length)}
                </div>
            </div>

            <!-- Modal de paiement -->
            <div id="payment-modal" class="modal">
                <div class="modal-content">
                    <span class="close" onclick="finance.hidePaymentModal()">&times;</span>
                    <h4 id="modal-title">Nouveau paiement</h4>
                    <form id="payment-form" onsubmit="finance.handleSavePayment(event)">
                        <input type="hidden" id="payment-id">
                        
                        <div class="form-group">
                            <label for="payment-student">Élève *</label>
                            <select id="payment-student" required>
                                <option value="">Sélectionnez un élève</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label for="payment-type">Type de paiement *</label>
                            <select id="payment-type" required>
                                <option value="">Sélectionnez un type</option>
                                <option value="Inscription">Inscription</option>
                                <option value="Scolarité">Scolarité</option>
                                <option value="Cantine">Cantine</option>
                                <option value="Uniforme">Uniforme</option>
                                <option value="Autre">Autre</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label for="payment-amount">Montant (FCFA) *</label>
                            <input type="number" id="payment-amount" required min="0" step="1000">
                        </div>
                        
                        <div class="form-group">
                            <label for="payment-method">Méthode de paiement *</label>
                            <select id="payment-method" required>
                                <option value="">Sélectionnez une méthode</option>
                                <option value="Espèces">Espèces</option>
                                <option value="Mobile Money">Mobile Money</option>
                                <option value="Carte">Carte</option>
                                <option value="Chèque">Chèque</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label for="payment-date">Date *</label>
                            <input type="date" id="payment-date" required>
                        </div>
                        
                        <div class="form-group">
                            <label for="payment-notes">Notes</label>
                            <textarea id="payment-notes" rows="3" placeholder="Notes supplémentaires..."></textarea>
                        </div>
                        
                        <div class="form-actions">
                            <button type="button" class="btn btn-secondary" onclick="finance.hidePaymentModal()">Annuler</button>
                            <button type="submit" class="btn btn-primary">Enregistrer</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        console.log('✅ FinanceManager.render() terminé');
        return html;
    }

    // ==================== GESTION DES ÉVÉNEMENTS ====================

    handleAddPayment() {
        console.log('➕ Bouton Nouveau paiement cliqué');
        this.showPaymentModal();
    }

    handleSearch(event) {
        console.log('🔍 Recherche:', event.target.value);
        this.searchTerm = event.target.value;
        this.currentPage = 1;
        this.refreshTable();
    }

    handleTypeFilter(event) {
        console.log('🎯 Filtre type:', event.target.value);
        this.filterType = event.target.value;
        this.currentPage = 1;
        this.refreshTable();
    }

    handleStatusFilter(event) {
        console.log('🎯 Filtre statut:', event.target.value);
        this.filterStatus = event.target.value;
        this.currentPage = 1;
        this.refreshTable();
    }

    handlePagination(page) {
        console.log('📄 Page:', page);
        this.currentPage = page;
        this.refreshTable();
    }

    handleEditPayment(paymentId) {
        console.log('✏️ Édition paiement:', paymentId);
        this.showPaymentModal(paymentId);
    }

    handleDeletePayment(paymentId) {
        console.log('🗑️ Suppression paiement:', paymentId);
        this.deletePayment(paymentId);
    }

    handleViewReceipt(paymentId) {
        console.log('📄 Voir reçu:', paymentId);
        this.generateReceipt(paymentId);
    }

    async handleSavePayment(event) {
        event.preventDefault();
        console.log('💾 Sauvegarde paiement');
        await this.savePayment();
    }

    // ==================== MÉTHODES PRINCIPALES ====================

    async getFilteredPayments() {
        try {
            let payments = await db.getPayments();
            const students = await db.getStudents();

            // Joindre les noms des élèves
            payments = payments.map(payment => {
                const student = students.find(s => s.id === payment.studentId);
                return {
                    ...payment,
                    studentName: student ? `${student.firstName} ${student.lastName}` : 'Élève inconnu',
                    studentMatricule: student ? student.matricule : 'N/A'
                };
            });

            // Appliquer les filtres
            if (this.searchTerm) {
                payments = payments.filter(payment => 
                    payment.studentName.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                    payment.type.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                    payment.studentMatricule.includes(this.searchTerm)
                );
            }

            if (this.filterType) {
                payments = payments.filter(payment => payment.type === this.filterType);
            }

            if (this.filterStatus) {
                payments = payments.filter(payment => payment.status === this.filterStatus);
            }

            // Trier par date (plus récent en premier)
            payments.sort((a, b) => new Date(b.date) - new Date(a.date));

            return payments;
        } catch (error) {
            console.error('❌ Erreur getFilteredPayments:', error);
            return [];
        }
    }

    async getFinanceStats() {
        try {
            const payments = await db.getPayments();
            const currentMonth = new Date().getMonth();
            const currentYear = new Date().getFullYear();

            const monthlyRevenue = payments
                .filter(p => {
                    const paymentDate = new Date(p.date);
                    return paymentDate.getMonth() === currentMonth && 
                           paymentDate.getFullYear() === currentYear &&
                           p.status === 'Complété';
                })
                .reduce((sum, p) => sum + p.amount, 0);

            const paymentsThisMonth = payments.filter(p => {
                const paymentDate = new Date(p.date);
                return paymentDate.getMonth() === currentMonth && 
                       paymentDate.getFullYear() === currentYear;
            }).length;

            // Calcul des impayés (simplifié)
            const students = await db.getStudents();
            const totalUnpaid = students.length * 50000; // Estimation

            const totalBalance = payments
                .filter(p => p.status === 'Complété')
                .reduce((sum, p) => sum + p.amount, 0);

            return {
                monthlyRevenue,
                totalUnpaid,
                paymentsThisMonth,
                totalBalance
            };
        } catch (error) {
            console.error('❌ Erreur getFinanceStats:', error);
            return {
                monthlyRevenue: 0,
                totalUnpaid: 0,
                paymentsThisMonth: 0,
                totalBalance: 0
            };
        }
    }

    renderPaymentsTable(payments) {
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const paginatedPayments = payments.slice(startIndex, startIndex + this.itemsPerPage);

        if (paginatedPayments.length === 0) {
            return '<tr><td colspan="7" class="no-data">Aucun paiement trouvé</td></tr>';
        }

        return paginatedPayments.map(payment => `
            <tr>
                <td>${this.formatDate(payment.date)}</td>
                <td>
                    <div>${payment.studentName}</div>
                    <small class="text-muted">${payment.studentMatricule}</small>
                </td>
                <td>${payment.type}</td>
                <td><strong>${payment.amount.toLocaleString()} FCFA</strong></td>
                <td>${payment.method}</td>
                <td>
                    <span class="badge badge-${this.getStatusBadgeClass(payment.status)}">
                        ${payment.status}
                    </span>
                </td>
                <td class="actions">
                    <button class="btn-icon" onclick="finance.handleViewReceipt(${payment.id})" title="Voir reçu" style="color: #2196F3;">
                        📄
                    </button>
                    <button class="btn-icon" onclick="finance.handleEditPayment(${payment.id})" title="Modifier" style="color: #FF9800;">
                        ✏️
                    </button>
                    <button class="btn-icon" onclick="finance.handleDeletePayment(${payment.id})" title="Supprimer" style="color: #F44336;">
                        🗑️
                    </button>
                </td>
            </tr>
        `).join('');
    }

    renderPagination(totalItems) {
        const totalPages = Math.ceil(totalItems / this.itemsPerPage);
        
        if (totalPages <= 1) return '';

        let paginationHTML = `
            <div class="pagination">
                <button class="btn-pagination" ${this.currentPage === 1 ? 'disabled' : ''} 
                        onclick="finance.handlePagination(${this.currentPage - 1})">‹ Précédent</button>
        `;

        for (let page = 1; page <= totalPages; page++) {
            paginationHTML += `
                <button class="btn-pagination ${page === this.currentPage ? 'active' : ''}" 
                        onclick="finance.handlePagination(${page})">${page}</button>
            `;
        }

        paginationHTML += `
                <button class="btn-pagination" ${this.currentPage === totalPages ? 'disabled' : ''} 
                        onclick="finance.handlePagination(${this.currentPage + 1})">Suivant ›</button>
            </div>
        `;

        return paginationHTML;
    }

    // ==================== MODAL MANAGEMENT ====================

    async showPaymentModal(paymentId = null) {
        console.log('📋 Ouverture modal paiement:', paymentId);
        
        const modal = document.getElementById('payment-modal');
        const title = document.getElementById('modal-title');
        const students = await db.getStudents();

        // Remplir le select des élèves
        const studentSelect = document.getElementById('payment-student');
        studentSelect.innerHTML = '<option value="">Sélectionnez un élève</option>' +
            students.map(s => `
                <option value="${s.id}">${s.firstName} ${s.lastName} - ${s.matricule}</option>
            `).join('');

        if (paymentId) {
            // Mode édition
            title.textContent = 'Modifier le paiement';
            const payment = await db.get('payments', paymentId);
            
            if (payment) {
                document.getElementById('payment-id').value = payment.id;
                document.getElementById('payment-student').value = payment.studentId;
                document.getElementById('payment-type').value = payment.type;
                document.getElementById('payment-amount').value = payment.amount;
                document.getElementById('payment-method').value = payment.method;
                document.getElementById('payment-date').value = payment.date;
                document.getElementById('payment-notes').value = payment.notes || '';
            }
        } else {
            // Mode création
            title.textContent = 'Nouveau paiement';
            document.getElementById('payment-form').reset();
            document.getElementById('payment-id').value = '';
            document.getElementById('payment-date').value = new Date().toISOString().split('T')[0];
        }

        modal.style.display = 'block';
    }

    hidePaymentModal() {
        console.log('❌ Fermeture modal paiement');
        const modal = document.getElementById('payment-modal');
        modal.style.display = 'none';
    }

    async savePayment() {
        console.log('💾 Début sauvegarde paiement');
        
        const studentId = document.getElementById('payment-student').value;
        const amount = document.getElementById('payment-amount').value;
        const type = document.getElementById('payment-type').value;
        const method = document.getElementById('payment-method').value;
        const date = document.getElementById('payment-date').value;
        const notes = document.getElementById('payment-notes').value;

        // Validation
        if (!studentId || !amount || !type || !method || !date) {
            this.showMessage('Veuillez remplir tous les champs obligatoires', 'error');
            return;
        }

        const formData = {
            studentId: parseInt(studentId),
            type: type,
            amount: parseInt(amount),
            method: method,
            date: date,
            notes: notes,
            status: 'Complété'
        };

        const paymentId = document.getElementById('payment-id').value;
        
        try {
            if (paymentId) {
                await db.update('payments', parseInt(paymentId), formData);
                this.showMessage('✅ Paiement modifié avec succès', 'success');
            } else {
                await db.addPayment(formData);
                this.showMessage('✅ Paiement enregistré avec succès', 'success');
            }
            
            this.hidePaymentModal();
            await this.refreshTable();
            
        } catch (error) {
            console.error('❌ Erreur sauvegarde paiement:', error);
            this.showMessage('❌ Erreur lors de la sauvegarde', 'error');
        }
    }

    async deletePayment(paymentId) {
        if (!confirm('Êtes-vous sûr de vouloir supprimer ce paiement ? Cette action est irréversible.')) {
            return;
        }

        try {
            await db.delete('payments', paymentId);
            await this.refreshTable();
            this.showMessage('✅ Paiement supprimé avec succès', 'success');
        } catch (error) {
            console.error('❌ Erreur suppression paiement:', error);
            this.showMessage('❌ Erreur lors de la suppression', 'error');
        }
    }

    async refreshTable() {
        console.log('🔄 Rafraîchissement table paiements');
        
        try {
            const payments = await this.getFilteredPayments();
            const tableBody = document.getElementById('payments-table-body');
            const paginationContainer = document.getElementById('finance-pagination');
            
            if (tableBody) {
                tableBody.innerHTML = this.renderPaymentsTable(payments);
            }
            
            if (paginationContainer) {
                paginationContainer.innerHTML = this.renderPagination(payments.length);
            }

            await this.refreshStats();
        } catch (error) {
            console.error('❌ Erreur refreshTable:', error);
        }
    }

    async refreshStats() {
        try {
            const stats = await this.getFinanceStats();
            const statNumbers = document.querySelectorAll('.stat-card .number');
            
            if (statNumbers.length >= 4) {
                statNumbers[0].textContent = `${stats.monthlyRevenue.toLocaleString()} FCFA`;
                statNumbers[1].textContent = `${stats.totalUnpaid.toLocaleString()} FCFA`;
                statNumbers[2].textContent = stats.paymentsThisMonth.toString();
                statNumbers[3].textContent = `${stats.totalBalance.toLocaleString()} FCFA`;
            }
        } catch (error) {
            console.error('❌ Erreur refreshStats:', error);
        }
    }

    // ==================== UTILITAIRES ====================

    getStatusBadgeClass(status) {
        const statusClasses = {
            'Complété': 'success',
            'En attente': 'warning',
            'Annulé': 'danger'
        };
        return statusClasses[status] || 'info';
    }

    formatDate(dateString) {
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
        } catch (error) {
            return dateString;
        }
    }

    async generateReceipt(paymentId) {
        try {
            console.log('🧾 Génération reçu pour paiement:', paymentId);
            
            const payment = await db.get('payments', paymentId);
            if (!payment) {
                this.showMessage('❌ Paiement non trouvé', 'error');
                return;
            }

            const student = await db.get('students', payment.studentId);
            if (!student) {
                this.showMessage('❌ Élève non trouvé', 'error');
                return;
            }

            // Ouvrir une nouvelle fenêtre pour le reçu
            const receiptWindow = window.open('', '_blank', 'width=400,height=600');
            if (!receiptWindow) {
                this.showMessage('⚠️ Autorisez les popups pour voir le reçu', 'warning');
                return;
            }

            receiptWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Reçu de Paiement</title>
                    <style>
                        body { 
                            font-family: Arial, sans-serif; 
                            margin: 20px; 
                            background: white;
                            color: black;
                        }
                        .receipt { 
                            max-width: 300px; 
                            margin: 0 auto; 
                            border: 2px solid #000;
                            padding: 20px;
                        }
                        .header { 
                            text-align: center; 
                            margin-bottom: 20px; 
                            border-bottom: 1px solid #000;
                            padding-bottom: 10px;
                        }
                        .details .row { 
                            display: flex; 
                            justify-content: space-between; 
                            margin-bottom: 8px;
                            font-size: 14px;
                        }
                        .total { 
                            border-top: 2px solid #000; 
                            padding-top: 10px; 
                            margin-top: 15px;
                            font-size: 16px;
                            font-weight: bold;
                        }
                        .footer { 
                            text-align: center; 
                            margin-top: 20px; 
                            font-size: 12px; 
                            border-top: 1px solid #000;
                            padding-top: 10px;
                        }
                        @media print { 
                            body { margin: 0; }
                            .receipt { border: none; padding: 10px; }
                        }
                    </style>
                </head>
                <body>
                    <div class="receipt">
                        <div class="header">
                            <h2>ÉCOLE ELHAJ ABOUBACAR SOW</h2>
                            <p><strong>Reçu de Paiement</strong></p>
                        </div>
                        
                        <div class="details">
                            <div class="row">
                                <span>N° Reçu:</span>
                                <span>RC${payment.id.toString().padStart(6, '0')}</span>
                            </div>
                            <div class="row">
                                <span>Date:</span>
                                <span>${this.formatDate(payment.date)}</span>
                            </div>
                            <div class="row">
                                <span>Élève:</span>
                                <span>${student.firstName} ${student.lastName}</span>
                            </div>
                            <div class="row">
                                <span>Matricule:</span>
                                <span>${student.matricule}</span>
                            </div>
                            <div class="row">
                                <span>Type:</span>
                                <span>${payment.type}</span>
                            </div>
                            <div class="row">
                                <span>Méthode:</span>
                                <span>${payment.method}</span>
                            </div>
                            ${payment.notes ? `
                            <div class="row">
                                <span>Notes:</span>
                                <span>${payment.notes}</span>
                            </div>
                            ` : ''}
                        </div>
                        
                        <div class="total">
                            <div class="row">
                                <span>Montant:</span>
                                <span>${payment.amount.toLocaleString()} FCFA</span>
                            </div>
                        </div>
                        
                        <div class="footer">
                            <p>Merci pour votre confiance</p>
                            <p><strong>École ELHAJ ABOUBACAR SOW</strong></p>
                        </div>
                    </div>
                    
                    <div style="text-align: center; margin-top: 20px;">
                        <button onclick="window.print()" style="padding: 10px 20px; background: #1A3E72; color: white; border: none; border-radius: 4px; cursor: pointer;">
                            🖨️ Imprimer
                        </button>
                        <button onclick="window.close()" style="padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; margin-left: 10px;">
                            ❌ Fermer
                        </button>
                    </div>
                </body>
                </html>
            `);
            receiptWindow.document.close();

        } catch (error) {
            console.error('❌ Erreur génération reçu:', error);
            this.showMessage('❌ Erreur lors de la génération du reçu', 'error');
        }
    }

    showMessage(message, type) {
        // Supprimer les anciennes notifications
        const oldNotifications = document.querySelectorAll('.finance-notification');
        oldNotifications.forEach(notification => notification.remove());

        const notification = document.createElement('div');
        notification.className = `finance-notification notification ${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 8px;
            color: white;
            z-index: 10000;
            font-weight: 500;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        `;

        if (type === 'success') {
            notification.style.background = '#28a745';
        } else if (type === 'error') {
            notification.style.background = '#dc3545';
        } else if (type === 'warning') {
            notification.style.background = '#ffc107';
            notification.style.color = '#000';
        }

        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 4000);
    }

    // Méthode d'initialisation simplifiée
    initializeEvents() {
        console.log('🎯 FinanceManager.initializeEvents() appelé');
        // Les événements sont maintenant directement dans le HTML via onclick
        // Cette méthode existe pour la compatibilité avec app.js
    }
}

// Instance globale
const finance = new FinanceManager();