import type { Metadata } from "next";
import Image from "next/image";
export const metadata: Metadata = { title: "About" };
export default function AboutPage() {
  return <main id="main-content" className="editorial-page">
    <p className="eyebrow">About the project</p><h1>Making campus water data easier to explore.</h1>
    <div className="editorial-grid">
      <p className="lede">From Tap to Tributary maps PFAS measurements across indoor drinking-water fixtures and outdoor water-sampling locations at the University of Illinois Urbana-Champaign.</p>
      <div className="prose">
        <h2>What we monitor</h2><p>Explore campus buildings, streams, and other outdoor sampling locations. Each location has a record of collection dates and individual compound results, so measurements can be reviewed across place and time.</p>
        <h2>How to use the explorer</h2><p>Choose a map point or use the location list. Search by name, site code, address, or water type. Filter indoor and outdoor locations, then use the measurement dropdown to inspect a compound or the PFAS overview.</p>
        <h2>Choose your overview</h2><p>Each location automatically selects compounds with results in every sample that has usable measurements. Nondetects count as results; samples without results remain gaps. If no compounds are shared, the overview uses the latest sample with usable results and explains any remaining gaps. Open “Compounds in overview” to customize the selection or choose “Use available data” to restore it. Opening another location starts a new automatic selection. Different locations may use different compound sets, so check the selection before comparing their totals.</p>
        <div className="notice"><strong>Reading the results</strong><p>The overview sums detected concentrations for the selected compounds within each sample. ND means not detected, not a measured zero. “No result” means no measurement is available. “Incomplete” means only some selected compounds have results; no total is shown for that sample.</p></div>
        <h2 className="about-spacing">Statistics and history</h2><p>Minimum, average, and maximum use detected results only. Overview statistics use complete samples with at least one detection. Chart lines stop at nondetects and unavailable results. Concentrations are displayed in ng/L; an overview sum is not a safety rating.</p>
      </div>
    </div>
    <section className="sponsor-section" aria-labelledby="sponsor-heading">
      <div>
        <p className="eyebrow">Project support</p>
        <h2 id="sponsor-heading">Made possible with support from</h2>
      </div>
      <Image className="sponsor-logo" src="/sponsors/ssc.png" alt="Student Sustainability Committee" width={566} height={172} />
    </section>
  </main>;
}
