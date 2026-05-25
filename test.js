class PathAlgorithm {
    constructor() {}

    euclideanDistance(p1, p2) {
        return Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);
    }

    manhattanDistance(p1, p2) {
        return Math.abs(p2.x - p1.x) + Math.abs(p2.y - p1.y);
    }

    aStar(start, end, obstacles, gridSize = 10) {
        const openSet = [{ ...start, g: 0, h: this.euclideanDistance(start, end), f: 0, parent: null }];
        openSet[0].f = openSet[0].h;
        
        const closedSet = new Set();
        const cameFrom = new Map();

        while (openSet.length > 0) {
            openSet.sort((a, b) => a.f - b.f);
            const current = openSet.shift();

            if (this.euclideanDistance(current, end) < gridSize) {
                const path = [];
                let node = current;
                while (node) {
                    path.unshift({ x: node.x, y: node.y });
                    node = cameFrom.get(`${node.x},${node.y}`);
                }
                return path;
            }

            closedSet.add(`${current.x},${current.y}`);

            const neighbors = [
                { x: current.x + gridSize, y: current.y },
                { x: current.x - gridSize, y: current.y },
                { x: current.x, y: current.y + gridSize },
                { x: current.x, y: current.y - gridSize },
                { x: current.x + gridSize, y: current.y + gridSize },
                { x: current.x - gridSize, y: current.y + gridSize },
                { x: current.x + gridSize, y: current.y - gridSize },
                { x: current.x - gridSize, y: current.y - gridSize }
            ];

            for (const neighbor of neighbors) {
                if (closedSet.has(`${neighbor.x},${neighbor.y}`)) continue;
                if (this.checkCollision(neighbor, obstacles)) continue;
                if (neighbor.x < 0 || neighbor.x > 800 || neighbor.y < 0 || neighbor.y > 500) continue;

                const g = current.g + this.euclideanDistance(current, neighbor);
                const h = this.euclideanDistance(neighbor, end);
                const f = g + h;

                const existingNode = openSet.find(n => n.x === neighbor.x && n.y === neighbor.y);
                
                if (!existingNode) {
                    openSet.push({ ...neighbor, g, h, f });
                    cameFrom.set(`${neighbor.x},${neighbor.y}`, current);
                } else if (g < existingNode.g) {
                    existingNode.g = g;
                    existingNode.f = f;
                    cameFrom.set(`${neighbor.x},${neighbor.y}`, current);
                }
            }
        }

        return null;
    }

    dijkstra(start, end, obstacles, gridSize = 10) {
        const distances = new Map();
        const queue = [{ ...start, dist: 0 }];
        const cameFrom = new Map();

        distances.set(`${start.x},${start.y}`, 0);

        while (queue.length > 0) {
            queue.sort((a, b) => a.dist - b.dist);
            const current = queue.shift();

            if (this.euclideanDistance(current, end) < gridSize) {
                const path = [];
                let node = current;
                while (node) {
                    path.unshift({ x: node.x, y: node.y });
                    node = cameFrom.get(`${node.x},${node.y}`);
                }
                return path;
            }

            const neighbors = [
                { x: current.x + gridSize, y: current.y },
                { x: current.x - gridSize, y: current.y },
                { x: current.x, y: current.y + gridSize },
                { x: current.x, y: current.y - gridSize }
            ];

            for (const neighbor of neighbors) {
                if (this.checkCollision(neighbor, obstacles)) continue;
                if (neighbor.x < 0 || neighbor.x > 800 || neighbor.y < 0 || neighbor.y > 500) continue;

                const newDist = current.dist + this.euclideanDistance(current, neighbor);
                const key = `${neighbor.x},${neighbor.y}`;
                const oldDist = distances.has(key) ? distances.get(key) : Infinity;

                if (newDist < oldDist) {
                    distances.set(key, newDist);
                    queue.push({ ...neighbor, dist: newDist });
                    cameFrom.set(key, current);
                }
            }
        }

        return null;
    }

    rrt(start, end, obstacles, maxIterations = 500, stepSize = 20) {
        const nodes = [{ ...start, parent: null }];

        for (let i = 0; i < maxIterations; i++) {
            const randPoint = {
                x: Math.random() * 800,
                y: Math.random() * 500
            };

            if (Math.random() < 0.1) {
                randPoint.x = end.x;
                randPoint.y = end.y;
            }

            let nearestNode = nodes[0];
            let minDist = this.euclideanDistance(randPoint, nearestNode);

            for (const node of nodes) {
                const dist = this.euclideanDistance(randPoint, node);
                if (dist < minDist) {
                    minDist = dist;
                    nearestNode = node;
                }
            }

            const angle = Math.atan2(randPoint.y - nearestNode.y, randPoint.x - nearestNode.x);
            const newPoint = {
                x: nearestNode.x + Math.cos(angle) * stepSize,
                y: nearestNode.y + Math.sin(angle) * stepSize,
                parent: nearestNode
            };

            if (this.checkLineCollision(nearestNode, newPoint, obstacles)) {
                continue;
            }

            nodes.push(newPoint);

            if (this.euclideanDistance(newPoint, end) < stepSize) {
                const path = [];
                let node = newPoint;
                while (node) {
                    path.unshift({ x: node.x, y: node.y });
                    node = node.parent;
                }
                path.push({ x: end.x, y: end.y });
                return path;
            }
        }

        return null;
    }

    checkCollision(point, obstacles) {
        for (const obs of obstacles) {
            if (point.x >= obs.x && point.x <= obs.x + obs.width &&
                point.y >= obs.y && point.y <= obs.y + obs.height) {
                return true;
            }
        }
        return false;
    }

    checkLineCollision(p1, p2, obstacles) {
        const steps = 10;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const point = {
                x: p1.x + (p2.x - p1.x) * t,
                y: p1.y + (p2.y - p1.y) * t
            };
            if (this.checkCollision(point, obstacles)) {
                return true;
            }
        }
        return false;
    }

    calculatePathLength(path) {
        if (!path || path.length < 2) return 0;
        let length = 0;
        for (let i = 1; i < path.length; i++) {
            length += this.euclideanDistance(path[i - 1], path[i]);
        }
        return length;
    }
}

class ObstacleAvoidance {
    constructor() {
        this.algorithm = new PathAlgorithm();
    }

    velocityObstacle(dronePos, droneVel, obstaclePos, obstacleVel, radius) {
        const relativeVel = {
            x: droneVel.x - obstacleVel.x,
            y: droneVel.y - obstacleVel.y
        };

        const toObstacle = {
            x: obstaclePos.x - dronePos.x,
            y: obstaclePos.y - dronePos.y
        };

        const dist = Math.sqrt(toObstacle.x ** 2 + toObstacle.y ** 2);
        if (dist === 0) return true;

        const sinTheta = radius / dist;
        const cosTheta = Math.sqrt(1 - sinTheta * sinTheta);

        const dirNorm = { x: toObstacle.x / dist, y: toObstacle.y / dist };
        const left = {
            x: dirNorm.x * cosTheta - dirNorm.y * sinTheta,
            y: dirNorm.x * sinTheta + dirNorm.y * cosTheta
        };
        const right = {
            x: dirNorm.x * cosTheta + dirNorm.y * sinTheta,
            y: -dirNorm.x * sinTheta + dirNorm.y * cosTheta
        };

        const velMag = Math.sqrt(relativeVel.x ** 2 + relativeVel.y ** 2);
        if (velMag === 0) return false;

        const velNorm = { x: relativeVel.x / velMag, y: relativeVel.y / velMag };

        const dotLeft = velNorm.x * left.x + velNorm.y * left.y;
        const dotRight = velNorm.x * right.x + velNorm.y * right.y;

        return dotLeft >= cosTheta && dotRight >= cosTheta;
    }

    dynamicWindowApproach(dronePos, droneVel, target, obstacles, maxSpeed, maxAccel) {
        const windowSize = 2 * maxAccel;
        const vMin = Math.max(0, droneVel.speed - windowSize / 2);
        const vMax = Math.min(maxSpeed, droneVel.speed + windowSize / 2);

        let bestVel = { vx: 0, vy: 0 };
        let bestScore = -Infinity;

        const steps = 10;
        for (let i = 0; i <= steps; i++) {
            for (let j = 0; j <= steps; j++) {
                const speed = vMin + (vMax - vMin) * (i / steps);
                const angle = Math.atan2(target.y - dronePos.y, target.x - dronePos.x);

                const vx = Math.cos(angle) * speed;
                const vy = Math.sin(angle) * speed;

                if (vx * vx + vy * vy > maxSpeed * maxSpeed) continue;

                const predPos = {
                    x: dronePos.x + vx * 2,
                    y: dronePos.y + vy * 2
                };

                let inCollision = false;
                for (const obs of obstacles) {
                    const dist = this.algorithm.euclideanDistance(predPos, obs);
                    if (dist < 30) {
                        inCollision = true;
                        break;
                    }
                }

                if (inCollision) continue;

                const distToTarget = this.algorithm.euclideanDistance(predPos, target);
                const distScore = 1 / (1 + distToTarget);
                const speedScore = speed / maxSpeed;
                const totalScore = distScore * 0.7 + speedScore * 0.3;

                if (totalScore > bestScore) {
                    bestScore = totalScore;
                    bestVel = { vx, vy };
                }
            }
        }

        return bestVel;
    }

    artificialPotentialField(dronePos, target, obstacles, attractiveGain = 0.1, repulsiveGain = 100, repulsiveRadius = 100) {
        const force = { x: 0, y: 0 };

        const toTarget = {
            x: target.x - dronePos.x,
            y: target.y - dronePos.y
        };
        const targetDist = Math.sqrt(toTarget.x ** 2 + toTarget.y ** 2);
        if (targetDist > 0) {
            force.x += (toTarget.x / targetDist) * attractiveGain * Math.min(targetDist, 100);
            force.y += (toTarget.y / targetDist) * attractiveGain * Math.min(targetDist, 100);
        }

        for (const obs of obstacles) {
            const obsCenter = {
                x: obs.x + (obs.width || 0) / 2,
                y: obs.y + (obs.height || 0) / 2
            };

            const toObs = {
                x: dronePos.x - obsCenter.x,
                y: dronePos.y - obsCenter.y
            };
            const obsDist = Math.sqrt(toObs.x ** 2 + toObs.y ** 2);

            if (obsDist < repulsiveRadius && obsDist > 0) {
                const repStrength = repulsiveGain * (1 / obsDist - 1 / repulsiveRadius) / (obsDist * obsDist);
                force.x += (toObs.x / obsDist) * repStrength;
                force.y += (toObs.y / obsDist) * repStrength;
            }
        }

        return force;
    }
}

class CooperativeStrategy {
    constructor() {
        this.algorithm = new PathAlgorithm();
    }

    taskAllocation(drones, tasks) {
        const allocation = new Map();
        const assignedTasks = new Set();
        const assignedDrones = new Set();

        for (let iter = 0; iter < Math.min(drones.length, tasks.length); iter++) {
            let bestPair = null;
            let minCost = Infinity;

            for (let i = 0; i < drones.length; i++) {
                if (assignedDrones.has(i)) continue;

                for (let j = 0; j < tasks.length; j++) {
                    if (assignedTasks.has(j)) continue;

                    const dist = this.algorithm.euclideanDistance(drones[i], tasks[j]);
                    const priorityCost = tasks[j].priority * 10;
                    const totalCost = dist - priorityCost;

                    if (totalCost < minCost) {
                        minCost = totalCost;
                        bestPair = { drone: i, task: j };
                    }
                }
            }

            if (bestPair) {
                allocation.set(bestPair.drone, bestPair.task);
                assignedDrones.add(bestPair.drone);
                assignedTasks.add(bestPair.task);
            }
        }

        return allocation;
    }

    conflictResolution(paths, minDistance = 30) {
        const conflicts = [];
        const timeSteps = Math.max(...paths.map(p => p.length));

        for (let t = 0; t < timeSteps; t++) {
            for (let i = 0; i < paths.length; i++) {
                for (let j = i + 1; j < paths.length; j++) {
                    const pos1 = paths[i][Math.min(t, paths[i].length - 1)];
                    const pos2 = paths[j][Math.min(t, paths[j].length - 1)];
                    const dist = this.algorithm.euclideanDistance(pos1, pos2);

                    if (dist < minDistance) {
                        conflicts.push({
                            time: t,
                            drones: [i, j],
                            positions: [pos1, pos2],
                            distance: dist
                        });
                    }
                }
            }
        }

        return conflicts;
    }

    decentralizedPlanning(drone, target, otherDrones, obstacles, communicationRadius = 200) {
        const nearbyDrones = otherDrones.filter(d =>
            this.algorithm.euclideanDistance(drone, d) < communicationRadius
        );

        const dynamicObstacles = [...obstacles, ...nearbyDrones.map(d => ({
            x: d.x - 20,
            y: d.y - 20,
            width: 40,
            height: 40
        }))];

        return this.algorithm.aStar(drone, target, dynamicObstacles, 20);
    }
}

class TestSuite {
    constructor() {
        this.canvas = document.getElementById('testCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.pathAlgorithm = new PathAlgorithm();
        this.obstacleAvoidance = new ObstacleAvoidance();
        this.cooperativeStrategy = new CooperativeStrategy();
        this.results = [];
        this.isRunning = false;
        this.shouldStop = false;

        this.initTests();
        this.bindEvents();
        this.renderTestUI();
    }

    initTests() {
        this.tests = {
            pathPlanning: [
                { id: 'path1', name: '直线路径测试', description: '无障碍情况下的最短路径' },
                { id: 'path2', name: 'A*算法效率测试', description: '在复杂障碍物环境中' },
                { id: 'path3', name: 'Dijkstra算法对比测试', description: '与A*算法比较' },
                { id: 'path4', name: 'RRT路径探索测试', description: '随机采样算法' },
                { id: 'path5', name: '路径最优性测试', description: '验证路径是否为最短' }
            ],
            obstacleAvoidance: [
                { id: 'obs1', name: '静态障碍物规避测试', description: '避开固定障碍物' },
                { id: 'obs2', name: '动态障碍物预测测试', description: '速度障碍法' },
                { id: 'obs3', name: '人工势场法测试', description: '势场力导航' },
                { id: 'obs4', name: '动态窗口法测试', description: '速度空间搜索' },
                { id: 'obs5', name: '紧急避障响应测试', description: '近距离障碍物' }
            ],
            cooperative: [
                { id: 'coop1', name: '任务分配效率测试', description: '多任务分配' },
                { id: 'coop2', name: '冲突检测测试', description: '路径冲突发现' },
                { id: 'coop3', name: '分散式规划测试', description: '多无人机协同' },
                { id: 'coop4', name: '负载均衡测试', description: '任务均衡分配' },
                { id: 'coop5', name: '大规模协同测试', description: '10架无人机场景' }
            ]
        };
    }

    bindEvents() {
        document.getElementById('runAllBtn').addEventListener('click', () => this.runAllTests());
        document.getElementById('stopBtn').addEventListener('click', () => this.stopTests());
        document.getElementById('exportBtn').addEventListener('click', () => this.exportReport());
    }

    renderTestUI() {
        this.renderTestList('pathTests', this.tests.pathPlanning);
        this.renderTestList('obstacleTests', this.tests.obstacleAvoidance);
        this.renderTestList('coopTests', this.tests.cooperative);
    }

    renderTestList(containerId, tests) {
        const container = document.getElementById(containerId);
        container.innerHTML = tests.map(test => `
            <div class="test-item" id="test-${test.id}">
                <div class="test-header">
                    <span class="test-name">${test.name}</span>
                    <span class="test-status pending">待执行</span>
                </div>
                <div class="test-details">
                    <div class="test-detail">
                        <span class="detail-label">描述:</span>
                        <span class="detail-value">${test.description}</span>
                    </div>
                </div>
            </div>
        `).join('');
    }

    updateTestResult(testId, status, details = {}, error = null) {
        const testItem = document.getElementById(`test-${testId}`);
        if (!testItem) return;

        const statusEl = testItem.querySelector('.test-status');
        statusEl.className = `test-status ${status}`;
        statusEl.textContent = status === 'running' ? '执行中' :
                               status === 'passed' ? '通过 ✓' :
                               status === 'failed' ? '失败 ✗' : '待执行';

        testItem.className = `test-item ${status}`;

        const detailsEl = testItem.querySelector('.test-details');
        let detailsHtml = `<div class="test-detail">
            <span class="detail-label">描述:</span>
            <span class="detail-value">${details.description || ''}</span>
        </div>`;

        if (details.duration !== undefined) {
            detailsHtml += `<div class="test-detail">
                <span class="detail-label">耗时:</span>
                <span class="detail-value">${details.duration}ms</span>
            </div>`;
        }

        if (details.pathLength !== undefined) {
            detailsHtml += `<div class="test-detail">
                <span class="detail-label">路径长度:</span>
                <span class="detail-value">${details.pathLength.toFixed(2)}</span>
            </div>`;
        }

        if (details.successRate !== undefined) {
            detailsHtml += `<div class="test-detail">
                <span class="detail-label">成功率:</span>
                <span class="detail-value">${details.successRate.toFixed(1)}%</span>
            </div>`;
        }

        if (error) {
            detailsHtml += `<div class="test-error">错误: ${error}</div>`;
        }

        detailsEl.innerHTML = detailsHtml;
    }

    async runAllTests() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.shouldStop = false;
        this.results = [];
        
        document.getElementById('runAllBtn').disabled = true;
        document.getElementById('stopBtn').disabled = false;

        const allTests = [
            ...this.tests.pathPlanning.map(t => ({ ...t, category: 'path' })),
            ...this.tests.obstacleAvoidance.map(t => ({ ...t, category: 'obstacle' })),
            ...this.tests.cooperative.map(t => ({ ...t, category: 'coop' }))
        ];

        const totalTests = allTests.length;

        for (let i = 0; i < allTests.length; i++) {
            if (this.shouldStop) break;

            const test = allTests[i];
            document.getElementById('currentTest').textContent = test.name;
            document.getElementById('testProgress').textContent = `${i + 1}/${totalTests}`;

            this.updateTestResult(test.id, 'running', { description: test.description });
            
            const startTime = performance.now();
            let result;

            try {
                switch (test.id) {
                    case 'path1':
                        result = await this.testStraightPath();
                        break;
                    case 'path2':
                        result = await this.testAStarEfficiency();
                        break;
                    case 'path3':
                        result = await this.testDijkstraComparison();
                        break;
                    case 'path4':
                        result = await this.testRRTExploration();
                        break;
                    case 'path5':
                        result = await this.testPathOptimality();
                        break;
                    case 'obs1':
                        result = await this.testStaticObstacleAvoidance();
                        break;
                    case 'obs2':
                        result = await this.testVelocityObstacle();
                        break;
                    case 'obs3':
                        result = await this.testArtificialPotentialField();
                        break;
                    case 'obs4':
                        result = await this.testDynamicWindowApproach();
                        break;
                    case 'obs5':
                        result = await this.testEmergencyResponse();
                        break;
                    case 'coop1':
                        result = await this.testTaskAllocation();
                        break;
                    case 'coop2':
                        result = await this.testConflictDetection();
                        break;
                    case 'coop3':
                        result = await this.testDecentralizedPlanning();
                        break;
                    case 'coop4':
                        result = await this.testLoadBalancing();
                        break;
                    case 'coop5':
                        result = await this.testLargeScaleCooperation();
                        break;
                }

                const duration = performance.now() - startTime;
                result.duration = duration;

                this.results.push({
                    testId: test.id,
                    name: test.name,
                    category: test.category,
                    ...result
                });

                this.updateTestResult(test.id, result.passed ? 'passed' : 'failed', result);
            } catch (e) {
                this.updateTestResult(test.id, 'failed', { description: test.description }, e.message);
            }

            this.updateSummary();
            document.getElementById('testTime').textContent = `${Math.round(performance.now() - startTime)}ms`;

            await this.delay(300);
        }

        this.isRunning = false;
        document.getElementById('runAllBtn').disabled = false;
        document.getElementById('stopBtn').disabled = true;
        document.getElementById('currentTest').textContent = '-';
    }

    stopTests() {
        this.shouldStop = true;
    }

    async testStraightPath() {
        const start = { x: 50, y: 250 };
        const end = { x: 750, y: 250 };
        const obstacles = [];

        const path = this.pathAlgorithm.aStar(start, end, obstacles, 10);
        
        this.drawTestScene(start, end, obstacles, [path]);

        if (!path) return { passed: false, description: '未能找到路径', pathLength: 0 };

        const pathLength = this.pathAlgorithm.calculatePathLength(path);
        const optimalLength = this.pathAlgorithm.euclideanDistance(start, end);
        const efficiency = (optimalLength / pathLength) * 100;

        return {
            passed: path.length > 0 && efficiency > 95,
            description: '直线路径测试完成',
            pathLength,
            successRate: efficiency
        };
    }

    async testAStarEfficiency() {
        const start = { x: 50, y: 50 };
        const end = { x: 750, y: 450 };
        const obstacles = [
            { x: 200, y: 100, width: 100, height: 300 },
            { x: 400, y: 50, width: 50, height: 250 },
            { x: 500, y: 200, width: 150, height: 50 },
            { x: 300, y: 350, width: 200, height: 50 }
        ];

        const path = this.pathAlgorithm.aStar(start, end, obstacles, 20);
        
        this.drawTestScene(start, end, obstacles, [path]);

        if (!path) return { passed: false, description: '未能找到路径', pathLength: 0 };

        const pathLength = this.pathAlgorithm.calculatePathLength(path);

        return {
            passed: path.length > 5,
            description: `A*算法找到路径，节点数: ${path.length}`,
            pathLength,
            successRate: 100
        };
    }

    async testDijkstraComparison() {
        const start = { x: 50, y: 250 };
        const end = { x: 750, y: 250 };
        const obstacles = [
            { x: 300, y: 150, width: 50, height: 200 },
            { x: 500, y: 100, width: 50, height: 300 }
        ];

        const aStarStart = performance.now();
        const aStarPath = this.pathAlgorithm.aStar(start, end, obstacles, 20);
        const aStarTime = performance.now() - aStarStart;

        const dijkstraStart = performance.now();
        const dijkstraPath = this.pathAlgorithm.dijkstra(start, end, obstacles, 20);
        const dijkstraTime = performance.now() - dijkstraStart;

        this.drawTestScene(start, end, obstacles, [aStarPath, dijkstraPath]);

        if (!aStarPath || !dijkstraPath) {
            return { passed: false, description: '算法未能找到路径' };
        }

        const aStarLength = this.pathAlgorithm.calculatePathLength(aStarPath);
        const dijkstraLength = this.pathAlgorithm.calculatePathLength(dijkstraPath);
        const timeRatio = (dijkstraTime / aStarTime);

        return {
            passed: timeRatio > 1.5,
            description: `A*比Dijkstra快${timeRatio.toFixed(1)}倍`,
            pathLength: aStarLength,
            successRate: timeRatio * 50
        };
    }

    async testRRTExploration() {
        const start = { x: 50, y: 50 };
        const end = { x: 750, y: 450 };
        const obstacles = [
            { x: 200, y: 0, width: 50, height: 350 },
            { x: 400, y: 150, width: 50, height: 350 },
            { x: 600, y: 0, width: 50, height: 300 }
        ];

        let successCount = 0;
        let totalLength = 0;
        const trials = 10;
        const paths = [];

        for (let i = 0; i < trials; i++) {
            const path = this.pathAlgorithm.rrt(start, end, obstacles, 300, 25);
            if (path) {
                successCount++;
                totalLength += this.pathAlgorithm.calculatePathLength(path);
                if (paths.length < 3) paths.push(path);
            }
        }

        this.drawTestScene(start, end, obstacles, paths);

        const successRate = (successCount / trials) * 100;
        const avgLength = successCount > 0 ? totalLength / successCount : 0;

        return {
            passed: successRate >= 70,
            description: `RRT算法${trials}次尝试成功${successCount}次`,
            pathLength: avgLength,
            successRate
        };
    }

    async testPathOptimality() {
        const start = { x: 50, y: 250 };
        const end = { x: 750, y: 250 };
        const obstacles = [
            { x: 350, y: 200, width: 100, height: 100 }
        ];

        const aStarPath = this.pathAlgorithm.aStar(start, end, obstacles, 10);
        const rrtPath = this.pathAlgorithm.rrt(start, end, obstacles, 500, 15);

        this.drawTestScene(start, end, obstacles, [aStarPath, rrtPath]);

        if (!aStarPath || !rrtPath) {
            return { passed: false, description: '某算法未能找到路径' };
        }

        const aStarLength = this.pathAlgorithm.calculatePathLength(aStarPath);
        const rrtLength = this.pathAlgorithm.calculatePathLength(rrtPath);
        const optimalTheoretical = 200 + 200 * Math.sqrt(2);

        const aStarOptimality = (optimalTheoretical / aStarLength) * 100;
        const rrtOptimality = (optimalTheoretical / rrtLength) * 100;

        return {
            passed: aStarOptimality >= 95 && rrtOptimality >= 70,
            description: `A*最优性${aStarOptimality.toFixed(1)}%, RRT${rrtOptimality.toFixed(1)}%`,
            pathLength: aStarLength,
            successRate: aStarOptimality
        };
    }

    async testStaticObstacleAvoidance() {
        const start = { x: 50, y: 250 };
        const end = { x: 750, y: 250 };
        const obstacles = [
            { x: 200, y: 150, width: 80, height: 200 },
            { x: 400, y: 100, width: 60, height: 300 },
            { x: 550, y: 200, width: 100, height: 100 }
        ];

        const path = this.pathAlgorithm.aStar(start, end, obstacles, 15);
        
        this.drawTestScene(start, end, obstacles, [path]);

        if (!path) return { passed: false, description: '未能找到规避路径', pathLength: 0 };

        let collision = false;
        for (const point of path) {
            for (const obs of obstacles) {
                if (point.x >= obs.x && point.x <= obs.x + obs.width &&
                    point.y >= obs.y && point.y <= obs.y + obs.height) {
                    collision = true;
                    break;
                }
            }
        }

        return {
            passed: !collision,
            description: collision ? '路径发生碰撞' : '成功避开所有障碍物',
            pathLength: this.pathAlgorithm.calculatePathLength(path),
            successRate: collision ? 0 : 100
        };
    }

    async testVelocityObstacle() {
        const drone = { x: 200, y: 250 };
        const droneVel = { x: 5, y: 0 };
        const obstacle = { x: 400, y: 250 };
        const obstacleVel = { x: -3, y: 0 };

        const willCollide = this.obstacleAvoidance.velocityObstacle(
            drone, droneVel, obstacle, obstacleVel, 25
        );

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.drawDrone(drone, '#58a6ff');
        this.drawDrone(obstacle, '#f85149');
        
        this.ctx.beginPath();
        this.ctx.moveTo(drone.x, drone.y);
        this.ctx.lineTo(drone.x + droneVel.x * 30, drone.y + droneVel.y * 30);
        this.ctx.strokeStyle = '#58a6ff';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();

        return {
            passed: willCollide === true,
            description: willCollide ? '正确预测到碰撞风险' : '碰撞预测失败',
            successRate: willCollide ? 100 : 0
        };
    }

    async testArtificialPotentialField() {
        const drone = { x: 100, y: 250 };
        const target = { x: 700, y: 250 };
        const obstacles = [
            { x: 300, y: 200, width: 50, height: 100 },
            { x: 500, y: 250, width: 50, height: 50 }
        ];

        const path = [drone];
        let current = { ...drone };

        for (let i = 0; i < 200; i++) {
            const force = this.obstacleAvoidance.artificialPotentialField(current, target, obstacles);
            current = {
                x: current.x + Math.max(-5, Math.min(5, force.x)),
                y: current.y + Math.max(-5, Math.min(5, force.y))
            };
            path.push({ ...current });

            if (this.pathAlgorithm.euclideanDistance(current, target) < 20) break;
        }

        this.drawTestScene(drone, target, obstacles, [path]);

        const reached = this.pathAlgorithm.euclideanDistance(current, target) < 30;
        let collision = false;
        for (const point of path) {
            for (const obs of obstacles) {
                if (point.x >= obs.x && point.x <= obs.x + obs.width &&
                    point.y >= obs.y && point.y <= obs.y + obs.height) {
                    collision = true;
                    break;
                }
            }
        }

        return {
            passed: reached && !collision,
            description: reached ? (collision ? '发生碰撞' : '成功到达目标') : '未能到达目标',
            pathLength: this.pathAlgorithm.calculatePathLength(path),
            successRate: reached && !collision ? 100 : 0
        };
    }

    async testDynamicWindowApproach() {
        const drone = { x: 100, y: 250 };
        const droneVel = { speed: 0, angle: 0 };
        const target = { x: 700, y: 250 };
        const obstacles = [
            { x: 350, y: 200, width: 60, height: 100 },
            { x: 500, y: 150, width: 40, height: 150 }
        ];

        const path = [drone];
        let current = { ...drone };
        let currentVel = { ...droneVel };

        for (let i = 0; i < 150; i++) {
            const vel = this.obstacleAvoidance.dynamicWindowApproach(
                current, currentVel, target, obstacles, 8, 2
            );
            
            current = {
                x: current.x + vel.vx,
                y: current.y + vel.vy
            };
            currentVel = { speed: Math.sqrt(vel.vx ** 2 + vel.vy ** 2), angle: Math.atan2(vel.vy, vel.vx) };
            path.push({ ...current });

            if (this.pathAlgorithm.euclideanDistance(current, target) < 20) break;
        }

        this.drawTestScene(drone, target, obstacles, [path]);

        const reached = this.pathAlgorithm.euclideanDistance(current, target) < 30;

        return {
            passed: reached,
            description: reached ? '动态窗口法成功导航' : '未能到达目标',
            pathLength: this.pathAlgorithm.calculatePathLength(path),
            successRate: reached ? 100 : 0
        };
    }

    async testEmergencyResponse() {
        const drone = { x: 400, y: 250 };
        const target = { x: 600, y: 250 };
        const suddenObstacle = { x: 450, y: 240, width: 30, height: 30 };

        const startDist = this.pathAlgorithm.euclideanDistance(drone, suddenObstacle);

        const force = this.obstacleAvoidance.artificialPotentialField(
            drone, target, [suddenObstacle], 0.1, 5000, 150
        );

        const responseStrength = Math.sqrt(force.x ** 2 + force.y ** 2);

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.drawDrone(drone, '#58a6ff');
        this.drawDrone(target, '#238636');
        this.ctx.fillStyle = '#f85149';
        this.ctx.fillRect(suddenObstacle.x, suddenObstacle.y, suddenObstacle.width, suddenObstacle.height);

        this.ctx.beginPath();
        this.ctx.moveTo(drone.x, drone.y);
        this.ctx.lineTo(drone.x + force.x * 10, drone.y + force.y * 10);
        this.ctx.strokeStyle = '#ff7b72';
        this.ctx.lineWidth = 3;
        this.ctx.stroke();

        return {
            passed: responseStrength > 5,
            description: `紧急避障响应强度: ${responseStrength.toFixed(2)}`,
            successRate: Math.min(100, responseStrength * 10)
        };
    }

    async testTaskAllocation() {
        const drones = [
            { x: 50, y: 100 },
            { x: 50, y: 250 },
            { x: 50, y: 400 }
        ];
        const tasks = [
            { x: 700, y: 100, priority: 3 },
            { x: 700, y: 250, priority: 1 },
            { x: 700, y: 400, priority: 2 }
        ];

        const allocation = this.cooperativeStrategy.taskAllocation(drones, tasks);

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        drones.forEach((d, i) => {
            this.drawDrone(d, '#58a6ff');
            this.ctx.fillStyle = '#fff';
            this.ctx.font = '12px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`D${i + 1}`, d.x, d.y - 20);
        });

        tasks.forEach((t, i) => {
            this.ctx.beginPath();
            this.ctx.arc(t.x, t.y, 15, 0, Math.PI * 2);
            this.ctx.fillStyle = '#d29922';
            this.ctx.fill();
            this.ctx.strokeStyle = '#fff';
            this.ctx.stroke();
            this.ctx.fillStyle = '#000';
            this.ctx.font = 'bold 10px Arial';
            this.ctx.fillText(`T${i + 1}P${t.priority}`, t.x, t.y + 4);
        });

        allocation.forEach((taskIdx, droneIdx) => {
            this.ctx.beginPath();
            this.ctx.moveTo(drones[droneIdx].x, drones[droneIdx].y);
            this.ctx.lineTo(tasks[taskIdx].x, tasks[taskIdx].y);
            this.ctx.strokeStyle = ['#58a6ff', '#238636', '#a371f7'][droneIdx];
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
        });

        const totalDistance = Array.from(allocation.entries()).reduce((sum, [droneIdx, taskIdx]) => {
            return sum + this.pathAlgorithm.euclideanDistance(drones[droneIdx], tasks[taskIdx]);
        }, 0);

        const highPriorityAssigned = Array.from(allocation.entries()).some(
            ([droneIdx, taskIdx]) => tasks[taskIdx].priority === 3
        );

        return {
            passed: allocation.size === 3 && highPriorityAssigned,
            description: `分配${allocation.size}个任务，总距离: ${totalDistance.toFixed(1)}`,
            successRate: highPriorityAssigned ? 100 : 50
        };
    }

    async testConflictDetection() {
        const paths = [
            [{ x: 100, y: 200 }, { x: 200, y: 200 }, { x: 300, y: 200 }, { x: 400, y: 200 }],
            [{ x: 100, y: 250 }, { x: 200, y: 250 }, { x: 300, y: 200 }, { x: 400, y: 150 }],
            [{ x: 100, y: 300 }, { x: 200, y: 300 }, { x: 300, y: 300 }, { x: 400, y: 300 }]
        ];

        const conflicts = this.cooperativeStrategy.conflictResolution(paths, 60);

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        const colors = ['#58a6ff', '#238636', '#a371f7'];
        paths.forEach((path, idx) => {
            this.ctx.beginPath();
            this.ctx.moveTo(path[0].x, path[0].y);
            path.forEach(p => this.ctx.lineTo(p.x, p.y));
            this.ctx.strokeStyle = colors[idx];
            this.ctx.lineWidth = 3;
            this.ctx.stroke();

            path.forEach(p => {
                this.ctx.beginPath();
                this.ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
                this.ctx.fillStyle = colors[idx];
                this.ctx.fill();
            });
        });

        conflicts.forEach(conflict => {
            conflict.positions.forEach(pos => {
                this.ctx.beginPath();
                this.ctx.arc(pos.x, pos.y, 20, 0, Math.PI * 2);
                this.ctx.strokeStyle = '#f85149';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
            });
        });

        return {
            passed: conflicts.length >= 1,
            description: `检测到${conflicts.length}处潜在冲突`,
            successRate: conflicts.length > 0 ? 100 : 0
        };
    }

    async testDecentralizedPlanning() {
        const drones = [
            { x: 50, y: 150 },
            { x: 50, y: 250 },
            { x: 50, y: 350 }
        ];
        const targets = [
            { x: 750, y: 150 },
            { x: 750, y: 250 },
            { x: 750, y: 350 }
        ];
        const obstacles = [
            { x: 350, y: 100, width: 100, height: 100 },
            { x: 350, y: 300, width: 100, height: 100 }
        ];

        const paths = [];
        for (let i = 0; i < drones.length; i++) {
            const otherDrones = drones.filter((_, idx) => idx !== i);
            const path = this.cooperativeStrategy.decentralizedPlanning(
                drones[i], targets[i], otherDrones, obstacles, 200
            );
            if (path) paths.push(path);
        }

        this.drawTestScene(drones[0], targets[0], obstacles, paths);

        paths.forEach((path, i) => {
            this.ctx.beginPath();
            this.ctx.arc(targets[i].x, targets[i].y, 15, 0, Math.PI * 2);
            this.ctx.fillStyle = '#238636';
            this.ctx.fill();
        });

        return {
            passed: paths.length === 3,
            description: `成功规划${paths.length}/3条协同路径`,
            successRate: (paths.length / 3) * 100
        };
    }

    async testLoadBalancing() {
        const drones = Array.from({ length: 5 }, (_, i) => ({
            x: 50 + i * 30, y: 250
        }));
        const tasks = Array.from({ length: 10 }, (_, i) => ({
            x: 700, y: 50 + i * 45, priority: Math.floor(Math.random() * 3) + 1
        }));

        const allocation = this.cooperativeStrategy.taskAllocation(drones, tasks);

        const taskCounts = new Map();
        allocation.forEach(taskIdx => {
            taskCounts.set(taskIdx, (taskCounts.get(taskIdx) || 0) + 1);
        });

        const counts = Array.from(taskCounts.values());
        const maxCount = Math.max(...counts, 0);
        const minCount = Math.min(...counts, 0);
        const balanceRatio = counts.length > 0 ? minCount / maxCount : 0;

        return {
            passed: balanceRatio >= 0.5,
            description: `负载均衡比例: ${(balanceRatio * 100).toFixed(1)}%, 分配${allocation.size}/${tasks.length}任务`,
            successRate: balanceRatio * 100
        };
    }

    async testLargeScaleCooperation() {
        const droneCount = 10;
        const taskCount = 15;
        const drones = Array.from({ length: droneCount }, (_, i) => ({
            x: 50 + (i % 5) * 30, y: 50 + Math.floor(i / 5) * 100
        }));
        const tasks = Array.from({ length: taskCount }, (_, i) => ({
            x: 700, y: 30 + (i % 5) * 100, priority: Math.floor(Math.random() * 3) + 1
        }));

        const startTime = performance.now();
        const allocation = this.cooperativeStrategy.taskAllocation(drones, tasks);
        const duration = performance.now() - startTime;

        const paths = [];
        allocation.forEach((taskIdx, droneIdx) => {
            paths.push([drones[droneIdx], tasks[taskIdx]]);
        });

        this.drawTestScene(drones[0], tasks[0], [], paths.slice(0, 5));

        const efficiency = allocation.size / taskCount;

        return {
            passed: allocation.size >= 8 && duration < 50,
            description: `${droneCount}无人机分配${allocation.size}/${taskCount}任务，耗时${duration.toFixed(1)}ms`,
            successRate: efficiency * 100
        };
    }

    drawTestScene(start, end, obstacles, paths) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.strokeStyle = 'rgba(88, 166, 255, 0.1)';
        this.ctx.lineWidth = 1;
        for (let x = 0; x <= 800; x += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, 500);
            this.ctx.stroke();
        }
        for (let y = 0; y <= 500; y += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(800, y);
            this.ctx.stroke();
        }

        obstacles.forEach(obs => {
            this.ctx.fillStyle = 'rgba(248, 81, 73, 0.8)';
            this.ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
            this.ctx.strokeStyle = '#f85149';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
        });

        const colors = ['#58a6ff', '#238636', '#a371f7', '#f0883e', '#d29922'];
        paths.forEach((path, idx) => {
            if (!path || path.length < 2) return;

            this.ctx.beginPath();
            this.ctx.moveTo(path[0].x, path[0].y);
            for (let i = 1; i < path.length; i++) {
                this.ctx.lineTo(path[i].x, path[i].y);
            }
            this.ctx.strokeStyle = colors[idx % colors.length];
            this.ctx.lineWidth = 3;
            this.ctx.stroke();

            path.forEach(p => {
                this.ctx.beginPath();
                this.ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
                this.ctx.fillStyle = colors[idx % colors.length];
                this.ctx.fill();
            });
        });

        if (start) {
            this.ctx.beginPath();
            this.ctx.arc(start.x, start.y, 12, 0, Math.PI * 2);
            this.ctx.fillStyle = '#238636';
            this.ctx.fill();
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 10px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('S', start.x, start.y + 4);
        }

        if (end) {
            this.ctx.beginPath();
            this.ctx.arc(end.x, end.y, 12, 0, Math.PI * 2);
            this.ctx.fillStyle = '#f85149';
            this.ctx.fill();
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 10px Arial';
            this.ctx.fillText('E', end.x, end.y + 4);
        }
    }

    drawDrone(pos, color) {
        this.ctx.beginPath();
        this.ctx.moveTo(pos.x + 12, pos.y);
        this.ctx.lineTo(pos.x - 8, pos.y - 8);
        this.ctx.lineTo(pos.x - 8, pos.y + 8);
        this.ctx.closePath();
        this.ctx.fillStyle = color;
        this.ctx.fill();
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
    }

    updateSummary() {
        const total = this.results.length;
        const passed = this.results.filter(r => r.passed).length;
        const failed = total - passed;
        const avgTime = total > 0 ? this.results.reduce((sum, r) => sum + (r.duration || 0), 0) / total : 0;

        document.getElementById('totalTests').textContent = total;
        document.getElementById('passedTests').textContent = passed;
        document.getElementById('failedTests').textContent = failed;
        document.getElementById('passRate').textContent = total > 0 ? Math.round((passed / total) * 100) + '%' : '0%';
        document.getElementById('avgTime').textContent = Math.round(avgTime) + 'ms';
    }

    exportReport() {
        const report = {
            generatedAt: new Date().toISOString(),
            summary: {
                total: this.results.length,
                passed: this.results.filter(r => r.passed).length,
                failed: this.results.filter(r => !r.passed).length
            },
            results: this.results
        };

        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'drone-algorithm-test-report.json';
        a.click();
        URL.revokeObjectURL(url);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new TestSuite();
});
