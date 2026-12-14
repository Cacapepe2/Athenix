import { Header } from './sections/Header'
import { Hero } from './sections/Hero'
import { BusinessSummary } from './sections/BusinessSummary'
import { Challenge } from './sections/Challenge'
import { NormToAction } from './sections/NormToAction'
import { ProductDemo } from './sections/ProductDemo'
import { Approach } from './sections/Approach'
import { Audience } from './sections/Audience'
import { Stakes } from './sections/Stakes'
import { Opportunity } from './sections/Opportunity'
import { Closing } from './sections/Closing'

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
