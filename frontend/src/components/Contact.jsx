import React, { useEffect, useRef, useState } from 'react';
import { Mail, Phone, Clock, Send, RotateCcw } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner';
import TextDecode from './ui/TextDecode';
import { contactData } from '../data/mock';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  company: '',
  signageType: '',
  message: '',
};

const CheckmarkDrawCard = ({ onNewInquiry }) => {
  const cardRef = useRef(null);

  useEffect(() => {
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  return (
    <div
      ref={cardRef}
      className="bg-slate-50 border-2 border-red-100 rounded-2xl p-8 sm:p-10 text-center flex flex-col items-center justify-center min-h-[420px] checkmark-draw-wrapper scroll-mt-32"
      data-testid="inquiry-success-card"
    >
      <div className="w-24 h-24 mb-5 flex items-center justify-center">
        <svg
          viewBox="0 0 56 56"
          className="w-24 h-24"
          aria-hidden="true"
        >
          <circle
            cx="28"
            cy="28"
            r="25"
            fill="#fef2f2"
            stroke="#dc2626"
            strokeWidth="3.5"
            className="checkmark-circle"
          />
          <path
            d="M17 29.5 L24.5 36.5 L39.5 20.5"
            fill="none"
            stroke="#16a34a"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="checkmark-tick"
          />
        </svg>
      </div>

      <h4 className="text-2xl sm:text-3xl font-bold text-slate-800 mb-3">
        Inquiry Submitted!
      </h4>
      <p className="text-slate-600 text-base sm:text-lg max-w-md mb-7">
        Thank you for reaching out to Arrested Daylight. Our team has received your requirements and will contact you soon.
      </p>

      <div className="w-full max-w-sm border-t border-slate-200 pt-6">
        <p className="text-slate-700 font-medium mb-4">
          Would you like to submit a new inquiry?
        </p>
        <Button
          type="button"
          onClick={onNewInquiry}
          data-testid="new-inquiry-button"
          className="w-full bg-red-600 hover:bg-red-700 text-white py-6 text-base font-semibold gap-2"
        >
          <RotateCcw size={18} />
          Submit a New Inquiry?
        </Button>
      </div>
    </div>
  );
};

const Contact = () => {
  const [submitPhase, setSubmitPhase] = useState('idle'); // 'idle' | 'sending' | 'complete' | 'submitted'
  const [progress, setProgress] = useState(0);
  const [formData, setFormData] = useState(INITIAL_FORM);

  useEffect(() => {
    if (submitPhase !== 'sending') return undefined;
    setProgress(15);
    const interval = setInterval(() => {
      setProgress((prev) => (prev < 86 ? Math.min(86, prev + Math.max(4, (86 - prev) * 0.25)) : prev));
    }, 120);
    return () => clearInterval(interval);
  }, [submitPhase]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSelectChange = (value) => {
    setFormData({
      ...formData,
      signageType: value,
    });
  };

  const handleNewInquiry = () => {
    setFormData(INITIAL_FORM);
    setProgress(0);
    setSubmitPhase('idle');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.phone || !formData.message) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSubmitPhase('sending');
    try {
      const res = await fetch(`${API}/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(
          typeof err.detail === 'string' ? err.detail : 'Please check your details and try again'
        );
      }

      setProgress(100);
      setSubmitPhase('complete');
      toast.success('Thank you! We will contact you soon.');
      setFormData(INITIAL_FORM);
      setTimeout(() => {
        setSubmitPhase('submitted');
      }, 420);
    } catch (error) {
      toast.error(error.message || 'Something went wrong. Please try again.');
      setProgress(0);
      setSubmitPhase('idle');
    }
  };

  const isBusy = submitPhase === 'sending' || submitPhase === 'complete';

  return (
    <section id="contact" className="py-24 bg-white scroll-mt-28">
      <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14">
        {/* Section Header */}
        <div className="text-center mb-16">
          <TextDecode
            text="Get In Touch"
            as="span"
            className="text-red-600 font-semibold text-sm uppercase tracking-wide inline-block"
          />
          <h2 className="text-4xl md:text-5xl font-bold text-slate-800 mt-3 mb-6">
            <TextDecode text="Contact Us" duration={650} />
          </h2>
          <p className="text-lg text-slate-600 max-w-3xl mx-auto">
            Ready to elevate your brand with premium signage? Reach out to us for a consultation or quote.
          </p>
          <div className="w-24 h-1 bg-red-600 mx-auto mt-6"></div>
        </div>

        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Contact Information */}
          <div className="lg:col-span-5">
            <h3 className="text-2xl font-bold text-slate-800 mb-6">
              <TextDecode text="Contact Information" duration={650} />
            </h3>

            <div className="space-y-6">
              {/* Phone Numbers */}
              <div className="bg-slate-50 p-6 rounded-xl">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Phone className="text-red-600" size={24} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-800 mb-2">Phone</h4>
                    {contactData.phones.map((phone, index) => (
                      <div key={index} className="mb-2 last:mb-0">
                        <a
                          href={`tel:${phone.number}`}
                          className="text-red-600 hover:text-red-700 font-medium block"
                        >
                          {phone.number}
                        </a>
                        <span className="text-slate-500 text-sm">{phone.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Email */}
              <div className="bg-slate-50 p-6 rounded-xl">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Mail className="text-red-600" size={24} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-800 mb-2">Email</h4>
                    <a
                      href={`mailto:${contactData.email}`}
                      className="text-red-600 hover:text-red-700 break-all"
                    >
                      {contactData.email}
                    </a>
                  </div>
                </div>
              </div>

              {/* Business Hours */}
              <div className="bg-slate-50 p-6 rounded-xl">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Clock className="text-red-600" size={24} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-800 mb-2">Business Hours</h4>
                    <p className="text-slate-600">{contactData.hours}</p>
                    <p className="text-slate-500 text-sm mt-1">Monday - Saturday</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Inquiry Form / Checkmark Draw */}
          <div className="lg:col-span-7">
            <h3 className="text-2xl font-bold text-slate-800 mb-6">
              <TextDecode text="Request a Quote" duration={650} />
            </h3>

            {submitPhase === 'submitted' ? (
              <CheckmarkDrawCard onNewInquiry={handleNewInquiry} />
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5 bg-slate-50/70 p-6 sm:p-8 rounded-2xl border border-slate-200/80">
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <Label htmlFor="name">Full Name *</Label>
                    <Input
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Your name"
                      className="mt-1 bg-white"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email Address *</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="your.email@example.com"
                      className="mt-1 bg-white"
                      required
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+91 98765 43210"
                      className="mt-1 bg-white"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="company">Company Name</Label>
                    <Input
                      id="company"
                      name="company"
                      value={formData.company}
                      onChange={handleChange}
                      placeholder="Your company (optional)"
                      className="mt-1 bg-white"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="signageType">Signage Type</Label>
                  <Select onValueChange={handleSelectChange} value={formData.signageType}>
                    <SelectTrigger className="mt-1 bg-white">
                      <SelectValue placeholder="Select signage type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LED Signage">LED Signage</SelectItem>
                      <SelectItem value="Acrylic Signage">Acrylic Signage</SelectItem>
                      <SelectItem value="ACP Signage">ACP Signage</SelectItem>
                      <SelectItem value="Hoarding Boards">Hoarding Boards</SelectItem>
                      <SelectItem value="Not Sure">Not Sure / Multiple</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="message">Message *</Label>
                  <Textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Tell us about your signage requirements..."
                    className="mt-1 min-h-32 bg-white"
                    required
                  />
                </div>

                {/* Button to Progress */}
                <button
                  type="submit"
                  disabled={isBusy}
                  data-testid="inquiry-submit-button"
                  className={`relative w-full overflow-hidden rounded-lg text-white font-semibold transition-all duration-300 flex items-center justify-center shadow-md ${
                    isBusy
                      ? 'h-14 bg-slate-800 cursor-wait'
                      : 'py-4 text-lg bg-red-600 hover:bg-red-700 group'
                  }`}
                >
                  {isBusy && (
                    <>
                      <span
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-red-600 via-red-500 to-emerald-500 transition-all duration-200 ease-out"
                        style={{ width: `${Math.round(progress)}%` }}
                      />
                      <span className="absolute inset-y-0 left-0 w-1/3 bg-white/20 skew-x-[-20deg] btn-progress-shimmer" />
                    </>
                  )}
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {submitPhase === 'sending' && (
                      <>Sending Inquiry... {Math.round(progress)}%</>
                    )}
                    {submitPhase === 'complete' && <>Sent! 100%</>}
                    {submitPhase === 'idle' && (
                      <>
                        Send Inquiry
                        <Send
                          className="ml-1 group-hover:translate-x-1 transition-transform"
                          size={20}
                        />
                      </>
                    )}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
