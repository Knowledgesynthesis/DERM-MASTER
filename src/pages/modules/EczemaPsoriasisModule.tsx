import { useState } from 'react'
import { Layers } from 'lucide-react'

export default function EczemaPsoriasisModule() {
  const [selectedCase, setSelectedCase] = useState<number | null>(null)

  const cases = [
    {
      id: 1,
      presentation: 'Pruritic patches in antecubital and popliteal fossae. Dry, lichenified skin. History of asthma and allergic rhinitis.',
      distribution: 'Flexural surfaces',
      pruritus: 'Prominent',
      scale: 'Fine, dry',
      otherFeatures: 'Atopic triad (asthma, allergic rhinitis, eczema)',
      diagnosis: 'Atopic Dermatitis (Eczema)'
    },
    {
      id: 2,
      presentation: 'Well-demarcated erythematous plaques on elbows and knees with silvery scale. Nail pitting noted.',
      distribution: 'Extensor surfaces',
      pruritus: 'Mild or absent',
      scale: 'Thick, silvery',
      otherFeatures: 'Nail pitting, Koebner phenomenon possible',
      diagnosis: 'Psoriasis'
    },
    {
      id: 3,
      presentation: 'Itchy, weeping patches on neck and wrists. Worse at night. Family history of hay fever.',
      distribution: 'Flexural areas, neck',
      pruritus: 'Severe, especially nocturnal',
      scale: 'Minimal, more oozing/crusting',
      otherFeatures: 'Family atopy',
      diagnosis: 'Atopic Dermatitis (Eczema)'
    },
    {
      id: 4,
      presentation: 'Sharply demarcated red plaques with scale on scalp, elbows, and sacral area. Not particularly itchy.',
      distribution: 'Extensor surfaces, scalp, sacrum',
      pruritus: 'Minimal',
      scale: 'Thick, adherent silvery scale',
      otherFeatures: 'Well-demarcated borders',
      diagnosis: 'Psoriasis'
    }
  ]

  const comparisonFeatures = [
    {
      feature: 'Distribution',
      eczema: 'Flexural (antecubital, popliteal fossae)',
      psoriasis: 'Extensor (elbows, knees, scalp, sacrum)'
    },
    {
      feature: 'Border',
      eczema: 'Ill-defined, poorly demarcated',
      psoriasis: 'Well-demarcated, sharp borders'
    },
    {
      feature: 'Scale',
      eczema: 'Fine, dry scaling or oozing/crusting',
      psoriasis: 'Thick, silvery, adherent scale'
    },
    {
      feature: 'Pruritus',
      eczema: 'Prominent, often severe',
      psoriasis: 'Minimal or absent'
    },
    {
      feature: 'Nail Changes',
      eczema: 'Rare (shiny nails from rubbing)',
      psoriasis: 'Common (pitting, oil spots, onycholysis)'
    },
    {
      feature: 'Associated Features',
      eczema: 'Atopic triad (asthma, allergic rhinitis)',
      psoriasis: 'Koebner phenomenon, psoriatic arthritis'
    },
    {
      feature: 'Age of Onset',
      eczema: 'Often childhood (may persist or start in adulthood)',
      psoriasis: 'Bimodal: 20s-30s or 50s-60s'
    }
  ]

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900/20">
            <Layers className="h-8 w-8 text-green-600" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              Eczema vs Psoriasis
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Pattern recognition and distribution mapping
            </p>
          </div>
        </div>
      </div>

      {/* Overview */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Overview</h2>
        <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
          Eczema (atopic dermatitis) and psoriasis are two common chronic inflammatory skin conditions
          that can appear similar but differ significantly in distribution, morphology, and associated features.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
            <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">Atopic Dermatitis (Eczema)</h3>
            <p className="text-sm text-blue-800 dark:text-blue-400">
              Inflammatory condition with flexural distribution and prominent pruritus, often part of atopic triad
            </p>
          </div>
          <div className="bg-pink-50 dark:bg-pink-900/20 rounded-lg p-4 border border-pink-200 dark:border-pink-800">
            <h3 className="font-semibold text-pink-900 dark:text-pink-300 mb-2">Psoriasis</h3>
            <p className="text-sm text-pink-800 dark:text-pink-400">
              Chronic inflammatory condition with extensor distribution and characteristic silvery scale
            </p>
          </div>
        </div>
      </div>

      {/* Distribution Map */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Distribution Patterns</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Eczema */}
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6 border border-blue-200 dark:border-blue-800">
            <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-4 text-center">
              Eczema (Flexural)
            </h3>
            <div className="relative flex justify-center">
              <div className="relative">
                {/* Arm representation */}
                <div className="mb-8">
                  <div className="w-16 h-32 mx-auto bg-gradient-to-b from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 rounded-full relative">
                    {/* Antecubital fossa highlight */}
                    <div className="absolute top-1/2 left-0 right-0 h-12 bg-blue-500 opacity-60 rounded-full transform -translate-y-1/2"></div>
                  </div>
                  <p className="text-center text-xs mt-2 text-blue-800 dark:text-blue-300">Antecubital fossa</p>
                </div>
                {/* Leg representation */}
                <div>
                  <div className="w-16 h-32 mx-auto bg-gradient-to-b from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 rounded-full relative">
                    {/* Popliteal fossa highlight */}
                    <div className="absolute top-1/2 left-0 right-0 h-12 bg-blue-500 opacity-60 rounded-full transform -translate-y-1/2"></div>
                  </div>
                  <p className="text-center text-xs mt-2 text-blue-800 dark:text-blue-300">Popliteal fossa</p>
                </div>
              </div>
            </div>
            <div className="mt-4 text-center">
              <p className="text-sm text-blue-700 dark:text-blue-400 font-medium">
                FLEXOR surfaces (creases)
              </p>
            </div>
          </div>

          {/* Psoriasis */}
          <div className="bg-pink-50 dark:bg-pink-900/20 rounded-lg p-6 border border-pink-200 dark:border-pink-800">
            <h3 className="font-semibold text-pink-900 dark:text-pink-300 mb-4 text-center">
              Psoriasis (Extensor)
            </h3>
            <div className="relative flex justify-center">
              <div className="relative">
                {/* Arm representation */}
                <div className="mb-8">
                  <div className="w-16 h-32 mx-auto bg-gradient-to-b from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 rounded-full relative">
                    {/* Elbow highlight */}
                    <div className="absolute bottom-8 left-0 right-0 h-8 bg-pink-500 opacity-60"></div>
                  </div>
                  <p className="text-center text-xs mt-2 text-pink-800 dark:text-pink-300">Elbow</p>
                </div>
                {/* Leg representation */}
                <div>
                  <div className="w-16 h-32 mx-auto bg-gradient-to-b from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 rounded-full relative">
                    {/* Knee highlight */}
                    <div className="absolute top-8 left-0 right-0 h-8 bg-pink-500 opacity-60"></div>
                  </div>
                  <p className="text-center text-xs mt-2 text-pink-800 dark:text-pink-300">Knee</p>
                </div>
              </div>
            </div>
            <div className="mt-4 text-center">
              <p className="text-sm text-pink-700 dark:text-pink-400 font-medium">
                EXTENSOR surfaces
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
                <th className="text-left py-3 px-4 font-semibold text-blue-900 dark:text-blue-300">Eczema</th>
                <th className="text-left py-3 px-4 font-semibold text-pink-900 dark:text-pink-300">Psoriasis</th>
              </tr>
            </thead>
            <tbody>
              {comparisonFeatures.map((item, idx) => (
                <tr key={idx} className="border-b border-gray-200 dark:border-gray-700">
                  <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{item.feature}</td>
                  <td className="py-3 px-4 text-gray-700 dark:text-gray-300 bg-blue-50/50 dark:bg-blue-900/10">{item.eczema}</td>
                  <td className="py-3 px-4 text-gray-700 dark:text-gray-300 bg-pink-50/50 dark:bg-pink-900/10">{item.psoriasis}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Cases */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Interactive Case Splitter</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Classify each case based on clinical features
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
                      caseItem.diagnosis.includes('Eczema')
                        ? 'bg-blue-600 text-white'
                        : 'bg-pink-600 text-white'
                    }`}>
                      {caseItem.diagnosis.includes('Eczema') ? 'Eczema' : 'Psoriasis'}
                    </span>
                  </div>
                </div>
              </button>

              {selectedCase === caseItem.id && (
                <div className="mt-2 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                  <h4 className="font-semibold text-green-900 dark:text-green-300 mb-3">Clinical Analysis</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-green-800 dark:text-green-400 min-w-[140px]">Distribution:</span>
                      <span className="text-green-700 dark:text-green-300">{caseItem.distribution}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-green-800 dark:text-green-400 min-w-[140px]">Pruritus:</span>
                      <span className="text-green-700 dark:text-green-300">{caseItem.pruritus}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-green-800 dark:text-green-400 min-w-[140px]">Scale:</span>
                      <span className="text-green-700 dark:text-green-300">{caseItem.scale}</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="font-medium text-green-800 dark:text-green-400 min-w-[140px]">Other Features:</span>
                      <span className="text-green-700 dark:text-green-300">{caseItem.otherFeatures}</span>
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
          <strong>Educational Purposes Only:</strong> This module is for educational purposes only.
          Clinical diagnosis may require additional evaluation.
        </p>
      </div>
    </div>
  )
}
