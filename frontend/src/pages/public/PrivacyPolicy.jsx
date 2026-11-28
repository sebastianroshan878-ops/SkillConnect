import React from 'react';
import { Shield, Lock, Eye, FileText, CheckCircle2 } from 'lucide-react';

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-12 px-6 sm:px-12 transition-colors">
      <div className="max-w-4xl mx-auto bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-12 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              SkillConnect Privacy Policy
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Compliant with the Digital Personal Data Protection Act (DPDP), India & Global Privacy Standards
            </p>
          </div>
        </div>

        <div className="prose dark:prose-invert max-w-none text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-6 leading-relaxed">
          <section>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
              1. Overview & Commitment to Data Privacy
            </h2>
            <p>
              SkillConnect operates as a trusted local service and freelancer marketplace across India.
              We prioritize the confidentiality, integrity, and safety of your personal and professional data.
              This privacy notice outlines how customer and provider data is collected, stored, encrypted,
              and shared strictly with your explicit consent.
            </p>
          </section>

          <section>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
              2. Location Data & Public Address Masking
            </h2>
            <p>
              To protect the physical safety of service providers and customers:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Exact residential street addresses are <strong>never displayed publicly</strong> on search or discovery pages.</li>
              <li>Public listings show approximate service areas (e.g. Ulikkal, Kannur, Kerala) and calculated distance only.</li>
              <li>Precise service addresses and direct phone numbers are only disclosed to the parties of a confirmed, active booking.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
              3. Secure Document Storage & Identity Verification
            </h2>
            <p>
              Identity proofs (Aadhaar, Voter ID), trade licenses, and certificates uploaded by service providers
              are stored in private, air-gapped storage directories. These documents are never exposed through
              public static URLs and can only be inspected by authorized administrators via short-lived HMAC signed URLs.
            </p>
          </section>

          <section>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
              4. Your Privacy Rights & Controls
            </h2>
            <p>
              Through your Settings dashboard, you can:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Toggle public discovery of your approximate location.</li>
              <li>Restrict phone and email sharing strictly to confirmed bookings.</li>
              <li>Export all personal data in structured JSON format via our self-service portal.</li>
              <li>Request immediate account deactivation and scheduled permanent data deletion.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
              5. Contact Us
            </h2>
            <p>
              For data privacy inquiries, grievance redressal, or data removal requests, contact our Data Protection Officer at:
              <br />
              <strong>privacy@skillconnect.com</strong> • Kannur, Kerala, India
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;

