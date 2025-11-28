import { useState } from 'react'
import { Target, Info, CheckCircle2 } from 'lucide-react'

export default function ErythemaMultiformeModule() {
  const [selectedCase, setSelectedCase] = useState<number | null>(null)

  const cases = [
    {
      id: 1,
      presentation: 'Target lesions with three distinct zones on palms and forearms. No mucosal involvement. Recent cold sore.',
      targetLesions: true,
      mucosalInvolvement: false,
      trigger: 'HSV',
      classification: 'EM minor',
      zones: 3
    },
    {
      id: 2,
      presentation: 'Target lesions involving palms, soles, and trunk. Mild oral erosions present. History of recurrent HSV.',
      targetLesions: true,
      mucosalInvolvement: true,
      trigger: 'HSV',
      classification: 'EM major',
      zones: 3
    },
    {
      id: 3,
      presentation: 'Raised, edematous target lesions on extremities. Two-zone appearance. No mucosal findings.',
      targetLesions: true,
      mucosalInvolvement: false,
      trigger: 'Unknown',
      classification: 'EM minor',
      zones: 2
    }
  ]

  const keyFeatures = [
    {
      title: 'Classic Target Lesions',
      description: 'Three concentric zones: dark center, pale middle ring, red outer ring. Pathognomonic for EM.',
      icon: <Target className="h-5 w-5 text-orange-500" />
    },
    {
      title: 'Distribution',
      description: 'Typically acral (palms, soles, extensor surfaces). Symmetric distribution.',
      icon: <Info className="h-5 w-5 text-blue-500" />
    },
    {
      title: 'EM Minor vs Major',
      description: 'EM minor: no/minimal mucosal involvement. EM major: one or more mucous membranes involved.',
      icon: <Info className="h-5 w-5 text-blue-500" />
    },
    {
      title: 'vs SJS/TEN',
      description: 'EM has true target lesions and limited mucosal involvement. SJS/TEN has extensive mucosal involvement.',
      icon: <CheckCircle2 className="h-5 w-5 text-green-500" />
    }
  ]

  const commonTriggers = [
    'HSV (most common)',
    'Mycoplasma pneumoniae',
    'Other infections',
    'Medications (less common)',
    'Idiopathic'
  ]

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 rounded-lg bg-orange-100 dark:bg-orange-900/20">
            <Target className="h-8 w-8 text-orange-600" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              Erythema Multiforme
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Immune-mediated reaction with characteristic target lesions
            </p>
          </div>
        </div>
      </div>

      {/* Overview */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Overview</h2>
        <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
          Erythema multiforme (EM) is an acute, self-limited immune-mediated condition characterized by
          distinctive target lesions. It is most commonly triggered by infections, particularly HSV.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4 border border-orange-200 dark:border-orange-800">
            <h3 className="font-semibold text-orange-900 dark:text-orange-300 mb-2">EM Minor</h3>
            <p className="text-sm text-orange-800 dark:text-orange-400">
              Target lesions with no or minimal mucosal involvement (≤1 site)
            </p>
          </div>
          <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4 border border-orange-200 dark:border-orange-800">
            <h3 className="font-semibold text-orange-900 dark:text-orange-300 mb-2">EM Major</h3>
            <p className="text-sm text-orange-800 dark:text-orange-400">
              Target lesions with involvement of ≥1 mucous membrane
            </p>
          </div>
        </div>
      </div>

      {/* Target Lesion Visualizer */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Target Lesion Morphology</h2>
        <div className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-lg p-8 border border-orange-200 dark:border-orange-800">
          <div className="flex items-center justify-center mb-6">
            <div className="relative">
              {/* Outer ring */}
              <div className="w-48 h-48 rounded-full bg-red-400 flex items-center justify-center">
                {/* Middle ring */}
                <div className="w-32 h-32 rounded-full bg-pink-100 flex items-center justify-center">
                  {/* Center */}
                  <div className="w-16 h-16 rounded-full bg-red-700"></div>
                </div>
              </div>
            </div>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex items-center space-x-3">
              <div className="w-6 h-6 rounded-full bg-red-700 flex-shrink-0"></div>
              <div>
                <span className="font-semibold text-gray-900 dark:text-white">Zone 1 (Center): </span>
                <span className="text-gray-700 dark:text-gray-300">Dark center (dusky, vesicular, or necrotic)</span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-6 h-6 rounded-full bg-pink-100 border-2 border-gray-300 flex-shrink-0"></div>
              <div>
                <span className="font-semibold text-gray-900 dark:text-white">Zone 2 (Middle): </span>
                <span className="text-gray-700 dark:text-gray-300">Pale, edematous ring</span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-6 h-6 rounded-full bg-red-400 flex-shrink-0"></div>
              <div>
                <span className="font-semibold text-gray-900 dark:text-white">Zone 3 (Outer): </span>
                <span className="text-gray-700 dark:text-gray-300">Erythematous macular ring</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Key Features */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Key Diagnostic Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {keyFeatures.map((feature, idx) => (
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

      {/* Common Triggers */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Common Triggers</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {commonTriggers.map((trigger, idx) => (
            <div key={idx} className="flex items-center space-x-2 p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
              <CheckCircle2 className="h-4 w-4 text-orange-600 flex-shrink-0" />
              <span className="text-sm text-gray-700 dark:text-gray-300">{trigger}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Cases */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Interactive Case Analysis</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Click on a case to see the detailed analysis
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
                    <span className={`text-xs px-3 py-1 rounded-full ${
                      caseItem.classification === 'EM major'
                        ? 'bg-orange-600 text-white'
                        : 'bg-orange-400 text-white'
                    }`}>
                      {caseItem.classification}
                    </span>
                  </div>
                </div>
              </button>

              {selectedCase === caseItem.id && (
                <div className="mt-2 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-3">Analysis</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 min-w-[140px]">Target Lesions:</span>
                      <span className="text-blue-700 dark:text-blue-300">{caseItem.targetLesions ? 'Present' : 'Absent'}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 min-w-[140px]">Zones:</span>
                      <span className="text-blue-700 dark:text-blue-300">{caseItem.zones} concentric zones</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 min-w-[140px]">Mucosal:</span>
                      <span className="text-blue-700 dark:text-blue-300">{caseItem.mucosalInvolvement ? 'Yes' : 'No/Minimal'}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 min-w-[140px]">Likely Trigger:</span>
                      <span className="text-blue-700 dark:text-blue-300">{caseItem.trigger}</span>
                    </div>
                    <div className="mt-4 pt-4 border-t border-blue-300 dark:border-blue-700">
                      <p className="font-semibold text-blue-900 dark:text-blue-300">Classification: {caseItem.classification}</p>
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
          <strong>Educational Purposes Only:</strong> This module is for educational purposes only and does not
          provide medical advice or treatment recommendations.
        </p>
      </div>
    </div>
  )
}
