import React from 'react';
import { BookOpen, Waves, Route, Phone } from 'lucide-react';

const members = [
  ['Christian V. Dumaran', 'SK Chairperson'],
  ['Cindyrilla T. Tabisula', 'SK Kagawad'],
  ['Mary C. Calado', 'SK Kagawad'],
  ['Katrine Grace C. Finez', 'SK Kagawad'],
  ['Fransceine C. Areniego', 'SK Kagawad'],
  ['Kurt Robin C. Castil', 'SK Kagawad'],
  ['Jerico C. Munar', 'SK Kagawad'],
  ['John Mark G. Caballero', 'SK Kagawad'],
  ['Jovelyn C. Aledan', 'SK Secretary'],
  ['Jenefer M. Carolino', 'SK Treasurer'],
];

export const communitySections = [
  ['barangay-profile','Ang barangay'], ['tala-ng-lucero','Mga tala at proyekto'],
  ['mga-patakaran','Mga patakaran'], ['sk-council','Konseho ng SK'], ['ugnayan','Ugnayan'],
];

export default function LuceroProfile({ active }) {
  return <div className="lucero-directory" lang="fil">
    <h1>Barangay Lucero</h1>
    <nav aria-label="Mga seksiyon ng barangay" className="community-sections">
      {communitySections.map(([id,label]) => <a key={id} href={'#'+id} aria-current={id===active ? 'page' : undefined}>{label}</a>)}
    </nav>
    {active === 'barangay-profile' && <section id="barangay-profile">
      <h2>Ang Barangay Lucero</h2>
      <p>Ang Lucero ay isang barangay sa Santiago Island, sa bayan ng Bolinao, lalawigan ng Pangasinan. Bahagi ito ng Rehiyon I (Ilocos Region).</p>
      <dl className="lucero-facts">
        <div><dt>Populasyon · Senso 2024</dt><dd>3,256</dd></div>
        <div><dt>Klasipikasyon ng barangay</dt><dd>Rural</dd></div>
        <div><dt>PSGC code</dt><dd>0105514016</dd></div>
      </dl>
      <a href="https://psa.gov.ph/classification/psgc/barangays/0105514000">Talaan ng Philippine Statistics Authority ↗</a>
    </section>}
    {active === 'tala-ng-lucero' && <section id="tala-ng-lucero">
      <h2>Mga tala ng Lucero</h2>
      <p>Sinuri ang mga sanggunian noong <time dateTime="2026-12-04">4 Disyembre 2026</time>. Makikita sa bawat tala ang taon at pinagmulan nito.</p>
      <div className="lucero-briefs">
        <article><Route aria-hidden="true" /><small>2026 · Pambansang badyet</small><h3>Kalsada sa Barangay Lucero</h3><p>May laang ₱9,667,000 sa General Appropriations Act para sa konstruksiyon ng kalsada mula estasyon 8+543 hanggang 9+103. Ang dokumento ay tala ng alokasyon. Kailangan pa ng ulat ng DPWH para sa progreso ng proyekto.</p><a href="https://www.dbm.gov.ph/wp-content/uploads/GAA/GAA2026/DBM-OFFICIAL-GAZETTE-FY-2026_VOLUME-1-C.pdf#page=539">Tingnan ang badyet sa DBM ↗</a></article>
        <article><BookOpen aria-hidden="true" /><small>Hunyo 2025 · Gawain ng SK</small><h3>Brigada Eskwela</h3><p>Naitala ang pakikilahok ng SK at mga boluntaryo sa paghahanda ng Lucero Elementary School at Binabalian National High School para sa pasukan.</p><a href="https://www.govserv.org/XX/Pangasinan/378771352713007/Sangguniang-Kabataan-Barangay-Lucero">Basahin ang nakaarkibong mga post ng SK ↗</a></article>
        <article><Waves aria-hidden="true" /><small>Ulat 2024 · Kapaligiran</small><h3>Lucero Marine Protected Area</h3><p>Ayon sa ulat tungkol sa West Philippine Sea, itinatag noong 2004 ang protektadong bahaging-dagat ng Lucero. Walong ektarya ang nakatalang pangunahing sakop nito.</p><a href="https://pcsd.gov.ph/wp-content/uploads/2024/07/WPS-SOC-2024-Full-Report-ebook-144dpi-2.pdf#page=129">Basahin ang talahanayan 2.4-1 ↗</a></article>
      </div>
    </section>}
    {active === 'mga-patakaran' && <section id="mga-patakaran">
      <h2>Mga patakaran at ordinansa</h2>
      <div className="lucero-policies">
        <article><small>Batas pambansa · RA 10742, Seksyon 4</small><h3>Sino ang kabilang sa Katipunan ng Kabataan?</h3><p>Mga Pilipinong edad 15 hanggang 30 na naninirahan sa barangay nang hindi bababa sa anim na buwan at nakarehistro sa talaan ng COMELEC, ng kalihim ng SK, o ng pareho.</p><a href="https://lawphil.net/statutes/repacts/ra2016/ra_10742_2016.html">Basahin ang batas ↗</a></article>
        <article><small>Pamahalaang Bayan ng Bolinao</small><h3>Mga ordinansa ng munisipyo</h3><p>Nasa opisyal na talaan ng Bolinao ang mga ordinansa ng bayan, kabilang ang Municipal Revenue Code (Ordinansa Blg. 2022-05).</p><a href="https://bolinaopangasinan.gov.ph/services/issuances/ordinances/">Buksan ang talaan ng Bolinao ↗</a></article>
      </div>
      <p className="lucero-note">Para sa kopya ng mga ordinansang partikular sa Barangay Lucero, makipag-ugnayan sa kalihim ng barangay.</p>
    </section>}
    {active === 'sk-council' && <section id="sk-council">
      <h2>Konseho ng SK Lucero</h2>
      <p>Wala pang nakumpirmang pampublikong listahan dito para sa terminong nagsimula noong Disyembre 2026.</p>
      <details className="council-archive"><summary>Arkibo ng 2025 · Mga pangalan at tungkulin</summary>
      <ul className="lucero-roster">{members.map(([name, role]) => <li key={name}><strong>{name}</strong><span>{role}</span></li>)}</ul>
      <a href="https://fliphtml5.com/gmddq/ncml/Final_Pages_Lucero_compressed/15/">Tingnan ang organizational chart ng 2025, pahina 15 ↗</a></details>
    </section>}
    {active === 'ugnayan' && <section id="ugnayan">
      <h2>Ugnayan at mga anunsiyo</h2>
      <div className="lucero-contact"><Phone aria-hidden="true" /><div><h3>Munisipyo ng Bolinao</h3><p>Balin Bolinao Building, Barangay Germinal, Bolinao, Pangasinan</p><a href="tel:+639283359103">0928 335 9103</a></div></div>
      <p className="lucero-note">Para sa opisyal na kopya ng roster o ordinansa ng Lucero, makipag-ugnayan sa kalihim ng barangay. Para sa mga bagong anunsiyo ng bayan, bisitahin ang eLGU.</p>
      <div className="lucero-source-links"><a href="https://bolinaopangasinan.gov.ph/contact-us-2/">Direktoryo ng munisipyo ↗</a><a href="https://elgu-bolinao-pangasinan-news.e.gov.ph/home">Mga balita ng Bolinao ↗</a></div>
    </section>}
  </div>;
}
