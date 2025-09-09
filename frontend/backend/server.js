
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');

const JWT_SECRET = 'secret123';
const app = express();

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(bodyParser.json());
const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) {
        console.error('Ошибка подключения к БД:', err.message);
    } else {
        console.log('✅ Подключено к SQLite');
        db.run(`
            CREATE TABLE IF NOT EXISTS users (
                                                 id INTEGER PRIMARY KEY AUTOINCREMENT,
                                                 email TEXT UNIQUE NOT NULL,
                                                 password TEXT NOT NULL,
                                                 name TEXT NOT NULL
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS posts (
                                                 id INTEGER PRIMARY KEY AUTOINCREMENT,
                                                 title TEXT NOT NULL,
                                                 content TEXT NOT NULL,
                                                 authorId INTEGER NOT NULL,
                                                 FOREIGN KEY (authorId) REFERENCES users (id)
                )
        `);
        db.get("SELECT * FROM users WHERE email = ?", ['admin@example.com'], (err, row) => {
            if (!row) {
                db.run(
                    "INSERT INTO users (email, password, name) VALUES (?, ?, ?)",
                    ['admin@example.com', 'password', 'Admin'],
                    (err) => {
                        if (err) {
                            console.error('Ошибка создания пользователя:', err.message);
                        } else {
                            console.log('✅ Тестовый пользователь создан: admin@example.com / password');
                        }
                    }
                );
            } else {
                console.log('✅ Тестовый пользователь уже существует');
            }
        });
    }
});
const auth = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Нет токена' });

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (e) {
        res.status(401).json({ error: 'Неверный токен' });
    }
};
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    db.get("SELECT * FROM users WHERE email = ?", [email], (err, user) => {
        if (err || !user || user.password !== password) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, name: user.name },
            JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.json({
            token,
            user: { id: user.id, email: user.email, name: user.name }
        });
    });
});

app.get('/api/posts', auth, (req, res) => {
    db.all("SELECT * FROM posts WHERE authorId = ?", [req.user.id], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Ошибка БД' });
        res.json(rows);
    });
});
app.post('/api/posts', auth, (req, res) => {
    const { title, content } = req.body;
    db.run(
        "INSERT INTO posts (title, content, authorId) VALUES (?, ?, ?)",
        [title, content, req.user.id],
        function (err) {
            if (err) return res.status(500).json({ error: 'Ошибка создания' });
            res.status(201).json({
                id: this.lastID,
                title,
                content,
                authorId: req.user.id
            });
        }
    );
});
app.put('/api/posts/:id', auth, (req, res) => {
    const { title, content } = req.body;
    const postId = req.params.id;

    db.get("SELECT * FROM posts WHERE id = ? AND authorId = ?", [postId, req.user.id], (err, post) => {
        if (err || !post) return res.status(403).json({ error: 'Пост не найден или доступ запрещён' });

        db.run(
            "UPDATE posts SET title = ?, content = ? WHERE id = ?",
            [title, content, postId],
            (err) => {
                if (err) return res.status(500).json({ error: 'Ошибка обновления' });
                res.json({ id: postId, title, content, authorId: req.user.id });
            }
        );
    });
});
app.delete('/api/posts/:id', auth, (req, res) => {
    const postId = req.params.id;

    db.get("SELECT * FROM posts WHERE id = ? AND authorId = ?", [postId, req.user.id], (err, post) => {
        if (err || !post) return res.status(403).json({ error: 'Пост не найден или доступ запрещён' });

        db.run("DELETE FROM posts WHERE id = ?", [postId], (err) => {
            if (err) return res.status(500).json({ error: 'Ошибка удаления' });
            res.json({ success: true });
        });
    });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Backend запущен на http://localhost:${PORT}`);
});