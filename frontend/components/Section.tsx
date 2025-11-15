import React from 'react';

interface SectionProps {
  id?: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  darkBg?: boolean;
}

export default function Section({ id, title, subtitle, children, className = '', darkBg = false }: SectionProps) {
  return (
    <section 
      id={id} 
      className={`py-20 px-4 md:px-8 ${darkBg ? 'bg-slate-950/50' : ''} ${className}`}
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16 animate-slide-up">
          <h2 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xl text-gray-300 max-w-3xl mx-auto">
              {subtitle}
            </p>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
