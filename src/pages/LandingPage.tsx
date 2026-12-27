import Navbar from '../components/landing/Navbar'
import Hero from '../../src/components/landing/Hero'
import HowItWorks from '../components/landing/HowItWorks'
import Features from '../components/landing/Features'
import About from '../components/landing/About'
import Footer from '../components/landing/Footer'

function LandingPage() {
  return (
    <>
      <div className="min-h-screen">
        <Navbar />
        <main>
          <Hero />
          <HowItWorks />
          <Features />
          <About />
        </main>
        <Footer />
      </div>
    </>

  )
}

export default LandingPage