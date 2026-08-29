'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  HelpCircle, 
  Mail, 
  Send, 
  CheckCircle2, 
  MessageSquare, 
  ShieldCheck, 
  Clock,
  Instagram,
  Youtube,
  ExternalLink
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/context/AuthContext';

export default function SupportPage() {
  const { profile } = useAuth();
  const [name, setName] = useState(profile?.name || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [queryType, setQueryType] = useState('technical_issue');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await supabase.from('support_requests').insert({
        user_id: profile?.id || null,
        name,
        email,
        query_type: queryType,
        message,
        status: 'open',
      });
      setSubmitted(true);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold uppercase">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Aspirant Support</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900">
          How Can We Help You?
        </h1>
        <p className="text-sm text-slate-500">
          Have an issue with a mock test, spotted a question discrepancy, or want to suggest new exams? Send us a message and our team will assist you.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        
        {/* Support Form */}
        <div className="md:col-span-7 p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm">
          {submitted ? (
            <div className="text-center py-10 space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Message Received!</h3>
              <p className="text-xs sm:text-sm text-slate-600 max-w-sm mx-auto">
                Thank you for reaching out. We have logged your request and our support desk will respond to <strong>{email}</strong> shortly.
              </p>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setMessage('');
                }}
                className="px-5 py-2.5 rounded-xl bg-brand-600 text-white font-bold text-xs"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Your Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aman Sharma"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. aspirant@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Query Type
                </label>
                <select
                  value={queryType}
                  onChange={(e) => setQueryType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 font-medium"
                >
                  <option value="technical_issue">Technical / Website Issue</option>
                  <option value="mock_test_issue">Mock Test Scoring / Interface Issue</option>
                  <option value="question_report">Question / Answer Key Discrepancy</option>
                  <option value="account_issue">Account & Profile Query</option>
                  <option value="content_request">New Exam / Content Request</option>
                  <option value="other">Other Inquiry</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Detailed Message
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your query in detail..."
                  className="w-full p-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:bg-slate-300 text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all flex items-center justify-center space-x-2"
              >
                <span>{submitting ? 'Submitting...' : 'Submit Support Request'}</span>
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        {/* Support Details Sidebar */}
        <div className="md:col-span-5 space-y-6">
          <div className="p-6 rounded-3xl bg-slate-900 text-white space-y-4">
            <h3 className="text-base font-bold">Official Support Desk</h3>
            <div className="space-y-3 text-xs text-slate-300">
              <div className="flex items-start space-x-3">
                <Mail className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white block">Email Support</span>
                  <span>support@taiyaribook.com</span>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white block">Response Time</span>
                  <span>Within 24 business hours</span>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white block">Question Review</span>
                  <span>Academic discrepancies reviewed daily</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-3 text-xs text-slate-600">
            <h4 className="font-bold text-slate-900">Reporting an Error in a Question?</h4>
            <p>
              You can also click the <strong>Flag / Report</strong> button directly within any question in the PYQ Practice or Mock Test review screen to automatically attach question metadata.
            </p>
          </div>

          {/* Social Channels Widget */}
          <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-3">
            <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Official Channels</h4>
            <div className="space-y-2">
              <a
                href="https://www.instagram.com/taiyaribook?igsi=MWVtNDUxaXc1ZXkybw=="
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200 hover:border-pink-300 hover:text-pink-600 text-xs font-semibold text-slate-700 transition-colors shadow-2xs"
              >
                <div className="flex items-center space-x-2">
                  <Instagram className="w-4 h-4 text-pink-500" />
                  <span>Instagram: @taiyaribook</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </a>

              <a
                href="https://www.youtube.com/@Taiyaribookofficial"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200 hover:border-red-300 hover:text-red-600 text-xs font-semibold text-slate-700 transition-colors shadow-2xs"
              >
                <div className="flex items-center space-x-2">
                  <Youtube className="w-4 h-4 text-red-500" />
                  <span>YouTube: @Taiyaribookofficial</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </a>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
