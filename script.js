// State Management
let students = [];
let transactions = [];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchData();
});

async function fetchData() {
    try {
        const [studentsRes, transactionsRes] = await Promise.all([
            fetch('/api/students'),
            fetch('/api/transactions')
        ]);
        
        students = await studentsRes.json();
        transactions = await transactionsRes.json();
        
        updateDashboard();
        renderStudentList();
        populateStudentSelect();
        renderHistory();
    } catch (err) {
        console.error('Error fetching data:', err);
        alert('Failed to load data from server. Ensure the backend is running.');
    }
}

// Navigation
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');
    
    document.querySelectorAll('.sidebar li').forEach(l => l.classList.remove('active'));
    
    const activeLink = Array.from(document.querySelectorAll('.sidebar li')).find(li => 
        li.getAttribute('onclick').includes(`'${sectionId}'`)
    );
    if (activeLink) activeLink.classList.add('active');
    
    const titles = {
        'dashboard': 'Dashboard',
        'students': 'Students Management',
        'payments': 'Process Payment',
        'history': 'Transaction History'
    };
    document.getElementById('page-title').innerText = titles[sectionId];
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('active');
}

// Modals
function openModal(modalId) {
    document.getElementById(modalId).style.display = 'flex';
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = "none";
    }
}

// Student Management
function openAddModal() {
    document.getElementById('add-student-form').reset();
    document.getElementById('student-id').value = '';
    document.getElementById('student-modal-title').innerText = 'Add New Student';
    document.getElementById('student-submit-btn').innerText = 'Add Student';
    openModal('add-student-modal');
}

function openEditModal(id) {
    // Ensure ID is compared correctly (string vs number)
    const student = students.find(s => s.id == id);
    if (!student) return;

    document.getElementById('student-id').value = student.id;
    document.getElementById('student-name').value = student.name;
    document.getElementById('student-class').value = student.class_name || student.class; // Handle DB vs LocalStorage naming
    document.getElementById('parent-name').value = student.parent_name || student.parent;
    document.getElementById('parent-contact').value = student.contact_number || student.contact;

    document.getElementById('student-modal-title').innerText = 'Edit Student';
    document.getElementById('student-submit-btn').innerText = 'Update Student';
    
    openModal('add-student-modal');
}

async function handleStudentFormSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('student-id').value;
    const name = document.getElementById('student-name').value;
    const className = document.getElementById('student-class').value;
    const parent = document.getElementById('parent-name').value;
    const contact = document.getElementById('parent-contact').value;

    const data = { name, class: className, parent, contact };

    try {
        if (id) {
            // Update existing
            await fetch(`/api/students/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            alert('Student updated successfully');
        } else {
            // Create new
            await fetch('/api/students', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            alert('Student added successfully');
        }
        
        closeModal('add-student-modal');
        e.target.reset();
        fetchData(); // Reload data
    } catch (err) {
        console.error('Error saving student:', err);
        alert('Error saving student');
    }
}

function renderStudentList(filter = '') {
    const tbody = document.getElementById('students-table-body');
    tbody.innerHTML = '';

    const filtered = students.filter(s => s.name.toLowerCase().includes(filter.toLowerCase()));

    filtered.forEach(s => {
        const tr = document.createElement('tr');
        // Handle DB field names
        const className = s.class_name || s.class;
        const parentName = s.parent_name || s.parent;
        const contact = s.contact_number || s.contact;
        
        tr.innerHTML = `
            <td>${s.name}</td>
            <td>${className}</td>
            <td>${parentName}</td>
            <td>${contact}</td>
            <td>GHS ${parseFloat(s.balance).toFixed(2)}</td>
            <td>
                <button class="btn-primary" style="padding: 6px 12px; font-size: 0.8rem; background-color: var(--warning);" onclick="openEditModal('${s.id}')">Edit</button>
                <button class="btn-primary" style="padding: 6px 12px; font-size: 0.8rem; background-color: var(--danger);" onclick="deleteStudent('${s.id}')">Delete</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

async function deleteStudent(id) {
    if(confirm('Are you sure you want to delete this student?')) {
        try {
            await fetch(`/api/students/${id}`, { method: 'DELETE' });
            fetchData();
        } catch (err) {
            console.error('Error deleting student:', err);
            alert('Error deleting student');
        }
    }
}

function filterStudents(val) {
    renderStudentList(val);
}

// Payments
function populateStudentSelect() {
    const select = document.getElementById('payment-student-select');
    select.innerHTML = '<option value="">-- Select Student --</option>';
    students.forEach(s => {
        const option = document.createElement('option');
        option.value = s.id;
        const className = s.class_name || s.class;
        option.textContent = `${s.name} (${className})`;
        select.appendChild(option);
    });
}

function updatePaymentStudentInfo() {
    const id = document.getElementById('payment-student-select').value;
    const infoBox = document.getElementById('payment-student-info');
    
    if (id) {
        const student = students.find(s => s.id == id);
        document.getElementById('pay-class').innerText = student.class_name || student.class;
        document.getElementById('pay-balance').innerText = `GHS ${parseFloat(student.balance).toFixed(2)}`;
        infoBox.style.display = 'block';
    } else {
        infoBox.style.display = 'none';
    }
}

async function handlePayment(e) {
    e.preventDefault();
    const studentId = document.getElementById('payment-student-select').value;
    const amount = parseFloat(document.getElementById('payment-amount').value);
    const type = document.getElementById('payment-type').value;

    if (!studentId) return;

    try {
        const res = await fetch('/api/transactions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentId, amount, type })
        });
        
        if (!res.ok) throw new Error('Payment failed');

        // Reset form
        e.target.reset();
        document.getElementById('payment-student-info').style.display = 'none';
        
        // Refresh data to get updated balance
        await fetchData();
        
        // Find updated student for modal
        const student = students.find(s => s.id == studentId);
        showSuccessModal(student, amount, type);
        
    } catch (err) {
        console.error('Error processing payment:', err);
        alert('Error processing payment');
    }
}

function showSuccessModal(student, amount, type) {
    const modal = document.getElementById('success-modal');
    const messageText = `Payment of GHS ${amount.toFixed(2)} for ${type} received for ${student.name}. Total Paid: GHS ${parseFloat(student.balance).toFixed(2)}. Thank you!`;
    
    document.getElementById('success-message-text').innerText = messageText;
    
    // Sanitize contact
    const contact = student.contact_number || student.contact;
    const cleanContact = contact.replace(/[^\d+]/g, '');

    // SMS Link
    const ua = navigator.userAgent.toLowerCase();
    const isiOS = /iphone|ipad|ipod/.test(ua);
    const separator = isiOS ? '&' : '?';
    
    const smsBody = encodeURIComponent(messageText);
    document.getElementById('sms-link').href = `sms:${cleanContact}${separator}body=${smsBody}`;
    
    // WhatsApp Link
    let waContact = cleanContact;
    if (waContact.startsWith('0')) waContact = '233' + waContact.substring(1);
    
    document.getElementById('whatsapp-link').href = `https://wa.me/${waContact}?text=${smsBody}`;
    
    openModal('success-modal');
}

function copyMessage() {
    const text = document.getElementById('success-message-text').innerText;
    navigator.clipboard.writeText(text).then(() => {
        alert('Message copied to clipboard!');
    }).catch(err => {
        console.error('Failed to copy: ', err);
        const textArea = document.createElement("textarea");
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("Copy");
        textArea.remove();
        alert('Message copied to clipboard!');
    });
}

function printReceipt(id) {
    const transaction = transactions.find(t => t.id == id);
    if (!transaction) return;

    const printWindow = window.open('', '', 'width=600,height=600');
    const studentName = transaction.studentName || 'Unknown'; // Handled by join in backend
    const date = transaction.transaction_date || transaction.date;
    const type = transaction.payment_type || transaction.type;

    printWindow.document.write(`
        <html>
            <head>
                <title>Receipt</title>
                <style>
                    body { font-family: 'Inter', sans-serif; padding: 20px; }
                    .header { text-align: center; margin-bottom: 20px; }
                    .details { margin-bottom: 20px; }
                    .details p { margin: 5px 0; }
                    .footer { text-align: center; margin-top: 40px; font-size: 0.8rem; color: #666; }
                    .btn { display: none; }
                    @media print { .btn { display: none; } }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>EduPay Receipt</h1>
                    <p>Official Payment Receipt</p>
                </div>
                <div class="details">
                    <p><strong>Date:</strong> ${new Date(date).toLocaleString()}</p>
                    <p><strong>Receipt ID:</strong> ${transaction.id}</p>
                    <p><strong>Student:</strong> ${studentName}</p>
                    <p><strong>Payment Type:</strong> ${type}</p>
                    <p><strong>Amount Paid:</strong> GHS ${parseFloat(transaction.amount).toFixed(2)}</p>
                </div>
                <div class="footer">
                    <p>Thank you for your payment.</p>
                </div>
                <script>
                    window.onload = function() { window.print(); window.close(); }
                </script>
            </body>
        </html>
    `);
    printWindow.document.close();
}

// History
function renderHistory() {
    const tbody = document.getElementById('history-table-body');
    tbody.innerHTML = '';
    
    transactions.slice(0, 20).forEach(t => {
        const tr = document.createElement('tr');
        const studentName = t.studentName || 'Unknown';
        const date = t.transaction_date || t.date;
        const type = t.payment_type || t.type;

        tr.innerHTML = `
            <td>${new Date(date).toLocaleString()}</td>
            <td>${studentName}</td>
            <td><span class="badge">${type}</span></td>
            <td>GHS ${parseFloat(t.amount).toFixed(2)}</td>
            <td><button class="btn-primary" style="padding: 4px 8px; font-size: 0.7rem;" onclick="printReceipt('${t.id}')">Receipt</button></td>
        `;
        tbody.appendChild(tr);
    });
}

// Dashboard
function updateDashboard() {
    document.getElementById('total-students').innerText = students.length;
    
    const totalCollected = transactions.reduce((sum, t) => sum + parseFloat(t.amount), 0);
    document.getElementById('total-collected').innerText = `GHS ${totalCollected.toFixed(2)}`;
    
    document.getElementById('recent-count').innerText = transactions.length;
}

// No longer needed: saveData() (handled by backend)

