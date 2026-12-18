import React from 'react';
import { CheckCircle, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import CarouselDepth from './ui/CarouselDepth';
import TextDecode from './ui/TextDecode';
import { productTypes } from '../data/mock';

const Products = () => {
  const scrollToContact = () => {
    const el = document.querySelector('#contact');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="products" className="py-24 bg-white overflow-hidden scroll-mt-28">
      <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14">
        {/* Section Header */}
        <div className="text-center mb-14">
          <TextDecode
            text="Our Products"
            as="span"
            className="text-red-600 font-semibold text-sm uppercase tracking-wide inline-block"
          />
          <h2 className="text-4xl md:text-5xl font-bold text-slate-800 mt-3 mb-6">
            <TextDecode text="Signage Solutions for Every Need" duration={800} />
          </h2>
          <p className="text-lg text-slate-600 max-w-3xl mx-auto">
            From illuminated LED displays to premium ACP installations, we offer comprehensive signage solutions tailored to your brand.
          </p>
          <div className="w-24 h-1 bg-red-600 mx-auto mt-6"></div>
        </div>

        {/* Depth Carousel for Products */}
        <CarouselDepth
          items={productTypes}
          testIdPrefix="products-carousel"
          heightClass="h-[525px] sm:h-[565px]"
          cardWidthClass="w-[88%] sm:w-[540px] lg:w-[640px]"
          getThumbnail={(p) => p.image}
          getTitle={(p) => p.name}
          renderCard={(product, { isActive, index }) => (
            <Card
              className={`overflow-hidden bg-white border-2 transition-shadow duration-300 ${
                isActive
                  ? 'border-red-500/40 shadow-2xl ring-1 ring-red-200'
                  : 'border-slate-200 shadow-lg'
              }`}
            >
              <div className="relative h-56 sm:h-64 overflow-hidden bg-slate-900">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent"></div>
                <div className="absolute bottom-4 left-4 flex items-center gap-2">
                  <span className="px-3 py-1 bg-red-600 text-white text-xs sm:text-sm font-semibold rounded-full">
                    Product {index + 1}
                  </span>
                </div>
              </div>

              <CardHeader className="pb-3">
                <CardTitle className="text-2xl text-slate-800">{product.name}</CardTitle>
                <CardDescription className="text-sm sm:text-base text-slate-600 leading-relaxed line-clamp-3">
                  {product.description}
                </CardDescription>
              </CardHeader>

              <CardContent>
                <div className="space-y-3">
                  <div className="font-semibold text-slate-700 text-sm">Key Features:</div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {product.features.map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <CheckCircle className="text-red-600 flex-shrink-0 mt-0.5" size={17} />
                        <span className="text-slate-600 text-xs sm:text-sm">{feature}</span>
                      </div>
                    ))}
                  </div>
                  {isActive && (
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          scrollToContact();
                        }}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-red-600 hover:text-red-700"
                      >
                        Request quote for {product.name}
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        />

        {/* CTA Section */}
        <div className="mt-16 bg-gradient-to-r from-red-600 to-red-700 rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-8 text-center lg:text-left shadow-xl">
          <div className="max-w-2xl">
            <h3 className="text-2xl sm:text-3xl font-bold text-white mb-3">
              <TextDecode text="Not Sure Which Signage Type is Right for You?" duration={750} />
            </h3>
            <p className="text-red-100 text-base sm:text-lg">
              Our experts are here to help you choose the perfect signage solution for your business needs and budget.
            </p>
          </div>
          <button
            onClick={scrollToContact}
            className="flex-shrink-0 bg-white text-red-600 px-8 py-4 rounded-lg font-semibold text-lg hover:bg-slate-100 transition-colors shadow-lg"
          >
            Get Expert Consultation
          </button>
        </div>
      </div>
    </section>
  );
};

export default Products;
