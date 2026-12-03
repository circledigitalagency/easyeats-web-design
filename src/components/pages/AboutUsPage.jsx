/**
 * About us page (BR-P-162 / FR-658, FR-659).
 *
 * Public page, reachable without an account, that explains the EasyEats service
 * and its intended restaurant-partner audience. Served at /about and opened in
 * the same tab from the landing-page header (FR-717).
 *
 * Note: final marketing copy is pending Marketing/Compliance approval (OI-02).
 * The content below describes the platform's existing capabilities and does not
 * make unsubstantiated claims.
 */
import PublicPageShell from "../common/PublicPageShell";

const AboutUsPage = () => {
  return (
    <PublicPageShell>
      <section className="mx-auto max-w-[860px] px-4 py-12 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[2.2px] text-[#3b82f6]">
          About us
        </p>
        <h1 className="mt-3 text-[32px] font-extrabold leading-tight text-[#0b1730]">
          Bringing restaurants and customers together, digitally
        </h1>

        <div className="mt-6 space-y-5 text-[15px] leading-7 text-[#475569]">
          <p>
            EasyEats is a platform for restaurant partners who want to take
            orders and connect with their customers through WhatsApp. We give
            restaurants a simple way to go digital — accepting orders, managing
            collections and staying in the conversation with the people they
            serve.
          </p>
          <p>
            Behind the scenes, EasyEats brings your orders, menus and customer
            activity into one management portal. Live reports show daily sales,
            top dishes and busy hours so you can make quick, informed decisions
            about your business.
          </p>
          <h2 className="pt-2 text-[20px] font-bold text-[#0b1730]">
            Who EasyEats is for
          </h2>
          <p>
            EasyEats is built for restaurant partners — from single outlets to
            growing franchises — who want to reach their customers where they
            already are. If you run a food business and want to offer ordering
            and engagement over WhatsApp while keeping full visibility of your
            operations, EasyEats is for you.
          </p>
        </div>
      </section>
    </PublicPageShell>
  );
};

export default AboutUsPage;
