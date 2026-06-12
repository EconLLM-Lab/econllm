import HeroSection from "@/components/home/HeroSection";
import AboutSection from "@/components/home/AboutSection";
import FeaturedWork from "@/components/home/FeaturedWork";
import CTASection from "@/components/home/CTASection";
import { Seo } from "@/components/Seo";

const Home = () => {
  return (
    <div className="min-h-screen">
      <Seo
        title="EconLLM Lab — AI × Economics Research"
        description="EconLLM Lab integrates large language models into economics research — synthetic cultural agents, LLMs as economic agents, cultural alignment, and high-dimensional econometrics."
        path="/"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "EconLLM Lab",
          url: "https://econllm-lab.com",
          inLanguage: "en",
        }}
      />
      <HeroSection />
      <AboutSection />
      <FeaturedWork />
      <CTASection />
    </div>
  );
};

export default Home;
