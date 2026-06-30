// ===================================================================================
// 🛠️ 3D DYNAMIC BOUNCING, COLLISION, & FADING ENGINE WITH MOUSE FOLLOWER
// ===================================================================================
const bgContainer = document.getElementById('bgObjectsContainer');
const totalObjects = 20; 
const activeObjects = [];

let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;

window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

for (let i = 0; i < totalObjects; i++) {
    const element = document.createElement('div');
    element.className = 'obj';
    bgContainer.appendChild(element);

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

executePhysicsEngine();


// ===================================================================================
// 🔐 LOGIN FORM SUBMIT CODE (FIXED CRASH)
// ===================================================================================
document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();

    const usernameElement = document.getElementById('username');
    const passwordElement = document.getElementById('password');
    const fieldElement = document.getElementById('field');
    const roleElement = document.getElementById('role');

    if (!usernameElement || !passwordElement || !fieldElement || !roleElement) {
        console.error("Koi HTML element missing hai! Check karein.");
        alert("Frontend configuration error. Check console.");
        return;
    }

    const username = usernameElement.value;
    const password = passwordElement.value;
    const field = fieldElement.value;
    const role = roleElement.value;

    const payload = {
        email: username, 
        password: password,
        field: field,
        role: role
    };

    console.log("Sending Payload to Backend:", payload);

    fetch('http://127.0.0.1:8000/login_request', {  
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => {
                console.log("Validation Error Details:", err);
                throw new Error(err.detail ? JSON.stringify(err.detail) : "Validation Error");
            });
        }
        return response.json();
    })
    .then(data => {
        console.log('Success:', data);
        alert("Login/Registration Successful!");
    })
    .catch(error => {
        console.error('Fetch Error:', error);
        alert("Error: " + error.message);
    });
});