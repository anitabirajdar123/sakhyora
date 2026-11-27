/**
 * DESIGN PREVIEW CONTENT — not real listings.
 *
 * The homepage needs something to show before sellers exist. Everything here is clearly
 * marked "Sample" on screen and will be replaced by live database queries in Phase 5
 * (products), Phase 4 (sellers) and Phase 7 (rentals). Nothing in checkout reads this file.
 */
export interface PreviewProduct {
  id: string; title: string; category: string; price: number; unit?: string; rating: number; reviews: number;
  seller: string; city: string; badge?: string;
}

export const FEATURED: PreviewProduct[] = [
  { id: "p1", title: "Kundan jhumka earrings", category: "jewellery", price: 499, rating: 4.8, reviews: 124, seller: "Meera Creations", city: "Pune", badge: "Handmade" },
  { id: "p2", title: "Besan ladoo · 500 g", category: "homemade-food", price: 320, rating: 4.9, reviews: 210, seller: "Aai's Kitchen", city: "Solapur", badge: "Fresh daily" },
  { id: "p3", title: "Macramé wall hanging", category: "home-decor", price: 849, rating: 4.7, reviews: 58, seller: "Knots by Kavya", city: "Nashik" },
  { id: "p4", title: "Festive Instagram post pack (10)", category: "digital-services", price: 1499, unit: "package", rating: 4.9, reviews: 41, seller: "Pixel Sakhi Studio", city: "Mumbai", badge: "Delivered in 3 days" },
];

export const TRENDING: PreviewProduct[] = [
  { id: "t1", title: "Oxidised silver bangles (set of 4)", category: "jewellery", price: 799, rating: 4.6, reviews: 87, seller: "Shringar by Neha", city: "Kolhapur" },
  { id: "t2", title: "Mango pickle · 1 kg", category: "homemade-food", price: 380, rating: 4.8, reviews: 302, seller: "Aaji's Pantry", city: "Satara", badge: "Bestseller" },
  { id: "t3", title: "Beaded festive toran", category: "home-decor", price: 599, rating: 4.7, reviews: 66, seller: "Rangoli Crafts", city: "Solapur" },
  { id: "t4", title: "Resin coaster set", category: "home-decor", price: 1099, rating: 4.9, reviews: 39, seller: "Resin Rani", city: "Pune" },
];

export const RENTALS: PreviewProduct[] = [
  { id: "r1", title: "Bridal lehenga — maroon & gold", category: "rental-dresses", price: 2499, unit: "3 days", rating: 4.9, reviews: 62, seller: "Vastra Rentals", city: "Solapur", badge: "Deposit ₹2,000" },
  { id: "r2", title: "Temple jewellery bridal set", category: "rental-jewellery", price: 1499, unit: "3 days", rating: 4.8, reviews: 45, seller: "Abhushan on Rent", city: "Pune", badge: "Deposit ₹3,000" },
  { id: "r3", title: "Paithani saree", category: "rental-dresses", price: 1199, unit: "2 days", rating: 4.8, reviews: 33, seller: "Nauvari House", city: "Aurangabad" },
  { id: "r4", title: "Kids' festive lehenga", category: "rental-dresses", price: 599, unit: "2 days", rating: 4.7, reviews: 28, seller: "Little Utsav", city: "Nagpur" },
];

export const SELLERS = [
  { name: "Meera Creations", owner: "Meera Kulkarni", city: "Pune", category: "jewellery", since: "2025", line: "From a hobby at the kitchen table to orders from six states." },
  { name: "Aai's Kitchen", owner: "Sunita Patil", city: "Solapur", category: "homemade-food", since: "2024", line: "Traditional Maharashtrian snacks, made fresh every morning." },
  { name: "Vastra Rentals", owner: "Pooja Deshmukh", city: "Solapur", category: "rental-dresses", since: "2025", line: "Bridal wear for families who want the look without the cost." },
];

export const TESTIMONIALS = [
  { name: "Ritika S.", city: "Pune", text: "I rented my reception lehenga here. It arrived steamed and perfect, and the deposit came back the day after I returned it." },
  { name: "Anjali M.", city: "Mumbai", text: "The ladoos taste exactly like my mother's. Lovely to know a woman in Solapur made them by hand." },
  { name: "Swati K.", city: "Nashik", text: "Got ten festive posts for my boutique in three days. Professional work and very friendly." },
];
