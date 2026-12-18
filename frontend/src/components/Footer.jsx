import React from 'react';
import { Mail, Phone } from 'lucide-react';
import TextDecode from './ui/TextDecode';
import { contactData } from '../data/mock';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const scrollToSection = (href) => {
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer className="bg-slate-900 text-white">
      <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-12">
        <div className="grid md:grid-cols-4 gap-8 lg:gap-12">
          {/* Company Info (Logo 75% bigger: 64px -> 112px) */}
          <div className="md:col-span-2">
            <img
              src="/arrested-daylight-logo.png"
              alt="Arrested Daylight Logo"
              className="h-24 sm:h-28 w-auto mb-5"
            />
            <p className="text-slate-300 mb-4 max-w-lg leading-relaxed">
              Your trusted signage manufacturing partner since 1995. We specialize in LED, Acrylic, ACP, and Hoarding sign boards for comprehensive business branding solutions.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-lg font-semibold mb-4">
              <TextDecode text="Quick Links" duration={600} />
            </h4>
            <ul className="space-y-2.5">
              <li>
                <button
                  onClick={() => scrollToSection('#home')}
                  className="text-slate-300 hover:text-red-400 transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollToSection('#about')}
                  className="text-slate-300 hover:text-red-400 transition-colors"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollToSection('#products')}
                  className="text-slate-300 hover:text-red-400 transition-colors"
                >
                  Products
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollToSection('#projects')}
                  className="text-slate-300 hover:text-red-400 transition-colors"
                >
                  Projects
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollToSection('#contact')}
                  className="text-slate-300 hover:text-red-400 transition-colors"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="text-lg font-semibold mb-4">
              <TextDecode text="Contact Us" duration={600} />
            </h4>
            <ul className="space-y-3">
              {contactData.phones.map((phone, index) => (
                <li key={index}>
                  <a
                    href={`tel:${phone.number}`}
                    className="flex items-start gap-2 text-slate-300 hover:text-red-400 transition-colors"
                  >
                    <Phone size={18} className="text-red-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <div>{phone.number}</div>
                      <div className="text-xs text-slate-400">{phone.name}</div>
                    </div>
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={`mailto:${contactData.email}`}
                  className="flex items-center gap-2 text-slate-300 hover:text-red-400 transition-colors break-all"
                >
                  <Mail size={18} className="text-red-400 flex-shrink-0" />
                  <span className="text-sm">{contactData.email}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-800 mt-10 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-slate-400 text-sm">
              © {currentYear} Arrested Daylight. All rights reserved.
            </p>
            <p className="text-slate-400 text-sm">
              Registered MSME • GST Registered • Based in Ahmedabad
              <a
                href="/admin"
                data-testid="owner-login-link"
                className="ml-3 text-slate-500 hover:text-slate-300"
              >
                Owner login
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
