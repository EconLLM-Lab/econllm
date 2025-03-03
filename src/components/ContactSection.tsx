
import { motion } from "framer-motion";
import { GithubIcon, Mail, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

const ContactSection = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapboxToken, setMapboxToken] = useState<string>(
    localStorage.getItem('mapbox_token') || ''
  );
  const [showTokenInput, setShowTokenInput] = useState<boolean>(!localStorage.getItem('mapbox_token'));

  const initializeMap = () => {
    if (!mapContainer.current || !mapboxToken) return;
    
    try {
      // Initialize map
      mapboxgl.accessToken = mapboxToken;
      
      if (map.current) map.current.remove();
      
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/streets-v12',
        center: [-117.7197, 34.0967], // Coordinates for Claremont, CA
        zoom: 14
      });
  
      // Add marker for the location
      new mapboxgl.Marker({ color: "#3B82F6" }) // Using blue color to match theme
        .setLngLat([-117.7197, 34.0967])
        .addTo(map.current);
  
      // Add navigation controls
      map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
      
      toast.success("Map loaded successfully!");
      setShowTokenInput(false);
      localStorage.setItem('mapbox_token', mapboxToken);
    } catch (error) {
      console.error("Error initializing map:", error);
      toast.error("Failed to load map. Please check your Mapbox token.");
      setShowTokenInput(true);
    }
  };

  const handleTokenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapboxToken) {
      toast.error("Please enter a Mapbox token");
      return;
    }
    initializeMap();
  };

  useEffect(() => {
    if (mapboxToken && !showTokenInput) {
      initializeMap();
    }
    
    // Cleanup
    return () => {
      map.current?.remove();
    };
  }, []);

  const handleTokenChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMapboxToken(e.target.value);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="max-w-3xl mx-auto bg-muted rounded-lg p-6 mt-12"
    >
      <h2 className="text-2xl font-semibold text-blue-600 mb-6 text-center">Contact Us</h2>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-secondary">
            <MapPin className="h-4 w-4" />
            <p className="text-sm">Claremont, CA 91711, USA</p>
          </div>
          <div className="flex items-center gap-2 text-secondary">
            <Mail className="h-4 w-4" />
            <a href="mailto:econllmlabcgu@gmail.com" className="text-sm hover:text-blue-500 transition-colors">
              econllmlabcgu@gmail.com
            </a>
          </div>
          <div className="flex items-center gap-2 text-secondary">
            <GithubIcon className="h-4 w-4" />
            <a 
              href="https://github.com/Bonorinoa/EconLLM_Lab"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm hover:text-blue-500 transition-colors"
            >
              GitHub Repository
            </a>
          </div>
          <p className="text-xs text-muted-foreground">
            Our work is licensed under the MIT License
          </p>
        </div>
        <div className="h-48 rounded-lg overflow-hidden shadow-md relative">
          {showTokenInput ? (
            <div className="absolute inset-0 bg-muted-foreground/5 flex flex-col items-center justify-center p-4">
              <p className="text-sm text-muted-foreground mb-2">Please enter your Mapbox token to display the map</p>
              <form onSubmit={handleTokenSubmit} className="w-full space-y-2">
                <Input 
                  value={mapboxToken}
                  onChange={handleTokenChange}
                  placeholder="Enter Mapbox token"
                  className="text-xs"
                />
                <Button type="submit" size="sm" className="w-full">
                  Load Map
                </Button>
              </form>
              <p className="text-xs text-muted-foreground mt-2">
                Get your token at <a href="https://www.mapbox.com/" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-500">mapbox.com</a>
              </p>
            </div>
          ) : (
            <div ref={mapContainer} className="w-full h-full" />
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default ContactSection;
