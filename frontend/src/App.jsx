import { BrowserRouter, Routes, Route } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import RoastPage from './pages/RoastPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/roast" element={<RoastPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
