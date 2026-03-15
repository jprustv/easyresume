export const metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-16 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow p-8 md:p-12">
        <h1 className="text-3xl font-bold mb-6">Privacy Policy</h1>
        <p className="text-sm text-gray-500 mb-8">Last updated: March 15, 2026</p>

        <section className="mb-6">
          <h2 className="text-xl font-semibold mb-2">1. Introduction</h2>
          <p className="text-gray-700 leading-relaxed">
            We respect your privacy and are committed to protecting the personal data you share
            with us. This Privacy Policy explains how we collect, use, and safeguard your
            information when you use our application and services.
          </p>
        </section>

        <section className="mb-6">
          <h2 className="text-xl font-semibold mb-2">2. Information We Collect</h2>
          <ul className="list-disc ml-6 text-gray-700 leading-relaxed space-y-1">
            <li>Account information such as name and email address when you register.</li>
            <li>Content you upload or create while using the service.</li>
            <li>Usage data such as pages visited, features used, and interaction timestamps.</li>
            <li>Device and browser information collected automatically through cookies or similar technologies.</li>
          </ul>
        </section>

        <section className="mb-6">
          <h2 className="text-xl font-semibold mb-2">3. How We Use Your Information</h2>
          <ul className="list-disc ml-6 text-gray-700 leading-relaxed space-y-1">
            <li>To provide, maintain, and improve our services.</li>
            <li>To process transactions and send related notifications.</li>
            <li>To respond to your requests and provide customer support.</li>
            <li>To monitor usage patterns and enhance user experience.</li>
            <li>To comply with legal obligations.</li>
          </ul>
        </section>

        <section className="mb-6">
          <h2 className="text-xl font-semibold mb-2">4. Data Sharing</h2>
          <p className="text-gray-700 leading-relaxed">
            We do not sell your personal data. We may share information with trusted third-party
            service providers who assist us in operating the application (e.g., payment processors,
            hosting providers, analytics services). These providers are contractually obligated to
            protect your data.
          </p>
        </section>

        <section className="mb-6">
          <h2 className="text-xl font-semibold mb-2">5. Data Retention</h2>
          <p className="text-gray-700 leading-relaxed">
            We retain your personal data only for as long as necessary to fulfill the purposes
            described in this policy, or as required by law. You may request deletion of your
            account and associated data at any time.
          </p>
        </section>

        <section className="mb-6">
          <h2 className="text-xl font-semibold mb-2">6. Security</h2>
          <p className="text-gray-700 leading-relaxed">
            We implement industry-standard security measures to protect your data against
            unauthorized access, alteration, disclosure, or destruction. However, no method of
            transmission over the Internet is 100% secure.
          </p>
        </section>

        <section className="mb-6">
          <h2 className="text-xl font-semibold mb-2">7. Your Rights</h2>
          <p className="text-gray-700 leading-relaxed">
            Depending on your jurisdiction, you may have the right to access, correct, or delete
            your personal data, as well as the right to restrict or object to certain processing
            activities. To exercise these rights, please contact us using the information below.
          </p>
        </section>

        <section className="mb-6">
          <h2 className="text-xl font-semibold mb-2">8. Cookies</h2>
          <p className="text-gray-700 leading-relaxed">
            We use cookies and similar tracking technologies to improve your browsing experience
            and analyze site traffic. You can control cookie preferences through your browser
            settings.
          </p>
        </section>

        <section className="mb-6">
          <h2 className="text-xl font-semibold mb-2">9. Changes to This Policy</h2>
          <p className="text-gray-700 leading-relaxed">
            We may update this Privacy Policy from time to time. Any changes will be posted on
            this page with an updated revision date. Continued use of the service after changes
            constitutes acceptance of the revised policy.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-2">10. Contact Us</h2>
          <p className="text-gray-700 leading-relaxed">
            If you have any questions about this Privacy Policy, please reach out to us through
            the contact options available within the application.
          </p>
        </section>
      </div>
    </div>
  );
}
