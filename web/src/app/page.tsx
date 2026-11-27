import { BecomeSeller, CategoryGrid, FeaturedProducts, FeaturedSellers, Hero, HowItWorks, RentalCollections, Testimonials, TrendingProducts } from "@/components/home/Sections";
import { SectionHeading } from "@/components/ui/primitives";
import { ViewAll } from "@/components/cards/Cards";
import { CatalogGrid } from "@/components/cards/CatalogCard";
import { searchCatalog } from "@/lib/catalog-server";
import { getSettings, siteAssetUrl } from "@/lib/settings";

export const revalidate = 60;

/** Until real products are live, the homepage shows clearly-labelled sample cards. */
export default async function HomePage() {
  const [featured, latest, settings] = await Promise.all([searchCatalog({ featured: true, limit: 8 }), searchCatalog({ limit: 8 }), getSettings()]);
  const live = latest.items.length > 0;
  return (
    <>
      <Hero title={settings.hero_title} subtitle={settings.hero_subtitle} image={siteAssetUrl(settings.hero_image)} />
      <CategoryGrid />
      {live ? (
        <>
          {featured.items.length > 0 && (
            <section className="container-page pt-20">
              <SectionHeading eyebrow="Handpicked" title="Featured products" action={<ViewAll href="/shop" />} />
              <CatalogGrid items={featured.items} />
            </section>
          )}
          <section className="container-page pt-20">
            <SectionHeading eyebrow="Just in" title="New in the marketplace" action={<ViewAll href="/shop" />} />
            <CatalogGrid items={latest.items} />
          </section>
        </>
      ) : (
        <>
          <FeaturedProducts />
          <TrendingProducts />
        </>
      )}
      <RentalCollections />
      <FeaturedSellers />
      <HowItWorks />
      <BecomeSeller />
      <Testimonials />
    </>
  );
}
