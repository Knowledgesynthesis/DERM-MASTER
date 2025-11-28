import { useState } from 'react'
import { Microscope, ChevronRight, AlertCircle } from 'lucide-react'

interface CaseStep {
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
}

interface Case {
  id: number
  title: string
  initialPresentation: string
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
  steps: CaseStep[]
}

export default function Cases() {
  const [selectedCase, setSelectedCase] = useState<number | null>(null)
  const [currentStep, setCurrentStep] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [showExplanation, setShowExplanation] = useState(false)

  const cases: Case[] = [
    {
      id: 1,
      title: 'Painful Oral Erosions with Skin Blistering',
      initialPresentation: 'A 58-year-old presents with painful oral erosions that began 2 weeks ago, now with new flaccid blisters on the trunk.',
      difficulty: 'Intermediate',
      steps: [
        {
          question: 'What is the most important physical examination finding to assess?',
          options: [
            'Color of the lesions',
            'Nikolsky sign',
            'Temperature of the skin',
            'Presence of scale'
          ],
          correctAnswer: 1,
          explanation: 'The Nikolsky sign (lateral pressure causing epidermal detachment) helps differentiate pemphigus from pemphigoid and other blistering conditions.'
        },
        {
          question: 'The Nikolsky sign is positive. The bullae are flaccid. What is the most likely diagnosis?',
          options: [
            'Bullous pemphigoid',
            'Pemphigus vulgaris',
            'Dermatitis herpetiformis',
            'Erythema multiforme'
          ],
          correctAnswer: 1,
          explanation: 'Pemphigus vulgaris presents with flaccid bullae, positive Nikolsky sign, and prominent mucosal involvement (often oral). This is an intraepidermal blistering disorder.'
        },
        {
          question: 'What autoantibody would you expect to find?',
          options: [
            'Anti-BP180',
            'Anti-desmoglein 3',
            'Anti-tissue transglutaminase',
            'Anti-centromere'
          ],
          correctAnswer: 1,
          explanation: 'Pemphigus vulgaris is associated with antibodies against desmoglein 3 (and sometimes desmoglein 1), which are involved in cell-cell adhesion.'
        }
      ]
    },
    {
      id: 2,
      title: 'Target Lesions on Hands',
      initialPresentation: 'A 24-year-old develops target-like lesions on palms and forearms. Patient had a cold sore 1 week ago.',
      difficulty: 'Beginner',
      steps: [
        {
          question: 'How many zones should a classic target lesion have?',
          options: [
            'One zone',
            'Two zones',
            'Three zones',
            'Four or more zones'
          ],
          correctAnswer: 2,
          explanation: 'Classic target lesions in erythema multiforme have three distinct concentric zones: dark center, pale middle ring, and red outer ring.'
        },
        {
          question: 'Is significant mucosal involvement present? (Patient reports no oral or genital lesions)',
          options: [
            'Yes, extensive mucosal involvement',
            'No mucosal involvement',
            'Cannot determine from this information',
            'Mucosal involvement is irrelevant'
          ],
          correctAnswer: 1,
          explanation: 'No significant mucosal involvement is noted. This is consistent with EM minor rather than EM major or SJS/TEN.'
        },
        {
          question: 'What is the most likely diagnosis?',
          options: [
            'Stevens-Johnson syndrome',
            'Erythema multiforme minor',
            'Pemphigus vulgaris',
            'Psoriasis'
          ],
          correctAnswer: 1,
          explanation: 'Erythema multiforme minor: target lesions with minimal/no mucosal involvement, often triggered by HSV (patient had recent cold sore).'
        }
      ]
    },
    {
      id: 3,
      title: 'Tender Shin Nodules',
      initialPresentation: 'A 32-year-old woman presents with tender, red nodules on both shins. She also reports chronic diarrhea and abdominal pain.',
      difficulty: 'Intermediate',
      steps: [
        {
          question: 'What is the most likely skin diagnosis?',
          options: [
            'Cellulitis',
            'Erythema nodosum',
            'Psoriasis',
            'Melanoma'
          ],
          correctAnswer: 1,
          explanation: 'Tender, red nodules on the anterior shins are classic for erythema nodosum, a form of panniculitis.'
        },
        {
          question: 'Given the gastrointestinal symptoms, what systemic condition might be associated?',
          options: [
            'Sarcoidosis',
            'Inflammatory bowel disease',
            'Streptococcal infection',
            'Tuberculosis'
          ],
          correctAnswer: 1,
          explanation: 'Chronic diarrhea and abdominal pain suggest inflammatory bowel disease (IBD), which is a known association with erythema nodosum.'
        },
        {
          question: 'What is the typical course of erythema nodosum?',
          options: [
            'Progresses to ulceration',
            'Permanent scarring',
            'Self-limited, resolves in 3-6 weeks',
            'Requires surgical excision'
          ],
          correctAnswer: 2,
          explanation: 'Erythema nodosum is typically self-limited and resolves within 3-6 weeks without scarring or ulceration.'
        }
      ]
    },
    {
      id: 4,
      title: 'Widespread Rash with Fever',
      initialPresentation: 'A 35-year-old presents with fever, malaise, and dusky macules involving 25% BSA. Oral and conjunctival erosions are present. Started allopurinol 10 days ago.',
      difficulty: 'Advanced',
      steps: [
        {
          question: 'What is the most concerning diagnosis to rule out?',
          options: [
            'Erythema multiforme minor',
            'Stevens-Johnson syndrome',
            'Viral exanthem',
            'Drug eruption (simple)'
          ],
          correctAnswer: 1,
          explanation: 'Mucosal involvement, dusky macules, drug history, and systemic symptoms are concerning for SJS, a medical emergency.'
        },
        {
          question: 'What percentage BSA involvement defines SJS vs TEN?',
          options: [
            'SJS <10%, TEN >30%',
            'SJS <20%, TEN >40%',
            'SJS <30%, TEN >50%',
            'No BSA distinction'
          ],
          correctAnswer: 0,
          explanation: 'SJS involves <10% BSA (mild) or 10-30% (SJS/TEN overlap), while TEN involves >30% BSA. This case shows 25% (overlap syndrome).'
        },
        {
          question: 'What is the most important immediate step?',
          options: [
            'Start antibiotics',
            'Discontinue allopurinol and seek specialized care',
            'Apply topical steroids',
            'Wait and observe for 24 hours'
          ],
          correctAnswer: 1,
          explanation: 'Immediate discontinuation of the suspected drug (allopurinol is a common SJS trigger) and transfer to specialized care (burn unit/ICU) is critical.'
        }
      ]
    },
    {
      id: 5,
      title: 'Changing Pigmented Lesion',
      initialPresentation: 'A 55-year-old notices a mole on the back that has been getting darker and larger over 6 months. Irregular borders noted.',
      difficulty: 'Intermediate',
      steps: [
        {
          question: 'Which ABCDE criterion is most concerning in this case?',
          options: [
            'Asymmetry only',
            'Evolution (change over time)',
            'Diameter only',
            'Color only'
          ],
          correctAnswer: 1,
          explanation: 'Evolution (E) - change in size, shape, or color - is particularly concerning. Any evolving lesion warrants evaluation for melanoma.'
        },
        {
          question: 'What additional ABCDE features are mentioned?',
          options: [
            'Border irregularity only',
            'Border irregularity and evolution',
            'All five ABCDE features',
            'None'
          ],
          correctAnswer: 1,
          explanation: 'The lesion has irregular borders (B) and is evolving (E) - getting darker and larger. These are red flags for melanoma.'
        },
        {
          question: 'What is the appropriate next step?',
          options: [
            'Reassurance and routine follow-up',
            'Urgent dermatology referral for evaluation',
            'Over-the-counter treatments',
            'Observation for another 6 months'
          ],
          correctAnswer: 1,
          explanation: 'An evolving pigmented lesion with irregular borders requires urgent dermatologic evaluation for possible melanoma. Early detection is critical.'
        }
      ]
    }
  ]

  const handleSelectCase = (caseId: number) => {
    setSelectedCase(caseId)
    setCurrentStep(0)
    setSelectedAnswer(null)
    setShowExplanation(false)
  }

  const handleAnswerSelect = (answerIndex: number) => {
    setSelectedAnswer(answerIndex)
    setShowExplanation(true)
  }

  const handleNextStep = () => {
    if (!selectedCase) return
    const currentCase = cases.find(c => c.id === selectedCase)
    if (!currentCase) return

    if (currentStep < currentCase.steps.length - 1) {
      setCurrentStep(currentStep + 1)
      setSelectedAnswer(null)
      setShowExplanation(false)
    }
  }

  const handleRestart = () => {
    setCurrentStep(0)
    setSelectedAnswer(null)
    setShowExplanation(false)
  }

  const selectedCaseData = cases.find(c => c.id === selectedCase)
  const currentStepData = selectedCaseData?.steps[currentStep]
  const isCorrect = selectedAnswer === currentStepData?.correctAnswer
  const isLastStep = selectedCaseData && currentStep === selectedCaseData.steps.length - 1

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 rounded-lg bg-indigo-100 dark:bg-indigo-900/20">
            <Microscope className="h-8 w-8 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              Clinical Cases
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Multi-step differential diagnosis scenarios
            </p>
          </div>
        </div>
      </div>

      {!selectedCase ? (
        <>
          {/* Case List */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Select a Case</h2>
            <div className="space-y-4">
              {cases.map((caseItem) => (
                <button
                  key={caseItem.id}
                  onClick={() => handleSelectCase(caseItem.id)}
                  className="w-full text-left p-4 bg-gray-50 dark:bg-gray-900 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-850 transition-colors border border-gray-200 dark:border-gray-700 group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="font-semibold text-gray-900 dark:text-white">{caseItem.title}</h3>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          caseItem.difficulty === 'Beginner' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
                          caseItem.difficulty === 'Intermediate' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400' :
                          'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                        }`}>
                          {caseItem.difficulty}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{caseItem.initialPresentation}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">{caseItem.steps.length} steps</p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-indigo-500 transition-colors" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Active Case */}
          <button
            onClick={() => setSelectedCase(null)}
            className="mb-6 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-medium"
          >
            ← Back to Cases
          </button>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{selectedCaseData?.title}</h2>
              <span className={`text-xs px-3 py-1 rounded-full ${
                selectedCaseData?.difficulty === 'Beginner' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
                selectedCaseData?.difficulty === 'Intermediate' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400' :
                'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
              }`}>
                {selectedCaseData?.difficulty}
              </span>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800 mb-6">
              <p className="text-sm text-blue-900 dark:text-blue-300">
                <strong>Initial Presentation:</strong> {selectedCaseData?.initialPresentation}
              </p>
            </div>

            {/* Progress */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Step {currentStep + 1} of {selectedCaseData?.steps.length}
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${((currentStep + 1) / (selectedCaseData?.steps.length || 1)) * 100}%` }}
                ></div>
              </div>
            </div>

            {/* Question */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {currentStepData?.question}
              </h3>
              <div className="space-y-3">
                {currentStepData?.options.map((option, idx) => (
                  <button
                    key={idx}
                    onClick={() => !showExplanation && handleAnswerSelect(idx)}
                    disabled={showExplanation}
                    className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                      showExplanation && idx === currentStepData.correctAnswer
                        ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                        : showExplanation && idx === selectedAnswer && !isCorrect
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                        : selectedAnswer === idx
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 hover:border-indigo-300 dark:hover:border-indigo-700'
                    } ${showExplanation ? 'cursor-default' : 'cursor-pointer'}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-gray-900 dark:text-white">{option}</span>
                      {showExplanation && idx === currentStepData.correctAnswer && (
                        <span className="text-green-600 font-semibold">✓ Correct</span>
                      )}
                      {showExplanation && idx === selectedAnswer && !isCorrect && (
                        <span className="text-red-600 font-semibold">✗ Incorrect</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Explanation */}
            {showExplanation && currentStepData && (
              <div className={`mb-6 p-4 rounded-lg border ${
                isCorrect
                  ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                  : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
              }`}>
                <div className="flex items-start space-x-2">
                  <AlertCircle className={`h-5 w-5 flex-shrink-0 mt-0.5 ${
                    isCorrect ? 'text-green-600' : 'text-amber-600'
                  }`} />
                  <div>
                    <h4 className={`font-semibold mb-1 ${
                      isCorrect ? 'text-green-900 dark:text-green-300' : 'text-amber-900 dark:text-amber-300'
                    }`}>
                      {isCorrect ? 'Correct!' : 'Incorrect'}
                    </h4>
                    <p className={`text-sm ${
                      isCorrect ? 'text-green-800 dark:text-green-400' : 'text-amber-800 dark:text-amber-400'
                    }`}>
                      {currentStepData.explanation}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between items-center">
              <button
                onClick={handleRestart}
                className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 font-medium"
              >
                Restart Case
              </button>
              {showExplanation && !isLastStep && (
                <button
                  onClick={handleNextStep}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
                >
                  Next Step →
                </button>
              )}
              {showExplanation && isLastStep && (
                <button
                  onClick={() => setSelectedCase(null)}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                >
                  Complete Case ✓
                </button>
              )}
            </div>
          </div>
        </>
      )}

      {/* Educational Note */}
      <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800 p-4">
        <p className="text-sm text-yellow-800 dark:text-yellow-300">
          <strong>Educational Purposes Only:</strong> These cases are for learning clinical reasoning.
          Real patient care requires comprehensive evaluation and clinical judgment.
        </p>
      </div>
    </div>
  )
}
