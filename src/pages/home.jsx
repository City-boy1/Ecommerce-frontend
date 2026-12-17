iption="Fresh from our sellers this week."
        to="/shop?sort=newest"
        linkLabel="Shop new arrivals"
        products={newest}
        loading={newestLoading}
      />

      <ProductRow
        eyebrow="LOVED BY BUYERS"
        title="Top rated"
        to="/shop?sort=rating"
        linkLabel="See top rated"
        products={topRated}
        loading={false}
      />

      <ProductRow
        eyebrow="ORDERED MOST OFTEN"
        title="Best sellers"
        description="Products buyers have received most often."
        to="/shop"
        linkLabel="Explore the marketplace"
        products={bestSelling}
        loading={false}
      />

      {/* CATEGORIES (hidden when there are none) */}
      {categories.length > 0 && (
        <section className="home-section">
          <div className="home-section-heading">
            <div>
              <span className="home-eyebrow">FIND YOUR SOMETHING</span>
              <h2>Explore by category<span>.</span></h2>
            </div>
            <Link to="/categories" className="home-underlined-link">
              All categories <span aria-hidden="true">↗</span>
            </Link>
          </div>

          <div className="home-category-grid">
            {categories.map((category, index) => (
              <CategoryCard key={category._id || category.slug} category={category} index={index} />
            ))}
          </div>
        </section>
      )}

      {/* SELLER CALL TO ACTION: guests and buyers */}
      {canBecomeSeller && (
        <section className="home-editorial">
          <div className="home-editorial-image">
            <img
              src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=76"
              alt=""
              loading="lazy"
            />
          </div>

          <div className="home-editorial-content">
            <span className="home-eyebrow">SELL ON LUMORA</span>
            <h2>
              Turn what you make
              <br />
              <em>into a business.</em>
            </h2>
            <p>
              Open your store in minutes, list your products and reach buyers
              across Ghana. We handle the checkout, you run the shop.
            </p>
            <Link {...sellerLinkProps} className="home-button home-button-dark">
              Start selling <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>
      )}

      <section className="home-newsletter home-discover-cta">
        <div className="home-newsletter-copy">
          <span className="home-eyebrow">THE LUMORA MARKETPLACE</span>
          <h2>Find something worth keeping.</h2>
          <p>Explore independent stores and discover products from sellers across Ghana.</p>
        </div>
        <Link to="/shop" className="home-button home-button-dark">Explore the marketplace <span aria-hidden="true">↗</span></Link>
      </section>
    </main>
    <SiteFooter />
    </>
  );
}