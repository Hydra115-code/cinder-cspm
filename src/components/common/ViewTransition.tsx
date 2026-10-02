import React, { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

interface ViewTransitionProps {
  children: React.ReactNode;
  transitionKey: string;
}

export const ViewTransition: React.FC<ViewTransitionProps> = ({ children, transitionKey }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (containerRef.current) {
        gsap.fromTo(
          containerRef.current,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out' }
        );
      }
    },
    { dependencies: [transitionKey], scope: containerRef }
  );

  return (
    <div ref={containerRef} className="w-full">
      {children}
    </div>
  );
};
