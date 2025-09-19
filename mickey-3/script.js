// ----------------- Tab Switching -----------------
const tabs = document.querySelectorAll('.nav-btn');
const tabContents = document.querySelectorAll('.tab-content');
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const target = tab.dataset.tab;
        tabContents.forEach(tc =>
            tc.id === target + 'Tab'
                ? tc.classList.add('active')
                : tc.classList.remove('active')
        );
    });
});

// ----------------- Patient Management -----------------
let patients = [];

const recentPatientsGrid = document.getElementById('recentPatientsGrid');
const allPatientsGrid = document.getElementById('allPatientsGrid');
const analyticsContainer = document.getElementById('analyticsContainer');

const addPatientModal = document.getElementById('addPatientModal');
const openAddPatient = document.getElementById('openAddPatient');
const closeAddPatient = document.getElementById('closeAddPatient');

const formPage1 = document.getElementById('addPatientFormPage1');
const formPage2 = document.getElementById('addPatientFormPage2');
const backButton = document.getElementById('backToStep1');

const patientsTabBtn = document.querySelector('.nav-btn[data-tab="patients"]');

// ----------------- Modal Handling -----------------
openAddPatient.addEventListener('click', () => addPatientModal.classList.remove('hidden'));
closeAddPatient.addEventListener('click', () => addPatientModal.classList.add('hidden'));

// Step switching
formPage1.addEventListener('submit', (e) => {
    e.preventDefault();
    formPage1.style.display = 'none';
    formPage2.style.display = 'block';
});
backButton.addEventListener('click', () => {
    formPage2.style.display = 'none';
    formPage1.style.display = 'block';
});

// ----------------- Render Patients -----------------
function renderPatients() {
    allPatientsGrid.innerHTML = '';
    recentPatientsGrid.innerHTML = '';

    patients.forEach((p, index) => {
        const card = document.createElement('div');
        card.classList.add('patient-card');
        card.innerHTML = `
            <strong>${p.name}</strong> | ID: ${p.patient_id || 'N/A'} | Age: ${p.age} | Gender: ${p.gender} | Ethnicity: ${p.ethnicity}<br>
            Symptoms: ${p.symptoms || 'N/A'} | Condition: ${p.medical_condition || 'N/A'}<br>
            <button class="delete-btn">X</button>
        `;

        // Delete functionality (backend + frontend)
        card.querySelector('.delete-btn').addEventListener('click', async () => {
            try {
                await fetch(`http://127.0.0.1:8000/patients/${p.patient_id}`, {
                    method: "DELETE"
                });
                patients.splice(index, 1);
                renderPatients();
                renderChart();
                updateDashboardCounts();
            } catch (err) {
                console.error("❌ Error deleting patient:", err);
            }
        });

        allPatientsGrid.appendChild(card);

        // Recent patients
        if (index < 5) {
            const recentCard = document.createElement('div');
            recentCard.classList.add('patient-card');
            recentCard.textContent = `${p.name} | Symptoms: ${p.symptoms || 'N/A'}`;
            recentPatientsGrid.appendChild(recentCard);
        }
    });
}

// ----------------- Collect Form Values -----------------
function getFormValues() {
    const data = {};
    new FormData(formPage1).forEach((value, key) => data[key] = value);
    new FormData(formPage2).forEach((value, key) => data[key] = value);
    return data;
}

// ----------------- Submit Handler -----------------
formPage2.addEventListener('submit', async (e) => {
    e.preventDefault();
    const patientData = getFormValues();

    try {
        // Send JSON to backend
        const response = await fetch("http://127.0.0.1:8000/patients", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patientData)
        });

        const result = await response.json();
        console.log("✅ Backend response:", result);

        // Add locally (use backend response for correct structure)
        patients.push(result.patient);

        // Reset forms & modal
        formPage1.reset();
        formPage2.reset();
        formPage1.style.display = 'block';
        formPage2.style.display = 'none';
        addPatientModal.classList.add('hidden');

        // Switch to Patients tab
        tabs.forEach(t => t.classList.remove('active'));
        patientsTabBtn.classList.add('active');
        tabContents.forEach(tc =>
            tc.id === 'patientsTab'
                ? tc.classList.add('active')
                : tc.classList.remove('active')
        );

        renderPatients();
        renderChart();
        updateDashboardCounts();

    } catch (err) {
        console.error("❌ Error sending data:", err);
        alert("Failed to save patient.");
    }
});

// ----------------- Analytics -----------------
function getRiskCounts() {
    const counts = { High: 0, Medium: 0, Low: 0 };
    patients.forEach(p => {
        if (counts[p.risk] !== undefined) counts[p.risk]++;
    });
    return counts;
}

function updateDashboardCounts() {
    const totalPatients = patients.length;
    document.getElementById('totalPatientsCount').textContent = totalPatients;

    const totalAge = patients.reduce((sum, p) => sum + parseInt(p.age || 0), 0);
    const averageAge = totalPatients > 0 ? (totalAge / totalPatients).toFixed(1) : 0;
    document.getElementById('averageAgeCount').textContent = averageAge;

    document.getElementById('insightsCount').textContent = totalPatients * 2;
    document.getElementById('issuesCount').textContent = totalPatients > 0 ? "Updating..." : "0";
}

function renderChart() {
    const counts = getRiskCounts();
    analyticsContainer.innerHTML = '';
    ['High','Medium','Low'].forEach(risk => {
        const div = document.createElement('div');
        const bar = document.createElement('div');
        bar.classList.add('bar');
        bar.style.height = counts[risk] > 0 ? (counts[risk] * 20) + 'px' : '5px';
        bar.style.background = risk==='High'? '#dc2626' : risk==='Medium'? '#d97706':'#16a34a';
        div.appendChild(bar);
        const label = document.createElement('span');
        label.textContent = `${risk} (${counts[risk]})`;
        div.appendChild(label);
        analyticsContainer.appendChild(div);
    });
}

// ----------------- Initial Load -----------------
window.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch("http://127.0.0.1:8000/patients");
        const data = await response.json();
        patients = data.patients || [];

        renderPatients();
        updateDashboardCounts();
        renderChart();
    } catch (err) {
        console.warn("⚠ Could not load patients from backend:", err);
    }
});
