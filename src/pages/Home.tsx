import ModuleCard from '../components/ModuleCard'
import {
  AlertTriangle,
  Target,
  Droplet,
  Activity,
  Layers,
  Eye,
  Microscope,
  FileText,
  BookOpen
} from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Home() {
  const modules = [
    {
      title: 'SJS / TEN',
      description: 'Stevens-Johnson Syndrome and Toxic Epidermal Necrolysis: severe mucocutaneous reactions, drug triggers, and early recognition.',
      icon: <AlertTriangle className="h-6 w-6 text-red-600" />,
      path: '/sjs-ten',
      color: 'bg-red-100 dark:bg-red-900/20'
    },
    {
      title: 'Erythema Multiforme',
      description: 'Target lesions, HSV triggers, and differentiation from SJS/TEN based on mucosal involvement patterns.',
      icon: <Target className="h-6 w-6 text-orange-600" />,
      path: '/erythema-multiforme',
      color: 'bg-orange-100 dark:bg-orange-900/20'
    },
    {
      title: 'Blistering Disorders',
      description: 'Pemphigus Vulgaris vs Bullous Pemphigoid: flaccid vs tense bullae, Nikolsky sign, and autoantibody patterns.',
      icon: <Droplet className="h-6 w-6 text-blue-600" />,
      path: '/blistering-disorders',
      color: 'bg-blue-100 dark:bg-blue-900/20'
    },
    {
      title: 'Erythema Nodosum',
      description: 'Tender red nodules on shins with systemic associations: sarcoidosis, IBD, and post-infectious states.',
      icon: <Activity className="h-6 w-6 text-purple-600" />,
      path: '/erythema-nodosum',
      color: 'bg-purple-100 dark:bg-purple-900/20'
    },
    {
      title: 'Eczema vs Psoriasis',
      description: 'Pattern recognition: flexural vs extensor involvement, scaling patterns, and distribution mapping.',
      icon: <Layers className="h-6 w-6 text-green-600" />,
      path: '/eczema-psoriasis',
      color: 'bg-green-100 dark:bg-green-900/20'
    },
    {
      title: 'Melanoma',
      description: 'ABCDE warning signs, risk factors, and differentiating benign vs malignant pigmented lesions.',
      icon: <Eye className="h-6 w-6 text-gray-800 dark:text-gray-300" />,
      path: '/melanoma',
      color: 'bg-gray-200 dark:bg-gray-700'
    }
  ]

  const quickLinks = [
    {
      title: 'Clinical Cases',
      description: 'Multi-step differential scenarios',
      icon: <Microscope className="h-5 w-5" />,
      path: '/cases',
      color: 'text-indigo-600 dark:text-indigo-400'
    },
    {
      title: 'Assessment',
      description: 'Test your knowledge',
      icon: <FileText className="h-5 w-5" />,
      path: '/assessment',
      color: 'text-pink-600 dark:text-pink-400'
    },
    {
      title: 'Glossary',
      description: 'Dermatology terminology',
      icon: <BookOpen className="h-5 w-5" />,
      path: '/glossary',
      color: 'text-teal-600 dark:text-teal-400'
    }
  ]

  return (
    <div className="max-w-7xl mx-auto">
      {/* Hero Section */}
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
          Master High-Yield Dermatology
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 max-w-3xl mx-auto">
          Learn pattern recognition, morphology mastery, and systemic linkages for dermatologic disorders
          with clinical implications. Evidence-based education for medical professionals.
        </p>
      </div>

      {/* Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        {modules.map((module) => (
          <ModuleCard key={module.path} {...module} />
        ))}
      </div>

      {/* Quick Links */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-12">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Quick Access</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {quickLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className="flex items-start space-x-3 p-4 rounded-lg bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-750 transition-colors"
            >
              <div className={link.color}>
                {link.icon}
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{link.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">{link.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Learning Framework */}
      <div className="bg-gradient-to-br from-red-50 to-pink-50 dark:from-red-900/10 dark:to-pink-900/10 rounded-xl border border-red-200 dark:border-red-800 p-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Dermatologic Reasoning Framework</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="space-y-2">
            <div className="flex items-start space-x-2">
              <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold">1</span>
              <p className="text-gray-700 dark:text-gray-300">Identify <strong>primary lesion</strong> morphology</p>
            </div>
            <div className="flex items-start space-x-2">
              <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold">2</span>
              <p className="text-gray-700 dark:text-gray-300">Assess <strong>distribution</strong> patterns</p>
            </div>
            <div className="flex items-start space-x-2">
              <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold">3</span>
              <p className="text-gray-700 dark:text-gray-300">Evaluate <strong>mucosal involvement</strong></p>
            </div>
            <div className="flex items-start space-x-2">
              <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold">4</span>
              <p className="text-gray-700 dark:text-gray-300">Determine <strong>systemic symptoms</strong></p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-start space-x-2">
              <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold">5</span>
              <p className="text-gray-700 dark:text-gray-300">Identify <strong>triggers</strong> (drugs, infections)</p>
            </div>
            <div className="flex items-start space-x-2">
              <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold">6</span>
              <p className="text-gray-700 dark:text-gray-300">Apply <strong>signature patterns</strong></p>
            </div>
            <div className="flex items-start space-x-2">
              <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold">7</span>
              <p className="text-gray-700 dark:text-gray-300">Determine <strong>severity</strong> (BSA, systemic)</p>
            </div>
            <div className="flex items-start space-x-2">
              <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold">8</span>
              <p className="text-gray-700 dark:text-gray-300">Map to <strong>conceptual management</strong></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
