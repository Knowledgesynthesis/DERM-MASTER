import { useState } from 'react'
import { AlertTriangle, Info, CheckCircle2 } from 'lucide-react'

export default function SJSTENModule() {
  const [selectedCase, setSelectedCase] = useState<number | null>(null)

  const cases = [
    {
      id: 1,
      presentation: '28-year-old with fever, malaise, and dusky macules covering 18% BSA. Oral erosions present. Recent antibiotic use.',
      mucosalInvolvement: true,
      bsa: '18%',
      prodrome: ['fever', 'malaise'],
      lesionType: 'dusky macules',
      interpretation: 'SJS pattern - mucosal involvement with <30% BSA',
      severity: 'SJS'
    },
    {
      id: 2,
      presentation: '45-year-old with widespread epidermal detachment affecting 40% BSA. Multiple mucous membranes involved. Nikolsky sign positive.',
      mucosalInvolvement: true,
      bsa: '40%',
      prodrome: ['fever', 'skin tenderness'],
      lesionType: 'epidermal detachment',
      interpretation: 'TEN pattern - >30% BSA with extensive mucosal involvement',
      severity: 'TEN'
    },
    {
      id: 3,
      presentation: '52-year-old with tender skin and early blistering covering 12% BSA. Oral mucosal erosions. Started new medication 1 week ago.',
      mucosalInvolvement: true,
      bsa: '12%',
      prodrome: ['fever', 'conjunctivitis'],
      lesionType: 'early blistering',
      interpretation: 'SJS pattern - early recognition critical',
      severity: 'SJS'
    }
  ]

  const keyFeatures = [
    {
      title: 'Mucosal Involvement',
      description: 'Key differentiator from EM. Often involves oral, ocular, and genital mucosa.',
      icon: <AlertTriangle className="h-5 w-5 text-red-500" />
    },
    {
      title: 'Nikolsky Sign',
      description: 'Positive - lateral pressure on skin causes epidermal detachment.',
      icon: <AlertTriangle className="h-5 w-5 text-red-500" />
    },
    {
      title: 'BSA Involvement',
      description: 'SJS: <10% (mild) or 10-30% (moderate). TEN: >30%. SJS/TEN overlap: 10-30%.',
      icon: <Info className="h-5 w-5 text-blue-500" />
    },
    {
      title: 'Prodrome',
      description: 'Fever, malaise, skin tenderness typically 1-3 days before skin findings.',
      icon: <Info className="h-5 w-5 text-blue-500" />
    }
  ]

  const commonTriggers = [
    'Allopurinol',
    'Sulfonamides',
    'Anticonvulsants (phenytoin, carbamazepine)',
    'NSAIDs (oxicam derivatives)',
    'Antibiotics (penicillins, cephalosporins)',
    'Nevirapine'
  ]

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 rounded-lg bg-red-100 dark:bg-red-900/20">
            <AlertTriangle className="h-8 w-8 text-red-600" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              Stevens-Johnson Syndrome / TEN
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Severe mucocutaneous reactions requiring early recognition
            </p>
          </div>
        </div>
      </div>

      {/* Overview */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Overview</h2>
        <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
          SJS and TEN represent a spectrum of severe mucocutaneous reactions characterized by widespread
          epidermal necrosis and detachment. These are medical emergencies requiring immediate recognition
          and appropriate management.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
            <h3 className="font-semibold text-red-900 dark:text-red-300 mb-2">SJS</h3>
            <p className="text-sm text-red-800 dark:text-red-400">
              &lt;10% BSA involvement (mild) or 10-30% (moderate) with mucosal involvement
            </p>
          </div>
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
            <h3 className="font-semibold text-red-900 dark:text-red-300 mb-2">TEN</h3>
            <p className="text-sm text-red-800 dark:text-red-400">
              &gt;30% BSA involvement with extensive mucosal involvement
            </p>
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

      {/* Common Drug Triggers */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Common Drug Triggers</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          (Educational examples - conceptual understanding only)
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {commonTriggers.map((trigger, idx) => (
            <div key={idx} className="flex items-center space-x-2 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
              <CheckCircle2 className="h-4 w-4 text-amber-600 flex-shrink-0" />
              <span className="text-sm text-gray-700 dark:text-gray-300">{trigger}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Case Triage */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Interactive Case Triage</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Click on a case to see the analysis and classification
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
                      caseItem.severity === 'TEN'
                        ? 'bg-red-600 text-white'
                        : 'bg-orange-500 text-white'
                    }`}>
                      {caseItem.severity}
                    </span>
                  </div>
                </div>
              </button>

              {selectedCase === caseItem.id && (
                <div className="mt-2 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-3">Analysis</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 min-w-[140px]">Mucosal Involvement:</span>
                      <span className="text-blue-700 dark:text-blue-300">{caseItem.mucosalInvolvement ? 'Yes (Key Feature)' : 'No'}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 min-w-[140px]">BSA:</span>
                      <span className="text-blue-700 dark:text-blue-300">{caseItem.bsa}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 min-w-[140px]">Prodrome:</span>
                      <span className="text-blue-700 dark:text-blue-300">{caseItem.prodrome.join(', ')}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-blue-800 dark:text-blue-400 min-w-[140px]">Lesion Type:</span>
                      <span className="text-blue-700 dark:text-blue-300">{caseItem.lesionType}</span>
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
          SJS/TEN are medical emergencies requiring immediate specialized care. This tool does not provide
          treatment recommendations or replace clinical judgment.
        </p>
      </div>
    </div>
  )
}
