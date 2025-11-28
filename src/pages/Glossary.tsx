import { useState } from 'react'
import { BookOpen, Search } from 'lucide-react'

interface GlossaryTerm {
  term: string
  definition: string
  category: string
}

export default function Glossary() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('All')

  const glossaryTerms: GlossaryTerm[] = [
    {
      term: 'ABCDE Criteria',
      definition: 'A mnemonic for melanoma warning signs: Asymmetry, Border irregularity, Color variation, Diameter >6mm, Evolution (changing).',
      category: 'Melanoma'
    },
    {
      term: 'Acral',
      definition: 'Relating to the extremities (hands, feet). Acral distribution refers to lesions on palms, soles, fingers, or toes.',
      category: 'Morphology'
    },
    {
      term: 'Atopic Triad',
      definition: 'The combination of atopic dermatitis (eczema), asthma, and allergic rhinitis. Patients with one condition often have or develop the others.',
      category: 'Eczema'
    },
    {
      term: 'Autoantibody',
      definition: 'An antibody produced by the immune system that targets the body\'s own tissues. In pemphigus and pemphigoid, autoantibodies attack skin structures.',
      category: 'Immunology'
    },
    {
      term: 'Breslow Depth',
      definition: 'Measurement in millimeters of melanoma thickness from the top of the granular layer to the deepest point of invasion. Important for staging and prognosis.',
      category: 'Melanoma'
    },
    {
      term: 'BSA (Body Surface Area)',
      definition: 'Percentage of body surface area involved by a skin condition. Critical for distinguishing SJS from TEN (SJS <30%, TEN >30%).',
      category: 'SJS/TEN'
    },
    {
      term: 'Bulla (plural: Bullae)',
      definition: 'A fluid-filled blister larger than 5mm. Can be flaccid (pemphigus) or tense (pemphigoid).',
      category: 'Morphology'
    },
    {
      term: 'Desmoglein',
      definition: 'A cell adhesion protein targeted by autoantibodies in pemphigus vulgaris. Desmoglein 3 is primarily affected, leading to mucosal and skin blistering.',
      category: 'Immunology'
    },
    {
      term: 'Erythema',
      definition: 'Redness of the skin caused by increased blood flow to superficial capillaries.',
      category: 'Morphology'
    },
    {
      term: 'Erythema Multiforme (EM)',
      definition: 'Acute immune-mediated condition with characteristic target lesions. EM minor: minimal mucosal involvement. EM major: ≥1 mucous membrane involved.',
      category: 'Erythema Multiforme'
    },
    {
      term: 'Erythema Nodosum (EN)',
      definition: 'Panniculitis presenting as tender, erythematous nodules, typically on anterior shins. Associated with various systemic conditions.',
      category: 'Erythema Nodosum'
    },
    {
      term: 'Extensor Surfaces',
      definition: 'Outer surfaces of joints (elbows, knees). Typical distribution for psoriasis.',
      category: 'Morphology'
    },
    {
      term: 'Flaccid Bulla',
      definition: 'A soft, easily ruptured blister with thin roof. Characteristic of pemphigus vulgaris (intraepidermal blistering).',
      category: 'Morphology'
    },
    {
      term: 'Flexural Surfaces',
      definition: 'Inner surfaces of joints (antecubital and popliteal fossae). Typical distribution for atopic dermatitis (eczema).',
      category: 'Morphology'
    },
    {
      term: 'Koebner Phenomenon',
      definition: 'Development of skin lesions at sites of trauma or injury. Seen in psoriasis, vitiligo, and lichen planus.',
      category: 'Psoriasis'
    },
    {
      term: 'Lichenification',
      definition: 'Thickening of skin with accentuated skin markings, resulting from chronic rubbing or scratching. Common in chronic eczema.',
      category: 'Morphology'
    },
    {
      term: 'Löfgren Syndrome',
      definition: 'Acute presentation of sarcoidosis with triad of bilateral hilar adenopathy, erythema nodosum, and arthralgias. Generally good prognosis.',
      category: 'Erythema Nodosum'
    },
    {
      term: 'Macule',
      definition: 'A flat, circumscribed area of skin color change <10mm. Does not have elevation or depression.',
      category: 'Morphology'
    },
    {
      term: 'Mucosal Involvement',
      definition: 'Lesions affecting mucous membranes (oral, ocular, genital). Key feature distinguishing SJS/TEN from EM and differentiating pemphigus from pemphigoid.',
      category: 'General'
    },
    {
      term: 'Nikolsky Sign',
      definition: 'Lateral pressure on normal-appearing skin causes epidermis to separate/slide. Positive in pemphigus vulgaris and SJS/TEN; negative in bullous pemphigoid.',
      category: 'Blistering Disorders'
    },
    {
      term: 'Onycholysis',
      definition: 'Separation of the nail plate from the nail bed. Can occur in psoriasis, fungal infections, trauma.',
      category: 'Psoriasis'
    },
    {
      term: 'Panniculitis',
      definition: 'Inflammation of subcutaneous fat. Erythema nodosum is the most common form.',
      category: 'Erythema Nodosum'
    },
    {
      term: 'Papule',
      definition: 'A solid, elevated lesion <5mm in diameter.',
      category: 'Morphology'
    },
    {
      term: 'Pemphigoid, Bullous',
      definition: 'Autoimmune blistering disorder with tense bullae, typically in elderly. Negative Nikolsky sign. Antibodies target basement membrane zone.',
      category: 'Blistering Disorders'
    },
    {
      term: 'Pemphigus Vulgaris',
      definition: 'Autoimmune blistering disorder with flaccid bullae and prominent mucosal involvement. Positive Nikolsky sign. Antibodies target desmogleins.',
      category: 'Blistering Disorders'
    },
    {
      term: 'Plaque',
      definition: 'An elevated, flat-topped lesion >10mm (larger than a papule). Hallmark of psoriasis.',
      category: 'Morphology'
    },
    {
      term: 'Pruritus',
      definition: 'Itching. Prominent in atopic dermatitis, minimal or absent in psoriasis.',
      category: 'General'
    },
    {
      term: 'Psoriasis',
      definition: 'Chronic inflammatory condition with well-demarcated plaques, silvery scale, and extensor distribution. Associated with nail changes and psoriatic arthritis.',
      category: 'Psoriasis'
    },
    {
      term: 'SJS (Stevens-Johnson Syndrome)',
      definition: 'Severe mucocutaneous reaction with <10% BSA (mild) or 10-30% BSA (overlap). Mucosal involvement is key. Often drug-triggered.',
      category: 'SJS/TEN'
    },
    {
      term: 'Target Lesion',
      definition: 'Lesion with concentric rings resembling a target. True target lesions have three zones: dark center, pale middle, red outer. Pathognomonic for erythema multiforme.',
      category: 'Erythema Multiforme'
    },
    {
      term: 'TEN (Toxic Epidermal Necrolysis)',
      definition: 'Severe mucocutaneous reaction with >30% BSA involvement and extensive mucosal involvement. Medical emergency.',
      category: 'SJS/TEN'
    },
    {
      term: 'Tense Bulla',
      definition: 'A firm, intact blister with thick roof. Characteristic of bullous pemphigoid (subepidermal blistering).',
      category: 'Morphology'
    },
    {
      term: 'Vesicle',
      definition: 'A small fluid-filled blister <5mm in diameter.',
      category: 'Morphology'
    }
  ]

  const categories = ['All', ...Array.from(new Set(glossaryTerms.map(t => t.category))).sort()]

  const filteredTerms = glossaryTerms
    .filter(term => {
      const matchesSearch = term.term.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          term.definition.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory = selectedCategory === 'All' || term.category === selectedCategory
      return matchesSearch && matchesCategory
    })
    .sort((a, b) => a.term.localeCompare(b.term))

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 rounded-lg bg-teal-100 dark:bg-teal-900/20">
            <BookOpen className="h-8 w-8 text-teal-600" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              Dermatology Glossary
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Essential terminology and definitions
            </p>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search terms..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full md:w-48 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            >
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 text-sm text-gray-600 dark:text-gray-400">
          Showing {filteredTerms.length} of {glossaryTerms.length} terms
        </div>
      </div>

      {/* Terms List */}
      <div className="space-y-4">
        {filteredTerms.map((item, idx) => (
          <div
            key={idx}
            className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
          >
            <div className="flex items-start justify-between mb-2">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {item.term}
              </h3>
              <span className="text-xs px-3 py-1 rounded-full bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300">
                {item.category}
              </span>
            </div>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              {item.definition}
            </p>
          </div>
        ))}
      </div>

      {filteredTerms.length === 0 && (
        <div className="bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
          <p className="text-gray-600 dark:text-gray-400">No terms found matching your search.</p>
        </div>
      )}
    </div>
  )
}
