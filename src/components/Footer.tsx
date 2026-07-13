import { Link } from "react-router-dom";
import { GithubIcon, Mail, MapPin } from "lucide-react";

const Footer = () => {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border bg-[hsl(222,47%,11%)] text-white/80">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-block text-xl font-semibold mb-3">
              <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] via-[hsl(221,83%,65%)] to-[hsl(270,70%,65%)] bg-clip-text text-transparent">
                EconLLM Lab
              </span>
            </Link>
            <p className="text-sm text-white/60 max-w-md leading-relaxed">
              A research lab at Claremont Graduate University working at the
              intersection of behavioral and experimental economics, AI, and
              computational methodology.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3 uppercase tracking-wide">
              Explore
            </h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/research" className="hover:text-white transition-colors">Research</Link></li>
              <li><Link to="/team" className="hover:text-white transition-colors">Team</Link></li>
              <li><Link to="/workshops" className="hover:text-white transition-colors">Workshops</Link></li>
              <li><Link to="/press" className="hover:text-white transition-colors">In the News</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3 uppercase tracking-wide">
              Connect
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="mailto:econllmlabcgu@gmail.com" className="inline-flex items-center gap-2 hover:text-white transition-colors">
                  <Mail className="w-3.5 h-3.5" /> Email us
                </a>
              </li>
              <li>
                <a href="https://github.com/orgs/EconLLM-Lab/repositories" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-white transition-colors">
                  <GithubIcon className="w-3.5 h-3.5" /> GitHub
                </a>
              </li>
              <li className="inline-flex items-center gap-2 text-white/50">
                <MapPin className="w-3.5 h-3.5" /> Claremont, CA
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between gap-3 text-xs text-white/50">
          <p>© {year} EconLLM Lab. Released under the MIT License.</p>
          <p>Claremont Graduate University · 150 E 10th St, Claremont, CA 91711</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
