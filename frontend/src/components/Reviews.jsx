import React from 'react';
import { Star, ExternalLink } from 'lucide-react';
import TextDecode from './ui/TextDecode';
import { googleReviewData } from '../data/mock';

const Reviews = () => (
  <section id="reviews" className="py-20 bg-slate-50 scroll-mt-28" data-testid="reviews-section">
    <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14">
      <div className="bg-white rounded-2xl shadow-md border border-slate-100 p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-8">
        <div className="text-center lg:text-left max-w-2xl">
          <TextDecode
            text="Customer Reviews"
            as="span"
            className="text-red-600 font-semibold text-sm uppercase tracking-wide inline-block"
          />
          <h2 className="text-3xl md:text-4xl font-bold text-slate-800 mt-3 mb-4">
            <TextDecode text="Happy with our work? Tell the world" duration={750} />
          </h2>
          <div className="flex justify-center lg:justify-start gap-1.5 mb-4" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} size={26} className="text-yellow-400 fill-yellow-400" />
            ))}
          </div>
          <p className="text-slate-600 text-base sm:text-lg">
            Your feedback helps other businesses find trusted signage. Share your own experience on Google in just a minute.
          </p>
        </div>

        <div className="flex-shrink-0">
          <a
            href={googleReviewData.url}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="google-review-button"
            className="inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold px-9 py-4 rounded-xl text-lg transition-colors shadow-lg"
          >
            Review Us on Google
            <ExternalLink size={20} />
          </a>
        </div>
      </div>
    </div>
  </section>
);

export default Reviews;
