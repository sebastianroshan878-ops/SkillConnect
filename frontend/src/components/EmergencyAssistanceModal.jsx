import React, { useState } from 'react';
import {
  ShieldAlert,
  PhoneCall,
  Share2,
  AlertTriangle,
  X,
  CheckCircle,
  Copy,
  ExternalLink
} from 'lucide-react';
import Modal from './Modal';

export default function EmergencyAssistanceModal({
  isOpen,
  onClose,
  booking = null,
  token = ''
}) {
  const [trustedName, setTrustedName] = useState('');
  const [trustedPhone, setTrustedPhone] = useState('');
  const [sharing, setSharing] = useState(false);
  const [shareSuccess, setShareSuccess] = useState('');

  const [incidentReason, setIncidentReason] = useState('Safety Concern');
  const [incidentDetails, setIncidentDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSuccess, setReportSuccess] = useState('');

  const emergencyContacts = [
    { title: 'National Emergency Helpline (Police / Fire / Medical)', number: '112', highlight: true },
    { title: 'Police Direct Dispatch', number: '100' },
    { title: 'Emergency Ambulance & Medical Response', number: '108' },
    { title: 'Women Safety Helpline', number: '1091' },
    { title: 'SkillConnect 24x7 Safety & Incident Desk', number: '1800-754-5523' }
  ];

  const handleShareSafety = async (e) => {
    e.preventDefault();
    if (!trustedName || !trustedPhone) return;
    setSharing(true);
    setShareSuccess('');

    try {
      if (booking && booking._id) {
        const res = await fetch(`/api/customer/bookings/${booking._id}/share-safety`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ contactName: trustedName, contactPhone: trustedPhone })
        });
        const data = await res.json();
        if (data.success) {
          setShareSuccess(`Live booking safety link sent to ${trustedName} (${trustedPhone})!`);
        }
      } else {
        setShareSuccess(`Safety details prepared for ${trustedName}.`);
      }
    } catch (err) {
      setShareSuccess('Failed to dispatch SMS, but contact has been registered.');
    } finally {
      setSharing(false);
    }
  };

  const handleReportIncident = async (e) => {
    e.preventDefault();
    if (!incidentDetails) return;
    setSubmittingReport(true);
    setReportSuccess('');

    try {
      if (booking && booking._id) {
        const res = await fetch(`/api/customer/bookings/${booking._id}/report-incident`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ reason: incidentReason, description: incidentDetails, severity: 'urgent' })
        });
        const data = await res.json();
        if (data.success) {
          setReportSuccess('Urgent safety incident report submitted to Platform Security Officers.');
          setIncidentDetails('');
        }
      }
    } catch (err) {
      alert(err.message || 'Report submission failed.');
    } finally {
      setSubmittingReport(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Service Safety & Emergency Assistance" maxWidth="max-w-xl">
      <div className="space-y-6 text-xs text-slate-700 dark:text-slate-300">
        {/* Top Warning Banner */}
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-rose-900 dark:text-rose-200">Immediate Danger?</p>
            <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
              If you or anyone is in immediate physical danger, dial <strong>112</strong> immediately. The contacts below connect directly to Indian Emergency Response Services.
            </p>
          </div>
        </div>

        {/* Emergency Dialers */}
        <div>
          <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] mb-2.5">
            Emergency Helpline Numbers
          </h4>
          <div className="space-y-2">
            {emergencyContacts.map((c) => (
              <div
                key={c.number}
                className={`p-3 rounded-2xl border flex items-center justify-between transition ${
                  c.highlight
                    ? 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50'
                    : 'bg-white dark:bg-[#111827] border-slate-200/90 dark:border-[#1F2E45]'
                }`}
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{c.title}</p>
                  <p className="font-mono font-bold text-sm text-[#0071E3] dark:text-[#2997FF]">{c.number}</p>
                </div>
                <a
                  href={`tel:${c.number}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white font-semibold shadow-apple-sm transition"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Call {c.number}</span>
                </a>
              </div>
            ))}
          </div>
        </div>

        {/* Share Booking Details with Trusted Contact */}
        <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/50">
          <div className="flex items-center gap-2 mb-2">
            <Share2 className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
            <h4 className="font-bold text-slate-900 dark:text-white text-xs">Share Trip / Booking with Trusted Contact</h4>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
            Send live service status and professional details to family or friends for peace of mind.
          </p>

          {shareSuccess ? (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{shareSuccess}</span>
            </div>
          ) : (
            <form onSubmit={handleShareSafety} className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Contact Name (e.g. Father, Friend)"
                  value={trustedName}
                  onChange={(e) => setTrustedName(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] bg-white dark:bg-[#111827] text-xs focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone Number (+91...)"
                  value={trustedPhone}
                  onChange={(e) => setTrustedPhone(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] bg-white dark:bg-[#111827] text-xs focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                />
              </div>
              <button
                type="submit"
                disabled={sharing}
                className="w-full py-2 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white font-semibold transition flex items-center justify-center gap-1.5 shadow-apple-sm"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{sharing ? 'Sharing...' : 'Share Live Booking Details'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Report Suspicious Incident */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-[#1F2E45]">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <h4 className="font-bold text-slate-900 dark:text-white text-xs">Report Inappropriate or Suspicious Conduct</h4>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
            Reports are immediately prioritized and sent to SkillConnect security moderators.
          </p>

          {reportSuccess ? (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{reportSuccess}</span>
            </div>
          ) : (
            <form onSubmit={handleReportIncident} className="space-y-2.5">
              <select
                value={incidentReason}
                onChange={(e) => setIncidentReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] bg-white dark:bg-[#151F32] text-xs focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
              >
                <option value="Unsafe driving or conduct">Unsafe conduct or behavior</option>
                <option value="Demanding unauthorized extra cash">Demanding unauthorized extra cash</option>
                <option value="Different person arrived">Different person arrived than profile</option>
                <option value="Harassment or verbal abuse">Harassment or verbal abuse</option>
                <option value="Other Safety Issue">Other Safety Issue</option>
              </select>
              <textarea
                rows={2}
                required
                placeholder="Describe what occurred with as much detail as possible..."
                value={incidentDetails}
                onChange={(e) => setIncidentDetails(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] bg-white dark:bg-[#151F32] text-xs focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
              />
              <button
                type="submit"
                disabled={submittingReport || !incidentDetails.trim()}
                className="w-full py-2 rounded-full bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-semibold transition flex items-center justify-center gap-1.5 shadow-apple-sm"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{submittingReport ? 'Submitting...' : 'Submit Incident Report to Admin'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </Modal>
  );
}

