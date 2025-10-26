/* eslint-disable no-undef */
import express from 'express';
import cors from 'cors';
import { MongoClient, ObjectId } from 'mongodb';

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
const uri = 'mongodb+srv://ijan80348:shinryuken80348@cluster0.jtbtbsl.mongodb.net/todosdata';
const client = new MongoClient(uri);
const dbName = 'todosdata';
const collectionName = 'todos';

let db;
let todosCollection;

// Connect to MongoDB
async function connectDB() {
    try {
        await client.connect();
        console.log('✅ Connected to MongoDB Atlas');
        db = client.db(dbName);
        todosCollection = db.collection(collectionName);
    } catch (error) {
        console.error('❌ MongoDB Connection Error:', error.message);
        process.exit(1);
    }
}

connectDB();

// ============ ROUTES ============

// Health check
app.get('/health', (req, res) => {
    res.json({ status: '✅ Server is running' });
});

// GET all todos
app.get('/todos', async (req, res) => {
    try {
        const todos = await todosCollection.find({}).sort({ createdAt: -1 }).toArray();
        res.json(todos);
    } catch (error) {
        console.error('Error fetching todos:', error.message);
        res.status(500).json({ error: 'Failed to fetch todos' });
    }
});

// GET single todo by ID
app.get('/todos/:id', async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        const todo = await todosCollection.findOne({ _id: new ObjectId(req.params.id) });
        if (!todo) {
            return res.status(404).json({ error: 'Todo not found' });
        }
        res.json(todo);
    } catch (error) {
        console.error('Error fetching todo:', error.message);
        res.status(500).json({ error: 'Failed to fetch todo' });
    }
});

// POST - Add new todo
app.post('/todos', async (req, res) => {
    try {
        const { task, completed } = req.body;

        if (!task || task.trim() === '') {
            return res.status(400).json({ error: 'Task cannot be empty' });
        }

        const newTodo = {
            task: task.trim(),
            completed: completed || false,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const result = await todosCollection.insertOne(newTodo);
        res.status(201).json({ 
            _id: result.insertedId, 
            ...newTodo 
        });
    } catch (error) {
        console.error('Error adding todo:', error.message);
        res.status(500).json({ error: 'Failed to add todo' });
    }
});

// PUT - Update todo
app.put('/todos/:id', async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }

        const { task, completed } = req.body;
        const id = new ObjectId(req.params.id);

        const updateData = { updatedAt: new Date() };
        if (task !== undefined) {
            if (task.trim() === '') {
                return res.status(400).json({ error: 'Task cannot be empty' });
            }
            updateData.task = task.trim();
        }
        if (completed !== undefined) updateData.completed = completed;

        const result = await todosCollection.findOneAndUpdate(
            { _id: id },
            { $set: updateData },
            { returnDocument: 'after' }
        );

        if (!result.value) {
            return res.status(404).json({ error: 'Todo not found' });
        }

        res.json(result.value);
    } catch (error) {
        console.error('Error updating todo:', error.message);
        res.status(500).json({ error: 'Failed to update todo' });
    }
});

// DELETE - Delete single todo
app.delete('/todos/:id', async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }

        const result = await todosCollection.deleteOne({ 
            _id: new ObjectId(req.params.id) 
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({ error: 'Todo not found' });
        }

        res.json({ message: 'Todo deleted successfully' });
    } catch (error) {
        console.error('Error deleting todo:', error.message);
        res.status(500).json({ error: 'Failed to delete todo' });
    }
});

// DELETE - Delete all todos
app.delete('/todos', async (req, res) => {
    try {
        const result = await todosCollection.deleteMany({});
        res.json({ 
            message: `${result.deletedCount} todos deleted successfully`,
            deletedCount: result.deletedCount
        });
    } catch (error) {
        console.error('Error deleting all todos:', error.message);
        res.status(500).json({ error: 'Failed to delete todos' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log('📊 Database: MongoDB Atlas');
    console.log('✨ API ready to accept requests');
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🔌 Closing database connection...');
    await client.close();
    console.log('✅ Database connection closed');
    process.exit(0);
});