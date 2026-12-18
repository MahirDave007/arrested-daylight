import React from 'react';
import { ArrowRight, Zap, Award, Users, Sparkles } from 'lucide-react';
import { Button } from './ui/button';
import NumberOdometer from './ui/NumberOdometer';
import { heroData } from '../data/mock';

const Hero = () => {
  const scrollTo = (selector) => {
    const element = document.querySelector(selector);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="home" className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background Image with Overlay */}
      <div
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${heroData.image})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-900/90 to-red-950/75"></div>
      </div>

      {/* Content */}
      <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 pt-36 pb-20 relative z-10">
        <div className="grid lg:grid-cols-12 gap-10 xl:gap-14 items-center">
          {/* Left Column */}
          <div className="lg:col-span-7">
            <div className="inline-block mb-6">
              <span className="px-4 py-2 bg-red-600/20 border border-red-400/30 rounded-full text-red-300 text-sm font-medium backdrop-blur-sm">
                Since 1995 • Trusted Signage Partner
              </span>
            </div>

            <h1 className="text-5xl sm:text-6xl xl:text-7xl font-bold text-white mb-5 leading-tight">
              {heroData.title}
            </h1>

            <p className="text-2xl sm:text-3xl xl:text-4xl text-red-300 font-semibold mb-5">
              {heroData.subtitle}
            </p>

            <p className="text-lg sm:text-xl text-slate-200 mb-9 max-w-2xl leading-relaxed">
              {heroData.description}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mb-12">
              <Button
                onClick={() => scrollTo('#contact')}
                className="bg-red-600 hover:bg-red-700 text-white px-8 py-6 text-lg group"
              >
                Request a Quote
                <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button
                onClick={() => scrollTo('#projects')}
                variant="outline"
                className="border-2 border-white/30 bg-white/5 text-white hover:bg-white/15 px-8 py-6 text-lg backdrop-blur-sm"
              >
                View Our Work
              </Button>
            </div>

            {/* Odometer Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-5 border border-white/20">
                <div className="flex items-center gap-3 mb-2">
                  <Award className="text-red-400 flex-shrink-0" size={28} />
                  <div className="text-3xl xl:text-4xl font-bold text-white">
                    <NumberOdometer value="29+" />
                  </div>
                </div>
                <div className="text-slate-300 text-sm sm:text-base">Years of Excellence</div>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-xl p-5 border border-white/20">
                <div className="flex items-center gap-3 mb-2">
                  <Zap className="text-red-400 flex-shrink-0" size={28} />
                  <div className="text-3xl xl:text-4xl font-bold text-white">
                    <NumberOdometer value="1000+" />
                  </div>
                </div>
                <div className="text-slate-300 text-sm sm:text-base">Projects Completed</div>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-xl p-5 border border-white/20">
                <div className="flex items-center gap-3 mb-2">
                  <Users className="text-red-400 flex-shrink-0" size={28} />
                  <div className="text-3xl xl:text-4xl font-bold text-white">
                    <NumberOdometer value="15+" />
                  </div>
                </div>
                <div className="text-slate-300 text-sm sm:text-base">Team Members</div>
              </div>
            </div>
          </div>

          {/* Right Column Showcase Card */}
          <div className="lg:col-span-5">
            <div
              onClick={() => scrollTo('#projects')}
              className="group cursor-pointer rounded-2xl overflow-hidden bg-slate-900/80 border border-white/15 shadow-2xl backdrop-blur-md hover:border-red-400/50 transition-all duration-300"
            >
              <div className="relative aspect-video overflow-hidden bg-black">
                <img
                  src={heroData.showcaseGif}
                  alt="Arrested Daylight Illuminated LED Facade Showcase"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600 text-white text-xs font-semibold shadow">
                  <Sparkles size={14} />
                  Live LED Installation
                </div>
              </div>
              <div className="p-6">
                <h2 className="text-xl font-bold text-white mb-2">
                  Custom Signage Built for Visibility
                </h2>
                <p className="text-slate-300 text-sm mb-4">
                  From pixel-LED facades to corporate acrylic branding, ACP elevations, and highway hoardings across Gujarat.
                </p>
                <div className="flex flex-wrap gap-2">
                  {['LED Signage', 'Acrylic 3D', 'ACP Cladding', 'Hoardings'].map((tag) => (
                    <span
                      key={tag}
                      className="text-xs px-3 py-1 rounded-full bg-white/10 text-slate-200 border border-white/15"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Animated Scroll Indicator */}
      <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-10 hidden sm:block">
        <div className="w-6 h-10 border-2 border-white/40 rounded-full flex justify-center">
          <div className="w-1.5 h-3 bg-white/60 rounded-full mt-2 animate-bounce"></div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
