import React, { useEffect, useMemo, useState } from 'react';
import { Expand, Sparkles, X } from 'lucide-react';
import { Badge } from './ui/badge';
import CarouselDepth from './ui/CarouselDepth';
import NumberOdometer from './ui/NumberOdometer';
import TextDecode from './ui/TextDecode';
import { projects } from '../data/mock';

const Projects = () => {
  const [filter, setFilter] = useState('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxProject, setLightboxProject] = useState(null);

  const categories = ['All', 'LED Signage', 'Acrylic Signage', 'ACP Signage', 'Hoarding Boards'];

  const categoryCounts = useMemo(() => {
    const counts = { All: projects.length };
    projects.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, []);

  const filteredProjects = useMemo(
    () => (filter === 'All' ? projects : projects.filter((p) => p.category === filter)),
    [filter]
  );

  const handleFilterChange = (category) => {
    setFilter(category);
    setActiveIndex(0);
  };

  useEffect(() => {
    if (!lightboxProject) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxProject(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxProject]);

  return (
    <section id="projects" className="py-24 bg-slate-50 overflow-hidden scroll-mt-28">
      <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14">
        {/* Section Header */}
        <div className="text-center mb-12">
          <TextDecode
            text="Our Work"
            as="span"
            className="text-red-600 font-semibold text-sm uppercase tracking-wide inline-block"
          />
          <h2 className="text-4xl md:text-5xl font-bold text-slate-800 mt-3 mb-6">
            <TextDecode text="Featured Projects" duration={750} />
          </h2>
          <p className="text-lg text-slate-600 max-w-3xl mx-auto">
            Explore our portfolio of real signage installations across retail stores, restaurants, offices, schools, and showrooms.
          </p>
          <div className="w-24 h-1 bg-red-600 mx-auto mt-6"></div>
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => handleFilterChange(category)}
              className={`px-5 py-2.5 rounded-full font-medium transition-all text-sm sm:text-base ${
                filter === category
                  ? 'bg-red-600 text-white shadow-md'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {category} ({categoryCounts[category] || 0})
            </button>
          ))}
        </div>

        {/* Depth Carousel for Projects */}
        {filteredProjects.length > 0 ? (
          <CarouselDepth
            items={filteredProjects}
            activeIndex={activeIndex}
            onChangeIndex={setActiveIndex}
            onCenterClick={(project) => setLightboxProject(project)}
            showThumbnails={true}
            getThumbnail={(p) => p.image}
            getTitle={(p) => p.title}
            testIdPrefix="projects-carousel"
            heightClass="h-[420px] sm:h-[490px]"
            cardWidthClass="w-[88%] sm:w-[560px] lg:w-[680px]"
            renderCard={(project, { isActive }) => (
              <div
                className={`group relative overflow-hidden rounded-2xl bg-slate-900 border-2 transition-shadow duration-300 ${
                  isActive
                    ? 'border-red-500/50 shadow-2xl ring-2 ring-red-200/70'
                    : 'border-white/40 shadow-lg'
                }`}
              >
                <div className="relative h-[340px] sm:h-[420px] overflow-hidden bg-slate-950">
                  <img
                    src={project.image}
                    alt={project.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/35 to-transparent opacity-80"></div>

                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {project.isAnimated && (
                        <Badge className="bg-amber-500 text-slate-950 font-semibold flex items-center gap-1">
                          <Sparkles size={13} />
                          4s LED GIF
                        </Badge>
                      )}
                    </div>
                    <Badge className="bg-red-600 text-white">
                      {project.category}
                    </Badge>
                  </div>

                  {isActive && (
                    <button
                      type="button"
                      aria-label={`View full size: ${project.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setLightboxProject(project);
                      }}
                      className="absolute top-14 right-4 w-9 h-9 rounded-full bg-black/60 hover:bg-red-600 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
                    >
                      <Expand size={16} />
                    </button>
                  )}

                  <div className="absolute bottom-0 left-0 right-0 p-6">
                    <h3 className="text-xl sm:text-2xl font-bold text-white mb-1.5">
                      {project.title}
                    </h3>
                    <p className="text-slate-200 text-sm sm:text-base line-clamp-2">
                      {project.description}
                    </p>
                  </div>
                </div>
              </div>
            )}
          />
        ) : (
          <div className="text-center py-12">
            <p className="text-slate-500 text-lg">No projects found in this category.</p>
          </div>
        )}

        {/* Odometer Stats Section */}
        <div className="mt-16 grid md:grid-cols-3 gap-6">
          <div className="bg-white p-7 rounded-xl shadow-md text-center border-b-4 border-red-600">
            <div className="text-4xl xl:text-5xl font-bold text-red-600 mb-2">
              <NumberOdometer value="1000+" />
            </div>
            <div className="text-slate-600 font-medium">Projects Delivered</div>
          </div>

          <div className="bg-white p-7 rounded-xl shadow-md text-center border-b-4 border-red-600">
            <div className="text-4xl xl:text-5xl font-bold text-red-600 mb-2">
              <NumberOdometer value="100%" />
            </div>
            <div className="text-slate-600 font-medium">Quality Assured</div>
          </div>

          <div className="bg-white p-7 rounded-xl shadow-md text-center border-b-4 border-red-600">
            <div className="text-4xl xl:text-5xl font-bold text-red-600 mb-2">
              <NumberOdometer value="24/7" />
            </div>
            <div className="text-slate-600 font-medium">Support Available</div>
          </div>
        </div>
      </div>

      {/* Lightbox Modal for Active Project */}
      {lightboxProject && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxProject(null)}
          data-testid="project-lightbox"
        >
          <div
            className="relative max-w-5xl w-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-700 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxProject(null)}
              aria-label="Close preview"
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-black/70 text-white hover:bg-red-600 flex items-center justify-center transition-colors"
            >
              <X size={20} />
            </button>
            <div className="bg-black flex items-center justify-center max-h-[75vh]">
              <img
                src={lightboxProject.image}
                alt={lightboxProject.title}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
            <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h4 className="text-xl font-bold text-white">{lightboxProject.title}</h4>
                <p className="text-slate-300 text-sm mt-1">{lightboxProject.description}</p>
              </div>
              <Badge className="bg-red-600 text-white">{lightboxProject.category}</Badge>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Projects;
