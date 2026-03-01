import HeroSection from "@/components/home/HeroSection";
import StatsSection from "@/components/home/StatsSection";
import MissionSection from "@/components/home/MissionSection";
import FeaturedWork from "@/components/home/FeaturedWork";
import CTASection from "@/components/home/CTASection";

const Home = () => {
  return (
    <div className="min-h-screen">
      <HeroSection />
      <StatsSection />
      <MissionSection />
      <FeaturedWork />
      <CTASection />
    </div>
  );
};

export default Home;
