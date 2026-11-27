// src/App.jsx
import { useState, useEffect } from 'react'
import { SEED_COMPLAINTS, loadComplaints, saveComplaints } from './data.js'
import StudentScreen from './StudentScreen.jsx'
import WardenScreen from './WardenScreen.jsx'
import WorkerScreen from './WorkerScreen.jsx'

const TABS = ['Student', 'Warden Dashboard', 'Worker']

function App() {
  const [activeTab, setActiveTab] = useState('Student')

  // Load saved complaints once, when the app starts.
  const [complaints, setComplaints] = useState(loadComplaints)

  // Every time complaints change, save them to localStorage.
  useEffect(() => {
    saveComplaints(complaints)
  }, [complaints])

  // Called by the Student screen. New complaints start as Open and unassigned.
  function addComplaint(details) {
    const newComplaint = {
      id: 'c' + Date.now(),
      ...details,
      workerId: null,
      status: 'Open',
      createdAt: new Date().toISOString(),
    }
    setComplaints((previous) => [newComplaint, ...previous])
  }

  // Called by the Worker screen.
  function markFixed(complaintId) {
    setComplaints((previous) =>
      previous.map((c) => (c.id === complaintId ? { ...c, status: 'Fixed' } : c)),
    )
  }

  // Puts the app back to the starting demo data.
  function resetDemoData() {
    setComplaints(SEED_COMPLAINTS)
  }

  return (
    <>
      <header className="app-header">
        <h1>FixFlow</h1>
        <p>Speak it. Log it. Fix it.</p>
      </header>

      <nav className="tabs">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className={tab === activeTab ? 'tab active' : 'tab'}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </nav>

      <main>
        {activeTab === 'Student' && <StudentScreen onSubmit={addComplaint} />}
        {activeTab === 'Warden Dashboard' && <WardenScreen complaints={complaints} />}
        {activeTab === 'Worker' && <WorkerScreen complaints={complaints} onMarkFixed={markFixed} />}
      </main>

      <footer style={{ marginTop: 32, textAlign: 'center' }}>
        <button type="button" className="btn" onClick={resetDemoData}>
          Reset demo data
        </button>
      </footer>
    </>
  )
}

export default App