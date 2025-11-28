import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { useEffect } from 'react'
import { useThemeStore } from './store/themeStore'
import Layout from './components/Layout'
import Home from './pages/Home'
import SJSTENModule from './pages/modules/SJSTENModule'
import ErythemaMultiformeModule from './pages/modules/ErythemaMultiformeModule'
import BlisteringDisordersModule from './pages/modules/BlisteringDisordersModule'
import ErythemaNodosumModule from './pages/modules/ErythemaNodosumModule'
import EczemaPsoriasisModule from './pages/modules/EczemaPsoriasisModule'
import MelanomaModule from './pages/modules/MelanomaModule'
import Cases from './pages/Cases'
import Assessment from './pages/Assessment'
import Glossary from './pages/Glossary'
import Settings from './pages/Settings'

function App() {
  const { theme, initializeTheme } = useThemeStore()

  useEffect(() => {
    initializeTheme()
  }, [initializeTheme])

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [theme])

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/sjs-ten" element={<SJSTENModule />} />
          <Route path="/erythema-multiforme" element={<ErythemaMultiformeModule />} />
          <Route path="/blistering-disorders" element={<BlisteringDisordersModule />} />
          <Route path="/erythema-nodosum" element={<ErythemaNodosumModule />} />
          <Route path="/eczema-psoriasis" element={<EczemaPsoriasisModule />} />
          <Route path="/melanoma" element={<MelanomaModule />} />
          <Route path="/cases" element={<Cases />} />
          <Route path="/assessment" element={<Assessment />} />
          <Route path="/glossary" element={<Glossary />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </Layout>
    </Router>
  )
}

export default App
