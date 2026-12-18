import React, { useState } from 'react';
import { ServiceItem, TrainingCourse, CMSContent } from '../../types';

// Modular Home Components
import { HeroSection } from '../home/HeroSection';
import { StandardsMarquee } from '../home/StandardsMarquee';
import { ServicesSection } from '../home/ServicesSection';
import { TrainingSection } from '../home/TrainingSection';
import { GoogleReviewsSection } from '../home/GoogleReviewsSection';
import { SectorsShowcase } from '../home/SectorsShowcase';
import { CtaBanner } from '../home/CtaBanner';
import { CertificateModal } from '../common/CertificateModal';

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

      {/* 3. Core Food Safety & Compliance Services (Clean, Non-Duplicating Grid) */}
      <ServicesSection 
        services={services} 
        onNavigate={onNavigate} 
        onOpenEnquiry={onOpenEnquiry} 
      />

      {/* The certificate sample and "Why ESSOR" sections were taken off the home page to keep it short.
          Their components remain in ../home; the training block now links to the sample and the verify page. */}

      {/* 5. Food Safety Academy Courses & Microbiology Capability */}
      <TrainingSection 
        courses={courses}
        onNavigate={onNavigate}
        onOpenEnquiry={onOpenEnquiry}
        onOpenCertModal={() => setIsCertModalOpen(true)}
      />

      {/* Google reviews: live review cards when the Places API key works, otherwise Google's map card with our rating */}
      <GoogleReviewsSection />

      {/* The 4-step process section was taken off the home page; it still lives on /our-process. */}

      {/* 7. Food Industry Processing Environments We Support */}
      <SectorsShowcase 
        onNavigate={onNavigate} 
        onOpenEnquiry={onOpenEnquiry} 
      />

      {/* 9. Direct Discussion & Immediate Consultation Callout */}
      <CtaBanner 
        onNavigate={onNavigate} 
        onOpenEnquiry={onOpenEnquiry} 
      />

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
