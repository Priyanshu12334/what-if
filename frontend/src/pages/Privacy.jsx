import { useLayoutEffect } from 'react';
import { Link } from 'react-router-dom';

const Section = ({ title, children }) => (
  <section className="border border-white/[0.08] bg-[#0D0D0D] p-5 sm:p-6">
    <h2 className="mb-3 font-heading text-lg font-semibold text-[#F5F5F5]">{title}</h2>
    <div className="space-y-2.5 font-body text-sm leading-relaxed text-[#A1A1AA]">
      {children}
    </div>
  </section>
);

const Privacy = () => {
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-6 py-14 sm:py-20">
      <header className="mb-10 pb-6 border-b border-white/[0.08]">
        <Link
          to="/"
          className="mb-6 inline-flex items-center font-mono text-xs uppercase tracking-widest text-[#A1A1AA] transition-colors duration-200 hover:text-[#f2a93b] no-underline"
        >
          &larr; Back to Home
        </Link>
        <p className="mb-3 font-mono text-xs uppercase tracking-widest text-[#f2a93b]">PRIVACY POLICY</p>
        <h1 className="font-heading page-title font-bold text-[#F5F5F5]">Privacy</h1>
        <p className="mt-3 max-w-2xl font-body text-sm text-[#A1A1AA]">
          What data What If? collects, how it is used, where it is stored, and how you can remove it.
        </p>
      </header>

      <div className="space-y-5">
        <Section title="Account Data">
          <p>
            When you register, What If? collects your name, email address, and password. Your password is
            hashed with bcryptjs before being saved. When you log in, a JSON Web Token (JWT) valid for
            30 days is issued to keep you signed in.
          </p>
        </Section>

        <Section title="Votes &amp; Streaks">
          <p>
            When you vote on the daily question, your user ID, the question ID, your selected option, and
            the vote timestamp are saved (one vote per daily question). Your daily streak is calculated
            from the dates of your saved votes.
          </p>
        </Section>

        <Section title="Community Posts, Comments, Likes &amp; Reports">
          <p>
            Community posts (up to 150 characters) and comments (up to 200 characters) are saved with your
            user ID and timestamp. Post likes and post/comment reports store your user ID on the item so
            you cannot like or report the same item twice. Daily usage counters track up to 5 posts and 20
            comments per day.
          </p>
        </Section>

        <Section title="Ask AI Questions">
          <p>
            Questions you submit to Ask AI (up to 200 characters) are sent to the{' '}
            <span className="text-[#F5F5F5]">Groq API</span> to generate an answer. If your question
            includes keywords related to recent or current events, the backend may also query the{' '}
            <span className="text-[#F5F5F5]">DuckDuckGo Instant Answer API</span> for brief web context
            before calling Groq.
          </p>
          <p>
            Your Ask AI prompts and replies are saved in your history for up to 7 days (capped at your
            20 most recent entries), and a daily usage counter tracks up to 10 Ask AI questions per day.
          </p>
        </Section>

        <Section title="Contact Form">
          <p>
            Messages sent through the{' '}
            <Link to="/contact" className="text-[#f2a93b] hover:text-[#FFB52E] transition-colors">
              Contact page
            </Link>{' '}
            (name, email, subject, category, and message) are sent directly from your browser via{' '}
            <span className="text-[#F5F5F5]">EmailJS</span> to the creator and are not stored in the
            What If? database.
          </p>
        </Section>

        <Section title="Where Data Is Stored">
          <p>
            Account details, daily votes, community posts, comments, likes, reports, usage counters, and
            Ask AI history are stored in a <span className="text-[#F5F5F5]">MongoDB</span> database.
          </p>
        </Section>

        <Section title="What Other Users Can See">
          <p>
            The Community feed and comments are publicly readable, including by visitors who are not
            logged in. Other users and visitors can see your{' '}
            <span className="text-[#F5F5F5]">first name</span> (the first word of your registered name,
            or &ldquo;Anonymous&rdquo; if unavailable), your post and comment text, timestamps, and total
            like and comment counts.
          </p>
          <p>
            Your email address, password, individual daily votes, streak, Ask AI history, and which
            specific posts or comments you liked or reported are not shown to other users.
          </p>
        </Section>

        <Section title="Analytics, Cookies &amp; Browser Storage">
          <p>
            <span className="text-[#F5F5F5]">Analytics:</span> What If? uses{' '}
            <span className="text-[#F5F5F5]">Vercel Analytics</span> to collect basic page-view and
            usage analytics.
          </p>
          <p>
            <span className="text-[#F5F5F5]">Cookies:</span> What If?&rsquo;s own frontend and backend
            code do not set authentication or tracking cookies.
          </p>
          <p>
            <span className="text-[#F5F5F5]">localStorage &amp; sessionStorage:</span> Your browser&rsquo;s{' '}
            <code className="font-mono text-xs text-[#E4E4E7]">localStorage</code> stores your login
            token and basic user info (ID, name, email), cached community posts and comments, and daily
            result cache/dismissal state.{' '}
            <code className="font-mono text-xs text-[#E4E4E7]">sessionStorage</code> caches your remaining
            daily Ask AI limit.
          </p>
        </Section>

        <Section title="Deleting Data or Requesting Deletion">
          <p>
            In the app, you can delete your own Community posts (which also deletes their comments),
            delete your own comments (or comments on your own posts), and delete individual entries or
            clear your entire Ask AI history. Logging out clears your login token and user info from{' '}
            <code className="font-mono text-xs text-[#E4E4E7]">localStorage</code>.
          </p>
          <p>
            There is currently no self-service account deletion button in the app. To request deletion of
            your account or any remaining stored data (such as votes, reports, or usage records), reach out
            via the{' '}
            <Link to="/contact" className="text-[#f2a93b] hover:text-[#FFB52E] transition-colors">
              Contact page
            </Link>{' '}
            or email{' '}
            <a
              href="mailto:suyalpriyanshu2@gmail.com"
              className="text-[#f2a93b] hover:text-[#FFB52E] transition-colors"
            >
              suyalpriyanshu2@gmail.com
            </a>
            .
          </p>
        </Section>
      </div>

      <div className="mt-10 border-t border-white/[0.08] pt-6">
        <Link
          to="/terms"
          className="inline-flex items-center font-mono text-xs uppercase tracking-widest text-[#f2a93b] transition-colors duration-200 hover:text-[#FFB52E] no-underline"
        >
          Read Terms
        </Link>
      </div>
    </div>
  );
};

export default Privacy;
