import { useState } from "react";
import Background from "./components/Background";
import SparkCursor from "./components/SparkCursor";
import Preloader from "./components/Preloader";
import Nav from "./components/Nav";
import Hero from "./components/Hero";
import Stats from "./components/Stats";
import Projects from "./components/Projects";
import About from "./components/About";
import Services from "./components/Services";
import Skills from "./components/Skills";
import Contact from "./components/Contact";
import Footer from "./components/Footer";

export default function App() {
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);

  return (
    <div className="relative isolate min-h-screen text-gray-100 flex flex-col font-sans selection:bg-[#a31515] selection:text-white bg-[#07070a]">
      <Background />
      <div className="ambient" aria-hidden="true">
        <i className="o1" />
        <i className="o3" />
      </div>
      <SparkCursor />
      {loading && (
        <Preloader
          onComplete={() => {
            setLoading(false);
            setReady(true);
          }}
        />
      )}

      <Nav />

      <main className="relative z-10 w-full flex-1">
        <Hero ready={ready} />
        <Stats />
        <Projects />
        <About />
        <Services />
        <Skills />
        <Contact />
      </main>

      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  );
}
