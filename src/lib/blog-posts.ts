export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  date: string;
  readingTime: number;
  city?: string;
  category: "guide" | "tips" | "legal";
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "rental-guide-lahore",
    title: "Complete Rental Guide for Lahore 2025",
    excerpt: "Everything you need to know about renting in Lahore — from DHA and Gulberg to Johar Town and Bahria Town, with realistic rent ranges and insider tips.",
    date: "2025-12-15",
    readingTime: 7,
    city: "Lahore",
    category: "guide",
    content: `## Why Lahore?

Lahore is Pakistan's cultural capital and second-largest city. With a booming real estate market, excellent food scene, and rich heritage, it attracts tenants from across the country. Whether you are a student, a young professional, or a family, Lahore has rental options for every budget.

## Top Residential Areas and Rent Ranges

### DHA (Defence Housing Authority)

DHA Lahore is the most sought-after residential area. It offers gated communities, parks, commercial zones, and excellent infrastructure.

- **1-bedroom apartment:** Rs 25,000–45,000/month
- **2-bedroom apartment:** Rs 40,000–70,000/month
- **3-bedroom house:** Rs 80,000–1,50,000/month
- **5-marla house:** Rs 50,000–90,000/month
- **10-marla house:** Rs 80,000–1,80,000/month

Phases 5 and 6 are the most established, while Phase 9 (Town) offers newer, more affordable options.

### Gulberg

Gulberg is Lahore's commercial heart with a mix of offices, restaurants, and upscale residences. MM Alam Road and Main Boulevard are prime locations.

- **2-bedroom apartment:** Rs 35,000–60,000/month
- **10-marla house:** Rs 70,000–1,40,000/month
- **1-kanal house:** Rs 1,20,000–2,50,000/month

### Johar Town

A middle-class favourite with good schools, hospitals, and markets. Well-connected via Canal Road and Ferozepur Road.

- **5-marla house:** Rs 30,000–55,000/month
- **10-marla house:** Rs 50,000–90,000/month
- **Apartment:** Rs 20,000–40,000/month

### Bahria Town Lahore

A self-contained gated community with its own commercial areas, mosques, parks, and schools. Located on the outskirts but growing rapidly.

- **5-marla house:** Rs 25,000–50,000/month
- **10-marla house:** Rs 45,000–85,000/month
- **1-kanal house:** Rs 80,000–1,50,000/month

### Model Town

One of Lahore's oldest planned residential areas. Known for wide roads, parks, and a family-friendly environment.

- **10-marla house:** Rs 60,000–1,10,000/month
- **1-kanal house:** Rs 1,00,000–2,00,000/month

## Tips for Renting in Lahore

- **Visit properties in person** before signing any agreement. Photos can be misleading.
- **Check water and gas supply** — some areas in Lahore face low gas pressure in winter.
- **Negotiate the rent** — landlords in Lahore often quote 10–20% above their expected price.
- **Verify the landlord's ownership** by asking for property documents.
- **Standard security deposit** is usually 2–3 months' rent, refundable when you leave.
- **Get a written rental agreement** — even if the landlord says it is not needed. It protects both parties.
- **Consider proximity to your workplace** — Lahore's traffic can add 30–60 minutes to your commute during peak hours.

## Best Time to Search

The rental market in Lahore is busiest from March to June (before the academic year) and September to November. You will find more options during these periods, but also more competition. For the best deals, search during December to February when demand dips.`,
  },
  {
    slug: "rental-guide-karachi",
    title: "Complete Rental Guide for Karachi 2025",
    excerpt: "Navigate Karachi's vast rental market with confidence — area breakdowns for DHA, Clifton, Gulshan-e-Iqbal, North Nazimabad, and more.",
    date: "2025-12-10",
    readingTime: 7,
    city: "Karachi",
    category: "guide",
    content: `## Why Karachi?

Karachi is Pakistan's largest city and economic powerhouse. With a population exceeding 16 million, it offers an enormous rental market across every price bracket. From seafront apartments in Clifton to budget-friendly flats in North Karachi, the city has something for everyone.

## Top Residential Areas and Rent Ranges

### DHA (Defence Housing Authority)

DHA Karachi spans multiple phases and is considered one of the safest, most developed areas. Phase 5, 6, and 8 are particularly popular.

- **2-bedroom apartment:** Rs 50,000–90,000/month
- **3-bedroom apartment:** Rs 80,000–1,50,000/month
- **500-yard house:** Rs 1,50,000–3,00,000/month
- **Bungalow portion:** Rs 40,000–80,000/month

### Clifton

One of Karachi's most prestigious neighbourhoods, close to the sea, malls, and top restaurants.

- **2-bedroom apartment:** Rs 60,000–1,20,000/month
- **3-bedroom apartment:** Rs 1,00,000–2,00,000/month
- **Bungalow:** Rs 2,00,000–5,00,000/month

### Gulshan-e-Iqbal

A large, centrally located area with excellent connectivity. Popular among middle-class families.

- **2-bedroom flat:** Rs 25,000–45,000/month
- **3-bedroom flat:** Rs 35,000–60,000/month
- **120-yard house:** Rs 30,000–55,000/month
- **240-yard house:** Rs 50,000–90,000/month

### North Nazimabad

Well-planned residential area with good schools and hospitals. More affordable than DHA or Clifton.

- **2-bedroom flat:** Rs 20,000–35,000/month
- **3-bedroom flat:** Rs 30,000–50,000/month
- **240-yard house:** Rs 40,000–75,000/month

### Bahria Town Karachi

A newer gated community on the Super Highway. Ideal for families seeking a planned environment.

- **125-yard house:** Rs 20,000–40,000/month
- **250-yard house:** Rs 35,000–65,000/month
- **Apartment:** Rs 18,000–35,000/month

## Tips for Renting in Karachi

- **Water supply varies greatly** between areas. Ask neighbours about water availability before signing.
- **Check for generator or UPS backup** — load shedding is common in many areas.
- **Security is important** — prioritize gated communities or buildings with guards, especially in less developed areas.
- **Standard security deposit** is 2–6 months' rent depending on the area and landlord.
- **Traffic is a major factor** — choose a location close to your workplace. The commute from Bahria Town to the city centre can take 60–90 minutes.
- **Always get a proper rental agreement** stamped on judicial paper. This is legally enforceable.
- **Verify the landlord's CNIC** and property documents before transferring any money.

## Best Time to Search

Karachi's rental market stays active year-round due to its massive population. However, demand peaks from May to August when people relocate for jobs and university admissions. December to February offers slightly better deals.`,
  },
  {
    slug: "rental-guide-islamabad",
    title: "Complete Rental Guide for Islamabad 2025",
    excerpt: "Find the perfect rental in Pakistan's capital — from the F-sectors and G-sectors to Bahria Town and DHA, with current rent ranges.",
    date: "2025-12-05",
    readingTime: 7,
    city: "Islamabad",
    category: "guide",
    content: `## Why Islamabad?

Islamabad is Pakistan's cleanest, most planned city. As the federal capital, it attracts government employees, diplomats, NGO workers, and IT professionals. The city offers a high quality of life with wide roads, lush greenery, and excellent infrastructure.

## Top Residential Areas and Rent Ranges

### F-Sectors (F-6, F-7, F-8, F-10, F-11)

The F-sectors are Islamabad's most established and prestigious residential areas. F-6 and F-7 are closest to the city centre.

- **F-6/F-7 apartment:** Rs 50,000–1,00,000/month
- **F-8 10-marla house:** Rs 1,00,000–1,80,000/month
- **F-10 10-marla house:** Rs 80,000–1,40,000/month
- **F-11 10-marla house:** Rs 70,000–1,20,000/month

### G-Sectors (G-9, G-10, G-11, G-13)

More affordable than F-sectors while still being well-connected. Popular with middle-income families.

- **G-9/G-10 apartment:** Rs 25,000–45,000/month
- **G-11 10-marla house:** Rs 55,000–90,000/month
- **G-13 10-marla house:** Rs 40,000–70,000/month

### E-Sectors (E-11, E-16)

E-11 (MPCHS) is a newer development with modern apartments and houses. Good value for money.

- **2-bedroom apartment:** Rs 30,000–50,000/month
- **10-marla house:** Rs 50,000–85,000/month

### Bahria Town Islamabad

One of Pakistan's largest gated communities. Self-contained with schools, hospitals, mosques, and commercial areas.

- **5-marla house:** Rs 25,000–45,000/month
- **10-marla house:** Rs 40,000–75,000/month
- **1-kanal house:** Rs 70,000–1,30,000/month
- **Apartment:** Rs 20,000–40,000/month

### DHA Islamabad

A newer but rapidly developing area. Phases 1 and 2 are established, while later phases are still under construction.

- **5-marla house:** Rs 25,000–45,000/month
- **10-marla house:** Rs 45,000–80,000/month
- **1-kanal house:** Rs 80,000–1,50,000/month

## Tips for Renting in Islamabad

- **CDA sectors have better infrastructure** — roads, parks, and utilities are well-maintained in the original Islamabad sectors.
- **Gas supply** can be low in winter across the city. Check if the house has a gas geyser or electric water heater.
- **Islamabad is spread out** — unlike Lahore or Karachi, distances between sectors are manageable. A car or bike is recommended.
- **Standard security deposit** is 1–3 months' rent.
- **Verify the property** with CDA (Capital Development Authority) records if renting in a CDA sector.
- **Many landlords prefer families** — single tenants may face some restrictions in certain sectors.
- **Get everything in writing** — Islamabad's rental disputes go through civil courts, and a written agreement is essential.

## Best Time to Search

The rental market peaks from June to September as government postings and university sessions begin. For the best rates, search during October to February when many properties sit vacant.`,
  },
  {
    slug: "tenant-rights-pakistan",
    title: "Tenant Rights in Pakistan: What Every Renter Should Know",
    excerpt: "Know your rights as a tenant in Pakistan — from security deposits and rent increases to eviction notices and dispute resolution.",
    date: "2025-11-28",
    readingTime: 6,
    category: "legal",
    content: `## Understanding Your Rights

As a tenant in Pakistan, you have legal protections under the Rent Restriction Ordinance and provincial tenancy laws. Knowing these rights helps you avoid disputes and protect your deposit.

## The Rental Agreement

A rental agreement (also called a tenancy agreement or lease) is the most important document for both tenant and landlord.

### What It Should Include

- Full names, CNIC numbers, and contact details of both parties
- Complete property address and description
- Monthly rent amount and due date
- Security deposit amount and conditions for return
- Duration of tenancy (usually 11 months, renewable)
- Notice period for vacating (usually 1–3 months)
- Responsibility for maintenance and repairs
- Conditions for rent increase
- Signatures of both parties and two witnesses

### Types of Agreements

- **Stamp paper agreement** — The most common and legally stronger. Should be on Rs 50–100 stamp paper and notarized.
- **Informal agreement** — A simple written document. Legally valid but harder to enforce.
- **No agreement** — Not recommended. Verbal agreements are hard to prove in court.

## Security Deposit Rules

- The standard deposit in Pakistan is **1–6 months' rent**, depending on the city and area.
- The deposit must be **returned in full** when you vacate, minus any deductions for damages beyond normal wear and tear.
- **Get a receipt** when you pay the deposit. The receipt should mention the amount, date, and that it is refundable.
- Landlords cannot use the deposit for routine maintenance like repainting or minor repairs that come from normal use.

## Rent Increases

- Under most provincial laws, landlords can increase rent **once per year**, typically at the renewal of the agreement.
- The increase should be **reasonable** — usually 5–10% per year. Excessive increases can be challenged.
- In Punjab, the Rent Tribunal can intervene if the increase is unreasonable.
- The landlord must give **written notice** before increasing the rent, usually 1–3 months in advance.

## Eviction Protection

A landlord **cannot evict you** without proper legal grounds. Valid reasons for eviction include:

- Non-payment of rent for 2 or more consecutive months
- Subletting without the landlord's written permission
- Using the property for illegal purposes
- The landlord genuinely needs the property for personal use (must prove in court)
- Significant damage to the property

### The Eviction Process

- The landlord must serve a **written eviction notice** (usually 1–3 months).
- If you refuse to vacate, the landlord must file a case in the **Rent Tribunal** (not regular courts).
- The landlord **cannot forcibly remove you**, change locks, or cut off utilities. This is illegal.
- You have the right to **contest the eviction** in the Rent Tribunal.

## Maintenance and Repairs

- **Structural repairs** (roof leaks, plumbing issues, electrical wiring) are the landlord's responsibility.
- **Minor repairs** (light bulbs, tap washers, door handles) are typically the tenant's responsibility.
- If the landlord refuses to make essential repairs, you can **file a complaint** with the Rent Tribunal.
- Keep records of all repair requests and expenses.

## Dispute Resolution

If you have a dispute with your landlord:

1. **Try to resolve it directly** through conversation or written communication.
2. **Contact a local mediator** — many communities have elders or committees that help resolve disputes.
3. **File a complaint with the Rent Tribunal** — this is a special court for tenancy disputes and is faster than regular courts.
4. **Consult a lawyer** if the dispute involves significant money or if you face illegal eviction.

## Key Takeaways

- Always insist on a **written rental agreement** on stamp paper.
- Keep copies of all payments, agreements, and communication.
- Know that you **cannot be evicted without due process**.
- Your security deposit is **your money** — the landlord holds it in trust.
- When in doubt, contact the **Rent Tribunal** in your city for guidance.`,
  },
  {
    slug: "how-to-find-rental-pakistan",
    title: "How to Find the Perfect Rental Property in Pakistan",
    excerpt: "A step-by-step guide to finding, evaluating, and securing a rental property in Pakistan — from online search to signing the agreement.",
    date: "2025-11-20",
    readingTime: 6,
    category: "tips",
    content: `## Step 1: Define Your Requirements

Before you start searching, make a clear list of what you need:

- **Budget** — Decide your maximum monthly rent including utilities. A good rule is to spend no more than 30–35% of your household income on rent.
- **Location** — Prioritize proximity to your workplace, children's school, or university. Consider traffic and commute times.
- **Size** — How many bedrooms and bathrooms do you need? Do you need a separate drawing room or servant quarter?
- **Type** — House, apartment, or portion? Each has different pros and cons.
- **Must-haves** — Parking, gas supply, water availability, generator backup, security guard.

## Step 2: Search Online

Online platforms have transformed how people find rentals in Pakistan. Here is how to use them effectively:

- **Use Basjao.com** to browse verified listings with real photos and direct-owner options.
- **Filter by your criteria** — set your city, area, budget range, property type, and bedrooms.
- **Save interesting listings** to compare them later.
- **Set up alerts** so you are notified when new properties matching your criteria are listed.
- **Check the lister type** — direct owners save you agent commission (typically 1 month's rent).

## Step 3: Shortlist and Visit

Once you have found 5–8 promising options online, schedule visits.

### During the Visit, Check:

- **Water supply** — Turn on taps and check pressure. Ask neighbours about water timing.
- **Gas pressure** — Check the stove. In many cities, gas pressure drops in winter.
- **Electricity** — Look at the wiring condition. Ask about load shedding duration and backup options.
- **Plumbing** — Check bathrooms and kitchen for leaks, drainage, and water heater condition.
- **Ventilation and light** — Are rooms well-ventilated? Does the house get natural sunlight?
- **Neighbourhood** — Visit at different times. Is it noisy at night? Is parking available? Are markets nearby?
- **Security** — Is there a boundary wall, gate, or security guard? Check the main door locks.
- **Structural condition** — Look for cracks in walls, dampness, peeling paint, or ceiling leaks.

## Step 4: Negotiate the Rent

Negotiation is expected and normal in Pakistan's rental market.

- **Research the market rate** for similar properties in the area using Basjao's search filters.
- **Start by offering 10–15% below the asking price** — most landlords build in room for negotiation.
- **Negotiate the security deposit** — if 6 months is asked, propose 2–3 months.
- **Ask what is included** — some landlords include maintenance charges, water supply, or watchman fees.
- **Negotiate the rent increase clause** — try to cap annual increases at 5–8%.
- **Be respectful but firm** — a good tenant is valuable to landlords, and they will often compromise to secure one.

## Step 5: Verify the Landlord

Before paying any money, do basic verification:

- **Ask for a copy of the property ownership documents** (registry, allotment letter, or authority letter).
- **Verify the landlord's CNIC** — the name should match the property documents.
- **If dealing through an agent**, verify that they are authorized by the landlord.
- **Never pay cash without a receipt** — always get a written receipt for the security deposit and advance rent.
- **Check on Basjao** if the landlord is a verified lister with a checked profile.

## Step 6: Sign the Agreement

Once you agree on terms, get everything in writing.

- Use **stamp paper** (Rs 50–100 judicial stamp paper) for the agreement.
- Include all terms: rent amount, deposit, duration, notice period, maintenance responsibilities, and rent increase conditions.
- Both parties should sign along with **two witnesses**.
- Keep **two copies** — one for you, one for the landlord.
- Take **dated photos** of the property's condition before moving in. This protects your deposit when you eventually leave.

## Step 7: Move In Smart

- **Set up utilities in your name** if applicable (electricity, gas, internet).
- **Introduce yourself to neighbours** — they can be helpful in emergencies and provide local information.
- **Keep a file** with your rental agreement, deposit receipt, landlord's contact info, and utility account numbers.
- **Document any pre-existing damage** in writing and share it with the landlord within the first week.

## Common Mistakes to Avoid

- Paying the full security deposit before seeing the property in person
- Not getting a written agreement
- Ignoring water and gas supply issues
- Not checking the neighbourhood at different times of day
- Skipping the landlord verification step
- Rushing the decision — take at least 2–3 days to compare options`,
  },
  {
    slug: "landlord-tips-listing",
    title: "Tips for Landlords: How to Get Your Property Rented Faster",
    excerpt: "Practical tips for property owners and agents to create better listings, attract quality tenants, and rent out properties quickly on Basjao.",
    date: "2025-11-15",
    readingTime: 5,
    category: "tips",
    content: `## Why Some Properties Rent in Days While Others Sit for Months

The difference between a property that rents quickly and one that sits vacant for months usually comes down to presentation, pricing, and trust. Here is how to get your property rented faster.

## Take Great Photos

Photos are the first thing tenants look at. Bad photos mean fewer inquiries, no matter how nice the property is.

- **Clean the property thoroughly** before taking photos. Remove personal items, clutter, and trash.
- **Use natural light** — open all curtains and blinds. Shoot during the day, never at night with flash.
- **Cover all rooms** — bedrooms, bathrooms, kitchen, drawing room, balcony, parking, and the building exterior.
- **Show the view** from balconies or windows if it is decent.
- **Take horizontal (landscape) photos** — they look better on listing websites and mobile phones.
- **Upload at least 8–10 photos** — listings with more photos get significantly more inquiries.
- **Include the neighbourhood** — if there is a park, market, or landmark nearby, include a photo.

## Price It Right

Overpricing is the number one reason properties sit vacant. An empty property costs you money every day.

- **Research similar properties** in your area on Basjao to understand the market rate.
- **Price slightly below the market** if you want to rent quickly. The lost rent from vacancy often exceeds the discount.
- **Be transparent about additional costs** — mention maintenance charges, water fees, or any other expenses upfront.
- **Consider your target tenant** — a property near a university should be priced for students, not executives.

## Write a Compelling Description

A good description answers the tenant's questions before they ask.

### Include:

- **Property size** in marla/square feet and number of rooms
- **Floor number** (for apartments) and total floors in the building
- **Key features** — parking, gas supply, water tank, generator backup, servant quarter
- **Nearby landmarks** — schools, hospitals, markets, metro stations, main roads
- **Available date** — when the tenant can move in
- **Terms** — lease duration, security deposit amount, whether pets are allowed

### Avoid:

- Vague descriptions like "beautiful house in prime location"
- ALL CAPS or excessive punctuation
- Hiding important information (like the lack of gas supply or parking)

## Get Verified on Basjao

Verified listings get significantly more tenant trust and inquiries.

- **Complete your profile** with real name, phone number, and photo.
- **Upload verification documents** — this shows tenants you are a real, trustworthy landlord.
- **Respond quickly to inquiries** — tenants often message multiple landlords. The first to respond wins.

## Screen Your Tenants

Renting quickly does not mean renting to anyone. Good tenant screening saves you headaches.

- **Meet the tenant in person** before finalizing.
- **Ask for a copy of their CNIC** and verify their employment.
- **Check references** — ask for their previous landlord's contact.
- **Discuss house rules upfront** — parking, visitors, noise, maintenance responsibilities.
- **Trust your instincts** — if something feels off, wait for the next applicant.

## Prepare a Proper Agreement

A written agreement protects you as much as it protects the tenant.

- Use **stamp paper** for legal weight.
- Clearly state the **rent amount, payment date, security deposit, and notice period**.
- Include a **rent increase clause** (e.g., 8–10% annual increase upon renewal).
- Specify **who pays for what** — maintenance, utilities, common area charges.
- Include **conditions for security deposit deduction** — damages, unpaid rent, etc.

## Maintain Your Property

A well-maintained property attracts better tenants and commands higher rent.

- **Fix issues promptly** when tenants report them. Happy tenants stay longer.
- **Repaint between tenants** — a fresh coat of paint makes an enormous difference.
- **Maintain common areas** (for apartments) — clean lobbies, working lifts, and functional lights.
- **Upgrade when possible** — modern kitchen fixtures, good bathroom fittings, and proper lighting add value.

## Key Metrics

On Basjao, you can track how your listing performs:

- **Views** — how many people saw your listing
- **Contacts** — how many requested your contact details
- **Inquiries** — how many sent you a message

If views are high but contacts are low, your photos or description need improvement. If contacts are high but no one is renting, your price may be too high or the property needs attention.`,
  },
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export function getRelatedPosts(slug: string, limit = 3): BlogPost[] {
  const current = getBlogPost(slug);
  if (!current) return BLOG_POSTS.slice(0, limit);
  return BLOG_POSTS.filter((p) => p.slug !== slug && (p.category === current.category || p.city))
    .slice(0, limit);
}
