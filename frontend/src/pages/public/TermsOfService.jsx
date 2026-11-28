import React from 'react';
import { FileText, CheckCircle2, ShieldAlert, Award } from 'lucide-react';

const TermsOfService = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-12 px-6 sm:px-12 transition-colors">
      <div className="max-w-4xl mx-auto bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-12 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              SkillConnect Terms of Service
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Platform Marketplace Agreement & Verification Guidelines (India)
            </p>
          </div>
        </div>

        <div className="prose dark:prose-invert max-w-none text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-6 leading-relaxed">
          <section>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
              1. Marketplace Participation & Account Roles
            </h2>
            <p>
              SkillConnect facilitates connections between Customers and independent Service Providers.
              Service providers must submit valid identification and professional certificates to qualify for
              administrative approval before accepting client bookings.
            </p>
          </section>

          <section>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
              2. Document Authenticity & Zero Tolerance for Fraud
            </h2>
            <p>
              Providers warrant that all submitted credentials, trade licenses, resumes, and identification
              belong solely to them and are free of alterations. SkillConnect employs automated hash matching
              and AI consistency checks. Submitting fraudulent, forged, or duplicate documents results in
              immediate permanent account termination and reporting to relevant authorities.
            </p>
          </section>

          <section>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
              3. Service Bookings & Cancellations
            </h2>
            <p>
              Customers and providers agree to conduct communications professionally. Cancellations must be
              logged through the platform interface. Service fees and direct rates are agreed upon transparently.
            </p>
          </section>

          <section>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
              4. Governing Law & Jurisdiction
            </h2>
            <p>
              These terms are governed by the laws of India. Any disputes arising from the use of this service
              are subject to the jurisdiction of the courts in Kannur / Ernakulam, Kerala.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;

