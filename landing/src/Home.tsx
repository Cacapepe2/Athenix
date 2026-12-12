import { Header } from './components/sections/Header'
import { Hero } from './components/sections/Hero'
import { BusinessSummary } from './components/sections/BusinessSummary'
import { Challenge } from './components/sections/Challenge'
import { NormToAction } from './components/sections/NormToAction'
import { ProductDemo } from './components/sections/ProductDemo'
import { Approach } from './components/sections/Approach'
import { Audience } from './components/sections/Audience'
import { Stakes } from './components/sections/Stakes'
import { Opportunity } from './components/sections/Opportunity'
import { Closing } from './components/sections/Closing'

/** Página inicial (/). Em arquivo próprio para as animações (Motion) e as seções não pesarem nas páginas da demo. */
export function Home() {
  return <>
    <Header />
    <main id="conteudo">
      <Hero />
      <BusinessSummary />
      <Challenge />
      <NormToAction />
      <ProductDemo />
      <Approach />
      <Audience />
      <Stakes />
      <Opportunity />
    </main>
    <Closing />
  </>
}
