// ===================================================================================
// 🛠️ 3D DYNAMIC BOUNCING ENGINE WITH MOUSE FOLLOWER
// ===================================================================================
const bgContainer = document.getElementById('bgObjectsContainer');
const totalObjects = 20; 
const activeObjects = [];

let mouseX = window.innerWidth > 0 ? window.innerWidth / 2 : 500;
let mouseY = window.innerHeight > 0 ? window.innerHeight / 2 : 400;

window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

for (let i = 0; i < totalObjects; i++) {
    const element = document.createElement('div');
    element.className = 'obj';
    if (bgContainer) bgContainer.appendChild(element);

    const isFollower = (i === 0);
    const size = isFollower ? 40 : Math.random() * 100 + 60; 
    const radius = size / 2;

    const singleObj = {
        el: element,
        r: radius,
        size: size,
        x: isFollower ? mouseX : Math.random() * (window.innerWidth - size) + radius,
        y: isFollower ? mouseY : Math.random() * (window.innerHeight - size) + radius,
        vx: isFollower ? 0 : (Math.random() - 0.5) * 2.5,
        vy: isFollower ? 0 : (Math.random() - 0.5) * 2.5,
        isFollower: isFollower, 
        fadeState: 'visible', 
        timer: isFollower ? 999999 : Math.random() * 400 + 300, 
        currentOpacity: 1
    };

    element.style.width = `${size}px`;
    element.style.height = `${size}px`;
    element.style.animationDelay = `${Math.random() * -12}s`; 
    element.style.animationDuration = `${Math.random() * 6 + 9}s`; 

    if (isFollower) {
        element.style.background = "rgba(56, 189, 248, 0.25)";
        element.style.borderColor = "rgba(56, 189, 248, 0.7)";
        element.style.boxShadow = "0 0 20px rgba(56, 189, 248, 0.4)";
    }

    activeObjects.push(singleObj);
}

function executePhysicsEngine() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    for (let i = 0; i < activeObjects.length; i++) {
        let obj = activeObjects[i];
        
        if (obj.isFollower) {
            obj.x = mouseX;
            obj.y = mouseY;
            continue; 
        }

        obj.x += obj.vx;
        obj.y += obj.vy;

        if (obj.x - obj.r < 0) { obj.x = obj.r; obj.vx *= -1; }
        else if (obj.x + obj.r > width) { obj.x = width - obj.r; obj.vx *= -1; }

        if (obj.y - obj.r < 0) { obj.y = obj.r; obj.vy *= -1; }
        else if (obj.y + obj.r > height) { obj.y = height - obj.r; obj.vy *= -1; }
    }

    for (let i = 0; i < activeObjects.length; i++) {
        for (let j = i + 1; j < activeObjects.length; j++) {
            let o1 = activeObjects[i];
            let o2 = activeObjects[j];

            if (o1.fadeState !== 'visible' || o2.fadeState !== 'visible') continue;

            let distanceX = o2.x - o1.x;
            let distanceY = o2.y - o1.y;
            let physicalDistance = Math.sqrt(distanceX * distanceX + distanceY * distanceY);
            let minimumAllowedDist = o1.r + o2.r;

            if (physicalDistance < minimumAllowedDist) {
                if (o1.isFollower || o2.isFollower) {
                    let follower = o1.isFollower ? o1 : o2;
                    let floatingObj = o1.isFollower ? o2 : o1;

                    let angle = Math.atan2(floatingObj.y - follower.y, floatingObj.x - follower.x);
                    let randomSpread = (Math.random() - 0.5) * 0.6; 
                    let finalAngle = angle + randomSpread;

                    let speed = 4; 
                    floatingObj.vx = Math.cos(finalAngle) * speed;
                    floatingObj.vy = Math.sin(finalAngle) * speed;

                    let overlap = minimumAllowedDist - physicalDistance;
                    floatingObj.x += Math.cos(angle) * overlap;
                    floatingObj.y += Math.sin(angle) * overlap;
                    continue;
                }

                let overlapCorrection = minimumAllowedDist - physicalDistance;
                let normalX = distanceX / physicalDistance;
                let normalY = distanceY / physicalDistance;

                o1.x -= normalX * overlapCorrection * 0.5;
                o1.y -= normalY * overlapCorrection * 0.5;
                o2.x += normalX * overlapCorrection * 0.5;
                o2.y += normalY * overlapCorrection * 0.5;

                let relativeVelocityX = o1.vx - o2.vx;
                let relativeVelocityY = o1.vy - o2.vy;
                let velocityAlongNormal = (relativeVelocityX * normalX + relativeVelocityY * normalY);

                if (velocityAlongNormal > 0) {
                    let impulseForce = 2 * velocityAlongNormal / 2;
                    o1.vx -= impulseForce * normalX;
                    o1.vy -= impulseForce * normalY;
                    o2.vx += impulseForce * normalX;
                    o2.vy += impulseForce * normalY;
                }
            }
        }
    }

    for (let i = 0; i < activeObjects.length; i++) {
        let obj = activeObjects[i];

        if (obj.fadeState === 'visible') {
            if (!obj.isFollower) obj.timer--;
            if (obj.timer <= 0) {
                obj.fadeState = 'fadingOut';
            }
        } else if (obj.fadeState === 'fadingOut') {
            obj.currentOpacity -= 0.006; 
            if (obj.currentOpacity <= 0) {
                obj.currentOpacity = 0;
                obj.x = Math.random() * (width - obj.size) + obj.r;
                obj.y = Math.random() * (height - obj.size) + obj.r;
                obj.vx = (Math.random() - 0.5) * 2.5;
                obj.vy = (Math.random() - 0.5) * 2.5;
                obj.fadeState = 'fadingIn';
            }
        } else if (obj.fadeState === 'fadingIn') {
            obj.currentOpacity += 0.006; 
            if (obj.currentOpacity >= 1) {
                obj.currentOpacity = 1;
                obj.fadeState = 'visible';
                obj.timer = Math.random() * 400 + 300; 
            }
        }

        obj.el.style.left = `${obj.x - obj.r}px`;
        obj.el.style.top = `${obj.y - obj.r}px`;
        obj.el.style.opacity = obj.currentOpacity; 
    }

    requestAnimationFrame(executePhysicsEngine);
}

if (bgContainer) {
    executePhysicsEngine();
}


// ===================================================================================
// 🔐 LOGIN FORM SUBMIT CODE (WITH AUTH TOKEN LOCAL STORAGE)
// ===================================================================================
const loginFormElement = document.getElementById('loginForm');
if (loginFormElement) {
    loginFormElement.addEventListener('submit', function(e) {
        e.preventDefault();

        const usernameElement = document.getElementById('username');
        const passwordElement = document.getElementById('password');
        const fieldElement = document.getElementById('field');
        const roleElement = document.getElementById('role');

        if (!usernameElement || !passwordElement || !fieldElement || !roleElement) {
            return;
        }

        const username = usernameElement.value.trim();
        const password = passwordElement.value;
        const role = roleElement.value; 
        
        let finalField = "diploma"; 
        try {
            const selectedText = fieldElement.options[fieldElement.selectedIndex].text.toLowerCase();
            if (selectedText.includes("b.tech") || selectedText.includes("btech")) {
                finalField = "b.tech";
            } else if (selectedText.includes("diploma")) {
                finalField = "diploma";
            } else {
                finalField = fieldElement.value.trim().toLowerCase();
            }
        } catch(err) {
            finalField = fieldElement.value.trim().toLowerCase();
        }

        if (finalField === "user" || finalField === "") {
            finalField = "b.tech"; 
        }

        const payload = {
            email: username, 
            password: password,
            field: finalField,
            role: role 
        };

        fetch('http://127.0.0.1:8000/auth/login', {  
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
        .then(response => {
            if (!response.ok) {
                return response.json().then(err => {
                    throw new Error(err.detail ? JSON.stringify(err.detail) : "Validation Error");
                });
            }
            return response.json();
        })
        .then(data => {
            if (data.access_token) {
                localStorage.setItem('token', data.access_token);
            } else if (data.token) {
                localStorage.setItem('token', data.token);
            }

            const hostOrigin = window.location.origin; 
            if (role === "admin" || role === "staff") {
                window.location.href = `${hostOrigin}/frontend_part/staff_dashboard.html`;
            } else {
                window.location.href = `${hostOrigin}/frontend_part/student_dashboard.html`;
            }
        })
        .catch(error => {
            alert("Error: " + error.message);
        });
    });
}


// ===================================================================================
// 🔄 PAGE-1 CONTROL INTERACTION & SHUFFLE STATE ENGINE (UPDATED CONTROLS)
// ===================================================================================
const shuffleButton = document.getElementById('shuffleBtn');
const pushDataButton = document.getElementById('pushDataBtn');
const capacityElement = document.getElementById('classCapacity');
const absentInputElement = document.getElementById('absentStudents');
const shuffleText = document.getElementById('shuffleText');
const shuffleIcon = document.getElementById('shuffleIcon');

// ⭐ SMART AUTO-DETECTION: Finds your dynamic input node even if the ID is slightly mismatched
function getDynamicClassroomInput() {
    return document.getElementById('classNumber') || 
           document.getElementById('className') || 
           document.getElementById('class_number') || 
           document.getElementById('class_name') ||
           document.querySelector('input[placeholder*="class" i]') || 
           document.querySelector('input[id*="class" i]');
}

if (shuffleButton) {
    shuffleButton.disabled = true;
}

function resetFormButtons() {
    if (pushDataButton) {
        pushDataButton.disabled = false;
        pushDataButton.innerHTML = `<span>💥</span> Push Data`;
    }
    if (shuffleButton) {
        shuffleButton.disabled = true; 
        if (shuffleText) shuffleText.innerText = "Shuffle & Generate Seating";
        if (shuffleIcon) shuffleIcon.innerText = "🔄";
    }
}

if (capacityElement) {
    capacityElement.addEventListener('change', resetFormButtons);
}
if (absentInputElement) {
    absentInputElement.addEventListener('input', resetFormButtons);
}

// Attach listener to dynamic node once found
const liveInputNode = getDynamicClassroomInput();
if (liveInputNode) {
    liveInputNode.addEventListener('input', resetFormButtons);
}

if (shuffleButton) {
    shuffleButton.addEventListener('click', function() {
        if (!capacityElement || !capacityElement.value) {
            alert("Please select Class Capacity first!");
            return;
        }

        const classInput = getDynamicClassroomInput();
        if (!classInput || !classInput.value.trim()) {
            alert("Please enter a Class Name/Number first!");
            return;
        }

        const totalCapacity = parseInt(capacityElement.value);
        const rawAbsentText = absentInputElement ? absentInputElement.value.trim() : "";
        const targetClassNumber = classInput.value.trim(); 
        
        let absentRollNumbers = [];
        if (rawAbsentText !== "") {
            absentRollNumbers = rawAbsentText.split(',')
                .map(num => parseInt(num.trim()))
                .filter(num => !isNaN(num) && num > 0 && num <= totalCapacity);
        }

        const shufflePayload = {
            class_capacity: totalCapacity,
            absent_students: absentRollNumbers,
            class_number: targetClassNumber 
        };

        shuffleButton.disabled = true;
        if (shuffleText) shuffleText.innerText = "Seating Generated ✅";
        if (shuffleIcon) shuffleIcon.innerText = "🎉";

        const authToken = localStorage.getItem('token');

        fetch('http://127.0.0.1:8000/auth/generate_student_array', {  
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': authToken ? `Bearer ${authToken}` : ''
            },
            body: JSON.stringify(shufflePayload)
        })
        .then(response => {
            if (!response.ok) {
                shuffleButton.disabled = false;
                if (shuffleText) shuffleText.innerText = "Shuffle & Generate Seating";
                if (shuffleIcon) shuffleIcon.innerText = "🔄";
                throw new Error("Failed to generate student layout array.");
            }
            return response.json();
        })
        .then(data => {
            renderClassroomGrid(totalCapacity, data.present_students_array);
        })
        .catch(error => {
            alert("Error handling seating config: " + error.message);
        });
    });
}


// ===================================================================================
// 📐 AUTOMATIC BENCH & CLASSROOM GRID GENERATION ENGINE
// ===================================================================================
function renderClassroomGrid(capacity, shuffledStudents) {
    const emptyStateMessage = document.getElementById('emptyStateMessage');
    const activeGridContent = document.getElementById('activeGridContent');
    const gridContainer = document.getElementById('classroomGrid');
    const sectionBox = document.getElementById('seatingArrangementSection');
    
    if (!gridContainer || !activeGridContent || !emptyStateMessage) return;

    const totalBenches = Math.ceil(capacity / 2); 
    const benchesPerColumn = Math.ceil(totalBenches / 3); 

    document.getElementById('statBenches').innerText = totalBenches;
    document.getElementById('statPerColumn').innerText = benchesPerColumn;

    emptyStateMessage.classList.add('hidden');
    activeGridContent.classList.remove('hidden');
    
    if(sectionBox) {
        sectionBox.style.border = "1px solid rgba(255, 255, 255, 0.15)";
        sectionBox.style.background = "var(--card-bg)";
    }

    gridContainer.innerHTML = '';
    let studentIndex = 0;

    for (let col = 0; col < 3; col++) {
        const columnDiv = document.createElement('div');
        columnDiv.className = 'classroom-column';

        for (let b = 0; b < benchesPerColumn; b++) {
            const benchDiv = document.createElement('div');
            benchDiv.className = 'bench';

            for (let seat = 0; seat < 2; seat++) {
                const seatDiv = document.createElement('div');
                seatDiv.className = 'seat';

                if (studentIndex < shuffledStudents.length) {
                    seatDiv.innerText = `Roll No: ${shuffledStudents[studentIndex]}`;
                    studentIndex++;
                } else {
                    seatDiv.innerText = "Empty";
                    seatDiv.style.opacity = "0.4"; 
                }
                benchDiv.appendChild(seatDiv);
            }
            columnDiv.appendChild(benchDiv);
        }
        gridContainer.appendChild(columnDiv);
    }
}


// ===================================================================================
// 🔄 INTERACTION ENGINE: VIEW CONTAINERS TOGGLING
// ===================================================================================
const signInContainer = document.getElementById('signInContainer');
const signUpContainer = document.getElementById('signUpContainer');
const showSignUp = document.getElementById('showSignUp');
const showSignIn = document.getElementById('showSignIn');

if (showSignUp && signInContainer && signUpContainer) {
    showSignUp.addEventListener('click', () => {
        signInContainer.classList.add('hidden');
        signUpContainer.classList.remove('hidden');
    });
}

if (showSignIn && signInContainer && signUpContainer) {
    showSignIn.addEventListener('click', () => {
        signUpContainer.classList.add('hidden');
        signInContainer.classList.remove('hidden');
    });
}


// ===================================================================================
// 💥 PAGE-1 PUSH DATA TO DATABASE (FIXED VALIDATION FOR CLASS_NUMBER)
// ===================================================================================
if (pushDataButton) {
    pushDataButton.addEventListener('click', function() {
        if (!capacityElement || !capacityElement.value) {
            alert("Please select Class Capacity first!");
            return;
        }

        const classInput = getDynamicClassroomInput();
        if (!classInput || !classInput.value.trim()) {
            alert("Please enter a Class Name/Number first!");
            return;
        }

        const totalCapacity = parseInt(capacityElement.value);
        const rawAbsentText = absentInputElement ? absentInputElement.value.trim() : "";
        const targetClassNumber = classInput.value.trim(); 

        let absentRollNumbers = [];
        if (rawAbsentText !== "") {
            absentRollNumbers = rawAbsentText.split(',')
                .map(num => parseInt(num.trim()))
                .filter(num => !isNaN(num) && num > 0 && num <= totalCapacity);
        }

        const capacityPayload = {
            class_capacity: totalCapacity,
            absent_students: absentRollNumbers,
            class_number: targetClassNumber  
        };

        const authToken = localStorage.getItem('token');
        if (!authToken) {
            alert("Session expired or Not Authenticated! Kripya dobara login karein.");
            return;
        }

        pushDataButton.disabled = true;
        pushDataButton.innerHTML = `<span>⏳</span> Pushing...`;

        fetch('http://127.0.0.1:8000/auth/Get_capacity', {  
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}` 
            },
            body: JSON.stringify(capacityPayload)
        })
        .then(response => {
            if (!response.ok) {
                return response.json().then(err => {
                    throw new Error(err.detail ? JSON.stringify(err.detail) : "Validation Error");
                });
            }
            return response.json();
        })
        .then(data => {
            localStorage.setItem('active_class_name', targetClassNumber);

            alert("Data entered into database successfully! 🎉");
            pushDataButton.innerHTML = `<span>✅</span> Data Pushed ✅`;
            if (shuffleButton) {
                shuffleButton.disabled = false;
            }
        })
        .catch(error => {
            resetFormButtons();
            alert("Error saving capacity data: " + error.message);
        });
    });
}


// ===================================================================================
// 🎓 STUDENT LIVE LAYOUT MONITOR ENGINE (FETCH LAYOUT FOR STUDENT DASHBOARD)
// ===================================================================================
document.addEventListener("DOMContentLoaded", () => {
    const isStudentDashboard = document.querySelector(".layout-view-only");
    
    if (isStudentDashboard) {
        const authToken = localStorage.getItem('token');
        const activeClassName = localStorage.getItem('active_class_name') || "1";
        
        fetch('http://127.0.0.1:8000/auth/generate_student_array', { 
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': authToken ? `Bearer ${authToken}` : ''
            },
            body: JSON.stringify({ class_capacity: 60, absent_students: [], class_number: activeClassName }) 
        })
        .then(response => {
            if (!response.ok) throw new Error("Database dynamic sync layout missing.");
            return response.json();
        })
        .then(data => {
            const totalFetchedCapacity = data.class_capacity || 60;
            renderClassroomGrid(totalFetchedCapacity, data.present_students_array);
        })
        .catch(error => {
            console.error("Live configuration sync error: " + error.message);
            const fallbackLayout = Array.from({length: 45}, (_, index) => index + 1);
            renderClassroomGrid(60, fallbackLayout);
        });
    }
});