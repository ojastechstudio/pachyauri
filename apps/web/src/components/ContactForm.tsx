'use client';

import { useState } from 'react';
import { buildWhatsAppUrl, type SiteConfigDto } from '@pachyauri/types';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { getPublicApiBase } from '@/lib/api';
import { SocialLinksRow } from './SocialLinksRow';

export function ContactForm({ siteConfig }: { siteConfig: SiteConfigDto }) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    text: string;
    whatsappUrl?: string;
    ok: boolean;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`${getPublicApiBase()}/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'CONTACT',
          customerName,
          phone: phone || undefined,
          email: email || undefined,
          subject: subject || undefined,
          message,
        }),
      });
      if (!res.ok) throw new Error('Unable to send enquiry.');
      const saved = (await res.json()) as { id?: string; whatsappUrl?: string };
      setFeedback({
        ok: true,
        text: `Thank you! Your enquiry${saved.id ? ` (#${saved.id.slice(0, 8).toUpperCase()})` : ''} has been received.`,
        whatsappUrl: saved.whatsappUrl,
      });
      setCustomerName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Something went wrong.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const directWa = buildWhatsAppUrl(
    siteConfig.whatsappNumber,
    'Namaste Pachhyauri, I have a question about your wraps and custom orders.',
  );

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-5">
        <div className="border border-stone-border bg-white p-6">
          <p className="text-[10px] uppercase tracking-[0.22em] text-brand">
            Direct Message
          </p>
          <h2 className="mt-2 font-serif text-3xl text-espresso">
            Chat on WhatsApp
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-stone-muted">
            Fastest way to confirm piece availability, request draping videos, discuss bridal bulk gifting, or book courier delivery across Nepal.
          </p>
          <a
            href={directWa}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 bg-brand px-5 py-3 text-xs uppercase tracking-[0.14em] text-ivory transition hover:bg-brand-dark"
          >
            <MessageCircle className="h-4 w-4" />
            Open WhatsApp Chat
          </a>
        </div>

        <div className="space-y-4 border border-stone-border bg-stone-linen/60 p-6 text-xs">
          <div className="flex items-start gap-3">
            <Phone className="mt-0.5 h-4 w-4 text-brand" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
                Phone / WhatsApp
              </p>
              <p className="mt-0.5 text-espresso">{siteConfig.contactPhone}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-4 w-4 text-brand" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
                Email
              </p>
              <p className="mt-0.5 text-espresso">{siteConfig.contactEmail}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-4 w-4 text-brand" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
                Atelier
              </p>
              <p className="mt-0.5 text-espresso">{siteConfig.address}</p>
            </div>
          </div>
          {siteConfig.socialLinksJson && siteConfig.socialLinksJson.length > 0 ? (
            <div className="border-t border-stone-border pt-4">
              <p className="mb-2.5 text-[10px] uppercase tracking-[0.16em] text-stone-muted">
                Follow Us
              </p>
              <SocialLinksRow links={siteConfig.socialLinksJson} variant="light" />
            </div>
          ) : null}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="border border-stone-border bg-white p-5 sm:p-8 lg:col-span-7"
      >
        <h2 className="font-serif text-3xl text-espresso">Send an Enquiry</h2>
        <p className="mt-1 text-xs text-stone-muted">
          We respond promptly during Kathmandu studio hours.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="mt-1.5 w-full border border-stone-border bg-ivory/40 px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
              Phone / WhatsApp
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 w-full border border-stone-border bg-ivory/40 px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full border border-stone-border bg-ivory/40 px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
              Subject
            </label>
            <input
              type="text"
              placeholder="e.g. Bridal gift order"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1.5 w-full border border-stone-border bg-ivory/40 px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
            Message *
          </label>
          <textarea
            required
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us which piece or colourway interests you..."
            className="mt-1.5 w-full border border-stone-border bg-ivory/40 px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
          />
        </div>

        {feedback ? (
          <div
            className={`mt-4 border px-4 py-3 text-xs ${
              feedback.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            <p>{feedback.text}</p>
            {feedback.whatsappUrl ? (
              <a
                href={feedback.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 font-medium text-brand underline"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Continue this enquiry on WhatsApp
              </a>
            ) : null}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="mt-6 bg-espresso px-7 py-3 text-xs uppercase tracking-[0.16em] text-ivory transition hover:bg-brand disabled:opacity-60"
        >
          {submitting ? 'Sending...' : 'Send Enquiry'}
        </button>
      </form>
    </div>
  );
}
