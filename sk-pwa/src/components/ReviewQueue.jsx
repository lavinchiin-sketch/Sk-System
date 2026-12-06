import React, { useEffect, useState } from 'react';
import { ClipboardList, GraduationCap, ArrowRight } from 'lucide-react';
import { api } from '../api';
import { fmtDate } from '../hooks';

export default function ReviewQueue({ pending, navigate, admin }) {
  const [oldest, setOldest] = useState(null);
  useEffect(() => {
    let current = true;
    if (pending.documents) {
      // The API orders pending requests newest first. One row per page makes the last page the oldest.
      api.listRequests({status:'pending',limit:1,page:pending.documents})
        .then(result => { if (current) setOldest(result.data?.[0]); }).catch(() => {});
    }
    return () => { current = false; };
  }, [pending.documents]);
  return <section className="review-board">
    <header><h2>{admin ? 'Awaiting a decision' : 'Office work queue'}</h2></header>
    <div><button onClick={() => navigate('documents', oldest ? {firstRequest:oldest.request_id} : {})}>
      <ClipboardList/><span><strong>Document requests</strong><small>{oldest ? 'Oldest pending · #' + oldest.request_id + ' · ' + fmtDate(oldest.requested_at) : 'Pending review'}</small></span>
      <b>{pending.documents}</b><ArrowRight/></button>
    <button onClick={() => navigate('scholarships')}><GraduationCap/><span><strong>Scholarship applications</strong><small>Pending review</small></span><b>{pending.scholarships}</b><ArrowRight/></button></div>
  </section>;
}
