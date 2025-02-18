
import { motion } from "framer-motion";
import { GithubIcon, Mail, MapPin } from "lucide-react";
import { useEffect, useRef } from "react";
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

const ContactSection = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);

  useEffect(() => {
    if (!mapContainer.current) return;

    // Initialize map
    mapboxgl.accessToken = 'pk.eyJ1IjoiYm9ub3Jpbm9hIiwiYSI6ImNscmxneG9uZzBhdW0ya3J5djY4NW1xdmgifQ.qEHxBgqJ8t8yk46TUm4M_g';
    
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12', // Changed to streets style for better visibility
      center: [-117.7197, 34.0967], // Coordinates for Claremont, CA
      zoom: 14
    });

    // Add marker for the location
    new mapboxgl.Marker({ color: "#403E43" }) // Using primary color
      .setLngLat([-117.7197, 34.0967])
      .addTo(map.current);

    // Add navigation controls
    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    // Cleanup
    return () => {
      map.current?.remove();
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="max-w-3xl mx-auto bg-muted rounded-lg p-6 mt-12"
    >
      <h2 className="text-2xl font-semibold text-primary mb-6 text-center">Contact Us</h2>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-secondary">
            <MapPin className="h-4 w-4" />
            <p className="text-sm">Claremont, CA 91711, USA</p>
          </div>
          <div className="flex items-center gap-2 text-secondary">
            <Mail className="h-4 w-4" />
            <a href="mailto:econllmlabcgu@gmail.com" className="text-sm hover:text-primary transition-colors">
              econllmlabcgu@gmail.com
            </a>
          </div>
          <div className="flex items-center gap-2 text-secondary">
            <GithubIcon className="h-4 w-4" />
            <a 
              href="https://github.com/Bonorinoa/EconLLM_Lab"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm hover:text-primary transition-colors"
            >
              GitHub Repository
            </a>
          </div>
          <p className="text-xs text-muted-foreground">
            Our work is licensed under the MIT License
          </p>
        </div>
        <div className="h-48 rounded-lg overflow-hidden shadow-md">
          <div ref={mapContainer} className="w-full h-full" />
        </div>
      </div>
    </motion.div>
  );
};

export default ContactSection;
