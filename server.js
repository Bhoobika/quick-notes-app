// Quick Notes: an Express server with a small JSON API for notes.
// Start it with "npm run dev" (it restarts when you save a file), then open http://localhost:3000

const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const { createStore } = require('./store');

const app = express();
const PORT = process.env.PORT || 3000;            // hosting services set PORT for you
const MAX_LENGTH = 500;                           // longest note we accept, in characters
const notes = createStore(path.join(__dirname, 'data', 'notes.json'), []);

app.use(express.json({ limit: '10kb' }));         // turns a JSON request body into req.body
app.use(express.static(path.join(__dirname, 'public')));   // sends index.html, app.js and style.css

// GET /api/notes: every note, newest first.
// This route is finished: use it as your example for the others.
app.get('/api/notes', (req, res) => {
  const list = notes.all().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(list);
});

// POST /api/notes: add a note. The browser sends { "text": "Call the plumber at 5" }.

app.post('/api/notes', (req, res) => {
  const text = req.body?.text;

  if (typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({
      error: 'Please enter a valid note.'
    });
  }

  if (text.trim().length > MAX_LENGTH) {
    return res.status(400).json({
      error: 'Note must be 500 characters or fewer.'
    });
  }

  const note = {
    id: crypto.randomUUID(),
    text: text.trim(),
    createdAt: new Date().toISOString()
  };

  const list = notes.all();
  list.push(note);
  notes.save(list);

  res.status(201).json(note);
});

// DELETE /api/notes/:id: remove one note.

app.delete('/api/notes/:id', (req, res) => {
  const list = notes.all();

  const updatedList = list.filter(
    note => note.id !== req.params.id
  );

  if (updatedList.length === list.length) {
    return res.status(404).json({
      error: 'Note not found.'
    });
  }

  notes.save(updatedList);

  res.status(204).end();
});

// Any other /api address gets a JSON 404, so the page never receives HTML by mistake.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'There is no API route at this address.' });
});

// Errors, such as a request body that is not valid JSON, also come back as JSON.
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on the server.' : err.message });
});

app.listen(PORT, () => {
  console.log(`Quick Notes is running at http://localhost:${PORT}`);
});
