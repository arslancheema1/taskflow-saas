import { Zap } from 'lucide-react';

export default function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="w-12 h-12 bg-brand-600 rounded-xl flex items-center justify-center mx-auto mb-4 animate-pulse">
          <Zap size={22} className="text-white" />
        </div>
        <p className="text-gray-400 text-sm">Loading TaskFlow...</p>
      </div>
    </div>
  );
}
