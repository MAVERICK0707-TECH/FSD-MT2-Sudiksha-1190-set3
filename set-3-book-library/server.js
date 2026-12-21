const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
app.use(express.json());

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true },
  author: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true },
  available: { type: Boolean, default: true }
});

const Book = mongoose.model('Book', bookSchema);

const books = [
  { title: 'The Alchemist', author: 'Paulo Coelho', category: 'Fiction', price: 299, available: true },
  { title: 'Wings of Fire', author: 'A. P. J. Abdul Kalam', category: 'Biography', price: 250, available: true },
  { title: 'Clean Code', author: 'Robert C. Martin', category: 'Technology', price: 650, available: true },
  { title: 'Atomic Habits', author: 'James Clear', category: 'Self Help', price: 499, available: true },
  { title: 'The Guide', author: 'R. K. Narayan', category: 'Fiction', price: 220, available: true },
  { title: 'Deep Work', author: 'Cal Newport', category: 'Self Help', price: 399, available: true },
  { title: 'Introduction to Algorithms', author: 'Thomas H. Cormen', category: 'Technology', price: 899, available: true },
  { title: 'India After Gandhi', author: 'Ramachandra Guha', category: 'History', price: 550, available: true },
  { title: 'The Discovery of India', author: 'Jawaharlal Nehru', category: 'History', price: 475, available: true },
  { title: 'Ikigai', author: 'Hector Garcia', category: 'Self Help', price: 350, available: true }
];

app.post('/seed', async (req, res) => {
  try {
    await Book.deleteMany({});
    const result = await Book.insertMany(books);
    res.status(201).json({ message: 'Books added', count: result.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/books', async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 5;
    const filter = {};

    if (page < 1 || limit < 1 || !Number.isInteger(page) || !Number.isInteger(limit)) {
      return res.status(400).json({ message: 'Page and limit must be positive numbers' });
    }

    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { author: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    if (req.query.category) {
      filter.category = { $regex: `^${req.query.category}$`, $options: 'i' };
    }

    if (req.query.maxPrice) {
      const maxPrice = Number(req.query.maxPrice);
      if (Number.isNaN(maxPrice) || maxPrice < 0) {
        return res.status(400).json({ message: 'maxPrice must be a positive number' });
      }
      filter.price = { $lte: maxPrice };
    }

    const totalRecords = await Book.countDocuments(filter);
    const totalPages = Math.ceil(totalRecords / limit);
    const result = await Book.find(filter)
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({ totalRecords, totalPages, page, limit, books: result });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

const port = process.env.PORT || 3000;
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/book_library';

mongoose.connect(mongoUri)
  .then(() => app.listen(port, () => console.log(`Server running on port ${port}`)))
  .catch(error => console.log(error.message));
