import HeroSection from "@/components/home/HeroSection";
import AboutSection from "@/components/home/AboutSection";
import FeaturedWork from "@/components/home/FeaturedWork";
import CTASection from "@/components/home/CTASection";
import { usePageTitle } from "@/hooks/usePageTitle";

const Home = () => {
  usePageTitle();
  return (
    <div className="min-h-screen">
      <HeroSection />
      <AboutSection />
      <FeaturedWork />
      <CTASection />
    </div>
  );
};

export default Home;
