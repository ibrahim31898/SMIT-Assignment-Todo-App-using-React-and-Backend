import React, { useEffect, useState, useContext } from 'react'
import { ThemeContext } from '../../App'

const Todos = () => {
    const [todos, setTodos] = useState([])
    const [inputValue, setInputValue] = useState('')
    const [editingId, setEditingId] = useState(null)
    const [editValue, setEditValue] = useState('')
    const [loading, setLoading] = useState(false)
    const { theme, toggleTheme } = useContext(ThemeContext)

    const API_BASE = 'http://localhost:3000'

    // Fetch all todos
    async function getTodos() {
        setLoading(true)
        try {
            const response = await fetch(`${API_BASE}/todos`)
            if (!response.ok) throw new Error('Failed to fetch')
            const data = await response.json()
            setTodos(Array.isArray(data) ? data : [])
        } catch (error) {
            console.error('Error fetching todos:', error)
            setTodos([])
        } finally {
            setLoading(false)
        }
    }

    // Add new todo
    async function addTodo() {
        if (!inputValue.trim()) {
            alert('Please enter a task!')
            return
        }
        
        try {
            const newTodo = { 
                task: inputValue.trim(), 
                completed: false 
            }
            const response = await fetch(`${API_BASE}/todos`, {
                method: 'POST',
                body: JSON.stringify(newTodo),
                headers: { 'Content-Type': 'application/json' }
            })
            
            if (!response.ok) throw new Error('Failed to add todo')
            
            const data = await response.json()
            setTodos(prev => [...prev, data])
            setInputValue('')
        } catch (error) {
            console.error('Error adding todo:', error)
            alert('Failed to add task')
        }
    }

    // Delete specific todo
    async function deleteTodo(id) {
        if (!window.confirm('Delete this task?')) return
        
        try {
            const response = await fetch(`${API_BASE}/todos/${id}`, {
                method: 'DELETE'
            })
            
            if (!response.ok) throw new Error('Failed to delete')
            
            setTodos(prev => prev.filter(todo => String(todo._id) !== String(id)))
        } catch (error) {
            console.error('Error deleting todo:', error)
            alert('Failed to delete task')
        }
    }

    // Delete all todos
    async function deleteAllTodos() {
        if (!window.confirm('Are you sure you want to delete ALL tasks? This cannot be undone!')) return
        
        try {
            const response = await fetch(`${API_BASE}/todos`, {
                method: 'DELETE'
            })
            
            if (!response.ok) throw new Error('Failed to delete all')
            
            setTodos([])
        } catch (error) {
            console.error('Error deleting all todos:', error)
            alert('Failed to delete all tasks')
        }
    }

    // Update todo
    async function updateTodo(id) {
        if (!editValue.trim()) {
            alert('Task cannot be empty!')
            return
        }
        
        try {
            const response = await fetch(`${API_BASE}/todos/${id}`, {
                method: 'PUT',
                body: JSON.stringify({ task: editValue.trim() }),
                headers: { 'Content-Type': 'application/json' }
            })
            
            if (!response.ok) throw new Error('Failed to update')
            
            const data = await response.json()
            setTodos(prev => prev.map(todo => String(todo._id) === String(id) ? data : todo))
            setEditingId(null)
            setEditValue('')
        } catch (error) {
            console.error('Error updating todo:', error)
            alert('Failed to update task')
        }
    }

    // Toggle completion
    async function toggleComplete(id, completed) {
        try {
            const response = await fetch(`${API_BASE}/todos/${id}`, {
                method: 'PUT',
                body: JSON.stringify({ completed: !completed }),
                headers: { 'Content-Type': 'application/json' }
            })
            
            if (!response.ok) throw new Error('Failed to update')
            
            const data = await response.json()
            setTodos(prev => prev.map(todo => String(todo._id) === String(id) ? data : todo))
        } catch (error) {
            console.error('Error toggling completion:', error)
        }
    }

    // Handle Enter key press
    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            addTodo()
        }
    }

    const handleEditKeyPress = (e, id) => {
        if (e.key === 'Enter') {
            updateTodo(id)
        } else if (e.key === 'Escape') {
            setEditingId(null)
            setEditValue('')
        }
    }

    useEffect(() => {
        getTodos()
    }, [])

    const completedCount = todos.filter(t => t.completed).length
    const pendingCount = todos.filter(t => !t.completed).length

    return (
        <div className={`min-h-screen transition-all duration-500 flex flex-col ${
            theme === 'dark' 
                ? 'bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900' 
                : 'bg-gradient-to-br from-purple-400 via-pink-500 to-red-500'
        } p-4 sm:p-8`}>
            <div className="max-w-4xl mx-auto w-full flex-1 flex flex-col">
                {/* Header with Theme Toggle */}
                <div className="flex justify-between items-center mb-8 animate-fadeIn">
                    <div>
                        <h1 className={`text-4xl sm:text-6xl font-bold ${
                            theme === 'dark' ? 'text-white' : 'text-white'
                        } drop-shadow-lg`}>
                            ✨ My Tasks
                        </h1>
                        <p className={`text-sm mt-2 ${
                            theme === 'dark' ? 'text-gray-300' : 'text-white/80'
                        }`}>
                            Stay organized and productive
                        </p>
                    </div>
                    <button
                        onClick={toggleTheme}
                        className={`p-3 sm:p-4 rounded-full transition-all duration-300 transform hover:scale-110 shadow-lg ${
                            theme === 'dark'
                                ? 'bg-yellow-400 text-gray-900 hover:bg-yellow-300'
                                : 'bg-gray-800 text-yellow-400 hover:bg-gray-700'
                        }`}
                        aria-label="Toggle theme"
                    >
                        <span className="text-2xl">
                            {theme === 'dark' ? '☀️' : '🌙'}
                        </span>
                    </button>
                </div>

                {/* Main Card */}
                <div className={`rounded-3xl shadow-2xl p-6 sm:p-8 backdrop-blur-lg animate-fadeIn flex-1 flex flex-col ${
                    theme === 'dark'
                        ? 'bg-gray-800/50 border border-purple-500/30'
                        : 'bg-white/95'
                }`}>
                    {/* Input Section */}
                    <div className="flex flex-col sm:flex-row gap-3 mb-6">
                        <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Add a new task... (Press Enter)"
                            className={`flex-1 px-4 py-3 sm:py-4 rounded-xl border-2 outline-none transition-all duration-300 text-base sm:text-lg ${
                                theme === 'dark'
                                    ? 'bg-gray-700 border-purple-500 text-white placeholder-gray-400 focus:border-pink-500'
                                    : 'bg-white border-purple-300 text-gray-800 focus:border-purple-500'
                            } focus:ring-4 focus:ring-purple-200`}
                        />
                        <button
                            onClick={addTodo}
                            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl font-semibold transform hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-xl whitespace-nowrap text-base sm:text-lg"
                        >
                            ➕ Add Task
                        </button>
                    </div>

                    {/* Delete All Button */}
                    {todos.length > 0 && (
                        <div className="mb-6 flex justify-end">
                            <button
                                onClick={deleteAllTodos}
                                className="bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-xl font-semibold transform hover:scale-105 transition-all duration-300 shadow-lg text-sm sm:text-base"
                            >
                                🗑️ Delete All
                            </button>
                        </div>
                    )}

                    {/* Loading State */}
                    {loading && (
                        <div className="flex justify-center items-center py-12">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
                        </div>
                    )}

                    {/* Todos List */}
                    {!loading && (
                        <div className="space-y-3 sm:space-y-4 flex-1 overflow-y-auto pr-2 custom-scrollbar">
                            {todos.length === 0 ? (
                                <div className="text-center py-12 sm:py-16 flex items-center justify-center">
                                    <div>
                                        <p className={`text-2xl sm:text-3xl font-bold mb-4 ${
                                            theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                                        }`}>
                                            🎯 No tasks yet
                                        </p>
                                        <p className={`text-base sm:text-lg ${
                                            theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                                        }`}>
                                            Add one to get started!
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                todos.map((todo, index) => (
                                    <div
                                        key={todo._id}
                                        className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 sm:p-4 rounded-xl transition-all duration-300 transform hover:scale-102 hover:shadow-lg animate-slideIn ${
                                            theme === 'dark'
                                                ? 'bg-gray-700/50 hover:bg-gray-700'
                                                : 'bg-gray-50 hover:bg-gray-100'
                                        }`}
                                        style={{ animationDelay: `${index * 0.1}s` }}
                                    >
                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                            <input
                                                type="checkbox"
                                                checked={todo.completed}
                                                onChange={() => toggleComplete(todo._id, todo.completed)}
                                                className="w-5 h-5 sm:w-6 sm:h-6 accent-purple-500 cursor-pointer transform hover:scale-110 transition-transform flex-shrink-0"
                                            />
                                            {editingId === todo._id ? (
                                                <input
                                                    type="text"
                                                    value={editValue}
                                                    onChange={(e) => setEditValue(e.target.value)}
                                                    onKeyDown={(e) => handleEditKeyPress(e, todo._id)}
                                                    className={`flex-1 px-3 py-2 rounded-lg border-2 outline-none text-base sm:text-lg ${
                                                        theme === 'dark'
                                                            ? 'bg-gray-600 border-purple-500 text-white'
                                                            : 'bg-white border-purple-300 text-gray-800'
                                                    }`}
                                                    autoFocus
                                                />
                                            ) : (
                                                <span
                                                    className={`text-base sm:text-lg break-words ${
                                                        todo.completed
                                                            ? 'line-through opacity-50'
                                                            : ''
                                                    } ${theme === 'dark' ? 'text-white' : 'text-gray-800'}`}
                                                >
                                                    {todo.task}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex gap-2 flex-shrink-0 self-end sm:self-auto">
                                            {editingId === todo._id ? (
                                                <>
                                                    <button
                                                        onClick={() => updateTodo(todo._id)}
                                                        className="bg-green-500 hover:bg-green-600 text-white p-2 sm:p-2.5 rounded-lg transform hover:scale-110 transition-all duration-300 flex-shrink-0"
                                                        title="Save"
                                                    >
                                                        ✓
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            setEditingId(null)
                                                            setEditValue('')
                                                        }}
                                                        className="bg-gray-500 hover:bg-gray-600 text-white p-2 sm:p-2.5 rounded-lg transform hover:scale-110 transition-all duration-300 flex-shrink-0"
                                                        title="Cancel"
                                                    >
                                                        ✕
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button
                                                        onClick={() => {
                                                            setEditingId(todo._id)
                                                            setEditValue(todo.task)
                                                        }}
                                                        className="bg-blue-500 hover:bg-blue-600 text-white p-2 sm:p-2.5 rounded-lg transform hover:scale-110 transition-all duration-300 flex-shrink-0"
                                                        title="Edit"
                                                    >
                                                        ✏️
                                                    </button>
                                                    <button
                                                        onClick={() => deleteTodo(todo._id)}
                                                        className="bg-red-500 hover:bg-red-600 text-white p-2 sm:p-2.5 rounded-lg transform hover:scale-110 transition-all duration-300 flex-shrink-0"
                                                        title="Delete"
                                                    >
                                                        🗑️
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {/* Stats Section */}
                    {todos.length > 0 && !loading && (
                        <div className={`mt-6 p-4 sm:p-6 rounded-xl border-2 transition-all duration-300 ${
                            theme === 'dark'
                                ? 'bg-gray-700/30 border-purple-500/30'
                                : 'bg-purple-50 border-purple-200'
                        }`}>
                            <div className="grid grid-cols-3 gap-3 sm:gap-4 text-center">
                                <div className="transform hover:scale-105 transition-transform">
                                    <p className={`text-2xl sm:text-4xl font-bold ${
                                        theme === 'dark' ? 'text-purple-400' : 'text-purple-600'
                                    }`}>
                                        {todos.length}
                                    </p>
                                    <p className={`text-xs sm:text-sm mt-1 ${
                                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                    }`}>
                                        Total
                                    </p>
                                </div>
                                <div className="transform hover:scale-105 transition-transform">
                                    <p className={`text-2xl sm:text-4xl font-bold ${
                                        theme === 'dark' ? 'text-green-400' : 'text-green-600'
                                    }`}>
                                        {completedCount}
                                    </p>
                                    <p className={`text-xs sm:text-sm mt-1 ${
                                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                    }`}>
                                        Done
                                    </p>
                                </div>
                                <div className="transform hover:scale-105 transition-transform">
                                    <p className={`text-2xl sm:text-4xl font-bold ${
                                        theme === 'dark' ? 'text-orange-400' : 'text-orange-600'
                                    }`}>
                                        {pendingCount}
                                    </p>
                                    <p className={`text-xs sm:text-sm mt-1 ${
                                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                    }`}>
                                        Pending
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 8px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: ${theme === 'dark' ? '#a78bfa' : '#c084fc'};
                    border-radius: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: ${theme === 'dark' ? '#9f7aea' : '#b565f5'};
                }
            `}</style>
        </div>
    )
}

export default Todos