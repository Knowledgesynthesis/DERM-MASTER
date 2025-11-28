import { Settings as SettingsIcon, Moon, Sun, Info, AlertTriangle, BookOpen, Heart } from 'lucide-react'
import { useThemeStore } from '../store/themeStore'

export default function Settings() {
  const { theme, toggleTheme } = useThemeStore()

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 rounded-lg bg-gray-100 dark:bg-gray-800">
            <SettingsIcon className="h-8 w-8 text-gray-600 dark:text-gray-400" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              Settings
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Customize your experience
            </p>
          </div>
        </div>
      </div>

      {/* Theme Settings */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Appearance</h2>
        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
          <div className="flex items-center space-x-3">
            {theme === 'dark' ? (
              <Moon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            ) : (
              <Sun className="h-5 w-5 text-amber-600" />
            )}
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Theme</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {theme === 'dark' ? 'Dark mode' : 'Light mode'}
              </p>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors font-medium"
          >
            Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
          </button>
        </div>
      </div>

      {/* About */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
        <div className="flex items-center space-x-2 mb-4">
          <Info className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">About Derm Master</h2>
        </div>

        <div className="space-y-4 text-gray-700 dark:text-gray-300">
          <p className="leading-relaxed">
            <strong>Derm Master</strong> is an interactive educational platform designed to help medical
            professionals and students master high-yield dermatologic disorders with systemic implications.
          </p>

          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
            <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">Educational Focus</h3>
            <ul className="space-y-1 text-sm text-blue-800 dark:text-blue-400">
              <li>• Pattern recognition and morphology mastery</li>
              <li>• Systemic disease associations</li>
              <li>• Emergency dermatology recognition</li>
              <li>• Clinical reasoning frameworks</li>
              <li>• Evidence-based diagnostic approaches</li>
            </ul>
          </div>

          <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
            <h3 className="font-semibold text-purple-900 dark:text-purple-300 mb-2">Covered Topics</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-purple-800 dark:text-purple-400">
              <div>• SJS / TEN</div>
              <div>• Erythema Multiforme</div>
              <div>• Blistering Disorders</div>
              <div>• Erythema Nodosum</div>
              <div>• Eczema vs Psoriasis</div>
              <div>• Melanoma Recognition</div>
            </div>
          </div>

          <div className="flex items-center space-x-2 p-4 bg-gradient-to-r from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20 rounded-lg border border-red-200 dark:border-red-800">
            <Heart className="h-5 w-5 text-red-600 flex-shrink-0" />
            <p className="text-sm text-red-900 dark:text-red-300">
              Built with care for medical education. Designed for mobile-first learning with dark mode support.
            </p>
          </div>
        </div>
      </div>

      {/* Disclaimers */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
        <div className="flex items-center space-x-2 mb-4">
          <AlertTriangle className="h-6 w-6 text-amber-600" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Important Disclaimers</h2>
        </div>

        <div className="space-y-4">
          <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-4 border border-amber-200 dark:border-amber-800">
            <h3 className="font-semibold text-amber-900 dark:text-amber-300 mb-2">
              Educational Purposes Only
            </h3>
            <p className="text-sm text-amber-800 dark:text-amber-400 leading-relaxed">
              This application is designed exclusively for educational purposes to support learning and
              understanding of dermatologic conditions. It is NOT intended to diagnose, treat, cure, or
              prevent any disease or medical condition.
            </p>
          </div>

          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
            <h3 className="font-semibold text-red-900 dark:text-red-300 mb-2">
              Not a Substitute for Professional Medical Advice
            </h3>
            <p className="text-sm text-red-800 dark:text-red-400 leading-relaxed">
              The content provided in Derm Master does NOT replace professional medical advice, diagnosis,
              or treatment. Always seek the advice of qualified healthcare providers with any questions
              regarding medical conditions. Never disregard professional medical advice or delay seeking
              it because of information obtained from this application.
            </p>
          </div>

          <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4 border border-orange-200 dark:border-orange-800">
            <h3 className="font-semibold text-orange-900 dark:text-orange-300 mb-2">
              Medical Emergencies
            </h3>
            <p className="text-sm text-orange-800 dark:text-orange-400 leading-relaxed">
              If you suspect a medical emergency (such as Stevens-Johnson Syndrome, Toxic Epidermal
              Necrolysis, or other severe conditions), seek immediate medical attention. Do not rely
              on this application for emergency medical decisions.
            </p>
          </div>

          <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
            <h3 className="font-semibold text-purple-900 dark:text-purple-300 mb-2">
              Conceptual Information
            </h3>
            <p className="text-sm text-purple-800 dark:text-purple-400 leading-relaxed">
              All clinical scenarios, drug examples, and case presentations are conceptual and created
              for educational purposes. They are designed to illustrate diagnostic reasoning and pattern
              recognition, not to provide specific treatment protocols or medication recommendations.
            </p>
          </div>

          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
              No Warranty
            </h3>
            <p className="text-sm text-gray-700 dark:text-gray-400 leading-relaxed">
              While we strive for accuracy, Derm Master is provided "as is" without warranty of any kind.
              Medical knowledge evolves continuously, and clinical practice may vary. Users should always
              consult current medical literature and clinical guidelines.
            </p>
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
            <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
              Privacy & Data
            </h3>
            <p className="text-sm text-blue-800 dark:text-blue-400 leading-relaxed">
              Derm Master does not collect, track, or store personal data or assessment scores.
              Your learning is private. Theme preferences are stored locally in your browser.
            </p>
          </div>
        </div>
      </div>

      {/* Resources */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center space-x-2 mb-4">
          <BookOpen className="h-6 w-6 text-teal-600 dark:text-teal-400" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Additional Resources</h2>
        </div>

        <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
          <p className="leading-relaxed">
            For comprehensive dermatology education, consider consulting:
          </p>
          <ul className="space-y-2 ml-4">
            <li className="flex items-start space-x-2">
              <span className="text-teal-600 dark:text-teal-400 mt-1">•</span>
              <span>Standard dermatology textbooks and clinical references</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-teal-600 dark:text-teal-400 mt-1">•</span>
              <span>Peer-reviewed medical journals and systematic reviews</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-teal-600 dark:text-teal-400 mt-1">•</span>
              <span>Clinical practice guidelines from professional organizations</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-teal-600 dark:text-teal-400 mt-1">•</span>
              <span>Supervised clinical experience with qualified dermatologists</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
