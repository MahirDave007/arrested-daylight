import React from 'react';
import { Target, CheckCircle2, Lightbulb, Shield } from 'lucide-react';
import NumberOdometer from './ui/NumberOdometer';
import TextDecode from './ui/TextDecode';
import { aboutData } from '../data/mock';

const About = () => {
  return (
    <section id="about" className="py-24 bg-slate-50 scroll-mt-28">
      <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14">
        {/* Section Header */}
        <div className="text-center mb-16">
          <TextDecode
            text="About Us"
            as="span"
            className="text-red-600 font-semibold text-sm uppercase tracking-wide inline-block"
          />
          <h2 className="text-4xl md:text-5xl font-bold text-slate-800 mt-3 mb-6">
            <TextDecode text={aboutData.title} duration={700} />
          </h2>
          <div className="w-24 h-1 bg-red-600 mx-auto"></div>
        </div>

        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center mb-16">
          <div className="lg:col-span-5">
            <p className="text-lg text-slate-700 leading-relaxed mb-6">
              {aboutData.description}
            </p>

            <div className="bg-white p-7 rounded-xl border-l-4 border-red-600 shadow-sm">
              <div className="flex items-start gap-4">
                <Target className="text-red-600 flex-shrink-0 mt-1" size={26} />
                <div>
                  <h3 className="font-bold text-slate-800 text-lg mb-2">
                    <TextDecode text="Our Mission" duration={600} />
                  </h3>
                  <p className="text-slate-600 leading-relaxed">
                    {aboutData.mission}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
            {aboutData.highlights.map((item, index) => (
              <div
                key={index}
                className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow border-t-4 border-red-600 flex flex-col justify-center overflow-hidden"
              >
                <div className="text-3xl sm:text-4xl font-bold text-red-600 mb-2">
                  <NumberOdometer value={item.value} />
                </div>
                <div className="text-slate-600 font-medium text-sm sm:text-base">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Why Choose Us */}
        <div>
          <h3 className="text-3xl font-bold text-slate-800 text-center mb-10">
            <TextDecode text="Why Choose Arrested Daylight?" duration={800} />
          </h3>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-all hover:-translate-y-1">
              <div className="w-14 h-14 bg-red-100 rounded-lg flex items-center justify-center mb-4">
                <CheckCircle2 className="text-red-600" size={28} />
              </div>
              <h4 className="text-xl font-bold text-slate-800 mb-3">
                <TextDecode text="Quality Craftsmanship" duration={650} />
              </h4>
              <p className="text-slate-600 leading-relaxed">
                Nearly three decades of experience ensuring every sign meets the highest standards of quality and durability.
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-all hover:-translate-y-1">
              <div className="w-14 h-14 bg-red-100 rounded-lg flex items-center justify-center mb-4">
                <Lightbulb className="text-red-600" size={28} />
              </div>
              <h4 className="text-xl font-bold text-slate-800 mb-3">
                <TextDecode text="Custom Solutions" duration={650} delay={120} />
              </h4>
              <p className="text-slate-600 leading-relaxed">
                Tailored signage designs that perfectly align with your brand identity and business objectives.
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-all hover:-translate-y-1">
              <div className="w-14 h-14 bg-red-100 rounded-lg flex items-center justify-center mb-4">
                <Shield className="text-red-600" size={28} />
              </div>
              <h4 className="text-xl font-bold text-slate-800 mb-3">
                <TextDecode text="Trusted Partner" duration={650} delay={240} />
              </h4>
              <p className="text-slate-600 leading-relaxed">
                Registered MSME with proven track record of delivering exceptional results for 300+ satisfied clients.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
