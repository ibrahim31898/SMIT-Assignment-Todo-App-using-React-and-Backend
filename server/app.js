/* eslint-disable no-undef */
import express from 'express';
import cors from 'cors';
import { MongoClient, ObjectId } from 'mongodb';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 30000,
    socketTimeoutMS: 45000,
    maxPoolSize: 10,
    retryWrites: true,
});
const dbName = 'todosdata';
const collectionName = 'todos';

let db;
let todosCollection;
let isConnecting = false;
let retryTimer = null;

function normalizeTodoId(doc) {
    if (!doc) return doc;
    return { ...doc, _id: doc._id != null ? String(doc._id) : doc._id };
}

// Fallback in-memory storage when MongoDB is not available
let inMemoryTodos = [];
let nextId = 1;

// Connect to MongoDB
async function connectDB() {
    if (isConnecting || todosCollection) return;
    isConnecting = true;
    try {
        console.log('🔄 Attempting to connect to MongoDB...');
        console.log('🔗 Connection URI:', uri.replace(/\/\/.*@/, '//***:***@')); // Hide credentials in logs
        
        await client.connect();
        
        // Test the connection
        await client.db("admin").command({ ping: 1 });
        console.log('✅ Connected to MongoDB Atlas');
        
        db = client.db(dbName);
        todosCollection = db.collection(collectionName);
        
        // Test collection access - don't fail if collection is empty
        try {
            await todosCollection.findOne({});
            console.log('✅ Database and collection ready');
        } catch {
            console.log('✅ Database connected, collection will be created on first insert');
        }
        
        // Connected successfully; clear any pending retry
        if (retryTimer) {
            clearTimeout(retryTimer);
            retryTimer = null;
        }
        console.log('✅ Database connection ready');
    } catch (error) {
        console.error('❌ MongoDB Connection Error:', error.message);
        console.error('💡 Troubleshooting tips:');
        console.error('   - Check your internet connection');
        console.error('   - Verify MongoDB Atlas cluster is running');
        console.error('   - Check if your IP is whitelisted in MongoDB Atlas');
        console.error('   - Verify username/password are correct');
        console.error('   - Try using a different network (mobile hotspot)');
        
        // Don't exit immediately, let the server start without DB
        console.log('⚠️  Server will start without database connection');
        console.log('📝 Using in-memory storage as fallback');

        // Retry connect after delay
        if (!retryTimer) {
            retryTimer = setTimeout(() => {
                isConnecting = false;
                connectDB();
            }, 15000);
            console.log('⏳ Will retry MongoDB connection in 15s...');
        }
    }
    isConnecting = false;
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
        if (!todosCollection) {
            // Use in-memory storage as fallback
            console.log('📝 Using in-memory storage (MongoDB not connected)');
            return res.json(inMemoryTodos.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
        }
        const todos = await todosCollection.find({}).sort({ createdAt: -1 }).toArray();
        res.json(todos.map(normalizeTodoId));
    } catch (error) {
        console.error('Error fetching todos:', error.message);
        res.status(500).json({ error: 'Failed to fetch todos' });
    }
});

// GET single todo by ID
app.get('/todos/:id', async (req, res) => {
    try {
        if (!todosCollection) {
            return res.status(503).json({ error: 'Database not connected' });
        }

        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        const todo = await todosCollection.findOne({ _id: new ObjectId(req.params.id) });
        if (!todo) {
            return res.status(404).json({ error: 'Todo not found' });
        }
        res.json(normalizeTodoId(todo));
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

        const baseTodo = {
            task: task.trim(),
            completed: completed || false,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        if (!todosCollection) {
            // Use in-memory storage as fallback
            console.log('📝 Adding todo to in-memory storage (MongoDB not connected)');
            const newInMemory = { _id: nextId++, ...baseTodo };
            inMemoryTodos.push(newInMemory);
            return res.status(201).json(normalizeTodoId(newInMemory));
        }

        // For MongoDB, do NOT provide _id so Mongo will generate ObjectId
        const result = await todosCollection.insertOne(baseTodo);
        // Return the full created document
        const created = await todosCollection.findOne({ _id: result.insertedId });
        res.status(201).json(normalizeTodoId(created));
    } catch (error) {
        console.error('Error adding todo:', error.message);
        res.status(500).json({ error: 'Failed to add todo' });
    }
});

// PUT - Update todo
app.put('/todos/:id', async (req, res) => {
    try {
        const { task, completed } = req.body;
        const id = req.params.id;

        if (!todosCollection) {
            // Use in-memory storage as fallback
            console.log('📝 Updating todo in in-memory storage (MongoDB not connected)');
            const todoIndex = inMemoryTodos.findIndex(todo => todo._id == id);
            if (todoIndex === -1) {
                return res.status(404).json({ error: 'Todo not found' });
            }

            const updateData = { updatedAt: new Date() };
            if (task !== undefined) {
                if (task.trim() === '') {
                    return res.status(400).json({ error: 'Task cannot be empty' });
                }
                updateData.task = task.trim();
            }
            if (completed !== undefined) updateData.completed = completed;

            inMemoryTodos[todoIndex] = { ...inMemoryTodos[todoIndex], ...updateData };
            return res.json(normalizeTodoId(inMemoryTodos[todoIndex]));
        }

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }

        const updateData = { updatedAt: new Date() };
        if (task !== undefined) {
            if (task.trim() === '') {
                return res.status(400).json({ error: 'Task cannot be empty' });
            }
            updateData.task = task.trim();
        }
        if (completed !== undefined) updateData.completed = completed;

        // First check if the document exists
        const existingTodo = await todosCollection.findOne({ _id: new ObjectId(id) });
        if (!existingTodo) {
            console.log('❌ Todo not found for ID:', id);
            return res.status(404).json({ error: 'Todo not found' });
        }

        // Update the document
        const result = await todosCollection.updateOne(
            { _id: new ObjectId(id) },
            { $set: updateData }
        );

        if (result.modifiedCount === 0) {
            console.log('❌ Failed to update todo for ID:', id);
            return res.status(500).json({ error: 'Failed to update todo' });
        }

        // Get the updated document
        const updatedTodo = await todosCollection.findOne({ _id: new ObjectId(id) });
        console.log('✅ Todo updated successfully:', updatedTodo._id);
        res.json(normalizeTodoId(updatedTodo));
    } catch (error) {
        console.error('Error updating todo:', error.message);
        res.status(500).json({ error: 'Failed to update todo' });
    }
});

// DELETE - Delete single todo
app.delete('/todos/:id', async (req, res) => {
    try {
        const id = req.params.id;

        if (!todosCollection) {
            // Use in-memory storage as fallback
            console.log('📝 Deleting todo from in-memory storage (MongoDB not connected)');
            const todoIndex = inMemoryTodos.findIndex(todo => todo._id == id);
            if (todoIndex === -1) {
                return res.status(404).json({ error: 'Todo not found' });
            }

            inMemoryTodos.splice(todoIndex, 1);
            return res.json({ message: 'Todo deleted successfully' });
        }

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }

        const result = await todosCollection.deleteOne({ 
            _id: new ObjectId(id) 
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
        if (!todosCollection) {
            // In-memory fallback
            const deletedCount = inMemoryTodos.length;
            inMemoryTodos = [];
            return res.json({
                message: `${deletedCount} todos deleted successfully`,
                deletedCount
            });
        }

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