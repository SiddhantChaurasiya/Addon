export const EVENT_CATEGORIES = [
  'Conference',
  'Workshop',
  'Hackathon',
  'Meetup',
  'Webinar',
  'Cultural',
  'Sports',
  'Career Fair',
  'Other',
]

export const FONT_OPTIONS = [
  { label: 'Inter (Modern Sans)', value: 'Inter, system-ui, sans-serif' },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { label: 'Playfair Display (Editorial)', value: '"Playfair Display", Georgia, serif' },
  { label: 'JetBrains Mono (Technical)', value: '"JetBrains Mono", monospace' },
]

export const SECTION_TYPES = [
  { type: 'about', label: 'About the Event' },
  { type: 'schedule', label: 'Event Schedule' },
  { type: 'speakers', label: 'Speakers / Guests' },
  { type: 'sponsors', label: 'Sponsors' },
  { type: 'venue', label: 'Venue Details' },
  { type: 'faqs', label: 'FAQs' },
  { type: 'contact', label: 'Contact Information' },
]

export const FIELD_TYPES = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
]

export function createDefaultLandingPageConfig(event = {}) {
  return {
    template: 'modern',
    theme: {
      primaryColor: '#2563eb',
      accentColor: '#0f172a',
      backgroundColor: '#ffffff',
      fontFamily: 'Inter, system-ui, sans-serif',
    },
    hero: {
      heading: event.title || 'Your Event Title',
      subheading: event.description || 'Join us for an unforgettable experience.',
      highlights: ['Free Registration', 'Networking', 'Live Sessions'],
      ctaText: 'Register Now',
    },
    sections: [
      {
        id: 'sec_about',
        type: 'about',
        title: 'About the Event',
        enabled: true,
        data: {
          content:
            event.description ||
            'Share what makes this event special, who should attend, and what participants will gain.',
        },
      },
      {
        id: 'sec_schedule',
        type: 'schedule',
        title: 'Event Schedule',
        enabled: true,
        data: {
          items: [
            { time: '10:00 AM', title: 'Check-in & Welcome', description: 'Registration desk opens.' },
            { time: '10:30 AM', title: 'Opening Keynote', description: 'Welcome address and overview.' },
          ],
        },
      },
      {
        id: 'sec_speakers',
        type: 'speakers',
        title: 'Speakers & Guests',
        enabled: false,
        data: {
          items: [],
        },
      },
      {
        id: 'sec_sponsors',
        type: 'sponsors',
        title: 'Sponsors & Partners',
        enabled: false,
        data: {
          items: [],
        },
      },
      {
        id: 'sec_venue',
        type: 'venue',
        title: 'Venue Details',
        enabled: true,
        data: {
          note:
            event.mode === 'online'
              ? 'This is an online event. Joining details will be shared upon registration.'
              : 'Doors open 30 minutes before the start time.',
        },
      },
      {
        id: 'sec_faqs',
        type: 'faqs',
        title: 'Frequently Asked Questions',
        enabled: true,
        data: {
          items: [
            {
              question: 'Is registration free?',
              answer: 'Yes, all tickets for this event are free of charge.',
            },
          ],
        },
      },
      {
        id: 'sec_contact',
        type: 'contact',
        title: 'Contact Information',
        enabled: true,
        data: {
          email: event.contact_email || '',
          phone: event.contact_phone || '',
          note: 'Reach out to the organizing team for any queries.',
        },
      },
    ],
  }
}

export function createDefaultFormSchema() {
  return [
    {
      id: 'fld_full_name',
      key: 'full_name',
      label: 'Full Name',
      type: 'short_text',
      required: true,
      system: true,
      placeholder: 'Enter your full name',
      options: [],
    },
    {
      id: 'fld_email',
      key: 'email',
      label: 'Email Address',
      type: 'email',
      required: true,
      system: true,
      placeholder: 'you@example.com',
      options: [],
    },
    {
      id: 'fld_phone',
      key: 'phone',
      label: 'Phone Number',
      type: 'phone',
      required: false,
      system: true,
      placeholder: '+91 98765 43210',
      options: [],
    },
  ]
}
