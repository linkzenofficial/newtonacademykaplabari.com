import { useState, useMemo } from 'react';
import { MapPin, Phone, Mail, Send, ExternalLink } from 'lucide-react';
import { schoolApi } from '../services/api';
import { useSchool } from '../context/useSchool';
import { useApiQuery } from '../hooks/useApiQuery';
import SeoHead from '../components/ui/SeoHead';
import { PageHeader, SkeletonCard, ErrorAlert } from '../components/ui/FeedbackStates';
import { SafeMediaImage } from '../components/ui/SafeImage';
import { extractMapIframeSrc, stripHtml } from '../utils/formatters';

const ContactPage = () => {
  const { school, contactInfo, showToast } = useSchool();
  const {
    data: remoteContact,
    loading,
    error,
    refetch: loadContact,
  } = useApiQuery(
    (signal) => schoolApi.getContact(signal, school.tenantId),
    null,
    [school.tenantId]
  );

  const contact = useMemo(
    () => ({
      ...contactInfo,
      ...(remoteContact || {}),
      address: remoteContact?.address || contactInfo.address,
      phone: remoteContact?.phone || contactInfo.phone,
      email: remoteContact?.email || contactInfo.email,
    }),
    [contactInfo, remoteContact]
  );

  const [messageForm, setMessageForm] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  });

  const iframeSrc = extractMapIframeSrc(contact.map_iframe);
  const fallbackMapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(
    contact.address || school.contact.address
  )}&t=&z=14&ie=UTF8&iwloc=&output=embed`;

  const handleInquirySubmit = (e) => {
    e.preventDefault();
    if (!messageForm.name.trim() || !messageForm.message.trim()) return;
    const subject = encodeURIComponent(`Website Inquiry from ${messageForm.name}`);
    const body = encodeURIComponent(
      `Name: ${messageForm.name}\nPhone: ${messageForm.phone || 'N/A'}\nEmail: ${
        messageForm.email || 'N/A'
      }\n\nMessage:\n${messageForm.message}`
    );
    window.location.href = `mailto:${contact.email}?subject=${subject}&body=${body}`;
    showToast('Opening your email client to send the message.');
    setMessageForm({ name: '', email: '', phone: '', message: '' });
  };

  return (
    <>
      <SeoHead
        title={contact.page_title || 'Contact Us'}
        description={
          contact.meta_description ||
          `Contact ${school.name} at ${contact.address}. Phone: ${contact.phone}, Email: ${contact.email}.`
        }
        keywords={contact.meta_keyword}
      />

      <PageHeader
        eyebrow="Get In Touch"
        title={contact.page_title || 'Contact & Location'}
        subtitle="Reach out to our administrative office for admissions, academic inquiries, or campus visits."
      />

      <section className="py-12 sm:py-16 bg-[#FAFAFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
          {error && <ErrorAlert message={error} onRetry={loadContact} />}

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <SkeletonCard lines={5} />
              <SkeletonCard lines={5} />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Contact Information & Box Card */}
              <div className="lg:col-span-5 space-y-6">
                {(contact.box_title || contact.box_description || contact.box_image_url) && (
                  <div className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-sm">
                    {contact.box_image_url && (
                      <SafeMediaImage
                        src={contact.box_image_url}
                        alt={contact.box_title || 'Newton Academy Campus'}
                        className="w-full h-48 object-cover"
                        placeholderLabel="Newton Academy"
                      />
                    )}
                    <div className="p-6">
                      {contact.box_title && (
                        <h2 className="text-2xl font-serif font-semibold text-slate-900 mb-2">
                          {contact.box_title}
                        </h2>
                      )}
                      {contact.box_description && (
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {stripHtml(contact.box_description)}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-6">
                  <h2 className="text-2xl font-serif font-semibold text-slate-900">
                    Campus Address & Desk
                  </h2>

                  <div className="space-y-5 text-sm">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 border border-gold/30 flex items-center justify-center text-gold-dark shrink-0">
                        <MapPin className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs uppercase tracking-wider text-slate-400 block mb-0.5">
                          Address
                        </span>
                        <p className="font-medium text-slate-900">{contact.address}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 border border-gold/30 flex items-center justify-center text-gold-dark shrink-0">
                        <Phone className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs uppercase tracking-wider text-slate-400 block mb-0.5">
                          Phone
                        </span>
                        <a
                          href={`tel:${contact.phone}`}
                          className="font-medium text-slate-900 hover:text-gold-dark transition-colors"
                        >
                          +91 {contact.phone}
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 border border-gold/30 flex items-center justify-center text-gold-dark shrink-0">
                        <Mail className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs uppercase tracking-wider text-slate-400 block mb-0.5">
                          Email
                        </span>
                        <a
                          href={`mailto:${contact.email}`}
                          className="font-medium text-slate-900 hover:text-gold-dark transition-colors break-all"
                        >
                          {contact.email}
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Message Form */}
              <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
                <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-slate-900 mb-2">
                  {contact.form_title || 'Send Us a Message'}
                </h2>
                <p className="text-sm text-slate-600 mb-6">
                  Have a question for the school office? Fill out the form below to compose a direct message.
                </p>

                <form onSubmit={handleInquirySubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        Your Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={messageForm.name}
                        onChange={(e) =>
                          setMessageForm((prev) => ({ ...prev, name: e.target.value }))
                        }
                        placeholder="Full name"
                        className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={messageForm.phone}
                        onChange={(e) =>
                          setMessageForm((prev) => ({ ...prev, phone: e.target.value }))
                        }
                        placeholder="Mobile number"
                        className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={messageForm.email}
                      onChange={(e) =>
                        setMessageForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      placeholder="you@example.com"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                      Message <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={messageForm.message}
                      onChange={(e) =>
                        setMessageForm((prev) => ({ ...prev, message: e.target.value }))
                      }
                      placeholder="How can we help you?"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-slate-900 text-white hover:bg-gold-dark text-sm font-semibold uppercase tracking-wider transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    {contact.submit_text || 'Send Message'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Embedded Google Map */}
          <div className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h3 className="text-lg font-serif font-semibold text-slate-900">
                Campus Location Map
              </h3>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  contact.address || school.contact.address
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-dark hover:underline"
              >
                Open in Google Maps
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <div className="w-full h-[360px] sm:h-[420px] bg-slate-100">
              <iframe
                title="Newton Academy Location Map"
                src={iframeSrc || fallbackMapSrc}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default ContactPage;
