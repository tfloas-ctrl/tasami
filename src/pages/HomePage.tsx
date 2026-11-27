import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { FloatingSupport } from '@/components/layout/FloatingSupport';
import { Hero } from '@/components/home/Hero';
import { MarketTicker } from '@/components/home/MarketTicker';
import { Story } from '@/components/home/Story';
import { EducationSection } from '@/components/home/EducationSection';
import { Intelligence } from '@/components/home/Intelligence';
import { Features } from '@/components/home/Features';
import { Plans } from '@/components/home/Plans';
import { PerformanceShowcase } from '@/components/home/PerformanceShowcase';
import { Support } from '@/components/home/Support';

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-ink text-snow">
      <Navbar />
      <main>
        <Hero />
        <MarketTicker />
        <Story />
        <EducationSection />
        <Intelligence />
        <Features />
        <Plans />
        <PerformanceShowcase />
        <Support />
      </main>
      <Footer />
      <FloatingSupport />
    </div>
  );
}
