import React, { useState } from 'react';
import { Download, BookOpen, CalendarDays, Users, Landmark, ClipboardCheck, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { organization } from '../organization';

const topics = [
  [Users, 'Council roles', [
    ['Katipunan ng Kabataan (KK)', 'Consult the KK and obtain its concurrence on youth plans, programs and activities. Keep the assembly minutes and the decisions reached.', 'RA 10742 §§ 4–6'],
    ['SK chairperson and council', 'The chair leads planning, presides over meetings and sits on the Sangguniang Barangay. The council creates committees. In this portal, the coordinator records the assignments decided by the SK.', 'RA 10742 §§ 7–8, 12–13'],
    ['SK secretary', 'Keep minutes, resolutions, membership records and youth organization records. Arrange posting of approved public documents and distribution to the appropriate offices.', 'RA 10742 § 14'],
    ['SK treasurer', 'Maintain financial records, certify available funds and report income and expenses. Registering a transaction here does not authorize disbursement.', 'RA 10742 §§ 15, 20 and RA 11768 §§ 3, 6'],
    ['Barangay receiving officer', 'This portal account opens only records sent to that officer. Acknowledging a file records receipt. The SK retains responsibility for its decisions.', 'Portal access rule'],
  ]],
  [CalendarDays, 'Meetings & plans', [
    ['Within 60 days of assumption', 'Approve internal rules and procedures, appoint the secretary and treasurer, and set the regular meeting and KK assembly schedule.', 'RA 11768 § 1'],
    ['Every month', 'Hold a regular SK meeting. Give the Sangguniang Barangay and municipal or city youth development council the notices and subsequent minutes. For special meetings, make sure all members receive written notice with the agenda, time and place at least one day in advance.', 'RA 10742 § 9'],
    ['At least once every six months', 'Hold the KK assembly. Present the financial status of the SK and record the topics, recommendations and decisions.', 'RA 10742 §§ 6, 15'],
    ['Within three months of assumption', 'Prepare the three-year rolling Comprehensive Barangay Youth Development Plan (CBYDP) with KK consultation and concurrence. Use it as the basis for the Annual Barangay Youth Investment Program (ABYIP).', 'RA 11768 § 1'],
    ['Elected term', 'The four-year term under RA 12232 is separate from the rolling three-year youth plan. Record actual term dates in Settings.', 'RA 12232 §§ 1–4'],
  ]],
  [ClipboardCheck, 'Reports & disclosure', [
    ['Quarterly financial statement', 'The treasurer submits a detailed, certified statement of actual income and expenditures to the SK and Sangguniang Barangay at quarter-end. Post it on the barangay bulletin board and in at least three other conspicuous places.', 'RA 10742 § 15(e)'],
    ['Annual and end-of-term reports', 'Submit program accomplishments and financial reports to the Sangguniang Barangay. Present them to the KK assembly and furnish copies to the Local Government Operations Officer’s office and Local Youth Development Council (LYDC).', 'RA 10742 § 8(g)'],
    ['Annual and supplemental budgets', 'The SK approves its annual budget before the next fiscal year. Route the budget to the Sangguniang Bayan or Sangguniang Panlungsod for review. Track the date of receipt separately from the date sent.', 'RA 10742 §§ 8(b), 20(d) and RA 11768 § 6'],
    ['Posting and privacy', 'Prepare a public copy of approved resolutions, plans and reports. Record each physical posting location. Remove unnecessary contact details and private youth data before distribution. Portal sharing alone does not complete physical posting.', 'RA 10742 §§ 8(i), 14(c) and RA 10173 §§ 11, 20'],
  ]],
];
const sources = [
  ['RA 10742 · SK Reform Act', 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/2/66304'],
  ['RA 11768 · Amendments', 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/2/95044'],
  ['RA 12232 · Terms of office', 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/2/99551'],
  ['RA 10173 · Data Privacy Act', 'https://privacy.gov.ph/data-privacy-act/'],
];
export default function Governance({ navigate }) {
  const [tab, setTab] = useState(0);
  return <div className="governance space-y-4">
    <section className="dispatch-hero">
      <div><small><Landmark size={15}/>{organization.name} · Field guide</small>
        <h1>How the SK works</h1>
        <p>Who keeps each record, when to meet and where to send reports.</p>
        <a className="guide-download" href={import.meta.env.BASE_URL+'Gabay-sa-SK.pdf'} download><Download size={16}/> Gabay sa Filipino · PDF</a>
      </div><BookOpen className="dispatch-art"  size={90} strokeWidth={1.2} aria-hidden="true"/>
    </section>
    <nav aria-label="Guide topics" className="guide-switch">
      {topics.map(([Icon, title],index) => <button key={title} aria-pressed={index===tab} onClick={() => setTab(index)}><Icon size={18}/>{title}</button>)}
    </nav>
    <div className="guide-topics" key={tab}>
      {topics[tab][2].map(([label,text,source],index) => <section key={label} className="card guide-chapter" style={{'--step':index}}>
        <span>0{index+1}</span><div><h2>{label}</h2><p>{text}</p><small>{source}</small></div>
      </section>)}
    </div>
    <section className="card guide-sources">
      <h2><ShieldCheck size={19}/> References</h2>
      <p>Check current DILG, NYC, DBM, COA and local instructions for required formats and filing channels. Portal receipts document internal handoffs only.</p>
      <p>Based on legislative texts from the <a href="https://github.com/lexifina/philippines-law" target="_blank" rel="noreferrer">Philippines law archive</a>. Official references appear below.</p>
      <div>{sources.map(([name,url]) => <a key={name} href={url} target="_blank" rel="noreferrer">{name}<ArrowUpRight size={14}/></a>)}</div>
    </section>
    {navigate ? <button className="btn-secondary" onClick={() => navigate('dashboard')}>Back to dashboard</button> : <a href="#sign-in" className="btn-primary">Choose a portal</a>}
  </div>;
}
