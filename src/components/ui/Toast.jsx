import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

const Toast = ({ message, isVisible, onClose, type = 'success' }) => {
  useEffect(() => {
    if (!isVisible) return undefined;
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [isVisible, onClose]);

  const isError = type === 'error';

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-white border p-4 rounded-xl shadow-2xl max-w-sm no-print ${
            isError ? 'border-rose-200' : 'border-gold/40'
          }`}
          role="status"
        >
          <div
            className={`p-2 rounded-full shrink-0 ${
              isError ? 'bg-rose-50 text-rose-600' : 'bg-gold/15 text-gold-dark'
            }`}
          >
            {isError ? <AlertCircle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
          </div>
          <p className="text-sm font-medium text-slate-900">{message}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notification"
            className="ml-2 text-slate-400 hover:text-slate-700 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Toast;
