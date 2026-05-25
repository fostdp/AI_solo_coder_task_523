const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

const DATA_FILE = path.join(__dirname, 'data.json');

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

function readData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            const data = fs.readFileSync(DATA_FILE, 'utf8');
            return JSON.parse(data);
        }
    } catch (error) {
        console.error('读取数据文件失败:', error);
    }
    return { scores: [], flights: [] };
}

function writeData(data) {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('写入数据文件失败:', error);
    }
}

app.get('/api/scores', (req, res) => {
    const data = readData();
    data.scores.sort((a, b) => b.score - a.score);
    res.json(data.scores);
});

app.post('/api/scores', (req, res) => {
    const { name, score, time, waypoints, flightPath } = req.body;
    
    if (!name || score === undefined) {
        return res.status(400).json({ error: '缺少必要参数' });
    }
    
    const data = readData();
    const newScore = {
        id: Date.now(),
        name,
        score,
        time,
        waypoints,
        flightPath,
        date: new Date().toISOString()
    };
    
    data.scores.push(newScore);
    writeData(data);
    
    res.json({ success: true, data: newScore });
});

app.get('/api/flights', (req, res) => {
    const data = readData();
    res.json(data.flights);
});

app.post('/api/flights', (req, res) => {
    const { playerName, waypoints, duration, success } = req.body;
    
    const data = readData();
    const newFlight = {
        id: Date.now(),
        playerName,
        waypoints,
        duration,
        success,
        date: new Date().toISOString()
    };
    
    data.flights.push(newFlight);
    writeData(data);
    
    res.json({ success: true, data: newFlight });
});

app.listen(PORT, () => {
    console.log(`无人机游戏服务器运行在 http://localhost:${PORT}`);
    console.log(`游戏页面: http://localhost:${PORT}/index.html`);
});
