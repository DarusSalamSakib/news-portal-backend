const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(bodyParser.json());

// Helper function to read/write DB
const getDb = () => {
    try {
        const data = fs.readFileSync(DB_FILE, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error("Error reading DB:", err);
        return { users: [], news: [] };
    }
};

const saveDb = (data) => {
    try {
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    } catch (err) {
        console.error("Error saving DB:", err);
    }
};

const jwt = require('jsonwebtoken'); // Added jsonwebtoken
const SECRET_KEY = "my_secret_key"; // In real app, use env var

// ... (getDb, saveDb helpers remain same) ...

// --- Auth Endpoints ---
app.post('/auth/register', (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
        return res.status(400).json({ error: "Name, email, and password are required" });
    }

    const db = getDb();
    const userExists = db.users.find(u => u.email === email);
    if (userExists) {
        return res.status(409).json({ error: "User already exists" });
    }

    const newUser = {
        id: Date.now().toString(),
        name,
        email,
        password // In a real app, hash this!
    };

    db.users.push(newUser);
    saveDb(db);

    const token = jwt.sign({ id: newUser.id, email: newUser.email }, SECRET_KEY, { expiresIn: '1h' });

    res.status(201).json({ message: "User registered successfully", user: newUser, token });
});

app.post('/auth/login', (req, res) => {
    const { email, password } = req.body;
    const db = getDb();
    const user = db.users.find(u => u.email === email && u.password === password);

    if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY, { expiresIn: '1h' });

    res.json({ message: "Login successful", user, token });
});

// --- Users Endpoints ---
app.get('/users', (req, res) => {
    const db = getDb();
    res.json(db.users);
});

app.get('/users/:id', (req, res) => {
    const db = getDb();
    const user = db.users.find(u => u.id == req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
});

// --- News Endpoints ---
app.get('/news', (req, res) => {
    const db = getDb();
    res.json(db.news);
});

app.get('/news/:id', (req, res) => {
    const db = getDb();
    const newsItem = db.news.find(n => n.id == req.params.id);
    if (!newsItem) return res.status(404).json({ error: 'News not found' });
    res.json(newsItem);
});

app.post('/news', (req, res) => {
    const db = getDb();
    const newNews = {
        id: Date.now(), // simple ID generation
        ...req.body
    };
    db.news.push(newNews);
    saveDb(db);
    res.status(201).json(newNews);
});

app.patch('/news/:id', (req, res) => {
    const db = getDb();
    const newsIndex = db.news.findIndex(n => n.id == req.params.id);
    if (newsIndex === -1) return res.status(404).json({ error: 'News not found' });

    // Update fields provided in body
    const updatedNews = { ...db.news[newsIndex], ...req.body };
    db.news[newsIndex] = updatedNews;
    saveDb(db);
    res.json(updatedNews);
});

app.delete('/news/:id', (req, res) => {
    const db = getDb();
    const initialLength = db.news.length;
    db.news = db.news.filter(n => n.id != req.params.id);

    if (db.news.length === initialLength) {
        return res.status(404).json({ error: 'News not found' });
    }

    saveDb(db);
    res.json({ message: 'Deleted successfully' });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
