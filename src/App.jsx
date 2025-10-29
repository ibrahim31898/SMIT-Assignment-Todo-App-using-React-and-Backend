/* eslint-disable react-refresh/only-export-components */
import { useState, createContext } from 'react'
import Todos from './components/Todos/Todos'
import './App.css'

export const ThemeContext = createContext()

function App() {
  const [theme, setTheme] = useState('light')

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light')
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <div className={theme === 'dark' ? 'dark' : 'light'}>
        <Todos />
      </div>
    </ThemeContext.Provider>
  )
}

export default App