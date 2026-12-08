// Prices and copy for everything that can be bought. Amounts are in rupees and
// must match the Razorpay order created by the Edge Function (which validates
// package_id server-side).
export const packageCatalog = {
  history: {
    title: "History & Indian Heritage",
    amount: 9,
    description: "Indian classics and cultural reading.",
  },
  mind: { title: "Psychology & Self-Mastery", amount: 9, description: "Personal growth, habits and focus." },
  money: { title: "Money & Business", amount: 9, description: "Finance, investing and business ideas." },
  marketing: {
    title: "Marketing & Digital Growth",
    amount: 9,
    description: "Digital marketing and creator business.",
  },
  spirituality: { title: "Spiritual Wisdom", amount: 9, description: "Spiritual reading and astrology." },
  wellness: { title: "Holistic Health", amount: 9, description: "Yoga, Ayurveda and wellbeing." },
  hindi: { title: "Hindi Reading Vault", amount: 9, description: "Hindi bundles and mixed reading." },
  english: { title: "English Reading Room", amount: 9, description: "Stories, novels and self-help." },
  food: { title: "Recipe & Food Library", amount: 9, description: "Recipes and cooking collections." },
  kids: { title: "Kids Learning & Creativity", amount: 9, description: "Learning, coloring and comics." },
  relationships: {
    title: "Relationships & Human Nature",
    amount: 9,
    description: "Connection and communication.",
  },
  career: { title: "Career & Curiosity", amount: 9, description: "Career, skills and special topics." },
  complete_library: {
    title: "Complete Library – 12 Collections",
    amount: 29,
    description: "One-time purchase for all 12 curated shelves; access after manual approval.",
  },
};
