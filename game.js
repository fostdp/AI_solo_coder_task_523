class Drone {
    constructor(id, startX, startY, color) {
        this.id = id;
        this.x = startX;
        this.y = startY;
        this.startX = startX;
        this.startY = startY;
        this.angle = 0;
        this.color = color;
        this.waypoints = [];
        this.currentWaypointIndex = 0;
        this.battery = 100;
        this.maxBattery = 100;
        this.batteryConsumptionRate = 0.05;
        this.isFlying = false;
        this.targetDetected = false;
        this.assignedTask = null;
        this.windOffset = { x: 0, y: 0 };
        this.cameraFeed = null;
    }

    reset() {
        this.x = this.startX;
        this.y = this.startY;
        this.angle = 0;
        this.waypoints = [];
        this.currentWaypointIndex = 0;
        this.battery = this.maxBattery;
        this.isFlying = false;
        this.targetDetected = false;
        this.assignedTask = null;
        this.windOffset = { x: 0, y: 0 };
    }

    consumeBattery(speed = 1) {
        this.battery -= this.batteryConsumptionRate * speed;
        if (this.battery < 0) this.battery = 0;
        return this.battery;
    }

    applyWind(wind) {
        this.windOffset.x += wind.x * 0.1;
        this.windOffset.y += wind.y * 0.1;
        this.windOffset.x *= 0.95;
        this.windOffset.y *= 0.95;
    }

    getBatteryStatus() {
        if (this.battery > 60) return 'good';
        if (this.battery > 30) return 'medium';
        return 'low';
    }
}

class WindSimulation {
    constructor() {
        this.wind = { x: 0, y: 0 };
        this.targetWind = { x: 0, y: 0 };
        this.windStrength = 0;
        this.windDirection = 0;
        this.isActive = true;
    }

    update() {
        if (!this.isActive) return;

        if (Math.random() < 0.02) {
            this.windDirection = Math.random() * Math.PI * 2;
            this.windStrength = Math.random() * 3;
            this.targetWind = {
                x: Math.cos(this.windDirection) * this.windStrength,
                y: Math.sin(this.windDirection) * this.windStrength
            };
        }

        this.wind.x += (this.targetWind.x - this.wind.x) * 0.05;
        this.wind.y += (this.targetWind.y - this.wind.y) * 0.05;
    }

    getWindInfo() {
        const speed = Math.sqrt(this.wind.x ** 2 + this.wind.y ** 2);
        const direction = Math.atan2(this.wind.y, this.wind.x) * 180 / Math.PI;
        return { speed: speed.toFixed(1), direction: Math.round(direction), vector: this.wind };
    }
}

class TargetRecognition {
    constructor() {
        this.targets = [];
        this.recognitionRange = 50;
        this.isActive = true;
    }

    generateTargets(count = 5) {
        this.targets = [];
        for (let i = 0; i < count; i++) {
            this.targets.push({
                id: i,
                x: 100 + Math.random() * 600,
                y: 100 + Math.random() * 400,
                type: ['人员', '车辆', '物资', '建筑', '危险源'][Math.floor(Math.random() * 5)],
                detected: false,
                confidence: 0
            });
        }
    }

    detectTargets(drone) {
        if (!this.isActive) return [];
        
        const detected = [];
        for (const target of this.targets) {
            if (target.detected) continue;
            
            const dist = Math.sqrt((drone.x - target.x) ** 2 + (drone.y - target.y) ** 2);
            if (dist < this.recognitionRange) {
                target.detected = true;
                target.confidence = Math.min(100, 70 + Math.random() * 30);
                target.detectedBy = drone.id;
                detected.push(target);
            }
        }
        return detected;
    }
}

class CameraFeed {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.isActive = true;
        this.noiseLevel = 0.05;
        this.signalStrength = 100;
    }

    updateSignal(distance) {
        this.signalStrength = Math.max(20, 100 - distance * 0.1);
        this.noiseLevel = 0.05 + (100 - this.signalStrength) * 0.002;
    }

    renderView(drone, gameMap) {
        if (!this.isActive) return;

        const viewWidth = this.canvas.width;
        const viewHeight = this.canvas.height;
        
        this.ctx.fillStyle = '#1a1a2e';
        this.ctx.fillRect(0, 0, viewWidth, viewHeight);

        const scale = 0.5;
        const offsetX = viewWidth / 2 - drone.x * scale;
        const offsetY = viewHeight / 2 - drone.y * scale;

        this.ctx.save();
        this.ctx.translate(offsetX, offsetY);
        this.ctx.scale(scale, scale);

        for (const obs of gameMap.obstacles) {
            this.ctx.fillStyle = '#333';
            this.ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        }

        for (const zone of gameMap.noFlyZones) {
            this.ctx.beginPath();
            this.ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
            this.ctx.fillStyle = 'rgba(255, 193, 7, 0.3)';
            this.ctx.fill();
        }

        for (const target of gameMap.targets) {
            const color = target.detected ? '#4caf50' : '#ff9800';
            this.ctx.beginPath();
            this.ctx.arc(target.x, target.y, 15, 0, Math.PI * 2);
            this.ctx.fillStyle = color;
            this.ctx.fill();
            
            if (target.detected) {
                this.ctx.strokeStyle = '#4caf50';
                this.ctx.lineWidth = 2;
                this.ctx.beginPath();
                this.ctx.moveTo(target.x - 20, target.y);
                this.ctx.lineTo(target.x + 20, target.y);
                this.ctx.moveTo(target.x, target.y - 20);
                this.ctx.lineTo(target.x, target.y + 20);
                this.ctx.stroke();
            }
        }

        this.ctx.beginPath();
        this.ctx.arc(drone.x, drone.y, 10, 0, Math.PI * 2);
        this.ctx.fillStyle = drone.color;
        this.ctx.fill();

        this.ctx.restore();

        if (this.noiseLevel > 0) {
            this.ctx.fillStyle = 'rgba(255, 255, 255, ' + this.noiseLevel * 0.5 + ')';
            for (let i = 0; i < 100; i++) {
                const x = Math.random() * viewWidth;
                const y = Math.random() * viewHeight;
                this.ctx.fillRect(x, y, 2, 2);
            }
        }

        this.ctx.strokeStyle = '#00ff00';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(10, 10, viewWidth - 20, viewHeight - 20);
        
        const centerX = viewWidth / 2;
        const centerY = viewHeight / 2;
        this.ctx.beginPath();
        this.ctx.moveTo(centerX - 20, centerY);
        this.ctx.lineTo(centerX + 20, centerY);
        this.ctx.moveTo(centerX, centerY - 20);
        this.ctx.lineTo(centerX, centerY + 20);
        this.ctx.stroke();
    }
}

class TaskAllocator {
    constructor() {
        this.tasks = [];
        this.completedTasks = [];
        this.conflicts = [];
    }

    generateTasks(count = 3) {
        this.tasks = [];
        const taskTypes = ['区域侦察', '目标搜索', '物资投送', '信号中继', '灾情评估'];
        
        for (let i = 0; i < count; i++) {
            this.tasks.push({
                id: i,
                type: taskTypes[Math.floor(Math.random() * taskTypes.length)],
                targetX: 150 + Math.random() * 500,
                targetY: 150 + Math.random() * 300,
                priority: Math.floor(Math.random() * 3) + 1,
                assignedTo: null,
                completed: false,
                reward: 100 + Math.floor(Math.random() * 200)
            });
        }
    }

    allocateTasks(drones) {
        const availableDrones = drones.filter(d => !d.assignedTask);
        const unassignedTasks = this.tasks.filter(t => !t.assignedTo && !t.completed);
        
        unassignedTasks.sort((a, b) => b.priority - a.priority);
        
        for (const task of unassignedTasks) {
            if (availableDrones.length === 0) break;
            
            let bestDrone = null;
            let bestDist = Infinity;
            
            for (const drone of availableDrones) {
                const dist = Math.sqrt(
                    (drone.x - task.targetX) ** 2 + 
                    (drone.y - task.targetY) ** 2
                );
                if (dist < bestDist) {
                    bestDist = dist;
                    bestDrone = drone;
                }
            }
            
            if (bestDrone) {
                task.assignedTo = bestDrone.id;
                bestDrone.assignedTask = task;
                bestDrone.waypoints = [{ x: task.targetX, y: task.targetY }];
                const idx = availableDrones.indexOf(bestDrone);
                availableDrones.splice(idx, 1);
            }
        }
    }

    detectConflicts(drones, lookAheadSteps = 10) {
        this.conflicts = [];
        
        for (let i = 0; i < drones.length; i++) {
            for (let j = i + 1; j < drones.length; j++) {
                const d1 = drones[i];
                const d2 = drones[j];
                
                if (!d1.isFlying || !d2.isFlying) continue;
                
                const futurePos1 = this.predictFuturePosition(d1, lookAheadSteps);
                const futurePos2 = this.predictFuturePosition(d2, lookAheadSteps);
                
                const minDist = this.findMinDistance(futurePos1, futurePos2);
                
                if (minDist < 40) {
                    this.conflicts.push({
                        drones: [i, j],
                        distance: minDist,
                        severity: minDist < 25 ? 'high' : 'medium'
                    });
                }
            }
        }
        
        return this.conflicts;
    }

    predictFuturePosition(drone, steps) {
        const positions = [{ x: drone.x, y: drone.y }];
        let currentX = drone.x;
        let currentY = drone.y;
        
        const waypoints = [...drone.waypoints.slice(drone.currentWaypointIndex)];
        let wpIndex = 0;
        
        for (let i = 0; i < steps; i++) {
            const target = waypoints[wpIndex] || (waypoints.length === 0 ? { x: drone.x, y: drone.y } : null);
            if (!target) break;
            
            const dx = target.x - currentX;
            const dy = target.y - currentY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < 5) {
                wpIndex++;
                if (wpIndex >= waypoints.length) break;
                continue;
            }
            
            currentX += (dx / dist) * 2.5;
            currentY += (dy / dist) * 2.5;
            positions.push({ x: currentX, y: currentY });
        }
        
        return positions;
    }

    findMinDistance(path1, path2) {
        let minDist = Infinity;
        const maxStep = Math.max(path1.length, path2.length);
        
        for (let i = 0; i < maxStep; i++) {
            const p1 = path1[Math.min(i, path1.length - 1)];
            const p2 = path2[Math.min(i, path2.length - 1)];
            const dist = Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
            minDist = Math.min(minDist, dist);
        }
        
        return minDist;
    }

    resolveConflict(drones, conflict) {
        const [idx1, idx2] = conflict.drones;
        const d1 = drones[idx1];
        const d2 = drones[idx2];
        
        if (d1.assignedTask && d2.assignedTask) {
            if (d1.assignedTask.priority >= d2.assignedTask.priority) {
                this.droneWaitAndAvoid(d2, d1);
            } else {
                this.droneWaitAndAvoid(d1, d2);
            }
        } else {
            this.droneWaitAndAvoid(d2, d1);
        }
    }

    droneWaitAndAvoid(waitingDrone, priorityDrone) {
        const waitDist = 60;
        const dx = priorityDrone.x - waitingDrone.x;
        const dy = priorityDrone.y - waitingDrone.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < waitDist && dist > 0) {
            const avoidX = waitingDrone.x - (dx / dist) * 30;
            const avoidY = waitingDrone.y - (dy / dist) * 30;
            
            waitingDrone.tempTarget = { x: avoidX, y: avoidY };
            return true;
        }
        return false;
    }

    checkTaskCompletion(drone) {
        if (!drone.assignedTask) return null;
        
        const task = drone.assignedTask;
        const dist = Math.sqrt(
            (drone.x - task.targetX) ** 2 + 
            (drone.y - task.targetY) ** 2
        );
        
        if (dist < 30) {
            task.completed = true;
            drone.assignedTask = null;
            this.completedTasks.push(task);
            return task;
        }
        return null;
    }
}

class DroneGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gameState = 'planning';
        this.selectedDrone = 0;
        
        this.obstacles = [];
        this.noFlyZones = [];
        this.startPoint = { x: 50, y: 50 };
        this.endPoint = { x: 750, y: 550 };
        
        this.drones = [];
        this.windSim = new WindSimulation();
        this.targetRec = new TargetRecognition();
        this.taskAllocator = new TaskAllocator();
        this.cameraFeed = null;
        
        this.timer = 0;
        this.score = 0;
        this.detectedTargets = [];
        
        this.init();
    }

    init() {
        this.initCameraFeed();
        this.generateObstacles();
        this.generateNoFlyZones();
        this.createDrones();
        this.targetRec.generateTargets(5);
        this.taskAllocator.generateTasks(4);
        this.bindEvents();
        this.render();
        this.loadLeaderboard();
        this.updateUI();
    }

    initCameraFeed() {
        const cameraCanvas = document.getElementById('cameraFeed');
        if (cameraCanvas) {
            this.cameraFeed = new CameraFeed(cameraCanvas);
        }
    }

    createDrones() {
        const colors = ['#9c27b0', '#2196f3', '#4caf50', '#ff9800'];
        const startPositions = [
            { x: 50, y: 50 },
            { x: 50, y: 120 },
            { x: 120, y: 50 },
            { x: 120, y: 120 }
        ];
        
        for (let i = 0; i < 3; i++) {
            this.drones.push(new Drone(
                i,
                startPositions[i].x,
                startPositions[i].y,
                colors[i]
            ));
        }
    }

    generateObstacles() {
        const obstaclePositions = [
            { x: 200, y: 150, width: 60, height: 60 },
            { x: 400, y: 300, width: 80, height: 80 },
            { x: 600, y: 200, width: 50, height: 50 },
            { x: 300, y: 450, width: 70, height: 70 },
            { x: 550, y: 400, width: 55, height: 55 },
            { x: 150, y: 350, width: 45, height: 45 }
        ];
        this.obstacles = obstaclePositions;
    }

    generateNoFlyZones() {
        const noFlyPositions = [
            { x: 100, y: 200, radius: 60 },
            { x: 500, y: 100, radius: 70 },
            { x: 650, y: 450, radius: 55 },
            { x: 350, y: 250, radius: 50 }
        ];
        this.noFlyZones = noFlyPositions;
    }

    bindEvents() {
        this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
        document.getElementById('startBtn').addEventListener('click', () => this.startFlight());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetGame());
        document.getElementById('clearWaypointsBtn').addEventListener('click', () => this.clearWaypoints());
        document.getElementById('allocateTasksBtn').addEventListener('click', () => this.allocateTasks());
        document.getElementById('closeModalBtn').addEventListener('click', () => this.closeModal());
        
        document.querySelectorAll('.drone-selector').forEach((btn, idx) => {
            btn.addEventListener('click', () => this.selectDrone(idx));
        });
    }

    selectDrone(idx) {
        if (idx >= 0 && idx < this.drones.length) {
            this.selectedDrone = idx;
            this.updateDroneSelector();
            this.updateUI();
        }
    }

    updateDroneSelector() {
        document.querySelectorAll('.drone-selector').forEach((btn, idx) => {
            if (idx === this.selectedDrone) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    handleCanvasClick(e) {
        if (this.gameState !== 'planning') return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        if (this.isValidWaypoint(x, y)) {
            const drone = this.drones[this.selectedDrone];
            drone.waypoints.push({ x, y });
            this.updateUI();
            this.render();
        }
    }

    isValidWaypoint(x, y) {
        for (const obs of this.obstacles) {
            if (x >= obs.x && x <= obs.x + obs.width &&
                y >= obs.y && y <= obs.y + obs.height) {
                return false;
            }
        }
        
        for (const zone of this.noFlyZones) {
            const dist = Math.sqrt((x - zone.x) ** 2 + (y - zone.y) ** 2);
            if (dist < zone.radius) {
                return false;
            }
        }
        
        return true;
    }

    clearWaypoints() {
        if (this.gameState !== 'planning') return;
        const drone = this.drones[this.selectedDrone];
        drone.waypoints = [];
        this.updateUI();
        this.render();
    }

    allocateTasks() {
        this.taskAllocator.allocateTasks(this.drones);
        this.updateUI();
        this.render();
    }

    startFlight() {
        if (this.gameState !== 'planning') return;
        
        const hasWaypoints = this.drones.some(d => d.waypoints.length > 0);
        if (!hasWaypoints) {
            alert('请至少为一架无人机设置航点或分配任务！');
            return;
        }
        
        this.gameState = 'flying';
        this.drones.forEach(d => d.isFlying = true);
        this.timer = 0;
        
        this.timerInterval = setInterval(() => {
            this.timer += 0.01;
            this.updateUI();
        }, 10);
        
        this.animate();
    }

    animate() {
        this.windSim.update();
        
        const conflicts = this.taskAllocator.detectConflicts(this.drones, 8);
        for (const conflict of conflicts) {
            this.taskAllocator.resolveConflict(this.drones, conflict);
        }
        
        let allDone = true;
        let anyFailed = false;
        const windSpeed = parseFloat(this.windSim.getWindInfo().speed);
        
        for (const drone of this.drones) {
            if (!drone.isFlying) continue;
            
            drone.consumeBattery(0.02 + windSpeed * 0.01);
            
            const targetWaypoint = drone.waypoints[drone.currentWaypointIndex];
            
            if (!targetWaypoint) {
                const distToEnd = Math.sqrt(
                    (drone.x - this.endPoint.x) ** 2 + 
                    (drone.y - this.endPoint.y) ** 2
                );
                
                if (distToEnd < 30) {
                    drone.isFlying = false;
                    continue;
                }
            }
            
            allDone = false;
            
            let target = targetWaypoint || this.endPoint;
            if (drone.tempTarget) {
                target = drone.tempTarget;
            }
            
            const dx = target.x - drone.x;
            const dy = target.y - drone.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < 5) {
                if (drone.tempTarget) {
                    drone.tempTarget = null;
                } else if (targetWaypoint) {
                    drone.currentWaypointIndex++;
                }
            } else {
                drone.angle = Math.atan2(dy, dx);
                const baseSpeed = drone.tempTarget ? 1.5 : 2.5;
                
                let targetVx = (dx / dist) * baseSpeed;
                let targetVy = (dy / dist) * baseSpeed;
                
                drone.applyWind(this.windSim.wind);
                targetVx += drone.windOffset.x;
                targetVy += drone.windOffset.y;
                
                const newX = drone.x + targetVx;
                const newY = drone.y + targetVy;
                
                let willCollide = this.checkPathCollision(drone.x, drone.y, newX, newY, 3);
                
                if (!willCollide) {
                    for (const other of this.drones) {
                        if (other.id === drone.id || !other.isFlying) continue;
                        const futureDist = Math.sqrt((newX - other.x) ** 2 + (newY - other.y) ** 2);
                        if (futureDist < 30) {
                            willCollide = true;
                            break;
                        }
                    }
                }
                
                if (willCollide) {
                    const avoidAngle = Math.atan2(dy, dx) + Math.PI / 2;
                    const avoidX = drone.x + Math.cos(avoidAngle) * baseSpeed;
                    const avoidY = drone.y + Math.sin(avoidAngle) * baseSpeed;
                    
                    let canAvoid = !this.checkPathCollision(drone.x, drone.y, avoidX, avoidY, 2);
                    if (canAvoid) {
                        for (const other of this.drones) {
                            if (other.id === drone.id || !other.isFlying) continue;
                            const futureDist = Math.sqrt((avoidX - other.x) ** 2 + (avoidY - other.y) ** 2);
                            if (futureDist < 30) {
                                canAvoid = false;
                                break;
                            }
                        }
                    }
                    
                    if (canAvoid) {
                        drone.x = avoidX;
                        drone.y = avoidY;
                    } else {
                        const avoidAngle2 = Math.atan2(dy, dx) - Math.PI / 2;
                        const avoidX2 = drone.x + Math.cos(avoidAngle2) * baseSpeed;
                        const avoidY2 = drone.y + Math.sin(avoidAngle2) * baseSpeed;
                        
                        let canAvoid2 = !this.checkPathCollision(drone.x, drone.y, avoidX2, avoidY2, 2);
                        if (canAvoid2) {
                            for (const other of this.drones) {
                                if (other.id === drone.id || !other.isFlying) continue;
                                const futureDist = Math.sqrt((avoidX2 - other.x) ** 2 + (avoidY2 - other.y) ** 2);
                                if (futureDist < 30) {
                                    canAvoid2 = false;
                                    break;
                                }
                            }
                        }
                        
                        if (canAvoid2) {
                            drone.x = avoidX2;
                            drone.y = avoidY2;
                        }
                    }
                } else {
                    drone.x = newX;
                    drone.y = newY;
                }
                
                drone.consumeBattery(0.03 + windSpeed * 0.02);
            }
            
            if (this.checkCollision(drone) || this.checkDroneCollision(drone) || drone.battery <= 0) {
                drone.isFlying = false;
                anyFailed = true;
                continue;
            }
            
            const detected = this.targetRec.detectTargets(drone);
            if (detected.length > 0) {
                this.detectedTargets.push(...detected);
                this.score += detected.length * 50;
            }
            
            const completedTask = this.taskAllocator.checkTaskCompletion(drone);
            if (completedTask) {
                this.score += completedTask.reward;
            }
        }
        
        if (this.cameraFeed && this.drones[this.selectedDrone]) {
            const d = this.drones[this.selectedDrone];
            const dist = Math.sqrt((d.x - d.startX) ** 2 + (d.y - d.startY) ** 2);
            this.cameraFeed.updateSignal(dist);
            this.cameraFeed.renderView(d, {
                obstacles: this.obstacles,
                noFlyZones: this.noFlyZones,
                targets: this.targetRec.targets
            });
        }
        
        this.updateUI();
        this.render();
        
        if (anyFailed || !this.drones.some(d => d.isFlying && d.battery > 0)) {
            setTimeout(() => this.completeGame(!anyFailed && allDone), 500);
            return;
        }
        
        this.animationId = requestAnimationFrame(() => this.animate());
    }

    checkCollision(drone) {
        for (const obs of this.obstacles) {
            if (drone.x >= obs.x && drone.x <= obs.x + obs.width &&
                drone.y >= obs.y && drone.y <= obs.y + obs.height) {
                return true;
            }
        }
        
        for (const zone of this.noFlyZones) {
            const dist = Math.sqrt(
                (drone.x - zone.x) ** 2 + 
                (drone.y - zone.y) ** 2
            );
            if (dist < zone.radius) {
                return true;
            }
        }
        
        return false;
    }

    checkPathCollision(startX, startY, endX, endY, steps = 5) {
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = startX + (endX - startX) * t;
            const y = startY + (endY - startY) * t;
            
            for (const obs of this.obstacles) {
                if (x >= obs.x && x <= obs.x + obs.width &&
                    y >= obs.y && y <= obs.y + obs.height) {
                    return true;
                }
            }
            
            for (const zone of this.noFlyZones) {
                const dist = Math.sqrt((x - zone.x) ** 2 + (y - zone.y) ** 2);
                if (dist < zone.radius) {
                    return true;
                }
            }
        }
        return false;
    }

    checkDroneCollision(drone) {
        for (const other of this.drones) {
            if (other.id === drone.id || !other.isFlying) continue;
            
            const dist = Math.sqrt(
                (drone.x - other.x) ** 2 + 
                (drone.y - other.y) ** 2
            );
            
            if (dist < 25) {
                return true;
            }
        }
        return false;
    }

    calculateScore() {
        const baseScore = 1000;
        const timePenalty = Math.floor(this.timer * 5);
        const targetBonus = this.detectedTargets.length * 50;
        const taskBonus = this.taskAllocator.completedTasks.length * 100;
        const batteryBonus = Math.floor(this.drones.reduce((sum, d) => sum + d.battery, 0) / this.drones.length);
        
        return Math.max(0, baseScore - timePenalty + targetBonus + taskBonus + batteryBonus);
    }

    async completeGame(success) {
        cancelAnimationFrame(this.animationId);
        clearInterval(this.timerInterval);
        
        this.gameState = success ? 'completed' : 'failed';
        this.score = this.calculateScore();
        
        const modal = document.getElementById('resultModal');
        const title = document.getElementById('resultTitle');
        const msg = document.getElementById('resultMessage');
        const resultTime = document.getElementById('resultTime');
        const resultScore = document.getElementById('resultScore');
        const resultDetails = document.getElementById('resultDetails');
        
        title.textContent = success ? '🎉 任务完成!' : '💥 任务失败!';
        msg.textContent = success ? '恭喜你成功完成搜索任务！' : '无人机坠毁或电量耗尽！';
        resultTime.textContent = this.timer.toFixed(2) + 's';
        resultScore.textContent = this.score;
        
        resultDetails.innerHTML = `
            <p>识别目标: ${this.detectedTargets.length}/${this.targetRec.targets.length}</p>
            <p>完成任务: ${this.taskAllocator.completedTasks.length}/${this.taskAllocator.tasks.length}</p>
            <p>平均剩余电量: ${Math.floor(this.drones.reduce((sum, d) => sum + d.battery, 0) / this.drones.length)}%</p>
        `;
        
        modal.classList.remove('hidden');
        
        if (success) {
            await this.saveScore();
            await this.loadLeaderboard();
        }
        
        this.updateUI();
    }

    closeModal() {
        document.getElementById('resultModal').classList.add('hidden');
    }

    resetGame() {
        cancelAnimationFrame(this.animationId);
        clearInterval(this.timerInterval);
        
        this.gameState = 'planning';
        this.timer = 0;
        this.score = 0;
        this.detectedTargets = [];
        
        this.drones.forEach(d => d.reset());
        this.targetRec.generateTargets(5);
        this.taskAllocator.generateTasks(4);
        
        this.updateUI();
        this.render();
    }

    updateUI() {
        document.getElementById('timer').textContent = this.timer.toFixed(2) + 's';
        document.getElementById('score').textContent = this.score;
        
        const drone = this.drones[this.selectedDrone];
        if (drone) {
            document.getElementById('waypointCount').textContent = drone.waypoints.length;
            
            const batteryBar = document.getElementById('batteryBar');
            if (batteryBar) {
                batteryBar.style.width = drone.battery + '%';
                batteryBar.className = 'battery-bar ' + drone.getBatteryStatus();
            }
            
            const batteryText = document.getElementById('batteryText');
            if (batteryText) {
                batteryText.textContent = Math.floor(drone.battery) + '%';
            }
        }
        
        const wind = this.windSim.getWindInfo();
        const windSpeedEl = document.getElementById('windSpeed');
        const windDirEl = document.getElementById('windDir');
        if (windSpeedEl) windSpeedEl.textContent = wind.speed + ' m/s';
        if (windDirEl) windDirEl.textContent = wind.direction + '°';
        
        this.updateGameStatus();
        this.updateTaskList();
    }

    updateGameStatus() {
        const statusEl = document.getElementById('gameStatus');
        statusEl.className = 'status-badge ' + this.gameState;
        
        const statusText = {
            'planning': '规划中',
            'flying': '飞行中',
            'completed': '已完成',
            'failed': '失败'
        };
        statusEl.textContent = statusText[this.gameState];
    }

    updateTaskList() {
        const taskList = document.getElementById('taskList');
        if (!taskList) return;
        
        let conflictWarning = '';
        if (this.gameState === 'flying' && this.taskAllocator.conflicts.length > 0) {
            const highCount = this.taskAllocator.conflicts.filter(c => c.severity === 'high').length;
            const mediumCount = this.taskAllocator.conflicts.filter(c => c.severity === 'medium').length;
            conflictWarning = `
                <div class="conflict-warning">
                    ⚠️ 检测到 ${highCount + mediumCount} 处潜在冲突
                    (高:${highCount} 中:${mediumCount})
                </div>
            `;
        }
        
        taskList.innerHTML = conflictWarning + this.taskAllocator.tasks.map(task => {
            const statusClass = task.completed ? 'completed' : (task.assignedTo ? 'assigned' : 'pending');
            const statusText = task.completed ? '✓ 已完成' : (task.assignedTo ? `无人机${task.assignedTo + 1}` : '待分配');
            const priorityStars = '★'.repeat(task.priority) + '☆'.repeat(3 - task.priority);
            
            return `
                <div class="task-item ${statusClass}">
                    <span class="task-type">${task.type}</span>
                    <span class="task-priority">${priorityStars}</span>
                    <span class="task-status">${statusText}</span>
                </div>
            `;
        }).join('');
    }

    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.drawGrid();
        this.drawNoFlyZones();
        this.drawObstacles();
        this.drawStartEndPoints();
        this.drawTargets();
        this.drawTaskTargets();
        
        for (let i = 0; i < this.drones.length; i++) {
            this.drawDronePath(this.drones[i], i === this.selectedDrone);
        }
        
        for (const drone of this.drones) {
            this.drawDrone(drone);
        }
        
        this.drawWindIndicator();
    }

    drawGrid() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;
        
        for (let x = 0; x <= this.canvas.width; x += 40) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        
        for (let y = 0; y <= this.canvas.height; y += 40) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }

    drawNoFlyZones() {
        for (const zone of this.noFlyZones) {
            this.ctx.beginPath();
            this.ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
            this.ctx.fillStyle = 'rgba(255, 193, 7, 0.3)';
            this.ctx.fill();
            this.ctx.strokeStyle = '#ffc107';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            
            this.ctx.fillStyle = '#ffc107';
            this.ctx.font = 'bold 12px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('禁飞区', zone.x, zone.y + 4);
        }
    }

    drawObstacles() {
        for (const obs of this.obstacles) {
            this.ctx.fillStyle = '#1a1a2e';
            this.ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
            this.ctx.strokeStyle = '#f44336';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
        }
    }

    drawStartEndPoints() {
        this.ctx.beginPath();
        this.ctx.arc(this.startPoint.x, this.startPoint.y, 25, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(76, 175, 80, 0.5)';
        this.ctx.fill();
        this.ctx.strokeStyle = '#4caf50';
        this.ctx.lineWidth = 3;
        this.ctx.stroke();
        this.ctx.fillStyle = '#4caf50';
        this.ctx.font = 'bold 12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('起点', this.startPoint.x, this.startPoint.y + 4);
        
        this.ctx.beginPath();
        this.ctx.arc(this.endPoint.x, this.endPoint.y, 25, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(244, 67, 54, 0.5)';
        this.ctx.fill();
        this.ctx.strokeStyle = '#f44336';
        this.ctx.lineWidth = 3;
        this.ctx.stroke();
        this.ctx.fillStyle = '#f44336';
        this.ctx.font = 'bold 12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('终点', this.endPoint.x, this.endPoint.y + 4);
    }

    drawTargets() {
        for (const target of this.targetRec.targets) {
            const color = target.detected ? '#4caf50' : '#ff9800';
            
            this.ctx.beginPath();
            this.ctx.arc(target.x, target.y, 12, 0, Math.PI * 2);
            this.ctx.fillStyle = color;
            this.ctx.fill();
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            
            if (target.detected) {
                this.ctx.strokeStyle = '#4caf50';
                this.ctx.lineWidth = 2;
                this.ctx.beginPath();
                this.ctx.moveTo(target.x - 18, target.y);
                this.ctx.lineTo(target.x + 18, target.y);
                this.ctx.moveTo(target.x, target.y - 18);
                this.ctx.lineTo(target.x, target.y + 18);
                this.ctx.stroke();
                
                this.ctx.fillStyle = '#4caf50';
                this.ctx.font = '10px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(target.type, target.x, target.y + 25);
                this.ctx.fillText(Math.floor(target.confidence) + '%', target.x, target.y + 35);
            }
        }
    }

    drawTaskTargets() {
        for (const task of this.taskAllocator.tasks) {
            if (task.completed) continue;
            
            const color = task.assignedTo !== null ? '#2196f3' : '#9c27b0';
            
            this.ctx.beginPath();
            this.ctx.rect(task.targetX - 15, task.targetY - 15, 30, 30);
            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = 2;
            this.ctx.setLineDash([5, 5]);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
            
            this.ctx.beginPath();
            this.ctx.moveTo(task.targetX, task.targetY - 20);
            this.ctx.lineTo(task.targetX - 10, task.targetY - 30);
            this.ctx.lineTo(task.targetX + 10, task.targetY - 30);
            this.ctx.closePath();
            this.ctx.fillStyle = color;
            this.ctx.fill();
            
            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 10px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('T' + task.id, task.targetX, task.targetY - 26);
        }
    }

    drawDronePath(drone, isSelected) {
        if (drone.waypoints.length === 0) return;
        
        this.ctx.beginPath();
        this.ctx.moveTo(drone.startX, drone.startY);
        
        for (const wp of drone.waypoints) {
            this.ctx.lineTo(wp.x, wp.y);
        }
        
        this.ctx.lineTo(this.endPoint.x, this.endPoint.y);
        this.ctx.strokeStyle = isSelected ? drone.color : 'rgba(255,255,255,0.3)';
        this.ctx.lineWidth = isSelected ? 3 : 1;
        this.ctx.setLineDash([10, 5]);
        this.ctx.stroke();
        this.ctx.setLineDash([]);
        
        for (let i = 0; i < drone.waypoints.length; i++) {
            const wp = drone.waypoints[i];
            this.ctx.beginPath();
            this.ctx.arc(wp.x, wp.y, 10, 0, Math.PI * 2);
            this.ctx.fillStyle = drone.color;
            this.ctx.fill();
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            
            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 10px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText((i + 1).toString(), wp.x, wp.y + 4);
        }
    }

    drawDrone(drone) {
        this.ctx.save();
        this.ctx.translate(drone.x, drone.y);
        this.ctx.rotate(drone.angle);
        
        this.ctx.beginPath();
        this.ctx.moveTo(18, 0);
        this.ctx.lineTo(-12, -10);
        this.ctx.lineTo(-12, 10);
        this.ctx.closePath();
        this.ctx.fillStyle = drone.color;
        this.ctx.fill();
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 8, 0, Math.PI * 2);
        this.ctx.fillStyle = '#fff';
        this.ctx.fill();
        
        this.ctx.fillStyle = drone.color;
        this.ctx.font = 'bold 8px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText((drone.id + 1).toString(), 0, 3);
        
        this.ctx.restore();
        
        const barWidth = 30;
        const barHeight = 4;
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(drone.x - barWidth / 2, drone.y - 25, barWidth, barHeight);
        
        const batteryColor = drone.getBatteryStatus() === 'low' ? '#f44336' : 
                             drone.getBatteryStatus() === 'medium' ? '#ff9800' : '#4caf50';
        this.ctx.fillStyle = batteryColor;
        this.ctx.fillRect(drone.x - barWidth / 2, drone.y - 25, barWidth * (drone.battery / 100), barHeight);
    }

    drawWindIndicator() {
        const wind = this.windSim.getWindInfo();
        const centerX = 750;
        const centerY = 50;
        const arrowLength = 20 + wind.speed * 5;
        
        this.ctx.save();
        this.ctx.translate(centerX, centerY);
        this.ctx.rotate(wind.direction * Math.PI / 180);
        
        this.ctx.beginPath();
        this.ctx.moveTo(0, 0);
        this.ctx.lineTo(arrowLength, 0);
        this.ctx.strokeStyle = '#00bcd4';
        this.ctx.lineWidth = 3;
        this.ctx.stroke();
        
        this.ctx.beginPath();
        this.ctx.moveTo(arrowLength, 0);
        this.ctx.lineTo(arrowLength - 8, -6);
        this.ctx.lineTo(arrowLength - 8, 6);
        this.ctx.closePath();
        this.ctx.fillStyle = '#00bcd4';
        this.ctx.fill();
        
        this.ctx.restore();
        
        this.ctx.fillStyle = '#00bcd4';
        this.ctx.font = '10px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('风向', centerX, centerY + 35);
    }

    async saveScore() {
        try {
            const response = await fetch('http://localhost:3000/api/scores', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: '玩家' + Math.floor(Math.random() * 1000),
                    score: this.score,
                    time: this.timer,
                    detectedTargets: this.detectedTargets.length,
                    completedTasks: this.taskAllocator.completedTasks.length
                })
            });
            await response.json();
        } catch (error) {
            const scores = JSON.parse(localStorage.getItem('droneScores') || '[]');
            scores.push({
                name: '玩家' + Math.floor(Math.random() * 1000),
                score: this.score,
                time: this.timer,
                date: new Date().toISOString()
            });
            localStorage.setItem('droneScores', JSON.stringify(scores));
        }
    }

    async loadLeaderboard() {
        let scores = [];
        try {
            const response = await fetch('http://localhost:3000/api/scores');
            scores = await response.json();
        } catch (error) {
            scores = JSON.parse(localStorage.getItem('droneScores') || '[]');
        }
        
        scores.sort((a, b) => b.score - a.score);
        const topScores = scores.slice(0, 10);
        
        const leaderboardEl = document.getElementById('leaderboard');
        if (topScores.length === 0) {
            leaderboardEl.innerHTML = '<p class="loading">暂无记录</p>';
            return;
        }
        
        leaderboardEl.innerHTML = topScores.map((s, i) => `
            <div class="leaderboard-item">
                <span class="rank">#${i + 1}</span>
                <span class="name">${s.name}</span>
                <span class="score">${s.score}</span>
            </div>
        `).join('');
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new DroneGame();
});
