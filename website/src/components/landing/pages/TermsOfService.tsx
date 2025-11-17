import { Link } from '@tanstack/react-router';
import Footer from '../components/Footer';

function TermsOfServicePage() {
  return (
    <div className="border border-zinc-200 border-solid relative size-full bg-white min-h-screen">
      <div className="content-stretch flex flex-col items-start relative size-full">

        {/* Content Area */}
        <div className="bg-zinc-50 box-border content-stretch flex flex-col gap-4 items-center px-4 sm:px-6 md:px-8 py-8 sm:py-12 relative shrink-0 w-full">
          <div className="content-stretch flex flex-col gap-8 max-w-[800px] relative shrink-0 w-full">
            {/* Breadcrumb */}
            <div className="content-stretch flex gap-2 items-center relative shrink-0 w-full">
              <Link to="/" className="font-normal leading-6 text-zinc-500 text-sm hover:text-zinc-700">
                Home
              </Link>
              <span className="text-zinc-400">/</span>
              <span className="font-normal leading-6 text-zinc-500 text-sm">
                Terms of Service
              </span>
            </div>

            {/* Title */}
            <div className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
              <h1 className="font-bold leading-tight text-zinc-950 text-4xl sm:text-5xl tracking-tight">
                Terms of Service
              </h1>
              <p className="font-normal leading-6 text-zinc-600 text-base">
                Last updated: {new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>

            {/* Introduction */}
            <div className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
              <p className="font-normal leading-6 text-zinc-700 text-base">
                Website Terms of Use constitute an agreement between the owners of a platform, and all its users. In South Africa, the main law of relevance is the Electronic Communications and Transactions Act, 2002 and common law, as the Terms & Conditions is a bilateral agreement. However, the jurisdiction assigned for the Terms & Conditions of the website should be determined by the website owner through their own practice for forum selection in agreements.
              </p>
              <p className="font-normal leading-6 text-zinc-700 text-base">
                AGARI will have more defined guidance for uploaders and account holders, which can be read-in to the Terms of Use. These are more specific, in order to help ensure quality assurance and other data governance objectives. It is important to note that website T&Cs are meant to cover all users, in other words any visitors to the site, regardless of the purpose of their use (and thus are broader in scope than a guidance for uploaders).
              </p>
            </div>

            {/* Content */}
            <div className="content-stretch flex flex-col gap-6 items-start relative shrink-0 w-full">
              <section className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
                <h2 className="font-bold leading-7 text-zinc-950 text-2xl">
                  1. Introduction
                </h2>
                <p className="font-normal leading-6 text-zinc-700 text-base">
                  These website terms of use below regulate the relationship between African Genomic Archive for Response & Insight (AGARI) platform and each user of (or visitor to) AGARI website.
                </p>
              </section>

              <section className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
                <h2 className="font-bold leading-7 text-zinc-950 text-2xl">
                  2. Acceptance of Terms
                </h2>
                <p className="font-normal leading-6 text-zinc-700 text-base">
                  By accessing and using the AGARI platform, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service. If you do not agree to these terms, you must not access or use the platform.
                </p>
              </section>

              <section className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
                <h2 className="font-bold leading-7 text-zinc-950 text-2xl">
                  3. Description of Service
                </h2>
                <p className="font-normal leading-6 text-zinc-700 text-base">
                  AGARI is a continental platform for archiving and sharing pathogen genomic information, enabling health surveillance and monitoring to empower a swift response to disease threats across Africa. The platform provides tools for data upload, management, analysis, and collaboration among African institutions.
                </p>
              </section>

              <section className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
                <h2 className="font-bold leading-7 text-zinc-950 text-2xl">
                  4. Acceptable Use
                </h2>
                <p className="font-normal leading-6 text-zinc-700 text-base">
                  All users agree not to:
                </p>
                <ul className="list-disc ms-6 space-y-2 mt-2">
                  <li className="font-normal leading-6 text-zinc-700 text-base">
                    Upload false, misleading, or fraudulent data
                  </li>
                  <li className="font-normal leading-6 text-zinc-700 text-base">
                    Attempt to gain unauthorised access to the platform or other users' data
                  </li>
                  <li className="font-normal leading-6 text-zinc-700 text-base">
                    Use the platform for any illegal or unauthorised purpose
                  </li>
                  <li className="font-normal leading-6 text-zinc-700 text-base">
                    Interfere with or disrupt the platform's operation or security, or seek to circumvent access controls, authentication mechanisms, or security features
                  </li>
                  <li className="font-normal leading-6 text-zinc-700 text-base">
                    Interfere with data integrity, provenance, or attribution on the Platform, which includes removing, obscuring, altering, or misrepresenting metadata, source information, contributor attribution, or any other identifying information associated with data
                  </li>
                  <li className="font-normal leading-6 text-zinc-700 text-base">
                    Share account credentials with unauthorised parties
                  </li>
                  <li className="font-normal leading-6 text-zinc-700 text-base">
                    Mirror, replicate, or create derivative databases of Platform content
                  </li>
                  <li className="font-normal leading-6 text-zinc-700 text-base">
                    Use bots, spiders, scrapers, or automated tools to access or download Platform data, or automatically download and aggregate Platform data beyond normal interactive use
                  </li>
                </ul>
                <p className="font-normal leading-6 text-zinc-700 text-base mt-2">
                  Account users additionally agree to be bound by the relevant Contributor Guidelines in determining their Acceptable Use.
                </p>
              </section>

              <section className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
                <h2 className="font-bold leading-7 text-zinc-950 text-2xl">
                  5. User Accounts and Responsibilities
                </h2>
                <p className="font-normal leading-6 text-zinc-700 text-base">
                  Users are responsible for:
                </p>
                <ul className="list-disc ms-6 space-y-2 mt-2">
                  <li className="font-normal leading-6 text-zinc-700 text-base">
                    Maintaining the confidentiality of their account credentials
                  </li>
                  <li className="font-normal leading-6 text-zinc-700 text-base">
                    All activities that occur under their account
                  </li>
                  <li className="font-normal leading-6 text-zinc-700 text-base">
                    Ensuring that all data uploaded is accurate, complete, and compliant with applicable regulations
                  </li>
                  <li className="font-normal leading-6 text-zinc-700 text-base">
                    Complying with all applicable laws and regulations in their jurisdiction, including but not limited to the relevant data protection regulations
                  </li>
                </ul>
                <p className="font-normal leading-6 text-zinc-700 text-base mt-2">
                  We reserve the right to verify user credentials and institutional affiliations.
                </p>
              </section>

              <section className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
                <h2 className="font-bold leading-7 text-zinc-950 text-2xl">
                  6. Intellectual Property and Copyright
                </h2>
                <p className="font-normal leading-6 text-zinc-700 text-base">
                  The AGARI platform, including its design, functionality, and underlying software, is the intellectual property of the platform operators. Users retain all rights to their uploaded data. By uploading data, users grant AGARI a non-exclusive license to store, process, and display the data according to the sharing policies set by the data owner. All data uploaded to AGARI remains the property of the originating institution or country. We are not responsible for any errors or omissions in the available data or content.
                </p>
              </section>

              <section className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
                <h2 className="font-bold leading-7 text-zinc-950 text-2xl">
                  7. Data Sharing and Access
                </h2>
                <p className="font-normal leading-6 text-zinc-700 text-base">
                  Data sharing on AGARI is controlled through project-specific sharing policies (Private, Semi-private, or Public). Users must respect these policies and only access data they are authorised to view. Unauthorised access or sharing of data may result in immediate account termination and legal action.
                </p>
              </section>

              <section className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
                <h2 className="font-bold leading-7 text-zinc-950 text-2xl">
                  8. Limitation of Liability
                </h2>
                <p className="font-normal leading-6 text-zinc-700 text-base">
                  AGARI is provided "as is" without warranties of any kind. The platform owners or operators shall not be responsible or liable for any indirect, incidental, special, or consequential damages arising from the use of material, information and/or data transmitted over our system, or from the inability to use the platform. Users are responsible for backing up their data and ensuring compliance with all applicable regulations.
                </p>
              </section>

              <section className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
                <h2 className="font-bold leading-7 text-zinc-950 text-2xl">
                  9. Waiver
                </h2>
                <p className="font-normal leading-6 text-zinc-700 text-base">
                  Failure or neglect by us to enforce at any time these terms, will not be construed as a waiver of its rights, nor will such failure or neglect in any way affect the validity or the whole or any part of these terms, nor prejudice our rights to take subsequent action.
                </p>
              </section>

              <section className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
                <h2 className="font-bold leading-7 text-zinc-950 text-2xl">
                  10. Termination
                </h2>
                <p className="font-normal leading-6 text-zinc-700 text-base">
                  AGARI reserves the right to suspend or terminate user accounts that violate these Terms of Use or engage in activities that compromise the platform's security or integrity. Users may request account deletion, subject to data retention requirements under applicable laws. AGARI reserves the right to terminate or restrict access to the platform for users who violate these terms or engage in activities that may harm the platform or its users.
                </p>
              </section>

              <section className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
                <h2 className="font-bold leading-7 text-zinc-950 text-2xl">
                  11. Changes to Terms
                </h2>
                <p className="font-normal leading-6 text-zinc-700 text-base">
                  AGARI reserves the right to modify these Terms of Use at any time. Users will be notified of significant changes via email or platform notification. Continued use of the platform after changes constitutes acceptance of the modified terms.
                </p>
              </section>

              <section className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full">
                <h2 className="font-bold leading-7 text-zinc-950 text-2xl">
                  12. Governing Law
                </h2>
                <p className="font-normal leading-6 text-zinc-700 text-base">
                  These Terms of Use shall be governed by and construed in accordance with the laws of South Africa. The user submits to the non-exclusive jurisdiction of the Courts of South Africa.
                </p>
              </section>
            </div>
          </div>
        </div>

        <Footer />
      </div>
    </div>
  );
}

export default TermsOfServicePage;