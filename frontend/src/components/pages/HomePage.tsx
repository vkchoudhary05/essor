import React, { useState } from 'react';
import { ServiceItem, TrainingCourse, CMSContent } from '../../types';

// Modular Home Components
import { HeroSection } from '../home/HeroSection';
import { StandardsMarquee } from '../home/StandardsMarquee';
import { ServicesSection } from '../home/ServicesSection';
import { TrainingSection } from '../home/TrainingSection';
import { GoogleReviewsSection } from '../home/GoogleReviewsSection';
import { CtaBanner } from '../home/CtaBanner';
import { CertificateModal } from '../common/CertificateModal';
import { BrochureBand, BrochurePrompt } from '../home/BrochureCta';

interface HomePageProps {
  cms: CMSContent;
  services: ServiceItem[];
  courses: TrainingCourse[];
  onNavigate: (path: string) => void;
  onOpenEnquiry: (service?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  cms,
  services,
  courses,
  onNavigate,
  onOpenEnquiry
}) => {
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);

  return (
    <div id="top" className="w-full bg-[#fafbf9] relative">
      {/* 1. Simple, User-Friendly Hero Section with Visual Pillars & Instant Certificate Sample Access */}
      <HeroSection 
        cms={cms} 
        services={services}
        courses={courses}
        onNavigate={onNavigate} 
        onOpenEnquiry={onOpenEnquiry} 
        onOpenCertModal={() => setIsCertModalOpen(true)}
      />

      {/* 2. Recognized Standards & Regulatory Codes (FSSAI, ISO 22000, HACCP, BRCGS) */}
      <StandardsMarquee courses={courses} onNavigate={onNavigate} onOpenEnquiry={onOpenEnquiry} />

      {/* 3. Food Safety Academy Courses & Microbiology Capability */}
      <TrainingSection 
        courses={courses}
        onNavigate={onNavigate}
        onOpenEnquiry={onOpenEnquiry}
        onOpenCertModal={() => setIsCertModalOpen(true)}
      />

      {/* The certificate sample and "Why ESSOR" sections were taken off the home page to keep it short.
          Their components remain in ../home; the training block now links to the sample and the verify page. */}

      {/* 4. Core Food Safety & Compliance Services (Clean, Non-Duplicating Grid) */}
      <ServicesSection 
        services={services} 
        onNavigate={onNavigate} 
        onOpenEnquiry={onOpenEnquiry} 
      />

      {/* Company brochure: visitors enter their email and the brochure is emailed to them */}
      <BrochureBand />

      {/* Google reviews: live review cards when the Places API key works, otherwise Google's map card with our rating */}
      <GoogleReviewsSection />

      {/* The 4-step process section was taken off the home page; it still lives on /our-process. */}

      {/* The "What do you produce?" sectors section was taken off the home page; the component is kept in home/SectorsShowcase.tsx. */}

      {/* 9. Direct Discussion & Immediate Consultation Callout */}
      <CtaBanner 
        onNavigate={onNavigate} 
        onOpenEnquiry={onOpenEnquiry} 
      />

      {/* Small card at the bottom after a few seconds, once per visit; it never covers the page */}
      <BrochurePrompt />

      {/* Interactive Full-Screen Certificate Sample Modal */}
      <CertificateModal 
        isOpen={isCertModalOpen}
        onClose={() => setIsCertModalOpen(false)}
        onNavigateToVerify={(certNumber) => onNavigate(`/verify-certificate?cert=${certNumber}`)}
        onOpenEnquiry={() => onOpenEnquiry('Training & Capability')}
      />
    </div>
  );
};
