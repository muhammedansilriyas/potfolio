const SOCIALS = [
  { id: "github", label: "GitHub", href: "https://github.com" },
  { id: "linkedin", label: "LinkedIn", href: "https://linkedin.com" },
];

const LINKS = [
  { label: "About", href: "#about" },
  { label: "Skills", href: "#skills" },
  { label: "Projects", href: "#projects" },
  { label: "Services", href: "#services" },
  { label: "Contact", href: "#contact" },
];

export default function Footer() {
  return (
    <footer className="glass-bar w-full text-white py-14 px-6 md:px-16 border-t border-white/5">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="flex flex-col items-center md:items-start gap-1">
          <a href="/" className="text-2xl font-black tracking-tight uppercase flex items-center">
            <span className="text-red-600 drop-shadow-[0_0_10px_rgba(220,38,38,0.8)]">A</span>
            <span>SWIN.</span>
          </a>
          <p className="text-[11px] text-gray-400 font-mono tracking-widest uppercase">
            Full-Stack &amp; AI Developer
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {SOCIALS.map((social) => (
            <a
              key={social.id}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-chip px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider text-gray-300 hover:text-white transition-all hover:scale-105"
            >
              {social.label}
            </a>
          ))}
        </div>

        <div className="flex flex-col items-center md:items-end gap-3">
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-gray-400 uppercase tracking-widest font-bold">
            {LINKS.map((link) => (
              <a key={link.href} href={link.href} className="hover:text-red-500 transition-colors">
                {link.label}
              </a>
            ))}
          </div>
          <div className="text-[11px] text-gray-500 font-mono uppercase tracking-wider">
            © {new Date().getFullYear()} Aswin. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
