import { useState } from 'react'
import { Droplet, Info, CheckCircle2, AlertCircle } from 'lucide-react'

export default function BlisteringDisordersModule() {
  const [selectedCase, setSelectedCase] = useState<number | null>(null)

  const cases = [
    {
      id: 1,
      presentation: '68-year-old with flaccid bullae on trunk and oral erosions. Nikolsky sign positive. Lesions rupture easily.',
      bullaeType: 'flaccid',
      age: 68,
      mucosalInvolvement: true,
      nikolsky: 'positive',
      diagnosis: 'Pemphigus Vulgaris',
      antibody: 'Anti-desmoglein 3 (and possibly 1)'
    },
    {
      id: 2,
      presentation: '75-year-old with tense bullae on flexural areas. No oral lesions. Nikolsky sign negative. Intact bullae.',
      bullaeType: 'tense',
      age: 75,
      mucosalInvolvement: false,
      nikolsky: 'negative',
      diagnosis: 'Bullous Pemphigoid',
      antibody: 'Anti-BP180 and/or anti-BP230'
    },
    {
      id: 3,
      presentation: '55-year-old with painful oral erosions and flaccid skin blisters. Nikolsky sign positive. Severe mucositis.',
      bullaeType: 'flaccid',
      age: 55,
      mucosalInvolvement: true,
      nikolsky: 'positive',
      diagnosis: 'Pemphigus Vulgaris',
      antibody: 'Anti-desmoglein 3 (mucosal predominant)'
    }
  ]

  const comparisonFeatures = [
    {
      feature: 'Bullae Character',
      pemphigus: 'Flaccid (superficial, intraepidermal)',
      pemphigoid: 'Tense (subepidermal)'
    },
    {
      feature: 'Nikolsky Sign',
      pemphigus: 'Positive (lateral pressure causes detachment)',
      pemphigoid: 'Negative'
    },
    {
      feature: 'Mucosal Involvement',
      pemphigus: 'Common, often prominent (oral, esophageal)',
      pemphigoid: 'Rare, usually mild'
    },
    {
      feature: 'Age Group',
      pemphigus: 'Middle-aged (40-60)',
      pemphigoid: 'Elderly (>60-70)'
    },
    {
      feature: 'Autoantibody Target',
      pemphigus: 'Desmogleins (cell-cell adhesion)',
      pemphigoid: 'Basement membrane zone (BP180, BP230)'
    },
    {
      feature: 'Histologic Level',
      pemphigus: 'Intraepidermal (suprabasal)',
      pemphigoid: 'Subepidermal'
    }
  ]

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 rounded-lg bg-blue-100 dark:bg-blue-900/20">
            <Droplet className="h-8 w-8 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              Autoimmune Blistering Disorders
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Pemphigus Vulgaris vs Bullous Pemphigoid
            </p>
          </div>
        </div>
      </div>

      {/* Overview */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Overview</h2>
        <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
          Autoimmune blistering disorders result from antibodies targeting structural proteins in the skin.
          The two most important to distinguish are pemphigus vulgaris and bullous pemphigoid, which differ
          in clinical presentation, age of onset, and antibody targets.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
            <h3 className="font-semibold text-purple-900 dark:text-purple-300 mb-2 flex items-center space-x-2">
              <AlertCircle className="h-4 w-4" />
              <span>Pemphigus Vulgaris</span>
            </h3>
            <p className="text-sm text-purple-800 dark:text-purple-400">
              Intraepidermal blistering with flaccid bullae and prominent mucosal involvement
            </p>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
            <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-2 flex items-center space-x-2">
              <Info className="h-4 w-4" />
              <span>Bullous Pemphigoid</span>
            </h3>
            <p className="text-sm text-blue-800 dark:text-blue-400">
              Subepidermal blistering with tense bullae, typically in elderly patients
            </p>
          </div>
        </div>
      </div>

      {/* Nikolsky Sign */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Nikolsky Sign</h2>
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-6 border border-blue-200 dark:border-blue-800">
          <p className="text-gray-700 dark:text-gray-300 mb-4">
            The Nikolsky sign is a clinical test where lateral pressure on apparently normal skin causes
            the epidermis to separate and slide over the dermis.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <CheckCircle2 className="h-5 w-5 text-purple-600" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Positive</h3>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Pemphigus Vulgaris, SJS/TEN
              </p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <AlertCircle className="h-5 w-5 text-blue-600" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Negative</h3>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Bullous Pemphigoid
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Side-by-Side Comparison</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-white">Feature</th>
                <th className="text-left py-3 px-4 font-semibold text-purple-900 dark:text-purple-300">Pemphigus Vulgaris</th>
                <th className="text-left py-3 px-4 font-semibold text-blue-900 dark:text-blue-300">Bullous Pemphigoid</th>
              </tr>
            </thead>
            <tbody>
              {comparisonFeatures.map((item, idx) => (
                <tr key={idx} className="border-b border-gray-200 dark:border-gray-700">
                  <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{item.feature}</td>
                  <td className="py-3 px-4 text-gray-700 dark:text-gray-300 bg-purple-50/50 dark:bg-purple-900/10">{item.pemphigus}</td>
                  <td className="py-3 px-4 text-gray-700 dark:text-gray-300 bg-blue-50/50 dark:bg-blue-900/10">{item.pemphigoid}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Cases */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Interactive Case Identifier</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Click on a case to see the diagnostic analysis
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
                      caseItem.diagnosis === 'Pemphigus Vulgaris'
                        ? 'bg-purple-600 text-white'
                        : 'bg-blue-600 text-white'
                    }`}>
                      {caseItem.diagnosis === 'Pemphigus Vulgaris' ? 'PV' : 'BP'}
                    </span>
                  </div>
                </div>
              </button>

              {selectedCase === caseItem.id && (
                <div className="mt-2 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                  <h4 className="font-semibold text-green-900 dark:text-green-300 mb-3">Diagnostic Analysis</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-green-800 dark:text-green-400 min-w-[140px]">Bullae Type:</span>
                      <span className="text-green-700 dark:text-green-300 capitalize">{caseItem.bullaeType}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-green-800 dark:text-green-400 min-w-[140px]">Nikolsky Sign:</span>
                      <span className="text-green-700 dark:text-green-300 capitalize">{caseItem.nikolsky}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-green-800 dark:text-green-400 min-w-[140px]">Mucosal:</span>
                      <span className="text-green-700 dark:text-green-300">{caseItem.mucosalInvolvement ? 'Yes (prominent)' : 'No/Minimal'}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-green-800 dark:text-green-400 min-w-[140px]">Age:</span>
                      <span className="text-green-700 dark:text-green-300">{caseItem.age} years</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-green-800 dark:text-green-400 min-w-[140px]">Antibody:</span>
                      <span className="text-green-700 dark:text-green-300">{caseItem.antibody}</span>
                    </div>
                    <div className="mt-4 pt-4 border-t border-green-300 dark:border-green-700">
                      <p className="font-semibold text-green-900 dark:text-green-300">Diagnosis: {caseItem.diagnosis}</p>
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
          <strong>Educational Purposes Only:</strong> Autoimmune blistering disorders require specialized
          diagnosis and management. This module is for educational purposes only and does not replace
          clinical evaluation or provide treatment recommendations.
        </p>
      </div>
    </div>
  )
}
