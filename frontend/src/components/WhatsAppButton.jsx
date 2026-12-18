import React from 'react';
import { MessageCircle } from 'lucide-react';
import { whatsappData } from '../data/mock';
const WhatsAppButton = () => {
  const href = `https://wa.me/${whatsappData.number}?text=${encodeURIComponent(whatsappData.message)}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with ${whatsappData.name} on WhatsApp`}
      data-testid="whatsapp-float-button"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white rounded-full shadow-lg px-4 py-3 transition-colors"
    >
      <MessageCircle size={26} />
      <span className="hidden sm:inline font-semibold text-sm">Chat on WhatsApp</span>
    </a>
  );
};
export default WhatsAppButton;