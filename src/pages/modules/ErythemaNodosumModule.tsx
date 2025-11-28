import { useState } from 'react'
import { Activity, Info, CheckCircle2 } from 'lucide-react'

export default function ErythemaNodosumModule() {
  const [selectedCase, setSelectedCase] = useState<number | null>(null)

  const cases = [
    {
      id: 1,
      presentation: 'Tender red nodules on anterior shins. Recent URI. No systemic symptoms. Self-limited course.',
      distribution: 'bilateral anterior shins',
      trigger: 'Post-streptococcal infection',
      systemic: 'Recent URI',
      interpretation: 'Post-infectious erythema nodosum'
    },
    {
      id: 2,
      presentation: '35-year-old with tender shin nodules, bilateral hilar adenopathy, and arthralgias. No fever.',
      distribution: 'bilateral shins',
      trigger: 'Sarcoidosis (Löfgren syndrome)',
      systemic: 'Hilar adenopathy, arthralgias',
      interpretation: 'Sarcoidosis-associated EN (consider Löfgren syndrome)'
    },
    {
      id: 3,
      presentation: 'Painful nodules on lower legs with chronic diarrhea and abdominal pain. Weight loss noted.',
      distribution: 'bilateral lower legs',
      trigger: 'Inflammatory bowel disease',
      systemic: 'Chronic diarrhea, abdominal pain, weight loss',
      interpretation: 'IBD-associated erythema nodosum'
    }
  ]

  const systemicAssociations = [
    {
      category: 'Infections',
      examples: ['Streptococcal pharyngitis', 'Tuberculosis', 'Coccidioidomycosis', 'Histoplasmosis'],
      icon: '🦠'
    },
    {
      category: 'Autoimmune/Inflammatory',
      examples: ['Sarcoidosis', 'Inflammatory bowel disease (IBD)', 'Behçet disease'],
      icon: '🔬'
    },
    {
      category: 'Medications',
      examples: ['Oral contraceptives', 'Sulfonamides', 'Penicillins'],
      icon: '💊'
    },
    {
      category: 'Pregnancy',
      examples: ['Pregnancy-associated'],
      icon: '👶'
    },
    {
      category: 'Malignancy',
      examples: ['Lymphoma', 'Leukemia (rare)'],
      icon: '⚠️'
    }
  ]

  const clinicalFeatures = [
    {
      title: 'Classic Distribution',
      description: 'Bilateral, symmetric tender nodules on anterior shins (pretibial). May extend to thighs.',
      icon: <Info className="h-5 w-5 text-purple-500" />
    },
    {
      title: 'Morphology',
      description: 'Erythematous, tender, subcutaneous nodules 1-5 cm. Bruise-like appearance as they heal.',
      icon: <Activity className="h-5 w-5 text-purple-500" />
    },
    {
      title: 'Course',
      description: 'Self-limited, typically resolves in 3-6 weeks without scarring or ulceration.',
      icon: <CheckCircle2 className="h-5 w-5 text-green-500" />
    },
    {
      title: 'Systemic Clue',
      description: 'Often signals underlying systemic disease - work-up guided by clinical context.',
      icon: <Info className="h-5 w-5 text-blue-500" />
    }
  ]

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 rounded-lg bg-purple-100 dark:bg-purple-900/20">
            <Activity className="h-8 w-8 text-purple-600" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              Erythema Nodosum
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Panniculitis with systemic associations
            </p>
          </div>
        </div>
      </div>

      {/* Overview */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Overview</h2>
        <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
          Erythema nodosum (EN) is the most common form of panniculitis (inflammation of subcutaneous fat).
          It presents as tender, erythematous nodules, classically on the anterior shins. EN is often a
          reaction to systemic conditions and serves as an important clinical clue to underlying disease.
        </p>
        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
          <h3 className="font-semibold text-purple-900 dark:text-purple-300 mb-2">Key Concept</h3>
          <p className="text-sm text-purple-800 dark:text-purple-400">
            Erythema nodosum is a <strong>reactive process</strong> - identifying the underlying trigger
            is essential for proper management and prognosis.
          </p>
        </div>
      </div>

      {/* Clinical Features */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Clinical Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {clinicalFeatures.map((feature, idx) => (
            <div key={idx} className="flex items-start space-x-3 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
              {feature.icon}
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{feature.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Distribution Diagram */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Classic Distribution</h2>
        <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-8 border border-purple-200 dark:border-purple-800">
          <div className="text-center mb-6">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Bilateral Anterior Shin Distribution</p>
            <div className="flex justify-center space-x-8">
              {/* Left leg */}
              <div className="relative">
                <div className="w-20 h-48 bg-gradient-to-b from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 rounded-full"></div>
                <div className="absolute top-16 left-1/2 transform -translate-x-1/2 w-6 h-6 bg-red-500 rounded-full"></div>
                <div className="absolute top-24 left-1/2 transform -translate-x-1/2 w-5 h-5 bg-red-500 rounded-full"></div>
                <div className="absolute top-32 left-1/2 transform -translate-x-1/2 w-6 h-6 bg-red-500 rounded-full"></div>
                <p className="text-center mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">Left</p>
              </div>
              {/* Right leg */}
              <div className="relative">
                <div className="w-20 h-48 bg-gradient-to-b from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 rounded-full"></div>
                <div className="absolute top-16 left-1/2 transform -translate-x-1/2 w-6 h-6 bg-red-500 rounded-full"></div>
                <div className="absolute top-24 left-1/2 transform -translate-x-1/2 w-5 h-5 bg-red-500 rounded-full"></div>
                <div className="absolute top-32 left-1/2 transform -translate-x-1/2 w-6 h-6 bg-red-500 rounded-full"></div>
                <p className="text-center mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">Right</p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-center space-x-2">
              <div className="w-4 h-4 bg-red-500 rounded-full"></div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Tender erythematous nodules</span>
            </div>
          </div>
        </div>
      </div>

      {/* Systemic Associations */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Systemic Associations</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Common underlying conditions associated with erythema nodosum
        </p>
        <div className="space-y-4">
          {systemicAssociations.map((assoc, idx) => (
            <div key={idx} className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-3">
                <span className="text-2xl">{assoc.icon}</span>
                <h3 className="font-semibold text-gray-900 dark:text-white">{assoc.category}</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {assoc.examples.map((example, exIdx) => (
                  <span key={exIdx} className="text-xs px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-900 dark:text-purple-300 rounded-full">
                    {example}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Cases */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Interactive Case Mapper</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Identify the likely underlying cause based on clinical context
        </p>
        <div className="space-y-4">
          {cases.map((caseItem) => (
            <div key={caseItem.id}>
              <button
                onClick={() => setSelectedCase(selectedCase === caseItem.id ? null : caseItem.id)}
                className="w-full text-left p-4 bg-gray-50 dark:bg-gray-900 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-850 transition-colors border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Case {caseItem.id}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{caseItem.presentation}</p>
                  </div>
                </div>
              </button>

              {selectedCase === caseItem.id && (
                <div className="mt-2 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-3">Clinical Analysis</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 min-w-[140px]">Distribution:</span>
                      <span className="text-blue-700 dark:text-blue-300">{caseItem.distribution}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 min-w-[140px]">Systemic Clues:</span>
                      <span className="text-blue-700 dark:text-blue-300">{caseItem.systemic}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 min-w-[140px]">Likely Trigger:</span>
                      <span className="text-blue-700 dark:text-blue-300">{caseItem.trigger}</span>
                    </div>
                    <div className="mt-4 pt-4 border-t border-blue-300 dark:border-blue-700">
                      <p className="font-semibold text-blue-900 dark:text-blue-300">{caseItem.interpretation}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Educational Disclaimer */}
      <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800 p-4">
        <p className="text-sm text-yellow-800 dark:text-yellow-300">
          <strong>Educational Purposes Only:</strong> This module is for educational purposes only.
          Proper evaluation includes identifying and treating underlying causes.
        </p>
      </div>
    </div>
  )
}
