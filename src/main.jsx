
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)


async function testConnection() {
  try {
    const { apiFetch } = await import("./api.js");

    const response = await apiFetch("/api/session");

    console.log("Session:", await response.json());

  } catch (error) {
    console.error("Connection failed:", error.message);
  }
}

testConnection();