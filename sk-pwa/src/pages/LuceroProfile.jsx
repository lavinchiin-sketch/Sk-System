import React from 'react';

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

export default function LuceroProfile() {
  return <div className="lucero-directory" lang="fil">
    <nav aria-label="Mga seksiyon ng barangay" className="lucero-nav">
      <a href="#barangay-profile">Ang barangay</a><a href="#mga-patakaran">Mga patakaran</a><a href="#sk-council">Konseho ng SK</a>
    </nav>
    <section id="barangay-profile">
      <h2>Ang Barangay Lucero</h2>
      <p>Ang Lucero ay isang barangay sa Santiago Island, sa bayan ng Bolinao, lalawigan ng Pangasinan. Bahagi ito ng Rehiyon I (Ilocos Region).</p>
      <dl className="lucero-facts">
        <div><dt>Populasyon · Senso 2024</dt><dd>3,256</dd></div>
        <div><dt>Klasipikasyon ng barangay</dt><dd>Rural</dd></div>
        <div><dt>PSGC code</dt><dd>0105514016</dd></div>
      </dl>
      <a href="https://psa.gov.ph/classification/psgc/barangays/0105514000">Talaan ng Philippine Statistics Authority ↗</a>
    </section>
    <section id="mga-patakaran">
      <h2>Mga patakaran at ordinansa</h2>
      <div className="lucero-policies">
        <article><small>Batas pambansa · RA 10742, Seksyon 4</small><h3>Sino ang kabilang sa Katipunan ng Kabataan?</h3><p>Mga Pilipinong edad 15 hanggang 30 na naninirahan sa barangay nang hindi bababa sa anim na buwan at nakarehistro sa talaan ng COMELEC, ng kalihim ng SK, o ng pareho.</p><a href="https://lawphil.net/statutes/repacts/ra2016/ra_10742_2016.html">Basahin ang batas ↗</a></article>
        <article><small>Pamahalaang Bayan ng Bolinao</small><h3>Mga ordinansa ng munisipyo</h3><p>Nasa opisyal na talaan ng Bolinao ang mga ordinansa ng bayan, kabilang ang Municipal Revenue Code (Ordinansa Blg. 2022-05).</p><a href="https://bolinaopangasinan.gov.ph/services/issuances/ordinances/">Buksan ang talaan ng Bolinao ↗</a></article>
      </div>
      <p className="lucero-note">Para sa kopya ng mga ordinansang partikular sa Barangay Lucero, makipag-ugnayan sa kalihim ng barangay.</p>
    </section>
    <section id="sk-council">
      <h2>Konseho ng SK Lucero</h2>
      <p>Mga opisyal na nakalista sa organizational chart ng Lucero noong 2025. Hinihintay pa ang kumpirmasyon ng roster para sa kasalukuyang termino.</p>
      <ul className="lucero-roster">{members.map(([name, role]) => <li key={name}><strong>{name}</strong><span>{role}</span></li>)}</ul>
      <a href="https://fliphtml5.com/gmddq/ncml/Final_Pages_Lucero_compressed/15/">Tingnan ang organizational chart ng 2025, pahina 15 ↗</a>
    </section>
  </div>;
}
