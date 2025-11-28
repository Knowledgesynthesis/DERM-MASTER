import { useState } from 'react'
import { FileText, CheckCircle2, XCircle } from 'lucide-react'

interface Question {
  id: number
  question: string
  options: string[]
  correctAnswer: number
  rationale: string
  category: string
}

export default function Assessment() {
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [showRationale, setShowRationale] = useState(false)

  const questions: Question[] = [
    {
      id: 1,
      question: 'A 42-year-old with widespread epidermal detachment involving 35% BSA and mucosal erosions. What is the most likely diagnosis?',
      options: [
        'Erythema multiforme major',
        'Stevens-Johnson syndrome',
        'Toxic epidermal necrolysis',
        'Bullous pemphigoid'
      ],
      correctAnswer: 2,
      rationale: 'TEN is defined by >30% BSA involvement. SJS is <10% (mild) or 10-30% (SJS/TEN overlap). The extensive BSA (35%) with mucosal involvement indicates TEN.',
      category: 'SJS/TEN'
    },
    {
      id: 2,
      question: 'Which feature best distinguishes erythema multiforme from SJS/TEN?',
      options: [
        'Presence of fever',
        'True target lesions with three distinct zones',
        'Drug association',
        'Mucosal involvement'
      ],
      correctAnswer: 1,
      rationale: 'EM is characterized by true target lesions with three concentric zones. SJS/TEN typically has dusky macules and extensive mucosal involvement, not classic target lesions.',
      category: 'EM vs SJS/TEN'
    },
    {
      id: 3,
      question: 'A 70-year-old presents with tense bullae on the trunk. Nikolsky sign is negative. Minimal oral involvement. Most likely diagnosis?',
      options: [
        'Pemphigus vulgaris',
        'Bullous pemphigoid',
        'Stevens-Johnson syndrome',
        'Dermatitis herpetiformis'
      ],
      correctAnswer: 1,
      rationale: 'Bullous pemphigoid presents with tense (subepidermal) bullae in elderly patients, negative Nikolsky sign, and minimal mucosal involvement. This contrasts with pemphigus vulgaris (flaccid bullae, positive Nikolsky, prominent mucosal involvement).',
      category: 'Blistering Disorders'
    },
    {
      id: 4,
      question: 'Pemphigus vulgaris antibodies target which structure?',
      options: [
        'Basement membrane zone (BP180)',
        'Desmogleins (cell-cell adhesion)',
        'Hemidesmosomes',
        'Keratin filaments'
      ],
      correctAnswer: 1,
      rationale: 'Pemphigus vulgaris involves autoantibodies against desmogleins (particularly desmoglein 3), which are critical for cell-cell adhesion. This causes intraepidermal blistering.',
      category: 'Blistering Disorders'
    },
    {
      id: 5,
      question: 'A patient with tender red nodules on the anterior shins and chronic diarrhea. Which association is most likely?',
      options: [
        'Sarcoidosis',
        'Inflammatory bowel disease',
        'Tuberculosis',
        'Pregnancy'
      ],
      correctAnswer: 1,
      rationale: 'Erythema nodosum (tender nodules on shins) associated with GI symptoms (chronic diarrhea) suggests inflammatory bowel disease (Crohn disease or ulcerative colitis).',
      category: 'Erythema Nodosum'
    },
    {
      id: 6,
      question: 'Which is true about erythema nodosum?',
      options: [
        'Ulcerates and leaves scarring',
        'Requires surgical excision',
        'Self-limited, resolves in 3-6 weeks without scarring',
        'Always indicates malignancy'
      ],
      correctAnswer: 2,
      rationale: 'Erythema nodosum is typically self-limited and resolves within 3-6 weeks without ulceration or scarring. Treatment focuses on the underlying cause.',
      category: 'Erythema Nodosum'
    },
    {
      id: 7,
      question: 'Which distribution pattern is most characteristic of atopic dermatitis (eczema)?',
      options: [
        'Extensor surfaces (elbows, knees)',
        'Flexural surfaces (antecubital, popliteal fossae)',
        'Scalp and sacrum',
        'Palms and soles only'
      ],
      correctAnswer: 1,
      rationale: 'Atopic dermatitis characteristically affects flexural surfaces (antecubital and popliteal fossae). Psoriasis typically affects extensor surfaces.',
      category: 'Eczema vs Psoriasis'
    },
    {
      id: 8,
      question: 'Which finding is more suggestive of psoriasis than eczema?',
      options: [
        'Severe pruritus',
        'Ill-defined borders',
        'Thick silvery scale on well-demarcated plaques',
        'Oozing and crusting'
      ],
      correctAnswer: 2,
      rationale: 'Psoriasis presents with well-demarcated plaques with thick, silvery, adherent scale. Eczema has ill-defined borders, fine scale or oozing/crusting, and prominent pruritus.',
      category: 'Eczema vs Psoriasis'
    },
    {
      id: 9,
      question: 'In the ABCDE criteria for melanoma, "E" stands for:',
      options: [
        'Erythema',
        'Elevation',
        'Evolution (changing)',
        'Extension'
      ],
      correctAnswer: 2,
      rationale: 'E = Evolution. Any pigmented lesion that is changing in size, shape, color, elevation, or developing new symptoms (itching, bleeding) is concerning for melanoma.',
      category: 'Melanoma'
    },
    {
      id: 10,
      question: 'A pigmented lesion with asymmetry, irregular borders, multiple colors (brown, black, red), 8mm diameter, and recent growth. Risk level?',
      options: [
        'Low risk - likely benign',
        'Moderate risk',
        'High risk - urgent evaluation needed',
        'Cannot determine from this information'
      ],
      correctAnswer: 2,
      rationale: 'This lesion meets all five ABCDE criteria (Asymmetry, irregular Borders, Color variation, Diameter >6mm, Evolution). Multiple positive ABCDE criteria indicate high risk and warrant urgent dermatologic evaluation for possible melanoma.',
      category: 'Melanoma'
    },
    {
      id: 11,
      question: 'Which drug is a common trigger for SJS/TEN?',
      options: [
        'Aspirin',
        'Allopurinol',
        'Metformin',
        'Lisinopril'
      ],
      correctAnswer: 1,
      rationale: 'Allopurinol is one of the most common drug triggers for SJS/TEN. Other high-risk medications include sulfonamides, anticonvulsants (phenytoin, carbamazepine), and certain antibiotics.',
      category: 'SJS/TEN'
    },
    {
      id: 12,
      question: 'What is the most common trigger for erythema multiforme?',
      options: [
        'Medications',
        'Herpes simplex virus (HSV)',
        'Autoimmune disease',
        'UV exposure'
      ],
      correctAnswer: 1,
      rationale: 'HSV is the most common trigger for erythema multiforme. Mycoplasma pneumoniae is another important infectious trigger. Medications can also cause EM but are less common than HSV.',
      category: 'Erythema Multiforme'
    },
    {
      id: 13,
      question: 'Nikolsky sign is positive in:',
      options: [
        'Bullous pemphigoid',
        'Pemphigus vulgaris',
        'Erythema multiforme',
        'Erythema nodosum'
      ],
      correctAnswer: 1,
      rationale: 'The Nikolsky sign (lateral pressure causing epidermal detachment) is positive in pemphigus vulgaris and SJS/TEN, but negative in bullous pemphigoid.',
      category: 'Blistering Disorders'
    },
    {
      id: 14,
      question: 'A patient with psoriasis most commonly has which nail finding?',
      options: [
        'Clubbing',
        'Pitting',
        'Splinter hemorrhages',
        'Yellow nail syndrome'
      ],
      correctAnswer: 1,
      rationale: 'Nail pitting is a common finding in psoriasis. Other psoriatic nail changes include oil spots, onycholysis, and subungual hyperkeratosis.',
      category: 'Psoriasis'
    },
    {
      id: 15,
      question: 'What percentage of body surface area defines the boundary between SJS and TEN?',
      options: [
        '10%',
        '20%',
        '30%',
        '50%'
      ],
      correctAnswer: 2,
      rationale: 'SJS: <10% BSA (mild SJS) or 10-30% (SJS/TEN overlap). TEN: >30% BSA. The 30% threshold is the key distinction between overlap syndrome and TEN.',
      category: 'SJS/TEN'
    },
    {
      id: 16,
      question: 'Which is associated with the "atopic triad"?',
      options: [
        'Psoriasis',
        'Atopic dermatitis (eczema)',
        'Pemphigus vulgaris',
        'Melanoma'
      ],
      correctAnswer: 1,
      rationale: 'The atopic triad consists of atopic dermatitis (eczema), asthma, and allergic rhinitis. Patients with eczema often have personal or family history of the other conditions.',
      category: 'Eczema'
    },
    {
      id: 17,
      question: 'Löfgren syndrome (bilateral hilar adenopathy, erythema nodosum, arthralgias) is associated with:',
      options: [
        'Tuberculosis',
        'Sarcoidosis',
        'Lymphoma',
        'Streptococcal infection'
      ],
      correctAnswer: 1,
      rationale: 'Löfgren syndrome is an acute presentation of sarcoidosis characterized by bilateral hilar adenopathy, erythema nodosum, and arthralgias. It typically has a good prognosis.',
      category: 'Erythema Nodosum'
    },
    {
      id: 18,
      question: 'In melanoma, the "D" in ABCDE originally referred to diameter greater than:',
      options: [
        '3mm',
        '6mm',
        '10mm',
        '15mm'
      ],
      correctAnswer: 1,
      rationale: 'D = Diameter >6mm (about the size of a pencil eraser). However, melanomas can be smaller, so any suspicious lesion should be evaluated regardless of size.',
      category: 'Melanoma'
    },
    {
      id: 19,
      question: 'Which location is LEAST typical for psoriasis?',
      options: [
        'Elbows',
        'Knees',
        'Antecubital fossae (inner elbows)',
        'Scalp'
      ],
      correctAnswer: 2,
      rationale: 'Psoriasis favors extensor surfaces (elbows, knees), scalp, and sacrum. The antecubital fossae (flexural area) is more characteristic of atopic dermatitis, not psoriasis.',
      category: 'Psoriasis'
    },
    {
      id: 20,
      question: 'True target lesions are characterized by how many distinct zones?',
      options: [
        'One',
        'Two',
        'Three',
        'Four or more'
      ],
      correctAnswer: 2,
      rationale: 'True target lesions (pathognomonic for erythema multiforme) have three distinct concentric zones: dark center, pale middle ring, and red outer ring.',
      category: 'Erythema Multiforme'
    }
  ]

  const handleAnswerSelect = (answerIndex: number) => {
    setSelectedAnswer(answerIndex)
    setShowRationale(true)
  }

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
      setSelectedAnswer(null)
      setShowRationale(false)
    }
  }

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1)
      setSelectedAnswer(null)
      setShowRationale(false)
    }
  }

  const handleRestart = () => {
    setCurrentQuestion(0)
    setSelectedAnswer(null)
    setShowRationale(false)
  }

  const question = questions[currentQuestion]
  const isCorrect = selectedAnswer === question.correctAnswer

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 rounded-lg bg-pink-100 dark:bg-pink-900/20">
            <FileText className="h-8 w-8 text-pink-600" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              Assessment
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Test your knowledge with clinical questions
            </p>
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
        {/* Progress */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Question {currentQuestion + 1} of {questions.length}
            </span>
            <span className="text-xs px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300">
              {question.category}
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-pink-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Question */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            {question.question}
          </h3>
          <div className="space-y-3">
            {question.options.map((option, idx) => (
              <button
                key={idx}
                onClick={() => !showRationale && handleAnswerSelect(idx)}
                disabled={showRationale}
                className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                  showRationale && idx === question.correctAnswer
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                    : showRationale && idx === selectedAnswer && !isCorrect
                    ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                    : selectedAnswer === idx
                    ? 'border-pink-500 bg-pink-50 dark:bg-pink-900/20'
                    : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 hover:border-pink-300 dark:hover:border-pink-700'
                } ${showRationale ? 'cursor-default' : 'cursor-pointer'}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-gray-900 dark:text-white">{option}</span>
                  {showRationale && idx === question.correctAnswer && (
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  )}
                  {showRationale && idx === selectedAnswer && !isCorrect && (
                    <XCircle className="h-5 w-5 text-red-600" />
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Rationale */}
        {showRationale && (
          <div className={`mb-6 p-4 rounded-lg border ${
            isCorrect
              ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
              : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
          }`}>
            <h4 className={`font-semibold mb-2 ${
              isCorrect ? 'text-green-900 dark:text-green-300' : 'text-amber-900 dark:text-amber-300'
            }`}>
              {isCorrect ? '✓ Correct!' : '✗ Incorrect'}
            </h4>
            <p className={`text-sm ${
              isCorrect ? 'text-green-800 dark:text-green-400' : 'text-amber-800 dark:text-amber-400'
            }`}>
              {question.rationale}
            </p>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between items-center">
          <button
            onClick={handlePrevious}
            disabled={currentQuestion === 0}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ← Previous
          </button>
          <button
            onClick={handleRestart}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 font-medium"
          >
            Restart
          </button>
          <button
            onClick={handleNext}
            disabled={currentQuestion === questions.length - 1}
            className="px-6 py-2 bg-pink-600 text-white rounded-lg hover:bg-pink-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next →
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 p-4">
        <p className="text-sm text-blue-800 dark:text-blue-300">
          <strong>Learning Mode:</strong> This assessment is designed for learning, not testing. Take your time
          to understand each rationale. There is no score tracking.
        </p>
      </div>
    </div>
  )
}
