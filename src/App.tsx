import { MotionConfig } from 'motion/react'
import { CardFinder } from './components/CardFinder'
import { CardStudio } from './components/CardStudio'
import { Comparison } from './components/Comparison'
import { Connectivity } from './components/Connectivity'
import { Header, HowItWorks, MobileCompareBar, Networks } from './components/Editorial'
import { Experience } from './components/Experience'
import { FinancialLab } from './components/FinancialLab'
import { Closing, Costs, Faq, Footer, Security } from './components/Guidance'
import { HolographicShowcase } from './components/HolographicShowcase'
import { IridescentShowcase } from './components/IridescentShowcase'
import { SampleCards } from './components/SampleCards'
import './styles/experience.css'
import './styles/premiere.css'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <Experience />
      <main id="main" tabIndex={-1}>
        <CardStudio />
        <IridescentShowcase />
        <Networks />
        <HolographicShowcase />
        <Connectivity />
        <HowItWorks />
        <Comparison />
        <FinancialLab />
        <CardFinder />
        <SampleCards />
        <Costs />
        <Security />
        <Faq />
        <Closing />
      </main>
      <Footer />
      <MobileCompareBar />
    </MotionConfig>
  )
}
