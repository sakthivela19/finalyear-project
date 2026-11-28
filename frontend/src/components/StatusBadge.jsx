import React from 'react';
import { CheckCircle2, Clock, FileCheck2, AlertCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const StatusBadge = ({ status }) => {
  const { getStatusText } = useLanguage();

  switch (status) {
    case 'Submitted':
      return (
        <span className="badge badge-indigo">
          <Clock size={12} /> {getStatusText('Submitted')}
        </span>
      );
    case 'Under_Review':
      return (
        <span className="badge badge-gold">
          <Clock size={12} /> {getStatusText('Under_Review')}
        </span>
      );
    case 'Department_Verified':
      return (
        <span className="badge badge-cyan">
          <FileCheck2 size={12} /> {getStatusText('Department_Verified')}
        </span>
      );
    case 'Approved':
      return (
        <span className="badge badge-emerald">
          <CheckCircle2 size={12} /> {getStatusText('Approved')}
        </span>
      );
    case 'Disbursed':
      return (
        <span className="badge badge-emerald">
          <CheckCircle2 size={12} /> {getStatusText('Disbursed')}
        </span>
      );
    case 'Rejected':
      return (
        <span className="badge badge-rose">
          <AlertCircle size={12} /> {getStatusText('Rejected')}
        </span>
      );
    default:
      return <span className="badge badge-indigo">{getStatusText(status) || status}</span>;
  }
};

export default StatusBadge;
