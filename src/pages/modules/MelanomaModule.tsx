import { useState } from 'react'
import { Eye, AlertTriangle, Info, CheckCircle2 } from 'lucide-react'

interface ABCDEScore {
  asymmetry: boolean
  border: boolean
  color: boolean
  diameter: boolean
  evolution: boolean
}

export default function MelanomaModule() {
  const [selectedCase, setSelectedCase] = useState<number | null>(null)
  const [abcdeInputs, setAbcdeInputs] = useState<ABCDEScore>({
    asymmetry: false,
    border: false,
    color: false,
    diameter: false,
    evolution: false
  })

  const cases = [
    {
      id: 1,
      presentation: 'Asymmetric pigmented lesion with irregular borders and multiple colors (brown, black, blue). Diameter 9mm. Patient reports recent growth.',
      asymmetry: true,
      border: true,
      color: true,
      diameter: true,
      evolution: true,
      riskLevel: 'High Risk',
      recommendation: 'Urgent dermatology evaluation recommended'
    },
    {
      id: 2,
      presentation: 'Symmetric brown macule with regular borders and uniform color. 4mm diameter. Stable for years.',
      asymmetry: false,
      border: false,
      color: false,
      diameter: false,
      evolution: false,
      riskLevel: 'Low Risk',
      recommendation: 'Likely benign, routine monitoring'
    },
    {
      id: 3,
      presentation: 'Lesion with one half darker than the other. Slightly irregular border. Brown and black coloring. 7mm. No reported change.',
      asymmetry: true,
      border: true,
      color: true,
      diameter: false,
      evolution: false,
      riskLevel: 'Moderate Risk',
      recommendation: 'Dermatology evaluation recommended'
    }
  ]

  const abcdeDetails = [
    {
      letter: 'A',
      title: 'Asymmetry',
      description: 'One half of the lesion does not match the other half',
      benign: 'Symmetric',
      concerning: 'Asymmetric in shape or color',
      icon: '⚖️'
    },
    {
      letter: 'B',
      title: 'Border',
      description: 'Irregular, scalloped, or poorly defined edges',
      benign: 'Smooth, well-defined borders',
      concerning: 'Irregular, notched, or blurred borders',
      icon: '🔲'
    },
    {
      letter: 'C',
      title: 'Color',
      description: 'Varied colors or uneven distribution of color',
      benign: 'Uniform color (single shade of brown)',
      concerning: 'Multiple colors (brown, black, red, white, blue)',
      icon: '🎨'
    },
    {
      letter: 'D',
      title: 'Diameter',
      description: 'Greater than 6mm (size of a pencil eraser)',
      benign: '<6mm',
      concerning: '>6mm (though melanomas can be smaller)',
      icon: '📏'
    },
    {
      letter: 'E',
      title: 'Evolution',
      description: 'Changes in size, shape, color, elevation, or new symptoms',
      benign: 'Stable over time',
      concerning: 'Changing or new symptoms (itching, bleeding)',
      icon: '📈'
    }
  ]

  const riskFactors = [
    'UV exposure history (sun, tanning beds)',
    'Fair skin, light hair, light eyes',
    'History of sunburns',
    'Family history of melanoma',
    'Personal history of melanoma',
    'Large number of moles (>50)',
    'Atypical/dysplastic nevi',
    'Immunosuppression'
  ]

  const calculateRisk = (score: ABCDEScore) => {
    const positiveCount = Object.values(score).filter(v => v).length
    if (positiveCount >= 3) return { level: 'High Risk', color: 'bg-red-600' }
    if (positiveCount >= 1) return { level: 'Moderate Risk', color: 'bg-yellow-600' }
    return { level: 'Low Risk', color: 'bg-green-600' }
  }

  const currentRisk = calculateRisk(abcdeInputs)

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 rounded-lg bg-gray-200 dark:bg-gray-700">
            <Eye className="h-8 w-8 text-gray-800 dark:text-gray-300" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              Melanoma Recognition
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              ABCDE warning signs and risk assessment
            </p>
          </div>
        </div>
      </div>

      {/* Overview */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <div className="flex items-start space-x-3 mb-4">
          <AlertTriangle className="h-6 w-6 text-red-500 flex-shrink-0 mt-1" />
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Overview</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Melanoma is the most dangerous form of skin cancer. Early detection is critical for successful
              outcomes. The ABCDE criteria provide a systematic approach to identifying suspicious pigmented
              lesions that warrant further evaluation.
            </p>
          </div>
        </div>
      </div>

      {/* ABCDE Criteria */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">ABCDE Criteria</h2>
        <div className="space-y-4">
          {abcdeDetails.map((item) => (
            <div key={item.letter} className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                    <span className="text-2xl font-bold text-red-600 dark:text-red-400">{item.letter}</span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-xl">{item.icon}</span>
                    <h3 className="font-bold text-gray-900 dark:text-white">{item.title}</h3>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{item.description}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="flex items-start space-x-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-green-900 dark:text-green-300">Benign Feature:</p>
                        <p className="text-xs text-green-700 dark:text-green-400">{item.benign}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-2">
                      <AlertTriangle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-red-900 dark:text-red-300">Concerning Feature:</p>
                        <p className="text-xs text-red-700 dark:text-red-400">{item.concerning}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive ABCDE Analyzer */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Interactive ABCDE Analyzer</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Select concerning features to see risk assessment (educational purposes only)
        </p>
        <div className="space-y-4 mb-6">
          {Object.entries(abcdeInputs).map(([key, value]) => (
            <label key={key} className="flex items-center space-x-3 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-850 transition-colors">
              <input
                type="checkbox"
                checked={value}
                onChange={(e) => setAbcdeInputs({ ...abcdeInputs, [key]: e.target.checked })}
                className="w-5 h-5 text-red-600 border-gray-300 rounded focus:ring-red-500"
              />
              <span className="flex-1 font-medium text-gray-900 dark:text-white capitalize">
                {key === 'evolution' ? 'Evolution (Changing)' : key}
              </span>
            </label>
          ))}
        </div>
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-850 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Risk Assessment</h3>
          <div className="flex items-center space-x-3">
            <span className={`px-4 py-2 rounded-lg text-white font-semibold ${currentRisk.color}`}>
              {currentRisk.level}
            </span>
            <p className="text-sm text-gray-700 dark:text-gray-300">
              {currentRisk.level === 'High Risk' && 'Multiple concerning features present. Professional evaluation strongly recommended.'}
              {currentRisk.level === 'Moderate Risk' && 'Some concerning features present. Professional evaluation recommended.'}
              {currentRisk.level === 'Low Risk' && 'No concerning features selected. Continue routine skin monitoring.'}
            </p>
          </div>
        </div>
      </div>

      {/* Risk Factors */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Melanoma Risk Factors</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {riskFactors.map((factor, idx) => (
            <div key={idx} className="flex items-center space-x-2 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
              <Info className="h-4 w-4 text-amber-600 flex-shrink-0" />
              <span className="text-sm text-gray-700 dark:text-gray-300">{factor}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Cases */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Interactive Case Scenarios</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Evaluate lesions using ABCDE criteria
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
                  <div className="ml-4">
                    <span className={`text-xs px-3 py-1 rounded-full text-white ${
                      caseItem.riskLevel === 'High Risk' ? 'bg-red-600' :
                      caseItem.riskLevel === 'Moderate Risk' ? 'bg-yellow-600' : 'bg-green-600'
                    }`}>
                      {caseItem.riskLevel}
                    </span>
                  </div>
                </div>
              </button>

              {selectedCase === caseItem.id && (
                <div className="mt-2 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-3">ABCDE Analysis</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 w-28">Asymmetry:</span>
                      <span className={`px-2 py-1 rounded ${caseItem.asymmetry ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'}`}>
                        {caseItem.asymmetry ? 'Present' : 'Absent'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 w-28">Border:</span>
                      <span className={`px-2 py-1 rounded ${caseItem.border ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'}`}>
                        {caseItem.border ? 'Irregular' : 'Regular'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 w-28">Color:</span>
                      <span className={`px-2 py-1 rounded ${caseItem.color ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'}`}>
                        {caseItem.color ? 'Variegated' : 'Uniform'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 w-28">Diameter:</span>
                      <span className={`px-2 py-1 rounded ${caseItem.diameter ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'}`}>
                        {caseItem.diameter ? '>6mm' : '<6mm'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 w-28">Evolution:</span>
                      <span className={`px-2 py-1 rounded ${caseItem.evolution ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'}`}>
                        {caseItem.evolution ? 'Changing' : 'Stable'}
                      </span>
                    </div>
                    <div className="mt-4 pt-4 border-t border-blue-300 dark:border-blue-700">
                      <p className="font-semibold text-blue-900 dark:text-blue-300 mb-2">{caseItem.recommendation}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Critical Warning */}
      <div className="bg-red-50 dark:bg-red-900/20 rounded-lg border-2 border-red-300 dark:border-red-700 p-6">
        <div className="flex items-start space-x-3">
          <AlertTriangle className="h-6 w-6 text-red-600 flex-shrink-0" />
          <div>
            <h3 className="font-bold text-red-900 dark:text-red-300 mb-2">CRITICAL SAFETY DISCLAIMER</h3>
            <p className="text-sm text-red-800 dark:text-red-400 mb-3">
              This educational tool does NOT diagnose melanoma or replace professional medical evaluation.
              ANY concerning skin lesion should be evaluated by a qualified healthcare provider.
            </p>
            <p className="text-sm text-red-800 dark:text-red-400 font-semibold">
              When in doubt, get it checked out. Early detection saves lives.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
