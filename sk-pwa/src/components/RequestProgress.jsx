import React from 'react';
import { Check, CircleDot, X } from 'lucide-react';

const documentSteps = [['pending','Submitted'],['processing','Processing'],['ready','Ready for pickup'],['released','Released']];
const scholarshipSteps = [['pending','Submitted'],['approved','Approved'],['disbursed','Disbursed']];
export const nextStep = {
  pending: 'The office has received your submission.',
  processing: 'The office is preparing your document.',
  ready: 'Visit the SK office to collect your document.',
  released: 'The office has released your document.',
  rejected: 'Read the office remarks before contacting the SK office.',
  approved: 'Your application is approved. Watch for disbursement details.',
  disbursed: 'Your scholarship has been disbursed.',
};

export default function RequestProgress({ status, scholarship = false }) {
  const steps = status === 'rejected' ? [['pending','Submitted'],['rejected','Rejected']] : scholarship ? scholarshipSteps : documentSteps;
  const current = steps.findIndex(([key]) => key === status);
  if (current < 0) return null;
  return <ol className="case-progress" aria-label={scholarship ? 'Scholarship progress' : 'Document progress'}>
    {steps.map(([key,label], index) => <li key={key} data-state={index === current ? 'current' : index < current ? 'passed' : 'future'} aria-current={index === current ? 'step' : undefined}>
      <i aria-hidden="true">{index < current ? <Check/> : key === 'rejected' ? <X/> : index === current ? <CircleDot/> : null}</i>
      <span>{label}</span>
    </li>)}
  </ol>;
}
